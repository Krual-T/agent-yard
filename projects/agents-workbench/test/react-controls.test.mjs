import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadReactModule } from './load-react.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
});
const { createElement, Fragment } = await import('react');
const { createRoot } = await import('react-dom/client');
const { flushSync } = await import('react-dom');
const { Control, Prompt, renderControls, syncPrompt } = await loadReactModule(new URL('../src/controls.tsx', import.meta.url));
const { Workbench } = await loadReactModule(new URL('../src/Workbench.tsx', import.meta.url));

function mount(t, component) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  t.after(() => { flushSync(() => root.unmount()); container.remove(); });
  flushSync(() => root.render(component));
  return container;
}

test('React keeps Chinese composition and the caret when unrelated turn controls change, and restores programmatic drafts', t => {
  const container = mount(t, createElement(Fragment, null,
    createElement(Control, { id: 'send', as: 'button', disabled: true }, createElement('span', null, '↑')),
    createElement(Prompt)));
  const prompt = container.querySelector('textarea'), button = container.querySelector('button'), icon = button.firstChild;
  prompt.focus();
  prompt.dispatchEvent(new dom.window.CompositionEvent('compositionstart', { bubbles: true, data: '' }));
  Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value').set.call(prompt, '中文草稿');
  prompt.dispatchEvent(new dom.window.InputEvent('input', { bubbles: true, data: '中文草稿', isComposing: true }));
  prompt.setSelectionRange(2, 2);
  renderControls({ send: { disabled: false }, 'turn-state': { text: '正在执行' } });
  assert.equal(prompt.value, '中文草稿');
  assert.equal(prompt.selectionStart, 2);
  assert.equal(button.disabled, false);
  assert.equal(button.firstChild, icon);
  prompt.dispatchEvent(new dom.window.CompositionEvent('compositionend', { bubbles: true, data: '中文草稿' }));
  syncPrompt('另一段对话的草稿');
  assert.equal(container.querySelector('textarea'), prompt);
  assert.equal(prompt.value, '另一段对话的草稿');
  syncPrompt('中文草稿');
  assert.equal(prompt.value, '中文草稿');
});

test('the React shell mounts every existing controller anchor once and leaves integration slots empty', t => {
  const errors = [];
  t.mock.method(console, 'error', (...args) => errors.push(args.join(' ')));
  const container = mount(t, createElement(Workbench));
  const ids = [...container.querySelectorAll('[id]')].map(element => element.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['prompt', 'conversation', 'thread-list', 'requests', 'files-pane', 'agent-preview', 'permission-picker', 'model-picker']) {
    assert.ok(container.querySelector('#' + id), id);
  }
  assert.equal(container.querySelector('#conversation').children.length, 0);
  assert.equal(container.querySelector('#thread-list').children.length, 0);
  assert.deepEqual(errors, []);
});
