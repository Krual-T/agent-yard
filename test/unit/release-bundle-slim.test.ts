import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';

const run = promisify(execFile);

test('published Linux archive contains only the slim release contract and separates win32Sky', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-publish-slim-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, 'repo');
  const dist = join(root, 'dist');
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  mkdirSync(join(repo, 'test'), { recursive: true });
  mkdirSync(join(repo, 'docs'), { recursive: true });
  mkdirSync(join(repo, 'packages/web-ui'), { recursive: true });
  mkdirSync(join(repo, 'runtimes/computer-use/app-26.1117.3838.0/win32-x64'), { recursive: true });
  mkdirSync(join(repo, 'runtimes/computer-use/0.0.30-20261014203459-0849368674e2/linux-x64'), { recursive: true });
  mkdirSync(join(repo, 'public'), { recursive: true });

  for (const file of ['publish.ts', 'release.ts']) {
    copyFileSync(resolve('scripts', file), join(repo, 'scripts', file));
  }
  writeFileSync(
    join(repo, 'package.json'),
    JSON.stringify({
      name: 'agent-yard',
      version: '0.60.0',
      type: 'module',
      scripts: {
        build:
          'mkdir -p .local node_modules/fake-pkg && echo ok > .local/host-server.mjs && echo ok > .local/automation-recurrence-worker.mjs && echo ok > .local/supervisor.mjs && echo ok > .local/configure-native-tools.mjs && echo ok > .local/source-workspace.js && echo ok > .local/source-workspace.css && echo "{\\"version\\":\\"0.60.0\\"}" > .local/version.json && echo bloat > node_modules/fake-pkg/index.js',
      },
    }),
  );
  writeFileSync(
    join(repo, 'package-lock.json'),
    JSON.stringify({ name: 'agent-yard', version: '0.60.0', lockfileVersion: 3, packages: { '': { name: 'agent-yard', version: '0.60.0' } } }),
  );
  writeFileSync(join(repo, 'CHANGELOG.md'), '# Changelog\n\n## 0.60.0\n- Slim release\n');
  writeFileSync(join(repo, 'test/sample.test.ts'), 'export {};\n');
  writeFileSync(join(repo, 'docs/guide.md'), '# doc\n');
  writeFileSync(join(repo, 'packages/web-ui/index.tsx'), 'export {};\n');
  writeFileSync(join(repo, 'runtimes/computer-use/app-26.1117.3838.0/win32-x64/sky.exe'), 'win32-sky-binary');
  writeFileSync(join(repo, 'runtimes/computer-use/0.0.30-20261014203459-0849368674e2/linux-x64/node_repl'), 'linux-repl');
  writeFileSync(join(repo, 'public/icon.svg'), '<svg/>');

  // Shim `npm` so `npm ci` is instant and `npm run build` executes our fixture script.
  const bin = join(root, 'bin');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'npm'),
    '#!/bin/sh\nif [ "$1" = "ci" ]; then mkdir -p node_modules/bloat && echo x > node_modules/bloat/big.js; exit 0; fi\nexec ' +
      process.execPath +
      ' -e "const {execSync}=require(\'child_process\'); const p=JSON.parse(require(\'fs\').readFileSync(\'package.json\',\'utf8\')); execSync(p.scripts.build,{stdio:\'inherit\'});"\n',
    { mode: 0o755 },
  );

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: bin + ':' + process.env.PATH,
    YARD_DIST: dist,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
  };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX', 'GIT_COMMON_DIR', 'YARD_RELEASING']) {
    Reflect.deleteProperty(env, key);
  }
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('add', '-A');
  git('commit', '-qm', 'chore(release): v0.60.0');
  git('tag', '-a', 'v0.60.0', '-m', 'v0.60.0');

  const result = await run(process.execPath, ['scripts/publish.ts', '--locked'], { cwd: repo, env });
  assert.match(result.stdout, /Published/);

  const latest = JSON.parse(readFileSync(join(dist, 'latest.json'), 'utf8'));
  assert.equal(latest.version, '0.60.0');
  assert.equal(latest.protocol, 'yard-graceful-v1');
  assert.ok(latest.runtimes?.win32Sky?.file?.startsWith('yard-runtime-win32-sky-'));
  assert.equal(existsSync(join(dist, latest.runtimes.win32Sky.file)), true);

  const archive = join(dist, latest.file);
  const listing = (await run('tar', ['-tzf', archive])).stdout.split('\n');
  for (const required of [
    '.local/host-server.mjs',
    '.local/automation-recurrence-worker.mjs',
    '.local/supervisor.mjs',
    '.local/configure-native-tools.mjs',
    'manifest.json',
  ]) {
    assert.ok(listing.some(entry => entry.endsWith(required)), `missing ${required}`);
  }
  for (const forbidden of [
    'node_modules/',
    'test/',
    'docs/',
    'packages/web-ui/',
    'runtimes/computer-use/app-26.1117.3838.0/win32-x64/',
  ]) {
    assert.equal(listing.some(entry => entry.includes(forbidden)), false, `included ${forbidden}`);
  }
});

test('--check validates the real host-server bundle and rejects an incomplete directory', async t => {
  const built = resolve('.local/host-server.mjs');
  assert.equal(existsSync(built), true, '.local/host-server.mjs must exist after build:host');

  const ok = await run(process.execPath, [built, '--check'], { cwd: process.cwd() });
  const parsed = JSON.parse(ok.stdout.trim());
  assert.equal(parsed.ok, true);
  assert.equal(parsed.protocol, 'yard-graceful-v1');
  assert.equal(typeof parsed.version, 'string');

  const broken = mkdtempSync(join(tmpdir(), 'yard-check-broken-'));
  t.after(() => rmSync(broken, { recursive: true, force: true }));
  mkdirSync(join(broken, '.local'), { recursive: true });
  writeFileSync(join(broken, '.local/version.json'), JSON.stringify({ version: '0.60.0' }));
  // Missing .local/source-workspace.js and .local/source-workspace.css must fail --check.
  await assert.rejects(
    run(process.execPath, [built, '--check'], {
      cwd: broken,
      env: { ...process.env, YARD_PROJECT_ROOT: broken },
    }),
  );

  const missingWorker = mkdtempSync(join(tmpdir(), 'yard-check-no-worker-'));
  t.after(() => rmSync(missingWorker, { recursive: true, force: true }));
  mkdirSync(join(missingWorker, '.local'), { recursive: true });
  writeFileSync(join(missingWorker, '.local/version.json'), JSON.stringify({ version: '0.60.0' }));
  writeFileSync(join(missingWorker, '.local/source-workspace.js'), '');
  writeFileSync(join(missingWorker, '.local/source-workspace.css'), '');
  // Missing .local/automation-recurrence-worker.mjs must also fail --check.
  await assert.rejects(
    run(process.execPath, [built, '--check'], {
      cwd: missingWorker,
      env: { ...process.env, YARD_PROJECT_ROOT: missingWorker },
    }),
  );
});

test('slim host-server bundle runs Super-Agent RRULE schedules in an isolated directory without node_modules or TypeScript sources', async t => {
  const slimRoot = mkdtempSync(join(tmpdir(), 'yard-slim-recurrence-'));
  const fake = await createFakeCodex(slimRoot);
  let server: { url: string; close(): Promise<void> } | undefined;
  t.after(async () => {
    try {
      await server?.close();
    } finally {
      await fake.close();
      rmSync(slimRoot, { recursive: true, force: true });
    }
  });

  // Copy only the compiled .local/ release assets (never .local/data or workspace scratch)—no node_modules/ or packages/ exist under slimRoot.
  mkdirSync(join(slimRoot, '.local'), { recursive: true });
  for (const asset of [
    'host-server.mjs',
    'automation-recurrence-worker.mjs',
    'acp-daemon.mjs',
    'acp-daemon.sha256',
    'version.json',
    'source-workspace.js',
    'source-workspace.css',
    'notification-worker.js',
    'visualization-sandbox.js',
  ]) {
    copyFileSync(resolve('.local', asset), join(slimRoot, '.local', asset));
  }
  assert.equal(existsSync(join(slimRoot, 'node_modules')), false);
  assert.equal(existsSync(join(slimRoot, 'packages')), false);

  const { createYardServer } = (await import(pathToFileURL(join(slimRoot, '.local/host-server.mjs')).href)) as {
    createYardServer: typeof import('../../packages/host-server/src/server.ts').createYardServer;
  };
  const dataDir = join(slimRoot, 'data');
  const runningServer = await createYardServer({
    ...(await yardFixture(slimRoot)),
    workspace: slimRoot,
    dataDir,
    port: 0,
    codexHome: join(slimRoot, 'codex'),
    socketPath: fake.socketPath,
    hostCatalog: { hosts: [], projects: [], assignments: {} },
    acpAutoSync: false,
  });
  server = runningServer;

  const dueAtMs = Math.ceil((Date.now() + 1500) / 1000) * 1000;
  const dueIso = new Date(dueAtMs).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const createRes = await fetch(runningServer.url + '/api/superagent/profiles', {
    method: 'POST',
    headers: { Origin: runningServer.url, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'fayu-ops-slim',
      name: 'Fayu Ops Slim',
      enabled: true,
      workspaceCwd: slimRoot,
      defaultMode: 'observe',
      trustedHumanActors: ['owner'],
      router: { debounceMs: 5000, rotateRrule: 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=4;BYMINUTE=0', rotateTimeZone: 'Asia/Shanghai' },
      worker: {},
      sources: [
        {
          id: 'daily-audit',
          kind: 'schedule',
          rrule: 'FREQ=DAILY;BYHOUR=9;BYMINUTE=30',
          timeZone: 'Asia/Shanghai',
          eventType: 'schedule.daily_audit',
          summary: 'Daily audit',
        },
        {
          id: 'due-once',
          kind: 'schedule',
          rrule: `DTSTART:20260101T000000Z\nRDATE:${dueIso}`,
          timeZone: 'UTC',
          eventType: 'schedule.due_once',
          summary: 'Immediate scheduled check',
        },
        {
          id: 'invalid-rule',
          kind: 'schedule',
          rrule: 'FREQ=DAILY;INTERVAL=0',
          timeZone: 'Asia/Shanghai',
          eventType: 'schedule.invalid',
          summary: 'Invalid rule',
        },
      ],
    }),
  });
  assert.equal(createRes.status, 200, await createRes.text());

  interface SlimProfileSnapshot {
    sourceStates: Record<string, { status: string; lastError?: string | null; lastEventAt?: number | null }>;
    triggers?: { sourceId: string; eventType: string }[];
  }
  const deadline = Date.now() + 8000;
  let snapshot: SlimProfileSnapshot | undefined;
  while (Date.now() < deadline) {
    const res: Response = await fetch(runningServer.url + '/api/superagent/profiles');
    assert.equal(res.status, 200);
    const body = (await res.json()) as { profiles: SlimProfileSnapshot[] };
    snapshot = body.profiles[0];
    if (
      snapshot?.sourceStates?.['due-once']?.lastEventAt &&
      snapshot?.sourceStates?.['invalid-rule']?.status === 'error'
    ) {
      break;
    }
    await delay(50);
  }

  assert.ok(snapshot, 'profile snapshot must exist');
  assert.equal(snapshot.sourceStates['daily-audit']?.status, 'running');
  assert.equal(snapshot.sourceStates['daily-audit']?.lastError ?? null, null);
  assert.equal(snapshot.sourceStates['due-once']?.status, 'running');
  assert.equal(snapshot.sourceStates['due-once']?.lastError ?? null, null);
  assert.ok((snapshot.sourceStates['due-once']?.lastEventAt ?? 0) >= dueAtMs);
  assert.equal(snapshot.sourceStates['invalid-rule']?.status, 'error');
  assert.match(String(snapshot.sourceStates['invalid-rule']?.lastError ?? ''), /定时规则包含无效值/);
});
