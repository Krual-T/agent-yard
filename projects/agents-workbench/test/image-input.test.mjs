import assert from 'node:assert/strict';
import { test } from 'node:test';
import { get } from 'node:http';
import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { commandItem, createFakeCodex, fixtureThread, fixtureTurn, itemEntry, NO_REPLY } from './fake-codex.mjs';

const MiB = 1024 * 1024;
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';

test('status advertises native image input support to newly loaded pages', async t => {
  const f = await fixture(t);
  const result = await f.api('/api/status');
  assert.equal(result.status, 200);
  assert.equal(result.value.imageInputSupported, true);
});

// Header fixtures exercise the workbench's byte limits and MIME checks;
// image decoding belongs to Codex rather than the HTTP adapter.
function image(mime, size = 32) {
  const headers = { 'image/png': '89504e470d0a1a0a', 'image/jpeg': 'ffd8ffe0',
    'image/gif': '474946383961', 'image/webp': '524946461800000057454250' };
  const bytes = Buffer.alloc(size);
  Buffer.from(headers[mime], 'hex').copy(bytes);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

async function fixture(t, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-image-input-'));
  const workspace = join(root, 'workspace');
  const dataDir = join(root, 'data');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  let app = await createWorkbench({ workspace, dataDir, socketPath: fake.socketPath, reconnectDelay: 60_000, ...options });
  const base = await app.listen(0);
  await app.connection.connect();
  const streams = [];
  async function stop() { if (app) { await app.close(); app = null; } }
  t.after(async () => {
    for (const stream of streams) stream.close();
    await stop();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  return {
    root, workspace, dataDir, fake, base, stop,
    get app() { return app; },
    async api(path, { method = 'GET', body, rawBody } = {}) {
      const response = await fetch(base + path, { method,
        headers: body === undefined && rawBody === undefined ? {} : { 'Content-Type': 'application/json' },
        body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)) });
      return { status: response.status, value: await response.json() };
    },
    async create() {
      const result = await this.api('/api/threads', { method: 'POST', body: {} });
      assert.equal(result.status, 201);
      return result.value.thread;
    },
    async events() {
      const events = [];
      const updates = new EventEmitter();
      const request = get(base + '/api/events');
      const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
      let fragments = [];
      response.setEncoding('utf8');
      response.on('error', () => {});
      const receiveFrame = () => {
        const frame = fragments.join('');
        fragments = [];
        const line = frame.split('\n').find(line => line.startsWith('data: '));
        if (line) { events.push(JSON.parse(line.slice(6))); updates.emit('update'); }
      };
      response.on('data', data => {
        // Scan each chunk once; large image frames are joined only when complete.
        let start = 0, end;
        if (fragments.at(-1)?.endsWith('\n') && data.startsWith('\n')) {
          receiveFrame(); start = 1;
        }
        while ((end = data.indexOf('\n\n', start)) >= 0) {
          fragments.push(data.slice(start, end)); receiveFrame(); start = end + 2;
        }
        if (start < data.length) fragments.push(data.slice(start));
      });
      const stream = { events, response, close() { response.destroy(); request.destroy(); },
        waitFor(predicate) {
          const found = events.find(predicate);
          if (found) return Promise.resolve(found);
          return new Promise((resolve, reject) => {
            const cleanup = () => { clearTimeout(timer); updates.off('update', changed); };
            const changed = () => { const value = events.find(predicate); if (value) { cleanup(); resolve(value); } };
            const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for SSE event')); }, 5000);
            updates.on('update', changed);
          });
        } };
      streams.push(stream);
      return stream;
    },
  };
}

const endpoints = [
  { path: 'turns', method: 'turn/start', extra: {} },
  { path: 'steer', method: 'turn/steer', extra: { turnId: 'active-turn' } },
  { path: 'queue', method: 'thread/queue/add', extra: { clientUserMessageId: 'image-queue' } },
];

test('page image policy allows local attachment previews from blob URLs', async t => {
  const h = await fixture(t);
  const response = await fetch(h.base + '/');
  assert.equal(response.status, 200);
  const policy = response.headers.get('content-security-policy');
  const sources = policy.split(';').find(value => value.trim().startsWith('img-src ')).trim().split(/\s+/).slice(1);
  assert.deepEqual(sources, ["'self'", 'data:', 'blob:']);
  await response.text();
});

for (const endpoint of endpoints) {
  test(`${endpoint.path} submits native image-only and mixed inputs without storing image data locally`, async t => {
    const h = await fixture(t);
    h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
    const photos = [png, image('image/jpeg'), image('image/gif'), image('image/webp')];
    for (const text of [undefined, '', '  ', '请比较这些图片']) {
      const body = { ...(text === undefined ? {} : { text }), images: photos, ...endpoint.extra };
      const result = await h.api(`/api/threads/cold/${endpoint.path}`, { method: 'POST', body });
      assert.equal(result.status, 200, JSON.stringify(result.value));
      const expected = [...(text?.trim() ? [{ type: 'text', text, text_elements: [] }] : []),
        ...photos.map(url => ({ type: 'image', url }))];
      assert.deepEqual(h.fake.calls(endpoint.method).at(-1).params.input, expected);
    }
    if (endpoint.path === 'queue') {
      assert.equal(h.fake.calls('thread/resume').length, 0);
      const saved = await h.api('/api/threads/cold/queue');
      assert.deepEqual(saved.value.data[0].input, photos.map(url => ({ type: 'image', url })));
    }
    if (endpoint.path === 'turns') {
      const history = await h.api('/api/threads/cold');
      assert.deepEqual(history.value.turns.at(-1).items[0].content,
        [{ type: 'text', text: '请比较这些图片', text_elements: [] }, ...photos.map(url => ({ type: 'image', url }))]);
      const items = await h.api(`/api/threads/cold/items?turnId=${history.value.turns[0].id}`);
      assert.deepEqual(items.value.items[0].item.content, photos.map(url => ({ type: 'image', url })));
    }
    await h.stop();
    for (const file of await readdir(h.dataDir)) {
      assert.ok(file.endsWith('.json'), `unexpected persisted file: ${file}`);
      assert.equal((await readFile(join(h.dataDir, file), 'utf8')).includes('data:image/'), false);
    }
  });

  test(`${endpoint.path} rejects malformed and oversized images before resume or native writes`, async t => {
    const h = await fixture(t);
    h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
    const invalid = [
      [{}, 400], [{ text: '', images: [] }, 400], [{ text: null, images: [png] }, 400],
      [{ text: 42, images: [png] }, 400], [{ text: 'x'.repeat(64_001), images: [png] }, 413],
      [{ images: null }, 400], [{ images: png }, 400], [{ images: [null] }, 400],
      [{ images: Array(9).fill(png) }, 413],
      [{ images: ['https://example.com/photo.png'] }, 400],
      [{ images: ['data:image/svg+xml;base64,PHN2Zy8+'] }, 400],
      [{ images: ['data:image/png;base64,'] }, 400],
      [{ images: ['data:image/png;base64,%%%%'] }, 400],
      [{ images: ['data:image/png;base64,iVBORw0KGgo'] }, 400],
      [{ images: ['data:image/png;base64,iVBORw0KGgp='] }, 400],
      [{ images: ['data:image/png;base64,iVBORw0KGgo=\n'] }, 400],
      [{ images: ['data:image/png;base64,aGVsbG8='] }, 400],
      [{ images: [image('image/jpeg').replace('image/jpeg', 'image/png')] }, 400],
      [{ images: [image('image/png', 5 * MiB + 1)] }, 413],
      [{ images: Array(3).fill(image('image/png', 4 * MiB)) }, 413],
    ];
    for (const [body, status] of invalid) {
      const result = await h.api(`/api/threads/cold/${endpoint.path}`, { method: 'POST', body: { ...endpoint.extra, ...body } });
      assert.equal(result.status, status, result.value.error?.message);
      assert.equal(result.value.error.uncertain, false);
    }
    for (const method of ['thread/resume', 'turn/start', 'turn/steer', 'thread/queue/add']) {
      assert.equal(h.fake.calls(method).length, 0, method);
    }
  });
}

test('image-only new threads receive a usable temporary title', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const events = await h.events();
  const result = await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { images: [png] } });
  assert.equal(result.status, 200);
  const update = await events.waitFor(event => event.method === 'workbench/threads' && event.params.threads?.[0].id === thread.id);
  assert.equal(update.params.threads[0].name, '图片对话');
  events.close();
  await h.stop();
  assert.equal((await readFile(join(h.dataDir, 'threads.json'), 'utf8')).includes('data:image/'), false);
});

test('the eight-image, five-MiB and ten-MiB boundaries are accepted', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const path = '/api/threads/cold/queue';
  const count = await h.api(path, { method: 'POST', body: { images: Array(8).fill(png), clientUserMessageId: 'eight-images' } });
  assert.equal(count.status, 200);
  assert.equal(count.value.queuedSubmission.input.length, 8);
  const max = image('image/png', 5 * MiB);
  const size = await h.api(path, { method: 'POST', body: { text: '边界', images: [max, max], clientUserMessageId: 'max-images' } });
  assert.equal(size.status, 200);
  assert.deepEqual(h.fake.calls('thread/queue/add').at(-1).params.input,
    [{ type: 'text', text: '边界', text_elements: [] }, { type: 'image', url: max }, { type: 'image', url: max }]);
});

test('only the three image submission endpoints accept fifteen-MiB JSON bodies', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  for (const endpoint of endpoints) {
    const encoded = JSON.stringify({ images: [png], ...endpoint.extra });
    const rawBody = encoded + ' '.repeat(15 * MiB - Buffer.byteLength(encoded));
    const path = `/api/threads/cold/${endpoint.path}`;
    assert.equal((await h.api(path, { method: 'POST', rawBody })).status, 200);
    const count = h.fake.calls(endpoint.method).length;
    const tooLarge = await h.api(path, { method: 'POST', rawBody: rawBody + ' ' });
    assert.equal(tooLarge.status, 413);
    assert.match(tooLarge.value.error.message, /15 MiB/);
    assert.equal(h.fake.calls(endpoint.method).length, count);
  }
  const oversized = JSON.stringify({ text: 'valid' }) + ' '.repeat(256 * 1024);
  for (const [path, method] of [
    ['/api/threads/cold/queue/one', 'PATCH'], ['/api/threads/cold/interrupt', 'POST'],
    ['/api/threads/cold/queue/reorder', 'POST'], ['/api/threads/cold/name', 'POST'],
  ]) {
    const result = await h.api(path, { method, rawBody: oversized });
    assert.equal(result.status, 413, path);
    assert.match(result.value.error.message, /256 KiB/);
  }
});

test('queue text editing preserves native images and rejects replacement images', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const added = await h.api('/api/threads/cold/queue', { method: 'POST', body: { images: [png], clientUserMessageId: 'queued-photo' } });
  const path = '/api/threads/cold/queue/' + added.value.queuedSubmission.id;
  const edited = await h.api(path, { method: 'PATCH', body: { text: '解释这张图片' } });
  assert.equal(edited.status, 200);
  assert.deepEqual(edited.value.queuedSubmission.input,
    [{ type: 'text', text: '解释这张图片', text_elements: [] }, { type: 'image', url: png }]);
  assert.equal((await h.api(path, { method: 'PATCH', body: { text: 'replace', images: [image('image/jpeg')] } })).status, 400);
  assert.equal(h.fake.calls('thread/queue/update').length, 1);
  const refreshed = await h.api('/api/threads/cold/queue');
  assert.deepEqual(refreshed.value.data[0].input, edited.value.queuedSubmission.input);
});

test('eight maximum-size queued inputs paginate and remain editable without disconnecting Codex', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const photo = image('image/png', 5 * MiB);
  h.fake.queues.set('cold', Array.from({ length: 8 }, (_, index) => ({ id: `large-${index}`,
    clientUserMessageId: `client-${index}`, input: [{ type: 'image', url: photo }, { type: 'image', url: photo }] })));
  const path = '/api/threads/cold/queue';
  let first = await h.api(path);
  assert.equal(first.status, 200, JSON.stringify(first.value.error));
  assert.deepEqual(first.value.data.map(item => item.id), ['large-0', 'large-1', 'large-2', 'large-3', 'large-4']);
  assert.equal(first.value.nextCursor, '5');
  first = null;
  let second = await h.api(path + '?cursor=5&limit=100');
  assert.equal(second.status, 200);
  assert.deepEqual(second.value.data.map(item => item.id), ['large-5', 'large-6', 'large-7']);
  assert.equal(second.value.nextCursor, null);
  assert.deepEqual(second.value.data[2].input, [{ type: 'image', url: photo }, { type: 'image', url: photo }]);
  second = null;
  const callsBeforeEdit = h.fake.calls('thread/queue/list').length;
  const edited = await h.api(path + '/large-7', { method: 'PATCH', body: { text: '检查最后一项' } });
  assert.equal(edited.status, 200, JSON.stringify(edited.value.error));
  assert.deepEqual(edited.value.queuedSubmission.input,
    [{ type: 'text', text: '检查最后一项', text_elements: [] }, { type: 'image', url: photo }, { type: 'image', url: photo }]);
  assert.deepEqual(h.fake.calls('thread/queue/list').slice(callsBeforeEdit).map(call => call.params.cursor), [undefined, '5']);
  assert.ok(h.fake.calls('thread/queue/list').every(call => call.params.limit === 5));
  assert.equal(h.app.connection.connected, true);
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal((await h.api('/api/status')).value.connected, true);
});

test('a turn with repeated maximum-size image inputs keeps item cursors and output scanning connected', async t => {
  const h = await fixture(t);
  h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
  const photo = image('image/png', 5 * MiB);
  const items = [commandItem('original-command', 'saved full output', h.workspace),
    ...Array.from({ length: 8 }, (_, index) => ({ id: `large-${index}`, type: 'userMessage',
      content: [{ type: 'image', url: photo }, { type: 'image', url: photo }] })),
    commandItem('later-command', 'later saved full output', h.workspace)];
  const turn = fixtureTurn('large-image-turn', items);
  h.fake.threads.get('cold').turns = [turn];
  // The default fixture predates item pagination; use a native-style paginated
  // handler here so a large page really crosses the WebSocket's existing limit.
  h.fake.handlers.set('thread/items/list', params => {
    const offset = params.cursor ? Number(params.cursor.slice('image-items:'.length)) : 0;
    const ordered = params.sortDirection === 'desc' ? items.toReversed() : items;
    const end = offset + params.limit;
    return { data: ordered.slice(offset, end).map(item => itemEntry(turn.id, item)),
      nextCursor: end < items.length ? `image-items:${end}` : null, backwardsCursor: null };
  });
  let first = await h.api('/api/threads/cold');
  assert.equal(first.status, 200, JSON.stringify(first.value.error));
  assert.deepEqual(first.value.turns[0].items.map(item => item.id), ['large-4', 'large-5', 'large-6', 'large-7', 'later-command']);
  assert.equal(first.value.turns[0].itemsNextCursor, 'image-items:5');
  first = null;
  let older = await h.api('/api/threads/cold/items?turnId=large-image-turn&cursor=image-items:5');
  assert.equal(older.status, 200);
  assert.deepEqual(older.value.items.map(entry => entry.item.id), ['original-command', 'large-0', 'large-1', 'large-2', 'large-3']);
  assert.deepEqual(older.value.items[1].item.content, [{ type: 'image', url: photo }, { type: 'image', url: photo }]);
  assert.equal(older.value.nextCursor, null);
  older = null;
  const callsBeforeOutput = h.fake.calls('thread/items/list').length;
  const output = await h.api('/api/threads/cold/items/later-command/output?turnId=large-image-turn');
  assert.equal(output.status, 200);
  assert.equal(output.value.text, 'later saved full output');
  assert.deepEqual(h.fake.calls('thread/items/list').slice(callsBeforeOutput).map(call => call.params.cursor), [undefined, 'image-items:5']);
  assert.ok(h.fake.calls('thread/items/list').every(call => call.params.limit === (call.params.sortDirection === 'asc' ? 2 : 5)));
  assert.equal(h.app.connection.connected, true);
  assert.equal((await h.api('/api/status')).value.connected, true);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

for (const endpoint of endpoints) {
  test(`${endpoint.path} keeps an unknown image receipt uncertain and never automatically replays it`, async t => {
    const h = await fixture(t, { rpcTimeout: 100 });
    h.fake.threads.set('cold', fixtureThread('cold', h.workspace));
    h.fake.handlers.set(endpoint.method, params => { h.fake.defaultResult(endpoint.method, params); return NO_REPLY; });
    const result = await h.api(`/api/threads/cold/${endpoint.path}`, { method: 'POST', body: { images: [png], ...endpoint.extra } });
    assert.equal(result.status, 504);
    assert.equal(result.value.error.uncertain, true);
    const refresh = await h.api(`/api/threads/cold${endpoint.path === 'queue' ? '/queue' : ''}`);
    assert.equal(refresh.status, 200);
    if (endpoint.path === 'queue') assert.deepEqual(refresh.value.data[0].input, [{ type: 'image', url: png }]);
    if (endpoint.path === 'turns') assert.deepEqual(refresh.value.turns[0].items[0].content, [{ type: 'image', url: png }]);
    assert.equal(h.fake.calls(endpoint.method).length, 1);
  });
}

test('a maximum-size user input retains image events and completion in the same event-loop burst', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const events = await h.events();
  const max = image('image/png', 5 * MiB);
  const item = { id: 'image-input', type: 'userMessage', content: [{ type: 'image', url: max }, { type: 'image', url: max }] };
  const turn = fixtureTurn('image-turn', [item]);
  h.fake.threads.get(thread.id).turns = [turn];
  // Codex's WebSocket parser can emit multiple notifications synchronously.
  for (const [method, params] of [
    ['item/started', { threadId: thread.id, turnId: turn.id, item }],
    ['item/completed', { threadId: thread.id, turnId: turn.id, item }],
    ['turn/completed', { threadId: thread.id, turn }],
  ]) h.app.connection.emit('message', { method, params, seq: ++h.app.connection.eventCursor });
  const completed = await events.waitFor(event => event.method === 'turn/completed');
  assert.deepEqual(completed.params.turn.items[0].content, item.content);
  for (const method of ['item/started', 'item/completed']) {
    assert.deepEqual(events.events.find(event => event.method === method).params.item.content, item.content);
  }
  assert.equal(events.response.destroyed, false);
});

test('a client that stops reading image events is disconnected within a bounded pending budget', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  let output;
  h.app.server.on('request', (request, response) => { if (request.url === '/api/events' && !output) output = response; });
  const slow = await h.events();
  slow.response.pause();
  const photo = image('image/png', 5 * MiB);
  let pending = 0;
  for (let i = 0; i < 12 && !output.destroyed; i++) {
    h.app.connection.emit('message', { method: 'item/completed', seq: ++h.app.connection.eventCursor,
      params: { threadId: thread.id, turnId: 'slow-turn', item: { id: `photo-${i}`, type: 'userMessage', content: [{ type: 'image', url: photo }] } } });
    pending = Math.max(pending, output.writableLength);
  }
  assert.equal(output.destroyed, true);
  assert.ok(pending > MiB && pending < 48 * MiB);
  slow.close();
  const recovered = await h.events();
  h.fake.send({ method: 'turn/completed', params: { threadId: thread.id, turn: fixtureTurn('recovered-turn') } });
  await recovered.waitFor(event => event.method === 'turn/completed' && event.params.turn.id === 'recovered-turn');
  assert.equal((await h.api(`/api/threads/${thread.id}`)).status, 200);
});
