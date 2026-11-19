import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import ts from 'typescript';
import { rendererRoot } from '../lib/app-resources.ts';
import { rendererAssets, workspaceIconNames } from '../src/native/renderer-assets.ts';

type IconShape = [tag: string, attributes: Record<string, string>, children?: IconShape[]];
const tags = new Set(['path', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const attributes = new Set([
  'd', 'fill', 'fill-rule', 'fill-opacity', 'clip-rule', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-opacity', 'opacity', 'transform',
  'points', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height',
]);

function iconShape(node: ts.JsxChild): IconShape {
  assert.ok(ts.isJsxSelfClosingElement(node) || ts.isJsxElement(node), 'Expected static icon geometry');
  const element = ts.isJsxElement(node) ? node.openingElement : node;
  assert.ok(ts.isIdentifier(element.tagName) && tags.has(element.tagName.text), 'Unexpected icon primitive');
  const props = Object.fromEntries(element.attributes.properties.map(attribute => {
    assert.ok(ts.isJsxAttribute(attribute) && ts.isIdentifier(attribute.name) && attributes.has(attribute.name.text),
      'Unexpected icon attribute');
    assert.ok(attribute.initializer && ts.isStringLiteral(attribute.initializer), 'Icon attributes must be literal');
    return [attribute.name.text.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), attribute.initializer.text];
  }));
  return ts.isJsxElement(node)
    ? [element.tagName.text, props, node.children.filter(child => !ts.isJsxText(child) || child.text.trim()).map(iconShape)]
    : [element.tagName.text, props];
}

function iconShapes(body: string) {
  const file = ts.createSourceFile('icon.tsx', `<svg>${body}</svg>`, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  const node = file.statements[0];
  assert.ok(file.statements.length === 1 && node && ts.isExpressionStatement(node) && ts.isJsxElement(node.expression),
    'Expected a static SVG body');
  return node.expression.children.filter(child => !ts.isJsxText(child) || child.text.trim()).map(iconShape);
}

function property(node: ts.Node | undefined, name: string) {
  if (!node || !ts.isObjectLiteralExpression(node)) return undefined;
  const value = node.properties.find((prop): prop is ts.PropertyAssignment =>
    ts.isPropertyAssignment(prop) && ts.isIdentifier(prop.name) && prop.name.text === name);
  return value?.initializer;
}

function literal(node: ts.Node | undefined) {
  return node && ts.isStringLiteralLike(node) ? node.text : undefined;
}

export async function readPinnedWorkspaceIcons() {
  const filename = join(rendererRoot, 'assets', basename(rendererAssets.shared));
  const file = ts.createSourceFile(filename, await readFile(filename, 'utf8'), ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
  const pending = new Map(Object.entries(workspaceIconNames).map(([key, name]) => [name as string, key]));
  const found: Record<string, { viewBox: string; shapes: IconShape[] }> = {};
  function visit(node: ts.Node): true | undefined {
    if (ts.isObjectLiteralExpression(node)) {
      const name = literal(property(node, 'name'));
      const key = name && pending.get(name);
      if (key && name) {
        const viewBox = literal(property(property(node, 'canvas'), 'viewBox'));
        const body = literal(property(node, 'body'));
        assert.ok(body && viewBox, 'Missing vector geometry for ' + name);
        found[key] = { viewBox, shapes: iconShapes(body) };
        pending.delete(name);
        if (!pending.size) return true;
      }
    }
    return ts.forEachChild(node, visit);
  }
  visit(file);
  assert.equal(pending.size, 0, 'Missing pinned icons: ' + [...pending.keys()].join(', '));
  return found;
}
