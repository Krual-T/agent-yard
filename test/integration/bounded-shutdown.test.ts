import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request, type RequestOptions } from 'node:http';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { AcpProcess } from '../../packages/host-server/src/features/acp/acp-process.ts';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createYardMcpHttpServer } from '../../packages/host-server/src/tools/yard-mcp-http.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';
import { defer } from '../helpers/teardown.ts';

function scratch(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'yard-stop-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  return root;
}

async function bounded(close: () => Promise<void>, ms = 2000) {
  const start = performance.now();
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([close(), new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error(`shutdown exceeded ${ms}ms`)), ms);
    })]);
    const elapsed = performance.now() - start;
    assert.ok(elapsed < ms, `shutdown took ${elapsed}ms`);
    return elapsed;
  } finally { clearTimeout(timer); }
}

test('ACP waits for SIGTERM grace, rejects pending RPCs and reaps a stubborn child', async t => {
  const root = scratch(t), closeTimeoutMs = 200;
  const worker = `
    const fs = require('node:fs');
    process.on('SIGTERM', () => fs.writeFileSync('term', 'received'));
    process.stdin.on('end', () => fs.writeFileSync('eof', 'received'));
    setInterval(() => {}, 1000);
    require('node:readline').createInterface({ input: process.stdin }).on('line', line => {
      const { id, method } = JSON.parse(line);
      if (method === 'initialize') console.log(JSON.stringify({ jsonrpc: '2.0', id,
        result: { protocolVersion: 1, agentInfo: { name: String(process.pid) } } }));
    });`;
  const acp = new AcpProcess({ bin: process.execPath, cwd: root, args: ['-e', worker], closeTimeoutMs });
  let exit: [number | null, NodeJS.Signals | null] | undefined;
  acp.once('exit', (code, signal) => { exit = [code, signal]; });
  const pid = Number((await acp.ensureStarted()).agentInfo?.name);
  assert.ok(Number.isSafeInteger(pid) && pid > 1);
  defer(t, async () => {
    if (!exit) {
      const stopped = once(acp, 'exit', { signal: AbortSignal.timeout(1000) });
      process.kill(pid, 'SIGKILL');
      await stopped;
    }
  });
  assert.equal(acp.isRunning, true);
  const pending = acp.request('session/prompt').then(() => null, (error: unknown) => error);
  const elapsed = await bounded(() => acp.close(), closeTimeoutMs + 500);
  assert.deepEqual(exit, [null, 'SIGKILL']);
  assert.ok(elapsed >= closeTimeoutMs - 5);
  assert.equal(acp.isRunning, false);
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
  for (const file of ['term', 'eof']) assert.equal(readFileSync(join(root, file), 'utf8'), 'received');
  const reason = await pending;
  assert.ok(reason instanceof Error);
  assert.equal(reason.message, 'ACP service closed.');
  await bounded(() => acp.close(), 500);
});

// 100 Continue proves the request reached the listener. Withhold the rest of
// the body: closing idle sockets alone must not pass this test.
async function hold(t: TestContext, options: RequestOptions) {
  const req = request({ host: '127.0.0.1', ...options, method: 'POST', headers: {
    Connection: 'keep-alive', Expect: '100-continue', 'Content-Length': 100, 'Content-Type': 'application/json',
  } });
  defer(t, () => { req.destroy(); });
  req.on('error', () => {}); // Server-side reset is expected during shutdown.
  let answered = false;
  req.on('response', () => { answered = true; });
  const ready = once(req, 'continue', { signal: AbortSignal.timeout(3000) });
  req.write('{');
  await ready;
  assert.ok(req.socket && !req.socket.destroyed && !answered);
  return () => assert.ok(!answered && !req.destroyed, 'expected a live HTTP upload');
}

async function released(port: number) {
  const probe = createServer();
  probe.listen(port, '127.0.0.1');
  await once(probe, 'listening');
  await new Promise<void>(done => probe.close(() => done()));
}

test('Yard shutdown terminates a live ACP event stream and flushes both Unix sockets', async t => {
  const root = scratch(t), dataDir = join(root, 'data');
  const fake = await createFakeCodex(root);
  defer(t, () => fake.close());
  const app = await createYardServer({ ...await yardFixture(root), port: 0, workspace: root, dataDir,
    codexHome: join(root, 'codex'), geminiDir: join(root, 'gemini'), socketPath: fake.socketPath,
    sourceWorkspace: true, feishu: false, acpAutoSync: false, codexAppMcp: false, yardMcp: true });
  defer(t, async () => { await bounded(() => app.close()); });
  const sockets = ['yard-mcp.sock', 'app-tools.sock'].map(file => join(dataDir, file));
  for (const path of sockets) assert.ok(existsSync(path), path);
  const controller = new AbortController();
  defer(t, () => controller.abort());
  const stream = await fetch(app.url + '/api/acp/sessions/S1/events?snapshot=none', {
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
  });
  assert.equal(stream.status, 200);
  assert.match(stream.headers.get('content-type') ?? '', /^text\/event-stream/);
  const reader = stream.body!.getReader();
  assert.equal((await reader.read()).done, false);
  let ended = false;
  const finish = () => { ended = true; };
  const closed = reader.closed.then(finish, finish);
  await (await fetch(app.url + '/')).arrayBuffer();
  assert.equal(ended, false);
  await bounded(async () => { await app.close(); await closed; });
  for (const path of sockets) assert.ok(!existsSync(path), path);
  await released(Number(new URL(app.url).port));
});

test('MCP closes public and local HTTP listeners with active keep-alive uploads', async t => {
  const root = scratch(t);
  const mcp = await createYardMcpHttpServer({ port: 0, localPort: 0,
    statePath: join(root, 'oauth.json'), socketPath: join(root, 'yard-mcp.sock') });
  let closing: Promise<void> | undefined;
  const close = () => closing ??= mcp.close();
  defer(t, async () => { await bounded(close); });
  assert.ok(mcp.localPort && mcp.localPath);
  const publicReq = await hold(t, { port: mcp.port, path: '/oauth/register' });
  const localReq = await hold(t, { port: mcp.localPort, path: mcp.localPath });
  for (const port of [mcp.port, mcp.localPort]) {
    const health = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(health.status, 200);
    await health.arrayBuffer();
  }
  publicReq();
  localReq();
  await bounded(close);
  await released(mcp.port);
  await released(mcp.localPort);
});

test('fake Codex closes active HTTP on its Unix listener', async t => {
  const fake = await createFakeCodex(scratch(t));
  let closing: Promise<void> | undefined;
  const close = () => closing ??= fake.close();
  defer(t, async () => { await bounded(close); });
  await hold(t, { socketPath: fake.socketPath });
  await bounded(close);
  assert.ok(!existsSync(fake.socketPath));
});
