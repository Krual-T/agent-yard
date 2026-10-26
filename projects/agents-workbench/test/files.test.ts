import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { test } from 'node:test';
import { contentKind, createFiles } from '../src/native/files.ts';

test('text classification accepts Chinese samples split at a UTF-8 boundary but rejects invalid complete bytes', () => {
  const text = Buffer.from('中文\n');
  assert.equal(contentKind(text), 'text');
  assert.equal(contentKind(text.subarray(0, 2), true), 'text');
  assert.equal(contentKind(text.subarray(0, 2)), 'binary');
  assert.equal(contentKind(Buffer.from([0, 1, 255])), 'binary');
  assert.equal(contentKind(Buffer.alloc(0)), 'text');
});

test('file metadata identifies image and PDF previews from bytes, including an SVG without an extension', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9WQAAAAASUVORK5CYII=', 'base64');
  assert.equal(contentKind(png), 'image');
  assert.equal(contentKind(Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>')), 'image');
  assert.equal(contentKind(Buffer.from('%PDF-1.7\n')), 'pdf');
});

test('SSH attachment transfer only creates fresh directories and writes each new attachment once', async t => {
  const root = await mkdtemp('/tmp/aw-files-');
  t.after(() => rm(root, { recursive: true, force: true }));
  const hostId = 'remote-ssh-discovered:test', codexHome = join(root, 'codex');
  const run = promisify(execFile);
  const files = createFiles({ dataDir: root, workspace: root, hosts: new Map([[hostId, { hostId, displayName: 'test', sshAlias: 'test', sshHost: 'test', sshPort: null, identity: null }]]),
    remoteCommand: async (_host, command, maxBytes) => (await run('/bin/sh', ['-c', command], { encoding: 'buffer', maxBuffer: maxBytes + 1 })).stdout });
  t.after(() => files.close());
  const request = async (method: string, params: Record<string, unknown>) => {
    assert.equal(method, 'fs/writeFile');
    await writeFile(String(params.path), Buffer.from(String(params.dataBase64), 'base64'));
    return {};
  };
  const directory = join(codexHome, 'attachments', '12345678-1234-4234-8234-123456789abc');
  const call = (method: string, params: Record<string, unknown>, id = hostId) => files.attachmentRequest(method, params, id, codexHome, request);
  await assert.rejects(call('fs/createDirectory', { path: join(root, 'project') }));
  await assert.rejects(call('fs/createDirectory', { path: directory }, 'local'));
  await call('fs/createDirectory', { path: directory });
  await assert.rejects(call('fs/createDirectory', { path: directory }));
  const target = join(directory, '中文.bin'), dataBase64 = Buffer.from([0, 255, 123]).toString('base64');
  await call('fs/writeFile', { path: target, dataBase64 });
  await assert.rejects(call('fs/writeFile', { path: target, dataBase64: '' }));
  await assert.rejects(call('fs/writeFile', { path: join(root, 'project'), dataBase64 }));
  await assert.rejects(call('fs/remove', { path: target }));
  assert.deepEqual(await readFile(target), Buffer.from([0, 255, 123]));
  const existing = join(codexHome, 'attachments', '12345678-1234-4234-8234-123456789abd');
  await mkdir(existing); await writeFile(join(existing, 'keep'), 'existing');
  await assert.rejects(call('fs/createDirectory', { path: existing }));
  assert.equal(await readFile(join(existing, 'keep'), 'utf8'), 'existing');
});
