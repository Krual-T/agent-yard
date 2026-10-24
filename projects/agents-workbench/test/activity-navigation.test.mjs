import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/navigation.mjs', import.meta.url), 'utf8');
const code = source.slice(source.indexOf('  function activityInput()'), source.indexOf('  function renderActivityHeader('));
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
function harness() {
  const calls = [], classes = new Set(), timers = new Map();
  let generation = 1, timerId = 0;
  const list = { threads: [], loaded: true, loading: false, nextCursor: null, readStatesAvailable: true, error: '' };
  const current = { threads: [], status: { connected: true }, streamConnected: true,
    threadLists: new Map([['', list]]), notifications: { generation: () => generation, pendingFor: () => [] },
    loadThreadList: async (cwd, options) => {
      calls.push({ cwd, ...options });
      assert.ok(calls.length < 20, 'background discovery must not retry without a user action');
      const requestGeneration = generation;
      list.loading = true;
      try {
        const result = await c.respond(options, calls.length);
        if (generation !== requestGeneration) return;
        Object.assign(list, { loaded: true, error: '', readStatesAvailable: true }, result);
        return !list.error;
      } finally { list.loading = false; }
    },
  };
  const c = { activitySnapshot: {}, activityScan: null, activityDayTimer: null, pinnedThreads: [], preferences: {}, innerWidth: 1440,
    isMobileLayout: () => c.innerWidth <= 700,
    context: () => current, Date,
    document: { hidden: false, querySelector: () => null, body: { classList: { contains: name => classes.has(name) } } },
    setTimeout: (fn, delay) => { const id = ++timerId; timers.set(id, { fn, delay }); return id; },
    clearTimeout: id => timers.delete(id),
    respond: async () => ({ nextCursor: null }), renderThreads: () => c.syncActivityContext(),
    closeActivityOptions() {}, closeMenu() {},
  };
  vm.createContext(c); vm.runInContext(code, c);
  return { c, calls, list, current, classes, timers, reconnect: () => { generation++; } };
}

test('activity discovery restarts the global boundary and reads one page at a time', async () => {
  const h = harness(), first = deferred(), second = deferred();
  h.c.respond = (_, call) => call === 1 ? first.promise : second.promise;
  h.c.syncActivityContext(); await tick();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].cwd, '');
  assert.equal(h.calls[0].restartBoundary, true, 'a previously exhausted cache needs a fresh first-page cursor');
  for (let i = 0; i < 5; i++) h.c.syncActivityContext();
  assert.equal(h.calls.length, 1, 'rendering cannot start a parallel page');
  first.resolve({ nextCursor: 'outside-first-page' }); await tick();
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].more, true);
  assert.equal(h.calls[1].restartBoundary, false);
  second.resolve({ nextCursor: null }); await tick();
  for (let i = 0; i < 5; i++) h.c.syncActivityContext();
  assert.equal(h.calls.length, 2);
});

for (const pause of ['hidden', 'desktop sidebar', 'phone sidebar']) {
  test(`activity discovery pauses after the current page when ${pause} is hidden`, async () => {
    const h = harness(), gate = deferred();
    h.c.respond = (_, call) => call === 1 ? gate.promise : Promise.resolve({ nextCursor: null });
    if (pause === 'phone sidebar') { h.c.innerWidth = 390; h.classes.add('menu-open'); }
    h.c.syncActivityContext(); await tick();
    if (pause === 'hidden') h.c.document.hidden = true;
    else if (pause === 'desktop sidebar') h.classes.add('sidebar-collapsed');
    else h.classes.delete('menu-open');
    h.c.syncActivityContext();
    gate.resolve({ nextCursor: 'older' }); await tick();
    assert.equal(h.calls.length, 1);
    assert.equal(h.timers.size, 0);
    h.c.document.hidden = false; h.classes.delete('sidebar-collapsed'); h.classes.add('menu-open');
    h.c.syncActivityContext(); await tick();
    assert.equal(h.calls.length, 2);
    assert.equal(h.calls[1].more, true, 'resuming a visible view continues the same cursor');
  });
}

for (const failure of ['error', 'unavailable']) {
  test(`activity discovery stops on ${failure} until an explicit retry`, async () => {
    const h = harness();
    h.c.respond = async (_, call) => call > 1 ? { nextCursor: null } : failure === 'error'
      ? { nextCursor: 'unread-page', error: 'temporary failure' } : { nextCursor: null, readStatesAvailable: false };
    h.c.syncActivityContext(); await tick();
    assert.equal(h.c.activityScan.stopped, failure);
    for (let i = 0; i < 5; i++) h.c.syncActivityContext();
    await tick(); assert.equal(h.calls.length, 1);
    h.c.activityScan.stopped = null;
    h.c.syncActivityContext(); await tick();
    assert.equal(h.calls.length, 2);
    assert.equal(h.c.activityScan.stopped, null);
  });
}

test('leaving activity prevents a late page from scheduling another request', async () => {
  const h = harness(), gate = deferred(); h.c.respond = () => gate.promise;
  h.c.syncActivityContext(); await tick();
  h.c.activitySnapshot = null; h.c.activityScan = null; h.c.syncActivityContext();
  gate.resolve({ nextCursor: 'older' }); await tick();
  assert.equal(h.calls.length, 1);
  assert.equal(h.timers.size, 0);
  h.c.respond = async () => ({ nextCursor: null });
  h.c.activitySnapshot = {}; h.c.syncActivityContext(); await tick();
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].restartBoundary, true);
});

test('retrying an unavailable middle-page read map starts again without skipping its receipts', async () => {
  const h = harness();
  h.c.respond = async (_, call) => call === 1 ? { nextCursor: 'unavailable-page' }
    : call === 2 ? { nextCursor: 'after-unavailable', readStatesAvailable: false } : { nextCursor: null };
  h.c.syncActivityContext(); await tick();
  assert.equal(h.calls.length, 2);
  assert.equal(h.c.activityScan.stopped, 'unavailable');
  h.c.activityScan.stopped = null; h.c.syncActivityContext(); await tick();
  assert.equal(h.calls[2].restartBoundary, true, 'a partial native map must be revisited by an explicit retry');
  assert.equal(h.calls[2].more, false);
});

test('a new connection restarts discovery while a superseded reply cannot finish the new scan', async () => {
  const h = harness(), gate = deferred();
  h.c.respond = (_, call) => call === 1 ? gate.promise : Promise.resolve({ nextCursor: null });
  h.c.syncActivityContext(); await tick();
  h.reconnect(); h.c.syncActivityContext();
  const next = h.c.activityScan;
  assert.equal(next.restart, true);
  gate.resolve({ nextCursor: 'old-connection' }); await tick();
  h.c.syncActivityContext(); await tick();
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].restartBoundary, true);
  assert.equal(h.list.nextCursor, null);
  assert.equal(h.c.activityScan, next);
});

test('explicit refresh starts a new boundary after discovery has finished', async () => {
  const h = harness();
  h.c.syncActivityContext(); await tick();
  assert.equal(h.calls.length, 1);
  assert.equal(h.c.activityScan.restart, false);
  assert.equal(h.c.restartActivityScan(), true); await tick();
  assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].restartBoundary, true);
  h.c.activitySnapshot = null;
  assert.equal(h.c.restartActivityScan(), false);
});
