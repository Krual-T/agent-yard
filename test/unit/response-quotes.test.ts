import assert from 'node:assert/strict';
import test from 'node:test';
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
  const line = roundTrip(draft, '比较“刷新”和“刷新”。').firstChild!;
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
  roundTrip(doc(paragraph(unscoped)), '“字”');
});

test('Codex and ACP retain full multiline source, adjacency, typed spaces and explicit paragraph breaks', () => {
  const long = '引文  中的换行\n/compact\n<em>👨‍👩‍👧‍👦 e\u0301</em> ' + 'x'.repeat(500) + '不能截掉的尾句';
  roundTrip(doc(
    paragraph(quote('开头'), schema.text('  中间 '), quote(long), quote('结尾')),
    paragraph(), paragraph(schema.text('下一段')),
  ), `“开头”  中间 “${long}”“结尾”\n\n下一段`);
});

test('inline quotes do not change marks, file references, list syntax or real Markdown blockquotes', () => {
  const file = referenceNode({ kind: 'file', label: 'source', path: '/repo/source' });
  const item = schema.node('list_item', { checked: true }, paragraph(
    schema.text('核对', [schema.mark('strong')]), quote('原文'), schema.text(' '), file));
  const draft = doc(schema.node('ordered_list', { order: 3 }, item),
    schema.node('blockquote', null, paragraph(schema.text('手写引用块'))));
  roundTrip(draft, '3. [x] **核对**“原文” [@source](/repo/source)\n\n> 手写引用块',
    '3. [x] **核对**“原文” @/repo/source\n\n> 手写引用块');
});

test('a pre-inline saved block with a comment remains readable and can coexist with a new quote', () => {
  const legacy = { type: 'responseQuote', attrs: { messageId: 'old', text: '甲\n乙', start: 2, end: 5, comment: '旧评论' } };
  const plain = '> 甲\n> 乙\n\n旧评论';
  const old = checkedPromptDocument(plain, { type: 'doc', content: [legacy] });
  assert.equal(old.firstChild?.type.name, 'responseQuote');
  assert.ok(old.firstChild?.isBlock);
  assert.equal(old.firstChild.attrs.comment, '旧评论');
  roundTrip(doc(old.firstChild, paragraph(schema.text('续问'), quote('丙'))), plain + '\n\n续问“丙”');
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
