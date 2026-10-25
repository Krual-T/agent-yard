import test from 'node:test';
import assert from 'node:assert/strict';
import { turnPresentation, toolGroupLabel, commandActivityLabel, webSearchLabel } from '../public/turn-presentation.mjs';

test('native execution state controls standalone commands despite synthetic history completion', () => {
  const item = { id: 'cmd', type: 'commandExecution', status: 'inProgress', _complete: true, command: 'npm run dev' };
  const turn = { order: ['cmd'], items: new Map([['cmd', item]]), status: 'completed' };
  assert.equal(turnPresentation(turn).units[0].standalone, false, 'background commands remain in a group');
  assert.equal(turnPresentation({ ...turn, status: 'interrupted' }).units[0].standalone, true);
});

const message = (id, phase = 'commentary') => ({ id, type: 'agentMessage', phase, text: id, _complete: true });
const turn = (items, status = 'completed', extra = {}) => ({ status, order: items.map(item => item.id), items: new Map(items.map(item => [item.id, item])), ...extra });

test('a running collaboration action is standalone and suppresses duplicate thinking until it finishes', () => {
  const action = { id: 'wait', type: 'collabAgentToolCall', tool: 'wait', status: 'inProgress', _complete: true };
  const state = turn([action], 'inProgress');
  assert.equal(turnPresentation(state).units[0].kind, 'item');
  assert.equal(turnPresentation(state).showThinking, false);
  state.items.set('wait', { ...action, status: 'completed' });
  assert.equal(turnPresentation(state).showThinking, true);
  const answer = message('answer', 'final_answer'); state.items.set(answer.id, answer); state.order.push(answer.id);
  assert.equal(turnPresentation(state).collapseActivity, true);
  state.items.set('wait', action);
  assert.equal(turnPresentation(state).collapseActivity, false, 'a final fragment does not hide an unfinished collaboration action');
});

test('file summaries count distinct paths per change kind instead of patch calls and skip empty placeholders', () => {
  const patch = (id, changes) => ({ id, type: 'fileChange', status: 'completed', changes });
  const items = [patch('first', [{ path: 'one', kind: { type: 'add' } }, { path: 'two', kind: { type: 'update' } }]),
    patch('second', [{ path: 'one', kind: { type: 'add' } }, { path: 'one', kind: { type: 'update' } }]), patch('empty', [])];
  assert.equal(toolGroupLabel(items), '已修改 3 个文件');
  assert.deepEqual(turnPresentation(turn(items)).activity.map(item => item.id), ['first', 'second']);
  assert.equal(items[0].changes.length, 2);
  assert.equal(toolGroupLabel([patch('one', [{ path: 'one', kind: { type: 'add' } }, { path: 'one', kind: { type: 'delete' } }])]), '已修改 1 个文件');
  assert.equal(toolGroupLabel([{ ...items[0], status: 'inProgress' }], null, 'interrupted'), '修改 1 个文件、停止创建 1 个文件');
});

test('web search labels describe search, open and find actions while keeping query fallbacks', () => {
  const label = (action, query = 'fallback') => webSearchLabel({ action, query }, true);
  assert.equal(label({ type: 'search', query: ' 苹果 site:www.apple.com OR site:developer.apple.com site:www.apple.com ' }),
    '正在搜索网页：苹果 | apple.com · developer.apple.com');
  assert.equal(label({ type: 'search', query: 'site:openai.com' }), '正在搜索网页：site:openai.com');
  assert.equal(label({ type: 'search', query: 'explicit', queries: ['one', 'two'] }), '正在搜索网页：explicit');
  assert.equal(label({ type: 'search', queries: ['', ' 中文 ', 'other'] }), '正在搜索网页：中文 ...');
  assert.equal(label({ type: 'search', queries: ['   '] }), '正在搜索网页：fallback');
  assert.equal(label({ type: 'openPage', url: 'https://example.com/中文' }), '正在搜索网页：https://example.com/中文');
  assert.equal(label({ type: 'findInPage', pattern: '关键词', url: 'https://example.com' }), "正在搜索网页：'关键词' in https://example.com");
  assert.equal(label({ type: 'findInPage', pattern: '关键词' }), "正在搜索网页：'关键词'");
  assert.equal(label({ type: 'findInPage', url: 'https://example.com' }), '正在搜索网页：https://example.com');
  assert.equal(label({ type: 'other' }), '正在搜索网页：fallback');
  assert.equal(webSearchLabel({ query: '   ' }, false), '已搜索网页');
});

test('web search completion follows the latest native activity and leaves raw item completion untouched', () => {
  const search = { id: 'search', type: 'webSearch', query: 'query', _complete: true };
  const state = turn([search], 'inProgress');
  const active = turnPresentation(state);
  assert.equal(active.searchRunningId, 'search');
  assert.equal(active.units[0].state.item.id, 'search');
  assert.equal(active.units[0].items[0].completed, false);
  assert.equal(search.completed, undefined);
  assert.equal(turnPresentation(turn([search, { id: 'steer', type: 'userMessage' }], 'inProgress')).searchRunningId, 'search');
  const thought = { id: 'thought', type: 'reasoning', summary: ['下一步'] };
  state.order.push(thought.id); state.items.set(thought.id, thought);
  const thinking = turnPresentation(state);
  assert.equal(thinking.searchRunningId, null);
  assert.equal(thinking.units[0].state.kind, 'thinking');
  assert.equal(thinking.units[0].items[0].completed, true);
  assert.equal(toolGroupLabel(thinking.units[0].items), '已搜索网页');
  for (const status of ['completed', 'interrupted', 'failed']) {
    const stopped = turnPresentation(turn([search], status));
    assert.equal(stopped.searchRunningId, null);
    assert.equal(stopped.units[0].state.kind, 'summary');
    assert.equal(stopped.units[0].items[0].completed, true);
  }
});

test('blank web search placeholders stay in state and disappear from activity and summary counts', () => {
  const hidden = { id: 'empty', type: 'webSearch', query: ' \n ', action: { type: 'openPage', url: 'https://example.com' } };
  const first = { id: 'first', type: 'webSearch', query: 'one' }, second = { id: 'second', type: 'webSearch', query: 'two' };
  const state = turn([first, hidden, second]);
  const presentation = turnPresentation(state);
  assert.equal(state.items.size, 3);
  assert.deepEqual(presentation.activity.map(item => item.id), ['first', 'second']);
  assert.equal(presentation.units.length, 1);
  assert.equal(toolGroupLabel(presentation.units[0].items), '已搜索网页');
  assert.equal(turnPresentation(turn([hidden], 'inProgress')).units.length, 0);
});

test('a final response remains the main answer after completed reasoning and command results', () => {
  const answer = message('answer', 'final_answer');
  const items = [message('progress'), answer,
    { id: 'thought', type: 'reasoning', _complete: true },
    { id: 'command', type: 'commandExecution', status: 'completed' },
  ];
  const presentation = turnPresentation(turn(items));
  assert.equal(presentation.assistant, answer);
  assert.deepEqual([...presentation.copyIds], ['answer']);
  assert.deepEqual(presentation.activity.map(item => item.id), ['progress', 'command']);
  assert.equal(presentation.collapseActivity, true);
  assert.equal(turnPresentation(turn(items, 'inProgress')).assistant, null, 'ongoing tool activity keeps the response in the work stream');
});

test('an unfinished final fragment renders as the main answer without collapsing for its empty placeholder', () => {
  const progress = message('progress'), answer = { ...message('answer', 'final_answer'), text: '', _complete: false };
  const state = turn([progress, answer], 'inProgress');
  const presentation = turnPresentation(state);
  assert.equal(presentation.assistant, answer);
  assert.equal(presentation.collapseActivity, false);
  assert.equal(presentation.showThinking, true);
  assert.equal(presentation.copyIds.size, 0);
  answer.text = '开始回答';
  assert.equal(turnPresentation(state).collapseActivity, true);
  assert.equal(turnPresentation(state).showThinking, false);
});

test('asynchronous messages are independent of the normal answer and do not become the main response', () => {
  const async = { ...message('async'), delivery: 'async' };
  const presentation = turnPresentation(turn([message('progress'), async], 'inProgress'));
  assert.equal(presentation.assistant, null);
  assert.deepEqual([...presentation.copyIds], ['async']);
  assert.equal(presentation.collapseActivity, false);
});

test('plans and opening user messages stay outside collapsed work history, and steering preserves its position', () => {
  const opening = { id: 'user', type: 'userMessage' }, steering = { id: 'steer', type: 'userMessage' };
  const plan = { id: 'plan', type: 'plan', text: '计划' }, answer = message('answer', 'final_answer');
  const presentation = turnPresentation(turn([opening, message('progress'), steering, plan, answer]));
  assert.deepEqual(presentation.users, [opening]);
  assert.deepEqual(presentation.plans, [plan]);
  assert.deepEqual(presentation.activity.map(item => item.id), ['progress', 'steer']);
  assert.equal(presentation.assistant, answer);
});

test('a revised plan replaces the earlier proposal without turning it into work activity', () => {
  const earlier = { id: 'earlier-plan', type: 'plan', text: '旧方案' };
  const latest = { id: 'latest-plan', type: 'plan', text: '' };
  const answer = message('answer', 'final_answer');
  const presentation = turnPresentation(turn([earlier, message('progress'), latest, answer], 'inProgress'));
  assert.deepEqual(presentation.plans, [latest]);
  assert.deepEqual(presentation.activity.map(item => item.id), ['progress']);
  assert.equal(presentation.assistant, answer);
});

test('a new empty final answer cannot expose an earlier completed answer’s copy action', () => {
  const empty = { ...message('empty', 'final_answer'), text: '' };
  const presentation = turnPresentation(turn([message('earlier', 'final_answer'), empty]));
  assert.equal(presentation.assistant, empty);
  assert.deepEqual([...presentation.copyIds], ['empty']);
});

test('interrupted work is expanded, and a failed turn retains its last partial answer', () => {
  const partial = { ...message('partial', 'final_answer'), _complete: false };
  for (const status of ['interrupted', 'failed']) {
    const presentation = turnPresentation(turn([message('progress'), partial], status));
    assert.equal(presentation.assistant, partial);
    assert.deepEqual([...presentation.copyIds], ['partial']);
    assert.equal(presentation.showThinking, false);
    if (status === 'interrupted') assert.equal(presentation.collapseActivity, false);
  }
});

test('tool summaries distinguish running groups and failures without losing individual operations', () => {
  const items = [{ id: 'one', type: 'commandExecution', status: 'completed' },
    { id: 'two', type: 'commandExecution', status: 'inProgress' },
    { id: 'three', type: 'mcpToolCall', status: 'failed' }];
  const presentation = turnPresentation(turn(items, 'inProgress'));
  assert.equal(presentation.units.length, 1);
  assert.deepEqual(presentation.units[0].items, items);
  assert.equal(presentation.units[0].state.kind, 'active');
  assert.equal(toolGroupLabel(items, presentation.units[0].state.item), '正在执行命令 · 有失败');
  assert.equal(toolGroupLabel(items), '执行 2 个命令、调用 1 次工具 · 有失败');
  assert.equal(toolGroupLabel(items.slice(0, 1)), '已执行 1 个命令');
});

test('reasoning feeds the current heading without splitting tools or adding a second thinking status', () => {
  const first = { id: 'one', type: 'commandExecution', status: 'completed' };
  const thought = { id: 'thought', type: 'reasoning', summary: ['**核对页面**'] };
  const second = { id: 'two', type: 'mcpToolCall', status: 'completed' };
  const state = turn([first, thought, second], 'inProgress');
  const presentation = turnPresentation(state);
  assert.equal(presentation.units.length, 1);
  assert.deepEqual(presentation.units[0].items, [first, second]);
  assert.equal(presentation.units[0].state.kind, 'thinking');
  assert.equal(presentation.showThinking, false);
  assert.deepEqual(presentation.reasoning, [thought]);
  const progress = message('progress'); state.order.push(progress.id); state.items.set(progress.id, progress);
  const after = turnPresentation(state);
  assert.equal(after.units[0].state.kind, 'summary', 'a following standalone message closes the earlier group');
  assert.equal(after.showThinking, true);
});

test('only the latest open group animates; blocking, final output and turn completion end the running header', () => {
  const item = { id: 'tool', type: 'commandExecution', status: 'inProgress' };
  const state = turn([item], 'inProgress');
  assert.equal(turnPresentation(state).units[0].state.kind, 'active');
  assert.equal(turnPresentation(state, true).units[0].state.kind, 'summary');
  assert.equal(toolGroupLabel(turnPresentation(state, true).units[0].items), '执行 1 个命令');
  assert.equal(turnPresentation(state, true).showThinking, false);
  const answer = { ...message('answer', 'final_answer'), _complete: false };
  state.order.push(answer.id); state.items.set(answer.id, answer);
  assert.equal(turnPresentation(state).units[0].state.kind, 'summary');
  for (const status of ['completed', 'interrupted', 'failed']) {
    state.status = status;
    const stopped = turnPresentation(state);
    assert.equal(stopped.units[0].state.kind, 'summary', status);
    assert.equal(stopped.showThinking, false, status);
  }
});

test('exploration retains the latest read/search label between calls, with unfinished exploration taking precedence', () => {
  const read = { id: 'read', type: 'commandExecution', status: 'inProgress', commandActions: [{ type: 'read', name: 'page.mjs' }] };
  const search = { id: 'search', type: 'commandExecution', status: 'completed', commandActions: [{ type: 'search', query: 'render' }] };
  const state = turn([read, search, { id: 'thought', type: 'reasoning' }], 'inProgress');
  assert.equal(turnPresentation(state).units[0].state.item, read);
  read.status = 'completed';
  const group = turnPresentation(state).units[0];
  assert.equal(group.state.item, search);
  assert.equal(toolGroupLabel(group.items, group.state.item), '正在搜索 render');
  assert.equal(turnPresentation(state).showThinking, false);
});

test('native compound actions summarize reads, searches and listings instead of counting their shells', () => {
  const items = [
    { id: 'a', type: 'commandExecution', cwd: '/project', status: 'completed', commandActions: [
      { type: 'read', name: 'app.mjs', path: './public/app.mjs', command: 'sed -n 1,50p public/app.mjs' },
      { type: 'search', query: 'renderTurn', path: 'public', command: 'rg renderTurn public' },
      { type: 'listFiles', path: 'test', command: 'ls test' },
    ] },
    { id: 'b', type: 'commandExecution', cwd: '/project', status: 'completed', commandActions: [
      { type: 'read', name: 'app.mjs', path: '/project/public/app.mjs', command: 'sed -n 51,100p public/app.mjs' },
      { type: 'read', name: 'styles.css', path: 'public/styles.css', command: 'head public/styles.css' },
      { type: 'unknown', command: 'node --test test/*.test.mjs' },
    ] },
  ];
  assert.equal(toolGroupLabel(items), '已读取 2 个文件、搜索 1 次、列出 1 个目录、执行 1 个命令');
  assert.equal(commandActivityLabel(items[0], false), '已读取 app.mjs、已搜索 renderTurn（public）、已列出 test');
  assert.equal(items[0].commandActions.length, 3, 'rendering preserves native actions');
});

test('command labels follow native completion and stop states without inferring meaning from command text', () => {
  const item = { type: 'commandExecution', status: 'inProgress', command: 'rg renderTurn public',
    commandActions: [{ type: 'search', query: 'renderTurn', path: 'public', command: 'rg renderTurn public' }] };
  assert.equal(commandActivityLabel(item, true), '正在搜索 renderTurn（public）');
  assert.equal(commandActivityLabel({ ...item, status: 'completed' }, true), '已搜索 renderTurn（public）');
  assert.equal(commandActivityLabel(item, false), '已停止搜索 renderTurn（public）');
  assert.equal(commandActivityLabel({ ...item, status: 'interrupted' }, true), '已停止搜索 renderTurn（public）');
  assert.equal(commandActivityLabel({ ...item, status: 'declined' }, false), '已拒绝执行 rg renderTurn public');
  assert.equal(commandActivityLabel({ ...item, commandActions: [] }, true), '正在执行 rg renderTurn public');
  assert.equal(commandActivityLabel({ ...item, commandActions: [{ type: 'futureAction', command: 'future tool' }] }, true), '正在执行 future tool');
});
