import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const loader = `
  import { readFile } from 'node:fs/promises';
  import { fileURLToPath } from 'node:url';
  import { transform } from ${JSON.stringify(import.meta.resolve('esbuild'))};
  export async function load(url, context, nextLoad) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (!url.endsWith('.tsx')) return nextLoad(url, context);
    const sourcefile = fileURLToPath(url);
    const { code } = await transform(await readFile(sourcefile, 'utf8'), {
      loader: 'tsx',
      format: 'esm',
      jsx: 'automatic',
      sourcefile,
    });
    return { format: 'module', source: code, shortCircuit: true };
  }
`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, { parentURL: import.meta.url });

test('resolveHarnessGlyph maps Codex, Antigravity aliases, and unknown or empty harness IDs', async () => {
  const { resolveHarnessGlyph } = await import('../../packages/web-ui/src/ui/harness-icon.tsx');

  assert.equal(resolveHarnessGlyph('codex')?.id, 'codex');
  assert.equal(resolveHarnessGlyph('  Codex  ')?.id, 'codex');
  assert.equal(resolveHarnessGlyph('CODEX')?.id, 'codex');

  assert.equal(resolveHarnessGlyph('antigravity')?.id, 'antigravity');
  assert.equal(resolveHarnessGlyph('agy')?.id, 'antigravity');
  assert.equal(resolveHarnessGlyph(' AGY ')?.id, 'antigravity');

  assert.equal(resolveHarnessGlyph('claude-code'), null);
  assert.equal(resolveHarnessGlyph(''), null);
  assert.equal(resolveHarnessGlyph('   '), null);
  assert.equal(resolveHarnessGlyph(null), null);
  assert.equal(resolveHarnessGlyph(undefined), null);
});

test('HarnessIcon renders matching stroke-outline SVGs for Codex, Antigravity, and generic fallback', async () => {
  const { HarnessIcon } = await import('../../packages/web-ui/src/ui/harness-icon.tsx');

  const codexHtml = renderToStaticMarkup(React.createElement(HarnessIcon, { harnessId: 'codex' }));
  assert.match(codexHtml, /^<svg[^>]*\bdata-harness-icon="codex"/);
  assert.match(codexHtml, /\bwidth="15"\s+height="15"/);
  assert.match(codexHtml, /\bviewBox="0 0 24 24"/);
  assert.match(codexHtml, /\bfill="none"/);
  assert.match(codexHtml, /\bstroke="currentColor"/);
  assert.match(codexHtml, /\bstroke-width="1\.75"/);
  assert.match(codexHtml, /\baria-hidden="true"/);
  assert.match(codexHtml, /\bfocusable="false"/);
  assert.equal((codexHtml.match(/<path\b/g) ?? []).length, 3, 'Codex outline icon must draw cloud + chevron + underscore');

  const agyHtml = renderToStaticMarkup(React.createElement(HarnessIcon, { harnessId: 'agy', size: 18, className: 'custom-agy' }));
  assert.match(agyHtml, /^<svg[^>]*\bdata-harness-icon="antigravity"/);
  assert.match(agyHtml, /\bwidth="18"\s+height="18"/);
  assert.match(agyHtml, /\bviewBox="0 0 24 24"/);
  assert.match(agyHtml, /\bfill="none"/);
  assert.match(agyHtml, /\bstroke="currentColor"/);
  assert.match(agyHtml, /\bstroke-width="1\.75"/);
  assert.match(agyHtml, /\bclass="custom-agy"/);
  assert.equal((agyHtml.match(/<path\b/g) ?? []).length, 1, 'Antigravity outline icon must draw closed ribbon arch');

  const genericHtml = renderToStaticMarkup(React.createElement(HarnessIcon, { harnessId: 'other-acp', size: 16 }));
  assert.match(genericHtml, /^<svg[^>]*\bdata-harness-icon="generic"/);
  assert.match(genericHtml, /\bwidth="16"\s+height="16"/);
  assert.match(genericHtml, /\baria-hidden="true"/);
});

test('new-conversation engine switcher mounts HarnessIcon on both Codex and ACP tabs while preserving home-icon', async () => {
  const entry = await readFile(join(process.cwd(), 'packages/web-ui/src/app/entry.tsx'), 'utf8');

  assert.match(entry, /data-testid="home-icon"\s+aria-hidden="true"\s*\/>/);
  const switchStart = entry.indexOf('className="yard-engine-switch"');
  assert.notEqual(switchStart, -1, 'yard-engine-switch container must exist');
  const switchSlice = entry.slice(switchStart, switchStart + 1200);
  assert.match(switchSlice, /<HarnessIcon\s+harnessId="codex"\s*\/>Codex<\/button>/);
  assert.match(switchSlice, /<HarnessIcon\s+harnessId=\{harness\.id\}\s*\/>\{harness\.label\}/);
  assert.doesNotMatch(switchSlice, /<Bot\b/);
});
