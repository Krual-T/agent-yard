import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DesktopThreads } from '../lib/desktop-threads.mjs';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn } from './fake-codex.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'aw-desktop-'));
  const db = new DatabaseSync(join(root, 'thread_history_1.sqlite'));
  db.exec('CREATE TABLE thread_turns (thread_id TEXT, turn_id TEXT, status TEXT, error_json TEXT, rollout_ordinal INTEGER)');
  db.prepare('INSERT INTO thread_turns VALUES (?, ?, ?, NULL, 1)').run('desktop-thread', 'old-turn', 'interrupted');
  const sockets = new Set(), messages = [], handlers = new Map();
  let owner = true;
  const server = createServer(socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => {});
    let buffer = Buffer.alloc(0);
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 4 && buffer.length >= 4 + buffer.readUInt32LE(0)) {
        const length = buffer.readUInt32LE(0), message = JSON.parse(buffer.subarray(4, length + 4));
        buffer = buffer.subarray(length + 4);
        if (message.type !== 'request') continue;
        messages.push(message);
        const respond = value => {
          const body = Buffer.from(JSON.stringify({ type: 'response', requestId: message.requestId, method: message.method,
            handledByClientId: message.method === 'initialize' ? 'web-client' : 'desktop-owner', resultType: 'success', ...value }));
          const header = Buffer.alloc(4); header.writeUInt32LE(body.length);
          socket.write(header.subarray(0, 2));
          socket.write(Buffer.concat([header.subarray(2), body]));
        };
        if (handlers.has(message.method)) { handlers.get(message.method)(message, respond, socket); continue; }
        if (message.method === 'initialize') respond({ result: { clientId: 'web-client' } });
        else if (!owner) respond({ resultType: 'error', error: 'no-client-found' });
        else if (message.method === 'thread-owner-discovery') respond({ result: { supportsUntrustedAppInput: true } });
        else if (message.method === 'thread-follower-read-model-settings') respond({ result: { settings: {
          resumeState: 'resumed', model: 'fixture-model', reasoningEffort: 'high', mode: 'default', modelProvider: 'fixture' } } });
        else respond({ resultType: 'error', error: 'Unexpected desktop command' });
      }
    });
  });
  const socketPath = join(root, 'desktop.sock');
  await new Promise(resolve => server.listen(socketPath, resolve));
  const desktop = new DesktopThreads(socketPath, root, { timeout: 200 });
  let app, fake;
  t.after(async () => {
    desktop.close(); await app?.close(); await fake?.close();
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve)); db.close();
    await rm(root, { recursive: true, force: true });
  });
  return { root, db, desktop, socketPath, messages, handlers, setOwner(value) { owner = value; },
    broadcast(params) {
      const body = Buffer.from(JSON.stringify({ type: 'broadcast', version: 2,
        method: 'thread-queued-followups-changed', sourceClientId: 'desktop-owner', params }));
      const header = Buffer.alloc(4); header.writeUInt32LE(body.length);
      for (const socket of sockets) socket.write(Buffer.concat([header, body]));
    },
    async workbench() {
      fake = await createFakeCodex(root);
      fake.threads.set('desktop-thread', fixtureThread('desktop-thread', root, { status: { type: 'notLoaded' },
        turns: [fixtureTurn('old-turn', [], 'interrupted')] }));
      fake.handlers.set('thread/resume', () => { throw new Error('already has an active writer'); });
      app = await createWorkbench({ socketPath: fake.socketPath, desktopSocketPath: socketPath, codexHome: root,
        dataDir: join(root, 'web'), workspace: root, rpcTimeout: 1000 });
      const base = await app.listen(0); await app.connection.connect();
      return { app, fake, base, async api(path = '', body) {
        const response = await fetch(base + '/api/threads/desktop-thread' + path, body === undefined ? {} : {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        return { status: response.status, value: await response.json() };
      } };
    } };
}

test('agent preview reads desktop-owned live status without resuming its child thread', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare('INSERT INTO thread_turns VALUES (?, ?, ?, NULL, 1)').run('preview-child', 'child-turn', 'inProgress');
  web.fake.threads.set('preview-child', fixtureThread('preview-child', h.root, {
    parentThreadId: 'desktop-thread', source: { subAgent: {} }, status: { type: 'notLoaded' },
    turns: [fixtureTurn('child-turn', [], 'interrupted')],
  }));
  const path = '/agents/preview-child?view=history';
  const active = await web.api(path);
  assert.equal(active.status, 200);
  assert.equal(active.value.thread.status.type, 'active');
  assert.equal(active.value.turns[0].status, 'inProgress');
  h.db.prepare('UPDATE thread_turns SET status = ? WHERE thread_id = ?').run('completed', 'preview-child');
  const finished = await web.api(path);
  assert.equal(finished.value.thread.status.type, 'idle');
  assert.equal(finished.value.turns[0].status, 'completed');
  assert.equal(web.fake.calls('thread/resume').length + web.fake.calls('turn/start').length + web.fake.calls('thread/readState/update').length, 0);
  assert.ok(h.messages.every(message => ['initialize', 'thread-owner-discovery', 'thread-follower-read-model-settings'].includes(message.method)));
});

test('desktop queue broadcasts invalidate only their local thread, without forwarding serialized messages', async t => {
  const h = await fixture(t), changed = [];
  h.desktop.on('queueChanged', id => changed.push(id));
  const broadcast = { type: 'broadcast', method: 'thread-queued-followups-changed', version: 2,
    params: { hostId: 'local', conversationId: 'desktop-thread', messages: [{ privateState: 'PRIVATE_COMPOSER_STATE' }] } };
  h.desktop.receive({ ...broadcast, version: 1 });
  h.desktop.receive({ ...broadcast, params: { ...broadcast.params, hostId: 'other-host' } });
  h.desktop.receive({ ...broadcast, params: { hostId: 'local' } });
  assert.deepEqual(changed, []);
  h.desktop.receive(broadcast);
  assert.deepEqual(changed, ['desktop-thread']);
});

test('desktop cancellation reaches the web SSE stream and re-reads the shared queue without a writer', async t => {
  const h = await fixture(t), web = await h.workbench();
  assert.equal((await web.api()).status, 200);
  web.fake.queues.set('desktop-thread', [{ id: 'queued', clientUserMessageId: 'queue-client', input: [{ type: 'text', text: 'next' }] }]);
  assert.equal((await web.api('/queue')).value.data.length, 1);
  const response = await fetch(web.base + '/api/events', { signal: AbortSignal.timeout(3000) });
  const reader = response.body.getReader(), decoder = new TextDecoder();
  t.after(() => reader.cancel());
  web.fake.queues.set('desktop-thread', []);
  h.broadcast({ hostId: 'local', conversationId: 'desktop-thread', messages: [{ privateState: 'PRIVATE_COMPOSER_STATE' }] });
  let buffer = '', update;
  while (!update) {
    const { value, done } = await reader.read();
    assert.equal(done, false);
    buffer += decoder.decode(value, { stream: true });
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end); buffer = buffer.slice(end + 2);
      const data = frame.split('\n').find(line => line.startsWith('data: '));
      if (!data) continue;
      const event = JSON.parse(data.slice(6));
      if (event.method === 'thread/queue/changed') update = event;
    }
  }
  assert.deepEqual(update.params, { threadId: 'desktop-thread' });
  assert.deepEqual((await web.api('/queue')).value.data, []);
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start', 'thread/queue/delete'].includes(m.method)), false);
});

test('live owner restores the persisted running status; released ownership is not cached', async t => {
  const h = await fixture(t);
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  const current = await h.desktop.read('desktop-thread');
  assert.equal(current.status.type, 'active');
  assert.equal(current.turn.status, 'inProgress');
  h.setOwner(false);
  assert.equal(await h.desktop.read('desktop-thread'), null);
  assert.equal(h.desktop.get('desktop-thread'), undefined);
});

test('phone resumes a stopped desktop conversation through the owner, without acquiring a second writer', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.handlers.set('thread-follower-start-turn', (message, respond) => {
    assert.equal(message.version, 2);
    assert.equal(message.targetClientId, 'desktop-owner');
    assert.equal(message.params.turnStart.request.input[0].text, '继续');
    assert.equal(message.params.turnStart.request.clientUserMessageId, 'phone-message');
    assert.equal(message.params.turnStart.request.additionalContext, undefined);
    h.db.prepare('INSERT INTO thread_turns VALUES (?, ?, ?, NULL, 2)').run('desktop-thread', 'new-turn', 'inProgress');
    web.fake.threads.get('desktop-thread').turns.push(fixtureTurn('new-turn', [], 'interrupted'));
    respond({ result: { result: { turn: fixtureTurn('new-turn', [], 'inProgress') } } });
  });
  const sent = await web.api('/turns', { text: '继续', clientUserMessageId: 'phone-message' });
  assert.equal(sent.status, 200, JSON.stringify(sent.value));
  assert.equal(sent.value.turn.id, 'new-turn');
  const snapshot = await web.api();
  assert.equal(snapshot.value.thread.status.type, 'active');
  assert.equal(snapshot.value.turns.at(-1).status, 'inProgress');
  assert.equal(snapshot.value.liveUpdates, false); // Keep polling the shared history.
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start'].includes(m.method)), false);
});

test('phone steer and stop reach the desktop owner', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  h.handlers.set('thread-follower-steer-turn', (message, respond) => {
    assert.equal(message.params.clientUserMessageId, 'steer-message');
    assert.equal(message.params.restoreMessage.cwd, h.root);
    assert.deepEqual(message.params.restoreMessage.context.workspaceRoots, [h.root]);
    assert.equal(message.params.restoreMessage.text, '补充要求');
    assert.equal(message.params.restoreMessage.context.prompt, '补充要求');
    assert.deepEqual(message.params.restoreMessage.context.commentAttachments, []);
    respond({ result: { result: { turnId: 'old-turn' } } });
  });
  h.handlers.set('thread-follower-interrupt-turn', (message, respond) => {
    assert.equal(message.version, 4);
    assert.equal(message.params.mode, 'user-stop');
    assert.equal(message.params.expectedTurnId, undefined);
    h.db.prepare("UPDATE thread_turns SET status='interrupted'").run();
    respond({ result: { ok: true, interruptedTurnId: 'old-turn' } });
  });
  const steer = await web.api('/steer', { text: '补充要求', turnId: 'old-turn', clientUserMessageId: 'steer-message' });
  assert.equal(steer.status, 200, JSON.stringify(steer.value));
  const stop = await web.api('/stop', { turnId: 'old-turn' });
  assert.equal(stop.status, 200, JSON.stringify(stop.value));
  assert.deepEqual(stop.value.interruptedTurnIds, ['old-turn']);
  assert.equal((await web.api()).value.thread.status.type, 'idle');
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/steer', 'turn/interrupt'].includes(m.method)), false);
});

test('steering a desktop queued message supplies its recovery context and preserves every native attachment', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  const input = [
    { type: 'text', text: '核对图片和底部', text_elements: [] },
    { type: 'image', url: 'data:image/png;base64,aW1hZ2U=' },
    { type: 'localImage', path: join(h.root, '手机截图.png') },
    { type: 'skill', name: 'review', path: join(h.root, 'SKILL.md') },
  ];
  const queued = { id: 'with-images', clientUserMessageId: 'queued-images', input };
  web.fake.queues.set('desktop-thread', [queued]);
  h.handlers.set('thread-follower-steer-turn', (message, respond) => {
    const { restoreMessage, clientUserMessageId } = message.params;
    assert.equal(restoreMessage.cwd, h.root);
    assert.equal(restoreMessage.id, queued.clientUserMessageId);
    assert.equal(clientUserMessageId, queued.clientUserMessageId);
    assert.equal(restoreMessage.text, input[0].text);
    assert.deepEqual(restoreMessage.context.workspaceRoots, [h.root]);
    assert.deepEqual(restoreMessage.context.imageAttachments.map(item => item.src), [input[1].url, input[2].path]);
    assert.equal(restoreMessage.context.imageAttachments[1].localPath, input[2].path);
    assert.deepEqual(message.params.input, input);
    respond({ result: { result: { turnId: 'old-turn' } } });
  });
  const sent = await web.api('/queue/with-images/steer', { turnId: 'old-turn' });
  assert.equal(sent.status, 200, JSON.stringify(sent.value));
  assert.equal(sent.value.delivered, true);
  assert.deepEqual((await web.api('/queue')).value.data, []);
  assert.equal(h.messages.filter(message => message.method === 'thread-follower-steer-turn').length, 1);
  assert.equal(web.fake.calls('thread/queue/delete').length, 1);
  assert.equal(web.fake.messages.some(message => ['thread/resume', 'turn/start', 'turn/steer'].includes(message.method)), false);
});

test('precise interrupt keeps the expected turn and leaves other tasks alone', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  h.handlers.set('thread-follower-interrupt-turn', (message, respond) => {
    assert.equal(message.params.mode, 'descendant-cleanup');
    assert.equal(message.params.expectedTurnId, 'old-turn');
    respond({ result: { ok: true, interruptedTurnId: 'old-turn' } });
  });
  const stopped = await web.api('/interrupt', { turnId: 'old-turn' });
  assert.equal(stopped.status, 200, JSON.stringify(stopped.value));
  assert.equal(stopped.value.taskStop, undefined);
});

test('an uncertain desktop steer keeps the queued input intact and never retries delivery', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  const queued = { id: 'keep-me', clientUserMessageId: 'uncertain-steer',
    input: [{ type: 'text', text: '保留原图' }, { type: 'image', url: 'data:image/png;base64,aW1hZ2U=' }] };
  web.fake.queues.set('desktop-thread', [queued]);
  h.handlers.set('thread-follower-steer-turn', (_message, respond) => respond({ resultType: 'error', error: 'delivery outcome unknown' }));
  const sent = await web.api('/queue/keep-me/steer', { turnId: 'old-turn' });
  assert.equal(sent.value.error.uncertain, true);
  assert.deepEqual((await web.api('/queue')).value.data[0].input, queued.input);
  assert.equal(h.messages.filter(message => message.method === 'thread-follower-steer-turn').length, 1);
  assert.equal(web.fake.calls('thread/queue/delete').length, 0);
  assert.equal(web.fake.messages.some(message => ['thread/resume', 'turn/start', 'turn/steer'].includes(message.method)), false);
});

test('a stale steer rechecks the actual desktop turn before delivering once', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET turn_id='new-turn', status='inProgress'").run();
  h.handlers.set('thread-follower-steer-turn', (_message, respond) => respond({ result: { result: { turnId: 'new-turn' } } }));
  const sent = await web.api('/steer', { text: '补充', turnId: 'old-turn', clientUserMessageId: 'stale-message' });
  assert.equal(sent.status, 200, JSON.stringify(sent.value));
  assert.equal(sent.value.turnId, 'new-turn');
  assert.equal(sent.value.redirectedFromTurnId, 'old-turn');
  assert.equal(h.messages.filter(m => m.method === 'thread-follower-steer-turn').length, 1);
});

test('queue add uses the native shared queue without claiming desktop ownership', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.db.prepare("UPDATE thread_turns SET status='inProgress'").run();
  const queued = await web.api('/queue', { text: '下一步', clientUserMessageId: 'queued-message' });
  assert.equal(queued.status, 200, JSON.stringify(queued.value));
  assert.equal(queued.value.queuedSubmission.clientUserMessageId, 'queued-message');
  assert.equal(web.fake.messages.filter(m => m.method === 'thread/queue/add').length, 1);
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start'].includes(m.method)), false);
});

test('owner discovery timeout does not fall through to a second writer', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.handlers.set('thread-owner-discovery', () => {});
  const sent = await web.api('/turns', { text: '继续', clientUserMessageId: 'discovery-message' });
  assert.notEqual(sent.status, 200);
  assert.equal(h.messages.some(m => m.method === 'thread-follower-start-turn'), false);
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start'].includes(m.method)), false);
});

test('serialized owner delivery errors remain uncertain and are not replayed', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.handlers.set('thread-follower-start-turn', (_message, respond) => respond({ resultType: 'error', error: 'delivery outcome unknown' }));
  const sent = await web.api('/turns', { text: '继续', clientUserMessageId: 'owner-error-message' });
  assert.equal(sent.value.error.uncertain, true);
  assert.equal(h.messages.filter(m => m.method === 'thread-follower-start-turn').length, 1);
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start'].includes(m.method)), false);
});

test('lost desktop send receipt remains uncertain and is never replayed to the daemon', async t => {
  const h = await fixture(t), web = await h.workbench();
  h.handlers.set('thread-follower-start-turn', (_message, _respond, socket) => socket.destroy());
  const sent = await web.api('/turns', { text: '继续', clientUserMessageId: 'uncertain-message' });
  assert.equal(sent.value.error.uncertain, true);
  assert.equal(h.messages.filter(m => m.method === 'thread-follower-start-turn').length, 1);
  assert.equal(web.fake.messages.some(m => ['thread/resume', 'turn/start'].includes(m.method)), false);
});
