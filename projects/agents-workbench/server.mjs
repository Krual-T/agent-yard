import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename, realpath, stat, readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { basename, dirname, join, resolve, isAbsolute, sep } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { CodexConnection, RpcError, threadSettings } from './lib/codex.mjs';
import { DesktopThreads } from './lib/desktop-threads.mjs';
import { appToolCatalog, createHostToolHandler, hostToolsContext, setThreadTitle } from './lib/host-tools.mjs';
import { createAppTools } from './lib/app-tools.mjs';
import { listWorkspaceDirectory, searchWorkspaceFiles, readWorkspaceFile, listWorkspaceChanges, readWorkspaceDiff, resolveWorkspaceFileReferences } from './lib/workspace-files.mjs';
import { TerminalManager, terminalSize } from './lib/terminals.mjs';
import { projectSkillsEntry, readSkillDocument, readSkillIcon, skillError } from './lib/skills.mjs';
import { projectPluginInventory, projectPluginCatalog, selectInstalledPlugin, selectCatalogPlugin, projectPluginDetail,
  projectPluginCatalogDetail, pluginWritePreflight, pluginWriteReceipt, readPluginIcon } from './lib/plugins.mjs';
import { normalizeSelectedText, parseFileReferenceMessage, serializeFileReferenceMessage } from './public/file-references.mjs';
import { canResumeTurn, isRunning } from './public/state.mjs';
import { queuedDraft } from './public/queued-draft.mjs';
import { messageEditInput } from './public/message-edit-input.mjs';
import { activeTurnMismatch, interruptTaskTurn, stopTask, stopTaskDescendants } from './lib/task-stop.mjs';
import { readTaskGoal, readGoalObjective, describeGoalObjective, mutateTaskGoal, validateGoalAction } from './lib/task-goal.mjs';
import { createPastedText, readPastedText, resolvePastedTexts } from './lib/pasted-text.mjs';
import { createQueueRemovals } from './lib/queue-removals.mjs';
import { readApps } from './lib/apps.mjs';
import { publicPermissions, permissionStart, nonFullAccessChoice } from './lib/permissions.mjs';

const appRoot = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(appRoot, 'public');
const OUTPUT_LIMIT = 20_000;
const JSON_LIMIT = 256 * 1024;
const IMAGE_JSON_LIMIT = 15 * 1024 * 1024;
const IMAGE_COUNT_LIMIT = 8;
const IMAGE_SIZE_LIMIT = 5 * 1024 * 1024;
const IMAGE_TOTAL_LIMIT = 10 * 1024 * 1024;
// Five maximum-sized image inputs fit below the native WebSocket payload limit.
const CONTENT_PAGE_LIMIT = 5;
// An input can appear in item/started, item/completed and turn/completed together.
const SSE_PENDING_LIMIT = 3 * IMAGE_JSON_LIMIT;
const interactiveSources = ['cli', 'vscode', 'exec', 'appServer', 'unknown'];
const supportedRequests = new Set([
  'item/commandExecution/requestApproval', 'item/fileChange/requestApproval', 'item/tool/requestUserInput',
  'item/permissions/requestApproval',
]);
const metadataEvents = new Set(['thread/name/updated', 'thread/archived', 'thread/unarchived', 'thread/readState/changed', 'thread/status/changed']);

function error(message, status = 400) { return new RpcError(message, { status }); }
function pinnedOrder(keys, key, before) {
  const order = keys.filter(value => value !== key), index = order.indexOf(before);
  order.splice(index < 0 ? order.length : index, 0, key);
  return order;
}
function limitedItem(item) {
  if (item?.type !== 'commandExecution' || typeof item.aggregatedOutput !== 'string') return item;
  const text = item.aggregatedOutput;
  return { ...item, aggregatedOutput: text.slice(-OUTPUT_LIMIT), outputTruncated: text.length > OUTPUT_LIMIT };
}
function limitedTurn(turn) { return { ...turn, items: (turn.items || []).map(limitedItem) }; }
function snapshotItem(entry) {
  return entry.completedAtMs == null ? entry.item : { ...entry.item, completedAtMs: entry.completedAtMs };
}
function threadMetadata(thread) {
  const preview = typeof thread.preview === 'string' ? thread.preview.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
  return { id: thread.id, name: thread.name?.trim() || preview || '新对话', cwd: thread.cwd,
    createdAt: thread.createdAt ?? Math.floor(Date.now() / 1000), updatedAt: thread.updatedAt ?? Math.floor(Date.now() / 1000),
    ...(typeof thread.recencyAt === 'number' && Number.isFinite(thread.recencyAt) ? { recencyAt: thread.recencyAt } : {}),
    archived: thread.archived === true,
    ...(thread.status ? { status: thread.status } : {}) };
}
function mainThread(thread) {
  return Boolean(thread?.id && !thread.parentThreadId &&
    (interactiveSources.includes(thread.source) || typeof thread.source?.custom === 'string'));
}
function parentThreadId(thread) {
  return thread?.parentThreadId || thread?.source?.subAgent?.thread_spawn?.parent_thread_id || null;
}
function completionQuiet(text, status) {
  if (text == null) return false;
  const trimmed = text.trim();
  const heartbeat = [...trimmed.matchAll(/<heartbeat>[\s\S]*?<\/heartbeat>/gi)].at(-1)?.[0];
  let visible = trimmed.replace(/```(?:xml)?\s*<heartbeat>[\s\S]*?<\/heartbeat>\s*```/gi, '')
    .replace(/<heartbeat>[\s\S]*?<\/heartbeat>/gi, '').trim();
  const decision = heartbeat?.match(/<decision>\s*(NOTIFY|DONT_NOTIFY)\s*<\/decision>/i)?.[1]?.toUpperCase();
  if (heartbeat && visible !== trimmed && decision) {
    if (decision === 'DONT_NOTIFY') return true;
    const message = heartbeat.match(/<message>\s*([\s\S]*?)\s*<\/message>/i)?.[1]?.trim() || '';
    const unwrapped = message.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/)?.[1]?.trim() ?? message;
    visible = unwrapped || visible;
  } else visible = text;
  const unwrapped = visible.match(/^<!\[CDATA\[ ([\s\S]*) \]\]>$/)?.[1] ?? visible;
  return status === 'completed' && /^::\s*SKIP_COMPLETION\s*::$/.test(unwrapped.trim());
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

async function readJson(request, limit = JSON_LIMIT) {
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
      if (length > limit) {
        rejected = true;
        reject(error(`输入超过 ${limit === JSON_LIMIT ? '256 KiB' : '15 MiB'}，请缩短后发送。`, 413));
        return;
      }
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
  codexHome = basename(dirname(socketPath)) === 'app-server-control' ? dirname(dirname(socketPath)) : process.env.CODEX_HOME || join(homedir(), '.codex'),
  dataDir = process.env.AGENTS_DATA_DIR || join(appRoot, '.local'),
  workspace = process.env.AGENTS_WORKSPACE,
  rpcTimeout = 30_000,
  reconnectDelay = 2_000,
  appToolsAdapterPath = process.env.AGENTS_APP_TOOLS_ADAPTER,
  publicOrigin = process.env.AGENTS_PUBLIC_ORIGIN || '',
  desktopSocketPath = socketPath === join(codexHome, 'app-server-control', 'app-server-control.sock')
    ? join(codexHome, 'ipc', 'ipc.sock') : null,
} = {}) {
  let publicUrl;
  if (publicOrigin) {
    try {
      publicUrl = new URL(publicOrigin);
      if (publicUrl.protocol !== 'https:' || publicUrl.username || publicUrl.password ||
          publicUrl.pathname !== '/' || publicUrl.search || publicUrl.hash || publicUrl.hostname.includes('*')) {
        throw new Error('Invalid public origin');
      }
    } catch {
      throw new Error('AGENTS_PUBLIC_ORIGIN 必须是一个不含路径、凭据或通配符的 HTTPS 地址。');
    }
  }
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const registryPath = join(dataDir, 'threads.json');
  const projectsPath = join(dataDir, 'projects.json');
  const sidebarPath = join(dataDir, 'sidebar.json');
  workspace = await directoryPath(workspace || homedir());
  const connection = new CodexConnection(socketPath, { timeout: rpcTimeout, cwd: workspace });
  const desktop = new DesktopThreads(desktopSocketPath, codexHome, { timeout: Math.min(rpcTimeout, 5000) });
  const threads = new Map();
  const discovered = new Map();
  const opened = new Set();
  const previewedAgents = new Set();
  const projects = new Map();
  const pinnedThreads = new Map();
  const pinnedProjects = new Set();
  const storedPinnedThreads = new Map();
  const confirmedArchives = new Set();
  const unindexedThreads = new Set();
  const metadataVersions = new Map();
  let metadataVersion = 0;
  try {
    const stored = JSON.parse(await readFile(registryPath, 'utf8'));
    if (!Array.isArray(stored) || stored.some(t => !t?.id || !t?.cwd)) throw error('会话登记文件格式无效。');
    for (const thread of stored) threads.set(thread.id, { ...threadMetadata(thread), pinned: false });
  } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
  try {
    const stored = JSON.parse(await readFile(sidebarPath, 'utf8'));
    if (!Array.isArray(stored?.pinnedThreads) || stored.pinnedThreads.some(thread =>
      typeof thread?.id !== 'string' || !thread.id || typeof thread.cwd !== 'string' || !isAbsolute(thread.cwd))
      || stored.pinnedProjects !== undefined && (!Array.isArray(stored.pinnedProjects)
        || stored.pinnedProjects.some(path => typeof path !== 'string' || !isAbsolute(path)))) {
      throw error('侧栏偏好文件格式无效。');
    }
    for (const thread of stored.pinnedThreads) {
      storedPinnedThreads.set(thread.id, thread);
      const metadata = { ...(threads.get(thread.id) || threadMetadata(thread)), pinned: true };
      pinnedThreads.set(thread.id, metadata);
      discovered.set(thread.id, metadata);
      if (threads.has(thread.id)) threads.set(thread.id, metadata);
    }
    for (const path of stored.pinnedProjects || []) pinnedProjects.add(path);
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
  // Local answers change pending state without advancing the upstream event cursor.
  let requestsRevision = 0;
  let skillsRevision = 0;
  let appsRevision = 0;
  let pluginsRevision = 0;
  const resumed = new Map();
  const settings = new Map();
  const operations = new Map();
  // Empty continuations produce no userMessage to find by clientId. Keep the
  // validated receipts so a lost HTTP response can be checked, even if another
  // browser has since continued the same thread again. These contain only IDs.
  const continuationReceipts = new Map();
  const messageEdits = new Map();
  const historyRevisions = new Map();
  const historyInstance = randomUUID();
  const queueEdits = new Map();
  const queueRemovals = createQueueRemovals({ connection, readQueue: allQueuedSubmissions, enqueue: enqueueInput,
    restorePosition: restoreQueuePosition, checkConnection: submissionConnection, readSubmission: submissionPage });
  // These observations belong to one live connection; finished history is never replayed.
  const completionCandidates = new Map();
  const completionChildren = new Map();
  const descendantStops = new Map();
  const completionRequests = new Map();
  const completionActivity = new Map();
  let writes = Promise.resolve();
  let reconnectTimer;
  let closing = false;
  let lastStoreError = null;
  const terminals = new TerminalManager(connection, { onUpdate: params => publish('workbench/terminal-updated', params) });

  function save() {
    const metadata = [...threads.values()].map(({ id, name, cwd, createdAt, updatedAt, archived }) => ({ id, name, cwd, createdAt, updatedAt, archived }));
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

  function sidebar() {
    return { pinnedThreads: [...pinnedThreads.values()].map(thread => ({ ...thread, pinned: true })), pinnedProjects: [...pinnedProjects] };
  }

  async function refreshSidebar() {
    if (!pinnedThreads.size) return sidebar();
    if (!connection.connected) return { ...sidebar(), error: '尚未连接 Codex，置顶列表显示上次保存的信息。' };
    const errors = new Set();
    for (const id of [...pinnedThreads.keys()]) {
      try {
        await readCurrentThread(id, { forceArchiveCheck: true });
        if (!pinnedThreads.has(id)) continue;
        const previous = storedPinnedThreads.get(id);
        const latest = cachedThread(id);
        if (['name', 'cwd', 'createdAt', 'updatedAt', 'archived'].some(key => latest[key] !== previous?.[key])) {
          if (threads.has(id)) await save();
          await saveSidebar();
          publish('workbench/thread-updated', { thread: cachedThread(id) });
          publish('workbench/sidebar', sidebar());
        }
      } catch (cause) {
        errors.add('置顶会话信息暂未完成同步：' + cause.message);
      }
    }
    return { ...sidebar(), ...(errors.size ? { error: [...errors].join(' ') } : {}) };
  }

  async function writeSidebar(pins, projectPins = pinnedProjects) {
    const metadata = [...pins.values()].map(({ id, name, cwd, createdAt, updatedAt, archived }) =>
      ({ id, name, cwd, createdAt, updatedAt, archived }));
    await writeFile(sidebarPath + '.tmp', JSON.stringify({ pinnedThreads: metadata, pinnedProjects: [...projectPins] }, null, 2) + '\n', { mode: 0o600 });
    await rename(sidebarPath + '.tmp', sidebarPath);
    storedPinnedThreads.clear();
    for (const thread of metadata) storedPinnedThreads.set(thread.id, thread);
  }

  function saveSidebar() {
    const task = writes.catch(() => {}).then(async () => { await writeSidebar(pinnedThreads); lastStoreError = null; });
    writes = task;
    task.catch(cause => { lastStoreError = cause.message; publish('workbench/storageError', { message: '侧栏偏好保存失败：' + cause.message }); });
    return task;
  }

  async function saveMetadata(id) {
    try {
      if (threads.has(id)) await save();
      if (pinnedThreads.has(id)) await saveSidebar();
    } catch {
      throw new RpcError('变更已写入 Codex，但工作台登记保存失败，请重新读取后核对。', { status: 500, uncertain: true });
    }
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

  function pinProject(path, pinned, beforePath) {
    const task = writes.catch(() => {}).then(async () => {
      if (!projects.has(path)) throw error('请先添加该项目。', 404);
      if (pinnedProjects.has(path) === pinned && (!pinned || beforePath === undefined)) return sidebar();
      const pins = new Set(pinned && beforePath !== undefined ? pinnedOrder([...pinnedProjects], path, beforePath) : pinnedProjects);
      if (pinned) pins.add(path);
      else pins.delete(path);
      try { await writeSidebar(pinnedThreads, pins); }
      catch (cause) {
        lastStoreError = cause.message;
        throw error('项目置顶保存失败：' + cause.message, 500);
      }
      pinnedProjects.clear();
      for (const path of pins) pinnedProjects.add(path);
      lastStoreError = null;
      publish('workbench/sidebar', sidebar());
      return sidebar();
    });
    writes = task;
    return task;
  }

  function status() {
    return { connected: connection.connected, server: connection.server, workspace, imageInputSupported: true, fileReferenceInputSupported: true, terminalSupported: true, messageNavigationSupported: true, agentPreviewSupported: true,
      completionNotificationsSupported: true, readStateSupported: true, skillsSupported: true, appsSupported: true, pluginsSupported: true, submissionReconciliationSupported: true, resumeSupported: true, queueEditingSupported: true, queueEditHistorySupported: true, queueUndoSupported: true, sidebarHistorySupported: true, messageEditingSupported: true, steeredMessageEditingSupported: true, taskStopSupported: true, goalControlSupported: true, goalManagementSupported: true, goalContextSupported: true, pastedTextSupported: true, selectedTextSupported: true,
      threadModelSettingsSupported: true,
      threadPermissionsSupported: true,
      models: connection.models, defaults: connection.defaults, account: connection.account,
      requirements: connection.requirements, error: lastStoreError || connection.lastError,
      pendingRequests: { revision: requestsRevision, requests: [...requests.values()].filter(request => supportedRequests.has(request.method)).map(request => ({
        id: request.id, threadId: request.params.threadId, kind: request.method === 'item/tool/requestUserInput' ? 'question' : 'approval',
      })) } };
  }

  function requestSnapshot(threadId) {
    return { requestsRevision, requests: [...requests.values()].filter(request => request.params.threadId === threadId).map(publicRequest) };
  }

  function publish(method, params, seq = connection.eventCursor, requestRevision) {
    const frame = `data: ${JSON.stringify({ method, params, seq,
      ...(requestRevision === undefined ? {} : { requestsRevision: requestRevision }) })}\n\n`;
    const bytes = Buffer.byteLength(frame);
    for (const client of clients) {
      // A stalled page recovers from a fresh snapshot instead of growing a queue.
      if (client.writableLength + bytes > SSE_PENDING_LIMIT) { client.destroy(); clients.delete(client); }
      else client.write(frame);
    }
  }

  function invalidateSkills(seq = connection.eventCursor) {
    skillsRevision++;
    publish('skills/changed', {}, seq);
  }

  function invalidatePlugins() {
    pluginsRevision++;
    publish('workbench/plugins/changed', {});
    invalidateSkills();
  }

  function completionDescendant(id, rootId, members = new Set()) {
    const visited = new Set();
    while (id && !visited.has(id)) {
      if (id === rootId || members.has(id)) return true;
      visited.add(id);
      id = completionChildren.get(id)?.parentId;
    }
    return false;
  }

  function completionInactive(status) {
    return status === 'idle' || status === 'notLoaded';
  }

  function cleanStoppedDescendants(id, socket) {
    if (closing || connection.socket !== socket || !connection.connected || descendantStops.has(id)) return;
    const known = [...completionChildren].filter(([child]) => child !== id && completionDescendant(child, id))
      .map(([child, entry]) => ({ id: child, status: { type: entry.status } }));
    const warn = (childId, cause) => console.warn('停止子任务未确认', { threadId: id, childId, error: cause.message });
    const task = Promise.resolve().then(() => {
      if (!closing && connection.socket === socket && connection.connected) return stopTaskDescendants(connection, id, known, warn);
    }).catch(cause => warn(null, cause)).finally(() => { if (descendantStops.get(id) === task) descendantStops.delete(id); });
    descendantStops.set(id, task);
  }

  function invalidateCompletion(id) {
    completionActivity.set(id, (completionActivity.get(id) || 0) + 1);
    const known = threads.has(id) || opened.has(id) || completionChildren.has(id);
    for (const [rootId, candidate] of completionCandidates) {
      if (completionDescendant(id, rootId, candidate.members) || (!known && candidate.checking)) candidate.version++;
    }
  }

  function observeRunningTurn(id, turnId) {
    if (typeof turnId !== 'string' || !turnId) return;
    const previous = completionCandidates.get(id);
    if (previous?.socket === connection.socket && previous.turnId === turnId) return;
    completionCandidates.set(id, { turnId, socket: connection.socket, version: 0, terminal: false, checking: false, members: new Set() });
  }

  function observeCompletionEvent(message, threadId, observed) {
    const { method, params = {} } = message;
    if (method === 'serverRequest/resolved') {
      const pendingThread = completionRequests.get(params.requestId);
      completionRequests.delete(params.requestId);
      if (pendingThread) invalidateCompletion(pendingThread);
      return;
    }
    if (!threadId) return;
    const parentId = parentThreadId(params.thread);
    if (parentId) {
      const previous = completionChildren.get(threadId);
      const nativeStatus = params.thread.status?.type;
      const status = nativeStatus === 'notLoaded' && previous?.status === 'active' ? 'active' : nativeStatus;
      if (previous?.parentId !== parentId || previous?.status !== status) {
        if (previous?.parentId && previous.parentId !== parentId) invalidateCompletion(threadId);
        completionChildren.set(threadId, { ...previous, parentId, status });
        invalidateCompletion(threadId);
      }
    }
    if (method === 'thread/started' && observed && !parentId) invalidateCompletion(threadId);
    if (message.id != null) {
      completionRequests.set(message.id, threadId);
      invalidateCompletion(threadId);
      return;
    }
    const child = completionChildren.get(threadId);
    if (method === 'turn/started' || method === 'turn/completed') {
      const turn = params.turn;
      if (child) {
        const status = method === 'turn/started' ? 'active' : 'idle';
        if (child.status !== status || child.turnId !== turn?.id) invalidateCompletion(threadId);
        Object.assign(child, { status, turnId: turn?.id });
      }
      if (!observed) {
        if (!child) invalidateCompletion(threadId);
        return;
      }
      if (method === 'turn/started') {
        invalidateCompletion(threadId);
        observeRunningTurn(threadId, turn?.id);
        return;
      }
      const candidate = completionCandidates.get(threadId);
      if (!candidate || candidate.socket !== connection.socket || candidate.turnId !== turn?.id) {
        invalidateCompletion(threadId);
        return;
      }
      if (candidate.terminal) return;
      candidate.terminal = true;
      invalidateCompletion(threadId);
      if (!['completed', 'failed', 'interrupted'].includes(turn.status)) return;
      candidate.checking = true;
      const version = candidate.version;
      // Let this event's metadata update finish before sampling the native read version.
      Promise.resolve().then(() => {
        if (candidate.version === version) return verifyCompletion(threadId, candidate, turn.status);
      }).catch(() => {}).finally(() => { candidate.checking = false; });
      return;
    }
    if (method === 'thread/status/changed') {
      const status = params.status?.type;
      if (child) {
        // Unloading does not clear previously observed active work.
        const nextStatus = status === 'notLoaded' && child.status === 'active' ? 'active' : status;
        if (child.status !== nextStatus && !(completionInactive(child.status) && completionInactive(nextStatus))) invalidateCompletion(threadId);
        child.status = nextStatus;
      } else if (!completionInactive(status)) invalidateCompletion(threadId);
      return;
    }
    if (method.startsWith('thread/queue/') || method.startsWith('thread/goal/') ||
        method === 'thread/archived' || method === 'thread/unarchived' || method === 'thread/closed' || method.startsWith('item/')) {
      invalidateCompletion(threadId);
    }
  }

  async function verifyCompletion(id, candidate, terminalStatus) {
    const version = candidate.version;
    const current = () => connection.connected && candidate.socket === connection.socket && !closing &&
      completionCandidates.get(id) === candidate && candidate.version === version;
    const descendants = async () => {
      // Archived descendants are included so the check covers the complete tree.
      for (const archived of [false, true]) {
        const cursors = new Set();
        let cursor;
        do {
          const page = await connection.request('thread/list', { ancestorThreadId: id, sourceKinds: ['subAgentThreadSpawn'],
            useStateDbOnly: true, archived, limit: 100, sortKey: 'updated_at', sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
          if (!current() || !Array.isArray(page.data) || !Object.hasOwn(page, 'nextCursor') ||
              (page.nextCursor !== null && (typeof page.nextCursor !== 'string' || !page.nextCursor || cursors.has(page.nextCursor)))) return false;
          for (const thread of page.data) {
            if (typeof thread?.id !== 'string' || !thread.id || !parentThreadId(thread) || !completionInactive(thread.status?.type)) return false;
            candidate.members.add(thread.id);
            if (!completionChildren.has(thread.id)) completionChildren.set(thread.id, { parentId: parentThreadId(thread) });
          }
          cursor = page.nextCursor;
          if (cursor) cursors.add(cursor);
        } while (cursor);
      }
      return true;
    };
    const [thread, turns, queue, goal, descendantsIdle] = await Promise.all([
      readCurrentThread(id, { raw: true }),
      connection.request('thread/turns/list', { threadId: id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' }),
      terminalStatus === 'interrupted' ? null : connection.request('thread/queue/list', { threadId: id, limit: 1 }),
      terminalStatus === 'completed' ? connection.request('thread/goal/get', { threadId: id }) : null,
      descendants(),
    ]);
    if (!current() || thread.id !== id || thread.source !== 'appServer' || parentThreadId(thread) || thread.ephemeral !== false ||
        thread.threadSource != null || ['chatgpt_cca', 'chatgpt_cca_local_dev'].includes(thread.originator) ||
        (thread.extra != null && (typeof thread.extra !== 'object' || Array.isArray(thread.extra) || Object.keys(thread.extra).length)) ||
        thread.archived !== false || !completionInactive(thread.status?.type) || !descendantsIdle) return;
    if (!Array.isArray(turns.data) || turns.data[0]?.id !== candidate.turnId || turns.data[0].status !== terminalStatus) return;
    if (terminalStatus !== 'interrupted' && (!Array.isArray(queue?.data) || queue.data.length || queue.nextCursor !== null)) return;
    if (terminalStatus === 'completed' && (!goal || !Object.hasOwn(goal, 'goal') ||
        (goal.goal !== null && (goal.goal?.threadId !== id ||
          !['paused', 'blocked', 'usageLimited', 'budgetLimited', 'complete'].includes(goal.goal?.status))))) return;
    for (const [childId, child] of completionChildren) {
      if (completionDescendant(childId, id, candidate.members)) {
        candidate.members.add(childId);
        if (child.status !== undefined && !completionInactive(child.status)) return;
      }
    }
    let lastAgentMessage = null;
    let cursor;
    const cursors = new Set();
    do {
      const page = await connection.request('thread/items/list', { threadId: id, turnId: candidate.turnId,
        limit: CONTENT_PAGE_LIMIT, sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
      if (!current() || !Array.isArray(page.data) || !Object.hasOwn(page, 'nextCursor') ||
          (page.nextCursor !== null && (typeof page.nextCursor !== 'string' || !page.nextCursor || cursors.has(page.nextCursor)))) return;
      for (const entry of page.data) {
        if (entry?.turnId !== candidate.turnId || typeof entry.item?.type !== 'string') return;
        if (entry.item.type === 'agentMessage') {
          if (typeof entry.item.text !== 'string') return;
          lastAgentMessage = entry.item.text;
          break;
        }
      }
      if (lastAgentMessage !== null) break;
      cursor = page.nextCursor;
      if (cursor) cursors.add(cursor);
    } while (cursor);
    const inTree = threadId => completionDescendant(threadId, id, candidate.members);
    if (!current() || [...operations.values()].some(operation => !['model', 'permissions'].includes(operation.kind) && inTree(operation.threadId)) ||
        [...requests.values()].some(request => inTree(request.params.threadId)) ||
        [...completionRequests.values()].some(inTree) || completionQuiet(lastAgentMessage, terminalStatus)) return;
    publish('workbench/turn-completed', { threadId: id, turnId: candidate.turnId, status: terminalStatus });
  }

  connection.on('status', () => {
    if (!connection.connected) {
      requests.clear();
      requestsRevision++;
      resumed.clear();
      settings.clear();
      operations.clear();
      confirmedArchives.clear();
      completionCandidates.clear();
      completionChildren.clear();
      completionRequests.clear();
      completionActivity.clear();
    }
    publish('workbench/status', status());
    if (connection.connected) {
      clearTimeout(reconnectTimer);
      publish('workbench/resync', {});
    } else {
      if (!closing && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          connection.connect().catch(() => {});
        }, reconnectDelay);
        reconnectTimer.unref();
      }
    }
  });

  desktop.on('queueChanged', threadId => {
    if (!closing && (threads.has(threadId) || opened.has(threadId))) {
      invalidateCompletion(threadId);
      publish('thread/queue/changed', { threadId });
    }
  });

  connection.on('message', message => {
    const { method, params = {}, seq } = message;
    if (method === 'app/list/updated') {
      if (message.id == null) { appsRevision++; publish('workbench/apps-changed', {}, seq); }
      return;
    }
    if (method === 'skills/changed') {
      if (message.id == null) invalidateSkills(seq);
      return;
    }
    // TerminalManager consumes registered handles; process output never enters the thread SSE stream.
    if (method === 'process/outputDelta' || method === 'process/exited') return;
    const threadId = params.threadId || params.thread?.id;
    const observed = threads.has(threadId) || opened.has(threadId);
    if (method === 'thread/reverted' || method === 'thread/rolledBack') historyRevisions.set(threadId, (historyRevisions.get(threadId) || 0) + 1);
    // Keep only child relationships and pending IDs before applying the content privacy boundary.
    observeCompletionEvent(message, threadId, observed);
    if (!observed && previewedAgents.has(threadId)) {
      if (message.id == null && /^(?:item\/|turn\/(?:started|completed)$|thread\/(?:status\/changed|name\/updated|closed)$)/.test(method)) {
        publish(method, { ...params, ...(params.item ? { item: limitedItem(params.item) } : {}),
          ...(params.turn ? { turn: limitedTurn(params.turn) } : {}) }, seq);
      }
      return;
    }
    if (!threadId || (!observed && !(message.id == null && metadataEvents.has(method) && discovered.has(threadId)))) return;
    if (message.id != null) {
      if (method === 'item/tool/call' && params.namespace === 'codex_app' && params.tool === 'set_thread_title') {
        const socket = connection.socket;
        (async () => {
          let result;
          try {
            const renamed = await renameTitle(threadId, params.arguments);
            result = { success: true, contentItems: [{ type: 'inputText', text: JSON.stringify(renamed) }] };
          } catch (cause) {
            result = { success: false, contentItems: [{ type: 'inputText', text: JSON.stringify({
              error: cause.message, uncertain: cause.uncertain === true,
            }) }] };
          }
          // Server request IDs belong to the connection that delivered them.
          if (socket === connection.socket && connection.connected) {
            await connection.respond(message.id, result);
            completionRequests.delete(message.id);
          }
        })().catch(() => {});
        return;
      }
      // Other host tools belong to their executing client, rather than the approval UI.
      if (method === 'item/tool/call') return;
      const request = { id: randomUUID(), upstreamId: message.id, method, params };
      requests.set(request.id, request);
      requestsRevision++;
      publish('workbench/request', publicRequest(request), seq, requestsRevision);
      publish('workbench/status', status());
      return;
    }
    if (method === 'serverRequest/resolved') {
      const pending = [...requests.values()].find(value => value.upstreamId === params.requestId);
      if (pending) {
        requests.delete(pending.id);
        requestsRevision++;
        publish(method, { ...params, requestId: pending.id }, seq, requestsRevision);
        publish('workbench/status', status());
      }
      return;
    }
    if (method === 'turn/started' || method === 'turn/completed') {
      updateMetadata(threadId, { updatedAt: Math.floor(Date.now() / 1000),
        status: { type: method === 'turn/started' ? 'active' : 'idle', ...(method === 'turn/started' ? { activeFlags: [] } : {}) } }, false);
      if (threads.has(threadId)) save().catch(() => {});
    }
    if (method === 'thread/readState/changed') {
      const thread = updateMetadata(threadId, { readState: params.readState, readStateEventCursor: seq }, false);
      if (thread) publish('workbench/thread-updated', { thread }, seq);
      publish(method, { threadId, readState: params.readState }, seq);
      return;
    }
    if (method === 'thread/status/changed') {
      const type = params.status?.type;
      if (!['notLoaded', 'idle', 'active', 'systemError'].includes(type)) return;
      const status = { type, ...(type === 'active' ? { activeFlags: (Array.isArray(params.status.activeFlags) ? params.status.activeFlags : [])
        .filter(flag => ['waitingOnApproval', 'waitingOnUserInput'].includes(flag)) } : {}) };
      updateMetadata(threadId, { status }, false);
      publish(method, { threadId, status }, seq);
      return;
    }
    if (metadataEvents.has(method)) {
      if (method !== 'thread/name/updated') {
        resumed.delete(threadId);
        settings.delete(threadId);
      }
      const thread = updateMetadata(threadId, method === 'thread/name/updated'
        ? { name: params.threadName?.trim() || '新对话' } : { archived: method === 'thread/archived' }, false);
      if (thread) {
        saveMetadata(threadId).catch(() => {});
        publish('workbench/thread-updated', { thread }, seq);
        if (pinnedThreads.has(threadId)) publish('workbench/sidebar', sidebar(), seq);
      }
      publish(method, { threadId, ...(method === 'thread/name/updated' ? { threadName: thread?.name } : {}) }, seq);
      return;
    }
    if (method === 'thread/closed') {
      resumed.delete(threadId);
      settings.delete(threadId);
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

  function cachedThread(id) { return threads.get(id) || discovered.get(id) || pinnedThreads.get(id); }

  function updateMetadata(id, patch, broadcast = true, version = metadataVersion) {
    const previous = cachedThread(id);
    if (!previous) return null;
    const changes = metadataVersions.get(id) || {};
    // A read receipt and its event boundary describe one observation.
    if (Math.max(changes.readState || 0, changes.readStateEventCursor || 0) > version) {
      patch = Object.fromEntries(Object.entries(patch).filter(([key]) => key !== 'readState' && key !== 'readStateEventCursor'));
    }
    patch = Object.fromEntries(Object.entries(patch).filter(([key]) => (changes[key] || 0) <= version));
    const metadata = { ...previous, ...patch, pinned: pinnedThreads.has(id) };
    metadataVersion += 1;
    metadataVersions.set(id, { ...metadataVersions.get(id), ...Object.fromEntries(Object.keys(patch).map(key => [key, metadataVersion])) });
    discovered.set(id, metadata);
    if (threads.has(id)) threads.set(id, metadata);
    if (pinnedThreads.has(id)) pinnedThreads.set(id, metadata);
    if (Object.hasOwn(patch, 'archived')) confirmedArchives.add(id);
    if (broadcast) publish('workbench/thread-updated', { thread: metadata });
    return metadata;
  }

  function remember(thread, options = {}) {
    const { archived, version = metadataVersion } = options;
    const previous = cachedThread(thread.id);
    const metadata = { ...threadMetadata(thread),
      ...(previous && Object.hasOwn(previous, 'readStateEventCursor') ? {
        readState: previous.readState, readStateEventCursor: previous.readStateEventCursor,
      } : {}), archived: archived ?? previous?.archived ?? thread.archived === true,
      pinned: pinnedThreads.has(thread.id) };
    if (previous?.name && !thread.name?.trim() && !thread.preview?.trim()) metadata.name = previous.name;
    for (const [key, changedAt] of Object.entries(metadataVersions.get(thread.id) || {})) {
      if (previous && changedAt > version) metadata[key] = previous[key];
    }
    discovered.set(thread.id, metadata);
    if (threads.has(thread.id)) threads.set(thread.id, metadata);
    if (pinnedThreads.has(thread.id)) pinnedThreads.set(thread.id, metadata);
    if (archived !== undefined) confirmedArchives.add(thread.id);
    if (Object.hasOwn(options, 'readStateEventCursor')) {
      return updateMetadata(thread.id, { readState: options.readState, readStateEventCursor: options.readStateEventCursor }, false, version);
    }
    return metadata;
  }

  async function readThread(id, { raw = false, withReadState = false } = {}) {
    ready();
    const previousSettings = settings.get(id);
    const version = metadataVersion;
    let reply;
    try {
      reply = await connection.requestWithCursor('thread/read', { threadId: id, includeTurns: false });
    } catch (cause) {
      if (cause.code === -32600 && /not found|no such|does not exist|unknown thread|invalid.*(?:thread|id)/i.test(cause.message)) {
        throw error('未找到可用的主会话。', 404);
      }
      throw cause;
    }
    const result = reply.result;
    if (result.thread?.id !== id || !mainThread(result.thread)) throw error('未找到可用的交互式主会话。', 404);
    if (result.thread.status?.type === 'notLoaded') {
      const external = await desktop.read(id);
      if (external) {
        result.thread = { ...result.thread, status: external.status };
        settings.set(id, { ...settings.get(id), ...external.settings });
      }
    } else desktop.threads.delete(id);
    const receipt = { readState: result.readState, readStateEventCursor: reply.eventCursor };
    const metadata = remember(result.thread, { version, ...receipt });
    // Read values supersede old start/resume receipts. A live settings event
    // received during this read is newer than its in-flight snapshot.
    if (previousSettings && settings.get(id) === previousSettings) {
      settings.set(id, { ...previousSettings, ...threadSettings(result.thread) });
    }
    const thread = raw ? result.thread : { ...result.thread, ...metadata, ...settings.get(id) };
    return withReadState ? { thread, ...receipt } : thread;
  }

  async function readCurrentThread(id, { forceArchiveCheck = false, raw = false, withReadState = false } = {}) {
    const version = metadataVersion;
    const { thread: native, ...receipt } = await readThread(id, { raw: true, withReadState: true });
    if (forceArchiveCheck || !confirmedArchives.has(id)) {
      const searchTerm = native.name || native.preview || '';
      let cursor;
      let found;
      let pages = 0;
      do {
        const page = await connection.request('thread/list', { limit: 100, sortKey: 'updated_at', sortDirection: 'desc',
          modelProviders: [], sourceKinds: interactiveSources, useStateDbOnly: true, archived: true, cwd: native.cwd,
          ...(searchTerm ? { searchTerm } : {}), ...(cursor ? { cursor } : {}) });
        found = page.data.find(thread => thread.id === id && mainThread(thread));
        cursor = page.nextCursor;
        pages += 1;
        if (found || !cursor) break;
        if (!searchTerm && pages >= 10) throw error('无标题的会话归档结果较多，尚未完成核对，请稍后刷新。');
      } while (cursor);
      const changes = metadataVersions.get(id) || {};
      if ((changes.archived || 0) <= version) {
        if ((changes.name || 0) > version) throw error('会话信息已更新，请刷新后重新打开。', 409);
        const archived = Boolean(found);
        const changed = cachedThread(id).archived !== archived;
        if (found) remember(found, { archived: true, version });
        if (changed) {
          resumed.delete(id);
          settings.delete(id);
          updateMetadata(id, { archived }, false);
        }
        confirmedArchives.add(id);
        if (changed) {
          await saveMetadata(id);
          publish('workbench/thread-updated', { thread: cachedThread(id) });
          if (pinnedThreads.has(id)) publish('workbench/sidebar', sidebar());
        }
      }
    }
    // Completion checks need the runtime status from the read itself while
    // sidebar metadata can continue advancing during the read.
    const thread = raw ? { ...native, archived: cachedThread(id).archived }
      : { ...native, ...cachedThread(id), ...settings.get(id) };
    return withReadState ? { thread, ...receipt } : thread;
  }

  async function knownThread(id) {
    return cachedThread(id) || threadMetadata(await readThread(id));
  }

  function ready() {
    if (!connection.connected) throw error('尚未连接运行中的 Codex，请稍后重试或重新连接。', 503);
  }

  function skillInput(message = '技能操作参数无效。') {
    return skillError(message, 400, 'SKILL_INPUT_INVALID');
  }

  function skillQuery(url, names, multipleCwds = false) {
    const params = url.searchParams;
    if ([...params.keys()].some(key => !names.includes(key) || (key !== 'cwd' || !multipleCwds) && params.getAll(key).length > 1)) {
      throw skillInput();
    }
    return params;
  }

  function skillCwd(value = workspace) {
    if (typeof value !== 'string' || !isAbsolute(value) || value.includes('\0')) throw skillInput('技能目录必须是绝对路径。');
    return resolve(value);
  }

  function skillsCurrent(observation, mutating = false) {
    if (!connection.connected || observation.socket !== connection.socket || !mutating && observation.revision !== skillsRevision) {
      throw new RpcError(mutating ? '技能设置结果待确认，请刷新技能列表核对。' : '技能列表已变化，请刷新后重试。',
        { status: 409, code: 'SKILLS_STALE', uncertain: mutating });
    }
  }

  async function loadSkills(cwds, forceReload = false, { partial = false, socket = connection.socket } = {}) {
    const requested = [...new Set((cwds.length ? cwds : [workspace]).map(skillCwd))];
    ready();
    const observation = { socket, revision: skillsRevision };
    skillsCurrent(observation);
    const scopes = [];
    const roots = new Set();
    for (const path of requested) {
      let cwd;
      try { cwd = await directoryPath(path); }
      catch (cause) {
        const message = cause.status ? cause.message : '无法读取所选技能目录。';
        if (!partial) throw skillError(message, cause.status || 500,
          cause.status === 404 ? 'SKILL_FILE_NOT_FOUND' : cause.status === 403 ? 'SKILL_FILE_FORBIDDEN' : 'SKILL_INPUT_INVALID');
        if (!roots.has(path)) {
          roots.add(path);
          scopes.push({ cwd: path, skills: [], errors: [{ path, message }] });
        }
        continue;
      }
      if (!roots.has(cwd)) { roots.add(cwd); scopes.push({ cwd }); }
    }
    const validCwds = scopes.filter(scope => !scope.errors).map(scope => scope.cwd);
    const entries = new Map();
    skillsCurrent(observation);
    if (validCwds.length) {
      const result = await connection.request('skills/list', { cwds: validCwds, forceReload });
      skillsCurrent(observation);
      if (!Array.isArray(result?.data)) throw skillError('Codex 技能列表返回格式无效。', 502, 'SKILLS_PROTOCOL_INVALID');
      for (const entry of result.data) {
        if (!validCwds.includes(entry?.cwd)) continue;
        if (entries.has(entry.cwd)) throw skillError('Codex 技能列表返回格式无效。', 502, 'SKILLS_PROTOCOL_INVALID');
        entries.set(entry.cwd, { raw: entry, projected: projectSkillsEntry(entry) });
      }
      if (validCwds.some(cwd => !entries.has(cwd))) throw skillError('Codex 未返回所选目录的技能列表。', 502, 'SKILLS_PROTOCOL_INVALID');
    }
    skillsCurrent(observation);
    return { observation, entries, data: scopes.map(scope => scope.errors ? scope : entries.get(scope.cwd).projected) };
  }

  function listedSkill(snapshot, selector, mutating = false) {
    const entry = snapshot.entries.get(snapshot.data[0].cwd).raw;
    const skill = entry.skills.find(skill => selector.name != null ? skill.name === selector.name : skill.path === selector.path);
    if (!skill) throw skillError('这个目录当前未列出该技能，请刷新列表。', 404, 'SKILL_NOT_LISTED');
    if (mutating && (selector.name != null ? !skill.name.includes(':') : skill.name.includes(':') || !isAbsolute(skill.path))) throw skillInput();
    return skill;
  }

  function pluginInput(message = '插件操作参数无效。') {
    return new RpcError(message, { status: 400, code: 'PLUGIN_INPUT_INVALID' });
  }

  function pluginQuery(url, fields) {
    const params = url.searchParams;
    if ([...params.keys()].some(key => !fields.includes(key) || key !== 'cwd' && params.getAll(key).length > 1)) throw pluginInput();
    return params;
  }

  function pluginSelector(value) {
    let selector;
    try { selector = actionBody(value, ['id', 'marketplaceName', 'marketplacePath']); }
    catch { throw pluginInput(); }
    if (['id', 'marketplaceName'].some(key => typeof selector[key] !== 'string' || !selector[key] || selector[key].includes('\0'))
      || selector.marketplacePath !== null && (typeof selector.marketplacePath !== 'string'
        || !isAbsolute(selector.marketplacePath) || selector.marketplacePath.includes('\0'))) throw pluginInput();
    return selector;
  }

  function pluginsCurrent(observation, mutating = false) {
    if (!connection.connected || observation.socket !== connection.socket || !mutating && observation.revision !== pluginsRevision) {
      throw new RpcError(mutating ? '插件设置结果待确认，请刷新插件列表核对。' : '插件列表已变化，请刷新后重试。',
        { status: 409, code: 'PLUGINS_STALE', uncertain: mutating });
    }
  }

  async function loadPlugins(cwds, { socket = connection.socket } = {}) {
    const requested = cwds === undefined ? [workspace, ...projects.keys()] : cwds;
    if (!Array.isArray(requested) || requested.some(cwd => typeof cwd !== 'string' || !isAbsolute(cwd) || cwd.includes('\0'))) throw pluginInput('插件目录必须是绝对路径。');
    ready();
    const observation = { socket, revision: pluginsRevision };
    pluginsCurrent(observation);
    const roots = new Set(), scopeErrors = [];
    for (const cwd of new Set(requested.map(cwd => resolve(cwd)))) {
      try { roots.add(await directoryPath(cwd)); }
      catch (cause) { scopeErrors.push({ cwd, message: cause.status ? cause.message : '无法读取所选插件目录。' }); }
    }
    pluginsCurrent(observation);
    let native;
    try { native = await connection.request('plugin/list', { cwds: [...roots], forceRefetch: false }); }
    catch (cause) { throw new RpcError('插件列表读取失败，请重试。', { status: cause.status || 502, code: 'PLUGIN_LIST_FAILED' }); }
    pluginsCurrent(observation);
    return { observation, cwds: [...roots], native, inventory: { ...projectPluginInventory(native), scopeErrors } };
  }

  async function setPluginEnabled(body, socket) {
    const selector = pluginSelector(body.selector);
    if (typeof body.enabled !== 'boolean' || body.cwds !== undefined && !Array.isArray(body.cwds)) throw pluginInput();
    const snapshot = await loadPlugins(body.cwds, { socket });
    const selected = selectInstalledPlugin(snapshot.native, selector);
    if (!selected.row.capabilities.canEnable) throw new RpcError('这个插件需要在 Codex App 中管理启停。',
      { status: 409, code: 'PLUGIN_ENABLE_UNSUPPORTED' });
    // Native key paths use dot-separated segments; the plugin id must remain one segment.
    if (/[.\[\]"'\s]/u.test(selected.plugin.id)) throw new RpcError('这个插件的标识暂不支持在工作台中修改。',
      { status: 409, code: 'PLUGIN_ENABLE_UNSUPPORTED' });
    let config;
    try { config = await connection.request('config/read', { includeLayers: true, cwd: null }); }
    catch { throw new RpcError('插件配置读取失败，请刷新后重试。', { status: 502, code: 'PLUGIN_CONFIG_UNAVAILABLE' }); }
    const preflight = pluginWritePreflight(config);
    pluginsCurrent(snapshot.observation);
    try {
      let raw;
      try {
        raw = await connection.request('config/batchWrite', {
          edits: [{ keyPath: `plugins.${selected.plugin.id}.enabled`, value: body.enabled, mergeStrategy: 'upsert' }],
          ...preflight, reloadUserConfig: true,
        }, { mutating: true });
      } catch (cause) {
        const rejected = typeof cause.code === 'number' && !cause.uncertain;
        throw new RpcError(rejected ? '插件配置写入被拒绝，请刷新状态后再操作。' : '插件设置结果待确认，请刷新状态核对。',
          { status: cause.status === 504 ? 504 : 502,
            code: rejected ? 'PLUGIN_CONFIG_WRITE_REJECTED' : 'PLUGIN_RESULT_UNCONFIRMED', uncertain: !rejected });
      }
      let receipt;
      try { receipt = pluginWriteReceipt(raw); }
      catch { throw new RpcError('插件设置结果待确认，请刷新状态核对。', { status: 502, code: 'PLUGIN_RESULT_UNCONFIRMED', uncertain: true }); }
      pluginsCurrent(snapshot.observation, true);
      let skillsReloaded = true;
      try {
        const result = await connection.request('skills/list', { cwds: snapshot.cwds, forceReload: true });
        if (!Array.isArray(result?.data) || snapshot.cwds.some(cwd => !result.data.some(entry => entry.cwd === cwd))) throw new Error();
        for (const entry of result.data) projectSkillsEntry(entry);
      } catch { skillsReloaded = false; }
      pluginsCurrent(snapshot.observation, true);
      try {
        const current = await loadPlugins(snapshot.cwds, { socket });
        const observed = selectInstalledPlugin(current.native, selector);
        pluginsCurrent(current.observation);
        return { status: receipt.status, effectiveEnabled: observed.row.enabled, skillsReloaded };
      } catch { throw new RpcError('插件设置已提交，当前状态待确认，请刷新状态核对。',
        { status: 502, code: 'PLUGIN_RESULT_UNCONFIRMED', uncertain: true }); }
    } finally { invalidatePlugins(); }
  }

  async function terminalScope({ threadId, cwd }, creating = false) {
    if (threadId != null) {
      if (typeof threadId !== 'string' || !threadId.trim() || threadId.length > 256) throw error('终端会话标识无效。');
      const thread = creating || connection.connected ? await readThread(threadId, { raw: true }) : cachedThread(threadId);
      if (!thread) throw error('尚未取得该会话的目录，请连接 Codex 后重试。', 503);
      return { threadId, cwd: await directoryPath(thread.cwd) };
    }
    const canonical = await directoryPath(cwd || workspace);
    const knownCwds = new Set([workspace, ...projects.keys(),
      ...[...threads.values(), ...discovered.values(), ...pinnedThreads.values()].map(thread => thread.cwd)]);
    if (!knownCwds.has(canonical)) {
      const aliases = await Promise.all([...knownCwds].filter(path => typeof path === 'string' && isAbsolute(path))
        .map(path => realpath(path).catch(() => null)));
      if (!aliases.includes(canonical)) throw error('请先选择已登记的项目或已有会话目录再打开终端。', 403);
    }
    return { threadId: null, cwd: canonical };
  }

  async function resume(id) {
    ready();
    if (!confirmedArchives.has(id)) await readCurrentThread(id);
    if (cachedThread(id)?.archived) throw error('该会话已归档，请先恢复会话。', 409);
    opened.add(id);
    if (desktop.get(id)) {
      const external = await desktop.read(id);
      if (external) {
        settings.set(id, { ...settings.get(id), ...external.settings });
        return { thread: cachedThread(id), ...settings.get(id) };
      }
    }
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

  async function exclusive(id, action, kind) {
    if (operations.has(id)) throw error('该会话正在提交操作，请等待回执。', 409);
    const threadId = id.startsWith('request:') ? requests.get(id.slice('request:'.length))?.params.threadId : id;
    const operation = { threadId, kind };
    if (threadId && !['model', 'permissions'].includes(kind)) invalidateCompletion(threadId);
    operations.set(id, operation);
    try { return await action(); } finally { if (operations.get(id) === operation) operations.delete(id); }
  }

  async function renameTitle(id, args) {
    return exclusive(id, async () => {
      const previous = await knownThread(id);
      ready();
      const result = await setThreadTitle(connection, id, args);
      const current = cachedThread(id);
      // A newer external title event can arrive before the write receipt.
      if (current.name === previous.name || current.name === result.title) updateMetadata(id, { name: result.title });
      await saveMetadata(id);
      if (pinnedThreads.has(id)) publish('workbench/sidebar', sidebar());
      return result;
    });
  }

  async function archiveThread(id, archived) {
    return exclusive(id, async () => {
      const current = await readThread(id);
      if (archived && (current.status?.type === 'active' ||
          [...requests.values()].some(request => request.params.threadId === id))) {
        throw error('该会话仍在运行或等待处理，请先停止当前任务，再归档。', 409);
      }
      const version = metadataVersion;
      const result = await connection.request(archived ? 'thread/archive' : 'thread/unarchive', { threadId: id }, { mutating: true });
      resumed.delete(id);
      settings.delete(id);
      if (result.thread?.id === id && mainThread(result.thread)) remember(result.thread, { version });
      const thread = updateMetadata(id, { archived });
      await saveMetadata(id);
      if (pinnedThreads.has(id)) publish('workbench/sidebar', sidebar());
      return thread;
    });
  }

  async function pinThread(id, pinned, beforeThreadId) {
    return exclusive(id, async () => {
      await knownThread(id);
      const task = writes.catch(() => {}).then(async () => {
        const pins = new Map(pinned && beforeThreadId !== undefined
          ? pinnedOrder([...pinnedThreads.keys()], id, beforeThreadId).map(key => [key, cachedThread(key)]) : pinnedThreads);
        if (pinned) pins.set(id, cachedThread(id));
        else pins.delete(id);
        try { await writeSidebar(pins); }
        catch (cause) {
          lastStoreError = cause.message;
          throw new RpcError('侧栏偏好保存失败，请重新读取后核对。', { status: 500, uncertain: true });
        }
        pinnedThreads.clear();
        for (const [threadId, metadata] of pins) pinnedThreads.set(threadId, cachedThread(threadId) || metadata);
        lastStoreError = null;
        const thread = updateMetadata(id, { pinned });
        publish('workbench/sidebar', sidebar());
        return thread;
      });
      writes = task;
      return task;
    });
  }

  async function input(text = '', images = [], files = [], cwd, allowEmpty = false, pastedTextIds = [], selectedTexts = []) {
    if (typeof text !== 'string') throw error('消息格式无效。');
    if (!Array.isArray(images)) throw error('图片格式无效。');
    if (images.length > IMAGE_COUNT_LIMIT) throw error('每条消息最多添加 8 张图片。', 413);
    if (!Array.isArray(selectedTexts) || selectedTexts.some(value => !normalizeSelectedText(value))) throw error('选中文字的内容或来源无效。');
    if (selectedTexts.length > 32) throw error('每条消息最多添加 32 处选中文字。', 413);
    const references = await resolveWorkspaceFileReferences(cwd, files);
    const pastedTexts = await resolvePastedTexts(codexHome, pastedTextIds);
    text = serializeFileReferenceMessage(text, references, pastedTexts, selectedTexts);
    if (text.length > 64_000) throw error('消息超过 64,000 字符，请缩短后发送。', 413);
    if (!text.trim() && !images.length && !allowEmpty) throw error('请输入消息、添加图片或引用文件。');
    let total = 0;
    const content = text.trim() ? [{ type: 'text', text, text_elements: [] }] : [];
    for (const url of images) {
      const format = typeof url === 'string' && /^data:(image\/(?:png|jpeg|gif|webp));base64,/.exec(url);
      if (!format) throw error('仅支持 PNG、JPEG、GIF 或 WebP 图片。');
      const encoded = url.slice(format[0].length);
      if (encoded.length > Math.ceil(IMAGE_SIZE_LIMIT / 3) * 4) throw error('单张图片不能超过 5 MiB。', 413);
      const bytes = Buffer.from(encoded, 'base64');
      if (!bytes.length || bytes.toString('base64') !== encoded) throw error('图片的 Base64 编码无效。');
      if (bytes.length > IMAGE_SIZE_LIMIT) throw error('单张图片不能超过 5 MiB。', 413);
      total += bytes.length;
      if (total > IMAGE_TOTAL_LIMIT) throw error('每条消息的图片总大小不能超过 10 MiB。', 413);
      const signature = bytes.subarray(0, 12).toString('hex');
      const valid = {
        'image/png': signature.startsWith('89504e470d0a1a0a'),
        'image/jpeg': signature.startsWith('ffd8ff'),
        'image/gif': signature.startsWith('474946383761') || signature.startsWith('474946383961'),
        'image/webp': signature.startsWith('52494646') && signature.slice(16, 24) === '57454250',
      }[format[1]];
      if (!valid) throw error('图片内容与格式不匹配。');
      content.push({ type: 'image', url });
    }
    return content;
  }

  function actionBody(body, fields) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !fields.includes(key))) {
      throw error('会话操作参数无效。');
    }
    return body;
  }

  function messageId(value, required = false) {
    if (value == null && !required) return;
    if (typeof value !== 'string' || !value.trim() || value.length > 128 || /[\x00-\x1f\x7f]/.test(value)) {
      throw error('消息标识无效。');
    }
    return value;
  }

  function submissionReceipt(action, result, clientUserMessageId, expectedTurnId) {
    const validId = value => typeof value === 'string' && Boolean(value.trim());
    const queued = result?.queuedSubmission;
    const valid = action === 'turns' ? validId(result?.turn?.id)
      : action === 'steer' ? validId(result?.turnId) && result.turnId === expectedTurnId
        : validId(queued?.id) && queued.clientUserMessageId === clientUserMessageId
          && Array.isArray(queued.input) && queued.input.length > 0 && queued.input.every(item => item && typeof item.type === 'string');
    if (!valid) throw new RpcError('发送回执不完整，请先核对发送结果。', { status: 502, code: 'SUBMISSION_UNCONFIRMED', uncertain: true });
    return result;
  }

  async function submissionPage(id, clientUserMessageId, cursor, continuation = false) {
    const socket = connection.socket;
    await readThread(id);
    const sameConnection = () => {
      if (!connection.connected || connection.socket !== socket) throw error('连接已变化，请重新核对发送结果。', 409);
    };
    sameConnection();
    if (continuation) {
      const turnId = continuationReceipts.get(id)?.get(clientUserMessageId);
      return { clientUserMessageId, status: turnId ? 'accepted' : 'unknown',
        ...(turnId ? { match: { kind: 'resume', turnId } } : {}), nextCursor: null };
    }
    let page;
    try {
      page = await connection.request('thread/items/list', { threadId: id, limit: CONTENT_PAGE_LIMIT, sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
    } catch (cause) {
      sameConnection();
      if (cause.code !== -32600 || !cause.message.includes('not materialized yet')) throw cause;
      page = { data: [], nextCursor: null };
    }
    sameConnection();
    if (!Array.isArray(page?.data) || page.nextCursor !== null && (typeof page.nextCursor !== 'string' || !page.nextCursor || page.nextCursor === cursor)) {
      throw error('发送记录读取不完整，请重新核对。', 502);
    }
    const entry = page.data.find(entry => entry?.item?.type === 'userMessage' && entry.item.clientId === clientUserMessageId);
    if (entry) {
      if (typeof entry.turnId !== 'string' || !entry.turnId || typeof entry.item.id !== 'string' || !entry.item.id) throw error('发送记录标识不完整，请重新核对。', 502);
      return { clientUserMessageId, status: 'accepted', match: { turnId: entry.turnId, itemId: entry.item.id }, nextCursor: null };
    }
    return { clientUserMessageId, status: 'unknown', nextCursor: page.nextCursor };
  }

  async function writableThread(id) {
    const thread = await readCurrentThread(id, { forceArchiveCheck: true });
    if (thread.archived) throw error('该会话已归档，请先恢复会话。', 409);
    return thread;
  }

  async function collaborationModes() {
    ready();
    const result = await connection.request('collaborationMode/list', {});
    return { modes: (result.data || []).filter(mode => mode.mode === 'plan' || mode.mode === 'default').map(mode => ({
      name: mode.name, mode: mode.mode, model: mode.model ?? null, reasoningEffort: mode.reasoning_effort ?? null,
    })) };
  }

  async function updateModelSettings(id, body) {
    ready();
    const model = connection.models.find(model => model.id === body.model);
    if (!model) throw error('当前实例未列出该模型。');
    const effort = body.effort === undefined ? model.defaultReasoningEffort ?? model.supportedReasoningEfforts[0]?.reasoningEffort ?? null : body.effort;
    if (effort !== null && !model.supportedReasoningEfforts.some(entry => entry.reasoningEffort === effort)
        || effort === null && model.supportedReasoningEfforts.length) throw error('该模型未列出此推理强度。');
    return exclusive(id, async () => {
      const socket = connection.socket;
      const thread = await writableThread(id);
      submissionConnection(socket);
      await resume(id);
      submissionConnection(socket);
      const previous = settings.get(id);
      const current = { ...threadSettings(thread), ...previous };
      let permission;
      if (body.permissionSelection !== undefined) {
        const selected = await selectedPermission(thread.cwd, body.permissionSelection, { ...current, model: model.id });
        if (effort !== 'ultra' || !['ask', 'guardian'].includes(selected.choice.id) || selected.choice.fullAccess || body.confirmFullAccess) {
          throw error('请选择可用的受限权限继续使用 Ultra。');
        }
        permission = selected.choice;
      } else if (effort === 'ultra' && current.reasoningEffort !== 'ultra' && current.sandboxMode === 'danger-full-access'
        && (!current.permissionProfileId || current.permissionProfileId.startsWith(':')) && !body.confirmFullAccess) {
        const choices = await permissionChoices(thread.cwd, { ...current, model: model.id });
        const fallback = nonFullAccessChoice(choices);
        return { requiresConfirmation: 'ultraFullAccess', settings: current,
          restrictedChoice: fallback ? publicPermissions([fallback])[0] : null };
      }
      submissionConnection(socket);
      const receipt = await connection.request('thread/settings/update', { threadId: id, model: model.id, effort,
        ...permission?.native }, { mutating: true });
      if (!connection.connected || connection.socket !== socket) throw new RpcError('连接已变化，请重新读取模型和权限设置。', { uncertain: true });
      if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) {
        throw new RpcError('模型设置结果待确认，请重新读取会话后核对。', { uncertain: true });
      }
      // Native replies are empty. A settings notification received while the
      // write was in flight is authoritative, including changes from other clients.
      if (permission) await readPermissionWrite(id, socket, previous);
      else if (settings.get(id) === previous) {
        const updated = { ...current, model: model.id, reasoningEffort: effort };
        settings.set(id, updated);
        publish('thread/settings/updated', { threadId: id, settings: updated });
      }
      return { settings: settings.get(id) };
    }, 'model');
  }

  async function permissionChoices(cwd, current = {}) {
    return connection.permissionCatalog(cwd, { model: current.model, current, projectless: !projects.has(cwd) });
  }

  async function selectedPermission(cwd, selection, current) {
    const choices = await permissionChoices(cwd, current);
    const choice = choices.find(choice => choice.id === selection);
    if (!choice) throw error('当前目录未列出该权限配置。');
    if (!choice.allowed) throw error(choice.disabledReason || '该权限配置当前不可用。', 409);
    return { choice, choices };
  }

  async function readPermissionWrite(id, socket, previous) {
    if (settings.get(id) !== previous) return;
    try {
      const result = await connection.request('thread/resume', { threadId: id, excludeTurns: true });
      submissionConnection(socket);
      if (settings.get(id) === previous) {
        const updated = threadSettings(result);
        if (!updated.model || !updated.sandboxMode) throw error('模型和权限设置读取不完整。', 502);
        settings.set(id, updated); publish('thread/settings/updated', { threadId: id, settings: updated });
      }
    } catch (cause) {
      throw new RpcError('设置已提交，重新读取模型和权限失败：' + cause.message, { uncertain: true });
    }
  }

  async function readPermissions(id, refresh = false) {
    ready();
    return exclusive(id, async () => {
      const socket = connection.socket, thread = await writableThread(id);
      submissionConnection(socket);
      if (refresh) {
        const previous = settings.get(id);
        const result = await connection.request('thread/resume', { threadId: id, excludeTurns: true });
        submissionConnection(socket);
        if (settings.get(id) === previous) {
          const updated = threadSettings(result);
          if (!updated.model || !updated.sandboxMode) throw error('模型和权限设置读取不完整，请重试。', 502);
          settings.set(id, updated);
        }
      } else if (!settings.get(id)?.sandboxMode) await resume(id);
      submissionConnection(socket);
      const current = { ...threadSettings(thread), ...settings.get(id) };
      return { settings: current, choices: publicPermissions(await permissionChoices(thread.cwd, current)) };
    }, 'permissions');
  }

  async function updatePermissions(id, body) {
    ready();
    return exclusive(id, async () => {
      const socket = connection.socket, thread = await writableThread(id);
      await resume(id);
      submissionConnection(socket);
      const previous = settings.get(id), current = { ...threadSettings(thread), ...previous };
      const { choice, choices } = await selectedPermission(thread.cwd, body.selection, current);
      submissionConnection(socket);
      if (choice.fullAccess && !body.confirmFullAccess) return { requiresConfirmation: 'fullAccess', settings: current };
      // Native no-op updates may omit the settings notification. Keep a known
      // profile unchanged without requiring a rollout-backed resume afterward.
      const { permissions, approvalPolicy, approvalsReviewer } = choice.native;
      if (permissions && current.permissionProfileId === permissions
        && (approvalPolicy === undefined || isDeepStrictEqual(current.approvalPolicy, approvalPolicy))
        && (approvalsReviewer === undefined || current.approvalsReviewer === approvalsReviewer
          || ['auto_review', 'guardian_subagent'].includes(approvalsReviewer)
            && ['auto_review', 'guardian_subagent'].includes(current.approvalsReviewer))) {
        return { settings: current, choices: publicPermissions(choices) };
      }
      const receipt = await connection.request('thread/settings/update', { threadId: id, ...choice.native }, { mutating: true });
      submissionConnection(socket);
      if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) throw new RpcError('权限设置结果待确认，请重新读取设置后核对。', { uncertain: true });
      // A profile can change more than its identifier. Use the complete native
      // settings receipt when the notification was unavailable.
      await readPermissionWrite(id, socket, previous);
      return { settings: settings.get(id), choices: publicPermissions(choices) };
    }, 'permissions');
  }

  async function turnMode(id, mode, thread) {
    if (mode == null) return;
    if (mode !== 'plan' && mode !== 'default') throw error('对话模式无效。');
    const { modes } = await collaborationModes();
    if (!modes.some(candidate => candidate.mode === mode)) throw error('当前 Codex 实例未提供此对话模式。', 409);
    let current = { ...threadSettings(thread), ...settings.get(id) };
    if (!current.model) {
      const defaults = await connection.session(cachedThread(id).cwd);
      current = { ...defaults, ...current, model: defaults.model };
    }
    return { mode, settings: { model: current.model, reasoning_effort: current.reasoningEffort ?? null, developer_instructions: null } };
  }

  function queuedSubmission(submission) {
    const textItems = submission.input.filter(item => item.type === 'text');
    return { ...submission, text: textItems.map(item => item.text).join('\n'),
      editable: textItems.length <= 1 && textItems.every(item => !item.text_elements?.length) };
  }

  async function queuePage(id, cursor, limit = CONTENT_PAGE_LIMIT) {
    const page = await connection.request('thread/queue/list', { threadId: id, limit: Math.min(limit, CONTENT_PAGE_LIMIT), ...(cursor ? { cursor } : {}) });
    return { data: page.data.map(queuedSubmission), nextCursor: page.nextCursor ?? null };
  }

  async function findQueuedSubmission(id, queuedSubmissionId) {
    let cursor;
    do {
      const page = await queuePage(id, cursor);
      const submission = page.data.find(item => item.id === queuedSubmissionId);
      if (submission) return submission;
      cursor = page.nextCursor;
    } while (cursor);
    throw error('该排队消息已发送或移除，请刷新队列。', 404);
  }

  async function allQueuedSubmissions(id) {
    const items = [], cursors = new Set();
    let cursor;
    do {
      const page = await queuePage(id, cursor);
      items.push(...page.data); cursor = page.nextCursor;
      if (cursor && cursors.has(cursor)) throw error('队列游标没有前进，请重新核对。', 502);
      cursors.add(cursor);
    } while (cursor);
    return items;
  }

  const queueEditKey = (id, editId) => JSON.stringify([id, editId]);
  function commitQueueEdit(record, status) {
    record.status = status; record.revision = (record.revision || 0) + 1;
    clearTimeout(record.timer); record.expiresAt = Date.now() + 1_800_000;
    // An active editor keeps its recovery snapshot even after global Undo expires.
    // Only the inactive Redo snapshot can be released by the action deadline.
    record.timer = setTimeout(() => {
      if (record.status === 'restored') { record.original = null; record.status = 'expired'; }
    }, 1_800_000);
    record.timer.unref?.();
  }
  function queueEditReceipt(record) {
    if (!record) return { status: 'unknown' };
    const { id, status, operation, positionRestored, positionError, revision, expiresAt } = record;
    return { id, status, operation, revision, expiresAt, queuedSubmissionId: record.restoredQueuedId,
      ...(status === 'editing' ? { queuedSubmission: record.original } : {}),
      ...(positionRestored != null ? { positionRestored } : {}), ...(positionError ? { positionError } : {}) };
  }

  async function checkQueueEdit(id, editId) {
    const record = queueEdits.get(queueEditKey(id, editId));
    if (record?.status !== 'unknown' || !['restore', 'submit'].includes(record.operation)) return queueEditReceipt(record);
    const socket = connection.socket, operation = record.operation;
    const clientId = operation === 'restore' ? record.original.clientUserMessageId : record.clientUserMessageId;
    const queued = (await allQueuedSubmissions(id)).find(item => item.clientUserMessageId === clientId);
    submissionConnection(socket);
    if (record.status !== 'unknown' || record.operation !== operation) return queueEditReceipt(record);
    let accepted = queued && (operation === 'submit' || JSON.stringify(queued.input) === JSON.stringify(record.original.input));
    if (!queued) {
      const page = await submissionPage(id, clientId, record.checkCursor);
      submissionConnection(socket);
      if (record.status !== 'unknown' || record.operation !== operation) return queueEditReceipt(record);
      record.checkCursor = page.nextCursor;
      accepted = page.status === 'accepted';
    }
    if (accepted) {
      commitQueueEdit(record, operation === 'restore' ? 'restored' : 'submitted');
      if (operation === 'restore' && queued) {
        record.restoredQueuedId = queued.id;
        record.positionRestored = false;
        record.positionError = '已确认消息已放回队列，请检查队列顺序。';
      }
      if (operation === 'submit' || !queued) record.original = null;
    }
    return queueEditReceipt(record);
  }

  async function restoreQueuePosition(id, record, queuedId, socket) {
    try {
      const items = await allQueuedSubmissions(id);
      submissionConnection(socket);
      const ids = items.map(item => item.id), from = ids.indexOf(queuedId);
      if (from < 0) return; // The native queue may already have dispatched it.
      ids.splice(from, 1);
      const next = ids.indexOf(record.nextMessageId), previous = ids.indexOf(record.previousMessageId);
      const index = next >= 0 ? next : previous >= 0 ? previous + 1 : Math.min(record.index, ids.length);
      ids.splice(index, 0, queuedId);
      if (ids.some((value, index) => value !== items[index].id)) {
        await connection.request('thread/queue/reorder', { threadId: id, queuedSubmissionIds: ids }, { mutating: true });
      }
      record.positionRestored = true;
    } catch (cause) {
      // Enqueue has succeeded. Report an ordering problem without replaying it.
      record.positionRestored = false; record.positionError = '消息已放回队列，顺序未能确认，请检查队列。';
    }
  }

  async function takeQueuedSubmission(id, queuedId, body) {
    const key = queueEditKey(id, body.editId), existing = queueEdits.get(key);
    if (existing) {
      if (existing.queuedId !== queuedId) throw error('编辑标识对应另一条消息，请重新核对。', 409);
      return queueEditReceipt(existing);
    }
    const socket = connection.socket, items = await allQueuedSubmissions(id);
    const index = items.findIndex(item => item.id === queuedId), original = items[index];
    submissionConnection(socket);
    if (!original || original.clientUserMessageId !== body.clientUserMessageId || JSON.stringify(original.input) !== JSON.stringify(body.input)) {
      throw error('待发消息已变化，请刷新队列。', 409);
    }
    if (!original.editable) throw error('此消息含有复合文本上下文，请在 Codex App 中编辑。', 409);
    const record = { id: body.editId, queuedId, original, index, previousMessageId: items[index - 1]?.id,
      nextMessageId: items[index + 1]?.id, status: 'taking', operation: 'take' };
    queueEdits.set(key, record);
    try {
      const result = await connection.request('thread/queue/delete', { threadId: id, queuedSubmissionId: queuedId }, { mutating: true });
      if (result?.deleted === false) throw error('该消息已发送或移除，请刷新队列。', 409);
      if (result?.deleted !== true) throw new RpcError('取回回执不完整，请先核对。', { uncertain: true });
      commitQueueEdit(record, 'editing');
      return queueEditReceipt(record);
    } catch (cause) {
      record.status = cause.uncertain ? 'unknown' : 'rejected';
      if (!cause.uncertain) record.original = null;
      throw cause;
    }
  }

  async function restoreQueuedEdit(id, editId, revision) {
    const record = queueEdits.get(queueEditKey(id, editId));
    if (revision != null && (!record || record.revision !== revision)) return queueEditReceipt(record);
    if (revision != null && record.expiresAt <= Date.now()) return { id: editId, status: 'expired' };
    if (record?.status === 'restored') return queueEditReceipt(record);
    if (record?.status !== 'editing') throw error('取回或提交的结果尚未确认，已保留草稿，请先核对。', 409);
    const socket = connection.socket;
    await writableThread(id); submissionConnection(socket);
    const items = await allQueuedSubmissions(id);
    submissionConnection(socket);
    const existing = items.find(item => item.clientUserMessageId === record.original.clientUserMessageId);
    if (existing && JSON.stringify(existing.input) !== JSON.stringify(record.original.input)) throw error('另一客户端已更新这条消息，请先检查队列。', 409);
    record.operation = 'restore'; record.status = 'restoring';
    try {
      const result = existing ? { queuedSubmission: existing }
        : await enqueueInput(id, record.original.input, record.original.clientUserMessageId, socket);
      record.restoredQueuedId = result.queuedSubmission.id;
      await restoreQueuePosition(id, record, result.queuedSubmission.id, socket);
      commitQueueEdit(record, 'restored');
      return queueEditReceipt(record);
    } catch (cause) {
      record.status = cause.uncertain ? 'unknown' : 'editing';
      throw cause;
    }
  }

  async function redoQueuedEdit(id, editId, revision) {
    const record = queueEdits.get(queueEditKey(id, editId));
    if (!record || record.revision !== revision || record.status !== 'restored') return queueEditReceipt(record);
    if (record.expiresAt <= Date.now()) return { id: editId, status: 'expired' };
    const socket = connection.socket, items = await allQueuedSubmissions(id);
    submissionConnection(socket);
    if (record.status !== 'restored' || record.expiresAt <= Date.now()) return { id: editId, status: 'expired' };
    const index = items.findIndex(item => item.id === record.restoredQueuedId), item = items[index];
    if (!record.original || !item || item.clientUserMessageId !== record.original.clientUserMessageId
      || JSON.stringify(item.input) !== JSON.stringify(record.original.input)) {
      record.status = 'unavailable'; record.original = null; clearTimeout(record.timer);
      return queueEditReceipt(record);
    }
    record.operation = 'redo'; record.status = 'taking';
    record.index = index; record.previousMessageId = items[index - 1]?.id; record.nextMessageId = items[index + 1]?.id;
    delete record.positionError; delete record.positionRestored;
    try {
      const result = await connection.request('thread/queue/delete', { threadId: id, queuedSubmissionId: item.id }, { mutating: true });
      if (result?.deleted === false) {
        record.status = 'unavailable'; record.original = null; clearTimeout(record.timer);
      } else {
        if (result?.deleted !== true) throw new RpcError('取回回执不完整，请先核对。', { uncertain: true });
        commitQueueEdit(record, 'editing');
      }
      return queueEditReceipt(record);
    } catch (cause) { record.status = cause.uncertain ? 'unknown' : 'restored'; throw cause; }
  }

  async function submitQueuedEdit(id, body, submit) {
    if (!body.editId) return submit();
    const record = queueEdits.get(queueEditKey(id, body.editId));
    if (record?.status !== 'editing') throw error('该编辑已提交或结果待确认，请先核对，草稿已保留。', 409);
    const socket = connection.socket;
    record.status = 'submitting'; record.operation = 'submit'; record.clientUserMessageId = body.clientUserMessageId;
    try {
      const result = await submit(queuedDraft(record.original.input).retained, record.original.input);
      record.status = 'submitted';
      if (result.queuedSubmission) await restoreQueuePosition(id, record, result.queuedSubmission.id, socket);
      record.original = null;
      clearTimeout(record.timer);
      return { ...result, ...(record.positionError ? { positionError: record.positionError } : {}) };
    } catch (cause) {
      record.status = cause.uncertain ? 'unknown' : 'editing';
      throw cause;
    }
  }

  function editedInput(content, retained = [], original = []) {
    return [...content.map(item => item.type === 'image'
      ? { ...original.find(source => source.type === 'image' && source.url === item.url), ...item } : item), ...retained];
  }

  const hasRetainedEditInput = (id, editId) => Boolean(editId && queuedDraft(queueEdits.get(queueEditKey(id, editId))?.original?.input).retained.length);

  function queueError(cause) {
    if (cause.code === -32600) {
      if (/active or pending turn/.test(cause.message)) return error('当前回合仍在执行，请等结束后发送排队消息。', 409);
      if (/resume the thread/.test(cause.message)) return error('该会话尚未续接，排队消息仍保存在 Codex 中。', 409);
      if (/queued submission not found/.test(cause.message)) return error('该排队消息已发送或移除，请刷新队列。', 404);
      if (/queue is empty/.test(cause.message)) return error('队列已清空，请刷新会话。', 409);
    }
    return cause;
  }

  function submissionConnection(socket) {
    if (!connection.connected || connection.socket !== socket) throw error('连接已变化，请刷新会话后再发送。', 409);
  }

  async function latestIdleTurn(id, socket) {
    const thread = await writableThread(id);
    submissionConnection(socket);
    if (thread.status?.type === 'active') throw error('任务已经在运行，请刷新会话。', 409);
    const page = await connection.request('thread/turns/list', { threadId: id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' });
    submissionConnection(socket);
    if (!Array.isArray(page?.data)) throw error('最新回合读取不完整，请刷新会话。', 502);
    if (cachedThread(id).archived || cachedThread(id).status?.type === 'active' || isRunning(page.data[0]?.status)) {
      throw error('当前回合已变化，请刷新会话。', 409);
    }
    return page.data[0];
  }

  function editReceipt(entry) {
    return { clientUserMessageId: entry.clientUserMessageId, turnId: entry.turnId, itemId: entry.itemId,
      status: entry.status, historyReverted: Boolean(entry.historyReverted),
      ...(entry.sentTurnId ? { sentTurnId: entry.sentTurnId } : {}), ...(entry.error ? { error: entry.error } : {}) };
  }

  const editUncertain = cause => cause.uncertain || typeof cause.code === 'number' && ![-32600, -32601, -32602].includes(cause.code);

  function pendingMessageEdit(id) {
    return [...(messageEdits.get(id)?.values() || [])].some(entry => !['accepted', 'rejected'].includes(entry.status));
  }

  async function editTarget(id, body, socket) {
    const thread = await writableThread(id);
    submissionConnection(socket);
    if (!['idle', 'notLoaded'].includes(thread.status?.type)) throw error('请等待当前任务结束后再编辑消息。', 409);
    if (thread.historyMode !== 'paginated') throw error('当前会话的历史格式尚不支持编辑，请使用 Codex App。', 409);
    let cursor, prefixTurnId = null, found = false;
    const cursors = new Set();
    do {
      const page = await connection.request('thread/turns/list', { threadId: id, limit: 20, sortDirection: 'desc', itemsView: 'notLoaded', ...(cursor ? { cursor } : {}) });
      submissionConnection(socket);
      if (!Array.isArray(page?.data)) throw error('回合历史读取不完整。', 502);
      for (const turn of page.data) {
        if (found) { prefixTurnId = turn.id; break; }
        if (!['completed', 'interrupted', 'failed'].includes(turn.status)) throw error('请等待当前任务结束后再编辑消息。', 409);
        if (turn.id === body.turnId) found = true;
      }
      if (prefixTurnId) break;
      cursor = page.nextCursor;
      if (cursor && cursors.has(cursor)) throw error('回合历史游标没有前进。', 502);
      cursors.add(cursor);
    } while (cursor);
    if (!found) throw error('原消息已变化，请刷新对话。', 409);
    cursor = undefined; cursors.clear();
    let original = null, seenTarget = false, complete = false;
    do {
      const page = await connection.request('thread/items/list', { threadId: id, limit: CONTENT_PAGE_LIMIT, sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
      submissionConnection(socket);
      if (!Array.isArray(page?.data)) throw error('消息历史读取不完整。', 502);
      for (const entry of page.data) {
        if (entry.turnId !== body.turnId) {
          if (seenTarget) { complete = true; break; }
          if (entry.item?.type === 'userMessage') throw error('已有更新的消息，请刷新对话后再编辑。', 409);
          continue;
        }
        seenTarget = true;
        if (entry.item?.type !== 'contextCompaction') original = entry.item;
      }
      cursor = complete ? null : page.nextCursor;
      if (cursor && cursors.has(cursor)) throw error('消息历史游标没有前进。', 502);
      cursors.add(cursor);
    } while (cursor);
    if (original?.type !== 'userMessage' || original.id !== body.itemId) throw error('只能编辑最近一轮的开头消息，请刷新对话。', 409);
    return { thread, original, prefixTurnId };
  }

  async function sendMessageEdit(id, body) {
    let records = messageEdits.get(id), entry = records?.get(body.clientUserMessageId);
    if (entry) {
      if (entry.turnId !== body.turnId || entry.itemId !== body.itemId || entry.text !== body.text) throw error('编辑标识已用于另一条消息。', 409);
      if (entry.status !== 'retryable') return editReceipt(entry);
    } else if (pendingMessageEdit(id)) throw error('上一条消息编辑仍待确认，请先核对。', 409);
    const socket = connection.socket;
    if (!entry) {
      await editTarget(id, body, socket);
      await resume(id);
      const target = await editTarget(id, body, socket);
      const draft = messageEditInput(target.original.content);
      if (!draft) throw error('这条消息包含原生富文本或特殊上下文，请在 Codex App 中编辑。', 409);
      if (!body.text.trim() && !draft.allowEmpty) throw error('请输入消息正文。');
      entry = { ...body, input: draft.replace(body.text.trim()), prefixTurnId: target.prefixTurnId, status: 'reverting' };
      if (!records) { records = new Map(); messageEdits.set(id, records); }
      records.set(body.clientUserMessageId, entry);
      try {
        submissionConnection(socket);
        if (cachedThread(id).archived || cachedThread(id).status?.type === 'active') throw error('当前任务已变化，请刷新后再编辑。', 409);
        const beforeRevision = historyRevisions.get(id) || 0;
        const result = await connection.request('thread/revert', { threadId: id, beforeTurnId: body.turnId }, { mutating: true });
        if (result?.thread?.id !== id || !Array.isArray(result.thread.turns) || result.thread.turns.length) {
          throw new RpcError('历史回退回执不完整，请核对对话。', { uncertain: true });
        }
        entry.historyReverted = true;
        entry.status = 'retryable';
        if ((historyRevisions.get(id) || 0) === beforeRevision) {
          historyRevisions.set(id, beforeRevision + 1);
          publish('workbench/history-changed', { threadId: id });
        }
      } catch (cause) {
        entry.status = editUncertain(cause) ? 'unknown' : 'rejected';
        entry.error = cause.message;
        if (entry.status === 'rejected') delete entry.input;
        return editReceipt(entry);
      }
    }
    try {
      // Retry is permitted only after an explicit start rejection, with the
      // exact retained input and the same unchanged prefix. Never revert twice.
      const latest = await latestIdleTurn(id, socket);
      if ((latest?.id ?? null) !== entry.prefixTurnId) throw error('回退后出现了新消息，请先核对对话。', 409);
      entry.status = 'sending'; entry.error = '';
      const result = await startTurn(id, entry.input, body, cachedThread(id), { socket, afterInactive: true, edited: true });
      entry.status = 'accepted'; entry.sentTurnId = result.turn.id;
      delete entry.input;
    } catch (cause) {
      entry.status = editUncertain(cause) ? 'unknown' : 'retryable'; entry.error = cause.message;
    }
    return editReceipt(entry);
  }

  async function checkMessageEdit(id, clientUserMessageId, cursor) {
    await readThread(id);
    const entry = messageEdits.get(id)?.get(clientUserMessageId);
    if (entry && entry.status !== 'unknown') return editReceipt(entry);
    const result = await submissionPage(id, clientUserMessageId, cursor);
    if (result.status === 'accepted') {
      if (entry) { entry.status = 'accepted'; entry.sentTurnId = result.match.turnId; delete entry.input; }
      return { ...(entry ? editReceipt(entry) : {}), clientUserMessageId, status: 'accepted', historyReverted: true, sentTurnId: result.match.turnId };
    }
    return { ...(entry ? editReceipt(entry) : {}), clientUserMessageId, status: 'unknown', nextCursor: result.nextCursor };
  }

  async function startTurn(id, content, body, thread, { socket = connection.socket, afterInactive = false, continuationTurnId, edited = false } = {}) {
    if (!edited && pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
    const collaborationMode = await turnMode(id, body.mode, thread);
    await resume(id);
    submissionConnection(socket);
    if (afterInactive && (cachedThread(id).archived || cachedThread(id).status?.type === 'active')) {
      throw error('当前回合已变化，请刷新后再发送。', 409);
    }
    if (collaborationMode) {
      const current = settings.get(id);
      collaborationMode.settings.model = current?.model || collaborationMode.settings.model;
      if (!collaborationMode.settings.model) throw error('尚未读取到当前会话的模型，请刷新后重试。', 409);
      if (Object.hasOwn(current || {}, 'reasoningEffort')) collaborationMode.settings.reasoning_effort = current.reasoningEffort;
    }
    const previousSettings = settings.get(id);
    if (continuationTurnId) {
      const latest = await latestIdleTurn(id, socket);
      if (latest?.id !== continuationTurnId || !canResumeTurn(latest)) throw error('可继续的任务已变化，请刷新会话。', 409);
    }
    const version = metadataVersion;
    const params = { threadId: id, input: content,
      ...(collaborationMode ? { collaborationMode } : {}),
      ...(continuationTurnId ? { turnTrigger: 'resume_interrupted_task' } : {}),
      ...(edited ? { turnTrigger: 'edit_user_message' } : {}),
      ...(resumed.get(id)?.appTools || desktop.get(id) ? {} : {
        additionalContext: hostToolsContext(id, socketPath, join(appRoot, 'scripts/set-thread-title.mjs')),
      }),
      ...(body.clientUserMessageId ? { clientUserMessageId: body.clientUserMessageId } : {}) };
    const result = desktop.get(id) ? await desktop.start(id, params)
      : await connection.request('turn/start', params, { mutating: true });
    submissionReceipt('turns', result);
    if (continuationTurnId) {
      if (!continuationReceipts.has(id)) continuationReceipts.set(id, new Map());
      continuationReceipts.get(id).set(body.clientUserMessageId, result.turn.id);
    }
    try {
      if (collaborationMode && settings.get(id) === previousSettings) {
        settings.set(id, { ...previousSettings, collaborationMode: collaborationMode.mode });
      }
      unindexedThreads.delete(id);
      const previous = cachedThread(id);
      const metadata = updateMetadata(id, { ...(content.length && previous.name === '新对话'
        ? { name: body.text?.trim().replace(/\s+/g, ' ').slice(0, 48) || (body.files?.length ? '文件对话' : '图片对话') } : {}),
        updatedAt: Math.floor(Date.now() / 1000), status: { type: 'active', activeFlags: [] } }, false, version);
      if (threads.has(id)) save().catch(() => {});
      publish('workbench/threads', { threads: [metadata] });
      return { turn: limitedTurn(result.turn) };
    } catch { throw new RpcError('发送回执处理失败，请先核对发送结果。', { uncertain: true }); }
  }

  async function startQueuedTurn(id, queuedSubmissionId, socket = connection.socket) {
    if (pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
    submissionConnection(socket);
    const version = metadataVersion;
    const result = await connection.request('thread/queue/start', { threadId: id,
      ...(queuedSubmissionId ? { queuedSubmissionId } : {}) }, { mutating: true });
    submissionReceipt('turns', result);
    try {
      updateMetadata(id, { updatedAt: Math.floor(Date.now() / 1000), status: { type: 'active', activeFlags: [] } }, true, version);
      if (threads.has(id)) save().catch(() => {});
      return { turn: limitedTurn(result.turn) };
    } catch { throw new RpcError('排队发送回执处理失败，请先核对发送结果。', { uncertain: true }); }
  }

  async function enqueueInput(id, content, clientUserMessageId, socket = connection.socket) {
    if (pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
    messageId(clientUserMessageId, true);
    submissionConnection(socket);
    const result = await connection.request('thread/queue/add', { threadId: id, input: content, clientUserMessageId }, { mutating: true });
    submissionReceipt('queue', result, clientUserMessageId);
    try { return { queuedSubmission: queuedSubmission(result.queuedSubmission) }; }
    catch { throw new RpcError('排队回执处理失败，请先核对发送结果。', { uncertain: true }); }
  }

  async function steerInput(id, content, body, queued) {
    if (pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
    const socket = connection.socket;
    const steer = async expectedTurnId => {
      const result = desktop.get(id) ? await desktop.steer(id, content, body.clientUserMessageId, expectedTurnId, cachedThread(id).cwd)
        : await connection.request('turn/steer', { threadId: id, input: content, expectedTurnId,
          ...(body.clientUserMessageId ? { clientUserMessageId: body.clientUserMessageId } : {}) }, { mutating: true });
      return submissionReceipt('steer', result, body.clientUserMessageId, expectedTurnId);
    };
    try {
      try { return await steer(body.turnId); }
      catch (cause) {
        if (!(cause instanceof RpcError) || cause.uncertain || cause.code !== -32600) throw cause;
        // Codex App's A9t/Dun recover these two native mismatch messages once.
        // A transport failure or an incomplete receipt never permits replay.
        const actual = activeTurnMismatch(cause, body.turnId);
        if (!actual) throw cause;
        submissionConnection(socket);
        if (queued) {
          const current = await findQueuedSubmission(id, queued.id);
          if (JSON.stringify(current.input) !== JSON.stringify(queued.input) || current.clientUserMessageId !== queued.clientUserMessageId) {
            throw error('排队消息已在其他客户端更新，已保留该项。', 409);
          }
          submissionConnection(socket);
        }
        if (cachedThread(id).archived) throw error('会话已归档，请刷新后再发送。', 409);
        const result = await steer(actual);
        return { ...result, redirectedFromTurnId: body.turnId, clientUserMessageId: body.clientUserMessageId };
      }
    } catch (cause) {
      // Only a native, explicit rejection permits another write. Transport
      // failures and incomplete receipts keep the original submission unknown.
      if (!(cause instanceof RpcError) || cause.uncertain || cause.code !== -32600) throw cause;
      const compact = cause.data?.codexErrorInfo?.activeTurnNotSteerable?.turnKind === 'compact';
      if (!compact && cause.message !== 'no active turn to steer') throw cause;
      submissionConnection(socket);
      if (compact && queued) return { deferred: true, reason: 'compact' };
      const thread = await writableThread(id);
      submissionConnection(socket);
      if (compact) return { ...await enqueueInput(id, content, body.clientUserMessageId, socket), submittedAs: 'queue', reason: 'compact' };
      const latest = await connection.request('thread/turns/list', { threadId: id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' });
      submissionConnection(socket);
      if (!['idle', 'notLoaded'].includes(thread.status?.type) || !Array.isArray(latest?.data)
        || latest.data[0] && !['completed', 'interrupted', 'failed'].includes(latest.data[0].status)
        || cachedThread(id).archived || cachedThread(id).status?.type === 'active') {
        throw error('当前回合已变化，请刷新后再发送。', 409);
      }
      if (queued) {
        const current = await findQueuedSubmission(id, queued.id);
        if (JSON.stringify(current.input) !== JSON.stringify(queued.input) || current.clientUserMessageId !== queued.clientUserMessageId) {
          throw error('排队消息已在其他客户端更新，已保留该项。', 409);
        }
        submissionConnection(socket);
        if (cachedThread(id).archived || cachedThread(id).status?.type === 'active') throw error('当前回合已变化，请刷新后再发送。', 409);
        return { ...await startQueuedTurn(id, queued.id, socket), submittedAs: 'turns' };
      }
      return { ...await startTurn(id, content, body, thread, { socket, afterInactive: true }), submittedAs: 'turns' };
    }
  }

  async function registerThread(result, { appToolsAvailable = false } = {}) {
    settings.set(result.thread.id, threadSettings(result));
    const thread = remember(result.thread, { archived: false });
    threads.set(thread.id, thread);
    unindexedThreads.add(thread.id);
    resumed.set(thread.id, { promise: Promise.resolve(result), liveUpdates: true, appTools: appToolsAvailable });
    try { await save(); } catch { throw new RpcError('会话已创建，但登记保存失败，请重新读取会话列表后核对。', { uncertain: true }); }
    publish('workbench/threads', { threads: [...threads.values()].filter(thread => !thread.archived) });
    return { thread: { ...result.thread, ...thread, ...settings.get(thread.id) } };
  }

  async function snapshot(id, cursor, limit = 20, observe = true) {
    const socket = connection.socket;
    const historyRevision = `${historyInstance}:${historyRevisions.get(id) || 0}`;
    const activity = completionActivity.get(id) || 0;
    const { thread, ...receipt } = await readCurrentThread(id, { withReadState: true });
    const goalState = cursor ? {} : await readTaskGoal(connection, id).then(result => ({ ...result, goalReadError: '' }),
      cause => ({ goalReadError: cause.message }));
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
      return { thread: { ...thread, ...cachedThread(id), ...settings.get(id), turns: [] }, turns: [], nextCursor: null,
        ...receipt, ...goalState, eventCursor: connection.eventCursor, ...requestSnapshot(id), liveUpdates, historyRevision };
    }
    if (!cursor && observe && socket === connection.socket && connection.connected && activity === (completionActivity.get(id) || 0) &&
        page.result.data[0]?.status === 'inProgress') observeRunningTurn(id, page.result.data[0].id);
    const turns = await Promise.all([...page.result.data].reverse().map(async turn => {
      const items = await snapshotItems(id, turn.id);
      const external = desktop.get(id)?.turn;
      return { ...turn, ...(external?.id === turn.id ? external : {}), items: items.items.map(snapshotItem), itemsNextCursor: items.nextCursor,
        ...(items.openingItemId ? { openingItemId: items.openingItemId } : {}) };
    }));
    return { thread: { ...thread, ...cachedThread(id), ...settings.get(id), turns: [] }, turns, nextCursor: page.result.nextCursor,
      ...receipt, ...goalState, eventCursor: page.eventCursor, ...requestSnapshot(id), liveUpdates, historyRevision };
  }

  async function listThreads(cwd, cursor, limit = 50, { search = '', archived = false, sort = 'updated_at' } = {}) {
    if (cwd != null && !isAbsolute(cwd)) throw error('历史目录必须是绝对路径。');
    if (typeof search !== 'string' || search.length > 200 || /[\x00-\x1f\x7f]/.test(search)) throw error('搜索词必须是不超过 200 字符的单行文字。');
    search = search.trim();
    if (!['updated_at', 'created_at'].includes(sort)) throw error('排序方式无效。');
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw error('每页数量必须在 1–100 之间。');
    const inScope = thread => (cwd == null || thread.cwd === cwd) && thread.archived === archived;
    const matches = thread => inScope(thread) && (!search || thread.name.includes(search));
    const compare = (a, b) => b[sort === 'created_at' ? 'createdAt' : 'updatedAt'] - a[sort === 'created_at' ? 'createdAt' : 'updatedAt'];
    const local = cursor ? [] : [...threads.values()].filter(matches);
    const offline = () => ({ threads: local.sort(compare), nextCursor: null, readStatesAvailable: false,
      error: '尚未连接运行中的 Codex，暂时只能显示工作台登记的会话。' });
    if (!connection.connected) {
      if (!cursor) return offline();
      ready();
    }
    let reply;
    const version = metadataVersion;
    try {
      reply = await connection.requestWithCursor('thread/list', { limit, sortKey: sort, sortDirection: 'desc',
        modelProviders: [], sourceKinds: interactiveSources, useStateDbOnly: true, archived,
        ...(search ? { searchTerm: search } : {}),
        ...(cwd != null ? { cwd } : {}), ...(cursor ? { cursor } : {}) });
    } catch (cause) {
      if (!connection.connected && !cursor) return offline();
      if (!connection.connected) ready();
      throw cause;
    }
    const page = reply.result;
    // Only fresh empty sessions need the local fallback while Codex indexes them.
    // Older registrations may have been archived by another client while offline.
    const merged = new Map(local.filter(thread => unindexedThreads.has(thread.id))
      .map(thread => cachedThread(thread.id)).filter(matches).map(thread => [thread.id, thread]));
    for (const thread of page.data) {
      if (!mainThread(thread) || (cwd != null && thread.cwd !== cwd)) continue;
      unindexedThreads.delete(thread.id);
      const metadata = remember(thread, { archived, version,
        readState: page.readStates === null ? null : page.readStates?.[thread.id], readStateEventCursor: reply.eventCursor });
      // Codex also searches extracted titles/previews that the public name may omit.
      if (inScope(metadata)) merged.set(thread.id, metadata);
      else merged.delete(thread.id);
    }
    return { threads: [...merged.values()].sort(compare), nextCursor: page.nextCursor,
      readStatesAvailable: page.readStates !== null && typeof page.readStates === 'object' && !Array.isArray(page.readStates) };
  }

  async function itemPage(id, turnId, cursor, limit = CONTENT_PAGE_LIMIT, sortDirection = 'desc') {
    const page = await connection.request('thread/items/list', { threadId: id, turnId,
      limit, sortDirection, ...(cursor ? { cursor } : {}) });
    if (page.nextCursor != null && page.nextCursor === cursor) throw navigationStale();
    if (page.data.some(entry => entry.turnId !== turnId)) throw navigationStale();
    const entries = sortDirection === 'desc' ? [...page.data].reverse() : page.data;
    return { items: entries.map(entry => ({ ...entry, item: limitedItem(entry.item) })), nextCursor: page.nextCursor ?? null };
  }

  async function snapshotItems(id, turnId) {
    const page = await itemPage(id, turnId);
    if (page.nextCursor) {
      const opening = await openingUserMessage(id, turnId);
      if (opening) {
        page.openingItemId = opening.id;
        if (!page.items.some(({ item }) => item.id === opening.id)) page.items.unshift({ turnId, item: opening });
      }
    }
    return page;
  }

  async function agentThread(parentId, id, sourceTurnId) {
    await readCurrentThread(parentId);
    if (id === parentId) throw error('请选择子 Agent。', 404);
    let reply;
    try { reply = await connection.requestWithCursor('thread/read', { threadId: id, includeTurns: false }); }
    catch (cause) {
      if (cause.code === -32600 && /not found|no such|does not exist|unknown thread/i.test(cause.message)) throw error('未找到子 Agent。', 404);
      throw cause;
    }
    let thread = reply.result.thread;
    if (thread?.id !== id) throw error('未找到子 Agent。', 404);
    let ancestor = parentThreadId(thread), related = false;
    const seen = new Set([id]);
    while (ancestor && !seen.has(ancestor)) {
      if (ancestor === parentId) { related = true; break; }
      seen.add(ancestor);
      const result = await connection.request('thread/read', { threadId: ancestor, includeTurns: false });
      ancestor = parentThreadId(result.thread);
    }
    // Native open-target also supports agents reported by a started activity
    // whose thread metadata carries no ancestry. Verify that actual parent item.
    if (!related && !parentThreadId(thread) && sourceTurnId) {
      let cursor;
      do {
        const page = await itemPage(parentId, sourceTurnId, cursor);
        related = page.items.some(({ item }) => item.type === 'subAgentActivity' && item.kind === 'started' && item.agentThreadId === id
          || item.type === 'collabAgentToolCall' && item.tool === 'spawnAgent' && item.senderThreadId === parentId && item.receiverThreadIds?.includes(id));
        if (related) break;
        cursor = page.nextCursor;
      } while (cursor);
    }
    if (!related) throw error('这个 Agent 不属于当前对话。', 404);
    if (thread.status?.type === 'notLoaded') {
      const external = await desktop.read(id);
      if (external) thread = { ...thread, status: external.status, model: external.settings.model || thread.model };
    } else desktop.threads.delete(id);
    const source = thread.source?.subAgent?.thread_spawn;
    return { thread: { id, name: thread.name, cwd: thread.cwd, status: thread.status,
      agentNickname: thread.agentNickname || source?.agent_nickname || null,
      agentRole: thread.agentRole || source?.agent_role || null, model: thread.model,
      parentThreadId: parentThreadId(thread) }, eventCursor: reply.eventCursor };
  }

  async function agentSnapshot(parentId, id, params) {
    const metadata = await agentThread(parentId, id, params.get('sourceTurnId'));
    const view = params.get('view');
    if (!view) return metadata;
    if (view === 'items') {
      const turnId = params.get('turnId');
      if (!turnId) throw error('缺少回合 ID。');
      return { ...await itemPage(id, turnId, params.get('cursor')), eventCursor: connection.eventCursor };
    }
    if (view === 'output') {
      const turnId = params.get('turnId'), itemId = params.get('itemId');
      if (!turnId || !itemId) throw error('缺少工具输出位置。');
      let cursor;
      do {
        const page = await connection.request('thread/items/list', { threadId: id, turnId, limit: CONTENT_PAGE_LIMIT, ...(cursor ? { cursor } : {}) });
        const item = page.data.find(entry => entry.item.id === itemId)?.item;
        if (item) return { text: item.aggregatedOutput || '' };
        cursor = page.nextCursor;
      } while (cursor);
      throw error('未找到该工具输出。', 404);
    }
    if (view !== 'history') throw error('Agent 预览参数无效。');
    previewedAgents.add(id);
    let page;
    try {
      page = await connection.requestWithCursor('thread/turns/list', { threadId: id, limit: 20, sortDirection: 'desc', itemsView: 'summary',
        ...(params.get('cursor') ? { cursor: params.get('cursor') } : {}) });
    } catch (cause) {
      if (cause.code !== -32600 || !cause.message.includes('not materialized yet')) throw cause;
      return { ...metadata, turns: [], nextCursor: null };
    }
    const turns = await Promise.all([...page.result.data].reverse().map(async turn => {
      const items = await snapshotItems(id, turn.id);
      const external = desktop.get(id)?.turn;
      return { ...turn, ...(external?.id === turn.id ? external : {}), items: items.items.map(snapshotItem), itemsNextCursor: items.nextCursor,
        ...(items.openingItemId ? { openingItemId: items.openingItemId } : {}) };
    }));
    return { ...metadata, turns, nextCursor: page.result.nextCursor, eventCursor: page.eventCursor };
  }

  function navigationStale(message = '会话历史位置已变化，请刷新消息导航后重试。') {
    return new RpcError(message, { status: 409, code: 'NAVIGATION_STALE' });
  }

  function navigationQuery(url, index = false) {
    const params = url.searchParams;
    const names = index ? [] : ['view', 'turnId', 'pageBackwardsCursor', 'descendingOffset', 'turnCursor', 'itemId', 'cursor', 'direction'];
    if ([...params.keys()].some(key => !names.includes(key) || params.getAll(key).length !== 1)) throw error('消息导航参数无效。');
    if (index) return {};
    const cursor = key => {
      const value = params.get(key);
      if (value != null && (!value || value.length > 16_000 || /[\x00-\x1f\x7f]/.test(value))) throw error('历史游标无效。');
      return value;
    };
    const result = Object.fromEntries([...params]);
    if (params.has('cursor') || params.has('direction')) {
      if (!cursor('cursor') || !['asc', 'desc'].includes(result.direction) || params.size !== 2) throw error('历史翻页参数无效。');
      return result;
    }
    if (result.view != null && result.view !== 'preview') throw error('消息导航视图无效。');
    messageId(result.turnId, true);
    messageId(result.itemId);
    if (params.has('turnCursor')) {
      cursor('turnCursor');
      if (params.has('pageBackwardsCursor') || params.has('descendingOffset')) throw error('历史定位参数重复。');
    } else {
      cursor('pageBackwardsCursor');
      if (!/^(?:0|[1-9]\d?)$/.test(result.descendingOffset || '')) throw error('历史位置偏移无效。');
      result.descendingOffset = Number(result.descendingOffset);
    }
    return result;
  }

  function navigationCurrent(socket) {
    ready();
    if (connection.socket !== socket) throw navigationStale('Codex 连接已更新，请刷新消息导航后重试。');
  }

  async function navigationTurns(id, cursor, limit, sortDirection) {
    try {
      const page = await connection.request('thread/turns/list', { threadId: id, itemsView: 'notLoaded',
        limit, sortDirection, ...(cursor ? { cursor } : {}) });
      if (page.nextCursor != null && page.nextCursor === cursor) throw navigationStale();
      return page;
    } catch (cause) {
      if ((cause.code === -32600 || cause.code === -32602) && /cursor|turn.*(?:not found|no longer|invalid)/i.test(cause.message)) throw navigationStale();
      throw cause;
    }
  }

  async function navigationIndex(id) {
    ready();
    const socket = connection.socket;
    await readCurrentThread(id);
    const items = [];
    const seen = new Set();
    let cursor = null;
    for (let count = 0; count < 10; count++) {
      let page;
      try { page = await navigationTurns(id, cursor, 100, 'desc'); }
      catch (cause) {
        if (count === 0 && cause.code === -32600 && cause.message.includes('not materialized yet')) {
          navigationCurrent(socket);
          return { items: [], complete: true, nextCursor: null };
        }
        throw cause;
      }
      items.push(...page.data.map((turn, descendingOffset) => ({ turnId: turn.id,
        pageBackwardsCursor: page.backwardsCursor ?? null, descendingOffset })));
      cursor = page.nextCursor ?? null;
      navigationCurrent(socket);
      if (cursor == null) return { items: items.reverse(), complete: true, nextCursor: null };
      if (seen.has(cursor)) throw navigationStale();
      seen.add(cursor);
    }
    return { items: items.reverse(), complete: false, nextCursor: cursor };
  }

  async function navigationAnchor(id, params) {
    let cursor = params.turnCursor ?? params.pageBackwardsCursor ?? null;
    if (params.turnCursor == null && params.descendingOffset > 0) {
      const skipped = await navigationTurns(id, cursor, params.descendingOffset, 'desc');
      cursor = skipped.nextCursor;
      if (cursor == null) throw navigationStale();
    }
    const page = await navigationTurns(id, cursor, 1, 'desc');
    if (page.data[0]?.id !== params.turnId) throw navigationStale();
    const turnCursor = page.backwardsCursor ?? cursor;
    if (turnCursor == null) throw navigationStale();
    return turnCursor;
  }

  async function openingUserMessage(id, turnId) {
    let cursor = null;
    const seen = new Set();
    do {
      const page = await itemPage(id, turnId, cursor, 2, 'asc');
      const first = page.items.find(({ item }) => item.type !== 'contextCompaction')?.item;
      if (first) return first.type === 'userMessage' ? first : null;
      cursor = page.nextCursor;
      if (cursor != null && seen.has(cursor)) throw navigationStale();
      seen.add(cursor);
    } while (cursor != null);
    return null;
  }

  async function navigationPreviewItems(id, turnId) {
    const items = [], seen = new Set();
    let cursor = null;
    for (let count = 0; count < 6; count++) {
      const page = await itemPage(id, turnId, cursor);
      items.unshift(...page.items.map(snapshotItem));
      cursor = page.nextCursor;
      if (cursor == null) break;
      if (seen.has(cursor)) throw navigationStale();
      seen.add(cursor);
    }
    return items;
  }

  function navigationPreview(items) {
    const clip = value => {
      const characters = Array.from(String(value || '').trim());
      return characters.length > 240 ? characters.slice(0, 239).join('') + '…' : characters.join('');
    };
    const previews = [];
    for (const item of items) {
      if (item.type === 'userMessage') {
        const text = (item.content || []).filter(part => part.type === 'text').map(part => part.text).join('\n');
        const files = parseFileReferenceMessage(text);
        const attachments = [...(files?.files || []).map(file => ({ type: 'file', name: file.name })),
          ...(files?.pastedTexts || []).map(file => ({ type: 'file', name: file.preview || '粘贴文本' })),
          ...(files?.selectedTexts || []).map(() => ({ type: 'text', name: '选中文字' })),
          ...(item.content || []).filter(part => part.type === 'image' || part.type === 'localImage')
            .map(() => ({ type: 'image', label: '图片' }))];
        previews.push({ itemId: item.id, prompt: clip(files?.text ?? text),
          response: '', ...(attachments.length ? { attachments } : {}) });
      } else if (item.type === 'agentMessage' && previews.length) previews.at(-1).response = clip(item.text);
    }
    return previews;
  }

  async function navigationWindow(id, params) {
    ready();
    const socket = connection.socket;
    // Replay from before the metadata read: a later receipt could hide events
    // whose items were absent from an older in-flight history response.
    const eventCursor = connection.eventCursor;
    const { thread, ...receipt } = await readCurrentThread(id, { withReadState: true });
    if (params.direction) {
      const page = await navigationTurns(id, params.cursor, 20, params.direction);
      const metadata = params.direction === 'desc' ? [...page.data].reverse() : page.data;
      const turns = await navigationTurnItems(id, metadata);
      navigationCurrent(socket);
      return { turns, nextCursor: page.nextCursor ?? null, direction: params.direction, eventCursor, ...receipt };
    }
    const turnCursor = await navigationAnchor(id, params);
    if (params.view === 'preview') {
      const [items, opening] = await Promise.all([navigationPreviewItems(id, params.turnId), openingUserMessage(id, params.turnId)]);
      if (opening && !items.some(item => item.id === opening.id)) items.unshift(opening);
      navigationCurrent(socket);
      return { turnCursor, previews: navigationPreview(items) };
    }
    const [older, newer] = await Promise.all([navigationTurns(id, turnCursor, 5, 'desc'), navigationTurns(id, turnCursor, 5, 'asc')]);
    if (older.data[0]?.id !== params.turnId || newer.data[0]?.id !== params.turnId) throw navigationStale();
    const turns = await navigationTurnItems(id, [...older.data].reverse().concat(newer.data.slice(1)));
    const targetTurn = turns.find(turn => turn.id === params.turnId);
    const itemId = params.itemId ?? (await openingUserMessage(id, params.turnId))?.id;
    if (!itemId) throw navigationStale('未找到该回合的用户消息，请刷新消息导航后重试。');
    const seen = new Set();
    while (!targetTurn.items.some(item => item.id === itemId) && targetTurn.itemsNextCursor != null) {
      const cursor = targetTurn.itemsNextCursor;
      if (seen.has(cursor)) throw navigationStale();
      seen.add(cursor);
      const page = await itemPage(id, params.turnId, cursor);
      const existing = new Set(targetTurn.items.map(item => item.id));
      targetTurn.items.unshift(...page.items.map(snapshotItem).filter(item => !existing.has(item.id)));
      targetTurn.itemsNextCursor = page.nextCursor;
      targetTurn.itemsView = page.nextCursor == null ? 'full' : 'summary';
    }
    if (!targetTurn.items.some(item => item.id === itemId && item.type === 'userMessage')) throw navigationStale('该用户消息已变化，请刷新消息导航后重试。');
    navigationCurrent(socket);
    return { turns, olderCursor: older.nextCursor ?? null, newerCursor: newer.nextCursor ?? null,
      target: { turnId: params.turnId, itemId }, eventCursor, ...receipt };
  }

  async function navigationTurnItems(id, turns) {
    return Promise.all(turns.map(async turn => {
      const page = await itemPage(id, turn.id);
      return { ...turn, items: page.items.map(snapshotItem), itemsView: page.nextCursor == null ? 'full' : 'summary', itemsNextCursor: page.nextCursor };
    }));
  }

  function validateAnswer(request, result) {
    if (!supportedRequests.has(request.method)) throw error('工作台暂不支持回答这类请求，请在原客户端处理。', 422);
    if (request.method === 'item/permissions/requestApproval') {
      if (!result || Object.keys(result).some(key => !['decision', 'scope'].includes(key))
        || !['accept', 'decline'].includes(result.decision) || result.scope !== undefined && !['turn', 'session'].includes(result.scope)) {
        throw error('请选择允许范围或拒绝。');
      }
      // Grant exactly the permissions displayed from this native request.
      return { permissions: result.decision === 'accept' ? request.params.permissions : {}, scope: result.scope || 'turn' };
    }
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
    callTool: createHostToolHandler({ connection, knownThread, setTitle: renameTitle,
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
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const json = (code, value) => { response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(value)); };
    try {
      const port = server.address()?.port;
      const localHosts = [`127.0.0.1:${port}`, `localhost:${port}`];
      const hosts = [...localHosts, ...(publicUrl ? [publicUrl.host] : [])];
      const origins = [...localHosts.map(host => 'http://' + host), ...(publicUrl ? [publicUrl.origin] : [])];
      if (!hosts.includes(request.headers.host)) throw error('Host 不受支持。', 403);
      const origin = request.headers.origin;
      if (origin && !origins.includes(origin)) throw error('请求来源不受支持。', 403);
      if (request.headers['sec-fetch-site'] === 'cross-site') throw error('请求来源不受支持。', 403);
      const url = new URL(request.url, 'http://' + request.headers.host);
      const path = decodeURIComponent(url.pathname);
      const method = request.method;
      if (path === '/api/status' && method === 'GET') return json(200, status());
      if (path === '/api/apps' && method === 'GET') {
        const params = url.searchParams;
        if ([...params.keys()].some(key => key !== 'forceRefetch') || params.getAll('forceRefetch').length > 1
          || !['0', '1'].includes(params.get('forceRefetch') ?? '0')) throw error('应用刷新参数无效。');
        ready();
        const socket = connection.socket, revision = appsRevision;
        const data = await readApps((method, params) => connection.request(method, params), params.get('forceRefetch') === '1');
        if (!connection.connected || socket !== connection.socket || revision !== appsRevision) {
          throw new RpcError('应用列表已变化，请重试读取。', { status: 409, code: 'APPS_STALE' });
        }
        return json(200, { data });
      }
      if (path === '/api/attachments/pasted-text' && method === 'POST') {
        const body = actionBody(await readJson(request, IMAGE_JSON_LIMIT), ['text']);
        return json(201, await createPastedText(codexHome, body.text));
      }
      const pastedTextMatch = /^\/api\/attachments\/pasted-text\/([^/]+)$/.exec(path);
      if (pastedTextMatch && method === 'GET') return json(200, await readPastedText(codexHome, pastedTextMatch[1]));
      if ((path === '/api/plugins' || path === '/api/plugins/catalog') && method === 'GET') {
        const params = pluginQuery(url, ['cwd']);
        const snapshot = await loadPlugins(params.has('cwd') ? params.getAll('cwd') : undefined);
        return json(200, path === '/api/plugins/catalog'
          ? { ...projectPluginCatalog(snapshot.native), scopeErrors: snapshot.inventory.scopeErrors } : snapshot.inventory);
      }
      if (['/api/plugins/detail', '/api/plugins/icon', '/api/plugins/catalog/detail'].includes(path) && method === 'GET') {
        const icon = path.endsWith('/icon');
        const catalog = path === '/api/plugins/catalog/detail';
        const params = pluginQuery(url, ['cwd', 'id', 'marketplaceName', 'marketplacePath', ...(icon ? ['variant'] : [])]);
        const selector = pluginSelector({ id: params.get('id'), marketplaceName: params.get('marketplaceName'),
          marketplacePath: params.has('marketplacePath') ? params.get('marketplacePath') || null : undefined });
        const variant = params.get('variant') ?? 'logo';
        if (icon && !['logo', 'dark', 'composer'].includes(variant)) throw pluginInput();
        const snapshot = await loadPlugins(params.has('cwd') ? params.getAll('cwd') : undefined);
        const selected = catalog ? selectCatalogPlugin(snapshot.native, selector) : selectInstalledPlugin(snapshot.native, selector);
        if (icon) {
          const result = await readPluginIcon(selected, variant);
          pluginsCurrent(snapshot.observation);
          response.writeHead(200, { 'Content-Type': result.mime }); response.end(result.content); return;
        }
        let result;
        const marketplacePath = selected.row.selector.marketplacePath;
        try { result = await connection.request('plugin/read', { pluginName: selected.plugin.name,
          ...(marketplacePath === null ? { remoteMarketplaceName: selected.marketplace.name } : { marketplacePath }) }); }
        catch (cause) {
          if (catalog) pluginsCurrent(snapshot.observation);
          throw new RpcError('插件详情读取失败，请重试。', { status: cause.status || 502, code: 'PLUGIN_DETAIL_FAILED' });
        }
        pluginsCurrent(snapshot.observation);
        if (catalog) return json(200, projectPluginCatalogDetail(result?.plugin, selected));
        const skillRoots = [...new Set([...snapshot.cwds, ...snapshot.inventory.scopeErrors.map(scope => scope.cwd)])];
        let skills;
        try { skills = await loadSkills(skillRoots, false, { partial: true, socket: snapshot.observation.socket }); }
        catch (cause) {
          pluginsCurrent(snapshot.observation);
          if (cause.code === 'SKILLS_STALE') throw cause;
          skills = { data: skillRoots.map(cwd => ({ cwd, skills: [],
            errors: [{ path: cwd, message: '技能列表读取失败，请刷新后重试。' }] })) };
        }
        pluginsCurrent(snapshot.observation);
        if (skills.observation) skillsCurrent(skills.observation);
        return json(200, projectPluginDetail(result?.plugin, selected, skills.data));
      }
      if (path === '/api/plugins/enabled' && method === 'POST') {
        pluginQuery(url, []);
        const socket = connection.socket;
        const value = await readJson(request);
        let body;
        try { body = actionBody(value, ['cwds', 'selector', 'enabled']); }
        catch { throw pluginInput(); }
        return json(200, await setPluginEnabled(body, socket));
      }
      if (path === '/api/skills' && method === 'GET') {
        const params = skillQuery(url, ['cwd', 'forceReload'], true);
        const forceReload = params.get('forceReload') ?? '0';
        if (!['0', '1'].includes(forceReload)) throw skillInput('技能刷新参数无效。');
        const result = await loadSkills(params.getAll('cwd'), forceReload === '1', { partial: true });
        return json(200, { data: result.data });
      }
      if ((path === '/api/skills/detail' || path === '/api/skills/icon') && method === 'GET') {
        const icon = path.endsWith('/icon');
        const params = skillQuery(url, icon ? ['cwd', 'path', 'size'] : ['cwd', 'path']);
        const skillPath = params.get('path');
        const size = params.get('size') ?? 'small';
        if (!skillPath || skillPath.includes('\0') || icon && !['small', 'large'].includes(size)) throw skillInput();
        const snapshot = await loadSkills([params.get('cwd') ?? workspace]);
        const skill = listedSkill(snapshot, { path: skillPath });
        const content = icon ? await readSkillIcon(skill, size) : await readSkillDocument(skill);
        skillsCurrent(snapshot.observation);
        if (!icon) return json(200, { cwd: snapshot.data[0].cwd, name: skill.name, path: skill.path, markdown: content });
        response.writeHead(200, { 'Content-Type': content.mime });
        response.end(content.content);
        return;
      }
      if (path === '/api/skills/enabled' && method === 'POST') {
        skillQuery(url, []);
        const socket = connection.socket;
        let body;
        const value = await readJson(request);
        try { body = actionBody(value, ['cwd', 'name', 'path', 'enabled']); }
        catch { throw skillInput(); }
        const hasName = Object.hasOwn(body, 'name');
        const hasPath = Object.hasOwn(body, 'path');
        const selector = hasName ? body.name : body.path;
        if (hasName === hasPath || typeof selector !== 'string' || !selector || selector.includes('\0')
          || typeof body.enabled !== 'boolean' || hasName && !body.name.includes(':')) throw skillInput();
        const snapshot = await loadSkills([body.cwd === undefined ? workspace : body.cwd], false, { socket });
        const skill = listedSkill(snapshot, hasName ? { name: body.name } : { path: body.path }, true);
        skillsCurrent(snapshot.observation);
        try {
          const result = await connection.request('skills/config/write', {
            ...(hasName ? { name: skill.name } : { path: skill.path }), enabled: body.enabled,
          }, { mutating: true });
          skillsCurrent(snapshot.observation, true);
          if (typeof result?.effectiveEnabled !== 'boolean') throw new RpcError('技能设置结果待确认，请刷新技能列表核对。',
            { status: 502, code: 'SKILLS_PROTOCOL_INVALID', uncertain: true });
          return json(200, { effectiveEnabled: result.effectiveEnabled });
        } finally { invalidateSkills(); }
      }
      if (path === '/api/session' && method === 'GET') {
        ready();
        const canonical = await directoryPath(url.searchParams.get('cwd') || workspace);
        return json(200, await connection.session(canonical));
      }
      if (path === '/api/permissions' && method === 'GET') {
        ready();
        const canonical = await directoryPath(url.searchParams.get('cwd') || workspace);
        const model = url.searchParams.get('model');
        if (model && !connection.models.some(candidate => candidate.id === model)) throw error('当前实例未列出该模型。');
        const choices = await permissionChoices(canonical, { model }), fallback = nonFullAccessChoice(choices);
        return json(200, { choices: publicPermissions(choices), restrictedChoice: fallback ? publicPermissions([fallback])[0] : null });
      }
      if (path === '/api/collaboration-modes' && method === 'GET') return json(200, await collaborationModes());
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
      if (path === '/api/terminals' && method === 'GET') {
        const scope = await terminalScope({ threadId: url.searchParams.get('threadId'), cwd: url.searchParams.get('cwd') });
        return json(200, { scope, terminals: terminals.list(scope) });
      }
      if (path === '/api/terminals' && method === 'POST') {
        const body = actionBody(await readJson(request), ['threadId', 'cwd', 'cols', 'rows']);
        const size = terminalSize(body);
        ready();
        const scope = await terminalScope(body, true);
        return json(201, { terminal: await terminals.create({ ...scope, ...size }) });
      }
      const terminalMatch = /^\/api\/terminals\/([^/]+)(?:\/(write|resize))?$/.exec(path);
      if (terminalMatch) {
        const [, id, action] = terminalMatch;
        if (!action && method === 'GET') {
          const after = url.searchParams.get('after') ?? '0';
          if (!/^\d+$/.test(after)) throw error('终端输出游标无效。');
          return json(200, terminals.snapshot(id, Number(after)));
        }
        if (!action && method === 'DELETE') return json(200, await terminals.close(id));
        if (!action && method === 'PATCH') {
          terminals.get(id);
          const body = actionBody(await readJson(request), ['threadId']);
          if (typeof body.threadId !== 'string' || !body.threadId.trim()) throw error('请选择关联的会话。');
          ready();
          const scope = await terminalScope(body, true);
          return json(200, { terminal: terminals.bind(id, scope) });
        }
        if (method === 'POST' && action === 'write') {
          const body = actionBody(await readJson(request), ['data']);
          await terminals.write(id, body.data);
          return json(200, {});
        }
        if (method === 'POST' && action === 'resize') {
          const body = actionBody(await readJson(request), ['cols', 'rows']);
          await terminals.resize(id, body);
          return json(200, {});
        }
      }
      if (path === '/api/projects' && method === 'GET') return json(200, { projects: [...projects.values()] });
      if (path.startsWith('/api/workspace/') && method === 'GET') {
        const cwd = url.searchParams.get('cwd') || workspace;
        const filePath = url.searchParams.get('path') || '';
        if (path === '/api/workspace/search') {
          const cancellationToken = randomUUID();
          let pending = false;
          const cancel = () => {
            if (pending && !response.writableEnded) {
              connection.request('fuzzyFileSearch', { query: '', roots: [], cancellationToken }).catch(() => {});
            }
          };
          response.once('close', cancel);
          try {
            const result = await searchWorkspaceFiles(cwd, url.searchParams.get('query') || '', async params => {
              if (response.destroyed) return { files: [] };
              ready();
              pending = true;
              try { return await connection.request('fuzzyFileSearch', { ...params, cancellationToken }); }
              finally { pending = false; }
            });
            if (!response.destroyed) json(200, result);
            return;
          } finally { response.off('close', cancel); }
        }
        if (path === '/api/workspace/tree') return json(200, await listWorkspaceDirectory(cwd, filePath));
        if (path === '/api/workspace/changes') return json(200, await listWorkspaceChanges(cwd));
        if (path === '/api/workspace/diff') {
          const whitespace = url.searchParams.getAll('ignoreWhitespace');
          if (whitespace.length > 1 || (whitespace.length === 1 && !['0', '1'].includes(whitespace[0]))) {
            throw error('空白变更筛选无效。');
          }
          return json(200, await readWorkspaceDiff(cwd, filePath, { ignoreWhitespace: whitespace[0] === '1' }));
        }
        if (path === '/api/workspace/file') {
          const file = await readWorkspaceFile(cwd, filePath);
          if (url.searchParams.get('raw') !== '1') return json(200, file);
          if (file.kind !== 'image') throw error('此文件无法作为图片预览。', 415);
          const [, mime, data] = file.dataUrl.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,(.*)$/s);
          response.writeHead(200, { 'Content-Type': mime }); response.end(Buffer.from(data, 'base64')); return;
        }
      }
      if (path === '/api/projects' && method === 'POST') {
        const body = await readJson(request);
        const canonical = await directoryPath(body?.path);
        const result = await addProject(canonical);
        return json(result.created ? 201 : 200, { project: result.project });
      }
      if (path === '/api/projects/pin' && method === 'POST') {
        const body = await readJson(request);
        if (typeof body?.pinned !== 'boolean') throw error('项目置顶设置无效。');
        if (body.beforePath !== undefined && body.beforePath !== null && (typeof body.beforePath !== 'string' || !isAbsolute(body.beforePath) || body.beforePath === body.path)) throw error('项目置顶位置无效。');
        const canonical = projects.has(body.path) ? body.path : await directoryPath(body.path);
        return json(200, await pinProject(canonical, body.pinned, body.beforePath));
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
      if (path === '/api/sidebar' && method === 'GET') return json(200, await refreshSidebar());
      if (path === '/api/threads' && method === 'GET') {
        const archived = url.searchParams.get('archived');
        if (archived != null && !['0', '1'].includes(archived)) throw error('归档筛选无效。');
        const limit = url.searchParams.get('limit');
        if (limit != null && !/^\d+$/.test(limit)) throw error('每页数量无效。');
        return json(200, await listThreads(url.searchParams.get('cwd'), url.searchParams.get('cursor'), limit == null ? 50 : Number(limit), {
          search: url.searchParams.get('search') || '', archived: archived === '1', sort: url.searchParams.get('sort') || 'updated_at',
        }));
      }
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
        let permissions = {};
        if (body.permissionSelection !== undefined) {
          if (typeof body.permissionSelection !== 'string' || body.confirmFullAccess !== undefined && typeof body.confirmFullAccess !== 'boolean') throw error('权限参数无效。');
          const { choice } = await selectedPermission(canonical, body.permissionSelection, { model: body.model });
          if (choice.fullAccess && body.confirmFullAccess !== true) throw error('请先确认使用完全访问。', 409);
          permissions = permissionStart(choice);
        }
        const result = await connection.request('thread/start', { cwd: canonical,
          config: { ...appTools.config, ...(body.effort != null ? { model_reasoning_effort: body.effort } : {}) },
          ...(body.model ? { model: body.model } : {}), ...permissions }, { mutating: true });
        return json(201, await registerThread(result, { appToolsAvailable: true }));
      }
      const modelMatch = /^\/api\/threads\/([^/]+)\/model$/.exec(path);
      if (modelMatch && method === 'POST') {
        const body = actionBody(await readJson(request), ['model', 'effort', 'confirmFullAccess', 'permissionSelection']);
        if (typeof body.model !== 'string' || !body.model) throw error('请选择模型。');
        if (body.confirmFullAccess !== undefined && typeof body.confirmFullAccess !== 'boolean') throw error('模型确认参数无效。');
        if (body.permissionSelection !== undefined && (typeof body.permissionSelection !== 'string' || !body.permissionSelection)) throw error('权限参数无效。');
        return json(200, await updateModelSettings(modelMatch[1], body));
      }
      const permissionsMatch = /^\/api\/threads\/([^/]+)\/permissions$/.exec(path);
      if (permissionsMatch && method === 'GET') return json(200, await readPermissions(permissionsMatch[1], url.searchParams.get('refresh') === '1'));
      if (permissionsMatch && method === 'POST') {
        const body = actionBody(await readJson(request), ['selection', 'confirmFullAccess']);
        if (typeof body.selection !== 'string' || !body.selection || body.confirmFullAccess !== undefined && typeof body.confirmFullAccess !== 'boolean') throw error('权限参数无效。');
        return json(200, await updatePermissions(permissionsMatch[1], body));
      }
      const readStateMatch = /^\/api\/threads\/([^/]+)\/read-state$/.exec(path);
      if (readStateMatch && method === 'POST') {
        const id = readStateMatch[1];
        const body = actionBody(await readJson(request), ['expectedRevision', 'operation']);
        if (typeof body.expectedRevision !== 'string' || !body.operation || typeof body.operation !== 'object' ||
            Array.isArray(body.operation) || Object.keys(body.operation).some(key => key !== 'type') ||
            !['read', 'unread'].includes(body.operation.type)) throw error('已读操作参数无效。');
        // Scope-check without loading a cold session or taking its execution lock.
        await readThread(id);
        const version = metadataVersion;
        const reply = await connection.requestWithCursor('thread/readState/update', {
          threadId: id, expectedRevision: body.expectedRevision, operation: body.operation,
        }, { mutating: true });
        if (!reply.result?.readState || typeof reply.result.readState.revision !== 'string') {
          throw new RpcError('已读状态更新结果待确认，请重新读取会话后核对。', { uncertain: true });
        }
        const receipt = { readState: reply.result.readState, readStateEventCursor: reply.eventCursor };
        const thread = updateMetadata(id, receipt, true, version);
        return json(200, { ...receipt, thread });
      }
      const metadataMatch = /^\/api\/threads\/([^/]+)\/(name|archive|pin)$/.exec(path);
      if (metadataMatch && method === 'POST') {
        const [, id, action] = metadataMatch;
        const body = await readJson(request);
        const key = { name: 'name', archive: 'archived', pin: 'pinned' }[action];
        if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(field => field !== key && !(action === 'pin' && field === 'beforeThreadId')) ||
            typeof body[key] !== (action === 'name' ? 'string' : 'boolean')) throw error('会话操作参数无效。');
        if (action === 'pin' && body.beforeThreadId !== undefined && body.beforeThreadId !== null
          && (typeof body.beforeThreadId !== 'string' || !body.beforeThreadId.trim() || body.beforeThreadId === id)) throw error('会话置顶位置无效。');
        if (action === 'name') {
          await renameTitle(id, { title: body.name });
          return json(200, { thread: cachedThread(id) });
        }
        return json(200, { thread: action === 'archive' ? await archiveThread(id, body.archived) : await pinThread(id, body.pinned, body.beforeThreadId) });
      }
      const forkMatch = /^\/api\/threads\/([^/]+)\/fork$/.exec(path);
      if (forkMatch && method === 'POST') {
        const id = forkMatch[1];
        const body = actionBody(await readJson(request), ['lastTurnId']);
        if (body.lastTurnId != null) messageId(body.lastTurnId, true);
        const result = await exclusive(id, async () => {
          await writableThread(id);
          const result = await connection.request('thread/fork', { threadId: id, excludeTurns: true, deferGoalContinuation: true,
            ...(body.lastTurnId ? { lastTurnId: body.lastTurnId } : {}) }, { mutating: true });
          // A fork inherits the source configuration. Probe its existing tools;
          // never replace that configuration just to mark it as a workbench thread.
          const registered = await registerThread(result);
          try {
            const status = await connection.request('mcpServerStatus/list', {
              threadId: result.thread.id, serverName: 'codex_app', detail: 'toolsAndAuthOnly',
            });
            const entry = resumed.get(result.thread.id);
            if (entry) entry.appTools = status.data?.some(server => server.name === 'codex_app' && server.tools?.set_thread_title) === true;
          } catch { /* Missing tools use the existing host-tools context fallback. */ }
          return registered;
        });
        return json(201, result);
      }
      const goalMatch = /^\/api\/threads\/([^/]+)\/goal$/.exec(path);
      if (goalMatch) {
        const id = goalMatch[1];
        if (method === 'GET') {
          await readThread(id);
          const result = await readTaskGoal(connection, id);
          return json(200, url.searchParams.get('objective') === '1' ? { ...result, ...describeGoalObjective(await readGoalObjective(result.goal, codexHome), codexHome) } : result);
        }
        if (method === 'POST') {
          const body = actionBody(await readJson(request, IMAGE_JSON_LIMIT), ['action', 'objective', 'status', 'expectedGoal', 'mode', 'images', 'files', 'pastedTexts', 'selectedTexts', 'attachmentId']);
          validateGoalAction(body);
          const result = await exclusive(id, async () => {
            const thread = await writableThread(id);
            const pastedTexts = body.action === 'set' ? await resolvePastedTexts(codexHome, body.pastedTexts) : [];
            const content = body.action === 'set' ? await input(body.objective.trim(), body.images, body.files, thread.cwd, pastedTexts.length > 0, [], body.selectedTexts) : undefined;
            return mutateTaskGoal(connection, id, body, { content, pastedTexts, prepare: async () => {
              await resume(id);
              if (body.mode === 'default') {
                const collaborationMode = await turnMode(id, 'default', cachedThread(id));
                await connection.request('thread/settings/update', { threadId: id, collaborationMode }, { mutating: true });
                settings.set(id, { ...settings.get(id), collaborationMode: 'default' });
              }
            }, codexHome });
          });
          return json(200, result);
        }
      }
      const continuationMatch = /^\/api\/threads\/([^/]+)\/resume$/.exec(path);
      if (continuationMatch && method === 'POST') {
        const id = continuationMatch[1];
        const body = actionBody(await readJson(request), ['turnId', 'clientUserMessageId', 'mode']);
        messageId(body.turnId, true); messageId(body.clientUserMessageId, true);
        if (body.mode != null && !['plan', 'default'].includes(body.mode)) throw error('对话模式无效。');
        const result = await exclusive(id, async () => {
          const socket = connection.socket;
          const latest = await latestIdleTurn(id, socket);
          if (latest?.id !== body.turnId || !canResumeTurn(latest)) throw error('可继续的任务已变化，请刷新会话。', 409);
          return startTurn(id, [], body, cachedThread(id), { socket, continuationTurnId: body.turnId });
        });
        return json(200, { ...result, settings: settings.get(id) || {} });
      }
      const messageEditMatch = /^\/api\/threads\/([^/]+)\/message-edits(?:\/([^/]+)(?:\/(abandon))?)?$/.exec(path);
      if (messageEditMatch) {
        const [, id, clientId, abandon] = messageEditMatch;
        if (clientId) messageId(clientId, true);
        if (clientId && !abandon && method === 'GET') return json(200, await checkMessageEdit(id, clientId, url.searchParams.get('cursor')));
        if (clientId && abandon && method === 'POST') {
          actionBody(await readJson(request), []);
          return json(200, await exclusive(id, async () => {
            const entry = messageEdits.get(id)?.get(clientId);
            if (!entry || entry.status !== 'retryable') throw error('当前编辑结果仍待确认，请先核对。', 409);
            entry.status = 'rejected'; delete entry.input;
            return editReceipt(entry);
          }));
        }
        if (!clientId && method === 'POST') {
          const body = actionBody(await readJson(request), ['turnId', 'itemId', 'text', 'clientUserMessageId']);
          messageId(body.turnId, true); messageId(body.itemId, true); messageId(body.clientUserMessageId, true);
          if (typeof body.text !== 'string' || body.text.length > 64_000) throw error('消息正文必须在 64,000 字符以内。');
          return json(200, await exclusive(id, () => sendMessageEdit(id, body)));
        }
      }
      const queueEditMatch = /^\/api\/threads\/([^/]+)\/queue-edits\/([^/]+)(?:\/(restore|redo))?$/.exec(path);
      if (queueEditMatch) {
        const [, id, editId, action] = queueEditMatch;
        messageId(editId, true);
        if (!action && method === 'GET') {
          await readThread(id);
          return json(200, await checkQueueEdit(id, editId));
        }
        if (action && method === 'POST') {
          const body = actionBody(await readJson(request), ['revision']);
          if ((action === 'redo' || body.revision != null) && (!Number.isSafeInteger(body.revision) || body.revision < 1)) throw error('撤销版本无效，请重新核对。');
          return json(200, await exclusive(id, async () => {
            await writableThread(id);
            return action === 'redo' ? redoQueuedEdit(id, editId, body.revision) : restoreQueuedEdit(id, editId, body.revision);
          }));
        }
      }
      const queueRemovalMatch = /^\/api\/threads\/([^/]+)\/queue-removals\/([^/]+)(?:\/(undo|redo))?$/.exec(path);
      if (queueRemovalMatch) {
        const [, id, actionId, action] = queueRemovalMatch;
        messageId(actionId, true);
        if (!action && method === 'GET') {
          await readThread(id);
          return json(200, await exclusive(id, () => queueRemovals.check(id, actionId)));
        }
        if (action && method === 'POST') {
          const body = actionBody(await readJson(request), ['revision']);
          if (!Number.isSafeInteger(body.revision) || body.revision < 0) throw error('撤销版本无效，请重新核对。');
          return json(200, await exclusive(id, async () => {
            if (pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
            await writableThread(id);
            return queueRemovals.transition(id, actionId, action, body.revision);
          }));
        }
      }
      const queueMatch = /^\/api\/threads\/([^/]+)\/queue(?:\/([^/]+)(?:\/(steer|edit|remove))?)?$/.exec(path);
      if (queueMatch) {
        const [, id, queueId, queueAction] = queueMatch;
        if (!queueId && method === 'GET') {
          await readCurrentThread(id);
          const limit = url.searchParams.get('limit');
          if (limit != null && (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100)) throw error('每页数量必须在 1–100 之间。');
          return json(200, await queuePage(id, url.searchParams.get('cursor'), limit == null ? CONTENT_PAGE_LIMIT : Number(limit)));
        }
        const operation = !queueId && method === 'POST' ? 'add' : queueId === 'reorder' && method === 'POST' ? 'reorder'
          : queueId === 'start' && method === 'POST' ? 'start' : queueId === 'resume' && method === 'POST' ? 'resume'
            : queueAction === 'steer' && method === 'POST' ? 'steer' : queueAction === 'edit' && method === 'POST' ? 'edit'
              : queueAction === 'remove' && method === 'POST' ? 'remove'
          : queueId && !queueAction && method === 'PATCH' ? 'update' : queueId && !queueAction && method === 'DELETE' ? 'delete' : null;
        if (operation) {
          const body = operation === 'delete' ? {} : await readJson(request, ['add', 'resume', 'edit', 'remove'].includes(operation) ? IMAGE_JSON_LIMIT : JSON_LIMIT);
          const fields = { add: ['text', 'images', 'files', 'pastedTexts', 'selectedTexts', 'clientUserMessageId', 'editId'], update: ['text'], delete: [],
            edit: ['editId', 'clientUserMessageId', 'input'], remove: ['actionId', 'clientUserMessageId', 'input'],
            reorder: ['queuedSubmissionIds'], start: ['queuedSubmissionId'], resume: ['queuedSubmissionId', 'clientUserMessageId', 'input'], steer: ['turnId'] };
          actionBody(body, fields[operation]);
          let content;
          if (operation === 'update') content = await input(body.text);
          if (operation === 'add') messageId(body.clientUserMessageId, true);
          if (body.editId != null) messageId(body.editId, true);
          if (operation === 'edit') {
            messageId(body.editId, true); messageId(body.clientUserMessageId, true);
            if (!Array.isArray(body.input) || !body.input.length) throw error('缺少原排队消息，请刷新队列。');
          }
          if (operation === 'remove') {
            messageId(body.actionId, true); messageId(body.clientUserMessageId, true);
            if (!Array.isArray(body.input) || !body.input.length) throw error('缺少原排队消息，请刷新队列。');
          }
          if (operation === 'start' && body.queuedSubmissionId != null) messageId(body.queuedSubmissionId, true);
          if (operation === 'resume') {
            messageId(body.queuedSubmissionId, true); messageId(body.clientUserMessageId, true);
            if (!Array.isArray(body.input) || !body.input.length) throw error('缺少原排队消息，请刷新队列。');
          }
          if (operation === 'steer') messageId(body.turnId, true);
          if (operation === 'reorder' && (!Array.isArray(body.queuedSubmissionIds) || body.queuedSubmissionIds.length > 100 ||
              body.queuedSubmissionIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 128) ||
              new Set(body.queuedSubmissionIds).size !== body.queuedSubmissionIds.length)) throw error('排队顺序无效，请刷新后重试。');
          const result = await exclusive(id, async () => {
            if (pendingMessageEdit(id)) throw error('消息编辑仍待确认，请先核对。', 409);
            const thread = await writableThread(id);
            try {
              if (operation === 'add') {
                content = await input(body.text, body.images, body.files, thread.cwd, hasRetainedEditInput(id, body.editId), body.pastedTexts, body.selectedTexts);
                return await submitQueuedEdit(id, body, (retained, original) => enqueueInput(id, editedInput(content, retained, original), body.clientUserMessageId));
              }
              if (operation === 'edit') return await takeQueuedSubmission(id, queueId, body);
              if (operation === 'remove') return await queueRemovals.take(id, queueId, body);
              if (operation === 'resume') {
                const socket = connection.socket;
                await latestIdleTurn(id, socket);
                const first = (await queuePage(id)).data[0];
                if (first?.id !== body.queuedSubmissionId || first.clientUserMessageId !== body.clientUserMessageId
                  || JSON.stringify(first.input) !== JSON.stringify(body.input)) throw error('队列首项已变化，请刷新队列。', 409);
                await resume(id);
                await latestIdleTurn(id, socket);
                const current = (await queuePage(id)).data[0];
                submissionConnection(socket);
                if (JSON.stringify(current) !== JSON.stringify(first)) throw error('排队消息已在其他客户端更新，已保留队列。', 409);
                if (cachedThread(id).archived || cachedThread(id).status?.type === 'active') throw error('当前回合已变化，请刷新会话。', 409);
                return await startQueuedTurn(id, first.id, socket);
              }
              if (operation === 'update') {
                const previous = await findQueuedSubmission(id, queueId);
                if (!previous.editable) throw error('此排队消息含有复合文本上下文，请在 Codex App 中编辑。', 409);
                const nextInput = previous.input.some(item => item.type === 'text')
                  ? previous.input.map(item => item.type === 'text' ? content[0] : item) : [...content, ...previous.input];
                const result = await connection.request('thread/queue/update', { threadId: id, queuedSubmissionId: queueId,
                  input: nextInput }, { mutating: true });
                return { queuedSubmission: queuedSubmission(result.queuedSubmission) };
              }
              if (operation === 'steer') {
                const previous = await findQueuedSubmission(id, queueId);
                const result = await steerInput(id, previous.input, { turnId: body.turnId, clientUserMessageId: previous.clientUserMessageId }, previous);
                if (result.turn || result.deferred) return result;
                try {
                  let current;
                  try { current = await findQueuedSubmission(id, queueId); }
                  catch (cause) { if (cause.status !== 404) throw cause; }
                  if (current && (JSON.stringify(current.input) !== JSON.stringify(previous.input) ||
                      current.clientUserMessageId !== previous.clientUserMessageId)) throw error('排队消息已在其他客户端更新，已保留该项。', 409);
                  if (current) {
                    const removed = await connection.request('thread/queue/delete', { threadId: id, queuedSubmissionId: queueId }, { mutating: true });
                    if (!removed.deleted) throw error('排队项移除回执与当前列表不一致，请核对。', 409);
                  }
                } catch (cause) {
                  throw Object.assign(new RpcError('补充已发送，排队项状态待确认，请刷新后核对，避免重复发送。' + cause.message,
                    { status: 409, uncertain: true }), { delivered: true });
                }
                return { ...result, delivered: true, deleted: true };
              }
              if (operation === 'start') return await startQueuedTurn(id, body.queuedSubmissionId);
              return await connection.request('thread/queue/' + operation, { threadId: id, ...(operation === 'reorder'
                ? { queuedSubmissionIds: body.queuedSubmissionIds } : { queuedSubmissionId: queueId }) }, { mutating: true });
            } catch (cause) { throw queueError(cause); }
          });
          return json(200, result);
        }
      }
      const agent = /^\/api\/threads\/([^/]+)\/agents\/([^/]+)$/.exec(path);
      if (agent && method === 'GET') return json(200, await agentSnapshot(agent[1], agent[2], url.searchParams));
      const navigation = /^\/api\/threads\/([^/]+)\/(navigation|navigation-window)$/.exec(path);
      if (navigation && method === 'GET') {
        const [, id, action] = navigation;
        const params = navigationQuery(url, action === 'navigation');
        return json(200, action === 'navigation' ? await navigationIndex(id) : await navigationWindow(id, params));
      }
      const submission = /^\/api\/threads\/([^/]+)\/submission$/.exec(path);
      if (submission && method === 'GET') {
        const params = url.searchParams;
        if ([...params.keys()].some(key => !['clientUserMessageId', 'cursor', 'kind'].includes(key) || params.getAll(key).length !== 1)
          || params.has('kind') && (params.get('kind') !== 'resume' || params.has('cursor'))) throw error('发送核对参数无效。');
        const clientUserMessageId = messageId(params.get('clientUserMessageId'), true);
        const cursor = params.get('cursor');
        if (params.has('cursor') && (!cursor || cursor.length > 8192 || /[\x00-\x1f\x7f]/.test(cursor))) throw error('发送记录游标无效。');
        return json(200, await submissionPage(submission[1], clientUserMessageId, cursor, params.get('kind') === 'resume'));
      }
      const match = /^\/api\/threads\/([^/]+)(?:\/(turns|steer|interrupt|stop|items|items\/([^/]+)\/output))?$/.exec(path);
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
            const page = await connection.request('thread/items/list', { threadId: id, turnId, limit: CONTENT_PAGE_LIMIT, ...(cursor ? { cursor } : {}) });
            const item = page.data.find(entry => entry.item.id === itemId)?.item;
            if (item) return json(200, { text: item.aggregatedOutput || '' });
            cursor = page.nextCursor;
          } while (cursor);
          throw error('未找到该工具输出。', 404);
        }
        if (method === 'POST' && ['turns', 'steer', 'interrupt', 'stop'].includes(action)) {
          const body = actionBody(await readJson(request, ['interrupt', 'stop'].includes(action) ? JSON_LIMIT : IMAGE_JSON_LIMIT),
            action === 'turns' ? ['text', 'images', 'files', 'pastedTexts', 'selectedTexts', 'clientUserMessageId', 'mode', 'editId']
              : action === 'steer' ? ['text', 'images', 'files', 'pastedTexts', 'selectedTexts', 'clientUserMessageId', 'turnId'] : ['turnId']);
          messageId(body.clientUserMessageId);
          if (body.editId != null) { messageId(body.editId, true); messageId(body.clientUserMessageId, true); }
          if (body.mode != null && body.mode !== 'plan' && body.mode !== 'default') throw error('对话模式无效。');
          if (action !== 'turns') messageId(body.turnId, action !== 'stop');
          const result = await exclusive(id, async () => {
            const thread = await writableThread(id);
            const content = ['interrupt', 'stop'].includes(action) ? null : await input(body.text, body.images, body.files, thread.cwd, hasRetainedEditInput(id, body.editId), body.pastedTexts, body.selectedTexts);
            if (action === 'turns') return submitQueuedEdit(id, body, (retained, original) => startTurn(id, editedInput(content, retained, original), body, thread));
            await resume(id);
            if (action === 'steer') return steerInput(id, content, body);
            if (desktop.get(id) && action === 'stop') return desktop.stop(id);
            if (desktop.get(id) && action === 'interrupt') return desktop.interrupt(id, body.turnId);
            if (action === 'stop') {
              const socket = connection.socket;
              try { return await stopTask(connection, id, body.turnId); }
              finally { cleanStoppedDescendants(id, socket); }
            }
            return interruptTaskTurn(connection, id, body.turnId);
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
          // An external resolution or disconnect may arrive before the send callback.
          if (requests.get(requestId) === pending) {
            requests.delete(requestId);
            completionRequests.delete(pending.upstreamId);
            requestsRevision++;
            publish('serverRequest/resolved', { threadId: pending.params.threadId, requestId }, connection.eventCursor, requestsRevision);
            publish('workbench/status', status());
          }
        });
        return json(200, {});
      }
      if (path.startsWith('/api/')) throw error('没有这个接口。', 404);
      if (method !== 'GET' && method !== 'HEAD') throw error('该操作不受支持。', 405);
      const vendors = { '/vendor/marked.js': join(appRoot, 'node_modules/marked/lib/marked.esm.js'),
        '/vendor/purify.js': join(appRoot, 'node_modules/dompurify/dist/purify.es.mjs'),
        '/vendor/xterm.mjs': join(appRoot, 'node_modules/@xterm/xterm/lib/xterm.mjs'),
        '/vendor/xterm.css': join(appRoot, 'node_modules/@xterm/xterm/css/xterm.css'),
        '/vendor/addon-fit.mjs': join(appRoot, 'node_modules/@xterm/addon-fit/lib/addon-fit.mjs') };
      const target = vendors[path] || resolve(PUBLIC, '.' + (path === '/' ? '/index.html' : path));
      if (!vendors[path] && !target.startsWith(PUBLIC + sep)) throw error('未找到该文件。', 404);
      const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml',
        '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
      const ext = target.slice(target.lastIndexOf('.'));
      if (!types[ext]) throw error('未找到该文件。', 404);
      const content = await readFile(target).catch(() => { throw error('未找到该文件。', 404); });
      response.writeHead(200, { 'Content-Type': types[ext] + (ext === '.png' ? '' : '; charset=utf-8') });
      response.end(method === 'HEAD' ? undefined : content);
    } catch (cause) {
      if (response.headersSent) { response.end(); return; }
      const code = cause.status || 500;
      json(code, { error: { message: cause.message || '请求失败。', code: cause.code, uncertain: Boolean(cause.uncertain),
        ...(cause.terminalId ? { terminalId: cause.terminalId } : {}),
        ...(cause.delivered === true ? { delivered: true } : {}) } });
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
      queueRemovals.dispose();
      for (const record of queueEdits.values()) clearTimeout(record.timer);
      queueEdits.clear();
      terminals.dispose();
      connection.close();
      desktop.close();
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
