import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { groupThreads, mergeReadStateMetadata } from '../public/state.mjs';

const source = await readFile(new URL('../public/navigation.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start), last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, start);
  return source.slice(first, last);
}
const code = [
  block('  function renderProjectGroup(', '  async function copyLink('),
  block('  async function toggleProjectPin(', '  function openArchive('),
  block('  async function refreshSidebar(', '  function renderSearch('),
  `function handleEvent(message) {${block("      if (message.method === 'workbench/thread-updated')", '      return false;\n    },')}return false;}`,
].join('\n');

class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.attributes = new Map(); this.listeners = new Map();
    this.dataset = {}; this.style = {}; this.scrollTop = 0; this.offsetWidth = 180; this.offsetHeight = 40;
  }
  append(...children) { this.children.push(...children.flatMap(child => child.tag === 'fragment' ? child.children : [child])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  matches() { return this.open === true; }
  showPopover() { this.open = true; }
  hidePopover() { this.open = false; }
  querySelector(tag) { return this.find(child => child.tag === tag); }
  find(predicate) { return this.children.find(predicate) || this.children.map(child => child.find(predicate)).find(Boolean); }
  all(predicate) { return this.children.flatMap(child => [...(predicate(child) ? [child] : []), ...child.all(predicate)]); }
  getBoundingClientRect() { return { top: 72, right: 240, bottom: 100 }; }
  closest() { return null; }
  focus() {}
}

function harness() {
  const elements = new Map(), calls = [], notices = [], selections = [];
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  const node = (tag, className, textContent) => Object.assign(new Element(tag), { className, textContent });
  const current = {
    defaultCwd: '/home/tester', selectedProject: '/B', selectedId: null, projects: [{ path: '/A', name: 'A' }, { path: '/B', name: 'B' }],
    threads: [{ id: 'home', cwd: '/home/tester' }, { id: 'a', cwd: '/A' }, { id: 'b', cwd: '/B' }], threadLists: new Map(),
  };
  const c = {
    $, context: () => current, node, icon: name => node('span', `icon-${name}`), groupThreads, mergeReadStateMetadata,
    row: thread => Object.assign(node('div', 'thread-row'), { threadId: thread.id }), sorted: values => values,
    document: { body: new Element('body'), createDocumentFragment: () => new Element('fragment') },
    preferences: {}, activitySnapshot: null, pinnedThreads: [], pinnedProjects: [], projectPinBusy: new Set(), pinHistory: { pending: () => false },
    sidebarVersion: 0, sidebarUpdates: null, menuAnchor: null, innerWidth: 390, innerHeight: 844,
    renderActivityHeader() {}, closeActivityOptions() {}, savePreferences() {}, selectProject: path => selections.push(path),
    showNotice: message => notices.push(message),
    api: async (path, options) => { calls.push({ path, ...options }); return c.respond(path, options); },
    respond: async () => { throw new Error('Unexpected request'); },
  };
  vm.createContext(c); vm.runInContext(code, c);
  return { c, current, $, calls, notices, selections };
}

test('answer overflow uses the existing menu and passes its exact turn to the fork flow', () => {
  const h = harness(), forks = [], anchor = new Element('button'); anchor.className = 'message-more';
  const thread = { id: 'chat', cwd: '/A' };
  h.c.forkThread = (...args) => forks.push(args);
  h.c.openTurnMenu(thread, 'chosen-turn', anchor);
  const menu = h.$('conversation-menu'), fork = menu.querySelector('button');
  assert.equal(menu.hidden, false); assert.equal(menu.style.top, '27px');
  assert.equal(anchor.attributes.get('aria-expanded'), 'true');
  assert.equal(forks.length, 0);
  fork.listeners.get('click')();
  assert.equal(forks[0][0], thread); assert.equal(forks[0][1], 'chosen-turn');
  assert.equal(menu.hidden, true); assert.equal(anchor.attributes.get('aria-expanded'), 'false');
  assert.equal(h.calls.length, 0, 'opening a menu delegates to the established fork flow without writing');
});

test('project pinning moves a whole group once, preserves conversations, and keeps the active selection', () => {
  const h = harness();
  h.c.renderThreads();
  assert.deepEqual(h.$('thread-list').all(node => node.dataset.projectPath).map(node => node.dataset.projectPath), ['/A', '/B']);
  assert.equal(h.$('thread-list').all(node => node.textContent === '默认目录').length, 0);
  h.c.handleEvent({ method: 'workbench/sidebar', params: { pinnedThreads: [], pinnedProjects: ['/B'] } });
  const sections = h.$('thread-list').children;
  assert.equal(sections[0].className, 'pinned-section');
  assert.equal(sections[0].find(node => node.dataset.projectPath)?.dataset.projectPath, '/B');
  assert.deepEqual(h.$('thread-list').all(node => node.dataset.projectPath).map(node => node.dataset.projectPath), ['/B', '/A']);
  assert.deepEqual(h.$('thread-list').all(node => node.threadId).map(node => node.threadId).sort(), ['a', 'b', 'home']);
  assert.equal(h.current.selectedProject, '/B');
  assert.deepEqual(h.selections, []);
  const more = sections[0].find(node => node.className === 'thread-more project-more');
  more.listeners.get('click')();
  assert.equal(h.$('conversation-menu').querySelector('button').find(node => node.textContent === '取消置顶项目')?.textContent, '取消置顶项目');
  h.c.handleEvent({ method: 'workbench/sidebar', params: { pinnedThreads: [], pinnedProjects: [] } });
  assert.deepEqual(h.$('thread-list').all(node => node.dataset.projectPath).map(node => node.dataset.projectPath), ['/A', '/B']);
});

test('the project menu saves once while pending and refreshes the shared sidebar snapshot', async () => {
  const h = harness();
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  h.c.respond = async path => path === '/api/projects/pin' ? pending : { pinnedThreads: [], pinnedProjects: ['/B'] };
  const saving = h.c.toggleProjectPin(h.current.projects[1]);
  await h.c.toggleProjectPin(h.current.projects[1]);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].path, '/api/projects/pin');
  assert.equal(h.calls[0].body.path, '/B');
  assert.equal(h.calls[0].body.pinned, true);
  assert.deepEqual(h.c.pinnedProjects, [], 'rendering waits for committed state');
  release({}); await saving;
  assert.deepEqual(h.c.pinnedProjects, ['/B']);
  assert.equal(h.c.projectPinBusy.size, 0);
  assert.equal(h.calls[1].path, '/api/sidebar');
  assert.deepEqual(h.selections, []);
});

test('failed project pinning preserves the current groups and allows retry', async () => {
  const h = harness();
  h.c.respond = async () => { throw new Error('storage unavailable'); };
  await h.c.toggleProjectPin(h.current.projects[0]);
  assert.deepEqual(h.c.pinnedProjects, []);
  assert.equal(h.c.projectPinBusy.size, 0);
  assert.match(h.notices[0], /storage unavailable/);
  h.c.respond = async path => path === '/api/projects/pin' ? {} : { pinnedThreads: [], pinnedProjects: ['/A'] };
  await h.c.toggleProjectPin(h.current.projects[0]);
  assert.deepEqual(h.c.pinnedProjects, ['/A']);
});
