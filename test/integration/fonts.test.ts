import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fontLibrary } from '../../packages/host-server/src/features/fonts.ts';

test('uploaded faces survive a fresh library and can be removed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-fonts-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const start = async () => {
    const fonts = fontLibrary(join(dir, 'empty'), join(dir, 'uploads'));
    const server = createServer((req, res) => void fonts(req, res, req.url!));
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => { server.close(); });
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    return 'http://127.0.0.1:' + address.port + '/api/fonts';
  };
  const bytes = await readFile('public/fonts/inter/files/inter-latin-400-normal.woff2');
  const upload = await fetch(await start(), { method: 'POST', body: bytes });
  assert.equal(upload.status, 200);
  const url = await start();
  const [face] = await (await fetch(url)).json() as { id: string; builtin: boolean }[];
  assert.equal(face.builtin, false);
  const resource = url + '/' + face.id;
  assert.deepEqual(Buffer.from(await (await fetch(resource)).arrayBuffer()), bytes);
  assert.equal((await fetch(resource, { method: 'DELETE' })).status, 200);
  assert.deepEqual(await (await fetch(await start())).json(), []);
});

import type { TestContext } from 'node:test';
import { createHash } from 'node:crypto';
import { get } from 'node:http';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';
import { zip } from '../unit/font-zip.ts';

type Face = { id: string; builtin: boolean; family: string; format: string; weight: number | string; style: string };
const inter = 'public/fonts/inter/files/inter-latin-400-normal.woff2';
const jetbrains = 'public/fonts/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2';
const regular = 'node_modules/katex/dist/fonts/KaTeX_Main-Regular.ttf';
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const post = (url: string, bytes: Buffer) => fetch(url, { method: 'POST', body: new Uint8Array(bytes) });
const remove = (url: string) => fetch(url, { method: 'DELETE' });
async function list(response: Response) {
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/);
  return (await response.json() as Face[]).sort((a, b) => a.id.localeCompare(b.id));
}

async function library(t: TestContext) {
  const root = await mkdtemp('/tmp/yard-font-api-');
  const bundled = join(root, 'bundled'), uploads = join(root, 'uploads');
  const fonts = fontLibrary(bundled, uploads);
  const server = createServer((req, res) => void fonts(req, res, req.url!));
  t.after(async () => {
    if (server.listening) await new Promise<void>(resolve => {
      server.close(() => resolve());
      server.closeAllConnections();
    });
    await rm(root, { recursive: true, force: true });
  });
  await mkdir(bundled);
  await mkdir(uploads);
  await writeFile(join(bundled, 'inter.woff2'), await readFile(inter));
  await new Promise<void>((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return { url: `http://127.0.0.1:${address.port}/api/fonts`, uploads };
}

// Keep the pinned KaTeX glyphs and metrics. Rebuild the sfnt directory so a new
// Windows UTF-16BE name table and optional wght axis have valid offsets/checksums.
const preferred = 'Yard Sans + SC';
async function familyFont(legacy: string, weight: number, variable = false) {
  const source = await readFile(regular);
  const tables = new Map<string, Buffer>();
  for (let i = 0; i < source.readUInt16BE(4); i++) {
    const row = 12 + 16 * i, start = source.readUInt32BE(row + 8);
    tables.set(source.toString('ascii', row, row + 4), source.subarray(start, start + source.readUInt32BE(row + 12)));
  }
  tables.get('OS/2')!.writeUInt16BE(weight, 4);
  tables.get('head')!.writeUInt32BE(0, 8);
  const names = new Map([[1, legacy], [2, 'Regular'], [3, legacy], [4, legacy], [5, 'Version 1.0'],
    [6, legacy.replaceAll(' ', '')], [16, preferred], [17, 'Regular'], [256, 'Weight']]);
  const records = Buffer.alloc(6 + names.size * 12), strings: Buffer[] = [];
  records.writeUInt16BE(names.size, 2);
  records.writeUInt16BE(records.length, 4);
  let offset = 0;
  for (const [id, text] of names) {
    const bytes = Buffer.from(text, 'utf16le').swap16();
    const row = 6 + strings.length * 12;
    [3, 1, 0x409, id, bytes.length, offset].forEach((value, i) => records.writeUInt16BE(value, row + i * 2));
    strings.push(bytes);
    offset += bytes.length;
  }
  tables.set('name', Buffer.concat([records, ...strings]));
  if (variable) {
    const fvar = Buffer.alloc(36);
    // v1.0, one 20-byte axis, no named instances, Fixed 16.16 coordinates.
    [1, 0, 16, 2, 1, 20, 0, 8].forEach((value, i) => fvar.writeUInt16BE(value, 2 * i));
    fvar.write('wght', 16);
    [100, weight, 900].forEach((value, i) => fvar.writeUInt32BE(value * 65536, 20 + 4 * i));
    fvar.writeUInt16BE(256, 34);
    tables.set('fvar', fvar);
  }
  function checksum(bytes: Buffer) {
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 4) sum = (sum + bytes.readUInt32BE(i)) >>> 0;
    return sum;
  }
  const directory = Buffer.alloc(12 + tables.size * 16), parts = [directory];
  const selector = Math.floor(Math.log2(tables.size)), range = 16 << selector;
  [1, 0, tables.size, range, selector, tables.size * 16 - range].forEach((v, i) => directory.writeUInt16BE(v, 2 * i));
  offset = directory.length;
  let head = 0;
  for (const tag of [...tables.keys()].sort()) {
    const table = tables.get(tag)!, padded = Buffer.alloc((table.length + 3) & ~3);
    table.copy(padded);
    const row = 12 + 16 * (parts.length - 1);
    directory.write(tag, row);
    directory.writeUInt32BE(checksum(padded), row + 4);
    directory.writeUInt32BE(offset, row + 8);
    directory.writeUInt32BE(table.length, row + 12);
    if (tag === 'head') head = offset;
    parts.push(padded);
    offset += padded.length;
  }
  const result = Buffer.concat(parts);
  result.writeUInt32BE((0xb1b0afba - checksum(result)) >>> 0, head + 8);
  return result;
}

test('ZIP retries and batch duplicates are idempotent by style; single upload conflicts and builtins stay protected', async t => {
  const { url, uploads } = await library(t);
  const initial = await list(await fetch(url));
  assert.equal(initial.length, 1);
  assert.equal(initial[0].builtin, true);
  const mono = await readFile(jetbrains), ttf = await readFile(regular);
  const archive = zip({ 'Inter.woff2': await readFile(inter), 'sub/Mono.woff2': mono, 'copy.woff2': mono,
    'sub/Regular.ttf': ttf, 'broken.ttf': Buffer.from('broken') });
  const installed = await list(await post(url, archive));
  assert.deepEqual(installed.map(f => f.id).sort(), [initial[0].id, digest(mono), digest(ttf)].sort());
  assert.deepEqual(await list(await post(url, archive)), installed);
  assert.deepEqual(await list(await post(url + '?batch=1', mono)), installed);
  assert.equal((await post(url, mono)).status, 409);
  assert.equal((await remove(`${url}/${initial[0].id}`)).status, 404);
  assert.equal((await remove(`${url}?family=${encodeURIComponent(initial[0].family)}`)).status, 404);
  assert.deepEqual(await list(await fetch(url)), installed);
  assert.deepEqual((await readdir(uploads)).sort(), [`${digest(mono)}.woff2`, `${digest(ttf)}.ttf`].sort());
});

test('raw collections, collection-only archives and truncated packages never install a partial face', async t => {
  const { url, uploads } = await library(t);
  const before = await list(await fetch(url));
  const collection = Buffer.from('ttcf\x00\x01\x00\x00\x00\x00\x00\x01');
  const broken = zip({ 'good.woff2': await readFile(jetbrains) }).subarray(0, -10);
  for (const body of [collection, zip({ 'only.ttc': collection }), broken]) {
    const response = await post(url, body);
    assert.equal(response.status, 400);
    const error = await response.text();
    if (body !== broken) assert.match(error, /\.ttc.*\.otc/i);
    assert.doesNotMatch(error, /\/tmp\//);
    assert.deepEqual(await list(await fetch(url)), before);
    assert.deepEqual(await readdir(uploads), []);
  }
});

test('Name ID 16 groups distinct legacy families, preserves numeric weights and wght range, and scopes deletion', async t => {
  const { url, uploads } = await library(t);
  const other = await readFile(jetbrains);
  const before = await list(await post(url, other));
  const light = await familyFont('Legacy Light', 300), medium = await familyFont('Legacy Medium', 500);
  const variable = await familyFont('Legacy Variable', 400, true);
  const installed = await list(await post(url, zip({ 'Light.ttf': light, 'Medium.ttf': medium, 'VF.ttf': variable })));
  const family = installed.filter(face => face.family === preferred && !face.builtin);
  assert.equal(family.length, 3);
  for (const [bytes, weight] of [[light, 300], [medium, 500], [variable, '100 900']] as const) {
    assert.equal(family.find(face => face.id === digest(bytes))?.weight, weight);
  }
  const duplicate = await familyFont('Different Legacy', 500);
  assert.equal((await post(url, duplicate)).status, 409);
  assert.deepEqual(await list(await post(url + '?batch=1', duplicate)), installed);
  const target = `${url}?family=${encodeURIComponent(preferred)}`;
  assert.deepEqual(await list(await remove(target)), before);
  assert.equal((await remove(target)).status, 404);
  assert.deepEqual(await list(await fetch(url)), before);
  for (const face of family) assert.equal((await fetch(`${url}/${face.id}`)).status, 404);
  assert.deepEqual(await readdir(uploads), [`${digest(other)}.woff2`]);
});

// fetch transparently decodes compressed responses. Inspect the actual wire bytes instead.
async function wire(url: string, encoding: string, method = 'GET') {
  const response = await new Promise<import('node:http').IncomingMessage>((resolve, reject) => {
    get(url, { method, headers: { 'Accept-Encoding': encoding } }, resolve).on('error', reject);
  });
  const chunks: Buffer[] = [];
  for await (const part of response) chunks.push(part);
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['cache-control'], 'private, max-age=31536000, immutable');
  return { headers: response.headers, bytes: Buffer.concat(chunks) };
}

for (const [format, path] of [['ttf', regular], ['otf', 'node_modules/katex/src/fonts/lib/Extra.otf']]) {
  test(`${format} negotiates lossless compressed variants without caching the font list`, async t => {
    const { url } = await library(t);
    const original = await readFile(path);
    const installed = await list(await post(url, original));
    assert.equal(installed.find(f => f.id === digest(original))?.format, format);
    const response = await fetch(url);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await list(response), installed);
    const resource = `${url}/${digest(original)}`;
    for (const [accept, encoding] of [['br', 'br'], ['br;q=0, gzip', 'gzip'], ['identity', undefined], ['gzip, br', 'br']]) {
      const { headers, bytes } = await wire(resource, accept!);
      assert.equal(headers['content-type'], `font/${format}`);
      assert.match(headers.vary ?? '', /\bAccept-Encoding\b/i);
      assert.equal(headers['content-encoding'], encoding);
      assert.deepEqual(encoding === 'br' ? brotliDecompressSync(bytes) : encoding === 'gzip' ? gunzipSync(bytes) : bytes, original);
    }
    assert.equal((await wire(resource, 'br', 'HEAD')).bytes.length, 0);
    const builtin = await wire(`${url}/${installed.find(face => face.builtin)!.id}`, 'br');
    assert.equal(builtin.headers['content-encoding'], undefined);
    assert.deepEqual(builtin.bytes, await readFile(inter));
  });
}

test('host GET / bootstraps the uploaded family and persisted appearance in the head before client startup', async t => {
  const root = await mkdtemp('/tmp/yard-font-head-'), dataDir = join(root, 'data');
  let fake: Awaited<ReturnType<typeof createFakeCodex>> | undefined;
  let app: Awaited<ReturnType<typeof createYardServer>> | undefined;
  t.after(async () => {
    try { await app?.close(); } finally {
      try { await fake?.close(); } finally { await rm(root, { recursive: true, force: true }); }
    }
  });
  await mkdir(dataDir);
  const palette = { uiFontFamily: `"${preferred}"` };
  const settings = { appearanceTheme: 'light', sansFontSize: 19, 'yard-theme-light': palette };
  await writeFile(join(dataDir, 'yard-state.json'), JSON.stringify({ globals: {}, settings }));
  fake = await createFakeCodex(root);
  app = await createYardServer({ ...await yardFixture(root), port: 0, workspace: root, dataDir,
    codexHome: join(root, 'codex'), socketPath: fake.socketPath, sourceWorkspace: true, feishu: false });
  const bytes = await familyFont('Legacy Regular', 400);
  const url = app.url + '/api/fonts';
  const installed = await list(await fetch(url, { method: 'POST', headers: { origin: app.url }, body: bytes }));
  const response = await fetch(app.url + '/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<html\b[^>]*data-theme="light"/);
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/)?.[1];
  assert.ok(head);
  const css = head.match(/<style data-yard-appearance-bootstrap>([\s\S]*?)<\/style>/)?.[1];
  assert.ok(css);
  const rule = css.match(/@font-face\s*\{[^}]*\}/g)?.find(text => text.includes(`/api/fonts/${digest(bytes)}`));
  assert.ok(rule?.includes(palette.uiFontFamily));
  assert.match(css, /--font-ui-size:\s*19px/);
  assert.match(css, /--font-ui-family:\s*"Yard Sans \+ SC"\s*,\s*var\(--font-sans-default\)/);
  const script = head.match(/<script type="application\/json" data-yard-appearance-bootstrap>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const data = JSON.parse(script);
  assert.equal(data.settings.sansFontSize, 19);
  assert.equal(data.settings['yard-theme-light'].uiFontFamily, palette.uiFontFamily);
  assert.deepEqual(data.fonts.sort((a: Face, b: Face) => a.id.localeCompare(b.id)), installed);
  assert.deepEqual(await list(await fetch(url + '?family=' + encodeURIComponent(preferred),
    { method: 'DELETE', headers: { origin: app.url } })), installed.filter(face => face.family !== preferred));
});
