import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, NO_REPLY } from './fake-codex.mjs';

async function fixture(t, { offline = false, ...options } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-workspace-search-'));
  const workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  fake.handlers.set('fuzzyFileSearch', () => ({ files: [] }));
  const app = await createWorkbench({ workspace, dataDir: join(root, 'data'),
    socketPath: offline ? join(root, 'missing.sock') : fake.socketPath, reconnectDelay: 60_000, ...options });
  const base = await app.listen(0);
  await app.connection.connect().catch(cause => { if (!offline) throw cause; });
  t.after(async () => {
    await app.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  return {
    root, workspace, fake, app, base,
    url(query = '', cwd = workspace) { return base + '/api/workspace/search?' + new URLSearchParams({ cwd, query }); },
    async search(query = '', cwd = workspace, options) {
      const response = await fetch(this.url(query, cwd), options);
      return { status: response.status, value: await response.json() };
    },
    async write(path, content = 'fixture') {
      const target = join(workspace, path);
      await mkdir(join(target, '..'), { recursive: true });
      await writeFile(target, content);
    },
  };
}

function match(root, path, extra = {}) {
  return { root, path, file_name: basename(path), match_type: 'file', score: 100, indices: [0, 1], ...extra };
}

function assertReadOnly(fake) {
  assert.equal(fake.messages.some(message => /^(?:thread\/|turn\/|config\/write)/.test(message.method || '')), false);
}

test('native search uses the canonical cwd, trims the query and preserves ordered file metadata', async t => {
  const h = await fixture(t);
  await h.write('src/Z.ts');
  await h.write('src/a file 中文.md');
  await h.write('not-a-native-match.txt');
  await symlink(h.workspace, join(h.root, 'workspace-alias'));
  h.fake.handlers.set('fuzzyFileSearch', () => ({ files: [
    match(h.workspace, 'src/Z.ts', { score: 12, indices: null }),
    match(h.workspace, 'src/a file 中文.md', { score: 900, indices: [4, 11, 12] }),
    match(h.workspace, 'src/Z.ts', { score: 999 }),
    match(h.workspace, 'src/../src/Z.ts'),
  ] }));
  const result = await h.search('  src/file  ', join(h.root, 'workspace-alias'));
  assert.equal(result.status, 200);
  assert.deepEqual(result.value, { cwd: await realpath(h.workspace), files: [
    { path: 'src/Z.ts', name: 'Z.ts', score: 12, indices: null },
    { path: 'src/a file 中文.md', name: 'a file 中文.md', score: 900, indices: [4, 11, 12] },
  ] });
  const { params } = h.fake.calls('fuzzyFileSearch')[0];
  assert.deepEqual(Object.keys(params).sort(), ['cancellationToken', 'query', 'roots']);
  assert.deepEqual(params.roots, [h.workspace]);
  assert.equal(params.query, 'src/file');
  assert.equal(typeof params.cancellationToken, 'string');
  assert.ok(params.cancellationToken.length > 0);
  assertReadOnly(h.fake);
});

test('empty queries return canonical empty results offline and do not invoke Codex', async t => {
  const h = await fixture(t, { offline: true });
  for (const query of ['', '   ', '\u00a0']) {
    assert.deepEqual(await h.search(query), { status: 200, value: { cwd: h.workspace, files: [] } });
  }
  const missing = await fetch(h.base + '/api/workspace/search');
  assert.deepEqual(await missing.json(), { cwd: h.workspace, files: [] });
  assert.equal((await h.search('file')).status, 503);
  assert.equal(h.fake.messages.length, 0);
});

test('invalid queries and workspaces are rejected before issuing native searches', async t => {
  const h = await fixture(t);
  await h.write('plain-file.txt');
  for (const query of ['x'.repeat(257), 'line\nnext', '\t', '\0', '\u007f', '\u0085']) {
    const result = await h.search(query);
    assert.equal(result.status, 400, JSON.stringify(query));
    assert.equal(result.value.error.uncertain, false);
  }
  for (const [cwd, status] of [['relative', 400], [join(h.root, 'missing'), 404], [join(h.workspace, 'plain-file.txt'), 400]]) {
    assert.equal((await h.search('file', cwd)).status, status);
  }
  assert.equal((await h.search('file', h.workspace, { headers: { Origin: 'https://example.invalid' } })).status, 403);
  assert.equal(h.fake.calls('fuzzyFileSearch').length, 0);
  assert.equal((await h.search('界'.repeat(256))).status, 200);
  assert.equal(h.fake.calls('fuzzyFileSearch')[0].params.query.length, 256);
  assertReadOnly(h.fake);
});

test('results omit directories, ignored folders, vanished files and every escape from cwd', async t => {
  const h = await fixture(t);
  for (const path of ['src/keep.txt', '.hidden.txt', '.git/config', 'node_modules/pkg/index.js',
    'src/node_modules/pkg.js', 'src/.git/config']) await h.write(path);
  const outside = join(h.root, 'outside');
  await mkdir(outside);
  await writeFile(join(outside, 'private.txt'), 'outside');
  await symlink(outside, join(h.workspace, 'outside-dir'));
  await symlink(join(outside, 'private.txt'), join(h.workspace, 'outside-link'));
  await symlink(join(outside, 'missing'), join(h.workspace, 'outside-dangling'));
  await symlink(join(h.workspace, 'missing'), join(h.workspace, 'inside-dangling'));
  await symlink(join(h.workspace, 'src/keep.txt'), join(h.workspace, 'inside-link'));
  await symlink(join(h.workspace, 'node_modules'), join(h.workspace, 'dependencies-alias'));
  await symlink(join(h.workspace, '.git'), join(h.workspace, 'git-alias'));
  await symlink(join(h.workspace, 'cycle-b'), join(h.workspace, 'cycle-a'));
  await symlink(join(h.workspace, 'cycle-a'), join(h.workspace, 'cycle-b'));
  h.fake.handlers.set('fuzzyFileSearch', () => ({ files: [
    match(h.workspace, 'src', { match_type: 'directory' }), match(h.workspace, 'src'),
    ...['.git/config', 'node_modules/pkg/index.js', 'src/node_modules/pkg.js', 'src/.git/config',
      'dependencies-alias/pkg/index.js', 'git-alias/config', 'vanished.txt', 'outside-dir/private.txt',
      'outside-link', 'outside-dangling', 'inside-dangling', 'cycle-a', '../outside/private.txt',
      join(outside, 'private.txt'), 'bad\0path'].map(path => match(h.workspace, path)),
    match(outside, 'src/keep.txt'), match(h.workspace, 'src/keep.txt'),
    match(h.workspace, '.hidden.txt'), match(h.workspace, 'inside-link'),
  ] }));
  const result = await h.search('file');
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(result.value.files.map(file => file.path), ['src/keep.txt', '.hidden.txt', 'inside-link']);
  assertReadOnly(h.fake);
});

test('only the first fifty native candidates are inspected and no local scan adds results', async t => {
  const h = await fixture(t);
  const paths = Array.from({ length: 51 }, (_, index) => `match-${index}.txt`);
  await Promise.all(paths.map(path => h.write(path)));
  h.fake.handlers.set('fuzzyFileSearch', () => ({ files: paths.map(path => match(h.workspace, path)) }));
  const result = await h.search('match');
  assert.equal(result.status, 200);
  assert.deepEqual(result.value.files.map(file => file.path), paths.slice(0, 50));
  h.fake.handlers.set('fuzzyFileSearch', () => ({ files: [] }));
  assert.deepEqual((await h.search('match')).value.files, []);
  assertReadOnly(h.fake);
});

test('concurrent projects keep their native roots, result sets and tokens isolated', async t => {
  const h = await fixture(t);
  const other = join(h.root, 'other-project');
  await mkdir(other);
  await h.write('first.txt');
  await writeFile(join(other, 'second.txt'), 'second');
  let old;
  h.fake.handlers.set('fuzzyFileSearch', (params, context) => {
    if (params.roots[0] === h.workspace) { old = context; return NO_REPLY; }
    return { files: [match(other, 'second.txt'), match(h.workspace, 'first.txt')] };
  });
  const first = h.search('first');
  await h.fake.waitForCall('fuzzyFileSearch');
  const second = await h.search('second', other);
  assert.equal(second.status, 200);
  assert.deepEqual(second.value.files.map(file => file.path), ['second.txt']);
  old.send({ id: old.message.id, result: { files: [match(h.workspace, 'first.txt'), match(other, 'second.txt')] } });
  assert.deepEqual((await first).value.files.map(file => file.path), ['first.txt']);
  const calls = h.fake.calls('fuzzyFileSearch');
  assert.notEqual(calls[0].params.cancellationToken, calls[1].params.cancellationToken);
  assert.deepEqual(calls.map(call => call.params.roots), [[h.workspace], [other]]);
  await fetch(h.base + '/api/status').then(response => response.json());
  assert.equal(h.fake.calls('fuzzyFileSearch').length, 2, 'normal response closure does not cancel a completed request');
  assertReadOnly(h.fake);
});

test('aborting an old HTTP request cancels only its native token while a newer query is pending', async t => {
  const h = await fixture(t);
  await h.write('fresh.txt');
  const pending = new Map();
  h.fake.handlers.set('fuzzyFileSearch', (params, context) => {
    if (!params.query) {
      const old = pending.get('old');
      old.send({ id: old.message.id, result: { files: [] } });
      return { files: [] };
    }
    pending.set(params.query, context);
    return NO_REPLY;
  });
  const controller = new AbortController();
  const old = fetch(h.url('old'), { signal: controller.signal });
  const aborted = assert.rejects(old, { name: 'AbortError' });
  await h.fake.waitForCall('fuzzyFileSearch');
  const fresh = h.search('fresh');
  await h.fake.waitForCall('fuzzyFileSearch', 2);
  controller.abort();
  await aborted;
  const cancellation = await h.fake.waitForCall('fuzzyFileSearch', 3);
  const [first, second] = h.fake.calls('fuzzyFileSearch');
  assert.equal(cancellation.params.query, '');
  assert.deepEqual(cancellation.params.roots, []);
  assert.equal(cancellation.params.cancellationToken, first.params.cancellationToken);
  assert.notEqual(cancellation.params.cancellationToken, second.params.cancellationToken);
  const reply = pending.get('fresh');
  reply.send({ id: reply.message.id, result: { files: [match(h.workspace, 'fresh.txt')] } });
  const result = await fresh;
  assert.equal(result.status, 200);
  assert.deepEqual(result.value.files.map(file => file.path), ['fresh.txt']);
  assert.equal(h.app.connection.connected, true);
  assertReadOnly(h.fake);
});

for (const failure of ['rejection', 'timeout', 'disconnect', 'malformed']) {
  test(`native ${failure} is reported as a read failure and never replayed`, async t => {
    const h = await fixture(t, { rpcTimeout: 120 });
    h.fake.handlers.set('fuzzyFileSearch', (_params, { socket }) => {
      if (failure === 'rejection') throw Object.assign(new Error('Search unavailable'), { code: -32601 });
      if (failure === 'disconnect') { socket.terminate(); return NO_REPLY; }
      if (failure === 'timeout') return NO_REPLY;
      return { files: null };
    });
    const result = await h.search('file');
    assert.equal(result.status, failure === 'timeout' ? 504 : 502);
    assert.equal(result.value.error.uncertain, false);
    if (failure === 'malformed') assert.match(result.value.error.message, /返回格式无效/);
    if (failure === 'rejection') assert.equal(result.value.error.message, 'Search unavailable');
    assert.equal(h.fake.calls('fuzzyFileSearch').length, 1);
    h.fake.handlers.set('fuzzyFileSearch', () => ({ files: [] }));
    if (failure === 'disconnect') await h.app.connection.connect();
    assert.equal(h.fake.calls('fuzzyFileSearch').length, 1);
    assert.equal((await h.search('file')).status, 200);
    assertReadOnly(h.fake);
  });
}
