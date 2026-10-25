import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadReactModule } from './load-react.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
});
const { createUserMessageText } = await loadReactModule(new URL('../src/UserMessage.tsx', import.meta.url));
const { flushSync } = await import('react-dom');

function harness(t) {
  const observers = new Set(), errors = [];
  let holds = 0;
  t.mock.method(console, 'error', (...args) => errors.push(args.join(' ')));
  t.mock.method(dom.window, 'getComputedStyle', () => ({ fontSize: '14px', lineHeight: '22px' }));
  const observerDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver');
  Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: class {
    constructor(callback) { this.callback = callback; }
    observe() { observers.add(this); }
    disconnect() { observers.delete(this); }
  } });
  t.after(() => { if (observerDescriptor) Object.defineProperty(globalThis, 'ResizeObserver', observerDescriptor); else delete globalThis.ResizeObserver; });
  const view = createUserMessageText({ holdViewport: () => holds++ });
  document.body.append(view.element);
  const [preview, ellipsis, toggle] = view.element.children, body = preview.children[0];
  for (const [key, value] of [['clientWidth', 240], ['scrollHeight', 20]]) Object.defineProperty(body, key, { configurable: true, writable: true, value });
  const events = new Map(['beforeprint', 'afterprint'].map(name => [name, () => window.dispatchEvent(new dom.window.Event(name))]));
  t.after(() => { view.dispose(); view.element.remove(); assert.equal(observers.size, 0); assert.deepEqual(errors, []); });
  return { ...view, preview, ellipsis, toggle, body, events,
    resize: () => flushSync(() => { for (const observer of [...observers]) observer.callback(); }),
    click: () => flushSync(() => toggle.click()), holds: () => holds, disconnected: () => observers.size === 0 };
}

test('user messages use native measured 20-line threshold and ignore detached zero-width content', t => {
  const h = harness(t); h.body.clientWidth = 0; h.body.scrollHeight = 500;
  h.update('长正文'); assert.equal(h.toggle.hidden, true);
  h.body.clientWidth = 240; h.resize();
  assert.equal(h.toggle.hidden, false); assert.equal(h.preview.style.maxHeight, '19lh'); assert.equal(h.ellipsis.hidden, false);
  h.body.scrollHeight = 441; h.resize(); assert.equal(h.toggle.hidden, true, 'native one-pixel tolerance');
  h.body.scrollHeight = 442; h.resize(); assert.equal(h.toggle.hidden, false);
  h.body.scrollHeight = 440; h.resize(); assert.equal(h.toggle.hidden, true, 'wider layout can fit all content');
});

test('very long text renders a bounded preview, expansion returns exact text including whitespace', t => {
  const h = harness(t), text = '  中文👋\n'.repeat(2400) + '尾部  ';
  h.update(text);
  assert.equal(h.body.textContent, text.slice(0, 10240)); assert.equal(h.toggle.hidden, false);
  h.click(); assert.equal(h.holds(), 1); assert.equal(h.body.textContent, text);
  assert.equal(h.toggle.getAttribute('aria-expanded'), 'true'); assert.equal(h.ellipsis.hidden, true);
  h.update(text); h.resize(); assert.equal(h.body.textContent, text, 'same revision and resize retain expansion');
  h.click(); assert.equal(h.body.textContent, text.slice(0, 10240));
  assert.equal(h.toggle.getAttribute('data-markdown-copy'), 'exclude');
});

test('expanded state belongs to exact text and text updates cannot inherit a previous expansion', t => {
  const h = harness(t), a = 'A'.repeat(11000), b = 'B'.repeat(11000);
  h.update(a); h.click(); h.update(b);
  assert.equal(h.body.textContent.length, 10240); assert.equal(h.toggle.getAttribute('aria-expanded'), 'false');
  h.update(a); assert.equal(h.body.textContent, a, 'native remembered text identity');
  h.update('短消息'); assert.equal(h.body.textContent, '短消息'); assert.equal(h.toggle.hidden, true);
});

test('print expands all text and restores the previous user choice afterwards; disposal cancels observers', t => {
  const h = harness(t), text = '完整打印\n'.repeat(2500);
  h.update(text); h.events.get('beforeprint')();
  assert.equal(h.body.textContent, text); assert.equal(h.toggle.hidden, true); assert.equal(h.ellipsis.hidden, true);
  h.events.get('afterprint')(); assert.equal(h.body.textContent.length, 10240); assert.equal(h.toggle.hidden, false);
  h.click(); h.events.get('beforeprint')(); h.events.get('afterprint')(); assert.equal(h.body.textContent, text);
  h.dispose(); assert.equal(h.disconnected(), true); assert.equal(h.element.children.length, 0);
  h.events.get('beforeprint')(); h.events.get('afterprint')();
  h.update('不应更新'); assert.equal(h.body.textContent, text);
});
