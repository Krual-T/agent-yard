import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { get, request as httpRequest } from 'node:http';
import { EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { createWorkbench } from '../server.mjs';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn, itemEntry, NO_REPLY } from './fake-codex.mjs';

async function eventsAt(base) {
  const events = [];
  const changes = new EventEmitter();
  const request = get(base + '/api/events');
  const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
  assert.equal(response.statusCode, 200);
  let buffer = '';
  response.setEncoding('utf8');
  response.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = frame.split('\n').find(line => line.startsWith('data: '));
      if (data) { events.push(JSON.parse(data.slice(6))); changes.emit('event'); }
    }
  });
  return {
    events,
    close() { response.destroy(); request.destroy(); },
    waitFor(predicate) {
      const existing = events.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((resolve, reject) => {
        const cleanup = () => { clearTimeout(timer); changes.off('event', check); };
        const check = () => {
          const value = events.find(predicate);
          if (value) { cleanup(); resolve(value); }
        };
        const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for SSE event')); }, 3_000);
        changes.on('event', check);
      });
    },
  };
}

async function fixture(t, { offline = false, ...options } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-backend-'));
  const fake = await createFakeCodex(root);
  const dataDir = join(root, 'data');
  const workspace = join(root, 'workspace');
  await mkdir(workspace);
  const streams = new Set();
  let app;
  let base;
  async function start() {
    app = await createWorkbench({ socketPath: offline ? join(root, 'not-running.sock') : fake.socketPath,
      dataDir, workspace, reconnectDelay: offline ? 60_000 : 10, ...options });
    base = await app.listen(0);
    if (offline) await app.connection.connect().catch(() => {});
    else await app.connection.connect();
  }
  t.after(async () => {
    for (const stream of streams) stream.close();
    await app?.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  await start();
  return {
    root, dataDir, workspace, fake,
    get app() { return app; },
    get base() { return base; },
    async restart(beforeStart = () => {}) {
      for (const stream of streams) stream.close();
      streams.clear();
      await app.close();
      await beforeStart();
      await start();
    },
    async events() { const stream = await eventsAt(base); streams.add(stream); return stream; },
    async api(path, { method = 'GET', body, headers, rawBody } = {}) {
      const response = await fetch(base + path, { method,
        headers: { ...(body !== undefined || rawBody !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined });
      return { status: response.status, value: await response.json(), headers: response.headers };
    },
    async create(body = {}) {
      const response = await this.api('/api/threads', { method: 'POST', body });
      assert.equal(response.status, 201, JSON.stringify(response.value));
      return response.value.thread;
    },
  };
}

function installModelSettings(h, { notify = true, model = 'fixture-next', efforts = ['low', 'high', 'ultra'] } = {}) {
  h.app.connection.models.push({ id: model, displayName: 'Next model', defaultReasoningEffort: 'low',
    supportedReasoningEfforts: efforts.map(reasoningEffort => ({ reasoningEffort })) });
  h.fake.handlers.set('thread/settings/update', params => {
    const thread = h.fake.threads.get(params.threadId);
    thread.model = params.model; thread.reasoningEffort = params.effort;
    const mode = h.fake.threadModes.get(thread.id);
    if (mode) { mode.settings.model = params.model; mode.settings.reasoning_effort = params.effort; }
    if (notify) h.fake.send({ method: 'thread/settings/updated', params: { threadId: thread.id,
      threadSettings: { model: thread.model, effort: thread.reasoningEffort, approvalPolicy: 'never',
        sandboxPolicy: { type: 'dangerFullAccess' }, collaborationMode: mode, serviceTier: null } } });
    return {};
  });
}

test('model changes preserve plan mode and permissions and apply to the next turn', async t => {
  const h = await fixture(t), thread = await h.create();
  installModelSettings(h);
  h.fake.threadModes.set(thread.id, { mode: 'plan', settings: { model: thread.model, reasoning_effort: 'high', developer_instructions: 'PRIVATE_PLAN' } });
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'high' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.settings.model, 'fixture-next');
  assert.equal(result.value.settings.reasoningEffort, 'high');
  assert.equal(result.value.settings.collaborationMode, 'plan');
  assert.equal(result.value.settings.sandboxMode, 'danger-full-access');
  assert.equal(JSON.stringify(result.value).includes('PRIVATE_PLAN'), false);
  assert.deepEqual(h.fake.calls('thread/settings/update').map(call => call.params), [{ threadId: thread.id, model: 'fixture-next', effort: 'high' }]);
  assert.equal(h.fake.calls('turn/start').length, 0);
  assert.equal(h.fake.calls('turn/settings/update').length, 0);
  assert.equal(h.fake.calls('turn/interrupt').length, 0);
  assert.equal(h.fake.calls('config/batchWrite').length, 0);
  const next = await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: 'next task', mode: 'plan' } });
  assert.equal(next.status, 200);
  assert.equal(h.fake.calls('turn/start')[0].params.collaborationMode.settings.model, 'fixture-next');
  assert.equal(h.fake.calls('turn/start')[0].params.collaborationMode.settings.reasoning_effort, 'high');
});

test('running model selection does not interrupt or start a turn, and empty receipts work without a settings event', async t => {
  const h = await fixture(t), thread = await h.create();
  installModelSettings(h, { notify: false });
  h.fake.threads.get(thread.id).status = { type: 'active', activeFlags: [] };
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next' } });
  assert.equal(result.status, 200);
  assert.equal(result.value.settings.model, 'fixture-next');
  assert.equal(result.value.settings.reasoningEffort, 'low');
  assert.equal(h.fake.threads.get(thread.id).status.type, 'active');
  for (const method of ['turn/start', 'turn/interrupt', 'turn/settings/update', 'thread/goal/set', 'config/batchWrite']) assert.equal(h.fake.calls(method).length, 0, method);
});

test('a newer native settings event wins over a late model write receipt', async t => {
  const h = await fixture(t), thread = await h.create(), events = await h.events();
  installModelSettings(h);
  h.fake.handlers.set('thread/settings/update', params => {
    h.fake.send({ method: 'thread/settings/updated', params: { threadId: params.threadId,
      threadSettings: { model: 'external-model', effort: 'max', sandboxPolicy: { type: 'readOnly' }, approvalPolicy: 'on-request' } } });
    return {};
  });
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'high' } });
  await events.waitFor(event => event.method === 'thread/settings/updated');
  assert.equal(result.value.settings.model, 'external-model');
  assert.equal(result.value.settings.reasoningEffort, 'max');
  assert.equal(events.events.filter(event => event.method === 'thread/settings/updated').length, 1);
});

test('model writes share the thread operation lock with sending and release it after failure', async t => {
  const h = await fixture(t), thread = await h.create();
  installModelSettings(h);
  let release, entered;
  const ready = new Promise(resolve => { entered = resolve; });
  h.fake.handlers.set('thread/settings/update', () => new Promise(resolve => { release = resolve; entered(); }));
  const pending = h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'low' } });
  await ready;
  for (const action of ['model', 'turns']) {
    const next = await h.api(`/api/threads/${thread.id}/${action}`, { method: 'POST', body: action === 'model' ? { model: 'fixture-next', effort: 'high' } : { text: 'wait' } });
    assert.equal(next.status, 409);
  }
  assert.equal(h.fake.calls('turn/start').length, 0);
  release(null);
  assert.equal((await pending).value.error.uncertain, true);
  installModelSettings(h);
  assert.equal((await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'high' } })).status, 200);
});

test('cold full-access Ultra changes require confirmation before the native settings write', async t => {
  const h = await fixture(t), thread = await h.create();
  installModelSettings(h);
  const path = `/api/threads/${thread.id}/model`, body = { model: 'fixture-next', effort: 'ultra' };
  const first = await h.api(path, { method: 'POST', body });
  assert.equal(first.status, 200);
  assert.equal(first.value.requiresConfirmation, 'ultraFullAccess');
  assert.equal(first.value.settings.model, 'fixture-model');
  assert.equal(first.value.restrictedChoice.id, 'ask');
  assert.equal(JSON.stringify(first.value).includes('native'), false);
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
  const confirmed = await h.api(path, { method: 'POST', body: { ...body, confirmFullAccess: true } });
  assert.equal(confirmed.value.settings.reasoningEffort, 'ultra');
  assert.equal(confirmed.value.settings.sandboxMode, 'danger-full-access');
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
  assert.equal((await h.api(path, { method: 'POST', body })).value.requiresConfirmation, undefined);
});

function installJointModelSettings(h, { notify = true, loseReceipt = false } = {}) {
  installModelSettings(h);
  h.fake.handlers.set('thread/settings/update', params => {
    const thread = h.fake.threads.get(params.threadId);
    thread.model = params.model; thread.reasoningEffort = params.effort;
    const mode = h.fake.threadModes.get(thread.id);
    if (mode) { mode.settings.model = params.model; mode.settings.reasoning_effort = params.effort; }
    h.fake.changePermissions(thread.id, params, notify);
    return loseReceipt ? NO_REPLY : {};
  });
}

test('Ultra restricted continuation writes model, effort and exact permissions together and retains plan mode', async t => {
  for (const notify of [true, false]) {
    const h = await fixture(t), thread = await h.create();
    installJointModelSettings(h, { notify });
    h.fake.threadModes.set(thread.id, { mode: 'plan', settings: { model: thread.model, reasoning_effort: 'high', developer_instructions: 'PRIVATE_PLAN' } });
    const preview = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra' } });
    const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST',
      body: { model: 'fixture-next', effort: 'ultra', permissionSelection: 'ask' } });
    assert.equal(result.status, 200, JSON.stringify(result.value));
    assert.equal(result.value.settings.model, 'fixture-next'); assert.equal(result.value.settings.reasoningEffort, 'ultra');
    assert.equal(result.value.settings.sandboxMode, 'workspace-write'); assert.equal(result.value.settings.collaborationMode, 'plan');
    assert.equal(result.value.settings.permissionProfileId, ':workspace');
    assert.deepEqual(h.fake.calls('thread/settings/update').map(call => call.params), [{ threadId: thread.id,
      model: 'fixture-next', effort: 'ultra', permissions: ':workspace', approvalPolicy: preview.value.restrictedChoice.approvalPolicy, approvalsReviewer: 'user' }]);
    for (const method of ['turn/start', 'turn/interrupt', 'config/batchWrite']) assert.equal(h.fake.calls(method).length, 0, method);
    assert.equal(JSON.stringify(result.value).includes('PRIVATE_PLAN'), false);
  }
});

test('Ultra has no restricted continuation when only full access or unknown custom profiles are allowed', async t => {
  const h = await fixture(t), thread = await h.create(); installJointModelSettings(h);
  h.fake.handlers.set('permissionProfile/list', () => ({ data: [':danger-full-access', 'team'].map(id => ({ id, allowed: true })), nextCursor: null }));
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra' } });
  assert.equal(result.value.requiresConfirmation, 'ultraFullAccess'); assert.equal(result.value.restrictedChoice, null);
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
});

test('Ultra revalidates the target model restrictions and rejects broad, custom or unrelated permission changes', async t => {
  const h = await fixture(t), thread = await h.create(); installJointModelSettings(h);
  const path = `/api/threads/${thread.id}/model`;
  await h.api(path, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra' } });
  h.fake.handlers.set('configRequirements/read', () => ({ requirements: { allowedSandboxModes: ['danger-full-access'] } }));
  assert.equal((await h.api(path, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra', permissionSelection: 'ask' } })).status, 409);
  h.fake.handlers.delete('configRequirements/read');
  for (const body of [{ permissionSelection: 'full-access' }, { permissionSelection: 'config' }, { permissionSelection: 'profile:team' },
    { permissionSelection: 1 }, { permissionSelection: 'ask', confirmFullAccess: true }, { permissionSelection: 'ask', effort: 'high' }]) {
    assert.ok((await h.api(path, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra', ...body } })).status >= 400);
  }
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
  h.fake.handlers.set('configRequirements/read', () => ({ requirements: { autoReview: { requiredOnModels: ['fixture-next'] } } }));
  const confirmation = await h.api(path, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra' } });
  assert.equal(confirmation.value.restrictedChoice.id, 'guardian');
  const accepted = await h.api(path, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra', permissionSelection: 'guardian' } });
  assert.equal(accepted.status, 200); assert.equal(accepted.value.settings.approvalsReviewer, 'auto_review');
});

test('a custom full-access profile skips the built-in Ultra warning', async t => {
  const h = await fixture(t), thread = fixtureThread('cold-custom', h.workspace); installModelSettings(h);
  h.fake.threads.set(thread.id, thread);
  h.fake.threadPermissions.set(thread.id, { sandbox: { type: 'dangerFullAccess' }, activePermissionProfile: { id: 'custom-full', extends: null } });
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra' } });
  assert.equal(result.value.requiresConfirmation, undefined); assert.equal(h.fake.calls('thread/settings/update').length, 1);
});

test('lost joint Ultra receipts are read back with actual permissions without replaying the write', async t => {
  const h = await fixture(t, { rpcTimeout: 100 }), thread = await h.create(); installJointModelSettings(h, { notify: false, loseReceipt: true });
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'ultra', permissionSelection: 'ask' } });
  assert.equal(result.value.error.uncertain, true);
  const read = await h.api(`/api/threads/${thread.id}/permissions?refresh=1`);
  assert.equal(read.value.settings.reasoningEffort, 'ultra'); assert.equal(read.value.settings.sandboxMode, 'workspace-write');
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
  h.fake.handlers.set('thread/resume', () => ({ thread: h.fake.threads.get(thread.id) }));
  assert.equal((await h.api(`/api/threads/${thread.id}/permissions?refresh=1`)).status, 502);
});

test('model validation and thread scope reject invalid choices without a settings write', async t => {
  const h = await fixture(t), thread = await h.create();
  installModelSettings(h);
  for (const body of [null, [], {}, { model: 'missing' }, { model: 'fixture-next', effort: 'unsupported' },
    { model: 'fixture-next', effort: null }, { model: 'fixture-next', confirmFullAccess: 1 },
    { model: 'fixture-next', approvalPolicy: 'never' }]) {
    assert.equal((await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body })).status, 400, JSON.stringify(body));
  }
  h.fake.archived.add(thread.id);
  assert.equal((await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next' } })).status, 409);
  h.fake.threads.set('child', fixtureThread('child', h.workspace, { source: { subAgent: { thread_spawn: { parent_thread_id: thread.id } } } }));
  assert.equal((await h.api('/api/threads/child/model', { method: 'POST', body: { model: 'fixture-next' } })).status, 404);
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
});

test('a lost native model receipt can be reconciled by reading and never replays a write', async t => {
  const h = await fixture(t, { rpcTimeout: 100 }), thread = await h.create();
  installModelSettings(h, { notify: false });
  h.fake.handlers.set('thread/settings/update', params => {
    Object.assign(h.fake.threads.get(params.threadId), { model: params.model, reasoningEffort: params.effort });
    return NO_REPLY;
  });
  const result = await h.api(`/api/threads/${thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'high' } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  const read = await h.api(`/api/threads/${thread.id}`);
  assert.equal(read.value.thread.model, 'fixture-next');
  assert.equal(read.value.thread.reasoningEffort, 'high');
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
});

test('permission catalog and a cold thread show native profiles without leaking private configuration', async t => {
  const h = await fixture(t), thread = await h.create();
  h.fake.handlers.set('config/read', () => ({ config: { sandbox_mode: 'workspace-write', approval_policy: 'untrusted',
    mcp_servers: { token: 'PRIVATE_CONFIG' }, sandbox_workspace_write: { writable_roots: ['/private-root'], network_access: true } } }));
  const catalog = await h.api('/api/permissions?cwd=' + encodeURIComponent(h.workspace));
  assert.equal(catalog.status, 200);
  assert.ok(catalog.value.choices.some(choice => choice.id === 'config'));
  assert.equal(JSON.stringify(catalog.value).includes('PRIVATE_CONFIG'), false);
  assert.equal(JSON.stringify(catalog.value).includes('/private-root'), false);
  assert.equal(JSON.stringify(catalog.value).includes('sandboxPolicy'), false);
  h.fake.threadPermissions.set(thread.id, { approvalPolicy: 'on-request', approvalsReviewer: 'auto_review',
    activePermissionProfile: { id: ':workspace' }, sandbox: { type: 'workspaceWrite' } });
  const loaded = await h.api(`/api/threads/${thread.id}/permissions?refresh=1`);
  assert.equal(loaded.status, 200);
  assert.equal(loaded.value.settings.permissionProfileId, ':workspace');
  assert.equal(loaded.value.settings.approvalsReviewer, 'auto_review');
  assert.equal(loaded.value.choices.find(choice => choice.id === 'guardian').allowed, true);
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
});

test('permission changes preserve an active turn, model, effort and plan mode', async t => {
  const h = await fixture(t), thread = await h.create();
  h.fake.threads.get(thread.id).status = { type: 'active', activeFlags: [] };
  h.fake.threadModes.set(thread.id, { mode: 'plan', settings: { model: thread.model, reasoning_effort: 'high' } });
  const result = await h.api(`/api/threads/${thread.id}/permissions`, { method: 'POST', body: { selection: 'ask' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.settings.model, thread.model);
  assert.equal(result.value.settings.reasoningEffort, 'high');
  assert.equal(result.value.settings.collaborationMode, 'plan');
  assert.equal(result.value.settings.permissionProfileId, ':workspace');
  assert.equal(result.value.settings.approvalsReviewer, 'user');
  assert.equal(result.value.settings.sandboxMode, 'workspace-write');
  assert.equal(h.fake.threads.get(thread.id).status.type, 'active');
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
  for (const method of ['turn/start', 'turn/steer', 'turn/interrupt', 'thread/goal/set', 'config/batchWrite']) assert.equal(h.fake.calls(method).length, 0, method);
});

test('choosing the current permission profile leaves an empty thread usable without a rollout', async t => {
  const h = await fixture(t), thread = await h.create({ permissionSelection: 'ask' });
  h.fake.handlers.set('thread/resume', () => { throw new Error('no rollout found'); });
  const result = await h.api(`/api/threads/${thread.id}/permissions`, { method: 'POST', body: { selection: 'ask' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.settings.permissionProfileId, ':workspace');
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('full access needs confirmation and permission writes validate scope and allowed choices', async t => {
  const h = await fixture(t), thread = await h.create({ permissionSelection: 'ask' }), path = `/api/threads/${thread.id}/permissions`;
  const first = await h.api(path, { method: 'POST', body: { selection: 'full-access' } });
  assert.equal(first.value.requiresConfirmation, 'fullAccess');
  assert.equal(h.fake.calls('thread/settings/update').length, 0);
  assert.equal((await h.api(path, { method: 'POST', body: { selection: 'full-access', confirmFullAccess: true } })).status, 200);
  for (const body of [null, [], {}, { selection: 'missing' }, { selection: 'guardian' }, { selection: 'ask', sandboxPolicy: {} }, { selection: 'ask', confirmFullAccess: 1 }]) {
    const rejected = await h.api(path, { method: 'POST', body });
    assert.ok([400, 409].includes(rejected.status), JSON.stringify(body));
  }
  h.fake.handlers.set('configRequirements/read', () => ({ requirements: { allowedPermissionProfiles: { ':read-only': true } } }));
  assert.equal((await h.api(path, { method: 'POST', body: { selection: 'full-access', confirmFullAccess: true } })).status, 409);
  h.fake.archived.add(thread.id);
  assert.equal((await h.api(path, { method: 'POST', body: { selection: 'ask' } })).status, 409);
  h.fake.threads.set('permission-child', fixtureThread('permission-child', h.workspace, { source: { subAgent: { thread_spawn: { parent_thread_id: thread.id } } } }));
  assert.equal((await h.api('/api/threads/permission-child/permissions', { method: 'POST', body: { selection: 'ask' } })).status, 404);
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
});

test('new threads receive only explicitly selected permissions and fresh restrictions are enforced', async t => {
  const h = await fixture(t);
  await h.create();
  assert.equal(Object.hasOwn(h.fake.calls('thread/start')[0].params, 'permissions'), false);
  const ask = await h.create({ permissionSelection: 'ask' });
  assert.equal(ask.permissionProfileId, ':workspace');
  assert.equal(h.fake.calls('thread/start')[1].params.approvalsReviewer, 'user');
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { permissionSelection: 'full-access' } })).status, 409);
  const full = await h.create({ permissionSelection: 'full-access', confirmFullAccess: true });
  assert.equal(full.sandboxMode, 'danger-full-access');
  h.fake.handlers.set('permissionProfile/list', () => ({ data: [{ id: ':workspace', allowed: false }], nextCursor: null }));
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { permissionSelection: 'ask' } })).status, 409);
  assert.equal(h.fake.calls('thread/start').length, 3);
});

test('custom permission profiles paginate, retain native descriptions and read back the complete settings', async t => {
  const h = await fixture(t), thread = await h.create();
  h.fake.handlers.set('permissionProfile/list', params => params.cursor
    ? { data: [{ id: 'team', allowed: true, description: '团队权限' }], nextCursor: null }
    : { data: [{ id: ':workspace', allowed: true }, { id: ':danger-full-access', allowed: true }], nextCursor: 'page-two' });
  h.fake.handlers.set('thread/settings/update', params => {
    h.fake.changePermissions(params.threadId, { ...params, approvalPolicy: 'on-request', approvalsReviewer: 'auto_review' }, false);
    return {};
  });
  const result = await h.api(`/api/threads/${thread.id}/permissions`, { method: 'POST', body: { selection: 'profile:team' } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.settings.permissionProfileId, 'team');
  assert.equal(result.value.settings.approvalsReviewer, 'auto_review');
  assert.equal(result.value.choices.find(choice => choice.id === 'profile:team').description, '团队权限');
  assert.deepEqual(h.fake.calls('thread/settings/update')[0].params, { threadId: thread.id, permissions: 'team' });
  assert.ok(h.fake.calls('permissionProfile/list').some(call => call.params.cursor === 'page-two'));
});

test('unknown permission results are reconciled through settings readback without repeating the native write', async t => {
  const h = await fixture(t, { rpcTimeout: 100 }), thread = await h.create();
  h.fake.handlers.set('thread/settings/update', params => { h.fake.changePermissions(params.threadId, params, false); return NO_REPLY; });
  const result = await h.api(`/api/threads/${thread.id}/permissions`, { method: 'POST', body: { selection: 'ask' } });
  assert.equal(result.status, 504);
  assert.equal(result.value.error.uncertain, true);
  const checked = await h.api(`/api/threads/${thread.id}/permissions?refresh=1`);
  assert.equal(checked.status, 200);
  assert.equal(checked.value.settings.permissionProfileId, ':workspace');
  assert.equal(checked.value.settings.sandboxMode, 'workspace-write');
  assert.equal(h.fake.calls('thread/settings/update').length, 1);
});

test('permission changes use the thread lock and keep newer external settings over a late receipt', async t => {
  const h = await fixture(t), thread = await h.create(), stream = await h.events();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  h.fake.handlers.set('thread/settings/update', async params => {
    await gate;
    h.fake.send({ method: 'thread/settings/updated', params: { threadId: params.threadId, threadSettings: {
      model: 'external', effort: 'low', approvalPolicy: 'on-request', approvalsReviewer: 'auto_review',
      activePermissionProfile: { id: 'external-profile' }, sandboxPolicy: { type: 'readOnly' },
    } } });
    return {};
  });
  const saving = h.api(`/api/threads/${thread.id}/permissions`, { method: 'POST', body: { selection: 'ask' } });
  await h.fake.waitForCall('thread/settings/update');
  const send = await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: 'wait' } });
  assert.equal(send.status, 409);
  release();
  const result = await saving;
  await stream.waitFor(event => event.method === 'thread/settings/updated');
  assert.equal(result.value.settings.permissionProfileId, 'external-profile');
  assert.equal(result.value.settings.model, 'external');
  assert.equal(h.fake.calls('turn/start').length, 0);
});

test('additional permission requests grant exactly the native request or reject it, with an explicit scope', async t => {
  const h = await fixture(t), thread = await h.create(), stream = await h.events();
  const permissions = { network: { enabled: true }, fileSystem: { entries: [
    { access: 'read', path: { type: 'glob_pattern', pattern: '/docs/**' } },
    { access: 'write', path: { type: 'path', path: '/docs/report.md' } },
  ] } };
  for (const [decision, scope] of [['accept', 'turn'], ['accept', 'session'], ['decline', 'turn']]) {
    const wire = `permission-${decision}-${scope}`;
    h.fake.send({ id: wire, method: 'item/permissions/requestApproval', params: {
      threadId: thread.id, turnId: 'turn', itemId: wire, cwd: h.workspace, permissions, reason: 'Read and update the report', startedAtMs: Date.now(),
    } });
    const request = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === wire)).params;
    assert.equal((await h.api('/api/status')).value.pendingRequests.requests.find(value => value.id === request.id).kind, 'approval');
    for (const result of [{ decision: 'accept', permissions: { network: { enabled: true } } }, { decision: 'accept', scope: 'all' }, { decision: 'unknown' }]) {
      assert.equal((await h.api(`/api/requests/${request.id}`, { method: 'POST', body: { result } })).status, 400);
    }
    assert.equal((await h.api(`/api/requests/${request.id}`, { method: 'POST', body: { result: { decision, scope } } })).status, 200);
    const reply = await h.fake.waitFor(message => !message.method && message.id === wire);
    assert.deepEqual(reply.result, { permissions: decision === 'accept' ? permissions : {}, scope });
    assert.equal((await h.api(`/api/requests/${request.id}`, { method: 'POST', body: { result: { decision, scope } } })).status, 409);
  }
});

function rawHttp(base, path, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const request = httpRequest(base + path, { method, headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString('utf8'), headers: response.headers }));
    });
    request.on('error', reject);
    request.end(body);
  });
}

function titleCall(id, threadId, args, overrides = {}) {
  return { id, method: 'item/tool/call', params: { threadId, turnId: 'title-turn', callId: id,
    namespace: 'codex_app', tool: 'set_thread_title', arguments: args, ...overrides } };
}

test('the default workspace is the home directory and AGENTS_WORKSPACE overrides it', async t => {
  const previous = process.env.AGENTS_WORKSPACE;
  try {
    delete process.env.AGENTS_WORKSPACE;
    const defaults = await fixture(t, { offline: true, workspace: undefined });
    assert.equal((await defaults.api('/api/status')).value.workspace, await realpath(homedir()));
    const override = join(defaults.root, 'environment-workspace');
    await mkdir(override);
    process.env.AGENTS_WORKSPACE = override;
    const configured = await fixture(t, { offline: true, workspace: undefined });
    assert.equal((await configured.api('/api/status')).value.workspace, await realpath(override));
    assert.equal(defaults.fake.messages.length + configured.fake.messages.length, 0);
  } finally {
    if (previous === undefined) delete process.env.AGENTS_WORKSPACE;
    else process.env.AGENTS_WORKSPACE = previous;
  }
});

test('offline directory navigation shows only folders and directory links, with hidden folders opt-in', async t => {
  const h = await fixture(t, { offline: true });
  const alpha = join(h.workspace, 'alpha');
  const file = join(h.workspace, 'readme.txt');
  await Promise.all(['alpha', 'zeta', '.hidden'].map(name => mkdir(join(h.workspace, name))));
  await writeFile(file, 'File contents must never be returned by the directory browser.');
  await Promise.all([
    symlink(alpha, join(h.workspace, 'alpha-link'), 'dir'),
    symlink(file, join(h.workspace, 'file-link')),
    symlink(join(h.workspace, 'missing'), join(h.workspace, 'broken-link')),
  ]);
  const listing = await h.api('/api/directories');
  assert.equal(listing.status, 200);
  assert.deepEqual(listing.value, { path: await realpath(h.workspace), parent: dirname(h.workspace),
    entries: ['alpha', 'alpha-link', 'zeta'].map(name => ({ name, path: join(h.workspace, name) })) });
  const hidden = await h.api('/api/directories?showHidden=1');
  assert.deepEqual(hidden.value.entries.map(entry => entry.name), ['.hidden', 'alpha', 'alpha-link', 'zeta']);
  const linked = await h.api('/api/directories?path=' + encodeURIComponent(join(h.workspace, 'alpha-link')));
  assert.deepEqual(linked.value, { path: alpha, parent: h.workspace, entries: [] });
  const root = await h.api('/api/directories?path=%2F');
  assert.equal(root.status, 200);
  assert.equal(root.value.parent, null);
  assert.equal(h.fake.messages.length, 0, 'directory navigation does not call Codex');
});

test('workspace file HTTP endpoints remain available offline and return bounded image content', async t => {
  const h = await fixture(t, { offline: true });
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
  await writeFile(join(h.workspace, 'readme.md'), '# Local file');
  await writeFile(join(h.workspace, 'pixel.png'), image);
  const tree = await h.api('/api/workspace/tree');
  assert.equal(tree.status, 200);
  assert.deepEqual(tree.value.entries.map(entry => entry.name), ['pixel.png', 'readme.md']);
  assert.equal((await h.api('/api/workspace/changes')).value.git, false);
  const content = await h.api('/api/workspace/file?path=readme.md');
  assert.equal(content.value.text, '# Local file');
  assert.equal(content.headers.get('cache-control'), 'no-store');
  const raw = await fetch(h.base + '/api/workspace/file?path=pixel.png&raw=1');
  assert.equal(raw.status, 200);
  assert.equal(raw.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await raw.arrayBuffer()), image);
  assert.equal((await h.api('/api/workspace/file?path=readme.md&raw=1')).status, 415);
  assert.equal((await h.api('/api/workspace/file?path=../outside')).status, 403);
  assert.equal((await h.api('/api/workspace/file?path=missing')).status, 404);
  assert.equal((await h.api('/api/workspace/diff?path=readme.md')).status, 400);
  assert.equal(h.fake.messages.length, 0);
});

test('workspace diff accepts a single whitespace filter and rejects invalid or repeated values offline', async t => {
  const h = await fixture(t, { offline: true });
  const run = (...args) => promisify(execFile)('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { cwd: h.workspace });
  await run('init', '--quiet');
  await writeFile(join(h.workspace, 'file.txt'), 'original value\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await writeFile(join(h.workspace, 'file.txt'), 'original\tvalue');
  const endpoint = '/api/workspace/diff?cwd=' + encodeURIComponent(h.workspace) + '&path=file.txt';
  for (const query of ['', '&ignoreWhitespace=0']) {
    const result = await h.api(endpoint + query);
    assert.equal(result.status, 200);
    assert.equal(result.value.ignoreWhitespace, false);
    assert.notEqual(result.value.text, '');
  }
  const filtered = await h.api(endpoint + '&ignoreWhitespace=1');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.value.ignoreWhitespace, true);
  assert.equal(filtered.value.text, '');
  assert.equal(filtered.value.additions, 0);
  assert.equal(filtered.value.deletions, 0);
  for (const query of ['=', '=true', '=false', '=2', '=%20', '=1&ignoreWhitespace=1', '=0&ignoreWhitespace=1']) {
    const result = await h.api(endpoint + '&ignoreWhitespace' + query);
    assert.equal(result.status, 400, query);
    assert.equal(result.value.error.uncertain, false);
  }
  assert.equal(h.fake.messages.length, 0);
});

test('offline project registration canonicalizes aliases, publishes committed projects, and is idempotent', async t => {
  const h = await fixture(t, { offline: true });
  const projectPath = join(h.root, '项目 A');
  const alias = join(h.root, 'shortcut');
  await mkdir(projectPath);
  await symlink(projectPath, alias, 'dir');
  assert.equal((await h.api('/api/status')).value.connected, false);
  assert.deepEqual((await h.api('/api/projects')).value, { projects: [] });
  const stream = await h.events();
  const created = await h.api('/api/projects', { method: 'POST', body: { path: alias + '/.' } });
  const project = { path: await realpath(projectPath), name: '项目 A' };
  assert.equal(created.status, 201);
  assert.deepEqual(created.value, { project });
  const event = await stream.waitFor(event => event.method === 'workbench/projects' && event.params.projects.some(value => value.path === project.path));
  assert.deepEqual(event.params.projects, [project]);
  assert.deepEqual(JSON.parse(await readFile(join(h.dataDir, 'projects.json'), 'utf8')), event.params.projects);
  const retries = await Promise.all([projectPath, alias].map(path => h.api('/api/projects', { method: 'POST', body: { path } })));
  assert.ok(retries.every(result => result.status === 200));
  assert.ok(retries.every(result => JSON.stringify(result.value) === JSON.stringify({ project })));
  assert.deepEqual((await h.api('/api/projects')).value.projects, [project]);
  await h.restart();
  assert.deepEqual((await h.api('/api/projects')).value.projects, [project]);
  assert.equal((await h.api('/api/projects', { method: 'POST', body: { path: alias } })).status, 200);
  assert.equal(h.fake.messages.length, 0, 'offline project registration never opens a model session');
});

test('project and directory APIs reject invalid paths without reaching Codex', async t => {
  const h = await fixture(t, { offline: true });
  const file = join(h.root, 'ordinary-file');
  await writeFile(file, 'fixture');
  for (const [path, status] of [['relative/path', 400], [file, 400], [join(h.root, 'missing'), 404], [join(file, 'child'), 404]]) {
    const project = await h.api('/api/projects', { method: 'POST', body: { path } });
    assert.equal(project.status, status, `project: ${path}`);
    assert.equal(typeof project.value.error.message, 'string');
    assert.equal((await h.api('/api/directories?path=' + encodeURIComponent(path))).status, status, `directory: ${path}`);
  }
  for (const body of [{}, { path: null }, { path: 42 }, { path: '' }, null]) {
    assert.equal((await h.api('/api/projects', { method: 'POST', body })).status, 400);
  }
  assert.equal((await h.api('/api/projects', { method: 'POST', rawBody: '{}' , headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.deepEqual((await h.api('/api/projects')).value.projects, []);
  assert.equal(h.fake.messages.length, 0);
});

test('concurrent project additions and thread saves survive restart without losing metadata', async t => {
  const h = await fixture(t);
  const paths = Array.from({ length: 8 }, (_, index) => join(h.workspace, `project-${index}`));
  await Promise.all(paths.map(path => mkdir(path)));
  const alias = join(h.root, 'first-project-link');
  await symlink(paths[0], alias, 'dir');
  const additions = [...paths, alias, paths[0]].map(path => h.api('/api/projects', { method: 'POST', body: { path } }));
  const creations = [h.create(), h.create({ cwd: paths[0] }), h.create({ cwd: paths[1] })];
  await Promise.all([...additions, ...creations]);
  const results = await Promise.all(additions);
  assert.deepEqual(results.filter(result => result.value.project?.path === paths[0]).map(result => result.status).sort(), [200, 200, 201]);
  assert.equal(results.filter(result => result.status === 201).length, paths.length);
  const before = (await h.api('/api/projects')).value.projects;
  assert.equal(before.length, paths.length);
  assert.deepEqual(new Set(before.map(project => project.path)), new Set(paths));
  const threads = await Promise.all(creations);
  await h.restart();
  assert.deepEqual((await h.api('/api/projects')).value.projects, before, 'persisted addition order is stable');
  assert.deepEqual(JSON.parse(await readFile(join(h.dataDir, 'projects.json'), 'utf8')), before);
  const restored = (await h.api('/api/threads')).value.threads;
  assert.deepEqual(new Map(restored.map(thread => [thread.id, thread.cwd])), new Map(threads.map(thread => [thread.id, thread.cwd])));
  assert.equal((await stat(join(h.dataDir, 'projects.json'))).mode & 0o777, 0o600);
  assert.equal((await readdir(h.dataDir)).some(name => name.endsWith('.tmp')), false);
  assert.equal(h.fake.calls('thread/start').length, threads.length);
});

test('project persistence failure leaves memory unchanged and a retry can commit', async t => {
  const h = await fixture(t, { offline: true });
  const projectPath = join(h.root, 'retry-project');
  const registryPath = join(h.dataDir, 'projects.json');
  await mkdir(projectPath);
  await mkdir(registryPath); // An occupied destination makes the atomic replacement fail on every user account.
  const stream = await h.events();
  const failed = await h.api('/api/projects', { method: 'POST', body: { path: projectPath } });
  assert.equal(failed.status, 500);
  assert.equal(typeof failed.value.error.message, 'string');
  assert.deepEqual((await h.api('/api/projects')).value.projects, []);
  await rm(registryPath, { recursive: true });
  const retried = await h.api('/api/projects', { method: 'POST', body: { path: projectPath } });
  assert.equal(retried.status, 201);
  const event = await stream.waitFor(event => event.method === 'workbench/projects');
  assert.deepEqual(event.params.projects, [retried.value.project]);
  assert.equal(stream.events.filter(event => event.method === 'workbench/projects').length, 1);
  await h.restart();
  assert.deepEqual((await h.api('/api/projects')).value.projects, [retried.value.project]);
  assert.equal((await h.api('/api/projects', { method: 'POST', body: { path: projectPath } })).status, 200);
});

test('offline project pins publish only committed preferences, retain order, and survive restart', async t => {
  const h = await fixture(t, { offline: true });
  const paths = ['A', 'B'].map(name => join(h.workspace, name));
  await Promise.all(paths.map(path => mkdir(path)));
  for (const path of paths) assert.equal((await h.api('/api/projects', { method: 'POST', body: { path } })).status, 201);
  const alias = join(h.root, 'project-B-alias');
  await symlink(paths[1], alias, 'dir');
  const before = await readFile(join(h.dataDir, 'projects.json'), 'utf8');
  const stream = await h.events();
  const first = await h.api('/api/projects/pin', { method: 'POST', body: { path: alias, pinned: true } });
  assert.equal(first.status, 200);
  assert.deepEqual(first.value.pinnedProjects, [paths[1]]);
  const event = await stream.waitFor(event => event.method === 'workbench/sidebar');
  assert.deepEqual(event.params.pinnedProjects, [paths[1]]);
  assert.deepEqual(JSON.parse(await readFile(join(h.dataDir, 'sidebar.json'), 'utf8')), event.params);
  await h.api('/api/projects/pin', { method: 'POST', body: { path: paths[0], pinned: true } });
  await h.api('/api/projects/pin', { method: 'POST', body: { path: paths[1], pinned: true } });
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [paths[1], paths[0]], 'repeated pinning retains the original insertion order');
  assert.equal(await readFile(join(h.dataDir, 'projects.json'), 'utf8'), before);
  assert.equal(h.fake.messages.length, 0, 'project pins work without opening a Codex session');
  await h.restart();
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [paths[1], paths[0]]);
  await rm(paths[1], { recursive: true });
  assert.equal((await h.api('/api/projects/pin', { method: 'POST', body: { path: paths[1], pinned: false } })).status, 200, 'a missing directory can still be unpinned');
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [paths[0]]);
  assert.equal((await stat(join(h.dataDir, 'sidebar.json'))).mode & 0o777, 0o600);
});

test('project pin failures retain the saved state and concurrent thread pins preserve both preferences', async t => {
  const h = await fixture(t);
  const projectPath = join(h.workspace, 'pinned-project');
  await mkdir(projectPath);
  await h.api('/api/projects', { method: 'POST', body: { path: projectPath } });
  const thread = await h.create();
  const sidebarPath = join(h.dataDir, 'sidebar.json');
  await mkdir(sidebarPath);
  const stream = await h.events();
  const failed = await h.api('/api/projects/pin', { method: 'POST', body: { path: projectPath, pinned: true } });
  assert.equal(failed.status, 500);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, []);
  assert.equal(stream.events.some(event => event.method === 'workbench/sidebar'), false);
  await rm(sidebarPath, { recursive: true });
  const results = await Promise.all([
    h.api('/api/projects/pin', { method: 'POST', body: { path: projectPath, pinned: true } }),
    h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } }),
  ]);
  assert.ok(results.every(result => result.status === 200));
  await mkdir(sidebarPath + '.tmp');
  const failedUnpin = await h.api('/api/projects/pin', { method: 'POST', body: { path: projectPath, pinned: false } });
  assert.equal(failedUnpin.status, 500);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [projectPath]);
  assert.deepEqual(JSON.parse(await readFile(sidebarPath, 'utf8')).pinnedProjects, [projectPath]);
  await rm(sidebarPath + '.tmp', { recursive: true });
  await h.restart();
  const sidebar = (await h.api('/api/sidebar')).value;
  assert.deepEqual(sidebar.pinnedProjects, [projectPath]);
  assert.deepEqual(sidebar.pinnedThreads.map(value => value.id), [thread.id]);
  assert.deepEqual(JSON.parse(await readFile(sidebarPath, 'utf8')).pinnedProjects, [projectPath]);
  assert.equal((await readdir(h.dataDir)).some(name => name.endsWith('.tmp')), false);
});

test('project pin Undo restores the original neighbour while preserving concurrent additions and restart state', async t => {
  const h = await fixture(t, { offline: true });
  const [a, b, c, d] = ['A', 'B', 'C', 'D'].map(name => join(h.workspace, name));
  for (const path of [a, b, c, d]) { await mkdir(path); await h.api('/api/projects', { method: 'POST', body: { path } }); }
  const pin = (path, pinned, beforePath) => h.api('/api/projects/pin', { method: 'POST', body: { path, pinned, ...(beforePath !== undefined ? { beforePath } : {}) } });
  for (const path of [a, b, c]) assert.equal((await pin(path, true)).status, 200);
  await pin(b, false);
  assert.ok((await Promise.all([pin(d, true), pin(b, true, c)])).every(result => result.status === 200));
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [a, b, c, d]);
  await h.restart();
  assert.equal((await h.api('/api/status')).value.sidebarHistorySupported, true);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [a, b, c, d]);
  await pin(b, false); await pin(c, false); await pin(b, true, c);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [a, d, b], 'a removed neighbour falls back to the end');
  await pin(b, true, a);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [b, a, d]);
  assert.equal(h.fake.messages.length, 0);
});

test('chat pin Undo restores order without overwriting concurrent chat and project pins', async t => {
  const h = await fixture(t), chats = [];
  for (let i = 0; i < 4; i++) chats.push(await h.create());
  const [a, b, c, d] = chats.map(thread => thread.id);
  const pin = (id, pinned, beforeThreadId) => h.api(`/api/threads/${id}/pin`, { method: 'POST', body: { pinned, ...(beforeThreadId !== undefined ? { beforeThreadId } : {}) } });
  for (const id of [a, b, c]) assert.equal((await pin(id, true)).status, 200);
  await pin(b, false); await h.api('/api/projects', { method: 'POST', body: { path: h.workspace } });
  const results = await Promise.all([pin(d, true), pin(b, true, c), h.api('/api/projects/pin', { method: 'POST', body: { path: h.workspace, pinned: true } })]);
  assert.ok(results.every(result => result.status === 200));
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedThreads.map(thread => thread.id), [a, b, c, d]);
  await pin(d, true, b); await h.restart();
  const sidebar = (await h.api('/api/sidebar')).value;
  assert.deepEqual(sidebar.pinnedThreads.map(thread => thread.id), [a, d, b, c]);
  assert.deepEqual(sidebar.pinnedProjects, [h.workspace]);
  assert.equal(h.fake.messages.some(message => ['turn/start', 'turn/steer'].includes(message.method)), false);
  for (const beforeThreadId of [12, '', a]) assert.equal((await pin(a, true, beforeThreadId)).status, 400);
  for (const beforePath of [12, 'relative', h.workspace]) {
    assert.equal((await h.api('/api/projects/pin', { method: 'POST', body: { path: h.workspace, pinned: true, beforePath } })).status, 400);
  }
});

test('project pins validate input and require an explicitly registered project', async t => {
  const h = await fixture(t, { offline: true });
  for (const body of [null, {}, { path: h.workspace }, { path: h.workspace, pinned: 'true' }, { path: 'relative', pinned: true }]) {
    assert.equal((await h.api('/api/projects/pin', { method: 'POST', body })).status, 400);
  }
  assert.equal((await h.api('/api/projects/pin', { method: 'POST', body: { path: h.workspace, pinned: true } })).status, 404);
  await h.restart(async () => { await writeFile(join(h.dataDir, 'sidebar.json'), JSON.stringify({ pinnedThreads: [] })); });
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedProjects, [], 'old sidebar preferences remain readable');
  assert.equal(h.fake.messages.length, 0);
});

test('adding projects preserves old thread records and new threads use the selected canonical cwd', async t => {
  const h = await fixture(t);
  const legacyPath = join(h.root, 'legacy-workspace');
  const alias = join(h.root, 'legacy-link');
  await mkdir(legacyPath);
  await symlink(legacyPath, alias, 'dir');
  const old = await h.create({ cwd: legacyPath });
  const original = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  await h.restart();
  assert.deepEqual((await h.api('/api/projects')).value.projects, []);
  assert.equal((await h.api(`/api/threads/${old.id}`)).status, 200);
  assert.equal((await h.api('/api/projects', { method: 'POST', body: { path: alias } })).status, 201);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), original, 'adding a project does not migrate or rewrite old thread records');
  const selected = await h.create({ cwd: alias });
  assert.equal(selected.cwd, legacyPath);
  assert.equal(h.fake.calls('thread/start').at(-1).params.cwd, legacyPath);
  assert.equal((await h.api(`/api/threads/${selected.id}/turns`, { method: 'POST', body: { text: 'project scoped input' } })).status, 200);
  assert.equal(h.fake.calls('turn/start').at(-1).params.threadId, selected.id);
  const defaults = await h.create();
  assert.equal(defaults.cwd, h.workspace);
  assert.equal((await h.api('/api/threads')).value.threads.find(thread => thread.id === old.id).cwd, legacyPath);
});

test('a temporarily missing project remains registered and new threads report its missing directory', async t => {
  const h = await fixture(t);
  const projectPath = join(h.root, 'temporarily-missing');
  await mkdir(projectPath);
  const added = await h.api('/api/projects', { method: 'POST', body: { path: projectPath } });
  assert.equal(added.status, 201);
  await rm(projectPath, { recursive: true });
  const count = h.fake.calls('thread/start').length;
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { cwd: projectPath } })).status, 404);
  assert.equal(h.fake.calls('thread/start').length, count);
  await h.restart();
  assert.deepEqual((await h.api('/api/projects')).value.projects, [added.value.project]);
});

test('Codex history uses bounded metadata pages, exact cwd filtering, and opaque cursors', async t => {
  const h = await fixture(t);
  const sources = ['cli', 'vscode', 'exec', 'appServer', 'unknown'];
  for (let index = 0; index < 55; index++) {
    const thread = fixtureThread(`history-${index}`, h.workspace, { source: sources[index % sources.length],
      name: `Historical thread ${index}`, updatedAt: 1_800_000_000 + index, modelProvider: index % 2 ? 'provider-a' : 'provider-b' });
    h.fake.threads.set(thread.id, thread);
  }
  const missingCwd = join(h.root, 'project-directory-no-longer-present');
  h.fake.threads.set('missing-cwd-history', fixtureThread('missing-cwd-history', missingCwd));
  const first = await h.api('/api/threads?cwd=' + encodeURIComponent(h.workspace));
  assert.equal(first.status, 200);
  assert.equal(first.value.threads.length, 50);
  assert.equal(first.value.threads[0].id, 'history-54');
  assert.ok(first.value.threads.every(thread => thread.cwd === h.workspace && !Object.hasOwn(thread, 'turns')));
  assert.ok(first.value.nextCursor);
  const second = await h.api('/api/threads?cwd=' + encodeURIComponent(h.workspace) + '&cursor=' + encodeURIComponent(first.value.nextCursor));
  assert.equal(second.status, 200);
  assert.equal(second.value.threads.length, 5);
  assert.equal(second.value.nextCursor, null);
  assert.equal(new Set([...first.value.threads, ...second.value.threads].map(thread => thread.id)).size, 55);
  const expected = { cwd: h.workspace, limit: 50, sortKey: 'updated_at', sortDirection: 'desc',
    modelProviders: [], useStateDbOnly: true, sourceKinds: sources };
  const [initialCall, nextCall] = h.fake.calls('thread/list');
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(initialCall.params[key], value, key);
  assert.equal(nextCall.params.cursor, first.value.nextCursor);
  assert.equal(h.fake.calls('thread/read').length + h.fake.calls('thread/resume').length, 0, 'listing metadata does not open or resume history');
  const absent = await h.api('/api/threads?cwd=' + encodeURIComponent(missingCwd));
  assert.equal(absent.status, 200);
  assert.deepEqual(absent.value.threads.map(thread => thread.id), ['missing-cwd-history']);
  const count = h.fake.calls('thread/list').length;
  assert.equal((await h.api('/api/threads?cwd=relative-path')).status, 400);
  assert.equal(h.fake.calls('thread/list').length, count);
  assert.equal((await readdir(h.dataDir)).includes('threads.json'), false, 'remote metadata is not persisted as local registration');
});

test('history metadata preserves native numeric recency in seconds without persisting runtime fields', async t => {
  const h = await fixture(t);
  const local = await h.create();
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const at = 1_900_000_000.125;
  h.fake.threads.get(local.id).recencyAt = at;
  for (const [id, recencyAt] of [['zero', 0], ['null', null], ['missing', undefined], ['text', 'PRIVATE_RECENCY']]) {
    h.fake.threads.set(id, fixtureThread(id, h.workspace, { recencyAt }));
  }
  const listing = await h.api('/api/threads');
  assert.equal(listing.status, 200);
  assert.equal(listing.value.threads.find(thread => thread.id === local.id).recencyAt, at);
  assert.equal(listing.value.threads.find(thread => thread.id === 'zero').recencyAt, 0);
  for (const id of ['null', 'missing', 'text']) {
    assert.equal(Object.hasOwn(listing.value.threads.find(thread => thread.id === id), 'recencyAt'), false, id);
  }
  assert.equal(h.fake.calls('thread/read').length, 0, 'projecting recency does not hydrate history');
  assert.equal((await h.api(`/api/threads/${local.id}`)).value.thread.recencyAt, at);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('native read-state availability belongs to each list page, including empty pages and offline cache', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const thread = fixtureThread('availability-row', h.workspace);
  const receipt = { revision: 'available-page', firstUnread: { type: 'threadStart' } };
  const scenarios = [
    { label: 'missing', available: false },
    { label: 'null', readStates: null, available: false },
    { label: 'empty-map', readStates: {}, available: true },
    { label: 'null-row', readStates: { [thread.id]: null }, available: true },
    { label: 'receipt', readStates: { [thread.id]: receipt }, available: true },
  ];
  for (const empty of [false, true]) for (const scenario of scenarios) {
    const page = { data: empty ? [] : [thread], nextCursor: null,
      ...(Object.hasOwn(scenario, 'readStates') ? { readStates: scenario.readStates } : {}) };
    h.fake.handlers.set('thread/list', () => page);
    const result = await h.api('/api/threads');
    assert.equal(result.status, 200);
    assert.equal(result.value.readStatesAvailable, scenario.available, `${scenario.label}, empty=${empty}`);
    if (!empty) {
      const expected = scenario.readStates === null ? null : scenario.readStates?.[thread.id];
      assert.deepEqual(result.value.threads[0].readState, expected, scenario.label);
      assert.equal(Object.hasOwn(result.value.threads[0], 'readState'), expected !== undefined, scenario.label);
    }
  }
  h.fake.handlers.set('thread/list', params => params.cursor
    ? { data: [], nextCursor: null, readStates: null }
    : { data: [thread], nextCursor: 'availability-next', readStates: { [thread.id]: receipt } });
  assert.equal((await h.api('/api/threads')).value.readStatesAvailable, true);
  const next = await h.api('/api/threads?cursor=availability-next');
  assert.equal(next.value.readStatesAvailable, false, 'an earlier page or cached receipt cannot make an unavailable empty page available');
  assert.deepEqual(next.value.threads, []);
  const local = await h.create();
  const stream = await h.events();
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  const offline = await h.api('/api/threads');
  assert.equal(offline.value.readStatesAvailable, false);
  assert.deepEqual(offline.value.threads.map(thread => thread.id), [local.id]);
  assert.equal((await h.api('/api/threads?cwd=' + encodeURIComponent(join(h.root, 'empty-cwd')))).value.readStatesAvailable, false);
});

test('the first history page merges local IDs with fresh upstream metadata and later pages stay separate', async t => {
  const h = await fixture(t);
  const local = await h.create();
  const notYetIndexed = await h.create();
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const updated = { ...h.fake.threads.get(local.id), name: 'Codex renamed this thread', updatedAt: 1_900_000_002,
    status: { type: 'active', activeFlags: [] } };
  const history = fixtureThread('upstream-history', h.workspace, { source: 'vscode', name: 'Original Codex history', updatedAt: 1_900_000_003 });
  const older = fixtureThread('older-history', h.workspace, { source: 'cli', updatedAt: 1_600_000_000 });
  const child = fixtureThread('excluded-parented-thread', h.workspace, { source: 'cli', parentThreadId: history.id, updatedAt: 2_000_000_000 });
  h.fake.handlers.set('thread/list', params => params.cursor
    ? { data: [older], nextCursor: null, backwardsCursor: null }
    : { data: [updated, history, child], nextCursor: 'older-thread-page', backwardsCursor: null });
  const first = await h.api('/api/threads');
  assert.equal(first.status, 200);
  assert.deepEqual(first.value.threads.map(thread => thread.id), [history.id, local.id, notYetIndexed.id]);
  const merged = first.value.threads.find(thread => thread.id === local.id);
  assert.equal(merged.name, updated.name);
  assert.deepEqual(merged.status, updated.status);
  const second = await h.api('/api/threads?cursor=' + first.value.nextCursor);
  assert.deepEqual(second.value.threads.map(thread => thread.id), [older.id], 'local fallback IDs are added only to the first page');
  assert.equal(second.value.nextCursor, null);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before, 'remote titles and IDs do not rewrite the local registry');
});

test('online history errors propagate while offline first pages fall back and offline pagination returns 503', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const local = await h.create();
  const original = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const remote = fixtureThread('remote-unavailable-later', h.workspace);
  h.fake.threads.set(remote.id, remote);
  assert.equal((await h.api('/api/threads')).value.threads.length, 2);
  h.fake.handlers.set('thread/list', () => { const error = new Error('Fixture history database unavailable'); error.code = -32010; throw error; });
  const failed = await h.api('/api/threads');
  assert.equal(failed.status, 502);
  assert.equal(failed.value.error.code, -32010);
  const stream = await h.events();
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  const offline = await h.api('/api/threads?cwd=' + encodeURIComponent(h.workspace));
  assert.equal(offline.status, 200);
  assert.ok(offline.value.error);
  assert.deepEqual(offline.value.threads.map(thread => thread.id), [local.id]);
  const other = await h.api('/api/threads?cwd=' + encodeURIComponent(join(h.root, 'different-project')));
  assert.deepEqual(other.value.threads, []);
  assert.equal((await h.api('/api/threads?cursor=older-remote-page')).status, 503);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), original);
});

test('saved history IDs are validated by read and every read-only route avoids resume', async t => {
  const h = await fixture(t);
  await h.create();
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const command = commandItem('saved-tool', 'Codex-saved output', h.workspace);
  const turn = fixtureTurn('saved-turn', [command]);
  const history = fixtureThread('saved-history-selection', h.workspace, { source: 'vscode', model: 'original-model', reasoningEffort: 'high', turns: [turn] });
  h.fake.threads.set(history.id, history);
  const snapshot = await h.api(`/api/threads/${history.id}`);
  assert.equal(snapshot.status, 200);
  assert.equal(snapshot.value.thread.id, history.id);
  assert.equal(snapshot.value.turns[0].items[0].id, command.id);
  assert.equal((await h.api(`/api/threads/${history.id}/items?turnId=${turn.id}`)).status, 200);
  assert.equal((await h.api(`/api/threads/${history.id}/items/${command.id}/output?turnId=${turn.id}`)).value.text, command.aggregatedOutput);
  assert.ok(h.fake.calls('thread/read').some(call => call.params.threadId === history.id && call.params.includeTurns === false));
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(h.fake.calls('turn/start').length, 0);
  assert.equal(h.fake.calls('thread/name/set').length, 0);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before);
  const invalidThreads = [
    fixtureThread('source-only-child', h.workspace, { source: { subAgent: 'review' } }),
    fixtureThread('parent-only-child', h.workspace, { source: 'cli', parentThreadId: 'parent' }),
  ];
  for (const invalid of invalidThreads) {
    h.fake.threads.set(invalid.id, invalid);
    assert.equal((await h.api(`/api/threads/${invalid.id}`)).status, 404);
    assert.equal((await h.api(`/api/threads/${invalid.id}/turns`, { method: 'POST', body: { text: 'do not execute' } })).status, 404);
  }
  h.fake.handlers.set('thread/read', params => params.threadId === 'mismatched-id'
    ? { thread: fixtureThread('a-different-id', h.workspace) } : h.fake.defaultResult('thread/read', params));
  assert.equal((await h.api('/api/threads/mismatched-id')).status, 404);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('sending, steering, or interrupting discovered history resumes only the requested thread configuration', async t => {
  const h = await fixture(t);
  await h.create();
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const actions = [
    ['turns', { text: 'continue this history', clientUserMessageId: 'history-client-id' }],
    ['steer', { text: 'append to running history', turnId: 'existing-turn' }],
    ['interrupt', { turnId: 'existing-turn' }],
  ];
  for (const [action] of actions) {
    const history = fixtureThread(`history-${action}`, h.workspace, { source: 'cli', model: 'history-model', reasoningEffort: 'high',
      turns: [fixtureTurn('existing-turn', [], 'inProgress')] });
    h.fake.threads.set(history.id, history);
  }
  await h.api('/api/threads');
  assert.equal(h.fake.calls('thread/resume').length, 0);
  for (const [action, body] of actions) {
    const result = await h.api(`/api/threads/history-${action}/${action}`, { method: 'POST', body });
    assert.equal(result.status, 200, JSON.stringify(result.value));
  }
  assert.deepEqual(h.fake.calls('thread/resume').map(({ params: { config, ...params } }) => {
    assert.deepEqual(Object.keys(config), ['mcp_servers.codex_app'], 'resume overrides only the host tools connection');
    return params;
  }), actions.map(([action]) => ({ threadId: `history-${action}`, excludeTurns: true })));
  const started = h.fake.calls('turn/start')[0].params;
  assert.deepEqual(started.input, [{ type: 'text', text: actions[0][1].text, text_elements: [] }]);
  assert.equal(started.clientUserMessageId, 'history-client-id');
  assert.deepEqual(Object.keys(started).sort(), ['additionalContext', 'clientUserMessageId', 'input', 'threadId']);
  const context = started.additionalContext['agents-workbench-host'];
  assert.equal(context.kind, 'application');
  assert.ok(context.value.includes(h.fake.socketPath));
  assert.ok(context.value.includes("'--thread-id' 'history-turns'"));
  assert.match(context.value, /scripts\/set-thread-title\.mjs/);
  assert.match(context.value, /codex_app.*set_thread_title/);
  assert.ok(h.fake.calls('turn/steer').every(call => !Object.hasOwn(call.params, 'additionalContext')));
  assert.ok(h.fake.calls('turn/interrupt').every(call => !Object.hasOwn(call.params, 'additionalContext')));
  assert.equal(h.fake.calls('thread/name/set').length, 0, 'host context does not rename a thread by itself');
  assert.equal((await h.api('/api/threads/history-turns/steer', { method: 'POST', body: { text: 'one more instruction', turnId: 'existing-turn' } })).status, 200);
  assert.equal(h.fake.calls('thread/resume').length, actions.length, 'a confirmed resume is reused for this connection');
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before, 'acting on history does not register it as a workbench-created thread');
});

test('opening history enables its body and requests without subscribing to other listed history', async t => {
  const h = await fixture(t);
  const local = await h.create();
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const selected = fixtureThread('selected-history', h.workspace);
  const unselected = fixtureThread('unselected-history', h.workspace);
  h.fake.threads.set(selected.id, selected);
  h.fake.threads.set(unselected.id, unselected);
  await h.api('/api/threads');
  const stream = await h.events();
  const question = (id, threadId) => ({ id, method: 'item/tool/requestUserInput', params: {
    threadId, turnId: 'active-turn', itemId: id, questions: [], isBlocking: true, autoResolutionMs: null,
  } });
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: selected.id, turnId: 'active-turn', itemId: 'before-open', delta: 'not opened yet' } });
  h.fake.send(question('question-before-open', selected.id));
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: local.id, turnId: 'local-turn', itemId: 'barrier', delta: 'barrier' } });
  await stream.waitFor(event => event.params.itemId === 'barrier');
  assert.equal(stream.events.some(event => event.params.itemId === 'before-open' || event.params.params?.itemId === 'question-before-open'), false);
  assert.equal((await h.api(`/api/threads/${selected.id}`)).status, 200);
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: selected.id, turnId: 'active-turn', itemId: 'after-open', delta: 'selected body now visible' } });
  h.fake.send(question('selected-question', selected.id));
  h.fake.send(question('unselected-question', unselected.id));
  h.fake.send({ method: 'turn/completed', params: { threadId: selected.id, turn: fixtureTurn('active-turn') } });
  await stream.waitFor(event => event.params.itemId === 'after-open');
  const request = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'selected-question')).params;
  await stream.waitFor(event => event.method === 'turn/completed' && event.params.threadId === selected.id);
  const snapshot = await h.api(`/api/threads/${selected.id}`);
  assert.deepEqual(snapshot.value.requests, [request]);
  assert.equal(stream.events.some(event => event.params.params?.itemId === 'unselected-question'), false);
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before, 'history completion events do not change local registration');
});

test('reconnecting re-reads saved history and resumes again only on the next explicit action', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const history = fixtureThread('history-across-connections', h.workspace, { source: 'exec', name: 'Before reconnect',
    turns: [fixtureTurn('running-turn', [], 'inProgress')] });
  h.fake.threads.set(history.id, history);
  const initial = await h.api(`/api/threads/${history.id}`);
  assert.equal(initial.status, 200);
  assert.equal(initial.value.liveUpdates, false);
  let releaseResume;
  h.fake.handlers.set('thread/resume', params => new Promise(resolve => {
    releaseResume = () => resolve(h.fake.defaultResult('thread/resume', params));
  }));
  const initialAction = h.api(`/api/threads/${history.id}/steer`, { method: 'POST', body: { text: 'initial instruction', turnId: 'running-turn' } });
  await h.fake.waitForCall('thread/resume');
  const whileResuming = await h.api(`/api/threads/${history.id}`);
  assert.equal(whileResuming.value.liveUpdates, false, 'a pending resume is not a confirmed live subscription');
  releaseResume();
  assert.equal((await initialAction).status, 200);
  h.fake.handlers.delete('thread/resume');
  assert.equal(h.fake.calls('thread/resume').length, 1);
  assert.equal((await h.api(`/api/threads/${history.id}`)).value.liveUpdates, true);
  const stream = await h.events();
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  history.name = 'After reconnect';
  assert.equal((await h.api('/api/connect', { method: 'POST', body: {} })).status, 200);
  const refreshed = await h.api(`/api/threads/${history.id}`);
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.value.thread.name, 'After reconnect');
  assert.equal(refreshed.value.liveUpdates, false);
  assert.equal(h.fake.calls('thread/resume').length, 1, 'refreshing after reconnect remains read-only');
  assert.equal(h.fake.calls('turn/steer').length, 1, 'the earlier action was not replayed');
  assert.equal((await h.api(`/api/threads/${history.id}/interrupt`, { method: 'POST', body: { turnId: 'running-turn' } })).status, 200);
  assert.equal(h.fake.calls('thread/resume').length, 2);
  await h.restart();
  assert.equal((await h.api(`/api/threads/${history.id}`)).status, 200, 'a saved selection is rediscovered after restarting the workbench');
  const stored = (await readdir(h.dataDir)).includes('threads.json')
    ? JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8')) : [];
  assert.deepEqual(stored, []);
});

test('unknown and subagent threads are rejected while unopened history events remain private', async t => {
  const h = await fixture(t);
  const privateThread = fixtureThread('unopened-history', h.workspace);
  const child = fixtureThread('child-thread', h.workspace, { source: { subAgent: 'review' }, parentThreadId: 'parent-thread' });
  h.fake.threads.set(child.id, child);
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  h.fake.threads.set(privateThread.id, privateThread);
  await h.api('/api/threads'); // Discovery in the list does not subscribe to historical message bodies.
  const owned = await h.create();
  const stream = await h.events();
  await stream.waitFor(event => event.method === 'workbench/resync');
  for (const [path, method, body] of [
    ['/api/threads/child-thread', 'GET'],
    ['/api/threads/child-thread/items?turnId=t', 'GET'],
    ['/api/threads/child-thread/items/item/output?turnId=t', 'GET'],
    ['/api/threads/child-thread/turns', 'POST', { text: 'do not execute' }],
    ['/api/threads/child-thread/steer', 'POST', { text: 'do not execute', turnId: 't' }],
    ['/api/threads/child-thread/interrupt', 'POST', { turnId: 't' }],
  ]) assert.equal((await h.api(path, { method, body })).status, 404, path);
  const missing = await h.api('/api/threads/not-found');
  assert.equal(missing.status, 404);
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(h.fake.calls('turn/start').length + h.fake.calls('turn/steer').length + h.fake.calls('turn/interrupt').length, 0);
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: privateThread.id, turnId: 't', itemId: 'unopened', delta: 'private fixture text' } });
  h.fake.send({ id: 'private-question', method: 'item/tool/requestUserInput', params: { threadId: privateThread.id, questions: [] } });
  h.fake.send(titleCall('private-title', privateThread.id, { title: 'Must remain unopened' }));
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: owned.id, itemId: 'visible', delta: 'visible fixture text' } });
  await stream.waitFor(event => event.params.itemId === 'visible');
  assert.equal(stream.events.some(event => JSON.stringify(event).includes('private fixture text')), false);
  assert.equal(stream.events.some(event => event.method === 'workbench/request' && event.params.params.threadId === privateThread.id), false);
  assert.equal((await h.api('/api/requests/private-question', { method: 'POST', body: { result: { answers: {} } } })).status, 409);
  assert.equal(h.fake.calls('thread/name/set').length, 0);
  assert.equal(h.fake.messages.some(message => !message.method && message.id === 'private-title'), false);
  assert.ok(h.fake.calls('thread/list').length > 0, 'history metadata is discovered without opening its body');
});

test('agent preview forwards child notifications only after opening history and never handles its requests', async t => {
  const h = await fixture(t), parent = await h.create(), stream = await h.events();
  h.fake.threads.set('preview-child', fixtureThread('preview-child', h.workspace, {
    parentThreadId: parent.id, source: { subAgent: {} }, agentNickname: 'Ada',
  }));
  const path = `/api/threads/${parent.id}/agents/preview-child`;
  assert.equal((await h.api(path)).status, 200);
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: 'preview-child', itemId: 'private', delta: 'metadata is not a content subscription' } });
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: parent.id, itemId: 'barrier', delta: 'ready' } });
  await stream.waitFor(event => event.params.itemId === 'barrier');
  assert.equal(stream.events.some(event => event.params.threadId === 'preview-child'), false);

  assert.equal((await h.api(path + '?view=history')).status, 200);
  h.fake.send({ method: 'item/started', params: { threadId: 'preview-child', turnId: 'child-turn',
    item: commandItem('preview-shell', 'x'.repeat(21_000), h.workspace) } });
  const event = await stream.waitFor(event => event.params.item?.id === 'preview-shell');
  assert.equal(event.params.item.aggregatedOutput.length, 20_000);
  assert.equal(event.params.item.outputTruncated, true);
  h.fake.send({ id: 'preview-question', method: 'item/tool/requestUserInput', params: { threadId: 'preview-child', questions: [] } });
  h.fake.send(titleCall('preview-title', 'preview-child', { title: 'Must remain read-only' }));
  h.fake.send({ method: 'thread/status/changed', params: { threadId: 'preview-child', status: { type: 'idle' } } });
  await stream.waitFor(event => event.method === 'thread/status/changed' && event.params.threadId === 'preview-child');
  assert.equal(stream.events.some(event => event.method === 'workbench/request' && event.params.params.threadId === 'preview-child'), false);
  assert.equal(h.fake.messages.some(message => !message.method && ['preview-question', 'preview-title'].includes(message.id)), false);
  assert.equal((await h.api('/api/requests/preview-question', { method: 'POST', body: { result: { answers: {} } } })).status, 409);
  assert.equal((await h.api('/api/threads/preview-child')).status, 404);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('thread/name/set').length, 0);
});

test('the host title tool changes the Codex name, broadcasts it, and persists it across restart', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const owned = await h.create();
  const stream = await h.events();
  const title = '🛠️ AGENTS · 验证真实标题';
  h.fake.send(titleCall('rename-owned', owned.id, { title: `  ${title}  `, threadId: owned.id }));
  const reply = await h.fake.waitFor(message => !message.method && message.id === 'rename-owned');
  assert.deepEqual(reply.result, { success: true, contentItems: [{ type: 'inputText', text: JSON.stringify({ threadId: owned.id, title }) }] });
  assert.deepEqual(h.fake.calls('thread/name/set').map(call => call.params), [{ threadId: owned.id, name: title }]);
  assert.equal(h.fake.threads.get(owned.id).name, title);
  await stream.waitFor(event => event.method === 'thread/name/updated' && event.params.threadName === title);
  assert.equal(stream.events.some(event => event.method === 'workbench/request'), false, 'automatic host operations never open an approval card');
  assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, []);
  await h.restart(); // Shutdown drains the atomic registry write triggered by the name event.
  const stored = JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'));
  assert.equal(stored.find(thread => thread.id === owned.id).name, title);
  const restored = await h.events();
  h.fake.disconnect();
  await restored.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  assert.equal((await h.api('/api/threads')).value.threads.find(thread => thread.id === owned.id).name, title,
    'the persisted name is available even when Codex cannot refresh metadata');
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('host title validation rejects invalid arguments and cross-thread targets before sending an RPC', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const other = await h.create();
  const stream = await h.events();
  const invalid = [null, [], 'title', {}, { title: 42 }, { title: '' }, { title: '  ' },
    { title: 'a\nb' }, { title: 'a\tb' }, { title: 'a\0b' }, { title: 'x'.repeat(201) },
    { title: 'valid', extra: true }, { title: 'valid', threadId: other.id }];
  for (const [index, args] of invalid.entries()) {
    const id = `invalid-title-${index}`;
    h.fake.send(titleCall(id, owned.id, args));
    const reply = await h.fake.waitFor(message => !message.method && message.id === id);
    assert.equal(reply.result.success, false, id);
    assert.equal(reply.result.contentItems.length, 1);
    assert.equal(reply.result.contentItems[0].type, 'inputText');
    const failure = JSON.parse(reply.result.contentItems[0].text);
    assert.equal(typeof failure.error, 'string');
    assert.equal(failure.uncertain, false);
  }
  assert.equal(h.fake.calls('thread/name/set').length, 0);
  assert.equal(h.fake.threads.get(owned.id).name, null);
  assert.equal(h.fake.threads.get(other.id).name, null);
  assert.equal(stream.events.some(event => event.method === 'workbench/request'), false);
  for (const [id, overrides] of [['foreign-namespace', { namespace: 'another_host' }], ['another-tool', { tool: 'another_tool' }]]) {
    h.fake.send(titleCall(id, owned.id, { title: 'not a host title call' }, overrides));
  }
  h.fake.send({ method:'thread/status/changed', params:{ threadId:owned.id, status:{type:'active',activeFlags:[]} } });
  await stream.waitFor(event => event.method === 'thread/status/changed');
  assert.equal(stream.events.some(event => event.method === 'workbench/request'), false, 'host tools do not create human approval cards');
  assert.equal((await h.api(`/api/threads/${owned.id}`)).value.requests.length, 0);
  assert.deepEqual((await h.api('/api/status')).value.pendingRequests, {revision:0,requests:[]});
  assert.equal(h.fake.messages.some(message => !message.method && ['foreign-namespace','another-tool'].includes(message.id)), false,
    'the observer does not execute or answer another host tool');
  assert.equal(h.fake.calls('thread/name/set').length, 0);
});

test('an opened historical thread can use the host title tool without resuming or local registration', async t => {
  const h = await fixture(t);
  const history = fixtureThread('history-with-title-tool', h.workspace, { source: 'cli', name: 'Before' });
  h.fake.threads.set(history.id, history);
  assert.equal((await h.api(`/api/threads/${history.id}`)).status, 200);
  const stream = await h.events();
  h.fake.send(titleCall('rename-history', history.id, { title: 'After' }));
  const reply = await h.fake.waitFor(message => !message.method && message.id === 'rename-history');
  assert.equal(reply.result.success, true);
  await stream.waitFor(event => event.method === 'thread/name/updated' && event.params.threadName === 'After');
  assert.equal((await h.api(`/api/threads/${history.id}`)).value.thread.name, 'After');
  assert.equal(h.fake.threads.get(history.id).name, 'After');
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  assert.equal((await readdir(h.dataDir)).includes('threads.json'), false);
  assert.equal(stream.events.some(event => event.method === 'workbench/request'), false);
});

for (const failure of ['rejection', 'timeout']) {
  test(`a host title ${failure} reports failure without claiming that the rename succeeded`, async t => {
    const h = await fixture(t, { rpcTimeout: 150 });
    const owned = await h.create();
    h.fake.handlers.set('thread/name/set', params => {
      if (failure === 'timeout') {
        h.fake.defaultResult('thread/name/set', params); // The name was written, but its acknowledgment was lost.
        return NO_REPLY;
      }
      const error = new Error('Fixture name storage unavailable');
      error.code = -32010;
      throw error;
    });
    h.fake.send(titleCall(`rename-${failure}`, owned.id, { title: 'Requested name' }));
    const reply = await h.fake.waitFor(message => !message.method && message.id === `rename-${failure}`);
    assert.equal(reply.result.success, false);
    const result = JSON.parse(reply.result.contentItems[0].text);
    assert.equal(result.uncertain, failure === 'timeout');
    if (failure === 'rejection') assert.equal(result.error, 'Fixture name storage unavailable');
    else assert.match(result.error, /待确认/);
    assert.equal(h.fake.threads.get(owned.id).name, failure === 'timeout' ? 'Requested name' : null);
    assert.equal(h.fake.calls('thread/name/set').length, 1, 'rename operations are not retried automatically');
    assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, []);
  });
}

test('a late host-tool failure from a closed connection cannot answer a reused request ID', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const owned = await h.create();
  const stream = await h.events();
  let releaseFailure;
  const gate = new Promise(resolve => { releaseFailure = resolve; });
  t.after(() => releaseFailure());
  let failureReady;
  const failed = new Promise(resolve => { failureReady = resolve; });
  const request = h.app.connection.request.bind(h.app.connection);
  let firstRename = true;
  let delayed;
  h.app.connection.request = (...args) => {
    const pending = request(...args);
    if (args[0] !== 'thread/name/set' || !firstRename) return pending;
    firstRename = false;
    delayed = pending.catch(async cause => {
      failureReady();
      await gate; // Hold the old operation's completion until another connection uses the same upstream ID.
      throw cause;
    });
    return delayed;
  };
  h.fake.handlers.set('thread/name/set', params => params.name === 'Old connection' ? NO_REPLY : h.fake.defaultResult('thread/name/set', params));
  h.fake.send(titleCall('reused-title-id', owned.id, { title: 'Old connection' }));
  await h.fake.waitForCall('thread/name/set');
  h.fake.disconnect();
  await failed;
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  assert.equal((await h.api('/api/connect', { method: 'POST', body: {} })).status, 200);
  h.fake.send(titleCall('reused-title-id', owned.id, { title: 'New connection' }));
  const reply = await h.fake.waitFor(message => !message.method && message.id === 'reused-title-id');
  assert.equal(reply.result.success, true);
  assert.deepEqual(JSON.parse(reply.result.contentItems[0].text), { threadId: owned.id, title: 'New connection' });
  releaseFailure();
  await assert.rejects(delayed);
  await h.api('/api/status'); // Let the old tool handler finish before checking for an unwanted second answer.
  assert.equal(h.fake.messages.filter(message => !message.method && message.id === 'reused-title-id').length, 1);
  assert.equal(h.fake.calls('thread/name/set').length, 2, 'the old operation is not replayed during reconnect');
  assert.equal(h.fake.threads.get(owned.id).name, 'New connection');
  assert.equal(stream.events.some(event => event.method === 'workbench/request'), false);
});

test('initialization and restart snapshots use summary turns and bounded item pages', async t => {
  const h = await fixture(t);
  const initialized = h.fake.calls('initialize')[0];
  assert.equal(initialized.params.capabilities.experimentalApi, true);
  assert.ok(h.fake.messages.findIndex(message => message.method === 'initialized') < h.fake.messages.findIndex(message => message.method === 'model/list'));
  assert.deepEqual((await h.api('/api/status')).value.models, [{ id: 'fixture-model', displayName: 'Fixture model', isDefault: true,
    supportedReasoningEfforts: [{ reasoningEffort: 'low', description: 'Low' }, { reasoningEffort: 'high', description: 'High' }] }]);
  const owned = await h.create({ model: 'fixture-model' });
  const { config, ...configuration } = h.fake.calls('thread/start')[0].params;
  assert.deepEqual(configuration, { cwd: owned.cwd, model: 'fixture-model' }, 'project permission defaults are inherited');
  assert.deepEqual(Object.keys(config), ['mcp_servers.codex_app']);
  assert.equal(config['mcp_servers.codex_app'].env.CODEX_APP_TOOLS_PIPE_PATH, join(h.dataDir, 'app-tools.sock'));
  assert.equal(config['mcp_servers.codex_app'].enabled, true);
  const turn = id => fixtureTurn(id, [agentItem(`item-${id}`, id)]);
  h.fake.threads.get(owned.id).turns = [turn('t1'), turn('t2'), turn('t3')];
  h.fake.handlers.set('thread/turns/list', params => params.cursor === 'older'
    ? { data: [{ ...turn('t1'), items: [], itemsView: 'summary' }], nextCursor: null, backwardsCursor: null }
    : { data: [turn('t3'), turn('t2')].map(turn => ({ ...turn, items: [], itemsView: 'summary' })), nextCursor: 'older', backwardsCursor: null });
  await h.restart();
  const first = await h.api(`/api/threads/${owned.id}`);
  const second = await h.api(`/api/threads/${owned.id}?cursor=older`);
  assert.deepEqual(first.value.turns.map(turn => turn.id), ['t2', 't3']);
  assert.equal(first.value.turns[0].items[0].text, 't2');
  assert.equal(first.value.nextCursor, 'older');
  assert.deepEqual(second.value.turns.map(turn => turn.id), ['t1']);
  assert.deepEqual(first.value.thread.turns, []);
  assert.equal(h.fake.calls('thread/resume').length, 0, 'reading history never resumes execution');
  assert.ok(h.fake.calls('thread/read').every(call => call.params.includeTurns === false));
  assert.deepEqual(h.fake.calls('thread/turns/list').map(call => call.params), [
    { threadId: owned.id, limit: 20, sortDirection: 'desc', itemsView: 'summary' },
    { threadId: owned.id, limit: 20, sortDirection: 'desc', itemsView: 'summary', cursor: 'older' },
  ]);
  assert.deepEqual(h.fake.calls('thread/items/list').map(call => call.params), ['t2', 't3', 't1'].map(turnId => ({
    threadId: owned.id, turnId, limit: 5, sortDirection: 'desc',
  })));
});

test('new unmaterialized threads return empty history without swallowing other RPC errors', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  h.fake.send({ id: 'unmaterialized-approval', method: 'item/commandExecution/requestApproval', params: { threadId: owned.id, itemId: 'approval' } });
  const pending = await stream.waitFor(event => event.method === 'workbench/request');
  let message = `thread ${owned.id} is not materialized yet`;
  h.fake.handlers.set('thread/turns/list', (_, { message: request, send }) => {
    send({ id: request.id, error: { code: -32600, message } });
    return NO_REPLY;
  });
  const empty = await h.api(`/api/threads/${owned.id}`);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.value.turns, []);
  assert.equal(empty.value.nextCursor, null);
  assert.deepEqual(empty.value.requests, [pending.params], 'empty persisted history does not discard live requests');
  assert.equal(empty.value.requestsRevision, pending.requestsRevision);
  assert.equal(h.fake.calls('thread/items/list').length, 0);
  message = 'a distinct invalid request from the fixture';
  const broken = await h.api(`/api/threads/${owned.id}`);
  assert.equal(broken.status, 502);
  assert.equal(broken.value.error.code, -32600);
  assert.equal(broken.value.error.message, message);
});

test('active history snapshots preserve item completion so restored reasoning does not restart', async t => {
  const h = await fixture(t);
  const reasoning = { id: 'thought', type: 'reasoning', summary: ['Visible summary'], content: [] };
  h.fake.threads.set('history', fixtureThread('history', h.workspace, { status: { type: 'active' }, turns: [
    fixtureTurn('active', [reasoning], 'inProgress'),
  ] }));
  h.fake.handlers.set('thread/items/list', () => ({ data: [
    { ...itemEntry('active', reasoning), completedAtMs: 0 },
  ], nextCursor: null }));
  const snapshot = await h.api('/api/threads/history');
  assert.equal(snapshot.status, 200);
  assert.equal(snapshot.value.turns[0].status, 'inProgress');
  assert.equal(snapshot.value.turns[0].items[0].completedAtMs, 0);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('snapshot cursor excludes trailing deltas and completion sent in the same socket flush', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const params = { threadId: owned.id, turnId: 'boundary-turn', itemId: 'boundary-item' };
  h.fake.threads.get(owned.id).turns = [fixtureTurn(params.turnId, [agentItem(params.itemId, 'prefixtail')])];
  h.fake.handlers.set('thread/turns/list', (_, { socket, message, send }) => {
    socket._socket.cork();
    send({ method: 'item/agentMessage/delta', params: { ...params, delta: 'prefix' } });
    send({ id: message.id, result: { data: [{ ...fixtureTurn(params.turnId, [], 'inProgress'), itemsView: 'summary' }], nextCursor: null, backwardsCursor: null } });
    send({ method: 'item/agentMessage/delta', params: { ...params, delta: 'tail' } });
    send({ method: 'item/completed', params: { threadId: owned.id, turnId: params.turnId, completedAtMs: 1_700_000_000_001, item: agentItem(params.itemId, 'prefixtail') } });
    send({ method: 'turn/completed', params: { threadId: owned.id, turn: fixtureTurn(params.turnId, [agentItem(params.itemId, 'prefixtail')]) } });
    socket._socket.uncork();
    return NO_REPLY;
  });
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  const completed = await stream.waitFor(event => event.method === 'turn/completed');
  const prefix = stream.events.find(event => event.params.delta === 'prefix');
  const tail = stream.events.find(event => event.params.delta === 'tail');
  const item = stream.events.find(event => event.method === 'item/completed');
  assert.equal(snapshot.value.eventCursor, prefix.seq);
  assert.ok(snapshot.value.eventCursor < tail.seq && tail.seq < item.seq && item.seq < completed.seq);
  assert.equal(snapshot.value.turns[0].items[0].text, 'prefixtail', 'item history may be newer than the turn-page cursor');
  assert.equal(item.params.item.text, 'prefixtail');
  assert.equal(completed.params.turn.items[0].text, 'prefixtail');
});

test('pending status snapshots expose supported request summaries and follow full request events', async t => {
  const h = await fixture(t);
  const first = await h.create();
  const second = await h.create();
  const stream = await h.events();
  assert.deepEqual((await h.api('/api/status')).value.pendingRequests, { revision: 0, requests: [] });
  const inputs = [
    { id: 'wire-command', method: 'item/commandExecution/requestApproval', params: { threadId: first.id, command: 'private command' } },
    { id: 'wire-file', method: 'item/fileChange/requestApproval', params: { threadId: first.id, reason: 'private change reason' } },
    { id: 'wire-question', method: 'item/tool/requestUserInput', params: { threadId: second.id, questions: [{ id: 'private-question', question: 'private question text' }] } },
    { id: 'wire-unknown', method: 'item/unknown/requestApproval', params: { threadId: first.id, secret: 'private unsupported body' } },
  ];
  h.fake.send({ id: 'unobserved', method: inputs[0].method, params: { threadId: 'unobserved-history', command: 'other client' } });
  for (const input of inputs) h.fake.send(input);
  const complete = await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.secret);
  const full = stream.events.filter(event => event.method === 'workbench/request');
  assert.deepEqual(full.map(event => event.requestsRevision), [1, 2, 3, 4]);
  const expected = { revision: 4, requests: full.slice(0, 3).map((event, index) => ({
    id: event.params.id, threadId: inputs[index].params.threadId, kind: index === 2 ? 'question' : 'approval',
  })) };
  const status = (await h.api('/api/status')).value;
  assert.deepEqual(status.pendingRequests, expected);
  assert.doesNotMatch(JSON.stringify(status.pendingRequests), /private|wire-|command|reason|questions|params/);
  const snapshotEvent = await stream.waitFor(event => event.method === 'workbench/status' && event.params.pendingRequests?.revision === 4);
  assert.deepEqual(snapshotEvent.params.pendingRequests, expected);
  assert.ok(stream.events.indexOf(complete) < stream.events.indexOf(snapshotEvent), 'the full request precedes its summary snapshot');
  const freshStream = await h.events();
  assert.deepEqual((await freshStream.waitFor(event => event.method === 'workbench/status')).params.pendingRequests, expected,
    'an SSE reconnect receives the current global pending baseline');
  const threadSnapshot = (await h.api(`/api/threads/${first.id}`)).value;
  assert.deepEqual(threadSnapshot.requests, [full[0].params, full[1].params, full[3].params]);
  assert.equal(threadSnapshot.requestsRevision, 4);
  assert.equal((await h.api(`/api/requests/${full[0].params.id}`, { method: 'POST', body: { result: { decision: 'invalid' } } })).status, 400);
  assert.equal((await h.api(`/api/requests/${full[3].params.id}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 422);
  assert.deepEqual((await h.api('/api/status')).value.pendingRequests, expected, 'rejected answers do not mutate the request revision');
  assert.equal((await h.api(`/api/requests/${full[0].params.id}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 200);
  const local = await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === full[0].params.id);
  assert.equal(local.requestsRevision, 5);
  assert.equal(local.seq, complete.seq, 'a local answer does not advance the upstream event cursor');
  assert.equal((await freshStream.waitFor(event => event.method === 'serverRequest/resolved')).requestsRevision, 5);
  const localStatus = await stream.waitFor(event => event.method === 'workbench/status' && event.params.pendingRequests?.revision === 5);
  assert.ok(stream.events.indexOf(local) < stream.events.indexOf(localStatus));
  assert.deepEqual(localStatus.params.pendingRequests.requests, expected.requests.slice(1));
  h.fake.send({ method: 'serverRequest/resolved', params: { threadId: second.id, requestId: inputs[2].id } });
  const external = await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === full[2].params.id);
  assert.equal(external.requestsRevision, 6);
  const externalStatus = await stream.waitFor(event => event.method === 'workbench/status' && event.params.pendingRequests?.revision === 6);
  assert.deepEqual(externalStatus.params.pendingRequests.requests, [expected.requests[1]]);
  assert.equal(h.fake.calls('thread/resume').length, 0, 'status snapshots do not subscribe to history or resume threads');
});

test('pending revisions are sampled with full requests after turn history hydration', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  h.fake.threads.get(owned.id).turns = [fixtureTurn('history-turn')];
  h.fake.handlers.set('thread/items/list', (params, { send }) => {
    send({ id: 'during-history-read', method: 'item/fileChange/requestApproval', params: { threadId: owned.id, itemId: 'approval' } });
    return h.fake.defaultResult('thread/items/list', params);
  });
  const snapshot = (await h.api(`/api/threads/${owned.id}`)).value;
  const pending = await stream.waitFor(event => event.method === 'workbench/request');
  assert.ok(snapshot.eventCursor < pending.seq, 'the turn page cursor predates the newly observed approval');
  assert.deepEqual(snapshot.requests, [pending.params]);
  assert.equal(snapshot.requestsRevision, pending.requestsRevision);
  assert.equal(snapshot.requestsRevision, 1);
});

test('competing pages and an external resolution cannot resolve a sending request twice', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const upstreamId = 'answer-in-flight';
  h.fake.send({ id: upstreamId, method: 'item/commandExecution/requestApproval', params: { threadId: owned.id } });
  const pending = await stream.waitFor(event => event.method === 'workbench/request');
  const originalRespond = h.app.connection.respond.bind(h.app.connection);
  let release;
  const callback = new Promise(resolve => { release = resolve; });
  h.app.connection.respond = async (...args) => { await originalRespond(...args); await callback; };
  const path = `/api/requests/${pending.params.id}`;
  const answer = h.api(path, { method: 'POST', body: { result: { decision: 'accept' } } });
  try {
    await h.fake.waitFor(message => !message.method && message.id === upstreamId);
    assert.equal((await h.api(path, { method: 'POST', body: { result: { decision: 'decline' } } })).status, 409);
    h.fake.send({ method: 'serverRequest/resolved', params: { threadId: owned.id, requestId: upstreamId } });
    const external = await stream.waitFor(event => event.method === 'serverRequest/resolved');
    assert.equal(external.requestsRevision, 2);
    release();
    assert.equal((await answer).status, 200);
    assert.deepEqual((await h.api('/api/status')).value.pendingRequests, { revision: 2, requests: [] });
    assert.equal(stream.events.filter(event => event.method === 'serverRequest/resolved').length, 1);
    assert.equal(h.fake.messages.filter(message => !message.method && message.id === upstreamId).length, 1);
  } finally {
    release();
    await answer.catch(() => {});
    h.app.connection.respond = originalRespond;
  }
});

test('an uncertain answer retains the same pending identity without publishing a resolution', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  h.fake.send({ id: 'uncertain-answer', method: 'item/fileChange/requestApproval', params: { threadId: owned.id } });
  const pending = await stream.waitFor(event => event.method === 'workbench/request');
  const before = (await h.api('/api/status')).value.pendingRequests;
  h.app.connection.respond = async () => { throw Object.assign(new Error('Fixture send result is unknown'), { status: 502, uncertain: true }); };
  const answer = await h.api(`/api/requests/${pending.params.id}`, { method: 'POST', body: { result: { decision: 'accept' } } });
  assert.equal(answer.status, 502);
  assert.equal(answer.value.error.uncertain, true);
  assert.deepEqual((await h.api('/api/status')).value.pendingRequests, before);
  const snapshot = (await h.api(`/api/threads/${owned.id}`)).value;
  assert.deepEqual(snapshot.requests, [pending.params]);
  assert.equal(snapshot.requestsRevision, 1);
  assert.equal(stream.events.some(event => event.method === 'serverRequest/resolved'), false);
  assert.equal(h.fake.messages.some(message => !message.method && message.id === 'uncertain-answer'), false);
});

test('disconnect status clears pending before publication and reconnect replaces request identities', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const owned = await h.create();
  const stream = await h.events();
  const input = { id: 'reused-after-disconnect', method: 'item/tool/requestUserInput', params: { threadId: owned.id, questions: [] } };
  h.fake.send(input);
  const old = await stream.waitFor(event => event.method === 'workbench/request');
  h.fake.disconnect();
  const offline = await stream.waitFor(event => event.method === 'workbench/status' && event.params.connected === false);
  assert.deepEqual(offline.params.pendingRequests, { revision: 2, requests: [] });
  assert.deepEqual((await h.api('/api/status')).value.pendingRequests, offline.params.pendingRequests);
  const freshStream = await h.events();
  assert.deepEqual((await freshStream.waitFor(event => event.method === 'workbench/status')).params.pendingRequests, offline.params.pendingRequests);
  await h.app.connection.connect();
  h.fake.send(input);
  const current = await stream.waitFor(event => event.method === 'workbench/request' && event.requestsRevision > old.requestsRevision);
  assert.equal(current.requestsRevision, 3);
  assert.notEqual(current.params.id, old.params.id);
  const snapshot = (await h.api(`/api/threads/${owned.id}`)).value;
  assert.deepEqual(snapshot.requests, [current.params]);
  assert.equal(snapshot.requestsRevision, 3);
  assert.equal((await h.api(`/api/requests/${old.params.id}`, { method: 'POST', body: { result: { answers: {} } } })).status, 409);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('structured questions and approvals validate answers and resolve once', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const question = { id: 'question-1', method: 'item/tool/requestUserInput', params: { threadId: owned.id, turnId: 'turn-q', itemId: 'item-q',
    isBlocking: true, autoResolutionMs: null,
    questions: [{ id: 'language', header: '语言', question: '选择语言', isOther: true, isSecret: false, options: [{ label: '中文', description: '中文回复' }] }] } };
  h.fake.send(question);
  const publicQuestion = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === question.method)).params;
  const questionId = publicQuestion.id;
  assert.equal(typeof questionId, 'string');
  assert.notEqual(questionId, question.id);
  assert.deepEqual(publicQuestion, { ...question, id: questionId }, 'wire request IDs remain private to the connection');
  assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, [publicQuestion]);
  for (const result of [{ answers: [] }, { answers: {} }, { answers: { language: { answers: [42] } } }]) {
    assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 400);
  }
  assert.equal(h.fake.messages.some(message => !message.method && message.id === question.id), false);
  const result = { answers: { language: { answers: ['中文'] } } };
  assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 200);
  assert.deepEqual(await h.fake.waitFor(message => !message.method && message.id === question.id), { id: question.id, result });
  await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === questionId);
  assert.deepEqual((await h.api(`/api/threads/${owned.id}`)).value.requests, []);
  assert.equal((await h.api(`/api/requests/${questionId}`, { method: 'POST', body: { result } })).status, 409);
  for (const [index, method, decision] of [
    [1, 'item/commandExecution/requestApproval', 'accept'],
    [2, 'item/fileChange/requestApproval', 'decline'],
  ]) {
    const id = `approval-${index}`;
    h.fake.send({ id, method, params: { threadId: owned.id, turnId: 'turn-q', itemId: `approval-item-${index}`, startedAtMs: 1_700_000_000_001,
      ...(method.includes('commandExecution') ? { kind: 'command', environmentId: null } : {}) } });
    const approvalId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === method)).params.id;
    assert.notEqual(approvalId, id);
    assert.equal((await h.api(`/api/requests/${approvalId}`, { method: 'POST', body: { result: { decision: 'arbitrary' } } })).status, 400);
    assert.equal((await h.api(`/api/requests/${approvalId}`, { method: 'POST', body: { result: { decision } } })).status, 200);
    assert.deepEqual((await h.fake.waitFor(message => !message.method && message.id === id)).result, { decision });
  }
  h.fake.send({ id: 'externally-resolved', method: 'item/tool/requestUserInput', params: { ...question.params, itemId: 'external-item' } });
  const externalId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'external-item')).params.id;
  h.fake.send({ method: 'serverRequest/resolved', params: { threadId: owned.id, requestId: 'externally-resolved' } });
  await stream.waitFor(event => event.method === 'serverRequest/resolved' && event.params.requestId === externalId);
  assert.equal((await h.api(`/api/requests/${externalId}`, { method: 'POST', body: { result } })).status, 409);
  h.fake.send({ id: 'unsupported-request', method: 'item/unknown/requestApproval', params: { threadId: owned.id } });
  const unsupportedId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.method === 'item/unknown/requestApproval')).params.id;
  assert.equal((await h.api(`/api/requests/${unsupportedId}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 422);
});

test('a slow approval body cannot approve a reused wire ID after reconnect', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const approval = { id: 'reused-wire-id', method: 'item/commandExecution/requestApproval', params: {
    kind: 'command', environmentId: null, threadId: owned.id, turnId: 'approval-turn',
    itemId: 'old-approval-item', startedAtMs: 1_700_000_000_001,
  } };
  h.fake.send(approval);
  const oldId = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'old-approval-item')).params.id;
  const path = `/api/requests/${oldId}`;
  const body = JSON.stringify({ result: { decision: 'accept' } });
  let timer;
  let onRequest;
  const bodyStarted = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Slow request body did not reach the HTTP handler')), 3_000);
    onRequest = request => {
      if (request.url !== path) return;
      request.once('data', () => { clearTimeout(timer); resolve(); });
    };
    h.app.server.on('request', onRequest);
  });
  const slowRequest = httpRequest(h.base + path, { method: 'POST', headers: {
    'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
  } });
  const slowReply = new Promise((resolve, reject) => {
    slowRequest.once('error', reject);
    slowRequest.once('response', response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, value: JSON.parse(Buffer.concat(chunks)) }));
    });
  });
  slowReply.catch(() => {});
  try {
    slowRequest.write(body.slice(0, 11));
    await bodyStarted; // The handler captured the old pending object before awaiting the rest of the JSON.
    h.fake.disconnect();
    await h.fake.waitForCall('initialize', 2);
    await h.app.connection.connect();
    h.fake.send({ ...approval, params: { ...approval.params, itemId: 'new-approval-item' } });
    const newRequest = (await stream.waitFor(event => event.method === 'workbench/request' && event.params.params.itemId === 'new-approval-item')).params;
    assert.notEqual(newRequest.id, oldId, 'each connection receives a fresh browser-facing request identity');
    slowRequest.end(body.slice(11));
    const stale = await slowReply;
    assert.equal(stale.status, 409);
    const snapshot = await h.api(`/api/threads/${owned.id}`);
    assert.deepEqual(snapshot.value.requests, [newRequest], 'the new approval remains pending');
    assert.equal(h.fake.messages.filter(message => !message.method && message.id === approval.id).length, 0,
      'finishing the old body must not send an answer on the new connection');
    assert.equal((await h.api(`/api/requests/${oldId}`, { method: 'POST', body: { result: { decision: 'accept' } } })).status, 409);
    assert.equal((await h.api(`/api/requests/${newRequest.id}`, { method: 'POST', body: { result: { decision: 'decline' } } })).status, 200);
    assert.deepEqual(await h.fake.waitFor(message => !message.method && message.id === approval.id), { id: approval.id, result: { decision: 'decline' } });
  } finally {
    clearTimeout(timer);
    h.app.server.off('request', onRequest);
    slowRequest.destroy();
  }
});

test('submission reconciliation pages across turns with fixed reads and no message content', async t => {
  const h = await fixture(t);
  const history = fixtureThread('receipt-history', h.workspace, { turns: [
    fixtureTurn('first', [{ type: 'userMessage', id: 'accepted-user', clientId: 'pending-message', content: [{ type: 'text', text: 'private-user-canary' }] }]),
    fixtureTurn('later', Array.from({ length: 37 }, (_, index) => commandItem(`command-${index}`, 'private-output-canary', h.workspace))),
  ] });
  h.fake.threads.set(history.id, history);
  const before = h.fake.messages.length;
  let cursor, response, pages = 0;
  do {
    const query = new URLSearchParams({ clientUserMessageId: 'pending-message', ...(cursor ? { cursor } : {}) });
    response = await h.api(`/api/threads/${history.id}/submission?${query}`);
    assert.equal(response.status, 200);
    assert.equal(JSON.stringify(response.value).includes('private-'), false);
    cursor = response.value.nextCursor; pages++;
  } while (cursor);
  assert.equal(pages, 8);
  assert.deepEqual(response.value, { clientUserMessageId: 'pending-message', status: 'accepted', match: { turnId: 'first', itemId: 'accepted-user' }, nextCursor: null });
  assert.ok(h.fake.calls('thread/items/list').every(call => call.params.limit === 5 && !Object.hasOwn(call.params, 'turnId') && call.params.sortDirection === 'desc'));
  assert.ok(h.fake.messages.slice(before).filter(message => message.method).every(message => ['thread/read', 'thread/items/list'].includes(message.method)));
});

test('submission reconciliation keeps unknown on absence and supports archived main threads', async t => {
  const h = await fixture(t);
  const history = fixtureThread('archived-receipt', h.workspace, { turns: [fixtureTurn('turn', [
    { type: 'userMessage', id: 'other-user', clientId: 'different', content: [{ type: 'text', text: 'same text' }] },
    { type: 'userMessage', id: 'unidentified-user', content: [{ type: 'text', text: 'same text' }] },
  ])] });
  h.fake.threads.set(history.id, history); h.fake.archived.add(history.id);
  const path = `/api/threads/${history.id}/submission?clientUserMessageId=pending-message`;
  assert.deepEqual((await h.api(path)).value, { clientUserMessageId: 'pending-message', status: 'unknown', nextCursor: null });
  history.turns[0].items.push({ type: 'userMessage', id: 'matched', clientId: 'pending-message', content: [] });
  assert.equal((await h.api(path)).value.status, 'accepted');
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/readState/update').length, 0);
});

test('submission reconciliation rejects invalid queries and non-main threads', async t => {
  const h = await fixture(t);
  const main = fixtureThread('main-receipt', h.workspace);
  h.fake.threads.set(main.id, main);
  for (const query of ['', '?clientUserMessageId=', '?clientUserMessageId=a&clientUserMessageId=b', '?clientUserMessageId=a&limit=100', '?clientUserMessageId=a&cursor=']) {
    assert.equal((await h.api(`/api/threads/${main.id}/submission${query}`)).status, 400);
  }
  assert.equal(h.fake.calls('thread/items/list').length, 0);
  h.fake.threads.set('child-receipt', fixtureThread('child-receipt', h.workspace, { parentThreadId: main.id, source: { subAgent: { threadSpawn: { parentThreadId: main.id } } } }));
  assert.equal((await h.api('/api/threads/child-receipt/submission?clientUserMessageId=a')).status, 404);
  assert.equal((await h.api('/api/threads/missing-receipt/submission?clientUserMessageId=a')).status, 404);
});

test('submission reconciliation handles unmaterialized histories and rejects stuck cursors', async t => {
  const h = await fixture(t), owned = await h.create();
  const path = `/api/threads/${owned.id}/submission?clientUserMessageId=pending-message`;
  h.fake.handlers.set('thread/items/list', () => { throw Object.assign(new Error('thread not materialized yet'), { code: -32600 }); });
  assert.deepEqual((await h.api(path)).value, { clientUserMessageId: 'pending-message', status: 'unknown', nextCursor: null });
  h.fake.handlers.set('thread/items/list', () => ({ data: [], nextCursor: 'stuck' }));
  assert.equal((await h.api(path + '&cursor=stuck')).status, 502);
  assert.equal(h.fake.calls('turn/start').length + h.fake.calls('thread/resume').length, 0);
});

for (const route of ['turns', 'steer', 'queue']) test(`malformed ${route} acceptance remains uncertain without replay`, async t => {
  const h = await fixture(t), owned = await h.create();
  const method = { turns: 'turn/start', steer: 'turn/steer', queue: 'thread/queue/add' }[route];
  h.fake.handlers.set(method, () => route === 'queue' ? { queuedSubmission: { id: 'q', clientUserMessageId: 'different', input: [{ type: 'text', text: 'same text' }] } } : {});
  const result = await h.api(`/api/threads/${owned.id}/${route}`, { method: 'POST', body: { text: 'same text', clientUserMessageId: 'pending-message', ...(route === 'steer' ? { turnId: 'running' } : {}) } });
  assert.equal(result.status, 502);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls(method).length, 1);
});

test('a steer receipt for a different turn remains uncertain without replay', async t => {
  const h = await fixture(t), owned = await h.create();
  h.fake.handlers.set('turn/steer', () => ({ turnId: 'another-turn' }));
  const result = await h.api(`/api/threads/${owned.id}/steer`, { method: 'POST',
    body: { text: 'supplement', turnId: 'expected-turn', clientUserMessageId: 'pending-message' } });
  assert.equal(result.status, 502);
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('turn/steer').length, 1);
});

test('a native start accepted before local receipt processing fails remains uncertain', async t => {
  const h = await fixture(t), owned = await h.create();
  h.fake.handlers.set('turn/start', params => {
    const result = h.fake.defaultResult('turn/start', params);
    return { ...result, turn: { ...result.turn, items: {} } };
  });
  const result = await h.api(`/api/threads/${owned.id}/turns`, { method: 'POST', body: { text: 'accepted', clientUserMessageId: 'pending-message' } });
  assert.equal(result.value.error.uncertain, true);
  assert.equal(h.fake.calls('turn/start').length, 1);
  assert.equal((await h.api(`/api/threads/${owned.id}/submission?clientUserMessageId=pending-message`)).value.status, 'accepted');
});

test('submission reconciliation cannot confirm a read interrupted by native disconnection', async t => {
  const h = await fixture(t), owned = await h.create();
  h.fake.handlers.set('thread/items/list', (params, { socket }) => { socket.terminate(); return NO_REPLY; });
  const result = await h.api(`/api/threads/${owned.id}/submission?clientUserMessageId=pending-message`);
  assert.equal(result.status, 409);
  assert.notEqual(result.value.status, 'accepted');
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

for (const failure of ['timeout', 'disconnect']) {
  test(`mutating ${failure} is uncertain and reconnect never replays the turn`, async t => {
    const h = await fixture(t, { rpcTimeout: 150 });
    const owned = await h.create();
    h.fake.handlers.set('turn/start', (params, { socket }) => {
      h.fake.defaultResult('turn/start', params); // The peer accepted the action before the lost acknowledgment.
      if (failure === 'disconnect') socket.terminate();
      return NO_REPLY;
    });
    const result = await h.api(`/api/threads/${owned.id}/turns`, { method: 'POST', body: { text: 'accepted exactly once', clientUserMessageId: 'message-1' } });
    assert.equal(result.status, failure === 'timeout' ? 504 : 502);
    assert.equal(result.value.error.uncertain, true);
    if (failure === 'timeout') { assert.equal(result.value.error.code, 'TIMEOUT'); h.fake.disconnect(); }
    await h.fake.waitForCall('initialize', 2);
    await h.app.connection.connect();
    const snapshot = await h.api(`/api/threads/${owned.id}`);
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.value.turns.length, 1);
    assert.equal(snapshot.value.turns[0].items[0].content[0].text, 'accepted exactly once');
    const confirmation = await h.api(`/api/threads/${owned.id}/submission?clientUserMessageId=message-1`);
    assert.equal(confirmation.value.status, 'accepted');
    assert.equal(h.fake.calls('turn/start').length, 1);
    assert.equal(h.fake.calls('thread/start').length, 1);
    assert.equal(h.fake.calls('model/list').length, 2);
  });
}

test('one in-flight thread operation blocks conflicting submissions until acknowledged', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  let release;
  h.fake.handlers.set('turn/start', params => new Promise(resolve => { release = () => resolve(h.fake.defaultResult('turn/start', params)); }));
  const first = h.api(`/api/threads/${owned.id}/turns`, { method: 'POST', body: { text: 'first', clientUserMessageId: 'first-id' } });
  await h.fake.waitForCall('turn/start');
  const conflict = await h.api(`/api/threads/${owned.id}/steer`, { method: 'POST', body: { text: 'second', turnId: 'not-yet-known' } });
  assert.equal(conflict.status, 409);
  assert.equal(h.fake.calls('turn/steer').length, 0);
  release();
  const started = await first;
  assert.equal(started.status, 200);
  const turnId = started.value.turn.id;
  assert.equal((await h.api(`/api/threads/${owned.id}/steer`, { method: 'POST', body: { text: 'append', turnId } })).status, 200);
  assert.equal(h.fake.calls('turn/steer')[0].params.expectedTurnId, turnId);
  assert.equal((await h.api(`/api/threads/${owned.id}/interrupt`, { method: 'POST', body: { turnId } })).status, 200);
  assert.deepEqual(h.fake.calls('turn/interrupt')[0].params, { threadId: owned.id, turnId });
});

test('local HTTP boundary rejects foreign origins, malformed writes, and private static paths', async t => {
  const h = await fixture(t);
  const baseline = h.fake.messages.length;
  for (const headers of [{ Host: 'attacker.invalid' }, { Origin: 'https://attacker.invalid' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await rawHttp(h.base, '/api/status', { headers })).status, 403);
  }
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: '{}', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: '{' })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { cwd: 'relative/path' } })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', body: { model: 'not-listed' } })).status, 400);
  assert.equal((await h.api('/api/threads', { method: 'POST', rawBody: JSON.stringify({ text: 'x'.repeat(256 * 1024) }) })).status, 413);
  assert.equal(h.fake.messages.length, baseline, 'rejected HTTP input must not reach Codex');
  for (const path of ['/server.mjs', '/lib/codex.mjs', '/.local/threads.json', '/%2e%2e%2fserver.mjs', '/vendor/%2e%2e%2fpackage.json']) {
    assert.equal((await rawHttp(h.base, path)).status, 404, path);
  }
  const index = await rawHttp(h.base, '/');
  assert.equal(index.status, 200);
  assert.match(index.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(index.headers['x-content-type-options'], 'nosniff');
  const head = await rawHttp(h.base, '/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.body, '');
  assert.equal((await rawHttp(h.base, '/vendor/marked.js')).status, 200);
  assert.equal((await rawHttp(h.base, '/vendor/purify.js')).status, 200);
  const manifestResponse = await fetch(h.base + '/manifest.webmanifest');
  assert.equal(manifestResponse.headers.get('content-type'), 'application/manifest+json; charset=utf-8');
  const manifest = await manifestResponse.json();
  assert.equal(manifest.display, 'standalone');
  for (const path of [...manifest.icons.map(icon => icon.src), '/icons/apple-touch-icon.png', '/icons/favicon-32.png']) {
    const response = await fetch(h.base + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('content-type'), 'image/png', path);
    assert.ok((await response.arrayBuffer()).byteLength > 100, path);
  }
  const iconHead = await fetch(h.base + '/icons/apple-touch-icon.png', { method: 'HEAD' });
  assert.equal(iconHead.status, 200);
  assert.equal(await iconHead.text(), '');
  assert.equal((await rawHttp(h.base, '/', { method: 'POST' })).status, 405);
});

test('concurrent registry changes persist complete metadata and survive restart', async t => {
  const h = await fixture(t);
  const threads = await Promise.all(Array.from({ length: 8 }, () => h.create()));
  const titles = threads.map((_, index) => `fixture title ${index}`);
  const turns = await Promise.all(threads.map((thread, index) => h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: titles[index] } })));
  assert.ok(turns.every(result => result.status === 200));
  await h.restart(); // close waits for queued atomic writes before the next process reads them.
  const stored = JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'));
  assert.equal(stored.length, threads.length);
  assert.deepEqual(new Set(stored.map(thread => thread.id)), new Set(threads.map(thread => thread.id)));
  for (const [index, thread] of threads.entries()) {
    const metadata = stored.find(value => value.id === thread.id);
    assert.equal(metadata.name, titles[index]);
    assert.equal(metadata.cwd, thread.cwd);
    assert.deepEqual(Object.keys(metadata).sort(), ['archived', 'createdAt', 'cwd', 'id', 'name', 'updatedAt']);
  }
  assert.equal((await stat(join(h.dataDir, 'threads.json'))).mode & 0o777, 0o600);
  assert.equal((await readdir(h.dataDir)).includes('threads.json.tmp'), false);
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id).sort(), stored.map(thread => thread.id).sort());
  assert.equal((await h.api(`/api/threads/${threads[0].id}`)).status, 200);
  assert.equal(h.fake.calls('thread/start').length, threads.length, 'restart resumes registered IDs without recreating threads');
});

test('tool previews are capped while paged details retrieve Codex-saved output on demand', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const stream = await h.events();
  const output = 'discarded-prefix:' + 'x'.repeat(25_000) + ':saved-tail';
  const command = commandItem('long-command', output, owned.cwd);
  const turn = fixtureTurn('output-turn', [command]);
  h.fake.threads.get(owned.id).turns = [turn];
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  const preview = snapshot.value.turns[0].items[0];
  assert.equal(preview.aggregatedOutput, output.slice(-20_000));
  assert.equal(preview.outputTruncated, true);
  assert.deepEqual(h.fake.calls('thread/items/list').map(call => call.params), [{ threadId: owned.id, turnId: turn.id, limit: 5, sortDirection: 'desc' }]);
  h.fake.send({ method: 'item/completed', params: { threadId: owned.id, turnId: turn.id, item: command, completedAtMs: 1_700_000_000_001 } });
  h.fake.send({ method: 'turn/completed', params: { threadId: owned.id, turn } });
  const itemEvent = await stream.waitFor(event => event.method === 'item/completed');
  const turnEvent = await stream.waitFor(event => event.method === 'turn/completed');
  assert.equal(itemEvent.params.item.aggregatedOutput, output.slice(-20_000));
  assert.equal(turnEvent.params.turn.items[0].outputTruncated, true);
  h.fake.handlers.set('thread/items/list', params => params.cursor === 'next-items'
    ? { data: [itemEntry(turn.id, command)], nextCursor: null, backwardsCursor: null }
    : { data: [itemEntry(turn.id, agentItem('other-item', 'other'))], nextCursor: 'next-items', backwardsCursor: null });
  const page = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}`);
  assert.equal(page.status, 200);
  assert.equal(page.value.items[0].item.id, 'other-item');
  assert.equal(page.value.nextCursor, 'next-items');
  const next = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}&cursor=next-items`);
  assert.equal(next.status, 200);
  assert.equal(next.value.items[0].item.aggregatedOutput, output.slice(-20_000));
  assert.equal(next.value.items[0].item.outputTruncated, true);
  assert.equal(next.value.nextCursor, null);
  const complete = await h.api(`/api/threads/${owned.id}/items/${command.id}/output?turnId=${turn.id}`);
  assert.equal(complete.status, 200);
  assert.equal(complete.value.text, output);
  assert.equal((await h.api(`/api/threads/${owned.id}/items/${command.id}/output`)).status, 400);
  assert.equal((await h.api(`/api/threads/${owned.id}/items/missing/output?turnId=${turn.id}`)).status, 404);
  assert.ok(h.fake.calls('thread/items/list').every(call => call.params.threadId === owned.id && call.params.turnId === turn.id
    && call.params.limit === (call.params.sortDirection === 'asc' ? 2 : 5)));
});

test('a long turn keeps its opening question beside the newest five items and lazily pages older activity', async t => {
  const h = await fixture(t);
  const owned = await h.create();
  const opening = { id: 'opening', type: 'userMessage', content: [{ type: 'text', text: 'Keep the question with its answer' }] };
  const items = [opening, ...Array.from({ length: 121 }, (_, index) => agentItem(`item-${index}`, `message ${index}`))];
  const turn = fixtureTurn('long-turn', items);
  h.fake.threads.get(owned.id).turns = [turn];
  h.fake.handlers.set('thread/items/list', params => {
    const offset = Number(params.cursor?.slice('items:'.length) || 0);
    const end = offset + params.limit;
    const values = params.sortDirection === 'asc' ? items : items.toReversed();
    return { data: values.slice(offset, end).map(item => itemEntry(turn.id, item)),
      nextCursor: end < items.length ? `items:${end}` : null, backwardsCursor: null };
  });
  const snapshot = await h.api(`/api/threads/${owned.id}`);
  assert.equal(snapshot.value.turns[0].items.length, 6);
  assert.deepEqual(snapshot.value.turns[0].items.map(item => item.id), ['opening', ...items.slice(-5).map(item => item.id)]);
  assert.equal(snapshot.value.turns[0].itemsNextCursor, 'items:5');
  assert.equal(h.fake.calls('thread/items/list').length, 2, 'only the bounded opening context and newest items are read');
  assert.deepEqual(h.fake.calls('thread/items/list')[1].params, { threadId: owned.id, turnId: turn.id, limit: 2, sortDirection: 'asc' });
  const earlier = await h.api(`/api/threads/${owned.id}/items?turnId=${turn.id}&cursor=items:5`);
  assert.equal(earlier.status, 200);
  assert.deepEqual(earlier.value.items.map(entry => entry.item.id), items.slice(-10, -5).map(item => item.id));
  assert.equal(earlier.value.nextCursor, 'items:10');
  assert.deepEqual(h.fake.calls('thread/items/list')[2].params, { threadId: owned.id, turnId: turn.id, limit: 5, sortDirection: 'desc', cursor: 'items:5' });
});

test('native search paginates matching titles and previews, preserves sorting, and filters local fallbacks', async t => {
  const h = await fixture(t);
  await h.create(); // An unmatching registered thread must not pollute native search results.
  for (let index = 0; index < 5; index++) {
    const thread = fixtureThread(`matching-${index}`, h.workspace, { name: index === 4 ? 'Different public name' : `Needle ${index}`,
      preview: index === 4 ? 'Preview containing Needle' : '', createdAt: 2_000 + index, updatedAt: 3_000 - index });
    h.fake.threads.set(thread.id, thread);
  }
  h.fake.threads.set('wrong-case', fixtureThread('wrong-case', h.workspace, { name: 'needle lower case' }));
  h.fake.threads.set('archived-match', fixtureThread('archived-match', h.workspace, { name: 'Needle archived' }));
  h.fake.archived.add('archived-match');
  const query = '?search=Needle&sort=created_at&limit=2&cwd=' + encodeURIComponent(h.workspace);
  const found = [];
  let cursor;
  do {
    const result = await h.api('/api/threads' + query + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    assert.equal(result.status, 200);
    found.push(...result.value.threads);
    cursor = result.value.nextCursor;
  } while (cursor);
  assert.deepEqual(found.map(thread => thread.id), ['matching-4', 'matching-3', 'matching-2', 'matching-1', 'matching-0']);
  assert.equal(found[0].name, 'Different public name', 'native preview matches survive the public metadata projection');
  assert.equal(h.fake.calls('thread/list').length, 3);
  for (const call of h.fake.calls('thread/list')) {
    assert.equal(call.params.searchTerm, 'Needle');
    assert.equal(call.params.sortKey, 'created_at');
    assert.equal(call.params.archived, false);
    assert.equal(call.params.limit, 2);
  }
  const archived = await h.api('/api/threads?archived=1&search=Needle');
  assert.deepEqual(archived.value.threads.map(thread => thread.id), ['archived-match']);
  assert.equal(archived.value.threads[0].archived, true);
  const before = h.fake.calls('thread/list').length;
  for (const query of ['?sort=other', '?archived=true', '?limit=0', '?limit=101', '?limit=1.5', '?search=line%0Abreak', '?search=' + 'x'.repeat(201)]) {
    assert.equal((await h.api('/api/threads' + query)).status, 400, query);
  }
  assert.equal(h.fake.calls('thread/list').length, before);
  assert.equal(h.fake.calls('thread/read').length + h.fake.calls('thread/resume').length, 0);
});

test('HTTP renames update Codex, pinned metadata, and exact events even without a native notification', async t => {
  const h = await fixture(t);
  const history = fixtureThread('rename-history', h.workspace, { name: 'Before' });
  h.fake.threads.set(history.id, history);
  assert.equal((await h.api(`/api/threads/${history.id}/pin`, { method: 'POST', body: { pinned: true } })).status, 200);
  const stream = await h.events();
  h.fake.handlers.set('thread/name/set', params => { history.name = params.name; return {}; });
  const renamed = await h.api(`/api/threads/${history.id}/name`, { method: 'POST', body: { name: '  After  ' } });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.value.thread.name, 'After');
  assert.equal(renamed.value.thread.pinned, true);
  assert.equal(renamed.value.thread.archived, false);
  assert.deepEqual(h.fake.calls('thread/name/set')[0].params, { threadId: history.id, name: 'After' });
  const event = await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.name === 'After');
  assert.deepEqual(event.params, renamed.value);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].name, 'After');
  await h.restart();
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].name, 'After');
  assert.equal((await readdir(h.dataDir)).includes('threads.json'), false, 'pinning history does not grant local body subscriptions');
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('archive and restore retain registered and pinned metadata across restart without resuming history', async t => {
  const h = await fixture(t);
  const local = await h.create();
  const history = fixtureThread('archivable-history', h.workspace, { name: 'History' });
  h.fake.threads.set(history.id, history);
  await h.api(`/api/threads/${history.id}/pin`, { method: 'POST', body: { pinned: true } });
  const stream = await h.events();
  for (const thread of [local, history]) {
    const result = await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } });
    assert.equal(result.status, 200, JSON.stringify(result.value));
    assert.equal(result.value.thread.archived, true);
    await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.id === thread.id && event.params.thread.archived);
  }
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  assert.equal((await h.api('/api/threads?archived=1')).value.threads.length, 2);
  await h.restart();
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].archived, true);
  assert.equal((await h.api('/api/threads?archived=1&search=unmatched')).value.threads.length, 0);
  assert.equal((await h.api(`/api/threads/${local.id}/turns`, { method: 'POST', body: { text: 'Do not silently restore' } })).status, 409);
  const restored = await h.api(`/api/threads/${local.id}/archive`, { method: 'POST', body: { archived: false } });
  assert.equal(restored.status, 200);
  assert.equal(restored.value.thread.archived, false);
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id), [local.id]);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('turn/interrupt').length, 0);
  const snapshot = await h.api(`/api/threads/${local.id}`);
  assert.equal(snapshot.value.thread.archived, false);
  assert.equal(snapshot.value.liveUpdates, false);
  assert.equal((await h.api(`/api/threads/${local.id}/turns`, { method: 'POST', body: { text: 'Explicitly continue restored history' } })).status, 200);
  assert.equal(h.fake.calls('thread/resume').length, 1, 'restore invalidates the old subscription receipt');
});

test('native online history omits registrations archived by another client while the workbench was closed', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const thread = await h.create();
  assert.equal(JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'))[0].archived, false);
  await h.restart(() => h.fake.archived.add(thread.id));
  assert.deepEqual((await h.api('/api/threads')).value.threads, [], 'stale registered metadata cannot override the native active list');
  const archived = await h.api('/api/threads?archived=1');
  assert.deepEqual(archived.value.threads.map(thread => thread.id), [thread.id]);
  const stream = await h.events();
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  const offline = await h.api('/api/threads?archived=1');
  assert.deepEqual(offline.value.threads.map(thread => thread.id), [thread.id], 'the latest in-memory metadata remains available offline');
  assert.ok(offline.value.error);
  assert.equal(h.fake.calls('thread/archive').length + h.fake.calls('thread/resume').length, 0);
});

for (const firstAction of ['snapshot', 'send']) {
  test(`a non-pinned saved selection archived offline is confirmed before its first ${firstAction}`, async t => {
    const h = await fixture(t);
    const thread = await h.create();
    h.fake.threads.get(thread.id).name = 'Last selected native conversation';
    await h.restart(() => h.fake.archived.add(thread.id));
    assert.deepEqual((await h.api('/api/threads')).value.threads, []);
    if (firstAction === 'snapshot') {
      const selected = await h.api(`/api/threads/${thread.id}`);
      assert.equal(selected.status, 200);
      assert.equal(selected.value.thread.archived, true);
      const calls = h.fake.calls('thread/list').length;
      assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.archived, true);
      assert.equal(h.fake.calls('thread/list').length, calls, 'background snapshots reuse the confirmed state');
    }
    const send = await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: 'Do not resume archived history' } });
    assert.equal(send.status, 409);
    assert.match(send.value.error.message, /已归档/);
    assert.equal(JSON.parse(await readFile(join(h.dataDir, 'threads.json'), 'utf8'))[0].archived, true);
    const lookup = h.fake.calls('thread/list').at(-1).params;
    assert.equal(lookup.archived, true);
    assert.equal(lookup.cwd, h.workspace);
    assert.equal(lookup.searchTerm, 'Last selected native conversation');
    assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  });
}

test('snapshots reuse current-connection list and archive events, then recheck after reconnect', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const thread = await h.create();
  await h.restart();
  await h.api('/api/threads');
  const calls = h.fake.calls('thread/list').length;
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.archived, false);
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.archived, false);
  assert.equal(h.fake.calls('thread/list').length, calls, 'native list membership already confirms the archive state');
  const stream = await h.events();
  h.fake.archived.add(thread.id);
  h.fake.send({ method: 'thread/archived', params: { threadId: thread.id } });
  await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.archived);
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.archived, true);
  assert.equal(h.fake.calls('thread/list').length, calls, 'a newer native archive event also confirms the state');
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  h.fake.archived.delete(thread.id);
  assert.equal((await h.api('/api/connect', { method: 'POST', body: {} })).status, 200);
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.archived, false);
  assert.equal(h.fake.calls('thread/list').length, calls + 1, 'disconnect invalidates the earlier confirmation');
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('new empty threads remain visible until indexed, and a successful first turn ends that fallback', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  h.fake.handlers.set('thread/list', () => ({ data: [], nextCursor: null }));
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id), [thread.id]);
  h.fake.handlers.delete('thread/list');
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id), [thread.id]);
  h.fake.handlers.set('thread/list', () => ({ data: [], nextCursor: null }));
  assert.deepEqual((await h.api('/api/threads')).value.threads, [], 'a confirmed native ID no longer falls back from the local registry');
  const unsent = await h.create();
  assert.deepEqual((await h.api('/api/threads')).value.threads.map(thread => thread.id), [unsent.id]);
  assert.equal((await h.api(`/api/threads/${unsent.id}/turns`, { method: 'POST', body: { text: 'First confirmed user input' } })).status, 200);
  assert.deepEqual((await h.api('/api/threads')).value.threads, [], 'a first-turn receipt also ends the temporary empty-thread fallback');
});

test('temporary titles survive empty native reads and lists after first text or file input', async t => {
  for (const [kind, body, name] of [
    ['text', { text: 'First user message' }, 'First user message'],
    ['file', { files: ['source.txt'] }, '文件对话'],
  ]) {
    await t.test(kind, async t => {
      const h = await fixture(t);
      if (kind === 'file') await writeFile(join(h.workspace, 'source.txt'), 'Referenced file');
      const thread = await h.create();
      assert.equal((await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body })).status, 200);
      const native = h.fake.threads.get(thread.id);
      assert.equal(native.name, null);
      assert.equal(native.preview, '');
      assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.name, name);
      assert.equal((await h.api('/api/threads')).value.threads.find(value => value.id === thread.id).name, name);
      native.name = ' \t ';
      native.preview = '\n \t ';
      assert.equal((await h.api('/api/threads')).value.threads.find(value => value.id === thread.id).name, name);
      assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.name, name);
    });
  }
});

test('temporary titles yield to native previews and explicit names', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  assert.equal((await h.api(`/api/threads/${thread.id}/turns`, {
    method: 'POST', body: { text: 'Temporary first message' },
  })).status, 200);
  const native = h.fake.threads.get(thread.id);
  native.preview = '\n Native\t preview \n';
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.name, 'Native preview');
  native.name = ' Native name ';
  assert.equal((await h.api('/api/threads')).value.threads.find(value => value.id === thread.id).name, 'Native name');
  native.name = '新对话';
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.name, '新对话');
});

test('empty native title events replace temporary titles across empty reads and lists', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  assert.equal((await h.api(`/api/threads/${thread.id}/turns`, {
    method: 'POST', body: { text: 'Temporary first message' },
  })).status, 200);
  const stream = await h.events();
  h.fake.send({ method: 'thread/name/updated', params: { threadId: thread.id, threadName: ' \t ' } });
  await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.name === '新对话');
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.thread.name, '新对话');
  assert.equal((await h.api('/api/threads')).value.threads.find(value => value.id === thread.id).name, '新对话');
});

test('sidebar refresh calibrates native renames, archives, and restores that happened while the workbench was closed', async t => {
  const h = await fixture(t);
  const thread = fixtureThread('offline-pinned-change', h.workspace, { name: 'Old pinned title' });
  h.fake.threads.set(thread.id, thread);
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  await h.restart(() => { thread.name = 'New native title'; h.fake.archived.add(thread.id); });
  const stream = await h.events();
  const result = await h.api('/api/sidebar');
  assert.equal(result.status, 200);
  assert.equal(result.value.error, undefined);
  assert.equal(result.value.pinnedThreads[0].name, thread.name);
  assert.equal(result.value.pinnedThreads[0].archived, true);
  const query = h.fake.calls('thread/list').at(-1).params;
  assert.equal(query.searchTerm, thread.name, 'the archived lookup uses this read\'s native title instead of the saved title');
  assert.equal(query.cwd, h.workspace);
  assert.equal(query.archived, true);
  const event = await stream.waitFor(event => event.method === 'workbench/sidebar' && event.params.pinnedThreads[0]?.archived);
  assert.equal(event.params.pinnedThreads[0].name, thread.name);
  const stored = JSON.parse(await readFile(join(h.dataDir, 'sidebar.json'), 'utf8')).pinnedThreads[0];
  assert.equal(stored.archived, true);
  assert.equal(stored.name, thread.name);
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  await h.restart(() => h.fake.archived.delete(thread.id));
  const restored = await h.api('/api/sidebar');
  assert.equal(restored.value.pinnedThreads[0].archived, false);
  assert.equal(restored.value.pinnedThreads[0].name, thread.name);
  assert.equal(h.fake.calls('thread/name/set').length + h.fake.calls('thread/archive').length + h.fake.calls('thread/unarchive').length + h.fake.calls('thread/resume').length, 0);
  assert.equal((await readdir(h.dataDir)).includes('threads.json'), false, 'calibration keeps history outside the body subscription registry');
});

for (const firstRead of ['list', 'snapshot', 'archived-list']) {
  test(`sidebar persists native changes even when ${firstRead} refreshed the pinned memory first`, async t => {
    const h = await fixture(t);
    const thread = fixtureThread('pin-memory-before-disk', h.workspace, { name: 'Old disk title' });
    h.fake.threads.set(thread.id, thread);
    await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
    await h.restart(() => {
      thread.name = 'Fresh native title';
      if (firstRead === 'archived-list') h.fake.archived.add(thread.id);
    });
    const path = firstRead === 'snapshot' ? `/api/threads/${thread.id}` : '/api/threads' + (firstRead === 'archived-list' ? '?archived=1' : '');
    const first = await h.api(path);
    assert.equal(first.status, 200);
    assert.equal((first.value.thread || first.value.threads[0]).name, thread.name);
    const sidebar = await h.api('/api/sidebar');
    assert.equal(sidebar.value.error, undefined);
    assert.equal(sidebar.value.pinnedThreads[0].name, thread.name);
    const stored = JSON.parse(await readFile(join(h.dataDir, 'sidebar.json'), 'utf8')).pinnedThreads[0];
    assert.equal(stored.name, thread.name, 'the already-fresh in-memory metadata still needs its first successful disk write');
    assert.equal(stored.archived, firstRead === 'archived-list');
    assert.equal(h.fake.calls('thread/resume').length, 0);
  });
}

test('sidebar calibration retries its disk write after a storage failure and skips unchanged writes', async t => {
  const h = await fixture(t);
  const thread = fixtureThread('retry-pinned-metadata', h.workspace, { name: 'Saved title' });
  h.fake.threads.set(thread.id, thread);
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  thread.name = 'Renamed while offline';
  await mkdir(join(h.dataDir, 'sidebar.json.tmp'));
  assert.ok((await h.api('/api/sidebar')).value.error);
  assert.equal(JSON.parse(await readFile(join(h.dataDir, 'sidebar.json'), 'utf8')).pinnedThreads[0].name, 'Saved title');
  await rm(join(h.dataDir, 'sidebar.json.tmp'), { recursive: true });
  assert.equal((await h.api('/api/sidebar')).value.error, undefined);
  assert.equal(JSON.parse(await readFile(join(h.dataDir, 'sidebar.json'), 'utf8')).pinnedThreads[0].name, thread.name);
  await mkdir(join(h.dataDir, 'sidebar.json.tmp'));
  assert.equal((await h.api('/api/sidebar')).value.error, undefined, 'unchanged persisted fields need no additional disk write');
});

test('archive calibration invalidates a live receipt even when the native archive notification was missed', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.liveUpdates, true);
  h.fake.archived.add(thread.id);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].archived, true);
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.liveUpdates, false);
  h.fake.archived.delete(thread.id);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].archived, false);
  assert.equal((await h.api(`/api/threads/${thread.id}`)).value.liveUpdates, false);
  assert.equal((await h.api(`/api/threads/${thread.id}/turns`, { method: 'POST', body: { text: 'Explicitly continue after calibration' } })).status, 200);
  assert.equal(h.fake.calls('thread/resume').length, 1);
});

test('sidebar calibration follows all named result pages to the pinned ID without discovering other histories', async t => {
  const h = await fixture(t);
  const thread = fixtureThread('later-pinned-result', h.workspace, { name: 'Shared native title', updatedAt: 1 });
  h.fake.threads.set(thread.id, thread);
  h.fake.archived.add(thread.id);
  for (let index = 0; index < 100; index++) {
    const other = fixtureThread(`other-archived-${index}`, h.workspace, { name: thread.name, updatedAt: 10 + index });
    h.fake.threads.set(other.id, other);
    h.fake.archived.add(other.id);
  }
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  const result = await h.api('/api/sidebar');
  assert.equal(result.value.error, undefined);
  assert.equal(result.value.pinnedThreads[0].archived, true);
  const calls = h.fake.calls('thread/list');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].params.searchTerm, thread.name);
  assert.equal(calls[0].params.limit, 100);
  assert.equal(calls[1].params.cursor, '100');
  const stream = await h.events();
  h.fake.send({ method: 'thread/name/updated', params: { threadId: 'other-archived-0', threadName: 'PRIVATE_UNDISCOVERED_TITLE' } });
  h.fake.send({ method: 'thread/name/updated', params: { threadId: thread.id, threadName: 'Known pin barrier' } });
  await stream.waitFor(event => event.method === 'thread/name/updated' && event.params.threadId === thread.id);
  assert.equal(stream.events.some(event => JSON.stringify(event).includes('PRIVATE_UNDISCOVERED_TITLE')), false);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('failed sidebar calibration preserves the known archive state and returns an error for the page to show', async t => {
  const h = await fixture(t);
  const thread = fixtureThread('failed-pinned-sync', h.workspace, { name: 'Pinned history' });
  h.fake.threads.set(thread.id, thread);
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  h.fake.archived.add(thread.id);
  h.fake.handlers.set('thread/list', () => { throw new Error('Fixture pin archive lookup unavailable'); });
  const result = await h.api('/api/sidebar');
  assert.equal(result.status, 200);
  assert.match(result.value.error, /Fixture pin archive lookup unavailable/);
  assert.equal(result.value.pinnedThreads[0].archived, false);
  h.fake.handlers.delete('thread/list');
  const retried = await h.api('/api/sidebar');
  assert.equal(retried.value.error, undefined);
  assert.equal(retried.value.pinnedThreads[0].archived, true);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/interrupt').length, 0);
});

test('a newer pin archive or title event supersedes an in-flight sidebar calibration', async t => {
  const h = await fixture(t);
  const thread = fixtureThread('racing-pinned-sync', h.workspace, { name: 'Before' });
  h.fake.threads.set(thread.id, thread);
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  const stream = await h.events();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('thread/list', async () => { await gate; return { data: [], nextCursor: null }; });
  const pending = h.api('/api/sidebar');
  await h.fake.waitForCall('thread/list');
  thread.name = 'New event title';
  h.fake.archived.add(thread.id);
  h.fake.send({ method: 'thread/name/updated', params: { threadId: thread.id, threadName: thread.name } });
  h.fake.send({ method: 'thread/archived', params: { threadId: thread.id } });
  await stream.waitFor(event => event.method === 'workbench/sidebar' && event.params.pinnedThreads[0]?.archived);
  release();
  const result = await pending;
  assert.equal(result.value.pinnedThreads[0].name, thread.name);
  assert.equal(result.value.pinnedThreads[0].archived, true);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('archive rejects running and waiting sessions and never interrupts a task implicitly', async t => {
  const h = await fixture(t);
  const local = await h.create();
  const stored = h.fake.threads.get(local.id);
  for (const activeFlags of [[], ['waitingOnApproval'], ['waitingOnUserInput']]) {
    stored.status = { type: 'active', activeFlags };
    const result = await h.api(`/api/threads/${local.id}/archive`, { method: 'POST', body: { archived: true } });
    assert.equal(result.status, 409);
    assert.match(result.value.error.message, /先停止/);
  }
  stored.status = { type: 'idle' };
  const stream = await h.events();
  h.fake.send({ id: 'pending-before-archive', method: 'item/tool/requestUserInput', params: { threadId: local.id, questions: [] } });
  await stream.waitFor(event => event.method === 'workbench/request');
  assert.equal((await h.api(`/api/threads/${local.id}/archive`, { method: 'POST', body: { archived: true } })).status, 409);
  assert.equal(h.fake.calls('thread/archive').length + h.fake.calls('thread/resume').length + h.fake.calls('turn/interrupt').length, 0);
});

test('a title event during the archive preflight cannot mask a fresh active status', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  h.fake.handlers.set('thread/read', (params, { send }) => {
    send({ method: 'thread/name/updated', params: { threadId: thread.id, threadName: 'Concurrent title' } });
    return { thread: { ...h.fake.threads.get(params.threadId), status: { type: 'active', activeFlags: [] } } };
  });
  const result = await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } });
  assert.equal(result.status, 409);
  assert.equal(h.fake.calls('thread/archive').length, 0);
});

test('discovered title and archive events synchronize metadata while unopened bodies and unknown metadata stay private', async t => {
  const h = await fixture(t);
  const history = fixtureThread('discovered-metadata', h.workspace, { name: 'Before' });
  h.fake.threads.set(history.id, history);
  await h.api('/api/threads');
  await h.api(`/api/threads/${history.id}/pin`, { method: 'POST', body: { pinned: true } });
  const stream = await h.events();
  history.name = 'External title';
  h.fake.send({ method: 'thread/name/updated', params: { threadId: history.id, threadName: history.name, privateExtra: 'PRIVATE_METADATA' } });
  await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.name === history.name);
  h.fake.archived.add(history.id);
  h.fake.send({ method: 'thread/archived', params: { threadId: history.id, privateExtra: 'PRIVATE_METADATA' } });
  await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.archived);
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: history.id, delta: 'PRIVATE_BODY' } });
  h.fake.send({ id: 'private-metadata-request', method: 'item/tool/requestUserInput', params: { threadId: history.id, questions: [] } });
  h.fake.send({ method: 'thread/name/updated', params: { threadId: 'unknown-thread', threadName: 'PRIVATE_UNKNOWN' } });
  h.fake.archived.delete(history.id);
  h.fake.send({ method: 'thread/unarchived', params: { threadId: history.id } });
  await stream.waitFor(event => event.method === 'thread/unarchived');
  assert.equal(stream.events.some(event => /PRIVATE_|private-metadata-request/.test(JSON.stringify(event))), false);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].name, history.name);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].archived, false);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/turns/list').length, 0);
});

test('native status updates discovered unopened roots through metadata without exposing bodies, unknown IDs, or extra fields', async t => {
  const h = await fixture(t, { reconnectDelay: 60_000 });
  const owned = await h.create();
  const history = fixtureThread('unopened-status', h.workspace);
  const child = fixtureThread('status-child', h.workspace, { parentThreadId: history.id });
  h.fake.threads.set(history.id, history);
  h.fake.threads.set(child.id, child);
  await h.api('/api/threads');
  assert.equal((await h.api(`/api/threads/${history.id}/pin`, { method: 'POST', body: { pinned: true } })).status, 200);
  const before = await readFile(join(h.dataDir, 'threads.json'), 'utf8');
  const reads = h.fake.calls('thread/read').length;
  const stream = await h.events();
  for (const id of ['unknown-status', child.id]) {
    h.fake.send({ method: 'thread/status/changed', params: { threadId: id,
      status: { type: 'active', activeFlags: [] }, privateExtra: 'PRIVATE_UNDISCOVERED' } });
  }
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: history.id, delta: 'PRIVATE_UNOPENED_BODY' } });
  h.fake.send({ id: 'private-status-question', method: 'item/tool/requestUserInput',
    params: { threadId: history.id, questions: [{ question: 'PRIVATE_UNOPENED_QUESTION' }] } });
  h.fake.send({ method: 'thread/status/changed', params: { threadId: history.id,
    status: { type: 'active', activeFlags: ['waitingOnApproval', 'PRIVATE_FLAG', 'waitingOnUserInput'], privateExtra: 'PRIVATE_STATUS' },
    privateExtra: 'PRIVATE_PARAMS', delta: 'PRIVATE_DELTA', turn: { items: [agentItem('private-item', 'PRIVATE_TURN')] } } });
  const changed = await stream.waitFor(event => event.method === 'thread/status/changed' && event.params.threadId === history.id);
  const expected = { type: 'active', activeFlags: ['waitingOnApproval', 'waitingOnUserInput'] };
  assert.deepEqual(changed.params, { threadId: history.id, status: expected });
  assert.equal(Number.isSafeInteger(changed.seq), true);
  h.fake.send({ method: 'thread/status/changed', params: { threadId: owned.id,
    status: { type: 'idle', privateExtra: 'PRIVATE_OWNED_STATUS' }, privateExtra: 'PRIVATE_OWNED_PARAMS' } });
  const observed = await stream.waitFor(event => event.method === 'thread/status/changed' && event.params.threadId === owned.id);
  assert.deepEqual(observed.params, { threadId: owned.id, status: { type: 'idle' } });
  assert.equal(stream.events.some(event => /PRIVATE_|private-status-question/.test(JSON.stringify(event))), false);
  assert.equal(stream.events.some(event => ['unknown-status', child.id].includes(event.params.threadId)), false);
  assert.equal(h.fake.calls('thread/read').length, reads, 'status discovery does not read or open a thread');
  assert.equal(h.fake.calls('thread/turns/list').length + h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  h.fake.disconnect();
  await stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedThreads[0].status, expected, 'the pinned runtime metadata receives the same status');
  assert.equal(await readFile(join(h.dataDir, 'threads.json'), 'utf8'), before);
});

test('concurrent pins persist atomically, and failed sidebar writes never publish a successful preference', async t => {
  const h = await fixture(t);
  const first = await h.create();
  const second = await h.create();
  const path = join(h.dataDir, 'sidebar.json');
  await mkdir(path);
  const stream = await h.events();
  const failed = await h.api(`/api/threads/${first.id}/pin`, { method: 'POST', body: { pinned: true } });
  assert.equal(failed.status, 500);
  assert.equal(failed.value.error.uncertain, true);
  assert.deepEqual((await h.api('/api/sidebar')).value, { pinnedThreads: [], pinnedProjects: [] });
  assert.equal(stream.events.some(event => event.method === 'workbench/sidebar'), false);
  await rm(path, { recursive: true });
  const results = await Promise.all([first, second].map(thread => h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } })));
  assert.ok(results.every(result => result.status === 200));
  await h.restart();
  const pins = (await h.api('/api/sidebar')).value.pinnedThreads;
  assert.deepEqual(new Set(pins.map(thread => thread.id)), new Set([first.id, second.id]));
  assert.ok(pins.every(thread => thread.pinned));
  assert.equal((await stat(path)).mode & 0o777, 0o600);
  const unpinned = await h.api(`/api/threads/${first.id}/pin`, { method: 'POST', body: { pinned: false } });
  assert.equal(unpinned.value.thread.pinned, false);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedThreads.map(thread => thread.id), [second.id]);
  assert.equal(h.fake.calls('thread/resume').length, 0);
});

test('metadata APIs validate values, main-thread scope, and request origins before writing', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  h.fake.threads.set('child-metadata', fixtureThread('child-metadata', h.workspace, { source: 'subAgent' }));
  for (const [action, body] of [
    ['name', {}], ['name', { name: '' }], ['name', { name: 'line\nbreak' }], ['name', { name: 'x'.repeat(201) }],
    ['name', { name: 'valid', extra: true }], ['archive', { archived: 'true' }], ['archive', null],
    ['pin', { pinned: 1 }], ['pin', []],
  ]) assert.equal((await h.api(`/api/threads/${thread.id}/${action}`, { method: 'POST', body })).status, 400, action);
  for (const [action, body] of [['name', { name: 'New' }], ['archive', { archived: true }], ['pin', { pinned: true }]]) {
    assert.equal((await h.api(`/api/threads/child-metadata/${action}`, { method: 'POST', body })).status, 404);
    assert.equal((await h.api(`/api/threads/${thread.id}/${action}`, { method: 'POST', body,
      headers: { Origin: 'https://foreign.example' } })).status, 403);
  }
  assert.equal(h.fake.calls('thread/name/set').length + h.fake.calls('thread/archive').length + h.fake.calls('thread/resume').length, 0);
});

for (const operation of ['name', 'archive']) {
  for (const failure of ['rejection', 'timeout']) {
    test(`HTTP ${operation} ${failure} returns an honest receipt without retrying`, async t => {
      const h = await fixture(t, { rpcTimeout: 100 });
      const thread = await h.create();
      const method = operation === 'name' ? 'thread/name/set' : 'thread/archive';
      h.fake.handlers.set(method, params => {
        if (failure === 'timeout') {
          h.fake.defaultResult(method, params);
          return NO_REPLY;
        }
        const cause = new Error('Fixture mutation rejected');
        cause.code = -32010;
        throw cause;
      });
      const result = await h.api(`/api/threads/${thread.id}/${operation}`, { method: 'POST',
        body: operation === 'name' ? { name: 'Attempted title' } : { archived: true } });
      assert.equal(result.status, failure === 'timeout' ? 504 : 502);
      assert.equal(result.value.error.uncertain, failure === 'timeout');
      assert.equal(Object.hasOwn(result.value, 'thread'), false);
      assert.equal(h.fake.calls(method).length, 1);
      assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/interrupt').length, 0);
    });
  }
}

test('native success followed by a registry failure reports uncertain while retaining the actual archive state', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const path = join(h.dataDir, 'threads.json');
  await rm(path);
  await mkdir(path);
  const result = await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } });
  assert.equal(result.status, 500);
  assert.equal(result.value.error.uncertain, true);
  assert.ok(h.fake.archived.has(thread.id));
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
  assert.equal(h.fake.calls('thread/archive').length, 1);
});

test('an old list cannot reintroduce a thread archived while the page was in flight', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const old = { ...h.fake.threads.get(thread.id) };
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('thread/list', async () => { await gate; return { data: [old], nextCursor: null }; });
  const pending = h.api('/api/threads');
  await h.fake.waitForCall('thread/list');
  assert.equal((await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } })).status, 200);
  release();
  assert.deepEqual((await pending).value.threads, []);
  h.fake.handlers.delete('thread/list');
  assert.deepEqual((await h.api('/api/threads')).value.threads, []);
});

test('an old read cannot undo a newer title or pinned overlay, and metadata writes share the turn lock', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const old = { ...h.fake.threads.get(thread.id), turns: [] };
  let releaseRead;
  const readGate = new Promise(resolve => { releaseRead = resolve; });
  t.after(() => releaseRead());
  h.fake.handlers.set('thread/read', async () => { await readGate; return { thread: old }; });
  const snapshot = h.api(`/api/threads/${thread.id}`);
  await h.fake.waitForCall('thread/read');
  let releaseRename;
  const renameGate = new Promise(resolve => { releaseRename = resolve; });
  t.after(() => releaseRename());
  h.fake.handlers.set('thread/name/set', async params => { await renameGate; return h.fake.defaultResult('thread/name/set', params); });
  const renamed = h.api(`/api/threads/${thread.id}/name`, { method: 'POST', body: { name: 'Latest title' } });
  await h.fake.waitForCall('thread/name/set');
  for (const [action, body] of [['pin', { pinned: true }], ['archive', { archived: true }], ['turns', { text: 'Do not race' }]]) {
    assert.equal((await h.api(`/api/threads/${thread.id}/${action}`, { method: 'POST', body })).status, 409);
  }
  releaseRename();
  assert.equal((await renamed).status, 200);
  assert.equal((await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } })).status, 200);
  releaseRead();
  const fresh = await snapshot;
  assert.equal(fresh.value.thread.name, 'Latest title');
  assert.equal(fresh.value.thread.pinned, true);
  assert.equal(h.fake.calls('thread/archive').length + h.fake.calls('turn/start').length + h.fake.calls('thread/resume').length, 0);
});

test('late native list and read snapshots preserve a newer status for a discovered root without freezing unrelated metadata', async t => {
  for (const operation of ['list', 'read']) await t.test(operation, async t => {
    const h = await fixture(t);
    const history = fixtureThread(`status-race-${operation}`, h.workspace, { name: 'Before', recencyAt: 1_800_000_000 });
    h.fake.threads.set(history.id, history);
    await h.api('/api/threads');
    const stream = await h.events();
    const method = operation === 'list' ? 'thread/list' : 'thread/read';
    const callCount = h.fake.calls(method).length;
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    h.fake.handlers.set(method, async params => {
      const receipt = structuredClone(h.fake.defaultResult(method, params));
      const row = operation === 'list' ? receipt.data.find(thread => thread.id === history.id) : receipt.thread;
      row.name = 'Fresh reply title';
      row.recencyAt = 1_900_000_000;
      await gate;
      return receipt;
    });
    const pending = h.api(operation === 'list' ? '/api/threads' : `/api/threads/${history.id}`);
    await h.fake.waitForCall(method, callCount + 1);
    const expected = { type: 'active', activeFlags: ['waitingOnUserInput'] };
    h.fake.send({ method: 'thread/status/changed', params: { threadId: history.id, status: expected } });
    await stream.waitFor(event => event.method === 'thread/status/changed');
    release();
    const result = await pending;
    assert.equal(result.status, 200);
    const row = operation === 'list' ? result.value.threads.find(thread => thread.id === history.id) : result.value.thread;
    assert.deepEqual(row.status, expected);
    assert.equal(row.name, 'Fresh reply title');
    assert.equal(row.recencyAt, 1_900_000_000);
    assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
    if (operation === 'list') assert.equal(h.fake.calls('thread/read').length + h.fake.calls('thread/turns/list').length, 0);
  });
});

async function completionFixture(t, options) {
  const h = await fixture(t, options);
  const thread = await h.create();
  const stream = await h.events();
  h.fake.handlers.set('thread/goal/get', () => ({ goal: null }));
  h.fake.handlers.set('thread/list', params => {
    if (!params.ancestorThreadId) return h.fake.defaultResult('thread/list', params);
    const children = [...h.fake.threads.values()].filter(child => {
      let parent = child.parentThreadId || child.source?.subAgent?.thread_spawn?.parent_thread_id;
      const visited = new Set();
      while (parent && !visited.has(parent)) {
        if (parent === params.ancestorThreadId) return h.fake.archived.has(child.id) === (params.archived === true);
        visited.add(parent);
        const ancestor = h.fake.threads.get(parent);
        parent = ancestor?.parentThreadId || ancestor?.source?.subAgent?.thread_spawn?.parent_thread_id;
      }
      return false;
    });
    const offset = Number(params.cursor || 0);
    const end = offset + params.limit;
    return { data: children.slice(offset, end), nextCursor: end < children.length ? String(end) : null };
  });
  let serial = 0;
  return Object.assign(h, {
    thread, stream,
    start(id = 'completion-turn', threadId = thread.id) {
      const native = h.fake.threads.get(threadId);
      const turn = fixtureTurn(id, [], 'inProgress');
      native.turns.push(turn);
      native.status = { type: 'active', activeFlags: [] };
      h.fake.send({ method: 'turn/started', params: { threadId, turn } });
      return turn;
    },
    finish(turn, { status = 'completed', text = 'Finished.', threadId = thread.id } = {}) {
      Object.assign(turn, { status, items: [agentItem(turn.id + '-answer', text)] });
      h.fake.threads.get(threadId).status = { type: 'idle' };
      h.fake.send({ method: 'turn/completed', params: { threadId, turn } });
    },
    async barrier() {
      const value = ++serial;
      h.fake.send({ method: 'completion-fixture/barrier', params: { threadId: thread.id, value } });
      await stream.waitFor(event => event.method === 'completion-fixture/barrier' && event.params.value === value);
    },
    completions() { return stream.events.filter(event => event.method === 'workbench/turn-completed'); },
    async quiet() {
      // A short bounded quiet window verifies the absence of an asynchronous SSE result.
      await new Promise(resolve => setTimeout(resolve, 40));
      await this.barrier();
      assert.deepEqual(this.completions(), []);
    },
  });
}

test('completion notifications expose a capability and emit one fresh minimal terminal event', async t => {
  const h = await completionFixture(t);
  assert.equal((await h.api('/api/status')).value.completionNotificationsSupported, true);
  assert.equal((await h.stream.waitFor(event => event.method === 'workbench/status')).params.completionNotificationsSupported, true);
  const turn = h.start();
  h.finish(turn);
  const completed = await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
  assert.deepEqual(completed.params, { threadId: h.thread.id, turnId: turn.id, status: 'completed' });
  assert.deepEqual(h.fake.calls('thread/turns/list').at(-1).params,
    { threadId: h.thread.id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' });
  assert.ok(h.fake.calls('thread/list').some(call => call.params.ancestorThreadId === h.thread.id &&
    call.params.sourceKinds[0] === 'subAgentThreadSpawn' && call.params.useStateDbOnly === true));
  h.fake.send({ method: 'turn/completed', params: { threadId: h.thread.id, turn } });
  await h.barrier();
  assert.equal(h.completions().length, 1);
  const fresh = await h.events();
  await fresh.waitFor(event => event.method === 'workbench/status');
  assert.equal(fresh.events.some(event => event.method === 'workbench/turn-completed'), false, 'SSE reconnect does not replay history');
  assert.equal(Object.hasOwn((await h.api('/api/status')).value, 'completedTurns'), false);
});

test('completion notifications require an observed running turn and reject historical or superseded finishes', async t => {
  for (const scenario of ['historical', 'superseded', 'latest-running', 'latest-mismatch', 'already-finished-snapshot']) {
    await t.test(scenario, async t => {
      const h = await completionFixture(t);
      let turn;
      if (scenario === 'historical' || scenario === 'already-finished-snapshot') {
        turn = fixtureTurn('historical');
        h.fake.threads.get(h.thread.id).turns.push(turn);
        if (scenario === 'already-finished-snapshot') assert.equal((await h.api(`/api/threads/${h.thread.id}`)).status, 200);
      } else turn = h.start();
      if (scenario === 'superseded') h.start('newer-turn');
      if (scenario === 'latest-mismatch') h.fake.threads.get(h.thread.id).turns.push(fixtureTurn('newer-persisted-turn'));
      if (scenario === 'latest-running') {
        h.fake.send({ method: 'turn/completed', params: { threadId: h.thread.id, turn: fixtureTurn(turn.id) } });
      } else h.finish(turn);
      await h.quiet();
    });
  }
});

test('completion notifications can observe the latest running turn in a current snapshot', async t => {
  const h = await completionFixture(t);
  const turn = fixtureTurn('snapshot-running', [], 'inProgress');
  h.fake.threads.get(h.thread.id).turns.push(turn);
  h.fake.threads.get(h.thread.id).status = { type: 'active', activeFlags: [] };
  assert.equal((await h.api(`/api/threads/${h.thread.id}`)).status, 200);
  h.finish(turn);
  assert.equal((await h.stream.waitFor(event => event.method === 'workbench/turn-completed')).params.turnId, turn.id);
});

test('completion notifications confirm queue and goal state, with interrupted and failed semantics', async t => {
  const scenarios = [
    ['queued', { queued: true }], ['unknown-queue', { queue: {} }], ['queue-failure', { queueError: true }],
    ['active-goal', { goal: { status: 'active' } }], ['unknown-goal', { goalResponse: {} }],
    ['goal-failure', { goalError: true }], ['unknown-goal-status', { goal: { status: 'new-status' } }],
    ['failed-with-queue', { status: 'failed', queued: true }],
    ['failed-ignores-active-goal', { status: 'failed', goal: { status: 'active' }, notify: true }],
    ['interrupted-ignores-queue-and-goal', { status: 'interrupted', queued: true, goal: { status: 'active' }, notify: true }],
    ['paused-goal', { goal: { status: 'paused' }, notify: true }],
  ];
  for (const [name, scenario] of scenarios) await t.test(name, async t => {
    const h = await completionFixture(t);
    if (scenario.queued) h.fake.queues.set(h.thread.id, [{ id: 'queued', input: [{ type: 'text', text: 'next', text_elements: [] }] }]);
    if (scenario.queue) h.fake.handlers.set('thread/queue/list', () => scenario.queue);
    if (scenario.queueError) h.fake.handlers.set('thread/queue/list', () => { throw new Error('queue unavailable'); });
    if (scenario.goal || scenario.goalResponse) h.fake.handlers.set('thread/goal/get', () => scenario.goalResponse || { goal: { threadId: h.thread.id, ...scenario.goal } });
    if (scenario.goalError) h.fake.handlers.set('thread/goal/get', () => { throw new Error('goal unavailable'); });
    const turn = h.start();
    h.finish(turn, { status: scenario.status });
    if (scenario.notify) assert.equal((await h.stream.waitFor(event => event.method === 'workbench/turn-completed')).params.status, scenario.status || 'completed');
    else await h.quiet();
  });
});

test('completion notifications read every descendant page and retain unpersisted active descendants', async t => {
  for (const scenario of ['paged-active', 'unpersisted-active', 'source-parent-active', 'idle-descendants', 'descendant-request']) {
    await t.test(scenario, async t => {
      const h = await completionFixture(t);
      const child = fixtureThread('child', h.workspace, { parentThreadId: h.thread.id,
        source: { subAgent: { thread_spawn: { parent_thread_id: h.thread.id, depth: 1 } } }, status: { type: 'active', activeFlags: [] } });
      if (scenario === 'source-parent-active') child.parentThreadId = null;
      if (scenario === 'idle-descendants' || scenario === 'descendant-request') child.status = { type: 'idle' };
      const turn = h.start();
      if (scenario === 'paged-active') {
        h.fake.handlers.set('thread/list', params => !params.ancestorThreadId ? h.fake.defaultResult('thread/list', params)
          : !params.cursor ? { data: [fixtureThread('idle-child', h.workspace, { parentThreadId: h.thread.id })], nextCursor: 'last' }
            : { data: [child], nextCursor: null });
      } else if (scenario === 'unpersisted-active') h.fake.send({ method: 'thread/started', params: { thread: child } });
      else h.fake.threads.set(child.id, child);
      if (scenario === 'descendant-request') {
        h.fake.send({ method: 'thread/started', params: { thread: child } });
        h.fake.send({ id: 'child-question', method: 'item/tool/requestUserInput', params: { threadId: child.id, questions: [] } });
      }
      h.finish(turn);
      if (scenario === 'idle-descendants') await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
      else await h.quiet();
      assert.equal(h.stream.events.some(event => event.params.threadId === child.id || event.params.thread?.id === child.id), false,
        'unopened child events and request bodies remain private');
      if (scenario === 'paged-active') assert.ok(h.fake.calls('thread/list').some(call => call.params.cursor === 'last'));
    });
  }
});

test('completion notifications accept unloaded roots and historical descendants without erasing observed activity', async t => {
  for (const scenario of ['root-unloaded', 'root-unload-tail', 'child-unloaded', 'archived-child-unloaded',
    'child-unload-tail', 'observed-active-child-unloaded', 'observed-running-child-unloaded', 'unknown-child-status']) {
    await t.test(scenario, async t => {
      const h = await completionFixture(t);
      const turn = h.start();
      let release;
      if (scenario.endsWith('tail')) {
        const gate = new Promise(resolve => { release = resolve; });
        t.after(() => release());
        h.fake.handlers.set('thread/goal/get', async () => { await gate; return { goal: null }; });
      }
      const child = fixtureThread('unloaded-child', h.workspace, { parentThreadId: h.thread.id,
        source: { subAgent: { thread_spawn: { parent_thread_id: h.thread.id, depth: 1 } } }, status: { type: 'notLoaded' } });
      if (!scenario.startsWith('root-')) {
        if (scenario === 'unknown-child-status') child.status = { type: 'future-status' };
        if (scenario === 'child-unload-tail') child.status = { type: 'idle' };
        h.fake.threads.set(child.id, child);
        if (scenario === 'archived-child-unloaded') h.fake.archived.add(child.id);
        if (scenario.startsWith('observed-')) {
          h.fake.send({ method: 'thread/started', params: { thread: { ...child, status: { type: 'active', activeFlags: [] } } } });
          if (scenario === 'observed-running-child-unloaded') {
            h.fake.send({ method: 'turn/started', params: { threadId: child.id, turn: fixtureTurn('running-child-turn', [], 'inProgress') } });
          }
          h.fake.send({ method: 'thread/status/changed', params: { threadId: child.id, status: { type: 'notLoaded' } } });
        }
        if (scenario === 'child-unload-tail') h.fake.send({ method: 'thread/started', params: { thread: child } });
      }
      h.finish(turn);
      if (scenario === 'root-unloaded') h.fake.threads.get(h.thread.id).status = { type: 'notLoaded' };
      if (release) {
        await h.fake.waitForCall('thread/goal/get');
        const threadId = scenario === 'root-unload-tail' ? h.thread.id : child.id;
        h.fake.threads.get(threadId).status = { type: 'notLoaded' };
        h.fake.send({ method: 'thread/status/changed', params: { threadId, status: { type: 'notLoaded' } } });
        await h.barrier();
        release();
      }
      if (scenario.startsWith('observed-') || scenario === 'unknown-child-status') await h.quiet();
      else await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
    });
  }
});

test('completion notifications cancel an in-flight check when work changes and do not retry the same finish', async t => {
  for (const change of ['next-turn', 'queue', 'goal', 'request', 'active', 'active-thread-start', 'child', 'operation', 'disconnect']) {
    await t.test(change, async t => {
      const h = await completionFixture(t, { reconnectDelay: 60_000 });
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      t.after(() => release());
      h.fake.handlers.set('thread/goal/get', async () => { await gate; return { goal: null }; });
      const turn = h.start();
      h.finish(turn);
      await h.fake.waitForCall('thread/goal/get');
      let operation;
      if (change === 'next-turn') h.start('next-turn');
      if (change === 'queue') h.fake.send({ method: 'thread/queue/changed', params: { threadId: h.thread.id } });
      if (change === 'goal') h.fake.send({ method: 'thread/goal/cleared', params: { threadId: h.thread.id } });
      if (change === 'request') h.fake.send({ id: 'pending-approval', method: 'item/commandExecution/requestApproval', params: { threadId: h.thread.id } });
      if (change === 'active') h.fake.send({ method: 'thread/status/changed', params: { threadId: h.thread.id, status: { type: 'active', activeFlags: [] } } });
      if (change === 'active-thread-start') h.fake.send({ method: 'thread/started', params: { thread: {
        ...h.fake.threads.get(h.thread.id), status: { type: 'active', activeFlags: [] },
      } } });
      if (change === 'child') h.fake.send({ method: 'thread/started', params: { thread: fixtureThread('late-child', h.workspace,
        { parentThreadId: h.thread.id, source: { subAgent: { thread_spawn: { parent_thread_id: h.thread.id, depth: 1 } } } }) } });
      if (change === 'operation') {
        operation = h.api(`/api/threads/${h.thread.id}/name`, { method: 'POST', body: { name: 'A new title' } });
        assert.equal((await operation).status, 200);
      }
      if (change === 'disconnect') {
        h.fake.disconnect();
        await h.stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
      } else await h.barrier();
      release();
      if (change === 'disconnect') {
        await h.app.connection.connect();
        await h.stream.waitFor(event => event.method === 'workbench/resync');
      }
      h.fake.send({ method: 'turn/completed', params: { threadId: h.thread.id, turn } });
      await h.quiet();
    });
  }
});

test('completion notifications use the full last agent message and exact Codex quiet markers', async t => {
  const scenarios = [
    ['skip', ':: SKIP_COMPLETION ::', 'completed', false],
    ['padded-skip', '<![CDATA[ :: SKIP_COMPLETION :: ]]>', 'completed', false],
    ['failed-skip', ':: SKIP_COMPLETION ::', 'failed', true],
    ['interrupted-skip', ':: SKIP_COMPLETION ::', 'interrupted', true],
    ['embedded-skip', 'Keep :: SKIP_COMPLETION :: as documentation.', 'completed', true],
    ['lowercase-skip', ':: skip_completion ::', 'completed', true],
    ['ordinary-dont-notify', 'DONT_NOTIFY', 'completed', true],
    ['heartbeat-dont-notify', 'Result\n<heartbeat><decision>dont_notify</decision></heartbeat>', 'completed', false],
    ['failed-dont-notify', '<heartbeat><decision>DONT_NOTIFY</decision></heartbeat>', 'failed', false],
    ['last-heartbeat-wins', '<heartbeat><decision>DONT_NOTIFY</decision></heartbeat>\n<heartbeat><decision>NOTIFY</decision></heartbeat>', 'completed', true],
    ['heartbeat-message-skip', 'Visible\n<heartbeat><decision>NOTIFY</decision><message>:: SKIP_COMPLETION ::</message></heartbeat>', 'completed', false],
  ];
  for (const [name, text, status, notify] of scenarios) await t.test(name, async t => {
    const h = await completionFixture(t);
    const turn = h.start();
    h.finish(turn, { text, status });
    if (notify) await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
    else { await h.fake.waitForCall('thread/items/list'); await h.quiet(); }
    assert.ok(h.fake.calls('thread/items/list').length > 0, 'the final full text is read from the native item API');
  });
});

test('completion notifications skip unsupported, archived, active, and unknown thread contexts', async t => {
  const contexts = [
    { source: 'unknown' }, { source: 'cli' }, { source: { custom: 'automation' } },
    { threadSource: 'aeon' }, { threadSource: 'realtime_voice' }, { threadSource: 'chatgpt_hidden' }, { threadSource: 'dreaming' },
    { originator: 'chatgpt_cca' }, { originator: 'chatgpt_cca_local_dev' }, { extra: { hidden: true } }, { ephemeral: true },
    { status: { type: 'active', activeFlags: [] } }, { status: { type: 'systemError' } }, { status: { type: 'future-status' } },
    { status: null }, { archived: true },
  ];
  for (const [index, context] of contexts.entries()) await t.test(String(index), async t => {
    const h = await completionFixture(t);
    const turn = h.start();
    h.finish(turn);
    Object.assign(h.fake.threads.get(h.thread.id), context);
    if (context.archived) {
      h.fake.archived.add(h.thread.id);
      h.fake.send({ method: 'thread/archived', params: { threadId: h.thread.id } });
    }
    await h.quiet();
  });
});

test('completion notifications wait until final verification to check an earlier turn-start receipt', async t => {
  const h = await completionFixture(t);
  let releaseReceipt;
  let releaseCheck;
  const receiptGate = new Promise(resolve => { releaseReceipt = resolve; });
  const checkGate = new Promise(resolve => { releaseCheck = resolve; });
  t.after(() => { releaseReceipt(); releaseCheck(); });
  h.fake.handlers.set('turn/start', async params => {
    const result = h.fake.defaultResult('turn/start', params);
    h.fake.send({ method: 'turn/started', params: { threadId: h.thread.id, turn: result.turn } });
    h.finish(result.turn);
    await receiptGate;
    return result;
  });
  h.fake.handlers.set('thread/goal/get', async () => { await checkGate; return { goal: null }; });
  const response = h.api(`/api/threads/${h.thread.id}/turns`, { method: 'POST', body: { text: 'A quick reply' } });
  await h.fake.waitForCall('thread/goal/get');
  assert.deepEqual(h.completions(), []);
  releaseReceipt();
  assert.equal((await response).status, 200);
  releaseCheck();
  await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
});

test('late turn-start receipts preserve newer native thread status in events and cached GET results', async t => {
  for (const operation of ['turns', 'queue/start']) {
    for (const state of ['completed', 'failed', 'interrupted', 'newer-turn', 'native-status']) {
      await t.test(`${operation}: ${state}`, async t => {
        const h = await completionFixture(t, { reconnectDelay: 60_000 });
        let release;
        const gate = new Promise(resolve => { release = resolve; });
        t.after(() => release());
        const rpc = operation === 'turns' ? 'turn/start' : 'thread/queue/start';
        if (operation === 'queue/start') h.fake.queues.set(h.thread.id, [{ id: 'queued-input',
          input: [{ type: 'text', text: 'A queued quick reply', text_elements: [] }], clientUserMessageId: 'queued-client' }]);
        let turn;
        h.fake.handlers.set(rpc, async params => {
          const result = h.fake.defaultResult(rpc, params);
          turn = result.turn;
          const receipt = structuredClone(result);
          if (operation === 'turns') h.fake.send({ method: 'turn/started', params: { threadId: h.thread.id, turn } });
          h.finish(turn, { status: ['completed', 'failed', 'interrupted'].includes(state) ? state : 'completed' });
          await gate;
          return receipt;
        });
        const response = h.api(`/api/threads/${h.thread.id}/${operation}`, { method: 'POST',
          body: operation === 'turns' ? { text: 'A quick reply' } : { queuedSubmissionId: 'queued-input' } });
        const terminal = await h.stream.waitFor(event => event.method === 'turn/completed');
        // Let the completion check finish its native reads while the old mutation receipt is held.
        await h.fake.waitForCall('thread/items/list');
        let expected = { type: 'idle' };
        if (state === 'newer-turn') h.start('newer-native-turn');
        if (state === 'newer-turn' || state === 'native-status') {
          expected = { type: 'active', activeFlags: ['waitingOnApproval'] };
          h.fake.threads.get(h.thread.id).status = expected;
          h.fake.send({ method: 'thread/status/changed', params: { threadId: h.thread.id, status: expected } });
          await h.stream.waitFor(event => event.method === 'thread/status/changed');
        }
        release();
        assert.equal((await response).status, 200);
        const receiptEvent = await h.stream.waitFor(event => event.seq >= terminal.seq &&
          event.method === (operation === 'turns' ? 'workbench/threads' : 'workbench/thread-updated'));
        const receiptThread = receiptEvent.params.thread || receiptEvent.params.threads.find(thread => thread.id === h.thread.id);
        h.fake.disconnect();
        await h.stream.waitFor(event => event.method === 'workbench/status' && !event.params.connected);
        const cached = await h.api('/api/threads');
        assert.equal(cached.status, 200);
        assert.deepEqual({ receipt: receiptThread.status, cachedGet: cached.value.threads.find(thread => thread.id === h.thread.id).status },
          { receipt: expected, cachedGet: expected }, 'both the HTTP receipt event and cached GET retain the newer native status');
      });
    }
  }
});

test('a pending model choice keeps the completion notification for the currently running turn', async t => {
  const h = await completionFixture(t), turn = h.start();
  installModelSettings(h);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  h.fake.handlers.set('thread/settings/update', async () => { await gate; return {}; });
  const pending = h.api(`/api/threads/${h.thread.id}/model`, { method: 'POST', body: { model: 'fixture-next', effort: 'low' } });
  await h.fake.waitForCall('thread/settings/update');
  try {
    h.finish(turn);
    const completed = await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
    assert.equal(completed.params.turnId, turn.id);
  } finally { release(); assert.equal((await pending).status, 200); }
});

test('pending permission changes keep completion notifications for the active turn', async t => {
  const h = await completionFixture(t), turn = h.start();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  h.fake.handlers.set('thread/settings/update', async params => { await gate; return h.fake.changePermissions(params.threadId, params); });
  const saving = h.api(`/api/threads/${h.thread.id}/permissions`, { method: 'POST', body: { selection: 'ask' } });
  await h.fake.waitForCall('thread/settings/update');
  try {
    h.finish(turn);
    assert.equal((await h.stream.waitFor(event => event.method === 'workbench/turn-completed')).params.turnId, turn.id);
  } finally { release(); assert.equal((await saving).status, 200); }
});

test('completion notifications skip unresolved local operations and pending root requests without later replay', async t => {
  for (const scenario of ['operation', 'request']) await t.test(scenario, async t => {
    const h = await completionFixture(t);
    const turn = h.start();
    let release;
    let action;
    if (scenario === 'operation') {
      const gate = new Promise(resolve => { release = resolve; });
      t.after(() => release());
      h.fake.handlers.set('thread/name/set', async params => { await gate; return h.fake.defaultResult('thread/name/set', params); });
      action = h.api(`/api/threads/${h.thread.id}/name`, { method: 'POST', body: { name: 'Unconfirmed' } });
      await h.fake.waitForCall('thread/name/set');
    } else h.fake.send({ id: 'root-pending', method: 'item/tool/requestUserInput', params: { threadId: h.thread.id, questions: [] } });
    h.finish(turn);
    await h.fake.waitForCall('thread/items/list');
    await h.quiet();
    if (scenario === 'operation') { release(); assert.equal((await action).status, 200); }
    else h.fake.send({ method: 'serverRequest/resolved', params: { threadId: h.thread.id, requestId: 'root-pending' } });
    h.fake.send({ method: 'turn/completed', params: { threadId: h.thread.id, turn } });
    await h.quiet();
  });
});

test('completion notifications do not revive a turn from an older in-progress snapshot', async t => {
  const h = await completionFixture(t);
  const turn = fixtureTurn('old-running-snapshot', [], 'inProgress');
  h.fake.threads.get(h.thread.id).turns.push(turn);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('thread/turns/list', async params => {
    if (params.itemsView !== 'summary') return h.fake.defaultResult('thread/turns/list', params);
    const stale = structuredClone(turn);
    await gate;
    return { data: [stale], nextCursor: null };
  });
  const response = h.api(`/api/threads/${h.thread.id}`);
  await h.fake.waitForCall('thread/turns/list');
  h.finish(turn);
  await h.barrier();
  release();
  assert.equal((await response).status, 200);
  h.fake.send({ method: 'turn/completed', params: { threadId: h.thread.id, turn } });
  await h.quiet();
});

test('completion notifications page backward to the last full agent message, regardless of phase', async t => {
  const h = await completionFixture(t);
  const turn = h.start();
  h.fake.handlers.set('thread/items/list', params => !params.cursor
    ? { data: [itemEntry(turn.id, commandItem('last-command', 'output', h.workspace))], nextCursor: 'older-items' }
    : { data: [itemEntry(turn.id, { ...agentItem('quiet-commentary', ':: SKIP_COMPLETION ::'), phase: 'commentary' }),
      itemEntry(turn.id, agentItem('earlier-answer', 'Earlier visible answer'))], nextCursor: null });
  h.finish(turn, { text: 'An incomplete event body is not the final item record' });
  await h.quiet();
  assert.ok(h.fake.calls('thread/items/list').some(call => call.params.cursor === 'older-items'));
});

test('completion notifications skip failed or unknown descendant, turn, and item reads', async t => {
  const scenarios = ['descendant-failure', 'descendant-next-unknown', 'descendant-cycle', 'unknown-turn', 'unknown-items', 'failed-items'];
  for (const scenario of scenarios) await t.test(scenario, async t => {
    const h = await completionFixture(t);
    if (scenario.startsWith('descendant-')) h.fake.handlers.set('thread/list', params => {
      if (!params.ancestorThreadId) return h.fake.defaultResult('thread/list', params);
      if (scenario === 'descendant-failure') throw new Error('descendants unavailable');
      return { data: [], ...(scenario === 'descendant-cycle' ? { nextCursor: 'same-page' } : {}) };
    });
    if (scenario === 'unknown-turn') h.fake.handlers.set('thread/turns/list', () => ({ data: null }));
    if (scenario === 'unknown-items') h.fake.handlers.set('thread/items/list', () => ({ data: [] }));
    if (scenario === 'failed-items') h.fake.handlers.set('thread/items/list', () => { throw new Error('items unavailable'); });
    h.finish(h.start());
    await h.quiet();
    if (scenario === 'descendant-cycle') assert.equal(h.fake.calls('thread/list').filter(call => call.params.ancestorThreadId).length, 2);
  });
});

function installReadStates(h) {
  const states = new Map();
  const previousList = h.fake.handlers.get('thread/list');
  let revision = 0;
  h.fake.handlers.set('thread/read', params => ({ ...h.fake.defaultResult('thread/read', params),
    ...(states.has(params.threadId) ? { readState: structuredClone(states.get(params.threadId)) } : {}) }));
  h.fake.handlers.set('thread/list', (params, context) => {
    const result = previousList ? previousList(params, context) : h.fake.defaultResult('thread/list', params);
    return { ...result, readStates: Object.fromEntries(result.data.filter(thread => states.has(thread.id))
      .map(thread => [thread.id, structuredClone(states.get(thread.id))])) };
  });
  h.fake.handlers.set('thread/readState/update', params => {
    const current = states.get(params.threadId);
    if (!current || current.revision !== params.expectedRevision) {
      throw Object.assign(new Error('Fixture read state revision conflict'), { code: -32055 });
    }
    const readState = { revision: `native-receipt-${++revision}`, firstUnread: params.operation.type === 'read' ? null : { type: 'threadStart' } };
    states.set(params.threadId, readState);
    return { readState };
  });
  return { states, change(threadId, readState, extra = {}) {
    states.set(threadId, readState);
    h.fake.send({ method: 'thread/readState/changed', params: { threadId, readState, ...extra } });
  } };
}

test('native read state metadata preserves missing, unavailable, and opaque receipts across history and sidebar reads', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const receipt = { revision: ' native/Revision "A" ', firstUnread: { type: 'turn', turnId: 'completed-turn' } };
  for (const id of ['receipt', 'unavailable', 'ineligible', 'position-unknown']) h.fake.threads.set(id, fixtureThread(id, h.workspace));
  native.states.set('receipt', receipt);
  native.states.set('unavailable', null);
  native.states.set('position-unknown', { revision: 'opaque-without-position' });
  const listing = (await h.api('/api/threads')).value;
  for (const row of listing.threads) assert.equal(Number.isSafeInteger(row.readStateEventCursor), true);
  assert.deepEqual(listing.threads.find(row => row.id === 'receipt').readState, receipt);
  assert.equal(listing.threads.find(row => row.id === 'unavailable').readState, null);
  assert.equal(Object.hasOwn(listing.threads.find(row => row.id === 'ineligible'), 'readState'), false);
  assert.deepEqual(listing.threads.find(row => row.id === 'position-unknown').readState, { revision: 'opaque-without-position' });
  for (const id of ['receipt', 'unavailable', 'ineligible']) {
    const snapshot = (await h.api(`/api/threads/${id}`)).value;
    assert.equal(Number.isSafeInteger(snapshot.readStateEventCursor), true);
    assert.equal(Object.hasOwn(snapshot, 'readState'), native.states.has(id));
    assert.deepEqual(snapshot.readState, native.states.get(id));
    assert.deepEqual(snapshot.thread.readState, native.states.get(id));
  }
  assert.equal((await h.api('/api/threads/receipt/pin', { method: 'POST', body: { pinned: true } })).status, 200);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedThreads[0].readState, receipt);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/readState/update').length, 0);
  h.fake.handlers.set('thread/list', params => ({ ...h.fake.defaultResult('thread/list', params), readStates: null }));
  assert.ok((await h.api('/api/threads')).value.threads.every(thread => thread.readState === null));
});

test('read state writes forward the exact seen revision and return the native receipt without resuming history', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const thread = fixtureThread('cold-read-state', h.workspace);
  h.fake.threads.set(thread.id, thread);
  const before = { revision: ' Seen/Revision "A" ', firstUnread: { type: 'turn', turnId: 'old-result' } };
  native.states.set(thread.id, before);
  const stream = await h.events();
  assert.equal((await h.api('/api/status')).value.readStateSupported, true);
  assert.equal((await stream.waitFor(event => event.method === 'workbench/status')).params.readStateSupported, true);
  const result = await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST',
    body: { expectedRevision: before.revision, operation: { type: 'read' } } });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(h.fake.calls('thread/readState/update')[0].params,
    { threadId: thread.id, expectedRevision: before.revision, operation: { type: 'read' } });
  assert.deepEqual(result.value.readState, native.states.get(thread.id));
  assert.equal(result.value.readState.firstUnread, null);
  assert.deepEqual(result.value.thread.readState, result.value.readState);
  assert.equal(Number.isSafeInteger(result.value.readStateEventCursor), true);
  await stream.waitFor(event => event.method === 'workbench/thread-updated' && event.params.thread.readState?.revision === result.value.readState.revision);
  const unread = await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST',
    body: { expectedRevision: result.value.readState.revision, operation: { type: 'unread' } } });
  assert.equal(unread.status, 200);
  assert.deepEqual(unread.value.readState.firstUnread, { type: 'threadStart' });
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('thread/queue/start').length, 0);
});

test('snapshot read state witnesses retain their own response cursor while newer native changes advance row metadata', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const thread = await h.create();
  const before = { revision: 'transcript-seen', firstUnread: { type: 'turn', turnId: 'visible-turn' } };
  const after = { revision: 'new-result-unseen', firstUnread: { type: 'turn', turnId: 'new-turn' } };
  native.states.set(thread.id, before);
  const stream = await h.events();
  h.fake.handlers.set('thread/read', (params, { socket, message, send }) => {
    socket._socket.cork();
    send({ id: message.id, result: { ...h.fake.defaultResult('thread/read', params), readState: before } });
    native.states.set(thread.id, after);
    send({ method: 'thread/readState/changed', params: { threadId: thread.id, readState: after } });
    socket._socket.uncork();
    return NO_REPLY;
  });
  const snapshot = await h.api(`/api/threads/${thread.id}`);
  const changed = await stream.waitFor(event => event.method === 'thread/readState/changed');
  assert.equal(snapshot.status, 200);
  assert.deepEqual(snapshot.value.readState, before);
  assert.ok(snapshot.value.readStateEventCursor < changed.seq);
  assert.deepEqual(snapshot.value.thread.readState, after);
  assert.equal(snapshot.value.thread.readStateEventCursor, changed.seq);
  assert.ok(snapshot.value.eventCursor >= changed.seq, 'the later turn-page cursor cannot replace the read-state witness boundary');
});

test('late read state lists, snapshots, and write receipts preserve newer native metadata and its cursor as a pair', async t => {
  for (const operation of ['list', 'read', 'update']) await t.test(operation, async t => {
    const h = await fixture(t);
    const native = installReadStates(h);
    const thread = await h.create();
    const before = { revision: 'seen-before-operation', firstUnread: { type: 'threadStart' } };
    const after = { revision: 'newer-external-mark', firstUnread: { type: 'turn', turnId: 'unseen-result' } };
    native.states.set(thread.id, before);
    await h.api('/api/threads');
    const stream = await h.events();
    const method = { list: 'thread/list', read: 'thread/read', update: 'thread/readState/update' }[operation];
    const nativeHandler = h.fake.handlers.get(method);
    const callCount = h.fake.calls(method).length;
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    let receipt;
    h.fake.handlers.set(method, async (params, context) => {
      receipt = structuredClone(nativeHandler(params, context));
      await gate;
      return receipt;
    });
    const pending = operation === 'list' ? h.api('/api/threads') : operation === 'read' ? h.api(`/api/threads/${thread.id}`)
      : h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST', body: { expectedRevision: before.revision, operation: { type: 'read' } } });
    await h.fake.waitForCall(method, callCount + 1);
    native.change(thread.id, after);
    const changed = await stream.waitFor(event => event.method === 'thread/readState/changed');
    release();
    const response = await pending;
    assert.equal(response.status, 200);
    const row = operation === 'list' ? response.value.threads.find(row => row.id === thread.id) : response.value.thread;
    assert.deepEqual(row.readState, after);
    assert.equal(row.readStateEventCursor, changed.seq);
    if (operation !== 'list') {
      assert.deepEqual(response.value.readState, receipt.readState, 'the raw native receipt stays distinct from current row metadata');
      assert.ok(response.value.readStateEventCursor >= changed.seq);
    }
    assert.equal(h.fake.calls('thread/resume').length, 0);
  });
});

test('native read state metadata synchronizes unopened and pinned roots without exposing unknown or child events', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const thread = fixtureThread('unopened-read-state', h.workspace);
  const child = fixtureThread('private-child-read-state', h.workspace, { source: 'subAgent', parentThreadId: thread.id });
  h.fake.threads.set(thread.id, thread);
  h.fake.threads.set(child.id, child);
  native.states.set(thread.id, { revision: 'before', firstUnread: null });
  await h.api('/api/threads');
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  const stream = await h.events();
  const after = { revision: 'external-unread', firstUnread: { type: 'threadStart' } };
  native.change('unknown-private-read-state', { revision: 'PRIVATE_UNKNOWN', firstUnread: null });
  native.change(child.id, { revision: 'PRIVATE_CHILD', firstUnread: null });
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: thread.id, delta: 'PRIVATE_BODY' } });
  native.change(thread.id, after, { privateExtra: 'PRIVATE_EXTRA' });
  const changed = await stream.waitFor(event => event.method === 'thread/readState/changed');
  assert.deepEqual(changed.params, { threadId: thread.id, readState: after });
  const updated = await stream.waitFor(event => event.method === 'workbench/thread-updated');
  assert.deepEqual(updated.params.thread.readState, after);
  assert.equal(updated.params.thread.readStateEventCursor, changed.seq);
  assert.equal(stream.events.some(event => /PRIVATE_/.test(JSON.stringify(event))), false);
  assert.deepEqual((await h.api('/api/sidebar')).value.pinnedThreads[0].readState, after);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/turns/list').length, 0);
});

test('fresh missing read state receipts clear old values while metadata-only responses preserve existing native state', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const thread = await h.create();
  const before = { revision: 'will-be-unavailable', firstUnread: null };
  native.states.set(thread.id, before);
  await h.api('/api/threads');
  const archived = await h.api(`/api/threads/${thread.id}/archive`, { method: 'POST', body: { archived: true } });
  assert.deepEqual(archived.value.thread.readState, before, 'native archive responses have no read-state receipt');
  native.states.delete(thread.id);
  const listed = (await h.api('/api/threads?archived=1')).value.threads[0];
  assert.equal(Object.hasOwn(listed, 'readState'), false);
  assert.equal(Number.isSafeInteger(listed.readStateEventCursor), true);
  native.states.set(thread.id, before);
  assert.deepEqual((await h.api(`/api/threads/${thread.id}`)).value.thread.readState, before);
  native.states.delete(thread.id);
  const snapshot = (await h.api(`/api/threads/${thread.id}`)).value;
  assert.equal(Object.hasOwn(snapshot, 'readState'), false);
  assert.equal(Object.hasOwn(snapshot.thread, 'readState'), false);
  assert.equal(Number.isSafeInteger(snapshot.readStateEventCursor), true);
  assert.equal(Number.isSafeInteger(snapshot.thread.readStateEventCursor), true);
});

test('read state updates neither persist native receipts nor require a writable local registry', async t => {
  const h = await fixture(t);
  const native = installReadStates(h);
  const thread = await h.create();
  const before = { revision: 'durable-native-only', firstUnread: { type: 'threadStart' } };
  native.states.set(thread.id, before);
  await h.api(`/api/threads/${thread.id}`);
  await h.api(`/api/threads/${thread.id}/pin`, { method: 'POST', body: { pinned: true } });
  await h.api(`/api/threads/${thread.id}/name`, { method: 'POST', body: { name: 'Metadata is still saved' } });
  const paths = ['threads.json', 'sidebar.json'].map(name => join(h.dataDir, name));
  for (const path of paths) assert.equal(/readState|durable-native-only/.test(await readFile(path, 'utf8')), false);
  for (const path of paths) { await rm(path); await mkdir(path); }
  const stream = await h.events();
  const result = await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST',
    body: { expectedRevision: before.revision, operation: { type: 'read' } } });
  assert.equal(result.status, 200);
  native.change(thread.id, { revision: 'native-event-only', firstUnread: { type: 'threadStart' } });
  await stream.waitFor(event => event.method === 'thread/readState/changed');
  assert.equal(stream.events.some(event => event.method === 'workbench/storageError'), false);
  for (const path of paths) assert.equal((await readdir(path)).length, 0);
});

test('read state updates coexist with session writes and do not cancel an in-flight completion check', async t => {
  for (const scenario of ['read-state-during-name', 'name-during-read-state', 'completion']) await t.test(scenario, async t => {
    const h = await completionFixture(t);
    const native = installReadStates(h);
    const before = { revision: 'seen-running-or-idle', firstUnread: { type: 'threadStart' } };
    native.states.set(h.thread.id, before);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    t.after(() => release());
    const method = scenario === 'read-state-during-name' ? 'thread/name/set'
      : scenario === 'name-during-read-state' ? 'thread/readState/update' : 'thread/goal/get';
    const handler = h.fake.handlers.get(method) || ((params) => h.fake.defaultResult(method, params));
    h.fake.handlers.set(method, async (params, context) => { const result = handler(params, context); await gate; return result; });
    const mark = () => h.api(`/api/threads/${h.thread.id}/read-state`, { method: 'POST',
      body: { expectedRevision: before.revision, operation: { type: 'read' } } });
    const name = () => h.api(`/api/threads/${h.thread.id}/name`, { method: 'POST', body: { name: 'Concurrent metadata' } });
    const pending = scenario === 'read-state-during-name' ? name() : scenario === 'name-during-read-state' ? mark() : null;
    if (scenario === 'completion') h.finish(h.start());
    await h.fake.waitForCall(method);
    const other = await (scenario === 'name-during-read-state' ? name() : mark());
    assert.equal(other.status, 200, JSON.stringify(other.value));
    if (scenario === 'completion') {
      native.change(h.thread.id, other.value.readState);
      await h.stream.waitFor(event => event.method === 'thread/readState/changed');
    }
    release();
    if (pending) assert.equal((await pending).status, 200);
    else await h.stream.waitFor(event => event.method === 'workbench/turn-completed');
  });
});

test('read state write failures preserve native errors or uncertain outcomes without retrying the mutation', async t => {
  for (const failure of ['conflict', 'unsupported', 'timeout', 'disconnect', 'malformed']) await t.test(failure, async t => {
    const h = await fixture(t, { rpcTimeout: 80, reconnectDelay: 60_000 });
    const native = installReadStates(h);
    const thread = await h.create();
    const before = { revision: 'actual-seen-revision', firstUnread: { type: 'threadStart' } };
    native.states.set(thread.id, before);
    const update = h.fake.handlers.get('thread/readState/update');
    h.fake.handlers.set('thread/readState/update', params => {
      if (failure === 'conflict' || failure === 'unsupported') throw Object.assign(new Error(`Fixture ${failure}`),
        { code: failure === 'conflict' ? -32055 : -32601 });
      update(params);
      if (failure === 'disconnect') h.fake.disconnect();
      return failure === 'malformed' ? { readState: null } : NO_REPLY;
    });
    const response = await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST',
      body: { expectedRevision: before.revision, operation: { type: 'read' } } });
    assert.equal(response.status, failure === 'timeout' ? 504 : 502);
    assert.equal(response.value.error.uncertain, !['conflict', 'unsupported'].includes(failure));
    if (failure === 'conflict' || failure === 'unsupported') {
      assert.equal(response.value.error.code, failure === 'conflict' ? -32055 : -32601);
      assert.equal(response.value.error.message, `Fixture ${failure}`);
    }
    assert.equal(Object.hasOwn(response.value, 'readState'), false);
    if (failure === 'disconnect') await h.app.connection.connect();
    const fresh = await h.api(`/api/threads/${thread.id}`);
    assert.equal(fresh.status, 200);
    assert.deepEqual(fresh.value.readState, native.states.get(thread.id), 'read-only reconciliation observes the accepted native outcome');
    assert.equal(h.fake.calls('thread/readState/update').length, 1);
    assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  });
});

test('read state writes validate the exact operation, origin, and root scope before native mutation', async t => {
  const h = await fixture(t);
  installReadStates(h);
  const thread = await h.create();
  const valid = { expectedRevision: 'opaque', operation: { type: 'read' } };
  const invalid = [null, [], {}, { ...valid, expectedRevision: 5 }, { expectedRevision: 'opaque' },
    { ...valid, operation: null }, { ...valid, operation: [] }, { ...valid, operation: { type: 'toggle' } },
    { ...valid, operation: { type: 'read', force: true } }, { ...valid, threadId: 'other' }];
  for (const body of invalid) assert.equal((await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST', body })).status, 400);
  assert.equal((await h.api(`/api/threads/${thread.id}/read-state`, { method: 'POST', body: valid,
    headers: { Origin: 'https://foreign.example' } })).status, 403);
  h.fake.threads.set('private-child-read-state', fixtureThread('private-child-read-state', h.workspace, { source: 'subAgent', parentThreadId: thread.id }));
  for (const id of ['private-child-read-state', 'missing-read-state']) {
    assert.equal((await h.api(`/api/threads/${id}/read-state`, { method: 'POST', body: valid })).status, 404);
  }
  assert.equal(h.fake.calls('thread/readState/update').length + h.fake.calls('thread/resume').length, 0);
});

async function skillMetadata(h, name = 'fixture-skill', patch = {}) {
  const directory = join(h.root, 'native-skills', name);
  await mkdir(directory, { recursive: true });
  const path = join(directory, 'SKILL.md');
  await writeFile(path, `---\nname: ${name}\n---\n# Fixture 技能\n`);
  return { name, path, scope: 'user', enabled: true, description: 'Fixture description', ...patch };
}

function installSkills(h, skills = []) {
  const scopes = new Map([[h.workspace, { skills, errors: [] }]]);
  h.fake.handlers.set('skills/list', ({ cwds }) => ({ data: cwds.map(cwd => ({ cwd,
    ...(scopes.get(cwd) || { skills: [], errors: [] }) })) }));
  h.fake.handlers.set('skills/config/write', params => {
    const rows = [...scopes.values()].flatMap(scope => scope.skills);
    const matching = rows.filter(skill => params.name != null ? skill.name === params.name : skill.path === params.path);
    if (!matching.length) throw Object.assign(new Error('Fixture skill is not listed'), { code: -32600 });
    for (const skill of matching) skill.enabled = params.enabled;
    return { effectiveEnabled: params.enabled };
  });
  return { scopes };
}

test('skills lists canonical project roots in one native request and isolates missing registered scopes', async t => {
  const h = await fixture(t);
  const skill = await skillMetadata(h, 'plain', { privateExtra: 'skill-private', dependencies: { tools: [{ command: 'credential-canary' }] } });
  const project = join(h.root, 'project 中文');
  const missing = join(h.root, 'removed-project');
  const alias = join(h.root, 'workspace-alias');
  await Promise.all([mkdir(project), mkdir(missing), symlink(h.workspace, alias, 'dir')]);
  assert.equal((await h.api('/api/projects', { method: 'POST', body: { path: missing } })).status, 201);
  await rm(missing, { recursive: true });
  const initialDataFiles = (await readdir(h.dataDir)).sort();
  const native = installSkills(h, [skill]);
  native.scopes.set(project, { skills: [], errors: [{ path: join(project, '.agents/skills/broken/SKILL.md'),
    message: 'Invalid skill frontmatter', privateExtra: 'error-private' }] });
  const handler = h.fake.handlers.get('skills/list');
  h.fake.handlers.set('skills/list', params => {
    const result = handler(params);
    result.data.push({ cwd: '/not-requested', skills: [{ ...skill, description: 'unrequested-private' }], errors: [] });
    return result;
  });
  const query = new URLSearchParams({ forceReload: '1' });
  for (const cwd of [alias, h.workspace + '/.', project, missing, missing]) query.append('cwd', cwd);
  const listed = await h.api('/api/skills?' + query);
  assert.equal(listed.status, 200, JSON.stringify(listed.value));
  assert.deepEqual(h.fake.calls('skills/list').map(call => call.params), [{ cwds: [h.workspace, project], forceReload: true }]);
  assert.deepEqual(listed.value.data.map(scope => scope.cwd), [h.workspace, project, missing]);
  assert.equal(listed.value.data[0].skills[0].name, 'plain');
  assert.deepEqual(listed.value.data[1].errors, native.scopes.get(project).errors.map(({ path, message }) => ({ path, message })));
  assert.deepEqual(listed.value.data[2], { cwd: missing, skills: [], errors: [{ path: missing, message: '目录不存在。' }] });
  assert.equal(/credential-canary|skill-private|error-private|unrequested-private/.test(JSON.stringify(listed.value)), false);
  const defaults = await h.api('/api/skills');
  assert.deepEqual(defaults.value.data.map(scope => scope.cwd), [h.workspace]);
  assert.deepEqual(h.fake.calls('skills/list').at(-1).params, { cwds: [h.workspace], forceReload: false });
  const onlyMissing = await h.api('/api/skills?cwd=' + encodeURIComponent(missing));
  assert.equal(onlyMissing.status, 200);
  assert.equal(onlyMissing.value.data[0].errors.length, 1);
  assert.equal(h.fake.calls('skills/list').length, 2);
  assert.equal((await h.api('/api/status')).value.skillsSupported, true);
  assert.deepEqual((await readdir(h.dataDir)).sort(), initialDataFiles);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('thread/start').length + h.fake.calls('turn/start').length, 0);
});

test('skills validates query and mutation shapes before native calls and stays unavailable offline', async t => {
  const h = await fixture(t);
  const skill = await skillMetadata(h);
  installSkills(h, [skill]);
  for (const query of ['cwd=', 'cwd=relative', 'cwd=%00', 'forceReload=true', 'forceReload=1&forceReload=0', 'config=private']) {
    const result = await h.api('/api/skills?' + query);
    assert.equal(result.status, 400, query);
    assert.equal(result.value.error.code, 'SKILL_INPUT_INVALID');
  }
  for (const path of ['/api/skills/detail', '/api/skills/detail?path=a&path=b', '/api/skills/detail?path=a&cwd=/a&cwd=/b',
    '/api/skills/icon?path=a&size=svg', '/api/skills/icon?path=a&resource=private']) {
    assert.equal((await h.api(path)).status, 400, path);
  }
  const valid = { path: skill.path, enabled: false };
  const invalid = [null, [], {}, { ...valid, enabled: 'false' }, { ...valid, enabled: null },
    { ...valid, path: null }, { ...valid, name: 'plugin:skill' }, { ...valid, extraConfig: {} },
    { name: 'plain-name', enabled: true }, { ...valid, cwd: null }, { ...valid, cwd: 'relative' },
    { ...valid, cwd: '\0' }, { ...valid, path: '\0' }];
  for (const body of invalid) assert.equal((await h.api('/api/skills/enabled', { method: 'POST', body })).status, 400);
  assert.equal((await h.api('/api/skills/enabled?config=private', { method: 'POST', body: valid })).status, 400);
  assert.equal((await h.api('/api/skills/enabled', { method: 'POST', body: valid,
    headers: { Origin: 'https://foreign.example' } })).status, 403);
  assert.equal((await h.api('/api/skills/enabled', { method: 'POST', body: valid,
    headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal(h.fake.calls('skills/list').length + h.fake.calls('skills/config/write').length, 0);
  const offline = await fixture(t, { offline: true });
  assert.equal((await offline.api('/api/status')).value.skillsSupported, true);
  assert.equal((await offline.api('/api/skills')).status, 503);
  assert.equal((await offline.api('/api/skills/enabled', { method: 'POST', body: valid })).status, 503);
  assert.equal(offline.fake.messages.length, 0);
});

test('skills detail and icon reselect the current cwd native list and expose only the declared local resource', async t => {
  const h = await fixture(t);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
  const skill = await skillMetadata(h);
  const icon = join(dirname(skill.path), 'icon.png');
  await writeFile(icon, image);
  skill.interface = { displayName: 'Fixture display', defaultPrompt: '$fixture-skill', iconSmall: icon,
    iconLarge: 'https://private.example/icon.png', iconSmallUrl: 'https://private.example/token' };
  const native = installSkills(h, [skill]);
  const query = new URLSearchParams({ cwd: h.workspace, path: skill.path });
  const detail = await h.api('/api/skills/detail?' + query);
  assert.equal(detail.status, 200);
  assert.deepEqual(detail.value, { cwd: h.workspace, name: skill.name, path: skill.path, markdown: await readFile(skill.path, 'utf8') });
  const raw = await fetch(h.base + '/api/skills/icon?' + query + '&size=small');
  assert.equal(raw.status, 200);
  assert.equal(raw.headers.get('content-type'), 'image/png');
  assert.equal(raw.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(raw.headers.get('cache-control'), 'no-store');
  assert.deepEqual(Buffer.from(await raw.arrayBuffer()), image);
  const listed = await h.api('/api/skills');
  assert.deepEqual(listed.value.data[0].skills[0].icons, ['small']);
  assert.equal(JSON.stringify(listed.value).includes('private.example'), false);
  assert.equal((await h.api('/api/skills/icon?' + query + '&size=large')).status, 415);
  const adjacent = join(dirname(skill.path), 'private.md');
  await writeFile(adjacent, 'private-content-canary');
  const other = await h.api('/api/skills/detail?' + new URLSearchParams({ path: adjacent }));
  assert.equal(other.status, 404);
  assert.equal(other.value.error.code, 'SKILL_NOT_LISTED');
  assert.equal(JSON.stringify(other.value).includes('private-content-canary'), false);
  const project = join(h.root, 'other-project');
  await mkdir(project);
  assert.equal((await h.api('/api/skills/detail?' + new URLSearchParams({ cwd: project, path: skill.path }))).status, 404);
  native.scopes.get(h.workspace).skills = [];
  assert.equal((await h.api('/api/skills/detail?' + query)).status, 404, 'a prior list never becomes a persistent file grant');
  assert.equal(h.fake.calls('skills/list').length, 7);
  assert.ok(h.fake.calls('skills/list').every(call => call.params.cwds.length === 1 && call.params.forceReload === false));
  assert.equal(h.fake.calls('skills/config/write').length + h.fake.calls('thread/resume').length, 0);
});

test('skills enable uses native namespace names or paths, honors effective state, and broadcasts to both pages', async t => {
  const h = await fixture(t);
  const plain = await skillMetadata(h);
  const namespaced = { name: 'plugin:tool', path: 'skill://plugin/tool', description: 'Plugin skill', scope: 'user', enabled: true };
  installSkills(h, [plain, namespaced]);
  const desktop = await h.events();
  const mobile = await h.events();
  const first = await h.api('/api/skills/enabled', { method: 'POST', body: { cwd: h.workspace, path: plain.path, enabled: false } });
  assert.equal(first.status, 200);
  assert.deepEqual(first.value, { effectiveEnabled: false });
  assert.deepEqual(h.fake.calls('skills/config/write')[0].params, { path: plain.path, enabled: false });
  await Promise.all([desktop, mobile].map(stream => stream.waitFor(event => event.method === 'skills/changed')));
  assert.deepEqual(desktop.events.find(event => event.method === 'skills/changed').params, {});
  assert.deepEqual(mobile.events.find(event => event.method === 'skills/changed').params, {});
  assert.equal((await h.api('/api/skills')).value.data[0].skills[0].enabled, false);
  const second = await h.api('/api/skills/enabled', { method: 'POST', body: { name: namespaced.name, enabled: false } });
  assert.equal(second.status, 200);
  assert.deepEqual(h.fake.calls('skills/config/write')[1].params, { name: namespaced.name, enabled: false });
  h.fake.handlers.set('skills/config/write', (params, { send }) => {
    plain.enabled = true;
    send({ method: 'skills/changed', params: { privateExtra: 'notification-private' } });
    return { effectiveEnabled: true, privateExtra: 'write-private' };
  });
  const constrained = await h.api('/api/skills/enabled', { method: 'POST', body: { path: plain.path, enabled: false } });
  assert.equal(constrained.status, 200, 'a normal native invalidation during the write preserves its effective receipt');
  assert.deepEqual(constrained.value, { effectiveEnabled: true });
  const invalid = [{ path: namespaced.path, enabled: true }, { name: 'unknown:skill', enabled: true }, { path: '/unknown/SKILL.md', enabled: true }];
  for (const body of invalid) assert.equal((await h.api('/api/skills/enabled', { method: 'POST', body })).status, body.path === namespaced.path ? 400 : 404);
  assert.equal(h.fake.calls('skills/config/write').length, 3);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('skills write failures preserve native errors and uncertainty and only reconcile with a read', async t => {
  for (const failure of ['policy', 'unsupported', 'timeout', 'disconnect', 'malformed']) await t.test(failure, async t => {
    const h = await fixture(t, { rpcTimeout: 100, reconnectDelay: 60_000 });
    const skill = await skillMetadata(h);
    installSkills(h, [skill]);
    const write = h.fake.handlers.get('skills/config/write');
    h.fake.handlers.set('skills/config/write', (params, { socket }) => {
      if (failure === 'policy' || failure === 'unsupported') throw Object.assign(new Error(`Fixture ${failure}`),
        { code: failure === 'policy' ? -32055 : -32601 });
      write(params);
      if (failure === 'disconnect') socket.terminate();
      return failure === 'malformed' ? { effectiveEnabled: null, privateExtra: 'write-canary' } : NO_REPLY;
    });
    const result = await h.api('/api/skills/enabled', { method: 'POST', body: { path: skill.path, enabled: false } });
    assert.equal(result.status, failure === 'timeout' ? 504 : 502);
    assert.equal(result.value.error.uncertain, !['policy', 'unsupported'].includes(failure));
    assert.equal(Object.hasOwn(result.value, 'effectiveEnabled'), false);
    assert.equal(JSON.stringify(result.value).includes('write-canary'), false);
    if (failure === 'policy' || failure === 'unsupported') {
      assert.equal(result.value.error.code, failure === 'policy' ? -32055 : -32601);
      assert.equal(result.value.error.message, `Fixture ${failure}`);
    }
    if (failure === 'disconnect') await h.app.connection.connect();
    const reconciled = await h.api('/api/skills');
    assert.equal(reconciled.status, 200);
    assert.equal(reconciled.value.data[0].skills[0].enabled, ['policy', 'unsupported'].includes(failure));
    assert.equal(h.fake.calls('skills/config/write').length, 1);
    assert.equal(h.fake.calls('skills/list').length, 2);
    assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
  });
});

test('skills changed invalidates a pending list before thread filtering and strips every notification payload', async t => {
  const h = await fixture(t);
  const skill = await skillMetadata(h);
  installSkills(h, [skill]);
  const desktop = await h.events();
  const mobile = await h.events();
  const handler = h.fake.handlers.get('skills/list');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  let first = true;
  h.fake.handlers.set('skills/list', async params => {
    if (first) { first = false; await gate; }
    return handler(params);
  });
  const pending = h.api('/api/skills');
  await h.fake.waitForCall('skills/list');
  h.fake.send({ id: 'not-a-notification', method: 'skills/changed', params: { privateExtra: 'request-canary' } });
  h.fake.send({ method: 'skills/changed', params: { threadId: 'unknown-thread', privateExtra: 'notification-canary',
    body: 'private-body', skill: { path: '/private' } } });
  const notifications = await Promise.all([desktop, mobile].map(stream => stream.waitFor(event => event.method === 'skills/changed')));
  for (const event of notifications) {
    assert.deepEqual(event.params, {});
    assert.equal(Number.isInteger(event.seq), true);
    assert.equal(JSON.stringify(event).includes('canary'), false);
  }
  assert.equal(desktop.events.filter(event => event.method === 'skills/changed').length, 1);
  release();
  const stale = await pending;
  assert.equal(stale.status, 409);
  assert.equal(stale.value.error.code, 'SKILLS_STALE');
  assert.equal(stale.value.error.uncertain, false);
  assert.equal((await h.api('/api/skills')).status, 200);
  assert.equal(h.fake.calls('skills/config/write').length, 0);
});

test('skills rejects malformed native scopes without leaking unrequested or malformed metadata', async t => {
  const h = await fixture(t);
  const skill = await skillMetadata(h);
  const replies = [null, {}, { data: [] }, { data: [{ cwd: '/other', skills: [{ ...skill, description: 'private-canary' }], errors: [] }] },
    { data: [{ cwd: h.workspace, skills: [{ ...skill, description: { secret: 'private-canary' } }], errors: [] }] },
    { data: [{ cwd: h.workspace, skills: [skill], errors: [{ path: '/bad', message: { secret: 'private-canary' } }] }] },
    { data: [{ cwd: h.workspace, skills: [], errors: [] }, { cwd: h.workspace, skills: [], errors: [] }] }];
  for (const reply of replies) {
    h.fake.handlers.set('skills/list', () => reply);
    const result = await h.api('/api/skills');
    assert.equal(result.status, 502);
    assert.equal(result.value.error.code, 'SKILLS_PROTOCOL_INVALID');
    assert.equal(result.value.error.uncertain, false);
    assert.equal(JSON.stringify(result.value).includes('private-canary'), false);
  }
  h.fake.handlers.set('skills/list', () => { throw Object.assign(new Error('Fixture skills not supported'), { code: -32601 }); });
  const unsupported = await h.api('/api/skills');
  assert.equal(unsupported.status, 502);
  assert.equal(unsupported.value.error.code, -32601);
});

test('skills never sends an old page mutation after its JSON upload crosses a connection generation', async t => {
  const h = await fixture(t);
  const skill = await skillMetadata(h);
  installSkills(h, [skill]);
  const body = JSON.stringify({ cwd: h.workspace, path: skill.path, enabled: false });
  let requestStarted;
  const started = new Promise(resolve => { requestStarted = resolve; });
  const onRequest = request => { if (request.url === '/api/skills/enabled') requestStarted(); };
  h.app.server.on('request', onRequest);
  const request = httpRequest(h.base + '/api/skills/enabled', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } });
  const result = new Promise((resolve, reject) => {
    request.once('error', reject);
    request.once('response', response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, value: JSON.parse(Buffer.concat(chunks).toString('utf8')) }));
    });
  });
  result.catch(() => {});
  try {
    request.write(body.slice(0, 12));
    await started;
    h.fake.disconnect();
    await h.fake.waitForCall('initialize', 2);
    await h.app.connection.connect();
    request.end(body.slice(12));
    const stale = await result;
    assert.equal(stale.status, 409);
    assert.equal(stale.value.error.code, 'SKILLS_STALE');
    assert.equal(stale.value.error.uncertain, false, 'the write never reached the new native connection');
    assert.equal(h.fake.calls('skills/list').length + h.fake.calls('skills/config/write').length, 0);
  } finally {
    h.app.server.off('request', onRequest);
    request.destroy();
  }
});

function installPlugins(h) {
  const plugin = { id: 'sample@fixture-market', name: 'sample', enabled: true, installed: true, installedAt: 100,
    source: { type: 'local', path: h.workspace }, availability: 'AVAILABLE', disabledReason: null,
    authPolicy: 'ON_USE', installPolicy: 'AVAILABLE', installPolicySource: null, remotePluginId: null,
    shareContext: null, version: null, localVersion: '1.0', keywords: ['documents'],
    interface: { displayName: 'Sample', shortDescription: 'Create a document', developerName: 'Fixture',
      capabilities: [], screenshots: [], screenshotUrls: [] } };
  const marketplace = { name: 'fixture-market', path: join(h.root, 'marketplace.json'), plugins: [plugin], interface: null };
  const inventory = { marketplaces: [marketplace], marketplaceLoadErrors: [], featuredPluginIds: [] };
  const detail = { summary: plugin, marketplaceName: marketplace.name, marketplacePath: marketplace.path,
    description: 'A **real** plugin description.', skills: [], apps: [], appTemplates: [], mcpServers: [],
    hooks: [], scheduledTasks: null, onboardingSkill: null, shareUrl: null };
  const configFile = join(h.root, 'config.toml');
  const userLayer = { name: { type: 'user', file: configFile }, version: 'version-1', config: { privateKey: 'config-private-canary' } };
  const config = { config: { secret: 'config-private-canary' }, layers: [userLayer], origins: {} };
  h.fake.handlers.set('plugin/list', () => inventory);
  h.fake.handlers.set('plugin/read', () => ({ plugin: detail }));
  h.fake.handlers.set('config/read', () => config);
  h.fake.handlers.set('config/batchWrite', ({ edits }) => {
    plugin.enabled = edits[0].value;
    userLayer.version = 'version-2';
    return { status: 'ok', version: userLayer.version, filePath: configFile, overriddenMetadata: { effectiveValue: 'config-private-canary' } };
  });
  h.fake.handlers.set('skills/list', ({ cwds }) => ({ data: cwds.map(cwd => ({ cwd, skills: [], errors: [] })) }));
  const selector = () => ({ id: plugin.id, marketplaceName: marketplace.name, marketplacePath: marketplace.path ?? null });
  const query = () => new URLSearchParams({ cwd: h.workspace, ...selector(), marketplacePath: marketplace.path || '' });
  const body = enabled => ({ cwds: [h.workspace], selector: selector(), enabled });
  return { plugin, marketplace, inventory, detail, config, userLayer, configFile, selector, query, body };
}

test('plugin catalog reuses registered roots and preserves native order, installed selectors, and partial errors', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.plugin.remotePluginId = 'canonical-id';
  n.plugin.interface.category = 'documents';
  const alias = { ...n.plugin, id: 'catalog@curated', installed: false, enabled: false, source: { type: 'remote' },
    interface: { displayName: 'Catalog copy' } };
  const uninstalled = { ...n.plugin, id: 'new@curated', name: 'new', installed: false, remotePluginId: null,
    source: { type: 'local', path: '/source-private-canary/plugin' }, interface: { category: 'files', logo: '/source-private-canary/logo.png' } };
  n.inventory.marketplaces.unshift({ name: 'curated', plugins: [alias, uninstalled] });
  n.inventory.marketplaces.push({ name: 'openai-bundled', path: join(h.root, 'bundled.json'), plugins: [
    { ...n.plugin, id: 'codex-app-tools@openai-bundled', name: 'codex-app-tools', remotePluginId: null } ] });
  n.inventory.marketplaceLoadErrors.push({ marketplacePath: join(h.root, 'broken.json'), message: 'Invalid marketplace' });
  n.inventory.featuredPluginIds = ['canonical-id', 'native-unlisted-id'];
  const project = join(h.root, 'other-project'), missing = join(h.root, 'missing-project');
  await mkdir(project);
  await h.api('/api/projects', { method: 'POST', body: { path: project } });
  const result = await h.api('/api/plugins/catalog');
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(result.value.plugins.map(row => row.key), ['canonical-id', 'new@curated']);
  assert.deepEqual(result.value.plugins[0].selector, n.selector());
  assert.equal(result.value.plugins[0].installed, true);
  assert.equal(result.value.plugins[0].category, 'documents');
  assert.deepEqual(result.value.plugins[1].capabilities, { canEnable: false, enableDisabledReason: 'not_installed' });
  assert.deepEqual(result.value.plugins[1].icons, []);
  assert.deepEqual(result.value.featuredPluginIds, n.inventory.featuredPluginIds);
  assert.deepEqual(result.value.marketplaceLoadErrors, n.inventory.marketplaceLoadErrors);
  assert.equal(JSON.stringify(result.value).includes('private-canary'), false);
  assert.deepEqual(h.fake.calls('plugin/list')[0].params, { cwds: [h.workspace, project], forceRefetch: false });
  const partial = await h.api('/api/plugins/catalog?' + new URLSearchParams([['cwd', project], ['cwd', project], ['cwd', missing]]));
  assert.equal(partial.status, 200);
  assert.deepEqual(partial.value.scopeErrors, [{ cwd: missing, message: '目录不存在。' }]);
  assert.deepEqual(h.fake.calls('plugin/list')[1].params, { cwds: [project], forceRefetch: false });
  assert.equal((await h.api('/api/plugins/catalog?forceRefetch=1')).status, 400);
  assert.equal(h.fake.calls('plugin/list').length, 2);
  for (const method of ['plugin/installed', 'plugin/search', 'plugin/install', 'plugin/uninstall', 'skills/list', 'config/batchWrite']) {
    assert.equal(h.fake.calls(method).length, 0);
  }
});

test('plugin catalog detail returns metadata only and does not authorize old installed actions', async t => {
  const h = await fixture(t), n = installPlugins(h);
  const configReads = h.fake.calls('config/read').length;
  n.plugin.installed = false;
  n.plugin.interface.logo = join(h.workspace, 'logo-private-canary.png');
  n.detail.skills = [{ name: 'sample:write', description: 'Write', enabled: true, path: '/source-private-canary/SKILL.md',
    installedSkill: { path: '/grant-private-canary/SKILL.md' }, interface: { defaultPrompt: 'prompt-private-canary' } }];
  n.detail.apps = [{ id: 'app', name: 'App', installUrl: 'https://auth-private-canary.invalid' }];
  h.fake.handlers.set('skills/list', () => { throw new Error('unexpected-private-canary'); });
  const result = await h.api('/api/plugins/catalog/detail?' + n.query());
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.plugin.installed, false);
  assert.deepEqual(result.value.plugin.icons, []);
  assert.deepEqual(result.value.skillsErrors, []);
  assert.equal(result.value.skills[0].installedSkill, null);
  assert.equal(JSON.stringify(result.value).includes('private-canary'), false);
  assert.deepEqual(h.fake.calls('plugin/read')[0].params, { pluginName: 'sample', marketplacePath: n.marketplace.path });
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 404);
  assert.equal((await h.api('/api/plugins/icon?' + n.query())).status, 404);
  assert.equal((await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) })).status, 404);
  n.plugin.installed = true;
  const current = await h.api('/api/plugins/catalog/detail?' + n.query());
  assert.equal(current.status, 200);
  assert.equal(current.value.plugin.installed, true, 'a change before the fresh inventory is visible as current metadata');
  assert.equal(current.value.skills[0].installedSkill, null);
  assert.equal((await h.api('/api/plugins/catalog/detail?' + n.query() + '&variant=logo')).status, 400);
  for (const method of ['skills/list', 'skills/config/write', 'config/batchWrite']) assert.equal(h.fake.calls(method).length, 0, method);
  assert.equal(h.fake.calls('config/read').length, configReads);
});

test('plugin catalog detail selects from a fresh full list and handles omitted remote marketplace paths', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.plugin.installed = false;
  assert.equal((await h.api('/api/plugins/catalog')).status, 200);
  n.marketplace.plugins = [];
  assert.equal((await h.api('/api/plugins/catalog/detail?' + n.query())).status, 404);
  assert.equal(h.fake.calls('plugin/read').length, 0);
  n.marketplace.plugins = [n.plugin];
  const wrong = n.query(); wrong.set('marketplacePath', join(h.root, 'unlisted.json'));
  assert.equal((await h.api('/api/plugins/catalog/detail?' + wrong)).status, 404);
  assert.equal(h.fake.calls('plugin/read').length, 0);
  n.plugin.source = { type: 'remote' };
  delete n.marketplace.path; delete n.detail.marketplacePath;
  const remote = await h.api('/api/plugins/catalog/detail?' + n.query());
  assert.equal(remote.status, 200, JSON.stringify(remote.value));
  assert.equal(remote.value.plugin.selector.marketplacePath, null);
  assert.deepEqual(h.fake.calls('plugin/read')[0].params, { pluginName: 'sample', remoteMarketplaceName: 'fixture-market' });
  assert.equal(h.fake.calls('skills/list').length, 0);
});

test('plugin catalog rejects changed installation state and reports malformed policy without tightening old reads', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.plugin.installed = false;
  h.fake.handlers.set('plugin/read', () => ({ plugin: { ...n.detail, summary: { ...n.plugin, installed: true } } }));
  const changed = await h.api('/api/plugins/catalog/detail?' + n.query());
  assert.equal(changed.status, 409);
  assert.equal(changed.value.error.code, 'PLUGINS_STALE');
  n.plugin.installed = true;
  n.plugin.authPolicy = 'policy-private-canary';
  const malformed = await h.api('/api/plugins/catalog');
  assert.equal(malformed.status, 502);
  assert.equal(malformed.value.error.code, 'PLUGINS_PROTOCOL_INVALID');
  assert.equal(JSON.stringify(malformed.value).includes('private-canary'), false);
  assert.equal((await h.api('/api/plugins')).status, 200);
  delete n.plugin.authPolicy; delete n.plugin.installPolicy;
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 200);
});

test('plugin catalog detail rejects a plugin revision change while metadata is in flight', async t => {
  const h = await fixture(t), n = installPlugins(h);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('plugin/read', async () => { await gate; return { plugin: n.detail }; });
  const pending = h.api('/api/plugins/catalog/detail?' + n.query());
  await h.fake.waitForCall('plugin/read');
  assert.equal((await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) })).status, 200);
  const skillReads = h.fake.calls('skills/list').length;
  release();
  const stale = await pending;
  assert.equal(stale.status, 409);
  assert.equal(stale.value.error.code, 'PLUGINS_STALE');
  assert.equal(h.fake.calls('skills/list').length, skillReads, 'catalog metadata never starts a skill join');
});

test('plugin catalog detail rejects a disconnected generation before returning metadata', async t => {
  const h = await fixture(t), n = installPlugins(h);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('plugin/read', async () => { await gate; return { plugin: n.detail }; });
  const pending = h.api('/api/plugins/catalog/detail?' + n.query());
  await h.fake.waitForCall('plugin/read');
  h.fake.disconnect();
  await h.fake.waitForCall('initialize', 2); await h.app.connection.connect();
  release();
  const stale = await pending;
  assert.equal(stale.status, 409);
  assert.equal(stale.value.error.code, 'PLUGINS_STALE');
  assert.equal(h.fake.calls('skills/list').length, 0);
});

test('plugins read all registered roots, canonicalize aliases, and retain partial directory errors', async t => {
  const h = await fixture(t), native = installPlugins(h);
  const project = join(h.root, 'second-project'), alias = join(h.root, 'project-alias');
  await mkdir(project); await symlink(project, alias);
  await h.api('/api/projects', { method: 'POST', body: { path: project } });
  const listed = await h.api('/api/plugins');
  assert.equal(listed.status, 200);
  assert.equal(listed.value.plugins[0].selector.id, native.plugin.id);
  assert.deepEqual(h.fake.calls('plugin/list')[0].params, { cwds: [h.workspace, project], forceRefetch: false });
  const query = new URLSearchParams();
  for (const cwd of [alias, project, join(h.root, 'missing')]) query.append('cwd', cwd);
  const partial = await h.api('/api/plugins?' + query);
  assert.equal(partial.status, 200);
  assert.deepEqual(h.fake.calls('plugin/list')[1].params, { cwds: [project], forceRefetch: false });
  assert.deepEqual(partial.value.scopeErrors, [{ cwd: join(h.root, 'missing'), message: '目录不存在。' }]);
  assert.equal((await h.api('/api/plugins?cwd=' + encodeURIComponent(join(h.root, 'missing')))).status, 200);
  assert.deepEqual(h.fake.calls('plugin/list')[2].params, { cwds: [], forceRefetch: false });
  assert.equal(h.fake.calls('plugin/installed').length, 0);
  assert.equal((await h.api('/api/status')).value.pluginsSupported, true);
});

test('plugins exclude uninstalled and hidden entries and use fresh exact selectors for details and icons', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.plugin.extra = 'plugin-private-canary';
  n.marketplace.plugins.push({ ...n.plugin, id: 'not-installed@fixture-market', name: 'not-installed', installed: false });
  n.inventory.marketplaces.push({ name: 'openai-bundled', path: join(h.root, 'bundled.json'), plugins: [
    { ...n.plugin, id: 'codex-app-tools@openai-bundled', name: 'codex-app-tools' },
  ] });
  const listed = await h.api('/api/plugins');
  assert.equal(listed.status, 200);
  assert.equal(listed.value.plugins.length, 1);
  assert.equal(JSON.stringify(listed.value).includes('plugin-private-canary'), false);
  const queries = [
    new URLSearchParams({ ...n.selector(), id: 'not-installed@fixture-market' }),
    new URLSearchParams({ id: 'codex-app-tools@openai-bundled', marketplaceName: 'openai-bundled', marketplacePath: join(h.root, 'bundled.json') }),
    new URLSearchParams({ ...n.selector(), marketplacePath: join(h.root, 'other.json') }),
  ];
  for (const query of queries) assert.equal((await h.api('/api/plugins/detail?' + query)).status, 404);
  assert.equal(h.fake.calls('plugin/read').length, 0);
  const icon = join(h.workspace, 'logo.png'), image = Buffer.from('89504e470d0a1a0a00000000', 'hex');
  await writeFile(icon, image); n.plugin.interface.logo = icon;
  const response = await fetch(h.base + '/api/plugins/icon?' + n.query());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), image);
  n.marketplace.plugins = [];
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 404);
  assert.equal((await h.api('/api/plugins/icon?' + n.query())).status, 404);
  assert.equal(h.fake.calls('plugin/read').length, 0, 'a former list is never a grant to read a removed plugin');
});

test('plugin detail exposes actual metadata without connector state, prompts, config, or arbitrary paths', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.detail.skills = [{ name: 'sample:write', description: 'Write documents', enabled: false,
    path: '/private/raw-skill-canary', dependencies: { secret: 'private-canary' }, interface: { displayName: 'Write' } }];
  n.detail.apps = [{ id: 'app-example', name: 'Example App', description: 'App description', category: 'files',
    installUrl: 'https://private-canary.invalid', connected: true }];
  n.detail.mcpServers = ['example-mcp'];
  n.detail.hooks = [{ key: 'hook1', eventName: 'sessionStart', command: 'private-canary' }];
  n.detail.scheduledTasks = [{ key: 'task1', name: 'Daily', prompt: 'private-canary', schedule: { type: 'daily', time: '09:00' } }];
  n.detail.appTemplates = [{ name: 'private-canary' }];
  const result = await h.api('/api/plugins/detail?' + n.query());
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.equal(result.value.skills[0].enabled, false);
  assert.deepEqual(result.value.apps[0], { id: 'app-example', name: 'Example App', description: 'App description', category: 'files' });
  assert.deepEqual(result.value.mcpServers, ['example-mcp']);
  assert.deepEqual(result.value.hooks, [{ key: 'hook1', eventName: 'sessionStart' }]);
  assert.deepEqual(result.value.scheduledTasks, [{ key: 'task1', name: 'Daily', schedule: { type: 'daily', time: '09:00' } }]);
  assert.equal(/private-canary|raw-skill-canary|connected/.test(JSON.stringify(result.value)), false);
  assert.deepEqual(h.fake.calls('plugin/read')[0].params, { pluginName: 'sample', marketplacePath: n.marketplace.path });
  n.detail.summary = { ...n.plugin, name: 'another' };
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 409);
});

test('remote plugin details use marketplace names while local configuration writes remain unavailable', async t => {
  const h = await fixture(t), n = installPlugins(h);
  n.plugin.source = { type: 'remote' }; n.marketplace.path = null; n.detail.marketplacePath = null;
  const result = await h.api('/api/plugins/detail?' + n.query());
  assert.equal(result.status, 200);
  assert.equal(result.value.plugin.capabilities.canEnable, false);
  assert.equal(result.value.plugin.capabilities.enableDisabledReason, 'remote_service_required');
  assert.deepEqual(h.fake.calls('plugin/read')[0].params, { pluginName: 'sample', remoteMarketplaceName: 'fixture-market' });
  delete n.marketplace.path; delete n.detail.marketplacePath;
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 200);
  assert.deepEqual(h.fake.calls('plugin/read')[1].params, { pluginName: 'sample', remoteMarketplaceName: 'fixture-market' });
  assert.equal((await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) })).status, 409);
  assert.equal(h.fake.calls('config/batchWrite').length, 0);
});

for (const name of ['sample:write', 'plain-write']) test(`plugin skill ${name} uses installed metadata for preview, icons, and one native write`, async t => {
  const h = await fixture(t), n = installPlugins(h);
  const skill = await skillMetadata(h, name, { pluginId: n.plugin.id, enabled: false, shortDescription: 'Installed short',
    interface: { displayName: 'Installed skill', defaultPrompt: 'Write a report in the current project.',
      iconSmall: join(h.root, 'native-skills', name, 'icon.png'), privateExtra: 'interface-private-canary' },
    privateExtra: 'metadata-private-canary', dependencies: { command: 'dependency-private-canary' } });
  const markdown = '---\r\nname: installed-skill\r\n---\r\n# Installed skill\r\n\r\nUse the installed copy.\r\n';
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
  await Promise.all([writeFile(skill.path, markdown), writeFile(skill.interface.iconSmall, image)]);
  installSkills(h, [skill]);
  n.detail.skills = [{ name, path: '/source-private-canary/skills/write/SKILL.md', enabled: true,
    description: 'Source description', interface: { displayName: 'Source skill', defaultPrompt: 'source-private-canary' } }];
  const result = await h.api('/api/plugins/detail?' + n.query());
  assert.equal(result.status, 200, JSON.stringify(result.value));
  const installed = result.value.skills[0].installedSkill;
  assert.equal(result.value.skills[0].enabled, true, 'source metadata does not override installed state');
  assert.equal(installed.enabled, false);
  assert.equal(installed.cwd, h.workspace);
  assert.equal(installed.name, name);
  assert.equal(installed.path, skill.path);
  assert.equal(installed.interface.defaultPrompt, skill.interface.defaultPrompt);
  assert.deepEqual(installed.icons, ['small']);
  assert.equal(/private-canary|iconSmall|dependencies/.test(JSON.stringify(result.value)), false);
  const query = new URLSearchParams({ cwd: installed.cwd, path: installed.path });
  const document = await h.api('/api/skills/detail?' + query);
  assert.equal(document.status, 200);
  assert.equal(document.value.markdown, markdown);
  const icon = await fetch(h.base + '/api/skills/icon?' + query);
  assert.equal(icon.status, 200);
  assert.deepEqual(Buffer.from(await icon.arrayBuffer()), image);
  assert.equal((await h.api('/api/skills/detail?' + new URLSearchParams({ cwd: h.workspace,
    path: n.detail.skills[0].path }))).status, 404, 'source paths do not become a document grant');
  const selector = name.includes(':') ? { name } : { path: installed.path };
  const write = await h.api('/api/skills/enabled', { method: 'POST', body: { cwd: installed.cwd, ...selector, enabled: true } });
  assert.equal(write.status, 200);
  assert.equal(write.value.effectiveEnabled, true);
  assert.equal((await h.api('/api/skills?' + new URLSearchParams({ cwd: h.workspace, forceReload: '1' }))).status, 200);
  assert.equal(h.fake.calls('skills/list').at(-1).params.forceReload, true);
  const fresh = await h.api('/api/plugins/detail?' + n.query());
  assert.equal(fresh.status, 200);
  assert.equal(fresh.value.skills[0].installedSkill.enabled, true);
  assert.deepEqual(h.fake.calls('skills/config/write').map(call => call.params), [{ ...selector, enabled: true }]);
  assert.equal(h.fake.calls('config/batchWrite').length + h.fake.calls('thread/start').length
    + h.fake.calls('turn/start').length + h.fake.calls('thread/resume').length, 0);
});

test('plugin detail retains partial skill scan errors and isolates complete native skill failures', async t => {
  const h = await fixture(t), n = installPlugins(h);
  const skill = await skillMetadata(h, 'sample:write', { pluginId: n.plugin.id });
  const native = installSkills(h, [skill]);
  const project = join(h.root, 'other-project'), missing = join(h.root, 'removed-project');
  await mkdir(project);
  native.scopes.set(project, { skills: [], errors: [{ path: join(project, 'broken/SKILL.md'), message: 'Invalid frontmatter' }] });
  n.detail.skills = [{ name: skill.name, description: 'Write', enabled: true, path: '/source/write/SKILL.md' }];
  const query = n.query();
  query.append('cwd', project); query.append('cwd', missing);
  const partial = await h.api('/api/plugins/detail?' + query);
  assert.equal(partial.status, 200);
  assert.equal(partial.value.skills[0].installedSkill.path, skill.path);
  assert.deepEqual(partial.value.skillsErrors.find(error => error.cwd === project),
    { cwd: project, path: join(project, 'broken/SKILL.md'), message: 'Invalid frontmatter' });
  assert.equal(partial.value.skillsErrors.some(error => error.cwd === missing && error.path === missing), true);
  assert.deepEqual(h.fake.calls('skills/list').at(-1).params, { cwds: [h.workspace, project], forceReload: false });
  h.fake.handlers.set('skills/list', () => { throw new Error('native-config-private-canary'); });
  const unavailable = await h.api('/api/plugins/detail?' + query);
  assert.equal(unavailable.status, 200);
  assert.equal(unavailable.value.plugin.selector.id, n.plugin.id);
  assert.equal(unavailable.value.skills[0].installedSkill, null);
  assert.deepEqual(unavailable.value.skillsErrors.map(error => error.cwd), [h.workspace, project, missing]);
  assert.equal(unavailable.value.skillsErrors.every(error => error.message === '技能列表读取失败，请刷新后重试。'), true);
  assert.equal(JSON.stringify(unavailable.value).includes('private-canary'), false);
  const onlyMissing = n.query(); onlyMissing.set('cwd', missing);
  const noValidRoots = await h.api('/api/plugins/detail?' + onlyMissing);
  assert.equal(noValidRoots.status, 200);
  assert.equal(noValidRoots.value.skillsErrors[0].cwd, missing);
  assert.equal(h.fake.calls('skills/list').length, 2, 'all missing roots do not fall back to the default workspace');
});

test('plugin skill joins reject a skill revision change during their native read', async t => {
  const h = await fixture(t), n = installPlugins(h), stream = await h.events();
  const skill = await skillMetadata(h, 'sample:write', { pluginId: n.plugin.id });
  installSkills(h, [skill]);
  n.detail.skills = [{ name: skill.name, description: 'Write', enabled: true }];
  const handler = h.fake.handlers.get('skills/list');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('skills/list', async params => { await gate; return handler(params); });
  const pending = h.api('/api/plugins/detail?' + n.query());
  await h.fake.waitForCall('skills/list');
  h.fake.send({ method: 'skills/changed', params: {} });
  await stream.waitFor(event => event.method === 'skills/changed');
  release();
  const stale = await pending;
  assert.equal(stale.status, 409);
  assert.equal(stale.value.error.code, 'SKILLS_STALE');
  assert.equal((await h.api('/api/plugins/detail?' + n.query())).status, 200);
  assert.equal(h.fake.calls('skills/config/write').length + h.fake.calls('config/batchWrite').length, 0);
});

test('plugin detail cannot join skills from a new connection after its metadata read', async t => {
  const h = await fixture(t), n = installPlugins(h);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  h.fake.handlers.set('plugin/read', async () => { await gate; return { plugin: n.detail }; });
  const pending = h.api('/api/plugins/detail?' + n.query());
  await h.fake.waitForCall('plugin/read');
  h.fake.disconnect();
  await h.fake.waitForCall('initialize', 2); await h.app.connection.connect();
  release();
  const stale = await pending;
  assert.notEqual(stale.status, 200);
  assert.equal(h.fake.calls('skills/list').length, 0, 'old metadata never starts a join on the new socket');
});

for (const source of ['local', 'git', 'npm']) test(`ordinary ${source} plugin enable writes one versioned key, reloads skills, and verifies effective state`, async t => {
  const h = await fixture(t), n = installPlugins(h);
  if (source === 'git') n.plugin.source = { type: 'git', url: 'https://example.invalid/repo', path: 'sample', refName: null, sha: null };
  if (source === 'npm') n.plugin.source = { type: 'npm', package: '@example/sample', version: null, registry: null };
  n.config.layers.unshift({ ...n.userLayer, version: 'older-user-version' });
  n.config.layers.push({ name: { type: 'project', dotCodexFolder: h.workspace }, version: 'project-version', config: {} });
  const stream = await h.events();
  const result = await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(result.value, { status: 'ok', effectiveEnabled: false, skillsReloaded: true });
  assert.deepEqual(h.fake.calls('config/batchWrite').map(call => call.params), [{
    edits: [{ keyPath: 'plugins.sample@fixture-market.enabled', value: false, mergeStrategy: 'upsert' }],
    filePath: n.configFile, expectedVersion: 'version-1', reloadUserConfig: true,
  }]);
  assert.deepEqual(h.fake.calls('skills/list').at(-1).params, { cwds: [h.workspace], forceReload: true });
  await stream.waitFor(event => event.method === 'workbench/plugins/changed');
  await stream.waitFor(event => event.method === 'skills/changed');
  for (const method of ['workbench/plugins/changed', 'skills/changed']) assert.deepEqual(stream.events.find(event => event.method === method).params, {});
  assert.equal(h.fake.calls('plugin/list').length, 2);
  assert.equal(JSON.stringify(result.value).includes('config-private-canary'), false);
});

test('plugin write preserves overrides and actual enabled state without compensating writes', async t => {
  const h = await fixture(t), n = installPlugins(h);
  h.fake.handlers.set('config/batchWrite', () => ({ status: 'okOverridden', version: 'version-2', filePath: n.configFile,
    overriddenMetadata: { effectiveValue: { secret: 'private-canary' } } }));
  const result = await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
  assert.equal(result.status, 200);
  assert.deepEqual(result.value, { status: 'okOverridden', effectiveEnabled: true, skillsReloaded: true });
  assert.equal(h.fake.calls('config/batchWrite').length, 1);
  assert.equal(JSON.stringify(result.value).includes('private-canary'), false);
});

test('plugin state can be confirmed when skill refresh fails, and its broadcast follows the refresh attempt', async t => {
  const h = await fixture(t), n = installPlugins(h), stream = await h.events();
  let release;
  h.fake.handlers.set('skills/list', () => new Promise(resolve => { release = resolve; }));
  const pending = h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
  await h.fake.waitForCall('skills/list');
  assert.equal(stream.events.some(event => event.method === 'skills/changed'), false);
  release({ data: [] });
  const result = await pending;
  assert.equal(result.status, 200);
  assert.deepEqual(result.value, { status: 'ok', effectiveEnabled: false, skillsReloaded: false });
  await stream.waitFor(event => event.method === 'skills/changed');
  assert.equal(h.fake.calls('config/batchWrite').length, 1);
});

test('plugin input rejects configuration injection and malformed selectors before native calls', async t => {
  const h = await fixture(t), n = installPlugins(h), before = h.fake.messages.length;
  for (const suffix of ['cwd=relative', 'forceRefetch=1', 'id=sample', 'cwd=%00']) assert.equal((await h.api('/api/plugins?' + suffix)).status, 400);
  for (const suffix of ['', 'id=a&id=b', 'id=a&marketplaceName=b', 'id=a&marketplaceName=b&marketplacePath=relative', 'file=/private']) {
    assert.equal((await h.api('/api/plugins/detail?' + suffix)).status, 400);
  }
  for (const body of [null, [], { ...n.body(false), enabled: 'false' }, { ...n.body(false), cwds: '/path' },
    { ...n.body(false), filePath: n.configFile }, { ...n.body(false), selector: { ...n.selector(), keyPath: 'private' } },
    { ...n.body(false), selector: { ...n.selector(), marketplacePath: undefined } }, { ...n.body(false), cwds: ['relative'] }]) {
    assert.equal((await h.api('/api/plugins/enabled', { method: 'POST', body })).status, 400);
  }
  assert.equal(h.fake.messages.length, before);
  const offline = await fixture(t, { offline: true });
  assert.equal((await offline.api('/api/plugins')).status, 503);
  assert.equal((await offline.api('/api/status')).value.pluginsSupported, true);
});

for (const blocked of ['admin', 'browser']) test(`plugin ${blocked} management is blocked before configuration reads or writes`, async t => {
  const h = await fixture(t), n = installPlugins(h);
  if (blocked === 'admin') n.plugin.availability = 'DISABLED_BY_ADMIN';
  else {
    n.plugin.name = 'browser'; n.plugin.id = 'browser@openai-bundled';
    n.marketplace.name = 'openai-bundled'; n.detail.marketplaceName = n.marketplace.name;
  }
  const before = h.fake.calls('config/read').length;
  const result = await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
  assert.equal(result.status, 409);
  assert.equal(result.value.error.uncertain, false);
  assert.equal(h.fake.calls('config/read').length, before);
  assert.equal(h.fake.calls('config/batchWrite').length, 0);
});

test('missing user config versions prevent plugin writes and errors never expose raw configuration', async t => {
  const h = await fixture(t), n = installPlugins(h);
  for (const layers of [null, [], [{ ...n.userLayer, version: '' }], [{ ...n.userLayer, name: { type: 'user', file: 'relative' } }]]) {
    n.config.layers = layers;
    const result = await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
    assert.equal(result.status, 409);
    assert.equal(result.value.error.code, 'PLUGIN_CONFIG_UNAVAILABLE');
    assert.equal(result.value.error.uncertain, false);
    assert.equal(JSON.stringify(result.value).includes('config-private-canary'), false);
  }
  assert.equal(h.fake.calls('config/batchWrite').length, 0);
});

for (const failure of ['rejected', 'timeout', 'malformed-receipt', 'readback']) test(`plugin ${failure} results never repeat a write and invalidate both pages`, async t => {
  const h = await fixture(t, { rpcTimeout: 250 }), n = installPlugins(h), stream = await h.events();
  if (failure === 'rejected') h.fake.handlers.set('config/batchWrite', () => { throw Object.assign(new Error('config-private-canary'), { code: -32000 }); });
  if (failure === 'timeout') h.fake.handlers.set('config/batchWrite', () => NO_REPLY);
  if (failure === 'malformed-receipt') h.fake.handlers.set('config/batchWrite', () => ({ status: 'ok', filePath: n.configFile, private: 'config-private-canary' }));
  if (failure === 'readback') {
    const normal = h.fake.handlers.get('config/batchWrite');
    h.fake.handlers.set('config/batchWrite', params => { const reply = normal(params); n.marketplace.plugins = []; return reply; });
  }
  const result = await h.api('/api/plugins/enabled', { method: 'POST', body: n.body(false) });
  assert.equal(result.status, failure === 'timeout' ? 504 : 502);
  assert.equal(result.value.error.uncertain, failure !== 'rejected');
  assert.equal(result.value.error.code, failure === 'rejected' ? 'PLUGIN_CONFIG_WRITE_REJECTED' : 'PLUGIN_RESULT_UNCONFIRMED');
  assert.equal(JSON.stringify(result.value).includes('config-private-canary'), false);
  assert.equal(h.fake.calls('config/batchWrite').length, 1);
  await stream.waitFor(event => event.method === 'workbench/plugins/changed');
  await stream.waitFor(event => event.method === 'skills/changed');
});

test('plugin writes cannot cross a connection change during body upload', async t => {
  const h = await fixture(t), n = installPlugins(h), body = JSON.stringify(n.body(false));
  let arrived;
  const started = new Promise(resolve => { arrived = resolve; });
  const onRequest = request => { if (request.url === '/api/plugins/enabled') arrived(); };
  h.app.server.on('request', onRequest);
  const request = httpRequest(h.base + '/api/plugins/enabled', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } });
  const result = new Promise((resolve, reject) => {
    request.once('error', reject);
    request.once('response', response => {
      const chunks = []; response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, value: JSON.parse(Buffer.concat(chunks).toString('utf8')) }));
    });
  });
  result.catch(() => {});
  try {
    request.write(body.slice(0, 10)); await started;
    h.fake.disconnect(); await h.fake.waitForCall('initialize', 2); await h.app.connection.connect();
    request.end(body.slice(10));
    const response = await result;
    assert.equal(response.status, 409);
    assert.equal(response.value.error.code, 'PLUGINS_STALE');
    assert.equal(response.value.error.uncertain, false);
    assert.equal(h.fake.calls('plugin/list').length + h.fake.calls('config/batchWrite').length, 0);
  } finally { h.app.server.off('request', onRequest); request.destroy(); }
});

test('application discovery exposes only picker metadata and native forced refresh', async t => {
  const h = await fixture(t);
  h.fake.handlers.set('app/installed', () => ({ apps: [{ id: 'calendar', enabled: true, callable: true }] }));
  h.fake.handlers.set('app/read', () => ({ apps: [{ id: 'calendar', name: 'Calendar', description: 'Events',
    installUrl: 'https://private-canary.invalid/token', toolSummaries: [{ name: 'private-tool' }] }], missingAppIds: [] }));
  assert.equal((await h.api('/api/status')).value.appsSupported, true);
  const response = await h.api('/api/apps?forceRefetch=1');
  assert.equal(response.status, 200); assert.equal(response.value.data[0].name, 'Calendar');
  assert.equal(JSON.stringify(response.value).includes('private'), false);
  assert.deepEqual(h.fake.calls('app/installed')[0].params, { forceRefresh: true });
  assert.deepEqual(h.fake.calls('app/read')[0].params, { appIds: ['calendar'] });
});

test('application discovery rejects unknown or duplicate query values before native access', async t => {
  const h = await fixture(t);
  for (const query of ['?forceRefetch=true', '?forceRefetch=1&forceRefetch=0', '?id=calendar', '?cwd=/tmp']) {
    assert.equal((await h.api('/api/apps' + query)).status, 400);
  }
  assert.equal(h.fake.calls('app/installed').length, 0);
});

test('application notifications invalidate an in-flight read without publishing raw metadata', async t => {
  const h = await fixture(t), events = await h.events();
  let reply;
  h.fake.handlers.set('app/installed', () => new Promise(resolve => { reply = resolve; }));
  const reading = h.api('/api/apps'); await h.fake.waitForCall('app/installed');
  h.fake.send({ method: 'app/list/updated', params: { data: [{ id: 'private-canary', installUrl: 'secret' }] } });
  const event = await events.waitFor(value => value.method === 'workbench/apps-changed');
  assert.deepEqual(event.params, {});
  reply({ apps: [] }); const response = await reading;
  assert.equal(response.status, 409); assert.equal(response.value.error.code, 'APPS_STALE');
  assert.equal(JSON.stringify(events.events).includes('private-canary'), false);
  h.fake.handlers.set('app/installed', () => ({ apps: [] }));
  assert.deepEqual((await h.api('/api/apps')).value, { data: [] });
});

test('application discovery stays unavailable while the native connection is offline', async t => {
  const h = await fixture(t, { offline: true });
  assert.equal((await h.api('/api/apps')).status, 503);
  assert.equal(h.fake.calls('app/installed').length, 0);
});
