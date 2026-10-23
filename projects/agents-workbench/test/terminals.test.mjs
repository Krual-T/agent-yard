import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { get } from 'node:http';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { RpcError } from '../lib/codex.mjs';
import { TerminalManager } from '../lib/terminals.mjs';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, fixtureThread, NO_REPLY } from './fake-codex.mjs';

const encoded = value => Buffer.from(value).toString('base64');
const output = (processHandle, bytes) => ({ method: 'process/outputDelta',
  params: { processHandle, stream: 'stdout', deltaBase64: encoded(bytes), capReached: false } });
const exited = (processHandle, exitCode = 0) => ({ method: 'process/exited',
  params: { processHandle, exitCode, stdout: '', stderr: '', stdoutCapReached: false, stderrCapReached: false } });
const rawChunks = snapshot => Buffer.concat(snapshot.chunks.map(chunk => Buffer.from(chunk.dataBase64, 'base64')));

class Connection extends EventEmitter {
  connected = true;
  calls = [];
  handlers = new Map();
  request(method, params, options) {
    this.calls.push({ method, params, options });
    return Promise.resolve().then(() => this.handlers.get(method)?.(params) || {});
  }
  send(message) { this.emit('message', message); }
  disconnect() { this.connected = false; this.emit('status'); }
}

function manager(t, options) {
  const connection = new Connection();
  const events = [];
  const terminals = new TerminalManager(connection, { shell: '/bin/sh', onUpdate: value => events.push(value), ...options });
  t.after(() => terminals.dispose());
  return { connection, terminals, events,
    create: scope => terminals.create({ threadId: null, cwd: '/fixture', cols: 80, rows: 24, ...scope }),
    handle: () => connection.calls.find(call => call.method === 'process/spawn').params.processHandle };
}

test('registers before spawn, preserves raw early output, and does not overwrite an early exit', async t => {
  const h = manager(t);
  const bytes = Buffer.from([0, 0xff, 0xe4, 0xbd, 0xa0, 0x1b, 0x5b, 0x32, 0x4a]);
  h.connection.handlers.set('process/spawn', params => {
    h.connection.send(output(params.processHandle, bytes));
    h.connection.send(exited(params.processHandle, 17));
    return {};
  });
  const terminal = await h.create();
  assert.equal(terminal.status, 'exited');
  assert.equal(terminal.exitCode, 17);
  assert.equal(terminal.lastSeq, 1);
  assert.deepEqual(rawChunks(h.terminals.snapshot(terminal.id)), bytes);
  assert.equal(h.terminals.snapshot(terminal.id, 1).chunks.length, 0);
  const spawn = h.connection.calls[0];
  assert.deepEqual(spawn.params.command, ['/bin/sh', '-l']);
  assert.deepEqual(spawn.params.env, { TERM: 'xterm-256color', TERMINFO: null, TERMINFO_DIRS: null });
  assert.equal(spawn.params.tty, true);
  assert.equal(spawn.params.timeoutMs, null);
  assert.equal(spawn.params.outputBytesCap, null);
  assert.equal(spawn.options.mutating, true);
  assert.deepEqual(await h.terminals.close(terminal.id), { closed: true });
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 0);
});

test('cursor snapshots stay coherent while the bounded raw tail advances', async t => {
  const h = manager(t, { outputBytes: 8 });
  const terminal = await h.create();
  h.connection.send(output(h.handle(), Buffer.from([0, 1, 2, 3, 4, 5])));
  const first = h.terminals.snapshot(terminal.id);
  assert.deepEqual({ oldest: first.oldestSeq, last: first.lastSeq, truncated: first.truncated },
    { oldest: 1, last: 1, truncated: false });
  h.connection.send(output(h.handle(), Buffer.from([6, 7, 8, 9, 10, 11])));
  const second = h.terminals.snapshot(terminal.id, first.lastSeq);
  assert.equal(second.truncated, false, 'the consumed chunk may be discarded without losing an increment');
  assert.deepEqual(rawChunks(second), Buffer.from([6, 7, 8, 9, 10, 11]));
  assert.equal(second.lastSeq, 2);
  const fresh = h.terminals.snapshot(terminal.id, 0);
  assert.equal(fresh.truncated, true);
  assert.equal(fresh.oldestSeq, 2);
  assert.deepEqual(rawChunks(fresh), rawChunks(second));
  assert.deepEqual(rawChunks(first), Buffer.from([0, 1, 2, 3, 4, 5]), 'a prior snapshot is immutable');
  assert.deepEqual(h.terminals.snapshot(terminal.id, 2).chunks, []);
  assert.throws(() => h.terminals.snapshot(terminal.id, -1), { status: 400 });
});

test('splits an oversized native delta, ignores foreign handles, and coalesces output notifications', async t => {
  const h = manager(t, { outputBytes: 8 });
  const terminal = await h.create();
  const before = h.events.length;
  h.connection.send(output('another-client-process', 'foreign'));
  h.connection.send(exited('another-client-process', 9));
  assert.equal(h.events.length, before);
  h.connection.send(output(h.handle(), Buffer.from(Array.from({ length: 24 }, (_, i) => i))));
  h.connection.send(output(h.handle(), Buffer.from([24, 25, 26, 27])));
  assert.equal(h.events.length, before, 'output only schedules a bounded notification');
  h.connection.send(exited(h.handle(), 0));
  assert.equal(h.events.length, before + 1, 'exit flushes the latest cursor immediately');
  const snapshot = h.terminals.snapshot(terminal.id, 0);
  assert.equal(snapshot.lastSeq, 4);
  assert.equal(snapshot.truncated, true);
  assert.deepEqual(rawChunks(snapshot), Buffer.from([24, 25, 26, 27]));
  assert.deepEqual(h.events.at(-1), { id: terminal.id, threadId: null, cwd: '/fixture', lastSeq: 4, status: 'exited' });
  assert.equal(Object.hasOwn(h.events.at(-1), 'dataBase64'), false);
  await assert.rejects(h.terminals.write('another-client-process', 'x'), { status: 404, code: 'TERMINAL_NOT_FOUND' });
  await assert.rejects(h.terminals.resize('another-client-process', { cols: 1, rows: 1 }), { status: 404 });
  await assert.rejects(h.terminals.close('another-client-process'), { status: 404 });
  assert.equal(h.connection.calls.length, 1);
});

test('a close during pending spawn waits for registration and kills exactly once', async t => {
  const h = manager(t);
  const spawn = Promise.withResolvers();
  h.connection.handlers.set('process/spawn', () => spawn.promise);
  const created = h.create();
  const id = h.events[0].id;
  const closed = h.terminals.close(id);
  const repeated = h.terminals.close(id);
  await Promise.resolve();
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 0);
  spawn.resolve({});
  await created;
  assert.deepEqual(await closed, { closed: true });
  assert.deepEqual(await repeated, { closed: true });
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 1);
  assert.deepEqual(h.terminals.list({ cwd: '/fixture' }), []);
  assert.throws(() => h.terminals.snapshot(id), { status: 404 });
  assert.equal(h.events.at(-1).status, 'closed');
});

test('spawn rejection and uncertain close remain reviewable without automatic retry', async t => {
  const h = manager(t);
  h.connection.handlers.set('process/spawn', () => { throw new RpcError('spawn rejected', { code: -32601 }); });
  let id;
  await assert.rejects(h.create(), cause => { id = cause.terminalId; return cause.code === -32601; });
  assert.equal(h.terminals.snapshot(id).terminal.status, 'failed');
  assert.equal(h.terminals.snapshot(id).terminal.error, 'spawn rejected');
  await h.terminals.close(id);
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 0);
  h.connection.handlers.delete('process/spawn');
  const active = await h.create();
  h.connection.handlers.set('process/kill', () => { throw new RpcError('kill result unknown', { uncertain: true, status: 504 }); });
  await assert.rejects(h.terminals.close(active.id), { status: 504, uncertain: true, terminalId: active.id });
  assert.equal(h.terminals.snapshot(active.id).terminal.status, 'uncertain');
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 1);
  h.connection.handlers.delete('process/kill');
  await h.terminals.close(active.id);
  assert.equal(h.connection.calls.filter(call => call.method === 'process/kill').length, 2, 'only an explicit retry sends another kill');
});

test('native disconnect preserves the tail and never reuses its handles on reconnection', async t => {
  const h = manager(t);
  const terminal = await h.create();
  h.connection.send(output(h.handle(), 'preserved'));
  h.connection.disconnect();
  assert.equal(h.terminals.snapshot(terminal.id).terminal.status, 'disconnected');
  assert.equal(rawChunks(h.terminals.snapshot(terminal.id)).toString(), 'preserved');
  h.connection.connected = true;
  h.connection.emit('status');
  h.connection.send(output(h.handle(), 'foreign on replacement connection'));
  assert.equal(rawChunks(h.terminals.snapshot(terminal.id)).toString(), 'preserved');
  await assert.rejects(h.terminals.write(terminal.id, 'must not replay'), { status: 409 });
  await assert.rejects(h.terminals.resize(terminal.id, { cols: 100, rows: 40 }), { status: 409 });
  await h.terminals.close(terminal.id);
  assert.equal(h.connection.calls.length, 1, 'disconnect cleanup needs no kill on a new connection');
});

test('serializes input and resize together while other terminals remain independent', async t => {
  const h = manager(t);
  const first = await h.create();
  const second = await h.create();
  const blockedResize = Promise.withResolvers();
  const resizeStarted = Promise.withResolvers();
  h.connection.handlers.set('process/resizePty', params => {
    if (params.size.cols === 100) { resizeStarted.resolve(); return blockedResize.promise; }
    return {};
  });
  const resize = h.terminals.resize(first.id, { cols: 100, rows: 40 });
  await resizeStarted.promise;
  const input = h.terminals.write(first.id, 'first input');
  const lastResize = h.terminals.resize(first.id, { cols: 120, rows: 50 });
  await h.terminals.write(second.id, 'independent input');
  assert.deepEqual(h.connection.calls.slice(2).map(call => call.method), ['process/resizePty', 'process/writeStdin']);
  assert.equal(Buffer.from(h.connection.calls.at(-1).params.deltaBase64, 'base64').toString(), 'independent input');
  blockedResize.resolve({});
  await Promise.all([resize, input, lastResize]);
  assert.deepEqual(h.connection.calls.slice(2).map(call => call.method),
    ['process/resizePty', 'process/writeStdin', 'process/writeStdin', 'process/resizePty']);
  assert.equal(h.terminals.snapshot(first.id).terminal.cols, 120);
  assert.equal(h.terminals.snapshot(first.id).terminal.rows, 50);
});

test('closing blocks undispatched input and a rejected kill after spawn restores running', async t => {
  const h = manager(t);
  const started = Promise.withResolvers();
  const reply = Promise.withResolvers();
  h.connection.handlers.set('process/spawn', () => { started.resolve(); return reply.promise; });
  h.connection.handlers.set('process/kill', () => { throw new RpcError('kill rejected'); });
  const create = h.create();
  await started.promise;
  const id = h.events[0].id;
  const close = h.terminals.close(id);
  reply.resolve({});
  await create;
  await assert.rejects(close, { message: 'kill rejected' });
  assert.equal(h.terminals.snapshot(id).terminal.status, 'running');
  h.connection.handlers.delete('process/kill');
  const write = h.terminals.write(id, 'canceled before dispatch');
  const closed = h.terminals.close(id);
  await assert.rejects(write, { status: 409 });
  await closed;
  assert.equal(h.connection.calls.some(call => call.method === 'process/writeStdin'), false);
});

async function eventStream(base) {
  const events = [];
  const emitter = new EventEmitter();
  const request = get(base + '/api/events');
  const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
  let buffer = '';
  response.setEncoding('utf8');
  response.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = frame.split('\n').find(line => line.startsWith('data: '));
      if (data) { events.push(JSON.parse(data.slice(6))); emitter.emit('event'); }
    }
  });
  return { events, close() { response.destroy(); request.destroy(); },
    waitFor(predicate) {
      const found = events.find(predicate);
      if (found) return Promise.resolve(found);
      return new Promise((resolve, reject) => {
        const check = () => { const found = events.find(predicate); if (found) { cleanup(); resolve(found); } };
        const cleanup = () => { clearTimeout(timer); emitter.off('event', check); };
        const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for terminal event')); }, 3000);
        emitter.on('event', check);
      });
    } };
}

async function fixture(t, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-terminal-test-'));
  const workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  fake.handlers.set('process/spawn', (params, { send }) => { send(output(params.processHandle, 'early\r\n')); return {}; });
  fake.handlers.set('process/writeStdin', () => ({}));
  fake.handlers.set('process/resizePty', () => ({}));
  fake.handlers.set('process/kill', (params, { send }) => { send(exited(params.processHandle, 1)); return {}; });
  const app = await createWorkbench({ socketPath: fake.socketPath, dataDir: join(root, 'data'), workspace, reconnectDelay: 60000, ...options });
  const base = await app.listen(0);
  await app.connection.connect();
  const streams = [];
  t.after(async () => { streams.forEach(stream => stream.close()); await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  return { root, workspace, fake, app, base,
    async api(path, { method = 'GET', body, headers } = {}) {
      const response = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, value: await response.json() };
    },
    async events() { const stream = await eventStream(base); streams.push(stream); return stream; } };
}

test('HTTP lifecycle binds native cwd, isolates scopes, restores snapshots, and sends only update hints over SSE', async t => {
  const h = await fixture(t);
  const other = join(h.root, 'other');
  await mkdir(other);
  h.fake.threads.set('native-thread', fixtureThread('native-thread', h.workspace));
  const stream = await h.events();
  assert.equal((await h.api('/api/status')).value.terminalSupported, true);
  const created = await h.api('/api/terminals', { method: 'POST', body: { threadId: 'native-thread', cwd: other, cols: 80, rows: 24 } });
  assert.equal(created.status, 201);
  const terminal = created.value.terminal;
  assert.equal(terminal.cwd, h.workspace);
  assert.equal(terminal.threadId, 'native-thread');
  assert.equal(terminal.status, 'running');
  const spawn = h.fake.calls('process/spawn')[0];
  assert.equal(spawn.params.cwd, h.workspace);
  assert.equal((await h.api('/api/terminals?cwd=' + encodeURIComponent(h.workspace))).value.terminals.length, 0);
  assert.deepEqual((await h.api('/api/terminals?threadId=native-thread')).value.terminals.map(value => value.id), [terminal.id]);
  const restored = await h.api('/api/terminals/' + terminal.id);
  assert.equal(rawChunks(restored.value).toString(), 'early\r\n');
  const cursor = restored.value.lastSeq;
  h.fake.send(output('foreign-process', 'PRIVATE FOREIGN OUTPUT'));
  h.fake.send({ ...output('foreign-process', 'PRIVATE FOREIGN OUTPUT'), params: { ...output('foreign-process', 'PRIVATE FOREIGN OUTPUT').params, threadId: 'native-thread' } });
  h.fake.send(output(spawn.params.processHandle, Buffer.from([0xff, 0, 0x1b, 0x5b, 0x6d])));
  const hint = await stream.waitFor(event => event.method === 'workbench/terminal-updated' && event.params.lastSeq > cursor);
  assert.deepEqual(Object.keys(hint.params).sort(), ['cwd', 'id', 'lastSeq', 'status', 'threadId']);
  const increment = await h.api('/api/terminals/' + terminal.id + '?after=' + cursor);
  assert.deepEqual(rawChunks(increment.value), Buffer.from([0xff, 0, 0x1b, 0x5b, 0x6d]));
  assert.deepEqual((await h.api('/api/terminals/' + terminal.id + '?after=' + increment.value.lastSeq)).value.chunks, []);
  assert.equal((await h.api('/api/terminals/' + terminal.id + '/write', { method: 'POST', body: { data: '你好\r' } })).status, 200);
  assert.equal(Buffer.from(h.fake.calls('process/writeStdin')[0].params.deltaBase64, 'base64').toString(), '你好\r');
  assert.equal((await h.api('/api/terminals/' + terminal.id + '/resize', { method: 'POST', body: { cols: 132, rows: 37 } })).status, 200);
  assert.deepEqual(h.fake.calls('process/resizePty')[0].params.size, { cols: 132, rows: 37 });
  assert.equal((await h.api('/api/terminals/' + terminal.id)).value.terminal.cols, 132);
  assert.equal(stream.events.some(event => event.method.startsWith('process/') || JSON.stringify(event).includes('PRIVATE FOREIGN OUTPUT')), false);
  assert.equal(h.fake.calls('process/spawn').length, 1, 'listing/restoring never spawns another shell');
  assert.deepEqual((await h.api('/api/terminals/' + terminal.id, { method: 'DELETE' })).value, { closed: true });
  assert.equal((await h.api('/api/terminals/' + terminal.id)).value.error.code, 'TERMINAL_NOT_FOUND');
  assert.equal((await h.api('/api/terminals?threadId=native-thread')).value.terminals.length, 0);
});

test('draft carry binds only the same canonical cwd, is idempotent, and does not respawn', async t => {
  const h = await fixture(t);
  const alias = join(h.root, 'workspace-alias');
  const other = join(h.root, 'other');
  await symlink(h.workspace, alias, 'dir');
  await mkdir(other);
  h.fake.threads.set('same', fixtureThread('same', alias));
  h.fake.threads.set('another', fixtureThread('another', h.workspace));
  h.fake.threads.set('different', fixtureThread('different', other));
  const empty = await h.api('/api/terminals?threadId=same&cwd=' + encodeURIComponent(alias));
  assert.deepEqual(empty.value, { scope: { threadId: 'same', cwd: h.workspace }, terminals: [] },
    'even an empty thread list exposes the native canonical scope');
  const created = await h.api('/api/terminals', { method: 'POST', body: { cwd: alias, cols: 80, rows: 24 } });
  const id = created.value.terminal.id;
  const endpoint = '/api/terminals/' + id;
  const draftList = await h.api('/api/terminals?cwd=' + encodeURIComponent(alias));
  assert.deepEqual(draftList.value.scope, { threadId: null, cwd: h.workspace });
  assert.equal(draftList.value.terminals.length, 1);
  assert.equal((await h.api(endpoint, { method: 'PATCH', body: { threadId: 'different' } })).status, 409);
  assert.equal((await h.api(endpoint)).value.terminal.threadId, null);
  const bound = await h.api(endpoint, { method: 'PATCH', body: { threadId: 'same' } });
  assert.equal(bound.status, 200);
  assert.equal(bound.value.terminal.threadId, 'same');
  assert.equal((await h.api(endpoint, { method: 'PATCH', body: { threadId: 'same' } })).status, 200);
  assert.equal((await h.api(endpoint, { method: 'PATCH', body: { threadId: 'another' } })).status, 409);
  assert.equal((await h.api('/api/terminals?cwd=' + encodeURIComponent(alias))).value.terminals.length, 0);
  const threadList = await h.api('/api/terminals?threadId=same&cwd=' + encodeURIComponent(alias));
  assert.deepEqual(threadList.value.scope, { threadId: 'same', cwd: h.workspace });
  assert.deepEqual(threadList.value.terminals.map(terminal => terminal.id), [id]);
  assert.equal(h.fake.calls('process/spawn').length, 1);
  assert.equal(h.fake.calls('process/kill').length, 0);
});

test('HTTP rejects foreign handles and browser process configuration, and serves pinned terminal vendors', async t => {
  const h = await fixture(t);
  for (const body of [
    { cols: 0, rows: 24 }, { cols: 80.5, rows: 24 }, { cols: 80, rows: 65536 },
    { cols: 80, rows: 24, shell: '/bin/sh' }, { cols: 80, rows: 24, env: { PRIVATE: 'x' } },
  ]) assert.equal((await h.api('/api/terminals', { method: 'POST', body })).status, 400);
  assert.equal((await h.api('/api/terminals', { method: 'POST', body: { threadId: 'missing', cols: 80, rows: 24 } })).status, 404);
  assert.equal((await h.api('/api/terminals/foreign')).status, 404);
  assert.equal((await h.api('/api/terminals/foreign/write', { method: 'POST', body: { data: 'x' } })).status, 404);
  assert.equal((await h.api('/api/terminals/foreign/resize', { method: 'POST', body: { cols: 80, rows: 24 } })).status, 404);
  assert.equal((await h.api('/api/terminals/foreign', { method: 'DELETE' })).status, 404);
  assert.equal((await h.api('/api/terminals/foreign', { method: 'PATCH', body: { threadId: 'missing' } })).status, 404);
  assert.equal(h.fake.messages.some(message => message.method?.startsWith('process/')), false);
  assert.equal((await h.api('/api/terminals', { method: 'POST', headers: { Origin: 'https://foreign.invalid' }, body: { cols: 80, rows: 24 } })).status, 403);
  for (const [path, type] of [['xterm.mjs', 'text/javascript'], ['addon-fit.mjs', 'text/javascript'], ['xterm.css', 'text/css']]) {
    const response = await fetch(h.base + '/vendor/' + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type + '; charset=utf-8');
    assert.ok((await response.text()).length > 100);
  }
});

test('draft scopes accept only workspace, registered projects, and known historical cwd', async t => {
  const h = await fixture(t);
  const arbitrary = join(h.root, 'arbitrary');
  const project = join(h.root, 'project');
  const historical = join(h.root, 'historical');
  await Promise.all([arbitrary, project, historical].map(path => mkdir(path)));
  const create = cwd => h.api('/api/terminals', { method: 'POST', body: { cwd, cols: 80, rows: 24 } });
  assert.equal((await create(arbitrary)).status, 403);
  assert.equal((await h.api('/api/terminals?cwd=' + encodeURIComponent(arbitrary))).status, 403);
  assert.equal(h.fake.calls('process/spawn').length, 0);
  assert.equal((await create(h.workspace)).status, 201);
  assert.equal((await h.api('/api/projects', { method: 'POST', body: { path: project } })).status, 201);
  assert.equal((await create(project)).status, 201);
  h.fake.threads.set('history', fixtureThread('history', historical));
  assert.equal((await h.api('/api/threads')).status, 200);
  assert.equal((await create(historical)).status, 201);
  assert.equal(h.fake.calls('process/spawn').length, 3);
});

test('uncertain spawn remains listed and closeable; disconnect preserves HTTP output without replay', async t => {
  const h = await fixture(t, { rpcTimeout: 40 });
  h.fake.handlers.set('process/spawn', () => NO_REPLY);
  const result = await h.api('/api/terminals', { method: 'POST', body: { cols: 80, rows: 24 } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  const id = result.value.error.terminalId;
  assert.equal((await h.api('/api/terminals/' + id)).value.terminal.status, 'uncertain');
  assert.equal((await h.api('/api/terminals')).value.terminals[0].id, id);
  assert.equal(h.fake.calls('process/spawn').length, 1);
  assert.equal((await h.api('/api/terminals/' + id, { method: 'DELETE' })).status, 200);
  h.fake.handlers.set('process/spawn', (params, { send }) => { send(output(params.processHandle, 'last output')); return {}; });
  const active = (await h.api('/api/terminals', { method: 'POST', body: { cols: 80, rows: 24 } })).value.terminal;
  const stream = await h.events();
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/terminal-updated' && event.params.id === active.id && event.params.status === 'disconnected');
  assert.equal((await h.api('/api/terminals')).value.terminals[0].status, 'disconnected');
  assert.equal(rawChunks((await h.api('/api/terminals/' + active.id)).value).toString(), 'last output');
  assert.equal((await h.api('/api/terminals/' + active.id + '/write', { method: 'POST', body: { data: 'no replay' } })).status, 409);
  assert.equal((await h.api('/api/terminals/' + active.id, { method: 'DELETE' })).status, 200);
  assert.equal(h.fake.calls('process/spawn').length, 2);
  assert.equal(h.fake.calls('process/writeStdin').length, 0);
  assert.equal(h.fake.calls('process/kill').length, 1, 'disconnect cleanup never sends an old handle to another client');
});
