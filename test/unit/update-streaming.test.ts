import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { downloadToFile } from '../../packages/host-server/src/infrastructure/updates.ts';

const run = promisify(execFile);

test('system proxy writes each streamed chunk and reports monotonic incremental progress', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-stream-system-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const payload = Buffer.from('chunk-a'.repeat(4096));
  const target = join(root, 'package.tar.gz');
  const progress: number[] = [];
  const totals: Array<number | undefined> = [];
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const chunk of [payload.subarray(0, 1000), payload.subarray(1000, 3000), payload.subarray(3000)]) {
        controller.enqueue(chunk);
        await new Promise(resolveWait => setTimeout(resolveWait, 20));
      }
      controller.close();
    },
  });
  await downloadToFile(
    'https://updates.invalid',
    'package.tar.gz',
    target,
    undefined,
    { mode: 'system' },
    (received, total) => {
      progress.push(received);
      totals.push(total);
    },
    async () => new Response(body, { status: 200, headers: { 'content-length': String(payload.length) } }),
  );
  assert.deepEqual(readFileSync(target), payload);
  assert.ok(progress.length >= 3, `expected >=3 progress events, got ${progress.length}`);
  assert.deepEqual(progress, [...progress].sort((a, b) => a - b));
  assert.equal(totals.at(-1), payload.length);
  assert.equal(createHash('sha256').update(readFileSync(target)).digest('hex'), createHash('sha256').update(payload).digest('hex'));
});

test('manual curl proxy streams to --output with incremental progress and Content-Length', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-stream-manual-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, 'bin');
  mkdirSync(bin);
  const chunk = Buffer.from('manual-stream-chunk-0123456789');
  const expected = Buffer.concat([chunk, chunk, chunk, chunk]);
  const source = join(root, 'chunk.bin');
  writeFileSync(source, chunk);
  writeFileSync(
    join(bin, 'curl'),
    `#!/bin/sh
out=""
hdr=""
prev=""
for a in "$@"; do
  if [ "$prev" = "--output" ]; then out="$a"; fi
  if [ "$prev" = "--dump-header" ]; then hdr="$a"; fi
  prev="$a"
done
printf 'HTTP/1.1 200 OK\\r\\nContent-Length: %s\\r\\n\\r\\n' "${expected.length}" > "$hdr"
for i in 1 2 3 4; do
  cat "$PAYLOAD" >> "$out"
  sleep 0.14
done
printf 'YARD:200:\\n' >&2
`,
    { mode: 0o755 },
  );
  const target = join(root, 'target.tar.gz');
  const progress: Array<{ received: number; total?: number }> = [];
  const oldPath = process.env.PATH;
  const oldPayload = process.env.PAYLOAD;
  process.env.PATH = bin + ':' + oldPath;
  process.env.PAYLOAD = source;
  try {
    await downloadToFile(
      'https://updates.invalid',
      'package.tar.gz',
      target,
      '1.0.0',
      { mode: 'manual', location: 'local', address: 'http://127.0.0.1:7890' },
      (received, total) => progress.push({ received, total }),
    );
  } finally {
    process.env.PATH = oldPath;
    if (oldPayload === undefined) delete process.env.PAYLOAD;
    else process.env.PAYLOAD = oldPayload;
  }
  assert.deepEqual(readFileSync(target), expected);
  assert.ok(progress.length >= 2, `expected >=2 incremental progress ticks, got ${progress.length}`);
  assert.deepEqual(
    progress.map(p => p.received),
    progress.map(p => p.received).sort((a, b) => a - b),
  );
  assert.equal(progress.at(-1)?.received, expected.length);
  assert.equal(progress.at(-1)?.total, expected.length);
});

test('yard download cleans staging and records failed phase on checksum mismatch', async t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-bad-checksum-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const feed = join(root, 'feed');
  const xdg = join(root, 'xdg');
  const progressFile = join(root, 'progress.json');
  mkdirSync(feed, { recursive: true });
  mkdirSync(xdg, { recursive: true });
  const filename = `yard-9.9.9-${process.platform}-${process.arch}.tar.gz`;
  writeFileSync(join(feed, filename), 'corrupted-archive-bytes');
  writeFileSync(
    join(feed, 'latest.json'),
    JSON.stringify({
      version: '9.9.9',
      commit: 'a'.repeat(40),
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      file: filename,
      sha256: '0'.repeat(64),
      notes: 'broken checksum test',
    }),
  );

  await assert.rejects(
    run(process.execPath, [resolve('scripts/yard.ts'), 'download'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        HOME: root,
        XDG_DATA_HOME: xdg,
        YARD_FEED: feed,
        YARD_UPDATE_PROGRESS_FILE: progressFile,
      },
    }),
    /Checksum mismatch/,
  );

  const yardDir = join(xdg, 'agent-yard');
  const leftoverStages = existsSync(yardDir) ? readdirSync(yardDir).filter(name => name.startsWith('.download-')) : [];
  assert.deepEqual(leftoverStages, []);
  const releases = join(yardDir, 'releases');
  assert.deepEqual(existsSync(releases) ? readdirSync(releases) : [], []);
  const progress = JSON.parse(readFileSync(progressFile, 'utf8'));
  assert.equal(progress.phase, 'failed');
  assert.match(progress.error, /Checksum mismatch/);
});
