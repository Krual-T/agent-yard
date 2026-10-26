import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { controlRenderer } from './control-renderer.mjs';
import { createThreadState, activeTurn, canResumeTurn, isRunning, applyEvent, eventThreadId, mergeSnapshot, replayAfterSnapshot } from '../public/state.mjs';
import { createSubmissions } from '../public/submissions.mjs';
import { createComposerHistory } from '../public/composer-history.mjs';
import { effortLabel, requiresUltraConfirmation } from '../public/model-picker.mjs';
import { loadReactModule } from './load-react.mjs';

const { permissionRequestText } = await loadReactModule(new URL('../src/Requests.tsx', import.meta.url));

const source = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `application function boundaries: ${start}`);
  return source.slice(first, last);
}
const uiCode = [
  block('function managementViewOpen()', 'function syncReadStateContext()'),
  block('function draftId(', 'function baseName('),
  block('function conversationState()', 'function scrollBottom()'),
  block('function updateStatus(', 'function captureAnchor('),
  block('function stopHistoryRefresh(', 'async function selectThread('),
  block('async function selectThread(', 'function updateDirectoryControls('),
  block('async function saveModelSettings(', 'function renderRequests('),
  block('async function resync()', 'function connectEvents()'),
  block('function connectEvents()', 'function resizePrompt()'),
  block('async function answerRequest(', 'async function showFullOutput('),
  block("window.addEventListener('keydown', event => {", "window.addEventListener('pageshow'"),
].join('\n');
const config = (model = 'configured', reasoningEffort = 'xhigh') => ({ model, reasoningEffort, sandboxMode: 'danger-full-access', approvalPolicy: 'never' });
const tick = () => new Promise(resolve => setImmediate(resolve));
const models = [
  { id: 'catalog-default', displayName: 'Catalog default', isDefault: true, defaultReasoningEffort: 'medium', supportedReasoningEfforts: [{ reasoningEffort: 'low' }, { reasoningEffort: 'medium' }] },
  { id: 'configured', displayName: 'Configured model', defaultReasoningEffort: 'medium', supportedReasoningEfforts: [{ reasoningEffort: 'medium' }, { reasoningEffort: 'high' }, { reasoningEffort: 'xhigh' }] },
];
function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.value = '';
    this.textContent = '';
    this.open = false;
    this.hidden = false;
    this.disabled = false;
    this.attributes = new Map();
    this.listeners = new Map();
    this.selectionStart = this.selectionEnd = this.scrollTop = 0;
    this.classList = { toggle() {} };
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = [...children]; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  setSelectionRange(start, end, direction) { this.selectionStart = start; this.selectionEnd = end; this.selectionDirection = direction; }
  focus() {}
  close() { this.open = false; }
  showModal() { this.open = true; }
}

function harness() {
  const elements = new Map(), storage = new Map(), calls = [], notices = [];
  const windowListeners = new Map(), timers = new Map();
  let timerId = 0;
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  $('file-reference-picker').hidden = true;
  $('skill-mention-picker').hidden = true;
  const context = {
    renderControls: controlRenderer($),
    defaultCwd: '/home/tester', selectedProject: '', selectedId: null, selectionVersion: 0,
    readStateController: null, readViewToken: null, readProof: null, skillsPage: null, skillMentions: null, pluginsPage: null, syncReadStateContext() {},
    state: null, newSession: null, sessionController: null, resyncPending: false, resyncAgain: false, backgroundReading: false, historyTimer: null, pageBusy: false, navigation: null, fileBrowser: null, sessionActions: null, attachments: null, pastedTexts: null, fileReferences: null, selectedTexts: null, commandMenu: null, terminalPanel: null, notifications: null, agentPreview: null, modelPicker: null, effortLabel,
    status: { connected: true, imageInputSupported: true, fileReferenceInputSupported: true, models, defaults: config('catalog-default', 'medium') },
    streamConnected: true, loading: false, busy: false, composing: false, viewStart: 0, latestWindow: true, pinned: true,
    loadController: null, bufferedEvents: [], projects: [{ path: '/A' }, { path: '/B' }], threads: [],
    historyView: null, historyController: null, historyVersion: 0, historyEvents: [], messageNavigation: null, submissions: null, queueEditor: null, messageEditor: null, goalControl: null,
    permissionPicker: null, composerTools: null, requiresUltraConfirmation,
    historyDirection: null, historyErrors: { desc: '', asc: '' }, historyAutoFrame: null, historyAutoBlocked: false, historyScrollTop: 0, historyTouchY: null,
    interruptions: new Map(), stopConfirmation: null, stopConfirmationTimer: null,
    drafts: new Map(), turnNodes: new Map(), requestsView: null, permissionRequestText,
    $, activeTurn, canResumeTurn, isRunning, createThreadState, applyEvent, eventThreadId, mergeSnapshot, replayAfterSnapshot, encodeURIComponent, URLSearchParams, AbortController,
    isMobileLayout: () => false,
    crypto: { randomUUID: () => 'message-id' }, document: { title: '', hidden: false, hasFocus: () => true, querySelector: () => null,
      body: { classList: { contains: () => false } } },
    setTimeout: (run, delay) => { const id = ++timerId; timers.set(id, { run, delay }); return id; },
    clearTimeout: id => timers.delete(id),
    window: { addEventListener: (name, callback) => windowListeners.set(name, callback) },
    EventSource: class { constructor() { context.events = this; } close() { this.closed = true; } },
    storageGet: key => storage.get(key) ?? null, storageSet: (key, value) => { value ? storage.set(key, value) : storage.delete(key); },
    node: (tag, className, text) => { const result = new Element(tag); result.className = className; result.textContent = text; return result; },
    baseName: path => path?.split('/').at(-1) || path,
    menu() {}, renderThreads() {}, resizePrompt() {}, ensureThreadLists() {},
    render: () => context.updateControls(), scheduleRender: () => context.updateControls(),
    readCurrent: async () => {}, refreshThreads: async () => {}, refreshProjects: async () => {}, queueListRefresh() {}, rebuildThreads() {},
    showNotice: message => notices.push(message),
    api: async (path, options) => { calls.push({ path, ...options }); return context.respond(path, options); },
    respond: async (path, options) => {
      if (path.startsWith('/api/session?')) return config();
      if (path === '/api/threads') return { thread: { id: 'created', cwd: '/A' } };
      if (path.endsWith('/steer')) return { turnId: options.body.turnId };
      if (path.endsWith('/queue')) return { queuedSubmission: { id: 'queued', clientUserMessageId: options.body.clientUserMessageId,
        input: [{ type: 'text', text: options.body.text || '' }] } };
      return { turn: { id: 'turn', status: 'inProgress' } };
    },
  };
  vm.createContext(context);
  vm.runInContext(uiCode, context);
  context.composerHistory = createComposerHistory({ input: $('prompt'), scope: () => context.draftId(), appHistory: () => null,
    onChange: () => { context.saveDraft(); context.updateControls(); } });
  context.submissions = createSubmissions({ api: context.api, context: () => ({ threadId: context.selectedId, connected: context.status.connected && context.streamConnected,
    generation: 1, supported: context.status.submissionReconciliationSupported === true, loading: context.loading || context.busy }),
    storage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    onChange: () => context.updateControls() });
  return { context, $, calls, notices, storage, windowListeners, timers,
    edit: text => { $('prompt').value = text; context.saveDraft(); context.updateControls(); },
    send: () => context.send({ preventDefault() {} }),
    save: (model = 'catalog-default', effort = 'low') => context.saveModelSettings({ key: context.draftId(), threadId: null, model, effort }),
    settingsEvent: (threadId, settings, seq) => context.events.onmessage({ data: JSON.stringify({ method: 'thread/settings/updated', params: { threadId, settings }, seq }) }),
  };
}

async function stoppedComposer() {
  const h = harness(); await h.context.selectThread('thread');
  h.context.status.resumeSupported = true;
  h.context.state.thread = { ...h.context.state.thread, id: 'thread', cwd: '/A', status: { type: 'idle' } };
  applyEvent(h.context.state, { method: 'turn/completed', params: { threadId: 'thread', turn: { id: 'stopped', status: 'interrupted', items: [] } } });
  h.context.updateControls();
  return h;
}

async function runningComposer(id = 'running-chat') {
  const h = harness(); await h.context.selectThread(id);
  h.context.state.thread = { id, cwd: '/A', status: { type: 'active', activeFlags: [] } };
  applyEvent(h.context.state, { method: 'turn/started', params: { threadId: id, turn: { id: 'running', status: 'inProgress', items: [] } } });
  h.context.updateControls();
  return h;
}

test('external queue reconciliation continues while idle and refreshes history only while active', async () => {
  const h = harness();
  let reads = 0, queueReads = 0;
  h.context.state = { id: 'external', liveUpdates: false, thread: { status: { type: 'idle' } } };
  h.context.readCurrent = async () => { reads++; };
  h.context.sessionActions = { refreshQueue: async () => { queueReads++; } };
  const poll = async () => {
    h.context.syncHistoryRefresh();
    const id = h.context.historyTimer, timer = h.timers.get(id);
    assert.equal(timer.delay, 2500);
    h.timers.delete(id); await timer.run();
  };
  await poll();
  assert.equal(queueReads, 1); assert.equal(reads, 0);
  h.context.state.thread.status.type = 'active';
  await poll();
  assert.equal(queueReads, 2); assert.equal(reads, 1);
  h.context.state.thread.status.type = 'idle';
  await poll();
  assert.equal(queueReads, 3); assert.equal(reads, 1);
});

test('external queue polling pauses when hidden or live, and a stale timer cannot read a different conversation', async () => {
  const h = harness(); let reads = 0;
  h.context.state = { id: 'external', liveUpdates: false, thread: { status: { type: 'idle' } } };
  h.context.sessionActions = { refreshQueue: async () => { reads++; } };
  h.context.syncHistoryRefresh();
  h.context.document.hidden = true; h.context.syncHistoryRefresh();
  assert.equal(h.context.historyTimer, null); assert.equal(h.timers.size, 0);
  h.context.document.hidden = false; h.context.state.liveUpdates = true; h.context.syncHistoryRefresh();
  assert.equal(h.context.historyTimer, null);
  h.context.state.liveUpdates = false; h.context.syncHistoryRefresh();
  const id = h.context.historyTimer, timer = h.timers.get(id); h.timers.delete(id);
  h.context.state = { id: 'another', liveUpdates: false, thread: { status: { type: 'idle' } } };
  await timer.run();
  assert.equal(reads, 0);
});

function escapeEvent(overrides = {}) {
  return { key: 'Escape', defaultPrevented: false, preventDefault() { this.defaultPrevented = true; },
    stopImmediatePropagation() {}, ...overrides };
}

test('Escape requires two distinct presses within two seconds, expires, and button Stop skips confirmation', async () => {
  const h = await runningComposer(), receipt = deferred();
  h.context.respond = () => receipt.promise;
  const keydown = h.windowListeners.get('keydown');
  keydown(escapeEvent({ repeat: true }));
  assert.equal(h.context.stopConfirmation, null);
  keydown(escapeEvent());
  assert.equal(h.$('stop-shortcut').hidden, false);
  assert.equal(h.calls.length, 0);
  keydown(escapeEvent({ repeat: true })); assert.equal(h.calls.length, 0);
  const timeout = [...h.timers.values()].find(timer => timer.delay === 2000);
  assert.ok(timeout); timeout.run();
  assert.equal(h.$('stop-shortcut').hidden, true);
  keydown(escapeEvent()); assert.equal(h.calls.length, 0);
  keydown(escapeEvent());
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].body.turnId, 'running');
  assert.equal(h.$('stop').disabled, true);
  assert.equal(h.$('stop').attributes.get('aria-busy'), 'true');
  assert.equal(h.$('send-status').textContent, '正在停止…');
  await h.context.interrupt(); keydown(escapeEvent());
  assert.equal(h.calls.length, 1);
  receipt.resolve({}); await tick();
  assert.equal(h.context.state.turns.get('running').status, 'interrupted');
  assert.equal(h.$('stop').hidden, true);
  const direct = await runningComposer(); direct.context.respond = async () => ({});
  await direct.context.interrupt();
  assert.equal(direct.calls.length, 1);
  assert.equal(direct.context.stopConfirmation, null);
});

test('Escape leaves IME, modifiers, approval, menus, file mentions, terminal and message editing in control', async () => {
  const h = await runningComposer();
  const keydown = h.windowListeners.get('keydown');
  for (const override of [{ isComposing: true }, { keyCode: 229 }, { ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }, { defaultPrevented: true },
    { target: { closest: () => ({}) } }]) {
    keydown(escapeEvent(override)); assert.equal(h.context.stopConfirmation, null);
  }
  h.context.composing = true; keydown(escapeEvent()); h.context.composing = false;
  h.context.document.hasFocus = () => false; keydown(escapeEvent()); h.context.document.hasFocus = () => true;
  h.context.document.hidden = true; keydown(escapeEvent()); h.context.document.hidden = false;
  h.$('requests').children.push(new Element()); keydown(escapeEvent()); h.$('requests').children = [];
  h.$('file-reference-picker').hidden = false; keydown(escapeEvent()); h.$('file-reference-picker').hidden = true;
  h.$('skill-mention-picker').hidden = false; keydown(escapeEvent()); h.$('skill-mention-picker').hidden = true;
  h.context.document.querySelector = () => ({}); keydown(escapeEvent()); h.context.document.querySelector = () => null;
  assert.equal(h.context.stopConfirmation, null);
  keydown(escapeEvent()); assert.ok(h.context.stopConfirmation);
  h.windowListeners.get('blur')(); assert.equal(h.context.stopConfirmation, null);
  keydown(escapeEvent()); await h.context.selectThread('other');
  assert.equal(h.context.stopConfirmation, null);
  assert.equal(h.calls.length, 0);
});

test('in-flight Stop belongs to its conversation, preserves drafts and permits another conversation to submit', async () => {
  const h = await runningComposer('old'), receipt = deferred(), original = h.context.state;
  h.edit('old draft'); h.context.respond = () => receipt.promise;
  const stopping = h.context.interrupt();
  assert.equal(h.$('send').disabled, true);
  await h.send(); assert.equal(h.calls.length, 1);
  await h.context.selectThread('other');
  h.edit('other task');
  h.context.respond = async () => ({ turn: { id: 'other-running', status: 'inProgress', items: [] } });
  await h.send(); assert.equal(h.calls.at(-1).path, '/api/threads/other/turns');
  h.edit('other new draft');
  receipt.resolve({}); await stopping;
  assert.equal(original.turns.get('running').status, 'interrupted');
  assert.equal(h.context.state.turns.get('other-running').status, 'inProgress');
  assert.equal(h.$('prompt').value, 'other new draft');
  assert.equal(h.storage.get('agents:draft:old'), 'old draft');
  assert.equal(h.$('stop').attributes.get('aria-busy'), 'false');
});

test('late Stop receipt preserves terminal completion and a newer active turn', async () => {
  for (const completed of [true, false]) {
    const h = await runningComposer(), receipt = deferred(), target = h.context.state;
    h.context.respond = () => receipt.promise;
    const stopping = h.context.interrupt();
    if (completed) applyEvent(target, { method: 'turn/completed', params: { threadId: target.id, turn: { id: 'running', status: 'completed', items: [] } } });
    applyEvent(target, { method: 'turn/started', params: { threadId: target.id, turn: { id: 'new-turn', status: 'inProgress', items: [] } } });
    receipt.resolve({}); await stopping;
    assert.equal(target.turns.get('running').status, completed ? 'completed' : 'interrupted');
    assert.equal(target.turns.get('new-turn').status, 'inProgress');
    assert.equal(target.thread.status.type, 'active');
    assert.equal(h.calls.length, 1);
  }
});

test('returning to the same chat before its receipt updates the new view of the exact stopped turn', async () => {
  const h = await runningComposer('old'), receipt = deferred();
  h.context.respond = () => receipt.promise;
  const stopping = h.context.interrupt();
  await h.context.selectThread('other'); await h.context.selectThread('old');
  const reopened = h.context.state;
  reopened.thread = { id: 'old', status: { type: 'active' } };
  applyEvent(reopened, { method: 'turn/started', params: { threadId: 'old', turn: { id: 'running', status: 'inProgress', items: [] } } });
  h.context.updateControls(); assert.equal(h.$('stop').disabled, true);
  receipt.resolve({}); await stopping;
  assert.equal(reopened.turns.get('running').status, 'interrupted');
  assert.equal(reopened.thread.status.type, 'idle');
  assert.equal(h.$('stop').hidden, true);
});

test('unknown Stop reads only its selected conversation, keeps a retryable check after read failure and never repeats a write', async () => {
  const h = await runningComposer(), target = h.context.state;
  h.context.respond = async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); };
  let reads = 0;
  h.context.readCurrent = async () => { reads++; return false; };
  h.edit('retained draft'); await h.context.interrupt();
  assert.equal(reads, 1); assert.equal(h.calls.length, 1);
  assert.equal(h.$('stop-pending').hidden, false);
  assert.equal(h.$('stop').disabled, true);
  assert.equal(h.$('prompt').value, 'retained draft');
  h.context.readCurrent = async () => { reads++; return true; };
  await h.context.checkInterrupt();
  assert.equal(h.calls.length, 1);
  assert.equal(h.$('stop-pending').hidden, true);
  assert.equal(h.$('stop').disabled, false);
  assert.equal(target.turns.get('running').status, 'inProgress');
  assert.match(h.notices.at(-1), /仍在运行/);
  h.context.respond = async () => ({}); await h.context.interrupt();
  assert.equal(h.calls.length, 2);
  assert.equal(target.turns.get('running').status, 'interrupted');
});

test('task Stop pauses a goal, reflects native turns and preserves its independent draft', async () => {
  const h = await runningComposer();
  h.context.status.taskStopSupported = true;
  h.context.state.goal = { threadId: h.context.state.id, status: 'active' };
  h.edit('task draft');
  h.context.respond = async () => ({ taskStop: true, interruptedTurnIds: ['running'], goal: { threadId: h.context.state.id, status: 'paused' }, goalEventCursor: 5, warnings: [] });
  await h.context.interrupt();
  assert.equal(h.calls[0].path, '/api/threads/running-chat/stop');
  assert.equal(h.context.state.goal.status, 'paused'); assert.equal(h.context.state.turns.get('running').status, 'interrupted');
  assert.equal(h.$('stop').hidden, true); assert.equal(h.$('prompt').value, 'task draft');
});

test('an active goal between turns retains Stop and its Escape confirmation without offering Resume', async () => {
  const h = await stoppedComposer(); h.context.status.taskStopSupported = true;
  h.context.state.goal = { threadId: 'thread', status: 'active' }; h.context.updateControls();
  assert.equal(h.$('stop').hidden, false); assert.notEqual(h.$('send').attributes.get('aria-label'), '继续任务');
  h.windowListeners.get('keydown')(escapeEvent()); assert.equal(h.$('stop-shortcut').hidden, false);
  h.context.respond = async () => ({ taskStop: true, interruptedTurnIds: [], goal: { threadId: 'thread', status: 'paused' }, goalEventCursor: 1, warnings: [] });
  await h.context.interrupt();
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0].body)), {});
  assert.equal(h.context.state.turns.get('stopped').status, 'interrupted'); assert.equal(h.$('stop').hidden, true);
});

test('unknown task Stop keeps its gate until the goal read succeeds and checking never repeats Stop', async () => {
  const h = await runningComposer(); h.context.status.taskStopSupported = true;
  h.context.state.goal = { threadId: h.context.state.id, status: 'active' }; h.context.state.goalKnown = true;
  h.context.respond = async () => { throw Object.assign(new Error('lost task receipt'), { uncertain: true }); };
  h.context.readCurrent = async () => {
    h.context.state.goalReadError = 'goal read unavailable';
    applyEvent(h.context.state, { method: 'turn/completed', params: { threadId: h.context.state.id, turn: { id: 'running', status: 'interrupted', items: [] } } });
    h.context.updateControls(); return true;
  };
  h.edit('kept'); await h.context.interrupt();
  assert.equal(h.context.interruptions.size, 1); assert.equal(h.$('stop-pending').hidden, false);
  assert.match(h.$('stop-pending-message').textContent, /goal read unavailable/);
  h.context.readCurrent = async () => {
    applyEvent(h.context.state, { method: 'thread/goal/updated', seq: 4, params: { threadId: h.context.state.id, goal: { threadId: h.context.state.id, status: 'paused' } } });
    h.context.updateControls(); return true;
  };
  await h.context.checkInterrupt();
  assert.equal(h.context.interruptions.size, 0); assert.equal(h.$('stop-pending').hidden, true);
  assert.equal(h.$('prompt').value, 'kept'); assert.equal(h.calls.length, 1);
});

test('partial task Stop leaves the active goal stoppable and surfaces its pause warning', async () => {
  const h = await runningComposer(); h.context.status.taskStopSupported = true;
  h.context.respond = async () => ({ taskStop: true, interruptedTurnIds: ['running'], goal: { threadId: h.context.state.id, status: 'active' },
    goalEventCursor: 2, warnings: ['任务目标暂停未确认'] });
  await h.context.interrupt();
  assert.equal(h.$('stop').hidden, false); assert.equal(h.$('stop').disabled, false);
  assert.match(h.notices.at(-1), /未全部确认/);
});

test('a stopped turn with an unreadable goal retains the check action and draft until a read confirms the goal', async () => {
  const h = await runningComposer(); h.context.status.taskStopSupported = true;
  h.context.state.goal = null; h.context.state.goalKnown = true;
  h.edit('keep after partial stop');
  h.context.respond = async () => ({ taskStop: true, interruptedTurnIds: ['running'], warnings: ['任务目标暂停未确认：read unavailable'] });
  h.context.readCurrent = async () => { h.context.state.goalReadError = 'read unavailable'; h.context.updateControls(); return true; };
  await h.context.interrupt();
  assert.equal(h.context.state.turns.get('running').status, 'interrupted');
  assert.equal(h.$('stop-pending').hidden, false); assert.equal(h.$('send').disabled, true);
  assert.match(h.$('stop-pending-message').textContent, /read unavailable/);
  h.context.readCurrent = async () => {
    applyEvent(h.context.state, { method: 'thread/goal/updated', seq: 4, params: { threadId: h.context.state.id, goal: null } });
    return true;
  };
  await h.context.checkInterrupt();
  assert.equal(h.$('stop-pending').hidden, true); assert.equal(h.$('send').disabled, false);
  assert.equal(h.$('prompt').value, 'keep after partial stop'); assert.equal(h.calls.length, 1);
});

test('a malformed task Stop receipt remains unknown without projecting an interruption', async () => {
  const h = await runningComposer(); h.context.status.taskStopSupported = true;
  h.context.respond = async () => ({});
  await h.context.interrupt();
  assert.equal(h.context.state.turns.get('running').status, 'inProgress');
  assert.equal(h.$('stop-pending').hidden, false); assert.equal(h.calls.length, 1);
});

test('a goal status write gates its composer and Escape while an unknown result still permits Stop', async () => {
  const h = await runningComposer(); h.edit('independent draft');
  const entry = { phase: 'sending' };
  h.context.goalControl = { pending: id => id === h.context.state.id ? entry : null, render() {} };
  h.context.updateControls(); await h.send();
  await h.context.answerRequest({ id: 'approval' }, { decision: 'accept' }, { dataset: {} }, {});
  h.windowListeners.get('keydown')(escapeEvent());
  assert.equal(h.calls.length, 0); assert.equal(h.$('send').disabled, true); assert.equal(h.$('stop').disabled, true);
  entry.phase = 'unknown'; h.context.updateControls();
  await h.context.answerRequest({ id: 'approval' }, { decision: 'accept' }, { dataset: {} }, {});
  assert.equal(h.calls.length, 0);
  assert.equal(h.$('stop').disabled, false); assert.equal(h.$('prompt').value, 'independent draft');
});

test('late unknown Stop never reads or shows errors over another conversation', async () => {
  const h = await runningComposer('old'), receipt = deferred();
  h.context.respond = () => receipt.promise;
  const stopping = h.context.interrupt();
  await h.context.selectThread('other');
  let reads = 0; h.context.readCurrent = async () => { reads++; return true; };
  h.edit('other draft');
  receipt.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await stopping;
  assert.equal(reads, 0); assert.equal(h.notices.length, 0);
  assert.equal(h.$('stop-pending').hidden, true);
  assert.equal(h.$('prompt').value, 'other draft');
  assert.equal(h.context.interruptions.get('old').phase, 'unknown');
});

test('checking an unknown Stop clears an earlier read error even when rendering already resolved the interruption', async () => {
  const h = await runningComposer();
  h.context.respond = async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); };
  h.context.readCurrent = async () => { h.context.showNotice('对话同步失败：暂时无法读取'); return false; };
  h.edit('retained draft'); await h.context.interrupt();
  assert.match(h.notices.at(-1), /同步失败/);
  h.context.readCurrent = async () => {
    applyEvent(h.context.state, { method: 'turn/completed', params: {
      threadId: h.context.state.id, turn: { id: 'running', status: 'interrupted', items: [] },
    } });
    h.context.updateControls();
    assert.equal(h.context.interruptions.size, 0);
    return true;
  };
  await h.context.checkInterrupt();
  assert.equal(h.notices.at(-1), '');
  assert.equal(h.$('stop-pending').hidden, true);
  assert.equal(h.$('stop').hidden, true);
  assert.equal(h.$('prompt').value, 'retained draft');
  assert.equal(h.calls.length, 1);
});

test('native terminal observation resolves unknown Stop and a definite rejection only refreshes its target', async () => {
  const h = await runningComposer();
  h.context.respond = async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); };
  await h.context.interrupt();
  applyEvent(h.context.state, { method: 'turn/completed', params: { threadId: h.context.state.id, turn: { id: 'running', status: 'completed', items: [] } } });
  h.context.updateControls();
  assert.equal(h.context.interruptions.size, 0);
  assert.equal(h.$('stop-pending').hidden, true);
  const rejected = await runningComposer(); let reads = 0;
  rejected.context.respond = async () => { throw new Error('expected active turn id changed'); };
  rejected.context.readCurrent = async () => { reads++; };
  await rejected.context.interrupt();
  assert.equal(reads, 1); assert.equal(rejected.calls.length, 1);
  assert.equal(rejected.context.state.turns.get('running').status, 'inProgress');
  assert.match(rejected.notices.at(-1), /停止失败/);
  assert.equal(rejected.$('stop').disabled, false);
});

test('empty stopped composer shows native Resume while text or file drafts retain Send and empty Enter remains inert', async () => {
  const h = await stoppedComposer(), initial = h.calls.length;
  assert.equal(h.$('send').attributes.get('aria-label'), '继续任务');
  assert.equal(h.$('send').type, 'button');
  assert.equal(h.$('send').disabled, false);
  await h.send(); assert.equal(h.calls.length, initial);
  h.edit('new requirement');
  assert.equal(h.$('send').attributes.get('aria-label'), '发送消息');
  h.edit(''); const files = fileDraft(h, [{ path: '/A/task.md' }]); h.context.updateControls();
  assert.equal(h.$('send').attributes.get('aria-label'), '发送消息');
  files.select([]); assert.equal(h.$('send').attributes.get('aria-label'), '继续任务');
  h.context.status.resumeSupported = false; h.context.updateControls();
  assert.equal(h.$('send').disabled, true);
  await h.context.resumeTask(); assert.equal(h.calls.length, initial);
});

test('Resume sends no draft content and preserves new text, files and mode while the receipt is in flight', async () => {
  const h = await stoppedComposer(), receipt = deferred();
  const files = fileDraft(h, []);
  h.context.sessionActions = { syncContext() {}, submission: () => ({ mode: 'plan' }), afterSubmission() {} };
  h.context.respond = () => receipt.promise;
  const resuming = h.context.resumeTask();
  const request = h.calls.at(-1);
  assert.equal(request.path, '/api/threads/thread/resume');
  assert.deepEqual(JSON.parse(JSON.stringify(request.body)), { turnId: 'stopped', clientUserMessageId: 'message-id', mode: 'plan' });
  assert.equal(h.$('send').disabled, true);
  await h.context.resumeTask(); assert.equal(h.calls.at(-1), request);
  h.edit('new draft'); files.select([{ path: '/A/new.md' }]);
  receipt.resolve({ turn: { id: 'continued', status: 'inProgress', items: [] }, settings: { model: 'existing' } }); await resuming;
  assert.equal(h.$('prompt').value, 'new draft');
  assert.equal(files.selected.items[0].path, '/A/new.md');
  assert.equal(h.context.submissions.pending('thread'), undefined);
  assert.equal(h.context.state.thread.model, 'existing');
});

test('unknown Resume prevents another continuation and confirms only through its receipt lookup without clearing a new draft', async () => {
  const h = await stoppedComposer();
  h.context.respond = () => { throw Object.assign(new Error('lost'), { uncertain: true }); };
  await h.context.resumeTask(); const entry = h.context.submissions.pending('thread'), count = h.calls.length;
  assert.equal(entry.route, 'resume'); assert.equal(entry.phase, 'unknown');
  await h.context.resumeTask(); assert.equal(h.calls.length, count);
  h.edit('keep this');
  h.context.status.submissionReconciliationSupported = true;
  h.context.respond = () => ({ clientUserMessageId: entry.clientUserMessageId, status: 'accepted', match: { kind: 'resume', turnId: 'continued' }, nextCursor: null });
  await h.context.submissions.reconcile('thread');
  assert.equal(h.context.submissions.pending('thread'), undefined);
  assert.equal(h.$('prompt').value, 'keep this');
  assert.match(h.calls.at(-1).path, /kind=resume$/);
});

test('a rejected Resume releases the gate and a queued Resume preserves an existing composer draft and complete input', async () => {
  const h = await stoppedComposer(); h.context.respond = () => { throw new Error('changed turn'); };
  await h.context.resumeTask(); assert.equal(h.context.submissions.pending('thread'), undefined);
  assert.equal(h.context.busy, false); assert.match(h.notices.at(-1), /changed turn/);
  h.edit('independent draft');
  const item = { id: 'queued', clientUserMessageId: 'queued-client', input: [{ type: 'text', text: 'queued input' }, { type: 'image', url: 'data:image/png;base64,fixture' }] };
  h.context.respond = () => ({ turn: { id: 'queued-turn', status: 'inProgress', items: [] } });
  await h.context.resumeTask(item);
  assert.equal(h.calls.at(-1).path, '/api/threads/thread/queue/resume');
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.at(-1).body)), { queuedSubmissionId: item.id, clientUserMessageId: item.clientUserMessageId, input: item.input });
  assert.equal(h.$('prompt').value, 'independent draft');
});

test('uncertain composer sends block resubmission and plan execution until an exact native match', async () => {
  const h = harness(); await h.context.selectThread('thread');
  h.context.respond = async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); };
  h.edit('original message'); await h.send();
  const entry = h.context.submissions.pending('thread');
  assert.equal(entry.phase, 'unknown');
  assert.equal(h.$('send').disabled, true);
  assert.equal(h.$('submission-pending').hidden, false);
  const writes = h.calls.length;
  h.edit('new draft'); await h.send(); await h.context.implementPlan('plan', 'plan-key');
  assert.equal(h.calls.length, writes);
  h.context.submissions.observeItems('thread', [{ type: 'userMessage', id: 'wrong', clientId: 'other' }]);
  assert.equal(h.$('send').disabled, true);
  h.context.submissions.observeItems('thread', [{ type: 'userMessage', id: 'accepted', clientId: entry.clientUserMessageId }]);
  assert.equal(h.context.submissions.pending('thread'), undefined);
  assert.equal(h.$('prompt').value, 'new draft');
  assert.equal(h.$('send').disabled, false);
});

test('a native acceptance before HTTP failure preserves a newer draft and prevents a false unknown state', async () => {
  const h = harness(); await h.context.selectThread('thread'); h.context.connectEvents();
  const receipt = deferred(); h.context.respond = () => receipt.promise;
  h.edit('original message'); const sending = h.send();
  const entry = h.context.submissions.pending('thread');
  h.context.events.onmessage({ data: JSON.stringify({ method: 'item/started', params: { threadId: 'thread', turnId: 'turn',
    item: { type: 'userMessage', id: 'accepted', clientId: entry.clientUserMessageId, content: [{ type: 'text', text: 'original message' }] } }, seq: 1 }) });
  h.edit('new draft'); receipt.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await sending;
  assert.equal(h.context.submissions.pending('thread'), undefined);
  assert.equal(h.$('prompt').value, 'new draft');
  assert.equal(h.notices.some(notice => notice.includes('发送结果待确认')), false);
});

test('unknown submission allows stopping an observed active turn and sending in another thread', async () => {
  const h = harness(); await h.context.selectThread('thread');
  h.context.respond = async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); };
  h.edit('original message'); await h.send();
  h.context.applyEvent(h.context.state, { method: 'turn/started', params: { threadId: 'thread', turn: { id: 'active', status: 'inProgress', items: [] } } });
  h.context.updateControls();
  assert.equal(h.$('stop').disabled, false);
  h.context.respond = async path => path.endsWith('/interrupt') ? {} : { turn: { id: 'other-turn', status: 'inProgress', items: [] } };
  await h.context.interrupt();
  assert.ok(h.context.submissions.pending('thread'));
  await h.context.selectThread('other'); h.edit('other message'); await h.send();
  assert.ok(h.calls.some(call => call.path === '/api/threads/other/turns'));
  assert.ok(h.context.submissions.pending('thread'));
});

test('malformed composer success retains its draft and pending ID', async () => {
  const h = harness(); await h.context.selectThread('thread'); h.context.respond = async () => ({});
  h.edit('retain me'); await h.send();
  assert.equal(h.$('prompt').value, 'retain me');
  assert.equal(h.context.submissions.pending('thread').phase, 'unknown');
  assert.equal(h.$('send').disabled, true);
});

test('implementing a plan shares the pending-send gate and preserves the composer draft', async () => {
  const h = harness(); await h.context.selectThread('thread');
  h.context.respond = async () => { throw Object.assign(new Error('lost plan receipt'), { uncertain: true }); };
  h.edit('independent draft'); await h.context.implementPlan('the plan', 'plan-key');
  const entry = h.context.submissions.pending('thread');
  const calls = h.calls.length;
  await h.send(); await h.context.implementPlan('another plan', 'another-key');
  assert.equal(h.calls.length, calls);
  h.context.submissions.observeItems('thread', [{ type: 'userMessage', id: 'plan-user', clientId: entry.clientUserMessageId }]);
  assert.equal(h.$('prompt').value, 'independent draft');
  assert.equal(h.$('send').disabled, false);
});

function fileDraft(h, items) {
  let selected = { scope: h.context.draftId(), items };
  const cleared = [], carried = [];
  h.context.fileReferences = {
    snapshot: () => selected, hasFiles: () => selected.items.length > 0, syncContext() {},
    clear: sent => cleared.push(sent),
    carry: (source, target, options) => carried.push({ source, target, move: options.move }),
  };
  return { cleared, carried, get selected() { return selected; },
    select(nextItems) { selected = { scope: h.context.draftId(), items: nextItems }; h.context.updateControls(); },
  };
}

function editComposerText(h, text, inputType = 'insertFromPaste') {
  const input = h.$('prompt');
  input.listeners.get('beforeinput')({ inputType });
  input.value = text; input.setSelectionRange(text.length, text.length, 'none');
  input.listeners.get('input')({ inputType });
}

function composerUndo(h, redo = false) {
  h.context.composerHistory.handleKeydown({ target: h.$('prompt'), key: 'z', ctrlKey: true, shiftKey: redo,
    preventDefault() { this.defaultPrevented = true; } });
}

test('an accepted file-only message clears even an empty draft text history', async () => {
  const h = harness(); await h.context.selectThread('files');
  editComposerText(h, 'discarded text'); editComposerText(h, '', 'deleteByCut');
  fileDraft(h, [{ id: 'file', path: '/A/context.txt' }]);
  await h.send(); composerUndo(h);
  assert.equal(h.$('prompt').value, ''); assert.equal(h.calls.filter(call => call.path.endsWith('/turns')).length, 1);
});

test('a rejected submission keeps local text Undo and Redo without another submission', async () => {
  const h = harness(); await h.context.selectThread('thread');
  h.context.respond = async () => { throw new Error('rejected'); };
  editComposerText(h, 'draft'); await h.send();
  const calls = h.calls.length;
  composerUndo(h); assert.equal(h.$('prompt').value, '');
  composerUndo(h, true); assert.equal(h.$('prompt').value, 'draft');
  assert.equal(h.calls.length, calls);
});

test('a late accepted submission preserves the later draft text history', async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('thread');
  editComposerText(h, 'sent text'); h.context.respond = () => receipt.promise;
  const pending = h.send(); editComposerText(h, 'next draft');
  receipt.resolve({ turn: { id: 'accepted', status: 'inProgress' } }); await pending;
  assert.equal(h.$('prompt').value, 'next draft');
  composerUndo(h); assert.equal(h.$('prompt').value, 'sent text');
  composerUndo(h, true); assert.equal(h.$('prompt').value, 'next draft');
});

test('recovered composer submissions clear only the sent snapshots, display compact feedback and project a new turn', async () => {
  for (const recovery of ['turns', 'queue']) {
    const h = harness(), receipt = deferred(), cleared = [];
    await h.context.selectThread('thread');
    h.context.state.order.push('running');
    h.context.state.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
    const sentImage = { scope: 'thread', items: [{ id: 'image', dataUrl: 'data:image/png;base64,fixture' }] };
    h.context.attachments = { snapshot: () => sentImage, hasImages: () => true, pending: () => false,
      syncContext() {}, clear: value => cleared.push(value) };
    const files = fileDraft(h, [{ id: 'old-file', path: '/A/old.md' }]), sentFiles = files.selected;
    h.edit('original supplement');
    h.context.respond = () => receipt.promise;
    const sending = h.send();
    assert.equal(h.calls.at(-1).path, '/api/threads/thread/steer');
    h.edit('next draft'); files.select([{ id: 'new-file', path: '/A/new.md' }]);
    receipt.resolve(recovery === 'turns' ? { submittedAs: 'turns', turn: { id: 'new-turn', status: 'inProgress', items: [] } }
      : { submittedAs: 'queue', reason: 'compact', queuedSubmission: { id: 'queued', clientUserMessageId: 'message-id', input: [{ type: 'text', text: 'original supplement' }] } });
    await sending;
    assert.equal(h.calls.length, 1);
    assert.deepEqual(cleared, [sentImage]);
    assert.deepEqual(files.cleared, [sentFiles]);
    assert.equal(h.$('prompt').value, 'next draft');
    assert.equal(h.context.submissions.pending('thread'), undefined);
    if (recovery === 'turns') assert.equal(h.context.state.turns.has('new-turn'), true);
    else assert.equal(h.notices.at(-1), '正在压缩上下文，消息已排队。');
  }
});

test('redirected Steer confirms its original snapshot, preserves newer drafts and refreshes only the selected conversation', async () => {
  for (const later of ['same', 'new-draft', 'other-thread']) {
    const h = harness(), receipt = deferred(), cleared = [];
    await h.context.selectThread('thread');
    h.context.state.order.push('running');
    h.context.state.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
    const image = { scope: 'thread', items: [{ id: 'image', dataUrl: 'data:image/png;base64,fixture' }] };
    h.context.attachments = { snapshot: () => image, hasImages: () => true, pending: () => false,
      syncContext() {}, clear: value => cleared.push(value) };
    const files = fileDraft(h, [{ path: '/A/old.md' }]), originalFiles = files.selected;
    h.edit('original supplement');
    h.context.respond = () => receipt.promise;
    const sending = h.send();
    if (later === 'other-thread') await h.context.selectThread('other');
    if (later !== 'same') { h.edit('new draft'); files.select([{ path: '/A/new.md' }]); }
    let reads = 0;
    h.context.readCurrent = async () => { reads++; };
    receipt.resolve({ turnId: 'current-turn', redirectedFromTurnId: 'running', clientUserMessageId: 'message-id' });
    await sending;
    assert.equal(h.context.submissions.pending('thread'), undefined);
    assert.equal(h.$('prompt').value, later === 'same' ? '' : 'new draft');
    assert.deepEqual(cleared, [image]);
    assert.deepEqual(files.cleared, [originalFiles]);
    if (later !== 'same') assert.equal(files.selected.items[0].path, '/A/new.md');
    assert.equal(reads, later === 'other-thread' ? 0 : 1);
    assert.equal(h.context.selectedId, later === 'other-thread' ? 'other' : 'thread');
    assert.equal(h.calls.filter(call => call.path.endsWith('/steer')).length, 1);
  }
});

test('a resync requested while a previous pass is waiting runs after that pass settles', async () => {
  const h = harness();
  const first = deferred();
  let reads = 0;
  h.context.readCurrent = async () => { if (++reads === 1) await first.promise; };
  h.context.respond = async () => ({ connected: true });
  const initial = h.context.resync();
  await tick();
  await h.context.resync();
  await h.context.resync();
  assert.equal(reads, 1);
  first.resolve();
  await initial;
  assert.equal(reads, 2);
  assert.equal(h.context.resyncPending, false);
  assert.equal(h.context.resyncAgain, false);
});

test('authoritative disconnection clears cards, stale status cannot reconnect controls, and a new stream accepts a fresh server revision', () => {
  const h = harness();
  h.context.status.completionNotificationsSupported = true;
  h.context.state = createThreadState('old'); h.context.selectedId = 'old';
  h.context.state.requests.set('old-request', { id: 'old-request' });
  h.context.state.requestsRevision = 9;
  h.context.updateStatus({ connected: false, pendingRequests: { revision: 10, requests: [] } });
  assert.equal(h.context.state.requests.size, 0);
  assert.equal(h.context.state.requestsRevision, 10);
  h.context.updateStatus({ connected: true, pendingRequests: { revision: 9, requests: [{ id: 'old-request' }] } });
  assert.equal(h.context.status.connected, false);
  assert.equal(h.context.status.pendingRequests.revision, 10);
  h.context.connectEvents();
  h.context.events.onopen();
  assert.equal(h.context.state.requestsRevision, null);
  assert.equal(h.context.status.completionNotificationsSupported, undefined);
  h.context.events.onmessage({ data: JSON.stringify({ method: 'workbench/status', params: {
    connected: true, pendingRequests: { revision: 0, requests: [] },
  } }) });
  assert.equal(h.context.status.connected, true);
  assert.equal(h.context.status.pendingRequests.revision, 0);
  assert.equal(h.context.status.completionNotificationsSupported, undefined);
});

test('a newer model notification survives the write receipt and preserves the draft and plan mode', async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('model-thread');
  h.context.state.thread = { id: 'model-thread', model: 'configured', reasoningEffort: 'high', collaborationMode: 'plan', sandboxMode: 'read-only' };
  h.edit('keep draft'); h.context.respond = () => receipt.promise;
  const pending = h.context.saveModelSettings({ key: 'model-thread', threadId: 'model-thread', model: 'catalog-default', effort: 'low' });
  assert.equal(h.calls.at(-1).path, '/api/threads/model-thread/model');
  assert.deepEqual({ ...h.calls.at(-1).body }, { model: 'catalog-default', effort: 'low' });
  applyEvent(h.context.state, { method: 'thread/settings/updated', params: { threadId: 'model-thread', settings: { model: 'external-model', reasoningEffort: 'max' } } });
  receipt.resolve({ settings: { model: 'catalog-default', reasoningEffort: 'low' } }); await pending;
  assert.equal(h.context.state.thread.model, 'external-model');
  assert.equal(h.context.state.thread.collaborationMode, 'plan');
  assert.equal(h.context.state.thread.sandboxMode, 'read-only');
  assert.equal(h.$('prompt').value, 'keep draft');
});

test('pending model settings block click and keyboard sending only for their own draft', async () => {
  const h = harness(); await h.context.selectThread('A'); h.edit('A draft');
  h.context.modelPicker = { pending: key => key === 'A', refresh() {}, close() {} };
  h.context.updateControls(); assert.equal(h.$('send').disabled, true);
  const before = h.calls.length; await h.send(); assert.equal(h.calls.length, before);
  await h.context.selectProject('/B'); h.edit('B draft');
  assert.equal(h.$('send').disabled, false);
  assert.equal(h.$('prompt').value, 'B draft');
});

test('a late model reply stays with its source conversation, and reselecting it rereads authoritative settings', async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('A');
  h.context.state.thread = { id: 'A', model: 'configured', reasoningEffort: 'high' };
  h.context.respond = async path => path.endsWith('/model') ? receipt.promise : { thread: { id: 'A', model: 'external-model', reasoningEffort: 'max' } };
  const pending = h.context.saveModelSettings({ key: 'A', threadId: 'A', model: 'catalog-default', effort: 'low' });
  await h.context.selectThread('B'); h.context.state.thread = { id: 'B', model: 'B-model' }; h.edit('B draft');
  receipt.resolve({ settings: { model: 'catalog-default', reasoningEffort: 'low' } }); await pending;
  assert.equal(h.context.state.thread.model, 'B-model'); assert.equal(h.$('prompt').value, 'B draft');
  const nextReceipt = deferred(); await h.context.selectThread('A');
  h.context.respond = async path => path.endsWith('/model') ? nextReceipt.promise : { thread: { id: 'A', model: 'external-model', reasoningEffort: 'max' } };
  const next = h.context.saveModelSettings({ key: 'A', threadId: 'A', model: 'catalog-default', effort: 'low' });
  await h.context.selectThread('B'); await h.context.selectThread('A');
  nextReceipt.resolve({ settings: { model: 'catalog-default', reasoningEffort: 'low' } }); await next;
  assert.equal(h.calls.at(-1).path, '/api/threads/A');
  assert.equal(h.context.state.thread.model, 'external-model');
});

test('permission requests describe network access, exact paths, globs and special directory scopes', () => {
  const h = harness();
  const text = h.context.permissionRequestText({ network: { enabled: true }, fileSystem: { entries: [
    { access: 'read', path: { type: 'path', path: '/file with space' } },
    { access: 'write', path: { type: 'glob_pattern', pattern: '/reports/**' } },
    { access: 'deny', path: { type: 'special', value: { kind: 'root' } } },
    { access: 'read', path: { type: 'special', value: { kind: 'project_roots', subpath: 'docs' } } },
  ], read: ['/legacy-read'], write: ['/legacy-write'] } });
  assert.match(text, /网络访问/); assert.match(text, /读取：\/file with space/); assert.match(text, /写入：\/reports\/\*\*/);
  assert.match(text, /禁止：\//); assert.match(text, /项目目录\/docs/); assert.match(text, /读取：\/legacy-read/); assert.match(text, /写入：\/legacy-write/);
});

test('new draft permission choices stay local until creation and preserve model and text', async () => {
  const h = harness(); await h.context.selectProject('/A'); h.edit('keep draft');
  const session = h.context.newSession;
  await h.context.savePermissionSettings({ key: h.context.draftId(), threadId: null, session,
    choice: { id: 'ask', permissionProfileId: ':workspace', sandboxMode: 'workspace-write', approvalPolicy: 'on-request', approvalsReviewer: 'user' } });
  assert.equal(h.context.newSession.model, 'configured');
  assert.equal(h.context.newSession.effort, 'xhigh');
  assert.equal(h.$('prompt').value, 'keep draft');
  assert.equal(h.calls.filter(call => call.body).length, 0);
  assert.equal(h.context.sessionOverrides().permissionSelection, 'ask');
  await h.send();
  assert.equal(h.calls.find(call => call.path === '/api/threads').body.permissionSelection, 'ask');
  await h.context.selectProject('/B');
  await assert.rejects(h.context.savePermissionSettings({ threadId: null, session, choice: { id: 'full-access' } }), /新对话已变化/);
  assert.equal(h.context.newSession.permissionSelection, undefined);
});

test('new draft Ultra confirmation is read-only, then stores the restricted mode with model and effort until first send', async () => {
  const h = harness(); await h.context.selectProject('/A'); h.edit('keep draft');
  h.context.status.threadPermissionsSupported = true;
  const choice = { id: 'ask', label: '请求审批', allowed: true, permissionProfileId: ':workspace', sandboxMode: 'workspace-write', approvalPolicy: 'on-request', approvalsReviewer: 'user' };
  h.context.respond = async () => ({ restrictedChoice: choice, choices: [choice] });
  const value = { key: h.context.draftId(), session: h.context.newSession, model: 'configured', effort: 'ultra' };
  const first = await h.context.saveModelSettings(value);
  assert.equal(first.requiresConfirmation, 'ultraFullAccess'); assert.equal(h.context.newSession.effort, 'xhigh');
  assert.equal(h.calls.filter(call => call.body).length, 0);
  await h.context.saveModelSettings({ ...value, permissionSelection: 'ask' });
  assert.equal(h.context.newSession.effort, 'ultra'); assert.equal(h.context.effectivePermissions().sandboxMode, 'workspace-write');
  assert.deepEqual({ ...h.context.sessionOverrides() }, { effort: 'ultra', permissionSelection: 'ask' });
  assert.equal(h.$('prompt').value, 'keep draft'); assert.equal(h.calls.filter(call => call.body).length, 0);
});

test('a late draft Ultra preparation cannot change another project and changed restrictions preserve the original draft', async () => {
  const h = harness(); await h.context.selectProject('/A'); h.context.status.threadPermissionsSupported = true;
  const slow = deferred(); h.context.respond = path => path.startsWith('/api/permissions?') ? slow.promise : config();
  const value = { key: h.context.draftId(), session: h.context.newSession, model: 'configured', effort: 'ultra' };
  const pending = h.context.saveModelSettings(value), rejected = assert.rejects(pending, /新对话已变化/);
  await h.context.selectProject('/B'); h.edit('B draft'); slow.resolve({ restrictedChoice: null }); await rejected;
  assert.equal(h.context.newSession.effort, 'xhigh'); assert.equal(h.$('prompt').value, 'B draft');
  h.context.respond = async () => ({ choices: [{ id: 'ask', allowed: false }] });
  await assert.rejects(h.context.saveModelSettings({ key: h.context.draftId(), session: h.context.newSession,
    model: 'catalog-default', effort: 'ultra', permissionSelection: 'ask' }), /受限权限已变化/);
  assert.equal(h.context.newSession.model, 'configured'); assert.equal(h.context.newSession.effort, 'xhigh');
});

test('joint model saves transmit only the selected permission and reconcile model plus actual native permissions', async () => {
  const h = harness(); await h.context.selectThread('A'); h.context.status.threadPermissionsSupported = true;
  h.context.state.thread = { id: 'A', model: 'configured', sandboxMode: 'danger-full-access', collaborationMode: 'plan' }; h.edit('keep draft');
  h.context.respond = async path => ({ settings: { model: 'catalog-default', reasoningEffort: 'ultra', sandboxMode: 'workspace-write', permissionProfileId: ':workspace' }, choices: [] });
  const value = { key: 'A', threadId: 'A', model: 'catalog-default', effort: 'ultra', permissionSelection: 'ask' };
  await h.context.saveModelSettings(value);
  assert.deepEqual({ ...h.calls.at(-1).body }, { model: 'catalog-default', effort: 'ultra', permissionSelection: 'ask' });
  h.context.respond = async () => ({ settings: { model: 'external', reasoningEffort: 'high', sandboxMode: 'read-only', permissionProfileId: ':read-only' } });
  await h.context.reloadModelSettings(value);
  assert.equal(h.calls.at(-1).path, '/api/threads/A/permissions?refresh=1');
  assert.equal(h.context.state.thread.model, 'external'); assert.equal(h.context.state.thread.sandboxMode, 'read-only');
  assert.equal(h.context.state.thread.collaborationMode, 'plan'); assert.equal(h.$('prompt').value, 'keep draft');
});

test('pending permissions block sending in their own conversation and preserve other drafts', async () => {
  const h = harness(); await h.context.selectThread('A'); h.edit('A draft');
  h.context.permissionPicker = { pending: key => key === 'A', refresh() {}, close() {} };
  h.context.updateControls(); assert.equal(h.$('send').disabled, true);
  assert.equal(h.$('model-trigger').disabled, true);
  const before = h.calls.length; await h.send(); assert.equal(h.calls.length, before);
  await h.context.selectProject('/B'); h.edit('B draft');
  assert.equal(h.$('send').disabled, false); assert.equal(h.$('prompt').value, 'B draft');
});

test('newer permission events survive late save and read receipts', async () => {
  for (const action of ['save', 'read']) {
    const h = harness(), receipt = deferred(); await h.context.selectThread('A');
    h.context.state.thread = { id: 'A', model: 'configured', collaborationMode: 'plan' }; h.edit('keep draft');
    h.context.respond = () => receipt.promise;
    const pending = action === 'save' ? h.context.savePermissionSettings({ key: 'A', threadId: 'A', choice: { id: 'ask' } })
      : h.context.loadPermissionSettings({ key: 'A', threadId: 'A' }, { refresh: true });
    applyEvent(h.context.state, { method: 'thread/settings/updated', params: { threadId: 'A', settings: {
      permissionProfileId: 'external', approvalsReviewer: 'auto_review', sandboxMode: 'read-only',
    } } });
    receipt.resolve({ settings: { permissionProfileId: ':workspace', approvalsReviewer: 'user', sandboxMode: 'workspace-write' }, choices: [] });
    await pending;
    assert.equal(h.context.state.thread.permissionProfileId, 'external');
    assert.equal(h.context.state.thread.approvalsReviewer, 'auto_review');
    assert.equal(h.context.state.thread.collaborationMode, 'plan'); assert.equal(h.$('prompt').value, 'keep draft');
  }
});

test('a permission reply after leaving and returning reads the current conversation settings', async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('A');
  h.context.respond = async path => path.endsWith('/permissions?refresh=1')
    ? { settings: { permissionProfileId: 'external', sandboxMode: 'read-only' }, choices: [] } : receipt.promise;
  const pending = h.context.savePermissionSettings({ key: 'A', threadId: 'A', choice: { id: 'ask' } });
  await h.context.selectThread('B'); h.edit('B draft'); await h.context.selectThread('A'); h.edit('A draft');
  receipt.resolve({ settings: { permissionProfileId: ':workspace', sandboxMode: 'workspace-write' } }); await pending;
  assert.equal(h.calls.at(-1).path, '/api/threads/A/permissions?refresh=1');
  assert.equal(h.context.state.thread.permissionProfileId, 'external'); assert.equal(h.$('prompt').value, 'A draft');
});

test('new conversations use the exact directory model and effort while unchanged settings inherit on create', async () => {
  const h = harness();
  await h.context.selectProject('/A');
  assert.equal(new URL(h.calls[0].path, 'http://workbench').searchParams.get('cwd'), '/A');
  assert.equal(h.context.newSession.model, 'configured');
  assert.equal(h.context.newSession.effort, 'xhigh');
  assert.equal(h.$('permission-label').textContent, '完全访问 · 无需审批');
  assert.equal(h.$('model-name').textContent, 'Configured model · 超高');
  h.edit('first message');
  await h.send();
  const creation = h.calls.find(call => call.path === '/api/threads');
  assert.deepEqual({ ...creation.body }, { cwd: '/A' });
  assert.equal(h.calls.at(-1).path, '/api/threads/created/turns');
});

test('explicit model selections stay fixed to the first send directory', async () => {
  const creation = deferred();
  const h = harness();
  await h.context.selectProject('/A');
  await h.save();
  h.context.respond = async path => path === '/api/threads' ? creation.promise
    : path.startsWith('/api/session?') ? config('configured', 'high') : {};
  h.edit('A message');
  const pending = h.send();
  await h.context.selectProject('/B');
  h.edit('B draft');
  creation.resolve({ thread: { id: 'created-A', cwd: '/A' } });
  await pending;
  const body = h.calls.find(call => call.path === '/api/threads').body;
  assert.deepEqual({ ...body }, { cwd: '/A', model: 'catalog-default', effort: 'low' });
  assert.equal(h.context.selectedProject, '/B');
  assert.equal(h.context.newSession.model, 'configured');
  assert.equal(h.context.newSession.effort, 'high');
  assert.equal(h.$('prompt').value, 'B draft');
  assert.equal(h.calls.at(-1).path, '/api/threads/created-A/turns');
});

test('a slow directory config cannot replace a later selection and config loading blocks a first send', async () => {
  const a = deferred(), b = deferred();
  const h = harness();
  h.context.respond = path => new URL(path, 'http://workbench').searchParams.get('cwd') === '/A' ? a.promise : b.promise;
  const first = h.context.selectProject('/A');
  const firstCall = h.calls[0];
  h.edit('A draft');
  await h.send();
  assert.equal(h.calls.length, 1);
  assert.equal(h.$('send').disabled, true);
  const second = h.context.selectProject('/B');
  assert.equal(firstCall.signal.aborted, true);
  b.resolve(config('catalog-default', 'low'));
  await second;
  a.resolve(config('configured', 'xhigh'));
  await first;
  assert.equal(h.context.newSession.cwd, '/B');
  assert.equal(h.context.newSession.model, 'catalog-default');
  assert.equal(h.context.newSession.effort, 'low');
  assert.equal(h.$('permission-label').textContent, '完全访问 · 无需审批');
});

test('config errors remain visible and prevent sending until an explicit retry succeeds', async () => {
  const h = harness();
  h.context.respond = async () => { throw new Error('配置不可用'); };
  await h.context.selectProject('/A');
  h.edit('retained draft');
  assert.equal(h.$('session-config-error').hidden, false);
  assert.match(h.$('session-error-text').textContent, /配置不可用/);
  assert.equal(h.$('send').disabled, true);
  await h.send();
  assert.equal(h.calls.length, 1);
  h.context.updateControls();
  assert.equal(h.$('session-config-error').hidden, false);
  h.context.respond = async () => config();
  await h.context.loadSessionConfig();
  assert.equal(h.$('session-config-error').hidden, true);
  assert.equal(h.$('send').disabled, false);
  assert.equal(h.$('prompt').value, 'retained draft');
});

test('opening old history cancels config reads and its model, effort, and permissions stay independent', async () => {
  const configRead = deferred();
  const h = harness();
  h.context.respond = () => configRead.promise;
  const pending = h.context.selectProject('/A');
  await h.context.selectThread('old');
  assert.equal(h.calls[0].signal.aborted, true);
  h.context.state.thread = { id: 'old', model: 'old-model', reasoningEffort: 'low', sandboxMode: 'read-only', approvalPolicy: 'on-request' };
  configRead.resolve(config());
  await pending;
  h.context.updateControls();
  assert.equal(h.$('model-name').textContent, 'old-model · 低');
  assert.equal(h.$('permission-label').textContent, '只读 · 按需审批');
  assert.equal(h.$('model-trigger').disabled, true);
  h.context.state.thread = { id: 'old' };
  h.context.updateControls();
  assert.equal(h.$('model-name').textContent, '');
  assert.equal(h.$('permission-label').textContent, '');
  h.edit('continue old');
  h.context.respond = async () => ({});
  await h.send();
  assert.equal(h.calls.at(-1).path, '/api/threads/old/turns');
  assert.deepEqual(Object.keys(h.calls.at(-1).body).sort(), ['clientUserMessageId', 'text']);
});

test('configured values outside the catalog are displayed and inherited without an override', async () => {
  const h = harness();
  h.context.respond = async () => config('private-model', 'custom-effort');
  await h.context.selectProject('/A');
  assert.equal(h.$('model-name').textContent, 'private-model · custom-effort');
  assert.equal(h.context.newSession.model, 'private-model');
  assert.equal(h.context.newSession.effort, 'custom-effort');
  assert.deepEqual({ ...h.context.sessionOverrides() }, {});
});

test('SSE reconnection reloads directory configuration while repeated status and resync preserve current choices', async () => {
  const reconnectRead = deferred();
  const h = harness();
  let configReads = 0;
  h.context.respond = async path => path.startsWith('/api/session?')
    ? ++configReads === 1 ? config() : reconnectRead.promise
    : { connected: true, models, defaults: config('catalog-default', 'medium') };
  await h.context.selectProject('/A');
  h.edit('draft across reconnect');
  await h.save();
  const original = h.context.newSession;
  h.context.updateStatus({ connected: true });
  await h.context.resync();
  assert.equal(h.context.newSession, original);
  assert.equal(original.model, 'catalog-default');
  assert.equal(original.effort, 'low');
  assert.equal(configReads, 1);
  h.context.connectEvents();
  h.context.events.onerror();
  assert.equal(h.context.newSession, null);
  assert.equal(h.calls[0].signal.aborted, true);
  assert.equal(h.$('send').disabled, true);
  assert.equal(h.$('model-trigger').disabled, true);
  assert.equal(h.$('prompt').value, 'draft across reconnect');
  h.context.events.onopen();
  const pending = h.context.newSession;
  h.context.updateStatus({ connected: true });
  await h.context.resync();
  assert.equal(h.context.newSession, pending);
  assert.equal(configReads, 2);
  assert.equal(h.$('send').disabled, true);
  reconnectRead.resolve(config('configured', 'high'));
  await tick();
  assert.equal(h.context.newSession.effort, 'high');
  assert.equal(h.$('model-name').textContent, 'Configured model · 高');
  assert.equal(h.$('prompt').value, 'draft across reconnect');
  assert.equal(h.$('send').disabled, false);
  h.windowListeners.get('pagehide')();
  assert.equal(h.context.newSession, null);
  assert.equal(h.context.events.closed, true);
  h.context.connectEvents();
  h.context.events.onopen();
  await tick();
  assert.equal(configReads, 3);
  assert.equal(h.context.newSession.effort, 'high');
  assert.equal(h.$('prompt').value, 'draft across reconnect');
});

test('Codex disconnect invalidates an in-flight config and reconnect reads the directory selected while offline', async () => {
  const previous = deferred();
  const h = harness();
  h.context.respond = () => previous.promise;
  const pending = h.context.selectProject('/A');
  h.edit('A draft');
  h.context.updateStatus({ connected: false });
  assert.equal(h.calls[0].signal.aborted, true);
  assert.equal(h.context.newSession, null);
  await h.context.selectProject('/B');
  h.edit('B draft');
  assert.equal(h.calls.length, 1);
  assert.equal(h.context.newSession, null);
  h.context.respond = async () => config('catalog-default', 'low');
  h.context.updateStatus({ connected: true });
  await tick();
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench').searchParams.get('cwd'), '/B');
  previous.resolve(config('configured', 'xhigh'));
  await pending;
  assert.equal(h.context.newSession.cwd, '/B');
  assert.equal(h.context.newSession.model, 'catalog-default');
  assert.equal(h.context.newSession.effort, 'low');
  assert.equal(h.$('prompt').value, 'B draft');
  assert.equal(h.storage.get('agents:draft:project:/A'), 'A draft');
});

for (const operation of ['send', 'steer', 'interrupt']) {
  test(`${operation} applies returned runtime settings only to the original conversation, including across selection changes`, async () => {
    for (const switchSelection of [false, true]) {
      const receipt = deferred();
      const h = harness();
      let historyReads = 0;
      h.context.readCurrent = async () => { historyReads++; };
      await h.context.selectThread('old');
      const target = h.context.state;
      target.thread = { id: 'old', name: 'Old conversation' };
      const thread = target.thread;
      if (operation !== 'send') {
        target.order.push('running');
        target.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
      }
      h.edit('continue old');
      h.context.respond = () => receipt.promise;
      const pending = operation === 'interrupt' ? h.context.interrupt() : h.send();
      assert.equal(h.calls[0].path, `/api/threads/old/${operation === 'send' ? 'turns' : operation}`);
      let later;
      if (switchSelection) {
        await h.context.selectThread('later');
        later = h.context.state;
        later.thread = { id: 'later', ...config('other-model', 'medium') };
      }
      const settings = { ...config('resumed-model', 'low'), sandboxMode: 'read-only', approvalPolicy: 'on-request' };
      receipt.resolve({ settings, ...(operation === 'send' ? { turn: { id: 'received-turn', status: 'inProgress', items: [] } }
        : operation === 'steer' ? { turnId: 'running' } : {}) });
      await pending;
      assert.equal(target.thread, thread);
      assert.equal(thread.id, 'old');
      assert.equal(thread.name, 'Old conversation');
      assert.equal(thread.model, 'resumed-model');
      assert.equal(thread.reasoningEffort, 'low');
      assert.equal(thread.sandboxMode, 'read-only');
      assert.equal(thread.approvalPolicy, 'on-request');
      assert.equal(historyReads, switchSelection ? 2 : 1);
      if (switchSelection) {
        assert.equal(h.context.state, later);
        assert.equal(later.thread.model, 'other-model');
        assert.equal(h.$('model-name').textContent, 'other-model · 中');
        assert.equal(h.$('permission-label').textContent, '完全访问 · 无需审批');
      } else {
        assert.equal(h.$('model-name').textContent, 'resumed-model · 低');
        assert.equal(h.$('permission-label').textContent, '只读 · 按需审批');
      }
    }
  });

  test(`${operation} keeps newer settings notifications over a late HTTP receipt while ordinary events allow its settings`, async () => {
    for (const newerSettings of [true, false]) {
      const receipt = deferred();
      const h = harness();
      await h.context.selectThread('old');
      const target = h.context.state;
      target.thread = { id: 'old', ...config('initial-model', 'high') };
      if (operation !== 'send') {
        target.order.push('running');
        target.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
      }
      h.context.connectEvents();
      h.edit('continue old');
      h.context.respond = () => receipt.promise;
      const pending = operation === 'interrupt' ? h.context.interrupt() : h.send();
      const notified = { ...config('notified-model', 'xhigh'), sandboxMode: 'workspace-write', serviceTier: null };
      if (newerSettings) h.settingsEvent('old', notified, 1);
      h.settingsEvent('other', { model: 'foreign-model' }, 2);
      h.context.events.onmessage({ data: JSON.stringify({ method: 'thread/name/updated', params: { threadId: 'old', name: 'Renamed' }, seq: 3 }) });
      assert.ok(target.revision > 0);
      assert.equal(target.settingsRevision, newerSettings ? 1 : 0);
      h.edit('follow-up draft');
      const older = { ...config('receipt-model', 'medium'), sandboxMode: 'read-only', approvalPolicy: 'on-request', serviceTier: 'fast' };
      receipt.resolve({ settings: older, ...(operation === 'send' ? { turn: { id: 'received-turn', status: 'inProgress', items: [] } }
        : operation === 'steer' ? { turnId: 'running' } : {}) });
      await pending;
      const expected = newerSettings ? notified : older;
      assert.equal(target.thread.model, expected.model);
      assert.equal(target.thread.reasoningEffort, expected.reasoningEffort);
      assert.equal(target.thread.sandboxMode, expected.sandboxMode);
      assert.equal(target.thread.approvalPolicy, expected.approvalPolicy);
      assert.equal(target.thread.serviceTier, expected.serviceTier);
      assert.equal(target.thread.name, 'Renamed');
      assert.equal(target.settingsRevision, newerSettings ? 1 : 0);
      assert.equal(target.liveUpdates, true);
      assert.equal(h.$('model-name').textContent, newerSettings ? 'notified-model · 超高' : 'receipt-model · 中');
      assert.equal(h.$('prompt').value, 'follow-up draft');
      if (operation === 'send') assert.equal(target.turns.get('received-turn').status, 'inProgress');
    }
  });
}

test('settings notifications update the selected conversation controls and explicit null clears the effort display', async () => {
  const h = harness();
  await h.context.selectThread('old');
  h.context.state.thread = { id: 'old', ...config('initial', 'high'), effort: 'xhigh' };
  h.context.connectEvents();
  h.context.updateControls();
  h.settingsEvent('other', { model: 'foreign', reasoningEffort: 'low' }, 1);
  assert.equal(h.$('model-name').textContent, 'initial · 高');
  h.settingsEvent('old', { model: 'shared-model', reasoningEffort: 'low', approvalPolicy: 'on-request', sandboxMode: 'read-only' }, 2);
  assert.equal(h.$('model-name').textContent, 'shared-model · 低');
  assert.equal(h.$('permission-label').textContent, '只读 · 按需审批');
  h.settingsEvent('old', { reasoningEffort: null, approvalPolicy: null, sandboxMode: null }, 3);
  assert.equal(h.$('model-name').textContent, 'shared-model');
  assert.equal(h.$('permission-label').textContent, '');
  assert.equal(h.calls.length, 0);
});

test('settings buffered during a conversation read replay after the snapshot in order and stay isolated by thread', async () => {
  const snapshot = deferred();
  const h = harness();
  await h.context.selectThread('old');
  h.context.state.thread = { id: 'old', ...config('initial', 'medium') };
  h.context.connectEvents();
  h.context.respond = () => snapshot.promise;
  vm.runInContext(block('async function readCurrent(', 'async function loadEarlier('), h.context);
  const pending = h.context.readCurrent();
  h.settingsEvent('old', { model: 'before-snapshot', reasoningEffort: 'low' }, 9);
  h.settingsEvent('other', { model: 'foreign' }, 11);
  h.settingsEvent('old', { model: 'after-snapshot', reasoningEffort: 'xhigh' }, 12);
  h.settingsEvent('old', { reasoningEffort: null }, 13);
  assert.equal(h.context.bufferedEvents.length, 3);
  assert.equal(h.context.state.thread.model, 'initial');
  snapshot.resolve({ thread: { id: 'old', ...config('snapshot-model', 'high') }, turns: [], eventCursor: 10 });
  await pending;
  assert.equal(h.context.state.thread.model, 'after-snapshot');
  assert.equal(h.context.state.thread.reasoningEffort, null);
  assert.equal(h.$('model-name').textContent, 'after-snapshot');
  assert.equal(h.context.bufferedEvents.length, 0);
  assert.equal(h.calls.length, 1);
});

test('image-only drafts use the selected send path and clear after its receipt', async () => {
  for (const kind of ['turns', 'queue', 'steer']) {
    const h = harness(), cleared = [];
    await h.context.selectThread('images');
    if (kind !== 'turns') {
      h.context.state.order.push('running');
      h.context.state.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
    }
    const sent = { scope: 'images', items: [{ id: 'one', dataUrl: 'data:image/png;base64,image' }] };
    h.context.attachments = { snapshot: () => sent, hasImages: () => true, pending: () => false,
      syncContext() {}, clear: snapshot => cleared.push(snapshot) };
    h.context.sessionActions = { syncContext() {}, handleCommand: () => false,
      submission: () => ({ queued: kind === 'queue' }), afterSubmission() {} };
    h.context.updateControls();
    assert.equal(h.$('send').disabled, false);
    await h.send();
    assert.equal(h.calls.at(-1).path, `/api/threads/images/${kind}`);
    assert.deepEqual(Array.from(h.calls.at(-1).body.images), [sent.items[0].dataUrl]);
    assert.equal(h.calls.at(-1).body.text, '');
    assert.deepEqual(cleared, [sent]);
  }
});

test('a late image send receipt clears its captured snapshot and preserves the newly selected draft', async () => {
  const h = harness(), receipt = deferred(), cleared = [];
  await h.context.selectThread('images');
  let selected = { scope: 'images', items: [{ id: 'one', dataUrl: 'data:image/png;base64,first' }] };
  h.context.attachments = { snapshot: () => selected, hasImages: () => true, pending: () => false,
    syncContext() {}, clear: snapshot => cleared.push(snapshot) };
  h.context.respond = () => receipt.promise;
  const sent = selected, pending = h.send();
  await h.context.selectThread('other');
  selected = { scope: 'other', items: [{ id: 'two', dataUrl: 'data:image/png;base64,second' }] };
  h.edit('next picture');
  receipt.resolve({ turn: { id: 'sent-turn', status: 'inProgress', items: [] } });
  await pending;
  assert.deepEqual(cleared, [sent]);
  assert.equal(h.context.selectedId, 'other');
  assert.equal(h.$('prompt').value, 'next picture');
  assert.equal(h.context.attachments.snapshot(), selected);
});

test('unreadable images block sends and rejected or unknown receipts preserve their snapshot', async () => {
  for (const outcome of ['pending', 'rejected', 'unknown']) {
    const h = harness(), cleared = [];
    await h.context.selectThread('images');
    const sent = { scope: 'images', items: [{ id: 'one', dataUrl: 'data:image/png;base64,image' }] };
    h.context.attachments = { snapshot: () => sent, hasImages: () => true, pending: () => outcome === 'pending',
      syncContext() {}, clear: snapshot => cleared.push(snapshot) };
    h.context.respond = async () => { throw Object.assign(new Error('Rejected image'), { uncertain: outcome === 'unknown' }); };
    h.edit('keep this draft');
    await h.send();
    assert.equal(h.calls.length, outcome === 'pending' ? 0 : 1);
    assert.deepEqual(cleared, []);
    assert.equal(h.$('prompt').value, 'keep this draft');
  }
});

test('an older workbench backend never receives image drafts while ordinary text remains usable', async () => {
  const h = harness();
  await h.context.selectThread('images');
  delete h.context.status.imageInputSupported;
  let sent = { scope: 'images', items: [{ id: 'one', dataUrl: 'data:image/png;base64,image' }] };
  h.context.attachments = { snapshot: () => sent, hasImages: () => sent.items.length > 0, pending: () => false,
    syncContext() {}, clear() {} };
  h.edit('describe this image');
  assert.equal(h.$('send').disabled, true);
  await h.send();
  assert.equal(h.calls.length, 0);
  assert.equal(h.$('prompt').value, 'describe this image');
  assert.match(h.notices.at(-1), /更新工作台服务/);
  sent = { scope: 'images', items: [] };
  h.context.updateControls();
  assert.equal(h.$('send').disabled, false);
  await h.send();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].body.text, 'describe this image');
  assert.equal(h.calls[0].body.images, undefined);
});

test('a file-only first send carries its draft into the new thread and submits only file paths', async () => {
  const h = harness(); await h.context.selectProject('/A');
  const draft = fileDraft(h, [{ id: 'file-one', path: '/A/one.txt', name: 'one.txt' }]);
  const sent = draft.selected; h.context.updateControls();
  assert.equal(h.$('send').disabled, false);
  await h.send();
  const submission = h.calls.find(call => call.path === '/api/threads/created/turns');
  assert.equal(submission.body.text, ''); assert.deepEqual(Array.from(submission.body.files), ['/A/one.txt']);
  assert.equal(submission.body.images, undefined);
  assert.deepEqual(draft.carried, [{ source: 'project:/A', target: 'created', move: true }]);
  assert.deepEqual(draft.cleared, [sent]);
});

test('mixed files and images remain attached when a command-like prompt is queued', async () => {
  const h = harness(), clearedImages = []; await h.context.selectThread('mixed');
  h.context.state.order.push('running'); h.context.state.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
  const image = { scope: 'mixed', items: [{ id: 'image-one', dataUrl: 'data:image/png;base64,image' }] };
  h.context.attachments = { snapshot: () => image, hasImages: () => true, pending: () => false,
    syncContext() {}, clear: sent => clearedImages.push(sent) };
  const draft = fileDraft(h, [{ id: 'file-one', path: '/A/one.txt', name: 'one.txt' }]);
  h.context.sessionActions = { syncContext() {}, handleCommand() { assert.fail('attached content must be submitted with its prompt'); },
    submission: () => ({ queued: true }), afterSubmission() {} };
  h.edit('/review the attached files'); await h.send();
  const submission = h.calls.at(-1);
  assert.equal(submission.path, '/api/threads/mixed/queue'); assert.equal(submission.body.text, '/review the attached files');
  assert.deepEqual(Array.from(submission.body.files), ['/A/one.txt']); assert.deepEqual(Array.from(submission.body.images), [image.items[0].dataUrl]);
  assert.deepEqual(draft.cleared, [draft.selected]); assert.deepEqual(clearedImages, [image]);
});

test('a slow first file send carries the original project without changing the later project draft', async () => {
  const h = harness(), creation = deferred(); await h.context.selectProject('/A');
  const draft = fileDraft(h, [{ id: 'file-a', path: '/A/a.txt', name: 'a.txt' }]);
  const sent = draft.selected, fallback = h.context.respond;
  h.context.respond = (path, options) => path === '/api/threads' ? creation.promise : fallback(path, options);
  const pending = h.send();
  await h.context.selectProject('/B'); draft.select([{ id: 'file-b', path: '/B/b.txt', name: 'b.txt' }]); h.edit('Keep B draft');
  const later = draft.selected;
  creation.resolve({ thread: { id: 'created-A', cwd: '/A' } }); await pending;
  assert.deepEqual(draft.carried, [{ source: 'project:/A', target: 'created-A', move: false }]);
  assert.equal(h.calls.at(-1).path, '/api/threads/created-A/turns'); assert.deepEqual(Array.from(h.calls.at(-1).body.files), ['/A/a.txt']);
  assert.deepEqual(draft.cleared, [sent]); assert.equal(h.context.fileReferences.snapshot(), later);
  assert.equal(h.context.selectedProject, '/B'); assert.equal(h.$('prompt').value, 'Keep B draft');
});

test('a late file receipt clears the captured snapshot after another file is added during send', async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('files');
  const first = { id: 'first', path: '/A/first.txt', name: 'first.txt' };
  const draft = fileDraft(h, [first]), sent = draft.selected;
  h.context.respond = () => receipt.promise; const pending = h.send();
  draft.select([first, { id: 'later', path: '/A/later.txt', name: 'later.txt' }]); h.edit('Next request');
  const later = draft.selected;
  receipt.resolve({ turn: { id: 'sent-turn', status: 'inProgress', items: [] } }); await pending;
  assert.deepEqual(Array.from(h.calls[0].body.files), ['/A/first.txt']); assert.deepEqual(draft.cleared, [sent]);
  assert.equal(h.context.fileReferences.snapshot(), later); assert.equal(h.$('prompt').value, 'Next request');
});

for (const route of ['turns', 'queue', 'steer']) test(`${route} submits selected source and keeps later selections after a delayed receipt`, async () => {
  const h = harness(), receipt = deferred(); await h.context.selectThread('selected'); h.context.status.selectedTextSupported = true;
  if (route !== 'turns') {
    h.context.state.order.push('running'); h.context.state.turns.set('running', { id: 'running', status: 'inProgress', items: new Map() });
    h.context.sessionActions = { syncContext() {}, handleCommand() { assert.fail('selection context must stay attached'); },
      submission: () => ({ queued: route === 'queue' }), afterSubmission() {} };
  }
  const first = { id: 'selected-one', text: 'original selected text' }, later = { id: 'selected-two', text: 'later text' };
  let items = [first]; const cleared = [];
  h.context.selectedTexts = { hasFiles: () => items.length > 0, snapshot: () => ({ scope: 'selected', items: [...items] }), syncContext() {},
    clear(snapshot) { cleared.push(snapshot); const ids = new Set(snapshot.items.map(item => item.id)); items = items.filter(item => !ids.has(item.id)); } };
  h.context.respond = () => receipt.promise; h.edit('');
  const pending = h.send(); items.push(later); h.edit('next request');
  receipt.resolve(route === 'queue' ? { queuedSubmission: { id: 'queued', clientUserMessageId: 'message-id', input: [{ type: 'text', text: 'accepted' }] } }
    : route === 'steer' ? { turnId: 'running' } : { turn: { id: 'new-turn', status: 'inProgress', items: [] } });
  await pending;
  assert.equal(h.calls[0].path, `/api/threads/selected/${route}`);
  assert.deepEqual(Array.from(h.calls[0].body.selectedTexts), [first]);
  assert.deepEqual(items, [later]); assert.equal(cleared.length, 1); assert.equal(h.$('prompt').value, 'next request');
});

for (const failure of ['rejected', 'unknown', 'old-service']) test(`${failure} selected-text sends retain their draft`, async () => {
  const h = harness(); await h.context.selectThread('selected'); h.context.status.selectedTextSupported = failure !== 'old-service';
  const sent = { scope: 'selected', items: [{ id: 'one', text: 'source' }] }, cleared = [];
  h.context.selectedTexts = { snapshot: () => sent, hasFiles: () => true, syncContext() {}, clear: value => cleared.push(value) };
  h.context.respond = async () => { throw Object.assign(new Error('refused'), { uncertain: failure === 'unknown' }); };
  h.edit('keep text'); await h.send();
  assert.equal(h.calls.length, failure === 'old-service' ? 0 : 1); assert.deepEqual(cleared, []); assert.equal(h.$('prompt').value, 'keep text');
});

test('rejected and uncertain file sends retain their captured file snapshot and text', async t => {
  for (const uncertain of [false, true]) await t.test(uncertain ? 'uncertain' : 'rejected', async () => {
    const h = harness(); await h.context.selectThread('files');
    const draft = fileDraft(h, [{ id: 'one', path: '/A/one.txt', name: 'one.txt' }]), sent = draft.selected;
    h.context.respond = async () => { throw Object.assign(new Error('file send failed'), { uncertain }); };
    h.edit('Keep this request'); await h.send();
    assert.equal(h.calls.length, 1); assert.deepEqual(draft.cleared, []); assert.equal(h.context.fileReferences.snapshot(), sent);
    assert.equal(h.$('prompt').value, 'Keep this request'); assert.match(h.notices.at(-1), /草稿已保留/);
  });
});

test('missing file support keeps references in the draft while removing them allows ordinary text', async () => {
  const h = harness(); await h.context.selectThread('files'); delete h.context.status.fileReferenceInputSupported;
  const draft = fileDraft(h, [{ id: 'one', path: '/A/one.txt', name: 'one.txt' }]);
  h.edit('Keep this request'); assert.equal(h.$('send').disabled, true); await h.send();
  assert.equal(h.calls.length, 0); assert.deepEqual(draft.cleared, []); assert.equal(draft.selected.items.length, 1);
  assert.match(h.notices.at(-1), /更新工作台服务/);
  draft.select([]); assert.equal(h.$('send').disabled, false); await h.send();
  assert.equal(h.calls.length, 1); assert.equal(h.calls[0].body.text, 'Keep this request'); assert.equal(h.calls[0].body.files, undefined);
});

test('an open file picker blocks submission until it is closed', async () => {
  const h = harness(); await h.context.selectThread('files'); h.edit('Ready to send');
  assert.equal(h.$('file-reference-picker').hidden, true);
  h.$('file-reference-picker').hidden = false; await h.send();
  assert.equal(h.calls.length, 0); assert.equal(h.$('prompt').value, 'Ready to send');
  h.$('file-reference-picker').hidden = true; await h.send();
  assert.equal(h.calls.length, 1); assert.equal(h.calls[0].body.text, 'Ready to send');
});

test('open skill suggestions block composer submission without clearing the draft', async () => {
  const h = harness(); await h.context.selectThread('skills'); h.edit('$writing');
  h.$('skill-mention-picker').hidden = false; await h.send();
  assert.equal(h.calls.length, 0); assert.equal(h.$('prompt').value, '$writing');
  h.$('skill-mention-picker').hidden = true; await h.send();
  assert.equal(h.calls.length, 1); assert.equal(h.calls[0].body.text, '$writing');
});

test('editing a queued message forces queue despite steer preference and links the receipt before sending', async () => {
  const h = harness(); await h.context.selectThread('thread');
  applyEvent(h.context.state, { method: 'turn/started', params: { threadId: 'thread', turn: { id: 'active', status: 'inProgress', items: [] } } });
  const events = [];
  h.context.sessionActions = { syncContext() {}, submission: () => ({ queued: false }), afterSubmission() {} };
  h.context.queueEditor = { pending: () => false, submission: () => ({ editId: 'edit', retainedCount: 1 }), syncContext() {},
    submitting: (...args) => events.push(['submitting', ...args]), submitted: (...args) => events.push(['submitted', ...args]) };
  h.context.respond = async (path, options) => {
    assert.equal(events[0][0], 'submitting');
    return { queuedSubmission: { id: 'queued', clientUserMessageId: options.body.clientUserMessageId, input: [{ type: 'skill', path: '/retained' }] } };
  };
  h.edit(''); await h.send();
  assert.equal(h.calls.at(-1).path, '/api/threads/thread/queue');
  assert.equal(h.calls.at(-1).body.editId, 'edit');
  assert.equal(h.calls.at(-1).body.turnId, undefined);
  assert.deepEqual(events.map(event => event[0]), ['submitting', 'submitted']);
});

test('pending queue edits gate both composer and paused-queue Resume entry points', async () => {
  const h = await stoppedComposer();
  h.context.queueEditor = { pending: () => true, submission: () => null, syncContext() {} };
  h.context.updateControls(); assert.equal(h.$('send').disabled, true);
  await h.context.resumeTask();
  await h.context.resumeTask({ id: 'queued', clientUserMessageId: 'queued-client', input: [{ type: 'text', text: 'queued' }] });
  assert.equal(h.calls.length, 0);
});
