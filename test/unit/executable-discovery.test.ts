import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isExecutableAvailable, resolveExecutable } from '../../packages/host-server/src/features/acp/executable.ts';
import { servicePath } from '../../scripts/service.ts';

async function withDirs(run: (dirs: { root: string; pathDir: string; homeDir: string }) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'yard-exec-'));
  try {
    const pathDir = join(root, 'path-bin');
    const homeDir = join(root, 'home');
    await mkdir(pathDir, { recursive: true });
    await mkdir(join(homeDir, '.local', 'bin'), { recursive: true });
    await run({ root, pathDir, homeDir });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function makeExecutable(file: string) {
  await writeFile(file, '#!/bin/sh\nexit 0\n');
  await chmod(file, 0o755);
}

test('resolveExecutable finds a harness binary on PATH', async () => {
  await withDirs(async ({ pathDir, homeDir }) => {
    await makeExecutable(join(pathDir, 'mock-harness'));
    const resolved = resolveExecutable('mock-harness', { PATH: pathDir }, homeDir);
    assert.equal(resolved, join(pathDir, 'mock-harness'));
    assert.equal(isExecutableAvailable('mock-harness', { PATH: pathDir }, homeDir), true);
  });
});

test('resolveExecutable falls back to ~/.local/bin when the service PATH omits it', async () => {
  await withDirs(async ({ pathDir, homeDir }) => {
    const userBin = join(homeDir, '.local', 'bin', 'agy');
    await makeExecutable(userBin);
    const env = { PATH: pathDir };
    assert.equal(resolveExecutable('agy', env, homeDir), userBin);
    assert.equal(isExecutableAvailable('agy', env, homeDir), true);
    assert.equal(isExecutableAvailable('agy', { PATH: pathDir, HOME: homeDir }), true);
  });
});

test('resolveExecutable prefers PATH over the user fallback directory', async () => {
  await withDirs(async ({ pathDir, homeDir }) => {
    await makeExecutable(join(pathDir, 'agy'));
    await makeExecutable(join(homeDir, '.local', 'bin', 'agy'));
    assert.equal(resolveExecutable('agy', { PATH: pathDir }, homeDir), join(pathDir, 'agy'));
  });
});

test('resolveExecutable honours absolute paths and rejects missing or non-executable files', async () => {
  await withDirs(async ({ root, pathDir, homeDir }) => {
    const explicit = join(root, 'custom-agy');
    await makeExecutable(explicit);
    assert.equal(resolveExecutable(explicit, { PATH: pathDir }, homeDir), explicit);
    const plainFile = join(root, 'not-executable');
    await writeFile(plainFile, 'x');
    await chmod(plainFile, 0o644);
    assert.equal(resolveExecutable(plainFile, { PATH: pathDir }, homeDir), null);
    assert.equal(resolveExecutable('missing-harness', { PATH: pathDir }, homeDir), null);
    assert.equal(isExecutableAvailable('missing-harness', { PATH: pathDir }), false);
    assert.equal(resolveExecutable('   ', { PATH: pathDir }, homeDir), null);
  });
});

test('servicePath builds a stable unit PATH with ~/.local/bin', () => {
  const home = '/home/example';
  const nodeBin = '/opt/node/bin/node';
  assert.equal(
    servicePath(home, nodeBin),
    '/opt/node/bin:/home/example/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
  );
});
