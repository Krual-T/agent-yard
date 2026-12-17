import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildTurnTranscriptEntries, buildTurnTranscriptRows, collapseTranscriptRows, currentAssistantMessage,
  foldedPromptKeys, hasAnsweringReply, isRunningWorkItem, turnTranscript, turnPhase,
} from '@agent-yard/agent-core';
import type { AppServerItem } from '@agent-yard/protocol';

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
const final = (id: string, text = id) => item(id, 'agentMessage', { phase: 'final_answer', text });
const commentary = (id: string, text = id) => item(id, 'agentMessage', { phase: 'commentary', text });
const prompt = (id: string, fields: Record<string, unknown> = {}) => item(id, 'userMessage', fields);

test('currentAssistantMessage follows MJjm clear rules and steering bookkeeping', () => {
  assert.equal(currentAssistantMessage([prompt('p'), final('a')])?.id, 'a');
  for (const clearing of [
    item('c', 'commandExecution'), item('r', 'reasoning'), item('d', 'dynamicToolCall'),
    item('m', 'mcpToolCall'), item('x', 'multi-agent-action'),
  ]) {
    assert.equal(currentAssistantMessage([prompt('p'), final('a'), clearing]), undefined, clearing.type);
  }
  assert.equal(currentAssistantMessage([prompt('p'), final('a'), item('g', 'imageGeneration', {
    failure: { type: 'usageLimitExceeded', limitId: 'image_gen' },
  })])?.id, 'a');
  assert.equal(currentAssistantMessage([prompt('p'), final('a'), item('g', 'imageGeneration', {
    failure: { type: 'usageLimitExceeded', limitId: 'other' },
  })]), undefined);
  assert.equal(currentAssistantMessage([prompt('p'), final('a'), item('r', 'realtime-transcript', {
    entries: [{ role: 'assistant' }],
  })])?.id, 'a');
  assert.equal(currentAssistantMessage([prompt('p'), final('a'), item('r', 'realtime-transcript', {
    entries: [{ role: 'user' }],
  })]), undefined);

  // A steering marker only preserves the current final when it consumes a pending id.
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), prompt('steer', { steeringStatus: 'accepted', searchItemId: 's1' }), final('b'),
    { id: 's1', type: 'steered' },
  ])?.id, 'b');
  assert.equal(currentAssistantMessage([prompt('p'), final('a'), { id: 'other', type: 'steered' }]), undefined);
  assert.equal(currentAssistantMessage([
    prompt('p'), prompt('pending', { steeringStatus: 'pending', searchItemId: 's1' }), final('a'),
  ]), undefined);

  // Unknown and retained item types keep the current final answer.
  for (const keeping of [
    item('t', 'todo-list', { plan: [{ step: 'a', status: 'inProgress' }] }),
    item('s', 'subAgentActivity', { agentThreadId: 'agent' }),
    item('u', 'userInputResponse', { completed: false }),
    item('x', 'customUnknownType'),
  ]) {
    assert.equal(currentAssistantMessage([prompt('p'), final('a'), keeping])?.id, 'a', keeping.type);
  }

  // Host conversion drops empty hook feedback and non-visible tool outputs.
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), item('hook', 'hookPrompt', { fragments: [{ text: '   ' }] }),
  ])?.id, 'a');
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), item('hook', 'hookPrompt', { fragments: [{ text: 'review this' }] }),
  ]), undefined);
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), item('out', 'functionCallOutput', { namespace: 'codex_app', name: 'exec', output: 'ok' }),
  ])?.id, 'a');
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), item('out', 'functionCallOutput', {
      namespace: 'codex_app', name: 'create_thread',
      output: '<codex_delegation>\n<source_thread_id>t1</source_thread_id>\n<input>go</input>\n</codex_delegation>',
    }),
  ]), undefined);
  assert.equal(currentAssistantMessage([
    prompt('p'), final('a'), item('out', 'functionCallOutput', {
      namespace: 'codex_app', name: 'automation_update',
      output: 'Automation: daily\nAutomation ID: a1',
    }),
  ]), undefined);
});

test('hasAnsweringReply only answers for a live final answer after the last user bubble', () => {
  assert.equal(hasAnsweringReply([prompt('p'), final('a')], 'inProgress'), true);
  assert.equal(hasAnsweringReply([prompt('p'), final('a')], 'completed'), false);
  assert.equal(hasAnsweringReply([prompt('p'), commentary('c')], 'inProgress'), false);
  assert.equal(hasAnsweringReply([prompt('p'), final('a'), prompt('follow-up')], 'inProgress'), false);
  assert.equal(hasAnsweringReply([prompt('p'), item('r', 'reasoning', { summary: ['still'] }), final('a')], 'inProgress'), true);
  assert.equal(hasAnsweringReply([prompt('p'), final('a'), item('r', 'reasoning', { summary: ['still'], completed: false })], 'inProgress'), false);
});

test('isRunningWorkItem mirrors eCUJ.X including aliases and subagent groups', () => {
  const running = (value: AppServerItem) => isRunningWorkItem(value, 0, 0, true);
  assert.equal(running(item('c', 'commandExecution', { status: 'inProgress' })), true);
  assert.equal(running(item('c', 'commandExecution', { status: 'completed' })), false);
  assert.equal(running(item('c', 'commandExecution', { status: 'interrupted' })), false);
  assert.equal(running(item('p', 'fileChange', { status: 'inProgress' })), true);
  assert.equal(running(item('p', 'fileChange', { status: 'completed' })), false);
  assert.equal(running(item('d', 'dynamicToolCall', { status: 'inProgress' })), true);
  assert.equal(running(item('k', 'contextCompaction', { status: 'inProgress' })), true);
  assert.equal(running(item('s', 'subAgentActivity')), false);
  assert.equal(running(item('s', 'subAgentActivity', {
    subagentGroup: [{ type: 'multi-agent-action', status: 'completed' }, { type: 'multi-agent-action', status: 'inProgress' }],
  })), true);
  assert.equal(running(item('m', 'collabAgentToolCall', { status: 'inProgress' })), true);
  assert.equal(running(item('t', 'todo-list', { plan: [{ step: 'a', status: 'completed' }] })), false);
  assert.equal(running(item('t', 'todo-list', { plan: [{ step: 'a', status: 'inProgress' }] })), true);
  assert.equal(running(item('e', 'exec', { status: 'inProgress' })), true);
  assert.equal(running(item('p', 'patch', { success: null })), true);
  assert.equal(running(item('p', 'patch', { success: true })), false);
});

test('rows carry first-user, hookPrompt, command and running flags without moving items', () => {
  const rows = buildTurnTranscriptRows([
    prompt('first', { isToolOutput: true }),
    item('hook', 'hookPrompt', { fragments: [{ text: 'one' }, { text: 'two' }] }),
    item('empty-hook', 'hookPrompt', { fragments: [] }),
    prompt('second', { isToolOutput: true }),
    item('cmd', 'commandExecution', { status: 'inProgress' }),
    item('proc', 'mcpToolCall', { server: 'fixture', tool: 'process_start' }),
    item('read', 'mcpToolCall', { server: 'fixture', tool: 'read', status: 'completed' }),
  ], { streaming: true });
  assert.deepEqual(rows.map(row => [row.key, row.role, row.userBubble, row.startsSlice, row.commandRow, row.runningWork]), [
    ['first', 'bubble', false, true, false, false],
    ['hook', 'bubble', true, true, false, false],
    ['second', 'keep', false, false, false, false],
    ['cmd', 'work', false, false, true, true],
    ['proc', 'work', false, false, true, false],
    ['read', 'work', false, false, false, false],
  ]);
  assert.equal(rows.find(row => row.key === 'hook')?.displayText, 'one\ntwo');
});

test('entries keep row order and attach one shared section to folded rows', () => {
  const rows = buildTurnTranscriptRows([
    prompt('p'), commentary('c1'), item('cmd', 'commandExecution', { status: 'completed' }), final('a'),
  ], { turnStatus: 'completed' });
  const collapsed = collapseTranscriptRows(rows, { phase: 'finished' });
  assert.deepEqual(collapsed.map(row => [row.key, row.recap?.kind ?? null]), [
    ['p', null], ['c1', 'collapse'], ['cmd', 'collapse'], ['a', null],
  ]);
  const built = buildTurnTranscriptEntries(collapsed, { phase: 'finished', response: { kind: 'answer', source: 'a' } });
  assert.deepEqual(built.entries.map(entry => entry.kind === 'header'
    ? ['header', entry.sectionKey]
    : ['row', entry.row.key, entry.sectionKey ?? null]), [
    ['row', 'p', null],
    ['header', 'disclosure'],
    ['header', 'recap:initial'],
    ['row', 'c1', 'recap:initial'],
    ['row', 'cmd', 'recap:initial'],
  ]);
  assert.equal(built.tail?.row.key, 'a');
  assert.equal(built.tail?.response?.kind, 'answer');
});

test('quiet responses use a response placeholder and footer stays separate', () => {
  const rows = buildTurnTranscriptRows([prompt('p'), commentary('c')], { turnStatus: 'inProgress', streaming: true });
  const footer = buildTurnTranscriptRows([item('footer', 'todo-list', { plan: [] })]);
  const built = buildTurnTranscriptEntries(rows, { phase: 'working', response: { kind: 'quiet' }, footer });
  assert.equal(built.tail?.row.key, 'response-placeholder');
  assert.equal(built.tail?.row.canOwnLatestTurnFollowContent, true);
  assert.equal(built.footer.length, 1);
  assert.equal(built.footer[0]?.row.key, 'footer');
});

test('working turns fold only work rows while finished turns also fold superseded replies', () => {
  const items = [prompt('p'), commentary('c1'), commentary('c2'), item('cmd', 'commandExecution', { status: 'completed' })];
  const working = turnTranscript(items, { streaming: true, turnStatus: 'inProgress' });
  assert.equal(working.phase, 'working');
  assert.deepEqual(working.rows.map(row => [row.key, row.recap?.kind ?? null]), [
    ['p', null], ['c1', null], ['c2', null], ['cmd', null],
  ]);
  const finished = turnTranscript([...items, final('a')], { turnStatus: 'completed' });
  assert.equal(finished.phase, 'finished');
  assert.deepEqual(finished.rows.map(row => [row.key, row.recap?.kind ?? null]), [
    ['p', null], ['c1', 'collapse'], ['c2', 'collapse'], ['cmd', 'collapse'], ['a', null],
  ]);
  assert.equal(turnPhase('interrupted', true), 'interrupted');
});

test('foldedPromptKeys keeps hook feedback visible while hiding acknowledged follow-ups', () => {
  const transcript = turnTranscript([
    prompt('first'), commentary('c'), prompt('follow-up'), prompt('hook', { hookFeedback: true }),
    final('a'), prompt('after'),
  ], { turnStatus: 'completed' });
  assert.deepEqual([...foldedPromptKeys(transcript.entries, transcript.readableKeys)], ['follow-up']);
});
