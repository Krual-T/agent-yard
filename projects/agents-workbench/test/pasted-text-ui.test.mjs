import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { pastedTextPreview, canRestorePastedText } from '../public/pasted-text.mjs';

const source = (await readFile(new URL('../public/pasted-text.mjs', import.meta.url), 'utf8')).replace(/^export /gm, '');
const tick = () => new Promise(resolve => setImmediate(resolve));
const plain = value => JSON.parse(JSON.stringify(value));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const metadata = text => { const id = randomUUID(); return { id, path: `/codex/attachments/${id}/pasted-text.txt`, preview: pastedTextPreview(text), characterCount: text.length }; };
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.events = new Map(); this.dataset = {}; this.value = ''; this.selectionStart = this.selectionEnd = 0; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; this.text = ''; }
  set textContent(text) { this.text = String(text); this.children = []; }
  get textContent() { return this.text || this.children.map(child => child.textContent).join(''); }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, handler) { this.events.set(name, handler); }
  fire(name, event = {}) { return this.events.get(name)?.(event); }
  dispatchEvent(event) { return this.fire(event.type, event); }
  showModal() { this.open = true; }
  close() { this.open = false; this.fire('close'); }
  focus() { this.focused = true; }
  setRangeText(text, start, end) { this.value = this.value.slice(0, start) + text + this.value.slice(end); this.selectionStart = this.selectionEnd = start + text.length; }
}
function harness(storage = new Map()) {
  const elements = new Map(), events = new Map(), calls = [], documents = new Map(), notices = [];
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element(id)); return elements.get(id); };
  const context = { key: 'thread-a', supported: true, loading: false };
  let transport = async (path, options) => {
    if (options?.body) { const data = metadata(options.body.text); documents.set(data.id, { ...data, text: options.body.text }); return data; }
    return documents.get(path.split('/').at(-1));
  };
  const sandbox = { document: { createElement: tag => new Element(tag) }, crypto: { randomUUID },
    Event: class { constructor(type) { this.type = type; } },
    window: { addEventListener: (name, handler) => events.set(name, handler) },
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
  vm.createContext(sandbox); vm.runInContext(source, sandbox);
  const pasted = sandbox.createPastedTexts({ $, context: () => context, showNotice: message => notices.push(message),
    api: (path, options) => { calls.push({ path, options }); return transport(path, options); } });
  pasted.syncContext();
  const paste = (text, extra = {}) => {
    const event = { clipboardData: { getData: () => text, files: [] }, preventDefault() { this.defaultPrevented = true; }, ...extra };
    $('prompt').fire('paste', event); return event;
  };
  const cards = () => $('composer-pasted-texts').children;
  const button = (card, className) => [card, ...card.children, ...card.children.flatMap(child => child.children)].find(element => element.className === className);
  return { $, context, pasted, paste, cards, button, calls, storage, documents, notices,
    transport: fn => { transport = fn; },
    click: (card, name) => { const found = button(card, name); if (!found?.disabled) return found?.fire('click'); },
    unload() { const event = { preventDefault() { this.prevented = true; } }; events.get('beforeunload')(event); return event; } };
}

test('clipboard conversion starts at 5000 UTF-16 characters and leaves short, image and old-service pastes to the existing editor', async () => {
  const h = harness();
  assert.equal(h.paste('a'.repeat(4999)).defaultPrevented, undefined); assert.equal(h.calls.length, 0);
  assert.equal(h.paste('a'.repeat(5000), { defaultPrevented: true }).defaultPrevented, true); assert.equal(h.calls.length, 0);
  assert.equal(h.paste('a'.repeat(5000), { clipboardData: { getData: () => 'a'.repeat(5000), files: [{}] } }).defaultPrevented, undefined);
  h.context.supported = false; assert.equal(h.paste('a'.repeat(5000)).defaultPrevented, undefined); h.context.supported = true;
  h.$('prompt').value = 'existing request';
  assert.equal(h.paste('😀'.repeat(2500)).defaultPrevented, true); assert.equal(h.pasted.pending(), true); await tick();
  assert.equal(h.calls.length, 1); assert.equal(h.pasted.pending(), false); assert.equal(h.$('prompt').value, 'existing request');
  assert.equal(h.pasted.snapshot().items[0].characterCount, 5000);
});

test('ready references survive refresh without storing source text; acknowledgement clears only the submitted item in both carried scopes', async () => {
  const h = harness(), secret = 'unsent source '.repeat(500);
  h.paste(secret); await tick();
  const submitted = plain(h.pasted.snapshot());
  assert.equal(h.storage.get('agents:pasted-text:thread-a').includes(secret), false);
  h.pasted.carry('thread-a', 'thread-b'); h.context.key = 'thread-b'; h.pasted.syncContext();
  h.paste('newer input '.repeat(500)); await tick();
  const refreshed = harness(h.storage); refreshed.context.key = 'thread-b'; refreshed.pasted.syncContext();
  assert.equal(refreshed.cards().length, 2);
  refreshed.pasted.clear({ ...submitted, scope: 'thread-b', sourceScope: 'thread-a' });
  assert.equal(refreshed.cards().length, 1); assert.match(refreshed.cards()[0].textContent, /newer input/);
  refreshed.context.key = 'thread-a'; refreshed.pasted.syncContext(); assert.equal(refreshed.pasted.hasFiles(), false);
});

test('failed large uploads retain exact original text for retry or restoration even above the normal restore limit', async () => {
  const h = harness(), text = 'α\r\n'.repeat(9000);
  h.transport(async () => { throw new Error('offline'); });
  h.paste(text); await tick();
  assert.equal(h.pasted.pending(), true); assert.equal(h.unload().prevented, true);
  assert.equal(h.cards()[0].dataset.state, 'error');
  h.$('prompt').value = 'before after'; h.$('prompt').selectionStart = h.$('prompt').selectionEnd = 7;
  await h.click(h.cards()[0], 'pasted-text-restore');
  assert.equal(h.$('prompt').value, 'before ' + text + 'after'); assert.equal(h.pasted.hasFiles(), false);
  assert.equal(h.unload().prevented, undefined);
});

test('refresh during queue attachment metadata loading recovers the restore action from its saved reference', async () => {
  const h = harness(), pending = deferred(), text = '队列材料\n'.repeat(1200), data = metadata(text);
  h.context.key = 'thread-b'; h.pasted.syncContext(); h.transport(() => pending.promise);
  h.pasted.restore({ scope: 'thread-b', items: [{ id: randomUUID(), attachmentId: data.id, path: data.path, preview: data.preview }] });
  assert.equal(h.button(h.cards()[0], 'pasted-text-restore'), undefined);
  const refreshed = harness(h.storage);
  refreshed.documents.set(data.id, { ...data, text });
  refreshed.context.key = 'thread-b'; refreshed.pasted.syncContext(); await tick();
  assert.equal(refreshed.pasted.snapshot().items[0].characterCount, text.length);
  assert.ok(refreshed.button(refreshed.cards()[0], 'pasted-text-restore'));
  await refreshed.click(refreshed.cards()[0], 'pasted-text-restore');
  assert.equal(refreshed.$('prompt').value, text); assert.equal(refreshed.pasted.hasFiles(), false);
});

test('a delayed upload follows a moved draft, while removal during upload cannot resurrect the card', async () => {
  const h = harness(), pending = deferred(), text = 'a'.repeat(5000);
  h.transport(() => pending.promise); h.paste(text);
  h.pasted.carry('thread-a', 'thread-b', { move: true }); h.context.key = 'thread-b'; h.pasted.syncContext();
  pending.resolve(metadata(text)); await tick(); assert.equal(h.pasted.pending(), false); assert.equal(h.cards().length, 1);
  h.context.key = 'thread-a'; h.pasted.syncContext(); assert.equal(h.cards().length, 0);
  const removed = deferred(); h.transport(() => removed.promise); h.paste(text);
  h.click(h.cards()[0], 'pasted-text-remove'); removed.resolve(metadata(text)); await tick();
  assert.equal(h.pasted.hasFiles(), false);
});

test('restore uses the current selection and ignores late reads after switching away and back or replacing a draft', async () => {
  const h = harness(), text = '材料\n'.repeat(2000); h.paste(text); await tick();
  const pending = deferred(); h.transport(() => pending.promise);
  const restoring = h.click(h.cards()[0], 'pasted-text-restore');
  h.context.key = 'thread-b'; h.pasted.syncContext(); h.context.key = 'thread-a'; h.pasted.syncContext();
  h.$('prompt').value = 'new text'; pending.resolve({ text, characterCount: text.length }); await restoring;
  assert.equal(h.$('prompt').value, 'new text'); assert.equal(h.pasted.hasFiles(), true);
  h.transport(async () => ({ text, characterCount: text.length }));
  h.$('prompt').selectionStart = 0; h.$('prompt').selectionEnd = 3;
  await h.click(h.cards()[0], 'pasted-text-restore'); assert.equal(h.$('prompt').value, text + ' text'); assert.equal(h.pasted.hasFiles(), false);
  assert.deepEqual([4999, 5000, 25000, 25001].map(canRestorePastedText), [false, true, true, false]);
});

test('preview failures preserve the card and a closed or replaced preview ignores its late response', async () => {
  const h = harness(), text = 'safe <script>\n'.repeat(500); h.paste(text); await tick();
  const pending = deferred(); h.transport(() => pending.promise);
  const opening = h.pasted.openPreview(h.pasted.snapshot().items[0]);
  h.$('pasted-text-preview').close(); pending.resolve({ text }); await opening;
  assert.equal(h.$('pasted-text-preview-content').textContent, '');
  h.transport(async () => { throw new Error('missing'); }); await h.pasted.openPreview(h.pasted.snapshot().items[0]);
  assert.match(h.$('pasted-text-preview-content').textContent, /读取失败/); assert.equal(h.pasted.hasFiles(), true);
});

test('unavailable session storage keeps ready attachments in memory and warns before discarding their only draft reference', async () => {
  const h = harness(new class extends Map { set() { throw new Error('quota'); } }());
  h.paste('a'.repeat(5000)); await tick();
  assert.equal(h.pasted.pending(), false); assert.equal(h.pasted.hasFiles(), true); assert.equal(h.unload().prevented, true);
});
