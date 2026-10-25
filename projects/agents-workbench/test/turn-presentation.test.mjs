import test from 'node:test';
import assert from 'node:assert/strict';
import { turnPresentation, toolGroupLabel } from '../public/turn-presentation.mjs';

const message = (id, phase = 'commentary') => ({ id, type: 'agentMessage', phase, text: id, _complete: true });
const turn = (items, status = 'completed', extra = {}) => ({ status, order: items.map(item => item.id), items: new Map(items.map(item => [item.id, item])), ...extra });

test('a final response remains the main answer after completed reasoning and command results', () => {
  const answer = message('answer', 'final_answer');
  const items = [message('progress'), answer,
    { id: 'thought', type: 'reasoning', _complete: true },
    { id: 'command', type: 'commandExecution', status: 'completed' },
  ];
  const presentation = turnPresentation(turn(items));
  assert.equal(presentation.assistant, answer);
  assert.deepEqual([...presentation.copyIds], ['answer']);
  assert.deepEqual(presentation.activity.map(item => item.id), ['progress', 'thought', 'command']);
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
  assert.equal(toolGroupLabel(items, true), '正在执行 2 个命令、1 次工具调用 · 有失败');
  assert.equal(toolGroupLabel(items, false), '已执行 2 个命令、1 次工具调用 · 有失败');
  assert.equal(toolGroupLabel(items.slice(0, 1), true), null);
});
