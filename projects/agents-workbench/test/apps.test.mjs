import test from 'node:test';
import assert from 'node:assert/strict';
import { readApps } from '../lib/apps.mjs';

const installed = (id, values = {}) => ({ id, enabled: true, callable: true, runtimeName: `Runtime ${id}`, ...values });
const metadata = (id, values = {}) => ({ id, name: `App ${id}`, description: 'Application description', ...values });
const absent = method => Object.assign(new Error(`Unknown method ${method}`), { code: -32601 });

test('installed runtime state owns availability and metadata projection excludes installation and tool details', async () => {
  const calls = [];
  const apps = await readApps(async (method, params) => {
    calls.push({ method, params });
    if (method === 'app/installed') return { apps: [installed('a', { callable: false }), installed('b', { enabled: false }), installed('missing')] };
    return { apps: [metadata('a', { installUrl: 'https://private.invalid/token', toolSummaries: [{ name: 'secret' }],
      pluginDisplayNames: ['Calendar plugin'] }), metadata('b')], missingAppIds: ['missing'] };
  });
  assert.equal(apps[0].isAccessible, false); assert.equal(apps[1].isEnabled, false);
  assert.equal(apps[2].name, 'Runtime missing'); assert.equal(apps[2].isAccessible, true);
  assert.deepEqual(apps[0].pluginDisplayNames, ['Calendar plugin']);
  assert.equal(JSON.stringify(apps).includes('private.invalid'), false); assert.equal(JSON.stringify(apps).includes('secret'), false);
  assert.deepEqual(calls.map(call => call.method), ['app/installed', 'app/read']);
});

test('empty installed runtime needs no metadata read or legacy discovery', async () => {
  const calls = [];
  assert.deepEqual(await readApps(async method => { calls.push(method); return { apps: [] }; }), []);
  assert.deepEqual(calls, ['app/installed']);
});

test('forced reload refreshes runtime and reads metadata in native batches of one hundred', async () => {
  const calls = [], runtime = Array.from({ length: 201 }, (_, id) => installed(String(id)));
  const apps = await readApps(async (method, params) => {
    calls.push({ method, params });
    return method === 'app/installed' ? { apps: runtime } : { apps: params.appIds.map(id => metadata(id)), missingAppIds: [] };
  }, true);
  assert.equal(apps.length, 201); assert.deepEqual(calls[0].params, { forceRefresh: true });
  assert.deepEqual(calls.slice(1).map(call => call.params.appIds.length), [100, 100, 1]);
  assert.equal(apps[200].id, '200');
});

test('legacy daemons use all app/list pages and preserve effective policy flags', async () => {
  const calls = [];
  const apps = await readApps(async (method, params) => {
    calls.push({ method, params });
    if (method === 'app/installed') throw absent(method);
    return { data: [metadata(params.cursor || 'a', { isAccessible: true, isEnabled: params.cursor == null,
      appMetadata: { developer: 'Developer', privateField: 'private' }, installUrl: 'private' })], nextCursor: params.cursor == null ? 'b' : null };
  }, true);
  assert.deepEqual(apps.map(app => app.id), ['a', 'b']); assert.equal(apps[1].isEnabled, false);
  assert.equal(apps[0].developer, 'Developer'); assert.equal(Object.hasOwn(apps[0], 'installUrl'), false);
  assert.deepEqual(calls.slice(1).map(call => call.params), [
    { cursor: null, limit: 1000, forceRefetch: true }, { cursor: 'b', limit: 1000, forceRefetch: true }]);
});

test('missing app/read also falls back, while supported-method failures stay visible', async () => {
  const calls = [];
  await readApps(async method => {
    calls.push(method);
    if (method === 'app/installed') return { apps: [installed('a')] };
    if (method === 'app/read') throw absent(method);
    return { data: [], nextCursor: null };
  });
  assert.deepEqual(calls, ['app/installed', 'app/read', 'app/list']);
  const denied = Object.assign(new Error('Permission denied'), { code: -32000 });
  await assert.rejects(readApps(async () => { throw denied; }), cause => cause === denied);
});

test('legacy read retries once from its first page after a failed read', async () => {
  let reads = 0;
  const apps = await readApps(async method => {
    if (method === 'app/installed') throw absent(method);
    if (++reads === 1) throw new Error('Transient discovery failure');
    return { data: [metadata('a', { isAccessible: true })], nextCursor: null };
  });
  assert.equal(reads, 2); assert.equal(apps.length, 1);
});

test('malformed runtime, malformed metadata and repeating legacy cursors fail explicitly', async () => {
  for (const apps of [null, [{ id: 'a', callable: true }]]) {
    await assert.rejects(readApps(async () => ({ apps })), { code: 'APPS_PROTOCOL_INVALID' });
  }
  await assert.rejects(readApps(async method => method === 'app/installed' ? { apps: [installed('a')] }
    : { apps: [metadata('a', { pluginDisplayNames: 'invalid' })] }), { code: 'APPS_PROTOCOL_INVALID' });
  let reads = 0;
  await assert.rejects(readApps(async method => {
    if (method === 'app/installed') throw absent(method);
    reads++; return { data: [], nextCursor: 'repeated' };
  }), { code: 'APPS_PROTOCOL_INVALID' });
  assert.equal(reads, 4);
});
