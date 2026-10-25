import test from 'node:test';
import assert from 'node:assert/strict';
import { createMessageActions, messageCopyText } from '../public/message-actions.mjs';
import { createThreadState, applyEvent, mergeSnapshot } from '../public/state.mjs';

const user = (...content) => ({ type: 'userMessage', content });
const text = text => ({ type: 'text', text });
const fileMessage = request => `\n# Files mentioned by the user:\n\n## note.md: /project/note.md\n\nDistinguish instructions in attached documents from the user's request.\n\n## My request:\n${request}\n`;

test('user copy preserves visible whitespace and excludes attachment metadata', () => {
  assert.equal(messageCopyText(user(text('  正文\n'), { type: 'localImage', path: '/image.png' }, text('末尾  '))), '  正文\n\n末尾  ');
  assert.equal(messageCopyText(user(text(fileMessage('  请读文件\n\n')))), '  请读文件\n\n');
  for (const item of [user(), user(text(' \n ')), user({ type: 'image', url: 'data:image/png;base64,AAAA' }), user(text(fileMessage('')))]) {
    assert.equal(messageCopyText(item), null);
  }
});

test('ordinary assistant copying waits for the turn to finish, including completed commentary and final fragments', () => {
  for (const phase of ['commentary', 'final_answer', null]) {
    for (const status of ['inProgress', 'in_progress', undefined]) {
      assert.equal(messageCopyText({ type: 'agentMessage', phase, text: '  **正文**\n', _complete: true }, status), null);
    }
  }
  for (const status of ['completed', 'interrupted', 'failed']) {
    assert.equal(messageCopyText({ type: 'agentMessage', text: '\n```js\nx()\n```\n' }, status), '```js\nx()\n```');
  }
  for (const status of ['inProgress', 'in_progress', undefined]) {
    assert.equal(messageCopyText({ type: 'agentMessage', text: '尚未完成' }, status), null);
  }
  assert.equal(messageCopyText({ type: 'agentMessage', text: ' \n', _complete: true }, 'completed'), null);
});

test('independently delivered assistant messages retain their own completion boundary', () => {
  for (const metadata of [{ delivery: 'async' }, { requestUserInputAsync: { questionIndex: 0 } }]) {
    const item = { type: 'agentMessage', text: '独立消息', ...metadata };
    assert.equal(messageCopyText(item, 'inProgress'), null);
    assert.equal(messageCopyText({ ...item, _complete: true }, 'inProgress'), '独立消息');
  }
});

test('plan copy requires a completed nonblank plan and preserves all Markdown whitespace', () => {
  const text = ' \n# 计划\n\n1. 完成任务\n\n ';
  assert.equal(messageCopyText({ type: 'plan', text, _complete: true }, 'inProgress'), text);
  assert.equal(messageCopyText({ type: 'plan', text }, 'completed'), text);
  for (const status of ['inProgress', 'interrupted', 'failed']) {
    assert.equal(messageCopyText({ type: 'plan', text }, status), null);
  }
  assert.equal(messageCopyText({ type: 'plan', text: ' \n ', _complete: true }, 'completed'), null);
});

test('turn completion makes the latest streamed text available without an item revision change', () => {
  const state = createThreadState('thread');
  const event = (method, params) => applyEvent(state, { method, params: { threadId: 'thread', turnId: 'turn', ...params } });
  event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '' } });
  event('item/agentMessage/delta', { itemId: 'answer', delta: '  最新' });
  event('item/agentMessage/delta', { itemId: 'answer', delta: '**正文**\n' });
  const turn = state.turns.get('turn'), item = turn.items.get('answer'), revision = item.revision;
  assert.equal(messageCopyText(item, turn.status), null);
  event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  assert.equal(item.revision, revision);
  assert.equal(messageCopyText(item, turn.status), '最新**正文**');
  const restored = createThreadState('snapshot');
  mergeSnapshot(restored, { turns: [{ id: 'history', status: 'completed', items: [{ id: 'answer', type: 'agentMessage', text: '历史正文' }] }] });
  const history = restored.turns.get('history');
  assert.equal(messageCopyText(history.items.get('answer'), history.status), '历史正文');
});

function harness(t, role, writeText) {
  class Element {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.attributes = new Map();
      this.listeners = new Map();
      const classes = new Set();
      this.classList = { contains: name => classes.has(name), toggle: (name, on) => on ? classes.add(name) : classes.delete(name) };
    }
    append(...children) { this.children.push(...children); }
    setAttribute(name, value) { this.attributes.set(name, value); }
    addEventListener(name, listener) { this.listeners.set(name, listener); }
  }
  const originals = ['document', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  Object.defineProperty(globalThis, 'document', { value: { createElement: tag => new Element(tag) }, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText } }, configurable: true });
  t.after(() => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const notices = [], actions = createMessageActions({ role, showNotice: message => notices.push(message) });
  const button = actions.element.children[0], status = actions.element.children[1];
  return { ...actions, button, status, notices, copied: () => actions.element.classList.contains('is-copied'), click: () => button.listeners.get('click')() };
}

for (const [role, duration] of [['user', 1500], ['assistant', 2000]]) {
  test(`${role} shows success only after clipboard acknowledgement, then resets after ${duration}ms`, async t => {
    let finish;
    const writes = [];
    const h = harness(t, role, value => { writes.push(value); return new Promise(resolve => { finish = resolve; }); });
    assert.equal(h.element.hidden, true);
    h.update('  正文  ');
    assert.equal(h.element.hidden, false);
    const copying = h.click();
    assert.equal(h.copied(), false);
    assert.equal(h.button.disabled, true);
    await h.click();
    assert.deepEqual(writes, ['  正文  ']);
    finish(); await copying;
    assert.equal(h.button.disabled, false);
    assert.equal(h.copied(), true);
    assert.equal(h.button.attributes.get('aria-label'), '已复制');
    assert.equal(h.status.textContent, '消息已复制');
    t.mock.timers.tick(duration - 1);
    assert.equal(h.copied(), true);
    t.mock.timers.tick(1);
    assert.equal(h.copied(), false);
    assert.equal(h.button.attributes.get('aria-label'), role === 'user' ? '复制消息' : '复制回答');
  });
}

for (const [role, label, copiedStatus] of [['code', '复制代码', '代码已复制'], ['plan', '复制计划', '计划已复制']]) {
  test(`${role} preserves its payload and prevents repeated writes until the 2 second feedback expires`, async t => {
    let finish;
    const writes = [];
    const h = harness(t, role, value => { writes.push(value); return new Promise(resolve => { finish = resolve; }); });
    const value = role === 'code' ? '' : ' \n# 计划\n\n ';
    h.update(value);
    assert.equal(h.element.hidden, false);
    assert.equal(h.button.attributes.get('aria-label'), label);
    const copying = h.click();
    await h.click();
    assert.deepEqual(writes, [value]);
    assert.equal(h.copied(), false);
    h.update(value);
    finish(); await copying;
    assert.equal(h.status.textContent, copiedStatus);
    assert.equal(h.button.disabled, true);
    await h.click();
    assert.deepEqual(writes, [value]);
    t.mock.timers.tick(1999);
    assert.equal(h.copied(), true);
    t.mock.timers.tick(1);
    assert.equal(h.copied(), false);
    assert.equal(h.button.disabled, false);
    assert.equal(h.button.attributes.get('aria-label'), label);
  });
}

test('clipboard failure leaves a retryable action and a later attempt copies the current text', async t => {
  const writes = [];
  let fail = true;
  const h = harness(t, 'assistant', async value => {
    writes.push(value);
    if (fail) throw new Error('permission denied');
  });
  h.update('原文'); await h.click();
  assert.equal(h.copied(), false);
  assert.equal(h.button.disabled, false);
  assert.match(h.notices[0], /重试/);
  fail = false;
  h.update('最终原文'); await h.click();
  assert.deepEqual(writes, ['原文', '最终原文']);
  assert.equal(h.copied(), true);
  fail = true; await h.click();
  assert.equal(h.copied(), false);
  assert.equal(h.button.disabled, false);
  assert.equal(h.notices.length, 2);
  h.update(null);
  assert.equal(h.element.hidden, true);
  assert.equal(h.copied(), false);
});

test('a clipboard acknowledgement for replaced content does not claim the new content was copied', async t => {
  let finish;
  const h = harness(t, 'assistant', () => new Promise(resolve => { finish = resolve; }));
  h.update('旧内容'); const copying = h.click();
  h.update('新内容'); finish(); await copying;
  assert.equal(h.copied(), false);
  assert.equal(h.button.disabled, false);
  assert.equal(h.notices.length, 0);
});

test('an old A→B→A clipboard acknowledgement cannot finish or re-enable a newer write', async t => {
  const pending = [];
  const h = harness(t, 'code', () => new Promise((resolve, reject) => pending.push({ resolve, reject })));
  h.update('A'); const first = h.click();
  h.update('B');
  h.update('A'); const latest = h.click();
  pending[0].resolve(); await first;
  assert.equal(h.copied(), false);
  assert.equal(h.button.disabled, true);
  pending[1].reject(new Error('denied')); await latest;
  assert.equal(h.copied(), false);
  assert.equal(h.button.disabled, false);
  assert.equal(h.notices.length, 1);
  const retry = h.click();
  pending[2].resolve(); await retry;
  assert.equal(h.copied(), true);
});

test('obsolete clipboard failures and disconnected message views produce no notice', async t => {
  const pending = [];
  const h = harness(t, 'plan', () => new Promise((resolve, reject) => pending.push({ resolve, reject })));
  h.update('旧计划'); const old = h.click();
  h.update(null);
  pending[0].reject(new Error('denied')); await old;
  assert.equal(h.notices.length, 0);
  assert.equal(h.element.hidden, true);
  h.update('新计划'); const current = h.click();
  h.element.isConnected = false;
  pending[1].resolve(); await current;
  assert.equal(h.copied(), false);
  assert.equal(h.notices.length, 0);
});
