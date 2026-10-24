import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { setTaskGoalStatus } from '../lib/task-goal.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, NO_REPLY } from './fake-codex.mjs';

const goal = status => ({ threadId: 'root', objective: 'Keep working toward the saved goal.', status, createdAt: 1, updatedAt: 2, tokensUsed: 10, timeUsedSeconds: 5 });
const expected = ({ objective, status, createdAt }) => ({ objective, status, createdAt });
async function fixture(t, timeout = 1000) {
  const root = await mkdtemp(join(tmpdir(), 'agents-goal-status-')), workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  let current = goal('paused');
  fake.handlers.set('thread/goal/get', () => ({ goal: current }));
  fake.handlers.set('thread/goal/set', params => {
    current = { ...current, status: params.status, updatedAt: current.updatedAt + 1 };
    fake.send({ method: 'thread/goal/updated', params: { threadId: params.threadId, goal: current } });
    return { goal: current };
  });
  fake.threads.set('root', fixtureThread('root', workspace, { turns: [fixtureTurn('last-turn', [], 'interrupted')] }));
  fake.queues.set('root', [{ id: 'queued', clientUserMessageId: 'queued-client', input: [{ type: 'text', text: 'Keep this queue' }] }]);
  const app = await createWorkbench({ workspace, dataDir: join(root, 'data'), socketPath: fake.socketPath, reconnectDelay: 60_000, rpcTimeout: timeout });
  const base = await app.listen(0); await app.connection.connect();
  t.after(async () => { await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  const api = async (path, body) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    return { status: response.status, result: await response.json() };
  };
  return { app, fake, api, get goal() { return current; }, set goal(value) { current = value; },
    change: (body = { status: 'active', expectedGoal: expected(current) }) => api('/api/threads/root/goal', body) };
}

test('goal resume activates the saved objective through one native status write without adding input or consuming the queue', async t => {
  const h = await fixture(t), beforeQueue = structuredClone(h.fake.queues.get('root'));
  const result = await h.change();
  assert.equal(result.status, 200); assert.equal(result.result.goal.status, 'active');
  assert.equal(typeof result.result.goalEventCursor, 'number');
  assert.deepEqual(h.fake.calls('thread/goal/set').map(entry => entry.params), [{ threadId: 'root', status: 'active', origin: 'user' }]);
  assert.equal(h.fake.calls('turn/start').length, 0); assert.equal(h.fake.calls('thread/queue/start').length, 0);
  assert.deepEqual(h.fake.queues.get('root'), beforeQueue);
  assert.equal((await h.api('/api/status')).result.goalControlSupported, true);
});

test('pausing a goal lets its current turn finish and accepts live usage updates', async t => {
  const h = await fixture(t); h.goal = goal('active');
  const thread = h.fake.threads.get('root'); thread.status = { type: 'active' }; thread.turns[0].status = 'inProgress';
  h.fake.handlers.set('thread/goal/get', () => { h.goal = { ...h.goal, tokensUsed: h.goal.tokensUsed + 10, updatedAt: h.goal.updatedAt + 1 }; return { goal: h.goal }; });
  assert.equal((await h.change({ status: 'paused', expectedGoal: expected(h.goal) })).status, 200);
  assert.equal(h.goal.status, 'paused'); assert.equal(thread.turns[0].status, 'inProgress');
  assert.equal(h.fake.calls('turn/interrupt').length, 0);
});

test('only paused, blocked and usageLimited goals offer activation; completed and budgetLimited cannot bypass their limits', async t => {
  const h = await fixture(t);
  for (const status of ['paused', 'blocked', 'usageLimited']) { h.goal = goal(status); assert.equal((await h.change()).status, 200); }
  const count = h.fake.calls('thread/goal/set').length;
  for (const status of ['complete', 'budgetLimited']) { h.goal = goal(status); assert.equal((await h.change()).status, 400); }
  assert.equal(h.fake.calls('thread/goal/set').length, count);
});

test('a replaced goal is rejected before transport resume and a concurrent replacement during resume is checked again', async t => {
  const h = await fixture(t), body = { status: 'active', expectedGoal: expected(h.goal) };
  h.goal = { ...h.goal, objective: 'A different goal' };
  assert.equal((await h.change(body)).status, 409); assert.equal(h.fake.calls('thread/resume').length, 0);
  h.goal = goal('paused');
  h.fake.handlers.set('thread/resume', params => {
    h.goal = { ...h.goal, objective: 'Replaced while resuming' };
    return h.fake.defaultResult('thread/resume', params);
  });
  assert.equal((await h.change(body)).status, 409); assert.equal(h.fake.calls('thread/goal/set').length, 0);
});

test('an already-applied status is read back without another write or transport resume', async t => {
  const h = await fixture(t), body = { status: 'active', expectedGoal: expected(h.goal) }; h.goal = goal('active');
  assert.equal((await h.change(body)).status, 200);
  assert.equal(h.fake.calls('thread/goal/set').length, 0); assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('a goal receipt lost after applying is uncertain and subsequent goal checking never repeats the write', async t => {
  const h = await fixture(t, 50);
  h.fake.handlers.set('thread/goal/set', () => { h.goal = goal('active'); return NO_REPLY; });
  const result = await h.change(); assert.equal(result.status, 504); assert.equal(result.result.error.uncertain, true);
  assert.equal((await h.api('/api/threads/root/goal')).result.goal.status, 'active');
  assert.equal(h.fake.calls('thread/goal/set').length, 1); assert.equal(h.fake.calls('turn/start').length, 0);
});

test('malformed mutation receipts stay uncertain, archived goals remain readable, and invalid bodies fail before writing', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('thread/goal/set', () => ({}));
  const result = await h.change(); assert.equal(result.result.error.uncertain, true);
  h.fake.archived.add('root');
  assert.equal((await h.api('/api/threads/root/goal')).status, 200); assert.equal((await h.change()).status, 409);
  h.fake.archived.delete('root');
  assert.equal((await h.change({ status: 'active', expectedGoal: { ...expected(h.goal), tokenBudget: 999 } })).status, 400);
  assert.equal(h.fake.calls('thread/goal/set').length, 1);
});

test('goal activation cannot write through a replacement connection', async () => {
  const calls = [], connection = { connected: true, socket: {}, eventCursor: 1,
    requestWithCursor: async (method, params) => { calls.push({ method, params }); return { result: { goal: goal('paused') }, eventCursor: 1 }; } };
  await assert.rejects(setTaskGoalStatus(connection, 'root', { status: 'active', expectedGoal: expected(goal('paused')) }, async () => { connection.socket = {}; }), /连接已变化/);
  assert.deepEqual(calls.map(entry => entry.method), ['thread/goal/get']);
});
