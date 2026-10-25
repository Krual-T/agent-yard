import { marked, Marked } from '/vendor/marked.js';
import DOMPurify from '/vendor/purify.js';
import { createNavigation } from './navigation.mjs';
import { createFileBrowser, localFileReference } from './files.mjs';
import { createSessionActions } from './session-actions.mjs';
import { createActionHistory, actionHistoryShortcut } from './action-history.mjs';
import { createComposerHistory } from './composer-history.mjs';
import { createComposerTools } from './composer-tools.mjs';
import { createAttachments } from './attachments.mjs';
import { createPastedTexts } from './pasted-text.mjs';
import { createFileReferences, serializeFileReferenceMessage } from './file-references.mjs';
import { createSelectedTexts } from './selected-text.mjs';
import { createCommandMenu } from './command-menu.mjs';
import { createMessageActions, messageCopyText } from './message-actions.mjs';
import { turnPresentation, toolGroupLabel, commandActivityLabel, webSearchLabel } from './turn-presentation.mjs';
import { createMcpResult } from './tool-results.mjs';
import { createFileChanges, fileChanges } from './file-changes.mjs';
import { createCommandActivity } from './command-activity.mjs';
import { createAgentActivity, agentNames } from './agent-activity.mjs';
import { createAgentPreview } from './agent-preview.mjs';
import { createContextCompaction } from './context-compaction.mjs';
import { reconcileMarkdown } from './markdown-dom.mjs';
import { createCodeHighlight } from './code-highlighting.mjs';
import { codeLanguage } from './code-languages.mjs';
import { StreamingText } from './streaming-text.mjs';
import { createTextFade } from './text-fade.mjs';
import { createUserMessageText } from './user-message.mjs';
import { createUserMarkdown, userMessageHtml } from './user-markdown.mjs';
import { createTerminalPanel } from './terminal.mjs';
import { createNotifications } from './notifications.mjs';
import { createReadState } from './read-state.mjs';
import { createSkillsPage } from './skills.mjs';
import { createSkillMentions } from './skill-mentions.mjs';
import { createPluginsPage } from './plugins.mjs';
import { createMessageNavigation } from './message-navigation.mjs';
import { createSubmissions } from './submissions.mjs';
import { createQueueEditor } from './queue-editor.mjs';
import { createMessageEditor } from './message-editor.mjs';
import { createGoalControl } from './task-goal.mjs';
import { createModelPicker, effortLabel, requiresUltraConfirmation } from './model-picker.mjs';
import { createPermissionPicker } from './permission-picker.mjs';
import { followVisualViewport, isMobileLayout, mobileQuery } from './viewport.mjs';
import { createThreadState, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, applyEvent, eventThreadId, activeTurn, canResumeTurn, isRunning, itemText, itemOutput, outputTruncated, visibleTurnIds, groupThreads, mergeThreadMetadata, mergeReadStateMetadata, OUTPUT_LIMIT } from './state.mjs';

const $ = id => document.getElementById(id);
followVisualViewport();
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
let resyncAgain = false;
let newSession = null;
let sessionController;
let defaultCwd = '';
let directoryPath = '';
let directoryParent = null;
let directoryController;
let directoryLoading = false;
let addingProject = false;
const turnNodes = new Map();
const textRepaints = new Set();
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
motionPreference.addEventListener('change', () => { for (const repaint of textRepaints) repaint(); });
const goalMessageNodes = new Map();
const requestNodes = new Map();
const drafts = new Map();
const threadLists = new Map();
const interruptions = new Map();
let stopConfirmation = null;
let stopConfirmationTimer = null;
let navigation = null;
let menuReturnFocus = null;
let fileBrowser = null;
let sessionActions = null;
let actionHistory = null;
let composerHistory = null;
let composerTools = null;
let attachments = null;
let pastedTexts = null;
let fileReferences = null;
let selectedTexts = null;
let commandMenu = null;
let terminalPanel = null;
let notifications = null;
let readStateController = null;
let readViewToken = null;
let readProof = null;
let readStateGeneration = null;
let skillsPage = null;
let skillMentions = null;
let pluginsPage = null;
let messageNavigation = null;
let submissions = null;
let messageEditor = null;
let queueEditor = null;
let goalControl = null;
let modelPicker = null;
let permissionPicker = null;
let agentPreview = null;
let agentIdentityRevision = 0;
// Keep the live tail authoritative while a separate, continuous history window
// is displayed. A distant turn must never be prepended across an unread gap.
let historyView = null;
let historyController = null;
let historyVersion = 0;
let historyEvents = [];
let historyDirection = null;
let historyErrors = { desc: '', asc: '' };
let historyAutoFrame = null;
let historyAutoBlocked = false;
let historyScrollTop = 0;
let historyTouchY = null;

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
  composerHistory?.sync();
  if (!selectedId && !selectedProject) return;
  drafts.set(draftId(), $('prompt').value);
  storageSet(draftKey(), $('prompt').value);
}
function restoreDraft() {
  $('prompt').value = drafts.get(draftId()) ?? storageGet(draftKey()) ?? '';
  composerHistory?.sync();
  resizePrompt();
}
function baseName(path = '') { return path.replace(/\/$/, '').split('/').pop() || path; }
function showNotice(message) { $('notice-text').textContent = message; $('notice').hidden = !message; }

function visibleThreadId() {
  return !managementViewOpen() && document.visibilityState === 'visible' && document.hasFocus() && !document.querySelector('dialog[open]')
    && !(isMobileLayout() && (document.body.classList.contains('menu-open') || document.body.classList.contains('files-open'))) ? selectedId : null;
}

function managementViewOpen() { return Boolean(skillsPage?.isOpen() || pluginsPage?.isOpen()); }

function closeManagementViews() {
  skillsPage?.close({ focus: false });
  pluginsPage?.close({ focus: false });
}

function syncReadStateContext() {
  const generation = notifications?.generation();
  if (readStateGeneration !== generation) {
    readStateGeneration = generation;
    readProof = null;
    for (const thread of [...threads, ...[...threadLists.values()].flatMap(list => list.threads), ...(state?.thread ? [state.thread] : [])]) delete thread.readStateEventCursor;
    navigation?.resetReadStateCursors();
  }
  readStateController?.contextChanged();
}

function commitReadState() {
  if (!readProof || !state) return;
  const terminalTurnIds = [...turnNodes].filter(([id, view]) => !isRunning(state.turns.get(id)?.status)
    && view.itemLatest && !view.itemPageBusy).map(([id]) => id);
  const latest = turnNodes.get(state.order.at(-1));
  readStateController?.rendered({ ...readProof, terminalTurnIds,
    atLatest: !historyView && latestWindow && pinned && !loading && !backgroundReading && !pageBusy
      && (!state.order.length || Boolean(latest?.itemLatest && !latest.itemPageBusy)) });
}

function managementVisibilityChanged(kind, opening) {
  if (opening) (kind === 'skills' ? pluginsPage : skillsPage)?.close({ focus: false });
  const view = pluginsPage?.isOpen() ? 'plugins' : skillsPage?.isOpen() ? 'skills' : null;
  const open = Boolean(view);
  $('conversation-main').hidden = open;
  $('conversation-main').inert = open;
  for (const id of ['files-pane', 'files-backdrop']) $(id).inert = open;
  document.body.classList.toggle('management-open', open);
  $('skip-link').href = view ? `#${view}-search` : '#prompt';
  $('skip-link').textContent = view === 'plugins' ? '跳到插件搜索' : view === 'skills' ? '跳到技能搜索' : '跳到输入框';
  if (window.history && window.location) {
    const url = new URL(window.location.href);
    if (view) url.searchParams.set('view', view); else url.searchParams.delete('view');
    if (view !== 'plugins') for (const key of ['pluginView', 'pluginSearch', 'pluginMarketplace']) url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
  }
  navigation?.closeMenu();
  navigation?.closeActivityOptions();
  fileBrowser?.closeMenus();
  menu(false);
  // Selection may change in this same action; reconcile after it has settled.
  queueMicrotask(() => { renderThreads(); updateControls(); if (!managementViewOpen()) commitReadState(); });
}

function trySkill(skill, prompt) {
  const cwd = selectedProject || defaultCwd;
  if (!skill.enabled || typeof prompt !== 'string' || !cwd || busy || !status.connected || !streamConnected) return;
  selectProject(cwd);
  $('prompt').value = prompt;
  composerHistory?.forget();
  saveDraft(); resizePrompt(); updateControls();
  $('prompt').focus();
}

function conversationAction(action) {
  closeManagementViews();
  return action();
}

async function api(path, { body, signal, method } = {}) {
  method ||= body !== undefined ? 'POST' : 'GET';
  const write = method !== 'GET';
  const timeout = AbortSignal.timeout(60_000);
  try {
    const response = await fetch(path, {
      method,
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

function codeFenceOpen(raw) {
  const opening = /^ {0,3}(`{3,}|~{3,})([^\n]*)(?:\n|$)/.exec(raw);
  if (!opening || opening[1][0] === '`' && opening[2].includes('`')) return false;
  // Match marked's terminator: indentation and trailing tabs remain significant.
  const closing = new RegExp('(?:^|\\n) {0,3}' + opening[1] + '[~`]* *(?=\\n|$)');
  return !closing.test(raw.slice(opening[0].length));
}

const userMarkdown = createUserMarkdown(Marked, marked.Tokenizer);

function markdown(element, text, fileContext, codeContext) {
  const user = codeContext?.role === 'user', parser = user ? userMarkdown : marked;
  const options = {
    ...(user ? userMarkdown.defaults : {}),
    gfm: true, breaks: false,
    walkTokens(token) {
      if (token.type !== 'link' && token.type !== 'image') return;
      const reference = localFileReference(token.href);
      if (reference) token.href = reference.path + (reference.line ? `#L${reference.line}` : '');
    },
  };
  const tokens = parser.lexer(user ? text.replaceAll('](codex-text-link://', '](') : text, options);
  marked.walkTokens(tokens, options.walkTokens);
  const codeBlocks = [];
  let textAttribute;
  let codeAttribute = 'data-message-code';
  if (codeContext) {
    // Reserve a marker absent from the source, including user-supplied HTML.
    const source = text.toLowerCase();
    while (source.includes(codeAttribute)) codeAttribute += '-';
    let last = tokens.at(-1);
    while (last?.type === 'blockquote' || last?.type === 'list') {
      last = last.type === 'blockquote' ? last.tokens.at(-1) : last.items.at(-1)?.tokens.at(-1);
    }
    const openToken = codeContext.streaming && last?.type === 'code' && codeFenceOpen(last.raw) ? last : null;
    options.renderer = new marked.Renderer();
    if (user) options.renderer.html = userMessageHtml;
    const renderCode = options.renderer.code;
    options.renderer.code = function (token) {
      const index = codeBlocks.push({ token, copyable: token !== openToken }) - 1;
      return renderCode.call(this, token).replace('<pre>', `<pre ${codeAttribute}="${index}">`);
    };
    if (codeContext.fade) {
      textAttribute = 'data-message-text';
      while (source.includes(textAttribute)) textAttribute += '-';
      const renderText = options.renderer.text;
      options.renderer.text = function (token) {
        const html = renderText.call(this, token);
        return Array.isArray(token.tokens) ? html : `<span ${textAttribute}>${html}</span>`;
      };
    }
  }
  const fragment = DOMPurify.sanitize(parser.parser(tokens, options), {
    RETURN_DOM_FRAGMENT: true,
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'video', 'audio', 'iframe', 'source'],
    FORBID_ATTR: ['style', 'srcset', 'sizes'],
  });
  if (user) {
    // React emits no formatting newlines between block elements. Remove marked's
    // HTML separators, then preserve source newlines within paragraphs/list text.
    for (const container of [fragment, ...fragment.querySelectorAll('ul, ol, li, blockquote, table, thead, tbody, tr')]) {
      for (const child of [...container.childNodes]) if (child.nodeType === 3 && /^\s*\n\s*$/.test(child.textContent)) child.remove();
    }
  }
  for (const link of fragment.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  fileBrowser?.decorateMarkdown(fragment, element, fileContext);
  if (codeContext) {
    for (const [index, { token, copyable }] of codeBlocks.entries()) {
      const actions = codeContext.actions[index] ||= createMessageActions({ role: 'code', showNotice });
      actions.update(copyable ? token.text : null);
    }
    for (const pre of fragment.querySelectorAll(`pre[${codeAttribute}]`)) {
      const index = Number(pre.getAttribute(codeAttribute));
      const { token } = codeBlocks[index];
      pre.removeAttribute(codeAttribute);
      const highlight = codeContext.actions[index].highlight ||= createCodeHighlight();
      highlight.update(pre.children[0].textContent, token.lang, codeContext.streaming);
      highlight.paint(pre.children[0]);
      const block = node('div', 'message-code');
      block.setAttribute(codeAttribute, String(index));
      const header = node('div', 'message-code-header');
      // Keep a live copy button in place while reconciling the surrounding block.
      header.append(node('span', 'message-code-language', codeLanguage(token.lang).label), codeContext.actions[index].element.cloneNode(true));
      pre.replaceWith(block);
      block.append(header, pre);
    }
    for (const actions of codeContext.actions.splice(codeBlocks.length)) { actions.update(null); actions.highlight?.dispose(); }
  }
  if (codeContext) {
    codeContext.fade?.decorate(fragment, textAttribute, codeContext);
    reconcileMarkdown(element, fragment, codeContext.fade?.keyFor);
    for (const block of element.querySelectorAll(`div[${codeAttribute}]`)) {
      const action = codeContext.actions[Number(block.getAttribute(codeAttribute))];
      const actions = action?.element;
      block.removeAttribute(codeAttribute);
      const header = block.children[0];
      if (actions && header.lastElementChild !== actions) header.lastElementChild.replaceWith(actions);
      action?.highlight?.bind(block.children[1].children[0]);
    }
    codeContext.fade?.bind(codeContext);
  } else element.replaceChildren(fragment);
}

function skillMarkdown(element, text) {
  const renderer = new marked.Renderer();
  renderer.image = ({ text: alt }) => {
    const label = node('span', 'skill-image-alt', alt || '图片');
    return label.outerHTML;
  };
  const fragment = DOMPurify.sanitize(marked.parse(text, { gfm: true, renderer }), {
    RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true },
    FORBID_TAGS: ['img', 'style', 'form', 'input', 'button', 'video', 'audio', 'iframe', 'source'],
    FORBID_ATTR: ['style', 'srcset', 'sizes'],
  });
  for (const link of fragment.querySelectorAll('a')) {
    if (/^https?:\/\//i.test(link.getAttribute('href') || '')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    else { link.removeAttribute('href'); link.removeAttribute('target'); }
  }
  element.replaceChildren(fragment);
}

function messagePreviewMarkdown(element, text) {
  skillMarkdown(element, text);
  for (const inline of element.querySelectorAll('a, code')) inline.replaceWith(...inline.childNodes);
}

function renderThreads() {
  navigation?.renderThreads();
}

async function refreshProjects() {
  const version = ++projectsVersion;
  try {
    const result = await api('/api/projects');
    if (version !== projectsVersion) return;
    projects = result.projects || [];
    skillsPage?.syncContext();
    pluginsPage?.syncContext();
    renderThreads();
    ensureThreadLists();
  } catch (error) { if (version === projectsVersion) showNotice(`项目列表读取失败：${error.message}`); }
}

function threadScopes() { return [...new Set(['', ...(defaultCwd ? [defaultCwd] : []), ...projects.map(project => project.path)])]; }

function rebuildThreads() {
  threads = mergeThreadMetadata(...[...threadLists.values()].map(list => list.threads), state?.thread ? [state.thread] : []);
  renderThreads();
}

async function loadThreadList(cwd = '', { more = false, restartBoundary = false } = {}) {
  if (!threadScopes().includes(cwd)) return;
  let list = threadLists.get(cwd);
  if (!list) { list = { threads: [], nextCursor: null, loaded: false, loading: false, error: '', version: 0 }; threadLists.set(cwd, list); }
  if (more && (list.loading || !list.nextCursor)) return;
  const cursor = more ? list.nextCursor : null;
  const version = ++list.version;
  const generation = notifications?.generation();
  const updates = new Map(); list.updates = updates;
  list.loading = true;
  list.error = '';
  renderThreads();
  try {
    const query = new URLSearchParams({ ...(cwd ? { cwd } : {}), ...(cursor ? { cursor } : {}), ...(navigation ? { sort: navigation.sortKey() } : {}) });
    const result = await api(`/api/threads${query.size ? `?${query}` : ''}`);
    if (threadLists.get(cwd) !== list || list.version !== version || generation !== notifications?.generation()) return;
    list.threads = mergeThreadMetadata(list.threads, (result.threads || []).map(thread => mergeReadStateMetadata(
      threads.find(item => item.id === thread.id), mergeReadStateMetadata(thread, updates.get(thread.id)))));
    list.error = typeof result.error === 'string' ? result.error : result.error?.message || '';
    list.readStatesAvailable = result.readStatesAvailable === true;
    if (!list.error) {
      if (more || !list.loaded || restartBoundary) list.nextCursor = result.nextCursor || null;
      list.loaded = true;
    }
    rebuildThreads();
    return !list.error;
  } catch (error) {
    if (threadLists.get(cwd) !== list || list.version !== version || generation !== notifications?.generation()) return;
    list.error = error.message;
    return false;
  } finally {
    if (list.updates === updates) delete list.updates;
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
  if (Number.isSafeInteger(next.pendingRequests?.revision) && Number.isSafeInteger(status.pendingRequests?.revision)
    && next.pendingRequests.revision < status.pendingRequests.revision) return;
  status = { ...status, ...next };
  if (next.connected === false && Array.isArray(next.pendingRequests?.requests) && state) {
    state.requests.clear();
    state.requestsRevision = next.pendingRequests.revision;
    scheduleRender(true);
  }
  if (!defaultCwd) defaultCwd = status.workspace || '';
  if (!status.connected || !streamConnected) {
    sessionController?.abort();
    newSession = null;
  } else if (!selectedId && selectedProject && !newSession) loadSessionConfig();
  ensureThreadLists();
  $('connection-dot').classList.toggle('online', Boolean(status.connected && streamConnected));
  $('connection-label').textContent = status.connected && streamConnected ? 'Codex 已连接' : status.connected ? '事件连接中' : 'Codex 未连接';
  $('connection-error').hidden = !status.error;
  $('connection-error').textContent = typeof status.error === 'string' ? status.error : status.error?.message || '';
  renderThreads();
  updateControls();
}

async function refreshStatus() {
  const generation = notifications?.generation();
  try {
    const next = await api('/api/status');
    if (generation !== notifications?.generation()) return;
    updateStatus(next);
    notifications?.updateStatus(next, { source: 'http', generation });
  } catch (error) {
    if (generation === notifications?.generation()) updateStatus({ connected: false, error: error.message });
  }
}

function canResumeTask() {
  return Boolean(state && !activeTurn(state) && state.thread?.status?.type !== 'active'
    && state.goal?.status !== 'active' && !goalControl?.pending(selectedId)
    && !queueEditor?.submission(selectedId) && !state.thread?.archived && canResumeTurn(state.turns.get(state.order.at(-1))));
}

function emptyComposer() {
  return !$('prompt').value.trim() && !attachments?.hasImages() && !attachments?.pending() && !fileReferences?.hasFiles() && !pastedTexts?.hasFiles() && !selectedTexts?.hasFiles()
    && !queueEditor?.submission(selectedId)?.retainedCount;
}

function updateControls() {
  if (state) submissions?.observeState(state);
  const active = state && activeTurn(state);
  const stopping = pendingInterrupt();
  const goalPending = goalControl?.pending(selectedId);
  const stoppable = Boolean(active || status.taskStopSupported === true && state?.goal?.status === 'active');
  if (stopConfirmation && (stopConfirmation.target !== state || stopConfirmation.turnId !== (active?.id ?? null) || !stoppable
    || loading || busy || stopping || goalPending?.phase === 'sending' || !status.connected || !streamConnected || managementViewOpen())) clearStopConfirmation();
  const stopArmed = Boolean(stopConfirmation);
  const pendingSubmission = submissions?.pending(selectedId);
  const stopReady = status.connected && streamConnected && !loading && !busy && !stopping && goalPending?.phase !== 'sending';
  const ready = stopReady && !goalPending;
  const configured = Boolean(selectedId) || sessionReady();
  const resume = canResumeTask() && emptyComposer();
  $('send').disabled = !ready || !configured || Boolean(modelPicker?.pending(draftId())) || Boolean(pendingSubmission) || Boolean(messageEditor?.pending(selectedId)) || Boolean(queueEditor?.pending(selectedId)) || Boolean(attachments?.pending()) || Boolean(attachments?.hasImages() && !status.imageInputSupported)
    || Boolean(fileReferences?.hasFiles() && status.fileReferenceInputSupported !== true) || Boolean(pastedTexts?.pending() || pastedTexts?.hasFiles() && status.pastedTextSupported !== true)
    || Boolean(selectedTexts?.hasFiles() && status.selectedTextSupported !== true)
    || (resume ? status.resumeSupported !== true : emptyComposer());
  if (permissionPicker?.pending(draftId())) $('send').disabled = true;
  $('send').classList.toggle('steer', Boolean(active));
  $('send').type = resume ? 'button' : 'submit';
  $('send').setAttribute('aria-label', resume ? '继续任务' : active ? '补充当前任务要求' : '发送消息');
  $('send').setAttribute('aria-busy', String(busy || pendingSubmission?.phase === 'sending'));
  $('send').title = resume ? status.resumeSupported === true ? '继续中断的任务' : '更新工作台服务后可继续任务' : navigation?.sendHint() || 'Enter 发送，Shift + Enter 换行';
  $('send-icon').textContent = resume ? pendingSubmission?.phase === 'sending' ? '…' : '▶' : active ? '↳' : '↑';
  $('stop').hidden = !stoppable && !stopping;
  $('stop').disabled = !stopReady;
  $('stop').setAttribute('aria-label', stopping?.phase === 'sending' ? '正在停止任务' : '停止当前任务');
  $('stop').setAttribute('aria-busy', String(stopping?.phase === 'sending'));
  $('stop').title = stopArmed ? '再按一次 Esc 停止当前任务' : '停止当前任务（连按两次 Esc）';
  $('stop-icon').hidden = stopArmed || stopping?.phase === 'sending';
  $('stop-shortcut').hidden = !stopArmed;
  $('stop-spinner').hidden = stopping?.phase !== 'sending';
  const sendHint = navigation?.sendHint() || 'Enter 发送，Shift + Enter 换行';
  $('composer-hint').textContent = stopArmed ? '再按一次 Esc 停止当前任务' : active ? `运行中，可补充要求 · ${sendHint}` : sendHint;
  $('send-status').textContent = stopping?.phase === 'sending' ? '正在停止…' : busy ? '正在提交…' : loading ? '正在同步…' : !selectedId && newSession?.loading ? '正在读取配置…' : '';
  $('stop-pending').hidden = stopping?.phase !== 'unknown';
  $('stop-pending-message').textContent = stopping?.checking ? '正在核对停止结果…' : stopping?.error || '';
  $('check-stop').disabled = !status.connected || !streamConnected || loading || busy || Boolean(stopping?.checking);
  const unknownSubmission = pendingSubmission?.phase === 'unknown';
  $('submission-pending').hidden = !unknownSubmission;
  $('submission-pending-message').textContent = pendingSubmission?.checking ? '正在核对发送结果…'
    : pendingSubmission?.error || (pendingSubmission?.exhausted ? '尚未找到确认记录，可稍后再次核对。'
      : pendingSubmission?.route === 'resume' ? '继续请求的结果待确认，草稿已保留。' : '上一条消息的发送结果待确认，草稿已保留。');
  $('check-submission').disabled = !ready || Boolean(pendingSubmission?.checking) || status.submissionReconciliationSupported !== true;
  $('check-submission').textContent = pendingSubmission?.exhausted ? '再次核对' : '核对发送结果';
  $('check-submission').title = status.submissionReconciliationSupported === true ? '' : '更新工作台服务后可继续核对；已收到的对话记录仍会自动确认。';
  $('new-thread').disabled = busy;
  const title = state?.thread?.name || threads.find(thread => thread.id === selectedId)?.name || (selectedId ? '新对话' : '新对话');
  $('thread-title').textContent = title;
  document.title = pluginsPage?.isOpen() ? '插件 · AGENTS' : skillsPage?.isOpen() ? '技能 · AGENTS' : `${title} · AGENTS`;
  const cwd = state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd;
  $('thread-cwd').textContent = cwd || '';
  $('context-name').textContent = baseName(cwd) || '工作目录';
  $('context').title = `工作目录：${cwd}`;
  $('welcome-project').textContent = cwd ? `在 ${cwd} 中开始一段对话` : '描述目标，把执行交给 Codex。';
  const model = selectedId ? state?.thread?.model : newSession?.model;
  const effort = selectedId ? state?.thread?.reasoningEffort : newSession?.effort;
  $('model-name').textContent = [status.models?.find(candidate => candidate.id === model)?.displayName || model, effort ? effortLabel(effort) : ''].filter(Boolean).join(' · ');
  $('model-name').title = $('model-name').textContent;
  $('model-name').hidden = !model && !effort;
  $('model-trigger').disabled = busy || loading || !status.connected || !streamConnected || !configured || !status.models?.length
    || Boolean(selectedId && (status.threadModelSettingsSupported !== true || state?.thread?.archived));
  $('model-trigger').title = selectedId && status.threadModelSettingsSupported !== true ? '更新工作台服务后可更改已有对话的模型' : '选择模型与思考力度';
  if (permissionPicker?.pending(draftId())) $('model-trigger').disabled = true;
  modelPicker?.refresh();
  $('permission-label').textContent = permissionText(effectivePermissions());
  $('session-permissions').title = status.threadPermissionsSupported === true ? permissionText(effectivePermissions()) : '更新工作台服务后可选择权限';
  permissionPicker?.refresh();
  $('session-config-error').hidden = Boolean(selectedId) || !newSession?.error;
  $('session-error-text').textContent = newSession?.error ? `目录配置读取失败：${newSession.error}。请重试后发送。` : '';
  $('session-retry').disabled = busy;
  const waiting = state?.thread?.status?.activeFlags?.some(flag => flag === 'waitingOnApproval' || flag === 'waitingOnUserInput');
  $('turn-state').textContent = stopping?.phase === 'sending' ? '正在停止' : loading ? '同步中' : state?.requests.size || waiting ? '等待你处理' : active ? '正在执行' : state?.goal?.status === 'active' ? '目标运行中' : '';
  $('turn-state').classList.toggle('running', Boolean(active && !state?.requests.size));
  for (const requestNode of requestNodes.values()) {
    for (const button of requestNode.querySelectorAll('button')) button.disabled = !ready || requestNode.dataset.busy === 'true' || requestNode.dataset.uncertain === 'true';
  }
  syncHistoryRefresh();
  fileBrowser?.syncContext();
  sessionActions?.syncContext();
  attachments?.syncContext();
  pastedTexts?.syncContext();
  fileReferences?.syncContext();
  skillMentions?.syncContext();
  selectedTexts?.syncContext();
  queueEditor?.syncContext();
  commandMenu?.syncContext();
  terminalPanel?.syncContext();
  notifications?.contextChanged();
  syncReadStateContext();
  skillsPage?.syncContext();
  pluginsPage?.syncContext();
  messageNavigation?.update();
  submissions?.syncContext();
  messageEditor?.syncContext();
  goalControl?.render();
  composerTools?.sync();
}

function sessionReady() {
  return !selectedId && newSession?.cwd === (selectedProject || defaultCwd) && Boolean(newSession.config) && !newSession.loading && !newSession.error;
}

function permissionText(config) {
  if (!config || !config.sandboxMode && !config.approvalPolicy) return '';
  const sandbox = ({ 'danger-full-access': '完全访问', 'workspace-write': '工作区写入', 'read-only': '只读', 'external-sandbox': '外部沙箱' })[config.sandboxMode] || config.sandboxMode;
  const approval = ({ never: '无需审批', 'on-request': '按需审批', untrusted: '不受信任操作需审批', 'on-failure': '失败后请求审批' })[config.approvalPolicy];
  return [sandbox, approval || '审批继承配置'].filter(Boolean).join(' · ');
}

function effectivePermissions() {
  return selectedId ? state?.thread : newSession?.permissionSettings || newSession?.config;
}

function sessionOverrides() {
  if (!sessionReady()) throw new Error('目录配置尚未就绪');
  return {
    ...(newSession.model && newSession.model !== newSession.config.model ? { model: newSession.model } : {}),
    ...(newSession.effort && newSession.effort !== newSession.config.reasoningEffort ? { effort: newSession.effort } : {}),
    ...(newSession.permissionSelection ? { permissionSelection: newSession.permissionSelection,
      ...(newSession.confirmPermission ? { confirmFullAccess: true } : {}) } : {}),
  };
}

async function loadSessionConfig(cwd = selectedProject || defaultCwd) {
  sessionController?.abort();
  if (!status.connected || !streamConnected) { newSession = null; updateControls(); return; }
  const controller = new AbortController();
  sessionController = controller;
  const target = { cwd, config: null, model: '', effort: '', loading: true, error: '' };
  newSession = target;
  updateControls();
  try {
    const config = await api(`/api/session?${new URLSearchParams({ cwd })}`, { signal: controller.signal });
    if (controller.signal.aborted || newSession !== target || selectedId) return;
    target.config = config;
    target.model = config.model || '';
    target.effort = config.reasoningEffort || '';
  } catch (error) {
    if (controller.signal.aborted || newSession !== target) return;
    target.error = error.message;
  } finally {
    if (newSession === target && !controller.signal.aborted) {
      target.loading = false;
      updateControls();
    }
  }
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
  historyScrollTop = $('conversation-scroll').scrollTop;
}

function conversationState() { return historyView || state; }

function navigationTurns() {
  if (!historyView) return state?.turns || new Map();
  const turns = new Map(state.turns);
  for (const [id, historical] of historyView.turns) {
    const live = turns.get(id);
    turns.set(id, historical.itemTailGap && live ? { ...historical,
      items: new Map([...historical.items, ...live.items]),
      order: [...historical.order, ...live.order.filter(itemId => !historical.items.has(itemId))],
    } : historical);
  }
  return turns;
}

function cancelHistoryNavigation(clear = false) {
  historyVersion++;
  historyController?.abort();
  historyController = null;
  historyEvents = [];
  pageBusy = false;
  historyDirection = null;
  historyErrors = { desc: '', asc: '' };
  historyAutoBlocked = false;
  if (historyAutoFrame != null) cancelAnimationFrame(historyAutoFrame);
  historyAutoFrame = null;
  historyScrollTop = $('conversation-scroll').scrollTop;
  $('conversation-scroll').removeAttribute('aria-busy');
  if (clear) historyView = null;
}

function holdConversationViewport() {
  cancelHistoryNavigation();
  pinned = false;
  latestWindow = false;
  readStateController?.rendered({ viewToken: readViewToken, generation: notifications?.generation(), success: false });
}

function clearTurnNodes() {
  for (const view of turnNodes.values()) view.dispose?.();
  turnNodes.clear();
  $('conversation').replaceChildren();
}

function showLatest() {
  const wasHistory = Boolean(historyView);
  cancelHistoryNavigation(true);
  if (wasHistory) clearTurnNodes();
  latestWindow = true;
  pinned = true;
  render();
}

function historyTurnEvent(target, event) {
  const turnId = event.params?.turnId || event.params?.turn?.id;
  return Boolean(target && turnId && target.turns.has(turnId) && !target.turns.get(turnId).itemTailGap);
}

function replayHistorySnapshot(target, snapshot, events) {
  const refreshed = new Set((snapshot.turns || snapshot.thread?.turns || []).map(turn => turn.id));
  // Unchanged historical turns have already received these live events.
  replayAfterSnapshot(target, events.filter(event => historyTurnEvent(target, event)
    && refreshed.has(event.params?.turnId || event.params?.turn?.id)), snapshot.eventCursor);
}

function showMessageInWindow(target, turnId, itemId) {
  if (!target?.turns.get(turnId)?.items.has(itemId)) return false;
  if (conversationState() !== target) {
    historyView = target === state ? null : target;
    clearTurnNodes();
  }
  const index = target.order.indexOf(turnId);
  viewStart = Math.max(0, Math.min(index, target.order.length - MAX_TURNS));
  pinned = false;
  latestWindow = false;
  render();
  const view = turnNodes.get(turnId);
  if (!view) return false;
  view.itemLatest = false;
  view.activityExpanded = true;
  view.itemStart = Math.max(0, target.turns.get(turnId).order.indexOf(itemId));
  view.revision = -1;
  render();
  return true;
}

async function revealMessage(item) {
  if (!state || !status.connected || !streamConnected) return false;
  holdConversationViewport();
  for (const target of [historyView, state]) {
    if (showMessageInWindow(target, item.turnId, item.itemId)) return true;
  }
  const target = state;
  const version = historyVersion;
  const generation = notifications?.generation();
  const controller = new AbortController();
  historyController = controller;
  $('conversation-scroll').setAttribute('aria-busy', 'true');
  const query = new URLSearchParams({ turnId: item.turnId });
  if (item.turnCursor) query.set('turnCursor', item.turnCursor);
  else {
    query.set('descendingOffset', String(item.descendingOffset ?? 0));
    if (item.pageBackwardsCursor) query.set('pageBackwardsCursor', item.pageBackwardsCursor);
  }
  if (item.itemId) query.set('itemId', item.itemId);
  try {
    const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}/navigation-window?${query}`, { signal: controller.signal });
    if (state !== target || version !== historyVersion || controller.signal.aborted || generation !== notifications?.generation()) return false;
    const window = createThreadState(target.id);
    mergeSnapshot(window, { ...snapshot, thread: target.thread, nextCursor: snapshot.olderCursor });
    window.newerCursor = snapshot.newerCursor ?? null;
    replayHistorySnapshot(window, snapshot, historyEvents);
    const destination = snapshot.target;
    if (!destination || !window.turns.get(destination.turnId)?.items.has(destination.itemId)) throw new Error('目标消息暂不可用，请刷新导航后重试。');
    historyView = window;
    clearTurnNodes();
    return showMessageInWindow(window, destination.turnId, destination.itemId);
  } finally {
    if (historyController === controller) {
      historyController = null;
      historyEvents = [];
      $('conversation-scroll').removeAttribute('aria-busy');
    }
  }
}

async function loadHistoryPage(direction, { prefetch = false } = {}) {
  if (!historyView || pageBusy || loading || historyController) return;
  const target = historyView;
  const owner = state;
  const generation = notifications?.generation();
  const version = historyVersion;
  const cursor = direction === 'desc' ? target.nextCursor : target.newerCursor;
  const controller = new AbortController();
  historyController = controller;
  pageBusy = true;
  historyDirection = direction;
  historyErrors[direction] = '';
  render();
  try {
    if (cursor && (direction === 'desc' ? viewStart === 0 : viewStart + MAX_TURNS >= target.order.length)) {
      const query = new URLSearchParams({ cursor, direction });
      const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}/navigation-window?${query}`, { signal: controller.signal });
      if (state !== owner || historyView !== target || version !== historyVersion || controller.signal.aborted || generation !== notifications?.generation()) return;
      if (snapshot.nextCursor === cursor) throw new Error('历史游标没有前进，请重试。');
      const oldLength = target.order.length;
      mergeSnapshot(target, snapshot, { prepend: direction === 'desc' });
      replayHistorySnapshot(target, snapshot, historyEvents);
      if (direction === 'desc') {
        target.nextCursor = snapshot.nextCursor ?? null;
        viewStart += target.order.length - oldLength;
      } else target.newerCursor = snapshot.nextCursor ?? null;
    }
    const scroll = $('conversation-scroll');
    const distance = direction === 'desc' ? scroll.scrollTop : scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
    if (!prefetch || distance <= 64) {
      latestWindow = false;
      pinned = false;
      viewStart = direction === 'desc' ? Math.max(0, viewStart - PAGE_SIZE)
        : Math.min(Math.max(0, target.order.length - MAX_TURNS), viewStart + PAGE_SIZE);
    }
    const anchor = captureAnchor();
    render();
    restoreAnchor(anchor);
  } catch (error) {
    if (!controller.signal.aborted && historyView === target && version === historyVersion) historyErrors[direction] = `记录加载失败：${error.message}`;
  } finally {
    if (historyController === controller) {
      historyController = null;
      historyEvents = [];
      pageBusy = false;
      historyDirection = null;
      if (state === owner && historyView === target) render();
    }
  }
}

function scrollBottom() {
  const scroll = $('conversation-scroll');
  scroll.scrollTop = scroll.scrollHeight;
  historyScrollTop = scroll.scrollTop;
  pinned = true;
  $('jump-bottom').hidden = true;
}

function activityTitle(item, running) {
  switch (item.type) {
    case 'commandExecution': return commandActivityLabel(item, running);
    case 'mcpToolCall': return `${item.server} / ${item.tool}`;
    case 'dynamicToolCall': return item.tool || '调用工具';
    case 'functionCallOutput': return item.name || '工具返回';
    case 'reasoning': return '思考过程';
    case 'plan': return '执行计划';
    case 'collabAgentToolCall': return `Agent · ${item.tool}`;
    case 'subAgentActivity': return `Agent · ${item.agentPath || item.kind}`;
    case 'imageView': return `查看图片 ${baseName(item.path)}`;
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

function renderActivityContent(view, item, turnId, turnStatus) {
  const content = view.content;
  if (item.type === 'mcpToolCall') {
    view.toolResult ||= createMcpResult({ openImage: (source, name) => attachments?.openPreview(source, name, `tool:${item.id}`) });
    view.toolResult.update(item, turnStatus);
    if (view.toolResult.element.parentElement !== content) content.replaceChildren(view.toolResult.element);
    return;
  }
  content.replaceChildren();
  if (item.type === 'reasoning' || item.type === 'plan') {
    const text = node('div', 'message-content');
    markdown(text, itemText(item) || '');
    content.append(text);
    return;
  }
  if (item.command) content.append(node('div', 'tool-command', item.command));
  if (item.cwd) content.append(node('p', 'tool-meta', item.cwd));
  const output = itemOutput(item);
  let text = output;
  if (!text && item.type === 'dynamicToolCall') text = toolText(item.contentItems || item.arguments);
  if (!text && item.type === 'functionCallOutput') text = jsonText(item.output);
  if (!text && item.type === 'collabAgentToolCall') text = [item.prompt, jsonText(item.agentsStates)].filter(Boolean).join('\n\n');
  if (!text && item.type === 'imageView' && item.path) {
    const button = node('button', 'file-change-path', `查看图片 ${baseName(item.path)}`); button.type = 'button';
    button.addEventListener('click', () => fileBrowser.openFile(item.path)); content.append(button);
  }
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

function thinkingHeading(items) {
  const plain = tokens => tokens.map(token => token.type === 'html' ? ''
    : token.items ? plain(token.items) : token.tokens ? plain(token.tokens) : token.text || '').join('');
  for (let index = items.length - 1; index >= 0; index--) {
    const lines = itemText(items[index]).trimEnd().split(/\r?\n/);
    for (let line = lines.length - 1; line >= 0; line--) {
      let text = lines[line].trim();
      while (text.startsWith('<!--')) {
        const end = text.indexOf('-->');
        text = end < 0 ? '' : text.slice(end + 3).trimStart();
      }
      if (!text || '<!--'.startsWith(text)) continue;
      const heading = plain(marked.lexer(text)).trim();
      if (heading) return heading;
    }
  }
  return '思考中';
}

function disposeItemView(view) {
  view.userText?.dispose();
  view.compaction?.dispose();
  view.textStream?.dispose();
  view.textFade?.dispose();
  textRepaints.delete(view.repaintText);
  for (const action of view.codeActions || []) { action.update(null); action.highlight?.dispose(); }
}

function displayMessageText(item, itemView, view, owner, streaming) {
  const text = itemText(item);
  if (!streaming || item.type !== 'agentMessage' || item.phase === 'commentary' || motionPreference.matches) {
    itemView.textStream?.dispose(); itemView.textStream = null;
    textRepaints.delete(itemView.repaintText);
    return text;
  }
  const streamId = `${owner.id}:${item.id}`;
  if (!itemView.textStream) {
    itemView.textStream = new StreamingText(text, streamId, true);
    itemView.repaintText = () => {
      if (itemView.updatingText) return;
      itemView.revision = view.revision = -1;
      if (view.context?.render) view.context.render(); else scheduleRender();
    };
    itemView.textStream.subscribe(itemView.repaintText);
    textRepaints.add(itemView.repaintText);
  } else if (itemView.textStream.source !== text || itemView.textStream.streamId !== streamId) {
    // Input changes can publish synchronously. The current render consumes that
    // snapshot; only later frame publications need to request another render.
    itemView.updatingText = true;
    try { itemView.textStream.update(text, streamId, true); }
    finally { itemView.updatingText = false; }
  }
  const snapshot = itemView.textStream.getSnapshot();
  return snapshot.streamId === streamId && text.startsWith(snapshot.source) ? snapshot.text : text;
}

function makeItemView(item, turnId, context) {
  const holdViewport = context?.holdViewport || holdConversationViewport;
  if (item.type === 'userMessage') {
    const element = node('article', 'message user');
    const content = node('div', 'message-user-content');
    const actions = createMessageActions({ role: 'user', showNotice });
    const codeActions = [];
    const userText = createUserMessageText({ holdViewport,
      renderText: (body, text) => markdown(body, text, context?.readOnly ? { cwd: context.owner?.thread?.cwd } : undefined, { role: 'user', actions: codeActions }),
    });
    element.dataset.itemId = item.id;
    element.setAttribute('aria-label', '你的消息');
    element.append(content, actions.element);
    return { element, type: item.type, content, actions, userText, codeActions, revision: -1 };
  }
  if (item.type === 'agentMessage' || item.type === 'plan') {
    const element = node('article', 'message agent');
    const content = node('div', 'message-content');
    element.dataset.itemId = item.id;
    const actions = createMessageActions({ role: item.type === 'plan' ? 'plan' : 'assistant', showNotice });
    let plan;
    if (item.type === 'plan') {
      element.classList.toggle('message-plan', true);
      const header = node('div', 'message-plan-header');
      const planTitle = node('span', 'message-plan-title', '计划');
      const controls = node('div', 'message-plan-controls');
      const planOpen = node('button', 'message-plan-open'), planDownload = node('button', 'message-plan-download');
      planOpen.type = planDownload.type = 'button';
      planOpen.setAttribute('aria-label', '在侧栏打开计划'); planOpen.title = '在侧栏打开计划';
      planOpen.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M12 3v14"/></svg>';
      planDownload.setAttribute('aria-label', '下载计划'); planDownload.title = '下载计划';
      planDownload.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M10 3v9m-3-3 3 3 3-3M4 13v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3"/></svg>';
      const preview = node('div', 'message-plan-preview');
      content.inert = true; content.setAttribute('aria-hidden', 'true');
      const planPreviewOpen = node('button', 'message-plan-preview-open'); planPreviewOpen.type = 'button';
      planPreviewOpen.setAttribute('aria-label', '查看完整计划');
      const planFooter = node('div', 'message-plan-footer'); planFooter.hidden = true;
      controls.append(planDownload, actions.element, planOpen); header.append(planTitle, controls);
      const card = node('div', 'message-plan-card');
      preview.append(content, planPreviewOpen); card.append(header, preview); element.append(card, planFooter);
      plan = { planTitle, planOpen, planDownload, planPreviewOpen, planFooter };
      const open = () => fileBrowser.openPlan(plan.planKey, plan.planText, { cwd: plan.planCwd });
      planOpen.addEventListener('click', open); planPreviewOpen.addEventListener('click', open);
      planDownload.addEventListener('click', () => {
        const url = URL.createObjectURL(new Blob([plan.planText], { type: 'text/markdown;charset=utf-8' }));
        const link = document.createElement('a'); link.href = url; link.download = 'PLAN.md'; link.click(); URL.revokeObjectURL(url);
      });
    } else element.append(content, actions.element);
    let more;
    if (item.type === 'agentMessage' && !context?.readOnly) {
      more = node('button', 'message-more', '⋯'); more.type = 'button'; more.hidden = true;
      more.setAttribute('aria-label', '更多回答操作'); more.setAttribute('aria-haspopup', 'menu');
      more.setAttribute('aria-expanded', 'false'); more.title = '更多操作';
      more.addEventListener('click', () => navigation?.openTurnMenu(state?.thread, turnId, more));
      actions.element.append(more);
    }
    return { element, type: item.type, content, actions, more, plan, ...plan, codeActions: [], revision: -1 };
  }
  if (item.type === 'webSearch') {
    const element = node('div', 'web-search-activity'); element.dataset.itemId = item.id;
    const icon = node('span', 'web-search-icon'); icon.setAttribute('aria-hidden', 'true');
    const status = activityStatusLabel('web-search-label');
    element.append(icon, status.element);
    return { element, type: item.type, title: status.label, highlight: status.highlight };
  }
  if (item.type === 'fileChange') {
    const patch = createFileChanges({ openFile: (path, options) => fileBrowser.openFile(path, options), showNotice, holdViewport });
    patch.element.dataset.itemId = item.id;
    return { element: patch.element, type: item.type, patch };
  }
  if (item.type === 'commandExecution') {
    const command = createCommandActivity({ openFile: path => fileBrowser.openFile(path), showNotice,
      fullOutput: () => showFullOutput(turnId, item.id, context?.loadOutput), holdViewport });
    command.element.dataset.itemId = item.id;
    return { element: command.element, type: item.type, command, revision: -1 };
  }
  if (item.type === 'collabAgentToolCall' || item.type === 'subAgentActivity') {
    const agent = createAgentActivity(item.type, { holdViewport,
      canOpenAgent: id => agentPreview?.canOpen(id), openAgent: (id, name, trigger) => agentPreview?.open(id, name, trigger) });
    agent.element.dataset.itemId = item.id;
    return { element: agent.element, type: item.type, agent, revision: -1 };
  }
  if (item.type === 'contextCompaction') {
    const compaction = createContextCompaction();
    compaction.element.dataset.itemId = item.id;
    return { element: compaction.element, type: item.type, compaction };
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
    const turn = (context?.owner || conversationState())?.turns.get(turnId), current = turn?.items.get(item.id);
    if (element.open && current && (view.contentRevision !== current.revision || view.contentTurnStatus !== turn.status)) {
      renderActivityContent(view, current, turnId, turn.status);
      view.contentRevision = current.revision;
      view.contentTurnStatus = turn.status;
    }
  });
  return view;
}

function renderTurn(turn, view) {
  const owner = view.context?.owner || state;
  for (const itemView of view.items.values()) {
    const item = turn.items.get(itemView.element.dataset.itemId);
    if (item?.type === 'userMessage') {
      itemView.actions.update(messageCopyText(item, turn.status));
      if (!view.context?.readOnly) messageEditor?.updateItem(itemView, item, turn.id, owner?.id);
    }
  }
  const blocked = Boolean(owner?.requests.size || owner?.thread?.status?.activeFlags?.some(flag => ['waitingOnApproval', 'waitingOnUserInput'].includes(flag)));
  const fileApprovals = new Set([...owner.requests.values()].filter(request => request.method === 'item/fileChange/requestApproval').map(request => request.params.itemId));
  const sameApprovals = view.fileApprovals?.size === fileApprovals.size && [...fileApprovals].every(id => view.fileApprovals.has(id));
  if (view.revision === turn.revision && view.blocked === blocked && sameApprovals && view.agentIdentityRevision === agentIdentityRevision) return;
  const presentation = turnPresentation(turn, blocked);
  agentPreview?.hydrate(turn.id, presentation.activity);
  const agents = agentNames(presentation.activity, agentPreview?.identities);
  if (view.itemLatest) view.itemStart = Math.max(0, turn.order.length - MAX_ITEMS);
  const fixedItems = [...presentation.users, ...presentation.plans];
  const itemIds = [...new Set([...fixedItems.map(item => item.id), ...turn.order.slice(view.itemStart, view.itemStart + MAX_ITEMS)])]
    .filter(id => {
      const item = turn.items.get(id);
      return item.type !== 'reasoning' && (item.type !== 'plan' || presentation.plans.includes(item))
        && (item.type !== 'webSearch' || Boolean(item.query?.trim()))
        && (item.type !== 'fileChange' || fileChanges(item).length > 0);
    });
  const visible = new Set(itemIds);
  for (const [id, itemView] of view.items) {
    if (!visible.has(id)) { disposeItemView(itemView); itemView.element.remove(); view.items.delete(id); }
  }
  const partial = turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded;
  view.hasEarlierItems = Boolean(view.itemStart > 0 || turn.itemNextCursor || partial);
  view.itemHistory.hidden = !view.hasEarlierItems;
  view.itemHistorySpinner.hidden = !view.itemPageBusy;
  view.itemHistoryNote.textContent = view.itemPageBusy ? '正在加载更早活动…' : view.itemError || '';
  view.itemHistoryNote.classList.toggle('sr-only', view.itemPageBusy);
  view.itemHistoryRetry.hidden = !view.itemError;
  view.itemHistoryRetry.disabled = view.itemPageBusy;
  view.itemLatestButton.hidden = !turn.itemTailGap && view.itemStart + MAX_ITEMS >= turn.order.length;
  view.itemLatestButton.textContent = turn.itemTailGap ? '查看最新记录 ↓' : '查看本轮最新活动 ↓';
  for (const itemId of itemIds) {
    const item = turn.items.get(itemId);
    let itemView = view.items.get(itemId);
    if (itemView && itemView.type !== item.type) { disposeItemView(itemView); itemView.element.remove(); view.items.delete(itemId); itemView = null; }
    if (!itemView) {
      itemView = makeItemView(item, turn.id, view.context);
      view.items.set(itemId, itemView);
    }
    itemView.element.classList.toggle('is-answer', itemId === presentation.assistant?.id);
    itemView.actions?.update(item.type === 'agentMessage' && !presentation.copyIds.has(itemId) ? null : messageCopyText(item, turn.status));
    if (itemView.plan) {
      const ready = messageCopyText(item, turn.status) !== null;
      Object.assign(itemView.plan, { planKey: `${owner.id}:${turn.id}`, planText: itemText(item), planCwd: owner.thread?.cwd });
      itemView.planTitle.textContent = item._complete || !isRunning(turn.status) ? '计划' : '正在撰写计划';
      itemView.planOpen.hidden = itemView.planPreviewOpen.hidden = itemView.planDownload.hidden = !ready;
      const planOpened = fileBrowser.isPlanOpen(itemView.plan.planKey);
      itemView.element.classList.toggle('is-open', planOpened);
      const openLabel = planOpened ? '关闭计划侧栏' : '在侧栏打开计划';
      itemView.planOpen.setAttribute('aria-label', openLabel); itemView.planOpen.title = openLabel;
      itemView.planOpen.setAttribute('aria-expanded', String(planOpened));
      itemView.element.classList.toggle('is-writing', isRunning(turn.status) && !item._complete);
      fileBrowser.updatePlan(itemView.plan.planKey, itemText(item));
    }
    if (itemView.more) {
      itemView.more.hidden = itemId !== presentation.assistant?.id || !presentation.copyIds.has(itemId);
      itemView.actions.element.hidden = !itemView.actions.hasText && itemView.more.hidden;
    }
    if (item.type === 'userMessage' && !view.context?.readOnly) messageEditor?.updateItem(itemView, item, turn.id, owner?.id);
    if (item.type === 'webSearch') {
      const running = presentation.searchRunningId === itemId;
      const label = webSearchLabel(item, running);
      itemView.title.textContent = label; itemView.highlight.textContent = label;
      itemView.element.title = label;
      itemView.element.classList.toggle('is-running', running && !blocked);
      continue;
    }
    if (item.type === 'fileChange') {
      itemView.patch.update(item, turn.status, fileApprovals.has(item.id));
      continue;
    }
    if (item.type === 'commandExecution') {
      itemView.command.update(item, turn.status);
      continue;
    }
    if (itemView.agent) {
      itemView.agent.update(item, turn.status, agents, blocked);
      continue;
    }
    if (itemView.compaction) {
      itemView.compaction.update(item, turn.status, () => {
        view.revision = -1;
        if (view.context?.render) view.context.render(); else scheduleRender(true);
      });
      continue;
    }
    if (itemView.revision === item.revision && itemView.turnStatus === turn.status) continue;
    if (item.type === 'userMessage') {
      const renderText = text => { itemView.userText.update(text); return itemView.userText.element; };
      if (attachments) attachments.renderMessage(itemView.content, item, renderText);
      else itemView.content.replaceChildren(renderText(itemText(item)));
    }
    else if (item.type === 'agentMessage' || item.type === 'plan') {
      const streaming = !item._complete && !['completed', 'interrupted', 'failed'].includes(turn.status);
      const animate = streaming && !motionPreference.matches;
      if (animate) itemView.textFade ||= createTextFade(itemView.content);
      markdown(itemView.content, displayMessageText(item, itemView, view, owner, streaming), view.context?.readOnly ? { cwd: owner.thread?.cwd } : undefined, {
        actions: itemView.codeActions,
        streaming,
        fade: itemView.textFade, animate,
        adaptive: item.type === 'agentMessage' && item.phase !== 'commentary',
      });
      if (item.type === 'plan' && !view.context?.readOnly && (turn.status === 'completed' || isRunning(turn.status) && item._complete) && messageCopyText(item, turn.status) !== null) {
        const button = node('button', 'implement-plan', '实现此计划'); button.type = 'button';
        button.addEventListener('click', () => implementPlan(itemText(item))); itemView.planFooter.replaceChildren(button); itemView.planFooter.hidden = false;
      } else if (itemView.planFooter) {
        itemView.planFooter.replaceChildren(); itemView.planFooter.hidden = true;
      }
    }
    else {
      itemView.title.textContent = activityTitle(item, isRunning(turn.status));
      itemView.title.title = itemView.title.textContent;
      const itemStatus = statusText(item);
      itemView.badge.textContent = itemStatus === '进行中' && !isRunning(turn.status)
        ? turn.status === 'interrupted' ? '已停止' : '已结束' : itemStatus;
      itemView.badge.classList.toggle('running', isRunning(turn.status) && !item._complete && !['completed', 'failed', 'declined'].includes(item.status));
      if (itemView.element.open) {
        renderActivityContent(itemView, item, turn.id, turn.status);
        itemView.contentRevision = item.revision;
        itemView.contentTurnStatus = turn.status;
      }
    }
    itemView.revision = item.revision;
    itemView.turnStatus = turn.status;
  }
  renderTurnLayout(turn, view, presentation, visible);
  view.result.textContent = turn.status === 'interrupted' ? '已停止，可以继续发消息。' : turn.status === 'failed' ? `执行失败${turn.error?.message ? `：${turn.error.message}` : ''}` : turn.error?.message || '';
  view.result.classList.toggle('error', turn.status === 'failed' || Boolean(turn.error));
  view.revision = turn.revision;
  view.blocked = blocked;
  view.fileApprovals = fileApprovals;
  view.agentIdentityRevision = agentIdentityRevision;
}

function placeTurnNodes(parent, elements) {
  const keep = new Set(elements);
  for (const [index, element] of elements.entries()) {
    if (parent.children[index] !== element) parent.insertBefore(element, parent.children[index] || null);
  }
  for (const child of [...parent.children]) if (!keep.has(child)) child.remove();
}

function activityStatusLabel(className) {
  const element = node('span', `reasoning-label ${className}`), label = node('span');
  const shimmer = node('span', 'reasoning-shimmer'), highlight = node('span', 'reasoning-highlight');
  shimmer.setAttribute('aria-hidden', 'true'); shimmer.append(highlight); element.append(label, shimmer);
  return { element, label, highlight };
}

function renderTurnLayout(turn, view, presentation, visible) {
  if (!view.activity) {
    const element = node('section', 'turn-activity');
    const toggle = node('button', 'turn-activity-toggle'); toggle.type = 'button';
    const body = node('div', 'turn-activity-body');
    element.append(toggle, body);
    toggle.addEventListener('click', () => {
      (view.context?.holdViewport || holdConversationViewport)();
      view.activityExpanded = toggle.getAttribute('aria-expanded') !== 'true';
      view.revision = -1; renderTurn(turn, view);
      if (!view.context?.readOnly) scheduleHistoryAutofill();
    });
    view.activity = { element, toggle, body };
    view.toolGroups = new Map();
    view.thinking = node('div', 'reasoning is-running turn-thinking');
    view.thinking.setAttribute('role', 'status');
    view.thinkingStatus = activityStatusLabel('activity-group-label');
    view.thinking.append(view.thinkingStatus.element);
  }
  const thinking = thinkingHeading(presentation.reasoning);
  const nodes = items => items.filter(item => visible.has(item.id)).map(item => view.items.get(item.id).element);
  const activeGroups = new Set(), activityNodes = [];
  for (const unit of presentation.units) {
    const items = unit.items.filter(item => visible.has(item.id));
    if (!items.length) continue;
    if (unit.kind !== 'tools') { activityNodes.push(...nodes(items)); continue; }
    if (unit.standalone) {
      activityNodes.push(...nodes(items)); continue;
    }
    const label = unit.state.kind === 'thinking' ? thinking : toolGroupLabel(unit.items, unit.state.item, turn.status);
    activeGroups.add(unit.key);
    let group = view.toolGroups.get(unit.key);
    if (!group) {
      const element = node('details', 'activity-group');
      const summary = node('summary'), status = activityStatusLabel('activity-group-label'), body = node('div', 'activity-group-body');
      summary.addEventListener('click', view.context?.holdViewport || holdConversationViewport);
      element.addEventListener('toggle', () => {
        for (const item of view.items.values()) { item.patch?.restoreViewport(); item.command?.restoreViewport(); }
      });
      summary.append(status.element);
      element.append(summary, body); group = { element, summary, label: status.label, highlight: status.highlight, body }; view.toolGroups.set(unit.key, group);
    }
    group.label.textContent = label;
    group.highlight.textContent = label;
    group.summary.title = label;
    group.summary.setAttribute('aria-label', label);
    group.element.classList.toggle('is-running', unit.state.kind !== 'summary');
    group.element.classList.toggle('has-file-changes', items.some(item => item.type === 'fileChange'));
    group.element.dataset.state = unit.state.kind;
    placeTurnNodes(group.body, nodes(items));
    activityNodes.push(group.element);
  }
  for (const [id, group] of view.toolGroups) {
    if (!activeGroups.has(id)) { group.element.remove(); view.toolGroups.delete(id); }
  }
  const { element, toggle, body } = view.activity;
  const canCollapse = presentation.collapseActivity && (presentation.activity.length > 0 || view.hasEarlierItems);
  const collapsed = canCollapse && view.activityExpanded !== true;
  toggle.hidden = !canCollapse;
  toggle.textContent = Number.isFinite(turn.durationMs) && turn.durationMs >= 1000
    ? `工作了 ${Math.round(turn.durationMs / 1000)} 秒` : '工作过程';
  toggle.setAttribute('aria-expanded', String(!collapsed));
  body.hidden = collapsed;
  element.classList.toggle('is-collapsible', canCollapse);
  element.hidden = !activityNodes.length && !(view.hasEarlierItems && canCollapse);
  placeTurnNodes(body, activityNodes);
  view.itemHistory.hidden = !view.hasEarlierItems || collapsed;
  view.thinking.hidden = !presentation.showThinking;
  view.thinkingStatus.label.textContent = thinking;
  view.thinkingStatus.highlight.textContent = thinking;
  view.thinking.title = thinking;
  placeTurnNodes(view.element, [view.itemHistory, view.itemLatestButton, ...nodes(presentation.users), element,
    ...nodes(presentation.assistant ? [presentation.assistant] : []),
    ...nodes(presentation.post), ...nodes(presentation.plans), view.thinking, view.result]);
  for (const item of view.items.values()) { item.patch?.restoreViewport(); item.command?.restoreViewport(); }
}

function makeTurnView(id, context) {
  const element = node('section', 'turn'); element.dataset.turnId = id;
  const result = node('div', 'turn-result'), itemHistory = node('div', 'item-history');
  const itemHistorySpinner = node('span', 'history-spinner'); itemHistorySpinner.setAttribute('aria-hidden', 'true');
  const itemHistoryNote = node('span'); itemHistoryNote.setAttribute('role', 'status');
  const itemHistoryRetry = node('button', 'text-button', '重试'); itemHistoryRetry.type = 'button';
  itemHistory.append(itemHistorySpinner, itemHistoryNote, itemHistoryRetry);
  const itemLatestButton = node('button', 'text-button item-history', '查看本轮最新活动 ↓'); itemLatestButton.type = 'button';
  element.append(itemHistory, itemLatestButton, result);
  const view = { element, result, itemHistory, itemHistorySpinner, itemHistoryNote, itemHistoryRetry, itemLatestButton,
    itemLatest: true, itemStart: 0, itemPageBusy: false, itemError: '', items: new Map(), revision: -1, context };
  view.dispose = () => { for (const item of view.items.values()) disposeItemView(item); };
  itemHistoryRetry.addEventListener('click', () => {
    if (context?.earlier) context.earlier(id);
    else { historyAutoBlocked = false; loadEarlierItems(id, view); }
  });
  itemLatestButton.addEventListener('click', () => {
    if (!context?.readOnly && conversationState()?.turns.get(id)?.itemTailGap) { showLatest(); return; }
    view.itemLatest = true; view.revision = -1;
    context?.render ? context.render() : render();
  });
  return view;
}

function renderAgentTranscript(owner, views, actions) {
  const container = actions.container;
  for (const [id, view] of views) if (!owner.turns.has(id)) { view.dispose?.(); view.element.remove(); views.delete(id); }
  const context = { owner, readOnly: true, holdViewport: actions.holdViewport, earlier: actions.earlier, loadOutput: actions.fullOutput,
    render: actions.render };
  for (const [index, id] of owner.order.entries()) {
    let view = views.get(id);
    if (!view) { view = makeTurnView(id, context); views.set(id, view); }
    if (container.children[index] !== view.element) container.insertBefore(view.element, container.children[index] || null);
    renderTurn(owner.turns.get(id), view);
  }
  return views;
}

function render() {
  agentPreview?.context({ threadId: state?.id, supported: status.agentPreviewSupported === true });
  const display = conversationState();
  const follow = !historyView && pinned && latestWindow;
  const anchor = follow ? null : captureAnchor();
  if (display && latestWindow && !historyView) viewStart = Math.max(0, display.order.length - MAX_TURNS);
  const ids = display ? visibleTurnIds(display, viewStart, MAX_TURNS) : [];
  const visible = new Set(ids);
  for (const [id, view] of turnNodes) {
    if (!visible.has(id)) { view.dispose?.(); view.element.remove(); turnNodes.delete(id); }
  }
  let position = 0;
  for (const id of ids) {
    let view = turnNodes.get(id);
    if (!view) {
      view = makeTurnView(id);
      turnNodes.set(id, view);
    }
    if (follow && !view.itemLatest) { view.itemLatest = true; view.revision = -1; }
    if ($('conversation').children[position] !== view.element) $('conversation').insertBefore(view.element, $('conversation').children[position] || null);
    renderTurn(display.turns.get(id), view);
    position++;
  }
  const goalMessages = goalControl?.messages(display?.id).filter(message => message.afterTurnId ? visible.has(message.afterTurnId) : !display.nextCursor && (!ids.length || ids[0] === display.order[0])) || [];
  for (const [message, view] of goalMessageNodes) if (!goalMessages.includes(message)) {
    view.userText.dispose();
    for (const action of view.codeActions) { action.update(null); action.highlight?.dispose(); }
    view.element.remove(); goalMessageNodes.delete(message);
  }
  const goalAnchors = new Map();
  for (const message of goalMessages) {
    let view = goalMessageNodes.get(message);
    if (!view) {
      const element = node('section', 'turn goal-submission');
      const article = node('article', 'message user'); article.setAttribute('aria-label', '你的目标');
      const content = node('div', 'message-user-content');
      const codeActions = [];
      const userText = createUserMessageText({ holdViewport: holdConversationViewport,
        renderText: (body, text) => markdown(body, text, undefined, { role: 'user', actions: codeActions }),
      }); userText.update(message.text);
      content.append(userText.element);
      const actions = createMessageActions({ role: 'user', showNotice }); actions.update(message.text);
      article.append(content, actions.element); element.append(article);
      view = { element, userText, codeActions }; goalMessageNodes.set(message, view);
    }
    const { element } = view;
    const anchor = goalAnchors.get(message.afterTurnId) || turnNodes.get(message.afterTurnId)?.element;
    $('conversation').insertBefore(element, anchor ? anchor.nextSibling : $('conversation').firstChild);
    goalAnchors.set(message.afterTurnId, element);
  }
  $('welcome').hidden = Boolean(selectedId && (loading || ids.length || goalMessages.length));
  const earlierBusy = pageBusy && historyDirection === 'desc', newerBusy = pageBusy && historyDirection === 'asc';
  $('history-controls').hidden = !display || !(earlierBusy || historyErrors.desc);
  $('history-loading').hidden = !earlierBusy;
  $('history-note').textContent = earlierBusy ? '正在加载更早记录…' : historyErrors.desc;
  $('history-note').classList.toggle('sr-only', earlierBusy);
  $('retry-history').hidden = !historyErrors.desc;
  $('retry-history').disabled = pageBusy || loading;
  $('history-end').hidden = !display || !historyView && viewStart + MAX_TURNS >= display.order.length;
  $('history-newer-loading').hidden = !newerBusy;
  $('history-newer-note').textContent = newerBusy ? '正在加载更新记录…' : historyErrors.asc;
  $('history-newer-note').classList.toggle('sr-only', newerBusy);
  $('retry-newer-history').hidden = !historyErrors.asc;
  $('retry-newer-history').disabled = pageBusy || loading;
  $('jump-bottom').hidden = !historyView && pinned && latestWindow;
  renderRequests();
  updateControls();
  if (follow) scrollBottom(); else restoreAnchor(anchor);
  commitReadState();
  messageNavigation?.update();
  scheduleHistoryAutofill();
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
  const mobile = isMobileLayout();
  open = mobile && Boolean(open);
  const wasOpen = document.body.classList.contains('menu-open');
  const active = document.activeElement;
  const sidebar = $('sidebar');
  if (open && !wasOpen) menuReturnFocus = active;
  if (open !== wasOpen || !open) {
    navigation?.closeMenu();
    navigation?.closeActivityOptions();
  }
  document.body.classList.toggle('menu-open', open);
  $('nav-backdrop').hidden = !open;
  $('open-menu').setAttribute('aria-expanded', String(open));
  for (const id of ['conversation-main', 'skills-page', 'plugins-page']) $(id).inert = open || $(id).hidden;
  for (const id of ['files-pane', 'files-backdrop']) $(id).inert = open || $('conversation-main').hidden;
  $('skip-link').inert = open;
  sidebar.inert = mobile && !open;
  if (open) {
    sidebar.setAttribute('role', 'dialog');
    sidebar.setAttribute('aria-modal', 'true');
    if (!wasOpen) $('close-menu').focus();
  } else {
    sidebar.removeAttribute('role');
    sidebar.removeAttribute('aria-modal');
    const lostFocus = wasOpen && active === document.body && !document.querySelector('dialog[open]');
    if (lostFocus || (sidebar.contains(active) || active === $('nav-backdrop')) && (mobile || !active.getClientRects().length)) {
      const target = [menuReturnFocus, $('open-menu'), $('toggle-sidebar')].find(element =>
        element?.isConnected && element.getClientRects().length && !element.closest('[inert], [hidden]'));
      target?.focus({ preventScroll: true });
    }
    menuReturnFocus = null;
  }
}

function trapMenuFocus(event) {
  if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
    || !document.body.classList.contains('menu-open') || document.querySelector('dialog[open]')) return;
  const items = [...$('sidebar').querySelectorAll('a[href], button, input, textarea, select, [tabindex]')]
    .filter(element => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length && !element.closest('[inert]'));
  const target = event.shiftKey ? items.at(-1) : items[0];
  if (document.activeElement === (event.shiftKey ? items[0] : items.at(-1))) {
    event.preventDefault();
    target?.focus();
  }
}

function stopHistoryRefresh(abortRead = false) {
  if (historyTimer !== null) clearTimeout(historyTimer);
  historyTimer = null;
  if (abortRead && backgroundReading) { loadController?.abort(); backgroundReading = false; }
}

function syncHistoryRefresh() {
  const eligible = () => !managementViewOpen() && status.connected && streamConnected && !document.hidden && state?.liveUpdates === false
    && !state?.thread?.archived;
  if (!eligible()) { stopHistoryRefresh(true); return; }
  if (historyTimer !== null || loading || backgroundReading || busy || interruptions.has(selectedId) || pageBusy || [...turnNodes.values()].some(view => view.itemPageBusy)) return;
  const target = state;
  historyTimer = setTimeout(async () => {
    historyTimer = null;
    if (state !== target || !eligible()) return;
    // External owners may update the shared queue without notifying this
    // app-server connection, including while their conversation is idle.
    await Promise.allSettled([
      target.thread?.status?.type === 'active' || target.goal?.status === 'active' ? readCurrent({ background: true }) : null,
      sessionActions?.refreshQueue(),
    ]);
    syncHistoryRefresh();
  }, 2500);
}

async function selectThread(id, { preserveView = false } = {}) {
  clearStopConfirmation();
  if (!preserveView) closeManagementViews();
  if (selectedId === id) {
    selectionVersion++;
    readViewToken = readStateController?.beginView({ threadId: id, readState: state?.thread?.readState });
    readProof = null;
    menu(false);
    await readCurrent({ resetWindow: true });
    return;
  }
  sessionController?.abort();
  newSession = null;
  modelPicker?.close();
  permissionPicker?.close();
  stopHistoryRefresh(true);
  saveDraft();
  selectionVersion++;
  loadController?.abort();
  cancelHistoryNavigation(true);
  selectedId = id;
  const cwd = threads.find(thread => thread.id === id)?.cwd;
  if (cwd) selectedProject = cwd === defaultCwd || projects.some(project => project.path === cwd) ? cwd : defaultCwd;
  storageSet('agents:selected', id);
  storageSet('agents:selection', JSON.stringify({ type: 'thread', id }));
  if (window.history && window.location) {
    const url = new URL(window.location.href); url.searchParams.set('thread', id); window.history.replaceState(null, '', url);
  }
  state = createThreadState(id);
  readViewToken = readStateController?.beginView({ threadId: id, readState: threads.find(thread => thread.id === id)?.readState });
  readProof = null;
  viewStart = 0;
  latestWindow = true;
  pinned = true;
  clearTurnNodes();
  requestNodes.clear();
  $('requests').replaceChildren();
  restoreDraft();
  menu(false);
  renderThreads();
  await readCurrent({ resetWindow: true });
}

function selectProject(path, { preserveView = false } = {}) {
  if (!path) return;
  clearStopConfirmation();
  if (!preserveView) closeManagementViews();
  if (!selectedId && selectedProject === path) { menu(false); return newSession?.cwd === path ? undefined : loadSessionConfig(path); }
  modelPicker?.close();
  permissionPicker?.close();
  stopHistoryRefresh(true);
  saveDraft();
  selectionVersion++;
  loadController?.abort();
  cancelHistoryNavigation(true);
  state = null;
  readViewToken = readStateController?.beginView();
  readProof = null;
  selectedId = null;
  selectedProject = path;
  loading = false;
  bufferedEvents = [];
  viewStart = 0;
  latestWindow = true;
  pinned = true;
  clearTurnNodes();
  requestNodes.clear();
  $('requests').replaceChildren();
  storageSet('agents:selected', '');
  storageSet('agents:selection', JSON.stringify({ type: 'project', path }));
  if (window.history && window.location) {
    const url = new URL(window.location.href); url.searchParams.delete('thread'); window.history.replaceState(null, '', url);
  }
  restoreDraft();
  menu(false);
  renderThreads();
  render();
  $('prompt').focus();
  return loadSessionConfig(path);
}

async function restoreSelection({ preserveView = false } = {}) {
  let saved;
  try { saved = JSON.parse(storageGet('agents:selection') || 'null'); } catch {}
  if (!saved) {
    const id = storageGet('agents:selected');
    if (id) saved = { type: 'thread', id };
  }
  if (saved?.type === 'thread' && saved.id) return selectThread(saved.id, { preserveView });
  if (saved?.type === 'project' && (saved.path === defaultCwd || projects.some(project => project.path === saved.path))) return selectProject(saved.path, { preserveView });
  return selectProject(defaultCwd, { preserveView });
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

function resetConversationHistory(id, keepRead = false) {
  if (state?.id !== id) return;
  if (!keepRead) loadController?.abort();
  cancelHistoryNavigation(true);
  const thread = state.thread, settingsRevision = state.settingsRevision;
  Object.assign(state, createThreadState(id), { thread, settingsRevision });
  clearTurnNodes(); requestNodes.clear(); $('requests').replaceChildren();
  if (!keepRead) bufferedEvents = [];
  viewStart = 0; latestWindow = pinned = true;
  messageNavigation?.refresh();
}

async function readCurrent({ resetWindow = false, background = false } = {}) {
  if (!selectedId) return;
  if (background && (loading || backgroundReading || busy || pageBusy || [...turnNodes.values()].some(view => view.itemPageBusy))) return;
  if (resetWindow) {
    const wasHistory = Boolean(historyView);
    cancelHistoryNavigation(true);
    if (wasHistory) clearTurnNodes();
  }
  const target = state;
  const generation = notifications?.generation();
  const viewToken = readViewToken;
  readProof = null;
  readStateController?.rendered({ viewToken, generation, success: false });
  loadController?.abort();
  const controller = new AbortController();
  loadController = controller;
  backgroundReading = background;
  if (!background) loading = true;
  bufferedEvents = [];
  updateControls();
  try {
    const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}`, { signal: controller.signal });
    if (state !== target || controller.signal.aborted || generation !== notifications?.generation()) return;
    if (snapshot.thread?.archived) {
      const cwd = snapshot.thread.cwd;
      selectProject(cwd === defaultCwd || projects.some(project => project.path === cwd) ? cwd : defaultCwd,
        { preserveView: managementViewOpen() });
      showNotice('这段对话已归档，可从侧栏“已归档”恢复后继续。');
      queueListRefresh();
      return;
    }
    const turns = snapshot.turns || snapshot.thread?.turns || [];
    if (target.historyRevision !== undefined && snapshot.historyRevision !== undefined && target.historyRevision !== snapshot.historyRevision) resetConversationHistory(target.id, true);
    if (target.order.length && turns.length && !turns.some(turn => target.turns.has(turn.id))) {
      Object.assign(target, createThreadState(target.id), { settingsRevision: target.settingsRevision });
      requestNodes.clear();
      $('requests').replaceChildren();
      if (!historyView) {
        clearTurnNodes();
        viewStart = 0;
        latestWindow = true;
        pinned = true;
      }
    }
    const itemWindows = [...turnNodes].map(([id, view]) => ({ id, view, items: target.turns.get(id)?.items }));
    mergeSnapshot(target, snapshot);
    for (const { id, view, items } of historyView ? [] : itemWindows) {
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
    if (historyView) {
      const order = [...historyView.order];
      for (const turn of turns) {
        const historical = historyView.turns.get(turn.id);
        if (!historical) continue;
        if (historical.itemTailGap || historical.order.length && turn.items?.length && !turn.items.some(item => historical.items.has(item.id))) {
          // The refreshed live tail is separated from the displayed item range.
          // Keep that range intact and offer the live view for newer content.
          const { items, itemsNextCursor, itemsView, ...metadata } = turn;
          mergeSnapshot(historyView, { turns: [metadata] });
          historical.itemTailGap = true;
        } else mergeSnapshot(historyView, { turns: [turn] });
      }
      historyView.order = order;
      replayHistorySnapshot(historyView, snapshot, bufferedEvents);
    }
    readProof = { viewToken, generation, success: true, readState: snapshot.readState, readStateEventCursor: snapshot.readStateEventCursor };
    if (resetWindow) { latestWindow = true; pinned = true; }
    return true;
  } catch (error) {
    if (controller.signal.aborted || state !== target || generation !== notifications?.generation()) return;
    for (const event of bufferedEvents) applyEvent(target, event);
    showNotice(`对话同步失败：${error.message}。可点击重连后再试。`);
    if (resetWindow && [403, 404].includes(error.status)) selectProject(defaultCwd, { preserveView: managementViewOpen() });
  } finally {
    if (state === target && loadController === controller) {
      loading = false;
      backgroundReading = false;
      bufferedEvents = [];
      scheduleRender(true);
    }
  }
}

async function autoLoadHistory(direction, { prefetchOnly = false } = {}) {
  if (!state || !status.connected || !streamConnected || loading || pageBusy || historyController || managementViewOpen()
    || document.hidden || document.querySelector('dialog[open]') || [...turnNodes.values()].some(view => view.itemPageBusy)) return false;
  const scroll = $('conversation-scroll'), display = conversationState();
  if (direction === 'desc') {
    const bounds = scroll.getBoundingClientRect();
    for (const [id, view] of turnNodes) {
      const turn = display.turns.get(id);
      const partial = turn?.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded;
      if (!turn || !(view.itemStart > 0 || turn.itemNextCursor || partial)) continue;
      if (view.activity?.body.hidden) continue;
      const boundary = view.itemHistory?.getBoundingClientRect();
      if (!boundary) continue;
      const remote = partial || view.itemStart === 0 && Boolean(turn.itemNextCursor);
      if (remote ? Math.max(boundary.top - bounds.bottom, bounds.top - boundary.bottom, 0) > 800
        : prefetchOnly || boundary.top < bounds.top - 64 || boundary.top > bounds.top + 64) continue;
      if (view.itemError) return false;
      await loadEarlierItems(id, view, { prefetch: remote });
      return true;
    }
    const remote = viewStart === 0 && Boolean(display.nextCursor);
    if (prefetchOnly && !remote || scroll.scrollTop > (remote ? 800 : 64)
      || historyErrors.desc || !(viewStart > 0 || display.nextCursor)) return false;
    await loadEarlier({ prefetch: remote });
  } else {
    const remote = viewStart + MAX_TURNS >= display.order.length && Boolean(historyView?.newerCursor);
    if (prefetchOnly && !remote || scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > (remote ? 800 : 64) || historyErrors.asc
      || !(viewStart + MAX_TURNS < display.order.length || historyView?.newerCursor)) return false;
    await loadNewer({ prefetch: remote });
  }
  return true;
}

function scheduleHistoryAutofill() {
  if (historyAutoFrame != null || historyAutoBlocked || !state) return;
  const frame = requestAnimationFrame(async () => {
    if (historyAutoFrame !== frame) return;
    const scroll = $('conversation-scroll');
    if (historyAutoBlocked || scroll.clientHeight <= 0) { historyAutoFrame = null; return; }
    const prefetchOnly = scroll.scrollHeight - scroll.clientHeight > 64;
    const height = scroll.scrollHeight, owner = state, version = historyVersion;
    let loaded = await autoLoadHistory('desc', { prefetchOnly });
    if (!loaded && prefetchOnly && state === owner && version === historyVersion) loaded = await autoLoadHistory('asc', { prefetchOnly: true });
    if (historyAutoFrame !== frame) return;
    historyAutoFrame = null;
    if (!loaded || state !== owner || version !== historyVersion) return;
    if (scroll.scrollHeight <= height) historyAutoBlocked = true;
    else scheduleHistoryAutofill();
  });
  historyAutoFrame = frame;
}

async function loadNewer({ prefetch = false } = {}) {
  if (historyView) return loadHistoryPage('asc', { prefetch });
  if (!state || pageBusy || loading || historyController) return;
  const anchor = captureAnchor();
  pinned = false; latestWindow = false;
  viewStart = Math.min(Math.max(0, state.order.length - MAX_TURNS), viewStart + PAGE_SIZE);
  render(); restoreAnchor(anchor);
}

async function loadEarlier({ prefetch = false } = {}) {
  if (historyView) return loadHistoryPage('desc', { prefetch });
  if (!state || pageBusy || loading || historyController) return;
  stopHistoryRefresh(true);
  const target = state;
  const version = historyVersion;
  const generation = notifications?.generation();
  const controller = new AbortController();
  historyController = controller;
  historyDirection = 'desc'; historyErrors.desc = '';
  pageBusy = true;
  const scroll = $('conversation-scroll');
  if (!prefetch || scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop >= 72) { pinned = false; latestWindow = false; }
  render();
  try {
    if (viewStart === 0 && state.nextCursor) {
      const cursor = target.nextCursor;
      const snapshot = await api(`/api/threads/${encodeURIComponent(target.id)}?cursor=${encodeURIComponent(cursor)}`, { signal: controller.signal });
      if (state !== target || version !== historyVersion || controller.signal.aborted || generation !== notifications?.generation()) return;
      if (snapshot.nextCursor === cursor) throw new Error('历史游标没有前进，请重试。');
      const oldFirst = state.order[0];
      mergeSnapshot(state, snapshot, { prepend: true });
      viewStart = oldFirst ? state.order.indexOf(oldFirst) : state.order.length;
    }
    if (!prefetch || $('conversation-scroll').scrollTop <= 64) {
      latestWindow = false;
      viewStart = Math.max(0, viewStart - PAGE_SIZE);
      pinned = false;
    }
    const anchor = captureAnchor();
    render();
    restoreAnchor(anchor);
  } catch (error) {
    if (!controller.signal.aborted && state === target && version === historyVersion) historyErrors.desc = `更早记录加载失败：${error.message}`;
  } finally {
    if (historyController === controller) {
      historyController = null; historyEvents = []; pageBusy = false; historyDirection = null;
      if (state === target && version === historyVersion) render();
    }
  }
}

async function loadEarlierItems(turnId, view, { prefetch = false } = {}) {
  if (view.itemPageBusy || loading || pageBusy || historyController || !state) return;
  stopHistoryRefresh(true);
  const owner = state;
  const target = conversationState();
  const generation = notifications?.generation();
  const version = historyVersion;
  const turn = target.turns.get(turnId);
  const controller = new AbortController(); historyController = controller;
  const scroll = $('conversation-scroll');
  if (!prefetch || scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop >= 72) { pinned = false; latestWindow = false; }
  view.itemError = '';
  view.itemPageBusy = true;
  view.revision = -1;
  render();
  try {
    const partial = turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded;
    if (partial || view.itemStart === 0 && turn.itemNextCursor) {
      const first = turn.order[view.itemStart];
      const cursor = turn.itemNextCursor ? `&cursor=${encodeURIComponent(turn.itemNextCursor)}` : '';
      const page = await api(`/api/threads/${encodeURIComponent(target.id)}/items?turnId=${encodeURIComponent(turnId)}${cursor}`, { signal: controller.signal });
      if (state !== owner || conversationState() !== target || version !== historyVersion || controller.signal.aborted || generation !== notifications?.generation() || turnNodes.get(turnId) !== view) return;
      if (turn.itemNextCursor && page.nextCursor === turn.itemNextCursor) throw new Error('活动游标没有前进，请重试。');
      mergeItemsPage(target, turnId, page, { prepend: Boolean(cursor) });
      view.itemStart = first ? Math.max(0, turn.order.indexOf(first)) : turn.order.length;
    }
    const boundary = view.itemHistory?.getBoundingClientRect(), top = $('conversation-scroll').getBoundingClientRect().top;
    if (!prefetch || boundary && boundary.top >= top - 64 && boundary.top <= top + 64) {
      pinned = false; latestWindow = false;
      view.itemLatest = false;
      view.activityExpanded = true;
      view.itemStart = Math.max(0, view.itemStart - ITEM_PAGE_STEP);
    }
  } catch (error) {
    if (!controller.signal.aborted && state === owner && conversationState() === target && version === historyVersion) view.itemError = `本轮记录加载失败：${error.message}`;
  } finally {
    view.itemPageBusy = false;
    view.revision = -1;
    if (historyController === controller) { historyController = null; historyEvents = []; }
    if (state === owner && conversationState() === target && version === historyVersion) { const anchor = captureAnchor(); render(); restoreAnchor(anchor); }
  }
}

async function saveModelSettings(value) {
  if (!value.threadId) {
    const target = newSession, generation = notifications?.generation();
    const check = () => {
      if (draftId() !== value.key || newSession !== target || value.session && value.session !== target || !sessionReady()
        || generation !== notifications?.generation()) throw new Error('新对话已变化，请重新选择模型。');
    };
    check();
    let choice;
    if (value.permissionSelection || !value.confirmFullAccess && requiresUltraConfirmation(effectivePermissions(), target.effort, value.effort)) {
      const catalog = status.threadPermissionsSupported === true
        ? await api(`/api/permissions?${new URLSearchParams({ cwd: target.cwd, model: value.model })}`) : { restrictedChoice: null };
      check();
      if (!value.permissionSelection) return { requiresConfirmation: 'ultraFullAccess', restrictedChoice: catalog.restrictedChoice };
      choice = catalog.choices?.find(choice => choice.id === value.permissionSelection && choice.allowed && !choice.fullAccess && ['ask', 'guardian'].includes(choice.id));
      if (value.effort !== 'ultra' || !choice) throw new Error('受限权限已变化，请重新选择。');
    }
    newSession.model = value.model; newSession.effort = value.effort;
    if (choice) setDraftPermission(choice, false);
    updateControls(); return;
  }
  const target = state, revision = target?.settingsRevision, generation = notifications?.generation();
  const result = await api(`/api/threads/${encodeURIComponent(value.threadId)}/model`, { body: { model: value.model, effort: value.effort,
    ...(value.confirmFullAccess ? { confirmFullAccess: true } : {}),
    ...(value.permissionSelection ? { permissionSelection: value.permissionSelection } : {}) } });
  if (target?.id === value.threadId && generation === notifications?.generation() && target.settingsRevision === revision) {
    Object.assign(target.thread ||= { id: value.threadId }, result.settings);
  }
  if (state?.id === value.threadId && state !== target) await reloadModelSettings(value);
  if (state === target) updateControls();
  return result;
}

async function reloadModelSettings(value) {
  if (status.threadPermissionsSupported === true) return loadPermissionSettings(value, { refresh: true });
  const target = state, revision = target?.settingsRevision, generation = notifications?.generation();
  const result = await api(`/api/threads/${encodeURIComponent(value.threadId)}`);
  if (generation !== notifications?.generation()) throw new Error('连接已变化，请重新读取设置。');
  if (target?.id === value.threadId && target.settingsRevision === revision) {
    const thread = result.thread;
    Object.assign(target.thread ||= { id: value.threadId }, { model: thread.model, reasoningEffort: thread.reasoningEffort,
      ...(thread.collaborationMode ? { collaborationMode: thread.collaborationMode } : {}) });
  }
  if (state === target) updateControls();
}

function setDraftPermission(choice, confirmFullAccess) {
  newSession.permissionSelection = choice.id;
  newSession.confirmPermission = confirmFullAccess;
  newSession.permissionSettings = choice.id === 'config' ? newSession.config : {
    permissionProfileId: choice.permissionProfileId, sandboxMode: choice.sandboxMode,
    approvalPolicy: choice.approvalPolicy, approvalsReviewer: choice.approvalsReviewer,
  };
}

async function loadPermissionSettings(value, { refresh = false } = {}) {
  if (!value.threadId) {
    if (newSession !== value.session || !sessionReady()) throw new Error('新对话已变化，请重新打开权限菜单。');
    return api(`/api/permissions?${new URLSearchParams({ cwd: newSession.cwd, model: newSession.model || '' })}`);
  }
  const target = state, revision = target?.settingsRevision, generation = notifications?.generation();
  const result = await api(`/api/threads/${encodeURIComponent(value.threadId)}/permissions${refresh ? '?refresh=1' : ''}`);
  if (generation !== notifications?.generation()) throw new Error('连接已变化，请重新读取权限。');
  if (target?.id === value.threadId && target.settingsRevision === revision) Object.assign(target.thread ||= { id: value.threadId }, result.settings);
  if (state === target) updateControls();
  return result;
}

async function savePermissionSettings(value) {
  if (!value.threadId) {
    if (newSession !== value.session || !sessionReady()) throw new Error('新对话已变化，请重新选择权限。');
    setDraftPermission(value.choice, value.confirmFullAccess);
    updateControls(); return;
  }
  const target = state, revision = target?.settingsRevision, generation = notifications?.generation();
  const result = await api(`/api/threads/${encodeURIComponent(value.threadId)}/permissions`, { body: {
    selection: value.choice.id, ...(value.confirmFullAccess ? { confirmFullAccess: true } : {}),
  } });
  if (target?.id === value.threadId && generation === notifications?.generation() && target.settingsRevision === revision) {
    Object.assign(target.thread ||= { id: value.threadId }, result.settings);
  }
  if (state?.id === value.threadId && state !== target) await loadPermissionSettings(value, { refresh: true });
  if (state === target) updateControls();
  return result;
}

async function createThread(cwd = selectedProject || defaultCwd, settings = sessionOverrides(), { carryDraft = false } = {}) {
  const sourceVersion = selectionVersion;
  const sourceId = selectedId;
  const sourceProject = selectedProject;
  const sourceDraft = draftId(sourceId, sourceProject);
  const { thread } = await api('/api/threads', { body: { ...(cwd ? { cwd } : {}), ...settings } });
  const shouldSelect = selectionVersion === sourceVersion;
  const terminalCarry = !sourceId ? terminalPanel?.carry(sourceDraft, thread.id) : null;
  if (!sourceId) fileBrowser?.carry(sourceDraft, thread.id, { move: shouldSelect, cwd: thread.cwd || cwd });
  let movedDraft = false;
  if (carryDraft) {
    if (shouldSelect) saveDraft();
    if (!drafts.has(thread.id) && storageGet(draftKey(thread.id)) === null) {
      const draft = drafts.get(sourceDraft) ?? storageGet(draftKey(sourceId, sourceProject)) ?? '';
      drafts.set(thread.id, draft);
      storageSet(draftKey(thread.id), draft);
      movedDraft = true;
    }
    attachments?.carry(sourceDraft, thread.id, { move: shouldSelect });
    pastedTexts?.carry(sourceDraft, thread.id, { move: shouldSelect });
    fileReferences?.carry(sourceDraft, thread.id, { move: shouldSelect });
    selectedTexts?.carry(sourceDraft, thread.id, { move: shouldSelect });
  }
  // Selection and its draft restore happen synchronously before the history
  // read. Keep subsequent edits attached to that thread across the await.
  if (shouldSelect) selectedProject = sourceProject;
  const selection = shouldSelect ? selectThread(thread.id) : null;
  if (movedDraft && shouldSelect) {
    drafts.delete(sourceDraft);
    composerHistory?.forget(sourceDraft);
    storageSet(draftKey(sourceId, sourceProject), '');
  }
  await selection;
  await terminalCarry;
  await refreshThreads();
  return thread;
}

async function send(event) {
  event.preventDefault();
  if (!$('file-reference-picker').hidden || !$('skill-mention-picker').hidden) return;
  if (busy || loading || !status.connected || !streamConnected || composing) return;
  if (permissionPicker?.pending(draftId())) return;
  if (modelPicker?.pending(draftId()) || interruptions.has(selectedId) || goalControl?.pending(selectedId) || submissions?.pending(selectedId) || queueEditor?.pending(selectedId) || messageEditor?.pending(selectedId)) return;
  if (!state && !sessionReady()) return;
  const text = $('prompt').value.trim();
  const imageSnapshot = attachments?.snapshot();
  const fileSnapshot = fileReferences?.snapshot();
  const pastedSnapshot = pastedTexts?.snapshot();
  const selectedSnapshot = selectedTexts?.snapshot();
  if (selectedSnapshot?.items.length && status.selectedTextSupported !== true) { showNotice('更新工作台服务后可发送选中文字，草稿已保留。'); return; }
  const editing = queueEditor?.submission(selectedId);
  const goalDraft = goalControl?.submission(text);
  if (goalDraft) {
    if (status.goalManagementSupported !== true) { showNotice('更新工作台服务后可设置目标，草稿已保留。'); return; }
    const hasAttachments = Boolean(imageSnapshot?.items.length || fileSnapshot?.items.length || pastedSnapshot?.items.length || selectedSnapshot?.items.length);
    if (editing || attachments?.pending() || pastedTexts?.pending()) return;
    if (pastedSnapshot?.items.length && status.pastedTextSupported !== true) { showNotice('更新工作台服务后可发送粘贴文本，草稿已保留。'); return; }
    if (hasAttachments && status.goalContextSupported !== true) { showNotice('更新工作台服务后可为目标添加附件，草稿已保留。'); return; }
    if (!goalDraft.objective && !hasAttachments) {
      goalControl.setMode(true);
      if (text === '/goal') { $('prompt').value = ''; saveDraft(); resizePrompt(); }
      updateControls(); $('prompt').focus({ preventScroll: true }); return;
    }
    const originalDraft = $('prompt').value, source = draftId(), sourceKey = draftKey(), version = selectionVersion;
    const goal = state?.goal || null;
    if (!await goalControl.confirmReplacement(goalDraft.objective, hasAttachments) || version !== selectionVersion) return;
    saveDraft(); busy = true; updateControls();
    try {
      const id = selectedId || (await createThread(selectedProject || defaultCwd, sessionOverrides(), { carryDraft: true })).id;
      const objective = serializeFileReferenceMessage(goalDraft.objective, fileSnapshot?.items, [], selectedSnapshot?.items).trim();
      const input = hasAttachments ? { objective: goalDraft.objective,
        ...(imageSnapshot?.items.length ? { images: imageSnapshot.items.map(item => item.dataUrl) } : {}),
        ...(fileSnapshot?.items.length ? { files: fileSnapshot.items.map(item => item.path) } : {}) } : undefined;
      if (pastedSnapshot?.items.length) input.pastedTexts = pastedSnapshot.items.map(item => item.attachmentId);
      if (selectedSnapshot?.items.length) input.selectedTexts = selectedSnapshot.items;
      await goalControl.setObjective(id, objective, goal, { key: source, storageKey: sourceKey, text: originalDraft,
        afterTurnId: state?.id === id ? state.order.at(-1) ?? null : null,
        ...(imageSnapshot?.items.length ? { images: { scope: imageSnapshot.scope, items: imageSnapshot.items.map(({ id }) => ({ id })) } } : {}),
        ...(fileSnapshot?.items.length ? { files: fileSnapshot } : {}),
        ...(selectedSnapshot?.items.length ? { selectedTexts: { scope: selectedSnapshot.scope, items: selectedSnapshot.items.map(({ id }) => ({ id })) } } : {}),
        ...(pastedSnapshot?.items.length ? { pastedTexts: { scope: pastedSnapshot.scope, items: pastedSnapshot.items.map(({ id }) => ({ id })) } } : {}) }, input);
    } catch (error) { if (version === selectionVersion) showNotice(`设置目标失败：${error.message}。草稿已保留。`); }
    finally { busy = false; updateControls(); }
    return;
  }
  if (attachments?.pending() || pastedTexts?.pending() || (!text && !imageSnapshot?.items.length && !fileSnapshot?.items.length && !pastedSnapshot?.items.length && !selectedSnapshot?.items.length && !editing?.retainedCount)) return;
  if (pastedSnapshot?.items.length && status.pastedTextSupported !== true) { showNotice('更新工作台服务后可发送粘贴文本，草稿已保留。'); return; }
  if (imageSnapshot?.items.length && !status.imageInputSupported) { showNotice('更新工作台服务后可发送图片，草稿已保留。'); return; }
  if (fileSnapshot?.items.length && status.fileReferenceInputSupported !== true) { showNotice('更新工作台服务后可发送文件引用，草稿已保留。'); return; }
  if (!editing && !imageSnapshot?.items.length && !fileSnapshot?.items.length && !pastedSnapshot?.items.length && !selectedSnapshot?.items.length && sessionActions?.handleCommand(text)) { $('prompt').value = ''; saveDraft(); resizePrompt(); updateControls(); return; }
  const submission = sessionActions?.submission() || {};
  saveDraft();
  stopHistoryRefresh(true);
  busy = true;
  updateControls();
  let target = state;
  const originalDraft = $('prompt').value;
  const sourceDraft = draftId();
  const sourceDraftKey = draftKey();
  let pendingSubmission;
  try {
    if (!target) {
      const thread = await createThread(selectedProject || defaultCwd, sessionOverrides(), { carryDraft: true });
      target = state?.id === thread.id ? state : createThreadState(thread.id);
    }
    const turn = activeTurn(target);
    const route = turn ? submission.queued || editing ? 'queue' : 'steer' : 'turns';
    const path = `/api/threads/${encodeURIComponent(target.id)}/${route}`;
    const clientUserMessageId = crypto.randomUUID();
    if (editing) queueEditor?.submitting(target.id, editing.editId, clientUserMessageId);
    pendingSubmission = submissions.begin(target.id, { clientUserMessageId, route, ...(route === 'steer' ? { expectedTurnId: turn.id } : {}),
      ...(pastedSnapshot?.items.length ? { pastedTexts: { scope: target.id, sourceScope: pastedSnapshot.scope, items: pastedSnapshot.items.map(({ id }) => ({ id })) } } : {}), accepted: () => {
      const clearSentDraft = () => {
        if (imageSnapshot) attachments?.clear(imageSnapshot);
        if (fileSnapshot) fileReferences?.clear(fileSnapshot);
        if (selectedSnapshot) selectedTexts?.clear(selectedSnapshot);
        if (drafts.get(target.id) === originalDraft) { drafts.set(target.id, ''); composerHistory.forget(target.id); }
        if (storageGet(draftKey(target.id)) === originalDraft) storageSet(draftKey(target.id), '');
        if (drafts.get(sourceDraft) === originalDraft) { drafts.set(sourceDraft, ''); composerHistory.forget(sourceDraft); }
        if (storageGet(sourceDraftKey) === originalDraft) storageSet(sourceDraftKey, '');
        if (draftId() === sourceDraft && $('prompt').value === originalDraft) { $('prompt').value = ''; resizePrompt(); saveDraft(); }
        if (state === target && $('prompt').value === originalDraft) { $('prompt').value = ''; resizePrompt(); saveDraft(); }
      };
      if (state === target) showNotice('');
      if (editing) queueEditor.submitted(target.id, editing.editId, clearSentDraft); else clearSentDraft();
      if (state === target) {
        showLatest(); scheduleRender(true);
      }
    } });
    const settingsRevision = target.settingsRevision;
    const imageInput = imageSnapshot?.items.length ? { images: imageSnapshot.items.map(item => item.dataUrl) } : {};
    const fileInput = fileSnapshot?.items.length ? { files: fileSnapshot.items.map(item => item.path) } : {};
    const result = await api(path, { body: { text, clientUserMessageId, ...imageInput, ...fileInput,
      ...(pastedSnapshot?.items.length ? { pastedTexts: pastedSnapshot.items.map(item => item.attachmentId) } : {}),
      ...(selectedSnapshot?.items.length ? { selectedTexts: selectedSnapshot.items } : {}),
      ...(editing ? { editId: editing.editId } : {}),
      ...(route === 'steer' ? { turnId: turn.id } : {}), ...(!turn && submission.mode ? { mode: submission.mode } : {}) } });
    submissions.receipt(pendingSubmission, result);
    if (!turn || !submission.queued) target.liveUpdates = true;
    if (result.settings && target.settingsRevision === settingsRevision) Object.assign(target.thread ||= { id: target.id }, result.settings);
    if (result.turn) applyEvent(target, { method: 'turn/started', params: { threadId: target.id, turn: result.turn } });
    if (state === target) {
      showLatest();
      scheduleRender(true);
      if (result.submittedAs === 'queue' && result.reason === 'compact') showNotice('正在压缩上下文，消息已排队。');
    }
    queueListRefresh();
    sessionActions?.afterSubmission(target.id);
    if (result.redirectedFromTurnId && state === target) await readCurrent();
    if (result.positionError) showNotice(result.positionError);
  } catch (error) {
    if (pendingSubmission?.phase === 'accepted') return;
    if (error.uncertain) {
      if (pendingSubmission) submissions.unknown(pendingSubmission);
      if (state === target) showNotice('发送结果待确认，草稿已保留。');
      if (state === target) await readCurrent();
    } else {
      if (pendingSubmission) submissions.reject(pendingSubmission);
      showNotice(`发送失败：${error.message}${/[。.!?！？]$/.test(error.message) ? '' : '。'}草稿已保留。`);
    }
  } finally { busy = false; updateControls(); }
}

function pendingInterrupt(id = selectedId) {
  const pending = interruptions.get(id);
  const turn = state?.id === id && state.turns.get(pending?.turnId);
  const terminal = pending?.taskStop ? state?.id === id && state.goalKnown && !state.goalReadError
    && state.goal?.status !== 'active' && !activeTurn(state) : turn && !isRunning(turn.status);
  if (pending?.phase === 'unknown' && terminal) {
    interruptions.delete(id);
    return null;
  }
  return pending;
}

function clearStopConfirmation() {
  if (stopConfirmationTimer !== null) clearTimeout(stopConfirmationTimer);
  stopConfirmationTimer = null;
  stopConfirmation = null;
}

function handleStopEscape(event) {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229 || composing
    || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !document.hasFocus() || document.hidden) return false;
  if (managementViewOpen() || document.querySelector('dialog[open], [data-escape-boundary]:not([hidden]), [role="menu"]:not([hidden]), #files-pane:not([hidden]), .queue-list.is-dragging')
    || !$('file-reference-picker').hidden || !$('skill-mention-picker').hidden || $('requests').children.length
    || event.target?.closest?.('#terminal-panel, .message-edit-form, .queue-reorder-handle, [data-escape-boundary]')) {
    clearStopConfirmation(); updateControls(); return false;
  }
  const turn = state && activeTurn(state);
  if ((!turn && !(status.taskStopSupported === true && state?.goal?.status === 'active')) || busy || loading || goalControl?.pending(selectedId)?.phase === 'sending' || pendingInterrupt() || !status.connected || !streamConnected) return false;
  event.preventDefault(); event.stopImmediatePropagation();
  if (event.repeat) return true;
  if (stopConfirmation?.target === state && stopConfirmation.turnId === (turn?.id ?? null)) {
    interrupt();
    $('prompt').focus({ preventScroll: true });
  } else {
    clearStopConfirmation();
    stopConfirmation = { target: state, turnId: turn?.id ?? null };
    stopConfirmationTimer = setTimeout(() => { clearStopConfirmation(); updateControls(); }, 2000);
    updateControls();
  }
  return true;
}

function applyInterruptReceipt(target, turnId) {
  const turn = target?.turns.get(turnId);
  if (!turn || !isRunning(turn.status)) return;
  turn.status = 'interrupted'; turn.revision++; target.revision++;
  if (!activeTurn(target) && target.order.at(-1) === turnId && target.thread?.status?.type === 'active') target.thread.status = { type: 'idle' };
}

async function checkInterrupt() {
  const target = state, pending = pendingInterrupt();
  if (!target || pending?.phase !== 'unknown' || pending.checking || loading || busy || !status.connected || !streamConnected) return;
  pending.checking = true; updateControls();
  try {
    const success = await readCurrent();
    if (success && state === target && pending.taskStop && (!target.goalKnown || target.goalReadError)) {
      pending.error = `停止结果待确认：${target.goalReadError || '任务目标状态尚未读取'}。请再次核对。`;
      return;
    }
    if (success && state === target && (!interruptions.has(target.id) || interruptions.get(target.id) === pending)) {
      interruptions.delete(target.id);
      showNotice(pending.taskStop ? activeTurn(target) || target.goal?.status === 'active' ? '任务仍在运行，可以再次停止。' : ''
        : activeTurn(target)?.id === pending.turnId ? '任务仍在运行，可以再次停止。' : '');
    }
  } finally { pending.checking = false; updateControls(); }
}

async function interrupt() {
  const target = state;
  const turn = target && activeTurn(target);
  const taskStop = status.taskStopSupported === true;
  if ((!turn && !(taskStop && target?.goal?.status === 'active')) || busy || loading || goalControl?.pending(target?.id)?.phase === 'sending' || pendingInterrupt(target.id) || !status.connected || !streamConnected) return;
  const pending = { turnId: turn?.id ?? null, taskStop, phase: 'sending' };
  interruptions.set(target.id, pending);
  clearStopConfirmation();
  stopHistoryRefresh(true);
  updateControls();
  try {
    const settingsRevision = target.settingsRevision;
    const result = await api(`/api/threads/${encodeURIComponent(target.id)}/${taskStop ? 'stop' : 'interrupt'}`, { body: { ...(turn ? { turnId: turn.id } : {}) } });
    if (taskStop && (result.taskStop !== true || !Array.isArray(result.interruptedTurnIds) || result.interruptedTurnIds.some(id => typeof id !== 'string' || !id)
      || !Array.isArray(result.warnings) || result.warnings.some(message => typeof message !== 'string'))) {
      throw Object.assign(new Error('停止回执不完整'), { uncertain: true });
    }
    target.liveUpdates = true;
    if (result.settings && target.settingsRevision === settingsRevision) Object.assign(target.thread ||= { id: target.id }, result.settings);
    // A receipt can precede the terminal event. Only the captured turn changes;
    // a newer turn or a completion that already arrived keeps its own status.
    for (const current of new Set([target, state?.id === target.id ? state : null,
      state?.id === target.id ? historyView : null])) if (current) {
      if (taskStop) {
        const observed = result.observedTurn;
        if (observed && !isRunning(observed.status) && isRunning(current.turns.get(observed.id)?.status)) {
          applyEvent(current, { method: 'turn/completed', params: { threadId: target.id, turn: observed } });
        }
        if (Object.hasOwn(result, 'goal')) applyEvent(current, { method: 'thread/goal/updated', seq: result.goalEventCursor, params: { threadId: target.id, goal: result.goal } });
        for (const id of result.interruptedTurnIds) applyInterruptReceipt(current, id);
      } else applyInterruptReceipt(current, turn.id);
    }
    interruptions.delete(target.id);
    if (state?.id === target.id) { state.liveUpdates = true; scheduleRender(true); }
    sessionActions?.afterSubmission(target.id);
    queueListRefresh();
    if (taskStop && state?.id === target.id) {
      if (result.warnings.length) showNotice(`停止未全部确认：${result.warnings.join('；')}`);
      const refreshed = await readCurrent();
      if (state === target && result.warnings.length && (!target.goalKnown || target.goalReadError
        || !Object.hasOwn(result, 'goal') && !refreshed)) {
        pending.phase = 'unknown';
        pending.error = `停止结果待确认：${target.goalReadError || result.warnings.join('；')}。请核对任务状态。`;
        interruptions.set(target.id, pending);
      }
    }
  }
  catch (error) {
    if (error.uncertain) {
      pending.phase = 'unknown'; pending.error = `停止结果待确认：${error.message}。请核对任务状态。`;
      if (state?.id === target.id) await checkInterrupt();
    } else {
      interruptions.delete(target.id);
      if (state?.id === target.id) { showNotice(`停止失败：${error.message}`); await readCurrent(); }
    }
  } finally { updateControls(); }
}

async function resumeTask(queuedItem) {
  const target = state;
  if (!target || busy || loading || !status.connected || !streamConnected || status.resumeSupported !== true
    || activeTurn(target) || target.goal?.status === 'active' || goalControl?.pending(target.id) || interruptions.has(target.id) || target.thread?.archived || submissions?.pending(target.id) || queueEditor?.pending(target.id) || messageEditor?.pending(target.id)) return;
  if (!queuedItem && (!canResumeTask() || !emptyComposer())) return;
  const lastTurnId = target.order.at(-1);
  const mode = sessionActions?.submission().mode;
  stopHistoryRefresh(true); busy = true;
  let pendingSubmission;
  try {
    pendingSubmission = submissions.begin(target.id, {
      clientUserMessageId: queuedItem?.clientUserMessageId || crypto.randomUUID(), route: queuedItem ? 'turns' : 'resume',
    });
    const settingsRevision = target.settingsRevision;
    const result = await api(`/api/threads/${encodeURIComponent(target.id)}/${queuedItem ? 'queue/resume' : 'resume'}`, {
      body: queuedItem ? { queuedSubmissionId: queuedItem.id, clientUserMessageId: queuedItem.clientUserMessageId, input: queuedItem.input }
        : { turnId: lastTurnId, clientUserMessageId: pendingSubmission.clientUserMessageId, ...(mode ? { mode } : {}) },
    });
    submissions.receipt(pendingSubmission, result);
    target.liveUpdates = true;
    if (result.settings && target.settingsRevision === settingsRevision) Object.assign(target.thread ||= { id: target.id }, result.settings);
    applyEvent(target, { method: 'turn/started', params: { threadId: target.id, turn: result.turn } });
    if (state === target) { showLatest(); scheduleRender(true); }
    queueListRefresh(); sessionActions?.afterSubmission(target.id);
  } catch (error) {
    if (pendingSubmission?.phase === 'accepted') return;
    if (error.uncertain) {
      if (pendingSubmission) submissions.unknown(pendingSubmission);
      if (state === target) { showNotice('继续请求的结果待确认，草稿已保留。'); await readCurrent(); }
    } else {
      if (pendingSubmission) submissions.reject(pendingSubmission);
      showNotice(`继续失败：${error.message}`);
    }
  } finally { busy = false; updateControls(); }
}

function addRequestText(parent, tag, className, text) { if (text) parent.append(node(tag, className, text)); }

function permissionRequestText(permissions = {}) {
  const lines = [];
  if (permissions.network) lines.push(permissions.network.enabled === false ? '网络访问：关闭' : '网络访问');
  const files = permissions.fileSystem;
  const pathText = path => path?.type === 'path' ? path.path : path?.type === 'glob_pattern' ? path.pattern
    : path?.type === 'special' ? ({ root: '/', minimal: '最小系统目录', project_roots: '项目目录', tmpdir: '系统临时目录', slash_tmp: '/tmp', unknown: path.value.path })[path.value.kind]
      + (path.value.subpath ? '/' + path.value.subpath : '') : JSON.stringify(path);
  for (const entry of files?.entries || []) lines.push(`${({ read: '读取', write: '写入', deny: '禁止' })[entry.access] || entry.access}：${pathText(entry.path)}`);
  for (const access of ['read', 'write']) for (const path of files?.[access] || []) lines.push(`${access === 'read' ? '读取' : '写入'}：${path}`);
  return lines.join('\n');
}

function buildRequest(request) {
  const form = node('form', 'request');
  form.dataset.requestId = String(request.id);
  const params = request.params || {};
  const isInput = request.method === 'item/tool/requestUserInput' || request.method === 'tool/requestUserInput';
  const isCommand = request.method === 'item/commandExecution/requestApproval';
  const isFile = request.method === 'item/fileChange/requestApproval';
  const isPermission = request.method === 'item/permissions/requestApproval';
  form.classList.toggle('request-permissions', isPermission);
  form.append(node('h2', '', isInput ? '需要你补充' : isCommand ? '允许执行这个命令？' : isFile ? '允许修改这些文件？' : isPermission ? '允许这些额外权限？' : '暂未支持的请求'));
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
  } else if (isPermission) {
    addRequestText(form, 'p', '', params.reason);
    addRequestText(form, 'pre', '', permissionRequestText(params.permissions));
    addRequestText(form, 'p', 'tool-meta', params.cwd);
    const details = node('details'); details.append(node('summary', '', '权限详情'), node('pre', '', JSON.stringify(params.permissions, null, 2))); form.append(details);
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
  } else if (isPermission) {
    for (const [label, decision, scope] of [['拒绝', 'decline', 'turn'], ['允许本轮', 'accept', 'turn'], ['允许本对话', 'accept', 'session']]) {
      const button = node('button', decision === 'accept' ? 'button dark' : 'button', label); button.type = 'button';
      button.addEventListener('click', () => answerRequest(request, { decision, scope }, form, error)); actions.append(button);
    }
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
  if (form.dataset.busy === 'true' || form.dataset.uncertain === 'true' || busy || interruptions.has(selectedId) || goalControl?.pending(selectedId) || loading || !status.connected || !streamConnected) return;
  const target = state;
  form.dataset.busy = 'true';
  errorElement.textContent = '';
  updateControls();
  try {
    await api(`/api/requests/${encodeURIComponent(request.id)}`, { body: { result } });
    target.requests.delete(String(request.id));
    if (state === target) scheduleRender(true);
    await Promise.allSettled([refreshStatus(), state === target ? readCurrent() : null]);
  } catch (error) {
    if (error.uncertain) form.dataset.uncertain = 'true';
    errorElement.textContent = error.uncertain ? `回答结果待确认，正在同步。请先核对状态或返回原客户端处理：${error.message}` : error.message;
    if (error.uncertain || error.status === 409) await Promise.allSettled([refreshStatus(), state === target ? readCurrent() : null]);
  } finally { form.dataset.busy = 'false'; updateControls(); }
}

async function implementPlan(text) {
  if (!state || activeTurn(state) || busy || interruptions.has(state.id) || goalControl?.pending(state.id) || loading || !status.connected || !streamConnected || submissions?.pending(state.id) || messageEditor?.pending(state.id)) return;
  const target = state, settingsRevision = target.settingsRevision;
  busy = true; updateControls();
  const pendingSubmission = submissions.begin(target.id, { clientUserMessageId: crypto.randomUUID(), route: 'turns' });
  try {
    const result = await api(`/api/threads/${encodeURIComponent(target.id)}/turns`, { body: { text: `PLEASE IMPLEMENT THIS PLAN:\n${text}`, mode: 'default', clientUserMessageId: pendingSubmission.clientUserMessageId } });
    submissions.receipt(pendingSubmission, result);
    target.liveUpdates = true;
    if (result.settings && target.settingsRevision === settingsRevision) Object.assign(target.thread ||= { id: target.id }, result.settings);
    if (result.turn) applyEvent(target, { method: 'turn/started', params: { threadId: target.id, turn: result.turn } });
    if (state === target) { sessionActions?.setMode('default'); scheduleRender(true); }
    queueListRefresh();
  } catch (error) {
    if (pendingSubmission.phase === 'accepted') return;
    if (error.uncertain) submissions.unknown(pendingSubmission);
    else submissions.reject(pendingSubmission);
    showNotice(error.uncertain ? `执行结果待确认，请先核对记录：${error.message}` : `计划未开始执行：${error.message}`);
    if (error.uncertain && state === target) await readCurrent();
  } finally { busy = false; updateControls(); }
}

async function showFullOutput(turnId, itemId, loadOutput) {
  const id = selectedId;
  $('full-output').textContent = '';
  $('output-state').textContent = '正在读取完整输出…';
  $('output-dialog').showModal();
  try {
    const result = await (loadOutput ? loadOutput(turnId, itemId) : api(`/api/threads/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/output?turnId=${encodeURIComponent(turnId)}`));
    if (selectedId !== id || !$('output-dialog').open) return;
    $('full-output').textContent = result.text || '';
    $('output-state').textContent = `${(result.text || '').length.toLocaleString()} 字符`;
  } catch (error) { $('output-state').textContent = `读取失败：${error.message}`; }
}

async function resync() {
  if (resyncPending) { resyncAgain = true; return; }
  resyncPending = true;
  skillsPage?.handleEvent({ method: 'workbench/resync' });
  pluginsPage?.handleEvent({ method: 'workbench/resync' });
  try {
    do {
      resyncAgain = false;
      await Promise.allSettled([refreshStatus(), refreshThreads(), refreshProjects(), readCurrent(), navigation?.refreshSidebar(), sessionActions?.refreshQueue(), terminalPanel?.resync()]);
    } while (resyncAgain);
  }
  finally { resyncPending = false; }
}

function connectEvents() {
  const events = new EventSource('/api/events');
  events.onopen = () => {
    notifications?.streamOpen();
    cancelHistoryNavigation();
    for (const turn of historyView?.turns.values() || []) if (isRunning(turn.status)) {
      turn.itemTailGap = true;
      turn.revision++;
    }
    loadController?.abort();
    bufferedEvents = [];
    if (state) { state.requests.clear(); state.requestsRevision = null; scheduleRender(true); }
    streamConnected = true; updateStatus({ ...status, pendingRequests: undefined, completionNotificationsSupported: undefined, readStateSupported: undefined, skillsSupported: undefined, appsSupported: undefined, pluginsSupported: undefined, messageNavigationSupported: undefined });
  };
  events.onerror = () => { streamConnected = false; cancelHistoryNavigation(); notifications?.streamClosed(); updateStatus(status); };
  events.onmessage = event => {
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (message.method === 'workbench/status') { updateStatus(message.params); notifications?.updateStatus(message.params, { source: 'sse' }); return; }
    notifications?.handleEvent(message);
    agentPreview?.handleEvent(message);
    submissions?.observeEvent(message);
    if (message.method === 'skills/changed') { skillsPage?.handleEvent(message); pluginsPage?.handleEvent(message); skillMentions?.invalidate(); return; }
    if (message.method === 'workbench/apps-changed') { skillMentions?.invalidate('apps'); return; }
    if (message.method === 'workbench/plugins/changed') { pluginsPage?.handleEvent(message); return; }
    if (message.method === 'thread/readState/changed' && message.params?.threadId && Object.hasOwn(message.params, 'readState')) {
      const thread = { id: message.params.threadId, readState: message.params.readState,
        ...(typeof message.seq === 'number' ? { readStateEventCursor: message.seq } : {}) };
      navigation?.updateReadState(thread);
      readStateController?.contextChanged({ threadId: thread.id, readState: thread.readState,
        readStateEventCursor: thread.readStateEventCursor, source: 'native' });
    }
    if (message.method === 'workbench/resync') { resync(); agentPreview?.refresh(); return; }
    if (['thread/reverted', 'thread/rolledBack', 'workbench/history-changed'].includes(message.method)) {
      if (state?.id === message.params?.threadId) { resetConversationHistory(state.id); readCurrent({ resetWindow: true }); }
      return;
    }
    if (message.method === 'workbench/projects') { projectsVersion++; projects = message.params?.projects || []; renderThreads(); ensureThreadLists(); skillsPage?.syncContext(); pluginsPage?.syncContext(); return; }
    if (message.method === 'workbench/threads') { queueListRefresh(); return; }
    if (navigation?.handleEvent(message)) return;
    fileBrowser?.handleEvent(message);
    sessionActions?.handleEvent(message);
    terminalPanel?.handleEvent(message);
    if (message.method === 'workbench/storageError') { showNotice(message.params?.message || '会话列表保存失败，请检查本地存储。'); return; }
    if (['turn/started', 'turn/completed', 'thread/name/updated'].includes(message.method)) queueListRefresh();
    if (!state || eventThreadId(message) !== state.id) return;
    if (historyController) historyEvents.push(message);
    if (historyTurnEvent(historyView, message)) applyEvent(historyView, message);
    if (loading || backgroundReading) { bufferedEvents.push(message); return; }
    if (applyEvent(state, message)) {
      scheduleRender(['turn/completed', 'item/completed', 'workbench/request', 'serverRequest/resolved'].includes(message.method));
      if (message.method === 'turn/completed' && [...(state.turns.get(message.params.turn.id)?.items.values() || [])].some(item => item._recovering && !item._complete)) readCurrent();
    }
  };
  window.addEventListener('pagehide', () => {
    streamConnected = false;
    cancelHistoryNavigation();
    sessionController?.abort();
    newSession = null;
    stopHistoryRefresh(true);
    events.close();
  }, { once: true });
}

function resizePrompt() {
  $('prompt').style.height = 'auto';
  $('prompt').style.height = `${Math.min(200, Math.max(47, $('prompt').scrollHeight))}px`;
}

agentPreview = createAgentPreview({ $, api, renderTranscript: renderAgentTranscript,
  openTab: tab => fileBrowser.openAgent(tab), closeTab: id => fileBrowser.closeAgent(id),
  closePane: () => fileBrowser.toggle(false), onTabName: (id, name) => fileBrowser?.updateAgent(id, name),
  onIdentity: () => { agentIdentityRevision++; scheduleRender(); },
  preserveMainViewport: () => {
    const owner = conversationState(), anchor = captureAnchor(), follow = !historyView && pinned && latestWindow;
    return () => {
      if (owner !== conversationState()) return;
      if (follow) scrollBottom(); else restoreAnchor(anchor);
    };
  },
});
composerHistory = createComposerHistory({ input: $('prompt'), scope: draftId, appHistory: () => actionHistory,
  mac: /Mac|iPhone|iPad/.test(navigator.platform),
  onChange: () => { saveDraft(); resizePrompt(); updateControls(); },
});
$('composer').addEventListener('submit', send);
$('send').addEventListener('click', () => { if (canResumeTask() && emptyComposer()) resumeTask(); });
$('check-submission').addEventListener('click', () => submissions?.reconcile(selectedId));
$('prompt').addEventListener('compositionstart', () => { composing = true; });
$('prompt').addEventListener('compositionend', () => { composing = false; });
$('prompt').addEventListener('keydown', event => {
  if (skillMentions?.handleKeydown(event)) return;
  if (fileReferences?.handleKeydown(event)) return;
  if (composerHistory.handleKeydown(event)) return;
  if (navigation.shouldSend(event) && !event.isComposing && !composing && event.keyCode !== 229) { event.preventDefault(); $('composer').requestSubmit(); }
});
$('stop').addEventListener('click', interrupt);
$('check-stop').addEventListener('click', checkInterrupt);
$('new-thread').addEventListener('click', () => selectProject(selectedProject || defaultCwd));
$('open-skills').addEventListener('click', () => skillsPage?.open());
$('open-plugins').addEventListener('click', () => pluginsPage?.open({ mode: 'browse' }));
$('session-retry').addEventListener('click', () => { if (!selectedId && !busy) loadSessionConfig(); });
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
$('refresh-threads').addEventListener('click', () => {
  const activity = navigation?.restartActivityScan();
  return Promise.allSettled([activity ? null : refreshThreads(), refreshProjects(), readCurrent()]);
});
$('reconnect').addEventListener('click', async () => {
  $('reconnect').disabled = true;
  try { updateStatus(await api('/api/connect', { body: {} })); await resync(); }
  catch (error) { showNotice(`重连失败：${error.message}`); }
  finally { $('reconnect').disabled = false; }
});
$('notice-dismiss').addEventListener('click', () => showNotice(''));
$('open-menu').addEventListener('click', () => { navigation.expandSidebar(); menu(!document.body.classList.contains('menu-open')); });
$('close-menu').addEventListener('click', () => menu(false));
$('nav-backdrop').addEventListener('click', () => menu(false));
$('sidebar').addEventListener('keydown', trapMenuFocus);
matchMedia(mobileQuery).addEventListener('change', () => {
  navigation?.closeMenu(); navigation?.closeActivityOptions();
  menu(document.body.classList.contains('menu-open'));
});
menu(false);
$('retry-history').addEventListener('click', () => { historyAutoBlocked = false; loadEarlier(); });
$('retry-newer-history').addEventListener('click', loadNewer);
$('show-latest').addEventListener('click', showLatest);
$('jump-bottom').addEventListener('click', showLatest);
$('close-output').addEventListener('click', () => { $('output-dialog').close(); $('full-output').textContent = ''; });
$('output-dialog').addEventListener('close', () => { $('full-output').textContent = ''; });
$('conversation-scroll').addEventListener('scroll', () => {
  const scroll = $('conversation-scroll');
  const direction = scroll.scrollTop < historyScrollTop ? 'desc' : scroll.scrollTop > historyScrollTop ? 'asc' : null;
  historyScrollTop = scroll.scrollTop;
  pinned = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 72;
  if (!pinned) {
    latestWindow = false;
    for (const view of turnNodes.values()) view.itemLatest = false;
  }
  else if (!historyView && state && viewStart + MAX_TURNS >= state.order.length) {
    latestWindow = true;
    if ([...turnNodes.values()].some(view => !view.itemLatest)) { scheduleRender(true); return; }
  }
  $('jump-bottom').hidden = !historyView && pinned && latestWindow;
  commitReadState();
  if (direction) { historyAutoBlocked = false; autoLoadHistory(direction); }
}, { passive: true });
$('conversation-scroll').addEventListener('wheel', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY
    || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || event.target?.closest?.('.activity-group-body')) return;
  historyAutoBlocked = false;
  autoLoadHistory(event.deltaY < 0 ? 'desc' : 'asc');
}, { passive: true });
$('conversation-scroll').addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
    || event.target?.closest?.('input, textarea, [contenteditable="true"], .activity-group-body')) return;
  const direction = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) ? 'desc'
    : ['ArrowDown', 'PageDown', 'End', ' '].includes(event.key) ? 'asc' : null;
  if (direction) { historyAutoBlocked = false; autoLoadHistory(direction); }
});
$('conversation-scroll').addEventListener('touchstart', event => { historyTouchY = event.touches[0]?.clientY ?? null; }, { passive: true });
$('conversation-scroll').addEventListener('touchmove', event => {
  if (event.defaultPrevented || event.target?.closest?.('.activity-group-body')) return;
  const y = event.touches[0]?.clientY;
  if (historyTouchY == null || y == null || Math.abs(y - historyTouchY) < 8) return;
  const direction = y > historyTouchY ? 'desc' : 'asc'; historyTouchY = y;
  historyAutoBlocked = false; autoLoadHistory(direction);
}, { passive: true });
if (typeof ResizeObserver === 'function') {
  const historyResize = new ResizeObserver(entries => {
    if (pinned && latestWindow && !historyView && entries.some(entry => entry.target === $('conversation-scroll'))) scrollBottom();
    scheduleHistoryAutofill();
  });
  historyResize.observe($('conversation-scroll')); historyResize.observe($('conversation-scroll').firstElementChild);
}
document.addEventListener('visibilitychange', () => { clearStopConfirmation(); updateControls(); if (!document.hidden) { scheduleRender(true); resync(); } });
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229
    && document.body.classList.contains('menu-open') && !document.querySelector('dialog[open]')) {
    menu(false); clearStopConfirmation(); updateControls(); event.preventDefault(); return;
  }
  if (handleStopEscape(event)) return;
  if (!event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
    && (event.code === 'Backquote' || event.key === '`') && !document.body.classList.contains('menu-open') && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    conversationAction(() => terminalPanel?.toggle());
  }
});
window.addEventListener('blur', () => { clearStopConfirmation(); updateControls(); });
window.addEventListener('pageshow', event => { if (event.persisted) { connectEvents(); resync(); } });

function updateThreadMetadata(thread) {
  if (!thread?.id) return;
  const previous = threads.find(item => item.id === thread.id);
  for (const list of threadLists.values()) {
    if (list.updates) list.updates.set(thread.id, mergeReadStateMetadata(list.updates.get(thread.id), thread));
    list.threads = thread.archived ? list.threads.filter(item => item.id !== thread.id) : list.threads.map(item => item.id === thread.id ? mergeReadStateMetadata(item, thread) : item);
    if (thread.archived) { list.version++; list.loading = false; }
  }
  threads = mergeThreadMetadata(threads, [thread]);
  if (thread.archived) queueListRefresh();
  if (state?.id === thread.id) {
    state.thread = mergeReadStateMetadata(state.thread, thread);
    if (thread.archived) {
      selectProject(selectedProject || defaultCwd, { preserveView: managementViewOpen() });
      showNotice('这段对话已归档，可从侧栏“已归档”恢复后继续。');
      return;
    }
    updateControls();
  }
  renderThreads();
  if (thread.archived === false && previous?.archived) queueListRefresh();
}

modelPicker = createModelPicker({
  $, save: saveModelSettings, reload: reloadModelSettings, onChange: updateControls,
  onOpen: () => { clearStopConfirmation(); permissionPicker?.close(); fileReferences?.close(); skillMentions?.close(); }, onError: showNotice,
  context: () => ({ key: draftId(), threadId: selectedId, model: selectedId ? state?.thread?.model : newSession?.model,
    effort: selectedId ? state?.thread?.reasoningEffort : newSession?.effort,
    session: newSession,
    models: status.models || [], connected: status.connected && streamConnected,
    enabled: status.connected && streamConnected && !busy && !loading && !permissionPicker?.pending(draftId()) && !managementViewOpen()
      && (selectedId ? status.threadModelSettingsSupported === true && !state?.thread?.archived : sessionReady()) }),
});

permissionPicker = createPermissionPicker({
  $, load: loadPermissionSettings, save: savePermissionSettings, onChange: updateControls, onError: showNotice,
  onOpen: () => { clearStopConfirmation(); modelPicker?.close(); fileReferences?.close(); skillMentions?.close(); },
  context: () => ({ key: draftId(), threadId: selectedId, session: newSession,
    model: selectedId ? state?.thread?.model : newSession?.model,
    settings: effectivePermissions(), selection: selectedId ? null : newSession?.permissionSelection,
    connected: status.connected && streamConnected,
    enabled: status.threadPermissionsSupported === true && status.connected && streamConnected && !busy && !loading
      && !modelPicker?.pending(draftId()) && !managementViewOpen()
      && (selectedId ? !state?.thread?.archived : sessionReady()),
  }),
});

navigation = createNavigation({
  $, api, showNotice, selectThread, selectProject, updateThread: updateThreadMetadata,
  actionHistory: () => actionHistory,
  forkThread: (thread, turnId) => sessionActions?.fork(thread, turnId),
  openCommands: mode => commandMenu?.open(mode),
  context: () => ({ status, streamConnected, state, threads, projects, defaultCwd, selectedId, selectedProject, selectionVersion, threadLists, loadThreadList, updateControls, notifications, readStateController,
    managementOpen: managementViewOpen() }),
  refreshThreads: () => { for (const list of threadLists.values()) list.version++; threadLists.clear(); return ensureThreadLists(); },
  reconnect: async () => { try { updateStatus(await api('/api/connect', { body: {} })); await resync(); } catch (error) { showNotice(`重连失败：${error.message}`); } },
});
notifications = createNotifications({
  context: () => {
    const windowFocused = document.visibilityState === 'visible' && document.hasFocus();
    return {
      activeThreadId: selectedId,
      windowFocused,
      visibleThreadId: visibleThreadId(),
      preferences: navigation.notificationPreferences(),
      threadName: id => (state?.id === id ? state.thread?.name : null) || threads.find(thread => thread.id === id)?.name || '新对话',
    };
  },
  onChange: () => { syncReadStateContext(); navigation?.renderThreads(); navigation?.renderNotificationSettings(); },
  openThread: async id => {
    const thread = threads.find(thread => thread.id === id) || { id };
    await navigation.chooseThread(thread);
    $('prompt').focus();
  },
});
submissions = createSubmissions({
  api, onChange: updateControls,
  context: () => ({ threadId: selectedId, connected: status.connected && streamConnected, loading: loading || busy,
    generation: notifications?.generation(), supported: status.submissionReconciliationSupported === true }),
  onAccepted(entry) {
    if (entry.pastedTexts) pastedTexts?.clear(entry.pastedTexts);
    queueEditor?.accepted(entry.threadId, entry.clientUserMessageId);
    if (state?.id === entry.threadId && entry.wasUnknown) showNotice(entry.route === 'resume' ? '已确认任务已继续，草稿已保留。'
      : entry.restored ? '已确认消息已提交，当前草稿已保留。' : '已确认消息已提交。');
    sessionActions?.afterSubmission(entry.threadId);
    queueListRefresh();
  },
});
messageEditor = createMessageEditor({
  $, api, showNotice,
  shouldSend: (event, text) => navigation.shouldSend(event, text),
  context: () => ({ threadId: selectedId, state, connected: status.connected && streamConnected,
    supported: status.messageEditingSupported === true, steeredSupported: status.steeredMessageEditingSupported === true,
    busy: busy || Boolean(pendingInterrupt() || goalControl?.pending(selectedId)), loading,
    generation: notifications?.generation(), submissionPending: Boolean(submissions?.pending(selectedId) || queueEditor?.pending(selectedId) || queueEditor?.submission(selectedId)) }),
  onChange: () => { updateControls(); scheduleRender(true); },
  onHistoryChanged: async id => {
    if (state?.id === id) { resetConversationHistory(id); await readCurrent({ resetWindow: true }); }
    sessionActions?.afterSubmission(id); queueListRefresh();
  },
});
readStateController = createReadState({
  context: () => ({ generation: notifications.generation(), connected: status.connected && streamConnected && status.readStateSupported === true,
    visibleThreadId: visibleThreadId(), threadId: selectedId, readState: state?.thread?.readState,
    readStateEventCursor: state?.thread?.readStateEventCursor }),
  update: ({ threadId, ...body }) => api(`/api/threads/${encodeURIComponent(threadId)}/read-state`, { body }),
  apply: ({ threadId, readState, readStateEventCursor, thread }) => navigation.updateReadState(
    mergeReadStateMetadata({ id: threadId, readState, readStateEventCursor }, thread || {})),
  reconcile: threadId => Promise.allSettled([refreshThreads(), navigation.refreshSidebar(), selectedId === threadId ? readCurrent() : null]),
  onChange: () => navigation.renderThreads(),
  onError: (error, { operation }) => showNotice(`${operation === 'read' ? '标为已读' : '标为未读'}未确认：${error.message}。请核对同步后的状态，再次操作。`),
});
navigation.renderNotificationSettings();
skillsPage = createSkillsPage({
  $, api, renderMarkdown: skillMarkdown, showNotice, onVisibilityChange: open => managementVisibilityChanged('skills', open), onTry: trySkill,
  context: () => ({ cwds: [...new Set([defaultCwd, ...projects.map(project => project.path)].filter(Boolean))],
    currentCwd: selectedProject || defaultCwd, connected: status.connected && streamConnected,
    supported: status.skillsSupported === true, generation: notifications.generation(),
    canTry: !busy && status.connected && streamConnected && Boolean(selectedProject || defaultCwd) }),
});
pluginsPage = createPluginsPage({
  $, api, renderMarkdown: skillMarkdown, showNotice, onVisibilityChange: open => managementVisibilityChanged('plugins', open), onTry: trySkill,
  context: () => ({ cwds: [...new Set([defaultCwd, ...projects.map(project => project.path)].filter(Boolean))],
    connected: status.connected && streamConnected, supported: status.pluginsSupported === true,
    generation: notifications.generation(),
    canTry: !busy && status.connected && streamConnected && Boolean(selectedProject || defaultCwd) }),
});
messageNavigation = createMessageNavigation({
  scroll: $('conversation-scroll'), content: $('conversation'), mount: $('conversation-scroll').parentElement,
  api, showNotice, renderPreview: messagePreviewMarkdown, onReveal: revealMessage, onHoldViewport: holdConversationViewport,
  getContext: () => ({ threadId: selectedId, generation: notifications.generation(),
    connected: status.connected && streamConnected && status.messageNavigationSupported === true,
    enabled: Boolean(state) && !loading && !managementViewOpen() && !document.hidden && !document.querySelector('dialog[open]')
      && !(isMobileLayout() && (document.body.classList.contains('menu-open') || document.body.classList.contains('files-open'))),
    turns: navigationTurns(),
    order: historyView ? [...historyView.order.filter(id => !state.turns.has(id)), ...state.order] : state?.order || [],
    historyComplete: Boolean(state?.turnPagesLoaded && !state.nextCursor),
  }),
});
const contextChanged = () => { notifications.contextChanged(); syncReadStateContext(); navigation.syncActivityContext(); messageNavigation.update(); };
const notificationContextObserver = new MutationObserver(contextChanged);
for (const dialog of document.querySelectorAll('dialog')) notificationContextObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });
notificationContextObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
for (const event of ['focus', 'blur', 'resize']) window.addEventListener(event, contextChanged);
document.addEventListener('visibilitychange', contextChanged);
fileBrowser = createFileBrowser({
  $, api, renderMarkdown: markdown, showNotice,
  onAgentChange: tab => tab ? agentPreview?.show(tab) : agentPreview?.hide(),
  onAgentClose: tab => agentPreview?.dispose(tab),
  onPlanChange: (key, previous) => {
    for (const view of turnNodes.values()) {
      if ([...view.items.values()].some(item => item.plan && [key, previous].includes(item.plan.planKey))) view.revision = -1;
    }
    scheduleRender();
  },
  onAddSelectedText: value => {
    const result = selectedTexts?.add(value);
    if (result === 'added' || result === 'existing') {
      if (isMobileLayout()) fileBrowser.toggle(false);
      $('prompt').focus({ preventScroll: true });
      showNotice(result === 'added' ? '选中文字已加入对话。' : '这处选中文字已在输入框中。');
    } else showNotice(result === 'full' ? '最多添加 32 处选中文字，请先移除部分内容。'
      : result === 'invalid' ? '请重新选择一段文件文字。' : '暂时无法加入选中文字，请等待对话同步并检查工作台连接。');
  },
  onAddToChat: path => {
    const result = fileReferences?.addFile(path);
    if (result === 'added' || result === 'existing') {
      if (isMobileLayout()) fileBrowser.toggle(false);
      $('prompt').focus({ preventScroll: true });
      showNotice(result === 'added' ? '文件已加入对话。' : '这个文件已在输入框中。');
    } else showNotice(result === 'full' ? '最多引用 32 个文件，请先移除部分文件。'
      : result === 'invalid' ? '这个文件路径暂时无法加入对话。' : '暂时无法加入文件，请等待对话同步并检查工作台连接。');
  },
  context: () => ({ cwd: state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd, threadId: selectedId,
    canAddToChat: !loading && status.fileReferenceInputSupported === true,
    canAddSelectedText: !loading && status.selectedTextSupported === true,
    active: !managementViewOpen() }),
});
actionHistory = createActionHistory({ $, showNotice, onChange: () => commandMenu?.syncContext(),
  available: () => (status.queueUndoSupported === true || status.queueEditHistorySupported === true) && status.connected && streamConnected && !busy && !loading
    && !sessionActions?.pending() && !pendingInterrupt() && !goalControl?.pending(selectedId)
    && !submissions?.pending(selectedId) && !queueEditor?.pending(selectedId) && !messageEditor?.pending(selectedId),
  canCheck: () => status.connected && streamConnected && !busy && !loading && !sessionActions?.pending()
    && !pendingInterrupt() && !goalControl?.pending(selectedId) && !submissions?.pending(selectedId) && !messageEditor?.pending(selectedId),
  navigate: async id => {
    if (selectedId !== id || managementViewOpen()) await selectThread(id);
    return selectedId === id && state?.id === id && !loading && !state.thread.archived;
  },
});
window.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]')) return;
  const side = actionHistoryShortcut(event, /Mac|iPhone|iPad/.test(navigator.platform));
  if (side && actionHistory.can(side)) { event.preventDefault(); actionHistory.run(side); }
});
sessionActions = createSessionActions({
  $, api, showNotice, actionHistory,
  onResumeQueue: item => resumeTask(item),
  onEditQueue: item => queueEditor?.take(item),
  setFollowUpQueueMode: value => navigation.setFollowUpQueueMode(value),
  context: () => ({ threadId: selectedId, cwd: state?.thread?.cwd || selectedProject || defaultCwd, turnId: state && activeTurn(state)?.id,
    collaborationMode: state?.thread?.collaborationMode, latestTurnStatus: state?.turns.get(state.order.at(-1))?.status,
    resumeSupported: status.resumeSupported === true, archived: state?.thread?.archived || threads.find(thread => thread.id === selectedId)?.archived,
    queueUndoSupported: status.queueUndoSupported === true,
    stopConfirmationVisible: Boolean(stopConfirmation),
    queueEditingSupported: status.queueEditingSupported === true, editingQueue: Boolean(queueEditor?.submission(selectedId)), canEditQueue: !attachments?.pending() && !pastedTexts?.pending(),
    busy: busy || Boolean(pendingInterrupt() || goalControl?.pending(selectedId)), loading, selectionVersion, submissionPending: Boolean(submissions?.pending(selectedId) || queueEditor?.pending(selectedId) || messageEditor?.pending(selectedId)), connected: status.connected && streamConnected,
    sendHint: navigation?.sendHint() || 'Enter 发送，Shift + Enter 换行', followUpQueueMode: navigation?.followUpQueueMode() || 'queue' }),
  onFork: async (thread, version) => { await refreshThreads(); if (selectionVersion === version) { await selectThread(thread.id); $('prompt').focus(); } else showNotice('分叉对话已创建，可从原项目打开。'); },
  applyTurn: async (id, result) => {
    if (state?.id === id) {
      if (result.turn) { applyEvent(state, { method: 'turn/started', params: { threadId: id, turn: result.turn } }); scheduleRender(true); }
      else if (result.redirectedFromTurnId) await readCurrent();
    }
    queueListRefresh();
  },
});
attachments = createAttachments({
  $, showNotice, onChange: updateControls,
  context: () => ({ key: draftId(), cwd: state?.thread?.cwd || selectedProject || defaultCwd, busy, loading, supported: status.imageInputSupported === true }),
  openLocal: path => conversationAction(() => fileBrowser?.openFile(path)),
  openPastedText: file => pastedTexts?.openPreview(file),
  openSelectedTexts: items => selectedTexts?.openPreview(items),
});
pastedTexts = createPastedTexts({ $, api, showNotice, onChange: () => { resizePrompt(); updateControls(); },
  context: () => ({ key: draftId(), loading, supported: status.pastedTextSupported === true }),
});
fileReferences = createFileReferences({
  $, api,
  onChange: () => { saveDraft(); resizePrompt(); updateControls(); },
  context: () => ({ key: draftId(), cwd: state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd,
    loading, supported: status.fileReferenceInputSupported === true }),
  openLocal: path => conversationAction(() => fileBrowser?.openFile(path)),
});
skillMentions = createSkillMentions({ $, api,
  context: () => ({ key: draftId(), cwd: state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd,
    generation: notifications?.generation(), supported: status.skillsSupported === true, appsSupported: status.appsSupported === true, connected: status.connected && streamConnected, loading }),
  onOpen: () => fileReferences?.close(),
  onChange: () => { saveDraft(); resizePrompt(); updateControls(); },
});
selectedTexts = createSelectedTexts({ $, showNotice, onChange: () => { resizePrompt(); updateControls(); },
  context: () => ({ key: draftId(), loading, supported: status.selectedTextSupported === true }),
});
queueEditor = createQueueEditor({
  $, api, onChange: updateControls, showNotice, actionHistory, attachments,
  afterMutation: id => sessionActions?.afterSubmission(id),
  context: () => ({ threadId: selectedId, connected: status.connected && streamConnected, busy: busy || Boolean(pendingInterrupt() || goalControl?.pending(selectedId)), loading,
    archived: state?.thread?.archived, submissionPending: Boolean(submissions?.pending(selectedId) || messageEditor?.pending(selectedId)),
    supported: status.queueEditingSupported === true, historySupported: status.queueEditHistorySupported === true, canEdit: !attachments?.pending() && !pastedTexts?.pending() }),
  snapshotDraft: id => ({ text: selectedId === id ? $('prompt').value : drafts.get(id) ?? storageGet(draftKey(id)) ?? '',
    images: attachments.snapshot(id), files: fileReferences.snapshot(id), pastedTexts: pastedTexts.snapshot(id), selectedTexts: selectedTexts.snapshot(id) }),
  restoreDraft: (id, draft, { focus } = {}) => {
    drafts.set(id, draft.text); storageSet(draftKey(id), draft.text);
    if (selectedId === id) $('prompt').value = draft.text;
    composerHistory.forget(id);
    attachments.restore(draft.images); fileReferences.restore(draft.files);
    pastedTexts.restore(draft.pastedTexts);
    selectedTexts.restore(draft.selectedTexts);
    if (selectedId === id) { resizePrompt(); if (focus) $('prompt').focus({ preventScroll: true }); }
  },
});
goalControl = createGoalControl({
  $, api, onChange: updateControls,
  pane: { openGoal: () => fileBrowser?.openGoal(), closeGoal: () => fileBrowser?.closeGoal() },
  onEnterMode: () => { if (sessionActions?.submission().mode === 'plan') sessionActions.setMode('default'); },
  context: () => ({ threadId: selectedId, state, connected: status.connected && streamConnected,
    supported: status.goalControlSupported === true, loading, archived: state?.thread?.archived,
    managementSupported: status.goalManagementSupported === true, draftKey: draftId(), promptText: $('prompt').value,
    contextSupported: status.goalContextSupported === true,
    hasAttachments: attachments?.hasImages() || attachments?.pending() || fileReferences?.hasFiles() || pastedTexts?.hasFiles() || selectedTexts?.hasFiles() || queueEditor?.submission(selectedId),
    busy: busy || Boolean(pendingInterrupt() || submissions?.pending(selectedId) || queueEditor?.pending(selectedId) || queueEditor?.submission(selectedId) || messageEditor?.pending(selectedId)) }),
  onAccepted: (id, composer) => {
    if (composer.images) attachments?.clear(composer.images);
    if (composer.files) fileReferences?.clear(composer.files);
    if (composer.selectedTexts) selectedTexts?.clear({ ...composer.selectedTexts, scope: id, sourceScope: composer.selectedTexts.scope });
    if (composer.pastedTexts) pastedTexts?.clear({ ...composer.pastedTexts, scope: id, sourceScope: composer.pastedTexts.scope });
    for (const key of new Set([id, composer.key])) if (drafts.get(key) === composer.text) { drafts.set(key, ''); composerHistory.forget(key); }
    for (const key of new Set([draftKey(id), composer.storageKey])) if (storageGet(key) === composer.text) storageSet(key, '');
    if ([id, composer.key].includes(draftId()) && $('prompt').value === composer.text) { $('prompt').value = ''; resizePrompt(); saveDraft(); }
    if (selectedId === id) sessionActions?.setMode('default');
    queueListRefresh();
    scheduleRender(true);
  },
  apply: (id, result) => {
    for (const target of [state, historyView]) if (target?.id === id) {
      applyEvent(target, { method: 'thread/goal/updated', seq: result.goalEventCursor, params: { threadId: id, goal: result.goal } });
    }
    scheduleRender(true);
  },
  afterMutation: id => { if (selectedId === id) readCurrent(); },
});
terminalPanel = createTerminalPanel({
  $, api, showNotice,
  context: () => ({ threadId: selectedId,
    cwd: state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd,
    loading, connected: !managementViewOpen() && status.connected && streamConnected, supported: status.terminalSupported === true }),
});
composerTools = createComposerTools({ $, context: () => ({ key: draftId(),
  enabled: status.connected && streamConnected && !loading && !busy
    && !managementViewOpen() && !document.body.classList.contains('menu-open') }) });
commandMenu = createCommandMenu({
  $, api, showNotice,
  context: () => ({ threadId: selectedId, cwd: state?.thread?.cwd || threads.find(thread => thread.id === selectedId)?.cwd || selectedProject || defaultCwd, threads }),
  recentFiles: () => fileBrowser?.recentFiles() || [],
  openThread: thread => navigation.chooseThread(thread),
  openFile: path => conversationAction(() => fileBrowser.openFile(path)),
  commands: () => {
    const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
    const thread = state?.thread || threads.find(thread => thread.id === selectedId);
    const ready = !busy && !loading && status.connected && streamConnected;
    const editable = Boolean(thread && !thread.archived && ready);
    return [
      { id: 'undo-action', title: '撤销上次操作', description: '撤销改名、置顶或待发消息的删除与编辑', group: '应用', keywords: ['undo', '撤销改名', '撤销置顶', '撤销删除', '撤销编辑'], shortcut: `${mod} Z`, enabled: actionHistory.can('undo'), run: () => actionHistory.run('undo') },
      { id: 'redo-action', title: '重做上次操作', description: '重做改名、置顶或待发消息的删除与编辑', group: '应用', keywords: ['redo', '重做改名', '重做置顶', '重做删除', '重做编辑'], shortcut: `${mod} Shift Z`, enabled: actionHistory.can('redo'), run: () => actionHistory.run('redo') },
      { id: 'new', title: '新对话', group: '快捷操作', keywords: ['new chat', 'new task'], shortcut: `${mod} N`, enabled: !busy, run: () => selectProject(selectedProject || defaultCwd) },
      { id: 'folder', title: '打开文件夹', description: '添加项目', group: '快捷操作', keywords: ['open folder', 'project', '添加项目'], run: openDirectoryPicker },
      { id: 'find-file', title: '查找文件', group: '快捷操作', keywords: ['file', 'open file', 'search'], shortcut: `${mod} P`, run: () => commandMenu.open('files') },
      { id: 'reference-file', title: '引用项目文件', description: '随消息发送文件上下文', group: '快捷操作', keywords: ['file context', 'attach file', 'mention', '@'], enabled: !loading && status.fileReferenceInputSupported === true, run: () => conversationAction(() => $('attach-files').click()) },
      { id: 'find-chat', title: '搜索对话', group: '快捷操作', keywords: ['search chats', 'history', '历史'], run: () => navigation.openSearch() },
      { id: 'rename', title: '重命名对话', group: '对话', keywords: ['rename chat', '改名'], shortcut: `${mod} Alt R`, enabled: editable, run: () => navigation.openRename(thread) },
      { id: 'pin', title: thread && navigation.isPinned(thread) ? '取消置顶对话' : '置顶对话', group: '对话', keywords: ['pin chat', 'unpin'], enabled: editable, run: () => navigation.togglePin(thread) },
      { id: 'copy-link', title: '复制对话链接', group: '对话', keywords: ['copy link'], enabled: Boolean(thread), run: () => navigation.copyLink(thread) },
      { id: 'fork', title: '分叉对话', group: '对话', keywords: ['fork', 'branch'], enabled: editable, run: () => sessionActions.fork(thread) },
      { id: 'archive', title: '归档对话', group: '对话', keywords: ['archive chat'], enabled: editable, run: () => navigation.openArchive(thread) },
      { id: 'stop', title: '停止当前任务', group: '对话', keywords: ['stop', 'interrupt'], shortcut: 'Esc Esc', enabled: Boolean(ready && state && (activeTurn(state) || status.taskStopSupported === true && state.goal?.status === 'active') && !pendingInterrupt() && goalControl?.pending(selectedId)?.phase !== 'sending'), run: interrupt },
      { id: 'goal', title: '设置目标', description: '空闲时持续执行，直到目标达成', group: '对话', keywords: ['goal', '/goal', '目标'], enabled: Boolean(ready && status.goalManagementSupported === true && !state?.thread?.archived && !goalControl?.pending(selectedId)), run: () => conversationAction(() => { goalControl.setMode(true); $('prompt').focus({ preventScroll: true }); }) },
      { id: 'edit-goal', title: '编辑目标', group: '对话', keywords: ['edit goal', '目标'], enabled: Boolean(ready && state?.goal && state.goal.status !== 'complete' && status.goalManagementSupported === true && !goalControl?.pending(selectedId)), run: () => conversationAction(() => goalControl.openEditor()) },
      { id: 'sidebar', title: '显示或隐藏侧栏', group: '导航', keywords: ['toggle sidebar'], shortcut: `${mod} B`, run: () => navigation.toggleSidebar() },
      { id: 'archives', title: '查看已归档对话', group: '导航', keywords: ['archived chats'], run: () => navigation.openSearch(true) },
      { id: 'skills', title: '技能', description: '查看和管理已安装技能', group: '导航', keywords: ['skills', 'installed', '已安装'], enabled: status.skillsSupported === true, run: () => skillsPage.open() },
      { id: 'plugins', title: '插件', description: '浏览插件目录和管理已安装插件', group: '导航', keywords: ['plugins', 'directory', '目录', '已安装'], enabled: status.pluginsSupported === true, run: () => pluginsPage.open({ mode: 'browse' }) },
      { id: 'files', title: '显示或隐藏文件与变更', group: '面板', keywords: ['files', 'changes', 'diff', '变更文件'], run: () => conversationAction(() => fileBrowser.toggle()) },
      { id: 'terminal', title: '显示或隐藏终端', group: '面板', keywords: ['terminal', 'shell', '终端'], shortcut: 'Ctrl `', enabled: status.terminalSupported === true, run: () => conversationAction(() => terminalPanel.toggle()) },
      { id: 'new-terminal', title: '新建终端', description: '在当前会话的工作目录中打开', group: '面板', keywords: ['new terminal', 'shell'], enabled: !loading && status.connected && streamConnected && status.terminalSupported === true, run: () => conversationAction(() => terminalPanel.newTerminal()) },
      { id: 'file-tree', title: '显示或隐藏文件树', group: '面板', keywords: ['file tree'], run: () => conversationAction(() => fileBrowser.toggleTree()) },
      { id: 'close-file', title: '关闭当前文件', group: '面板', keywords: ['close tab'], enabled: Boolean(fileBrowser.hasActiveTab?.()), run: () => fileBrowser.closeActive() },
      { id: 'reopen-file', title: '重新打开关闭的文件', group: '面板', keywords: ['reopen closed tab'], enabled: Boolean(fileBrowser.canReopen?.()), run: () => fileBrowser.reopenClosed() },
      ...projects.map(project => ({ id: `project:${project.path}`, title: `切换到 ${project.name}`, description: project.path, group: '项目', keywords: ['project', project.name], run: () => selectProject(project.path) })),
      { id: 'settings', title: '打开设置', group: '配置', keywords: ['settings', 'preferences'], shortcut: `${mod} ,`, run: () => navigation.openSettings() },
      { id: 'appearance', title: '外观设置', group: '配置', keywords: ['appearance', 'theme', '主题', '字号'], run: () => navigation.openSettings('appearance') },
      { id: 'shortcuts', title: '键盘快捷键', group: '配置', keywords: ['keyboard shortcuts'], run: () => navigation.openSettings('shortcuts') },
      { id: 'connection', title: '连接设置', group: '配置', keywords: ['connection', 'status'], run: () => navigation.openSettings('connection') },
      { id: 'reconnect', title: '重新连接 Codex', group: '应用', keywords: ['reconnect'], run: () => $('reconnect').click() },
    ];
  },
});
const restoreParams = new URL(location.href).searchParams;
const restoreView = restoreParams.get('view');
const restoreManagementView = ['skills', 'plugins'].includes(restoreView);
if (restoreView === 'skills') skillsPage.open();
if (restoreView === 'plugins') pluginsPage.open({ mode: restoreParams.get('pluginView') === 'browse' ? 'browse' : 'installed',
  search: restoreParams.get('pluginSearch') || '', marketplace: restoreParams.get('pluginMarketplace') || '' });
connectEvents();
setInterval(() => {
  for (const view of turnNodes.values()) for (const item of view.items.values()) item.command?.tick();
}, 1000);
await Promise.allSettled([refreshStatus(), refreshThreads(), refreshProjects(), navigation.refreshSidebar()]);
const oldDraft = storageGet('agents:draft:new');
if (oldDraft && !storageGet(draftKey(null, defaultCwd))) {
  storageSet(draftKey(null, defaultCwd), oldDraft);
  storageSet('agents:draft:new', '');
}
const linkedThread = new URL(location.href).searchParams.get('thread');
if (linkedThread) await selectThread(linkedThread, { preserveView: restoreManagementView }); else await restoreSelection({ preserveView: restoreManagementView });
render();
