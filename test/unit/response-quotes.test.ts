import assert from 'node:assert/strict';
import test from 'node:test';
import {
  attachmentText, formatResponseQuoteMarkup, parseResponseQuoteSegments, plainResponseQuoteText,
  responseQuotePreviewText, threadDisplayTitle,
} from '@agent-yard/agent-core';
import { lexMarkdownFile, lexMessage, lexUserMessage, type ResponseQuoteToken, type SlashCommandToken } from '../../packages/web-ui/src/features/outputs/output-files.ts';
import { formatThreadMarkdown } from '../../packages/web-ui/src/features/sidebar/thread-copy.ts';
import type { Node } from 'prosemirror-model';
import { NodeSelection } from 'prosemirror-state';
import {
  checkedPromptDocument, promptContent, promptSchema as schema, promptText, referenceNode, serializeAcpPrompt,
} from '../../packages/web-ui/src/features/composer/prompt-editor.ts';

const doc = (...blocks: Node[]) => schema.node('doc', null, blocks);
const paragraph = (...children: Node[]) => schema.node('paragraph', null, children);
const source = { messageId: 'reply-7', turnId: 'turn-4', sourceScope: 'local:original-chat' };
function quote(text: string, start = 0) {
  return schema.node('inlineResponseQuote', { ...source, text, start, end: start + text.length });
}

// Independent wire expectation for the simple, fully scoped fixtures below.
function markup(text: string, start = 0) {
  return `<quote msg="reply-7" range="${start}-${start + text.length}" turn="turn-4" scope="local:original-chat">${text}</quote>`;
}

function roundTrip(draft: Node, expected: string, acpExpected = expected) {
  draft.check();
  assert.equal(promptText(draft), expected);
  assert.equal(serializeAcpPrompt(draft), acpExpected);
  const restored = checkedPromptDocument(expected, JSON.parse(JSON.stringify(draft)));
  assert.ok(restored.eq(draft), 'Restore the rich document, not just its readable fallback');
  assert.equal(promptText(restored), expected);
  assert.equal(serializeAcpPrompt(restored), acpExpected);
  return restored;
}

test('a quote is a single selectable inline unit; identical text retains distinct UTF-16 origins', () => {
  const selected = '刷新';
  const prefix = '👩🏽‍💻请', middle = '刷新，不要反复';
  const draft = doc(paragraph(schema.text('比较'), quote(selected, prefix.length), schema.text('和'),
    quote(selected, (prefix + middle).length), schema.text('。')));
  const wire = `比较${markup(selected, prefix.length)}和${markup(selected, (prefix + middle).length)}。`;
  const line = roundTrip(draft, wire).firstChild!;
  assert.ok(promptContent(wire).eq(draft));
  assert.deepEqual(parseResponseQuoteSegments(wire), ['比较',
    { raw: markup(selected, prefix.length), quote: { ...draft.child(0).child(1).attrs } }, '和',
    { raw: markup(selected, (prefix + middle).length), quote: { ...draft.child(0).child(3).attrs } }, '。']);
  assert.equal(line.childCount, 5);
  const first = line.child(1), second = line.child(3);
  assert.ok(first.isInline && first.isAtom && NodeSelection.isSelectable(first));
  assert.equal(first.nodeSize, 1);
  for (const [node, start] of [[first, prefix.length], [second, (prefix + middle).length]] as const) {
    assert.deepEqual({ ...node.attrs }, { ...source, text: selected, start, end: start + selected.length });
  }
  const unscoped = schema.node('inlineResponseQuote', { messageId: 'm', start: 0, end: 1, text: '字' });
  assert.equal(unscoped.attrs.turnId, null);
  assert.equal(unscoped.attrs.sourceScope, null);
  roundTrip(doc(paragraph(unscoped)), '<quote msg="m" range="0-1">字</quote>');
});

test('Codex and ACP retain full multiline source, adjacency, typed spaces and explicit paragraph breaks', () => {
  const long = '引文  中的换行\n\n/compact\n<em>👨‍👩‍👧‍👦 e\u0301</em> ' + 'x'.repeat(500) + '不能截掉的尾句';
  const draft = doc(
    paragraph(quote('开头'), schema.text('  中间 '), quote(long), quote('结尾')),
    paragraph(), paragraph(schema.text('下一段')),
  );
  const wire = `${markup('开头')}  中间 ${markup(long)}${markup('结尾')}\n\n下一段`;
  roundTrip(draft, wire);
  assert.ok(promptContent(wire).eq(draft));
  assert.equal(plainResponseQuoteText(wire), `“开头”  中间 “${long}”“结尾”\n\n下一段`);
});

test('inline quotes do not change marks, file references, list syntax or real Markdown blockquotes', () => {
  const file = referenceNode({ kind: 'file', label: 'source', path: '/repo/source' });
  const item = schema.node('list_item', { checked: true }, paragraph(
    schema.text('核对', [schema.mark('strong')]), quote('原文'), schema.text(' '), file));
  const draft = doc(schema.node('ordered_list', { order: 3 }, item),
    schema.node('blockquote', null, paragraph(schema.text('手写引用块'))));
  roundTrip(draft, '3. [x] **核对**' + markup('原文') + ' [@source](/repo/source)\n\n> 手写引用块',
    '3. [x] **核对**' + markup('原文') + ' @/repo/source\n\n> 手写引用块');
});

test('a pre-inline saved block with a comment remains readable and can coexist with a new quote', () => {
  const legacy = { type: 'responseQuote', attrs: { messageId: 'old', text: '甲\n乙', start: 2, end: 5, comment: '旧评论' } };
  const plain = '> 甲\n> 乙\n\n旧评论';
  const old = checkedPromptDocument(plain, { type: 'doc', content: [legacy] });
  assert.equal(old.firstChild?.type.name, 'responseQuote');
  assert.ok(old.firstChild?.isBlock);
  assert.equal(old.firstChild.attrs.comment, '旧评论');
  roundTrip(doc(old.firstChild, paragraph(schema.text('续问'), quote('丙'))), plain + '\n\n续问' + markup('丙'));
});

test('manual curly quotes and stale or invalid rich drafts never invent source links or lose readable text', () => {
  const plain = '请解释“字面量”与“前半句\n后半句”';
  const fallback = promptContent(plain);
  assert.equal(promptText(fallback), plain);
  assert.equal(serializeAcpPrompt(fallback), plain);
  assert.ok(fallback.eq(doc(...plain.split('\n').map(line => paragraph(schema.text(line))))));
  const stale = doc(paragraph(quote('另一份草稿'))).toJSON();
  const invalid = { type: 'doc', content: [quote('不能放在顶层').toJSON()] };
  for (const json of [null, stale, invalid]) {
    assert.ok(checkedPromptDocument(plain, json).eq(fallback));
  }
});

const raw = '<quote msg="m" range="0-2">原文</quote>';
const origin = { messageId: 'm', start: 0, end: 2, text: '原文', turnId: null, sourceScope: null };

test('optional origins normalize to null; attributes are canonical on write and order-independent on read', () => {
  assert.equal(formatResponseQuoteMarkup(origin), raw);
  assert.equal(formatResponseQuoteMarkup({ ...origin, turnId: '', sourceScope: '' }), raw);
  assert.equal(formatResponseQuoteMarkup({ messageId: 'm', start: 0, end: 2, text: '原文' }), raw);
  assert.deepEqual(parseResponseQuoteSegments(raw), [{ raw, quote: origin }]);
  const data = { ...origin, messageId: 'm&"<>', turnId: 't"&', sourceScope: '<s>&quot;' };
  const attrs = 'msg="m&amp;&quot;&lt;&gt;" range="0-2" turn="t&quot;&amp;" scope="&lt;s&gt;&amp;quot;"';
  assert.equal(formatResponseQuoteMarkup(data), `<quote ${attrs}>原文</quote>`);
  const reordered = `<quote ${attrs.split(' ').reverse().join(' ')}>原文</quote>`;
  assert.deepEqual(parseResponseQuoteSegments(reordered), [{ raw: reordered, quote: data }]);
  for (const [extra, attr] of [[{ turnId: 't' }, 'turn="t"'], [{ sourceScope: 's' }, 'scope="s"']] as const) {
    const wire = `<quote msg="m" range="0-2" ${attr}>原文</quote>`;
    assert.equal(formatResponseQuoteMarkup({ ...origin, ...extra }), wire);
    assert.deepEqual(parseResponseQuoteSegments(wire), [{ raw: wire, quote: { ...origin, ...extra } }]);
  }
});

test('body encoding protects only quote delimiters and preserves every level of literal entity escaping', () => {
  const prefix = '👩🏽‍💻 & " <em>**字**</em> [link](url) <quoted> &lt;em>\n\n';
  const text = prefix + '</quote> &lt;/quote> &amp;lt;/quote> <QuOtE x> &lt;quote>';
  const body = prefix + '&lt;/quote> &amp;lt;/quote> &amp;amp;lt;/quote> &lt;QuOtE x> &amp;lt;quote>';
  const data = { ...source, start: 0, end: text.length, text };
  const wire = `<quote msg="reply-7" range="0-${text.length}" turn="turn-4" scope="local:original-chat">${body}</quote>`;
  assert.equal(formatResponseQuoteMarkup(data), wire);
  assert.deepEqual(parseResponseQuoteSegments(wire), [{ raw: wire, quote: data }]);
  assert.equal(plainResponseQuoteText(wire), `“${text}”`);
  assert.ok(promptContent(wire).eq(roundTrip(doc(paragraph(quote(text))), wire)));
});

test('invalid outgoing metadata degrades to readable text without a link', () => {
  for (const fields of [{ messageId: '' }, { messageId: 'a\x7f' }, { turnId: 't\n' }, { sourceScope: '\0' },
    { start: -1 }, { start: 0.5 }, { end: 0 }, { end: 1.5 }, { start: 5 }, { end: 2 ** 53 }, { text: ' \t' }]) {
    const data = { ...origin, ...fields };
    assert.equal(formatResponseQuoteMarkup(data), `“${data.text}”`);
  }
});

test('manual text, malformed attributes and incomplete tags never acquire links', () => {
  for (const literal of ['“原文”', '"原文"', '<quote>foo</quote>', raw.slice(0, -8), raw.replace('原文', '  '),
    ...['range="0-2"', 'msg="m"', 'msg="" range="0-2"', 'msg=m range="0-2"', 'msg="m" range=\'0-2\'',
      'msg="m" range="0-2" msg="b"', 'msg="m" range="0-2" other="b"', 'msg="m\t" range="0-2"',
      'msg="m" range="0-2" scope="\x7f"', 'msg="m" range="0-2" turn="\x01"',
      ...['5-2', '2-2', '-1-2', '0-1.5', '0-9007199254740992'].map(range => `msg="m" range="${range}"`),
    ].map(attrs => `<quote ${attrs}>原文</quote>`)]) {
    assert.deepEqual(parseResponseQuoteSegments(literal), [literal]);
    assert.equal(plainResponseQuoteText(literal), literal);
    assert.ok(promptContent(literal).eq(doc(paragraph(schema.text(literal)))), literal);
    assert.deepEqual(quoteTokens(lexUserMessage(literal)), []);
  }
});

test('preview counts graphemes after whitespace folding, adding ellipsis only on overflow', () => {
  const text = '甲\n\n \t👩🏽‍💻e\u0301';
  assert.equal(responseQuotePreviewText(text, 4), '甲 👩🏽‍💻e\u0301');
  assert.equal(responseQuotePreviewText(text + '乙', 4), '甲 👩🏽‍💻e\u0301…');
  assert.equal(responseQuotePreviewText(text, 3), '甲 👩🏽‍💻…');
});

test('old curly-quote serialization wins over incompatible rich JSON without losing multiline text', () => {
  const old = doc(paragraph(schema.text('说'), quote('一\n二')));
  const restored = checkedPromptDocument('说“一\n二”', old.toJSON());
  assert.ok(restored.eq(doc(paragraph(schema.text('说“一')), paragraph(schema.text('二”')))));
  assert.equal(serializeAcpPrompt(restored), '说“一\n二”');
});

// Walk both list items and inline tokens, recording the containing Markdown structures.
function quoteTokens(tokens: unknown[], parents: string[] = []): { token: ResponseQuoteToken; parents: string[] }[] {
  return tokens.flatMap(value => {
    const token = value as { type: string; items?: unknown[]; tokens?: unknown[] };
    if (token.type === 'response-quote') return [{ token: value as ResponseQuoteToken, parents }];
    return quoteTokens(token.items ?? token.tokens ?? [], [...parents, token.type]);
  });
}

const code = ['`' + raw + '`', '```xml', raw, '```', '~~~', raw, '~~~'].join('\n');
test('code stays literal through parsing, editing and lexing; recognition resumes after closing fences', () => {
  assert.equal(parseResponseQuoteSegments(code).join(''), code);
  assert.equal(plainResponseQuoteText(code), code);
  assert.ok(promptContent(code).eq(doc(...code.split('\n').map(line => paragraph(schema.text(line))))));
  assert.deepEqual(quoteTokens(lexUserMessage(code)), []);
  const mixed = `${code}\n再看${raw}`;
  assert.equal(plainResponseQuoteText(mixed), `${code}\n再看“原文”`);
  assert.deepEqual(quoteTokens(lexUserMessage(mixed)).map(entry => entry.token.quote), [origin]);
});

test('preview titles and Markdown exports strip user markup only outside code', () => {
  const question = `看${raw}和\`${raw}\``;
  assert.equal(threadDisplayTitle(null, question + '\n下一行'), `看“原文”和\`${raw}\``);
  assert.equal(threadDisplayTitle('', attachmentText(`看${raw}`, [{ path: '/tmp/a', name: 'a', image: false }])), '看“原文”');
  const markdown = formatThreadMarkdown('标题', [{ id: 't', status: 'completed', items: [
    { id: 'u', type: 'userMessage', content: [{ type: 'text', text: `看${raw}\n${code}` }] },
    { id: 'a', type: 'agentMessage', phase: 'final_answer', text: `答${raw}` },
  ] }]);
  assert.equal(markdown, `# 标题\n\n> 看“原文”\n> ${code.replaceAll('\n', '\n> ')}\n\n答${raw}\n`);
});

test('only user Markdown recognizes inline quotes, including adjacent and nested ones', () => {
  for (const [input, parent] of [[`- 前${raw}后`, 'list_item'], [`**前${raw}后**`, 'strong'], [`> 前${raw}后`, 'blockquote']]) {
    const hits = quoteTokens(lexUserMessage(input));
    assert.equal(hits.length, 1);
    assert.ok(hits[0].parents.includes(parent), input);
    assert.deepEqual(hits[0].token.quote, origin);
    assert.equal(hits[0].token.raw, raw);
    assert.deepEqual(quoteTokens(lexMessage(input)), []);
    assert.deepEqual(quoteTokens(lexMarkdownFile(input)), []);
  }
  const text = '段1\n\n段2', multi = markup(text);
  const input = `前${raw}${multi}后`;
  const blocks = lexUserMessage(input);
  assert.equal(blocks.length, 1);
  const block = blocks[0];
  assert.ok(block.type === 'paragraph' && 'tokens' in block && block.tokens);
  assert.deepEqual(block.tokens.map(token => [token.type, token.raw]), [
    ['text', '前'], ['response-quote', raw], ['response-quote', multi], ['text', '后'],
  ]);
  assert.deepEqual(quoteTokens(blocks).map(entry => entry.token.quote), [origin, { ...source, text, start: 0, end: text.length }]);
  assert.deepEqual(quoteTokens(lexMessage(input)), []);
  assert.deepEqual(quoteTokens(lexMarkdownFile(input)), []);
});

test('all composer mention DOM specs expose accent inline semantics and their specific kind', () => {
  for (const [kind, node] of [
    ['skill', schema.node('skillMention', { name: 'review', path: '/skills/review/SKILL.md' })],
    ['plugin', schema.node('pluginMention', { plugin: 'browser@local', label: 'Browser' })],
    ['file', referenceNode({ kind: 'file', label: 'source', path: '/repo/source' })],
    ['app', referenceNode({ kind: 'app', label: 'App', path: 'app://connector_fixture' })],
    ['annotation', schema.node('nativeAnnotation', { id: 0, text: '@saved' })],
  ] as const) {
    const spec = node.type.spec.toDOM!(node);
    assert.ok(Array.isArray(spec));
    assert.equal(spec[1]['data-appearance'], 'inline-mention', kind);
    assert.equal(spec[1]['data-tone'], 'accent', kind);
    assert.equal(spec[1]['data-mention-kind'], kind);
    assert.equal(spec[1]['data-layout'], 'inline-flow', kind);
    assert.equal(spec[1]['data-font-weight'], 'medium', kind);
  }
  const acpCommand = schema.node('skillMention', { name: 'grill-me', path: 'acp-command://grill-me' });
  const commandSpec = acpCommand.type.spec.toDOM!(acpCommand);
  assert.ok(Array.isArray(commandSpec));
  assert.equal(commandSpec[1]['data-appearance'], 'inline-mention');
  assert.equal(commandSpec[1]['data-tone'], 'accent');
  assert.equal(commandSpec[1]['data-mention-kind'], 'skill');
  assert.equal(commandSpec[2], '/grill-me');
  assert.equal(serializeAcpPrompt(doc(paragraph(acpCommand, schema.text(' 试试')))), '/grill-me 试试');
});

function slashTokens(tokens: unknown[]): SlashCommandToken[] {
  return tokens.flatMap(value => {
    const token = value as { type: string; items?: unknown[]; tokens?: unknown[] };
    if (token.type === 'slash-command') return [value as SlashCommandToken];
    return slashTokens(token.items ?? token.tokens ?? []);
  });
}

test('user Markdown tokenizes known ACP slash commands without matching paths, URLs, code or unknown commands', () => {
  const known = new Set(['grill-me', 'compact']);
  assert.deepEqual(slashTokens(lexUserMessage('/grill-me 好像还是不对', { slashCommands: known })), [
    { type: 'slash-command', raw: '/grill-me', name: 'grill-me' },
  ]);
  assert.deepEqual(slashTokens(lexUserMessage(`前文\n/compact 和 ${raw}/grill-me`, { slashCommands: known })), [
    { type: 'slash-command', raw: '/compact', name: 'compact' },
    { type: 'slash-command', raw: '/grill-me', name: 'grill-me' },
  ]);
  assert.deepEqual(slashTokens(lexUserMessage('a/b /grill-me 尾部', { slashCommands: known })), [
    { type: 'slash-command', raw: '/grill-me', name: 'grill-me' },
  ]);
  for (const literal of ['/grill-me/sub', 'https://example.com/grill-me', 'a/grill-me', '`/grill-me`',
    '```\n/grill-me\n```', '/unknown-cmd 文本']) {
    assert.deepEqual(slashTokens(lexUserMessage(literal, { slashCommands: known })), [], literal);
  }
  assert.deepEqual(slashTokens(lexUserMessage('/grill-me 文本')), []);
  assert.deepEqual(slashTokens(lexMessage('/grill-me 文本')), []);
});
