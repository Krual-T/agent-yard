import test from 'node:test';
import assert from 'node:assert/strict';
import { createActionHistory } from '../public/action-history.mjs';
import { createSidebarPinHistory } from '../public/sidebar-pin-history.mjs';

const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
function harness(t, { projects = [], threads = [] } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const elements = new Map(), writes = [], notices = [], updates = [];
  let sidebar = { pinnedProjects: projects, pinnedThreads: threads.map(id => ({ id, pinned: true })) }, selected = 'original', reads = 0;
  let handler, readFailure, enabled = true;
  const $ = key => { if (!elements.has(key)) elements.set(key, { listeners: new Map(), addEventListener(type, callback) { this.listeners.set(type, callback); } }); return elements.get(key); };
  const history = createActionHistory({ $, available: () => false, canCheck: () => false,
    navigate: () => { assert.fail('sidebar actions must use their captured location'); }, showNotice: message => notices.push(message) });
  function apply(path, { body }) {
    const project = path === '/api/projects/pin', id = project ? body.path : decodeURIComponent(path.split('/')[3]);
    if (project) {
      sidebar.pinnedProjects = body.pinned ? [...new Set([...sidebar.pinnedProjects, id])] : sidebar.pinnedProjects.filter(value => value !== id);
      return structuredClone(sidebar);
    }
    sidebar.pinnedThreads = sidebar.pinnedThreads.filter(thread => thread.id !== id);
    if (body.pinned) sidebar.pinnedThreads.push({ id, pinned: true });
    return { thread: { id, pinned: body.pinned } };
  }
  const pins = createSidebarPinHistory({ history: () => history, available: () => enabled, snapshot: () => sidebar,
    api: async (path, options) => { writes.push({ path, ...options }); return handler ? handler(path, options, apply) : apply(path, options); },
    refresh: async () => { reads++; if (readFailure) throw readFailure; return structuredClone(sidebar); },
    captureNavigation: () => { const original = selected; return async () => { selected = original; return true; }; },
    updateThread: thread => updates.push(thread), showNotice: message => notices.push(message),
  });
  return { pins, history, writes, notices, updates, $, get reads() { return reads; }, get sidebar() { return sidebar; },
    get selected() { return selected; }, set selected(value) { selected = value; },
    set handler(value) { handler = value; }, set readFailure(value) { readFailure = value; }, set enabled(value) { enabled = value; },
    check: () => $('action-history-check').listeners.get('click')(),
  };
}

test('project and chat pins share application order, retain their location, and work while Codex is offline', async t => {
  const h = harness(t);
  await h.pins.toggle('project', '/A'); h.selected = 'second'; await h.pins.toggle('thread', 'chat');
  assert.equal(h.history.can('undo'), true);
  h.selected = 'later'; await h.history.run('undo'); assert.equal(h.selected, 'second');
  assert.deepEqual(h.sidebar.pinnedThreads, []);
  await h.history.run('undo'); assert.equal(h.selected, 'original'); assert.deepEqual(h.sidebar.pinnedProjects, []);
  await h.history.run('redo'); await h.history.run('redo');
  assert.deepEqual(h.sidebar.pinnedProjects, ['/A']); assert.equal(h.sidebar.pinnedThreads[0].id, 'chat');
  assert.deepEqual(h.writes.map(write => write.body.pinned), [true, true, false, false, true, true]);
  assert.equal(h.updates.length, 3);
});

test('undoing an unpin restores the original next neighbour for both kinds of item', async t => {
  const h = harness(t, { projects: ['/A', '/B', '/C'], threads: ['a', 'b', 'c'] });
  await h.pins.toggle('project', '/B'); await h.history.run('undo');
  assert.deepEqual(h.writes.at(-1).body, { path: '/B', pinned: true, beforePath: '/C' });
  await h.pins.toggle('thread', 'b'); await h.history.run('undo');
  assert.deepEqual(h.writes.at(-1).body, { pinned: true, beforeThreadId: 'c' });
  await h.history.run('redo'); assert.deepEqual(h.writes.at(-1).body, { pinned: false });
});

test('a held pin is submitted once, blocks Redo, and a definite failure preserves the older Redo', async t => {
  const h = harness(t), held = deferred();
  await h.pins.toggle('project', '/A'); await h.history.run('undo');
  h.handler = async () => { await held.promise; throw new Error('disk full'); };
  const pending = h.pins.toggle('project', '/B');
  assert.equal(h.pins.pending('project', '/B'), true); assert.equal(h.history.can('redo'), false);
  await h.pins.toggle('project', '/B'); assert.equal(h.writes.length, 3);
  held.resolve(); await pending;
  assert.equal(h.pins.pending('project', '/B'), false); assert.equal(h.history.can('redo'), true);
  assert.match(h.notices.at(-1), /disk full/);
});

test('a lost initial receipt is checked by reading and never writes the pin again', async t => {
  const h = harness(t);
  h.handler = async (path, options, apply) => { apply(path, options); throw Object.assign(new Error('lost'), { uncertain: true }); };
  await h.pins.toggle('project', '/A');
  assert.equal(h.history.can('undo'), false); assert.equal(h.$('action-history-check').disabled, false);
  assert.equal(h.$('action-history-text').textContent, '置顶操作结果待核对');
  await h.check(); assert.equal(h.history.can('undo'), true);
  assert.equal(h.writes.length, 1); assert.equal(h.pins.pending('project', '/A'), false);
});

test('an unknown Undo keeps the action until a read confirms the requested state', async t => {
  const h = harness(t); await h.pins.toggle('thread', 'chat');
  h.handler = async (path, options, apply) => { apply(path, options); throw Object.assign(new Error('lost undo'), { uncertain: true }); };
  await h.history.run('undo'); assert.equal(h.history.can('redo'), false);
  await h.check(); assert.equal(h.history.can('redo'), true); assert.equal(h.writes.length, 2);
});

test('an incomplete or not-yet-observed receipt remains unknown and can be checked again', async t => {
  const h = harness(t);
  h.handler = async () => ({}); await h.pins.toggle('project', '/A');
  await h.check(); assert.equal(h.history.can('undo'), false); assert.equal(h.writes.length, 1);
  h.sidebar.pinnedProjects.push('/A'); await h.check(); assert.equal(h.history.can('undo'), true);
  assert.equal(h.writes.length, 1);
});

test('a failed sidebar refresh does not turn a confirmed write into another mutation', async t => {
  const h = harness(t); h.readFailure = new Error('read failed');
  assert.equal(await h.pins.toggle('project', '/A'), true); assert.equal(h.history.can('undo'), true);
  assert.match(h.notices.at(-1), /read failed/); assert.equal(h.writes.length, 1);
  h.readFailure = null; await h.history.run('undo'); assert.equal(h.writes.length, 2);
});

test('each confirmed transition renews sixty seconds and unresolved pins unlock on expiration', async t => {
  const h = harness(t); await h.pins.toggle('project', '/A'); t.mock.timers.tick(59_000);
  await h.history.run('undo'); t.mock.timers.tick(59_000); assert.equal(h.history.can('redo'), true);
  t.mock.timers.tick(1000); assert.equal(h.history.can('redo'), false);
  h.handler = async () => { throw Object.assign(new Error('lost'), { uncertain: true }); };
  await h.pins.toggle('thread', 'chat'); assert.equal(h.pins.pending('thread', 'chat'), true);
  t.mock.timers.tick(60_000); assert.equal(h.pins.pending('thread', 'chat'), false);
});

test('a new committed pin invalidates the old Redo branch', async t => {
  const h = harness(t); await h.pins.toggle('project', '/A'); await h.history.run('undo');
  await h.pins.toggle('thread', 'chat'); assert.equal(h.history.can('redo'), false);
  await h.history.run('undo'); assert.deepEqual(h.sidebar.pinnedProjects, []);
});
