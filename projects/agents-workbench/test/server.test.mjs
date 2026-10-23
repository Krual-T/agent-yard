import assert from 'node:assert/strict';
import { test } from 'node:test';
import { get, request as httpRequest } from 'node:http';
import { EventEmitter } from 'node:events';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { agentItem, commandItem, createFakeCodex, fixtureTurn, itemEntry, NO_REPLY } from './fake-codex.mjs';

async function eventsAt(base) {
  const events = [];
  const changes = new EventEmitter();
  const request = get(base + '/api/events');
  const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
  assert.equal(response.statusCode, 200);
  let buffer = '';
  response.setEncoding('utf8');
  response.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = frame.split('\n').find(line => line.startsWith('data: '));
      if (data) { events.push(JSON.parse(data.slice(6))); changes.emit('event'); }
    }
  });
  return {
    events,
    close() { response.destroy(); request.destroy(); },
    waitFor(predicate) {
      const existing = events.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((resolve, reject) => {
        const cleanup = () => { clearTimeout(timer); changes.off('event', check); };
        const check = () => {
          const value = events.find(predicate);
          if (value) { cleanup(); resolve(value); }
        };
        const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for SSE event')); }, 3_000);
        changes.on('event', check);
      });
    },
  };
}

async function fixture(t, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-backend-'));
  const fake = await createFakeCodex(root);
  const dataDir = join(root, 'data');
  const streams = new Set();
  let app;
  let base;
  async function start() {
    app = await createWorkbench({ socketPath: fake.socketPath, dataDir, reconnectDelay: 10, ...options });
    base = await app.listen(0);
    await app.connection.connect();
  }
  t.after(async () => {
    for (const stream of streams) stream.close();
    await app?.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  await start();
  return {
    root, dataDir, fake,
    get app() { return app; },
    get base() { return base; },
    async restart() {
      for (const stream of streams) stream.close();
      streams.clear();
      await app.close();
      await start();
    },
    async events() { const stream = await eventsAt(base); streams.add(stream); return stream; },
    async api(path, { method = 'GET', body, headers, rawBody } = {}) {
      const response = await fetch(base + path, { method,
        headers: { ...(body !== undefined || rawBody !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined });
      return { status: response.status, value: await response.json(), headers: response.headers };
    },
    async create(body = {}) {
      const response = await this.api('/api/threads', { method: 'POST', body });
      assert.equal(response.status, 201, JSON.stringify(response.value));
      return response.value.thread;
    },
  };
}

function rawHttp(base, path, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const request = httpRequest(base + path, { method, headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString('utf8'), headers: response.headers }));
    });
    request.on('error', reject);
    request.end(body);
  });
}

test('only registered threads can be read, operated on, or published to browsers', async t => {
  const h = await fixture(t);
  h.fake.threads.set('private-thread', { id: 'private-thread', cwd: '/private-fixture', turns: [] });
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  const owned = await h.create();
  const stream = await h.events();
  await stream.waitFor(event => event.method === 'workbench/resync');
  const count = h.fake.messages.length;
  for (const [path, method, body] of [
    ['/api/threads/private-thread', 'GET'],
    ['/api/threads/private-thread/items?turnId=t', 'GET'],
    ['/api/threads/private-thread/items/item/output?turnId=t', 'GET'],
    ['/api/threads/private-thread/turns', 'POST', { text: 'do not execute' }],
    ['/api/threads/private-thread/steer', 'POST', { text: 'do not execute', turnId: 't' }],
    ['/api/threads/private-thread/interrupt', 'POST', { turnId: 't' }],
  ]) assert.equal((await h.api(path, { method, body })).status, 404, path);
  assert.equal(h.fake.messages.length, count, 'unauthorized requests must stop before RPC');
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: 'private-thread', delta: 'private fixture text' } });
  h.fake.send({ id: 'private-question', method: 'item/tool/requestUserInput', params: { threadId: 'private-thread', questions: [] } });
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: owned.id, itemId: 'visible', delta: 'visible fixture text' } });
  await stream.waitFor(event => event.params.itemId === 'visible');
  assert.equal(stream.events.some(event => JSON.stringify(event).includes('private fixture text')), false);
  assert.equal(stream.events.some(event => event.method === 'workbench/request' && event.params.params.threadId === 'private-thread'), false);
  assert.equal((await h.api('/api/requests/private-question', { method: 'POST', body: { result: { answers: {} } } })).status, 409);
  assert.equal(h.fake.calls('thread/list').length, 0, 'other Codex sessions are never enumerated');
});

test('initialization and restart snapshots use summary turns and bounded item pages', async t => {
  const h = await fixture(t);
  const initialized = h.fake.calls('initialize')[0];
  assert.equal(initialized.params.capabilities.experimentalApi, true);
  assert.ok(h.fake.messages.findIndex(message => message.method === 'initialized') < h.fake.messages.findIndex(message => message.method === 'model/list'));
  assert.deepEqual((await h.api('/api/status')).value.models, [{ id: 'fixture-model', displayName: 'Fixture model', isDefault: true }]);
  const owned = await h.create({ model: 'fixture-model' });
  assert.deepEqual(h.fake.calls('thread/start')[0].params, { cwd: owned.cwd, sandbox: 'workspace-write', approvalPolicy: 'on-request', model: 'fixture-model' });
  const turn = id => fixtureTurn(id, [agentItem(`item-${id}`, id)]);
  h.fake.threads.get(owned.id).turns = [turn('t1'), turn('t2'), turn('t3')];
  h.fake.handlers.set('thread/turns/list', params => params.cursor === 'older'
    ? { data: [{ ...turn('t1'), items: [], itemsView: 'summary' }], nextCursor: null, backwardsCursor: null }
    : { data: [turn('t3'), turn('t2')].map(turn => ({ ...turn, items: [], itemsView: 'summary' })), nextCursor: 'older', backwardsCursor: null });
  await h.restart();
  const first = await h.api(`/api/threads/${owned.id}`);
  const second = await h.api(`/api/threads/${owned.id}?cursor=older`);
  assert.deepEqual(first.value.turns.map(turn => turn.id), ['t2', 't3']);
  assert.equal(first.value.turns[0].items[0].text, 't2');
  assert.equal(first.value.nextCursor, 'older');
  assert.deepEqual(second.value.turns.map(turn => turn.id), ['t1']);
  assert.deepEqual(first.value.thread.turns, []);
  assert.deepEqual(h.fake.calls('thread/resume').map(call => call.params), [{ threadId: owned.id, excludeTurns: true }]);
  assert.ok(h.fake.calls('thread/read').every(call => call.params.includeTurns === false));
  assert.deepEqual(h.fake.calls('thread/turns/list').map(call => call.params), [
    { threadId: owned.id, limit: 20, sortDirection: 'desc', itemsView: 'summary' },
    { threadId: owned.id, limit: 20, sortDirection: 'desc', itemsView: 'summary', cursor: 'older' },
  ]);
  assert.deepEqual(h.fake.calls('thread/items/list').map(call => call.params), ['t2', 't3', 't1'].map(turnId => ({
    threadId: owned.id, turnId, limit: 60, sortDirection: 'desc',
  })));
});

test('new unmaterialized threads return empty history without swallowing other RPC errors', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  let message = `thread ${owned.id} is not materialized yet`;
  h.fake.handlers.set('thread/turns/list', (_, { message: request, send }) => {
    send({ id: request.id, error: { code: -32600, message } });
    return NO_REPLY;
  });
  const empty = await h.api(`/api/threads/${owned.id}`);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.value.turns, []);
  assert.equal(empty.value.nextCursor, null);
  assert.equal(h.fake.calls('thread/items/list').length, 0);
  message = 'a distinct invalid request from the fixture';
  const broken = await h.api(`/api/threads/${owned.id}`);
  assert.equal(broken.status, 502);
  assert.equal(broken.value.error.code, -32600);
  assert.equal(broken.value.error.message, message);
});

test('snapshot cursor excludes trailing deltas and completion sent in the same socket flush', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const params = { threadId: owned.id, turnId: 'boundary-turn', itemId: 'boundary-item' };
  h.fake.threads.get(owned.id).turns = [fixtureTurn(params.turnId, [agentItem(params.itemId, 'prefixtail')])];
  h.fake.handlers.set('thread/turns/list', (_, { socket, message, send }) => {
    socket._socket.cork();
    send({ method: 'item/agentMessage/delta', params: { ...params, delta: 'prefix' } });
    send({ id: message.id, result: { data: [{ ...fixtureTurn(params.turnId, [], 'inProgress'), itemsView: 'summary' }], nextCursor: null, backwardsCursor: null } });
    send({ method: 'item/agentMessage/delta', params: { ...params, delta: 'tail' } });
    send({ method: 'item/completed', params: { threadId: owned.id, turnId: params.turnId, completedAtMs: 1_700_000_000_001, item: agentItem(params.itemId, 'prefixtail') } });
    send({ method: 'turn/completed', params: { threadId: owned.id, turn: fixtureTurn(params.turnId, [agentItem(params.itemId, 'prefixtail')]) } });
    socket._socket.uncork();
    return NO_REPLY;
  });
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  const completed = await stream.waitFor(event => event.method === 'turn/completed');
  const prefix = stream.events.find(event => event.params.delta === 'prefix');
  const tail = stream.events.find(event => event.params.delta === 'tail');
  const item = stream.events.find(event => event.method === 'item/completed');
  assert.equal(snapshot.value.eventCursor, prefix.seq);
  assert.ok(snapshot.value.eventCursor < tail.seq && tail.seq < item.seq && item.seq < completed.seq);
  assert.equal(snapshot.value.turns[0].items[0].text, 'prefixtail', 'item history may be newer than the turn-page cursor');
  assert.equal(item.params.item.text, 'prefixtail');
  assert.equal(completed.params.turn.items[0].text, 'prefixtail');
});

test('structured questions and approvals validate answers and resolve once', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const question = { id: 'question-1', method: 'item/tool/requestUserInput', params: { threadId: owned.id, turnId: 'turn-q', itemId: 'item-q',
    isBlocking: true, autoResolutionMs: null,
    questions: [{ id: 'language', header: '语言', question: '选择语言', isOther: true, isSecret: false, options: [{ label: '中文', description: '中文回复' }] }] } };
  h.fake.send(question);
  const publicQuestion = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === question.method)).params;
  const questionId = publicQuestion.id;
  assert.equal(typeof questionId, 'string');
  assert.notEqual(questionId, question.id);
  assert.deepEqual(publicQuestion, { ...question, id: questionId }, 'wire request IDs remain private to the connection');
  assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, [publicQuestion]);
  for (const result of [{ answers: [] }, { answers: {} }, { answers: { language: { answers: [42] } } }]) {
    assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 400);
  }
  assert.equal(h.fake.messages.some(message => !message.method && message.id === question.id), false);
  const result = { answers: { language: { answers: ['中文'] } } };
  assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 200);
  assert.deepEqual(await h.fake.waitFor(message => !message.method && message.id === question.id), { id: question.id, result });
  await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === questionId);
  assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, []);
  assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 409);
  for (const [index, method, decision] of [
    [1, 'item/commandExecution/requestApproval', 'accept'],
    [2, 'item/fileChange/requestApproval', 'decline'],
  ]) {
    const id = `approval-${index}`;
    h.fake.send({ id, method, params: { threadId: owned.id, turnId: 'turn-q', itemId: `approval-item-${index}`, startedAtMs: 1_700_000_000_001,
      ...(method.includes('commandExecution') ? { kind: 'command', environmentId: null } : {}) } });
    const approvalId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === method)).params.id;
    assert.notEqual(approvalId, id);
    assert.equal((await h.api(`/api/requests/${approvalId}`, { method: 'POST', body: { result: { decision: 'arbitrary' } } })).status, 400);
    assert.equal((await h.api(`/api/requests/${approvalId}`, { method: 'POST', body: { result: { decision } } })).status, 200);
    assert.deepEqual((await h.fake.waitFor(message => !message.method && message.id === id)).result, { decision });
  }
  h.fake.send({ id: 'externally-resolved', method: 'item/tool/requestUserInput', params: { ...question.params, itemId: 'external-item' } });
  const externalId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'external-item')).params.id;
  h.fake.send({ method: 'serverRequest/resolved', params: { threadId: owned.id, requestId: 'externally-resolved' } });
  await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === externalId);
  assert.equal((await h.api(`/api/requests/${externalId}`, { method: 'POST', body: { result } })).status, 409);
  h.fake.send({ id: 'unsupported-request', method: 'item/unknown/requestApproval', params: { threadId: owned.id } });
  const unsupportedId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === 'item/unknown/requestApproval')).params.id;
  assert.equal((await h.api(`/api/requests/${unsupportedId}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 422);
});

test('a slow approval body cannot approve a reused wire ID after reconnect', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const approval = { id: 'reused-wire-id', method: 'item/commandExecution/requestApproval', params: {
    kind: 'command', environmentId: null, threadId: owned.id, turnId: 'approval-turn',
    itemId: 'old-approval-item', startedAtMs: 1_700_000_000_001,
  } };
  h.fake.send(approval);
  const oldId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'old-approval-item')).params.id;
  const path = `/api/requests/${oldId}`;
  const body = JSON.stringify({ result: { decision: 'accept' } });
  let timer;
  let onRequest;
  const bodyStarted = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Slow request body did not reach the HTTP handler')), 3_000);
    onRequest = request => {
      if (request.url !== path) return;
      request.once('data', () => { clearTimeout(timer); resolve(); });
    };
    h.app.server.on('request', onRequest);
  });
  const slowRequest = httpRequest(h.base + path, { method: 'POST', headers: {
    'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
  } });
  const slowReply = new Promise((resolve, reject) => {
    slowRequest.once('error', reject);
    slowRequest.once('response', response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, value: JSON.parse(Buffer.concat(chunks)) }));
    });
  });
  slowReply.catch(() => {});
  try {
    slowRequest.write(body.slice(0, 11));
    await bodyStarted; // The handler captured the old pending object before awaiting the rest of the JSON.
    h.fake.disconnect();
    await h.fake.waitForCall('initialize', 2);
    await h.app.connection.connect();
    h.fake.send({ ...approval, params: { ...approval.params, itemId: 'new-approval-item' } });
    const newRequest = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'new-approval-item')).params;
    assert.notEqual(newRequest.id, oldId, 'each connection receives a fresh browser-facing request identity');
    slowRequest.end(body.slice(11));
    const stale = await slowReply;
    assert.equal(stale.status, 409);
    const snapshot = await h.api(`/api/threads/${owned.id}`);
    assert.deepEqual(snapshot.value.requests, [newRequest], 'the new approval remains pending');
    assert.equal(h.fake.messages.filter(message => !message.method && message.id === approval.id).length, 0,
      'finishing the old body must not send an answer on the new connection');
    assert.equal((await h.api(`/api/requests/${oldId}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 409);
    assert.equal((await h.api(`/api/requests/${newRequest.id}`, { method: 'POST', body: { result: { decision: 'decline' } } })).status, 200);
    assert.deepEqual(await h.fake.waitFor(message => !message.method && message.id === approval.id), { id: approval.id, result: { decision: 'decline' } });
  } finally {
    clearTimeout(timer);
    h.app.server.off('request', onRequest);
    slowRequest.destroy();
  }
});

for (const failure of ['timeout', 'disconnect']) {
  test(`mutating ${failure} is uncertain and reconnect never replays the turn`, async t => {
    const h = await fixture(t, { rpcTimeout: 150 });
    const owned = await h.create();
    h.fake.handlers.set('turn/start', (params, { socket }) => {
      h.fake.defaultResult('turn/start', params); // The peer accepted the action before the lost acknowledgment.
      if (failure === 'disconnect') socket.terminate();
      return NO_REPLY;
    });
    const result = await h.api(`/api/threads/${owned.id}/turns`, { method: 'POST', body: { text: 'accepted exactly once', clientUserMessageId: 'message-1' } });
    assert.equal(result.status, failure === 'timeout' ? 504 : 502);
    assert.equal(result.value.error.uncertain, true);
    if (failure === 'timeout') { assert.equal(result.value.error.code, 'TIMEOUT'); h.fake.disconnect(); }
    await h.fake.waitForCall('initialize', 2);
    await h.app.connection.connect();
    const snapshot = await h.api(`/api/threads/${owned.id}`);
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.value.turns.length, 1);
    assert.equal(snapshot.value.turns[0].items[0].content[0].text, 'accepted exactly once');
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/start').length, 1);
    assert.equal(h.fake.calls('model/list').length, 2);
  });
}

test('one in-flight thread operation blocks conflicting submissions until acknowledged', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  let release;
  h.fake.handlers.set('turn/start', params => new Promise(resolve => { release = () => resolve(h.fake.defaultResult('turn/start', params)); }));
  const first = h.api(`/api/threads/${owned.id}/turns`, { method: 'POST', body: { text: 'first', clientUserMessageId: 'first-id' } });
  await h.fake.waitForCall('turn/start');
  const conflict = await h.api(`/api/threads/${owned.id}/steer`, { method: 'POST', body: { text: 'second', turnId: 'not-yet-known' } });
  assert.equal(conflict.status, 409);
  assert.equal(h.fake.calls('turn/steer').length, 0);
  release();
  const started = await first;
  assert.equal(started.status, 200);
  const turnId = started.value.turn.id;
  assert.equal((await h.api(`/api/threads/${owned.id}/steer`, { method: 'POST', body: { text: 'append', turnId } })).status, 200);
  assert.equal(h.fake.calls('turn/steer')[0].params.expectedTurnId, turnId);
  assert.equal((await h.api(`/api/threads/${owned.id}/interrupt`, { method: 'POST', body: { turnId } })).status, 200);
  assert.deepEqual(h.fake.calls('turn/interrupt')[0].params, { threadId: owned.id, turnId });
});

test('local HTTP boundary rejects foreign origins, malformed writes, and private static paths', async t => {
  const h = await fixture(t);
  const baseline = h.fake.messages.length;
  for (const headers of [{ Host: 'attacker.invalid' }, { Origin: 'https://attacker.invalid' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await rawHttp(h.base, '/api/status', { headers })).status, 403);
  }
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: '{}', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: '{' })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { cwd: 'relative/path' } })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { model: 'not-listed' } })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: JSON.stringify({ text: 'x'.repeat(256 * 1024) }) })).status, 413);
  assert.equal(h.fake.messages.length, baseline, 'rejected HTTP input must not reach Codex');
  for (const path of ['/server.mjs', '/lib/codex.mjs', '/.local/threads.json', '/%2e%2e%2fserver.mjs', '/vendor/%2e%2e%2fpackage.json']) {
    assert.equal((await rawHttp(h.base, path)).status, 404, path);
  }
  const index = await rawHttp(h.base, '/');
  assert.equal(index.status, 200);
  assert.match(index.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(index.headers['x-content-type-options'], 'nosniff');
  const head = await rawHttp(h.base, '/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.body, '');
  assert.equal((await rawHttp(h.base, '/vendor/marked.js')).status, 200);
  assert.equal((await rawHttp(h.base, '/vendor/purify.js')).status, 200);
  assert.equal((await rawHttp(h.base, '/', { method: 'POST' })).status, 405);
});

test('concurrent registry changes persist complete metadata and survive restart', async t => {
  const h = await fixture(t);
  const threads = await Promise.all(Array.from({ length: 8 }, () => h.create()));
  const titles = threads.map((_, index) => `fixture title ${index}`);
  const turns = await Promise.all(threads.map((thread, index) => h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: titles[index] } })));
  assert.ok(turns.every(result => result.status === 200));
  await h.restart(); // close waits for queued atomic writes before the next process reads them.
  const stored = JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'));
  assert.equal(stored.length, threads.length);
  assert.deepEqual(new Set(stored.map(thread => thread.id)), new Set(threads.map(thread => thread.id)));
  for (const [index, thread] of threads.entries()) {
    const metadata = stored.find(value => value.id === thread.id);
    assert.equal(metadata.name, titles[index]);
    assert.equal(metadata.cwd, thread.cwd);
    assert.deepEqual(Object.keys(metadata).sort(), ['createdAt', 'cwd', 'id', 'name', 'updatedAt']);
  }
  assert.equal((await stat(join(h.dataDir, 'threads.json'))).mode & 0o777, 0o600);
  assert.equal((await readdir(h.dataDir)).includes('threads.json.tmp'), false);
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id).sort(), stored.map(thread => thread.id).sort());
  assert.equal((await h.api(`/api/threads/${threads[0].id}`)).status, 200);
  assert.equal(h.fake.calls('thread/start').length, threads.length, 'restart resumes registered IDs without recreating threads');
});

test('tool previews are capped while paged details retrieve Codex-saved output on demand', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const output = 'discarded-prefix:' + 'x'.repeat(25_000) + ':saved-tail';
  const command = commandItem('long-command', output, owned.cwd);
  const turn = fixtureTurn('output-turn', [command]);
  h.fake.threads.get(owned.id).turns = [turn];
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  const preview = snapshot.value.turns[0].items[0];
  assert.equal(preview.aggregatedOutput, output.slice(-20_000));
  assert.equal(preview.outputTruncated, true);
  assert.deepEqual(h.fake.calls('thread/items/list').map(call => call.params), [{ threadId: owned.id, turnId: turn.id, limit: 60, sortDirection: 'desc' }]);
  h.fake.send({ method: 'item/completed', params: { threadId: owned.id, turnId: turn.id, item: command, completedAtMs: 1_700_000_000_001 } });
  h.fake.send({ method: 'turn/completed', params: { threadId: owned.id, turn } });
  const itemEvent = await stream.waitFor(event => event.method === 'item/completed');
  const turnEvent = await stream.waitFor(event => event.method === 'turn/completed');
  assert.equal(itemEvent.params.item.aggregatedOutput, output.slice(-20_000));
  assert.equal(turnEvent.params.turn.items[0].outputTruncated, true);
  h.fake.handlers.set('thread/items/list', params => params.cursor === 'next-items'
    ? { data: [itemEntry(turn.id, command)], nextCursor: null, backwardsCursor: null }
    : { data: [itemEntry(turn.id, agentItem('other-item', 'other'))], nextCursor: 'next-items', backwardsCursor: null });
  const page = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}`);
  assert.equal(page.status, 200);
  assert.equal(page.value.items[0].item.id, 'other-item');
  assert.equal(page.value.nextCursor, 'next-items');
  const next = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}&cursor=next-items`);
  assert.equal(next.status, 200);
  assert.equal(next.value.items[0].item.aggregatedOutput, output.slice(-20_000));
  assert.equal(next.value.items[0].item.outputTruncated, true);
  assert.equal(next.value.nextCursor, null);
  const complete = await h.api(`/api/threads/${owned.id}/items/${command.id}/output?turnId=${turn.id}`);
  assert.equal(complete.status, 200);
  assert.equal(complete.value.text, output);
  assert.equal((await h.api(`/api/threads/${owned.id}/items/${command.id}/output`)).status, 400);
  assert.equal((await h.api(`/api/threads/${owned.id}/items/missing/output?turnId=${turn.id}`)).status, 404);
  assert.ok(h.fake.calls('thread/items/list').every(call => call.params.threadId === owned.id && call.params.turnId === turn.id));
});

test('a long turn loads its newest sixty items and exposes older pages in chronological order', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const items = Array.from({ length: 121 }, (_, index) => agentItem(`item-${index}`, `message ${index}`));
  const turn = fixtureTurn('long-turn', items);
  h.fake.threads.get(owned.id).turns = [turn];
  h.fake.handlers.set('thread/items/list', params => ({
    data: (params.cursor === 'older-items' ? items.slice(1, 61) : items.slice(61)).map(item => itemEntry(turn.id, item)).reverse(),
    nextCursor: params.cursor === 'older-items' ? 'oldest-item' : 'older-items', backwardsCursor: null,
  }));
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  assert.equal(snapshot.value.turns[0].items.length, 60);
  assert.deepEqual(snapshot.value.turns[0].items.map(item => item.id), items.slice(61).map(item => item.id));
  assert.equal(snapshot.value.turns[0].itemsNextCursor, 'older-items');
  assert.equal(h.fake.calls('thread/items/list').length, 1, 'earlier item pages stay unloaded until requested');
  const earlier = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}&cursor=older-items`);
  assert.equal(earlier.status, 200);
  assert.deepEqual(earlier.value.items.map(entry => entry.item.id), items.slice(1, 61).map(item => item.id));
  assert.equal(earlier.value.nextCursor, 'oldest-item');
  assert.deepEqual(h.fake.calls('thread/items/list')[1].params, { threadId: owned.id, turnId: turn.id, limit: 60, sortDirection: 'desc', cursor: 'older-items' });
});
