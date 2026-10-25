import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadReactModule } from './load-react.mjs';
import { createMessageEditor } from '../public/message-editor.mjs';
import { createThreadState, mergeSnapshot } from '../public/state.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
});
const { createMessageEditorForm } = await loadReactModule(new URL('../src/MessageEditor.tsx', import.meta.url));
const { flushSync } = await import('react-dom');
dom.window.HTMLElement.prototype.fire = function(type, options = {}) {
  const Event = type === 'keydown' ? dom.window.KeyboardEvent : type.startsWith('composition') ? dom.window.CompositionEvent : dom.window.Event;
  const event = new Event(type, { bubbles: true, cancelable: true, ...options });
  if (options.preventDefault) {
    const prevent = event.preventDefault.bind(event);
    event.preventDefault = () => { options.preventDefault(); prevent(); };
  }
  if (options.defaultPrevented) event.preventDefault();
  flushSync(() => this.dispatchEvent(event));
};

const settle = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; }
function harness(t, storage = new Map(), initialContext = {}) {
  const state = createThreadState('thread'), item = { id: 'item', type: 'userMessage', content: [{ type: 'text', text: 'original' }] };
  mergeSnapshot(state, { thread: { status: { type: 'idle' } }, turns: [{ id: 'turn', status: 'completed', items: [item] }] });
  const current = { threadId: 'thread', state, supported: true, steeredSupported: true, connected: true, generation: 1, ...initialContext };
  const recovery = document.createElement('div'), article = document.createElement('article'), actions = document.createElement('div');
  article.append(actions); document.body.append(article, recovery);
  const view = { element: article, actions: { element: actions, hasText: true } }, calls = [], notices = [], histories = [], holds = [];
  let sendRule = event => event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;
  let respond = async (path, options) => ({ clientUserMessageId: options?.body?.clientUserMessageId || calls.find(call => call.options?.body)?.options.body.clientUserMessageId,
    status: 'accepted', sentTurnId: 'new-turn', historyReverted: true });
  let submission;
  const editor = createMessageEditor({ $: () => recovery, context: () => current,
    holdViewport: () => holds.push(current.threadId),
    createForm: (text, actions) => createMessageEditorForm(text, { ...actions, onSubmit: () => { submission = actions.onSubmit(); } }),
    shouldSend: (event, text) => sendRule(event, text),
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    api: async (path, options) => { calls.push({ path, options }); return respond(path, options); },
    onHistoryChanged: id => { histories.push(id); }, showNotice: text => notices.push(text) });
  const sync = () => { editor.updateItem(view, item, 'turn', 'thread'); editor.syncContext(); };
  sync();
  const form = () => article.querySelector('form') || recovery.querySelector('form');
  const edit = text => { const input = form().children[0]; Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value').set.call(input, text); input.fire('input'); };
  t.after(() => { editor.dispose(); article.remove(); recovery.remove(); });
  return { editor, current, article, view, calls, notices, histories, holds, storage, recovery, sync, form, edit,
    begin() { view.editButton.click(); }, submit: () => { form().fire('submit'); return submission; }, respond: fn => { respond = fn; },
    sendRule: fn => { sendRule = fn; } };
}

test('editing is inline, cancellation preserves conversation content, and IME Enter never sends', t => {
  const h = harness(t); h.begin();
  assert.equal(h.form().parentElement.parentElement, h.article); assert.equal(h.form().children[0].value, 'original');
  const originalForm = h.form(), originalInput = h.form().children[0]; h.sync(); h.sync();
  assert.equal(h.form(), originalForm); assert.equal(h.form().children[0], originalInput, 'unchanged renders preserve the focused editor DOM');
  h.edit('new text'); h.form().children[0].fire('keydown', { key: 'Enter', isComposing: true });
  assert.equal(h.calls.length, 0);
  h.form().children[0].fire('keydown', { key: 'Escape' });
  assert.equal(h.editor.pending('thread'), false); assert.equal(h.calls.length, 0);
  assert.equal(h.current.state.turns.get('turn').items.get('item').content[0].text, 'original');
});

test('editing uses the shared send rule with its own text and follows preference changes while open', async t => {
  const h = harness(t), seen = [], prevented = [];
  h.begin(); h.edit('first line\nsecond line');
  h.sendRule((event, text) => { seen.push({ key: event.key, text }); return Boolean(event.ctrlKey || event.metaKey); });
  h.form().children[0].fire('keydown', { key: 'Enter', preventDefault: () => prevented.push('newline') });
  assert.equal(h.calls.length, 0); assert.deepEqual(prevented, []);
  assert.deepEqual(seen, [{ key: 'Enter', text: 'first line\nsecond line' }]);
  h.sendRule(event => event.key === 'Enter' && !event.shiftKey);
  h.form().children[0].fire('keydown', { key: 'Enter', shiftKey: true, preventDefault: () => prevented.push('shift') });
  assert.equal(h.calls.length, 0); assert.deepEqual(prevented, []);
  h.form().children[0].fire('keydown', { key: 'Enter', preventDefault: () => prevented.push('send') });
  await settle(); assert.equal(h.calls.length, 1); assert.deepEqual(prevented, ['send']);
  assert.equal(h.calls[0].options.body.text, 'first line\nsecond line');
});

test('modified Enter cannot send during composition or after a nested handler consumed the key', async t => {
  const h = harness(t); let checks = 0;
  h.begin(); h.edit('中文编辑'); h.sendRule(() => { checks++; return true; });
  const input = h.form().children[0], enter = { key: 'Enter', ctrlKey: true };
  input.fire('compositionstart');
  input.fire('keydown', enter); input.fire('keydown', { key: 'Escape' });
  assert.equal(h.editor.pending('thread'), true);
  input.fire('compositionend');
  for (const detail of [{ isComposing: true }, { keyCode: 229 }, { defaultPrevented: true }]) input.fire('keydown', { ...enter, ...detail });
  assert.equal(checks, 0); assert.equal(h.calls.length, 0);
  input.fire('keydown', enter); await settle();
  assert.equal(checks, 1); assert.equal(h.calls.length, 1);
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
  assert.deepEqual(h.histories, ['thread'], 'the first rejection shows the reverted history');
  const first = h.calls[0].options.body;
  h.respond(async (path, options) => ({ ...options.body, status: 'accepted', sentTurnId: 'sent', historyReverted: true }));
  await h.submit(); assert.deepEqual(h.calls[1].options.body, first); assert.equal(h.editor.pending('thread'), false);
  assert.deepEqual(h.histories, ['thread', 'thread'], 'retry acceptance loads the newly started turn');
});

test('busy, disconnected, old-service and changed-message states hide editing and prevent writes', async t => {
  const h = harness(t);
  for (const field of ['busy', 'loading', 'submissionPending']) { h.current[field] = true; h.sync(); assert.equal(h.view.editButton.hidden, true); h.current[field] = false; }
  for (const field of ['supported', 'connected']) { h.current[field] = false; h.sync(); assert.equal(h.view.editButton.hidden, true); h.current[field] = true; }
  h.sync(); h.begin(); h.edit('retained'); h.current.state.thread.status.type = 'active';
  await h.submit(); assert.equal(h.calls.length, 0); assert.equal(h.editor.pending('thread'), true);
});

test('the original editor opens after steering and stays hidden on an older backend', t => {
  const h = harness(t), turn = h.current.state.turns.get('turn');
  turn.order.push('work', 'steer');
  turn.items.set('work', { id: 'work', type: 'agentMessage', text: 'work' });
  turn.items.set('steer', { id: 'steer', type: 'userMessage', content: [{ type: 'text', text: 'steered' }] });
  h.sync(); assert.equal(h.view.editButton.hidden, false);
  h.current.steeredSupported = false; h.sync(); assert.equal(h.view.editButton.hidden, true);
  h.current.steeredSupported = true; h.sync(); h.begin();
  assert.equal(h.form().children[0].value, 'original'); assert.equal(h.calls.length, 0);
});

test('a stale read result from an earlier connection cannot release the pending edit', async t => {
  const h = harness(t); h.begin(); h.respond(async () => { throw new Error('lost'); }); await h.submit();
  const response = deferred(); h.respond(() => response.promise);
  const checking = h.editor.reconcile('thread'); h.current.generation++;
  response.resolve({ clientUserMessageId: h.calls[0].options.body.clientUserMessageId, status: 'accepted', sentTurnId: 'sent', historyReverted: true });
  await checking; assert.equal(h.editor.pending('thread'), true);
});

test('a restored editor waits for history loading before revealing itself and suspends bottom-follow', t => {
  const frames = [];
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: callback => { frames.push(callback); return frames.length; } });
  t.after(() => { if (descriptor) Object.defineProperty(globalThis, 'requestAnimationFrame', descriptor); else delete globalThis.requestAnimationFrame; });
  const storage = new Map([['agents:message-edits', JSON.stringify([{ threadId: 'thread', turnId: 'turn', itemId: 'item', text: '恢复的中文草稿', phase: 'editing' }])]]);
  const h = harness(t, storage, { loading: true }), form = h.form(), reveals = [];
  h.article.className = 'conversation-scroll';
  Object.defineProperty(h.article, 'clientHeight', { value: 220 });
  Object.defineProperty(form, 'offsetHeight', { value: 120 });
  form.getClientRects = () => [{ top: -600, bottom: -480 }];
  form.getBoundingClientRect = () => ({ top: -600, bottom: -480 });
  h.article.getBoundingClientRect = () => ({ top: 60, bottom: 280 });
  form.scrollIntoView = options => reveals.push(options);
  frames.splice(0).forEach(callback => callback());
  assert.deepEqual(reveals, []); assert.deepEqual(h.holds, []);
  h.current.loading = false; h.sync();
  frames.splice(0).forEach(callback => callback());
  assert.deepEqual(reveals, [{ block: 'nearest', inline: 'nearest' }]); assert.deepEqual(h.holds, ['thread']);
  assert.equal(h.form(), form); assert.equal(form.querySelector('textarea').value, '恢复的中文草稿');
  h.sync(); frames.splice(0).forEach(callback => callback());
  assert.equal(reveals.length, 1, 'ordinary context updates do not pull the reader back to the editor');
  assert.deepEqual(h.calls, []);
});
