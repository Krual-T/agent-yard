import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { groupThreads, mergeReadStateMetadata } from '../public/state.mjs';
import { parseFileReferenceMessage } from '../public/file-references.mjs';
import { createQueueReorder } from '../public/queue-reorder.mjs';
import { createSidebarPinHistory } from '../public/sidebar-pin-history.mjs';
import { JSDOM } from 'jsdom';
import { loadReactModule } from './load-react.mjs';
import { controlRenderer } from './control-renderer.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperties(globalThis, { window: { configurable: true, value: dom.window }, document: { configurable: true, value: dom.window.document } });
const { createQueueList } = await loadReactModule(new URL('../src/Queue.tsx', import.meta.url));
const { flushSync } = await import('react-dom');
const cleanups = [];
afterEach(() => { for (const cleanup of cleanups.splice(0)) cleanup(); });

const sources = await Promise.all(['navigation', 'session-actions'].map(async name =>
  (await readFile(new URL(`../public/${name}.mjs`, import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '').replace('export function ', 'function ')));
const tick = () => new Promise(resolve => setImmediate(resolve));

class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.value = ''; this.textContent = ''; this.dataset = {};
    this.attributes = new Map(); this.listeners = new Map(); this.hidden = false;
    this.style = { setProperty() {} };
    const classes = new Set();
    this.classList = { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value),
      toggle(value, enabled) { if (enabled ?? !classes.has(value)) classes.add(value); else classes.delete(value); } };
  }
  append(...children) { this.children.push(...children.flatMap(child => child.tag === 'fragment' ? child.children : [child])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  querySelector(tag) { if (tag === 'kbd') return { textContent: 'Ctrl' }; return this.querySelectorAll(tag)[0]; }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  find(predicate) { return this.children.find(predicate) || this.children.map(child => child.find(predicate)).find(Boolean); }
}

function harness(saved = new Map(), { actionHistory, queueUndoSupported = false } = {}) {
  const elements = new Map(), events = new Map(), calls = [], notices = [], turns = [], resumed = [];
  const list = document.createElement('ol'); document.body.append(list); elements.set('queue-list', list);
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  const current = { threadId: 'thread', selectedId: 'thread', cwd: '/fixture', defaultCwd: '/fixture', turnId: 'running', connected: true,
    projects: [], threads: [], threadLists: new Map(), status: { connected: true }, sendHint: 'Enter 发送', queueUndoSupported };
  let actions, navigation, actionPromise, respond = path => path === '/api/collaboration-modes'
    ? { modes: [{ mode: 'default' }, { mode: 'plan' }] } : { data: [], nextCursor: null };
  current.updateControls = () => actions?.syncContext();
  const context = { groupThreads, mergeReadStateMetadata, parseFileReferenceMessage, createQueueReorder, createSidebarPinHistory, URLSearchParams, AbortController,
    isMobileLayout: () => false, usesTouchInput: () => false, navigator: { platform: 'Linux' }, crypto: { randomUUID: () => 'remove-action' },
    localStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    window: { addEventListener: (name, callback) => events.set(name, callback) },
    document: { documentElement: new Element(), body: document.body, get activeElement() { return document.activeElement; }, addEventListener() {}, createElement: tag => new Element(tag),
      createDocumentFragment: () => new Element('fragment'), querySelectorAll: () => [],
      querySelector: selector => selector.startsWith('meta') ? {} : null },
  };
  vm.createContext(context); vm.runInContext(sources.join('\n'), context);
  const api = async (path, options) => { calls.push({ path, options }); return respond(path, options); };
  const showNotice = message => notices.push(message);
  navigation = context.createNavigation({ $, api, context: () => current, showNotice });
  actions = context.createSessionActions({ $, api, showNotice, actionHistory, renderControls: controlRenderer($),
    createQueueList: (element, callbacks) => createQueueList(element, { ...callbacks,
      ...Object.fromEntries(['edit', 'remove', 'reorder', 'start'].map(name => [name, (...args) => { actionPromise = callbacks[name](...args); }])) }),
    context: () => ({ ...current, followUpQueueMode: navigation.followUpQueueMode() }),
    onResumeQueue: async item => { resumed.push(item); },
    setFollowUpQueueMode: value => navigation.setFollowUpQueueMode(value), applyTurn: (id, result) => turns.push({ id, result }) });
  actions.syncContext();
  cleanups.push(() => { actions.dispose(); list.remove(); });
  return { $, saved, current, calls, notices, actions, navigation, turns, resumed,
    button: label => list.querySelector(`button[aria-label="${label}"]`),
    click(element) { actionPromise = null; flushSync(() => element.click()); return actionPromise || Promise.resolve(); },
    key(element, key) { flushSync(() => element.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))); },
    respond: value => { respond = value; }, storageEvent: () => events.get('storage')({ key: 'agents:preferences' }),
    choose(value) { $('submission-kind').value = value; $('submission-kind').listeners.get('change')(); },
  };
}

test('native queue changes and turn transitions refresh external additions, cancellations and consumed messages', async () => {
  const h = harness(); await tick();
  let items = ['one', 'two'].map(id => ({ id, input: [{ type: 'text', text: id }] }));
  h.respond(() => ({ data: items, nextCursor: null }));
  h.actions.handleEvent({ method: 'thread/queue/changed', params: { threadId: 'other' } });
  await tick(); assert.equal(h.$('queue-list').children.length, 0);
  h.actions.handleEvent({ method: 'thread/queue/changed', params: { threadId: 'thread' } });
  await tick(); assert.equal(h.$('queue-list').children.length, 2);
  items = items.slice(1);
  h.actions.handleEvent({ method: 'thread/queue/changed', params: { threadId: 'thread' } });
  await tick(); assert.equal(h.$('queue-list').children[0].dataset.queueId, 'two');
  items = [];
  h.actions.handleEvent({ method: 'turn/started', params: { threadId: 'thread' } });
  await tick(); assert.equal(h.$('queue-panel').hidden, true);
  h.current.turnId = undefined; h.actions.syncContext();
  items = [{ id: 'idle-queued', input: [{ type: 'text', text: 'next' }] }];
  h.actions.handleEvent({ method: 'turn/completed', params: { threadId: 'thread' } });
  await tick(); assert.equal(h.$('queue-list').children[0].dataset.queueId, 'idle-queued');
  assert.equal(h.calls.some(call => call.options?.body), false);
});

test('queue invalidations during a pending read are coalesced and a stale result never wins', async () => {
  const h = harness(); await tick();
  let release, reads = 0, firstSignal;
  h.respond((path, options) => {
    reads++;
    if (reads === 1) { firstSignal = options.signal; return new Promise(resolve => { release = resolve; }); }
    return { data: [{ id: 'latest', input: [{ type: 'text', text: 'latest' }] }], nextCursor: null };
  });
  const pending = h.actions.refreshQueue();
  for (let i = 0; i < 4; i++) h.actions.handleEvent({ method: 'thread/queue/changed', params: { threadId: 'thread' } });
  assert.equal(reads, 1); assert.equal(firstSignal.aborted, false);
  release({ data: [{ id: 'stale', input: [{ type: 'text', text: 'stale' }] }], nextCursor: null });
  await pending;
  assert.equal(reads, 2);
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'latest');
});

test('a queue notification during a conversation snapshot is read once loading finishes', async () => {
  const h = harness(); await tick();
  const before = h.calls.length;
  h.respond(() => ({ data: [{ id: 'external', input: [{ type: 'text', text: 'next' }] }], nextCursor: null }));
  h.current.loading = true;
  h.actions.handleEvent({ method: 'thread/queue/changed', params: { threadId: 'thread' } });
  h.actions.syncContext();
  assert.equal(h.calls.length, before);
  h.current.loading = false; h.actions.syncContext(); await tick();
  assert.equal(h.calls.length, before + 1);
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'external');
});

test('switching conversations bypasses the old pending queue read and discards its late result', async () => {
  const h = harness(); await tick();
  let release;
  h.respond(path => path.includes('/thread/queue') ? new Promise(resolve => { release = resolve; })
    : { data: [{ id: 'other-item', input: [{ type: 'text', text: 'other' }] }], nextCursor: null });
  const pending = h.actions.refreshQueue();
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext(); await tick();
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'other-item');
  release({ data: [{ id: 'old-item', input: [{ type: 'text', text: 'old' }] }], nextCursor: null });
  await pending;
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'other-item');
});

test('follow-up defaults to queue and a steer choice survives scope changes, idle state and refresh', async () => {
  const h = harness(); await tick();
  assert.equal(h.$('submission-kind').value, 'queue');
  assert.equal(h.actions.submission().queued, true);
  h.choose('steer');
  assert.equal(h.actions.submission().queued, false);
  assert.match(h.$('composer-hint').textContent, /立即补充/);
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext();
  assert.equal(h.$('submission-kind').value, 'steer');
  h.current.turnId = undefined; h.actions.syncContext();
  assert.equal(h.$('submission-kind').hidden, true);
  h.current.turnId = 'next-turn'; h.actions.syncContext();
  assert.equal(h.$('submission-kind').value, 'steer');
  const reloaded = harness(h.saved);
  assert.equal(reloaded.$('submission-kind').value, 'steer');
});

test('legacy interrupt migrates to steer, preserves other preferences and syncs to another page', () => {
  const saved = new Map([['agents:preferences', JSON.stringify({ followUpQueueMode: 'interrupt', theme: 'dark' })]]);
  const first = harness(saved), second = harness(saved);
  assert.equal(first.$('submission-kind').value, 'steer');
  assert.deepEqual(JSON.parse(saved.get('agents:preferences')), { followUpQueueMode: 'steer', theme: 'dark' });
  first.choose('queue'); second.storageEvent();
  assert.equal(second.$('submission-kind').value, 'queue');
  assert.equal(second.actions.submission().queued, true);
  first.choose('steer'); second.storageEvent();
  assert.equal(second.$('submission-kind').value, 'steer');
  assert.equal(second.actions.submission().queued, false);
});

test('queue editing controls follow live capabilities and pending state while preserving steer preference', async () => {
  const h = harness(); await tick();
  h.choose('steer');
  h.respond(() => ({ data: [{ id: 'queued', input: [{ type: 'text', text: 'queued' }], editable: true }], nextCursor: null }));
  await h.actions.refreshQueue();
  const edit = h.button('编辑待发送消息');
  assert.equal(edit.disabled, true);
  h.current.queueEditingSupported = true; h.actions.syncContext(); assert.equal(edit.disabled, false);
  h.current.submissionPending = true; h.actions.syncContext(); assert.equal(edit.disabled, true);
  h.current.submissionPending = false; h.current.canEditQueue = false; h.actions.syncContext(); assert.equal(edit.disabled, true);
  h.current.canEditQueue = true; h.current.editingQueue = true; h.actions.syncContext();
  assert.equal(edit.disabled, false);
  assert.equal(h.$('submission-kind').disabled, true); assert.equal(h.$('submission-kind').value, 'queue');
  assert.equal(h.navigation.followUpQueueMode(), 'steer');
  h.current.editingQueue = false; h.actions.syncContext(); assert.equal(h.$('submission-kind').value, 'steer');
});

test('a compact deferred queue action keeps the native row and shows feedback without projecting a turn', async () => {
  const h = harness(), item = { id: 'queued', clientUserMessageId: 'client', input: [{ type: 'text', text: 'keep queued' }] };
  await tick();
  h.respond(path => path.endsWith('/steer') ? { deferred: true, reason: 'compact' } : { data: [item], nextCursor: null });
  await h.actions.refreshQueue();
  const sendNow = h.button('立即补充这条消息');
  assert.ok(sendNow);
  await h.click(sendNow);
  assert.equal(h.notices.at(-1), '正在压缩上下文，这条消息仍在队列中。');
  assert.deepEqual(h.turns, []);
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'queued');
  assert.equal(h.calls.filter(call => call.options?.body).length, 1);
});

test('a stopped native queue shows Resume, retains the first input and obeys pending and service gates', async () => {
  const h = harness(), first = { id: 'first', clientUserMessageId: 'client', input: [{ type: 'text', text: 'first' }] };
  await tick(); h.current.turnId = undefined; h.current.latestTurnStatus = 'interrupted'; h.current.resumeSupported = true;
  h.respond(() => ({ data: [first, { ...first, id: 'second' }], nextCursor: null }));
  await h.actions.refreshQueue();
  assert.equal(h.$('queue-paused').hidden, false);
  assert.equal(h.$('queue-heading').hidden, true);
  assert.equal(h.$('resume-queue').disabled, false);
  h.current.submissionPending = true; h.actions.syncContext();
  assert.equal(h.$('resume-queue').disabled, true);
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed.length, 0);
  h.current.submissionPending = false; h.current.resumeSupported = false; h.actions.syncContext();
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed.length, 0);
  h.current.resumeSupported = true; h.actions.syncContext();
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed[0], first);
  h.current.turnId = 'continued'; h.actions.syncContext();
  assert.equal(h.$('queue-paused').hidden, true);
  h.current.turnId = undefined; h.current.latestTurnStatus = 'completed'; h.actions.syncContext();
  assert.equal(h.$('queue-paused').hidden, true);
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext(); await tick();
  assert.equal(h.$('queue-paused').hidden, true, 'a different conversation does not inherit the stopped header');
});

test('handle keyboard movement submits exactly one complete queue order and retains rich input', async () => {
  const h = harness(); await tick();
  let items = ['one', 'two', 'three'].map(id => ({ id, input: [{ type: 'text', text: id }, { type: 'image', url: 'retained-' + id }] }));
  const original = structuredClone(items);
  h.respond((path, options) => {
    if (path.endsWith('/reorder')) { items = options.body.queuedSubmissionIds.map(id => items.find(item => item.id === id)); return {}; }
    return { data: items, nextCursor: null };
  });
  await h.actions.refreshQueue();
  const handle = h.$('queue-list').children[0].children[0];
  assert.equal(handle.disabled, false);
  const originalRow = handle.parentElement; handle.focus();
  h.key(handle, 'ArrowDown'); await tick(); await tick();
  const writes = h.calls.filter(call => call.path.endsWith('/reorder'));
  assert.equal(writes.length, 1); assert.equal(JSON.stringify(writes[0].options.body.queuedSubmissionIds), '["two","one","three"]');
  assert.deepEqual(items.find(item => item.id === 'one'), original[0]);
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'two');
  assert.equal(h.$('queue-list').children[1], originalRow);
  assert.equal(h.$('queue-list').children[1].children[0], handle);
  assert.equal(document.activeElement === handle, true, 'keyboard sorting retains the handle focus');
  // jsdom leaves a disabled button focused; mirror the browser's blur to body.
  document.body.tabIndex = -1;
  h.current.connected = false; h.actions.syncContext(); document.body.focus();
  h.current.connected = true; h.actions.syncContext();
  await tick();
  assert.equal(document.activeElement === handle, true, 'the same handle regains focus after a disabled readback');
  h.current.connected = false; h.actions.syncContext(); document.body.focus();
  document.body.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
  h.current.connected = true; h.actions.syncContext();
  await tick();
  assert.equal(document.activeElement === document.body, true, 'a later user click cancels focus recovery');
  assert.match(h.$('queue-reorder-status').textContent, /已更新/);
});

test('partial pages, unknown submissions, pending sends and read failures block the entire reorder group', async () => {
  const h = harness(); await tick();
  const items = ['one', 'two'].map(id => ({ id, input: [{ type: 'text', text: id }] }));
  for (const state of ['partial', 'unknown', 'sending', 'pending', 'failed']) {
    h.current.submissionPending = state === 'pending';
    h.respond(() => {
      if (state === 'failed') throw new Error('queue read unavailable');
      return { data: items.map((item, index) => ({ ...item, ...(index === 1 && ['unknown', 'sending'].includes(state) ? { status: state === 'unknown' ? 'outcome-unknown' : 'sending' } : {}) })),
        nextCursor: state === 'partial' ? 'more' : null };
    });
    await h.actions.refreshQueue();
    const handle = h.$('queue-list').children[0].children[0];
    assert.equal(handle.disabled, true, state);
    h.key(handle, 'ArrowDown');
  }
  assert.equal(h.calls.filter(call => call.path.endsWith('/reorder')).length, 0);
});

test('a failed or uncertain reorder reads native state back once and never repeats the write', async () => {
  for (const uncertain of [false, true]) {
    const h = harness(); await tick();
    const items = ['one', 'two'].map(id => ({ id, input: [{ type: 'text', text: id }] }));
    h.respond(path => {
      if (path.endsWith('/reorder')) throw Object.assign(new Error('reorder unavailable'), { uncertain });
      return { data: items, nextCursor: null };
    });
    await h.actions.refreshQueue();
    const down = h.button('下移待发送消息');
    await h.click(down);
    assert.equal(h.calls.filter(call => call.path.endsWith('/reorder')).length, 1);
    assert.equal(h.$('queue-list').children[0].dataset.queueId, 'one');
    assert.match(h.$('queue-error').textContent, uncertain ? /待核对/ : /reorder unavailable/);
    assert.equal(h.$('queue-list').children[0].children[0].disabled, true);
  }
});

test('reordering an expanded queue keeps all loaded pages and permits the next move', async () => {
  const h = harness(); await tick();
  let items = Array.from({ length: 10 }, (_, index) => ({ id: 'item-' + index, input: [{ type: 'text', text: String(index) }] }));
  h.respond((path, options) => {
    if (path.endsWith('/reorder')) { items = options.body.queuedSubmissionIds.map(id => items.find(item => item.id === id)); return {}; }
    const cursor = new URL(path, 'http://fixture').searchParams.get('cursor');
    return { data: items.slice(cursor ? 5 : 0, cursor ? 10 : 5), nextCursor: cursor ? null : 'page-two' };
  });
  await h.actions.refreshQueue();
  assert.equal(h.$('queue-list').children.length, 5); assert.equal(h.$('queue-more').hidden, false);
  await h.actions.refreshQueue({ more: true });
  assert.equal(h.$('queue-list').children.length, 10); assert.equal(h.$('queue-more').hidden, true);
  const down = h.button('下移待发送消息');
  await h.click(down);
  assert.equal(h.$('queue-list').children.length, 10); assert.equal(h.$('queue-more').hidden, true);
  assert.equal(h.$('queue-list').children[0].children[0].disabled, false);
  assert.equal(h.calls.filter(call => call.path.endsWith('/reorder'))[0].options.body.queuedSubmissionIds.length, 10);
  await h.actions.refreshQueue(); assert.equal(h.$('queue-list').children.length, 10);
});

for (const uncertain of [false, true]) test(`queue deletion ${uncertain ? 'retains an unknown receipt' : 'registers Undo'} with exact native context`, async () => {
  const recorded = [], history = { add: (action, result) => recorded.push({ action, result }), sync() {} };
  const h = harness(new Map(), { actionHistory: history, queueUndoSupported: true }); await tick();
  const original = { id: 'opaque', clientUserMessageId: 'native-client', editable: false,
    input: [{ type: 'text', text: 'first', text_elements: [{ type: 'context', start: 0, end: 5 }] }, { type: 'localImage', path: '/native/image.png' }] };
  h.respond((path, options) => {
    if (path.endsWith('/remove')) {
      if (uncertain) throw Object.assign(new Error('lost'), { uncertain: true });
      return { id: options.body.actionId, status: 'removed', revision: 1, expiresAt: Date.now() + 60_000 };
    }
    return { data: [original], nextCursor: null };
  });
  await h.actions.refreshQueue();
  const remove = h.button('删除待发送消息');
  await h.click(remove);
  const calls = h.calls.filter(call => call.path.endsWith('/remove'));
  assert.equal(calls.length, 1); assert.equal(h.calls.some(call => call.options?.method === 'DELETE'), false);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0].options.body.input)), original.input);
  assert.equal(recorded.length, 1); assert.equal(recorded[0].action.threadId, 'thread');
  assert.equal(recorded[0].result.status, uncertain ? 'unknown' : 'removed');
  await recorded[0].action.check();
  assert.equal(h.calls.at(-1).options, undefined);
  if (uncertain) assert.equal(h.button('删除待发送消息').disabled, true);
});

test('a delayed removal receipt belongs to its original chat after selection changes', async () => {
  const recorded = [], history = { add: (action, result) => recorded.push({ action, result }), sync() {} };
  const h = harness(new Map(), { actionHistory: history, queueUndoSupported: true }); await tick();
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const original = { id: 'queued', clientUserMessageId: 'client', input: [{ type: 'text', text: 'body' }] };
  h.respond(path => path.endsWith('/remove') ? pending : { data: [original], nextCursor: null });
  await h.actions.refreshQueue();
  const deleting = h.click(h.button('删除待发送消息'));
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext();
  release({ status: 'removed', revision: 1, expiresAt: Date.now() + 60_000 }); await deleting;
  assert.equal(recorded[0].action.threadId, 'thread');
  const before = h.calls.length; await recorded[0].action.afterMutation();
  assert.equal(h.calls.length, before);
  await recorded[0].action.transition('undo', 1);
  assert.equal(h.calls.at(-1).path, '/api/threads/thread/queue-removals/remove-action/undo');
});
