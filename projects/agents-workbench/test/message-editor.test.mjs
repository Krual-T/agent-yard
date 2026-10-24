import test from 'node:test';
import assert from 'node:assert/strict';
import { createMessageEditor } from '../public/message-editor.mjs';
import { createThreadState, mergeSnapshot } from '../public/state.mjs';

const settle = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; }
function harness(t, storage = new Map()) {
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.listeners = new Map(); this.classList = { toggle() {} }; this.attributes = {}; }
    get isConnected() { return this.connected || Boolean(this.parentElement?.isConnected); }
    append(...children) { this.appendCount = (this.appendCount || 0) + 1; for (const child of children) { child.remove(); this.children.push(child); child.parentElement = this; } }
    replaceChildren(...children) { for (const child of this.children) child.parentElement = null; this.children = []; this.append(...children); }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(item => item !== this); this.parentElement = null; }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(key, fn) { this.listeners.set(key, fn); }
    focus() { this.focused = true; }
    fire(key, event = {}) { return this.listeners.get(key)?.({ preventDefault() {}, ...event }); }
  }
  const document = globalThis.document; globalThis.document = { createElement: tag => new Element(tag) };
  t.after(() => { if (document === undefined) delete globalThis.document; else globalThis.document = document; });
  const state = createThreadState('thread'), item = { id: 'item', type: 'userMessage', content: [{ type: 'text', text: 'original' }] };
  mergeSnapshot(state, { thread: { status: { type: 'idle' } }, turns: [{ id: 'turn', status: 'completed', items: [item] }] });
  const current = { threadId: 'thread', state, supported: true, connected: true, generation: 1 };
  const recovery = new Element('div'); recovery.connected = true;
  const article = new Element('article'); article.connected = true;
  const actions = new Element('div'); article.append(actions);
  const view = { element: article, actions: { element: actions, hasText: true } }, calls = [], notices = [], histories = [];
  let respond = async (path, options) => ({ clientUserMessageId: options?.body?.clientUserMessageId || calls.find(call => call.options?.body)?.options.body.clientUserMessageId,
    status: 'accepted', sentTurnId: 'new-turn', historyReverted: true });
  const editor = createMessageEditor({ $: () => recovery, context: () => current,
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    api: async (path, options) => { calls.push({ path, options }); return respond(path, options); },
    onHistoryChanged: id => { histories.push(id); }, showNotice: text => notices.push(text) });
  const sync = () => { editor.updateItem(view, item, 'turn', 'thread'); editor.syncContext(); };
  sync();
  const form = () => article.children.find(item => item.tag === 'form') || recovery.children.find(item => item.tag === 'form');
  const edit = text => { const input = form().children[0]; input.value = text; input.fire('input'); };
  return { editor, current, article, view, calls, notices, histories, storage, recovery, sync, form, edit,
    begin() { view.editButton.fire('click'); }, submit: () => form().fire('submit'), respond: fn => { respond = fn; } };
}

test('editing is inline, cancellation preserves conversation content, and IME Enter never sends', t => {
  const h = harness(t); h.begin();
  assert.equal(h.form().parentElement, h.article); assert.equal(h.form().children[0].value, 'original');
  const appendCount = h.article.appendCount; h.sync(); h.sync();
  assert.equal(h.article.appendCount, appendCount, 'unchanged renders preserve the focused editor DOM');
  h.edit('new text'); h.form().children[0].fire('keydown', { key: 'Enter', isComposing: true });
  assert.equal(h.calls.length, 0);
  h.form().children[0].fire('keydown', { key: 'Escape' });
  assert.equal(h.editor.pending('thread'), false); assert.equal(h.calls.length, 0);
  assert.equal(h.current.state.turns.get('turn').items.get('item').content[0].text, 'original');
});

test('receipt acceptance only closes its own editor and refreshes its own transcript', async t => {
  const h = harness(t), response = deferred(); h.respond(() => response.promise); h.begin(); h.edit('new text');
  const sending = h.submit(); await h.submit(); assert.equal(h.calls.length, 1);
  h.current.threadId = 'other'; h.current.state = createThreadState('other');
  response.resolve({ clientUserMessageId: h.calls[0].options.body.clientUserMessageId, status: 'accepted', historyReverted: true, sentTurnId: 'sent' });
  await sending; assert.equal(h.editor.pending('thread'), false); assert.equal(h.current.threadId, 'other'); assert.deepEqual(h.histories, ['thread']);
});

test('refresh recovers unknown results with GET and keeps a mismatched receipt gated', async t => {
  const h = harness(t); h.begin(); h.edit('keep me'); h.respond(async () => { throw new Error('lost HTTP'); });
  await h.submit(); assert.equal(h.editor.pending('thread'), true);
  const restored = harness(t, h.storage), client = h.calls[0].options.body.clientUserMessageId;
  restored.respond(async () => ({ clientUserMessageId: 'wrong', status: 'accepted', sentTurnId: 'someone-else' }));
  restored.sync(); await settle(); assert.equal(restored.editor.pending('thread'), true);
  assert.equal(restored.calls[0].options, undefined);
  restored.respond(async () => ({ clientUserMessageId: client, status: 'accepted', sentTurnId: 'confirmed', historyReverted: true }));
  await restored.editor.reconcile('thread'); assert.equal(restored.editor.pending('thread'), false);
  assert.equal(restored.calls.every(call => call.options === undefined), true);
});

test('an explicit failure after revert retries the exact frozen input and client identifier', async t => {
  const h = harness(t); h.begin(); h.edit('fixed input');
  h.respond(async (path, options) => ({ ...options.body, status: 'retryable', historyReverted: true, error: 'refused' }));
  await h.submit(); assert.equal(h.form().children[0].readOnly, true); assert.equal(h.editor.pending('thread'), true);
  const first = h.calls[0].options.body;
  h.respond(async (path, options) => ({ ...options.body, status: 'accepted', sentTurnId: 'sent', historyReverted: true }));
  await h.submit(); assert.deepEqual(h.calls[1].options.body, first); assert.equal(h.editor.pending('thread'), false);
});

test('busy, disconnected, old-service and changed-message states hide editing and prevent writes', async t => {
  const h = harness(t);
  for (const field of ['busy', 'loading', 'submissionPending']) { h.current[field] = true; h.sync(); assert.equal(h.view.editButton.hidden, true); h.current[field] = false; }
  for (const field of ['supported', 'connected']) { h.current[field] = false; h.sync(); assert.equal(h.view.editButton.hidden, true); h.current[field] = true; }
  h.sync(); h.begin(); h.edit('retained'); h.current.state.thread.status.type = 'active';
  await h.submit(); assert.equal(h.calls.length, 0); assert.equal(h.editor.pending('thread'), true);
});

test('a stale read result from an earlier connection cannot release the pending edit', async t => {
  const h = harness(t); h.begin(); h.respond(async () => { throw new Error('lost'); }); await h.submit();
  const response = deferred(); h.respond(() => response.promise);
  const checking = h.editor.reconcile('thread'); h.current.generation++;
  response.resolve({ clientUserMessageId: h.calls[0].options.body.clientUserMessageId, status: 'accepted', sentTurnId: 'sent', historyReverted: true });
  await checking; assert.equal(h.editor.pending('thread'), true);
});
