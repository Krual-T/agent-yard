import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { crc32, inflateRawSync } from 'node:zlib';
import { createFiles, type RemoteFileCommand } from '../../packages/host-server/src/features/files/files.ts';
import { buildLocalDirectoryZip, createZipBuffer, parsePosixTar, DIRECTORY_ARCHIVE_MAX_BYTES,
  DIRECTORY_ARCHIVE_MAX_FILES } from '../../packages/host-server/src/features/files/zip-archive.ts';
import { fileDaemonFixture } from '../helpers/file-daemon-fixture.ts';
import { defer } from '../helpers/teardown.ts';

const limit = 100 * 1024 * 1024;
const excludes = ['.git', 'node_modules', '.venv', '__pycache__', '.DS_Store'];
const hostId = 'remote-ssh-test';

// Inspect raw names before any unzip utility can sanitize traversal or infer UTF-8.
function unzip(zip: Buffer) {
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const count = zip.readUInt16LE(end + 10), start = zip.readUInt32LE(end + 16);
  assert.equal(zip.readUInt16LE(end + 8), count);
  assert.equal(start + zip.readUInt32LE(end + 12), end);
  const entries = new Map<string, Buffer>();
  let p = start;
  for (let i = 0; i < count; i++) {
    assert.equal(zip.readUInt32LE(p), 0x02014b50);
    const local = zip.readUInt32LE(p + 42), method = zip.readUInt16LE(p + 10);
    assert.equal(zip.readUInt32LE(local), 0x04034b50);
    assert.equal(zip.readUInt16LE(local + 8), method);
    assert.ok(method === 8 || method === 0);
    const length = zip.readUInt16LE(p + 28), raw = zip.subarray(p + 46, p + 46 + length);
    const name = new TextDecoder('utf-8', { fatal: true }).decode(raw);
    assert.ok(zip.readUInt16LE(p + 8) & 0x800, name);
    assert.ok(zip.readUInt16LE(local + 6) & 0x800, name);
    assert.deepEqual(zip.subarray(local + 30, local + 30 + zip.readUInt16LE(local + 26)), raw);
    assert.ok(name && !entries.has(name));
    assert.doesNotMatch(name, /^\/|\\|(?:^|\/)\.\.(?:\/|$)/);
    const offset = local + 30 + length + zip.readUInt16LE(local + 28);
    const size = zip.readUInt32LE(p + 20);
    assert.ok(offset + size <= start);
    const compressed = zip.subarray(offset, offset + size);
    const data = method === 8 ? inflateRawSync(compressed) : compressed;
    assert.equal(data.length, zip.readUInt32LE(p + 24));
    assert.equal(crc32(data), zip.readUInt32LE(p + 16));
    entries.set(name, data);
    p += 46 + length + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  assert.equal(p, end);
  return entries;
}

async function fixture(t: TestContext, remoteCommand: RemoteFileCommand = async () => assert.fail('unexpected SSH')) {
  const root = await mkdtemp(join(tmpdir(), 'yard-archive-'));
  defer(t, () => rm(root, { recursive: true, force: true }));
  const dir = join(root, '资料 & docs');
  await mkdir(dir);
  const daemon = fileDaemonFixture();
  const files = createFiles({ dataDir: root, workspace: root, remoteCommand,
    hosts: new Map([[hostId, { hostId, displayName: 'test', sshAlias: 'test', sshHost: 'test', sshPort: null, identity: null }]]),
    request: (_id, method, params) => daemon(method, params) });
  defer(t, () => files.close());
  const server = createServer((req, res) => {
    files.http(req, res, new URL(req.url!, 'http://localhost')).then(handled => {
      if (!handled) res.writeHead(404).end();
    }).catch(error => res.destroy(error));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  defer(t, () => server[Symbol.asyncDispose]());
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;
  function download(params: Record<string, string> = {}, method = 'GET') {
    const query = new URLSearchParams({ path: dir, ...params });
    return fetch(`http://127.0.0.1:${port}/api/files/download-directory?${query}`, { method });
  }
  return { root, dir, download };
}

function headers(response: Response, count: number, name: string) {
  assert.equal(response.status, 200);
  const h = response.headers;
  assert.equal(h.get('content-type'), 'application/zip');
  assert.equal(h.get('cache-control'), 'no-store');
  assert.equal(h.get('x-content-type-options'), 'nosniff');
  assert.equal(h.get('x-yard-archive-files'), String(count));
  const disposition = h.get('content-disposition') ?? '';
  assert.match(disposition, /^attachment;\s*filename="[\x20-\x7e]+\.zip";\s*filename\*=UTF-8''/i);
  assert.equal(decodeURIComponent(disposition.split("''")[1]), name);
}

async function archive(response: Response, count: number, name: string) {
  headers(response, count, name);
  const buffer = Buffer.from(await response.arrayBuffer());
  assert.equal(response.headers.get('content-length'), String(buffer.length));
  return unzip(buffer);
}

async function failure(response: Response, status: number, code: string) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.has('content-disposition'), false);
  const body = await response.json() as { code: string; error: string };
  assert.equal(body.code, code);
  assert.ok(typeof body.error === 'string' && body.error.trim());
}

test('GET prunes exact segments before accounting and never follows file, directory or cyclic links', async t => {
  const { root, dir, download } = await fixture(t);
  const nested = join(dir, '子目录');
  await mkdir(nested);
  for (const segment of excludes.slice(0, -1)) {
    const folder = join(nested, segment);
    await mkdir(folder);
    await writeFile(join(folder, 'hidden'), 'secret');
    await truncate(join(folder, 'hidden'), limit + 1);
  }
  await writeFile(join(nested, '.DS_Store'), 'metadata');
  await writeFile(join(root, 'outside'), 'secret');
  await symlink(join(root, 'outside'), join(dir, 'link'));
  await mkdir(join(root, 'private'));
  await writeFile(join(root, 'private', 'secret'), 'outside');
  await symlink(join(root, 'private'), join(dir, 'escape'), 'dir');
  await symlink(dir, join(nested, 'cycle'), 'dir');
  await symlink(join(root, 'missing'), join(nested, 'dangling'));
  await mkdir(join(dir, '空'));
  await writeFile(join(dir, '.gitignore'), '');
  const payload = Buffer.from([0, 255, 128, 1]);
  await writeFile(join(nested, '中文.bin'), payload);
  const entries = await archive(await download(), 2, '资料 & docs.zip');
  assert.deepEqual(entries.get('子目录/中文.bin'), payload);
  assert.deepEqual(entries.get('.gitignore'), Buffer.alloc(0));
  assert.deepEqual(entries.get('空/'), Buffer.alloc(0));
  entries.delete('子目录/');
  assert.equal(entries.size, 3);
});

test('empty ZIP and HEAD preserve metadata without a HEAD body', async t => {
  const { download } = await fixture(t);
  const get = await download({ name: '空包' });
  const entries = await archive(get, 0, '空包.zip');
  assert.ok(entries.size <= 1 && [...entries.keys()].every(name => name.endsWith('/')));
  const head = await download({ name: '空包.zip' }, 'HEAD');
  headers(head, 0, '空包.zip');
  assert.equal(head.headers.get('content-length'), get.headers.get('content-length'));
  assert.equal((await head.arrayBuffer()).byteLength, 0);
});

test('missing and regular file targets return distinct JSON errors', async t => {
  const { dir, download } = await fixture(t);
  const path = join(dir, 'file');
  await failure(await download({ path }), 404, 'NOT_FOUND');
  await writeFile(path, 'not a directory');
  await failure(await download({ path }), 400, 'NOT_A_DIRECTORY');
});

test('2000 ordinary files are allowed; one more fails before sending ZIP headers', async t => {
  assert.equal(DIRECTORY_ARCHIVE_MAX_FILES, 2000);
  const { dir, download } = await fixture(t);
  await writeFile(join(dir, '.DS_Store'), 'ignored');
  for (let i = 0; i < 2000; i += 40) {
    await Promise.all(Array.from({ length: 40 }, (_, j) => writeFile(join(dir, String(i + j)), '')));
  }
  assert.equal((await archive(await download(), 2000, '资料 & docs.zip')).size, 2000);
  await writeFile(join(dir, 'extra'), '');
  await failure(await download(), 413, 'TOO_MANY_FILES');
});

test('413 applies to cumulative uncompressed bytes, not individual or compressed sizes', async t => {
  assert.equal(DIRECTORY_ARCHIVE_MAX_BYTES, limit);
  const { dir, download } = await fixture(t);
  for (const name of ['a', 'b']) {
    await writeFile(join(dir, name), '');
    await truncate(join(dir, name), limit / 2);
  }
  await writeFile(join(dir, 'c'), '1');
  await failure(await download(), 413, 'TOO_LARGE');
});

test('an already cancelled local traversal cannot return an archive', async t => {
  const { dir } = await fixture(t);
  await writeFile(join(dir, 'file'), 'data');
  await assert.rejects(buildLocalDirectoryZip(dir, { signal: AbortSignal.abort() }));
});

// Independent ustar fixture: sizes and PAX lengths are byte counts, not JS string lengths.
function member(name: string, type: string, text = '') {
  const h = Buffer.alloc(512), data = Buffer.from(text);
  h.write(name, 0, 100);
  h.write('0000644\0' + '0000000\0' + '0000000\0', 100);
  h.write(data.length.toString(8).padStart(11, '0') + '\0' + '00000000000\0', 124);
  h.fill(32, 148, 156);
  h.write(type, 156);
  if (type === '1' || type === '2') h.write('plain', 157);
  h.write('ustar\0', 257);
  h.write('00', 263);
  h.write(h.reduce((sum, byte) => sum + byte, 0).toString(8).padStart(6, '0') + '\0 ', 148);
  return Buffer.concat([h, data, Buffer.alloc((512 - data.length % 512) % 512)]);
}

const longName = '目录/'.repeat(24) + '报告.txt';
function tar() {
  const record = ` path=./${longName}\n`;
  let length = Buffer.byteLength(record);
  while (length !== Buffer.byteLength(length + record)) length = Buffer.byteLength(length + record);
  return Buffer.concat([member('./plain', '0', 'abc'), member('./empty/', '5'), member('link', '2'), member('hard', '1'),
    member('PaxHeader', 'x', length + record), member('short', '0', '正文'),
    member('././@LongLink', 'L', `./${longName}.gnu\0`), member('short2', '0', 'gnu'),
    member('./last', '0', 'end'), Buffer.alloc(1024)]);
}

function checkTar(entries: Map<string, Buffer>) {
  assert.deepEqual([...entries.keys()].sort(), ['plain', 'empty/', longName, longName + '.gnu', 'last'].sort());
  assert.equal(entries.get(longName)?.toString(), '正文');
  assert.equal(entries.get(longName + '.gnu')?.toString(), 'gnu');
  assert.equal(entries.get('last')?.toString(), 'end');
  assert.equal(entries.get('plain')?.toString(), 'abc');
}

test('ustar → ZIP consumes PAX and GNU names once, skips links and preserves empty folders', () => {
  checkTar(unzip(createZipBuffer(parsePosixTar(tar()))));
});

test('SSH GET uses a bounded tar pipe and returns the same UTF-8 ZIP contract', async t => {
  const calls: string[] = [];
  const { download, dir } = await fixture(t, async (host, command, maxBytes, signal) => {
    assert.equal(host.hostId, hostId);
    if (/^stat\b/.test(command)) return Buffer.from('4096');
    assert.match(command, /\btar\b/);
    calls.push(command);
    assert.ok(maxBytes > 0 && maxBytes <= limit + 2 * 1024 * 1024);
    assert.ok(signal instanceof AbortSignal && !signal.aborted);
    return tar();
  });
  checkTar(await archive(await download({ hostId, name: 'remote' }), 4, 'remote.zip'));
  assert.equal(calls.length, 1);
  assert.ok(calls[0].includes(dir));
  const command = calls[0].replaceAll(/["']/g, '');
  for (const segment of excludes) assert.ok(command.includes(`--exclude=${segment}`) || command.includes(`--exclude ${segment}`));
  assert.doesNotMatch(command, /\b(?:zip|python3)\b|--dereference|\s-[a-zA-Z]*h/);
});
