import test from 'node:test';
import assert from 'node:assert/strict';
import { createThreadState, applyEvent, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, itemText, reasoningSummary, mergeThreadMetadata, mergeReadStateMetadata, canResumeTurn } from '../public/state.mjs';

const update = (threadId, settings, seq) => ({ method: 'thread/settings/updated', params: { threadId, settings }, seq });

const unreadReceipt = { revision: 'z-opaque', firstUnread: { type: 'turn', turnId: 'new-turn' } };
const readReceipt = { revision: 'a-opaque', firstUnread: null };

test('loading older activity keeps the separately recovered opening question before the work and final answer', () => {
  const state = createThreadState('thread');
  const opening = { id: 'question', type: 'userMessage', content: [{ type: 'text', text: 'Original question' }] };
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'completed', openingItemId: 'question', itemsNextCursor: 'older', items: [
    opening, { id: 'latest-tool', type: 'commandExecution', command: 'finish', status: 'completed' },
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Final answer' },
  ] }] });
  mergeItemsPage(state, 'turn', { items: [{ turnId: 'turn', item: { id: 'earlier-tool', type: 'commandExecution', command: 'start', status: 'completed' } }], nextCursor: 'oldest' }, { prepend: true });
  assert.deepEqual(state.turns.get('turn').order, ['question', 'earlier-tool', 'latest-tool', 'answer']);
  mergeItemsPage(state, 'turn', { items: [{ turnId: 'turn', item: opening }], nextCursor: null }, { prepend: true });
  assert.deepEqual(state.turns.get('turn').order, ['question', 'earlier-tool', 'latest-tool', 'answer']);
  assert.equal(state.turns.get('turn').itemNextCursor, null);
});

test('Resume follows native interruption and transient-error eligibility and excludes quota or billing failures', () => {
  assert.equal(canResumeTurn({ status: 'interrupted' }), true);
  for (const info of ['serverOverloaded', 'internalServerError', { httpConnectionFailed: {} }, { responseStreamDisconnected: {} }]) {
    assert.equal(canResumeTurn({ status: 'failed', error: { codexErrorInfo: info } }), true);
  }
  for (const message of ['model is temporarily unavailable', "stream disconnected before completion: we're currently processing too many requests"]) {
    assert.equal(canResumeTurn({ status: 'failed', error: { codexErrorInfo: 'other', message } }), true);
  }
  for (const turn of [undefined, { status: 'completed' }, { status: 'inProgress' }, { status: 'failed' },
    { status: 'failed', error: { codexErrorInfo: 'other', message: 'model is temporarily unavailable due to billing' } },
    { status: 'failed', error: { codexErrorInfo: 'other', message: 'model is temporarily unavailable due to rate-limit' } },
    { status: 'failed', error: { codexErrorInfo: 'usageLimitExceeded' } }]) assert.equal(canResumeTurn(turn), false);
});

test('read receipts follow their dispatch cursors independently of message dates and opaque revisions', () => {
  const [thread] = mergeThreadMetadata(
    [{ id: 'thread', name: 'latest title', updatedAt: 100, readState: unreadReceipt, readStateEventCursor: 5 }],
    [{ id: 'thread', name: 'old title', updatedAt: 1, readState: readReceipt, readStateEventCursor: 8 }],
    [{ id: 'thread', updatedAt: 200, readState: unreadReceipt, readStateEventCursor: 6 }],
  );
  assert.equal(thread.name, 'latest title');
  assert.equal(thread.updatedAt, 200);
  assert.deepEqual(thread.readState, readReceipt);
  assert.equal(thread.readStateEventCursor, 8);
});

test('partial metadata retains a receipt while a sampled omission clears it and null remains explicit', () => {
  const original = { id: 'thread', readState: unreadReceipt, readStateEventCursor: 5 };
  assert.deepEqual(mergeReadStateMetadata(original, { name: 'renamed' }).readState, unreadReceipt);
  const missing = mergeReadStateMetadata(original, { readStateEventCursor: 7 });
  assert.equal(Object.hasOwn(missing, 'readState'), false);
  const unavailable = mergeReadStateMetadata(original, { readState: null, readStateEventCursor: 8 });
  assert.equal(unavailable.readState, null);
  assert.deepEqual(mergeReadStateMetadata(unavailable, { readState: unreadReceipt, readStateEventCursor: 6 }), unavailable);
  assert.deepEqual(original.readState, unreadReceipt);
});

test('late transcript snapshots and their turn cursors cannot roll back newer native receipts', () => {
  const state = createThreadState('thread');
  state.thread = { id: 'thread', readState: readReceipt, readStateEventCursor: 8 };
  mergeSnapshot(state, { thread: { id: 'thread', readState: unreadReceipt, readStateEventCursor: 5 }, eventCursor: 100, turns: [] });
  assert.deepEqual(state.thread.readState, readReceipt);
  replayAfterSnapshot(state, [{ method: 'thread/readState/changed', params: { threadId: 'thread', readState: unreadReceipt }, seq: 9 }], 100);
  assert.deepEqual(state.thread.readState, unreadReceipt);
  assert.equal(state.thread.readStateEventCursor, 9);
  assert.equal(applyEvent(state, { method: 'thread/readState/changed', params: { threadId: 'foreign', readState: readReceipt }, seq: 200 }), false);
  assert.equal(state.thread.readStateEventCursor, 9);
});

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

test('completed reasoning snapshots replace streamed text and reject late deltas', () => {
  const state = createThreadState('thread');
  const event = (method, params) => applyEvent(state, { method, params: { threadId: 'thread', turnId: 'turn', ...params } });
  event('item/started', { item: { id: 'reasoning', type: 'reasoning', summary: [], content: [] } });
  event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: 'An unfinished thought' });
  event('item/completed', { item: { id: 'reasoning', type: 'reasoning', summary: ['The authoritative completed thought'], content: [] } });
  const item = state.turns.get('turn').items.get('reasoning');
  assert.equal(itemText(item), 'The authoritative completed thought');
  const revision = state.revision;
  assert.equal(event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: 'late thought' }), false);
  assert.equal(state.revision, revision); assert.equal(itemText(item), 'The authoritative completed thought');
});

test('reasoning summaries preserve indexed parts and never include raw reasoning content', () => {
  const state = createThreadState('thread');
  const event = (method, params) => applyEvent(state, { method, params: { threadId: 'thread', turnId: 'turn', itemId: 'reasoning', ...params } });
  event('item/reasoning/summaryTextDelta', { summaryIndex: 1, delta: 'Second ' });
  event('item/reasoning/textDelta', { contentIndex: 0, delta: 'PRIVATE RAW CONTENT' });
  event('item/reasoning/summaryTextDelta', { summaryIndex: 0, delta: '**Checking**\n\nFirst summary' });
  event('item/reasoning/summaryTextDelta', { summaryIndex: 1, delta: 'summary' });
  const item = state.turns.get('turn').items.get('reasoning');
  assert.deepEqual(reasoningSummary(item), ['**Checking**\n\nFirst summary', 'Second summary']);
  assert.equal(itemText(item), '**Checking**\n\nFirst summary\n\nSecond summary');
  assert.equal(event('item/reasoning/summaryPartAdded', { summaryIndex: 2 }), false);
  assert.equal(event('item/reasoning/summaryTextDelta', { threadId: 'other', summaryIndex: 0, delta: 'foreign' }), false);

  const restored = createThreadState('history');
  mergeSnapshot(restored, { turns: [{ id: 'saved', status: 'completed', items: [
    { id: 'with-summary', type: 'reasoning', summary: ['Visible summary'], content: ['PRIVATE RAW CONTENT'] },
    { id: 'raw-only', type: 'reasoning', summary: [], content: ['PRIVATE RAW CONTENT'] },
  ] }] });
  assert.equal(itemText(restored.turns.get('saved').items.get('with-summary')), 'Visible summary');
  assert.equal(itemText(restored.turns.get('saved').items.get('raw-only')), '');
});

test('reasoning rejects invalid segment indexes before creating any turn or item', () => {
  const state = createThreadState('thread');
  for (const [method, field] of [['item/reasoning/summaryTextDelta', 'summaryIndex'], ['item/reasoning/textDelta', 'contentIndex']]) {
    for (const index of [-1, 1.5, '0', Number.MAX_SAFE_INTEGER + 1, NaN, Infinity]) {
      assert.equal(applyEvent(state, { method, params: { threadId: 'thread', turnId: 'turn', itemId: 'reasoning', [field]: index, delta: 'invalid' } }), false);
    }
  }
  assert.equal(state.turns.size, 0); assert.equal(state.revision, 0);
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

const request = (id, threadId = 'thread') => ({ id, method: 'item/commandExecution/requestApproval', params: { threadId } });
const requested = (value, requestsRevision, seq) => ({ method: 'workbench/request', params: value, requestsRevision, seq });
const resolved = (id, requestsRevision, seq, threadId = 'thread') => ({ method: 'serverRequest/resolved', params: { threadId, requestId: id }, requestsRevision, seq });

test('host tool calls from an older backend do not become human requests or revive older approvals', () => {
  const state = createThreadState('thread');
  const hostTool = { id:'host-tool',method:'item/tool/call',params:{threadId:'thread',namespace:'codex_app',tool:'read_thread'} };
  mergeSnapshot(state, {turns:[],requests:[hostTool,request('approval')],requestsRevision:2});
  assert.deepEqual([...state.requests.keys()], ['approval']);
  assert.equal(applyEvent(state, requested({...hostTool,id:'next-tool'},3)), false);
  assert.equal(state.requestsRevision, 3, 'ignored tool events still advance request ordering');
  mergeSnapshot(state, {turns:[],requests:[hostTool],requestsRevision:2});
  assert.deepEqual([...state.requests.keys()], ['approval'], 'older snapshots cannot remove the real pending approval');
  applyEvent(state, resolved('approval',4));
  mergeSnapshot(state, {turns:[],requests:[hostTool,request('approval')],requestsRevision:2});
  assert.equal(state.requests.size, 0);
  applyEvent(state, requested({id:'question',method:'item/tool/requestUserInput',params:{threadId:'thread',questions:[]}},5));
  assert.deepEqual([...state.requests.keys()], ['question']);
});

test('a later local resolution sharing the snapshot event cursor removes its approval', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [], requests: [request('approval')], requestsRevision: 3, eventCursor: 9 });
  replayAfterSnapshot(state, [resolved('approval', 4, 9)], 9);
  assert.equal(state.requests.size, 0);
  assert.equal(state.requestsRevision, 4);
  assert.equal(applyEvent(state, requested(request('approval'), 3, 10)), false);
  assert.equal(state.requests.size, 0, 'a delayed original request cannot resurrect a resolved approval');
});

test('request replay follows its own revision when the turn cursor is newer', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { thread: { id: 'thread', model: 'snapshot' }, turns: [], requests: [], requestsRevision: 2, eventCursor: 20 });
  replayAfterSnapshot(state, [requested(request('approval'), 3, 19), update('thread', { model: 'stale' }, 19)], 20);
  assert.deepEqual([...state.requests.keys()], ['approval']);
  assert.equal(state.thread.model, 'snapshot', 'ordinary thread events still use the turn snapshot cursor');
  replayAfterSnapshot(state, [resolved('approval', 4, 19)], 20);
  assert.equal(state.requests.size, 0);
  assert.equal(state.requestsRevision, 4);
});

test('a delayed request snapshot cannot restore a resolved request or remove a newer one', () => {
  const state = createThreadState('thread');
  const stale = { turns: [], requests: [request('old')], requestsRevision: 2 };
  mergeSnapshot(state, stale);
  applyEvent(state, resolved('old', 3));
  applyEvent(state, requested(request('new'), 4));
  mergeSnapshot(state, stale);
  assert.deepEqual([...state.requests.keys()], ['new']);
  assert.equal(state.requestsRevision, 4);
  mergeSnapshot(state, { turns: [], requests: [], requestsRevision: 9 }, { prepend: true });
  assert.deepEqual([...state.requests.keys()], ['new'], 'an older history page does not reconcile current requests');
  assert.equal(state.requestsRevision, 4);
  mergeSnapshot(state, { turns: [], requests: [{ ...request('new'), params: { threadId: 'thread', command: 'current details' } }], requestsRevision: 4 });
  assert.equal(state.requests.get('new').params.command, 'current details', 'an equally current snapshot may restore request details');
});

test('foreign request versions and duplicate resolutions do not advance the thread request state', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [], requests: [request('approval')], requestsRevision: 2 });
  assert.equal(applyEvent(state, requested(request('foreign', 'other'), 100)), false);
  assert.equal(applyEvent(state, resolved('approval', 101, undefined, 'other')), false);
  assert.equal(state.requestsRevision, 2);
  assert.equal(applyEvent(state, resolved('approval', 3)), true);
  const revision = state.revision;
  assert.equal(applyEvent(state, resolved('approval', 3)), false);
  assert.equal(state.revision, revision);
  assert.equal(state.requestsRevision, 3);
});

test('unversioned request snapshots and replay retain the legacy event cursor behavior', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [], requests: [request('existing')] });
  replayAfterSnapshot(state, [resolved('existing', undefined, 10), requested(request('stale'), undefined, 9), requested(request('fresh'), undefined, 11)], 10);
  assert.deepEqual([...state.requests.keys()], ['existing', 'fresh']);
  applyEvent(state, resolved('existing'));
  assert.deepEqual([...state.requests.keys()], ['fresh']);
  mergeSnapshot(state, { turns: [], requests: [] });
  assert.equal(state.requests.size, 0);
});
