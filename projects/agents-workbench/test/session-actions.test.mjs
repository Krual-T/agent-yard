import assert from 'node:assert/strict';
import { test } from 'node:test';
import { get } from 'node:http';
import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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

function rejectSteer(h, id, { code = -32600, message = 'no active turn to steer', data, ended = true } = {}) {
  h.fake.handlers.set('turn/steer', () => {
    if (ended) {
      const thread = h.fake.threads.get(id);
      thread.status = { type: 'idle' };
      thread.turns.at(-1).status = 'completed';
    }
    throw Object.assign(new Error(message), { code, data });
  });
}

const compactError = { message: 'active turn is not steerable', ended: false,
  data: { codexErrorInfo: { activeTurnNotSteerable: { turnKind: 'compact' } }, privateDetail: 'PRIVATE_RPC_DATA' } };

test('a definitively inactive steer starts once with the same client ID, complete input and inherited plan mode', async t => {
  const h = await fixture(t), thread = await h.create();
  const active = await h.start(thread.id, 'initial plan', { mode: 'plan' });
  await writeFile(join(h.workspace, 'context.md'), 'fixture context');
  rejectSteer(h, thread.id);
  const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
    turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client', files: ['context.md'],
    images: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY7sAAAAASUVORK5CYII='],
  } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.submittedAs, 'turns');
  assert.equal(result.value.settings.collaborationMode, 'plan');
  assert.deepEqual(h.fake.calls('turn/start')[1].params.input, h.fake.calls('turn/steer')[0].params.input);
  assert.equal(h.fake.calls('turn/start')[1].params.clientUserMessageId, 'same-client');
  assert.equal(result.value.turn.items[0].clientId, 'same-client');
  assert.equal(h.fake.calls('turn/steer').length, 1);
  assert.equal(h.fake.calls('turn/start').length, 2);
  assert.equal(h.fake.calls('thread/queue/add').length, 0);
  assert.deepEqual(h.fake.calls('thread/turns/list').at(-1).params,
    { threadId: thread.id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' });
  assert.equal(h.fake.threadModes.get(thread.id).mode, 'plan');
});

test('inactive recovery rechecks archive, runtime status and the newest turn before any start', async t => {
  for (const change of ['archived', 'active', 'new-active-turn', 'unknown-turn', 'system-error']) {
    await t.test(change, async t => {
      const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
      h.fake.handlers.set('turn/steer', () => {
        const current = h.fake.threads.get(thread.id);
        current.status = { type: change === 'active' ? 'active' : change === 'system-error' ? 'systemError' : 'idle' };
        current.turns[0].status = change === 'new-active-turn' ? 'inProgress' : change === 'unknown-turn' ? 'unknown' : 'completed';
        if (change === 'archived') h.fake.archived.add(thread.id);
        throw Object.assign(new Error('no active turn to steer'), { code: -32600 });
      });
      const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
      assert.equal(result.status, 409);
      assert.equal(result.value.error.uncertain, false);
      assert.equal(h.fake.calls('turn/start').length, 1);
      assert.equal(h.fake.calls('thread/queue/add').length, 0);
    });
  }
});

test('unrelated errors and active-ID mismatches do not become a new start or queue write, and RPC data stays private', async t => {
  for (const rejection of [
    { code: -32603 }, { message: 'expectedTurnId mismatch' }, { message: 'permission denied' },
    { message: 'no active turn to steer later' },
    { ...compactError, code: -32603 },
    { ...compactError, data: { codexErrorInfo: { activeTurnNotSteerable: { turnKind: 'review' } } } },
    { ...compactError, data: { activeTurnNotSteerable: { turnKind: 'compact' } } },
  ]) {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
    rejectSteer(h, thread.id, { ...rejection, data: { ...rejection.data, secret: 'PRIVATE_RPC_DATA' } });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
    assert.equal(result.status, 502);
    assert.equal(result.value.error.uncertain, false);
    assert.equal(JSON.stringify(result).includes('PRIVATE_RPC_DATA'), false);
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/queue/add').length, 0);
  }
});

test('a compact rejection enqueues the original input once with a valid receipt', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  rejectSteer(h, thread.id, compactError);
  const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
  assert.equal(result.status, 200);
  assert.equal(result.value.submittedAs, 'queue');
  assert.equal(result.value.reason, 'compact');
  assert.equal(result.value.queuedSubmission.clientUserMessageId, 'same-client');
  assert.deepEqual(h.fake.calls('thread/queue/add')[0].params.input, h.fake.calls('turn/steer')[0].params.input);
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
  assert.equal(h.fake.calls('turn/start').length, 1);
  assert.equal(JSON.stringify(result).includes('PRIVATE_RPC_DATA'), false);
});

test('native active-turn mismatches redirect Steer once with the same input and client ID', async t => {
  for (const message of [
    'expected active turn id `old` but found `current-turn`',
    'expected active turn id old but found current-turn',
    'ExpectedTurnMismatch { expected: "old", actual: "current-turn" }',
  ]) await t.test(message, async t => {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id, 'initial plan', { mode: 'plan' });
    await writeFile(join(h.workspace, 'context.md'), 'fixture context');
    h.fake.handlers.set('turn/steer', params => {
      if (h.fake.calls('turn/steer').length === 1) throw Object.assign(new Error(message), { code: -32600, data: { secret: 'PRIVATE_RPC_DATA' } });
      return { turnId: params.expectedTurnId };
    });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
      turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client', files: ['context.md'],
      images: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY7sAAAAASUVORK5CYII='],
    } });
    assert.equal(result.status, 200, JSON.stringify(result.value));
    assert.equal(result.value.turnId, 'current-turn');
    assert.equal(result.value.redirectedFromTurnId, active.turn.id);
    assert.equal(result.value.clientUserMessageId, 'same-client');
    const calls = h.fake.calls('turn/steer');
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1].params, { ...calls[0].params, expectedTurnId: 'current-turn' });
    assert.equal(result.value.settings.collaborationMode, 'plan');
    assert.equal(JSON.stringify(result).includes('PRIVATE_RPC_DATA'), false);
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/queue/add').length, 0);
  });
});

test('unrecognized, malformed, unchanged and wrong-code mismatch errors do not redirect', async t => {
  for (const rejection of [
    { message: 'expected active turn id old but found current-turn', code: -32603 },
    { message: 'expected active turn id old but found ' },
    { message: 'ExpectedTurnMismatch { expected: "old", actual: "" }' },
    { message: 'ExpectedTurnMismatch { expected: "old", actual: "bad\nid" }' },
    { message: 'expected active turn id old but found ' + 'a'.repeat(129) },
    { message: 'expectedTurnId mismatch', data: { actualTurnId: 'current-turn' } },
    { message: null },
  ]) await t.test(rejection.message?.slice(0, 90) || 'same target', async t => {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
    rejectSteer(h, thread.id, { ended: false, ...rejection,
      message: rejection.message ?? `expected active turn id old but found ${active.turn.id}` });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
      turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client',
    } });
    assert.equal(result.status, 502);
    assert.equal(result.value.error.uncertain, false);
    assert.equal(h.fake.calls('turn/steer').length, 1);
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/queue/add').length, 0);
  });
});

test('a second mismatch is rejected without a third Steer or another send route', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  h.fake.handlers.set('turn/steer', () => {
    const actual = h.fake.calls('turn/steer').length === 1 ? 'current-turn' : 'another-turn';
    throw Object.assign(new Error(`expected active turn id old but found ${actual}`), { code: -32600 });
  });
  const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
    turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client',
  } });
  assert.equal(result.status, 502);
  assert.equal(result.value.error.uncertain, false);
  assert.equal(h.fake.calls('turn/steer').length, 2);
  assert.equal(h.fake.calls('turn/start').length, 1);
  assert.equal(h.fake.calls('thread/queue/add').length, 0);
});

test('a redirected Steer can still recover a definitive inactive or compact rejection', async t => {
  for (const compact of [false, true]) await t.test(compact ? 'compact' : 'inactive', async t => {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
    h.fake.handlers.set('turn/steer', () => {
      if (h.fake.calls('turn/steer').length === 1) {
        throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
      }
      if (!compact) {
        h.fake.threads.get(thread.id).status = { type: 'idle' };
        h.fake.threads.get(thread.id).turns[0].status = 'completed';
      }
      throw Object.assign(new Error(compact ? compactError.message : 'no active turn to steer'),
        { code: -32600, ...(compact ? { data: compactError.data } : {}) });
    });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
      turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client',
    } });
    assert.equal(result.status, 200, JSON.stringify(result.value));
    assert.equal(result.value.submittedAs, compact ? 'queue' : 'turns');
    const recovery = h.fake.calls(compact ? 'thread/queue/add' : 'turn/start').at(-1);
    assert.equal(recovery.params.clientUserMessageId, 'same-client');
    assert.deepEqual(recovery.params.input, h.fake.calls('turn/steer')[0].params.input);
    assert.equal(h.fake.calls('turn/steer').length, 2);
  });
});

test('an unknown redirected Steer remains uncertain and is confirmed only by its exact native client ID', async t => {
  for (const failure of ['timeout', 'disconnect', 'empty-receipt', 'wrong-turn']) await t.test(failure, async t => {
    const h = await fixture(t, { rpcTimeout: 80 }), thread = await h.create(), active = await h.start(thread.id);
    h.fake.handlers.set('turn/steer', params => {
      if (h.fake.calls('turn/steer').length === 1) {
        throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
      }
      h.fake.threads.get(thread.id).turns[0].items.push({ id: 'steered-user', type: 'userMessage',
        clientId: params.clientUserMessageId, content: params.input });
      if (failure === 'disconnect') h.fake.disconnect();
      return failure === 'empty-receipt' ? {} : failure === 'wrong-turn' ? { turnId: 'unexpected-turn' } : NO_REPLY;
    });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
      turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client',
    } });
    assert.equal(result.value.error.uncertain, true);
    if (failure !== 'disconnect') {
      const checked = await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=same-client`);
      assert.equal(checked.value.status, 'accepted');
      assert.equal(checked.value.match.itemId, 'steered-user');
    }
    assert.equal(h.fake.calls('turn/steer').length, 2);
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/queue/add').length, 0);
  });
});

test('queued Steer redirects the unchanged complete native input and deletes it only after acceptance', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  const original = queued('rich', 'supplement', [{ type: 'localImage', path: '/fixture/image.png' }, { type: 'mention', name: 'App', path: 'app://fixture' }]);
  const path = seedQueue(h, thread.id, [original]);
  h.fake.handlers.set('turn/steer', params => {
    if (h.fake.calls('turn/steer').length === 1) throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
    return { turnId: params.expectedTurnId };
  });
  const result = await h.api(path + '/rich/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.redirectedFromTurnId, active.turn.id);
  assert.equal(result.value.clientUserMessageId, original.clientUserMessageId);
  assert.equal(result.value.delivered, true);
  assert.equal(result.value.deleted, true);
  assert.deepEqual(h.fake.calls('turn/steer').map(call => call.params.input), [original.input, original.input]);
  assert.deepEqual(h.fake.queues.get(thread.id), []);
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
  assert.equal(h.fake.calls('thread/queue/add').length + h.fake.calls('thread/queue/start').length, 0);
});

test('queued edits, removals and disconnects during mismatch recovery prevent another Steer', async t => {
  for (const change of ['edit', 'client-id', 'remove', 'disconnect']) await t.test(change, async t => {
    const h = await fixture(t, { rpcTimeout: 80 }), thread = await h.create(), active = await h.start(thread.id);
    const path = seedQueue(h, thread.id, [queued('one', 'original')]);
    h.fake.handlers.set('turn/steer', () => {
      const item = h.fake.queues.get(thread.id)[0];
      if (change === 'edit') item.input[0].text = 'edited elsewhere';
      if (change === 'client-id') item.clientUserMessageId = 'other-client';
      if (change === 'remove') h.fake.queues.set(thread.id, []);
      if (change === 'disconnect') h.fake.handlers.set('thread/queue/list', () => { h.fake.disconnect(); return NO_REPLY; });
      throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
    });
    const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
    assert.ok(result.status >= 400);
    assert.equal(result.value.error.uncertain, false);
    assert.equal(h.fake.calls('turn/steer').length, 1);
    assert.equal(h.fake.calls('thread/queue/delete').length + h.fake.calls('thread/queue/start').length, 0);
    if (change === 'edit') assert.equal(h.fake.queues.get(thread.id)[0].input[0].text, 'edited elsewhere');
  });
});

test('unknown redirected queue delivery and concurrent edits keep the native queue item', async t => {
  for (const failure of ['timeout', 'wrong-turn', 'edited-after-send']) await t.test(failure, async t => {
    const h = await fixture(t, { rpcTimeout: 80 }), thread = await h.create(), active = await h.start(thread.id);
    const original = queued('one', 'original'), path = seedQueue(h, thread.id, [original]);
    h.fake.handlers.set('turn/steer', params => {
      if (h.fake.calls('turn/steer').length === 1) throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
      if (failure === 'edited-after-send') h.fake.queues.get(thread.id)[0].input[0].text = 'edited elsewhere';
      return failure === 'timeout' ? NO_REPLY : { turnId: failure === 'wrong-turn' ? 'unexpected-turn' : params.expectedTurnId };
    });
    const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
    assert.equal(result.value.error.uncertain, true);
    assert.equal(Boolean(result.value.error.delivered), failure === 'edited-after-send');
    assert.equal(h.fake.calls('turn/steer').length, 2);
    assert.equal(h.fake.calls('thread/queue/delete').length + h.fake.calls('thread/queue/add').length, 0);
    assert.equal(h.fake.queues.get(thread.id)[0].input[0].text, failure === 'edited-after-send' ? 'edited elsewhere' : 'original');
  });
});

test('archive during mismatch recovery prevents redirection and Stop keeps its explicit target', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  h.fake.handlers.set('turn/steer', () => {
    h.fake.send({ method: 'thread/archived', params: { threadId: thread.id } });
    throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 });
  });
  const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: {
    turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client',
  } });
  assert.equal(result.status, 409);
  assert.equal(h.fake.calls('turn/steer').length, 1);
  h.fake.send({ method: 'thread/unarchived', params: { threadId: thread.id } });
  h.fake.handlers.set('turn/interrupt', () => { throw Object.assign(new Error('expected active turn id old but found current-turn'), { code: -32600 }); });
  const stopped = await h.api(`/api/threads/${thread.id}/interrupt`, { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(stopped.status, 502);
  assert.equal(h.fake.calls('turn/interrupt').length, 1);
  assert.equal(h.fake.calls('turn/interrupt')[0].params.turnId, active.turn.id);
});

test('a lost compact queue receipt remains uncertain while the original native item is available for read-only confirmation', async t => {
  const h = await fixture(t, { rpcTimeout: 60 }), thread = await h.create(), active = await h.start(thread.id);
  rejectSteer(h, thread.id, compactError);
  h.fake.handlers.set('thread/queue/add', params => { h.fake.defaultResult('thread/queue/add', params); return NO_REPLY; });
  const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  const queue = await h.api(`/api/threads/${thread.id}/queue`);
  assert.equal(queue.value.data[0].clientUserMessageId, 'same-client');
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
  assert.equal(h.fake.calls('turn/steer').length, 1);
  assert.equal(h.fake.calls('turn/start').length, 1);
});

test('malformed recovery receipts retain uncertainty without replaying either mutation', async t => {
  for (const recovery of ['turns', 'queue']) {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
    rejectSteer(h, thread.id, recovery === 'queue' ? compactError : {});
    const method = recovery === 'queue' ? 'thread/queue/add' : 'turn/start';
    h.fake.handlers.set(method, params => { h.fake.defaultResult(method, params); return {}; });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
    assert.equal(result.status, 502);
    assert.equal(result.value.error.uncertain, true);
    assert.equal(h.fake.calls('turn/steer').length, 1);
    assert.equal(h.fake.calls(method).length, recovery === 'queue' ? 1 : 2);
  }
});

test('an inactive queued steer starts the unchanged native item with all context and never copies or deletes it separately', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  const original = queued('rich', 'supplement', [{ type: 'localImage', path: '/fixture/image.png' }, { type: 'mention', name: 'App', path: 'app://fixture' }]);
  const path = seedQueue(h, thread.id, [original]);
  rejectSteer(h, thread.id);
  const result = await h.api(path + '/rich/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.submittedAs, 'turns');
  assert.equal(result.value.turn.items[0].clientId, original.clientUserMessageId);
  assert.deepEqual(result.value.turn.items[0].content, original.input);
  assert.deepEqual(h.fake.calls('thread/queue/start')[0].params, { threadId: thread.id, queuedSubmissionId: 'rich' });
  assert.equal(h.fake.calls('thread/queue/start').length, 1);
  assert.equal(h.fake.calls('thread/queue/delete').length + h.fake.calls('thread/queue/add').length, 0);
  assert.deepEqual(h.fake.queues.get(thread.id), []);
});

test('a compact queued steer keeps the original queue item and reports deferral with no second write', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  const original = queued('one', 'keep this');
  const path = seedQueue(h, thread.id, [original]);
  rejectSteer(h, thread.id, compactError);
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.deepEqual(result.value, { deferred: true, reason: 'compact' });
  assert.deepEqual(h.fake.queues.get(thread.id), [original]);
  assert.equal(h.fake.calls('thread/queue/start').length + h.fake.calls('thread/queue/delete').length + h.fake.calls('thread/queue/add').length, 0);
});

test('queued inactive recovery preserves another client edit instead of starting the changed message', async t => {
  const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
  const path = seedQueue(h, thread.id, [queued('one', 'original')]);
  h.fake.handlers.set('turn/steer', () => {
    h.fake.threads.get(thread.id).status = { type: 'idle' };
    h.fake.threads.get(thread.id).turns[0].status = 'completed';
    h.fake.queues.get(thread.id)[0].input[0].text = 'edited elsewhere';
    throw Object.assign(new Error('no active turn to steer'), { code: -32600 });
  });
  const result = await h.api(path + '/one/steer', { method: 'POST', body: { turnId: active.turn.id } });
  assert.equal(result.status, 409);
  assert.match(result.value.error.message, /其他客户端更新/);
  assert.equal(h.fake.queues.get(thread.id)[0].input[0].text, 'edited elsewhere');
  assert.equal(h.fake.calls('thread/queue/start').length + h.fake.calls('thread/queue/delete').length, 0);
});

test('archive and active notifications during inactive preparation cancel the fallback', async t => {
  for (const changed of ['archive', 'active']) {
    const h = await fixture(t), thread = await h.create(), active = await h.start(thread.id);
    rejectSteer(h, thread.id);
    h.fake.handlers.set('thread/turns/list', params => {
      h.fake.send(changed === 'archive' ? { method: 'thread/archived', params: { threadId: thread.id } }
        : { method: 'thread/status/changed', params: { threadId: thread.id, status: { type: 'active', activeFlags: [] } } });
      return h.fake.defaultResult('thread/turns/list', params);
    });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
    assert.equal(result.status, 409);
    assert.equal(h.fake.calls('turn/start').length, 1);
  }
});

test('disconnects and unknown steer outcomes never submit a fallback, including disconnect during preparation', async t => {
  for (const failure of ['timeout', 'disconnect', 'preparation-disconnect']) {
    const h = await fixture(t, { rpcTimeout: 60 }), thread = await h.create(), active = await h.start(thread.id);
    if (failure === 'preparation-disconnect') {
      rejectSteer(h, thread.id);
      h.fake.handlers.set('thread/turns/list', () => { h.fake.disconnect(); return NO_REPLY; });
    } else h.fake.handlers.set('turn/steer', () => { if (failure === 'disconnect') h.fake.disconnect(); return NO_REPLY; });
    const result = await h.api(`/api/threads/${thread.id}/steer`, { method: 'POST', body: { turnId: active.turn.id, text: 'follow up', clientUserMessageId: 'same-client' } });
    assert.equal(result.value.error.uncertain, failure !== 'preparation-disconnect');
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/queue/add').length, 0);
  }
});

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

function interruptedThread(h, id = 'cold-continuation', overrides = {}) {
  const thread = fixtureThread(id, h.workspace, { turns: [fixtureTurn('stopped', [], 'interrupted')], ...overrides });
  h.fake.threads.set(id, thread);
  return thread;
}

test('Resume sends an empty turn with the original trigger, model and mode, and keeps a read-only receipt', async t => {
  const h = await fixture(t), thread = interruptedThread(h, 'continuation', { model: 'existing-model', reasoningEffort: 'low' });
  const result = await h.api('/api/threads/continuation/resume', { method: 'POST',
    body: { turnId: 'stopped', clientUserMessageId: 'resume-client', mode: 'plan' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  const params = h.fake.calls('turn/start')[0].params;
  assert.deepEqual(params.input, []);
  assert.equal(params.clientUserMessageId, 'resume-client');
  assert.equal(params.turnTrigger, 'resume_interrupted_task');
  assert.deepEqual(params.collaborationMode, { mode: 'plan', settings: { model: 'existing-model', reasoning_effort: 'low', developer_instructions: null } });
  assert.equal(thread.turns.at(-1).items.length, 0);
  assert.equal(h.fake.calls('thread/resume').length, 1);
  assert.equal((await h.api('/api/threads/continuation')).value.thread.name, '新对话');
  const before = h.fake.messages.length;
  const checked = await h.api('/api/threads/continuation/submission?clientUserMessageId=resume-client&kind=resume');
  assert.deepEqual(checked.value, { clientUserMessageId: 'resume-client', status: 'accepted',
    match: { kind: 'resume', turnId: result.value.turn.id }, nextCursor: null });
  const other = await h.api('/api/threads/continuation/submission?clientUserMessageId=other-client&kind=resume');
  assert.equal(other.value.status, 'unknown');
  assert.equal(other.value.nextCursor, null);
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list'].includes(message.method)));
  assert.equal((await h.api('/api/threads/continuation/turns', { method: 'POST', body: { text: '' } })).status, 400);
});

test('Resume rejects active, stale, completed, quota-failed, archived and non-main tasks before loading or starting', async t => {
  const h = await fixture(t);
  const variants = [
    ['active', { status: { type: 'active' } }, 409],
    ['in-progress', { turns: [fixtureTurn('stopped', [], 'inProgress')] }, 409],
    ['completed', { turns: [fixtureTurn('stopped')] }, 409],
    ['quota', { turns: [{ ...fixtureTurn('stopped', [], 'failed'), error: { codexErrorInfo: 'usageLimitExceeded', message: 'quota' } }] }, 409],
    ['stale', { turns: [fixtureTurn('newer', [], 'interrupted')] }, 409],
    ['child', { parentThreadId: 'parent' }, 404],
    ['archived', {}, 409],
  ];
  for (const [id, overrides, expected] of variants) {
    interruptedThread(h, id, overrides);
    if (id === 'archived') h.fake.archived.add(id);
    const result = await h.api(`/api/threads/${id}/resume`, { method: 'POST', body: { turnId: 'stopped', clientUserMessageId: 'client-' + id } });
    assert.equal(result.status, expected, id + ': ' + JSON.stringify(result.value));
  }
  assert.equal(h.fake.calls('turn/start').length + h.fake.calls('thread/resume').length, 0);
});

test('Resume rechecks the latest turn after loading and rejects an external replacement without a write', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  h.fake.handlers.set('thread/resume', params => {
    const result = h.fake.defaultResult('thread/resume', params);
    thread.turns.push(fixtureTurn('external', [], 'completed'));
    return result;
  });
  const result = await h.api(`/api/threads/${thread.id}/resume`, { method: 'POST', body: { turnId: 'stopped', clientUserMessageId: 'resume-client' } });
  assert.equal(result.status, 409);
  assert.equal(h.fake.calls('turn/start').length, 0);
});

test('empty Resume receipts stay distinct across later continuations and concurrent requests share the existing lock', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  let release;
  h.fake.handlers.set('turn/start', params => new Promise(resolve => { release = () => resolve(h.fake.defaultResult('turn/start', params)); }));
  const path = `/api/threads/${thread.id}/resume`;
  const first = h.api(path, { method: 'POST', body: { turnId: 'stopped', clientUserMessageId: 'first-client' } });
  await h.fake.waitForCall('turn/start');
  const duplicate = await h.api(path, { method: 'POST', body: { turnId: 'stopped', clientUserMessageId: 'duplicate-client' } });
  assert.equal(duplicate.status, 409); release();
  const firstResult = await first;
  assert.equal(firstResult.status, 200);
  thread.turns.at(-1).status = 'interrupted'; thread.status = { type: 'idle' };
  h.fake.handlers.delete('turn/start');
  const second = await h.api(path, { method: 'POST', body: { turnId: firstResult.value.turn.id, clientUserMessageId: 'second-client' } });
  assert.equal(second.status, 200, JSON.stringify(second.value));
  for (const [client, turnId] of [['first-client', firstResult.value.turn.id], ['second-client', second.value.turn.id]]) {
    const checked = await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=${client}&kind=resume`);
    assert.equal(checked.value.match.turnId, turnId);
  }
  assert.equal(h.fake.calls('turn/start').length, 2);
});

for (const outcome of ['unknown', 'malformed']) test(`Resume ${outcome} native result keeps the receipt unknown and never repeats the write`, async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h);
  h.fake.handlers.set('turn/start', params => {
    h.fake.defaultResult('turn/start', params);
    return outcome === 'unknown' ? NO_REPLY : { turn: {} };
  });
  const result = await h.api(`/api/threads/${thread.id}/resume`, { method: 'POST', body: { turnId: 'stopped', clientUserMessageId: 'unknown-client' } });
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('turn/start').length, 1);
  const checked = await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=unknown-client&kind=resume`);
  assert.equal(checked.value.status, 'unknown');
  assert.equal(checked.value.nextCursor, null);
  assert.equal(thread.turns.at(-1).items.length, 0);
  assert.equal(h.fake.calls('turn/start').length, 1);
});

test('Resume validates its narrow body and receipt queries without native writes', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  for (const body of [{}, { turnId: 'stopped' }, { turnId: 42, clientUserMessageId: 'c' },
    { turnId: 'stopped', clientUserMessageId: 'c', text: 'unexpected' }, { turnId: 'stopped', clientUserMessageId: 'c', mode: 'other' }]) {
    assert.equal((await h.api(`/api/threads/${thread.id}/resume`, { method: 'POST', body })).status, 400);
  }
  for (const query of ['kind=other', 'kind=resume&cursor=old', 'kind=resume&kind=resume']) {
    assert.equal((await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=c&${query}`)).status, 400);
  }
  assert.equal(h.fake.calls('turn/start').length + h.fake.calls('thread/resume').length, 0);
});

test('queue Resume loads a cold stopped thread and starts only its unchanged first native input', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  const first = queued('first', 'original input', [{ type: 'image', url: 'data:image/png;base64,fixture' }]);
  const path = seedQueue(h, thread.id, [first, queued('second', 'later')]);
  const result = await h.api(path + '/resume', { method: 'POST', body: { queuedSubmissionId: first.id,
    clientUserMessageId: first.clientUserMessageId, input: first.input } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(h.fake.calls('thread/queue/start')[0].params, { threadId: thread.id, queuedSubmissionId: first.id });
  assert.deepEqual(thread.turns.at(-1).items[0].content, first.input);
  assert.deepEqual(h.fake.queues.get(thread.id).map(item => item.id), ['second']);
  assert.equal(h.fake.calls('thread/resume').length, 1);
  assert.equal(h.fake.calls('thread/queue/start').length, 1);
  assert.equal(h.fake.calls('thread/queue/add').length + h.fake.calls('thread/queue/delete').length + h.fake.calls('turn/start').length, 0);
});

for (const change of ['input', 'client', 'first', 'active']) test(`queue Resume preserves external ${change} changes made during transport resume`, async t => {
  const h = await fixture(t), thread = interruptedThread(h), first = queued('first', 'original');
  const path = seedQueue(h, thread.id, [first, queued('second', 'later')]);
  h.fake.handlers.set('thread/resume', params => {
    const result = h.fake.defaultResult('thread/resume', params), items = h.fake.queues.get(thread.id);
    if (change === 'input') items[0].input[0].text = 'edited elsewhere';
    if (change === 'client') items[0].clientUserMessageId = 'new-client';
    if (change === 'first') items.reverse();
    if (change === 'active') { thread.status = { type: 'active' }; thread.turns.push(fixtureTurn('external', [], 'inProgress')); }
    return result;
  });
  const result = await h.api(path + '/resume', { method: 'POST', body: { queuedSubmissionId: first.id, clientUserMessageId: first.clientUserMessageId, input: first.input } });
  assert.equal(result.status, 409, JSON.stringify(result.value));
  assert.equal(h.fake.calls('thread/queue/start').length + h.fake.calls('thread/queue/delete').length, 0);
  assert.equal(h.fake.queues.get(thread.id).length, 2);
});

test('queue Resume rejects a stale displayed input before resuming a cold thread', async t => {
  const h = await fixture(t), thread = interruptedThread(h), first = queued('first', 'original');
  const path = seedQueue(h, thread.id, [first]);
  h.fake.queues.get(thread.id)[0].input[0].text = 'edited before click';
  const result = await h.api(path + '/resume', { method: 'POST', body: { queuedSubmissionId: first.id, clientUserMessageId: first.clientUserMessageId, input: first.input } });
  assert.equal(result.status, 409);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/queue/start').length, 0);
});

test('a lost queue Resume receipt is confirmed through the original native client ID without replay', async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), first = queued('first', 'original');
  const path = seedQueue(h, thread.id, [first, queued('second', 'later')]);
  h.fake.handlers.set('thread/queue/start', params => { h.fake.defaultResult('thread/queue/start', params); return NO_REPLY; });
  const result = await h.api(path + '/resume', { method: 'POST', body: { queuedSubmissionId: first.id, clientUserMessageId: first.clientUserMessageId, input: first.input } });
  assert.equal(result.value.error.uncertain, true);
  const checked = await h.api(`/api/threads/${thread.id}/submission?clientUserMessageId=${first.clientUserMessageId}`);
  assert.equal(checked.value.status, 'accepted');
  assert.deepEqual(h.fake.queues.get(thread.id).map(item => item.id), ['second']);
  assert.equal(h.fake.calls('thread/queue/start').length, 1);
});

async function takeQueueEdit(h, threadId, item, editId = 'edit-receipt') {
  return h.api(`/api/threads/${threadId}/queue/${item.id}/edit`, { method: 'POST',
    body: { editId, clientUserMessageId: item.clientUserMessageId, input: item.input } });
}

async function removeQueueItem(h, threadId, item, actionId = 'remove-receipt') {
  return h.api(`/api/threads/${threadId}/queue/${item.id}/remove`, { method: 'POST',
    body: { actionId, clientUserMessageId: item.clientUserMessageId, input: item.input } });
}

const removalPath = id => `/api/threads/${id}/queue-removals/remove-receipt`;

test('edit Undo/Redo restores exact native inputs and position using the restored queue ID, without replaying stale revisions', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('edit-history', 'editable', [{ type: 'skill', path: '/native/SKILL.md' }]);
  const path = `/api/threads/${thread.id}/queue-edits/edit-receipt`;
  seedQueue(h, thread.id, [queued('first', 'first'), original, queued('last', 'last')]);
  const taken = await takeQueueEdit(h, thread.id, original); assert.equal(taken.value.revision, 1);
  assert.ok(taken.value.expiresAt >= Date.now() + 1_799_000);
  const restored = await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  assert.equal(restored.value.revision, 2); assert.equal(restored.value.status, 'restored');
  assert.deepEqual(h.fake.queues.get(thread.id)[1].input, original.input);
  assert.equal('queuedSubmission' in restored.value, false);
  await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  const redone = await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } });
  assert.equal(redone.value.status, 'editing'); assert.equal(redone.value.revision, 3);
  assert.equal(h.fake.calls('thread/queue/delete').at(-1).params.queuedSubmissionId, restored.value.queuedSubmissionId);
  await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } });
  await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  assert.equal(h.fake.calls('thread/queue/delete').length, 2); assert.equal(h.fake.calls('thread/queue/add').length, 1);
  await h.api(path + '/restore', { method: 'POST', body: { revision: 3 } });
  assert.deepEqual(h.fake.queues.get(thread.id)[1].input, original.input);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('turn/steer').length, 0);
});

for (const change of ['sent', 'input', 'id']) test(`edit Redo preserves a restored item after external ${change} change`, async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('history', 'original');
  const path = `/api/threads/${thread.id}/queue-edits/edit-receipt`;
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  const items = h.fake.queues.get(thread.id);
  if (change === 'sent') items.splice(0, 1);
  else if (change === 'input') items[0].input[0].text = 'changed by another client';
  else items[0].id = 'replacement';
  const before = structuredClone(items), result = await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } });
  assert.equal(result.value.status, 'unavailable'); assert.deepEqual(items, before);
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
});

test('edit actions receive 30 minutes per confirmation and active recovery remains after the action deadline', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('history-expiry', 'original');
  const path = `/api/threads/${thread.id}/queue-edits/edit-receipt`;
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  const clock = Date.now(); t.mock.method(Date, 'now', () => clock + 1_800_001);
  const expired = await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  assert.equal(expired.value.status, 'expired'); assert.equal(h.fake.calls('thread/queue/add').length, 0);
  const direct = await h.api(path + '/restore', { method: 'POST', body: {} });
  assert.equal(direct.value.status, 'restored'); assert.ok(direct.value.expiresAt > clock + 3_600_000);
  t.mock.method(Date, 'now', () => clock + 3_600_002);
  assert.equal((await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } })).value.status, 'expired');
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
});

test('unknown native edit Redo remains read-only and never assumes a missing queue item was removed successfully', async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('redo-unknown', 'original');
  const path = `/api/threads/${thread.id}/queue-edits/edit-receipt`;
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  await h.api(path + '/restore', { method: 'POST', body: { revision: 1 } });
  h.fake.handlers.set('thread/queue/delete', params => { h.fake.defaultResult('thread/queue/delete', params); return NO_REPLY; });
  const redo = await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } });
  assert.equal(redo.value.error.uncertain, true);
  const before = h.fake.messages.length;
  for (let index = 0; index < 2; index++) assert.equal((await h.api(path)).value.status, 'unknown');
  assert.equal((await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } })).value.status, 'unknown');
  assert.equal(h.fake.calls('thread/queue/delete').length, 2);
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list'].includes(message.method)));
});

test('queue deletion Undo restores a paginated opaque input and position, and Redo removes the new native ID', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  const items = Array.from({ length: 9 }, (_, index) => queued('removal-' + index, 'body-' + index));
  items[7].input.push({ type: 'text', text: 'second block', text_elements: [{ start: 0, end: 6, type: 'context' }] }, { type: 'localImage', path: '/native/private-image.png' });
  seedQueue(h, thread.id, items);
  const removed = await removeQueueItem(h, thread.id, items[7]);
  assert.equal(removed.status, 200, JSON.stringify(removed.value)); assert.equal(removed.value.status, 'removed');
  assert.equal(JSON.stringify(removed.value).includes('private-image'), false);
  const restored = await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } });
  assert.equal(restored.value.status, 'restored'); assert.equal(restored.value.positionRestored, true);
  assert.deepEqual(h.fake.queues.get(thread.id)[7].input, items[7].input);
  const redo = await h.api(removalPath(thread.id) + '/redo', { method: 'POST', body: { revision: 2 } });
  assert.equal(redo.value.status, 'removed');
  assert.equal(h.fake.calls('thread/queue/delete').at(-1).params.queuedSubmissionId, restored.value.queuedSubmissionId);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/queue/start').length + h.fake.calls('turn/start').length, 0);
});

test('in-flight duplicate removal is gated and stale Undo revisions never replay a queue mutation', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('remove-once', 'remove once');
  seedQueue(h, thread.id, [original]);
  const replies = await Promise.all([removeQueueItem(h, thread.id, original), removeQueueItem(h, thread.id, original)]);
  assert.ok(replies.some(reply => reply.status === 200 && reply.value.status === 'removed'));
  assert.ok(replies.every(reply => reply.status === 200 || reply.status === 409));
  assert.equal((await removeQueueItem(h, thread.id, original)).value.status, 'removed');
  const path = removalPath(thread.id);
  await h.api(path + '/undo', { method: 'POST', body: { revision: 1 } });
  await h.api(path + '/undo', { method: 'POST', body: { revision: 1 } });
  await h.api(path + '/redo', { method: 'POST', body: { revision: 2 } });
  await h.api(path + '/undo', { method: 'POST', body: { revision: 1 } });
  assert.equal(h.fake.calls('thread/queue/add').length, 1); assert.equal(h.fake.calls('thread/queue/delete').length, 2);
});

test('removal and Redo reject another client input change before deleting', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('changed-removal', 'before');
  seedQueue(h, thread.id, [{ ...original, input: [{ type: 'text', text: 'after' }] }]);
  assert.equal((await removeQueueItem(h, thread.id, original)).status, 409);
  assert.equal(h.fake.calls('thread/queue/delete').length, 0);
  seedQueue(h, thread.id, [original]); await removeQueueItem(h, thread.id, original);
  await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } });
  h.fake.queues.get(thread.id)[0].input[0].text = 'changed elsewhere';
  assert.equal((await h.api(removalPath(thread.id) + '/redo', { method: 'POST', body: { revision: 2 } })).status, 409);
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
});

test('an already consumed restored message cannot be deleted by Redo', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('consumed-removal', 'body');
  seedQueue(h, thread.id, [original]); await removeQueueItem(h, thread.id, original);
  await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } });
  h.fake.queues.set(thread.id, []);
  const result = await h.api(removalPath(thread.id) + '/redo', { method: 'POST', body: { revision: 2 } });
  assert.equal(result.value.status, 'unavailable'); assert.equal(h.fake.calls('thread/queue/delete').length, 1);
});

test('position failure after Undo reports the accepted restoration without adding twice', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('position-removal', 'body');
  seedQueue(h, thread.id, [original, queued('last', 'last')]); await removeQueueItem(h, thread.id, original);
  h.fake.handlers.set('thread/queue/reorder', () => { throw new Error('reorder rejected'); });
  const path = removalPath(thread.id) + '/undo';
  const result = await h.api(path, { method: 'POST', body: { revision: 1 } });
  assert.equal(result.value.status, 'restored'); assert.equal(result.value.positionRestored, false);
  assert.match(result.value.positionError, /顺序/);
  await h.api(path, { method: 'POST', body: { revision: 1 } });
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
});

for (const operation of ['remove', 'undo']) test(`unknown ${operation} is reconciled with reads and never repeats its native mutation`, async t => {
  const h = await fixture(t, { rpcTimeout: 25 }), thread = interruptedThread(h), original = queued('unknown-removal', 'body');
  seedQueue(h, thread.id, [original]);
  if (operation === 'undo') await removeQueueItem(h, thread.id, original);
  const method = operation === 'remove' ? 'thread/queue/delete' : 'thread/queue/add';
  h.fake.handlers.set(method, params => { h.fake.defaultResult(method, params); return NO_REPLY; });
  const result = operation === 'remove' ? await removeQueueItem(h, thread.id, original)
    : await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } });
  assert.equal(result.value.error.uncertain, true);
  const before = h.fake.messages.length, checked = await h.api(removalPath(thread.id));
  assert.equal(checked.value.status, operation === 'remove' ? 'unknown' : 'restored');
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list', 'thread/queue/list'].includes(message.method)));
  await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } });
  assert.equal(h.fake.calls(method).length, 1);
});

test('removal actions validate revisions, stay scoped to a chat and obey archive write gates', async t => {
  const h = await fixture(t), thread = interruptedThread(h), other = await h.create(), original = queued('archive-removal', 'body');
  seedQueue(h, thread.id, [original]); await removeQueueItem(h, thread.id, original);
  assert.equal((await h.api(removalPath(other.id))).value.status, 'expired');
  for (const body of [{}, { revision: -1 }, { revision: 1.1 }, { revision: 1, input: [] }]) {
    assert.equal((await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body })).status, 400);
  }
  await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } });
  assert.equal((await h.api(removalPath(thread.id) + '/undo', { method: 'POST', body: { revision: 1 } })).status, 409);
  assert.equal(h.fake.calls('thread/queue/add').length, 0);
});

test('taking a queued draft reads its exact paginated position, removes it once, and retains a read-only receipt', async t => {
  const h = await fixture(t), thread = interruptedThread(h), items = Array.from({ length: 9 }, (_, index) => queued('item-' + index, 'body-' + index));
  seedQueue(h, thread.id, items);
  const result = await takeQueueEdit(h, thread.id, items[7]);
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.status, 'editing');
  assert.deepEqual(result.value.queuedSubmission.input, items[7].input);
  assert.deepEqual(h.fake.queues.get(thread.id).map(item => item.id), items.filter((_, index) => index !== 7).map(item => item.id));
  assert.equal(h.fake.calls('thread/resume').length, 0);
  const before = h.fake.messages.length;
  const lookup = await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`);
  assert.deepEqual(lookup.value, result.value);
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list'].includes(message.method)));
  assert.equal((await takeQueueEdit(h, thread.id, items[7])).value.status, 'editing');
  assert.equal(h.fake.calls('thread/queue/delete').length, 1);
});

test('Undo restores the original native input and relative position without copying another client edit', async t => {
  const h = await fixture(t), thread = interruptedThread(h), original = queued('middle', 'original', [{ type: 'localImage', path: '/retained/context.png' }]);
  seedQueue(h, thread.id, [queued('first', 'first'), original, queued('last', 'last')]);
  await takeQueueEdit(h, thread.id, original);
  h.fake.queues.get(thread.id).unshift(queued('external', 'inserted elsewhere'));
  const path = `/api/threads/${thread.id}/queue-edits/edit-receipt/restore`;
  const result = await h.api(path, { method: 'POST', body: {} });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.status, 'restored'); assert.equal(result.value.positionRestored, true);
  const restored = h.fake.queues.get(thread.id);
  assert.deepEqual(restored.map(item => item.clientUserMessageId), ['client-external', 'client-first', 'client-middle', 'client-last']);
  assert.deepEqual(restored[2].input, original.input);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/queue/start').length, 0);
  assert.equal((await h.api(path, { method: 'POST', body: {} })).value.status, 'restored');
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
  assert.equal(h.fake.calls('thread/queue/start').length + h.fake.calls('turn/start').length, 0);
});

test('edited queue submissions preserve native image detail and opaque context and return to the old position once', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const original = queued('middle', 'original', [{ type: 'image', url: png, detail: 'high' }, { type: 'skill', name: 'kept', path: '/native/skill' }]);
  const path = seedQueue(h, thread.id, [queued('first', 'first'), original, queued('last', 'last')]);
  await takeQueueEdit(h, thread.id, original);
  const body = { text: 'edited in composer', images: [png], clientUserMessageId: 'edited-client', editId: 'edit-receipt' };
  const result = await h.api(path, { method: 'POST', body });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(h.fake.queues.get(thread.id).map(item => item.clientUserMessageId), ['client-first', 'edited-client', 'client-last']);
  assert.deepEqual(result.value.queuedSubmission.input, [{ type: 'text', text: body.text, text_elements: [] },
    { type: 'image', url: png, detail: 'high' }, original.input[2]]);
  assert.equal((await h.api(path, { method: 'POST', body })).status, 409);
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`)).value.status, 'submitted');
});

test('an idle edited draft containing only retained native context can start once without inventing text', async t => {
  const h = await fixture(t), thread = interruptedThread(h);
  const original = { id: 'opaque', clientUserMessageId: 'opaque-client', input: [{ type: 'localImage', path: '/original/image.png' }] };
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  const result = await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: '', editId: 'edit-receipt', clientUserMessageId: 'new-client' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(h.fake.calls('turn/start')[0].params.input, original.input);
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} })).status, 409);
});

test('taking stale, rich, archived or child queued messages never removes the native item', async t => {
  const h = await fixture(t), original = queued('original', 'text');
  for (const kind of ['stale', 'rich', 'archived', 'child']) {
    const thread = interruptedThread(h, kind, kind === 'child' ? { parentThreadId: 'parent' } : {});
    seedQueue(h, thread.id, [original]);
    if (kind === 'stale') h.fake.queues.get(kind)[0].input[0].text = 'external change';
    if (kind === 'rich') h.fake.queues.get(kind)[0].input[0].text_elements = [{ byteRange: { start: 0, end: 4 } }];
    if (kind === 'archived') h.fake.archived.add(kind);
    const result = await takeQueueEdit(h, thread.id, kind === 'rich' ? h.fake.queues.get(kind)[0] : original, 'edit-' + kind);
    assert.equal(result.status, kind === 'child' ? 404 : 409, kind + ': ' + JSON.stringify(result.value));
  }
  assert.equal(h.fake.calls('thread/queue/delete').length, 0);
});

for (const operation of ['take', 'restore']) test(`an unknown queue ${operation} uses read-only lookup and never repeats a mutation`, async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('original', 'text');
  seedQueue(h, thread.id, [original]);
  if (operation === 'restore') await takeQueueEdit(h, thread.id, original);
  const method = operation === 'take' ? 'thread/queue/delete' : 'thread/queue/add';
  h.fake.handlers.set(method, params => { h.fake.defaultResult(method, params); return NO_REPLY; });
  const result = operation === 'take' ? await takeQueueEdit(h, thread.id, original)
    : await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} });
  assert.equal(result.value.error.uncertain, true);
  const before = h.fake.calls(method).length;
  for (let index = 0; index < 2; index++) {
    const lookup = await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`);
    assert.equal(lookup.value.status, operation === 'restore' ? 'restored' : 'unknown'); assert.equal(lookup.value.operation, operation);
  }
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} })).status, operation === 'restore' ? 200 : 409);
  assert.equal(h.fake.calls(method).length, before);
});

test('a lost edited submission receipt is confirmed by its exact queued client ID without repeating add', async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('original', 'original');
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  h.fake.handlers.set('thread/queue/add', params => { h.fake.defaultResult('thread/queue/add', params); return NO_REPLY; });
  const sent = await h.api(`/api/threads/${thread.id}/queue`, { method: 'POST', body: { text: 'edited', editId: 'edit-receipt', clientUserMessageId: 'edited-client' } });
  assert.equal(sent.value.error.uncertain, true);
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`)).value.status, 'submitted');
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} })).status, 409);
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
});

for (const change of ['absent', 'different-input']) test(`unknown restore with ${change} native evidence stays gated`, async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('original', 'original');
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  h.fake.handlers.set('thread/queue/add', () => NO_REPLY);
  await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} });
  if (change === 'different-input') h.fake.queues.get(thread.id).push({ ...original, input: [{ type: 'text', text: 'changed elsewhere' }] });
  const before = h.fake.messages.length;
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`)).value.status, 'unknown');
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list', 'thread/queue/list', 'thread/items/list'].includes(message.method)));
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} })).status, 409);
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
});

test('unknown restore follows paginated exact native history after external dispatch without repeating a write', async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('original', 'original');
  seedQueue(h, thread.id, [original]); await takeQueueEdit(h, thread.id, original);
  h.fake.handlers.set('thread/queue/add', params => { h.fake.defaultResult('thread/queue/add', params); return NO_REPLY; });
  await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} });
  h.fake.loaded.add(thread.id); h.fake.defaultResult('thread/queue/start', { threadId: thread.id });
  for (let index = 0; index < 7; index++) thread.turns.push(fixtureTurn('later-' + index, [{ id: 'later-user-' + index,
    type: 'userMessage', clientId: 'unrelated-' + index, content: [{ type: 'text', text: 'later' }] }]));
  const before = h.fake.messages.length;
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`)).value.status, 'unknown');
  assert.equal((await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt`)).value.status, 'restored');
  assert.ok(h.fake.messages.slice(before).every(message => ['thread/read', 'thread/list', 'thread/queue/list', 'thread/items/list'].includes(message.method)));
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
});

test('a lost reorder receipt reports ordering uncertainty after a single successful restore', async t => {
  const h = await fixture(t, { rpcTimeout: 40 }), thread = interruptedThread(h), original = queued('first', 'text');
  seedQueue(h, thread.id, [original, queued('last', 'last')]); await takeQueueEdit(h, thread.id, original);
  h.fake.handlers.set('thread/queue/reorder', params => { h.fake.defaultResult('thread/queue/reorder', params); return NO_REPLY; });
  const result = await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} });
  assert.equal(result.status, 200); assert.equal(result.value.status, 'restored');
  assert.equal(result.value.positionRestored, false); assert.match(result.value.positionError, /顺序/);
  await h.api(`/api/threads/${thread.id}/queue-edits/edit-receipt/restore`, { method: 'POST', body: {} });
  assert.equal(h.fake.calls('thread/queue/add').length, 1);
});
