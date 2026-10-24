import test from 'node:test';
import assert from 'node:assert/strict';
import { createQueueRemovals } from '../lib/queue-removals.mjs';

const item = (id, extra = []) => ({ id, clientUserMessageId: 'client-' + id, input: [{ type: 'text', text: id }, ...extra] });
function harness(t) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  let items = [item('first'), item('middle', [{ type: 'skill', path: '/native/skill', name: 'skill' }]), item('last')], sequence = 0;
  const writes = [], socket = {}, snapshot = structuredClone(items[1]);
  const controls = { uncertain: null, reject: false, history: { status: 'unknown' } };
  const connection = { socket, async request(method, params) {
    writes.push({ method, params });
    if (controls.reject) throw new Error('definite rejection');
    const index = items.findIndex(item => item.id === params.queuedSubmissionId);
    if (index < 0) return { deleted: false };
    items.splice(index, 1);
    if (controls.uncertain === 'remove') throw Object.assign(new Error('lost'), { uncertain: true });
    return { deleted: true };
  } };
  const actions = createQueueRemovals({ connection, readQueue: async () => structuredClone(items),
    checkConnection: current => assert.equal(current, socket),
    enqueue: async (threadId, input, clientUserMessageId) => {
      writes.push({ method: 'add', input, clientUserMessageId });
      const restored = { id: 'restored-' + ++sequence, input: structuredClone(input), clientUserMessageId };
      items.push(restored);
      if (controls.uncertain === 'undo') throw Object.assign(new Error('lost'), { uncertain: true });
      return { queuedSubmission: restored };
    },
    restorePosition: async (id, record, queuedId) => {
      const from = items.findIndex(item => item.id === queuedId), [restored] = items.splice(from, 1);
      const next = items.findIndex(item => item.id === record.nextMessageId), previous = items.findIndex(item => item.id === record.previousMessageId);
      items.splice(next >= 0 ? next : previous >= 0 ? previous + 1 : Math.min(record.index, items.length), 0, restored);
      record.positionRestored = true;
    }, readSubmission: async () => controls.history,
  });
  t.after(() => actions.dispose());
  return { actions, writes, controls, snapshot, get items() { return items; }, set items(value) { items = value; },
    take: () => actions.take('thread', 'middle', { actionId: 'remove-1', ...snapshot }),
  };
}

test('remove / Undo / Redo preserve complete opaque input and neighbors and track each new native ID', async t => {
  const h = harness(t), removed = await h.take();
  assert.equal(removed.status, 'removed'); assert.equal(removed.revision, 1);
  assert.equal(JSON.stringify(removed).includes('/native'), false);
  h.items.unshift(item('external'));
  const restored = await h.actions.transition('thread', 'remove-1', 'undo', 1);
  assert.equal(restored.status, 'restored'); assert.equal(restored.queuedSubmissionId, 'restored-1');
  assert.deepEqual(h.items.map(item => item.clientUserMessageId), ['client-external', 'client-first', 'client-middle', 'client-last']);
  assert.deepEqual(h.items[2].input, h.snapshot.input);
  await h.actions.transition('thread', 'remove-1', 'redo', 2);
  assert.equal(h.writes.at(-1).params.queuedSubmissionId, 'restored-1');
  const second = await h.actions.transition('thread', 'remove-1', 'undo', 3);
  assert.equal(second.queuedSubmissionId, 'restored-2');
  assert.deepEqual(h.items[2].input, h.snapshot.input);
});

test('duplicate remove and stale transition revisions never replay native mutations', async t => {
  const h = harness(t); await h.take(); await h.take();
  await h.actions.transition('thread', 'remove-1', 'undo', 1);
  await h.actions.transition('thread', 'remove-1', 'undo', 1);
  await h.actions.transition('thread', 'remove-1', 'redo', 2);
  await h.actions.transition('thread', 'remove-1', 'undo', 1);
  assert.equal(h.writes.length, 3);
  assert.equal((await h.actions.check('other', 'remove-1')).status, 'expired');
});

test('each confirmed transition resets 60 seconds; expiration releases the action and cannot write', async t => {
  const h = harness(t); await h.take();
  t.mock.timers.tick(59_000);
  const restored = await h.actions.transition('thread', 'remove-1', 'undo', 1);
  assert.equal(restored.expiresAt, 120_000);
  t.mock.timers.tick(59_999);
  assert.equal((await h.actions.check('thread', 'remove-1')).status, 'restored');
  t.mock.timers.tick(1);
  assert.equal((await h.actions.transition('thread', 'remove-1', 'redo', 2)).status, 'expired');
  assert.equal(h.writes.length, 2);
});

for (const change of ['consumed', 'edited', 'new-id']) test(`Redo preserves a restored message that was ${change} elsewhere`, async t => {
  const h = harness(t); await h.take(); await h.actions.transition('thread', 'remove-1', 'undo', 1);
  if (change === 'consumed') h.items.splice(1, 1);
  else if (change === 'edited') h.items[1].input[0].text = 'other client';
  else h.items[1].id = 'externally-restored';
  if (change === 'edited') await assert.rejects(h.actions.transition('thread', 'remove-1', 'redo', 2), /另一客户端/);
  else assert.equal((await h.actions.transition('thread', 'remove-1', 'redo', 2)).status, 'unavailable');
  assert.equal(h.writes.length, 2);
});

test('unknown remove never enables Undo from an absent queue item or retries delete', async t => {
  const h = harness(t); h.controls.uncertain = 'remove';
  await assert.rejects(h.take(), /lost/);
  assert.equal((await h.actions.check('thread', 'remove-1')).status, 'unknown');
  assert.equal((await h.actions.transition('thread', 'remove-1', 'undo', 0)).status, 'unknown');
  assert.equal((await h.take()).status, 'unknown');
  assert.equal(h.writes.length, 1);
});

test('unknown Undo uses positive read-only evidence and never adds twice', async t => {
  const h = harness(t); await h.take(); h.controls.uncertain = 'undo';
  await assert.rejects(h.actions.transition('thread', 'remove-1', 'undo', 1), /lost/);
  const restored = await h.actions.check('thread', 'remove-1');
  assert.equal(restored.status, 'restored'); assert.equal(restored.revision, 2);
  assert.match(restored.positionError, /顺序/);
  await h.actions.transition('thread', 'remove-1', 'undo', 1);
  assert.equal(h.writes.length, 2);
});

test('unknown Undo consumed by the native queue becomes unavailable with positive history evidence', async t => {
  const h = harness(t); await h.take(); h.controls.uncertain = 'undo';
  await assert.rejects(h.actions.transition('thread', 'remove-1', 'undo', 1), /lost/);
  h.items = []; h.controls.history = { status: 'accepted' };
  assert.equal((await h.actions.check('thread', 'remove-1')).status, 'unavailable');
  await h.actions.transition('thread', 'remove-1', 'redo', 2);
  assert.equal(h.writes.length, 2);
});

test('an initial stale input is rejected before any native deletion', async t => {
  const h = harness(t); h.items[1].input[0].text = 'updated';
  await assert.rejects(h.take(), /已变化/); assert.equal(h.writes.length, 0);
});
