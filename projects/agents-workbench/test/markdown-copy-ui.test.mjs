import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { marked } from 'marked';
import { createMessageActions, messageCopyText } from '../public/message-actions.mjs';
import { turnPresentation, toolGroupLabel, commandActivityLabel } from '../public/turn-presentation.mjs';
import { createThreadState, applyEvent, mergeSnapshot, itemText, reasoningSummary, isRunning, itemOutput, outputTruncated, OUTPUT_LIMIT } from '../public/state.mjs';

const source = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start), last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `application function boundaries: ${start}`);
  return source.slice(first, last);
}
const uiCode = block('function codeFenceOpen(', 'function renderThreads()')
  + block('function activityTitle(', 'function render()');

class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.dataset = {};
    this.className = '';
    this.classList = {
      contains: name => this.className.split(' ').includes(name),
      toggle: (name, on) => {
        const names = new Set(this.className.split(' ').filter(Boolean));
        on ? names.add(name) : names.delete(name);
        this.className = [...names].join(' ');
      },
    };
  }
  append(...children) {
    for (const child of children) {
      if (child.tag === 'fragment') { this.append(...[...child.children]); continue; }
      child.remove(); child.parentElement = this; this.children.push(child);
    }
  }
  remove() {
    if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1);
    this.parentElement = null;
  }
  replaceChildren(...children) { for (const child of [...this.children]) child.remove(); this.append(...children); }
  replaceWith(other) {
    const parent = this.parentElement, index = parent.children.indexOf(this);
    this.remove(); other.remove(); other.parentElement = parent; parent.children.splice(index, 0, other);
  }
  insertBefore(child, before) {
    child.remove(); child.parentElement = this;
    const index = this.children.indexOf(before); this.children.splice(index < 0 ? this.children.length : index, 0, child);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  querySelectorAll(selector) {
    const match = element => {
      if (selector.startsWith('.')) return element.classList.contains(selector.slice(1));
      const [_, tag, attribute] = /^(\w+)(?:\[([^\]]+)\])?$/.exec(selector);
      return element.tag === tag && (!attribute || element.attributes.has(attribute));
    };
    return this.children.flatMap(child => [...(match(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
}

function harness(t) {
  const document = { createElement: tag => new Element(tag) };
  const originals = ['document', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  const writes = [], notices = [], decorations = [], html = [];
  let writeText = async () => {};
  Object.defineProperty(globalThis, 'document', { value: document, configurable: true });
  Object.defineProperty(globalThis, 'navigator', {
    value: { clipboard: { writeText: text => { writes.push(text); return writeText(text); } } }, configurable: true,
  });
  t.after(() => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const context = {
    marked, document, createMessageActions, messageCopyText, itemText, reasoningSummary, isRunning,
    turnPresentation, toolGroupLabel, commandActivityLabel, itemOutput, outputTruncated, OUTPUT_LIMIT, messageEditor: null,
    conversationState: () => context.state, scheduleHistoryAutofill: () => {}, holdConversationViewport: () => {},
    showNotice: text => notices.push(text),
    fileBrowser: { decorateMarkdown: (...args) => decorations.push(args) },
    node: (tag, className = '', text) => {
      const element = new Element(tag); element.className = className; element.textContent = text; return element;
    },
    // A small DOM stand-in exercises the actual marked tokens and UI state.
    // DOMPurify, link/image rendering, and browser layout are checked separately in Chromium.
    DOMPurify: { sanitize(html) {
      renderedHTML.push(html);
      const fragment = new Element('fragment');
      for (const match of html.matchAll(/<pre\b([^>]*)><code(?:\s[^>]*)?>([\s\S]*?)<\/code><\/pre>/g)) {
        const pre = new Element('pre'), code = new Element('code');
        for (const attr of match[1].matchAll(/([\w:-]+)="([^"]*)"/g)) pre.setAttribute(attr[1], attr[2]);
        code.textContent = match[2]; pre.append(code); fragment.append(pre);
      }
      return fragment;
    } },
    state: createThreadState('thread'), attachments: null, MAX_ITEMS: 60,
  };
  const renderedHTML = html;
  vm.createContext(context); vm.runInContext(uiCode, context);
  const render = (text, { streaming = false, actions = [], file = false } = {}) => {
    const element = new Element();
    context.markdown(element, text, file ? { cwd: '/project', path: 'README.md' } : undefined, file ? undefined : { streaming, actions });
    return { element, actions };
  };
  const event = (method, params) => applyEvent(context.state, { method, params: { threadId: 'thread', turnId: 'turn', ...params } });
  const turnView = () => {
    const element = new Element(), itemHistory = new Element('div'), result = new Element();
    element.append(itemHistory, result);
    return { element, result, itemHistory, itemHistorySpinner: new Element('span'), itemHistoryNote: new Element('span'), itemHistoryRetry: new Element('button'),
      itemLatestButton: new Element('button'), itemLatest: true, itemStart: 0, items: new Map(), revision: -1 };
  };
  return { context, render, event, turnView, writes, notices, decorations, html,
    writer: fn => { writeText = fn; }, click: actions => actions.element.children[0].listeners.get('click')(),
    copied: actions => actions.element.classList.contains('is-copied'),
  };
}

test('code copying uses marked token text, preserving Unicode, body whitespace, and closed empty blocks', async t => {
  const h = harness(t);
  const { actions, element } = h.render('```text\n  你好👋\t  \n\n```\n\n```\n```\n\n    indented\n\nInline `x()`');
  assert.equal(actions.length, 3);
  assert.equal(element.querySelectorAll('.message-code').length, 3);
  for (const actionsForBlock of actions) await h.click(actionsForBlock);
  assert.deepEqual(h.writes, ['  你好👋\t  \n', '', 'indented']);
  assert.equal(element.querySelectorAll('.message-code-language')[0].textContent, 'text');
  assert.equal(h.render('Inline `x()`').actions.length, 0);
});

test('only the final open fence is unavailable while streaming, including nested lists and blockquotes', t => {
  const h = harness(t);
  const { actions } = h.render('```js\nclosed()\n```\n\n- nested\n\n  ```js\n  stillOpen()', { streaming: true });
  assert.equal(actions.length, 2);
  assert.equal(actions[0].element.hidden, false);
  assert.equal(actions[1].element.hidden, true);
  const quoted = h.render('> ```js\n> stillOpen()', { streaming: true });
  assert.equal(quoted.actions[0].element.hidden, true);
  const earlier = h.render('- ```js\n  openButEarlier()\n\nOutside paragraph', { streaming: true });
  assert.equal(earlier.actions[0].element.hidden, false);
  const finished = h.render('```js\nfinalWithoutClosingFence()', { streaming: false });
  assert.equal(finished.actions[0].element.hidden, false);
});

test('fence completion follows the real marked parser, retaining four-space and tab-indented fence lines as code', t => {
  const h = harness(t);
  for (const [raw, expected] of [
    ['```js\nx()\n```', false], ['```\n```', false], ['~~~js\nx()\n~~~~  ', false],
    ['````js\n```\n', true], ['```js\n~~~\n', true], ['```js\n```extra\n', true],
    ['```bad`info\ntext', false], ['  ```js\nx()\n\t```\t', true],
    ['```txt\nx\n    ```\n', true], ['```txt\nx\n    ```\n```\n', false],
    ['```txt\nx\n\t```\n', true], ['```txt\nx\n\t```\n```\n', false],
    ['```txt\nx\n```\t\n', true], ['```txt\nx\n```\t\n```\n', false],
    ['~~~js\nx()\n~~~~ \t', true], ['```js\nx()\n```~~~\n', false],
  ]) assert.equal(h.context.codeFenceOpen(raw), expected, raw);
  for (const body of ['    ```', '\t```', '```\t']) {
    const open = '```txt\nx\n' + body + '\n', closed = open + '```\n';
    assert.equal(marked.lexer(open)[0].text, 'x\n' + body);
    assert.equal(marked.lexer(closed)[0].text, 'x\n' + body);
    const { actions } = h.render(open, { streaming: true });
    assert.equal(actions[0].element.hidden, true, open);
    h.render(closed, { streaming: true, actions });
    assert.equal(actions[0].element.hidden, false, closed);
  }
});

test('streamed prose updates preserve an unchanged block clipboard request and its success feedback', async t => {
  const h = harness(t);
  let finish;
  h.writer(() => new Promise(resolve => { finish = resolve; }));
  const original = '```js\nunchanged()\n```\n\nProse';
  const { actions } = h.render(original, { streaming: true });
  const first = actions[0], button = first.element.children[0];
  const copying = h.click(first);
  h.render(original + ' continues', { streaming: true, actions });
  assert.equal(actions[0], first);
  assert.equal(button.disabled, true);
  await h.click(first); assert.deepEqual(h.writes, ['unchanged()']);
  finish(); await copying;
  h.render(original + ' continues again', { streaming: true, actions });
  assert.equal(h.copied(first), true);
  assert.equal(button.disabled, true);
  t.mock.timers.tick(2000);
  assert.equal(h.copied(first), false);
  assert.equal(button.disabled, false);
});

test('turn completion without an item revision exposes plan copying, its open code, and implementation', async t => {
  const h = harness(t), view = h.turnView();
  const plan = ' \n# 计划\n\n```js\n  执行()  \n\n';
  h.event('item/started', { item: { id: 'plan', type: 'plan', text: '' } });
  h.event('item/plan/delta', { itemId: 'plan', delta: plan });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const itemView = view.items.get('plan'), revision = turn.items.get('plan').revision;
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.codeActions[0].element.hidden, true);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 0);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  assert.equal(turn.items.get('plan').revision, revision);
  h.context.renderTurn(turn, view);
  assert.equal(itemView.actions.element.hidden, false);
  assert.equal(itemView.element.children[0].className, 'message-plan-header');
  assert.equal(itemView.codeActions[0].element.hidden, false);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 1);
  await h.click(itemView.actions);
  await h.click(itemView.codeActions[0]);
  assert.deepEqual(h.writes, [plan, '  执行()  \n']);
});

test('completed, interrupted, and failed turns expose an unfinished assistant code fence without new item content', t => {
  const h = harness(t);
  for (const status of ['completed', 'interrupted', 'failed']) {
    h.context.state = createThreadState('thread');
    const view = h.turnView();
    h.event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '```js\npartial()' } });
    const turn = h.context.state.turns.get('turn');
    h.context.renderTurn(turn, view);
    const itemView = view.items.get('answer');
    assert.equal(itemView.codeActions[0].element.hidden, true);
    assert.equal(itemView.actions.element.hidden, true);
    h.event('turn/completed', { turn: { id: 'turn', status, items: [] } });
    h.context.renderTurn(turn, view);
    assert.equal(itemView.codeActions[0].element.hidden, false, status);
    assert.equal(itemView.actions.element.hidden, false, status);
  }
});

test('a normal turn separates working messages and grouped tools from the final answer, with no early answer toolbar', async t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'user', type: 'userMessage', content: [{ type: 'text', text: '检查页面' }] } });
  h.event('item/completed', { item: { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '我先检查页面。' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.thinking.hidden, false, 'a completed fragment still leaves the turn working');
  for (const id of ['command-a', 'command-b']) {
    h.event('item/completed', { item: { id, type: 'commandExecution', command: '检查文件', status: 'completed' } });
  }
  h.event('item/started', { item: { id: 'thought', type: 'reasoning', summary: ['**核对布局**\n\n正在核对内容。'] } });
  h.context.renderTurn(turn, view);
  const group = view.toolGroups.get('command-a');
  assert.equal(group.label.textContent, '已执行 2 个命令');
  assert.deepEqual(group.body.children.map(element => element.dataset.itemId), ['command-a', 'command-b']);
  assert.equal(view.thinking.hidden, true, 'the actual reasoning replaces the generic thinking status');
  assert.equal(view.items.get('thought').element.classList.contains('is-running'), true);
  h.event('item/completed', { item: { id: 'thought', type: 'reasoning', summary: ['**核对布局**\n\n已核对内容。'] } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '最终回答' } });
  h.context.renderTurn(turn, view);
  const answer = view.items.get('answer');
  assert.equal(view.activity.body.hidden, true, 'final answer starts outside the collapsed working history');
  assert.equal(answer.element.parentElement, view.element);
  assert.equal(answer.actions.element.hidden, true);
  assert.equal(answer.more.hidden, true);
  assert.equal(answer.element.querySelectorAll('.message-label').length, 0, 'the native transcript has no repeated Codex role heading');
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '最终回答' } });
  h.context.renderTurn(turn, view);
  assert.equal(answer.actions.element.hidden, true, 'item completion still does not complete the turn');
  const revision = turn.items.get('answer').revision;
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(turn.items.get('answer').revision, revision);
  assert.equal(answer.actions.element.hidden, false);
  assert.equal(answer.more.hidden, false);
  const menus = []; h.context.navigation = { openTurnMenu: (...args) => menus.push(args) };
  answer.more.listeners.get('click')();
  assert.equal(menus[0][1], 'turn'); assert.equal(menus[0][2], answer.more);
  assert.equal(view.items.get('progress').more.hidden, true);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  await h.click(answer.actions); assert.deepEqual(h.writes, ['最终回答']);
  view.activity.toggle.listeners.get('click')();
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.activity.toggle.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(view.activity.body.children.map(element => element.dataset.itemId || element.className), ['progress', 'activity-group', 'thought']);
  turn.revision++;
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, false, 'later renders preserve the reader’s expansion');
  assert.equal(view.toolGroups.get('command-a'), group, 'unmodified tool DOM and expansion state survive');
});

test('restored running messages, reasoning, and final fragments use the same rendering as a live turn', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'inProgress', items: [
    { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '进展', completedAtMs: 1 },
    { id: 'thought', type: 'reasoning', summary: ['**标题**\n\n思考摘要'], completedAtMs: 2 },
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '回答仍未结束', completedAtMs: 3 },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.items.get('answer').actions.element.hidden, true);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(view.thinking.hidden, true);
});

test('native command activity updates an existing group through streaming, completion and history restore', t => {
  const h = harness(t), view = h.turnView();
  const read = { id: 'read', type: 'commandExecution', command: 'head public/app.mjs', cwd: '/project', status: 'completed',
    commandActions: [{ type: 'read', command: 'head public/app.mjs', name: 'app.mjs', path: 'public/app.mjs' }], aggregatedOutput: 'original output' };
  const search = { id: 'search', type: 'commandExecution', command: 'rg renderTurn public', cwd: '/project', status: 'inProgress',
    commandActions: [{ type: 'search', command: 'rg renderTurn public', query: 'renderTurn', path: 'public' }] };
  h.event('item/completed', { item: read }); h.event('item/started', { item: search });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const group = view.toolGroups.get('read');
  assert.equal(group.label.textContent, '正在搜索 renderTurn（public）');
  assert.equal(view.items.get('read').title.textContent, '已读取 app.mjs');
  group.element.open = true;
  const itemView = view.items.get('read'); itemView.element.open = true; itemView.element.listeners.get('toggle')();
  assert.equal(itemView.content.querySelectorAll('.tool-command')[0].textContent, read.command);
  assert.equal(itemView.content.querySelectorAll('.tool-output')[0].textContent, 'original output');
  h.event('item/completed', { item: { ...search, status: 'completed', exitCode: 1 } });
  h.context.renderTurn(turn, view);
  assert.equal(group.label.textContent, '已读取 1 个文件、搜索 1 次 · 有失败');
  assert.equal(view.toolGroups.get('read'), group);
  assert.equal(group.element.open, true);
  assert.equal(view.items.get('search').title.textContent, '已搜索 renderTurn（public）');
  const restored = createThreadState('thread');
  mergeSnapshot(restored, { turns: [{ id: 'turn', status: 'completed', items: [read, { ...search, status: 'completed', exitCode: 1 }] }] });
  h.context.state = restored; const restoredView = h.turnView(); h.context.renderTurn(restored.turns.get('turn'), restoredView);
  assert.equal(restoredView.toolGroups.get('read').label.textContent, group.label.textContent);
});

test('an interrupted partial answer keeps its working history expanded and exposes only that answer’s copy action', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/completed', { item: { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '开始处理' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '回答到这里' } });
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.activity.toggle.hidden, true);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
});

test('copy selection uses the full turn when viewing an earlier page and history navigation opens working details', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'completed', items: [
    { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '早先进展' },
    ...Array.from({ length: 70 }, (_, i) => ({ id: `tool-${i}`, type: 'commandExecution', command: `检查 ${i}`, status: 'completed' })),
    { id: 'answer', type: 'agentMessage', text: '最终回答，兼容无 phase 的旧记录' },
  ] }] });
  view.itemLatest = false; view.itemStart = 0;
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.items.has('answer'), false);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.activity.body.hidden, false, 'reading an earlier item window keeps it visible');
  assert.equal(view.itemHistory.hidden, true, 'the oldest local window has no earlier-item boundary');
  assert.equal(view.itemLatestButton.hidden, false);
});

test('folding a long tool history keeps its loaded opening user message next to the final response', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'completed', items: [
    { id: 'opening', type: 'userMessage', content: [{ type: 'text', text: '检查长对话' }] },
    ...Array.from({ length: 95 }, (_, index) => ({ id: `tool-${index}`, type: 'commandExecution', command: '检查文件', status: 'completed' })),
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '检查完成' },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(view.items.get('opening').element.parentElement, view.element);
  assert.equal(view.items.get('answer').element.parentElement, view.element);
  assert.equal(view.items.size, 61, 'opening context is retained alongside the bounded 60-item activity window');
  assert.equal(view.toolGroups.get('tool-0').label.textContent, '已执行 95 个命令', 'the summary counts the known group while its details use a bounded window');
});

test('pending tools stay visible beside an early final response, and waiting for input suppresses generic thinking', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'tool', type: 'commandExecution', command: '运行检查', status: 'inProgress' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '已经得到结果' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.thinking.hidden, true);
  h.event('item/completed', { item: { id: 'tool', type: 'commandExecution', command: '运行检查', status: 'completed' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  h.context.state = createThreadState('thread');
  h.event('turn/started', { turn: { id: 'turn', status: 'inProgress', items: [] } });
  const blockedView = h.turnView(), waitingTurn = h.context.state.turns.get('turn');
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, false);
  const revision = waitingTurn.revision;
  h.event('workbench/request', { id: 'request', method: 'item/tool/requestUserInput', params: { turnId: 'turn' } });
  assert.equal(waitingTurn.revision, revision);
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, true);
  h.event('serverRequest/resolved', { requestId: 'request' });
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, false);
});

test('stopping a turn clears a tool’s running indicator without requiring a late item completion', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'tool', type: 'commandExecution', command: '尚在执行', status: 'inProgress' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const tool = view.items.get('tool');
  assert.equal(tool.badge.classList.contains('running'), true);
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(tool.badge.classList.contains('running'), false);
  assert.equal(tool.badge.textContent, '已停止');
  assert.equal(view.activity.body.hidden, false);
});

test('reasoning streams its summary body, then collapses the authoritative completed body without exposing raw content', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'reasoning', type: 'reasoning', summary: [], content: [] } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const reasoning = view.items.get('reasoning');
  assert.equal(reasoning.title.textContent, '思考中'); assert.equal(reasoning.header.disabled, true); assert.equal(reasoning.content.hidden, true);
  h.event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: '**Checking' });
  h.context.renderTurn(turn, view); assert.equal(reasoning.content.hidden, true);
  reasoning.content.scrollHeight = 500;
  h.event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: '**\n\nVisible **summary** body' });
  h.event('item/reasoning/textDelta', { itemId: 'reasoning', contentIndex: 0, delta: 'PRIVATE RAW CONTENT' });
  h.context.renderTurn(turn, view);
  assert.equal(reasoning.content.hidden, false); assert.equal(reasoning.content.scrollTop, 500);
  assert.match(h.html.at(-1), /Visible <strong>summary<\/strong> body/); assert.doesNotMatch(h.html.at(-1), /Checking|PRIVATE/);
  h.event('item/completed', { item: { id: 'reasoning', type: 'reasoning', summary: ['Final title', 'Authoritative final body'], content: ['PRIVATE RAW CONTENT'] } });
  h.context.renderTurn(turn, view);
  assert.equal(reasoning.title.textContent, '已思考', 'the reasoning item completes before the next activity arrives');
  assert.equal(reasoning.header.getAttribute('aria-expanded'), 'false');
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '' } });
  h.context.renderTurn(turn, view);
  assert.equal(reasoning.title.textContent, '已思考'); assert.equal(reasoning.header.getAttribute('aria-expanded'), 'false');
  assert.equal(reasoning.body.getAttribute('aria-hidden'), 'true'); assert.equal(reasoning.body.getAttribute('inert'), '');
  const completed = h.html.filter(markup => markup.trim()).at(-1);
  assert.match(completed, /Authoritative final body/); assert.doesNotMatch(completed, /Final title|Visible|PRIVATE/);
  reasoning.header.listeners.get('click')(); assert.equal(reasoning.body.getAttribute('aria-hidden'), 'false');
  assert.equal(reasoning.body.getAttribute('inert'), null);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(reasoning.header.getAttribute('aria-expanded'), 'true', 'a later turn status render preserves a user expansion');
});

test('historical reasoning hides raw-only entries and has no disclosure for a summary title without a body', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'completed', items: [
    { id: 'raw', type: 'reasoning', summary: [], content: ['PRIVATE RAW CONTENT'] },
    { id: 'title', type: 'reasoning', summary: ['**A title only**'], content: [] },
    { id: 'heading', type: 'reasoning', summary: ['### A title\n\nVisible body'], content: [] },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.items.get('raw').element.hidden, true);
  assert.equal(view.items.get('title').header.disabled, true); assert.equal(view.items.get('title').header.getAttribute('aria-expanded'), null);
  const heading = view.items.get('heading');
  assert.equal(heading.header.getAttribute('aria-expanded'), 'false'); assert.equal(heading.title.textContent, '已思考');
  heading.header.listeners.get('click')(); assert.equal(heading.body.getAttribute('aria-hidden'), 'false');
  assert.match(h.html.at(-1), /Visible body/); assert.doesNotMatch(h.html.at(-1), /A title/);
});

test('restored active reasoning uses the authoritative summary and collapses when its turn stops', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'inProgress', items: [
    { id: 'reasoning', type: 'reasoning', summary: ['**Recovered title**\n\nRecovered summary'], content: ['PRIVATE RAW CONTENT'] },
  ] }] });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const reasoning = view.items.get('reasoning');
  assert.equal(reasoning.title.textContent, '思考中');
  assert.equal(reasoning.body.getAttribute('aria-hidden'), 'false');
  assert.match(h.html.at(-1), /Recovered summary/); assert.doesNotMatch(h.html.at(-1), /Recovered title|PRIVATE/);
  h.event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: 'STALE DELTA' });
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(reasoning.header.getAttribute('aria-expanded'), 'false');
  assert.equal(reasoning.body.getAttribute('inert'), '');
  assert.equal(reasoning.element.classList.contains('is-running'), false);
  reasoning.header.listeners.get('click')();
  assert.equal(reasoning.body.getAttribute('inert'), null);
  assert.match(h.html.at(-1), /Recovered summary/); assert.doesNotMatch(h.html.at(-1), /STALE|PRIVATE/);
});

test('an empty completed reasoning item hides immediately while the turn remains active', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'reasoning', type: 'reasoning', summary: [], content: [] } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const reasoning = view.items.get('reasoning');
  assert.equal(reasoning.element.hidden, false);
  h.event('item/completed', { item: { id: 'reasoning', type: 'reasoning', summary: [], content: ['PRIVATE RAW CONTENT'] } });
  h.context.renderTurn(turn, view);
  assert.equal(reasoning.element.hidden, true);
  assert.equal(reasoning.header.disabled, true);
  assert.equal(reasoning.body.getAttribute('aria-hidden'), 'true');
});

test('restoring a completed reasoning item in an active turn keeps it collapsed and expandable', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'inProgress', items: [
    { id: 'reasoning', type: 'reasoning', summary: ['**Saved title**\n\nSaved completed summary'], completedAtMs: 0 },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  const reasoning = view.items.get('reasoning');
  assert.equal(reasoning.title.textContent, '已思考');
  assert.equal(reasoning.body.getAttribute('aria-hidden'), 'true');
  assert.equal(reasoning.header.disabled, false);
  reasoning.header.listeners.get('click')();
  assert.equal(reasoning.body.getAttribute('aria-hidden'), 'false');
  assert.match(h.html.at(-1), /Saved completed summary/);
});

test('a completed whitespace-only plan has neither copy nor implementation actions', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'plan', type: 'plan', text: '' } });
  h.event('item/completed', { item: { id: 'plan', type: 'plan', text: ' \n\t' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const itemView = view.items.get('plan');
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 0);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 0);
});

test('file Markdown stays undecorated and raw HTML cannot impersonate a generated code marker', async t => {
  const h = harness(t);
  const file = h.render('```js\nfile()\n```', { file: true });
  assert.equal(file.element.querySelectorAll('.message-code').length, 0);
  assert.equal(file.element.querySelectorAll('pre').length, 1);
  assert.equal(h.decorations[0][2].path, 'README.md');
  const message = h.render('<pre data-message-code="0"><code>raw HTML</code></pre>\n\n```text\nactual code\n```');
  assert.equal(message.actions.length, 1);
  assert.equal(message.element.querySelectorAll('.message-code').length, 1);
  await h.click(message.actions[0]);
  assert.deepEqual(h.writes, ['actual code']);
});
