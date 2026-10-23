import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createWorkbench } from '../server.mjs';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn } from './fake-codex.mjs';

function messageLog() {
  const messages = [];
  const changed = new EventEmitter();
  return {
    messages,
    push(value) { messages.push(value); changed.emit('message'); },
    waitFor(predicate) {
      const existing = messages.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((resolve, reject) => {
        const cleanup = () => { clearTimeout(timer); changed.off('message', check); };
        const check = () => { const value = messages.find(predicate); if (value) { cleanup(); resolve(value); } };
        const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for runtime response')); }, 3_000);
        changed.on('message', check);
      });
    },
  };
}

async function eventsAt(base) {
  const request = get(base + '/api/events');
  const response = await new Promise((resolve, reject) => { request.once('response', resolve); request.once('error', reject); });
  assert.equal(response.statusCode, 200);
  const log = messageLog();
  let buffer = '';
  response.setEncoding('utf8');
  response.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const data = frame.split('\n').find(line => line.startsWith('data: '));
      if (data) log.push(JSON.parse(data.slice(6)));
    }
  });
  return { ...log, close() { response.destroy(); request.destroy(); } };
}

async function officialAdapter(config) {
  const child = spawn(config.command, config.args, { cwd: config.cwd, env: config.env, stdio: ['pipe', 'pipe', 'pipe'] });
  const exited = once(child, 'exit');
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', data => { stderr = (stderr + data).slice(-8_000); });
  const log = messageLog();
  let buffer = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      if (line.trim()) log.push(JSON.parse(line));
    }
  });
  let nextId = 0;
  let closed = false;
  const adapter = {
    pid: child.pid,
    get stderr() { return stderr; },
    async request(method, params) {
      const id = ++nextId;
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      return log.waitFor(message => message.id === id);
    },
    async tool(threadId, name, args) {
      return this.request('tools/call', { name, arguments: args, _meta: {
        'x-codex-turn-metadata': JSON.stringify({ thread_id: threadId, turn_id: 'disposable-runtime-turn' }),
        'openai/toolCallId': 'runtime-call-' + (nextId + 1),
      } });
    },
    async close() {
      if (closed) return;
      closed = true;
      child.stdin.end();
      const timer = setTimeout(() => child.kill(), 1_000);
      try { await exited; } finally { clearTimeout(timer); }
    },
  };
  try {
    const response = await adapter.request('initialize', { protocolVersion: '2024-11-05', capabilities: {},
      clientInfo: { name: 'disposable-runtime-test', version: '1' } });
    assert.ok(response.result, JSON.stringify(response));
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    return adapter;
  } catch (cause) { await adapter.close(); throw cause; }
}

async function fixture(t, prepare = () => {}) {
  const root = await mkdtemp(join(tmpdir(), 'aw-runtime-'));
  const workspace = join(root, 'workspace');
  const dataDir = join(root, 'data');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  const streams = new Set();
  const adapters = new Set();
  let app;
  let base;
  const h = {
    root, workspace, dataDir, fake,
    get app() { return app; },
    async api(path, body) {
      const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
        ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
      return { status: response.status, value: await response.json() };
    },
    async create(body = {}) {
      const response = await this.api('/api/threads', body);
      assert.equal(response.status, 201, JSON.stringify(response.value));
      return response.value.thread;
    },
    async adapter() {
      const config = fake.calls('thread/start')[0]?.params.config['mcp_servers.codex_app'];
      assert.ok(config, 'a disposable thread supplies the exact adapter configuration');
      const adapter = await officialAdapter(config);
      adapters.add(adapter);
      return adapter;
    },
    async events() { const stream = await eventsAt(base); streams.add(stream); return stream; },
    async restart() {
      for (const stream of streams) stream.close();
      streams.clear();
      await app.close();
      await start();
    },
  };
  async function start() {
    app = await createWorkbench({ socketPath: fake.socketPath, workspace, dataDir, reconnectDelay: 10 });
    base = await app.listen(0);
    await app.connection.connect();
  }
  t.after(async () => {
    for (const adapter of adapters) await adapter.close();
    for (const stream of streams) stream.close();
    await app?.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });
  await prepare(h);
  await start();
  return h;
}

function toolValue(response) {
  assert.equal(response.result?.isError, false, JSON.stringify(response));
  assert.equal(response.result.content[0].type, 'text');
  return JSON.parse(response.result.content[0].text);
}

test('initialization and cwd-specific session responses expose only actual public settings', async t => {
  const secret = 'DISPOSABLE_PRIVATE_CONFIGURATION';
  const settings = cwd => ({ model: cwd.endsWith('/project') ? 'project-model' : 'workspace-model',
    modelProvider: 'fixture-provider', reasoningEffort: 'high', approvalPolicy: 'on-request',
    sandboxMode: 'workspace-write', serviceTier: 'fast' });
  const h = await fixture(t, async ({ workspace, fake }) => {
    await mkdir(join(workspace, 'project'));
    fake.handlers.set('model/list', () => ({ data: [{ id: 'private-model-id', model: 'workspace-model', displayName: 'Workspace model',
      isDefault: true, defaultReasoningEffort: 'high', supportedReasoningEfforts: [
        { reasoningEffort: 'low', description: 'Low' }, { reasoningEffort: 'high', description: 'High' },
      ], privateMetadata: secret }] }));
    fake.handlers.set('account/read', () => ({ account: { email: secret, accessToken: secret }, requiresOpenaiAuth: true }));
    fake.handlers.set('configRequirements/read', () => ({ requirements: {
      allowedApprovalPolicies: ['on-request'], allowedSandboxModes: ['workspace-write'], privatePolicy: secret,
    } }));
    fake.handlers.set('config/read', ({ cwd }) => {
      const value = settings(cwd);
      return { config: { model: value.model, model_provider: value.modelProvider, model_reasoning_effort: value.reasoningEffort,
        approval_policy: value.approvalPolicy, sandbox_mode: value.sandboxMode, service_tier: value.serviceTier,
        model_providers: { private: { env: { API_KEY: secret }, http_headers: { Authorization: secret } } },
        mcp_servers: { private: { env: { TOKEN: secret } } }, env: { OTHER_TOKEN: secret } },
      origins: { private: secret }, layers: [{ config: { private: secret } }] };
    });
  });
  assert.deepEqual(h.fake.calls('initialize')[0].params, {
    clientInfo: { name: 'agents_workbench', title: 'AGENTS Workbench', version: '0.1.0' }, capabilities: { experimentalApi: true },
  });
  const methods = h.fake.messages.map(message => message.method);
  assert.ok(methods.indexOf('initialized') < methods.indexOf('model/list'));
  assert.deepEqual(h.fake.calls('account/read')[0].params, { refreshToken: false });
  assert.deepEqual(h.fake.calls('configRequirements/read')[0].params, {});
  assert.deepEqual(h.fake.calls('config/read')[0].params, { includeLayers: false, cwd: h.workspace });
  const status = await h.api('/api/status');
  assert.equal(status.status, 200);
  assert.deepEqual(status.value.defaults, settings(h.workspace));
  assert.deepEqual(status.value.models, [{ id: 'workspace-model', displayName: 'Workspace model', isDefault: true,
    defaultReasoningEffort: 'high', supportedReasoningEfforts: [
      { reasoningEffort: 'low', description: 'Low' }, { reasoningEffort: 'high', description: 'High' },
    ] }]);
  assert.deepEqual(status.value.account, { signedIn: true, requiresOpenaiAuth: true });
  assert.deepEqual(status.value.requirements, { allowedApprovalPolicies: ['on-request'], allowedSandboxModes: ['workspace-write'] });
  const project = join(h.workspace, 'project');
  const session = await h.api('/api/session?cwd=' + encodeURIComponent(project));
  assert.equal(session.status, 200);
  assert.deepEqual(session.value, settings(project));
  assert.deepEqual(h.fake.calls('config/read').at(-1).params, { includeLayers: false, cwd: project });
  const stream = await h.events();
  const event = await stream.waitFor(message => message.method === 'workbench/status');
  for (const response of [status.value, session.value, event.params]) {
    const text = JSON.stringify(response);
    assert.equal(text.includes(secret), false, text);
    assert.equal(text.includes('model_providers'), false);
    assert.equal(text.includes('mcp_servers'), false);
  }
});

test('new threads inherit cwd defaults and permissions while explicit effort must match the selected model', async t => {
  let project;
  const h = await fixture(t, async ({ workspace, fake }) => {
    project = join(workspace, 'restricted-project');
    await mkdir(project);
    fake.handlers.set('model/list', () => ({ data: [
      { id: 'global-id', model: 'global-model', isDefault: true, defaultReasoningEffort: 'high',
        supportedReasoningEfforts: [{ reasoningEffort: 'low' }, { reasoningEffort: 'high' }] },
      { id: 'project-id', model: 'project-model', defaultReasoningEffort: 'high', supportedReasoningEfforts: [{ reasoningEffort: 'high' }] },
    ] }));
    fake.handlers.set('config/read', ({ cwd }) => ({ config: { model: cwd === project ? 'project-model' : 'global-model',
      model_provider: 'private-provider', model_reasoning_effort: 'high', approval_policy: 'on-request', sandbox_mode: 'read-only' } }));
    fake.handlers.set('thread/start', params => {
      const result = fake.defaultResult('thread/start', params);
      const model = params.model || (params.cwd === project ? 'project-model' : 'global-model');
      result.thread.model = model;
      return { ...result, model, modelProvider: 'private-provider', reasoningEffort: params.config.model_reasoning_effort || 'high',
        approvalPolicy: 'on-request', sandbox: { type: 'readOnly' }, serviceTier: null };
    });
  });
  const inherited = await h.create({ cwd: project });
  assert.equal(inherited.cwd, project);
  assert.equal(inherited.model, 'project-model');
  assert.equal(inherited.approvalPolicy, 'on-request');
  assert.equal(inherited.sandboxMode, 'read-only');
  assert.equal(inherited.reasoningEffort, 'high');
  const { config, ...params } = h.fake.calls('thread/start')[0].params;
  assert.deepEqual(params, { cwd: project });
  assert.deepEqual(Object.keys(config), ['mcp_servers.codex_app']);
  assert.equal(config['mcp_servers.codex_app'].env.CODEX_APP_TOOLS_PIPE_PATH, join(h.dataDir, 'app-tools.sock'));
  const explicit = await h.create({ cwd: project, model: 'global-model', effort: 'low' });
  assert.equal(explicit.model, 'global-model');
  assert.equal(explicit.reasoningEffort, 'low');
  assert.equal(explicit.approvalPolicy, 'on-request');
  assert.equal(explicit.sandboxMode, 'read-only');
  const explicitParams = h.fake.calls('thread/start')[1].params;
  assert.deepEqual({ ...explicitParams, config: Object.keys(explicitParams.config).sort() }, {
    cwd: project, model: 'global-model', config: ['mcp_servers.codex_app', 'model_reasoning_effort'],
  });
  assert.equal(explicitParams.config.model_reasoning_effort, 'low');
  for (const body of [
    { effort: 'low' }, { effort: 'unsupported' }, { effort: 3 },
    { model: 'missing', effort: 'high' }, { model: 'global-model', effort: 'medium' },
  ]) {
    const response = await h.api('/api/threads', { cwd: project, ...body });
    assert.equal(response.status, 400, JSON.stringify(body));
  }
  assert.equal(h.fake.calls('thread/start').length, 2, 'invalid selections never reach the daemon');
});

test('the official adapter reaches actual host tools without widening observed thread events', async t => {
  const h = await fixture(t);
  const caller = await h.create();
  const project = join(h.workspace, 'project');
  await mkdir(project);
  assert.equal((await h.api('/api/projects', { path: project })).status, 201);
  const history = fixtureThread('tool-readable-history', project, { name: 'Actual history', updatedAt: 1_800_000_000,
    turns: [fixtureTurn('history-turn', [agentItem('history-message', 'Actual persisted answer'),
      commandItem('history-output', 'private-output-12345', project)])] });
  h.fake.threads.set(history.id, history);
  h.fake.threads.set('hidden-subagent', fixtureThread('hidden-subagent', project, { source: 'subAgent' }));
  const adapter = await h.adapter();
  const listed = await adapter.request('tools/list', {});
  assert.deepEqual(listed.result.tools.map(tool => tool.name), ['set_thread_title', 'list_projects', 'list_threads', 'read_thread']);
  const title = '🛠️ 工作台 当前会话';
  assert.deepEqual(toolValue(await adapter.tool(caller.id, 'set_thread_title', { title })), { threadId: caller.id, title });
  assert.equal(h.fake.threads.get(caller.id).name, title);
  const denied = await adapter.tool(caller.id, 'set_thread_title', { threadId: history.id, title: 'Wrong target' });
  assert.equal(denied.result.isError, true);
  assert.match(JSON.parse(denied.result.content[0].text).error, /当前对话/);
  assert.equal(h.fake.calls('thread/name/set').length, 1);
  assert.deepEqual(toolValue(await adapter.tool(caller.id, 'list_projects', {})), {
    defaultDirectory: h.workspace, projects: [{ path: project, name: 'project' }],
  });
  const threads = toolValue(await adapter.tool(caller.id, 'list_threads', { limit: 100 }));
  assert.deepEqual(threads.threads.map(thread => thread.id), [history.id, caller.id]);
  assert.equal(threads.threads[0].name, history.name);
  const page = toolValue(await adapter.tool(caller.id, 'list_threads', { limit: 1, cursor: '1' }));
  assert.deepEqual(page.threads.map(thread => thread.id), [caller.id]);
  assert.deepEqual({ limit: h.fake.calls('thread/list').at(-1).params.limit, cursor: h.fake.calls('thread/list').at(-1).params.cursor },
    { limit: 1, cursor: '1' });
  const read = toolValue(await adapter.tool(caller.id, 'read_thread', { threadId: history.id, hostId: 'local', cursor: 'older', turnLimit: 2 }));
  assert.equal(read.thread.id, history.id);
  assert.equal(read.turns[0].items[0].text, 'Actual persisted answer');
  assert.equal(Object.hasOwn(read.turns[0].items[1], 'aggregatedOutput'), false);
  assert.deepEqual(h.fake.calls('thread/turns/list').at(-1).params, {
    threadId: history.id, limit: 2, sortDirection: 'desc', itemsView: 'summary', cursor: 'older',
  });
  const output = toolValue(await adapter.tool(caller.id, 'read_thread', { threadId: history.id, includeOutputs: true, maxOutputCharsPerItem: 5 }));
  assert.equal(output.turns[0].items[1].aggregatedOutput, '12345');
  assert.equal(output.turns[0].items[1].outputTruncated, true);
  history.turns[0].items[1].aggregatedOutput = 'A'.repeat(30_000);
  const capped = toolValue(await adapter.tool(caller.id, 'read_thread', { threadId: history.id, includeOutputs: true, maxOutputCharsPerItem: 20_000 }));
  assert.equal(capped.turns[0].items[1].aggregatedOutput.length, 20_000);
  assert.equal(capped.turns[0].items[1].outputTruncated, true, 'the HTTP preview cap remains visible to tool readers');
  const beforeInvalid = h.fake.messages.length;
  for (const [name, args] of [
    ['list_projects', { extra: true }], ['list_threads', { limit: 0 }], ['list_threads', { limit: 101 }],
    ['list_threads', { limit: 1.5 }], ['list_threads', { cursor: 2 }], ['read_thread', {}],
    ['read_thread', { threadId: '' }], ['read_thread', { threadId: history.id, hostId: 'remote' }],
    ['read_thread', { threadId: history.id, turnLimit: 21 }], ['read_thread', { threadId: history.id, includeOutputs: 'true' }],
    ['read_thread', { threadId: history.id, maxOutputCharsPerItem: -1 }],
  ]) {
    const response = await adapter.tool(caller.id, name, args);
    assert.equal(response.result?.isError, true, JSON.stringify({ name, args, response }));
  }
  assert.equal(h.fake.messages.length, beforeInvalid, 'invalid arguments never reach daemon methods');
  assert.equal(h.fake.calls('thread/resume').length, 0);
  assert.equal(h.fake.calls('turn/start').length, 0);
  const stream = await h.events();
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: history.id, itemId: 'unobserved-history', delta: 'Hidden live event' } });
  h.fake.send({ method: 'item/agentMessage/delta', params: { threadId: caller.id, itemId: 'observed-barrier', delta: 'Visible live event' } });
  await stream.waitFor(event => event.params?.itemId === 'observed-barrier');
  assert.equal(stream.messages.some(event => event.params?.threadId === history.id), false,
    'listing and tool-only reads leave unrelated histories outside the event subscription');
  assert.equal(adapter.stderr, '');
});

test('resuming history preserves actual settings and uses fallback context only when host MCP is absent', async t => {
  let native;
  let fallback;
  const h = await fixture(t, async ({ workspace, fake }) => {
    const cwd = join(workspace, 'historical-project');
    await mkdir(cwd);
    native = fixtureThread('native-history', cwd, { name: 'Native history', model: 'historical-model', modelProvider: 'historical-provider', reasoningEffort: 'high' });
    fallback = fixtureThread('fallback-history', cwd, { name: 'Fallback history', model: 'historical-model', modelProvider: 'historical-provider', reasoningEffort: 'high' });
    for (const thread of [native, fallback]) fake.threads.set(thread.id, thread);
    fake.handlers.set('thread/resume', params => ({ ...fake.defaultResult('thread/resume', params),
      model: 'historical-model', modelProvider: 'historical-provider', reasoningEffort: 'high',
      approvalPolicy: 'on-request', sandbox: { type: 'workspaceWrite' }, serviceTier: 'fast' }));
    fake.handlers.set('mcpServerStatus/list', ({ threadId }) => ({ data: threadId === native.id
      ? [{ name: 'codex_app', tools: { set_thread_title: { name: 'set_thread_title' } } }]
      : [{ name: 'codex_app', tools: {} }, { name: 'different-server', tools: { set_thread_title: {} } }], nextCursor: null }));
  });
  assert.equal((await h.api('/api/threads/' + native.id)).status, 200);
  assert.equal(h.fake.calls('thread/resume').length, 0);
  for (const thread of [native, fallback]) {
    const receipt = await h.api(`/api/threads/${thread.id}/turns`, { text: 'Continue fixture history' });
    assert.equal(receipt.status, 200);
    assert.deepEqual(receipt.value.settings, { model: 'historical-model', modelProvider: 'historical-provider', reasoningEffort: 'high',
      approvalPolicy: 'on-request', sandboxMode: 'workspace-write', serviceTier: 'fast' });
    const snapshot = await h.api('/api/threads/' + thread.id);
    assert.equal(snapshot.value.thread.cwd, thread.cwd);
    assert.equal(snapshot.value.thread.model, 'historical-model');
    assert.equal(snapshot.value.thread.modelProvider, 'historical-provider');
    assert.equal(snapshot.value.thread.approvalPolicy, 'on-request');
    assert.equal(snapshot.value.thread.sandboxMode, 'workspace-write');
    assert.equal(snapshot.value.thread.reasoningEffort, 'high');
    assert.equal(snapshot.value.thread.serviceTier, 'fast');
  }
  for (const request of h.fake.calls('thread/resume')) {
    const { config, ...params } = request.params;
    assert.deepEqual(params, { threadId: request.params.threadId, excludeTurns: true });
    assert.deepEqual(Object.keys(config), ['mcp_servers.codex_app']);
  }
  assert.deepEqual(h.fake.calls('mcpServerStatus/list').map(request => request.params), [native, fallback].map(thread => ({
    threadId: thread.id, serverName: 'codex_app', detail: 'toolsAndAuthOnly',
  })));
  const [nativeTurn, fallbackTurn] = h.fake.calls('turn/start');
  assert.equal(Object.hasOwn(nativeTurn.params, 'additionalContext'), false);
  const context = fallbackTurn.params.additionalContext['agents-workbench-host'].value;
  assert.ok(context.includes(fallback.id));
  assert.ok(context.includes(h.fake.socketPath));
  assert.ok(context.includes('set-thread-title.mjs'));
  assert.equal(h.fake.calls('thread/start').length, 0, 'historical actions retain the existing thread');
});

test('one official adapter works after a dataDir restart without replaying previous writes', async t => {
  const h = await fixture(t);
  const caller = await h.create();
  const adapter = await h.adapter();
  const pid = adapter.pid;
  toolValue(await adapter.tool(caller.id, 'set_thread_title', { title: '🛠️ 重启前标题' }));
  assert.equal((await h.api(`/api/threads/${caller.id}/turns`, { text: 'A single disposable user input' })).status, 200);
  const writesBefore = ['thread/start', 'thread/name/set', 'turn/start', 'thread/resume'].map(method => h.fake.calls(method).length);
  assert.deepEqual(writesBefore, [1, 1, 1, 0]);
  await h.restart();
  const tools = await adapter.request('tools/list', {});
  assert.ok(tools.result.tools.some(tool => tool.name === 'read_thread'));
  const projects = toolValue(await adapter.tool(caller.id, 'list_projects', {}));
  assert.equal(projects.defaultDirectory, h.workspace);
  const threads = toolValue(await adapter.tool(caller.id, 'list_threads', {}));
  assert.equal(threads.threads.find(thread => thread.id === caller.id).name, '🛠️ 重启前标题');
  assert.equal(adapter.pid, pid);
  assert.deepEqual(['thread/start', 'thread/name/set', 'turn/start', 'thread/resume'].map(method => h.fake.calls(method).length), writesBefore);
  toolValue(await adapter.tool(caller.id, 'set_thread_title', { title: '🛠️ 重启后标题' }));
  assert.equal(h.fake.threads.get(caller.id).name, '🛠️ 重启后标题');
  assert.equal(h.fake.calls('thread/name/set').length, 2);
  assert.equal(adapter.stderr, '');
});

test('external settings supersede cached receipts and live settings during a snapshot stay authoritative', async t => {
  const h = await fixture(t);
  const caller = await h.create();
  const stored = h.fake.threads.get(caller.id);
  stored.model = 'external-model';
  stored.modelProvider = 'external-provider';
  stored.reasoningEffort = 'low';
  const fresh = await h.api('/api/threads/' + caller.id);
  assert.equal(fresh.value.thread.model, 'external-model');
  assert.equal(fresh.value.thread.modelProvider, 'external-provider');
  assert.equal(fresh.value.thread.reasoningEffort, 'low');
  stored.reasoningEffort = null;
  assert.equal((await h.api('/api/threads/' + caller.id)).value.thread.reasoningEffort, null);

  const stream = await h.events();
  const projected = { model: 'live-model', modelProvider: 'live-provider', reasoningEffort: null,
    approvalPolicy: 'on-request', sandboxMode: 'read-only', serviceTier: null };
  h.fake.handlers.set('thread/turns/list', (params, { send }) => {
    send({ method: 'thread/settings/updated', params: { threadId: caller.id, threadSettings: {
      model: projected.model, modelProvider: projected.modelProvider, effort: null,
      approvalPolicy: projected.approvalPolicy, sandboxPolicy: { type: 'readOnly', privateSandboxData: 'PRIVATE' },
      serviceTier: null, privateData: 'PRIVATE',
    } } });
    return h.fake.defaultResult('thread/turns/list', params);
  });
  const snapshot = await h.api('/api/threads/' + caller.id);
  const event = await stream.waitFor(message => message.method === 'thread/settings/updated');
  assert.deepEqual(event.params, { threadId: caller.id, settings: projected });
  assert.ok(event.seq <= snapshot.value.eventCursor, 'settings arrived before the history cursor');
  for (const [key, value] of Object.entries(projected)) assert.deepEqual(snapshot.value.thread[key], value, key);
  assert.equal(JSON.stringify(snapshot.value).includes('PRIVATE'), false);

  h.fake.send({ method: 'thread/settings/updated', params: { threadId: caller.id, threadSettings: {
    model: 'before-reset', modelProvider: projected.modelProvider, effort: 'high', serviceTier: 'fast',
    approvalPolicy: projected.approvalPolicy, sandboxPolicy: { type: 'readOnly' },
  } } });
  await stream.waitFor(message => message.params.settings?.model === 'before-reset');
  h.fake.handlers.set('thread/turns/list', (params, { send }) => {
    send({ method: 'thread/settings/updated', params: { threadId: caller.id, threadSettings: {
      model: 'after-reset', modelProvider: projected.modelProvider,
      approvalPolicy: projected.approvalPolicy, sandboxPolicy: { type: 'readOnly' },
    } } });
    return h.fake.defaultResult('thread/turns/list', params);
  });
  const reset = await h.api('/api/threads/' + caller.id);
  const resetEvent = await stream.waitFor(message => message.params.settings?.model === 'after-reset');
  assert.equal(resetEvent.params.settings.reasoningEffort, null, 'omitted effort clears the previous value');
  assert.equal(resetEvent.params.settings.serviceTier, null, 'omitted service tier clears the previous value');
  assert.equal(reset.value.thread.reasoningEffort, null);
  assert.equal(reset.value.thread.serviceTier, null);
});

test('official host renames share pinned metadata and archived threads disappear from tool history', async t => {
  const h = await fixture(t);
  const thread = await h.create();
  const adapter = await h.adapter();
  const stream = await h.events();
  assert.equal((await h.api(`/api/threads/${thread.id}/pin`, { pinned: true })).status, 200);
  const title = '🛠️ App 工具同步标题';
  assert.deepEqual(toolValue(await adapter.tool(thread.id, 'set_thread_title', { title })), { threadId: thread.id, title });
  const event = await stream.waitFor(message => message.method === 'workbench/thread-updated' && message.params.thread.name === title);
  assert.equal(event.params.thread.pinned, true);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].name, title);
  assert.equal((await h.api(`/api/threads/${thread.id}/archive`, { archived: true })).status, 200);
  assert.deepEqual(toolValue(await adapter.tool(thread.id, 'list_threads', {})).threads, []);
  assert.equal((await h.api('/api/sidebar')).value.pinnedThreads[0].archived, true);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('turn/interrupt').length, 0);
});
