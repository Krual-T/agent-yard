import assert from 'node:assert/strict';
import test from 'node:test';
import { createSubmissions, validSubmissionReceipt } from '../public/submissions.mjs';

const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const accepted = clientUserMessageId => ({ clientUserMessageId, status: 'accepted', match: { turnId: 'turn', itemId: 'user' }, nextCursor: null });
const unknown = nextCursor => ({ clientUserMessageId: 'message', status: 'unknown', nextCursor });

test('an uncertain paste submission restores only the recorded attachment IDs for read-only acknowledgement after refresh', async () => {
  const h = harness(), pastedTexts = { scope: 'thread', sourceScope: 'draft:/workspace', items: [{ id: 'submitted-paste' }] };
  const entry = h.begin('turns', { pastedTexts }); h.tracker.unknown(entry);
  const restored = harness(h.saved); restored.respond(() => accepted('message'));
  await restored.tracker.reconcile('thread');
  assert.deepEqual(restored.confirmations[0].pastedTexts, pastedTexts);
  assert.equal(restored.calls.every(call => call.options.body === undefined), true);
});
function harness(saved = new Map()) {
  const current = { threadId: 'thread', connected: true, supported: true, generation: 1 };
  const calls = [], confirmations = [], changes = [];
  const storage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) };
  let respond = () => unknown(null);
  const tracker = createSubmissions({ context: () => current, storage,
    api: async (path, options) => { calls.push({ path, options }); return respond(path, options); },
    onAccepted: entry => confirmations.push(entry), onChange: id => changes.push(id) });
  return { tracker, current, saved, calls, confirmations, changes, respond: handler => { respond = handler; },
    begin: (route = 'turns', options = {}) => tracker.begin('thread', { clientUserMessageId: 'message', route, ...(route === 'steer' ? { expectedTurnId: 'turn' } : {}), ...options }) };
}

test('empty Resume recovers only its validated receipt, survives refresh, and never matches user-message history', async () => {
  const first = harness(), entry = first.begin('resume'); first.tracker.unknown(entry);
  const h = harness(first.saved), restored = h.tracker.pending('thread');
  assert.equal(restored.route, 'resume');
  h.tracker.observeItems('thread', [{ type: 'userMessage', id: 'unrelated', clientId: 'message' }]);
  assert.equal(h.tracker.pending('thread'), restored);
  h.respond(() => unknown(null)); await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), restored);
  assert.equal(restored.exhausted, true);
  assert.match(h.calls[0].path, /clientUserMessageId=message&kind=resume$/);
  h.respond(() => accepted('message')); await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), restored);
  assert.match(restored.error, /记录不完整/);
  h.respond(() => ({ clientUserMessageId: 'message', status: 'accepted', match: { kind: 'resume', turnId: 'continued' }, nextCursor: null }));
  await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.ok(h.calls.every(call => !call.options?.body));
});

test('empty Resume validates the native turn receipt before releasing its gate', () => {
  const h = harness(), entry = h.begin('resume');
  assert.throws(() => h.tracker.receipt(entry, {}), error => error.uncertain);
  assert.equal(h.tracker.pending('thread'), entry);
  h.tracker.receipt(entry, { turn: { id: 'continued' } });
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('acceptance before a lost HTTP receipt clears only that submission once', () => {
  const h = harness(); let cleanups = 0;
  const first = h.begin('turns', { accepted: () => cleanups++ });
  h.tracker.observeEvent({ method: 'item/started', params: { threadId: 'thread', item: { type: 'userMessage', id: 'user', clientId: 'message' } } });
  assert.equal(cleanups, 1);
  assert.equal(h.tracker.unknown(first), false, 'a late timeout cannot resurrect a confirmed send');
  const next = h.tracker.begin('thread', { clientUserMessageId: 'next', route: 'turns' });
  h.tracker.receipt(first, { turn: { id: 'turn' } });
  h.tracker.reject(first);
  assert.equal(h.tracker.pending('thread'), next, 'an older receipt cannot release a newer submission');
  assert.equal(h.confirmations.length, 1);
});

test('unknown submission persists across reload using only correlation metadata', () => {
  const h = harness();
  const entry = h.begin('steer', { accepted: () => assert.fail('restored submission must preserve the current draft') });
  h.tracker.unknown(entry);
  const record = JSON.parse([...h.saved.values()][0]);
  assert.deepEqual(record, [{ threadId: 'thread', clientUserMessageId: 'message', route: 'steer', expectedTurnId: 'turn' }]);
  const restored = harness(h.saved);
  assert.equal(restored.tracker.pending('thread').phase, 'unknown');
  assert.throws(() => restored.begin(), /待确认/);
  assert.doesNotThrow(() => restored.tracker.begin('other', { clientUserMessageId: 'other-message', route: 'turns' }));
  restored.tracker.observeItems('thread', [{ type: 'userMessage', id: 'user', clientId: 'message' }]);
  assert.equal(restored.tracker.pending('thread'), undefined);
  assert.equal(restored.confirmations[0].restored, true);
});

test('reload while the write is in flight restores an unknown gate', () => {
  const h = harness(); h.begin();
  const restored = harness(h.saved);
  assert.equal(restored.tracker.pending('thread').phase, 'unknown');
});

test('only a matching native user clientId from the same thread confirms a send', () => {
  const h = harness(), entry = h.begin(); h.tracker.unknown(entry);
  for (const item of [{ type: 'userMessage', id: 'user', clientId: 'different', text: 'same text' },
    { type: 'userMessage', id: 'user', text: 'same text' }, { type: 'agentMessage', id: 'agent', clientId: 'message' }, { type: 'userMessage', clientId: 'message' }]) h.tracker.observeItems('thread', [item]);
  h.tracker.observeItems('different-thread', [{ type: 'userMessage', id: 'user', clientId: 'message' }]);
  h.tracker.observeEvent({ method: 'turn/completed', params: { threadId: 'thread', turn: { id: 'turn', status: 'completed', items: [] } } });
  assert.equal(h.tracker.pending('thread'), entry);
  h.tracker.observeEvent({ method: 'turn/completed', params: { threadId: 'thread', turn: { id: 'turn', items: [{ type: 'userMessage', id: 'user', clientId: 'message' }] } } });
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('six small pages bound each check and a later check continues into long history', async () => {
  const h = harness(), entry = h.begin(); h.tracker.unknown(entry);
  h.respond(path => { const cursor = Number(new URL(path, 'http://fixture').searchParams.get('cursor') || 0); return cursor === 8 ? accepted('message') : unknown(String(cursor + 1)); });
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 6);
  assert.equal(entry.cursor, '6');
  assert.equal(h.tracker.pending('thread'), entry);
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 9);
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.ok(h.calls.every(call => !call.options.body));
});

test('exhausting history keeps the gate and rechecks the newest records next time', async () => {
  const h = harness(), entry = h.begin(); h.tracker.unknown(entry);
  await h.tracker.reconcile('thread');
  assert.equal(entry.exhausted, true);
  assert.equal(h.tracker.pending('thread'), entry);
  h.respond(() => accepted('message'));
  await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.equal(new URL(h.calls[1].path, 'http://fixture').searchParams.has('cursor'), false);
});

test('queue reconciliation reads five-item pages before checking executed history', async () => {
  const h = harness(), entry = h.begin('queue'); h.tracker.unknown(entry);
  h.respond(path => path.includes('/queue?') ? { data: [], nextCursor: null } : accepted('message'));
  await h.tracker.reconcile('thread');
  assert.match(h.calls[0].path, /queue\?limit=5$/);
  assert.match(h.calls[1].path, /submission\?clientUserMessageId=message$/);
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('a queued client ID on a later queue page confirms acceptance without a write', async () => {
  const h = harness(), entry = h.begin('queue'); h.tracker.unknown(entry);
  h.respond(path => path.includes('cursor=next') ? { data: [{ id: 'queued', clientUserMessageId: 'message' }], nextCursor: null }
    : { data: [{ id: 'other', clientUserMessageId: 'other' }], nextCursor: 'next' });
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 2);
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('read failure or repeated cursor preserves the gate and allows a fresh retry', async () => {
  const h = harness(), entry = h.begin(); h.tracker.unknown(entry);
  h.respond(() => unknown('same'));
  await h.tracker.reconcile('thread');
  assert.match(entry.error, /游标/);
  assert.equal(h.tracker.pending('thread'), entry);
  h.respond(() => { throw new Error('read failed'); });
  await h.tracker.reconcile('thread');
  assert.match(entry.error, /read failed/);
  h.respond(() => accepted('message'));
  await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('a delayed read from an earlier connection cannot confirm a pending submission', async () => {
  const h = harness(), entry = h.begin(), reply = deferred(); h.tracker.unknown(entry);
  h.respond(() => reply.promise);
  const reading = h.tracker.reconcile('thread');
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 1, 'only one check per thread may be in flight');
  h.current.generation++; h.tracker.syncContext();
  reply.resolve(accepted('message')); await reading;
  assert.equal(h.tracker.pending('thread'), entry);
  h.respond(() => accepted('message'));
  await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), undefined);
});

test('malformed success receipts remain uncertain for all three submission routes', () => {
  for (const route of ['turns', 'steer', 'queue']) {
    const h = harness(), entry = h.begin(route);
    assert.throws(() => h.tracker.receipt(entry, {}), error => error.uncertain === true);
    h.tracker.unknown(entry);
    assert.equal(h.tracker.pending('thread'), entry);
  }
  assert.equal(validSubmissionReceipt({ route: 'steer', expectedTurnId: 'turn' }, { turnId: 'other' }), false);
  assert.equal(validSubmissionReceipt({ route: 'queue', clientUserMessageId: 'message' }, { queuedSubmission: { id: 'q', clientUserMessageId: 'other', input: [{ type: 'text', text: 'same text' }] } }), false);
});

test('steer recovery receipts confirm only their explicit start or queue route and complete identity', () => {
  const turn = { turn: { id: 'recovered-turn' } };
  const queued = { queuedSubmission: { id: 'queued', clientUserMessageId: 'message', input: [{ type: 'text', text: 'follow up' }] } };
  for (const [submittedAs, receipt] of [['turns', turn], ['queue', queued]]) {
    const h = harness(), entry = h.begin('steer');
    assert.throws(() => h.tracker.receipt(entry, receipt), error => error.uncertain === true);
    h.tracker.receipt(entry, { ...receipt, submittedAs });
    assert.equal(h.tracker.pending('thread'), undefined);
  }
  const entry = { route: 'steer', expectedTurnId: 'turn', clientUserMessageId: 'message' };
  for (const receipt of [
    { submittedAs: 'turns' }, { submittedAs: 'queue', ...turn },
    { submittedAs: 'invalid', turnId: 'turn' },
    { submittedAs: 'queue', queuedSubmission: { ...queued.queuedSubmission, clientUserMessageId: 'other' } },
    { submittedAs: 'queue', queuedSubmission: { ...queued.queuedSubmission, input: [] } },
  ]) assert.equal(validSubmissionReceipt(entry, receipt), false);
});

test('a redirected Steer receipt must correlate the original turn and exact client ID', () => {
  const h = harness(), entry = h.begin('steer');
  const receipt = { turnId: 'current-turn', redirectedFromTurnId: 'turn', clientUserMessageId: 'message' };
  for (const invalid of [
    { turnId: 'current-turn' }, { ...receipt, redirectedFromTurnId: 'other' },
    { ...receipt, clientUserMessageId: 'other' }, { ...receipt, clientUserMessageId: undefined },
    { ...receipt, turnId: '' }, { ...receipt, turnId: 'bad\nid' },
  ]) {
    assert.throws(() => h.tracker.receipt(entry, invalid), error => error.uncertain === true);
    assert.equal(h.tracker.pending('thread'), entry);
  }
  h.tracker.receipt(entry, receipt);
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.equal(h.confirmations.length, 1);
});

test('a lost redirect receipt survives refresh and confirms history without requiring the old turn ID', async () => {
  const first = harness(), entry = first.begin('steer'); first.tracker.unknown(entry);
  const h = harness(first.saved);
  h.respond(path => path.includes('/queue?') ? { data: [], nextCursor: null }
    : { ...accepted('message'), match: { turnId: 'current-turn', itemId: 'redirected-user' } });
  await h.tracker.reconcile('thread');
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.equal(h.confirmations[0].expectedTurnId, 'turn');
  assert.equal(h.confirmations[0].restored, true);
  assert.ok(h.calls.every(call => !call.options.body));
});

test('a restored steer with a lost compact fallback receipt checks the native queue first', async () => {
  const original = harness(); original.tracker.unknown(original.begin('steer'));
  const h = harness(original.saved);
  h.respond(path => {
    assert.match(path, /queue\?limit=5$/);
    return { data: [{ id: 'native-item', clientUserMessageId: 'message' }], nextCursor: null };
  });
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 1);
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.equal(h.confirmations[0].restored, true);
});

test('steer reconciliation checks executed history after an empty native queue, with no new mutation', async () => {
  const h = harness(), entry = h.begin('steer'); h.tracker.unknown(entry);
  h.respond(path => path.includes('/queue?') ? { data: [], nextCursor: null } : accepted('message'));
  await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 2);
  assert.match(h.calls[0].path, /queue\?limit=5$/);
  assert.match(h.calls[1].path, /submission\?clientUserMessageId=message$/);
  assert.equal(h.tracker.pending('thread'), undefined);
  assert.ok(h.calls.every(call => !call.options.body));
});

test('unsupported or disconnected services preserve the gate without repeated reads', async () => {
  const h = harness(), entry = h.begin(); h.tracker.unknown(entry);
  h.current.supported = false; h.tracker.syncContext(); await h.tracker.reconcile('thread');
  h.current.connected = false; h.current.supported = true; h.tracker.syncContext(); await h.tracker.reconcile('thread');
  assert.equal(h.calls.length, 0);
  assert.equal(h.tracker.pending('thread'), entry);
});
