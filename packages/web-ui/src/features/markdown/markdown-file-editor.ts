import { syntaxTree } from '@codemirror/language';
import { StateEffect, StateField, type EditorState, type Range, type Text } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet } from '@codemirror/view';
import type { SyntaxNode } from '@lezer/common';
import type { MarkdownConfig } from '@lezer/markdown';
import type { TokensList } from 'marked';

export function fencedCodeLanguage(info: string): string { return /\S+/.exec(info)?.[0] ?? ''; }

// Return the exclusive end in InlineContext.text, without copying the paragraph.
function isSpaceCode(code: number) { return code === 32 || code === 9 || code === 10 || code === 13 || code === 12 || code === 11; }
function isUpperOrUnderscore(code: number) { return (code >= 65 && code <= 90) || code === 95; }
function isDigitCode(code: number) { return code >= 48 && code <= 57; }

export function scanInlineMathEnd(text: string, start: number): number {
  const first = text.charCodeAt(start), next = text.charCodeAt(start + 1);
  const dollar = first === 36;
  if (!dollar && (first !== 92 || (next !== 40 && next !== 91))) return -1;
  const single = dollar && next !== 36, multiline = dollar ? !single : next === 91;
  if (single && (Number.isNaN(next) || isSpaceCode(next))) return -1;
  // Adjacent shell variables ($HOME$PATH) are not a math span.
  let variable = single && isUpperOrUnderscore(next);
  const body = start + (single ? 1 : 2);
  const limit = multiline ? Math.min(text.length, start + 4096) : text.length;
  const closeBracket = multiline ? 93 : 41;
  for (let i = body; i < limit; i++) {
    const code = text.charCodeAt(i);
    if (!multiline && (code === 10 || code === 13)) return -1;
    if (variable && code !== 36 && !isUpperOrUnderscore(code) && !isDigitCode(code)) variable = false;
    if (code === 92) {
      const escaped = text.charCodeAt(i + 1);
      if (!dollar && i > body && i + 1 < limit && escaped === closeBracket) return i + 2;
      if (escaped === 92 || escaped === 36) i++;
    } else if (dollar && code === 36) {
      const after = text.charCodeAt(i + 1);
      if (variable && isUpperOrUnderscore(after)) return -1;
      if (single) return i > body && !isSpaceCode(text.charCodeAt(i - 1)) && !isDigitCode(after) ? i + 1 : -1;
      if (i > body && i + 1 < limit && after === 36) return i + 2;
    }
  }
  return -1;
}

// Keep the Markdown as the document. Decorations change its presentation only;
// editing a cell, switching modes and undo never serialize the file through HTML.
export const fileMath: MarkdownConfig = {
  defineNodes: ['FileMath', 'FileInlineHTML'],
  parseInline: [{ name: 'FileInlineHTML', before: 'HTMLTag', parse(context, next, position) {
    if (next !== 60) return -1;
    const text = context.slice(position, Math.min(context.end, position + 16_384));
    const match = /^<(sup|sub|kbd|mark|b|i|u|s|strong|em)(?:\s[^>]*)?>[^\n]*?<\/\1\s*>/i.exec(text) ?? /^<br\s*\/?>/i.exec(text);
    return match ? context.addElement(context.elt('FileInlineHTML', position, position + match[0].length)) : -1;
  } }, { name: 'FileMath', before: 'Escape', parse(context, next, position) {
    if (next !== 36 && next !== 92) return -1;
    const end = scanInlineMathEnd(context.text, position - context.offset);
    return end < 0 ? -1 : context.addElement(context.elt('FileMath', position, context.offset + end));
  } }],
};

export type FilePreviewMount = (source: string, metadata: boolean, inline: boolean, references?: TokensList['links']) => { node: HTMLElement; release(): void };
const previewCleanup = new WeakMap<HTMLElement, () => void>();
type References = { links: TokensList['links']; key: string };
const referenceCache = new WeakMap<Text, References>();
function references(doc: Text) {
  let value = referenceCache.get(doc);
  if (!value) {
    const links: TokensList['links'] = Object.create(null);
    const prefix = doc.sliceString(0, Math.min(doc.length, 65_536));
    for (const match of prefix.matchAll(/^ {0,3}\[([^\]\n]{1,999})\]:[ \t]+(\S+)(?:[ \t]+["'(]([^\n]*)["')])?/gm)) {
      const label = match[1]!.toLowerCase().replace(/\s+/g, ' ');
      links[label] ??= { href: match[2]!.replace(/^<|>$/g, ''), title: match[3] ?? '' };
    }
    value = { links, key: JSON.stringify(links) }; referenceCache.set(doc, value);
  }
  return value;
}

class PreviewWidget extends WidgetType {
  readonly source: string;
  readonly metadata: boolean;
  readonly inline: boolean;
  readonly mount: FilePreviewMount;
  readonly references?: References;
  constructor(source: string, metadata: boolean, inline: boolean, mount: FilePreviewMount, references?: References) {
    super(); this.source = source; this.metadata = metadata; this.inline = inline; this.mount = mount;
    this.references = references;
  }
  get estimatedHeight() { return this.inline ? -1 : Math.max(48, Math.min(480, this.source.split('\n').length * 22)); }
  eq(other: PreviewWidget) { return this.source === other.source && this.metadata === other.metadata && this.inline === other.inline && this.references?.key === other.references?.key; }
  toDOM(view: EditorView) {
    const { node, release } = this.mount(this.source, this.metadata, this.inline, this.references?.links);
    // Images, formulae and diagrams can finish after CodeMirror measured them.
    let lastHeight = this.estimatedHeight, frame = 0;
    if (!this.inline) node.style.minHeight = `${lastHeight}px`;
    const observer = new ResizeObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (node.firstChild?.hasChildNodes()) node.style.minHeight = '';
        const height = node.getBoundingClientRect().height;
        if (Math.abs(height - lastHeight) >= 1) { lastHeight = height; view.requestMeasure(); }
      });
    });
    observer.observe(node);
    previewCleanup.set(node, () => { observer.disconnect(); cancelAnimationFrame(frame); release(); });
    return node;
  }
  destroy(node: HTMLElement) { previewCleanup.get(node)?.(); previewCleanup.delete(node); }
  ignoreEvent(event: Event) {
    return event.target instanceof Element && !!event.target.closest('a, button, summary, input, [role=button]');
  }
}

class ListMarker extends WidgetType {
  readonly bullet: string;
  constructor(bullet: string) { super(); this.bullet = bullet; }
  eq(other: ListMarker) { return this.bullet === other.bullet; }
  toDOM() {
    const span = document.createElement('span');
    span.className = 'yard-md-list-marker'; span.setAttribute('aria-hidden', 'true'); span.textContent = this.bullet;
    return span;
  }
  ignoreEvent() { return false; }
}

class TaskCheckbox extends WidgetType {
  readonly checked: boolean;
  readonly disabled: boolean;
  constructor(checked: boolean, disabled: boolean) { super(); this.checked = checked; this.disabled = disabled; }
  eq(other: TaskCheckbox) { return this.checked === other.checked && this.disabled === other.disabled; }
  toDOM(view: EditorView) {
    const input = document.createElement('input');
    input.type = 'checkbox'; input.className = 'yard-md-task-checkbox'; input.checked = this.checked;
    input.disabled = this.disabled;
    input.onmousedown = event => event.preventDefault();
    input.onchange = () => {
      const from = view.posAtDOM(input) + 1;
      if (!view.state.readOnly) view.dispatch({ changes: { from, to: from + 1, insert: input.checked ? 'x' : ' ' } });
    };
    return input;
  }
}

const presentation = StateEffect.define<{ from: number; to: number; focused: boolean }>();
const hidden = Decoration.replace({});
const marker = (name: string, parent: string) => name === 'HeaderMark' || name === 'EmphasisMark'
  || name === 'StrikethroughMark' || name === 'CodeMark' && parent === 'InlineCode'
  || (name === 'LinkMark' || name === 'URL' || name === 'LinkTitle') && parent === 'Link'
  || name === 'LinkMark' && parent === 'Autolink';

function intersectsSelection(state: EditorState, node: SyntaxNode, focused: boolean) {
  return focused && state.selection.ranges.some(range => range.empty
    ? range.head >= node.from && range.head <= node.to : range.from < node.to && range.to > node.from);
}

function decorate(state: EditorState, from: number, to: number, focused: boolean, mount: FilePreviewMount) {
  const decorations: Range<Decoration>[] = [];
  const doc = state.doc;
  const addLine = (position: number, name: string, attributes?: Record<string, string>) =>
    decorations.push(Decoration.line({ class: name, attributes }).range(doc.lineAt(position).from));
  const widget = (node: { from: number; to: number }, block: boolean, metadata = false, refs?: References) =>
    decorations.push(Decoration.replace({ widget: new PreviewWidget(state.sliceDoc(node.from, node.to), metadata, !block, mount, refs), block })
      .range(node.from, node.to));
  // Frontmatter stays in the document and becomes editable when selected.
  const front = doc.sliceString(0, 3) !== '---' ? null : /^---[ \t]*\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(doc.sliceString(0, Math.min(doc.length, 65_536)));
  const frontEnd = front?.[0].length ?? 0;
  const frontActive = focused && state.selection.ranges.some(range => range.from <= frontEnd && range.to >= 0);
  if (frontEnd && !frontActive && from < frontEnd) widget({ from: 0, to: frontEnd - (front![0].endsWith('\n') ? 1 : 0) }, true, true);
  syntaxTree(state).iterate({ from, to, enter(reference) {
    const node = reference.node, name = node.name, parent = node.parent;
    if (frontEnd && !frontActive && node.to <= frontEnd) return false;
    if (name === 'ListMark' || name === 'TaskMarker') {
      const line = doc.lineAt(node.from);
      if (focused && state.selection.ranges.some(r => r.from <= line.to && r.to >= line.from)) return false;
      if (name === 'TaskMarker') {
        decorations.push(Decoration.replace({ widget: new TaskCheckbox(state.sliceDoc(node.from + 1, node.from + 2) !== ' ', state.readOnly) }).range(node.from, node.to));
      } else {
        addLine(node.from, 'yard-md-list-item');
        if (parent?.getChild('Task')) {
          const end = node.to + (doc.sliceString(node.to, node.to + 1) === ' ' ? 1 : 0);
          decorations.push(hidden.range(node.from, end));
        } else if (parent?.parent?.name === 'OrderedList') decorations.push(Decoration.mark({ class: 'yard-md-list-number' }).range(node.from, node.to));
        else {
          let depth = 0;
          for (let p = parent; p; p = p.parent) if (p.name === 'BulletList') depth++;
          decorations.push(Decoration.replace({ widget: new ListMarker(depth <= 1 ? '•' : depth === 2 ? '◦' : '▪') }).range(node.from, node.to));
        }
      }
      return false;
    }
    if (name === 'HTMLBlock' && !intersectsSelection(state, node, focused)) { widget(node, true); return false; }
    if (name === 'FencedCode') {
      const info = node.getChild('CodeInfo'), language = info ? fencedCodeLanguage(state.sliceDoc(info.from, info.to)) : '';
      const closed = node.getChildren('CodeMark').length === 2, hide = closed && !intersectsSelection(state, node, focused);
      if (hide && /^(?:mermaid|mmd|math|html)$/i.test(language)) { widget(node, true); return false; }
      const first = doc.lineAt(node.from), last = doc.lineAt(node.to);
      const end = doc.lineAt(Math.min(node.to, to)).number;
      for (let i = doc.lineAt(Math.max(node.from, from)).number; i <= end; i++) {
        const line = doc.line(i), edge = closed && (i === first.number || i === last.number);
        if (!edge) addLine(line.from, 'yard-md-code');
        else {
          addLine(line.from, i === first.number ? 'yard-md-code yard-md-code-first' : 'yard-md-code yard-md-code-last',
            i === first.number && language ? { 'data-language': language } : undefined);
          if (hide) decorations.push(hidden.range(line.from, line.to));
        }
      }
      return false;
    }
    if (/^(?:ATXHeading|SetextHeading)[1-6]$/.test(name)) {
      const level = name.slice(-1);
      addLine(node.from, 'yard-md-heading yard-md-h' + level, { role: 'heading', 'aria-level': level });
    }
    if (name === 'Blockquote') {
      for (let line = doc.lineAt(Math.max(from, node.from)).number; line <= doc.lineAt(Math.min(to, node.to)).number; line++)
        addLine(doc.line(line).from, 'yard-md-quote');
    }
    if (name === 'HorizontalRule') { addLine(node.from, 'yard-md-rule'); decorations.push(hidden.range(node.from, node.to)); return false; }
    if (name === 'QuoteMark') {
      decorations.push(hidden.range(node.from, node.to + (doc.sliceString(node.to, node.to + 1) === ' ' ? 1 : 0)));
    }
    if (name === 'TableHeader' || name === 'TableRow') addLine(node.from,
      'yard-md-table-row' + (name === 'TableHeader' ? ' yard-md-table-header' : ''));
    if (name === 'TableCell') decorations.push(Decoration.mark({ class: 'yard-md-table-cell' }).range(node.from, node.to));
    if (name === 'TableDelimiter') {
      if (parent?.name === 'Table') addLine(node.from, 'yard-md-table-divider');
      decorations.push(hidden.range(node.from, node.to));
    }
    if (name === 'Link' || name === 'Autolink') {
      const url = node.getChild('URL');
      if (url) decorations.push(Decoration.mark({ class: 'yard-md-link', attributes: {
        'data-md-href': state.sliceDoc(url.from, url.to), title: state.sliceDoc(url.from, url.to), role: 'link',
      } }).range(node.from, node.to));
    }
    if ((name === 'FileMath' || name === 'FileInlineHTML' || name === 'Image' || name === 'Entity' || name === 'Superscript' || name === 'Subscript')
      && !intersectsSelection(state, node, focused)) {
      widget(node, false, false, name === 'Image' && !node.getChild('URL') ? references(doc) : undefined); return false;
    }
    if (parent && marker(name, parent.name) && !intersectsSelection(state, name === 'HeaderMark' ? node : parent, focused)) {
      const end = node.to + (name === 'HeaderMark' && doc.sliceString(node.to, node.to + 1) === ' ' ? 1 : 0);
      decorations.push(hidden.range(node.from, end));
    }
  } });
  return Decoration.set(decorations, true);
}

export function renderedMarkdown(mount: FilePreviewMount) {
  const field = StateField.define<{ from: number; to: number; focused: boolean; tree: ReturnType<typeof syntaxTree>; decorations: DecorationSet }>({
    create(state) {
      const to = Math.min(state.doc.length, 12_000);
      return { from: 0, to, focused: false, tree: syntaxTree(state), decorations: decorate(state, 0, to, false, mount) };
    },
    update(value, transaction) {
      let next = value;
      for (const effect of transaction.effects) if (effect.is(presentation)) next = { ...next, ...effect.value };
      if (next !== value || transaction.docChanged || transaction.startState.readOnly !== transaction.state.readOnly || transaction.selection || value.tree !== syntaxTree(transaction.state)) {
        const from = Math.min(next.from, transaction.state.doc.length), to = Math.min(next.to, transaction.state.doc.length);
        return { ...next, from, to, tree: syntaxTree(transaction.state), decorations: decorate(transaction.state, from, to, next.focused, mount) };
      }
      return value;
    },
    provide: field => EditorView.decorations.from(field, value => value.decorations),
  });
  const viewport = ViewPlugin.define(view => {
    let disposed = false, pending = false;
    const publish = () => {
      if (pending) return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        if (disposed) return;
        const value = view.state.field(field), ranges = view.visibleRanges, doc = view.state.doc;
        const buffer = view.scrollDOM?.clientHeight && view.defaultLineHeight
          ? Math.ceil(view.scrollDOM.clientHeight / view.defaultLineHeight) : 20;
        const from = doc.line(Math.max(1, doc.lineAt(ranges[0]?.from ?? 0).number - buffer)).from;
        const to = doc.line(Math.min(doc.lines, doc.lineAt(ranges.at(-1)?.to ?? 0).number + buffer)).to;
        if (value.from !== from || value.to !== to || value.focused !== view.hasFocus)
          view.dispatch({ effects: presentation.of({ from, to, focused: view.hasFocus }) });
      });
    };
    publish();
    return { update(update) { if (update.viewportChanged || update.focusChanged) publish(); }, destroy() { disposed = true; } };
  });
  return [field, viewport];
}
