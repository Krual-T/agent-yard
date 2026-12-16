import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('findRelease matches downloaded and locally built release directories by commit', () => {
  const home = mkdtempSync(join(tmpdir(), 'yard-find-release-'));
  try {
    const releases = join(home, 'agent-yard', 'releases');
    const write = (name: string, manifest: object, version: string) => {
      const dir = join(releases, name);
      mkdirSync(join(dir, '.local'), { recursive: true });
      writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
      writeFileSync(join(dir, '.local/source-workspace.js'), '');
      writeFileSync(join(dir, '.local/version.json'), JSON.stringify({ version }));
    };
    write('v1.0.0-v24.16.0', { version: '1.0.0', tag: 'v1.0.0', commit: 'a'.repeat(40), node: 'v24.16.0' }, '1.0.0');
    write('b'.repeat(40) + '-v24.16.0', { tag: '', commit: 'b'.repeat(40), node: 'v24.16.0' }, '1.0.1-dev.2+local');
    const run = (version: string, commit?: string) => execFileSync(process.execPath, ['--input-type=module', '-e',
      "import { findRelease } from './packages/host-server/src/infrastructure/updates.ts'; console.log(findRelease(" + JSON.stringify({ version, commit }) + "));"],
      { env: { ...process.env, XDG_DATA_HOME: home }, encoding: 'utf8' }).trim();
    assert.equal(run('1.0.0', 'a'.repeat(40)), join(releases, 'v1.0.0-v24.16.0'));
    // A local `service.ts prepare --head` build has a development version but the release commit.
    assert.equal(run('1.0.1', 'b'.repeat(40)), join(releases, 'b'.repeat(40) + '-v24.16.0'));
    assert.equal(run('1.0.0', 'c'.repeat(40)), 'undefined');
    assert.equal(run('1.0.0'), join(releases, 'v1.0.0-v24.16.0'));
  } finally { rmSync(home, { recursive: true, force: true }); }
});
