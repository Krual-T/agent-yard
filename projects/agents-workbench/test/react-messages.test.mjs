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
const { createMessageView } = await loadReactModule(new URL('../src/Message.tsx', import.meta.url));
const { createMessageEditorForm } = await loadReactModule(new URL('../src/MessageEditor.tsx', import.meta.url));
const { flushSync } = await import('react-dom');
const settle = () => new Promise(resolve => setImmediate(resolve));

function message(t, type, options = {}) {
  const errors = [];
  t.mock.method(console, 'error', (...args) => errors.push(args.join(' ')));
  const view = createMessageView({ id: 'item', type, readOnly: false, showNotice() {}, openMenu() {},
    openPlan() {}, downloadPlan() {}, implementPlan() {}, ...options });
  document.body.append(view.element);
  t.after(() => { view.disposeMessage(); view.element.remove(); assert.deepEqual(errors, []); });
  return view;
}

test('React answer controls retain their body, code viewport and a pending copy through unrelated updates', { timeout: 5000 }, async t => {
  let acknowledge;
  const writes = [];
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'node.js', clipboard: { writeText: text => {
    writes.push(text); return new Promise(resolve => { acknowledge = resolve; });
  } } } });
  t.after(() => Object.defineProperty(globalThis, 'navigator', navigatorDescriptor));
  const view = message(t, 'agentMessage');
  const pre = document.createElement('pre'); pre.textContent = 'const value = "中文";';
  view.content.append(pre); pre.scrollLeft = 87; pre.scrollTop = 23;
  view.renderMessage({ copyText: null, showMore: false });
  assert.equal(view.actions.element.hidden, true);
  view.renderMessage({ copyText: '完整回答', showMore: true });
  const button = view.element.querySelector('.message-copy');
  flushSync(() => button.click());
  assert.deepEqual(writes, ['完整回答']); assert.equal(button.disabled, true);
  view.renderMessage({ copyText: '完整回答', showMore: true });
  assert.equal(view.content.firstChild, pre);
  assert.equal(pre.scrollLeft, 87); assert.equal(pre.scrollTop, 23);
  assert.equal(view.element.querySelector('.message-copy'), button);
  acknowledge(); await settle();
  assert.equal(button.getAttribute('aria-label'), '已复制');
});

test('the real edit controller mounts in the React slot and preserves Chinese draft, focus and selection during message updates', t => {
  const view = message(t, 'userMessage');
  const state = createThreadState('thread'), item = { id: 'item', type: 'userMessage', content: [{ type: 'text', text: '原始消息' }] };
  mergeSnapshot(state, { thread: { status: { type: 'idle' } }, turns: [{ id: 'turn', status: 'completed', items: [item] }] });
  const context = { threadId: 'thread', state, supported: true, steeredSupported: true, connected: true, generation: 1 };
  const recovery = document.createElement('div'); document.body.append(recovery);
  t.after(() => recovery.remove());
  const storage = new Map(), calls = [];
  const editor = createMessageEditor({ $: () => recovery, context: () => context, shouldSend: () => false, createForm: createMessageEditorForm,
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    api: (...args) => { calls.push(args); throw new Error('this check must not send'); },
    onChange: () => editor.updateItem(view, item, 'turn', 'thread'), showNotice() {} });
  view.actions.update('原始消息'); editor.updateItem(view, item, 'turn', 'thread');
  view.element.querySelector('.message-edit').click();
  const form = view.element.querySelector('form'), input = form.querySelector('textarea');
  assert.equal(form.parentElement.parentElement.className, 'message-editor-slot');
  Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value').set.call(input, '编辑中的中文草稿');
  flushSync(() => input.dispatchEvent(new dom.window.Event('input', { bubbles: true })));
  input.focus(); input.setSelectionRange(3, 5);
  view.renderMessage({ copyText: '原始消息', showMore: false });
  editor.updateItem(view, item, 'turn', 'thread'); editor.syncContext();
  assert.equal(view.element.querySelector('form'), form);
  assert.equal(document.activeElement, input);
  assert.equal(input.value, '编辑中的中文草稿');
  assert.equal(input.selectionStart, 3); assert.equal(input.selectionEnd, 5);
  assert.equal(view.actions.element.hidden, true); assert.equal(recovery.hidden, true);
  form.querySelector('button').click();
  assert.equal(editor.pending('thread'), false);
  assert.equal(view.element.querySelector('form'), null);
  assert.equal(view.actions.element.hidden, false);
  assert.equal(view.element.classList.contains('is-editing'), false);
  assert.deepEqual(calls, []);
});

test('read-only message views keep copy and omit main-conversation actions', t => {
  for (const type of ['userMessage', 'agentMessage']) {
    const view = message(t, type, { readOnly: true });
    view.renderMessage({ copyText: '只读内容', showMore: false });
    assert.equal(view.element.querySelector('.message-copy').hidden, false);
    assert.equal(view.element.querySelector('.message-edit'), null);
    assert.equal(view.element.querySelector('.message-more'), null);
  }
});
