import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appServerNotification, appServerRequest, readAppServerEvent } from '@agent-yard/agent-core';

test('normalizes the Yard notification envelope to the App Server event shape', () => {
  const event = appServerNotification({
    type: 'mcp-notification', hostId: 'local', method: 'item/agentMessage/delta', seq: 12,
    params: { threadId: 'thread-1', turnId: 'turn-1', itemId: 'item-1', delta: 'hello' },
  });
  assert.deepEqual(event, {
    source: 'notification', hostId: 'local', method: 'item/agentMessage/delta', seq: 12,
    params: { threadId: 'thread-1', turnId: 'turn-1', itemId: 'item-1', delta: 'hello' },
  });
});

test('normalizes request envelopes and raw socket messages with the same fields', () => {
  const wrapped = appServerRequest({
    type: 'mcp-request', hostId: 'remote', request: {
      id: 'request-1', method: 'item/tool/requestUserInput',
      params: { threadId: 'thread-1', turnId: 'turn-1', questions: [] },
    },
  });
  assert.equal(wrapped?.source, 'request');
  assert.equal(wrapped?.id, 'request-1');
  assert.equal(wrapped?.method, 'item/tool/requestUserInput');
  assert.deepEqual(wrapped?.params, { threadId: 'thread-1', turnId: 'turn-1', questions: [] });

  const raw = readAppServerEvent({ method: 'thread/started', params: { threadId: 'thread-1' }, seq: 2 });
  assert.deepEqual(raw, {
    source: 'notification', method: 'thread/started', params: { threadId: 'thread-1' }, seq: 2,
  });
});

test('tracks 47938 item timings and canonical item slots', async () => {
  const { createTranscriptState, applyItemLifecycle, applyOutputDelta } = await import('@agent-yard/agent-core');
  const state = createTranscriptState();
  const message = { id: 'msg', type: 'agentMessage', phase: 'final_answer', text: 'Done' };
  applyItemLifecycle(state, 'item/started', { item: message, startedAtMs: 1000 }, { now: 1000 });
  assert.deepEqual(state.itemTimingsById.msg, { startedAtMs: 1000, completedAtMs: null, isInProgress: true });
  assert.equal(state.aeonAssistantMessageStartedAtMsById.msg, 1000);
  assert.equal(state.finalAssistantStartedAtMs, 1000);
  applyItemLifecycle(state, 'item/completed', { item: message, completedAtMs: 1500 }, { now: 1500 });
  assert.deepEqual(state.itemTimingsById.msg, { startedAtMs: 1000, completedAtMs: 1500 });
  assert.equal(state.agentMessageCompletedAtMsById.msg, 1500);
  assert.equal(state.completedItemIds.msg, undefined);
  assert.equal(state.firstTurnWorkItemStartedAtMs, 1000);
  applyItemLifecycle(state, 'item/completed', { item: { id: 'cmd', type: 'commandExecution', durationMs: 200 }, completedAtMs: 2000 }, { now: 2000, reconnect: true });
  assert.equal(state.commandExecutionStartedAtMsById.cmd, 1800);
  assert.equal(state.completedItemIds.cmd, true);
  const truncated = applyOutputDelta({ id: 'cmd', type: 'commandExecution', aggregatedOutput: 'a'.repeat(19_990) }, 'b'.repeat(20), 20_000);
  assert.ok(String(truncated.aggregatedOutput).startsWith('[output truncated]\n'));
  assert.equal(String(truncated.aggregatedOutput).length, '[output truncated]\n'.length + 20_000);
});

test('pairs steered boundaries with steering user messages in the target turn', async () => {
  const { TurnStream } = await import('@agent-yard/agent-core');
  const stream = new TurnStream('thread');
  stream.connect();
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'turn/started', params: {
    threadId: 'thread', turn: { id: 'turn-1', status: 'inProgress', items: [] } } } });
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'turn/started', params: {
    threadId: 'thread', turn: { id: 'turn-2', status: 'inProgress', items: [] } } } });
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'item/started', params: {
    threadId: 'thread', turnId: 'turn-1', item: { id: 'steer', type: 'steeringUserMessage', input: [{ type: 'text', text: 'Hurry' }], targetTurnId: 'turn-2' } } } });
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'item/started', params: {
    threadId: 'thread', turnId: 'turn-1', item: { id: 'steered', type: 'steered' } } } });
  await Promise.resolve();
  const turns = stream.read();
  const target = turns.find(turn => turn.id === 'turn-2');
  const source = turns.find(turn => turn.id === 'turn-1');
  assert.ok(target?.items.some(item => item.id === 'steer'), 'steering message lands in its target turn');
  assert.equal(source?.items.some(item => item.id === 'steer'), false);
  assert.ok(source?.items.some(item => item.id === 'steered'), 'source turn keeps the slice boundary marker');
  assert.equal(stream.readTranscript().turnsByKey['turn-2']?.itemSlots.entries.some(slot => slot.itemId === 'steer'), true);

  // Also queue steeringUserMessage when targetTurnId arrives before turn/started.
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'item/started', params: {
    threadId: 'thread', turnId: 'turn-2', item: { id: 'delayed-steer', type: 'steeringUserMessage', input: [{ type: 'text', text: 'Next turn' }], targetTurnId: 'turn-3' } } } });
  stream.receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'turn/started', params: {
    threadId: 'thread', turn: { id: 'turn-3', status: 'inProgress', items: [] } } } });
  await Promise.resolve();
  assert.equal(stream.read().find(turn => turn.id === 'turn-3')?.items.some(item => item.id === 'delayed-steer'), true);
  assert.equal(stream.read().find(turn => turn.id === 'turn-2')?.items.some(item => item.id === 'delayed-steer'), false);
  stream.disconnect();
});
