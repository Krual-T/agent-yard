import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename, realpath, stat, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { basename, dirname, join, resolve, isAbsolute, sep } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { CodexConnection, RpcError, threadSettings } from './lib/codex.mjs';
import { appToolCatalog, createHostToolHandler, hostToolsContext, setThreadTitle } from './lib/host-tools.mjs';
import { createAppTools } from './lib/app-tools.mjs';

const appRoot = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(appRoot, 'public');
const OUTPUT_LIMIT = 20_000;
const interactiveSources = ['cli', 'vscode', 'exec', 'appServer', 'unknown'];
const supportedRequests = new Set([
  'item/commandExecution/requestApproval', 'item/fileChange/requestApproval', 'item/tool/requestUserInput',
]);

function error(message, status = 400) { return new RpcError(message, { status }); }
function limitedItem(item) {
  if (item?.type !== 'commandExecution' || typeof item.aggregatedOutput !== 'string') return item;
  const text = item.aggregatedOutput;
  return { ...item, aggregatedOutput: text.slice(-OUTPUT_LIMIT), outputTruncated: text.length > OUTPUT_LIMIT };
}
function limitedTurn(turn) { return { ...turn, items: (turn.items || []).map(limitedItem) }; }
function threadMetadata(thread) {
  const preview = typeof thread.preview === 'string' ? thread.preview.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
  return { id: thread.id, name: thread.name?.trim() || preview || '新对话', cwd: thread.cwd,
    createdAt: thread.createdAt ?? Math.floor(Date.now() / 1000), updatedAt: thread.updatedAt ?? Math.floor(Date.now() / 1000),
    ...(thread.status ? { status: thread.status } : {}) };
}
function mainThread(thread) {
  return Boolean(thread?.id && !thread.parentThreadId &&
    (interactiveSources.includes(thread.source) || typeof thread.source?.custom === 'string'));
}
function publicRequest({ id, method, params }) { return { id, method, params }; }

async function directoryPath(path) {
  if (typeof path !== 'string' || !isAbsolute(path)) throw error('请指定已存在的绝对目录。');
  try {
    const canonical = await realpath(path);
    if (!(await stat(canonical)).isDirectory()) throw error('所选路径必须是文件夹。');
    return canonical;
  } catch (cause) {
    if (cause.code === 'ENOENT' || cause.code === 'ENOTDIR') throw error('目录不存在。', 404);
    if (cause.code === 'EACCES' || cause.code === 'EPERM') throw error('没有访问该目录的权限。', 403);
    throw cause;
  }
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')) {
    request.resume();
    throw error('请使用 JSON 请求。', 415);
  }
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let length = 0;
    let rejected = false;
    request.on('data', chunk => {
      if (rejected) return;
      length += chunk.length;
      if (length > 256 * 1024) { rejected = true; reject(error('输入超过 256 KiB，请缩短后发送。', 413)); return; }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (rejected) return;
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(error('JSON 格式无效。')); }
    });
    request.on('error', reject);
    request.on('aborted', () => reject(error('请求在传输中断开。')));
  });
}

/** Creates an HTTP client for the daemon. No child execution process is started. */
export async function createWorkbench({
  socketPath = process.env.AGENTS_CODEX_SOCKET || join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'app-server-control', 'app-server-control.sock'),
  dataDir = process.env.AGENTS_DATA_DIR || join(appRoot, '.local'),
  workspace = process.env.AGENTS_WORKSPACE,
  rpcTimeout = 30_000,
  reconnectDelay = 2_000,
  appToolsAdapterPath = process.env.AGENTS_APP_TOOLS_ADAPTER,
} = {}) {
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const registryPath = join(dataDir, 'threads.json');
  const projectsPath = join(dataDir, 'projects.json');
  workspace = await directoryPath(workspace || homedir());
  const connection = new CodexConnection(socketPath, { timeout: rpcTimeout, cwd: workspace });
  const threads = new Map();
  const discovered = new Map();
  const opened = new Set();
  const projects = new Map();
  try {
    const stored = JSON.parse(await readFile(registryPath, 'utf8'));
    if (!Array.isArray(stored) || stored.some(t => !t?.id || !t?.cwd)) throw error('会话登记文件格式无效。');
    for (const thread of stored) threads.set(thread.id, thread);
  } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
  try {
    const stored = JSON.parse(await readFile(projectsPath, 'utf8'));
    if (!Array.isArray(stored) || stored.some(project => typeof project?.path !== 'string' || !isAbsolute(project.path) || typeof project?.name !== 'string')) {
      throw error('项目登记文件格式无效。');
    }
    for (const project of stored) projects.set(project.path, project);
  } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }

  const clients = new Set();
  const requests = new Map();
  const resumed = new Map();
  const settings = new Map();
  const operations = new Set();
  let writes = Promise.resolve();
  let reconnectTimer;
  let closing = false;
  let lastStoreError = null;

  function save() {
    const metadata = [...threads.values()].map(({ id, name, cwd, createdAt, updatedAt }) => ({ id, name, cwd, createdAt, updatedAt }));
    const body = JSON.stringify(metadata, null, 2) + '\n';
    const task = writes.catch(() => {}).then(async () => {
      await writeFile(registryPath + '.tmp', body, { mode: 0o600 });
      await rename(registryPath + '.tmp', registryPath);
      lastStoreError = null;
    });
    writes = task;
    task.catch(cause => { lastStoreError = cause.message; publish('workbench/storageError', { message: '会话列表保存失败：' + cause.message }); });
    return task;
  }

  function addProject(path) {
    const task = writes.catch(() => {}).then(async () => {
      const existing = projects.get(path);
      if (existing) return { project: existing, created: false };
      const project = { path, name: basename(path) || path };
      try {
        await writeFile(projectsPath + '.tmp', JSON.stringify([...projects.values(), project], null, 2) + '\n', { mode: 0o600 });
        await rename(projectsPath + '.tmp', projectsPath);
      } catch (cause) { throw error('项目列表保存失败：' + cause.message, 500); }
      projects.set(path, project);
      publish('workbench/projects', { projects: [...projects.values()] });
      return { project, created: true };
    });
    writes = task;
    return task;
  }

  function status() {
    return { connected: connection.connected, server: connection.server, workspace,
      models: connection.models, defaults: connection.defaults, account: connection.account,
      requirements: connection.requirements, error: lastStoreError || connection.lastError };
  }

  function publish(method, params, seq = connection.eventCursor) {
    const frame = `data: ${JSON.stringify({ method, params, seq })}\n\n`;
    for (const client of clients) {
      // A stalled page recovers from a fresh snapshot instead of growing a queue.
      if (client.writableLength > 1024 * 1024) { client.end(); clients.delete(client); }
      else client.write(frame);
    }
  }

  connection.on('status', () => {
    publish('workbench/status', status());
    if (connection.connected) {
      clearTimeout(reconnectTimer);
      publish('workbench/resync', {});
    } else {
      requests.clear();
      resumed.clear();
      settings.clear();
      if (!closing && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          connection.connect().catch(() => {});
        }, reconnectDelay);
        reconnectTimer.unref();
      }
    }
  });

  connection.on('message', message => {
    const { method, params = {}, seq } = message;
    const threadId = params.threadId || params.thread?.id;
    if (!threadId || (!threads.has(threadId) && !opened.has(threadId))) return;
    if (message.id != null) {
      if (method === 'item/tool/call' && params.namespace === 'codex_app' && params.tool === 'set_thread_title') {
        const socket = connection.socket;
        (async () => {
          let result;
          try {
            const renamed = await setThreadTitle(connection, threadId, params.arguments);
            result = { success: true, contentItems: [{ type: 'inputText', text: JSON.stringify(renamed) }] };
          } catch (cause) {
            result = { success: false, contentItems: [{ type: 'inputText', text: JSON.stringify({
              error: cause.message, uncertain: cause.uncertain === true,
            }) }] };
          }
          // Server request IDs belong to the connection that delivered them.
          if (socket === connection.socket && connection.connected) await connection.respond(message.id, result);
        })().catch(() => {});
        return;
      }
      const request = { id: randomUUID(), upstreamId: message.id, method, params };
      requests.set(request.id, request);
      publish('workbench/request', publicRequest(request), seq);
      return;
    }
    if (method === 'serverRequest/resolved') {
      const pending = [...requests.values()].find(value => value.upstreamId === params.requestId);
      if (pending) {
        requests.delete(pending.id);
        publish(method, { ...params, requestId: pending.id }, seq);
      }
      return;
    }
    if (method === 'turn/started' || method === 'turn/completed') {
      const thread = threads.get(threadId) || discovered.get(threadId);
      if (thread) thread.updatedAt = Math.floor(Date.now() / 1000);
      if (threads.has(threadId)) save().catch(() => {});
    }
    if (method === 'thread/name/updated') {
      const thread = threads.get(threadId) || discovered.get(threadId);
      if (thread) thread.name = params.threadName?.trim() || '新对话';
      if (threads.has(threadId)) save().catch(() => {});
    }
    if (method === 'thread/settings/updated') {
      const updated = params.threadSettings;
      const current = threadSettings({ ...updated, reasoningEffort: updated.effort ?? null,
        serviceTier: updated.serviceTier ?? null, sandbox: updated.sandboxPolicy });
      settings.set(threadId, current);
      publish(method, { threadId, settings: current }, seq);
      return;
    }
    const visible = params.item ? { ...params, item: limitedItem(params.item) } : { ...params };
    if (params.turn) visible.turn = limitedTurn(params.turn);
    publish(method, visible, seq);
  });

  function remember(thread) {
    const metadata = threadMetadata(thread);
    discovered.set(thread.id, metadata);
    if (threads.has(thread.id)) threads.set(thread.id, metadata);
    return metadata;
  }

  async function readThread(id) {
    ready();
    const previousSettings = settings.get(id);
    let result;
    try {
      result = await connection.request('thread/read', { threadId: id, includeTurns: false });
    } catch (cause) {
      if (cause.code === -32600 && /not found|no such|does not exist|unknown thread|invalid.*(?:thread|id)/i.test(cause.message)) {
        throw error('未找到可用的主会话。', 404);
      }
      throw cause;
    }
    if (result.thread?.id !== id || !mainThread(result.thread)) throw error('未找到可用的交互式主会话。', 404);
    remember(result.thread);
    // Read values supersede old start/resume receipts. A live settings event
    // received during this read is newer than its in-flight snapshot.
    if (previousSettings && settings.get(id) === previousSettings) {
      settings.set(id, { ...previousSettings, ...threadSettings(result.thread) });
    }
    return { ...result.thread, ...settings.get(id) };
  }

  async function knownThread(id) {
    return threads.get(id) || discovered.get(id) || threadMetadata(await readThread(id));
  }

  function ready() {
    if (!connection.connected) throw error('尚未连接运行中的 Codex，请稍后重试或重新连接。', 503);
  }

  async function resume(id) {
    await knownThread(id);
    ready();
    opened.add(id);
    if (!resumed.has(id)) {
      const entry = { liveUpdates: false };
      const previousSettings = settings.get(id);
      entry.promise = connection.request('thread/resume', { threadId: id, excludeTurns: true, config: appTools.config }).then(async result => {
        if (settings.get(id) === previousSettings) settings.set(id, threadSettings(result));
        entry.liveUpdates = true;
        // Loaded threads keep their existing MCP config. Discover what is actually
        // available rather than claiming an override was applied.
        const status = await connection.request('mcpServerStatus/list', {
          threadId: id, serverName: 'codex_app', detail: 'toolsAndAuthOnly',
        });
        entry.appTools = status.data?.some(server => server.name === 'codex_app' && server.tools?.set_thread_title) === true;
        return result;
      }).catch(cause => {
        if (resumed.get(id) === entry) resumed.delete(id);
        throw cause;
      });
      resumed.set(id, entry);
    }
    return resumed.get(id).promise;
  }

  async function exclusive(id, action) {
    if (operations.has(id)) throw error('该会话正在提交操作，请等待回执。', 409);
    operations.add(id);
    try { return await action(); } finally { operations.delete(id); }
  }

  function input(text) {
    if (typeof text !== 'string' || !text.trim()) throw error('请输入消息。');
    if (text.length > 64_000) throw error('消息超过 64,000 字符，请缩短后发送。', 413);
    return [{ type: 'text', text, text_elements: [] }];
  }

  async function snapshot(id, cursor, limit = 20, observe = true) {
    const thread = await readThread(id);
    if (observe) opened.add(id);
    const liveUpdates = resumed.get(id)?.liveUpdates === true;
    let page;
    try {
      page = await connection.requestWithCursor('thread/turns/list', {
        threadId: id, limit, sortDirection: 'desc', itemsView: 'summary', ...(cursor ? { cursor } : {}),
      });
    } catch (cause) {
      // A live empty thread has no persisted rollout before its first user input.
      if (cause.code !== -32600 || !cause.message.includes('not materialized yet')) throw cause;
      return { thread: { ...thread, ...settings.get(id), turns: [] }, turns: [], nextCursor: null,
        eventCursor: connection.eventCursor, requests: [], liveUpdates };
    }
    const turns = await Promise.all([...page.result.data].reverse().map(async turn => {
      const items = await itemPage(id, turn.id);
      return { ...turn, items: items.items.map(entry => entry.item), itemsNextCursor: items.nextCursor };
    }));
    return { thread: { ...thread, ...settings.get(id), turns: [] }, turns, nextCursor: page.result.nextCursor,
      eventCursor: page.eventCursor, requests: [...requests.values()].filter(r => r.params.threadId === id).map(publicRequest), liveUpdates };
  }

  async function listThreads(cwd, cursor, limit = 50) {
    if (cwd != null && !isAbsolute(cwd)) throw error('历史目录必须是绝对路径。');
    const local = cursor ? [] : [...threads.values()].filter(thread => cwd == null || thread.cwd === cwd);
    const offline = () => ({ threads: local.sort((a, b) => b.updatedAt - a.updatedAt), nextCursor: null,
      error: '尚未连接运行中的 Codex，暂时只能显示工作台登记的会话。' });
    if (!connection.connected) {
      if (!cursor) return offline();
      ready();
    }
    let page;
    try {
      page = await connection.request('thread/list', { limit, sortKey: 'updated_at', sortDirection: 'desc',
        modelProviders: [], sourceKinds: interactiveSources, useStateDbOnly: true, archived: false,
        ...(cwd != null ? { cwd } : {}), ...(cursor ? { cursor } : {}) });
    } catch (cause) {
      if (!connection.connected && !cursor) return offline();
      if (!connection.connected) ready();
      throw cause;
    }
    const merged = new Map(local.map(thread => [thread.id, thread]));
    for (const thread of page.data) {
      if (!mainThread(thread) || (cwd != null && thread.cwd !== cwd)) continue;
      merged.set(thread.id, remember(thread));
    }
    return { threads: [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt), nextCursor: page.nextCursor };
  }

  async function itemPage(id, turnId, cursor) {
    const page = await connection.request('thread/items/list', { threadId: id, turnId,
      limit: 60, sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
    return { items: [...page.data].reverse().map(entry => ({ ...entry, item: limitedItem(entry.item) })), nextCursor: page.nextCursor };
  }

  function validateAnswer(request, result) {
    if (!supportedRequests.has(request.method)) throw error('工作台暂不支持回答这类请求，请在原客户端处理。', 422);
    if (request.method === 'item/tool/requestUserInput') {
      const answers = result?.answers;
      if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw error('回答格式无效。');
      for (const question of request.params.questions || []) {
        const selected = answers[question.id]?.answers;
        if (!Array.isArray(selected) || !selected.length || selected.some(value => typeof value !== 'string')) {
          throw error(`请回答：${question.question}`);
        }
      }
    } else if (!['accept', 'decline'].includes(result?.decision)) {
      throw error('请选择允许或拒绝。');
    }
    return result;
  }

  const appTools = await createAppTools({
    tools: appToolCatalog, adapterPath: appToolsAdapterPath, socketPath: join(dataDir, 'app-tools.sock'),
    callTool: createHostToolHandler({ connection, knownThread,
      listProjects: async () => ({ defaultDirectory: workspace, projects: [...projects.values()] }),
      listThreads: ({ limit, cursor }) => listThreads(null, cursor, limit),
      readThread: async ({ threadId, cursor, turnLimit = 10, includeOutputs = false, maxOutputCharsPerItem = 2000 }) => {
        const result = await snapshot(threadId, cursor, turnLimit, false);
        return { ...result, turns: result.turns.map(turn => ({ ...turn, items: turn.items.map(item => {
          if (item.type !== 'commandExecution') return item;
          const { aggregatedOutput, ...metadata } = item;
          return includeOutputs ? { ...metadata, aggregatedOutput: maxOutputCharsPerItem > 0 ? (aggregatedOutput || '').slice(-maxOutputCharsPerItem) : '',
            outputTruncated: item.outputTruncated === true || (aggregatedOutput || '').length > maxOutputCharsPerItem } : metadata;
        }) })) };
      },
    }),
  });

  const server = createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const json = (code, value) => { response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(value)); };
    try {
      const port = server.address()?.port;
      const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
      if (!hosts.includes(request.headers.host)) throw error('Host 不受支持。', 403);
      const origin = request.headers.origin;
      if (origin && !hosts.map(h => 'http://' + h).includes(origin)) throw error('请求来源不受支持。', 403);
      if (request.headers['sec-fetch-site'] === 'cross-site') throw error('请求来源不受支持。', 403);
      const url = new URL(request.url, 'http://' + request.headers.host);
      const path = decodeURIComponent(url.pathname);
      const method = request.method;
      if (path === '/api/status' && method === 'GET') return json(200, status());
      if (path === '/api/session' && method === 'GET') {
        ready();
        const canonical = await directoryPath(url.searchParams.get('cwd') || workspace);
        return json(200, await connection.session(canonical));
      }
      if (path === '/api/events' && method === 'GET') {
        response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
        response.write('retry: 2000\n\n');
        clients.add(response);
        response.write(`data: ${JSON.stringify({ method: 'workbench/status', params: status(), seq: connection.eventCursor })}\n\n`);
        response.write(`data: ${JSON.stringify({ method: 'workbench/resync', params: {}, seq: connection.eventCursor })}\n\n`);
        const heartbeat = setInterval(() => response.write(': keepalive\n\n'), 20_000);
        heartbeat.unref();
        response.on('close', () => { clearInterval(heartbeat); clients.delete(response); });
        return;
      }
      if (path === '/api/connect' && method === 'POST') {
        await readJson(request);
        await connection.connect();
        return json(200, status());
      }
      if (path === '/api/projects' && method === 'GET') return json(200, { projects: [...projects.values()] });
      if (path === '/api/projects' && method === 'POST') {
        const body = await readJson(request);
        const canonical = await directoryPath(body?.path);
        const result = await addProject(canonical);
        return json(result.created ? 201 : 200, { project: result.project });
      }
      if (path === '/api/directories' && method === 'GET') {
        const canonical = await directoryPath(url.searchParams.get('path') || workspace);
        const showHidden = url.searchParams.get('showHidden') === '1';
        const entries = await readdir(canonical, { withFileTypes: true }).catch(cause => {
          if (cause.code === 'EACCES' || cause.code === 'EPERM') throw error('没有读取该目录的权限。', 403);
          if (cause.code === 'ENOENT' || cause.code === 'ENOTDIR') throw error('目录不存在。', 404);
          throw cause;
        });
        const directories = await Promise.all(entries.filter(entry => showHidden || !entry.name.startsWith('.')).map(async entry => {
          const path = join(canonical, entry.name);
          if (entry.isDirectory() || (entry.isSymbolicLink() && await stat(path).then(info => info.isDirectory(), () => false))) {
            return { name: entry.name, path };
          }
          return null;
        }));
        const parent = dirname(canonical);
        return json(200, { path: canonical, parent: parent === canonical ? null : parent,
          entries: directories.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true })) });
      }
      if (path === '/api/threads' && method === 'GET') return json(200, await listThreads(url.searchParams.get('cwd'), url.searchParams.get('cursor')));
      if (path === '/api/threads' && method === 'POST') {
        ready();
        const body = await readJson(request);
        const canonical = await directoryPath(body.cwd || workspace);
        if (body.model && !connection.models.some(model => model.id === body.model)) throw error('当前实例未列出该模型。');
        if (body.effort != null) {
          const modelId = body.model || (await connection.session(canonical)).model;
          const efforts = connection.models.find(model => model.id === modelId)?.supportedReasoningEfforts || [];
          if (typeof body.effort !== 'string' || !efforts.some(effort => effort.reasoningEffort === body.effort)) {
            throw error('该模型未列出此推理强度。');
          }
        }
        const result = await connection.request('thread/start', { cwd: canonical,
          config: { ...appTools.config, ...(body.effort != null ? { model_reasoning_effort: body.effort } : {}) },
          ...(body.model ? { model: body.model } : {}) }, { mutating: true });
        settings.set(result.thread.id, threadSettings(result));
        const thread = threadMetadata(result.thread);
        threads.set(thread.id, thread);
        resumed.set(thread.id, { promise: Promise.resolve(result), liveUpdates: true, appTools: true });
        try { await save(); } catch { throw new RpcError('会话已创建，但登记保存失败，请修复存储后重试。', { uncertain: true }); }
        publish('workbench/threads', { threads: [...threads.values()] });
        return json(201, { thread: { ...result.thread, ...settings.get(thread.id) } });
      }
      const match = /^\/api\/threads\/([^/]+)(?:\/(turns|steer|interrupt|items|items\/([^/]+)\/output))?$/.exec(path);
      if (match) {
        const [, id, action, itemId] = match;
        if (!action && method === 'GET') return json(200, await snapshot(id, url.searchParams.get('cursor')));
        await knownThread(id);
        if (action === 'items' && method === 'GET') {
          const turnId = url.searchParams.get('turnId');
          if (!turnId) throw error('缺少回合 ID。');
          ready();
          return json(200, await itemPage(id, turnId, url.searchParams.get('cursor')));
        }
        if (itemId && method === 'GET') {
          const turnId = url.searchParams.get('turnId');
          if (!turnId) throw error('缺少回合 ID。');
          ready();
          let cursor;
          do {
            const page = await connection.request('thread/items/list', { threadId: id, turnId, limit: 100, ...(cursor ? { cursor } : {}) });
            const item = page.data.find(entry => entry.item.id === itemId)?.item;
            if (item) return json(200, { text: item.aggregatedOutput || '' });
            cursor = page.nextCursor;
          } while (cursor);
          throw error('未找到该工具输出。', 404);
        }
        if (method === 'POST' && ['turns', 'steer', 'interrupt'].includes(action)) {
          const body = await readJson(request);
          const result = await exclusive(id, async () => {
            await resume(id);
            if (action === 'turns') {
              if (body.clientUserMessageId != null && (typeof body.clientUserMessageId !== 'string' || body.clientUserMessageId.length > 128)) throw error('消息标识无效。');
              const result = await connection.request('turn/start', { threadId: id, input: input(body.text),
                ...(resumed.get(id)?.appTools ? {} : {
                  additionalContext: hostToolsContext(id, socketPath, join(appRoot, 'scripts/set-thread-title.mjs')),
                }),
                ...(body.clientUserMessageId ? { clientUserMessageId: body.clientUserMessageId } : {}) }, { mutating: true });
              const metadata = threads.get(id) || discovered.get(id);
              if (metadata.name === '新对话') metadata.name = body.text.trim().replace(/\s+/g, ' ').slice(0, 48);
              metadata.updatedAt = Math.floor(Date.now() / 1000);
              if (threads.has(id)) save().catch(() => {});
              publish('workbench/threads', { threads: [metadata] });
              return { turn: limitedTurn(result.turn) };
            }
            if (typeof body.turnId !== 'string' || !body.turnId) throw error('缺少正在执行的回合 ID。');
            if (action === 'steer') return connection.request('turn/steer', { threadId: id, input: input(body.text),
              expectedTurnId: body.turnId, ...(body.clientUserMessageId ? { clientUserMessageId: body.clientUserMessageId } : {}) }, { mutating: true });
            return connection.request('turn/interrupt', { threadId: id, turnId: body.turnId }, { mutating: true });
          });
          return json(200, { ...result, settings: settings.get(id) || {} });
        }
      }
      const answerMatch = /^\/api\/requests\/([^/]+)$/.exec(path);
      if (answerMatch && method === 'POST') {
        const requestId = answerMatch[1];
        const pending = requests.get(requestId);
        if (!pending) throw error('该请求已解决或连接已变化，请刷新会话。', 409);
        const body = await readJson(request);
        await exclusive('request:' + requestId, async () => {
          if (requests.get(requestId) !== pending) throw error('连接或请求已变化，请刷新会话后处理当前请求。', 409);
          await connection.respond(pending.upstreamId, validateAnswer(pending, body.result));
          requests.delete(requestId);
          publish('serverRequest/resolved', { threadId: pending.params.threadId, requestId });
        });
        return json(200, {});
      }
      if (path.startsWith('/api/')) throw error('没有这个接口。', 404);
      if (method !== 'GET' && method !== 'HEAD') throw error('该操作不受支持。', 405);
      const vendors = { '/vendor/marked.js': join(appRoot, 'node_modules/marked/lib/marked.esm.js'),
        '/vendor/purify.js': join(appRoot, 'node_modules/dompurify/dist/purify.es.mjs') };
      const target = vendors[path] || resolve(PUBLIC, '.' + (path === '/' ? '/index.html' : path));
      if (!vendors[path] && !target.startsWith(PUBLIC + sep)) throw error('未找到该文件。', 404);
      const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml' };
      const ext = target.slice(target.lastIndexOf('.'));
      if (!types[ext]) throw error('未找到该文件。', 404);
      const content = await readFile(target).catch(() => { throw error('未找到该文件。', 404); });
      response.writeHead(200, { 'Content-Type': types[ext] + '; charset=utf-8' });
      response.end(method === 'HEAD' ? undefined : content);
    } catch (cause) {
      if (response.headersSent) { response.end(); return; }
      const code = cause.status || 500;
      json(code, { error: { message: cause.message || '请求失败。', code: cause.code, uncertain: Boolean(cause.uncertain) } });
    }
  });

  return {
    server, connection,
    async listen(port = 8765) {
      await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolveListen); });
      connection.connect().catch(() => {});
      return `http://127.0.0.1:${server.address().port}`;
    },
    async close() {
      closing = true;
      clearTimeout(reconnectTimer);
      connection.close();
      await appTools.close();
      for (const client of clients) client.end();
      await writes.catch(() => {});
      server.closeIdleConnections();
      await new Promise(resolveClose => server.close(resolveClose));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const workbench = await createWorkbench();
  const port = Number(process.env.PORT || 8765);
  console.log(`AGENTS 工作台：${await workbench.listen(port)}`);
  console.log('直接连接现有 Codex；退出仅关闭工作台。');
  const stop = () => workbench.close().then(() => process.exit(0));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
