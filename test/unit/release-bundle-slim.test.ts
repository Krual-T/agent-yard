import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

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
          'mkdir -p .local node_modules/fake-pkg && echo ok > .local/host-server.mjs && echo ok > .local/supervisor.mjs && echo ok > .local/configure-native-tools.mjs && echo ok > .local/source-workspace.js && echo ok > .local/source-workspace.css && echo "{\\"version\\":\\"0.60.0\\"}" > .local/version.json && echo bloat > node_modules/fake-pkg/index.js',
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
  for (const required of ['.local/host-server.mjs', '.local/supervisor.mjs', '.local/configure-native-tools.mjs', 'manifest.json']) {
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
});
