import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { record } from '@agent-yard/protocol';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { fileMethods } from '../../packages/host-server/src/features/files/files.ts';
import type { WordPdfServiceOptions } from '../../packages/host-server/src/features/files/word-pdf.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { fileDaemonFixture } from '../helpers/file-daemon-fixture.ts';

async function fixture(t: TestContext, wordPdf: Partial<WordPdfServiceOptions> | false) {
  const root = await mkdtemp('/tmp/yard-word-http-');
  const fake = await createFakeCodex(root);
  let app: Awaited<ReturnType<typeof createYardServer>> | undefined;
  t.after(async () => {
    try { await app?.close(); } finally { await fake.close(); await rm(root, { recursive: true, force: true }); }
  });
  const rpc = fileDaemonFixture();
  for (const method of fileMethods) fake.handlers.set(method, params => rpc(method, record(params)));
  app = await createYardServer({ socketPath: fake.socketPath, codexHome: join(root, 'codex'), dataDir: join(root, 'data'),
    workspace: root, port: 0, adapterPath: fileURLToPath(import.meta.url), wordPdf, feishu: false, acpAutoSync: false });
  const base = app.url, name = '论文 #1.docx', path = join(root, name);
  await writeFile(path, 'original');
  const url = (file = name) => base + '/api/files/word-pdf?' + new URLSearchParams({ path: join(root, file), hostId: 'local', name: file });
  return { root, path, url, base };
}

function pdfHeaders(response: Response, length: number, version: string) {
  assert.equal(response.headers.get('Content-Type'), 'application/pdf');
  assert.equal(response.headers.get('Content-Length'), String(length));
  assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(response.headers.get('X-Yard-PDF-Version'), version);
  assert.equal(response.headers.get('X-Yard-Word-Renderer'), 'libreoffice-pdf');
}

test('GET, HEAD and ranges share the same Word rendering and never splice revisions', async t => {
  let runs = 0;
  const render = (text: string) => Buffer.from(`%PDF-1.7\n${text}\n%%EOF\n`);
  const { path, url } = await fixture(t, { runner: async ({ sourcePath, outputPdfPath }) => {
    runs++;
    await writeFile(outputPdfPath, render(await readFile(sourcePath, 'utf8')));
  } });
  const info = await stat(path), version = `${info.mtimeMs}-${info.size}`, pdf = render('original');
  for (const cache of ['miss', 'hit']) {
    const response = await fetch(url());
    assert.equal(response.status, 200);
    pdfHeaders(response, pdf.length, version);
    assert.equal(response.headers.get('X-Yard-Word-Cache'), cache);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);
  }
  const head = await fetch(url(), { method: 'HEAD' });
  assert.equal(head.status, 200);
  pdfHeaders(head, pdf.length, version);
  assert.equal((await head.arrayBuffer()).byteLength, 0);
  const headers = { Range: 'bytes=0-15', 'X-Yard-PDF-Version': version };
  const part = await fetch(url(), { headers });
  assert.equal(part.status, 206);
  pdfHeaders(part, 16, version);
  assert.equal(part.headers.get('Content-Range'), `bytes 0-15/${pdf.length}`);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), pdf.subarray(0, 16));
  assert.equal((await fetch(url(), { headers: { Range: `bytes=${pdf.length}-` } })).status, 416);
  assert.equal(runs, 1);
  await writeFile(path, 'changed document');
  assert.equal((await fetch(url(), { headers })).status, 412);
  const fresh = await fetch(url());
  assert.equal(fresh.status, 200);
  assert.notEqual(fresh.headers.get('X-Yard-PDF-Version'), version);
  assert.deepEqual(Buffer.from(await fresh.arrayBuffer()), render('changed document'));
  assert.equal(runs, 2);
});

test('Word route validates extension, existence and size before conversion and accepts legacy .doc', async t => {
  let runs = 0;
  const { root, url } = await fixture(t, { runner: async ({ outputPdfPath }) => {
    runs++;
    await writeFile(outputPdfPath, '%PDF-1.7\nlegacy\n%%EOF');
  } });
  await writeFile(join(root, 'other.txt'), 'text');
  assert.equal((await fetch(url('other.txt'))).status, 400);
  assert.equal((await fetch(url('missing.docx'))).status, 404);
  assert.equal((await fetch(url() + '&maxBytes=7')).status, 413);
  assert.equal(runs, 0);
  await writeFile(join(root, 'legacy.doc'), 'legacy');
  const legacy = await fetch(url('legacy.doc'));
  assert.equal(legacy.status, 200);
  assert.equal(await legacy.text(), '%PDF-1.7\nlegacy\n%%EOF');
  assert.equal(runs, 1);
});

test('PDF static route rejects traversal and unknown file extensions', async t => {
  const { base } = await fixture(t, false);
  for (const asset of ['cmaps/..%2fsecret.bcmap', 'standard_fonts/unknown.js'])
    assert.equal((await fetch(base + '/source-pdf/' + asset)).status, 404);
});

for (const reason of ['disabled', 'not-installed', 'failed', 'timeout'] as const) {
  test(`Word route advertises docx-preview fallback when conversion is ${reason}`, { timeout: 10_000 }, async t => {
    const unavailable = reason === 'disabled' || reason === 'not-installed';
    const { url } = await fixture(t, reason === 'disabled' ? false : reason === 'not-installed' ? { libreOfficeBin: null } : {
      timeoutMs: 150, runner: async ({ signal, outputPdfPath }) => {
        await writeFile(outputPdfPath, 'partial');
        if (reason === 'timeout') await delay(2000, undefined, { signal });
        throw new Error('runner failed');
      },
    });
    const response = await fetch(url());
    assert.equal(response.status, unavailable ? 501 : 503);
    const body = record(await response.json());
    assert.equal(body.fallback, 'docx-preview');
    assert.equal(typeof body.error, 'string');
    if (unavailable) assert.ok(body.reason === 'disabled' || body.reason === 'not-installed');
    else assert.equal(body.reason, reason);
  });
}
