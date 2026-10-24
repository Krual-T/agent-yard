import assert from 'node:assert/strict';
import { test } from 'node:test';
import { get } from 'node:http';
import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, NO_REPLY } from './fake-codex.mjs';

async function fixture(t, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-session-actions-'));
  const workspace = join(root, 'workspace');
  const dataDir = join(root, 'data');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  const app = await createWorkbench({ workspace, dataDir, socketPath: fake.socketPath, reconnectDelay: 60_000, ...options });
  const base = await app.listen(0);
  await app.connection.connect();
  const streams = [];
  t.after(async () => {
    for (const stream of streams) stream.close();
    await app.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  return {
    root, workspace, dataDir, fake, app,
    async api(path, { method = 'GET', body } = {}) {
      const response = await fetch(base + path, { method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, value: await response.json() };
    },
    async create() {
      const result = await this.api('/api/threads', { method: 'POST', body: {} });
      assert.equal(result.status, 201);
      return result.value.thread;
    },
    async start(id, text = 'initial task', extra = {}) {
      const result = await this.api(`/api/threads/${id}/turns`, { method: 'POST', body: { text, ...extra } });
      assert.equal(result.status, 200, JSON.stringify(result.value));
      return result.value;
    },
    async events() {
      const events = [];
      const updates = new EventEmitter();
      const request = get(base + '/api/events');
      const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
      let buffer = '';
      response.setEncoding('utf8');
      response.on('data', data => {
        buffer += data;
        let end;
        while ((end = buffer.indexOf('\n\n')) >= 0) {
          const frame = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          const line = frame.split('\n').find(line => line.startsWith('data: '));
          if (line) { events.push(JSON.parse(line.slice(6))); updates.emit('update'); }
        }
      });
      const stream = { events, close() { response.destroy(); request.destroy(); },
        waitFor(predicate) {
          const found = events.find(predicate);
          if (found) return Promise.resolve(found);
          return new Promise((resolve, reject) => {
            const cleanup = () => { clearTimeout(timer); updates.off('update', changed); };
            const changed = () => { const value = events.find(predicate); if (value) { cleanup(); resolve(value); } };
            const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for SSE event')); }, 3000);
            updates.on('update', changed);
          });
        } };
      streams.push(stream);
      return stream;
    },
  };
}

function seedQueue(h, id, items = []) {
  h.fake.queues.set(id, structuredClone(items));
  return `/api/threads/${id}/queue`;
}

function queued(id, text, extra = []) {
  return { id, clientUserMessageId: `client-${id}`, input: [{ type: 'text', text, text_elements: [] }, ...extra] };
}

test('mode listing is read only and plan turns use native collaboration settings without exposing instructions', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('collaborationMode/list', () => ({ data: [
    { name: 'Plan', mode: 'plan', model: null, reasoning_effort: 'high', developer_instructions: 'PRIVATE' },
    { name: 'Default', mode: 'default', model: null, reasoning_effort: null },
  ] }));
  const modes = await h.api('/api/collaboration-modes');
  assert.deepEqual(modes.value, { modes: [
    { name: 'Plan', mode: 'plan', model: null, reasoningEffort: 'high' },
    { name: 'Default', mode: 'default', model: null, reasoningEffort: null },
  ] });
  assert.equal(h.fake.calls('thread/start').length + h.fake.calls('turn/start').length, 0);
  const thread = await h.create();
  const result = await h.start(thread.id, 'make a plan', { mode: 'plan', clientUserMessageId: 'plan-input' });
  assert.deepEqual(h.fake.calls('turn/start')[0].params.collaborationMode,
    { mode: 'plan', settings: { model: 'fixture-model', reasoning_effort: 'high', developer_instructions: null } });
  assert.equal(result.settings.collaborationMode, 'plan');
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.collaborationMode, 'plan');
  await h.api(`/api/threads/${thread.id}/interrupt`, { method: 'POST', body: { turnId: result.turn.id } });
  const normal = await h.start(thread.id, 'implement now', { mode: 'default' });
  assert.equal(normal.settings.collaborationMode, 'default');
  assert.equal(h.fake.calls('turn/start')[1].params.collaborationMode.settings.developer_instructions, null);
});

test('invalid input and unavailable plan modes never resume a cold thread or submit a turn', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  for (const body of [{ text: 'task', mode: 'invalid' }, { text: '', mode: 'plan' }, { text: 'task', mode: 'plan', config: {} }]) {
    assert.equal((await h.api('/api/threads/cold/turns', { method: 'POST', body })).status, 400);
  }
  h.fake.handlers.set('collaborationMode/list', () => ({ data: [{ name: 'Default', mode: 'default' }] }));
  assert.equal((await h.api('/api/threads/cold/turns', { method: 'POST', body: { text: 'task', mode: 'plan' } })).status, 409);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('cold history with a null model uses directory defaults and then the actual resume model for plan mode', async t => {
  const h = await fixture(t);
  for (const id of ['actual-model', 'directory-default']) {
    h.fake.threads.set(id, fixtureThread(id, h.workspace, { model: null, reasoningEffort: null }));
  }
  h.fake.handlers.set('thread/resume', params => ({ ...h.fake.defaultResult('thread/resume', params),
    ...(params.threadId === 'actual-model' ? { model: 'resumed-model', reasoningEffort: 'low' } : {}) }));
  await h.start('actual-model', 'plan from history', { mode: 'plan' });
  await h.start('directory-default', 'plan using directory defaults', { mode: 'plan' });
  assert.deepEqual(h.fake.calls('turn/start')[0].params.collaborationMode,
    { mode: 'plan', settings: { model: 'resumed-model', reasoning_effort: 'low', developer_instructions: null } });
  assert.equal(h.fake.calls('turn/start')[1].params.collaborationMode.settings.model, 'fixture-model');
  assert.equal(h.fake.calls('thread/resume').length, 2);
});

test('native settings events expose a mode string and retain live model and effort during a mode change', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const events = await h.events();
  h.fake.send({ method: 'thread/settings/updated', params: { threadId: thread.id, threadSettings: {
    model: 'live-model', modelProvider: 'fixture', effort: 'low',
    collaborationMode: { mode: 'plan', settings: { model: 'live-model', developer_instructions: 'PRIVATE' } },
  } } });
  const event = await events.waitFor(event => event.method === 'thread/settings/updated');
  assert.equal(event.params.settings.collaborationMode, 'plan');
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
  h.fake.threads.get(thread.id).model = 'live-model';
  h.fake.threads.get(thread.id).reasoningEffort = 'low';
  // Thread/read has no collaboration mode. A live settings receipt survives it.
  const snapshot = await h.api(`/api/threads/${thread.id}`);
  assert.equal(snapshot.value.thread.collaborationMode, 'plan');
  await h.start(thread.id, 'switch mode', { mode: 'default' });
  assert.deepEqual(h.fake.calls('turn/start')[0].params.collaborationMode,
    { mode: 'default', settings: { model: 'live-model', reasoning_effort: 'low', developer_instructions: null } });
});

test('cold queue reads paginate native state without loading a thread or forwarding unopened queue events', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const path = seedQueue(h, 'cold', [queued('one', 'first'), queued('two', 'second')]);
  await h.api('/api/threads');
  const events = await h.events();
  h.fake.send({ method: 'thread/queue/changed', params: { threadId: 'cold' } });
  const first = await h.api(path + '?limit=1');
  const second = await h.api(path + '?limit=1&cursor=' + first.value.nextCursor);
  assert.equal(first.value.data[0].text, 'first');
  assert.equal(first.value.data[0].editable, true);
  assert.equal(second.value.data[0].id, 'two');
  assert.equal(second.value.nextCursor, null);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  assert.equal(h.fake.loaded.has('cold'), false);
  assert.equal(events.events.some(event => event.method === 'thread/queue/changed'), false);
  assert.equal((await h.api(path + '?limit=0')).status, 400);
});

test('native queue CRUD keeps client IDs, images and mentions, and survives workbench connection changes', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('rich', 'old text', [
    { type: 'image', url: 'data:image/png;base64,aGVsbG8=' }, { type: 'mention', name: 'App', path: 'app://fixture' },
  ])]);
  const events = await h.events();
  const added = await h.api(path, { method: 'POST', body: { text: 'another message', clientUserMessageId: 'another-client' } });
  assert.equal(added.status, 200);
  await events.waitFor(event => event.method === 'thread/queue/changed');
  const edited = await h.api(path + '/rich', { method: 'PATCH', body: { text: 'new text' } });
  assert.equal(edited.status, 200);
  assert.equal(edited.value.queuedSubmission.clientUserMessageId, 'client-rich');
  assert.deepEqual(edited.value.queuedSubmission.input.slice(1), h.fake.queues.get(thread.id)[0].input.slice(1));
  assert.deepEqual(h.fake.calls('thread/queue/update')[0].params.input, [
    { type: 'text', text: 'new text', text_elements: [] },
    { type: 'image', url: 'data:image/png;base64,aGVsbG8=' }, { type: 'mention', name: 'App', path: 'app://fixture' },
  ]);
  const secondId = added.value.queuedSubmission.id;
  assert.equal((await h.api(path + '/reorder', { method: 'POST', body: { queuedSubmissionIds: [secondId, 'rich'] } })).status, 200);
  assert.deepEqual((await h.api(path)).value.data.map(item => item.id), [secondId, 'rich']);
  assert.equal((await h.api(path + '/rich', { method: 'DELETE' })).value.deleted, true);
  const disconnected = new Promise(resolve => h.app.connection.once('status', resolve));
  h.fake.disconnect();
  await disconnected;
  await h.app.connection.connect();
  // Native state, rather than a workbench-local submission list, remains authoritative.
  assert.equal((await h.api(path)).value.data[0].clientUserMessageId, 'another-client');
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('compound text and rich markers are read only through the plain text queue editor', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const marked = queued('marked', '字');
  marked.input[0].text_elements = [{ byteRange: { start: 0, end: 3 }, placeholder: 'context' }];
  const compound = queued('compound', 'first', [{ type: 'text', text: 'second', text_elements: [] }]);
  const path = seedQueue(h, 'cold', [marked, compound]);
  assert.deepEqual((await h.api(path)).value.data.map(item => item.editable), [false, false]);
  for (const id of ['marked', 'compound']) {
    const result = await h.api(path + '/' + id, { method: 'PATCH', body: { text: 'overwrite' } });
    assert.equal(result.status, 409);
  }
  assert.equal(h.fake.calls('thread/queue/update').length, 0);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('queue writes recheck external archival and share the session write lock with send and metadata actions', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id);
  let release;
  h.fake.handlers.set('thread/queue/add', async params => {
    await new Promise(resolve => { release = resolve; });
    return h.fake.defaultResult('thread/queue/add', params);
  });
  const pending = h.api(path, { method: 'POST', body: { text: 'pending', clientUserMessageId: 'pending' } });
  await h.fake.waitForCall('thread/queue/add');
  const parallel = await Promise.all([
    h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } }),
    h.api(`/api/threads/${thread.id}/name`, { method: 'POST', body: { name: 'rename' } }),
    h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'steer' } }),
    h.api(`/api/threads/${thread.id}/interrupt`, { method: 'POST', body: { turnId: active.turn.id } }),
    h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: 'new turn' } }),
  ]);
  assert.deepEqual(parallel.map(result => result.status), [409, 409, 409, 409, 409]);
  release();
  assert.equal((await pending).status, 200);
  h.fake.archived.add(thread.id); // Another client archives it without a local receipt.
  const before = h.fake.calls('thread/queue/add').length;
  assert.equal((await h.api(path, { method: 'POST', body: { text: 'blocked', clientUserMessageId: 'blocked' } })).status, 409);
  assert.equal(h.fake.calls('thread/queue/add').length, before);
});

test('queue start obeys active, interrupted and cold native thread semantics without a resume side effect', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'first'), queued('two', 'second')]);
  const rejected = await h.api(path + '/start', { method: 'POST', body: { queuedSubmissionId: 'two' } });
  assert.equal(rejected.status, 409);
  assert.equal(h.fake.queues.get(thread.id).length, 2);
  await h.api(`/api/threads/${thread.id}/interrupt`, { method: 'POST', body: { turnId: active.turn.id } });
  const started = await h.api(path + '/start', { method: 'POST', body: { queuedSubmissionId: 'two' } });
  assert.equal(started.status, 200);
  assert.equal(started.value.turn.items[0].clientId, 'client-two');
  assert.deepEqual(h.fake.queues.get(thread.id).map(item => item.id), ['one']);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const coldPath = seedQueue(h, 'cold', [queued('cold-item', 'wait')]);
  assert.equal((await h.api(coldPath + '/start', { method: 'POST', body: {} })).status, 409);
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(h.fake.queues.get('cold').length, 1);
});

test('active queued steering uses the full input and original client ID, then removes the item after acceptance', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const active = await h.start(thread.id);
  const original = queued('rich', 'supplement', [{ type: 'localImage', path: '/fixture/image.png' },
    { type: 'mention', name: 'Fixture', path: 'app://fixture' }]);
  const path = seedQueue(h, thread.id, [original]);
  const steered = await h.api(path + '/rich/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.deepEqual(steered.value, { turnId: active.turn.id, delivered: true, deleted: true });
  assert.deepEqual(h.fake.calls('turn/steer')[0].params, { threadId: thread.id, expectedTurnId: active.turn.id,
    input: original.input, clientUserMessageId: original.clientUserMessageId });
  const methods = h.fake.messages.map(message => message.method);
  assert.ok(methods.indexOf('turn/steer') < methods.indexOf('thread/queue/delete'));
  assert.equal(h.fake.queues.get(thread.id).length, 0);
});

test('unknown queue steer receipts retain the queued message and never replay the mutation', async t => {
  const h = await fixture(t, { rpcTimeout: 40 });
  const thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'wait')]);
  h.fake.handlers.set('turn/steer', () => NO_REPLY);
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('thread/queue/delete').length, 0);
  assert.equal(h.fake.calls('turn/steer').length, 1);
  assert.equal((await h.api(path)).value.data[0].id, 'one');
});

test('a malformed queued steer receipt preserves the queued message for reconciliation', async t => {
  const h = await fixture(t), thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'wait')]);
  h.fake.handlers.set('turn/steer', () => ({ turnId: 'wrong-turn' }));
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('thread/queue/delete').length, 0);
  assert.equal(h.fake.calls('turn/steer').length, 1);
  assert.equal((await h.api(path)).value.data[0].id, 'one');
});

test('a queue start accepted before receipt processing fails remains uncertain without replay', async t => {
  const h = await fixture(t), thread = await h.create();
  const path = seedQueue(h, thread.id, [queued('one', 'accepted')]);
  h.fake.handlers.set('thread/queue/start', params => {
    const result = h.fake.defaultResult('thread/queue/start', params);
    return { ...result, turn: { ...result.turn, items: {} } };
  });
  const result = await h.api(path + '/start', { method: 'POST', body: { queuedSubmissionId: 'one' } });
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('thread/queue/start').length, 1);
  assert.equal((await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=client-one`)).value.status, 'accepted');
});

test('a lost queue-add receipt remains uncertain and refresh reconciles the accepted native item without replay', async t => {
  const h = await fixture(t, { rpcTimeout: 40 });
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const path = seedQueue(h, 'cold');
  h.fake.handlers.set('thread/queue/add', params => { h.fake.defaultResult('thread/queue/add', params); return NO_REPLY; });
  const result = await h.api(path, { method: 'POST', body: { text: 'accepted upstream', clientUserMessageId: 'lost-receipt' } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  assert.equal((await h.api(path)).value.data[0].clientUserMessageId, 'lost-receipt');
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('a successful steer with an uncertain delete reports delivery and preserves the item for reconciliation', async t => {
  const h = await fixture(t, { rpcTimeout: 40 });
  const thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'wait')]);
  h.fake.handlers.set('thread/queue/delete', () => NO_REPLY);
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.status, 409);
  assert.equal(result.value.error.delivered, true);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('turn/steer').length, 1);
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
  assert.equal((await h.api(path)).value.data.length, 1);
});

test('another client editing a queued item during steering keeps the newer queued input', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'original')]);
  h.fake.handlers.set('turn/steer', params => {
    h.fake.queues.get(thread.id)[0].input = [{ type: 'text', text: 'edited elsewhere', text_elements: [] }];
    return { turnId: params.expectedTurnId };
  });
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.value.error.delivered, true);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('thread/queue/delete').length, 0);
  assert.equal((await h.api(path)).value.data[0].text, 'edited elsewhere');
});

test('forks preserve source history and configuration, include the selected completed turn, and defer generation', async t => {
  const h = await fixture(t);
  const source = await h.create();
  const native = h.fake.threads.get(source.id);
  native.model = 'inherited-model';
  native.reasoningEffort = 'low';
  native.turns = [fixtureTurn('first'), fixtureTurn('second'), fixtureTurn('third')];
  const original = structuredClone(native);
  const fork = await h.api(`/api/threads/${source.id}/fork`, { method: 'POST', body: { lastTurnId: 'second' } });
  assert.equal(fork.status, 201, JSON.stringify(fork.value));
  assert.equal(fork.value.thread.forkedFromId, source.id);
  assert.equal(fork.value.thread.model, 'inherited-model');
  assert.equal(fork.value.thread.reasoningEffort, 'low');
  assert.deepEqual(h.fake.calls('thread/fork')[0].params, { threadId: source.id, excludeTurns: true,
    deferGoalContinuation: true, lastTurnId: 'second' });
  assert.deepEqual(native, original);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  const snapshot = await h.api(`/api/threads/${fork.value.thread.id}`);
  assert.deepEqual(snapshot.value.turns.map(turn => turn.id), ['first', 'second']);
  const stored = JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'));
  assert.ok(stored.some(thread => thread.id === fork.value.thread.id));
  await h.start(fork.value.thread.id, 'continue');
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(Object.hasOwn(h.fake.calls('turn/start')[0].params, 'model'), false);
});

test('fork input only permits a turn boundary and unknown receipts do not replay or invent a new local thread', async t => {
  const h = await fixture(t, { rpcTimeout: 40 });
  const thread = await h.create();
  for (const body of [{ config: {} }, { path: '/private/rollout' }, { lastTurnId: 12 }, { deferGoalContinuation: false }]) {
    assert.equal((await h.api(`/api/threads/${thread.id}/fork`, { method: 'POST', body })).status, 400);
  }
  assert.equal(h.fake.calls('thread/fork').length, 0);
  h.fake.handlers.set('thread/fork', params => { h.fake.defaultResult('thread/fork', params); return NO_REPLY; });
  const result = await h.api(`/api/threads/${thread.id}/fork`, { method: 'POST', body: {} });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('thread/fork').length, 1);
  assert.equal(JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8')).length, 1);
});
