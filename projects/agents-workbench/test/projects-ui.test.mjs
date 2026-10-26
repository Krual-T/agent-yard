import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createThreadState, activeTurn, groupThreads } from '../public/state.mjs';
import { createSubmissions } from '../public/submissions.mjs';
import { createComposerHistory } from '../public/composer-history.mjs';

const source = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `application function boundaries: ${start}`);
  return source.slice(first, last);
}
// Execute the actual asynchronous UI functions with controlled HTTP promises.
// This verifies selection and draft races without claiming browser rendering.
const uiCode = [
  block('function managementViewOpen()', 'function syncReadStateContext()'),
  block('function draftId(', 'function baseName('),
  block('function conversationState()', 'function scrollBottom()'),
  block('async function refreshProjects()', 'function threadScopes()'),
  block('async function selectThread(', 'async function readCurrent('),
  block('async function createThread(', 'async function interrupt('),
  block('function connectEvents()', 'function resizePrompt()'),
].join('\n');

function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.value = '';
    this.textContent = '';
    this.checked = false;
    this.open = false;
    this.disabled = false;
    this.listeners = new Map();
  }
  append(...children) { this.children.push(...children.flatMap(child => child.tag === 'fragment' ? child.children : [child])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  removeAttribute() {}
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  focus() {}
  close() { this.open = false; }
  showModal() { this.open = true; }
}

function harness({ project = '/projects/A', existing = null, stored = {}, history } = {}) {
  const elements = new Map();
  const storage = new Map(Object.entries(stored));
  const calls = [];
  const notices = [];
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  $('file-reference-picker').hidden = true;
  $('skill-mention-picker').hidden = true;
  const context = {
    defaultCwd: '/home/tester', newSession: null, sessionController: null, state: existing ? createThreadState(existing) : null, navigation: null, fileBrowser: null, sessionActions: null, attachments: null, pastedTexts: null, fileReferences: null, selectedTexts: null, commandMenu: null, terminalPanel: null, notifications: null, agentPreview: null,
    selectedId: existing, selectedProject: project, selectionVersion: 0,
    readStateController: null, readViewToken: null, readProof: null, skillsPage: null, skillMentions: null, pluginsPage: null,
    status: { connected: true }, streamConnected: true, busy: false, loading: false, composing: false, modelPicker: null, permissionPicker: null,
    latestWindow: true, pinned: true, viewStart: 0, loadController: null, bufferedEvents: [],
    historyView: null, historyController: null, historyVersion: 0, historyEvents: [], messageNavigation: null, submissions: null, queueEditor: null, messageEditor: null, goalControl: null, pageBusy: false,
    historyDirection: null, historyErrors: { desc: '', asc: '' }, historyAutoFrame: null, historyAutoBlocked: false, historyScrollTop: 0,
    interruptions: new Map(), stopConfirmation: null, stopConfirmationTimer: null,
    projects: [{ path: '/projects/A', name: 'A' }, { path: '/projects/B', name: 'B' }], projectsVersion: 0,
    threads: [{ id: 'A1', cwd: '/projects/A' }, { id: 'B1', cwd: '/projects/B' }, { id: 'old', cwd: '/old/path' }],
    drafts: new Map(), turnNodes: new Map(), requestNodes: new Map(),
    requestsView: { clear() { context.requestNodes.clear(); $('requests').replaceChildren(); } },
    directoryPath: '', directoryParent: null, directoryController: null, directoryLoading: false, addingProject: false,
    $, storageGet: key => storage.get(key) ?? null,
    storageSet: (key, value) => { value ? storage.set(key, value) : storage.delete(key); },
    createThreadState, activeTurn,
    loadSessionConfig() {}, sessionReady: () => true, sessionOverrides: () => ({ model: 'model' }),
    updateControls() {}, updateStatus() {}, refreshThreads: async () => {}, ensureThreadLists() {}, stopHistoryRefresh() {}, renderThreads() {}, menu() {}, resizePrompt() {}, render() {},
    scheduleRender() {}, queueListRefresh() {}, showNotice: message => notices.push(message), applyEvent() {},
    crypto: { randomUUID: () => 'client-message-id' }, encodeURIComponent, URLSearchParams, AbortController,
    document: { createDocumentFragment: () => new Element('fragment') },
    window: { addEventListener() {} },
    EventSource: class { constructor() { context.events = this; } close() {} },
    node: (tag, className, text) => { const element = new Element(tag); element.className = className; element.textContent = text; return element; },
    readCurrent: async () => { if (history) await history(context.selectedId); },
    api: async (path, options) => { calls.push({ path, ...options }); return context.respond(path, options); },
    respond: async path => { throw new Error(`Unexpected request: ${path}`); },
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
  const send = () => vm.runInContext('send({ preventDefault() {} })', context);
  return { context, $, storage, calls, notices, edit, send };
}

test('project groups use registered directories, retain their names, and keep old conversations', () => {
  const threads = [
    { id: 'home', cwd: '/home/tester' }, { id: 'a', cwd: '/projects/A' },
    { id: 'child', cwd: '/projects/A/nested' }, { id: 'old', cwd: '/old' },
  ];
  const projects = [{ path: '/home/tester', name: 'tester' }, { path: '/projects/A', name: 'A' }, { path: '/projects/A', name: 'duplicate' }];
  const groups = groupThreads(threads, projects);
  assert.deepEqual(groups.map(group => group.path), ['/home/tester', '/projects/A', null]);
  assert.equal(groups[0].name, 'tester', 'an explicitly added default cwd remains a normal named project');
  assert.deepEqual(groups.map(group => group.threads.map(thread => thread.id)), [['home'], ['a'], ['child', 'old']]);
  const moved = groupThreads(threads, [...projects, { path: '/old', name: 'old' }]);
  assert.deepEqual(moved.find(group => group.path === '/old').threads.map(thread => thread.id), ['old']);
  const withoutHome = groupThreads(threads, projects.filter(project => project.path !== '/home/tester'));
  assert.deepEqual(withoutHome.map(group => group.path), ['/projects/A', null]);
  assert.deepEqual(withoutHome.at(-1).threads.map(thread => thread.id), ['home', 'child', 'old']);
});

test('project drafts and existing conversation drafts remain independent across switches', async () => {
  const h = harness();
  h.edit('A project draft');
  h.context.selectProject('/projects/B');
  h.edit('B project draft');
  h.context.selectProject('/projects/A');
  assert.equal(h.$('prompt').value, 'A project draft');
  await h.context.selectThread('A1');
  h.edit('A1 conversation draft');
  h.context.selectProject('/projects/A');
  assert.equal(h.$('prompt').value, 'A project draft');
  await h.context.selectThread('A1');
  assert.equal(h.$('prompt').value, 'A1 conversation draft');
  h.context.selectProject('/projects/B');
  assert.equal(h.$('prompt').value, 'B project draft');
});

test('saved project selection restores its draft and invalid selections return to the default directory', async () => {
  const h = harness({ project: '', stored: {
    'agents:selection': JSON.stringify({ type: 'project', path: '/projects/A' }),
    'agents:draft:project:/projects/A': 'saved A draft',
    'agents:draft:project:/home/tester': 'home draft',
  } });
  await h.context.restoreSelection();
  assert.equal(h.$('prompt').value, 'saved A draft');
  assert.equal(h.context.selectedProject, '/projects/A');
  const invalid = harness({ project: '', stored: {
    'agents:selection': JSON.stringify({ type: 'project', path: '/removed' }),
    'agents:draft:project:/home/tester': 'saved home draft',
  } });
  await invalid.context.restoreSelection();
  assert.equal(invalid.context.selectedProject, '/home/tester');
  assert.equal(invalid.$('prompt').value, 'saved home draft');
});

test('legacy thread selection restores history, its project, and its existing draft key', async () => {
  const h = harness({ project: '', stored: { 'agents:selected': 'A1', 'agents:draft:A1': 'saved conversation draft' } });
  await h.context.restoreSelection();
  assert.equal(h.context.selectedId, 'A1');
  assert.equal(h.context.selectedProject, '/projects/A');
  assert.equal(h.$('prompt').value, 'saved conversation draft');
  await h.context.selectThread('old');
  assert.equal(h.context.selectedId, 'old');
  assert.equal(h.context.selectedProject, '/home/tester');
});

test('first send keeps edits during creation and history restore without changing the default directory', async () => {
  const creation = deferred(), history = deferred(), receipt = deferred();
  const h = harness({ history: id => id === 'created-A' ? history.promise : Promise.resolve() });
  h.context.respond = path => path === '/api/threads' ? creation.promise : receipt.promise;
  h.edit('original A message');
  const pending = h.send();
  h.edit('follow-up during creation');
  creation.resolve({ thread: { id: 'created-A', cwd: '/projects/A' } });
  await tick();
  assert.equal(h.$('prompt').value, 'follow-up during creation');
  h.edit('follow-up during history restore');
  history.resolve();
  await tick();
  receipt.resolve({ turn: { id: 'turn', status: 'inProgress' } });
  await pending;
  assert.equal(h.calls[0].body.cwd, '/projects/A');
  assert.equal(h.calls.at(-1).path, '/api/threads/created-A/turns');
  assert.equal(h.calls.at(-1).body.text, 'original A message');
  assert.equal(h.$('prompt').value, 'follow-up during history restore');
  assert.equal(h.context.defaultCwd, '/home/tester');
});

test('switching two empty projects during first send keeps B selected and sends only to A', async () => {
  const creation = deferred(), receipt = deferred();
  const h = harness();
  h.context.respond = path => path === '/api/threads' ? creation.promise : receipt.promise;
  h.edit('original A message');
  const pending = h.send();
  h.edit('A follow-up');
  h.context.selectProject('/projects/B');
  h.edit('B draft');
  creation.resolve({ thread: { id: 'created-A', cwd: '/projects/A' } });
  await tick();
  receipt.resolve({ turn: { id: 'turn', status: 'inProgress' } });
  await pending;
  assert.equal(h.context.state, null);
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'B draft');
  assert.equal(h.calls[0].body.cwd, '/projects/A');
  assert.equal(h.calls.at(-1).path, '/api/threads/created-A/turns');
  assert.equal(h.context.drafts.get('created-A'), 'A follow-up');
  assert.equal(h.context.drafts.get('project:/projects/A'), 'A follow-up');
});

test('a first-send receipt clears its unchanged source project draft after switching projects', async () => {
  const creation = deferred(), receipt = deferred();
  const h = harness();
  h.context.respond = path => path === '/api/threads' ? creation.promise : receipt.promise;
  h.edit('original A message');
  const pending = h.send();
  h.context.selectProject('/projects/B');
  h.edit('B draft');
  creation.resolve({ thread: { id: 'created-A', cwd: '/projects/A' } });
  await tick();
  receipt.resolve({ turn: { id: 'turn', status: 'inProgress' } });
  await pending;
  assert.equal(h.context.drafts.get('project:/projects/A'), '');
  assert.equal(h.storage.get('agents:draft:project:/projects/A'), undefined);
  assert.equal(h.$('prompt').value, 'B draft');
  h.context.selectProject('/projects/A');
  assert.equal(h.$('prompt').value, '');
  h.context.selectProject('/projects/B');
  assert.equal(h.$('prompt').value, 'B draft');
});

test('switching away and back while creation is pending preserves the new project draft', async () => {
  const creation = deferred();
  const h = harness();
  h.context.respond = path => path === '/api/threads' ? creation.promise : Promise.resolve({ turn: { id: 'turn', status: 'inProgress' } });
  h.edit('original A message');
  const pending = h.send();
  h.context.selectProject('/projects/B');
  h.context.selectProject('/projects/A');
  h.edit('new A draft after returning');
  creation.resolve({ thread: { id: 'created-A', cwd: '/projects/A' } });
  await pending;
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.selectedProject, '/projects/A');
  assert.equal(h.$('prompt').value, 'new A draft after returning');
  assert.equal(h.context.drafts.get('project:/projects/A'), 'new A draft after returning');
});

test('switching to B during A history restore cannot redirect the first message', async () => {
  const history = deferred();
  const h = harness({ history: id => id === 'created-A' ? history.promise : Promise.resolve() });
  h.context.respond = path => Promise.resolve(path === '/api/threads' ? { thread: { id: 'created-A', cwd: '/projects/A' } } : { turn: { id: 'turn', status: 'inProgress' } });
  h.edit('original A message');
  const pending = h.send();
  await tick();
  h.edit('A follow-up during restore');
  h.context.selectProject('/projects/B');
  h.edit('B draft during A restore');
  history.resolve();
  await pending;
  assert.equal(h.calls.at(-1).path, '/api/threads/created-A/turns');
  assert.equal(h.$('prompt').value, 'B draft during A restore');
  assert.equal(h.context.drafts.get('created-A'), 'A follow-up during restore');
});

test('an existing conversation receipt only clears its own accepted draft after switching project', async () => {
  const receipt = deferred();
  const h = harness({ existing: 'A1' });
  h.context.respond = () => receipt.promise;
  h.edit('original A1 message');
  const pending = h.send();
  h.context.selectProject('/projects/B');
  h.edit('B project draft');
  receipt.resolve({ turn: { id: 'turn', status: 'inProgress' } });
  await pending;
  assert.equal(h.calls.at(-1).path, '/api/threads/A1/turns');
  assert.equal(h.context.drafts.get('A1'), '');
  assert.equal(h.$('prompt').value, 'B project draft');
});

test('directory browsing supports hidden directories and rejects stale responses', async () => {
  const first = deferred();
  const h = harness();
  h.$('directory-dialog').open = true;
  h.$('directory-hidden').checked = true;
  h.context.respond = path => path.includes('path=%2Fhome') ? first.promise : Promise.resolve({ path: '/projects', parent: '/', entries: [{ name: 'A', path: '/projects/A' }] });
  const stale = h.context.browseDirectory('/home/tester');
  await h.context.browseDirectory('/projects');
  first.resolve({ path: '/home/tester', parent: '/home', entries: [] });
  await stale;
  assert.equal(h.context.directoryPath, '/projects');
  assert.equal(h.$('directory-path').value, '/projects');
  assert.equal(h.$('directory-list').children.length, 1);
  assert.ok(h.calls.every(call => call.path.includes('showHidden=1')));
  assert.equal(h.$('directory-up').disabled, false);
});

test('directory errors retain the entered path and the previous list', async () => {
  const h = harness();
  h.$('directory-dialog').open = true;
  const previous = new Element('button');
  h.$('directory-list').append(previous);
  h.context.respond = async () => { throw new Error('目录不存在'); };
  await h.context.browseDirectory('/missing');
  assert.equal(h.$('directory-path').value, '/missing');
  assert.equal(h.$('directory-list').children[0], previous);
  assert.match(h.$('directory-error').textContent, /目录不存在/);
});

test('projects can be added offline and canonical repeated results do not duplicate the sidebar state', async () => {
  const h = harness();
  h.context.status.connected = false;
  h.$('directory-dialog').open = true;
  h.$('directory-path').value = '/symlink/repo';
  h.context.respond = async () => ({ project: { path: '/real/repo', name: 'repo' } });
  h.edit('old A draft');
  await h.context.addProject();
  assert.equal(h.context.selectedProject, '/real/repo');
  assert.equal(h.context.selectedId, null);
  assert.equal(h.context.drafts.get('project:/projects/A'), 'old A draft');
  assert.equal(h.calls[0].path, '/api/projects');
  assert.equal(h.calls[0].body.path, '/symlink/repo');
  h.$('directory-dialog').open = true;
  await h.context.addProject();
  assert.equal(h.context.projects.filter(project => project.path === '/real/repo').length, 1);
});

test('failed project adds preserve the picker, while late success cannot change a later selection', async () => {
  const h = harness();
  h.$('directory-dialog').open = true;
  h.$('directory-path').value = '/new/project';
  h.context.respond = async () => { throw new Error('保存失败'); };
  await h.context.addProject();
  assert.equal(h.$('directory-dialog').open, true);
  assert.equal(h.$('directory-path').value, '/new/project');
  assert.match(h.$('directory-error').textContent, /保存失败/);
  const saving = deferred();
  h.context.respond = () => saving.promise;
  const pending = h.context.addProject();
  h.$('directory-dialog').close();
  h.context.selectProject('/projects/B');
  h.edit('B later draft');
  saving.resolve({ project: { path: '/new/project', name: 'project' } });
  await pending;
  assert.equal(h.context.selectedProject, '/projects/B');
  assert.equal(h.$('prompt').value, 'B later draft');
  assert.ok(h.context.projects.some(project => project.path === '/new/project'));
});

test('only the latest project-list refresh can replace the sidebar projects', async () => {
  const first = deferred(), second = deferred();
  const h = harness();
  h.context.respond = () => h.calls.length === 1 ? first.promise : second.promise;
  const oldRefresh = h.context.refreshProjects();
  const latestRefresh = h.context.refreshProjects();
  second.resolve({ projects: [{ path: '/latest', name: 'latest' }] });
  await latestRefresh;
  first.resolve({ projects: [{ path: '/old', name: 'old' }] });
  await oldRefresh;
  assert.deepEqual(h.context.projects.map(project => project.path), ['/latest']);
});

test('a project-list event invalidates an older pending project refresh', async () => {
  const previous = deferred();
  const h = harness();
  h.context.respond = () => previous.promise;
  const pending = h.context.refreshProjects();
  h.context.connectEvents();
  h.context.events.onmessage({ data: JSON.stringify({ method: 'workbench/projects', params: { projects: [{ path: '/event', name: 'event' }] } }) });
  previous.resolve({ projects: [{ path: '/old', name: 'old' }] });
  await pending;
  assert.deepEqual(Array.from(h.context.projects, project => project.path), ['/event']);
});

test('a successful project add invalidates an older pending project refresh', async () => {
  const previous = deferred();
  const h = harness();
  h.$('directory-dialog').open = true;
  h.$('directory-path').value = '/new/project';
  h.context.respond = (path, options) => options?.body ? Promise.resolve({ project: { path: '/new/project', name: 'project' } }) : previous.promise;
  const pending = h.context.refreshProjects();
  await h.context.addProject();
  previous.resolve({ projects: [{ path: '/old', name: 'old' }] });
  await pending;
  assert.ok(h.context.projects.some(project => project.path === '/new/project'));
  assert.ok(!h.context.projects.some(project => project.path === '/old'));
  assert.equal(h.context.selectedProject, '/new/project');
});
