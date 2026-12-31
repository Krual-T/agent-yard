import { defer } from '../helpers/teardown.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer as createUnixServer } from 'node:net';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSupervisor, type SupervisorEvent } from '../../packages/host-server/src/infrastructure/supervisor.ts';
import { createAppTools } from '../../packages/host-server/src/tools/app-tools.ts';

function writeTestRelease(
  dir: string,
  opts: { version: string; bootId: string; failMode?: 'warmup-crash' | 'warmup-hang' | 'activate-crash' },
) {
  mkdirSync(join(dir, '.local'), { recursive: true });
  writeFileSync(join(dir, '.local/version.json'), JSON.stringify({ version: opts.version }));
  writeFileSync(join(dir, '.local/source-workspace.js'), '');
  writeFileSync(join(dir, '.local/source-workspace.css'), '');
  writeFileSync(
    join(dir, '.local/host-server.mjs'),
    `
import http from 'node:http';
const version = ${JSON.stringify(opts.version)};
const bootId = ${JSON.stringify(opts.bootId)};
const failMode = ${JSON.stringify(opts.failMode || '')};
if (process.argv.includes('--check')) {
  process.stdout.write(JSON.stringify({ ok: true, protocol: 'yard-graceful-v1', version }) + '\\n');
  process.exit(0);
}
let draining = false;
const server = http.createServer((req, res) => {
  if (draining) res.setHeader('Connection', 'close');
  res.writeHead(200, { 'Content-Type': 'application/json', 'X-Yard-Boot-ID': bootId });
  res.end(JSON.stringify({ status: 'ok', version, bootId, pid: process.pid }));
});
process.on('message', (msg, socket) => {
  if (msg?.type === 'conn' && socket) {
    socket.resume();
    server.emit('connection', socket);
  } else if (msg?.type === 'activate') {
    if (failMode === 'activate-crash') process.exit(42);
    process.send?.({ type: 'ready', version, bootId });
  } else if (msg?.type === 'quiesce') {
    draining = true;
    server.closeIdleConnections();
    process.send?.({ type: 'quiesced' });
  } else if (msg?.type === 'drain' || msg?.type === 'shutdown' || msg?.type === 'force-shutdown') {
    draining = true;
    server.closeIdleConnections();
    server.closeAllConnections();
    setTimeout(() => process.exit(0), 20);
  }
});
if (process.env.YARD_STANDBY === '1') {
  if (failMode === 'warmup-crash') process.exit(41);
  if (failMode === 'warmup-hang') { setInterval(() => {}, 1000); }
  else process.send?.({ type: 'warmed', version, bootId });
} else {
  process.send?.({ type: 'ready', version, bootId });
}
`,
  );
}

function httpGetJson(url: string): Promise<{ status: number; bootId: string | null; body: Record<string, unknown> }> {
  return new Promise((resolveReq, rejectReq) => {
    const req = http.get(url, { agent: false }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          resolveReq({ status: res.statusCode ?? 0, bootId: String(res.headers['x-yard-boot-id'] ?? ''), body: JSON.parse(data) });
        } catch (err) {
          rejectReq(err);
        }
      });
    });
    req.on('error', rejectReq);
  });
}

test('supervisor blue-green reload achieves 0 dropped requests, preserves Master PID, and orders quiesced < activate', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-bg-ok-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  const v1Dir = join(root, 'v1');
  const v2Dir = join(root, 'v2');
  writeTestRelease(v1Dir, { version: '0.59.2', bootId: 'boot-v1' });
  writeTestRelease(v2Dir, { version: '0.60.0', bootId: 'boot-v2' });

  const events: SupervisorEvent[] = [];
  const supervisor = await createSupervisor({
    port: 0,
    dataDir: join(root, 'data'),
    currentDir: v1Dir,
    workerReadyTimeoutMs: 5_000,
    drainTimeoutMs: 2_000,
    event: evt => events.push(evt),
  });
  defer(t, () => supervisor.close());

  const masterPid = supervisor.pid;
  const before = await httpGetJson(`${supervisor.url}/api/yard/health`);
  assert.equal(before.status, 200);
  assert.equal(before.bootId, 'boot-v1');

  // Fire continuous requests every 10ms across the entire blue-green reload window.
  let stopTraffic = false;
  const statuses: number[] = [];
  const trafficPromise = (async () => {
    const inflight: Array<Promise<void>> = [];
    while (!stopTraffic) {
      inflight.push(
        httpGetJson(`${supervisor.url}/api/yard/health`).then(res => {
          statuses.push(res.status);
        }),
      );
      await new Promise(resolveWait => setTimeout(resolveWait, 10));
    }
    await Promise.all(inflight);
  })();

  await new Promise(resolveWait => setTimeout(resolveWait, 40));
  const switched = await supervisor.reload({ targetDir: v2Dir, previousDir: v1Dir });
  await new Promise(resolveWait => setTimeout(resolveWait, 60));
  stopTraffic = true;
  await trafficPromise;

  assert.equal(switched.mode, 'blue-green');
  assert.equal(switched.bootId, 'boot-v2');
  assert.equal(supervisor.pid, masterPid);
  assert.ok(statuses.length >= 5, `expected concurrent traffic during switch, got ${statuses.length}`);
  assert.deepEqual(new Set(statuses), new Set([200]));

  const after = await httpGetJson(`${supervisor.url}/api/yard/health`);
  assert.equal(after.status, 200);
  assert.equal(after.bootId, 'boot-v2');

  const quiescedIdx = events.findIndex(e => e.type === 'quiesced');
  const activateIdx = events.findIndex(e => e.type === 'activate');
  assert.ok(quiescedIdx >= 0 && activateIdx > quiescedIdx, 'Blue quiesced must strictly precede Green activate');
});

test('supervisor retains blue on warmup crash/timeout and auto-recovers blue on activate crash', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-bg-fail-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  const v1Dir = join(root, 'v1');
  const badWarmupCrash = join(root, 'bad-warmup-crash');
  const badWarmupHang = join(root, 'bad-warmup-hang');
  const badActivateCrash = join(root, 'bad-activate-crash');
  writeTestRelease(v1Dir, { version: '0.59.2', bootId: 'boot-v1' });
  writeTestRelease(badWarmupCrash, { version: '0.60.0', bootId: 'boot-bad1', failMode: 'warmup-crash' });
  writeTestRelease(badWarmupHang, { version: '0.60.0', bootId: 'boot-bad2', failMode: 'warmup-hang' });
  writeTestRelease(badActivateCrash, { version: '0.60.0', bootId: 'boot-bad3', failMode: 'activate-crash' });

  const events: SupervisorEvent[] = [];
  const supervisor = await createSupervisor({
    port: 0,
    dataDir: join(root, 'data'),
    currentDir: v1Dir,
    workerReadyTimeoutMs: 400,
    drainTimeoutMs: 1_000,
    event: evt => events.push(evt),
  });
  defer(t, () => supervisor.close());

  // 1) Warmup crash keeps Blue untouched
  await assert.rejects(supervisor.reload({ targetDir: badWarmupCrash, previousDir: v1Dir }));
  assert.equal((await httpGetJson(`${supervisor.url}/api/yard/health`)).bootId, 'boot-v1');

  // 2) Warmup timeout keeps Blue untouched
  await assert.rejects(supervisor.reload({ targetDir: badWarmupHang, previousDir: v1Dir }));
  assert.equal((await httpGetJson(`${supervisor.url}/api/yard/health`)).bootId, 'boot-v1');

  // 3) Activate crash triggers automatic rollback recovery to v1
  await assert.rejects(supervisor.reload({ targetDir: badActivateCrash, previousDir: v1Dir }));
  const recovered = await httpGetJson(`${supervisor.url}/api/yard/health`);
  assert.equal(recovered.status, 200);
  assert.equal(recovered.bootId, 'boot-v1');
  assert.ok(events.some(e => e.type === 'rollback-recovered'));
});

test('app-tools Unix socket close preserves a newer socket inode bound by a replacement worker', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-inode-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  const sockPath = join(root, 'app-tools.sock');

  const oldTools = await createAppTools({
    socketPath: sockPath,
    tools: [],
    callTool: async () => ({ content: [] }),
  });

  // Simulate replacement worker atomically rebinding the same path to a new inode.
  rmSync(sockPath, { force: true });
  const newServer = createUnixServer(c => c.end());
  await new Promise<void>(resolveListen => newServer.listen(sockPath, resolveListen));
  defer(t, () => new Promise<void>(resolveClose => newServer.close(() => resolveClose())));

  // Closing oldTools must NOT delete the newer inode's socket file.
  await oldTools.close();
  assert.equal(existsSync(sockPath), true, 'old worker close must not unlink replacement socket inode');
});
