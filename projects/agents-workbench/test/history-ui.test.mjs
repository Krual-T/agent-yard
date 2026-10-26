import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createThreadState, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, applyEvent, eventThreadId, groupThreads, mergeThreadMetadata, mergeReadStateMetadata, activeTurn, isRunning, itemText } from '../public/state.mjs';
import { createReadState } from '../public/read-state.mjs';
import { createSubmissions } from '../public/submissions.mjs';
import { createComposerHistory } from '../public/composer-history.mjs';

const source = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `application function boundaries: ${start}`);
  return source.slice(first, last);
}

test('resizing the conversation keeps the latest answer visible without pulling a reader out of history', () => {
  const scroll = { scrollTop: 600, scrollHeight: 1200 }, jump = {}, content = {};
  let resize, autofills = 0;
  const observed = [];
  const c = { pinned: true, latestWindow: true, historyView: null, historyScrollTop: 600,
    $: id => id === 'conversation-scroll' ? scroll : jump,
    scheduleHistoryAutofill: () => autofills++,
    ResizeObserver: class { constructor(callback) { resize = callback; } observe(target) { observed.push(target); } },
  };
  scroll.firstElementChild = content;
  vm.createContext(c);
  vm.runInContext(block('function scrollBottom()', 'function activityTitle(')
    + block("if (typeof ResizeObserver === 'function') {", "document.addEventListener('visibilitychange'"), c);
  assert.deepEqual(observed, [scroll, content]);
  resize([{ target: scroll }]);
  assert.equal(scroll.scrollTop, 1200, 'keyboard and composer resizes keep the latest answer in view');
  assert.equal(c.historyScrollTop, 1200);
  for (const state of [{ pinned: false }, { latestWindow: false }, { historyView: {} }]) {
    Object.assign(c, { pinned: true, latestWindow: true, historyView: null }, state);
    scroll.scrollTop = 300;
    resize([{ target: scroll }]);
    assert.equal(scroll.scrollTop, 300, 'an existing history position is preserved');
  }
  Object.assign(c, { pinned: true, latestWindow: true, historyView: null });
  resize([{ target: content }]);
  assert.equal(scroll.scrollTop, 300, 'content measurements do not create a second scroll policy');
  assert.equal(autofills, 5);
});
// Exercise the actual list state and asynchronous selection functions.
// Controlled HTTP responses cover paging races without a browser dependency.
const uiCode = [
  block('function visibleThreadId()', 'async function api('),
  block('function draftId(', 'function baseName('),
  block('function conversationState()', 'function scrollBottom()'),
  block('function renderThreads()', 'function updateStatus('),
  block('async function refreshStatus()', 'function updateControls()'),
  block('function stopHistoryRefresh(', 'async function selectThread('),
  block('async function selectThread(', 'function updateDirectoryControls('),
  block('async function addProject(', 'async function loadEarlier('),
  block('async function loadEarlier(', 'async function saveModelSettings('),
  block('async function createThread(', 'function renderRequests('),
  block('function connectEvents()', 'function resizePrompt()'),
  block('async function answerRequest(', 'async function implementPlan('),
  block('function updateThreadMetadata(', 'modelPicker = createModelPicker('),
  block("$('retry-history').addEventListener('click'", "document.addEventListener('visibilitychange'"),
  block("document.addEventListener('visibilitychange'", "window.addEventListener('keydown'"),
].join('\n');

function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const answerReceipt = () => ({ state: {}, pending() { return this.state.busy || this.state.uncertain; }, update(next) { Object.assign(this.state, next); } });
const requestScope = path => new URL(path, 'http://workbench.local').searchParams.get('cwd') || '';

class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.value = '';
    this.textContent = '';
    this.checked = false;
    this.open = false;
    this.disabled = false;
    this.scrollTop = 0;
    this.scrollHeight = 2000;
    this.clientHeight = 500;
    this.rect = { top: 0, bottom: 500 };
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
  }
  append(...children) { this.children.push(...children.flatMap(child => child.tag === 'fragment' ? child.children : [child])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  getBoundingClientRect() { return this.rect; }
  focus() {}
  close() { this.open = false; }
}

function harness({ project = '/projects/A', stored = {} } = {}) {
  const elements = new Map();
  const storage = new Map(Object.entries(stored));
  const calls = [], notices = [], timers = [];
  const pendingTimers = new Map(), frames = new Map(), documentListeners = new Map(), windowListeners = new Map();
  let timerId = 0, frameId = 0;
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  $('file-reference-picker').hidden = true;
  $('skill-mention-picker').hidden = true;
  const context = {
    defaultCwd: '/home/tester', state: null, selectedId: null, selectedProject: project, selectionVersion: 0, modelPicker: null, permissionPicker: null,
    status: { connected: true }, streamConnected: true, loading: false, busy: false, composing: false, pageBusy: false,
    historyTimer: null, backgroundReading: false, newSession: null, sessionController: null, notifications: null, agentPreview: null,
    readStateController: null, readViewToken: null, readProof: null, readStateGeneration: undefined, skillsPage: null, skillMentions: null, pluginsPage: null, innerWidth: 1440,
    latestWindow: true, pinned: true, viewStart: 0, loadController: null, bufferedEvents: [], listTimer: null,
    historyView: null, historyController: null, historyVersion: 0, historyEvents: [], messageNavigation: null, submissions: null, queueEditor: null, messageEditor: null, goalControl: null,
    historyDirection: null, historyErrors: { desc: '', asc: '' }, historyAutoFrame: null, historyAutoBlocked: false, historyScrollTop: 0, historyTouchY: null,
    interruptions: new Map(), stopConfirmation: null, stopConfirmationTimer: null,
    requestsView: { clear() { context.requestNodes.clear(); $('requests').replaceChildren(); } },
    projects: [{ path: '/projects/A', name: 'A' }, { path: '/projects/B', name: 'B' }], projectsVersion: 0,
    threads: [], threadLists: new Map(), drafts: new Map(), turnNodes: new Map(), requestNodes: new Map(), navigation: null, fileBrowser: null, sessionActions: null, attachments: null, pastedTexts: null, fileReferences: null, selectedTexts: null, commandMenu: null, terminalPanel: null,
    directoryLoading: false, addingProject: false,
    $, storageGet: key => storage.get(key) ?? null,
    isMobileLayout: () => context.innerWidth <= 700,
    storageSet: (key, value) => { value ? storage.set(key, value) : storage.delete(key); },
    createThreadState, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, groupThreads, mergeThreadMetadata, mergeReadStateMetadata, activeTurn, eventThreadId, isRunning,
    PAGE_SIZE: 20, ITEM_PAGE_STEP: 40, MAX_TURNS: 24, captureAnchor: () => null, restoreAnchor() {},
    baseName: path => path?.split('/').pop() || path,
    updateControls: () => context.syncHistoryRefresh(),
    loadSessionConfig() {}, sessionReady: () => true, sessionOverrides: () => ({}),
    updateStatus: next => { context.status = { ...context.status, ...next }; context.syncHistoryRefresh(); },
    menu() {}, resizePrompt() {}, render: () => context.syncHistoryRefresh(), scheduleRender: () => context.syncHistoryRefresh(), applyEvent() {}, resync() {},
    updateDirectoryControls() {}, directoryError: message => { $('directory-error').textContent = message; },
    showNotice: message => notices.push(message),
    encodeURIComponent, URLSearchParams, AbortController, crypto: { randomUUID: () => 'client-message-id' },
    setTimeout: (callback, delay) => {
      const id = ++timerId;
      const run = () => { if (!pendingTimers.has(id)) return; pendingTimers.delete(id); return callback(); };
      run.delay = delay;
      pendingTimers.set(id, run);
      timers.push(run);
      return id;
    },
    clearTimeout: id => pendingTimers.delete(id),
    requestAnimationFrame: callback => { const id = ++frameId; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    queueMicrotask,
    document: { hidden: false, visibilityState: 'visible', hasFocus: () => true, querySelector: () => null,
      body: { classList: { contains: () => false } }, createDocumentFragment: () => new Element('fragment'), addEventListener: (name, callback) => documentListeners.set(name, callback) },
    window: { addEventListener: (name, callback) => windowListeners.set(name, callback) },
    EventSource: class { constructor() { context.events = this; } close() {} },
    node: (tag, className, text) => { const element = new Element(tag); element.className = className; element.textContent = text; return element; },
    api: async (path, options) => { calls.push({ path, ...options }); return context.respond(path, options); },
    respond: async () => ({ threads: [], nextCursor: null }),
  };
  vm.createContext(context);
  vm.runInContext(uiCode, context);
  context.composerHistory = createComposerHistory({ input: $('prompt'), scope: () => context.draftId(), appHistory: () => null,
    onChange: () => context.saveDraft() });
  context.submissions = createSubmissions({ api: context.api, context: () => ({ threadId: context.selectedId,
    connected: context.status.connected && context.streamConnected, generation: 1,
    supported: context.status.submissionReconciliationSupported === true, loading: context.loading || context.busy }),
    storage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    onChange: () => context.updateControls() });
  const edit = text => { $('prompt').value = text; context.saveDraft(); };
  const entries = () => context.threads;
  const event = (method, params) => context.events.onmessage({ data: JSON.stringify({ method, params }) });
  const scheduled = delay => [...pendingTimers.values()].filter(timer => timer.delay === delay);
  const runTimer = delay => { const timer = scheduled(delay)[0]; assert.ok(timer, `scheduled timer at ${delay}ms`); return timer(); };
  const runFrame = () => { const next = frames.entries().next().value; assert.ok(next, 'scheduled animation frame'); frames.delete(next[0]); return next[1](); };
  return { context, $, calls, notices, storage, timers, frames, edit, entries, event, scheduled, runTimer, runFrame, documentListeners, windowListeners,
    send: () => vm.runInContext('send({ preventDefault() {} })', context) };
}

function connectReadState(h) {
  const writes = [], reconciled = [];
  const c = h.context;
  c.notifications = { generation: () => 1 };
  c.readStateGeneration = 1;
  c.status.readStateSupported = true;
  c.readStateController = createReadState({
    context: () => ({ generation: c.notifications.generation(), connected: c.status.connected && c.streamConnected,
      threadId: c.selectedId, visibleThreadId: c.visibleThreadId(), readState: c.state?.thread?.readState }),
    update: async value => {
      writes.push(value);
      return { readState: value.operation.type === 'read' ? { revision: 'read', firstUnread: null }
        : { revision: 'manual', firstUnread: { type: 'threadStart' } }, readStateEventCursor: 20 };
    },
    apply: value => c.updateThreadMetadata({ id: value.threadId, readState: value.readState, readStateEventCursor: value.readStateEventCursor }),
    reconcile: id => reconciled.push(id),
  });
  return { writes, reconciled };
}

test('a changed history revision replaces overlapping old turns, clears navigation and preserves the composer draft', async () => {
  const h = harness(), state = createThreadState('thread');
  h.context.selectedId = 'thread'; h.context.state = state;
  mergeSnapshot(state, { thread: { id: 'thread', cwd: '/projects/A' }, historyRevision: 'before', turns: [
    { id: 'prefix', status: 'completed', items: [] }, { id: 'removed', status: 'completed', items: [{ id: 'old', type: 'agentMessage', text: 'obsolete' }] }] });
  h.edit('unsent draft');
  let refreshes = 0; h.context.messageNavigation = { refresh: () => { refreshes++; }, update() {} };
  h.context.respond = async () => ({ thread: { id: 'thread', cwd: '/projects/A' }, historyRevision: 'after', turns: [
    { id: 'prefix', status: 'completed', items: [] }, { id: 'edited', status: 'completed', items: [] }], nextCursor: null });
  await h.context.readCurrent();
  assert.deepEqual(Array.from(state.order), ['prefix', 'edited']); assert.equal(state.turns.has('removed'), false);
  assert.equal(h.$('prompt').value, 'unsent draft'); assert.equal(state.historyRevision, 'after'); assert.equal(refreshes, 1);
});

test('an empty reverted snapshot removes the final user turn and old answer', async () => {
  const h = harness(); h.context.selectedId = 'thread'; h.context.state = createThreadState('thread');
  mergeSnapshot(h.context.state, { historyRevision: 'before', turns: [{ id: 'removed', status: 'completed', items: [] }] });
  h.context.respond = async () => ({ historyRevision: 'after', turns: [], nextCursor: null });
  await h.context.readCurrent(); assert.equal(h.context.state.turns.size, 0); assert.equal(h.context.state.order.length, 0);
});

for (const page of ['skills', 'plugins']) test(`${page} hide the previous transcript from native read-state visibility and pause history polling`, async () => {
  const h = harness();
  let open = true;
  h.context[`${page}Page`] = { isOpen: () => open };
  h.context.selectedId = 'background';
  h.context.state = createThreadState('background');
  h.context.state.thread = { id: 'background', liveUpdates: false, status: { type: 'active' } };
  h.context.state.liveUpdates = false;
  const { writes } = connectReadState(h);
  const readState = { revision: 'hidden', firstUnread: { type: 'threadStart' } };
  h.context.state.thread.readState = readState;
  const viewToken = h.context.readStateController.beginView({ threadId: 'background', readState });
  h.context.readStateController.rendered({ viewToken, generation: 1, success: true, readState, readStateEventCursor: 10,
    atLatest: true, terminalTurnIds: [] });
  assert.equal(h.context.visibleThreadId(), null);
  assert.equal(writes.length, 0);
  h.context.syncHistoryRefresh();
  assert.equal(h.scheduled(2500).length, 0);
  open = false;
  h.context.readStateController.contextChanged();
  await tick();
  assert.equal(h.context.visibleThreadId(), 'background');
  assert.equal(writes.length, 1, 'returning to the rendered transcript may acknowledge its receipt');
  h.context.syncHistoryRefresh();
  assert.equal(h.scheduled(2500).length, 1);
});

for (const page of ['skills', 'plugins']) test(`${page} Try now replaces the current project home draft while retaining the running conversation draft`, () => {
  const h = harness({ project: '/projects/B', stored: { 'agents:draft:project:/projects/B': 'previous home text' } });
  let open = true;
  h.context[`${page}Page`] = { isOpen: () => open, close: () => { open = false; } };
  h.context.selectedId = 'running';
  h.context.state = createThreadState('running');
  h.context.state.thread = { id: 'running', cwd: '/projects/B', status: { type: 'active' } };
  h.edit('keep this conversation draft');
  const prompt = 'Create a diagram [$imagegen](/skills/imagegen/SKILL.md) ';
  h.context.trySkill({ enabled: true, path: '/skills/imagegen/SKILL.md' }, prompt);
  assert.equal(open, false);
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/B', 'the skill directory must not become the project');
  assert.equal(h.$('prompt').value, prompt);
  assert.equal(h.storage.get('agents:draft:running'), 'keep this conversation draft');
  assert.equal(h.storage.get('agents:draft:project:/projects/B'), prompt);
  assert.deepEqual(h.calls, [], 'prefill creates no native thread or turn');
});

for (const page of ['skills', 'plugins']) test(`restoring a conversation behind the ${page} route keeps that route visible without consuming unread`, async () => {
  const h = harness();
  let open = true;
  h.context[`${page}Page`] = { isOpen: () => open, close: () => { open = false; } };
  const { writes } = connectReadState(h);
  const readState = { revision: 'initial-skills-route', firstUnread: { type: 'threadStart' } };
  h.context.respond = async () => ({ thread: { id: 'saved', cwd: '/projects/A', readState }, readState,
    readStateEventCursor: 3, eventCursor: 3, turns: [] });
  await h.context.selectThread('saved', { preserveView: true });
  h.context.commitReadState();
  assert.equal(h.context.selectedId, 'saved');
  assert.equal(open, true);
  assert.equal(writes.length, 0);
  await h.context.selectThread('saved');
  h.context.commitReadState();
  await tick();
  assert.equal(open, false, 'explicit conversation navigation returns to its transcript');
  assert.equal(writes.length, 1);
});

for (const page of ['skills', 'plugins']) test(`an external archive updates the hidden conversation selection while keeping the ${page} page open`, () => {
  const h = harness();
  let open = true;
  h.context[`${page}Page`] = { isOpen: () => open, close: () => { open = false; } };
  h.context.selectedId = 'archived';
  h.context.state = createThreadState('archived');
  h.context.state.thread = { id: 'archived', cwd: '/projects/A' };
  h.context.updateThreadMetadata({ id: 'archived', archived: true });
  assert.equal(open, true);
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/A');
});

test('Try now does not change a draft for disabled skills or during an outstanding submission', () => {
  const h = harness();
  h.edit('keep');
  h.context.trySkill({ enabled: false }, 'disabled');
  assert.equal(h.$('prompt').value, 'keep');
  h.context.busy = true;
  h.context.trySkill({ enabled: true }, 'busy');
  assert.equal(h.$('prompt').value, 'keep');
  assert.deepEqual(h.calls, []);
});

test('skills invalidation reaches the independent page before thread filtering', () => {
  const h = harness();
  const received = []; let invalidations = 0;
  h.context.skillsPage = { isOpen: () => false, handleEvent: event => received.push(event) };
  h.context.skillMentions = { invalidate: () => invalidations++ };
  h.context.connectEvents();
  h.event('skills/changed', {});
  assert.equal(received.length, 1);
  assert.equal(received[0].method, 'skills/changed');
  assert.equal(invalidations, 1);
  assert.deepEqual(h.calls, []);
});

test('plugin and skill invalidation reach plugin management before thread filtering', () => {
  const h = harness(), received = [];
  h.context.pluginsPage = { isOpen: () => true, handleEvent: event => received.push(event) };
  h.context.connectEvents();
  h.event('workbench/plugins/changed', {});
  h.event('skills/changed', {});
  assert.deepEqual(received.map(event => event.method), ['workbench/plugins/changed', 'skills/changed']);
  assert.deepEqual(h.calls, []);
});

test('only a successful transcript raw receipt can create a proof after its render commits', async () => {
  const h = harness(), { writes } = connectReadState(h);
  const raw = { revision: 'raw', firstUnread: { type: 'turn', turnId: 'seen' } };
  const newer = { revision: 'later-metadata', firstUnread: { type: 'turn', turnId: 'unseen' } };
  h.context.respond = async () => ({ thread: { id: 'history', readState: newer, readStateEventCursor: 12 },
    readState: raw, readStateEventCursor: 4, eventCursor: 99, turns: [{ id: 'seen', status: 'completed', items: [] }] });
  await h.context.selectThread('history');
  assert.equal(writes.length, 0);
  assert.equal(h.context.readProof.readState.revision, 'raw');
  assert.equal(h.context.readProof.readStateEventCursor, 4, 'the later turn cursor is not a read receipt cursor');
  h.context.turnNodes.set('seen', { itemLatest: true });
  h.context.commitReadState();
  assert.equal(writes.length, 0, 'metadata for an unseen turn is not consumed by the rendered older transcript');
  h.context.respond = async () => { throw new Error('network failed'); };
  await h.context.readCurrent();
  h.context.commitReadState();
  assert.equal(h.context.readProof, null);
  assert.equal(writes.length, 0, 'a failed read and its final render cannot create a success proof');
});

test('reselecting the same thread is a new view while ordinary reads retain a manual unread block', async () => {
  const h = harness(), { writes } = connectReadState(h);
  const unread = { revision: 'open', firstUnread: { type: 'threadStart' } };
  h.context.respond = async () => {
    const receipt = h.context.state?.thread?.readState || unread;
    const cursor = h.context.state?.thread?.readStateEventCursor ?? 10;
    return { thread: { id: 'history', readState: receipt, readStateEventCursor: cursor }, readState: receipt, readStateEventCursor: cursor, turns: [] };
  };
  await h.context.selectThread('history');
  const first = h.context.readViewToken;
  h.context.commitReadState(); await tick();
  assert.equal(writes.length, 1);
  await h.context.readStateController.mark({ threadId: 'history', readState: { revision: 'read', firstUnread: null }, operation: 'unread' });
  assert.equal(writes.length, 2);
  await h.context.readCurrent(); h.context.commitReadState(); await tick();
  assert.equal(writes.length, 2);
  await h.context.selectThread('history');
  assert.notEqual(h.context.readViewToken, first);
  h.context.commitReadState(); await tick();
  assert.equal(writes.length, 3);
});

test('read-state notifications update all sidebar metadata before selected-thread filtering', () => {
  const h = harness();
  const receipt = { revision: 'background', firstUnread: { type: 'threadStart' } };
  const received = [];
  h.context.selectedId = 'selected'; h.context.state = createThreadState('selected');
  h.context.threads = [{ id: 'background', name: 'Kept', updatedAt: 100 }];
  h.context.navigation = { updateReadState: h.context.updateThreadMetadata, renderThreads() {}, handleEvent: () => false };
  h.context.readStateController = { contextChanged: value => received.push(value) };
  h.context.connectEvents();
  h.context.events.onmessage({ data: JSON.stringify({ method: 'thread/readState/changed', params: { threadId: 'background', readState: receipt }, seq: 8 }) });
  assert.equal(h.context.threads[0].name, 'Kept');
  assert.equal(h.context.threads[0].readState.revision, 'background');
  assert.equal(received[0].source, 'native');
  assert.equal(received[0].readStateEventCursor, 8);
  assert.equal(h.context.state.thread, null);
});

test('a new connection drops old cursor comparisons and ignores late sidebar responses', async () => {
  const h = harness(), { writes } = connectReadState(h);
  h.context.threads = [{ id: 'history', readState: { revision: 'old', firstUnread: null }, readStateEventCursor: 100 }];
  const response = deferred(); h.context.respond = () => response.promise;
  const loading = h.context.loadThreadList('');
  h.context.notifications.generation = () => 2;
  h.context.syncReadStateContext();
  response.resolve({ threads: [{ id: 'history', readState: { revision: 'late', firstUnread: { type: 'threadStart' } }, readStateEventCursor: 101 }] });
  await loading;
  assert.equal(h.context.threads[0].readState.revision, 'old');
  assert.equal(Object.hasOwn(h.context.threads[0], 'readStateEventCursor'), false);
  h.context.updateThreadMetadata({ id: 'history', readState: { revision: 'new-server', firstUnread: null }, readStateEventCursor: 1 });
  assert.equal(h.context.threads[0].readState.revision, 'new-server');
  assert.equal(writes.length, 0);
});

test('scrolling back to the latest bottom commits current item windows before consuming unread', () => {
  const h = harness();
  h.context.state = createThreadState('history');
  h.context.state.order = ['turn'];
  const view = { itemLatest: true };
  h.context.turnNodes.set('turn', view);
  const scroll = h.$('conversation-scroll');
  scroll.scrollHeight = 1000; scroll.clientHeight = 100; scroll.scrollTop = 0;
  const handler = scroll.listeners.get('scroll');
  handler();
  assert.equal(view.itemLatest, false);
  assert.equal(h.context.latestWindow, false);
  let renders = 0;
  h.context.scheduleRender = immediate => { assert.equal(immediate, true); renders++; view.itemLatest = true; };
  scroll.scrollTop = 900;
  handler();
  assert.equal(h.context.latestWindow, true);
  assert.equal(h.context.pinned, true);
  assert.equal(renders, 1);
  assert.equal(view.itemLatest, true);
});

test('background completion and new activity reach notifications before conversation filtering', () => {
  const h = harness();
  h.context.state = createThreadState('selected'); h.context.selectedId = 'selected';
  const received = [], applied = [];
  h.context.notifications = { handleEvent: message => received.push(message) };
  h.context.applyEvent = (_state, message) => { applied.push(message); return true; };
  h.context.connectEvents();
  h.event('workbench/turn-completed', { threadId: 'background', turnId: 'done', status: 'completed' });
  h.event('turn/started', { threadId: 'background', turn: { id: 'next', status: 'inProgress' } });
  h.event('turn/started', { threadId: 'selected', turn: { id: 'current', status: 'inProgress' } });
  assert.deepEqual(received.map(message => message.method), ['workbench/turn-completed', 'turn/started', 'turn/started']);
  assert.deepEqual(received.map(message => message.params.threadId), ['background', 'background', 'selected']);
  assert.deepEqual(applied.map(message => message.params.threadId), ['selected']);
  assert.equal(h.context.state.id, 'selected');
});

test('a late conversation snapshot from a previous notification stream cannot restore old request cards', async () => {
  const h = harness();
  h.context.state = createThreadState('history'); h.context.selectedId = 'history';
  h.context.state.thread = { id: 'history', name: 'Current' };
  let generation = 1;
  h.context.notifications = { generation: () => generation };
  const previous = deferred();
  h.context.respond = () => previous.promise;
  const read = h.context.readCurrent();
  generation++;
  h.context.state.requestsRevision = 0;
  previous.resolve({ thread: { id: 'history', name: 'Stale' }, requestsRevision: 99,
    requests: [{ id: 'stale', params: { threadId: 'history' } }], turns: [] });
  await read;
  assert.equal(h.context.state.thread.name, 'Current');
  assert.equal(h.context.state.requests.size, 0);
  assert.equal(h.context.state.requestsRevision, 0);
});

test('late status responses cannot replace a new notification stream or its pending baseline', async () => {
  const h = harness();
  let generation = 1;
  const received = [];
  h.context.notifications = { generation: () => generation, updateStatus: (...args) => received.push(args) };
  const previous = deferred();
  h.context.respond = () => previous.promise;
  const read = h.context.refreshStatus();
  generation++;
  previous.resolve({ connected: false, pendingRequests: { revision: 99, requests: [] } });
  await read;
  assert.equal(h.context.status.connected, true);
  assert.equal(received.length, 0);
  const next = { connected: true, pendingRequests: { revision: 0, requests: [] } };
  h.context.respond = async () => next;
  await h.context.refreshStatus();
  assert.equal(received.length, 1);
  assert.equal(received[0][0], next);
  assert.equal(received[0][1].source, 'http');
  assert.equal(received[0][1].generation, 2);
});

test('conflicting answers reconcile authority without assuming that another page has finished', async () => {
  for (const stillPending of [true, false]) {
    const h = harness();
    const request = { id: 'approval', params: { threadId: 'history' } };
    h.context.state = createThreadState('history'); h.context.selectedId = 'history';
    h.context.state.requests.set(request.id, request);
    const receipt = answerReceipt();
    const pending = stillPending ? [request] : [];
    h.context.respond = async path => {
      if (path === '/api/requests/approval') throw Object.assign(new Error('Request is busy or has changed'), { status: 409 });
      if (path === '/api/status') return { connected: true, pendingRequests: { revision: 2, requests: pending } };
      if (path === '/api/threads/history') return { thread: { id: 'history' }, turns: [], requests: pending, requestsRevision: 2 };
      throw new Error(`Unexpected request: ${path}`);
    };
    await h.context.answerRequest(request, { decision: 'accept' }, receipt);
    assert.equal(h.context.state.requests.has(request.id), stillPending);
    assert.match(receipt.state.error, /busy or has changed/);
    assert.equal(h.calls.filter(call => call.body).length, 1);
    assert.equal(h.calls.filter(call => !call.body).length, 2);
  }
});

test('unknown answer results remain blocked while authority is checked and are never replayed', async () => {
  const h = harness();
  const request = { id: 'question', params: { threadId: 'history' } };
  h.context.state = createThreadState('history'); h.context.selectedId = 'history';
  h.context.state.requests.set(request.id, request);
  const receipt = answerReceipt();
  h.context.respond = async path => {
    if (path === '/api/requests/question') throw Object.assign(new Error('Connection interrupted'), { uncertain: true });
    if (path === '/api/status') return { connected: true, pendingRequests: { revision: 1, requests: [request] } };
    return { thread: { id: 'history' }, turns: [], requests: [request], requestsRevision: 1 };
  };
  await h.context.answerRequest(request, { answers: {} }, receipt);
  assert.equal(receipt.state.uncertain, true);
  assert.match(receipt.state.error, /回答结果待确认/);
  assert.equal(h.context.state.requests.size, 1);
  await h.context.answerRequest(request, { answers: {} }, receipt);
  assert.equal(h.calls.filter(call => call.body).length, 1);
});

test('queueing on an external active history preserves polling until a real resume establishes live updates', async () => {
  const h = harness();
  h.context.state = createThreadState('external'); h.context.selectedId = 'external';
  mergeSnapshot(h.context.state, { thread: { id: 'external', cwd: '/projects/A', status: { type: 'active' } },
    turns: [{ id: 'active', status: 'inProgress', items: [] }], liveUpdates: false });
  let queued = true;
  h.context.sessionActions = { handleCommand: () => false, submission: () => ({ queued }), afterSubmission() {} };
  h.context.respond = async (path, options) => path.endsWith('/steer') ? { turnId: options.body.turnId }
    : { queuedSubmission: { id: 'queued', clientUserMessageId: options.body.clientUserMessageId, input: [{ type: 'text', text: options.body.text }] } };
  h.edit('Wait until the current task is done'); await h.send();
  assert.equal(h.calls.at(-1).path, '/api/threads/external/queue');
  assert.equal(h.context.state.liveUpdates, false);
  assert.equal(h.scheduled(2500).length, 1);
  queued = false;
  h.edit('Apply this correction immediately'); await h.send();
  assert.equal(h.calls.at(-1).path, '/api/threads/external/steer');
  assert.equal(h.context.state.liveUpdates, true);
  assert.equal(h.scheduled(2500).length, 0);
});

test('thread metadata merges duplicate IDs by newest timestamp and keeps list entries small', () => {
  const merged = mergeThreadMetadata(
    [{ id: 'a', name: 'current', cwd: '/A', updatedAt: 20, turns: [{ id: 'large-history' }] }],
    [{ id: 'a', name: 'stale', cwd: '/A', updatedAt: 5 }, { id: 'b', preview: 'older preview', cwd: '/B', updatedAt: 10 }],
  );
  assert.deepEqual(merged.map(thread => thread.id), ['a', 'b']);
  assert.equal(merged[0].name, 'current');
  assert.equal(merged[1].name, 'older preview');
  assert.equal(Object.hasOwn(merged[0], 'turns'), false);
});

test('default and every project fetch their own latest history even when the global page only has a hot project', async () => {
  const h = harness();
  h.context.respond = async path => {
    const cwd = requestScope(path);
    return { threads: cwd === '/projects/B' ? [{ id: 'cold-B', name: 'B history', cwd, updatedAt: 2 }]
      : cwd === '/home/tester' ? [{ id: 'home', name: 'Home history', cwd, updatedAt: 3 }]
        : [{ id: 'hot-A', name: cwd ? 'A latest' : 'A old title', cwd: '/projects/A', updatedAt: cwd ? 10 : 9 }], nextCursor: null };
  };
  await h.context.refreshThreads();
  assert.deepEqual(h.calls.map(call => requestScope(call.path)).sort(), ['', '/home/tester', '/projects/A', '/projects/B']);
  assert.deepEqual(h.entries().map(thread => thread.id).sort(), ['cold-B', 'home', 'hot-A']);
  assert.equal(h.context.threads.find(thread => thread.id === 'hot-A').name, 'A latest');
  assert.equal(h.entries().find(thread => thread.id === 'cold-B').name, 'B history');
});

test('project paging stays scoped, merges duplicates, and leaves another project selection and draft intact', async () => {
  const h = harness({ project: '/projects/B' });
  h.edit('B draft');
  h.context.respond = async path => new URL(path, 'http://workbench.local').searchParams.has('cursor')
    ? { threads: [{ id: 'a', name: 'stale a', cwd: '/projects/A', updatedAt: 5 }, { id: 'older-a', cwd: '/projects/A', updatedAt: 3 }], nextCursor: null }
    : { threads: [{ id: 'a', name: 'current a', cwd: '/projects/A', updatedAt: 10 }], nextCursor: 'A cursor / next' };
  await h.context.loadThreadList('/projects/A');
  await h.context.loadThreadList('/projects/A', { more: true });
  const last = new URL(h.calls.at(-1).path, 'http://workbench.local');
  assert.equal(last.searchParams.get('cwd'), '/projects/A');
  assert.equal(last.searchParams.get('cursor'), 'A cursor / next');
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['a', 'older-a']);
  assert.equal(h.context.threads[0].name, 'current a');
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'B draft');
});

test('global paging keeps its cursor when its first page contains only registered project conversations', async () => {
  const h = harness();
  h.context.respond = async path => path.includes('cursor=')
    ? { threads: [{ id: 'other', name: 'Older outside project', cwd: '/outside', updatedAt: 1 }], nextCursor: null }
    : { threads: [{ id: 'a', cwd: '/projects/A', updatedAt: 10 }], nextCursor: 'global-next' };
  await h.context.loadThreadList('');
  assert.equal(h.context.threadLists.get('').nextCursor, 'global-next');
  await h.context.loadThreadList('', { more: true });
  assert.equal(requestScope(h.calls.at(-1).path), '');
  assert.ok(h.entries().some(thread => thread.id === 'other'));
});

test('a new first-page refresh invalidates an older pending page and retains the loaded boundary', async () => {
  const oldPage = deferred();
  const h = harness();
  let firstPages = 0;
  h.context.respond = async path => path.includes('cursor=') ? oldPage.promise : (++firstPages === 1
    ? { threads: [{ id: 'a', cwd: '/projects/A', updatedAt: 10 }], nextCursor: 'old-next' }
    : { threads: [{ id: 'fresh', cwd: '/projects/A', updatedAt: 20 }], nextCursor: 'fresh-next' });
  await h.context.loadThreadList('/projects/A');
  const old = h.context.loadThreadList('/projects/A', { more: true });
  await h.context.loadThreadList('/projects/A');
  oldPage.resolve({ threads: [{ id: 'obsolete', cwd: '/projects/A', updatedAt: 1 }], nextCursor: 'obsolete-next' });
  await old;
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['fresh', 'a']);
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, 'old-next');
  assert.equal(h.context.threadLists.get('/projects/A').loading, false);
});

test('only the latest concurrent history refresh commits its result', async () => {
  const first = deferred(), latest = deferred();
  const h = harness();
  h.context.respond = () => h.calls.length === 1 ? first.promise : latest.promise;
  const old = h.context.loadThreadList('/projects/A');
  const next = h.context.loadThreadList('/projects/A');
  latest.resolve({ threads: [{ id: 'new', cwd: '/projects/A', updatedAt: 20 }], nextCursor: 'new-next' });
  await next;
  first.resolve({ threads: [{ id: 'old', cwd: '/projects/A', updatedAt: 1 }], nextCursor: 'old-next' });
  await old;
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['new']);
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, 'new-next');
});

test('a result for a project removed during loading cannot repopulate the new sidebar', async () => {
  const oldProject = deferred();
  const h = harness();
  h.context.respond = path => requestScope(path) === '/projects/A' ? oldProject.promise : Promise.resolve({ threads: [] });
  const pending = h.context.loadThreadList('/projects/A');
  h.context.projects = [{ path: '/projects/B', name: 'B' }];
  await h.context.ensureThreadLists();
  oldProject.resolve({ threads: [{ id: 'removed-a', cwd: '/projects/A', updatedAt: 20 }] });
  await pending;
  assert.ok(!h.context.threads.some(thread => thread.id === 'removed-a'));
  assert.equal(h.context.threadLists.has('/projects/A'), false);
});

test('adding a project immediately reads that exact directory history and displays its old conversations', async () => {
  const h = harness();
  h.$('directory-dialog').open = true;
  h.$('directory-path').value = '/alias/project';
  h.context.respond = async (path, options) => options?.body ? { project: { path: '/real/project', name: 'project' } }
    : { threads: requestScope(path) === '/real/project' ? [{ id: 'old-project-chat', name: 'Existing work', cwd: '/real/project', updatedAt: 5 }] : [], nextCursor: null };
  await h.context.addProject();
  await tick();
  assert.ok(h.calls.some(call => !call.body && requestScope(call.path) === '/real/project'));
  assert.ok(h.entries().some(thread => thread.id === 'old-project-chat'));
  assert.equal(h.context.selectedProject, '/real/project');
});

test('a global thread notification immediately invalidates stale reads before the queued refresh', async () => {
  const previous = deferred();
  const h = harness();
  h.context.respond = () => previous.promise;
  const pending = h.context.loadThreadList('/projects/A');
  h.context.connectEvents();
  h.event('workbench/threads', {});
  previous.resolve({ threads: [{ id: 'stale', cwd: '/projects/A', updatedAt: 1 }], nextCursor: 'stale-next' });
  await pending;
  assert.equal(h.context.threads.length, 0);
  h.context.respond = async path => ({ threads: requestScope(path) === '/projects/A' ? [{ id: 'latest', cwd: '/projects/A', updatedAt: 10 }] : [], nextCursor: null });
  h.timers.shift()();
  await tick();
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['latest']);
});

test('a saved history ID outside all first pages is read directly and its metadata and draft are restored', async () => {
  const h = harness({ project: '', stored: {
    'agents:selection': JSON.stringify({ type: 'thread', id: 'hidden-history' }),
    'agents:draft:hidden-history': 'saved historical draft',
  } });
  h.context.respond = async path => path === '/api/threads/hidden-history'
    ? { thread: { id: 'hidden-history', name: 'Older B history', cwd: '/projects/B', updatedAt: 1 }, turns: [] }
    : { threads: [], nextCursor: null };
  await h.context.refreshThreads();
  await h.context.restoreSelection();
  assert.equal(h.context.selectedId, 'hidden-history');
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'saved historical draft');
  assert.ok(h.entries().some(thread => thread.id === 'hidden-history'));
  assert.ok(h.calls.every(call => call.body === undefined));
  await h.context.refreshThreads();
  assert.ok(h.entries().some(thread => thread.id === 'hidden-history'));
});

test('a rejected saved history ID returns to the default draft with its error visible', async () => {
  const h = harness({ project: '', stored: {
    'agents:selection': JSON.stringify({ type: 'thread', id: 'removed-history' }),
    'agents:draft:project:/home/tester': 'default draft',
  } });
  h.context.respond = async () => { const error = new Error('会话不存在'); error.status = 404; throw error; };
  await h.context.restoreSelection();
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/home/tester');
  assert.equal(h.$('prompt').value, 'default draft');
  assert.ok(h.notices.some(message => message.includes('会话不存在')));
});

test('a delayed history restore cannot change a later project selection or overwrite its draft', async () => {
  const history = deferred();
  const h = harness({ project: '', stored: { 'agents:selection': JSON.stringify({ type: 'thread', id: 'old-history' }) } });
  h.context.respond = () => history.promise;
  const pending = h.context.restoreSelection();
  h.context.selectProject('/projects/B');
  h.edit('later B draft');
  history.resolve({ thread: { id: 'old-history', name: 'Old A', cwd: '/projects/A', updatedAt: 1 }, turns: [] });
  await pending;
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'later B draft');
  assert.ok(!h.context.threads.some(thread => thread.id === 'old-history'));
});

test('offline first pages retain local conversations and an error that can be retried', async () => {
  const h = harness();
  h.context.respond = async () => ({ threads: [{ id: 'local', name: 'Local empty chat', cwd: '/projects/A', updatedAt: 10 }], nextCursor: null, error: { message: 'Codex 未连接' } });
  await h.context.loadThreadList('/projects/A');
  assert.ok(h.entries().some(thread => thread.id === 'local'));
  assert.equal(h.context.threadLists.get('/projects/A').error, 'Codex 未连接');
  h.context.respond = async () => ({ threads: [{ id: 'remote', cwd: '/projects/A', updatedAt: 20 }], nextCursor: 'older-remote' });
  await h.context.loadThreadList('/projects/A');
  assert.equal(h.context.threadLists.get('/projects/A').error, '');
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, 'older-remote');
  assert.ok(h.entries().some(thread => thread.id === 'remote'));
});

test('offline paging retains the loaded history and cursor so retry continues from the same page', async () => {
  const h = harness();
  h.context.respond = async () => ({ threads: [{ id: 'a', cwd: '/projects/A', updatedAt: 20 }], nextCursor: 'next' });
  await h.context.loadThreadList('/projects/A');
  h.context.respond = async () => { throw new Error('Codex 未连接'); };
  await h.context.loadThreadList('/projects/A', { more: true });
  assert.ok(h.entries().some(thread => thread.id === 'a'));
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, 'next');
  assert.equal(h.context.threadLists.get('/projects/A').error, 'Codex 未连接');
  h.context.respond = async () => ({ threads: [{ id: 'older', cwd: '/projects/A', updatedAt: 1 }], nextCursor: null });
  await h.context.loadThreadList('/projects/A', { more: true });
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'next');
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['a', 'older']);
  assert.equal(h.context.threadLists.get('/projects/A').error, '');
});

test('refreshing the first page preserves loaded conversations and the next unread sidebar page', async () => {
  const h = harness();
  let firstPages = 0;
  h.context.respond = async path => {
    const cursor = new URL(path, 'http://workbench.local').searchParams.get('cursor');
    if (cursor === 'even-older') return { threads: [{ id: 'oldest', cwd: '/projects/A', updatedAt: 0 }], nextCursor: null };
    if (cursor === 'older') return { threads: [{ id: 'older', cwd: '/projects/A', updatedAt: 1 }], nextCursor: 'even-older' };
    return { threads: [{ id: 'a', name: ++firstPages === 1 ? 'Original title' : 'Updated title', cwd: '/projects/A', updatedAt: firstPages * 10 }], nextCursor: 'older' };
  };
  await h.context.loadThreadList('/projects/A');
  await h.context.loadThreadList('/projects/A', { more: true });
  await h.context.loadThreadList('/projects/A');
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['a', 'older']);
  assert.equal(h.context.threads[0].name, 'Updated title');
  assert.ok(h.entries().some(thread => thread.id === 'older'));
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, 'even-older');
  await h.context.loadThreadList('/projects/A', { more: true });
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'even-older');
  assert.deepEqual(Array.from(h.context.threads, thread => thread.id), ['a', 'older', 'oldest']);
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, null);
  await h.context.loadThreadList('/projects/A');
  assert.equal(h.context.threadLists.get('/projects/A').nextCursor, null);
});

test('activity can restart an exhausted list boundary while preserving already loaded rows', async () => {
  const h = harness();
  h.context.respond = async () => ({ threads: [{ id: 'known', updatedAt: 10 }], nextCursor: null, readStatesAvailable: true });
  await h.context.loadThreadList('');
  h.context.respond = async () => ({ threads: [{ id: 'fresh', updatedAt: 20 }], nextCursor: 'new-boundary', readStatesAvailable: true });
  assert.equal(await h.context.loadThreadList('', { restartBoundary: true }), true);
  const list = h.context.threadLists.get('');
  assert.equal(list.nextCursor, 'new-boundary');
  assert.equal(list.readStatesAvailable, true);
  assert.deepEqual(Array.from(list.threads, thread => thread.id), ['fresh', 'known']);
  h.context.respond = async () => ({ threads: [], nextCursor: null, readStatesAvailable: false });
  await h.context.loadThreadList('', { more: true });
  assert.equal(list.readStatesAvailable, false, 'an empty page still carries the native map capability');
});

test('a native background status received during serialized HTTP replaces the older list status', async () => {
  const h = harness(), held = deferred();
  h.context.respond = () => held.promise;
  const loading = h.context.loadThreadList('');
  h.context.updateThreadMetadata({ id: 'background', name: 'Current', status: { type: 'active', activeFlags: ['waitingOnApproval'] } });
  held.resolve({ threads: [{ id: 'background', name: 'Old', updatedAt: 20, status: { type: 'idle' }, recencyAt: 25 }], nextCursor: null, readStatesAvailable: true });
  await loading;
  assert.equal(h.entries()[0].status.type, 'active');
  assert.equal(h.entries()[0].status.activeFlags[0], 'waitingOnApproval');
  assert.equal(h.entries()[0].recencyAt, 25);
  assert.equal(h.context.threadLists.get('').updates, undefined, 'the request-only capture is released');
});

function historySnapshot({ liveUpdates = false, type = 'active', name = 'History', turns = [], nextCursor = null } = {}) {
  return { thread: { id: 'history', name, cwd: '/projects/A', updatedAt: 1, status: { type } }, turns, liveUpdates, nextCursor };
}

const historyTurn = id => ({ id, status: 'completed', items: [{ id: `${id}-item`, type: 'agentMessage', text: id }] });
async function automaticHistoryHarness() {
  const h = harness();
  h.context.respond = async () => historySnapshot({ turns: [historyTurn('latest')], nextCursor: 'older-1' });
  await h.context.selectThread('history');
  Object.assign(h.$('conversation-scroll'), { scrollTop: 64, scrollHeight: 2000, clientHeight: 500 });
  h.context.historyScrollTop = 64;
  return h;
}

test('upward scrolling prefetches at 800px and wheel, key, and touch cannot overlap the active page', async () => {
  const h = await automaticHistoryHarness(), page = deferred();
  const scroll = h.$('conversation-scroll');
  h.context.respond = () => page.promise;
  h.context.historyScrollTop = 900;
  scroll.scrollTop = 801; scroll.listeners.get('scroll')();
  assert.equal(h.calls.length, 1);
  scroll.scrollTop = 800; scroll.listeners.get('scroll')();
  assert.equal(h.calls.length, 2);
  scroll.scrollTop = 63; scroll.listeners.get('scroll')();
  scroll.listeners.get('wheel')({ deltaY: -10, deltaX: 0 });
  scroll.listeners.get('keydown')({ key: 'PageUp' });
  scroll.listeners.get('touchstart')({ touches: [{ clientY: 100 }] });
  scroll.listeners.get('touchmove')({ touches: [{ clientY: 120 }] });
  assert.equal(h.calls.length, 2, 'all inputs share a single history request');
  page.resolve(historySnapshot({ turns: [historyTurn('earlier')], nextCursor: null }));
  await tick();
  assert.deepEqual(Array.from(h.context.state.order), ['earlier', 'latest']);
  assert.equal(h.context.pageBusy, false);
});

test('early turn prefetch keeps the mounted window until the reader reaches its 64px boundary', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  c.latestWindow = false; c.pinned = false; scroll.scrollTop = 800;
  c.respond = async () => historySnapshot({ turns: Array.from({ length: 20 }, (_, i) => historyTurn(`earlier-${i}`)), nextCursor: 'older-2' });
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(c.viewStart, 20); assert.equal(c.state.order[c.viewStart], 'latest');
  assert.equal(h.calls.length, 2);
  assert.equal(await c.autoLoadHistory('desc', { prefetchOnly: true }), false);
  scroll.scrollTop = 65;
  assert.equal(await c.autoLoadHistory('desc'), false);
  scroll.scrollTop = 64;
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(c.viewStart, 0); assert.equal(h.calls.length, 2, 'the prefetched page is revealed without another RPC');
});

test('a reader who reaches the top during prefetch sees the completed page immediately', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll'), page = deferred();
  c.latestWindow = false; c.pinned = false; scroll.scrollTop = 800;
  c.respond = () => page.promise;
  const loading = c.autoLoadHistory('desc');
  scroll.scrollTop = 0;
  page.resolve(historySnapshot({ turns: Array.from({ length: 20 }, (_, i) => historyTurn(`earlier-${i}`)), nextCursor: null }));
  await loading;
  assert.equal(c.viewStart, 0); assert.equal(h.calls.length, 2);
});

test('prefetch preserves following the latest output when no history window is revealed', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  Object.assign(h.$('conversation-scroll'), { scrollTop: 800, scrollHeight: 1300 });
  c.respond = async () => historySnapshot({ turns: [historyTurn('earlier')], nextCursor: null });
  await c.autoLoadHistory('desc');
  assert.equal(c.pinned, true); assert.equal(c.latestWindow, true);
});

test('prefetch reads the current scroll position before a queued scroll event can clear stale following', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  assert.equal(c.pinned, true); assert.equal(c.latestWindow, true);
  h.$('conversation-scroll').scrollTop = 800;
  const following = [];
  c.render = () => following.push(c.pinned && c.latestWindow);
  c.respond = async () => { throw new Error('immediate history rejection'); };
  await c.autoLoadHistory('desc');
  assert.ok(following.length > 0);
  assert.ok(following.every(value => value === false));
  assert.match(c.historyErrors.desc, /immediate history rejection/);
});

for (const direction of ['desc', 'asc']) test(`${direction} navigation history prefetch retains its window and both cursors`, async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  c.historyView = createThreadState('history');
  mergeSnapshot(c.historyView, historySnapshot({ turns: Array.from({ length: 24 }, (_, i) => historyTurn(`visible-${i}`)), nextCursor: 'older-1' }));
  c.historyView.newerCursor = 'newer-1'; c.latestWindow = false; c.pinned = false;
  scroll.scrollTop = direction === 'desc' ? 800 : 700;
  c.respond = async path => {
    assert.match(path, /navigation-window\?/);
    assert.equal(new URL(path, 'http://fixture').searchParams.get('direction'), direction);
    return historySnapshot({ turns: Array.from({ length: 20 }, (_, i) => historyTurn(`prefetched-${i}`)), nextCursor: `${direction}-2` });
  };
  assert.equal(await c.autoLoadHistory(direction), true);
  assert.equal(c.viewStart, direction === 'desc' ? 20 : 0);
  assert.equal(c.historyView.nextCursor, direction === 'desc' ? 'desc-2' : 'older-1');
  assert.equal(c.historyView.newerCursor, direction === 'asc' ? 'asc-2' : 'newer-1');
  scroll.scrollTop = direction === 'desc' ? 64 : 1436;
  assert.equal(await c.autoLoadHistory(direction), true);
  assert.equal(c.viewStart, direction === 'desc' ? 0 : 20);
  assert.equal(h.calls.length, 2);
});

test('item gaps prefetch at 800px from either viewport edge while cached item windows still wait for the top', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  mergeSnapshot(c.state, { turns: [{ id: 'wide', status: 'completed', itemsView: 'summary',
    items: [{ id: 'i99', type: 'agentMessage', text: 'last' }] }] });
  const boundary = new Element(); boundary.rect = { top: 1301, bottom: 1321 };
  const view = { itemStart: 0, itemLatest: false, itemPageBusy: false, itemHistory: boundary, revision: 0 };
  c.turnNodes.set('wide', view); c.latestWindow = false; c.pinned = false;
  h.$('conversation-scroll').scrollTop = 1000;
  c.respond = async path => {
    assert.match(path, /\/items\?turnId=wide$/);
    return { items: Array.from({ length: 100 }, (_, i) => ({ id: `i${i}`, type: 'agentMessage', text: `${i}` })), nextCursor: null };
  };
  assert.equal(await c.autoLoadHistory('desc'), false); assert.equal(h.calls.length, 1);
  boundary.rect = { top: 1300, bottom: 1320 };
  assert.equal(await c.autoLoadHistory('desc'), true); assert.equal(h.calls.length, 2);
  assert.equal(view.itemStart, 99, 'only the original visible item remains mounted');
  assert.equal(await c.autoLoadHistory('desc', { prefetchOnly: true }), false);
  boundary.rect = { top: 65, bottom: 85 };
  assert.equal(await c.autoLoadHistory('desc'), false);
  boundary.rect = { top: 64, bottom: 84 };
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(view.itemStart, 59); assert.equal(h.calls.length, 2);
});

test('a tall viewport prefetches once after render and stops when its visible height is unchanged', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  scroll.scrollTop = 800; c.latestWindow = false; c.pinned = false;
  c.render = () => c.scheduleHistoryAutofill();
  c.respond = async () => historySnapshot({ turns: Array.from({ length: 20 }, (_, i) => historyTurn(`earlier-${i}`)), nextCursor: 'older-2' });
  c.scheduleHistoryAutofill(); c.scheduleHistoryAutofill();
  assert.equal(h.frames.size, 1);
  await h.runFrame();
  assert.equal(c.viewStart, 20); assert.equal(h.calls.length, 2);
  assert.equal(h.frames.size, 0); assert.equal(c.historyAutoBlocked, true);
  c.scheduleHistoryAutofill(); assert.equal(h.frames.size, 0);
  scroll.scrollTop = 64; scroll.listeners.get('wheel')({ deltaY: -10, deltaX: 0 });
  await tick();
  assert.equal(c.historyAutoBlocked, false); assert.equal(c.viewStart, 0); assert.equal(h.calls.length, 2);
});

test('wheel exclusions, editable key targets, and the touch threshold preserve local interactions', async () => {
  const h = await automaticHistoryHarness(), scroll = h.$('conversation-scroll');
  const wheel = scroll.listeners.get('wheel'), keydown = scroll.listeners.get('keydown');
  for (const event of [{ defaultPrevented: true }, { ctrlKey: true }, { shiftKey: true }, { metaKey: true }, { deltaX: 20 },
    { target: { closest: () => ({}) } }]) wheel({ deltaY: -10, deltaX: 0, ...event });
  keydown({ key: 'Home', target: { closest: () => ({}) } });
  keydown({ key: 'ArrowUp', ctrlKey: true });
  scroll.listeners.get('touchstart')({ touches: [{ clientY: 100 }] });
  scroll.listeners.get('touchmove')({ touches: [{ clientY: 107 }] });
  assert.equal(h.calls.length, 1);
  h.context.respond = async () => historySnapshot({ turns: [historyTurn('earlier')], nextCursor: null });
  scroll.listeners.get('touchmove')({ touches: [{ clientY: 108 }] });
  await tick();
  assert.equal(h.calls.length, 2);
});

for (const key of ['ArrowUp', 'PageUp', 'Home']) test(`${key} can load older history while already at the top`, async () => {
  const h = await automaticHistoryHarness(), scroll = h.$('conversation-scroll');
  scroll.scrollTop = 0; h.context.historyScrollTop = 0;
  h.context.respond = async () => historySnapshot({ turns: [historyTurn('earlier')], nextCursor: null });
  scroll.listeners.get('keydown')({ key });
  await tick();
  assert.equal(h.calls.length, 2);
});

test('visible partial-turn activity loads before older turns and subsequent local item pages need no request', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  mergeSnapshot(c.state, { turns: [{ id: 'wide', status: 'completed', itemsView: 'summary',
    items: [{ id: 'i99', type: 'agentMessage', text: 'last' }] }] });
  const boundary = new Element(); boundary.rect = { top: 64, bottom: 64 };
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, itemHistory: boundary, revision: 0 };
  c.turnNodes.set('wide', view);
  const anchors = [], anchor = { id: 'wide', itemId: 'i99', offset: 12 };
  c.captureAnchor = () => anchor; c.restoreAnchor = value => anchors.push(value);
  c.respond = async path => {
    assert.match(path, /\/items\?turnId=wide$/);
    return { items: Array.from({ length: 100 }, (_, i) => ({ id: `i${i}`, type: 'agentMessage', text: `${i}` })), nextCursor: null };
  };
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(h.calls.length, 2);
  assert.equal(view.itemStart, 59); assert.equal(view.itemLatest, false);
  assert.equal(view.activityExpanded, true, 'revealing earlier activity explicitly opens its disclosure');
  assert.equal(c.state.nextCursor, 'older-1', 'turn boundary remains untouched');
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(view.itemStart, 19);
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.equal(view.itemStart, 0);
  assert.equal(h.calls.length, 2, 'already loaded activity only moves the local item window');
  assert.deepEqual(anchors, [anchor, anchor, anchor]);
});

test('failed history pauses automatic input until the visible retry succeeds once', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  c.respond = async () => { throw new Error('temporary failure'); };
  assert.equal(await c.autoLoadHistory('desc'), true);
  assert.match(c.historyErrors.desc, /temporary failure/);
  assert.equal(await c.autoLoadHistory('desc'), false);
  h.$('conversation-scroll').listeners.get('wheel')({ deltaY: -10, deltaX: 0 });
  await tick(); assert.equal(h.calls.length, 2);
  c.respond = async () => historySnapshot({ turns: [historyTurn('recovered')], nextCursor: null });
  h.$('retry-history').listeners.get('click')();
  await tick();
  assert.equal(h.calls.length, 3);
  assert.equal(c.historyErrors.desc, '');
  assert.equal(await c.autoLoadHistory('desc'), false);
});

test('a repeated turn cursor is rejected without merging and automatic pagination stays paused', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  c.respond = async () => historySnapshot({ turns: [historyTurn('duplicate-boundary')], nextCursor: 'older-1' });
  await c.autoLoadHistory('desc');
  assert.match(c.historyErrors.desc, /游标没有前进/);
  assert.equal(c.state.turns.has('duplicate-boundary'), false);
  assert.equal(c.state.nextCursor, 'older-1');
  assert.equal(await c.autoLoadHistory('desc'), false);
  assert.equal(h.calls.length, 2);
});

test('a repeated item cursor retains activity and waits for an explicit retry', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  mergeSnapshot(c.state, { turns: [{ id: 'wide', status: 'completed', itemsNextCursor: 'items-1',
    items: [{ id: 'latest-item', type: 'agentMessage', text: 'latest' }] }] });
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, itemHistory: new Element(), revision: 0 };
  c.turnNodes.set('wide', view);
  c.respond = async () => ({ items: [{ id: 'bad', type: 'agentMessage', text: 'bad' }], nextCursor: 'items-1' });
  await c.autoLoadHistory('desc');
  assert.match(view.itemError, /游标没有前进/);
  assert.equal(c.state.turns.get('wide').items.has('bad'), false);
  assert.equal(await c.autoLoadHistory('desc'), false);
  c.respond = async () => ({ items: [{ id: 'earlier-item', type: 'agentMessage', text: 'earlier' }], nextCursor: null });
  await c.loadEarlierItems('wide', view);
  assert.equal(view.itemError, '');
  assert.deepEqual(Array.from(c.state.turns.get('wide').order), ['earlier-item', 'latest-item']);
});

test('a short first viewport fills then prefetches the next page without overlapping render frames', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  Object.assign(scroll, { scrollTop: 0, scrollHeight: 500, clientHeight: 500 });
  c.render = () => { scroll.scrollHeight = 500 + (c.state.order.length - c.viewStart - 1) * 40; c.scheduleHistoryAutofill(); };
  c.captureAnchor = () => ({ top: scroll.scrollTop, height: scroll.scrollHeight });
  c.restoreAnchor = anchor => { scroll.scrollTop = anchor.top + scroll.scrollHeight - anchor.height; };
  c.respond = async path => {
    const cursor = new URL(path, 'http://workbench.local').searchParams.get('cursor');
    const number = Number(cursor.split('-')[1]);
    return historySnapshot({ turns: [historyTurn(`older-${number}`)], nextCursor: `older-${number + 1}` });
  };
  c.scheduleHistoryAutofill(); c.scheduleHistoryAutofill();
  assert.equal(h.frames.size, 1);
  await h.runFrame(); assert.equal(scroll.scrollHeight, 540); assert.equal(h.frames.size, 1);
  await h.runFrame(); assert.equal(scroll.scrollHeight, 580);
  await h.runFrame();
  assert.equal(h.calls.length, 4); assert.equal(h.frames.size, 0);
  assert.equal(scroll.scrollHeight, 580); assert.equal(scroll.scrollTop, 80);
  assert.equal(c.viewStart, 1, 'the extra page is cached behind the mounted window');
  assert.equal(c.historyAutoBlocked, true);
});

test('short-view autofill stops on no height progress and a user gesture can resume the advanced boundary', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  Object.assign(scroll, { scrollTop: 0, scrollHeight: 500, clientHeight: 500 });
  c.render = () => c.scheduleHistoryAutofill();
  c.respond = async () => historySnapshot({ turns: [], nextCursor: 'older-2' });
  c.scheduleHistoryAutofill();
  await h.runFrame();
  assert.equal(c.historyAutoBlocked, true); assert.equal(h.frames.size, 0);
  c.scheduleHistoryAutofill(); assert.equal(h.frames.size, 0); assert.equal(h.calls.length, 2);
  c.respond = async path => {
    assert.match(path, /cursor=older-2$/);
    scroll.scrollHeight = 700;
    return historySnapshot({ turns: [historyTurn('more')], nextCursor: null });
  };
  scroll.listeners.get('wheel')({ deltaY: -10, deltaX: 0 });
  await tick();
  assert.equal(h.calls.length, 3); assert.equal(c.historyAutoBlocked, false);
});

test('cancelling an in-flight short-view fill invalidates its frame and ignores its late page', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll'), page = deferred();
  Object.assign(scroll, { scrollTop: 0, scrollHeight: 500, clientHeight: 500 });
  c.respond = () => page.promise;
  c.scheduleHistoryAutofill();
  const filling = h.runFrame(), call = h.calls.at(-1);
  c.cancelHistoryNavigation();
  assert.equal(call.signal.aborted, true); assert.equal(c.historyAutoFrame, null);
  page.resolve(historySnapshot({ turns: [historyTurn('late')], nextCursor: null }));
  await filling;
  assert.equal(c.state.turns.has('late'), false);
  assert.equal(c.historyAutoBlocked, false); assert.equal(h.frames.size, 0);
});

test('local turn windows preserve the captured anchor in either direction without requesting history', async () => {
  const h = await automaticHistoryHarness(), c = h.context;
  mergeSnapshot(c.state, { turns: Array.from({ length: 60 }, (_, i) => historyTurn(`local-${i}`)), nextCursor: null });
  c.latestWindow = false; c.viewStart = 40;
  const restored = [], anchor = { id: 'local-40', offset: 8 };
  c.captureAnchor = () => anchor; c.restoreAnchor = value => restored.push(value);
  await c.loadEarlier(); assert.equal(c.viewStart, 20);
  await c.loadNewer(); assert.equal(c.viewStart, 37);
  assert.deepEqual(restored, [anchor, anchor]);
  assert.equal(h.calls.length, 1);
});

for (const direction of ['tail', 'desc', 'asc', 'items']) test(`delayed ${direction} history keeps the reading position reached during the request`, async () => {
  const h = await automaticHistoryHarness(), c = h.context, page = deferred();
  let reading = { id: 'latest', itemId: 'latest-item', offset: 180 };
  const restored = [];
  c.captureAnchor = () => ({ ...reading });
  c.restoreAnchor = value => restored.push(value);
  c.respond = () => page.promise;
  if (direction === 'desc' || direction === 'asc') {
    c.historyView = createThreadState('history');
    mergeSnapshot(c.historyView, historySnapshot({ turns: [historyTurn('latest')], nextCursor: 'older-1' }));
    c.historyView.newerCursor = 'newer-1';
  }
  let loading;
  if (direction === 'items') {
    const turn = c.state.turns.get('latest');
    turn.itemNextCursor = 'items-1';
    const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 };
    c.turnNodes.set('latest', view);
    loading = c.loadEarlierItems('latest', view);
  } else loading = direction === 'tail' ? c.loadEarlier() : c.loadHistoryPage(direction);
  reading = { id: 'latest', itemId: 'latest-item', offset: -120 };
  page.resolve(direction === 'items' ? { items: [{ id: 'earlier-item', type: 'agentMessage', text: 'earlier' }], nextCursor: null }
    : historySnapshot({ turns: [historyTurn('earlier')], nextCursor: null }));
  await loading;
  assert.deepEqual(restored.at(-1), reading);
});

test('restoring a message anchor does not treat the compensated scroll as another paging gesture', async () => {
  const h = await automaticHistoryHarness(), c = h.context, scroll = h.$('conversation-scroll');
  vm.runInContext(block('function restoreAnchor(', 'function conversationState()'), c);
  c.turnNodes.set('latest', { items: new Map([['latest-item', { element: { isConnected: true,
    getBoundingClientRect: () => ({ top: 264 }) } }]]) });
  let automaticCalls = 0;
  c.autoLoadHistory = () => { automaticCalls++; };
  c.restoreAnchor({ id: 'latest', itemId: 'latest-item', offset: 0 });
  assert.equal(scroll.scrollTop, 328);
  assert.equal(c.historyScrollTop, 328);
  scroll.listeners.get('scroll')();
  assert.equal(automaticCalls, 0);
});

test('external history uses one 2500ms timer and keeps only queue reconciliation after becoming idle', async () => {
  const h = harness();
  let queueReads = 0;
  h.context.sessionActions = { refreshQueue: async () => { queueReads++; } };
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  h.edit('draft while watching');
  assert.equal(h.scheduled(2500).length, 1);
  h.context.syncHistoryRefresh();
  h.context.syncHistoryRefresh();
  assert.equal(h.scheduled(2500).length, 1);
  await h.runTimer(2500);
  assert.equal(h.calls.length, 2);
  assert.equal(h.scheduled(2500).length, 1);
  assert.equal(h.$('prompt').value, 'draft while watching');
  h.context.respond = async () => historySnapshot({ type: 'idle' });
  await h.runTimer(2500);
  assert.equal(h.scheduled(2500).length, 1);
  const historyReads = h.calls.length;
  await h.runTimer(2500);
  assert.equal(h.calls.length, historyReads);
  assert.equal(queueReads, 3);
  assert.equal(h.$('prompt').value, 'draft while watching');
  assert.ok(h.calls.every(call => call.body === undefined));
});

test('live histories, archived conversations and snapshots without explicit liveUpdates=false never poll', async () => {
  const olderServer = historySnapshot();
  delete olderServer.liveUpdates;
  const archived = historySnapshot({ type: 'idle' }); archived.thread.archived = true;
  for (const snapshot of [historySnapshot({ liveUpdates: true }), archived, olderServer]) {
    const h = harness();
    h.context.respond = async () => snapshot;
    await h.context.selectThread('history');
    assert.equal(h.scheduled(2500).length, 0);
  }
});

test('history timers pause for busy operations and paging without starting overlapping reads', async () => {
  const h = harness();
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  h.context.busy = true;
  await h.runTimer(2500);
  assert.equal(h.calls.length, 1);
  assert.equal(h.scheduled(2500).length, 0);
  h.context.busy = false;
  h.context.updateControls();
  h.context.pageBusy = true;
  await h.runTimer(2500);
  assert.equal(h.calls.length, 1);
  assert.equal(h.scheduled(2500).length, 0);
  h.context.pageBusy = false;
  h.context.updateControls();
  await h.runTimer(2500);
  assert.equal(h.calls.length, 2);
});

test('visibility, disconnect, and page-hide handlers cancel the active history timer', async () => {
  const h = harness();
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  h.context.document.hidden = true;
  h.documentListeners.get('visibilitychange')();
  assert.equal(h.scheduled(2500).length, 0);
  h.context.document.hidden = false;
  h.documentListeners.get('visibilitychange')();
  assert.equal(h.scheduled(2500).length, 1);
  h.context.connectEvents();
  h.context.events.onerror();
  assert.equal(h.scheduled(2500).length, 0);
  h.context.events.onopen();
  assert.equal(h.scheduled(2500).length, 1);
  h.event('workbench/status', { connected: false });
  assert.equal(h.scheduled(2500).length, 0);
  h.event('workbench/status', { connected: true });
  assert.equal(h.scheduled(2500).length, 1);
  h.windowListeners.get('pagehide')();
  assert.equal(h.scheduled(2500).length, 0);
});

test('background history refresh leaves foreground loading and drafts alone and cannot reenter', async () => {
  const next = deferred();
  const h = harness();
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  h.context.respond = () => next.promise;
  const pending = h.runTimer(2500);
  assert.equal(h.context.loading, false);
  assert.equal(h.context.backgroundReading, true);
  h.edit('typing during the refresh');
  h.context.syncHistoryRefresh();
  await h.context.readCurrent({ background: true });
  assert.equal(h.calls.length, 2);
  assert.equal(h.scheduled(2500).length, 0);
  next.resolve(historySnapshot({ liveUpdates: true }));
  await pending;
  assert.equal(h.context.backgroundReading, false);
  assert.equal(h.context.loading, false);
  assert.equal(h.$('prompt').value, 'typing during the refresh');
  assert.equal(h.scheduled(2500).length, 0);
});

test('background snapshots replay newer settings and completed turns without restoring stale running state', async () => {
  const next = deferred();
  const h = harness();
  Object.assign(h.context, { applyEvent, eventThreadId });
  const snapshot = historySnapshot({ turns: [{ id: 'running-turn', status: 'inProgress', items: [] }] });
  Object.assign(snapshot.thread, { model: 'snapshot-model', collaborationMode: 'default' });
  snapshot.eventCursor = 10;
  h.context.respond = async () => structuredClone(snapshot);
  await h.context.selectThread('history');
  h.context.connectEvents();
  h.context.respond = () => next.promise;
  const pending = h.runTimer(2500);
  h.edit('draft during background recovery');
  h.context.events.onmessage({ data: JSON.stringify({
    method: 'thread/settings/updated', seq: 11,
    params: { threadId: 'history', settings: { model: 'notified-model', collaborationMode: 'plan' } },
  }) });
  h.context.events.onmessage({ data: JSON.stringify({
    method: 'turn/completed', seq: 12,
    params: { threadId: 'history', turn: { id: 'running-turn', status: 'completed', items: [] } },
  }) });
  next.resolve(snapshot);
  await pending;
  assert.equal(h.context.state.thread.model, 'notified-model');
  assert.equal(h.context.state.thread.collaborationMode, 'plan');
  assert.equal(h.context.state.turns.get('running-turn').status, 'completed');
  assert.equal(activeTurn(h.context.state), null);
  assert.equal(h.context.backgroundReading, false);
  assert.equal(h.context.loading, false);
  assert.equal(h.context.bufferedEvents.length, 0);
  assert.equal(h.$('prompt').value, 'draft during background recovery');
});

test('sending to history aborts a pending background snapshot before resume and ignores its late response', async () => {
  const previous = deferred();
  const h = harness();
  const turns = [{ id: 'running-turn', status: 'inProgress', items: [] }];
  h.context.respond = async () => historySnapshot({ turns });
  await h.context.selectThread('history');
  h.edit('new instruction');
  h.context.respond = (path, options) => options?.body ? Promise.resolve({ turnId: 'running-turn' }) : previous.promise;
  const pending = h.runTimer(2500);
  const backgroundCall = h.calls.at(-1);
  await h.send();
  assert.equal(backgroundCall.signal.aborted, true);
  assert.equal(h.calls.at(-1).path, '/api/threads/history/steer');
  assert.equal(h.calls.at(-1).body.text, 'new instruction');
  previous.resolve(historySnapshot({ name: 'stale title' }));
  await pending;
  assert.equal(h.context.state.thread.name, 'History');
  assert.equal(h.context.state.liveUpdates, true);
  assert.equal(h.$('prompt').value, '');
  assert.equal(h.scheduled(2500).length, 0);
});

test('stopping history aborts a pending background snapshot and relies on live updates afterward', async () => {
  const previous = deferred();
  const h = harness();
  const turns = [{ id: 'running-turn', status: 'inProgress', items: [] }];
  h.context.respond = async () => historySnapshot({ turns });
  await h.context.selectThread('history');
  h.context.respond = (path, options) => options?.body ? Promise.resolve({}) : previous.promise;
  const pending = h.runTimer(2500);
  const backgroundCall = h.calls.at(-1);
  await h.context.interrupt();
  assert.equal(backgroundCall.signal.aborted, true);
  assert.equal(h.calls.at(-1).path, '/api/threads/history/interrupt');
  previous.resolve(historySnapshot({ name: 'stale title' }));
  await pending;
  assert.equal(h.context.state.liveUpdates, true);
  assert.equal(h.context.state.thread.name, 'History');
  assert.equal(h.scheduled(2500).length, 0);
});

test('switching away during a background refresh keeps the new selection and rejects the old snapshot', async () => {
  const previous = deferred();
  const h = harness();
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  h.context.respond = () => previous.promise;
  const pending = h.runTimer(2500);
  const backgroundCall = h.calls.at(-1);
  h.context.selectProject('/projects/B');
  h.edit('new B draft');
  assert.equal(backgroundCall.signal.aborted, true);
  previous.resolve(historySnapshot({ name: 'stale title' }));
  await pending;
  assert.equal(h.context.state, null);
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'new B draft');
  assert.equal(h.scheduled(2500).length, 0);
});

test('turn paging continues at the next unread boundary after two pages and a background refresh', async () => {
  const h = harness();
  const turn = id => ({ id, status: 'completed', items: [] });
  let snapshots = 0;
  h.context.respond = async path => {
    const cursor = new URL(path, 'http://workbench.local').searchParams.get('cursor');
    if (cursor === 'turn-A') return historySnapshot({ turns: [turn('t2'), turn('t3')], nextCursor: 'turn-B' });
    if (cursor === 'turn-B') return historySnapshot({ turns: [turn('t0'), turn('t1')], nextCursor: null });
    return historySnapshot({ turns: (++snapshots === 1 ? ['t4', 't5'] : ['t4', 't5', 't6']).map(turn), nextCursor: snapshots === 1 ? 'turn-A' : 'poll-first-page' });
  };
  await h.context.selectThread('history');
  await h.context.loadEarlier();
  assert.equal(h.context.state.nextCursor, 'turn-B');
  await h.runTimer(2500);
  assert.equal(h.context.state.nextCursor, 'turn-B');
  await h.context.loadEarlier();
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'turn-B');
  assert.deepEqual(Array.from(h.context.state.order), ['t0', 't1', 't2', 't3', 't4', 't5', 't6']);
  assert.equal(h.context.state.nextCursor, null);
  await h.runTimer(2500);
  assert.equal(h.context.state.nextCursor, null);
  assert.deepEqual(Array.from(h.context.state.order), ['t0', 't1', 't2', 't3', 't4', 't5', 't6']);
});

test('item paging continues at the next unread boundary after two pages and a background refresh', async () => {
  const h = harness();
  const item = id => ({ id, type: 'agentMessage', text: id });
  let snapshots = 0;
  h.context.respond = async path => {
    if (path.includes('/items?')) {
      const cursor = new URL(path, 'http://workbench.local').searchParams.get('cursor');
      if (cursor === 'item-A') return { items: ['i2', 'i3'].map(item), nextCursor: 'item-B' };
      assert.equal(cursor, 'item-B');
      return { items: ['i0', 'i1'].map(item), nextCursor: null };
    }
    snapshots++;
    return historySnapshot({ turns: [{ id: 'wide', status: 'inProgress', itemsView: 'summary', itemsNextCursor: snapshots === 1 ? 'item-A' : 'poll-first-items', items: (snapshots === 1 ? ['i4', 'i5'] : ['i4', 'i5', 'i6']).map(item) }] });
  };
  await h.context.selectThread('history');
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 };
  h.context.turnNodes.set('wide', view);
  await h.context.loadEarlierItems('wide', view);
  const turn = h.context.state.turns.get('wide');
  assert.equal(turn.itemNextCursor, 'item-B');
  await h.runTimer(2500);
  assert.equal(turn.itemNextCursor, 'item-B');
  await h.context.loadEarlierItems('wide', view);
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'item-B');
  assert.deepEqual(Array.from(turn.order), ['i0', 'i1', 'i2', 'i3', 'i4', 'i5', 'i6']);
  assert.equal(turn.itemNextCursor, null);
  await h.runTimer(2500);
  assert.equal(turn.itemNextCursor, null);
  assert.deepEqual(Array.from(turn.order), ['i0', 'i1', 'i2', 'i3', 'i4', 'i5', 'i6']);
});

test('an initially empty history accepts the first nonempty snapshot boundary', async () => {
  const h = harness();
  const turn = id => ({ id, status: 'completed', items: [] });
  h.context.respond = async () => historySnapshot();
  await h.context.selectThread('history');
  const target = h.context.state;
  h.context.respond = async path => path.includes('cursor=')
    ? historySnapshot({ turns: [turn('earlier')], nextCursor: null })
    : historySnapshot({ turns: [turn('latest')], nextCursor: 'first-older-page' });
  await h.runTimer(2500);
  assert.equal(h.context.state, target);
  assert.equal(target.nextCursor, 'first-older-page');
  await h.context.loadEarlier();
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'first-older-page');
  assert.deepEqual(Array.from(target.order), ['earlier', 'latest']);
});

test('a disjoint latest turn page rebuilds the history window and resumes paging from its boundary', async () => {
  const h = harness();
  const turn = id => ({ id, status: 'completed', items: [{ id: `${id}-item`, type: 'agentMessage', text: id }] });
  h.context.respond = async path => path.includes('cursor=')
    ? historySnapshot({ turns: [turn('old-page')], nextCursor: 'old-boundary' })
    : historySnapshot({ turns: [turn('old-latest')], nextCursor: 'old-page' });
  await h.context.selectThread('history');
  await h.context.loadEarlier();
  const target = h.context.state;
  h.context.turnNodes.set('old-page', { itemStart: 3, itemLatest: false });
  h.context.requestNodes.set('old-request', {});
  h.$('conversation').append(new Element());
  h.$('requests').append(new Element());
  h.context.viewStart = 7;
  h.context.latestWindow = false;
  h.context.pinned = false;
  const latestIds = Array.from({ length: 20 }, (_, index) => `latest-${index}`);
  h.context.respond = async path => path.includes('cursor=')
    ? historySnapshot({ turns: [turn('new-earlier')], nextCursor: 'new-next' })
    : historySnapshot({ turns: latestIds.map(turn), nextCursor: 'new-boundary' });
  await h.runTimer(2500);
  assert.equal(h.context.state, target);
  assert.deepEqual(Array.from(target.order), latestIds);
  assert.equal(target.turns.has('old-page'), false);
  assert.equal(target.turns.has('old-latest'), false);
  assert.equal(target.nextCursor, 'new-boundary');
  assert.equal(h.context.turnNodes.size, 0);
  assert.equal(h.context.requestNodes.size, 0);
  assert.equal(h.$('conversation').children.length, 0);
  assert.equal(h.$('requests').children.length, 0);
  assert.equal(h.context.viewStart, 0);
  assert.equal(h.context.latestWindow, true);
  assert.equal(h.context.pinned, true);
  await h.context.loadEarlier();
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'new-boundary');
  assert.deepEqual(Array.from(target.order), ['new-earlier', ...latestIds]);
  assert.equal(target.nextCursor, 'new-next');
});

test('an initially empty turn accepts a later authoritative item boundary', async () => {
  const h = harness();
  const item = id => ({ id, type: 'agentMessage', text: id });
  h.context.respond = async () => historySnapshot({ turns: [{ id: 'wide', status: 'inProgress', items: [], itemsNextCursor: null }] });
  await h.context.selectThread('history');
  h.context.respond = async path => path.includes('/items?')
    ? { items: [item('earlier')], nextCursor: null }
    : historySnapshot({ turns: [{ id: 'wide', status: 'inProgress', items: [item('latest')], itemsNextCursor: 'new-items' }] });
  await h.runTimer(2500);
  const turn = h.context.state.turns.get('wide');
  assert.equal(turn.itemNextCursor, 'new-items');
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 };
  h.context.turnNodes.set('wide', view);
  await h.context.loadEarlierItems('wide', view);
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'new-items');
  assert.deepEqual(Array.from(turn.order), ['earlier', 'latest']);
});

test('a disjoint authoritative item page rebuilds only that turn and its item window', async () => {
  const h = harness();
  const item = id => ({ id, type: 'agentMessage', text: id });
  const snapshot = (ids, cursor) => historySnapshot({ turns: [
    { id: 'sibling', status: 'completed', items: [item('sibling-item')] },
    { id: 'wide', status: 'inProgress', itemsView: 'summary', items: ids.map(item), itemsNextCursor: cursor },
  ], nextCursor: 'thread-boundary' });
  h.context.respond = async path => path.includes('/items?')
    ? { items: [item('old-earlier')], nextCursor: 'old-item-boundary' }
    : snapshot(['old-latest'], 'old-items');
  await h.context.selectThread('history');
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 };
  const siblingView = { itemStart: 2, itemLatest: false, itemPageBusy: false, revision: 5 };
  h.context.turnNodes.set('wide', view);
  h.context.turnNodes.set('sibling', siblingView);
  await h.context.loadEarlierItems('wide', view);
  view.itemStart = 4;
  view.itemLatest = false;
  const target = h.context.state;
  const turn = target.turns.get('wide'), previousItems = turn.items;
  const sibling = target.turns.get('sibling'), siblingItems = sibling.items;
  h.context.viewStart = 1;
  h.context.latestWindow = false;
  h.context.pinned = false;
  const latestIds = Array.from({ length: 60 }, (_, index) => `latest-item-${index}`);
  h.context.respond = async path => path.includes('/items?')
    ? { items: [item('new-earlier')], nextCursor: 'new-next' }
    : snapshot(latestIds, 'new-item-boundary');
  await h.runTimer(2500);
  assert.equal(h.context.state, target);
  assert.equal(target.turns.get('wide'), turn);
  assert.notEqual(turn.items, previousItems);
  assert.deepEqual(Array.from(turn.order), latestIds);
  assert.equal(turn.itemNextCursor, 'new-item-boundary');
  assert.equal(view.itemStart, 0);
  assert.equal(view.itemLatest, true);
  assert.equal(view.revision, -1);
  assert.equal(target.turns.get('sibling'), sibling);
  assert.equal(sibling.items, siblingItems);
  assert.equal(h.context.turnNodes.get('sibling'), siblingView);
  assert.deepEqual(siblingView, { itemStart: 2, itemLatest: false, itemPageBusy: false, revision: 5 });
  assert.equal(target.nextCursor, 'thread-boundary');
  assert.equal(h.context.viewStart, 1);
  assert.equal(h.context.latestWindow, false);
  assert.equal(h.context.pinned, false);
  view.itemStart = 0;
  await h.context.loadEarlierItems('wide', view);
  assert.equal(new URL(h.calls.at(-1).path, 'http://workbench.local').searchParams.get('cursor'), 'new-item-boundary');
  assert.deepEqual(Array.from(turn.order), ['new-earlier', ...latestIds]);
  assert.equal(turn.itemNextCursor, 'new-next');
});

test('partial turn events, snapshots without item cursors, and prepended pages retain existing item history', () => {
  const state = createThreadState('history');
  const item = id => ({ id, type: 'agentMessage', text: id });
  mergeSnapshot(state, { turns: [{ id: 'wide', status: 'inProgress', items: [item('old')], itemsNextCursor: 'old-boundary' }] });
  const turn = state.turns.get('wide'), items = turn.items;
  for (const method of ['turn/started', 'turn/completed']) {
    applyEvent(state, { method, params: { threadId: 'history', turn: { id: 'wide', status: method === 'turn/completed' ? 'completed' : 'inProgress', items: [item(method)], itemsNextCursor: 'partial-boundary' } } });
  }
  mergeSnapshot(state, { turns: [{ id: 'wide', status: 'completed', items: [item('partial-snapshot')] }] });
  mergeSnapshot(state, { turns: [{ id: 'wide', status: 'completed', items: [item('older-page')], itemsNextCursor: 'prepend-boundary' }] }, { prepend: true });
  assert.equal(turn.items, items);
  assert.deepEqual(turn.order, ['old', 'turn/started', 'turn/completed', 'partial-snapshot']);
  assert.equal(turn.itemNextCursor, 'old-boundary');
});

test('turn paging cancels an in-flight background read and blocks another refresh until the page completes', async () => {
  const previous = deferred(), page = deferred();
  const h = harness();
  const turn = id => ({ id, status: 'completed', items: [] });
  h.context.respond = async () => historySnapshot({ turns: [turn('t4'), turn('t5')], nextCursor: 'turn-A' });
  await h.context.selectThread('history');
  h.context.respond = path => path.includes('cursor=') ? page.promise : previous.promise;
  const background = h.runTimer(2500);
  const backgroundCall = h.calls.at(-1);
  const foreground = h.context.loadEarlier();
  assert.equal(backgroundCall.signal.aborted, true);
  assert.equal(h.context.pageBusy, true);
  await h.context.readCurrent({ background: true });
  assert.equal(h.calls.length, 3);
  previous.resolve(historySnapshot({ turns: [turn('stale')], nextCursor: 'stale' }));
  await background;
  assert.equal(h.context.pageBusy, true);
  assert.equal(h.scheduled(2500).length, 0);
  page.resolve(historySnapshot({ turns: [turn('t2'), turn('t3')], nextCursor: 'turn-B' }));
  await foreground;
  assert.deepEqual(Array.from(h.context.state.order), ['t2', 't3', 't4', 't5']);
  assert.equal(h.context.state.nextCursor, 'turn-B');
  assert.equal(h.scheduled(2500).length, 1);
});

test('item paging cancels an in-flight background read and blocks another refresh until the page completes', async () => {
  const previous = deferred(), page = deferred();
  const h = harness();
  const item = id => ({ id, type: 'agentMessage', text: id });
  h.context.respond = async () => historySnapshot({ turns: [{ id: 'wide', status: 'inProgress', itemsView: 'summary', itemsNextCursor: 'item-A', items: ['i4', 'i5'].map(item) }] });
  await h.context.selectThread('history');
  const view = { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 };
  h.context.turnNodes.set('wide', view);
  h.context.respond = path => path.includes('/items?') ? page.promise : previous.promise;
  const background = h.runTimer(2500);
  const backgroundCall = h.calls.at(-1);
  const foreground = h.context.loadEarlierItems('wide', view);
  assert.equal(backgroundCall.signal.aborted, true);
  assert.equal(view.itemPageBusy, true);
  await h.context.readCurrent({ background: true });
  assert.equal(h.calls.length, 3);
  previous.resolve(historySnapshot({ turns: [{ id: 'wide', status: 'inProgress', itemsNextCursor: 'stale', items: [item('stale')] }] }));
  await background;
  assert.equal(view.itemPageBusy, true);
  assert.equal(h.scheduled(2500).length, 0);
  page.resolve({ items: ['i2', 'i3'].map(item), nextCursor: 'item-B' });
  await foreground;
  const turn = h.context.state.turns.get('wide');
  assert.deepEqual(Array.from(turn.order), ['i2', 'i3', 'i4', 'i5']);
  assert.equal(turn.itemNextCursor, 'item-B');
  assert.equal(h.scheduled(2500).length, 1);
});

const navigationTurn = number => ({ id: `t${number}`, status: 'completed', itemsView: 'summary',
  itemsNextCursor: null, items: [{ id: `u${number}`, type: 'userMessage', content: [{ type: 'text', text: `request ${number}` }] }] });
const navigationWindow = (first = 4, last = 12, target = 8) => ({
  turns: Array.from({ length: last - first + 1 }, (_, offset) => navigationTurn(first + offset)),
  olderCursor: 'older-4', newerCursor: 'newer-12', target: { turnId: `t${target}`, itemId: `u${target}` }, eventCursor: 10,
});

function navigationHarness() {
  const h = harness();
  const c = h.context;
  c.state = createThreadState('history');
  c.selectedId = 'history';
  mergeSnapshot(c.state, historySnapshot({ turns: [navigationTurn(90), navigationTurn(91)], nextCursor: 'live-older' }));
  // These tests exercise async window ownership and item placement. Actual DOM
  // geometry and the 24/60 mounting limits are checked in the real browser.
  c.render = () => {
    const current = c.conversationState();
    for (const id of current?.order || []) if (!c.turnNodes.has(id)) c.turnNodes.set(id,
      { itemStart: 0, itemLatest: true, itemPageBusy: false, revision: 0 });
  };
  return h;
}

test('a distant message opens a separate continuous history window and leaves the live tail intact', async () => {
  const h = navigationHarness();
  h.context.respond = () => navigationWindow();
  assert.equal(await h.context.revealMessage({ turnId: 't8', itemId: 'u8', pageBackwardsCursor: 'index-page', descendingOffset: 42 }), true);
  assert.deepEqual(Array.from(h.context.state.order), ['t90', 't91']);
  assert.equal(h.context.state.nextCursor, 'live-older');
  assert.deepEqual(Array.from(h.context.historyView.order), Array.from({ length: 9 }, (_, offset) => `t${offset + 4}`));
  assert.equal(h.context.historyView.nextCursor, 'older-4');
  assert.equal(h.context.historyView.newerCursor, 'newer-12');
  assert.equal(h.context.latestWindow, false);
  const query = new URL(h.calls[0].path, 'http://workbench.local').searchParams;
  assert.equal(query.get('pageBackwardsCursor'), 'index-page');
  assert.equal(query.get('descendingOffset'), '42');
  assert.equal(query.get('itemId'), 'u8');
  assert.equal(h.context.turnNodes.get('t8').itemLatest, false);
});

test('a newer local navigation cancels a slow remote reveal before its response can move the view', async () => {
  const h = navigationHarness(), pending = deferred();
  h.context.respond = () => pending.promise;
  const old = h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const oldCall = h.calls[0];
  assert.equal(await h.context.revealMessage({ turnId: 't91', itemId: 'u91' }), true);
  assert.equal(oldCall.signal.aborted, true);
  pending.resolve(navigationWindow());
  assert.equal(await old, false);
  assert.equal(h.context.historyView, null);
  assert.equal(h.context.turnNodes.get('t91').itemLatest, false);
  assert.equal(h.calls.length, 1);
});

test('changing project while revealing history preserves the newly selected draft', async () => {
  const h = navigationHarness(), pending = deferred();
  h.context.respond = () => pending.promise;
  const old = h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  h.context.selectProject('/projects/B');
  h.edit('B draft');
  pending.resolve(navigationWindow());
  assert.equal(await old, false);
  assert.equal(h.context.historyView, null);
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'B draft');
});

test('history pages extend the correct window in both directions with independent boundaries', async () => {
  const h = navigationHarness();
  h.context.respond = path => {
    const query = new URL(path, 'http://workbench.local').searchParams;
    if (!query.has('direction')) return navigationWindow();
    if (query.get('direction') === 'desc') {
      assert.equal(query.get('cursor'), 'older-4');
      return { turns: [0, 1, 2, 3].map(navigationTurn), direction: 'desc', nextCursor: null };
    }
    assert.equal(query.get('cursor'), 'newer-12');
    return { turns: [13, 14, 15, 16].map(navigationTurn), direction: 'asc', nextCursor: 'newer-16' };
  };
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  await h.context.loadEarlier();
  assert.equal(h.context.historyView.nextCursor, null);
  assert.equal(h.context.historyView.newerCursor, 'newer-12');
  await h.context.loadHistoryPage('asc');
  assert.deepEqual(Array.from(h.context.historyView.order), Array.from({ length: 17 }, (_, offset) => `t${offset}`));
  assert.equal(h.context.historyView.nextCursor, null);
  assert.equal(h.context.historyView.newerCursor, 'newer-16');
  assert.deepEqual(Array.from(h.context.state.order), ['t90', 't91']);
  assert.equal(h.context.state.nextCursor, 'live-older');
});

test('returning to latest cancels history pagination and ignores a late page', async () => {
  const h = navigationHarness(), pending = deferred();
  h.context.respond = () => navigationWindow();
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const oldView = h.context.historyView;
  h.context.respond = () => pending.promise;
  const page = h.context.loadHistoryPage('desc');
  h.context.showLatest();
  pending.resolve({ turns: [navigationTurn(3)], nextCursor: 'late' });
  await page;
  assert.equal(h.context.historyView, null);
  assert.equal(h.context.latestWindow, true);
  assert.equal(h.context.pinned, true);
  assert.equal(h.context.pageBusy, false);
  assert.equal(oldView.turns.has('t3'), false);
  assert.deepEqual(Array.from(h.context.state.order), ['t90', 't91']);
});

test('connection-generation changes reject an in-flight history reveal', async () => {
  const h = navigationHarness(), pending = deferred();
  let generation = 1;
  h.context.notifications = { generation: () => generation };
  h.context.respond = () => pending.promise;
  const reveal = h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  generation = 2;
  pending.resolve(navigationWindow());
  assert.equal(await reveal, false);
  assert.equal(h.context.historyView, null);
});

test('new live turns do not get appended across the history window gap', async () => {
  const h = navigationHarness();
  h.context.respond = () => navigationWindow();
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  h.context.applyEvent = applyEvent;
  h.context.connectEvents();
  h.event('turn/started', { threadId: 'history', turn: { ...navigationTurn(92), status: 'inProgress' } });
  assert.deepEqual(Array.from(h.context.state.order), ['t90', 't91', 't92']);
  assert.deepEqual(Array.from(h.context.historyView.order), Array.from({ length: 9 }, (_, offset) => `t${offset + 4}`));
});

test('a disjoint live refresh retains the currently displayed history and its item window', async () => {
  const h = navigationHarness();
  h.context.respond = () => navigationWindow();
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const history = h.context.historyView;
  const itemWindow = h.context.turnNodes.get('t8');
  h.context.respond = () => historySnapshot({ turns: [navigationTurn(120)], nextCursor: 'new-live-boundary' });
  await h.context.readCurrent();
  assert.deepEqual(Array.from(h.context.state.order), ['t120']);
  assert.equal(h.context.historyView, history);
  assert.equal(h.context.turnNodes.get('t8'), itemWindow);
  assert.equal(itemWindow.itemLatest, false);
  assert.equal(h.context.latestWindow, false);
  assert.equal(h.context.historyView.nextCursor, 'older-4');
});

test('a disjoint item tail in the same turn preserves the historical range and offers all known navigation targets', async () => {
  const h = navigationHarness();
  const window = navigationWindow();
  const wide = window.turns.find(turn => turn.id === 't8');
  wide.itemsNextCursor = 'historical-items';
  wide.items.push(...Array.from({ length: 150 }, (_, index) => ({ id: `old-${index}`, type: 'agentMessage', text: `Old activity ${index}` })));
  h.context.respond = () => window;
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const historical = h.context.historyView.turns.get('t8');
  const items = historical.items;
  const itemWindow = h.context.turnNodes.get('t8');
  h.context.respond = () => historySnapshot({ turns: [{ id: 't8', status: 'inProgress', itemsView: 'summary',
    itemsNextCursor: 'live-items', items: [
      { id: 'new-user', type: 'userMessage', content: [{ type: 'text', text: 'A later steer' }] },
      ...Array.from({ length: 4 }, (_, index) => ({ id: `new-${index}`, type: 'agentMessage', text: 'New activity' })),
    ] }], nextCursor: 'live-older' });
  await h.context.readCurrent();
  assert.equal(historical.items, items);
  assert.equal(historical.items.size, 151);
  assert.equal(historical.items.has('u8'), true);
  assert.equal(historical.items.has('new-user'), false);
  assert.equal(historical.itemNextCursor, 'historical-items');
  assert.equal(historical.itemTailGap, true);
  assert.equal(historical.status, 'inProgress');
  assert.equal(h.context.turnNodes.get('t8'), itemWindow);
  assert.equal(itemWindow.itemStart, 0);
  assert.equal(itemWindow.itemLatest, false);
  assert.equal(h.context.state.turns.get('t8').items.size, 5);
  const projection = h.context.navigationTurns().get('t8');
  assert.equal(projection.items.has('u8'), true);
  assert.equal(projection.items.has('new-user'), true);
  assert.deepEqual(Array.from(projection.order).slice(-5), ['new-user', 'new-0', 'new-1', 'new-2', 'new-3']);
  assert.equal(historical.items, items, 'navigation projection leaves the continuous transcript unchanged');
  h.context.applyEvent = applyEvent;
  h.context.connectEvents();
  h.event('item/started', { threadId: 'history', turnId: 't8', item: { id: 'new-stream', type: 'agentMessage', text: '' } });
  assert.equal(historical.items.has('new-stream'), false);
  assert.equal(h.context.state.turns.get('t8').items.has('new-stream'), true);
});

test('reconnecting a running historical turn holds its range while live events continue in the latest view', async () => {
  const h = navigationHarness();
  const window = navigationWindow();
  window.turns.find(turn => turn.id === 't8').status = 'inProgress';
  h.context.respond = () => window;
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const historical = h.context.historyView.turns.get('t8');
  h.context.applyEvent = applyEvent;
  h.context.connectEvents();
  h.context.events.onopen();
  assert.equal(historical.itemTailGap, true);
  h.event('item/started', { threadId: 'history', turnId: 't8', item: { id: 'after-reconnect', type: 'userMessage', content: [{ type: 'text', text: 'New input' }] } });
  assert.deepEqual(Array.from(historical.order), ['u8']);
  assert.equal(h.context.state.turns.get('t8').items.has('after-reconnect'), true);
  assert.equal(h.context.navigationTurns().get('t8').items.has('after-reconnect'), true);
  h.context.showLatest();
  assert.equal(h.context.historyView, null);
  assert.equal(h.context.conversationState().turns.get('t8').items.has('after-reconnect'), true);
});

for (const operation of ['older page', 'live refresh']) test(`${operation} does not replay deltas already received by an untouched historical turn`, async () => {
  const h = navigationHarness();
  const window = navigationWindow();
  window.turns.find(turn => turn.id === 't8').status = 'inProgress';
  h.context.respond = () => window;
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  h.context.applyEvent = applyEvent;
  h.context.connectEvents();
  const emit = (method, params, seq) => h.context.events.onmessage({ data: JSON.stringify({ method,
    params: { threadId: 'history', turnId: 't8', ...params }, seq }) });
  emit('item/started', { item: { id: 'streaming', type: 'agentMessage', text: '' } }, 19);
  emit('item/agentMessage/delta', { itemId: 'streaming', delta: 'BEFORE ' }, 20);
  const historical = h.context.historyView.turns.get('t8').items.get('streaming');
  const pending = deferred();
  h.context.respond = () => pending.promise;
  const read = operation === 'older page' ? h.context.loadHistoryPage('desc') : h.context.readCurrent();
  emit('item/agentMessage/delta', { itemId: 'streaming', delta: 'DURING' }, 21);
  assert.equal(itemText(historical), 'BEFORE DURING');
  pending.resolve(operation === 'older page' ? { turns: [navigationTurn(3)], nextCursor: null, eventCursor: 20 }
    : { ...historySnapshot({ turns: [navigationTurn(90), navigationTurn(91)] }), eventCursor: 20 });
  await read;
  assert.equal(itemText(historical), 'BEFORE DURING');
  assert.equal(itemText(h.context.state.turns.get('t8').items.get('streaming')), 'BEFORE DURING');
});

test('the bottom of an older history window cannot acknowledge the latest unread turn', async () => {
  const h = navigationHarness();
  h.context.respond = () => navigationWindow();
  await h.context.revealMessage({ turnId: 't8', itemId: 'u8', turnCursor: 'anchor-8' });
  const receipts = [];
  h.context.readProof = { success: true, viewToken: 1 };
  h.context.readStateController = { rendered: receipt => receipts.push(receipt) };
  const scroll = h.$('conversation-scroll');
  scroll.scrollHeight = 1000; scroll.clientHeight = 100; scroll.scrollTop = 900;
  scroll.listeners.get('scroll')();
  assert.equal(h.context.latestWindow, false);
  assert.equal(h.$('jump-bottom').hidden, false);
  assert.equal(receipts.at(-1).atLatest, false);
});
