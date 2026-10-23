import { marked } from '/vendor/marked.js';
import DOMPurify from '/vendor/purify.js';
import { createThreadState, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, applyEvent, eventThreadId, activeTurn, isRunning, itemText, itemOutput, outputTruncated, visibleTurnIds, groupThreads, mergeThreadMetadata, OUTPUT_LIMIT } from './state.mjs';

const $ = id => document.getElementById(id);
const MAX_TURNS = 24;
const PAGE_SIZE = 20;
const MAX_ITEMS = 60;
const ITEM_PAGE_STEP = 40;
let status = { connected: false, workspace: '', models: [] };
let streamConnected = false;
let threads = [];
let projects = [];
let projectsVersion = 0;
let state = null;
let selectedId = null;
let selectedProject = '';
let selectionVersion = 0;
let viewStart = 0;
let latestWindow = true;
let pinned = true;
let loading = false;
let pageBusy = false;
let busy = false;
let composing = false;
let loadController;
let bufferedEvents = [];
let renderTimer = null;
let frame = null;
let listTimer = null;
let historyTimer = null;
let backgroundReading = false;
let resyncPending = false;
let defaultModel = '';
let defaultCwd = '';
let directoryPath = '';
let directoryParent = null;
let directoryController;
let directoryLoading = false;
let addingProject = false;
const turnNodes = new Map();
const requestNodes = new Map();
const drafts = new Map();
const threadLists = new Map();

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function storageGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function storageSet(key, value) { try { value ? sessionStorage.setItem(key, value) : sessionStorage.removeItem(key); } catch {} }
function draftId(id = selectedId, project = selectedProject) { return id || `project:${project || defaultCwd}`; }
function draftKey(id = selectedId, project = selectedProject) { return `agents:draft:${draftId(id, project)}`; }
function saveDraft() {
  if (!selectedId && !selectedProject) return;
  drafts.set(draftId(), $('prompt').value);
  storageSet(draftKey(), $('prompt').value);
}
function restoreDraft() {
  $('prompt').value = drafts.get(draftId()) ?? storageGet(draftKey()) ?? '';
  resizePrompt();
}
function baseName(path = '') { return path.replace(/\/$/, '').split('/').pop() || path; }
function showNotice(message) { $('notice-text').textContent = message; $('notice').hidden = !message; }

async function api(path, { body, signal } = {}) {
  const write = body !== undefined;
  const timeout = AbortSignal.timeout(60_000);
  try {
    const response = await fetch(path, {
      method: write ? 'POST' : 'GET',
      headers: write ? { 'Content-Type': 'application/json' } : {},
      body: write ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error?.message || `请求失败（${response.status}）`);
      Object.assign(error, result.error);
      error.status = response.status;
      error.fromServer = true;
      throw error;
    }
    return result;
  } catch (error) {
    if (write && error.uncertain === undefined && !error.fromServer) error.uncertain = true;
    throw error;
  }
}

function markdown(element, text) {
  element.innerHTML = DOMPurify.sanitize(marked.parse(text, { gfm: true, breaks: false }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'video', 'audio', 'iframe', 'img'],
    FORBID_ATTR: ['style'],
  });
  for (const link of element.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
}

function renderThreads() {
  const fragment = document.createDocumentFragment();
  const groups = groupThreads(threads, projects, defaultCwd);
  const globalList = threadLists.get('');
  if (!groups.some(group => !group.path) && (globalList?.loading || globalList?.nextCursor || globalList?.error)) groups.push({ path: null, name: '其他对话', threads: [] });
  for (const group of groups) {
    const section = node('section', 'project-group');
    const header = node('div', 'project-header');
    if (group.path) {
      const button = node('button', `project-entry${!selectedId && selectedProject === group.path ? ' selected' : ''}`);
      button.type = 'button';
      button.dataset.projectPath = group.path;
      button.title = group.path;
      button.append(node('span', 'folder-icon', group.isDefault ? '⌂' : '▱'), node('strong', '', group.name));
      if (!selectedId && selectedProject === group.path) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => selectProject(group.path));
      const create = node('button', 'icon-button project-new', '+');
      create.type = 'button';
      create.title = `在${group.name}中新建对话`;
      create.setAttribute('aria-label', create.title);
      create.addEventListener('click', () => selectProject(group.path));
      header.append(button, create);
    } else header.append(node('span', 'other-heading', group.name));
    section.append(header);
    for (const thread of group.threads) {
      const button = node('button', `thread-entry${thread.id === selectedId ? ' selected' : ''}`);
      button.type = 'button';
      button.dataset.threadId = thread.id;
      if (thread.id === selectedId) button.setAttribute('aria-current', 'page');
      button.title = `${thread.name || '新对话'}\n${thread.cwd || ''}`;
      button.append(node('strong', '', thread.name || '新对话'));
      if (!group.path) button.append(node('small', '', baseName(thread.cwd)));
      button.addEventListener('click', () => selectThread(thread.id));
      section.append(button);
    }
    const list = threadLists.get(group.path || '');
    if (list?.loading) section.append(node('p', 'thread-list-state', '正在读取历史…'));
    else if (list?.error) section.append(node('p', 'thread-list-state thread-list-error', `历史暂不可用：${list.error}`));
    else if (!group.threads.length && group.path === selectedProject) section.append(node('p', 'project-empty', '发送消息，开始第一段对话。'));
    if (list?.nextCursor || list?.error) {
      const more = node('button', 'text-button thread-list-more', list.error ? '重试读取历史' : '加载更早对话');
      more.type = 'button';
      more.disabled = list.loading;
      more.addEventListener('click', () => loadThreadList(group.path || '', { more: Boolean(list.nextCursor) }));
      section.append(more);
    }
    fragment.append(section);
  }
  $('thread-list').replaceChildren(fragment);
}

async function refreshProjects() {
  const version = ++projectsVersion;
  try {
    const result = await api('/api/projects');
    if (version !== projectsVersion) return;
    projects = result.projects || [];
    renderThreads();
    ensureThreadLists();
  } catch (error) { if (version === projectsVersion) showNotice(`项目列表读取失败：${error.message}`); }
}

function threadScopes() { return [...new Set(['', ...(defaultCwd ? [defaultCwd] : []), ...projects.map(project => project.path)])]; }

function rebuildThreads() {
  threads = mergeThreadMetadata(...[...threadLists.values()].map(list => list.threads), state?.thread ? [state.thread] : []);
  renderThreads();
}

async function loadThreadList(cwd = '', { more = false } = {}) {
  if (!threadScopes().includes(cwd)) return;
  let list = threadLists.get(cwd);
  if (!list) { list = { threads: [], nextCursor: null, loaded: false, loading: false, error: '', version: 0 }; threadLists.set(cwd, list); }
  if (more && (list.loading || !list.nextCursor)) return;
  const cursor = more ? list.nextCursor : null;
  const version = ++list.version;
  list.loading = true;
  list.error = '';
  renderThreads();
  try {
    const query = new URLSearchParams({ ...(cwd ? { cwd } : {}), ...(cursor ? { cursor } : {}) });
    const result = await api(`/api/threads${query.size ? `?${query}` : ''}`);
    if (threadLists.get(cwd) !== list || list.version !== version) return;
    list.threads = mergeThreadMetadata(list.threads, result.threads || []);
    list.error = typeof result.error === 'string' ? result.error : result.error?.message || '';
    if (!list.error) {
      if (more || !list.loaded) list.nextCursor = result.nextCursor || null;
      list.loaded = true;
    }
    rebuildThreads();
  } catch (error) {
    if (threadLists.get(cwd) !== list || list.version !== version) return;
    list.error = error.message;
  } finally {
    if (threadLists.get(cwd) === list && list.version === version) { list.loading = false; renderThreads(); }
  }
}

function ensureThreadLists() {
  const scopes = threadScopes();
  for (const cwd of threadLists.keys()) if (!scopes.includes(cwd)) threadLists.delete(cwd);
  return Promise.allSettled(scopes.filter(cwd => !threadLists.has(cwd)).map(cwd => loadThreadList(cwd)));
}

async function refreshThreads() {
  await Promise.allSettled(threadScopes().map(cwd => loadThreadList(cwd)));
}

function queueListRefresh() {
  for (const list of threadLists.values()) { list.version++; list.loading = true; }
  renderThreads();
  if (!listTimer) listTimer = setTimeout(() => { listTimer = null; refreshThreads(); }, 450);
}

function updateStatus(next) {
  status = { ...status, ...next };
  if (!defaultCwd) defaultCwd = status.workspace || '';
  ensureThreadLists();
  if (!defaultModel) defaultModel = status.models?.find(model => model.isDefault)?.id || status.models?.[0]?.id || '';
  $('connection-dot').classList.toggle('online', Boolean(status.connected && streamConnected));
  $('connection-label').textContent = status.connected && streamConnected ? 'Codex 已连接' : status.connected ? '事件连接中' : 'Codex 未连接';
  $('connection-error').hidden = !status.error;
  $('connection-error').textContent = typeof status.error === 'string' ? status.error : status.error?.message || '';
  renderThreads();
  updateControls();
}

async function refreshStatus() {
  try { updateStatus(await api('/api/status')); }
  catch (error) { updateStatus({ connected: false, error: error.message }); }
}

function updateControls() {
  const active = state && activeTurn(state);
  const ready = status.connected && streamConnected && !loading && !busy;
  $('send').disabled = !ready || !$('prompt').value.trim();
  $('send').classList.toggle('steer', Boolean(active));
  $('send').setAttribute('aria-label', active ? '补充当前任务要求' : '发送消息');
  $('send-icon').textContent = active ? '↳' : '↑';
  $('stop').hidden = !active;
  $('stop').disabled = !ready;
  $('composer-hint').textContent = active ? '运行中，可补充要求 · Enter 发送' : 'Enter 发送，Shift + Enter 换行';
  $('send-status').textContent = busy ? '正在提交…' : loading ? '正在同步…' : '';
  $('new-thread').disabled = busy;
  $('context').disabled = busy || Boolean(selectedId);
  $('create-thread').disabled = busy;
  const title = state?.thread?.name || threads.find(thread => thread.id === selectedId)?.name || (selectedId ? '新对话' : '新对话');
  $('thread-title').textContent = title;
  document.title = `${title} · AGENTS`;
  const cwd = state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd;
  $('thread-cwd').textContent = cwd || '';
  $('context-name').textContent = baseName(cwd) || '工作目录';
  $('context').title = selectedId ? `工作目录：${cwd}` : '设置这段新对话的模型';
  $('welcome-project').textContent = cwd ? `在 ${cwd} 中开始一段对话` : '描述目标，把执行交给 Codex。';
  const model = state?.thread?.model || defaultModel;
  $('model-name').textContent = status.models?.find(candidate => candidate.id === model)?.displayName || model || '';
  $('model-name').hidden = !model;
  const waiting = state?.thread?.status?.activeFlags?.some(flag => flag === 'waitingOnApproval' || flag === 'waitingOnUserInput');
  $('turn-state').textContent = loading ? '同步中' : state?.requests.size || waiting ? '等待你处理' : active ? '正在执行' : '';
  $('turn-state').classList.toggle('running', Boolean(active && !state?.requests.size));
  for (const requestNode of requestNodes.values()) {
    for (const button of requestNode.querySelectorAll('button')) button.disabled = !ready || requestNode.dataset.busy === 'true';
  }
  syncHistoryRefresh();
}

function captureAnchor() {
  const top = $('conversation-scroll').getBoundingClientRect().top;
  for (const element of $('conversation').querySelectorAll('[data-item-id]')) {
    const rect = element.getBoundingClientRect();
    if (rect.bottom > top) return { id: element.closest('[data-turn-id]').dataset.turnId, itemId: element.dataset.itemId, offset: rect.top - top };
  }
  for (const element of $('conversation').children) {
    const rect = element.getBoundingClientRect();
    if (rect.bottom > top) return { id: element.dataset.turnId, offset: rect.top - top };
  }
  return null;
}

function restoreAnchor(anchor) {
  const turn = anchor && turnNodes.get(anchor.id);
  const element = anchor?.itemId ? turn?.items.get(anchor.itemId)?.element : turn?.element;
  if (element?.isConnected) $('conversation-scroll').scrollTop += element.getBoundingClientRect().top - $('conversation-scroll').getBoundingClientRect().top - anchor.offset;
}

function scrollBottom() {
  const scroll = $('conversation-scroll');
  scroll.scrollTop = scroll.scrollHeight;
  pinned = true;
  $('jump-bottom').hidden = true;
}

function activityTitle(item) {
  switch (item.type) {
    case 'commandExecution': return item.command ? `执行 ${item.command.split('\n')[0]}` : '执行命令';
    case 'fileChange': return `修改文件${item.changes?.length ? `（${item.changes.length}）` : ''}`;
    case 'mcpToolCall': return `${item.server} / ${item.tool}`;
    case 'dynamicToolCall': return item.tool || '调用工具';
    case 'functionCallOutput': return item.name || '工具返回';
    case 'webSearch': return item.query ? `搜索 ${item.query}` : '搜索网页';
    case 'reasoning': return '思考过程';
    case 'plan': return '执行计划';
    case 'collabAgentToolCall': return `Agent · ${item.tool}`;
    case 'subAgentActivity': return `Agent · ${item.agentPath || item.kind}`;
    case 'imageView': return `查看图片 ${baseName(item.path)}`;
    case 'contextCompaction': return '整理对话上下文';
    case 'enteredReviewMode': return '开始审查';
    case 'exitedReviewMode': return '审查完成';
    default: return item.type || '工具活动';
  }
}

function statusText(item) {
  if (item.status === 'failed' || item.success === false) return '失败';
  if (item.status === 'declined') return '已拒绝';
  if (item._complete || ['completed', 'succeeded'].includes(item.status)) return item.exitCode != null ? `退出 ${item.exitCode}` : '完成';
  return '进行中';
}

function jsonText(value) {
  if (typeof value === 'string') return value;
  try { return JSON.stringify(value, null, 2) || ''; } catch { return ''; }
}

function toolText(value) {
  const parts = Array.isArray(value) ? value : value?.content;
  if (!Array.isArray(parts)) return jsonText(value);
  return parts.map(part => {
    if (['text', 'inputText', 'input_text'].includes(part.type)) return part.text || '';
    if (['image', 'inputImage', 'input_image'].includes(part.type)) return '[图片结果]';
    if (['audio', 'inputAudio', 'input_audio'].includes(part.type)) return '[音频结果]';
    if (part.type === 'resource') return part.resource?.text || part.resource?.uri || '[资源]';
    if (part.type === 'resource_link') return `${part.name || '资源'}：${part.uri || ''}`;
    return jsonText(part);
  }).join('\n\n');
}

function renderActivityContent(view, item, turnId) {
  const content = view.content;
  content.replaceChildren();
  if (item.type === 'reasoning' || item.type === 'plan') {
    const text = node('div', 'message-content');
    markdown(text, itemText(item) || '');
    content.append(text);
    return;
  }
  if (item.command) content.append(node('div', 'tool-command', item.command));
  if (item.cwd) content.append(node('p', 'tool-meta', item.cwd));
  if (item.type === 'fileChange') {
    for (const change of item.changes || []) {
      const file = node('div', 'file-change');
      file.append(node('strong', '', change.path));
      if (change.diff) {
        file.append(node('pre', 'tool-output', change.diff.slice(-OUTPUT_LIMIT)));
        if (change.diff.length > OUTPUT_LIMIT) file.append(node('p', 'tool-meta', '仅显示差异末尾 20,000 字符'));
      }
      content.append(file);
    }
  }
  const output = itemOutput(item);
  let text = output;
  if (!text && item.type === 'mcpToolCall') text = toolText(item.result || item.error || item.arguments);
  if (!text && item.type === 'dynamicToolCall') text = toolText(item.contentItems || item.arguments);
  if (!text && item.type === 'functionCallOutput') text = jsonText(item.output);
  if (!text && item.type === 'webSearch') text = jsonText(item.action || item.query);
  if (!text && item.type === 'collabAgentToolCall') text = [item.prompt, jsonText(item.agentsStates)].filter(Boolean).join('\n\n');
  if (!text && item.type === 'imageView') text = item.path;
  if (!text && item.review) text = item.review;
  if (text) content.append(node('pre', 'tool-output', text.slice(-OUTPUT_LIMIT)));
  if (outputTruncated(item) || text.length > OUTPUT_LIMIT) {
    const caption = node('div', 'output-truncated');
    caption.append(node('span', '', '仅显示末尾 20,000 字符'));
    if (item.type === 'commandExecution') {
      const button = node('button', 'text-button', '查看完整输出');
      button.type = 'button';
      button.addEventListener('click', () => showFullOutput(turnId, item.id));
      caption.append(button);
    }
    content.append(caption);
  }
  if (!content.children.length) content.append(node('p', 'tool-meta', item._complete ? '活动已完成' : '等待结果…'));
}

function makeItemView(item, turnId) {
  if (item.type === 'userMessage') {
    const element = node('article', 'message user');
    element.dataset.itemId = item.id;
    element.setAttribute('aria-label', '你的消息');
    return { element, type: item.type, content: element, revision: -1 };
  }
  if (item.type === 'agentMessage') {
    const element = node('article', 'message agent');
    const content = node('div', 'message-content');
    element.dataset.itemId = item.id;
    element.append(node('div', 'message-label', 'Codex'), content);
    return { element, type: item.type, content, revision: -1 };
  }
  const element = node('details', 'activity');
  element.dataset.itemId = item.id;
  const summary = node('summary');
  const title = node('span', 'activity-name');
  const badge = node('span', 'activity-state');
  const content = node('div', 'activity-content');
  summary.append(title, badge);
  element.append(summary, content);
  const view = { element, type: item.type, title, badge, content, revision: -1, contentRevision: -1 };
  element.addEventListener('toggle', () => {
    const current = state?.turns.get(turnId)?.items.get(item.id);
    if (element.open && current && view.contentRevision !== current.revision) {
      renderActivityContent(view, current, turnId);
      view.contentRevision = current.revision;
    }
  });
  return view;
}

function renderTurn(turn, view) {
  if (view.revision === turn.revision) return;
  if (view.itemLatest) view.itemStart = Math.max(0, turn.order.length - MAX_ITEMS);
  const itemIds = turn.order.slice(view.itemStart, view.itemStart + MAX_ITEMS);
  const visible = new Set(itemIds);
  for (const [id, itemView] of view.items) {
    if (!visible.has(id)) { itemView.element.remove(); view.items.delete(id); }
  }
  const partial = turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded;
  view.itemHistory.hidden = !(view.itemStart > 0 || turn.itemNextCursor || partial);
  view.itemHistory.textContent = view.itemPageBusy ? '正在加载本轮记录…' : `加载本轮更早活动${turn.order.length > MAX_ITEMS ? `（当前 ${itemIds.length} 项）` : ''}`;
  view.itemHistory.disabled = view.itemPageBusy;
  view.itemLatestButton.hidden = view.itemStart + MAX_ITEMS >= turn.order.length;
  let position = 1;
  for (const itemId of itemIds) {
    const item = turn.items.get(itemId);
    let itemView = view.items.get(itemId);
    if (itemView && itemView.type !== item.type) { itemView.element.remove(); view.items.delete(itemId); itemView = null; }
    if (!itemView) {
      itemView = makeItemView(item, turn.id);
      view.items.set(itemId, itemView);
    }
    if (view.element.children[position] !== itemView.element) view.element.insertBefore(itemView.element, view.element.children[position] || view.result);
    position++;
    if (itemView.revision === item.revision) continue;
    if (item.type === 'userMessage') itemView.content.textContent = itemText(item);
    else if (item.type === 'agentMessage') markdown(itemView.content, itemText(item));
    else {
      itemView.title.textContent = activityTitle(item);
      itemView.title.title = activityTitle(item);
      itemView.badge.textContent = statusText(item);
      itemView.badge.classList.toggle('running', !item._complete && !['completed', 'failed', 'declined'].includes(item.status));
      if (itemView.element.open) {
        renderActivityContent(itemView, item, turn.id);
        itemView.contentRevision = item.revision;
      }
    }
    itemView.revision = item.revision;
  }
  view.result.textContent = turn.status === 'interrupted' ? '已停止，可以继续发消息。' : turn.status === 'failed' ? `执行失败${turn.error?.message ? `：${turn.error.message}` : ''}` : turn.error?.message || '';
  view.result.classList.toggle('error', turn.status === 'failed' || Boolean(turn.error));
  view.revision = turn.revision;
}

function render() {
  const follow = pinned && latestWindow;
  const anchor = follow ? null : captureAnchor();
  if (state && latestWindow) viewStart = Math.max(0, state.order.length - MAX_TURNS);
  const ids = state ? visibleTurnIds(state, viewStart, MAX_TURNS) : [];
  const visible = new Set(ids);
  for (const [id, view] of turnNodes) {
    if (!visible.has(id)) { view.element.remove(); turnNodes.delete(id); }
  }
  let position = 0;
  for (const id of ids) {
    let view = turnNodes.get(id);
    if (!view) {
      const element = node('section', 'turn');
      element.dataset.turnId = id;
      const result = node('div', 'turn-result');
      const itemHistory = node('button', 'text-button item-history');
      itemHistory.type = 'button';
      const itemLatestButton = node('button', 'text-button item-history', '查看本轮最新活动 ↓');
      itemLatestButton.type = 'button';
      element.append(itemHistory, itemLatestButton, result);
      view = { element, result, itemHistory, itemLatestButton, itemLatest: true, itemStart: 0, itemPageBusy: false, items: new Map(), revision: -1 };
      itemHistory.addEventListener('click', () => loadEarlierItems(id, view));
      itemLatestButton.addEventListener('click', () => { view.itemLatest = true; view.revision = -1; render(); });
      turnNodes.set(id, view);
    }
    if (follow && !view.itemLatest) { view.itemLatest = true; view.revision = -1; }
    if ($('conversation').children[position] !== view.element) $('conversation').insertBefore(view.element, $('conversation').children[position] || null);
    renderTurn(state.turns.get(id), view);
    position++;
  }
  $('welcome').hidden = Boolean(selectedId && (loading || ids.length));
  $('history-controls').hidden = !state || !(viewStart > 0 || state.nextCursor);
  $('load-earlier').disabled = pageBusy || loading;
  $('load-earlier').textContent = pageBusy ? '正在加载…' : '加载更早记录';
  $('history-note').textContent = state && (state.order.length > MAX_TURNS || state.nextCursor) ? `当前显示 ${ids.length} 轮对话` : '';
  $('history-end').hidden = !state || viewStart + MAX_TURNS >= state.order.length;
  renderRequests();
  updateControls();
  if (follow) scrollBottom(); else restoreAnchor(anchor);
}

function flushRender() {
  if (frame !== null) cancelAnimationFrame(frame);
  if (renderTimer !== null) clearTimeout(renderTimer);
  frame = null;
  renderTimer = null;
  render();
}

function scheduleRender(immediate = false) {
  if (immediate) return flushRender();
  if (frame !== null || renderTimer !== null) return;
  if (!document.hidden) frame = requestAnimationFrame(flushRender);
  // A hidden page still applies deltas immediately and renders completion. This
  // fallback also handles a suspended animation frame during visibility changes.
  renderTimer = setTimeout(flushRender, document.hidden ? 250 : 120);
}

function menu(open) {
  document.body.classList.toggle('menu-open', open);
  $('nav-backdrop').hidden = !open;
  $('open-menu').setAttribute('aria-expanded', String(open));
}

function stopHistoryRefresh(abortRead = false) {
  if (historyTimer !== null) clearTimeout(historyTimer);
  historyTimer = null;
  if (abortRead && backgroundReading) { loadController?.abort(); backgroundReading = false; }
}

function syncHistoryRefresh() {
  const eligible = () => status.connected && streamConnected && !document.hidden && state?.liveUpdates === false && state?.thread?.status?.type === 'active';
  if (!eligible()) { stopHistoryRefresh(true); return; }
  if (historyTimer !== null || loading || backgroundReading || busy || pageBusy || [...turnNodes.values()].some(view => view.itemPageBusy)) return;
  const target = state;
  historyTimer = setTimeout(async () => {
    historyTimer = null;
    if (state !== target || !eligible()) return;
    await readCurrent({ background: true });
    syncHistoryRefresh();
  }, 2500);
}

async function selectThread(id) {
  if (selectedId === id) { menu(false); return; }
  stopHistoryRefresh(true);
  saveDraft();
  selectionVersion++;
  loadController?.abort();
  selectedId = id;
  const cwd = threads.find(thread => thread.id === id)?.cwd;
  if (cwd) selectedProject = cwd === defaultCwd || projects.some(project => project.path === cwd) ? cwd : defaultCwd;
  storageSet('agents:selected', id);
  storageSet('agents:selection', JSON.stringify({ type: 'thread', id }));
  state = createThreadState(id);
  viewStart = 0;
  latestWindow = true;
  pinned = true;
  turnNodes.clear();
  requestNodes.clear();
  $('conversation').replaceChildren();
  $('requests').replaceChildren();
  restoreDraft();
  menu(false);
  renderThreads();
  await readCurrent({ resetWindow: true });
}

function selectProject(path) {
  if (!path) return;
  if (!selectedId && selectedProject === path) { menu(false); return; }
  stopHistoryRefresh(true);
  saveDraft();
  selectionVersion++;
  loadController?.abort();
  state = null;
  selectedId = null;
  selectedProject = path;
  loading = false;
  bufferedEvents = [];
  viewStart = 0;
  latestWindow = true;
  pinned = true;
  turnNodes.clear();
  requestNodes.clear();
  $('conversation').replaceChildren();
  $('requests').replaceChildren();
  storageSet('agents:selected', '');
  storageSet('agents:selection', JSON.stringify({ type: 'project', path }));
  restoreDraft();
  menu(false);
  renderThreads();
  render();
  $('prompt').focus();
}

async function restoreSelection() {
  let saved;
  try { saved = JSON.parse(storageGet('agents:selection') || 'null'); } catch {}
  if (!saved) {
    const id = storageGet('agents:selected');
    if (id) saved = { type: 'thread', id };
  }
  if (saved?.type === 'thread' && saved.id) return selectThread(saved.id);
  if (saved?.type === 'project' && (saved.path === defaultCwd || projects.some(project => project.path === saved.path))) return selectProject(saved.path);
  selectProject(defaultCwd);
}

function updateDirectoryControls() {
  $('directory-up').disabled = directoryLoading || addingProject || !directoryParent;
  $('directory-add').disabled = directoryLoading || addingProject || !$('directory-path').value.trim();
  $('directory-add').textContent = addingProject ? '正在添加…' : '添加此目录';
  $('directory-go').disabled = addingProject;
  $('directory-home').disabled = addingProject;
  $('directory-path').disabled = addingProject;
  $('directory-hidden').disabled = addingProject;
  for (const button of $('directory-list').querySelectorAll('button')) button.disabled = directoryLoading || addingProject;
}

function directoryError(message) {
  $('directory-error').textContent = message || '';
  $('directory-error').hidden = !message;
}

async function browseDirectory(path = defaultCwd) {
  if (addingProject) return;
  directoryController?.abort();
  const controller = new AbortController();
  directoryController = controller;
  directoryLoading = true;
  $('directory-path').value = path;
  directoryError('');
  $('directory-state').textContent = '正在读取目录…';
  updateDirectoryControls();
  try {
    const query = new URLSearchParams({ path, ...($('directory-hidden').checked ? { showHidden: '1' } : {}) });
    const result = await api(`/api/directories?${query}`, { signal: controller.signal });
    if (controller.signal.aborted || !$('directory-dialog').open) return;
    directoryPath = result.path;
    directoryParent = result.parent;
    if ($('directory-path').value === path) $('directory-path').value = result.path;
    const fragment = document.createDocumentFragment();
    for (const entry of result.entries || []) {
      const button = node('button', 'directory-entry');
      button.type = 'button';
      button.title = entry.path;
      button.append(node('span', 'folder-icon', '▱'), node('span', '', entry.name), node('span', 'directory-arrow', '›'));
      button.addEventListener('click', () => browseDirectory(entry.path));
      fragment.append(button);
    }
    if (!result.entries?.length) fragment.append(node('p', 'directory-empty', '这个目录下没有可显示的子目录。'));
    $('directory-list').replaceChildren(fragment);
    $('directory-state').textContent = `${result.entries?.length || 0} 个子目录`;
  } catch (error) {
    if (controller.signal.aborted) return;
    directoryError(`目录读取失败：${error.message}`);
    $('directory-state').textContent = '';
  } finally {
    if (directoryController === controller) { directoryLoading = false; updateDirectoryControls(); }
  }
}

function openDirectoryPicker() {
  if (addingProject) return;
  directoryPath = '';
  directoryParent = null;
  $('directory-path').value = defaultCwd;
  $('directory-hidden').checked = false;
  $('directory-list').replaceChildren();
  directoryError('');
  $('directory-dialog').showModal();
  browseDirectory(defaultCwd);
}

async function addProject() {
  if (addingProject || directoryLoading) return;
  const path = $('directory-path').value.trim();
  if (!path.startsWith('/')) { directoryError('请输入已有目录的绝对路径。'); return; }
  const version = selectionVersion;
  addingProject = true;
  directoryError('');
  updateDirectoryControls();
  try {
    const { project } = await api('/api/projects', { body: { path } });
    projectsVersion++;
    if (!projects.some(existing => existing.path === project.path)) projects.push(project);
    renderThreads();
    ensureThreadLists();
    if ($('directory-dialog').open) {
      $('directory-dialog').close();
      if (selectionVersion === version) selectProject(project.path);
    }
  } catch (error) {
    directoryError(error.uncertain ? `添加结果待确认：${error.message}。可以重新添加同一目录。` : `添加失败：${error.message}`);
  } finally { addingProject = false; updateDirectoryControls(); }
}

async function readCurrent({ resetWindow = false, background = false } = {}) {
  if (!selectedId) return;
  if (background && (loading || backgroundReading || busy || pageBusy || [...turnNodes.values()].some(view => view.itemPageBusy))) return;
  const target = state;
  loadController?.abort();
  const controller = new AbortController();
  loadController = controller;
  backgroundReading = background;
  if (!background) loading = true;
  bufferedEvents = [];
  updateControls();
  try {
    const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}`, { signal: controller.signal });
    if (state !== target || controller.signal.aborted) return;
    const turns = snapshot.turns || snapshot.thread?.turns || [];
    if (target.order.length && turns.length && !turns.some(turn => target.turns.has(turn.id))) {
      Object.assign(target, createThreadState(target.id));
      turnNodes.clear();
      requestNodes.clear();
      $('conversation').replaceChildren();
      $('requests').replaceChildren();
      viewStart = 0;
      latestWindow = true;
      pinned = true;
    }
    const itemWindows = [...turnNodes].map(([id, view]) => ({ id, view, items: target.turns.get(id)?.items }));
    mergeSnapshot(target, snapshot);
    for (const { id, view, items } of itemWindows) {
      if (items && target.turns.get(id)?.items !== items) {
        view.itemStart = 0;
        view.itemLatest = true;
        view.revision = -1;
      }
    }
    const cwd = target.thread?.cwd;
    if (cwd) selectedProject = cwd === defaultCwd || projects.some(project => project.path === cwd) ? cwd : defaultCwd;
    rebuildThreads();
    replayAfterSnapshot(target, bufferedEvents, snapshot.eventCursor);
    if (resetWindow) { latestWindow = true; pinned = true; }
  } catch (error) {
    if (controller.signal.aborted || state !== target) return;
    for (const event of bufferedEvents) applyEvent(target, event);
    showNotice(`对话同步失败：${error.message}。可点击重连后再试。`);
    if (resetWindow && [403, 404].includes(error.status)) selectProject(defaultCwd);
  } finally {
    if (state === target && loadController === controller) {
      loading = false;
      backgroundReading = false;
      bufferedEvents = [];
      scheduleRender(true);
    }
  }
}

async function loadEarlier() {
  if (!state || pageBusy || loading) return;
  stopHistoryRefresh(true);
  const target = state;
  const anchor = captureAnchor();
  pageBusy = true;
  updateControls();
  $('load-earlier').disabled = true;
  $('load-earlier').textContent = '正在加载…';
  try {
    if (viewStart === 0 && state.nextCursor) {
      const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}?cursor=${encodeURIComponent(target.nextCursor)}`);
      if (state !== target) return;
      const oldFirst = state.order[0];
      mergeSnapshot(state, snapshot, { prepend: true });
      viewStart = oldFirst ? state.order.indexOf(oldFirst) : state.order.length;
    }
    latestWindow = false;
    viewStart = Math.max(0, viewStart - PAGE_SIZE);
    pinned = false;
    render();
    restoreAnchor(anchor);
  } catch (error) { showNotice(`更早记录加载失败：${error.message}`); }
  finally { pageBusy = false; render(); }
}

async function loadEarlierItems(turnId, view) {
  if (view.itemPageBusy || loading || !state) return;
  stopHistoryRefresh(true);
  const target = state;
  const turn = target.turns.get(turnId);
  view.itemPageBusy = true;
  view.revision = -1;
  render();
  try {
    const partial = turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded;
    if (partial || view.itemStart === 0 && turn.itemNextCursor) {
      const first = turn.order[view.itemStart];
      const cursor = turn.itemNextCursor ? `&cursor=${encodeURIComponent(turn.itemNextCursor)}` : '';
      const page = await api(`/api/threads/${encodeURIComponent(target.id)}/items?turnId=${encodeURIComponent(turnId)}${cursor}`);
      if (state !== target || turnNodes.get(turnId) !== view) return;
      mergeItemsPage(target, turnId, page, { prepend: Boolean(cursor) });
      view.itemStart = first ? Math.max(0, turn.order.indexOf(first)) : turn.order.length;
    }
    view.itemLatest = false;
    view.itemStart = Math.max(0, view.itemStart - ITEM_PAGE_STEP);
  } catch (error) { showNotice(`本轮记录加载失败：${error.message}`); }
  finally { view.itemPageBusy = false; view.revision = -1; if (state === target) render(); }
}

function openNew() {
  $('new-cwd').value = selectedProject || defaultCwd;
  const select = $('new-model');
  select.replaceChildren();
  for (const model of status.models || []) {
    const option = node('option', '', model.displayName || model.id);
    option.value = model.id;
    select.append(option);
  }
  if (!select.options.length) { const option = node('option', '', '默认模型'); option.value = ''; select.append(option); }
  select.value = defaultModel;
  $('new-error').hidden = true;
  $('new-dialog').showModal();
}

async function createThread(cwd = selectedProject || defaultCwd, model = defaultModel, { carryDraft = false } = {}) {
  const sourceVersion = selectionVersion;
  const sourceId = selectedId;
  const sourceProject = selectedProject;
  const sourceDraft = draftId(sourceId, sourceProject);
  const { thread } = await api('/api/threads', { body: { ...(cwd ? { cwd } : {}), ...(model ? { model } : {}) } });
  defaultModel = model;
  const shouldSelect = selectionVersion === sourceVersion;
  let movedDraft = false;
  if (carryDraft) {
    if (shouldSelect) saveDraft();
    if (!drafts.has(thread.id) && storageGet(draftKey(thread.id)) === null) {
      const draft = drafts.get(sourceDraft) ?? storageGet(draftKey(sourceId, sourceProject)) ?? '';
      drafts.set(thread.id, draft);
      storageSet(draftKey(thread.id), draft);
      movedDraft = true;
    }
  }
  // Selection and its draft restore happen synchronously before the history
  // read. Keep subsequent edits attached to that thread across the await.
  if (shouldSelect) selectedProject = sourceProject;
  const selection = shouldSelect ? selectThread(thread.id) : null;
  if (movedDraft && shouldSelect) {
    drafts.delete(sourceDraft);
    storageSet(draftKey(sourceId, sourceProject), '');
  }
  await selection;
  await refreshThreads();
  return thread;
}

async function send(event) {
  event.preventDefault();
  if (busy || loading || !status.connected || !streamConnected || composing) return;
  const text = $('prompt').value.trim();
  if (!text) return;
  saveDraft();
  stopHistoryRefresh(true);
  busy = true;
  updateControls();
  let target = state;
  const originalDraft = $('prompt').value;
  const sourceDraft = draftId();
  const sourceDraftKey = draftKey();
  try {
    if (!target) {
      const thread = await createThread(selectedProject || defaultCwd, defaultModel, { carryDraft: true });
      target = state?.id === thread.id ? state : createThreadState(thread.id);
    }
    const turn = activeTurn(target);
    const path = `/api/threads/${encodeURIComponent(target.id)}/${turn ? 'steer' : 'turns'}`;
    const clientUserMessageId = crypto.randomUUID();
    const result = await api(path, { body: turn ? { text, turnId: turn.id, clientUserMessageId } : { text, clientUserMessageId } });
    target.liveUpdates = true;
    if (result.turn) applyEvent(target, { method: 'turn/started', params: { threadId: target.id, turn: result.turn } });
    if (drafts.get(target.id) === originalDraft) drafts.set(target.id, '');
    if (storageGet(draftKey(target.id)) === originalDraft) storageSet(draftKey(target.id), '');
    if (drafts.get(sourceDraft) === originalDraft) drafts.set(sourceDraft, '');
    if (storageGet(sourceDraftKey) === originalDraft) storageSet(sourceDraftKey, '');
    if (draftId() === sourceDraft && $('prompt').value === originalDraft) { $('prompt').value = ''; resizePrompt(); saveDraft(); }
    if (state === target) {
      if ($('prompt').value === originalDraft) { $('prompt').value = ''; resizePrompt(); saveDraft(); }
      latestWindow = true;
      pinned = true;
      showNotice('');
      scheduleRender(true);
    }
    queueListRefresh();
  } catch (error) {
    if (error.uncertain) {
      showNotice(`发送结果待确认：${error.message}。草稿已保留，正在同步对话，请核对后再发送。`);
      if (state === target) await readCurrent();
    } else showNotice(`发送失败：${error.message}。草稿已保留。`);
  } finally { busy = false; updateControls(); }
}

async function interrupt() {
  const target = state;
  const turn = target && activeTurn(target);
  if (!turn || busy || loading || !status.connected || !streamConnected) return;
  stopHistoryRefresh(true);
  busy = true;
  updateControls();
  try { await api(`/api/threads/${encodeURIComponent(target.id)}/interrupt`, { body: { turnId: turn.id } }); target.liveUpdates = true; }
  catch (error) {
    showNotice(error.uncertain ? `停止结果待确认：${error.message}。正在同步。` : `停止失败：${error.message}`);
    if (error.uncertain) await readCurrent();
  } finally { busy = false; updateControls(); }
}

function addRequestText(parent, tag, className, text) { if (text) parent.append(node(tag, className, text)); }

function buildRequest(request) {
  const form = node('form', 'request');
  form.dataset.requestId = String(request.id);
  const params = request.params || {};
  const isInput = request.method === 'item/tool/requestUserInput' || request.method === 'tool/requestUserInput';
  const isCommand = request.method === 'item/commandExecution/requestApproval';
  const isFile = request.method === 'item/fileChange/requestApproval';
  form.append(node('h2', '', isInput ? '需要你补充' : isCommand ? '允许执行这个命令？' : isFile ? '允许修改这些文件？' : '暂未支持的请求'));
  const error = node('p', 'request-error');
  error.setAttribute('role', 'alert');
  if (isInput) {
    (params.questions || []).forEach((question, index) => {
      const fieldset = node('fieldset', 'question');
      fieldset.append(node('legend', '', question.question));
      const options = question.options || [];
      options.forEach((option, optionIndex) => {
        const label = node('label', 'question-option');
        const input = node('input');
        input.type = 'radio'; input.name = `question_${index}`; input.value = String(optionIndex); input.required = true;
        const copy = node('span', '', option.label);
        if (option.description) copy.append(node('small', '', option.description));
        label.append(input, copy);
        fieldset.append(label);
      });
      if (!options.length || question.isOther) {
        const label = node('label', 'question-other');
        if (options.length) {
          const input = node('input'); input.type = 'radio'; input.name = `question_${index}`; input.value = 'other'; input.required = true;
          label.append(input);
        }
        const input = node('input'); input.type = question.isSecret ? 'password' : 'text'; input.name = `answer_${index}`; input.placeholder = options.length ? '填写其他答案' : '填写答案'; input.autocomplete = 'off';
        input.setAttribute('aria-label', question.question);
        if (!options.length) input.required = true;
        input.addEventListener('input', () => { const radio = label.querySelector('input[type=radio]'); if (radio) radio.checked = true; });
        label.append(input);
        fieldset.append(label);
      }
      form.append(fieldset);
    });
  } else if (isCommand || isFile) {
    addRequestText(form, 'p', '', params.reason);
    addRequestText(form, 'pre', '', params.command);
    addRequestText(form, 'p', 'tool-meta', params.cwd || params.grantRoot);
    if (isFile) {
      const item = state?.turns.get(params.turnId)?.items.get(params.itemId);
      const paths = item?.changes?.map(change => change.path).join('\n');
      addRequestText(form, 'pre', '', paths);
    }
  } else form.append(node('p', '', `此请求需要其他客户端处理：${request.method}`));
  form.append(error);
  const actions = node('div', 'request-actions');
  if (isCommand || isFile) {
    const decline = node('button', 'button', '拒绝'); decline.type = 'button'; decline.addEventListener('click', () => answerRequest(request, { decision: 'decline' }, form, error));
    const accept = node('button', 'button dark', '允许这次'); accept.type = 'button'; accept.addEventListener('click', () => answerRequest(request, { decision: 'accept' }, form, error));
    actions.append(decline, accept);
  } else if (isInput) {
    const submit = node('button', 'button dark', '发送回答'); submit.type = 'submit'; actions.append(submit);
  }
  form.append(actions);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!isInput) return;
    const data = new FormData(form);
    const answers = {};
    for (let index = 0; index < (params.questions || []).length; index++) {
      const question = params.questions[index];
      const choice = data.get(`question_${index}`);
      const text = choice !== null && choice !== 'other' ? question.options?.[Number(choice)]?.label : data.get(`answer_${index}`)?.trim();
      if (!text) { error.textContent = '请回答每一个问题。'; return; }
      answers[question.id] = { answers: [text] };
    }
    answerRequest(request, { answers }, form, error);
  });
  return form;
}

function renderRequests() {
  const requests = state?.requests || new Map();
  for (const [id, element] of requestNodes) {
    if (!requests.has(id)) { element.remove(); requestNodes.delete(id); }
  }
  for (const [id, request] of requests) {
    if (requestNodes.has(id)) continue;
    const element = buildRequest(request);
    requestNodes.set(id, element);
    $('requests').append(element);
  }
  const waiting = state?.thread?.status?.activeFlags?.some(flag => flag === 'waitingOnApproval' || flag === 'waitingOnUserInput');
  const missing = waiting && !requests.size;
  let unavailable = $('requests-unavailable');
  if (missing && !unavailable) {
    unavailable = node('div', 'request');
    unavailable.id = 'requests-unavailable';
    unavailable.append(node('h2', '', '等待状态已恢复'), node('p', '', '请求内容暂不可用。可返回原客户端处理，或停止当前任务。'));
    $('requests').append(unavailable);
  } else if (!missing) unavailable?.remove();
}

async function answerRequest(request, result, form, errorElement) {
  if (form.dataset.busy === 'true' || busy || loading || !status.connected || !streamConnected) return;
  const target = state;
  form.dataset.busy = 'true';
  errorElement.textContent = '';
  updateControls();
  try {
    await api(`/api/requests/${encodeURIComponent(request.id)}`, { body: { result } });
    target.requests.delete(String(request.id));
    if (state === target) scheduleRender(true);
  } catch (error) {
    errorElement.textContent = error.uncertain ? `回答结果待确认，正在同步：${error.message}` : error.message;
    if (error.uncertain && state === target) await readCurrent();
  } finally { form.dataset.busy = 'false'; updateControls(); }
}

async function showFullOutput(turnId, itemId) {
  const id = selectedId;
  $('full-output').textContent = '';
  $('output-state').textContent = '正在读取完整输出…';
  $('output-dialog').showModal();
  try {
    const result = await api(`/api/threads/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/output?turnId=${encodeURIComponent(turnId)}`);
    if (selectedId !== id || !$('output-dialog').open) return;
    $('full-output').textContent = result.text || '';
    $('output-state').textContent = `${(result.text || '').length.toLocaleString()} 字符`;
  } catch (error) { $('output-state').textContent = `读取失败：${error.message}`; }
}

async function resync() {
  if (resyncPending) return;
  resyncPending = true;
  try { await Promise.allSettled([refreshStatus(), refreshThreads(), refreshProjects(), readCurrent()]); }
  finally { resyncPending = false; }
}

function connectEvents() {
  const events = new EventSource('/api/events');
  events.onopen = () => { streamConnected = true; updateStatus(status); };
  events.onerror = () => { streamConnected = false; updateStatus(status); };
  events.onmessage = event => {
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (message.method === 'workbench/status') { updateStatus(message.params); return; }
    if (message.method === 'workbench/resync') { resync(); return; }
    if (message.method === 'workbench/projects') { projectsVersion++; projects = message.params?.projects || []; renderThreads(); ensureThreadLists(); return; }
    if (message.method === 'workbench/threads') { queueListRefresh(); return; }
    if (message.method === 'workbench/storageError') { showNotice(message.params?.message || '会话列表保存失败，请检查本地存储。'); return; }
    if (['turn/started', 'turn/completed', 'thread/name/updated'].includes(message.method)) queueListRefresh();
    if (!state || eventThreadId(message) !== state.id) return;
    if (loading) { bufferedEvents.push(message); return; }
    if (applyEvent(state, message)) {
      scheduleRender(['turn/completed', 'item/completed', 'workbench/request', 'serverRequest/resolved'].includes(message.method));
      if (message.method === 'turn/completed' && [...(state.turns.get(message.params.turn.id)?.items.values() || [])].some(item => item._recovering && !item._complete)) readCurrent();
    }
  };
  window.addEventListener('pagehide', () => { streamConnected = false; stopHistoryRefresh(true); events.close(); }, { once: true });
}

function resizePrompt() {
  $('prompt').style.height = 'auto';
  $('prompt').style.height = `${Math.min(200, Math.max(47, $('prompt').scrollHeight))}px`;
}

$('composer').addEventListener('submit', send);
$('prompt').addEventListener('input', () => { saveDraft(); resizePrompt(); updateControls(); });
$('prompt').addEventListener('compositionstart', () => { composing = true; });
$('prompt').addEventListener('compositionend', () => { composing = false; });
$('prompt').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !composing && event.keyCode !== 229) { event.preventDefault(); $('composer').requestSubmit(); }
});
$('stop').addEventListener('click', interrupt);
$('new-thread').addEventListener('click', () => selectProject(selectedProject || defaultCwd));
$('context').addEventListener('click', openNew);
$('close-new').addEventListener('click', () => $('new-dialog').close());
$('cancel-new').addEventListener('click', () => $('new-dialog').close());
$('new-form').addEventListener('submit', event => {
  event.preventDefault();
  if (busy) return;
  defaultModel = $('new-model').value;
  $('new-dialog').close();
  updateControls();
  $('prompt').focus();
});
$('add-project').addEventListener('click', openDirectoryPicker);
$('directory-form').addEventListener('submit', event => { event.preventDefault(); browseDirectory($('directory-path').value.trim()); });
$('directory-path').addEventListener('input', updateDirectoryControls);
$('directory-home').addEventListener('click', () => browseDirectory(defaultCwd));
$('directory-up').addEventListener('click', () => { if (directoryParent) browseDirectory(directoryParent); });
$('directory-hidden').addEventListener('change', () => browseDirectory(directoryPath || defaultCwd));
$('directory-add').addEventListener('click', addProject);
$('directory-close').addEventListener('click', () => $('directory-dialog').close());
$('directory-cancel').addEventListener('click', () => $('directory-dialog').close());
$('directory-dialog').addEventListener('close', () => directoryController?.abort());
$('refresh-threads').addEventListener('click', () => Promise.allSettled([refreshThreads(), refreshProjects(), readCurrent()]));
$('reconnect').addEventListener('click', async () => {
  $('reconnect').disabled = true;
  try { updateStatus(await api('/api/connect', { body: {} })); await resync(); }
  catch (error) { showNotice(`重连失败：${error.message}`); }
  finally { $('reconnect').disabled = false; }
});
$('notice-dismiss').addEventListener('click', () => showNotice(''));
$('open-menu').addEventListener('click', () => menu(true));
$('close-menu').addEventListener('click', () => menu(false));
$('nav-backdrop').addEventListener('click', () => menu(false));
$('load-earlier').addEventListener('click', loadEarlier);
$('show-latest').addEventListener('click', () => { latestWindow = true; pinned = true; render(); });
$('jump-bottom').addEventListener('click', () => { latestWindow = true; pinned = true; render(); });
$('close-output').addEventListener('click', () => { $('output-dialog').close(); $('full-output').textContent = ''; });
$('output-dialog').addEventListener('close', () => { $('full-output').textContent = ''; });
$('conversation-scroll').addEventListener('scroll', () => {
  const scroll = $('conversation-scroll');
  pinned = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 72;
  if (!pinned) {
    latestWindow = false;
    for (const view of turnNodes.values()) view.itemLatest = false;
  }
  else if (state && viewStart + MAX_TURNS >= state.order.length) latestWindow = true;
  $('jump-bottom').hidden = pinned && latestWindow;
}, { passive: true });
document.addEventListener('visibilitychange', () => { syncHistoryRefresh(); if (!document.hidden) { scheduleRender(true); resync(); } });
window.addEventListener('keydown', event => { if (event.key === 'Escape') menu(false); });
window.addEventListener('pageshow', event => { if (event.persisted) { connectEvents(); resync(); } });

connectEvents();
await Promise.allSettled([refreshStatus(), refreshThreads(), refreshProjects()]);
const oldDraft = storageGet('agents:draft:new');
if (oldDraft && !storageGet(draftKey(null, defaultCwd))) {
  storageSet(draftKey(null, defaultCwd), oldDraft);
  storageSet('agents:draft:new', '');
}
await restoreSelection();
render();
