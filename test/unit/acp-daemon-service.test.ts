import { defer } from '../helpers/teardown.ts';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { sendSocketRpc } from '../../packages/host-server/src/tools/yard-mcp-stdio.ts';

function temp(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'yard-unit-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  return root;
}

for (const fault of ['ENOENT', 'ECONNREFUSED', 'disconnect']) {
  test(`F7: MCP ${fault} ${fault === 'disconnect' ? 'after write is terminal' : 'before connect recovers'}`, { timeout: 6000 }, async t => {
    const path = join(temp(t), 'yard-mcp.sock');
    // On Unix a non-listening filesystem node refuses connect rather than returning ENOENT.
    if (fault === 'ECONNREFUSED') writeFileSync(path, '');
    const requests: unknown[] = [];
    const clients = new Set<Socket>();
    const server = createServer(socket => {
      clients.add(socket);
      socket.on('close', () => clients.delete(socket));
      createInterface({ input: socket }).on('line', line => {
        const { id, method, params } = JSON.parse(line);
        requests.push({ method, params });
        if (fault === 'disconnect') socket.destroy();
        else socket.end(JSON.stringify({ jsonrpc: '2.0', id, result: { accepted: true } }) + '\n');
      });
    });
    defer(t, async () => {
      for (const socket of clients) socket.destroy();
      if (server.listening) await new Promise<void>(done => server.close(() => done()));
    });
    const listen = async () => {
      rmSync(path, { force: true });
      server.listen(path);
      await once(server, 'listening');
    };
    const method = 'tools/call', params = { name: 'yard_send_message', arguments: { text: 'once' } };
    const call = () => sendSocketRpc(path, method, params, { timeoutMs: 3000, retryWindowMs: 1500 });
    if (fault === 'disconnect') {
      await listen();
      await assert.rejects(call());
    } else {
      const started = performance.now();
      const [result, ready] = await Promise.allSettled([call(), delay(150).then(listen)]);
      if (ready.status === 'rejected') throw ready.reason;
      if (result.status === 'rejected') throw result.reason;
      assert.ok(performance.now() - started >= 250, '100ms then 200ms backoff, not a busy loop');
      assert.deepEqual(result.value, { accepted: true });
    }
    assert.deepEqual(requests, [{ method, params }]);
  });
}

// service.ts reads relative configuration at module evaluation. Import from an empty cwd.
async function service(t: TestContext) {
  const previous = process.cwd();
  process.chdir(temp(t));
  try { return await import('../../scripts/service.ts'); }
  finally { process.chdir(previous); }
}

test('F8: independent systemd units share only the socket and soft startup dependencies', async t => {
  const { definition, acpDaemonDefinition } = await service(t);
  const socketPath = '/fixture/data/custom.sock';
  const yard = definition({ acpSocketPath: socketPath });
  const daemon = acpDaemonDefinition({ currentDir: '/fixture/current', sourceDir: '/fixture/source',
    dataDir: '/fixture/data', socketPath, nodeExecutable: '/fixture/node', path: '/fixture/bin' });
  for (const unit of [yard, daemon]) {
    assert.ok(unit.startsWith('# Managed by Agent Yard\n'));
    assert.doesNotMatch(unit, /^\s*(PartOf|BindsTo)\s*=/m);
    assert.ok(unit.split('[Service]')[1]?.split('[Install]')[0]?.split('\n').includes(`Environment="AGENTS_ACP_SOCKET=${socketPath}"`));
  }
  const unit = yard.split('[Service]')[0]!;
  assert.match(unit, /^Wants=agent-yard-acp\.service$/m);
  assert.match(unit, /^After=agent-yard-acp\.service$/m);
  for (const line of ['WorkingDirectory=/fixture/current', 'Environment="PATH=/fixture/bin"',
    'Environment="AGENTS_DATA_DIR=/fixture/data"', 'Restart=on-failure', 'RestartSec=3', 'UMask=0077',
    'ExecStart=:"/fixture/node" "--env-file-if-exists=/fixture/source/.env" ".local/acp-daemon.mjs"']) {
    assert.ok(daemon.split('\n').includes(line), line);
  }
});

test('F8: upgrade precedence protects both active turns and pending approvals unless forced', async t => {
  const { decideAcpDaemonUpgrade } = await service(t);
  const base = { running: true, runningSha256: 'a'.repeat(64), targetSha256: 'b'.repeat(64), activeTurns: 0, pendingApprovals: 0 };
  const same = { targetSha256: base.runningSha256 };
  for (const [patch, action] of [
    [{ ...same, running: false }, 'start'], [{ running: false, force: true }, 'start'],
    [same, 'skip'], [{ ...same, activeTurns: 1 }, 'skip'], [{}, 'restart'],
    [{ activeTurns: 1 }, 'defer'], [{ pendingApprovals: 1 }, 'defer'],
    [{ runningSha256: null, targetSha256: null, activeTurns: 1 }, 'defer'],
    [{ targetSha256: null }, 'restart'], [{ ...same, force: true, pendingApprovals: 1 }, 'restart'],
    [{ force: true, activeTurns: 1 }, 'restart'],
  ] as const) {
    const decision = decideAcpDaemonUpgrade({ ...base, ...patch });
    assert.equal(decision.action, action, JSON.stringify(patch));
    assert.equal(typeof decision.reason, 'string');
  }
});

test('F8: prune keeps the daemon cwd outside the newest three releases', { skip: process.platform !== 'linux' }, t => {
  const root = temp(t);
  const release = (i: number) => join(root, 'agent-yard/releases', String(i));
  for (let i = 0; i < 6; i++) {
    mkdirSync(release(i), { recursive: true });
    const file = join(release(i), 'manifest.json');
    writeFileSync(file, JSON.stringify({ commit: String(i).repeat(40), node: process.version }));
    utimesSync(file, 100 + i, 100 + i);
  }
  // Keep a real process in the oldest release; the only systemctl on PATH is this fixture.
  writeFileSync(join(root, 'systemctl'), `#!/bin/sh
case "$*" in
  *agent-yard-acp.service*MainPID*|*MainPID*agent-yard-acp.service*) echo "$DAEMON_PID";;
  *) echo 0;;
esac\n`, { mode: 0o755 });
  execFileSync(process.execPath, ['-e', `require('node:child_process').execFileSync(process.execPath, [process.argv[1], 'prune'], {
    cwd: process.env.HOME, env: { ...process.env, DAEMON_PID: String(process.pid) }
  })`, resolve('scripts/service.ts')], { cwd: release(0), env: { HOME: root, PATH: root, XDG_DATA_HOME: root,
    XDG_CONFIG_HOME: root, YARD_DEPLOY_LOCKED: '1' } });
  assert.ok(existsSync(join(release(0), 'manifest.json')));
  assert.equal(existsSync(release(1)), false);
});
