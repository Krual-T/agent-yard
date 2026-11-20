import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTurnItemEvent } from '../src/workspace/turn-item-events.ts';
import { mergeLiveTurns, type WorkspaceTurn } from '../src/workspace/turn-stream.ts';
import { turnChanges } from '../src/workspace/turn-changes.ts';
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
  assert.deepEqual(mergeLiveTurns([saved], [{ ...live, diff: 'canonical turn patch' }]),
    [{ ...saved, diff: 'canonical turn patch' }]);
});

test('the renderer keeps the retry notice without replacing a saved terminal error or reopening the turn', () => {
  const saved: TurnSummary = { id: 'turn', status: 'failed', itemsView: 'summary',
    error: { message: 'Provider failed' }, items: [{ id: 'user', type: 'userMessage' }] };
  const late: WorkspaceTurn = { id: saved.id, status: 'inProgress', items: [{ id: 'tool', type: 'commandExecution' }],
    retryMessage: 'Reconnecting 1/5' };
  assert.deepEqual(mergeLiveTurns([saved], [late]),
    [{ ...saved, retryMessage: late.retryMessage }]);
});

test('interrupted summaries keep observed activity until full history replaces it', () => {
  const prompt = { id: 'user', type: 'userMessage' };
  const liveProgress = { id: 'progress', type: 'agentMessage', phase: 'commentary', text: 'Checking…' };
  const lateReply = { id: 'live-answer', type: 'agentMessage', phase: 'final_answer', text: 'Uncommitted reply' };
  const savedReply = { id: 'saved-answer', type: 'agentMessage', phase: 'final_answer', text: 'Saved reply' };
  const live: WorkspaceTurn = { id: 'turn', status: 'interrupted', items: [prompt, liveProgress, lateReply] };
  const summary: TurnSummary = { id: live.id, status: 'interrupted', itemsView: 'summary', items: [prompt, savedReply] };
  assert.deepEqual(mergeLiveTurns([summary], [live]), [{ ...summary, items: [liveProgress, prompt, savedReply] }]);
  const full: TurnSummary = { ...summary, itemsView: 'full', items: [prompt, { ...liveProgress, text: 'Checked.' }, savedReply] };
  assert.deepEqual(mergeLiveTurns([full], [live]), [full]);
});

test('a completed summary only carries over activity for the inspected turn', () => {
  const command = { id: 'cmd', type: 'commandExecution', aggregatedOutput: 'Observed command result' };
  const answer = { id: 'saved-answer', type: 'agentMessage', phase: 'final_answer', text: 'Saved reply' };
  const observed = [{ id: 'turn', status: 'completed', items: [command,
    { ...answer, id: 'activity-answer', text: 'Stale reply' }] }] satisfies WorkspaceTurn[];
  const saved: TurnSummary = { id: 'turn', status: 'completed', itemsView: 'summary', items: [answer] };
  assert.deepEqual(mergeLiveTurns([saved], observed, 'another-turn'), [saved]);
  assert.deepEqual(mergeLiveTurns([saved], observed, saved.id), [{ ...saved, items: [command, answer] }]);
  const full: TurnSummary = { ...saved, itemsView: 'full', items: [{ ...command, aggregatedOutput: 'Saved command result' }, answer] };
  assert.deepEqual(mergeLiveTurns([full], observed, saved.id), [full]);
});

test('the latest turn diff wins over item patches and reports files and line counts', () => {
  const diff = 'diff --git a/report.md b/report.md\n--- a/report.md\n+++ b/report.md\n@@ -1 +1,2 @@\n-old\n+new\n++++ heading\n' +
    'diff --git a/old.md b/new.md\nsimilarity index 100%\nrename from old.md\nrename to new.md\n' +
    'diff --git a/deleted.md b/deleted.md\ndeleted file mode 100644\n--- a/deleted.md\n+++ /dev/null\n@@ -1 +0,0 @@\n-removed\n';
  const turn = { id: 'turn', status: 'inProgress', items: [
    { id: 'file', type: 'fileChange', status: 'completed', changes: [{ path: 'item-only', diff: '+older' }] },
  ], diff } satisfies TurnSummary & { diff: string };
  const { files, added, removed } = turnChanges(turn);
  assert.deepEqual(files.map(({ path, added, removed }) => ({ path, added, removed })), [
    { path: 'report.md', added: 2, removed: 1 },
    { path: 'new.md', added: 0, removed: 0 },
    { path: 'deleted.md', added: 0, removed: 1 },
  ]);
  assert.equal(added, 2);
  assert.equal(removed, 2);
  assert.equal(turnChanges({ ...turn, diff: '' }).files.length, 0, 'The backend can report a net-zero diff.');
});

test('history and interrupted turns show applied edits without proposals or declined patches', () => {
  const file = (status: string, path: string, diff = '@@ -1 +1 @@\n-old\n+new') =>
    ({ id: path, type: 'fileChange', status, changes: [{ path: '/fixture/project/' + path, diff }] });
  const items = [file('inProgress', 'pending'), file('declined', 'declined'), file('failed', 'failed'),
    file('completed', 'report.md'), file('completed', 'report.md', '@@ -1 +1,2 @@\n-new\n+updated\n+second')];
  const changes = turnChanges({ id: 'turn', status: 'interrupted', items }, '/fixture/project');
  assert.deepEqual(changes.files.map(file => file.path), ['report.md']);
  assert.equal(changes.files[0]?.patches.length, 2);
  assert.equal(changes.added, 3);
  assert.equal(changes.removed, 2);
});
