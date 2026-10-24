import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { mergeReadStateMetadata, mergeThreadMetadata } from '../public/state.mjs';

const source = await readFile(new URL('../public/navigation.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start), last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, start);
  return source.slice(first, last);
}
const code = [
  block('  function metadata(', '  function renderSearch('),
  block('  async function search(', '  function openSearch('),
  `function handleEvent(message) {${block("      if (message.method === 'workbench/thread-updated')", '      return false;\n    },')}return false;}`,
].join('\n');
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
function harness() {
  const elements = new Map();
  const c = {
    pinnedThreads: [], pinnedProjects: [], searchThreads: [], searchUpdates: null, sidebarUpdates: null, sidebarVersion: 0,
    searchController: null, searchVersion: 0, searchCursor: null, searchBusy: false, searchTimer: null,
    threads: [], generation: 1, mergeReadStateMetadata, URLSearchParams, AbortController, clearTimeout() {},
    $: id => { if (!elements.has(id)) elements.set(id, { open: true, value: '', checked: false }); return elements.get(id); },
    context: () => ({ threads: c.threads, notifications: { generation: () => c.generation } }),
    updateThread: thread => { c.threads = mergeThreadMetadata(c.threads, [thread]); },
    renderThreads() {}, renderSearch() {}, showNotice() {}, sortKey: () => 'updated_at',
    api: (...args) => c.respond(...args),
  };
  vm.createContext(c); vm.runInContext(code, c);
  return c;
}
const old = { id: 'outside-page', name: 'Old snapshot', readState: { revision: 'z-old', firstUnread: null }, readStateEventCursor: 3 };
const fresh = { id: old.id, readState: { revision: 'a-new', firstUnread: { type: 'threadStart' } }, readStateEventCursor: 8 };

for (const kind of ['search', 'sidebar']) {
  test(`${kind} retains a native receipt received during a held response when unrelated lists rebuild`, async () => {
    const c = harness(), response = deferred();
    c.respond = () => response.promise;
    const loading = kind === 'search' ? c.search() : c.refreshSidebar();
    c.metadata(fresh);
    assert.equal(c.threads[0].readState.revision, 'a-new');
    c.threads = []; // Another scope completes and rebuilds only loaded sidebar pages.
    response.resolve(kind === 'search' ? { threads: [old] } : { pinnedThreads: [{ ...old, pinned: true }] });
    await loading;
    const rows = kind === 'search' ? c.searchThreads : c.pinnedThreads;
    assert.equal(rows[0].readState.revision, 'a-new');
    assert.equal(rows[0].readStateEventCursor, 8);
    assert.equal(kind === 'search' ? c.searchUpdates : c.sidebarUpdates, null, 'the request-only capture is released');
  });
}

test('a new sidebar broadcast invalidates an older HTTP membership snapshot', async () => {
  const c = harness(), response = deferred(); c.respond = () => response.promise;
  const loading = c.refreshSidebar();
  c.handleEvent({ method: 'workbench/sidebar', params: { pinnedThreads: [{ ...fresh, pinned: true }], pinnedProjects: ['/project'] } });
  response.resolve({ pinnedThreads: [], pinnedProjects: [] }); await loading;
  assert.equal(c.pinnedThreads.length, 1);
  assert.equal(c.pinnedThreads[0].id, fresh.id);
  assert.deepEqual(c.pinnedProjects, ['/project']);
});

test('overlapping sidebar reads accept only the latest response and retain its metadata capture', async () => {
  const c = harness(), first = deferred(), second = deferred();
  let count = 0; c.respond = () => (++count === 1 ? first : second).promise;
  const one = c.refreshSidebar(), two = c.refreshSidebar();
  first.resolve({ pinnedThreads: [] }); await one;
  assert.ok(c.sidebarUpdates);
  c.metadata(fresh);
  second.resolve({ pinnedThreads: [old] }); await two;
  assert.equal(c.pinnedThreads[0].readState.revision, 'a-new');
  assert.equal(c.sidebarUpdates, null);
});

test('navigation responses from an older connection cannot replace current search or pins', async () => {
  const c = harness(), response = deferred(); c.respond = () => response.promise;
  const search = c.search(), sidebar = c.refreshSidebar();
  c.generation = 2;
  c.metadata(fresh);
  response.resolve({ threads: [old], pinnedThreads: [old] });
  await Promise.all([search, sidebar]);
  assert.equal(c.searchThreads.length, 0);
  assert.equal(c.pinnedThreads.length, 0);
  assert.equal(c.searchUpdates, null);
  assert.equal(c.sidebarUpdates, null);
});
