import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createWordPdfService, WordPdfUnavailableError, type WordPdfRunner, type WordPdfServiceOptions } from '../../packages/host-server/src/features/files/word-pdf.ts';

const pdf = Buffer.from('%PDF-1.7\nfixture\n%%EOF\n');
function source(target = '/docs/报告 #1.docx', text = 'original', mtimeMs = 1234) {
  return { hostId: 'local', target, mtimeMs, sizeBytes: Buffer.byteLength(text), readSource: async () => Buffer.from(text) };
}

async function fixture(t: TestContext, options: Partial<WordPdfServiceOptions>) {
  const cacheDir = await mkdtemp('/tmp/yard-word-cache-');
  const service = createWordPdfService({ ...options, cacheDir });
  t.after(async () => { service.close(); await rm(cacheDir, { recursive: true, force: true }); });
  return { cacheDir, service };
}

test('Word conversion publishes exact bytes once under the host, path, timestamp and size key', async t => {
  const inputs: string[] = [];
  const { cacheDir, service } = await fixture(t, { runner: async ({ sourcePath, outputPdfPath }) => {
    inputs.push(await readFile(sourcePath, 'utf8'));
    await writeFile(outputPdfPath, pdf);
  } });
  assert.ok(service.isAvailable());
  const input = source();
  const key = createHash('sha256').update(['local', input.target, '1234', '8'].join('\0')).digest('hex');
  const first = await service.resolve(input);
  assert.equal(first.cached, false);
  assert.equal(first.pdfPath, join(cacheDir, key + '.pdf'));
  assert.equal(first.revision, '1234-8');
  assert.equal(first.sizeBytes, pdf.length);
  assert.deepEqual(await readFile(first.pdfPath), pdf);
  assert.deepEqual(await service.resolve(input), { ...first, cached: true });
  for (const changed of [source(input.target, 'modified', 1235), source(input.target, 'longer text', 1235),
    { ...input, hostId: 'remote-ssh:fixture' }]) {
    const result = await service.resolve(changed);
    assert.equal(result.cached, false);
    assert.notEqual(result.pdfPath, first.pdfPath);
    assert.equal(result.revision, `${changed.mtimeMs}-${changed.sizeBytes}`);
  }
  assert.deepEqual(inputs, ['original', 'modified', 'longer text', 'original']);
});

test('Five simultaneous requests share one conversion and one published file', async t => {
  let runs = 0;
  const { service } = await fixture(t, { runner: async ({ outputPdfPath }) => {
    runs++;
    await delay(15);
    await writeFile(outputPdfPath, pdf);
  } });
  const results = await Promise.all(Array.from({ length: 5 }, () => service.resolve(source())));
  assert.equal(runs, 1);
  assert.equal(new Set(results.map(result => result.pdfPath)).size, 1);
  assert.deepEqual(await readFile(results[0].pdfPath), pdf);
});

test('Four different documents use both conversion slots without exceeding the limit', async t => {
  let active = 0, peak = 0;
  const paths = new Set<string>();
  const runner: WordPdfRunner = async ({ outputPdfPath }) => {
    paths.add(outputPdfPath);
    peak = Math.max(peak, ++active);
    try { await delay(30); await writeFile(outputPdfPath, pdf); } finally { active--; }
  };
  const { service } = await fixture(t, { runner, maxConcurrent: 2 });
  const results = await Promise.all(['a', 'b', 'c', 'd'].map(name => service.resolve(source(`/${name}.doc`))));
  assert.equal(peak, 2);
  assert.equal(paths.size, 4);
  assert.equal(new Set(results.map(result => result.pdfPath)).size, 4);
});

test('An explicitly missing converter is unavailable even on hosts with LibreOffice', async t => {
  const { service, cacheDir } = await fixture(t, { libreOfficeBin: null });
  assert.equal(service.isAvailable(), false);
  await assert.rejects(service.resolve(source()), (error: unknown) => error instanceof WordPdfUnavailableError &&
    error.status === 501 && ['disabled', 'not-installed'].includes(error.reason));
  assert.deepEqual(await readdir(cacheDir), []);
});

for (const failure of ['timeout', 'failed', 'invalid output'] as const) {
  test(`Word conversion ${failure} leaves no temporary files or cached failure and permits retry`, { timeout: 5000 }, async t => {
    let runs = 0, temporary = '';
    const signals: AbortSignal[] = [];
    const { service, cacheDir } = await fixture(t, { timeoutMs: 150, maxConcurrent: 1, runner: async ({ sourcePath, outputPdfPath, signal }) => {
      if (++runs > 1) return writeFile(outputPdfPath, pdf);
      temporary = dirname(sourcePath);
      signals.push(signal);
      await writeFile(outputPdfPath, 'partial');
      if (failure === 'failed') throw new Error('conversion failed');
      if (failure === 'timeout') await delay(2000, undefined, { signal });
    } });
    await assert.rejects(service.resolve(source()), (error: unknown) => error instanceof WordPdfUnavailableError &&
      error.status === 503 && error.reason === (failure === 'timeout' ? 'timeout' : 'failed'));
    assert.ok(temporary);
    if (failure === 'timeout') assert.ok(signals[0].aborted);
    await assert.rejects(stat(temporary), { code: 'ENOENT' });
    assert.deepEqual(await readdir(cacheDir), []);
    const retry = await service.resolve(source());
    assert.equal(retry.cached, false);
    assert.deepEqual(await readFile(retry.pdfPath), pdf);
    assert.equal(runs, 2);
  });
}

for (const limit of [{ maxCacheEntries: 2 }, { maxCacheBytes: pdf.length * 2 }]) {
  test(`Disk cache evicts the least recently used file under ${Object.keys(limit)[0]}`, async t => {
    const { service } = await fixture(t, { ...limit, runner: async ({ outputPdfPath }) => writeFile(outputPdfPath, pdf) });
    // Separate filesystem timestamps so FIFO cannot accidentally look like LRU.
    const a = await service.resolve(source('/a.doc'));
    await delay(20);
    const b = await service.resolve(source('/b.doc'));
    await delay(20);
    assert.ok((await service.resolve(source('/a.doc'))).cached);
    await delay(20);
    const c = await service.resolve(source('/c.doc'));
    await assert.rejects(stat(b.pdfPath), { code: 'ENOENT' });
    for (const result of [a, c]) assert.deepEqual(await readFile(result.pdfPath), pdf);
    assert.equal((await service.resolve(source('/b.doc'))).cached, false);
  });
}
