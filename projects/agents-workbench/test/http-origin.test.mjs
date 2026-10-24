import assert from 'node:assert/strict';
import { once } from 'node:events';
import { get, request } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex } from './fake-codex.mjs';

const publicOrigin = 'https://workbench.example.ts.net';
const publicHost = 'workbench.example.ts.net';
const phoneHeaders = { Host: publicHost, Origin: publicOrigin, 'Sec-Fetch-Site': 'same-origin' };

async function fixture(t, origin) {
  const root = await mkdtemp(join(tmpdir(), 'agents-origin-'));
  const fake = await createFakeCodex(root);
  let app;
  t.after(async () => {
    await app?.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  app = await createWorkbench({ socketPath: fake.socketPath, dataDir: join(root, 'data'),
    workspace: root, publicOrigin: origin });
  const base = await app.listen(0);
  await app.connection.connect();
  return { app, base, fake };
}

function http(base, path, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(base + path, { method, headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers,
    } }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers,
        body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end(body !== undefined ? JSON.stringify(body) : undefined);
  });
}

test('the default HTTP boundary keeps the public HTTPS origin disabled', async t => {
  const h = await fixture(t, '');
  assert.equal((await http(h.base, '/api/status')).status, 200);
  assert.equal((await http(h.base, '/api/status', { headers: phoneHeaders })).status, 403);
  assert.equal((await http(h.base, '/api/status', { headers: { Origin: publicOrigin } })).status, 403);
});

test('a configured HTTPS origin supports the page, SSE, sending and interruption on loopback', async t => {
  const h = await fixture(t, publicOrigin + '/');
  assert.equal(h.app.server.address().address, '127.0.0.1');
  assert.equal((await http(h.base, '/', { headers: phoneHeaders })).status, 200);
  assert.equal((await http(h.base, '/api/status')).status, 200);
  // A reverse proxy may replace Host while preserving the browser's Origin.
  assert.equal((await http(h.base, '/api/status', { headers: { Origin: publicOrigin } })).status, 200);

  const streamRequest = get(h.base + '/api/events', { headers: phoneHeaders });
  t.after(() => streamRequest.destroy());
  const [stream] = await once(streamRequest, 'response');
  t.after(() => stream.destroy());
  assert.equal(stream.statusCode, 200);
  assert.match(stream.headers['content-type'], /text\/event-stream/);
  stream.setTimeout(3_000, () => stream.destroy(new Error('Timed out waiting for SSE status')));
  let frames = '';
  for await (const frame of stream) {
    frames += frame.toString();
    if (frames.includes('workbench/status')) break;
  }
  assert.match(frames, /workbench\/status/);
  stream.destroy();
  streamRequest.destroy();

  const created = await http(h.base, '/api/threads', { method: 'POST', headers: phoneHeaders, body: {} });
  assert.equal(created.status, 201, created.body);
  const threadId = JSON.parse(created.body).thread.id;
  const sent = await http(h.base, `/api/threads/${threadId}/turns`, {
    method: 'POST', headers: phoneHeaders, body: { text: 'phone origin fixture' },
  });
  assert.equal(sent.status, 200, sent.body);
  const turnId = JSON.parse(sent.body).turn.id;
  const interrupted = await http(h.base, `/api/threads/${threadId}/interrupt`, {
    method: 'POST', headers: phoneHeaders, body: { turnId },
  });
  assert.equal(interrupted.status, 200, interrupted.body);
  assert.equal(h.fake.calls('turn/start').length, 1);
  assert.deepEqual(h.fake.calls('turn/interrupt')[0].params, { threadId, turnId });
});

test('public HTTPS rejects other hosts, insecure origins, cross-site and spoofed forwarding headers before RPC', async t => {
  const h = await fixture(t, publicOrigin);
  const baseline = h.fake.messages.length;
  for (const headers of [
    { ...phoneHeaders, Host: 'attacker.invalid' },
    { ...phoneHeaders, Origin: 'http://' + publicHost },
    { ...phoneHeaders, Origin: publicOrigin + ':8765' },
    { ...phoneHeaders, Origin: publicOrigin + '.attacker.invalid' },
    { ...phoneHeaders, Origin: 'https://attacker.invalid' },
    { ...phoneHeaders, 'Sec-Fetch-Site': 'cross-site' },
    { Host: 'attacker.invalid', 'X-Forwarded-Host': publicHost, 'X-Forwarded-Proto': 'https' },
  ]) {
    assert.equal((await http(h.base, '/api/threads', { method: 'POST', headers, body: {} })).status, 403);
  }
  assert.equal(h.fake.messages.length, baseline);
});

test('a dedicated HTTPS port permits only its configured host and origin', async t => {
  const origin = publicOrigin + ':8765';
  const host = publicHost + ':8765';
  const h = await fixture(t, origin);
  assert.equal((await http(h.base, '/api/status', { headers: { Host: host, Origin: origin } })).status, 200);
  assert.equal((await http(h.base, '/api/status', { headers: { Host: host, Origin: publicOrigin } })).status, 403);
  assert.equal((await http(h.base, '/api/status', { headers: { Host: publicHost, Origin: origin } })).status, 403);
  assert.equal((await http(h.base, '/api/status')).status, 200);
});

test('AGENTS_PUBLIC_ORIGIN configures the same exact HTTPS origin', async t => {
  const previous = process.env.AGENTS_PUBLIC_ORIGIN;
  process.env.AGENTS_PUBLIC_ORIGIN = publicOrigin;
  try {
    const h = await fixture(t, undefined);
    assert.equal((await http(h.base, '/api/status', { headers: phoneHeaders })).status, 200);
  } finally {
    if (previous === undefined) delete process.env.AGENTS_PUBLIC_ORIGIN;
    else process.env.AGENTS_PUBLIC_ORIGIN = previous;
  }
});

test('public origin configuration rejects HTTP, credentials, paths and wildcard hosts', async () => {
  for (const origin of ['http://' + publicHost, 'https://user:password@' + publicHost,
    publicOrigin + '/workspace', publicOrigin + '?query=1', publicOrigin + '#fragment', 'https://*.example.ts.net', 'not a URL']) {
    await assert.rejects(createWorkbench({ publicOrigin: origin }), /AGENTS_PUBLIC_ORIGIN/);
  }
});
