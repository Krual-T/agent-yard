import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';
import { defer } from '../helpers/teardown.ts';

async function startYard(t: TestContext, root: string, dataDir: string, env: Record<string, string>, httpFetch: typeof fetch) {
  const fake = await createFakeCodex(root);
  defer(t, () => fake.close());
  let app: Awaited<ReturnType<typeof createYardServer>> | undefined;
  defer(t, async () => { await app?.close(); });
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    defer(t, () => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }
  app = await createYardServer({
    ...await yardFixture(root),
    port: 0, dataDir, workspace: root, socketPath: fake.socketPath,
    codexHome: join(root, 'codex'), geminiDir: join(root, 'gemini'),
    feishu: false, httpFetch,
    hostCatalog: { hosts: [], projects: [], assignments: {} },
  });
  return app;
}

test('health and default version are local, non-blocking, and expose BootID contracts', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-http-'));
  defer(t, () => rmSync(root, { recursive: true, force: true }));
  let networkHits = 0;
  const app = await startYard(t, root, join(root, 'data'), { YARD_FEED: 'https://hung-feed.invalid' }, async () => {
    networkHits += 1;
    return new Promise<Response>(() => {});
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
  defer(t, () => rmSync(root, { recursive: true, force: true }));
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
  let networkHits = 0;
  const app = await startYard(t, root, data, {
    XDG_DATA_HOME: xdg, YARD_FEED: join(root, 'nonexistent-local-feed'),
  }, async () => {
    networkHits += 1;
    throw new Error('network must not be called');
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
