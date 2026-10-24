import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, rm, readdir, readFile, writeFile, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { setTaskGoalStatus, readGoalObjective } from '../lib/task-goal.mjs';
import { serializeFileReferenceMessage } from '../public/file-references.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, NO_REPLY } from './fake-codex.mjs';

const goal = status => ({ threadId: 'root', objective: 'Keep working toward the saved goal.', status, createdAt: 1, updatedAt: 2, tokensUsed: 10, timeUsedSeconds: 5 });
const expected = ({ objective, status, createdAt }) => ({ objective, status, createdAt });
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
const attachmentId = 'a0b1c2d3-1234-4234-8234-123456789abc';
async function fixture(t, timeout = 1000) {
  const root = await mkdtemp(join(tmpdir(), 'agents-goal-status-')), workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  let current = goal('paused');
  fake.handlers.set('thread/goal/get', () => ({ goal: current }));
  fake.handlers.set('thread/goal/set', params => {
    current = { threadId: params.threadId, createdAt: 1, tokensUsed: 0, ...current,
      ...(params.objective ? { objective: params.objective } : {}), status: params.status, updatedAt: (current?.updatedAt || 0) + 1 };
    fake.send({ method: 'thread/goal/updated', params: { threadId: params.threadId, goal: current } });
    return { goal: current };
  });
  fake.handlers.set('thread/goal/clear', params => {
    const cleared = Boolean(current); current = null;
    fake.send({ method: 'thread/goal/cleared', params: { threadId: params.threadId } });
    return { cleared };
  });
  fake.handlers.set('thread/settings/update', () => ({}));
  fake.threads.set('root', fixtureThread('root', workspace, { turns: [fixtureTurn('last-turn', [], 'interrupted')] }));
  fake.queues.set('root', [{ id: 'queued', clientUserMessageId: 'queued-client', input: [{ type: 'text', text: 'Keep this queue' }] }]);
  const codexHome = join(root, 'codex-home');
  const app = await createWorkbench({ workspace, codexHome, dataDir: join(root, 'data'), socketPath: fake.socketPath, reconnectDelay: 60_000, rpcTimeout: timeout });
  const base = await app.listen(0); await app.connection.connect();
  t.after(async () => { await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  const api = async (path, body) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    return { status: response.status, result: await response.json() };
  };
  return { app, fake, api, codexHome, root, get goal() { return current; }, set goal(value) { current = value; },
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

test('creating a goal on an empty thread uses the native goal setter and default mode without submitting a message or changing queued input', async t => {
  const h = await fixture(t); h.goal = null;
  const queue = structuredClone(h.fake.queues.get('root'));
  const result = await h.change({ action: 'set', objective: '  Finish the task.  ', expectedGoal: null, mode: 'default' });
  assert.equal(result.status, 200); assert.equal(result.result.objectiveText, 'Finish the task.');
  assert.equal(h.goal.objective, 'Finish the task.'); assert.equal(h.goal.status, 'active');
  assert.deepEqual(h.fake.calls('thread/goal/set').map(entry => entry.params), [{ threadId: 'root', objective: 'Finish the task.', status: 'active', origin: 'user' }]);
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
  assert.equal(h.fake.calls('thread/settings/update')[0].params.collaborationMode.mode, 'default');
  assert.equal(h.fake.calls('turn/start').length, 0); assert.equal(h.fake.calls('thread/queue/start').length, 0);
  assert.deepEqual(h.fake.queues.get('root'), queue);
});

test('a selection-only goal preserves its exact source snapshot through the native setter', async t => {
  const h = await fixture(t); h.goal = null;
  const selectedTexts = [{ text: '  selected\n\nsource\n', source: { kind: 'file', path: '/workspace/moved.txt',
    range: { start: { line: 2, character: 1 }, end: { line: 5, character: 0 } } } }];
  const response = await h.api('/api/threads/root/goal', { action: 'set', objective: '', expectedGoal: null, selectedTexts });
  assert.equal(response.status, 200, JSON.stringify(response.result));
  assert.equal(h.goal.objective, serializeFileReferenceMessage('', [], [], selectedTexts).trim());
  assert.equal(h.fake.calls('turn/start').length, 0);
});

test('editing a paused goal activates its new objective while leaving the current turn untouched', async t => {
  const h = await fixture(t), expectedGoal = expected(h.goal);
  h.fake.threads.get('root').turns[0].status = 'inProgress';
  const result = await h.change({ action: 'set', objective: 'New objective', expectedGoal });
  assert.equal(result.status, 200); assert.equal(h.goal.status, 'active'); assert.equal(h.goal.objective, 'New objective');
  assert.equal(h.fake.threads.get('root').turns[0].status, 'inProgress');
  assert.equal(h.fake.calls('turn/interrupt').length, 0); assert.equal(h.fake.calls('turn/start').length, 0);
});

test('image-only goals preserve bytes and positions in one native attachment directory and remain readable without starting a turn', async t => {
  const h = await fixture(t); h.goal = null;
  const result = await h.change({ action: 'set', objective: '', images: [png, png], attachmentId, expectedGoal: null, mode: 'default' });
  assert.equal(result.status, 200); assert.equal(result.result.contextObjective, '');
  assert.equal(result.result.attachmentId, attachmentId);
  assert.equal(h.goal.objective, 'Referenced image files:\n' + [1, 2].map(position => `- [Image #${position}]: ${join(h.codexHome, 'attachments', attachmentId, `image-${position}.png`)}`).join('\n'));
  for (const position of [1, 2]) assert.deepEqual(await readFile(join(h.codexHome, 'attachments', attachmentId, `image-${position}.png`)), Buffer.from(png.split(',')[1], 'base64'));
  assert.equal((await h.api('/api/threads/root/goal?objective=1')).result.attachmentId, attachmentId);
  assert.equal(h.fake.calls('turn/start').length, 0); assert.equal(h.fake.calls('thread/queue/start').length, 0);
  assert.equal((await h.api('/api/status')).result.goalContextSupported, true);
});

test('file-only goals use the real thread workspace; image plus long file context shares its directory with the objective', async t => {
  const h = await fixture(t), path = join(h.root, 'workspace', 'brief.md');
  await writeFile(path, 'Do not inline this file body.'); h.goal = null;
  const fileOnly = await h.change({ action: 'set', objective: '', files: [path], expectedGoal: null });
  assert.equal(fileOnly.status, 200); assert.match(h.goal.objective, /## brief\.md:/);
  assert.doesNotMatch(h.goal.objective, /Do not inline this file body/);
  const result = await h.change({ action: 'set', objective: '😀'.repeat(4000), files: [path], images: [png], attachmentId, expectedGoal: expected(h.goal) });
  assert.equal(result.status, 200); assert.match(h.goal.objective, /goal-objective\.md before continuing/);
  assert.deepEqual(await readdir(join(h.codexHome, 'attachments', attachmentId)), ['goal-objective.md', 'image-1.png']);
  assert.match(result.result.contextObjective, /brief\.md/); assert.equal(result.result.attachmentId, attachmentId);
  assert.equal((await h.api('/api/threads/root/goal?objective=1')).result.objectiveText, result.result.objectiveText);
  const outside = join(h.root, 'outside.md'); await writeFile(outside, 'private');
  assert.equal((await h.change({ action: 'set', objective: '', files: [outside], expectedGoal: expected(h.goal) })).status, 403);
});

test('image goal validation, directory ownership and explicit failure preserve existing files; an unknown write keeps its images', async t => {
  const h = await fixture(t, 50), body = { action: 'set', objective: '', images: [png], attachmentId, expectedGoal: expected(h.goal) };
  for (const extra of [{ attachmentId: '../outside' }, { images: ['data:image/png;base64,aGVsbG8='] }, { files: 'wrong' }, { attachmentId: undefined }]) {
    assert.equal((await h.change({ ...body, ...extra })).status, 400);
  }
  assert.equal(h.fake.calls('thread/goal/set').length, 0);
  const directory = join(h.codexHome, 'attachments', attachmentId);
  await mkdir(directory, { recursive: true }); await writeFile(join(directory, 'keep.txt'), 'keep');
  assert.equal((await h.change(body)).status, 409); assert.equal(await readFile(join(directory, 'keep.txt'), 'utf8'), 'keep');
  await rm(directory, { recursive: true });
  h.fake.handlers.set('thread/goal/set', () => { throw Object.assign(new Error('Rejected'), { code: -32600 }); });
  assert.equal((await h.change(body)).status, 502); assert.deepEqual(await readdir(join(h.codexHome, 'attachments')), []);
  h.fake.handlers.set('thread/goal/set', params => { h.goal = { ...h.goal, objective: params.objective, status: 'active' }; return NO_REPLY; });
  assert.equal((await h.change(body)).result.error.uncertain, true);
  assert.deepEqual(await readFile(join(directory, 'image-1.png')), Buffer.from(png.split(',')[1], 'base64'));
  const checked = await h.api('/api/threads/root/goal?objective=1');
  assert.equal(checked.result.attachmentId, attachmentId); assert.equal(checked.result.contextObjective, '');
  assert.equal((await h.change(body)).status, 200); assert.equal(h.fake.calls('thread/goal/set').length, 2);
});

test('clearing a goal keeps its current turn, never resumes it, and is idempotent after a lost receipt', async t => {
  const h = await fixture(t), body = { action: 'clear', expectedGoal: expected(h.goal) };
  h.fake.threads.get('root').turns[0].status = 'inProgress';
  assert.equal((await h.change(body)).result.goal, null); assert.equal((await h.change(body)).result.goal, null);
  assert.equal(h.fake.threads.get('root').turns[0].status, 'inProgress');
  assert.equal(h.fake.calls('thread/goal/clear').length, 1); assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(h.fake.calls('turn/interrupt').length, 0);
});

test('goal replacement conflicts before and after resume; an already applied new objective only reads', async t => {
  const h = await fixture(t), body = { action: 'set', objective: 'New objective', expectedGoal: expected(h.goal) };
  h.goal = { ...h.goal, objective: 'Changed elsewhere' };
  assert.equal((await h.change(body)).status, 409); assert.equal(h.fake.calls('thread/resume').length, 0);
  h.goal = goal('paused');
  h.fake.handlers.set('thread/resume', params => { h.goal = { ...h.goal, objective: 'Changed during resume' }; return h.fake.defaultResult('thread/resume', params); });
  assert.equal((await h.change(body)).status, 409); assert.equal(h.fake.calls('thread/goal/set').length, 0);
  h.goal = { ...h.goal, objective: body.objective, status: 'active' };
  assert.equal((await h.change(body)).status, 200); assert.equal(h.fake.calls('thread/goal/set').length, 0);
  assert.equal((await h.change({ action: 'clear', expectedGoal: body.expectedGoal })).status, 409);
});

test('long objectives use the original file reference and read back Unicode content; 4000 code points remain inline', async t => {
  const h = await fixture(t);
  for (const size of [4000, 4001]) {
    const objective = '😀'.repeat(size), result = await h.change({ action: 'set', objective, expectedGoal: expected(h.goal) });
    assert.equal(result.status, 200); assert.equal(result.result.objectiveText, objective);
    if (size === 4000) assert.equal(h.goal.objective, objective);
    else {
      assert.match(h.goal.objective, /^Read the Codex goal objective file at .*\/attachments\/[a-f\d-]+\/goal-objective\.md before continuing\.$/);
      assert.equal((await h.api('/api/threads/root/goal?objective=1')).result.objectiveText, objective);
      const directory = (await readdir(join(h.codexHome, 'attachments')))[0];
      assert.equal(await readFile(join(h.codexHome, 'attachments', directory, 'goal-objective.md'), 'utf8'), objective);
    }
  }
});

test('a goal replaced while materializing a long objective is preserved and the unused file is removed', async t => {
  const h = await fixture(t), expectedGoal = expected(h.goal);
  let reads = 0;
  h.fake.handlers.set('thread/goal/get', () => {
    if (++reads === 3) h.goal = { ...h.goal, objective: 'Changed while preparing the objective file' };
    return { goal: h.goal };
  });
  const result = await h.change({ action: 'set', objective: 'a'.repeat(4001), expectedGoal });
  assert.equal(result.status, 409); assert.equal(h.goal.objective, 'Changed while preparing the objective file');
  assert.equal(h.fake.calls('thread/goal/set').length, 0);
  assert.deepEqual(await readdir(join(h.codexHome, 'attachments')), []);
});

test('failed long-goal writes remove unused files; uncertain writes retain the objective for native work and checks stay read-only', async t => {
  const h = await fixture(t, 50), objective = 'a'.repeat(4001);
  h.fake.handlers.set('thread/goal/set', () => { throw Object.assign(new Error('Rejected'), { code: -32600 }); });
  assert.equal((await h.change({ action: 'set', objective, expectedGoal: expected(h.goal) })).status, 502);
  assert.deepEqual(await readdir(join(h.codexHome, 'attachments')), []);
  h.fake.handlers.set('thread/goal/set', params => { h.goal = { ...h.goal, objective: params.objective, status: 'active' }; return NO_REPLY; });
  const result = await h.change({ action: 'set', objective, expectedGoal: expected(h.goal) });
  assert.equal(result.result.error.uncertain, true); assert.equal((await readdir(join(h.codexHome, 'attachments'))).length, 1);
  assert.equal((await h.api('/api/threads/root/goal?objective=1')).result.objectiveText, objective);
  assert.equal(h.fake.calls('thread/goal/set').length, 2);
});

test('goal text reads only the original attachment location and reject symlink escapes', async t => {
  const h = await fixture(t), id = 'a0b1c2d3-1234-4234-8234-123456789abc', outside = join(h.root, 'private.md');
  await writeFile(outside, 'Private file');
  const arbitrary = `Read the Codex goal objective file at ${outside} before continuing.`;
  assert.equal(await readGoalObjective({ objective: arbitrary }, h.codexHome), arbitrary);
  await mkdir(join(h.codexHome, 'attachments', id), { recursive: true });
  const path = join(h.codexHome, 'attachments', id, 'goal-objective.md');
  await symlink(outside, path);
  await assert.rejects(readGoalObjective({ objective: `Read the Codex goal objective file at ${path} before continuing.` }, h.codexHome), { code: 'ELOOP' });
});

test('invalid goal payloads and archived writes are rejected before a goal mutation', async t => {
  const h = await fixture(t);
  for (const body of [{ action: 'set', objective: ' ' , expectedGoal: null }, { action: 'set', objective: 'text' },
    { action: 'clear', expectedGoal: null }, { action: 'set', objective: 'text', expectedGoal: null, tokenBudget: 1 },
    { action: 'set', objective: 'text', expectedGoal: null, mode: 'plan' }]) assert.equal((await h.change(body)).status, 400);
  h.fake.archived.add('root');
  assert.equal((await h.change({ action: 'set', objective: 'new goal', expectedGoal: expected(h.goal) })).status, 409);
  assert.equal(h.fake.calls('thread/goal/set').length, 0); assert.equal(h.fake.calls('thread/goal/clear').length, 0);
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
