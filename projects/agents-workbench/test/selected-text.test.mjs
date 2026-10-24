import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { normalizeSelectedText, selectedTextLocation, parseFileReferenceMessage, serializeFileReferenceMessage } from '../public/file-references.mjs';
import { queuedDraft } from '../public/queued-draft.mjs';
import { messageEditInput } from '../public/message-edit-input.mjs';

const selected = (text = '  中文 <code>\n\nlast\n', path = '/workspace/a.txt') => ({ text,
  source: { kind: 'file', path, range: { start: { line: 1, character: 2 }, end: { line: 4, character: 0 } } } });
const files = [{ name: 'a.txt', path: '/workspace/a.txt' }];
const pasted = [{ preview: '正文', path: '/home/attachments/00000000-0000-4000-8000-000000000000/pasted-text.txt' }];

test('native selected-text protocol preserves precise whitespace, effective line ranges and mixed attachments', () => {
  for (const file of [[], files]) for (const paste of [[], pasted]) {
    const selections = [selected(), selected('second', '/workspace/另一个 (1).txt')];
    const text = serializeFileReferenceMessage('请求\n保留', file, paste, selections);
    assert.match(text, /Selection 1: \/workspace\/a.txt \(lines 2-4\)/);
    const parsed = parseFileReferenceMessage(text);
    assert.equal(parsed.text, '请求\n保留');
    assert.deepEqual(parsed.selectedTexts.map(value => value.text), selections.map(value => value.text));
    assert.equal(serializeFileReferenceMessage(parsed.text, parsed.files, parsed.pastedTexts, parsed.selectedTexts), text);
    const input = [{ type: 'text', text }], draft = queuedDraft(input), edit = messageEditInput(input);
    assert.deepEqual(draft.selectedTexts, parsed.selectedTexts);
    assert.equal(draft.text, '请求\n保留');
    assert.equal(edit.allowEmpty, true);
    assert.equal(parseFileReferenceMessage(edit.replace('')[0].text).text, '');
    assert.deepEqual(parseFileReferenceMessage(edit.replace('替换正文')[0].text).selectedTexts, parsed.selectedTexts);
  }
  const one = selected('x'); one.source.range.end = { line: 1, character: 3 };
  assert.equal(selectedTextLocation(one), '/workspace/a.txt (line 2)');
});

test('headings inside selected source or request remain whole when the native format is ambiguous', () => {
  for (const [text, selection] of [['正文', selected('before\n## My request:\nafter')], ['before\n## My request:\nafter', selected()]]) {
    const original = serializeFileReferenceMessage(text, [], [], [selection]);
    assert.equal(parseFileReferenceMessage(original), null);
    assert.equal(queuedDraft([{ type: 'text', text: original }]).text, original);
    assert.equal(messageEditInput([{ type: 'text', text: original }]), null);
  }
});

test('invalid selection text, paths and ranges cannot enter the composer or native protocol', () => {
  const bad = [null, {}, selected(' '), selected('x\0'), selected('x'.repeat(64001)), selected('x', 'relative.txt'), selected('x', '/a/../b'),
    { ...selected(), source: { kind: 'file', path: '/a', range: { start: { line: 1, character: 3 }, end: { line: 1, character: 2 } } } },
    { ...selected(), source: { kind: 'file', path: '/a', range: { start: { line: 0, character: 0 }, end: { line: Number.MAX_SAFE_INTEGER, character: 0 } } } }];
  for (const value of bad) assert.equal(normalizeSelectedText(value), null);
});

class Element {
  constructor() { this.children = []; this.listeners = new Map(); this.hidden = false; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this[key] = value; }
  addEventListener(key, callback) { this.listeners.set(key, callback); }
  click() { return this.listeners.get('click')?.(); }
  showModal() { this.open = true; }
  close() { this.open = false; this.listeners.get('close')?.(); }
}
const uiSource = (await readFile(new URL('../public/selected-text.mjs', import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '').replace('export function ', 'function ');
function harness(storage = new Map()) {
  const elements = new Map(), notices = [], listeners = new Map(), current = { key: 'a', supported: true };
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  let id = 0;
  const sandbox = { normalizeSelectedText, selectedTextLocation, structuredClone,
    window: { addEventListener: (name, callback) => listeners.set(name, callback) },
    document: { createElement: () => new Element() }, crypto: { randomUUID: () => `selection-${++id}` },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
  vm.createContext(sandbox); vm.runInContext(uiSource, sandbox);
  const ui = sandbox.createSelectedTexts({ $, context: () => current, showNotice: value => notices.push(value) });
  ui.syncContext(); return { ui, $, current, storage, notices, listeners };
}
const plain = value => JSON.parse(JSON.stringify(value));

test('selection drafts deduplicate, preview exact source, survive refresh, and clear only submitted IDs', () => {
  const h = harness(); assert.equal(h.ui.add(selected()), 'added');
  assert.equal(h.ui.add(selected()), 'existing');
  const sent = h.ui.snapshot();
  h.$('composer-selected-text').children[0].children[0].click();
  assert.equal(h.$('selected-text-preview').open, true);
  assert.equal(h.$('selected-text-preview-content').children[0].children[1].textContent, selected().text);
  h.ui.add(selected('later'));
  const refreshed = harness(h.storage);
  assert.equal(refreshed.ui.snapshot().items.length, 2);
  refreshed.ui.clear(sent);
  assert.deepEqual(plain(refreshed.ui.snapshot().items.map(item => item.text)), ['later']);
  h.current.key = 'b'; h.ui.syncContext(); assert.equal(h.$('selected-text-preview').open, false); assert.equal(h.ui.hasFiles(), false);
  refreshed.ui.carry('a', 'b', { move: true });
  assert.equal(refreshed.ui.snapshot('a').items.length, 0);
  assert.equal(refreshed.ui.snapshot('b').items[0].text, 'later');
  refreshed.ui.restore(sent); assert.equal(refreshed.ui.snapshot().items[0].text, selected().text);
});

test('unavailable services preserve restored drafts and cannot add selections; the per-message bound is enforced', () => {
  const h = harness(); h.ui.add(selected()); h.current.supported = false;
  assert.equal(h.ui.add(selected('new')), 'unavailable'); assert.equal(h.ui.hasFiles(), true);
  h.current.supported = true;
  for (let i = 1; i < 32; i++) assert.equal(h.ui.add(selected('selection ' + i)), 'added');
  assert.equal(h.ui.add(selected('overflow')), 'full'); assert.equal(h.ui.snapshot().items.length, 32);
});

test('identical text at different columns remains distinct when adding or carrying drafts', () => {
  const h = harness(), first = selected('echo'), second = selected('echo');
  first.source.range = { start: { line: 0, character: 0 }, end: { line: 0, character: 4 } };
  second.source.range = { start: { line: 0, character: 5 }, end: { line: 0, character: 9 } };
  assert.equal(h.ui.add(first), 'added');
  assert.equal(h.ui.add(second), 'added');
  assert.equal(h.ui.add(second), 'existing');
  h.current.key = 'b'; h.ui.syncContext(); h.ui.add(second);
  h.ui.carry('a', 'b');
  assert.deepEqual(plain(h.ui.snapshot().items.map(item => item.source.range)), [first.source.range, second.source.range]);
});

test('storage failure retains source in memory and guards leaving until drafts are saved or removed', () => {
  const storage = new Map(); let failing = true;
  const originalSet = storage.set.bind(storage);
  storage.set = (key, value) => { if (failing) throw new Error('quota exceeded'); return originalSet(key, value); };
  const h = harness(storage);
  const leaving = () => {
    const event = { preventDefault() { this.prevented = true; } };
    h.listeners.get('beforeunload')(event); return event;
  };
  h.ui.add(selected());
  assert.equal(h.ui.snapshot().items[0].text, selected().text);
  assert.match(h.notices[0], /无法保存/);
  h.current.key = 'b'; h.ui.syncContext();
  assert.equal(leaving().prevented, true);
  failing = false; h.ui.restore(h.ui.snapshot('a'));
  assert.equal(leaving().prevented, undefined);
  failing = true; h.ui.add(selected('unsaved'));
  assert.equal(leaving().prevented, true);
  h.$('composer-selected-text').children[0].children[1].click();
  assert.equal(leaving().prevented, undefined);
});
