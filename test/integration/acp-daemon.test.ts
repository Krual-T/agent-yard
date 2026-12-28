import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import type { AcpSessionStateSnapshot } from '@agent-yard/agent-core';
import { startAcpDaemon, type AcpDaemonOptions } from '../../packages/host-server/src/features/acp/acp-daemon.ts';
import { ACP_DAEMON_PROTOCOL_VERSION, type AcpRuntimeChangeEvent, type AcpRuntimeRawEvent,
  type AcpRuntimeStreamPayload } from '../../packages/host-server/src/features/acp/acp-runtime-types.ts';
import type { AcpStreamPayload } from '../../packages/host-server/src/features/acp/acp-service.ts';
import type { AutomationRun } from '../../packages/host-server/src/features/automations/automations.ts';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';

const harnessId = 'antigravity', sessionId = 'S1', sessionPath = '/sessions/S1';
const timeout = { timeout: 25000 };
type Yard = Awaited<ReturnType<typeof createYardServer>>;

// The CLI waits on explicit gates so requests cannot race ahead of Yard A.close().
const cli = String.raw`
const fs = require('node:fs');
const [root, scenario] = process.argv.slice(1);
const sessionId = 'S1';
const lines = require('node:readline').createInterface({ input: process.stdin });
lines.on('close', () => process.exit(0));
const log = data => fs.appendFileSync(root + '/wire', JSON.stringify({ pid: process.pid, ...data }) + '\n');
const send = data => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...data }) + '\n');
const update = update => send({ method: 'session/update', params: { sessionId, update } });
const chunk = n => {
  const text = '[' + process.pid + ':' + n + ']';
  update({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } });
  log({ chunk: n });
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function gate(name) { while (!fs.existsSync(root + '/' + name)) await wait(10); }
let turns = 0, promptId;
const replies = new Set();
function finish() {
  send({ id: promptId, result: { stopReason: 'end_turn' } });
  log({ finished: turns });
}
lines.on('line', async line => {
  const { id, method, params, result } = JSON.parse(line);
  if (!method) {
    log({ id, result });
    replies.add(id);
    if (replies.has(10) && (scenario === 'auto' || replies.has(11))) finish();
    return;
  }
  const reply = result => send({ id, result });
  if (method === 'initialize') return reply({ protocolVersion: 1, agentCapabilities: { loadSession: true }, authMethods: [] });
  if (method === 'session/new') return reply({ sessionId });
  if (method === 'session/load') log({ load: params.sessionId });
  if (method === 'session/list') return reply({ sessions: [] });
  if (method !== 'session/prompt') { if (id != null) reply({}); return; }
  log({ prompt: params.prompt.map(p => p.text).join('') });
  promptId = id;
  if (++turns > 1) { chunk(2); return finish(); }
  chunk(0);
  await gate('offline');
  if (scenario === 'stream') {
    for (let i = 1; i <= 6; i++) { await wait(50); chunk(i); }
    await gate('resume');
    await wait(50); chunk(7);
  } else if (scenario === 'auto' || scenario === 'ask') {
    send({ id: 10, method: 'session/request_permission', params: { sessionId,
      toolCall: { toolCallId: 'read', title: 'Read', kind: 'read' },
      options: [{ optionId: 'allow_once', name: 'Allow', kind: 'allow_once' }] } });
    if (scenario === 'ask') send({ id: 11, method: 'elicitation/create', params: {
      sessionId, toolCallId: 'form', mode: 'form', requestedSchema: { type: 'object', properties: {
        q1: { type: 'string', title: 'Layout?', oneOf: [{ const: 'a', title: 'Wide' }, { const: 'b', title: 'Compact' }] }
      } }
    } });
    return;
  } else if (scenario === 'legacy') {
    update({ sessionUpdate: 'tool_call', toolCallId: 'old', name: 'ask_question', title: 'Run ask_question',
      status: 'pending', rawInput: { questions: [{ question: 'Color?', options: ['Blue', 'Red'] }] } });
  } else chunk(1);
  finish();
});`;

async function until(label: string, ready: () => boolean | Promise<boolean>) {
  const end = Date.now() + 7000;
  while (!await ready()) {
    if (Date.now() > end) assert.fail(`Timed out: ${label}`);
    await delay(20);
  }
}

async function api<T = { session: AcpSessionStateSnapshot }>(yard: Yard, path: string, body?: object): Promise<T> {
  const response = await fetch(`${yard.url}/api/acp${path}`, {
    headers: { Origin: yard.url, 'Content-Type': 'application/json' },
    method: body ? 'POST' : 'GET', body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  assert.equal(response.status, 200, `${path}: ${text}`);
  return JSON.parse(text);
}
const session = async (yard: Yard) => (await api(yard, sessionPath)).session;
const load = async (yard: Yard, refresh = false) => (await api(yard, sessionPath + '/load', { refresh })).session;
const status = async (yard: Yard) => (await api<{ acpDaemon: { connected: boolean; mode: string; startedAt?: string } }>(yard, '/status')).acpDaemon;

// Read the public daemon protocol independently of Yard's parsed transcript.
async function probe(path: string, afterChangeSeq?: number, afterSeq?: number) {
  const socket = createConnection(path);
  const lines = createInterface({ input: socket })[Symbol.asyncIterator]();
  const events: AcpRuntimeRawEvent[] = [];
  const timer = setTimeout(() => socket.destroy(), 5000);
  async function rpc(id: number, method: string, params: object) {
    socket.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    for (;;) {
      const frame = await next();
      if (frame.id === id) {
        assert.equal(frame.error, undefined, JSON.stringify(frame.error));
        return frame.result;
      }
    }
  }
  async function next() {
    const line = await lines.next();
    assert.ok(!line.done, 'daemon closed before replay completed');
    const frame = JSON.parse(line.value);
    if (frame.method === 'acp/stream') {
      const payload: AcpRuntimeStreamPayload = frame.params;
      if (payload.type === 'event') events.push(payload.event);
      if (payload.type === 'snapshot') events.push(...payload.session.rawEvents);
    }
    return frame;
  }
  try {
    await once(socket, 'connect');
    const hello = await rpc(1, 'daemon/hello', { clientVersion: ACP_DAEMON_PROTOCOL_VERSION, afterChangeSeq });
    if (afterSeq !== undefined) {
      const ack = await rpc(2, 'session/subscribe', { harnessId, sessionId, afterSeq });
      assert.equal(ack.subscribed, true);
      while ((events.at(-1)?.seq ?? afterSeq) < ack.eventSeq) await next();
      await rpc(3, 'session/unsubscribe', { harnessId, sessionId });
    }
    return { events, changes: hello.missedChanges as AcpRuntimeChangeEvent[], truncated: hello.truncated };
  } finally { clearTimeout(timer); socket.destroy(); }
}

interface Wire { pid: number; prompt?: string; load?: string; chunk?: number; finished?: number; id?: number; result?: unknown }
async function fixture(t: TestContext, scenario: string) {
  const root = mkdtempSync(join(tmpdir(), 'yard-acp-'));
  const fakeCodex = await createFakeCodex(root);
  const socketPath = join(root, 'acp-daemon.sock');
  const harnesses = [{ id: harnessId, label: 'Fixture', bin: process.execPath, args: ['-e', cli, root, scenario] }];
  const options: AcpDaemonOptions = { socketPath, dataDir: root, defaultCwd: root, harnesses, instanceLock: false };
  const servers: Yard[] = [];
  const streams: AbortController[] = [];
  let daemon: Awaited<ReturnType<typeof startAcpDaemon>> | undefined;
  let child: ReturnType<typeof spawn> | undefined;
  async function kill() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill('SIGKILL');
      await exited;
    }
  }
  t.after(async () => {
    for (const stream of streams) stream.abort();
    try { for (const yard of servers) await yard.close(); }
    finally {
      await kill();
      await daemon?.close();
      await fakeCodex.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
  const renderer = await yardFixture(root);
  writeFileSync(join(root, 'acp-harnesses.json'), JSON.stringify(harnesses));
  if (scenario === 'crash') {
    const entry = new URL('../../packages/host-server/src/features/acp/acp-daemon.ts', import.meta.url);
    child = spawn(process.execPath, ['--input-type=module', '-e', `
      import { startAcpDaemon } from '${entry.href}';
      const daemon = await startAcpDaemon(JSON.parse(process.argv[1]));
      process.send(daemon.info());`, JSON.stringify(options)], { cwd: root, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    await once(child, 'message', { signal: AbortSignal.timeout(5000) });
  } else daemon = await startAcpDaemon(options);
  async function start() {
    const yard = await createYardServer({ ...renderer, acpSocketPath: socketPath, port: 0, workspace: root,
      dataDir: root, codexHome: join(root, 'codex'), socketPath: fakeCodex.socketPath, geminiDir: join(root, 'gemini'),
      feishu: false, yardMcp: false, codexAppMcp: false, acpAutoSync: false });
    servers.push(yard);
    await until('remote Yard connected', async () => (await status(yard)).connected);
    assert.equal((await status(yard)).mode, 'remote');
    return yard;
  }
  async function subscribe(yard: Yard) {
    const controller = new AbortController();
    streams.push(controller);
    const res = await fetch(yard.url + '/api/acp' + sessionPath + '/events', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
    assert.equal(res.status, 200);
    assert.ok(res.body);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    async function next(): Promise<AcpStreamPayload> {
      for (;;) {
        const end = buffer.indexOf('\n\n');
        if (end >= 0) {
          const frame = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          if (frame.startsWith('data: ')) return JSON.parse(frame.slice(6));
          continue;
        }
        const { done, value } = await reader.read();
        assert.ok(!done, 'SSE ended before turn completion');
        buffer += value;
      }
    }
    return { next, abort: () => controller.abort() };
  }
  const wire = (): Wire[] => {
    const path = join(root, 'wire');
    return existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
  };
  const gate = (name: string) => writeFileSync(join(root, name), '');
  const a = await start();
  if (scenario !== 'automation') {
    const { session: created } = await api(a, '/sessions', { cwd: root, prompt: 'first', permissionPolicy: scenario === 'auto' ? 'full-access' : 'ask' });
    assert.equal(created.sessionId, sessionId);
    await until('first chunk', () => wire().some(m => m.chunk === 0));
  }
  async function offline() { await a.close(); gate('offline'); }
  return { a, start, subscribe, wire, gate, offline, socketPath, info: () => daemon!.info(),
    async restart() { await kill(); daemon = await startAcpDaemon(options); } };
}

async function completed(yard: Yard) {
  await until('turn stopped', async () => !(await session(yard)).running);
  const state = await session(yard);
  assert.equal(state.events.at(-1)?.kind, 'turn_complete');
  assert.equal(state.events.some(e => e.kind === 'error'), false);
  return state;
}

test('F1: Yard restart preserves the CLI and replays the entire stream exactly once', timeout, async t => {
  const h = await fixture(t, 'stream');
  await until('A sees chunk zero', async () => (await session(h.a)).events.some(e => e.kind === 'agent_message_chunk'));
  const stream = await h.subscribe(h.a);
  const initial = await stream.next();
  assert.ok(initial.type === 'snapshot');
  const pid = h.wire().find(m => m.chunk === 0)!.pid;
  const before = (await probe(h.socketPath, undefined, 0)).events;
  const cursor = before.at(-1)!.seq;
  assert.equal(initial.eventSeq, cursor);
  assert.deepEqual(before.map(e => e.seq), Array.from({ length: cursor }, (_, i) => i + 1));
  stream.abort();
  await h.offline();
  await delay(300);
  assert.ok(h.wire().some(m => m.chunk === 1));
  const b = await h.start();
  await until('offline stream emitted', () => h.wire().some(m => m.chunk === 6));
  assert.equal((await load(b)).running, true);
  const live = await h.subscribe(b);
  const snapshot = await live.next();
  assert.ok(snapshot.type === 'snapshot');
  const replay = (await probe(h.socketPath, undefined, cursor)).events;
  const raw = replay[0]?.seq === 1 ? replay : [...before, ...replay];
  assert.deepEqual(raw.map(e => e.seq), Array.from({ length: raw.length }, (_, i) => i + 1));
  const expected = Array.from({ length: 8 }, (_, i) => `[${pid}:${i}]`);
  assert.deepEqual(raw.flatMap(e => e.kind === 'session_update' && e.update.sessionUpdate === 'agent_message_chunk'
    ? [(e.update.content as { text: string }).text] : []), expected.slice(0, 7));
  assert.equal(snapshot.eventSeq, raw.at(-1)!.seq);
  const chunks = snapshot.session.events.flatMap(e => e.kind === 'agent_message_chunk' ? [e.text] : []);
  assert.deepEqual(chunks, expected.slice(0, 7));
  h.gate('resume');
  let seq = raw.at(-1)!.seq;
  for (;;) {
    const frame = await live.next();
    if (frame.type === 'meta') continue;
    assert.ok(frame.type === 'event');
    assert.equal(frame.seq, ++seq);
    if (frame.event.kind === 'agent_message_chunk') chunks.push(frame.event.text);
    if (frame.event.kind === 'turn_complete') break;
  }
  assert.deepEqual(chunks, expected);
  const final = await completed(b);
  assert.deepEqual(final.events.flatMap(e => e.kind === 'agent_message_chunk' ? [e.text] : []), expected);
  assert.deepEqual(h.wire().filter(m => m.chunk !== undefined).map(m => m.pid), expected.map(() => pid));
  assert.equal(final.events.filter(e => e.kind === 'turn_complete').length, 1);
});

const selected = { outcome: { outcome: 'selected', optionId: 'allow_once' } };
test('F2: full access resolves without any Yard connection and remains visible', timeout, async t => {
  const h = await fixture(t, 'auto');
  await h.offline();
  await until('offline auto approval and completion', () => h.wire().some(m => m.finished === 1) && h.info().activeTurns === 0);
  assert.deepEqual(h.wire().filter(m => m.id === 10).map(m => m.result), [selected]);
  const b = await h.start();
  const state = await load(b);
  assert.equal(state.running, false);
  assert.deepEqual(state.pendingPermissions, []);
  assert.ok(state.events.some(e => e.kind === 'permission_request' && e.autoApproved && e.resolvedOptionId === 'allow_once'));
  await completed(b);
});

test('F3: offline permission and form survive as distinct changes and resolve the original RPCs', timeout, async t => {
  const h = await fixture(t, 'ask');
  const cursor = h.info().changeSeq;
  await h.offline();
  await until('both pending changes', async () => {
    const { changes } = await probe(h.socketPath, cursor);
    return ['permission_request', 'elicitation_request'].every(kind => changes.some(c => c.kind === kind));
  });
  const b = await h.start();
  const state = await load(b);
  assert.equal(state.running, true);
  assert.equal(state.pendingPermissions.length, 1);
  const requestId = state.pendingPermissions[0]!.requestId;
  assert.equal(state.pendingQuestion?.toolCallId, 'form');
  const { changes, truncated } = await probe(h.socketPath, cursor);
  assert.equal(truncated, false);
  assert.ok(changes.every((c, i) => c.changeSeq > (changes[i - 1]?.changeSeq ?? cursor)));
  const pending = changes.filter(c => c.sessionId === sessionId && c.harnessId === harnessId);
  assert.deepEqual(pending.flatMap(c => c.kind === 'permission_request' ? [c.requestId] : []), [requestId]);
  assert.equal(pending.filter(c => c.kind === 'elicitation_request').length, 1);
  assert.deepEqual(h.wire().filter(m => m.id !== undefined), []);
  await h.subscribe(b);
  assert.deepEqual(await api<unknown>(b, sessionPath + '/permission', { requestId, optionId: 'allow_once' }), { resolved: true });
  await api(b, sessionPath + '/question', { toolCallId: 'form', answers: { q1: ['b'] } });
  const final = await completed(b);
  assert.deepEqual(final.pendingPermissions, []);
  assert.ok(!final.pendingQuestion);
  assert.deepEqual(h.wire().filter(m => m.id === 10).map(m => m.result), [selected]);
  assert.deepEqual(h.wire().filter(m => m.id === 11).map(m => m.result), [{ action: 'accept', content: { q1: 'b' } }]);
});

for (const legacy of [false, true]) {
  test(`F4: offline completion ${legacy ? 'holds Q1 behind unfinished ask_question' : 'drains Q1 exactly once'}`, timeout, async t => {
    const h = await fixture(t, legacy ? 'legacy' : 'queue');
    const delivery = await api<{ delivery: string }>(h.a, sessionPath + '/prompt', { text: 'Q1', mode: 'queue' });
    assert.equal(delivery.delivery, 'queued');
    assert.deepEqual(h.wire().filter(m => m.prompt).map(m => m.prompt), ['first']);
    await h.offline();
    await until('offline turn settled', () => h.wire().some(m => m.finished === (legacy ? 1 : 2)) && h.info().activeTurns === 0);
    const prompts = () => h.wire().flatMap(m => m.prompt ? [m.prompt] : []);
    const expected = legacy ? ['first'] : ['first', 'Q1'];
    assert.deepEqual(prompts(), expected);
    const state = await load(await h.start());
    assert.deepEqual(state.queuedPrompts?.map(q => q.text) ?? [], legacy ? ['Q1'] : []);
    if (legacy) assert.equal(state.pendingQuestion?.toolCallId, 'old');
    assert.deepEqual(prompts(), expected);
  });
}

test('F5: refresh never reloads a live worker; reconcile follows the same automation run to completion', timeout, async t => {
  const h = await fixture(t, 'automation');
  const { item } = await h.a.automations.fetch('automation-create', { params: {
    name: 'ACP restart', prompt: 'first', harness: harnessId, kind: 'cron', status: 'PAUSED',
    rrule: 'FREQ=DAILY;BYHOUR=23;BYMINUTE=30;BYSECOND=0', timeZone: 'UTC',
  } }) as { item: { id: string } };
  const { run } = await h.a.automations.fetch('automation-run-now', { id: item.id }) as { run: AutomationRun };
  const history = async (yard: Yard) => (await yard.automations.fetch('automation-runs', {}) as { items: AutomationRun[] }).items.find(r => r.id === run.id);
  await until('original automation running', async () => (await history(h.a))?.status === 'running' && h.wire().some(m => m.chunk === 0));
  assert.equal((await history(h.a))?.threadId, sessionId);
  await h.a.close();
  const b = await h.start();
  await b.automations.tick();
  assert.equal((await load(b, true)).running, true);
  assert.equal(b.automations.status().inFlight, 1);
  assert.deepEqual(h.wire().filter(m => m.load), []);
  h.gate('offline');
  // Reading automation-runs itself projects snapshots. Wait for passive settlement first.
  await until('resubscribed run settled before next scheduler tick', () => b.automations.status().inFlight === 0);
  const final = await history(b);
  assert.equal(final?.threadId, sessionId);
  assert.equal(final?.status, 'completed');
  assert.deepEqual(h.wire().filter(m => m.load), []);
  assert.equal(h.wire().filter(m => m.prompt).length, 1);
});

test('F6: SIGKILL and a fresh daemon stop the orphaned Yard projection with an error', timeout, async t => {
  const h = await fixture(t, 'crash');
  await h.subscribe(h.a);
  const before = (await status(h.a)).startedAt;
  assert.ok(before);
  assert.equal((await session(h.a)).running, true);
  await h.restart();
  const after = h.info().startedAt;
  assert.notEqual(after, before);
  assert.equal(h.info().activeTurns, 0);
  await until('Yard connected to replacement', async () => {
    const state = await status(h.a);
    return state.connected && state.startedAt === after;
  });
  await until('orphan marked failed', async () => {
    const state = await session(h.a);
    return state.running === false && state.events.some(e => e.kind === 'error' && e.message === 'ACP daemon restarted');
  });
});
