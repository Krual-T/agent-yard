import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTurnItemEvent } from '../src/workspace/turn-item-events.ts';
import { mergeLiveTurns } from '../src/workspace/turn-stream.ts';
import type { ThreadItemSummary, TurnSummary } from '../lib/codex-protocol.ts';

test('early command output and commentary survive a later item start, and persisted output replaces the live text', () => {
  let output = applyTurnItemEvent('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'first\n' });
  output = applyTurnItemEvent('item/started', { item: { id: 'cmd', type: 'commandExecution', command: 'fixture', aggregatedOutput: null } }, output);
  output = applyTurnItemEvent('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'second' }, output);
  assert.deepEqual(output, { id: 'cmd', type: 'commandExecution', command: 'fixture', aggregatedOutput: 'first\nsecond' });
  assert.equal(applyTurnItemEvent('item/completed', {
    item: { id: 'cmd', type: 'commandExecution', aggregatedOutput: 'authoritative', exitCode: 0 },
  }, output)?.aggregatedOutput, 'authoritative');
  const early = applyTurnItemEvent('item/agentMessage/delta', { itemId: 'comment', delta: 'Working on it' });
  const started = applyTurnItemEvent('item/started', { item: { id: 'comment', type: 'agentMessage', phase: 'commentary', text: '' } }, early);
  assert.deepEqual(started, { id: 'comment', type: 'agentMessage', phase: 'commentary', text: 'Working on it' });
});

test('reasoning summaries, tool progress and patch revisions update only their corresponding item', () => {
  const initial = { id: 'reason', type: 'reasoning', summary: ['Opening files'] };
  assert.equal(applyTurnItemEvent('item/reasoning/textDelta', { itemId: initial.id, delta: 'unpublished content' }, initial), undefined);
  assert.equal(applyTurnItemEvent('item/reasoning/summaryTextDelta', { itemId: initial.id, summaryIndex: -1, delta: 'invalid' }, initial), undefined);
  assert.equal(applyTurnItemEvent('item/reasoning/summaryTextDelta', { itemId: 'other', summaryIndex: 0, delta: 'invalid' }, initial), undefined);
  const second = applyTurnItemEvent('item/reasoning/summaryPartAdded', { itemId: initial.id, summaryIndex: 1 }, initial);
  const combined = applyTurnItemEvent('item/reasoning/summaryTextDelta', { itemId: initial.id, summaryIndex: 1, delta: 'Reading results' }, second);
  assert.deepEqual(combined?.summary, ['Opening files', 'Reading results']);
  assert.deepEqual(initial.summary, ['Opening files']);
  const tool = applyTurnItemEvent('item/mcpToolCall/progress', { itemId: 'tool', message: 'Opening fixture' });
  assert.equal(tool?.activityProgress, 'Opening fixture');
  assert.equal(applyTurnItemEvent('item/plan/delta', { itemId: 'tool', delta: 'wrong type' }, tool), undefined);
  const changes = [{ path: 'demo.ts', kind: { type: 'add' }, diff: '+sample' }];
  const patch = applyTurnItemEvent('item/fileChange/patchUpdated', { itemId: 'patch', changes });
  assert.deepEqual(patch?.changes, changes);
});

test('a saved active summary keeps live tools and a saved terminal turn replaces transient activity', () => {
  const item = (id: string, type: string, attributes = {}): ThreadItemSummary => ({ id, type, ...attributes });
  const history: TurnSummary = { id: 'turn', status: 'inProgress', items: [item('user', 'userMessage')] };
  const live: TurnSummary = { id: 'turn', status: 'inProgress', items: [item('tool', 'commandExecution', { aggregatedOutput: 'live' })] };
  assert.deepEqual(mergeLiveTurns([history], [live])[0]?.items.map(row => row.id), ['user', 'tool']);
  const saved: TurnSummary = { ...history, status: 'completed', itemsView: 'summary', items: [...history.items, item('answer', 'agentMessage')] };
  assert.deepEqual(mergeLiveTurns([saved], [live]), [saved]);
});
