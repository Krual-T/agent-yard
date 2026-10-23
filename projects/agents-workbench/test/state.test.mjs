import test from 'node:test';
import assert from 'node:assert/strict';
import { createThreadState, applyEvent, mergeSnapshot, replayAfterSnapshot, itemText } from '../public/state.mjs';

const update = (threadId, settings, seq) => ({ method: 'thread/settings/updated', params: { threadId, settings }, seq });

test('settings notifications merge only the six runtime fields into the existing thread', () => {
  const state = createThreadState('thread');
  const thread = { id: 'thread', name: 'Original', cwd: '/project', status: { type: 'idle' }, model: 'old' };
  state.thread = thread;
  const order = state.order, turns = state.turns, requests = state.requests;
  const settings = { model: 'new', modelProvider: 'provider', reasoningEffort: 'high', approvalPolicy: 'never', sandboxMode: 'danger-full-access', serviceTier: 'fast' };
  assert.equal(applyEvent(state, update('thread', { ...settings, id: 'foreign', name: 'Injected', cwd: '/other', status: { type: 'active' }, config: { token: 'private' } })), true);
  assert.equal(state.thread, thread);
  assert.deepEqual(thread, { id: 'thread', name: 'Original', cwd: '/project', status: { type: 'idle' }, ...settings });
  assert.equal(state.order, order);
  assert.equal(state.turns, turns);
  assert.equal(state.requests, requests);
  assert.equal(state.revision, 1);
  assert.equal(state.settingsRevision, 1);
});

test('settings notifications preserve explicit nulls and retain fields absent from a partial update', () => {
  const state = createThreadState('thread');
  state.thread = { id: 'thread', model: 'current', modelProvider: 'provider', reasoningEffort: 'high', approvalPolicy: 'never', sandboxMode: 'workspace-write', serviceTier: 'fast' };
  applyEvent(state, update('thread', { reasoningEffort: null, serviceTier: null }));
  assert.deepEqual(state.thread, { id: 'thread', model: 'current', modelProvider: 'provider', reasoningEffort: null, approvalPolicy: 'never', sandboxMode: 'workspace-write', serviceTier: null });
  applyEvent(state, update('thread', { model: null, modelProvider: null, approvalPolicy: null, sandboxMode: null }));
  assert.deepEqual(state.thread, { id: 'thread', model: null, modelProvider: null, reasoningEffort: null, approvalPolicy: null, sandboxMode: null, serviceTier: null });
  assert.equal(state.settingsRevision, 2);
});

test('settings notifications reject another thread, missing attribution, and unknown-only fields', () => {
  const state = createThreadState('thread');
  state.thread = { id: 'thread', model: 'current' };
  assert.equal(applyEvent(state, update('other', { model: 'foreign' })), false);
  assert.equal(applyEvent(state, update(undefined, { model: 'unattributed' })), false);
  assert.equal(applyEvent(state, update('thread', { cwd: '/injected' })), false);
  assert.deepEqual(state.thread, { id: 'thread', model: 'current' });
  assert.equal(state.revision, 0);
  assert.equal(state.settingsRevision, 0);
  const pending = createThreadState('thread');
  assert.equal(applyEvent(pending, update('thread', { model: 'early' })), true);
  assert.deepEqual(pending.thread, { id: 'thread', model: 'early' });
  assert.equal(pending.settingsRevision, 1);
});

test('snapshot replay keeps authoritative settings through the cursor and applies later notifications in order', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { thread: { id: 'thread', model: 'snapshot-model', reasoningEffort: 'high', serviceTier: 'fast' }, turns: [], eventCursor: 20 });
  replayAfterSnapshot(state, [
    update('thread', { model: 'stale-model', reasoningEffort: 'low' }, 19),
    update('thread', { reasoningEffort: 'medium' }, 20),
    update('thread', { reasoningEffort: 'xhigh', serviceTier: 'fast' }, 21),
    update('other', { model: 'foreign' }, 22),
    update('thread', { reasoningEffort: null, serviceTier: null }, 23),
  ], 20);
  assert.deepEqual(state.thread, { id: 'thread', model: 'snapshot-model', reasoningEffort: null, serviceTier: null });
  assert.equal(state.settingsRevision, 2);
});

test('plan text streams in order, final snapshots replace deltas, and completed plans reject late deltas', () => {
  const state = createThreadState('thread');
  const delta = (text, threadId = 'thread') => ({ method: 'item/plan/delta', params: { threadId, turnId: 'turn', itemId: 'plan', delta: text } });
  assert.equal(applyEvent(state, delta('1. Inspect\n')), true);
  assert.equal(applyEvent(state, delta('2. Implement')), true);
  const turn = state.turns.get('turn'), item = turn.items.get('plan');
  assert.equal(item.type, 'plan');
  assert.equal(itemText(item), '1. Inspect\n2. Implement');
  assert.equal(applyEvent(state, delta('foreign', 'other')), false);
  applyEvent(state, { method: 'item/completed', params: { threadId: 'thread', turnId: 'turn', item: { id: 'plan', type: 'plan', text: '# Final plan\n1. Build\n2. Verify' } } });
  assert.equal(itemText(turn.items.get('plan')), '# Final plan\n1. Build\n2. Verify');
  const revision = state.revision;
  assert.equal(applyEvent(state, delta('late text')), false);
  assert.equal(state.revision, revision);
  assert.equal(itemText(turn.items.get('plan')), '# Final plan\n1. Build\n2. Verify');
});

test('collaboration mode settings stay attributed to their thread through snapshot replay', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { thread: { id: 'thread', collaborationMode: 'plan' }, turns: [], eventCursor: 10 });
  replayAfterSnapshot(state, [update('thread', { collaborationMode: 'default' }, 9), update('other', { collaborationMode: 'default' }, 11)], 10);
  assert.equal(state.thread.collaborationMode, 'plan');
  assert.equal(applyEvent(state, update('thread', { collaborationMode: 'default', developer_instructions: 'private' })), true);
  assert.equal(state.thread.collaborationMode, 'default');
  assert.equal(Object.hasOwn(state.thread, 'developer_instructions'), false);
});
