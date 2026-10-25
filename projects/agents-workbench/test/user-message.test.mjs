import test from 'node:test';
import assert from 'node:assert/strict';
import { createUserMessageText } from '../public/user-message.mjs';

function harness(t) {
  const events = new Map();
  let resized, disconnected = false, holds = 0;
  class Element {
    constructor() { this.children = []; this.attributes = new Map(); this.listeners = new Map(); this.style = {}; this.textContent = ''; this.clientWidth = 240; this.scrollHeight = 20; }
    classList = { toggle() {} };
    append(...children) { this.children.push(...children); }
    setAttribute(name, value) { this.attributes.set(name, value); }
    addEventListener(name, fn) { this.listeners.set(name, fn); }
  }
  const globals = {
    document: { createElement: () => new Element() },
    window: { getComputedStyle: () => ({ fontSize: '14px', lineHeight: '22px' }),
      addEventListener: (name, fn) => events.set(name, fn), removeEventListener: name => events.delete(name) },
    ResizeObserver: class { constructor(fn) { resized = fn; } observe() {} disconnect() { disconnected = true; } },
  };
  const previous = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => { for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  } });
  const view = createUserMessageText({ holdViewport: () => holds++ });
  const [preview, ellipsis, toggle] = view.element.children, body = preview.children[0];
  return { ...view, preview, ellipsis, toggle, body, events, resize: () => resized(), click: () => toggle.listeners.get('click')(),
    holds: () => holds, disconnected: () => disconnected };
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
  assert.equal(h.toggle.attributes.get('aria-expanded'), 'true'); assert.equal(h.ellipsis.hidden, true);
  h.update(text); h.resize(); assert.equal(h.body.textContent, text, 'same revision and resize retain expansion');
  h.click(); assert.equal(h.body.textContent, text.slice(0, 10240));
  assert.equal(h.toggle.attributes.get('data-markdown-copy'), 'exclude');
});

test('expanded state belongs to exact text and text updates cannot inherit a previous expansion', t => {
  const h = harness(t), a = 'A'.repeat(11000), b = 'B'.repeat(11000);
  h.update(a); h.click(); h.update(b);
  assert.equal(h.body.textContent.length, 10240); assert.equal(h.toggle.attributes.get('aria-expanded'), 'false');
  h.update(a); assert.equal(h.body.textContent, a, 'native remembered text identity');
  h.update('短消息'); assert.equal(h.body.textContent, '短消息'); assert.equal(h.toggle.hidden, true);
});

test('print expands all text and restores the previous user choice afterwards; disposal cancels observers', t => {
  const h = harness(t), text = '完整打印\n'.repeat(2500);
  h.update(text); h.events.get('beforeprint')();
  assert.equal(h.body.textContent, text); assert.equal(h.toggle.hidden, true); assert.equal(h.ellipsis.hidden, true);
  h.events.get('afterprint')(); assert.equal(h.body.textContent.length, 10240); assert.equal(h.toggle.hidden, false);
  h.click(); h.events.get('beforeprint')(); h.events.get('afterprint')(); assert.equal(h.body.textContent, text);
  h.dispose(); assert.equal(h.disconnected(), true); assert.equal(h.events.size, 0);
  h.update('不应更新'); assert.equal(h.body.textContent, text);
});
