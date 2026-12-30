import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createYardServer } from '../../packages/host-server/src/server.ts';

test('health and default version are local, non-blocking, and expose BootID contracts', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-http-'));
  const oldFeed = process.env.YARD_FEED;
  process.env.YARD_FEED = 'https://hung-feed.invalid';
  let networkHits = 0;
  const app = await createYardServer({
    port: 0,
    dataDir: join(root, 'data'),
    workspace: process.cwd(),
    feishu: false,
    httpFetch: async () => {
      networkHits += 1;
      return new Promise(() => {});
    },
    hostCatalog: { hosts: [], projects: [], assignments: {} },
  });
  t.after(async () => {
    if (oldFeed === undefined) delete process.env.YARD_FEED;
    else process.env.YARD_FEED = oldFeed;
    await app.close();
    rmSync(root, { recursive: true, force: true });
  });

  const started = performance.now();
  const health = await fetch(`${app.url}/api/yard/health`);
  const elapsed = performance.now() - started;
  assert.equal(health.status, 200);
  assert.ok(elapsed < 200, `health took ${elapsed}ms`);
  const healthBody = (await health.json()) as { status: string; bootId: string; supervised: boolean; version: string };
  assert.equal(healthBody.status, 'ok');
  assert.equal(healthBody.bootId, health.headers.get('X-Yard-Boot-ID'));
  assert.equal(healthBody.supervised, false);
  assert.equal(typeof healthBody.version, 'string');
  assert.equal(networkHits, 0);

  const vStart = performance.now();
  const version = await fetch(`${app.url}/api/yard/version`);
  assert.equal(version.status, 200);
  assert.ok(performance.now() - vStart < 250, 'default /api/yard/version must not block on hung network');
  const versionBody = (await version.json()) as Record<string, unknown>;
  for (const field of ['bootId', 'supervised', 'updatePhase']) {
    assert.ok(field in versionBody, `missing field ${field}`);
  }
});

test('restart, idempotency, rollback-versions, and rollback enforce local contracts with 0 network', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-rollback-'));
  const xdg = join(root, 'xdg');
  const data = join(xdg, 'agent-yard');
  const releases = join(data, 'releases');
  mkdirSync(releases, { recursive: true });
  for (const version of ['0.58.0', '0.58.1', '0.59.0', '0.59.1', '9.9.9']) {
    const dir = join(releases, `v${version}-${process.version}`);
    mkdirSync(join(dir, '.local'), { recursive: true });
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ version, commit: version.replaceAll('.', '').padEnd(40, 'a') }));
    writeFileSync(join(dir, '.local/version.json'), JSON.stringify({ version }));
    writeFileSync(join(dir, '.local/source-workspace.js'), '');
  }
  const oldXdg = process.env.XDG_DATA_HOME;
  const oldFeed = process.env.YARD_FEED;
  process.env.XDG_DATA_HOME = xdg;
  process.env.YARD_FEED = join(root, 'nonexistent-local-feed');

  let networkHits = 0;
  const app = await createYardServer({
    port: 0,
    dataDir: data,
    workspace: process.cwd(),
    feishu: false,
    httpFetch: async () => {
      networkHits += 1;
      throw new Error('network must not be called');
    },
    hostCatalog: { hosts: [], projects: [], assignments: {} },
  });
  t.after(async () => {
    if (oldXdg === undefined) delete process.env.XDG_DATA_HOME;
    else process.env.XDG_DATA_HOME = oldXdg;
    if (oldFeed === undefined) delete process.env.YARD_FEED;
    else process.env.YARD_FEED = oldFeed;
    await app.close();
    rmSync(root, { recursive: true, force: true });
  });

  const origin = app.url;
  const headers = { Origin: origin, 'content-type': 'application/json' };

  // Rollback versions: strictly older than current, max 3, descending semver, local: true
  const listed = (await (await fetch(`${origin}/api/yard/rollback-versions`)).json()) as {
    currentVersion: string;
    versions: Array<{ version: string; local: boolean }>;
  };
  assert.equal(listed.versions.length, 3);
  assert.deepEqual(
    listed.versions.map(v => v.version),
    ['0.59.1', '0.59.0', '0.58.1'],
  );
  assert.ok(listed.versions.every(v => v.local === true));

  // Invalid / newer rollback version rejected with 400
  const bad = await fetch(`${origin}/api/yard/rollback`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ version: '9.9.9' }),
  });
  assert.equal(bad.status, 400);

  // Valid local rollback version returns 200 ready + needRestart
  const okRollback = await fetch(`${origin}/api/yard/rollback`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'rb-0591' },
    body: JSON.stringify({ version: '0.59.1' }),
  });
  assert.equal(okRollback.status, 200);
  const rbBody = (await okRollback.json()) as { status: string; needRestart: boolean; version: string; local: boolean; operationId: string };
  assert.equal(rbBody.status, 'ready');
  assert.equal(rbBody.needRestart, true);
  assert.equal(rbBody.version, '0.59.1');
  assert.equal(rbBody.local, true);

  // Idempotent replay returns identical operationId
  const rbReplay = await fetch(`${origin}/api/yard/rollback`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'rb-0591' },
    body: JSON.stringify({ version: '0.59.1' }),
  });
  assert.equal(rbReplay.status, 200);
  assert.equal(((await rbReplay.json()) as { operationId: string }).operationId, rbBody.operationId);

  // Restart with missing target returns 409
  const missing = await fetch(`${origin}/api/yard/update/restart`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'restart-missing' },
    body: JSON.stringify({ version: '8.8.8', commit: 'deadbeef' }),
  });
  assert.equal(missing.status, 409);

  // Restart with existing local release returns 202 with bootId and 0 outbound network calls
  const restartOk = await fetch(`${origin}/api/yard/update/restart`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'restart-0591' },
    body: JSON.stringify({ version: '0.59.1', kind: 'rollback' }),
  });
  assert.equal(restartOk.status, 202);
  const restartBody = (await restartOk.json()) as { status: string; bootId: string; supervised: boolean; operationId: string; targetVersion: string };
  assert.equal(restartBody.status, 'restarting');
  assert.equal(restartBody.bootId, app.bootId);
  assert.equal(restartBody.targetVersion, '0.59.1');

  // Same key replays 202; different key while active returns 409 lock conflict
  const restartReplay = await fetch(`${origin}/api/yard/update/restart`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'restart-0591' },
    body: JSON.stringify({ version: '0.59.1', kind: 'rollback' }),
  });
  assert.equal(restartReplay.status, 202);
  assert.equal(((await restartReplay.json()) as { operationId: string }).operationId, restartBody.operationId);

  const concurrent = await fetch(`${origin}/api/yard/update/download`, {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': 'other-op' },
    body: '{}',
  });
  assert.equal(concurrent.status, 409);
  assert.equal(networkHits, 0);
});
