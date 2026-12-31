import { formatResponseQuoteMarkup, parseResponseQuoteSegments, type ResponseQuoteData } from '@agent-yard/agent-core';
import { EditorView, type DirectEditorProps } from 'prosemirror-view';
import { baseKeymap, exitCode, liftEmptyBlock, newlineInCode, splitBlock, toggleMark } from 'prosemirror-commands';
import { closeHistory, history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Schema, Slice, type MarkSpec, type Node } from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem } from 'prosemirror-schema-list';
import { AllSelection, EditorState, Plugin, Selection, TextSelection } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { record } from '@agent-yard/protocol';
import { browserAtoms, writeAtom } from '../../platform/host.ts';
import type { ResponseQuote } from '../conversation/response-selection.tsx';
import { formatAcpReferenceText } from '../conversation/chat-engine.ts';
import { pluginMentionMarkup, pluginMentionPath, pluginMentionSegments, validPluginId, type PluginMention } from '../outputs/output-types.ts';
import { skillMentionMarkup, skillMentionSegments, type PromptAttachment, type PromptTextSpan } from './composer-input.ts';
import { referenceMarkup, referenceSegments, type ComposerReference } from './composer-references.ts';

const draftKey = 'composer-prompt-drafts-v1';
const promptHistoryKey = 'prompt-history';
const globalHistory = 'global';
const inlineMarks = {
  strong: ['**', 'strong'], em: ['*', 'em'], strike: ['~~', 's'], code: ['`', 'code'],
} as const;
const richDraftKey = (scope: string) => 'rich:' + scope;
const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { group: 'block', content: 'inline*', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
    heading: { group: 'block', content: 'inline*', attrs: { level: { default: 1 } }, defining: true,
      parseDOM: [1, 2, 3, 4, 5, 6].map(level => ({ tag: 'h' + level, attrs: { level } })),
      toDOM: node => ['h' + (node.attrs.level >= 1 && node.attrs.level <= 6 ? node.attrs.level : 1), 0] },
    inlineResponseQuote: {
      inline: true, group: 'inline', atom: true, selectable: true,
      attrs: { text: { validate: 'string' }, messageId: { validate: 'string' }, start: { validate: 'number' }, end: { validate: 'number' },
        turnId: { default: null, validate: 'string|null' }, sourceScope: { default: null, validate: 'string|null' } },
      leafText: node => formatResponseQuoteMarkup(node.attrs as ResponseQuoteData),
      // Clipboard and editors without a NodeView must get the complete, readable quote.
      toDOM: node => ['span', { 'data-response-quote': node.attrs.messageId, contenteditable: 'false' }, `“${node.attrs.text}”`],
    },
    // Keep legacy block drafts (including their comments) valid and visible.
    responseQuote: {
      group: 'block', atom: true, selectable: true,
      attrs: { text: {}, messageId: {}, start: {}, end: {}, comment: { default: '' } },
      leafText: node => node.attrs.text,
      toDOM: node => ['div', { 'data-legacy-response-quote': '', contenteditable: 'false' },
        ['span', {}, `❝ ${node.attrs.text}`], String(node.attrs.comment || '')],
    },
    blockquote: { group: 'block', content: 'block+', defining: true, parseDOM: [{ tag: 'blockquote' }], toDOM: () => ['blockquote', 0] },
    code_block: { group: 'block', content: 'text*', marks: '', code: true, defining: true,
      parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }],
      toDOM: () => ['pre', { 'data-composer-code-block': '', dir: 'ltr' }, ['code', { spellcheck: 'false' }, 0]] },
    ordered_list: { group: 'block', content: 'list_item+', attrs: { order: { default: 1 } },
      parseDOM: [{ tag: 'ol', getAttrs: element => ({ order: Number(element.getAttribute('start')) || 1 }) }],
      toDOM: node => ['ol', { start: node.attrs.order, style: '--rich-text-list-marker-width:' + String(Number(node.attrs.order) + node.childCount - 1).length + 'ch', 'data-spread': 'false' }, 0] },
    bullet_list: { group: 'block', content: 'list_item+', parseDOM: [{ tag: 'ul' }], toDOM: () => ['ul', { 'data-spread': 'false' }, 0] },
    list_item: { content: 'paragraph block*', defining: true, attrs: { checked: { default: null } },
      parseDOM: [{ tag: 'li[data-task-list-item]', getAttrs: element => ({ checked: element.dataset.checked === 'true' }),
        contentElement: '.task-list-item-content' }, { tag: 'li' }],
      toDOM: node => node.attrs.checked == null ? ['li', 0] : ['li', { 'data-task-list-item': 'true', 'data-checked': String(node.attrs.checked) },
        ['span', { class: 'task-list-item-checkbox', contenteditable: 'false' },
          ['input', { type: 'checkbox', 'aria-label': 'Toggle task', checked: node.attrs.checked ? '' : null, tabindex: '-1' }]],
        ['div', { class: 'task-list-item-content' }, 0]] },
    text: { group: 'inline' },
    skillMention: {
      inline: true, group: 'inline', atom: true, attrs: { name: {}, path: {} },
      leafText: node => skillMentionMarkup({ name: node.attrs.name, path: node.attrs.path }),
      toDOM: node => {
        const path = String(node.attrs.path);
        const isAcpCommand = path.startsWith('acp-command://');
        const label = (isAcpCommand ? '/' : '$') + node.attrs.name;
        const title = isAcpCommand || path.startsWith('acp-skill://') ? '/' + node.attrs.name : path;
        return ['span', { class: '_Mention_a4hbb_2 yard-source-output-mention', 'data-skill-path': path,
          'data-appearance': 'inline-mention', 'data-layout': 'inline-flow',
          'data-font-weight': 'medium', 'data-tone': 'accent', 'data-mention-kind': 'skill',
          'data-skill-name': node.attrs.name, contenteditable: 'false', title }, label];
      },
      parseDOM: [{ tag: 'span[data-skill-path]', getAttrs: (element: HTMLElement) => {
        const name = element.getAttribute('data-skill-name'), path = element.getAttribute('data-skill-path');
        return name && path && skillMentionSegments(skillMentionMarkup({ name, path })).some(segment => typeof segment !== 'string')
          ? { name, path } : false;
      } }],
    },
    pluginMention: {
      inline: true, group: 'inline', atom: true, attrs: { plugin: {}, label: {} },
      leafText: node => pluginMentionMarkup(mentionFromNode(node)),
      toDOM: node => {
        const mention = mentionFromNode(node);
        return ['span', { class: '_Mention_a4hbb_2 yard-source-output-mention', 'plugin-mention-path': pluginMentionPath(mention),
          'data-mention-kind': 'plugin', 'plugin-mention-name': mention.label,
          'data-appearance': 'inline-mention', 'data-layout': 'inline-flow',
          'data-font-weight': 'medium', 'data-tone': 'accent', contenteditable: 'false' },
        ['span', { 'aria-hidden': 'true' }], mention.label];
      },
      parseDOM: [{ tag: 'span[plugin-mention-path]', getAttrs: (element: HTMLElement) => {
        const path = element.getAttribute('plugin-mention-path');
        const label = element.getAttribute('plugin-mention-name');
        const plugin = path?.startsWith('plugin://') ? path.slice(9) : '';
        return validPluginId(plugin) && label && !/[\]\r\n]/.test(label) ? { plugin, label } : false;
      } }],
    },
    referenceMention: {
      inline: true, group: 'inline', atom: true, marks: '',
      attrs: { kind: {}, label: {}, path: {}, hostId: { default: null } },
      leafText: node => referenceMarkup(referenceFromNode(node)),
      toDOM: node => {
        const reference = referenceFromNode(node);
        return ['span', { class: '_Mention_a4hbb_2 yard-source-output-mention',
          'data-mention-kind': reference.kind, 'data-composer-reference-kind': reference.kind, 'data-composer-reference-path': reference.path,
          'data-composer-reference-label': reference.label, 'data-composer-reference-host': reference.hostId ?? '',
          'data-appearance': 'inline-mention', 'data-layout': 'inline-flow',
          'data-font-weight': 'medium', 'data-tone': 'accent', title: reference.path, contenteditable: 'false' }, '@' + reference.label];
      },
      parseDOM: [{ tag: 'span[data-composer-reference-path]', getAttrs: (element: HTMLElement) => {
        const reference = { kind: element.dataset.composerReferenceKind, label: element.dataset.composerReferenceLabel,
          path: element.dataset.composerReferencePath, hostId: element.dataset.composerReferenceHost || undefined };
        try { referenceMarkup(reference as ComposerReference); return { ...reference, hostId: reference.hostId ?? null }; }
        catch { return false; }
      } }],
    },
    nativeAnnotation: {
      inline: true, group: 'inline', atom: true, marks: '',
      attrs: { text: {}, placeholder: { default: null }, id: {} },
      leafText: node => String(node.attrs.text),
      toDOM: node => ['span', { class: '_Mention_a4hbb_2 yard-source-output-mention',
        'data-appearance': 'inline-mention', 'data-layout': 'inline-flow',
        'data-font-weight': 'medium', 'data-tone': 'accent', 'data-mention-kind': 'annotation',
        'data-native-annotation': '', title: 'This annotation is preserved while editing.', contenteditable: 'false' },
      node.attrs.placeholder ?? node.attrs.text],
    },
  },
  marks: Object.fromEntries(Object.entries(inlineMarks).map(([name, [delimiter, tag]]): [string, MarkSpec] => [name, {
    attrs: { delimiter: { default: delimiter } }, inclusive: false, ...(name === 'code' ? { code: true, excludes: '_' } : {}),
    parseDOM: [{ tag }], toDOM: () => [tag, name === 'code' ? { dir: 'ltr' } : {}, 0],
  }])),
});


function mentionFromNode(node: Node): PluginMention {
  return { label: node.attrs.label, plugin: node.attrs.plugin };
}

function pluginMention(mention: PluginMention) {
  return schema.node('pluginMention', { plugin: mention.plugin, label: mention.label });
}

function referenceFromNode(node: Node): ComposerReference {
  return { kind: node.attrs.kind, label: node.attrs.label, path: node.attrs.path,
    ...(node.attrs.hostId ? { hostId: node.attrs.hostId } : {}) };
}
export function insertResponseQuote(view: EditorView | null, quote: ResponseQuote) {
  if (!view || view.isDestroyed || !view.editable || view.composing || !quote.text.trim()) return;
  // Selecting the source blurs the editor. Use its retained selection, not the DOM selection.
  const { state } = view;
  const $to = state.selection instanceof AllSelection ? Selection.atEnd(state.doc).$to : state.selection.$to;
  const node = $to.parent.type.spec.code ? schema.text(`“${quote.text}”`) : schema.node('inlineResponseQuote', quote);
  const tr = closeHistory(state.tr);
  if ($to.parent.inlineContent) {
    tr.insert($to.pos, node);
    tr.setSelection(TextSelection.create(tr.doc, $to.pos + node.nodeSize));
  } else {
    // A selected legacy block has no inline position at its trailing boundary.
    tr.insert($to.pos, schema.node('paragraph', null, node));
    tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1 + node.nodeSize));
  }
  view.dispatch(tr.scrollIntoView());
  view.dispatch(closeHistory(view.state.tr));
  view.focus();
}

export type PromptEditorOptions = {
  nodeViews?: DirectEditorProps['nodeViews'];
  hostId?: string;
  spans?: readonly PromptTextSpan[];
  onTab?: (view: EditorView, event: KeyboardEvent) => boolean;
  onShiftTab?: (view: EditorView, event: KeyboardEvent) => boolean;
};
function referenceNode(reference: ComposerReference, hostId?: string) {
  referenceMarkup(reference);
  return schema.node('referenceMention', { ...reference, hostId: reference.hostId ??
    (reference.kind === 'file' || reference.kind === 'directory' ? hostId : undefined) ?? null });
}
function content(text: string, options: PromptEditorOptions = {}) {
  const paragraphs: Node[] = [], inline: Node[] = [];
  function append(value: string) {
    for (const part of parseResponseQuoteSegments(value)) {
      if (typeof part === 'string') appendText(part);
      else inline.push(schema.node('inlineResponseQuote', part.quote));
    }
  }
  function appendText(value: string) {
    const lines = value.split('\n');
    for (const [index, line] of lines.entries()) {
      if (index) { paragraphs.push(schema.node('paragraph', null, inline.splice(0))); }
      for (const segment of pluginMentionSegments(line)) {
        if (typeof segment !== 'string') { inline.push(pluginMention(segment)); continue; }
        for (const part of skillMentionSegments(segment)) {
          if (typeof part !== 'string') { inline.push(schema.node('skillMention', part)); continue; }
          for (const reference of referenceSegments(part)) inline.push(typeof reference === 'string'
            ? schema.text(reference) : referenceNode(reference, options.hostId));
        }
      }
    }
  }
  let offset = 0;
  for (const [id, span] of (options.spans ?? []).entries()) {
    if (span.from < offset || span.to <= span.from || text.slice(span.from, span.to) !== span.text) throw new Error('Invalid message annotation.');
    append(text.slice(offset, span.from));
    inline.push(schema.node('nativeAnnotation', { text: span.text, placeholder: span.placeholder, id }));
    offset = span.to;
  }
  append(text.slice(offset));
  paragraphs.push(schema.node('paragraph', null, inline));
  return schema.node('doc', null, paragraphs);
}

function formatDelimiter(name: string, value: unknown) {
  if (name === 'strong' && value === '__' || name === 'em' && value === '_') return value;
  if (Object.hasOwn(inlineMarks, name)) return inlineMarks[name as keyof typeof inlineMarks][0];
  return '';
}

function codeFence(value: string, minimum: number) {
  let length = minimum;
  for (const match of value.matchAll(/\x60+/g)) length = Math.max(length, match[0].length + 1);
  return '\x60'.repeat(length);
}

function promptInline(block: Node, native?: (node: Node) => string) {
  let text = '';
  block.forEach(node => {
    let value = node.type === schema.nodes.nativeAnnotation && native ? native(node) : node.text ?? node.type.spec.leafText?.(node) ?? '';
    for (const mark of [...node.marks].reverse()) {
      const code = mark.type.name === 'code';
      const fence = code ? codeFence(value, 1) : formatDelimiter(mark.type.name, mark.attrs.delimiter);
      const pad = code && /^(?:\x60| )|(?:\x60| )$/.test(value) ? ' ' : '';
      value = fence + pad + value + pad + fence;
    }
    text += value;
  });
  return text;
}

// List indentation and blockquote prefixes belong outside the quoted source.
function promptLines(text: string) {
  const lines = [''];
  for (const part of parseResponseQuoteSegments(text)) {
    if (typeof part !== 'string') lines[lines.length - 1] += part.raw;
    else {
      const [first, ...rest] = part.split('\n');
      lines[lines.length - 1] += first;
      for (const line of rest) lines.push(line);
    }
  }
  return lines;
}

function promptBlock(block: Node, native?: (node: Node) => string): string {
  switch (block.type.name) {
    case 'paragraph': return promptInline(block, native);
    case 'heading': return '#'.repeat(Math.min(6, Math.max(1, Number(block.attrs.level) || 1))) + ' ' + promptInline(block, native);
    case 'code_block': {
      const code = block.textContent, fence = codeFence(code, 3);
      return fence + '\n' + code + '\n' + fence;
    }
    case 'responseQuote': {
      const quote = String(block.attrs.text).split('\n').map(line => '> ' + line).join('\n');
      return block.attrs.comment ? quote + '\n\n' + block.attrs.comment : quote;
    }
    case 'blockquote': return promptLines(promptText(block, native)).map(line => '> ' + line).join('\n');
    case 'ordered_list': case 'bullet_list': {
      const rows: string[] = [];
      block.forEach((item, _offset, index) => {
        const marker = block.type.name === 'ordered_list' ? (Number(block.attrs.order) + index) + '. ' : '- ';
        const task = item.attrs.checked == null ? '' : item.attrs.checked ? '[x] ' : '[ ] ';
        const [first, ...rest] = promptLines(promptText(item, native));
        rows.push(marker + task + first + rest.map(line => '\n' + ' '.repeat(marker.length) + line).join(''));
      });
      return rows.join('\n');
    }
    default: return block.textContent;
  }
}

function promptText(doc: Node, native?: (node: Node) => string) {
  let text = '';
  let previous: Node | undefined;
  doc.forEach(block => {
    const paragraph = schema.nodes.paragraph;
    if (previous) text += previous.type === paragraph && block.type === paragraph ? '\n' : '\n\n';
    text += promptBlock(block, native);
    previous = block;
  });
  return text;
}

function acpPromptInline(block: Node) {
  let text = '';
  block.forEach(node => {
    let value: string;
    if (node.type === schema.nodes.referenceMention) {
      value = formatAcpReferenceText(referenceFromNode(node));
    } else if (node.type === schema.nodes.skillMention) {
      const path = String(node.attrs.path);
      value = path.startsWith('acp-skill://') || path.startsWith('acp-command://')
        ? '/' + String(node.attrs.name)
        : skillMentionMarkup({ name: node.attrs.name, path });
    } else if (node.type === schema.nodes.pluginMention) {
      value = pluginMentionMarkup(mentionFromNode(node));
    } else {
      value = node.text ?? node.type.spec.leafText?.(node) ?? '';
    }
    for (const mark of [...node.marks].reverse()) {
      const code = mark.type.name === 'code';
      const fence = code ? codeFence(value, 1) : formatDelimiter(mark.type.name, mark.attrs.delimiter);
      const pad = code && /^(?:\x60| )|(?:\x60| )$/.test(value) ? ' ' : '';
      value = fence + pad + value + pad + fence;
    }
    text += value;
  });
  return text;
}

function acpPromptBlock(block: Node): string {
  switch (block.type.name) {
    case 'paragraph': return acpPromptInline(block);
    case 'heading': return '#'.repeat(Math.min(6, Math.max(1, Number(block.attrs.level) || 1))) + ' ' + acpPromptInline(block);
    case 'code_block': {
      const code = block.textContent, fence = codeFence(code, 3);
      return fence + '\n' + code + '\n' + fence;
    }
    case 'responseQuote': {
      const quote = String(block.attrs.text).split('\n').map(line => '> ' + line).join('\n');
      return block.attrs.comment ? quote + '\n\n' + block.attrs.comment : quote;
    }
    case 'blockquote': return promptLines(acpPromptText(block)).map(line => '> ' + line).join('\n');
    case 'ordered_list': case 'bullet_list': {
      const rows: string[] = [];
      block.forEach((item, _offset, index) => {
        const marker = block.type.name === 'ordered_list' ? (Number(block.attrs.order) + index) + '. ' : '- ';
        const task = item.attrs.checked == null ? '' : item.attrs.checked ? '[x] ' : '[ ] ';
        const [first, ...rest] = promptLines(acpPromptText(item));
        rows.push(marker + task + first + rest.map(line => '\n' + ' '.repeat(marker.length) + line).join(''));
      });
      return rows.join('\n');
    }
    default: return block.textContent;
  }
}

function acpPromptText(doc: Node) {
  let text = '';
  let previous: Node | undefined;
  doc.forEach(block => {
    if (previous) text += previous.type === schema.nodes.paragraph && block.type === schema.nodes.paragraph ? '\n' : '\n\n';
    text += acpPromptBlock(block);
    previous = block;
  });
  return text;
}

export function serializeAcpPrompt(doc: Node): string {
  return acpPromptText(doc);
}

function annotatedPrompt(doc: Node) {
  const tokens: { token: string; node: Node }[] = [], nonce = crypto.randomUUID();
  const serialized = promptText(doc, node => {
    const token = '\u0001' + nonce + ':' + tokens.length + '\u0002';
    tokens.push({ token, node }); return token;
  });
  const spans: PromptTextSpan[] = [];
  let text = '', offset = 0;
  for (const { token, node } of tokens) {
    const index = serialized.indexOf(token, offset);
    text += serialized.slice(offset, index);
    const from = text.length;
    text += node.attrs.text;
    spans.push({ from, to: text.length, text: node.attrs.text, placeholder: node.attrs.placeholder });
    offset = index + token.length;
  }
  return { text: text + serialized.slice(offset), spans };
}

function newline(view: EditorView) {
  const { state, dispatch } = view;
  const { $from } = state.selection;
  const item = schema.nodes.list_item!;
  if ($from.depth > 1 && $from.node(-1).type === item) {
    if ($from.parent.content.size === 0 && liftListItem(item)(state, dispatch)) return true;
    if (splitListItem(item, { checked: $from.node(-1).attrs.checked })(state, dispatch)) return true;
  }
  return newlineInCode(state, dispatch) || liftEmptyBlock(state, dispatch) || splitBlock(state, dispatch);
}

function replaceMarkdownPrefix(view: EditorView, from: number, char: string) {
  const { state } = view, position = state.doc.resolve(from);
  const { parent } = position;
  if (parent.type !== schema.nodes.paragraph || position.parentOffset !== parent.content.size || parent.content.size > 10) return false;
  const prefix = parent.textContent + char;
  const item = schema.nodes.list_item!;
  const task = /^\[([ xX])\] $/.exec(prefix);
  if (task && position.depth >= 3 && position.node(-1).type === item && position.node(-2).type === schema.nodes.bullet_list) {
    view.dispatch(state.tr.setNodeMarkup(position.before(-1), undefined, { checked: task[1]!.toLowerCase() === 'x' })
      .delete(position.start(), from));
    return true;
  }
  const marker = /^(#{1,6}|>|[-+*]|\d{1,9}\.) $/.exec(prefix)?.[1];
  let node: Node;
  if (prefix === '\x60\x60\x60') node = schema.node('code_block');
  else if (!marker || position.depth !== 1) return false;
  else if (marker.startsWith('#')) node = schema.node('heading', { level: marker.length });
  else if (marker === '>') node = schema.node('blockquote', null, schema.node('paragraph'));
  else node = schema.node(marker.endsWith('.') ? 'ordered_list' : 'bullet_list',
    marker.endsWith('.') ? { order: Number(marker.slice(0, -1)) } : null, item.create(null, schema.node('paragraph')));
  const start = position.before();
  const tr = state.tr.replaceWith(start, position.after(), node);
  view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(start + 1))).scrollIntoView());
  return true;
}

function checkedPromptDocument(text: string, json: unknown, options: PromptEditorOptions = {}) {
  if (json != null) {
    try {
      const saved = schema.nodeFromJSON(json);
      saved.check();
      if (saved.type === schema.topNodeType && promptText(saved) === text) return saved;
    } catch { /* Older editors may use a different schema. */ }
  }
  return content(text, options);
}

function promptHistory(): Record<string, unknown> {
  const saved = browserAtoms()[promptHistoryKey];
  return Array.isArray(saved) ? { [globalHistory]: saved } : { ...record(saved) };
}

function promptEntries(history: Record<string, unknown>, scope: string): unknown[] {
  const value = history[scope];
  return Array.isArray(value) ? value : [];
}

function historyText(entry: unknown) {
  const { markdown, plain } = record(entry);
  return typeof entry === 'string' ? entry : typeof markdown === 'string' ? markdown : typeof plain === 'string' ? plain : '';
}

function rememberPrompt(scope: string, doc: Node) {
  const plain = promptText(doc);
  if (!plain.trim()) return;
  const history = promptHistory();
  const entries = promptEntries(history, scope);
  // Match the pinned editor's 20 prompts per scope and 100 thread scopes.
  delete history[scope];
  history[scope] = [...entries, { plain, document: doc.toJSON() }].slice(-20);
  for (const key of Object.keys(history).filter(key => key !== globalHistory && key !== 'chatgpt-global').slice(0, -100)) delete history[key];
  void writeAtom(promptHistoryKey, history).catch(console.error);
}

function placeholder(label: string) {
  return new Plugin({
    props: {
      decorations({ doc }) {
        if (doc.childCount !== 1 || doc.firstChild?.type !== schema.nodes.paragraph || doc.firstChild.content.size) return DecorationSet.empty;
        return DecorationSet.create(doc, [Decoration.node(0, doc.content.size, {
          class: 'placeholder', 'data-empty-paragraph': 'true', 'data-placeholder': label,
        })]);
      },
    },
  });
}

export function mountPromptEditor(mount: HTMLElement, text: string, label: string, onChange: (text: string, spans?: readonly PromptTextSpan[]) => void,
  attributes: NonNullable<DirectEditorProps['attributes']> = {}, historyScope?: string, onEnter?: (event: KeyboardEvent) => boolean,
  suggestions?: { keyDown(view: EditorView, event: KeyboardEvent): boolean; update(view: EditorView): void }, savedDocument?: unknown,
  options: PromptEditorOptions = {}) {
  let selection: { index: number; text: string } | undefined;
  const editor = new EditorView(mount, {
    nodeViews: options.nodeViews,
    state: EditorState.create({ doc: checkedPromptDocument(text, savedDocument, options), schema,
      plugins: [placeholder(label), ...(options.spans?.length ? [new Plugin({
        filterTransaction(transaction) {
          if (!transaction.docChanged) return true;
          const spans: Node[] = [];
          transaction.doc.descendants(node => { if (node.type === schema.nodes.nativeAnnotation) spans.push(node); });
          return spans.length === options.spans!.length && spans.every((node, index) => node.attrs.id === index &&
            node.attrs.text === options.spans![index]!.text && node.attrs.placeholder === options.spans![index]!.placeholder);
        },
      })] : []), history(), keymap({
        'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo,
        'Mod-b': toggleMark(schema.marks.strong!), 'Mod-i': toggleMark(schema.marks.em!), 'Mod-e': toggleMark(schema.marks.code!),
        Tab: sinkListItem(schema.nodes.list_item!), 'Shift-Tab': liftListItem(schema.nodes.list_item!),
      }), keymap(baseKeymap)] }),
    scrollThreshold: 5, scrollMargin: 5,
    attributes: { enterkeyhint: 'send', spellcheck: 'false', ...attributes, 'aria-label': label, 'aria-multiline': 'true',
      'aria-placeholder': label, role: 'textbox', tabindex: '0', dir: 'auto' },
    handleDOMEvents: {
      keyup(view, event) {
        // The browser can defer selectionchange until after a click in the transcript
        // blurs the editor. Retain the last keyboard caret for the next quote.
        if (!options.nodeViews || !/^(Home|End|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/.test(event.key) ||
            event.isComposing || view.composing || !(view.state.selection instanceof TextSelection)) return false;
        const dom = view.dom.ownerDocument.getSelection();
        if (!dom?.anchorNode || !dom.focusNode || !view.dom.contains(dom.anchorNode) || !view.dom.contains(dom.focusNode)) return false;
        const anchor = view.posAtDOM(dom.anchorNode, dom.anchorOffset, 1), head = view.posAtDOM(dom.focusNode, dom.focusOffset, 1);
        const { state } = view;
        if (anchor !== state.selection.anchor || head !== state.selection.head) {
          const selection = TextSelection.between(state.doc.resolve(anchor), state.doc.resolve(head));
          view.dispatch(state.tr.setSelection(selection).scrollIntoView());
        }
        return false;
      },
      keydown(view, event) {
        if (suggestions?.keyDown(view, event)) { event.preventDefault(); event.stopPropagation(); return true; }
        if (event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && options.onTab) {
          let inListItem = false;
          for (let depth = view.state.selection.$from.depth; depth > 0; depth--) {
            if (view.state.selection.$from.node(depth).type === schema.nodes.list_item) { inListItem = true; break; }
          }
          if (!inListItem && options.onTab(view, event)) { event.preventDefault(); event.stopPropagation(); return true; }
        }
        if (event.key === 'Tab' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && options.onShiftTab) {
          let inListItem = false;
          for (let depth = view.state.selection.$from.depth; depth > 0; depth--) {
            if (view.state.selection.$from.node(depth).type === schema.nodes.list_item) { inListItem = true; break; }
          }
          if (!inListItem && options.onShiftTab(view, event)) { event.preventDefault(); event.stopPropagation(); return true; }
        }
        if (event.key !== 'Enter' || !(event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) ||
            event.isComposing || event.keyCode === 229 || view.composing) return false;
        // Android's synthesized Enter omits modifiers. Handle explicit physical
        // keyboard shortcuts before that conversion, while leaving IME Enter to
        // ProseMirror's composition-aware DOM processing.
        if (!event.shiftKey && !event.altKey && onEnter?.(event)) {
          event.preventDefault(); event.stopPropagation(); return true;
        }
        if (event.shiftKey || event.altKey) {
          event.preventDefault();
          return event.altKey && (event.ctrlKey || event.metaKey) && exitCode(view.state, view.dispatch) || newline(view);
        }
        return false;
      },
    },
    handleTextInput(view, from, to, text) {
      if (view.composing || text.length !== 1 || from !== to) return false;
      if ((text === ' ' || text === '\x60') && replaceMarkdownPrefix(view, from, text)) return true;
      if (!'*_~\x60 '.includes(text)) return false;
      const { state } = view, start = state.doc.resolve(from);
      const before = start.nodeBefore;
      if (!before?.isText || before.marks.length || start.parent.type.spec.code) return false;
      const afterSpace = text === ' ';
      const value = before.text!.slice(-2048) + (afterSpace ? '' : text);
      const match = /(?:^|[^\\\w\x60])(\x60)([^ \x60](?:[^\x60]*?[^ \x60])?)\x60$/.exec(value) ??
        /(?:^|[^\\\w*_])(\*\*|__)([^\s*_](?:[^*_]*?[^\s*_])?)\1$/.exec(value) ??
        (afterSpace ? /(?:^|[^\\\w*_~])(\*|_|~~)([^\s*_~](?:[^*_~]*?[^\s*_~])?)\1$/.exec(value) : null);
      if (!match) return false;
      const [, delimiter = '', body = ''] = match;
      const name = delimiter === '\x60' ? 'code' : delimiter === '~~' ? 'strike' : delimiter.length === 1 ? 'em' : 'strong';
      const pos = from - body.length - delimiter.length * 2 + (afterSpace ? 0 : text.length);
      const node = schema.text(body, [schema.marks[name]!.create({ delimiter })]);
      view.dispatch(state.tr.replaceWith(pos, to, afterSpace ? [node, schema.text(' ')] : node).setStoredMarks([]).scrollIntoView());
      return true;
    },
    handlePaste(view, event) {
      if (view.state.selection.$from.parent.type.spec.code) return false;
      const text = event.clipboardData?.getData('text/plain');
      if (!text || !(referenceSegments(text).some(segment => typeof segment !== 'string') ||
        parseResponseQuoteSegments(text).some(segment => typeof segment !== 'string'))) return false;
      view.dispatch(closeHistory(view.state.tr).replaceSelection(content(text, { hostId: options.hostId }).slice(0)).scrollIntoView());
      return true;
    },
    handleClickOn(view, _position, node, start, event) {
      if (node.type !== schema.nodes.list_item || node.attrs.checked == null || !(event.target instanceof HTMLInputElement)) return false;
      view.dispatch(view.state.tr.setNodeMarkup(start, undefined, { checked: !node.attrs.checked }));
      return true;
    },
    handleKeyDown(view, event) {
      const { key } = event;
      if (suggestions?.keyDown(view, event)) { event.stopPropagation(); return true; }
      // ProseMirror routes Android/iOS DOM-based Enter through this handler too.
      // React's DOM keydown listener never sees those synthesized editor events.
      if (key === 'Enter' && !event.shiftKey && !event.altKey && !event.isComposing && event.keyCode !== 229 &&
          !view.composing && onEnter?.(event)) {
        event.stopPropagation();
        return true;
      }
      if (!historyScope || key !== 'ArrowUp' && key !== 'ArrowDown' || event.altKey || event.ctrlKey ||
          event.shiftKey || event.metaKey || event.isComposing || event.keyCode === 229 || view.composing) return false;
      const { state } = view;
      if (!state.selection.empty || !state.selection.eq(Selection.atEnd(state.doc))) return false;
      const entries = promptEntries(promptHistory(), historyScope);
      if (!entries.length || !selection && (key === 'ArrowDown' || !!promptText(state.doc).trim())) return false;
      const index = selection ? (selection.index + (key === 'ArrowUp' ? -1 : 1) + entries.length) % entries.length
        : entries.length - 1;
      const end = key === 'ArrowDown' && selection?.index === entries.length - 1;
      const entry = end ? undefined : entries[index];
      const text = historyText(entry);
      const restored = checkedPromptDocument(text, record(entry).document);
      selection = end ? undefined : { index, text };
      const transaction = state.tr.replaceWith(0, state.doc.content.size, restored.content);
      view.dispatch(transaction.setSelection(Selection.atEnd(transaction.doc)));
      view.focus();
      event.stopPropagation();
      return true;
    },
    dispatchTransaction(transaction) {
      const next = editor.state.apply(transaction);
      editor.updateState(next);
      suggestions?.update(editor);
      if (transaction.docChanged) {
        const { text, spans } = options.spans?.length ? annotatedPrompt(next.doc) : { text: promptText(next.doc), spans: undefined };
        if (selection?.text !== text) selection = undefined;
        onChange(text, spans);
      }
    },
  });
  return editor;
}

export function skillMentionNode(skill: { name: string; path: string }) {
  return schema.node('skillMention', skill);
}

export { draftKey, richDraftKey, schema as promptSchema, content as promptContent, promptText, checkedPromptDocument,
  rememberPrompt, referenceNode, pluginMention };
