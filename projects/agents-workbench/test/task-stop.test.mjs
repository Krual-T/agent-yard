import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createWorkbench } from '../server.mjs';
import { stopTaskDescendants } from '../lib/task-stop.mjs';
import { createThreadState, mergeSnapshot, applyEvent, replayAfterSnapshot } from '../public/state.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, NO_REPLY } from './fake-codex.mjs';

const text = text => ({ type: 'text', text });
const tick = () => new Promise(resolve => setImmediate(resolve));
const goal = (status = 'active') => ({ threadId: 'root', objective: 'Keep working', status, createdAt: 1, updatedAt: 2, tokensUsed: 10, timeUsedSeconds: 5 });
async function fixture(t, timeout = 1000) {
  const root = await mkdtemp(join(tmpdir(), 'agents-task-stop-')), workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root), goals = new Map();
  fake.handlers.set('initialize', () => ({ userAgent: 'disposable-codex-fixture', codexHome: root }));
  fake.handlers.set('thread/goal/get', params => ({ goal: goals.get(params.threadId) || null }));
  fake.handlers.set('thread/goal/set', params => {
    const value = { ...goals.get(params.threadId), status: params.status, updatedAt: 3 };
    goals.set(params.threadId, value);
    fake.send({ method: 'thread/goal/updated', params: { threadId: params.threadId, goal: value } });
    return { goal: value };
  });
  const app = await createWorkbench({ workspace, dataDir: join(root, 'data'), socketPath: fake.socketPath, reconnectDelay: 60_000, rpcTimeout: timeout });
  const base = await app.listen(0); await app.connection.connect();
  const thread = fixtureThread('root', workspace, { status: { type: 'active', activeFlags: [] }, turns: [fixtureTurn('root-turn', [], 'inProgress')] });
  fake.threads.set('root', thread);
  fake.queues.set('root', [{ id: 'queued', clientUserMessageId: 'queued-client', status: 'queued', input: [text('retained'), { type: 'mention', name: 'context', path: 'app://fixture' }] }]);
  t.after(async () => { await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  const api = async (path, data) => {
    const response = await fetch(base + path, { method: data === undefined ? 'GET' : 'POST',
      ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }) });
    return { status: response.status, result: await response.json() };
  };
  const child = (id, parent = 'root', status = 'inProgress') => {
    const value = fixtureThread(id, workspace, { parentThreadId: parent, source: { subAgent: { thread_spawn: { parent_thread_id: parent } } },
      status: { type: status === 'inProgress' ? 'active' : 'idle' }, turns: [fixtureTurn('turn-' + id, [], status)] });
    fake.threads.set(id, value); return value;
  };
  return { root, app, fake, goals, thread, child, api, stop: (data = { turnId: 'root-turn' }) => api('/api/threads/root/stop', data) };
}

async function replRecord(h, sessionId = 'root', turnId = 'root-turn') {
  const directory = join(h.root, 'node_repl', 'active_execs'); await mkdir(directory, { recursive: true });
  const path = join(directory, `${sessionId}-${turnId}.json`);
  // The fixture's own PID is never its descendant: cleanup only removes this stale record.
  await writeFile(path, JSON.stringify({ version: 1, execId: 'fixture', sessionId, turnId,
    nodeReplPid: process.pid, kernelPid: process.pid, startedAtMs: 0 }));
  return path;
}
async function exists(path) {
  try { await stat(path); return true; }
  catch (cause) { if (cause.code === 'ENOENT') return false; throw cause; }
}
async function removed(path) {
  for (let index = 0; index < 100; index++) { if (!await exists(path)) return; await delay(10); }
  assert.fail('matching execution record was not removed');
}

test('user Stop begins REPL cleanup while the native interrupt is still waiting for its receipt', async t => {
  const h = await fixture(t), path = await replRecord(h); let release, settled = false;
  h.fake.handlers.set('turn/interrupt', params => new Promise(resolve => {
    release = () => resolve(h.fake.defaultResult('turn/interrupt', params));
  }));
  const request = h.stop().then(result => { settled = true; return result; });
  try {
    await h.fake.waitForCall('turn/interrupt'); await removed(path);
    assert.equal(settled, false);
  } finally { release?.(); }
  assert.equal((await request).status, 200);
});

test('user Stop cleans both attempted turns on one native redirect and preserves other turns', async t => {
  const h = await fixture(t), before = await replRecord(h), actual = await replRecord(h, 'root', 'actual'), other = await replRecord(h, 'root', 'another');
  h.thread.turns[0].id = 'actual';
  h.fake.handlers.set('turn/interrupt', params => {
    if (params.turnId === 'root-turn') throw Object.assign(new Error('expected active turn id `root-turn` but found `actual`'), { code: -32600 });
    return h.fake.defaultResult('turn/interrupt', params);
  });
  assert.equal((await h.stop()).status, 200);
  await Promise.all([removed(before), removed(actual)]); assert.equal(await exists(other), true);
});

test('a failed native user Stop still cleans its matching REPL execution', async t => {
  const h = await fixture(t), path = await replRecord(h);
  h.fake.handlers.set('turn/interrupt', () => { throw Object.assign(new Error('interrupt denied'), { code: -32603 }); });
  assert.equal((await h.stop()).status, 502); await removed(path);
  assert.equal(h.fake.calls('turn/interrupt').length, 1);
});

test('precise interrupt starts REPL cleanup after the native response and completes it before returning', async t => {
  const h = await fixture(t), path = await replRecord(h); let release;
  h.goals.set('root', goal());
  h.fake.handlers.set('turn/interrupt', params => new Promise(resolve => {
    release = () => resolve(h.fake.defaultResult('turn/interrupt', params));
  }));
  const request = h.api('/api/threads/root/interrupt', { turnId: 'root-turn' });
  try { await h.fake.waitForCall('turn/interrupt'); assert.equal(await exists(path), true); await tick(); }
  finally { release?.(); }
  assert.equal((await request).status, 200); assert.equal(await exists(path), false);
  assert.equal(h.goals.get('root').status, 'active'); assert.equal(h.fake.calls('thread/goal/set').length, 0);
});

for (const rejection of ['no active turn to interrupt', 'expected active turn id `root-turn` but found `actual`']) {
  test(`precise interrupt preserves executions after ${rejection}`, async t => {
    const h = await fixture(t), path = await replRecord(h);
    h.fake.handlers.set('turn/interrupt', () => { throw Object.assign(new Error(rejection), { code: -32600 }); });
    assert.equal((await h.api('/api/threads/root/interrupt', { turnId: 'root-turn' })).status, 502);
    assert.equal(await exists(path), true); assert.equal(h.fake.calls('turn/interrupt').length, 1);
  });
}

test('known and discovered descendants wait for their exact REPL cleanup while preserving unrelated executions', async t => {
  const h = await fixture(t); h.child('child'); h.child('grandchild', 'child'); h.child('other', 'another-root');
  const child = await replRecord(h, 'child', 'turn-child'), grandchild = await replRecord(h, 'grandchild', 'turn-grandchild'), other = await replRecord(h, 'other', 'turn-other');
  await stopTaskDescendants(h.app.connection, 'root', [{ id: 'child', status: { type: 'active' } }]);
  assert.equal(await exists(child), false); assert.equal(await exists(grandchild), false); assert.equal(await exists(other), true);
  assert.equal(h.fake.calls('turn/interrupt').length, 2);
});

test('a connection replacement during a descendant turn read prevents both its interrupt and host cleanup', async t => {
  const h = await fixture(t), path = await replRecord(h, 'child', 'turn-child'), writes = [], warnings = [];
  const socket = {}, connection = { socket, connected: true, server: { codexHome: h.root }, request: async method => {
    if (method === 'thread/list') return { data: [{ id: 'child', parentThreadId: 'root', status: { type: 'active' } }], nextCursor: null };
    if (method === 'thread/turns/list') { connection.socket = {}; return { data: [{ id: 'turn-child', status: 'inProgress' }] }; }
    writes.push(method); return {};
  } };
  await assert.rejects(stopTaskDescendants(connection, 'root', [], (_, cause) => warnings.push(cause.message)), /连接已变化/);
  assert.deepEqual(writes, []); assert.equal(warnings.length, 1); assert.equal(await exists(path), true);
});

test('user Stop pauses the goal before the root turn, cleans all active descendants and preserves the queue', async t => {
  const h = await fixture(t); h.goals.set('root', goal());
  const child = h.child('child'), grandchild = h.child('grandchild', 'child'), idle = h.child('idle', 'root', 'completed'), other = h.child('other', 'another-root');
  const before = structuredClone(h.fake.queues.get('root'));
  const response = await h.stop();
  assert.equal(response.status, 200); assert.equal(response.result.taskStop, true);
  assert.deepEqual(response.result.interruptedTurnIds, ['root-turn']); assert.equal(response.result.goal.status, 'paused');
  assert.deepEqual(h.fake.calls('thread/goal/set')[0].params, { threadId: 'root', status: 'paused', origin: 'user' });
  const pause = h.fake.messages.findIndex(entry => entry.method === 'thread/goal/set');
  assert.ok(pause < h.fake.messages.findIndex(entry => entry.method === 'turn/interrupt'));
  await h.fake.waitForCall('turn/interrupt', 3); await tick();
  assert.equal(child.turns[0].status, 'interrupted'); assert.equal(grandchild.turns[0].status, 'interrupted');
  assert.equal(idle.turns[0].status, 'completed'); assert.equal(other.turns[0].status, 'inProgress');
  assert.equal(h.fake.calls('thread/resume').some(entry => entry.params.threadId !== 'root'), false);
  assert.deepEqual(h.fake.queues.get('root'), before);
  assert.equal((await h.api('/api/status')).result.taskStopSupported, true);
});

test('an active goal between rounds can be stopped without sending another interrupt to an ended turn', async t => {
  const h = await fixture(t); h.goals.set('root', goal());
  h.thread.status = { type: 'idle' }; h.thread.turns[0].status = 'completed';
  const before = await h.api('/api/threads/root'); assert.equal(before.result.goal.status, 'active');
  const response = await h.stop({});
  assert.equal(response.status, 200); assert.equal(response.result.goal.status, 'paused');
  assert.deepEqual(response.result.interruptedTurnIds, []); assert.equal(response.result.observedTurn.status, 'completed');
  assert.equal(h.fake.calls('turn/interrupt').length, 0); assert.equal(h.fake.calls('thread/backgroundTerminals/clean').length, 1);
  assert.equal((await h.api('/api/threads/root')).result.goal.status, 'paused');
});

test('the expected-turn interrupt API retains its precise operation and does not pause a goal or cancel children', async t => {
  const h = await fixture(t); h.goals.set('root', goal()); h.child('child');
  assert.equal((await h.api('/api/threads/root/interrupt', { turnId: 'root-turn' })).status, 200);
  assert.equal(h.fake.calls('thread/goal/set').length, 0); assert.equal(h.fake.calls('turn/interrupt').length, 1);
  assert.equal(h.goals.get('root').status, 'active');
});

for (const syntax of ['plain', 'enum']) test(`user Stop follows a native ${syntax} mismatch exactly once`, async t => {
  const h = await fixture(t); h.thread.turns[0].id = 'actual';
  h.fake.handlers.set('turn/interrupt', params => {
    if (params.turnId === 'root-turn') throw Object.assign(new Error(syntax === 'plain'
      ? 'expected active turn id `root-turn` but found `actual`' : 'ExpectedTurnMismatch { expected: "root-turn", actual: "actual" }'), { code: -32600 });
    return h.fake.defaultResult('turn/interrupt', params);
  });
  const response = await h.stop();
  assert.equal(response.status, 200); assert.deepEqual(response.result.interruptedTurnIds, ['actual', 'root-turn']);
  assert.deepEqual(h.fake.calls('turn/interrupt').map(entry => entry.params.turnId), ['root-turn', 'actual']);
});

test('a second mismatch is returned without a third interrupt', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('turn/interrupt', params => { throw Object.assign(new Error(`expected active turn id ${params.turnId} but found ${params.turnId === 'root-turn' ? 'second' : 'third'}`), { code: -32600 }); });
  assert.equal((await h.stop()).status, 502);
  assert.equal(h.fake.calls('turn/interrupt').length, 2);
});

test('native no-active rejection completes without replaying the interrupt', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('turn/interrupt', () => { throw Object.assign(new Error('no active turn to interrupt'), { code: -32600 }); });
  const response = await h.stop(); assert.equal(response.status, 200);
  assert.deepEqual(response.result.interruptedTurnIds, ['root-turn']); assert.equal(h.fake.calls('turn/interrupt').length, 1);
});

test('unknown root Stop is never retried and still schedules descendant cleanup', async t => {
  const h = await fixture(t, 50); h.child('child');
  h.fake.handlers.set('turn/interrupt', params => params.threadId === 'root' ? NO_REPLY : h.fake.defaultResult('turn/interrupt', params));
  const response = await h.stop(); assert.equal(response.status, 504); assert.equal(response.result.error.uncertain, true);
  await h.fake.waitForCall('turn/interrupt', 2);
  assert.equal(h.fake.calls('turn/interrupt').filter(entry => entry.params.threadId === 'root').length, 1);
});

test('goal pause failure is reported after the root has still been interrupted', async t => {
  const h = await fixture(t); h.goals.set('root', goal());
  h.fake.handlers.set('thread/goal/set', () => { throw Object.assign(new Error('pause denied'), { code: -32600 }); });
  const response = await h.stop(); assert.equal(response.status, 200);
  assert.match(response.result.warnings[0], /pause denied/); assert.equal(h.thread.turns[0].status, 'interrupted');
  assert.equal(h.fake.calls('thread/goal/set').length, 1); assert.equal(h.goals.get('root').status, 'active');
});

test('a missing goal pause receipt uses the App 500ms budget and does not hold up the root for the normal RPC timeout', async t => {
  const h = await fixture(t, 3000); h.goals.set('root', goal());
  h.fake.handlers.set('thread/goal/set', () => NO_REPLY);
  const response = await Promise.race([h.stop(), new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error('goal pause blocked root Stop')), 1800); timer.unref();
  })]);
  assert.equal(response.status, 200); assert.match(response.result.warnings[0], /待确认/);
  assert.equal(h.thread.turns[0].status, 'interrupted'); assert.equal(h.fake.calls('thread/goal/set').length, 1);
});

test('a failed goal read leaves an explicit warning while the ordinary turn can still stop', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('thread/goal/get', () => { throw Object.assign(new Error('read unavailable'), { code: -32603 }); });
  const response = await h.stop(); assert.equal(response.status, 200);
  assert.match(response.result.warnings[0], /read unavailable/); assert.equal(h.fake.calls('turn/interrupt').length, 1);
  const snapshot = await h.api('/api/threads/root'); assert.match(snapshot.result.goalReadError, /read unavailable/);
  assert.equal(Object.hasOwn(snapshot.result, 'goal'), false);
});

test('descendant cleanup runs in the background and an in-flight tree is not interrupted twice', async t => {
  const h = await fixture(t, 1000); h.child('child');
  h.fake.handlers.set('turn/interrupt', params => params.threadId === 'child' ? NO_REPLY : h.fake.defaultResult('turn/interrupt', params));
  assert.equal((await h.stop()).status, 200);
  await h.fake.waitForCall('turn/interrupt', 2);
  assert.equal((await h.stop({})).status, 200);
  assert.equal(h.fake.calls('turn/interrupt').filter(entry => entry.params.threadId === 'child').length, 1);
});

test('archived roots and invalid Stop bodies fail before any mutation', async t => {
  const h = await fixture(t); h.fake.archived.add('root');
  assert.equal((await h.stop()).status, 409); h.fake.archived.delete('root');
  assert.equal((await h.stop({ text: 'unexpected' })).status, 400);
  assert.equal(h.fake.calls('turn/interrupt').length, 0); assert.equal(h.fake.calls('thread/goal/set').length, 0);
});

test('descendant cleanup covers later pages and archived descendants while one lost receipt does not replay or block the others', async t => {
  // Leave normal reads their usual budget while the one intentional lost reply times out.
  const h = await fixture(t);
  for (let index = 0; index < 101; index++) h.child('child-' + index);
  const archived = h.child('archived-child'); h.fake.archived.add(archived.id);
  h.fake.handlers.set('turn/interrupt', params => params.threadId === 'child-0' ? NO_REPLY : h.fake.defaultResult('turn/interrupt', params));
  assert.equal((await h.stop()).status, 200);
  await h.fake.waitForCall('turn/interrupt', 103); await tick();
  assert.equal(h.fake.threads.get('child-100').turns[0].status, 'interrupted');
  assert.equal(archived.turns[0].status, 'interrupted');
  assert.equal(h.fake.calls('turn/interrupt').filter(entry => entry.params.threadId === 'child-0').length, 1);
  assert.ok(h.fake.calls('thread/list').some(entry => entry.params.ancestorThreadId === 'root' && entry.params.cursor));
});

test('descendant discovery does not send a write through a replacement connection', async () => {
  const socket = {}, writes = [], warnings = [];
  const connection = { connected: true, socket, request: async method => {
    if (method === 'thread/list') { connection.socket = {}; return { data: [{ id: 'child', parentThreadId: 'root', status: { type: 'active' } }], nextCursor: null }; }
    writes.push(method); return {};
  } };
  await assert.rejects(stopTaskDescendants(connection, 'root', [], (_, cause) => warnings.push(cause.message)), /连接已变化/);
  assert.deepEqual(writes, []); assert.equal(warnings.length, 1);
});

test('known descendant goals pause after their turns and discovery does not repeat their writes', async t => {
  const h = await fixture(t); h.child('child'); h.child('grandchild', 'child');
  for (const id of ['child', 'grandchild']) h.goals.set(id, { ...goal(), threadId: id });
  await stopTaskDescendants(h.app.connection, 'root', [{ id: 'child', status: { type: 'active' } }]);
  assert.equal(h.goals.get('child').status, 'paused');
  assert.equal(h.goals.get('grandchild').status, 'active');
  assert.equal(h.fake.threads.get('grandchild').turns[0].status, 'interrupted');
  const calls = h.fake.messages.filter(entry => entry.method === 'turn/interrupt' || entry.method === 'thread/goal/set');
  assert.deepEqual(calls.map(({ method, params }) => [method, params.threadId]), [
    ['turn/interrupt', 'child'], ['thread/goal/set', 'child'], ['turn/interrupt', 'grandchild'],
  ]);
});

test('a known active descendant between turns pauses its goal and cleans terminals without interrupting an ended turn', async t => {
  const h = await fixture(t); h.child('child', 'root', 'completed');
  h.goals.set('child', { ...goal(), threadId: 'child' });
  await stopTaskDescendants(h.app.connection, 'root', [{ id: 'child', status: { type: 'active' } }]);
  assert.equal(h.goals.get('child').status, 'paused');
  assert.equal(h.fake.calls('turn/interrupt').length, 0);
  assert.deepEqual(h.fake.calls('thread/backgroundTerminals/clean').map(entry => entry.params.threadId), ['child']);
});

test('goal snapshots and notifications keep the newer goal even across turn-page cursors', () => {
  const state = createThreadState('root');
  mergeSnapshot(state, { goal: goal(), goalEventCursor: 4 });
  replayAfterSnapshot(state, [{ method: 'thread/goal/updated', seq: 5, params: { threadId: 'root', goal: goal('paused') } }], 7);
  assert.equal(state.goal.status, 'paused'); assert.equal(state.goalKnown, true);
  mergeSnapshot(state, { goal: goal(), goalEventCursor: 4 }); assert.equal(state.goal.status, 'paused');
  assert.equal(applyEvent(state, { method: 'thread/goal/cleared', seq: 6, params: { threadId: 'root' } }), true);
  assert.equal(state.goal, null);
  assert.equal(applyEvent(state, { method: 'thread/goal/updated', seq: 5, params: { threadId: 'root', goal: goal() } }), false);
});
