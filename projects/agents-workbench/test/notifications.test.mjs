import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/notifications.mjs', import.meta.url), 'utf8');
const moduleCode = source.replace('export function createNotifications', 'function createNotifications');
const tick = () => new Promise(resolve => setImmediate(resolve));
const plain = value => JSON.parse(JSON.stringify(value));
const request = (id = 'request-1', threadId = 'thread-1', kind = 'approval') => ({ id, threadId, kind });
const requestLock = id => `agents:notifications:request:${id}`;
const visibleLock = id => `agents:notifications:visible:${id}`;
const completionLock = (threadId = 'thread-1', turnId = 'turn-1') => `agents:notifications:completion:${JSON.stringify([threadId, turnId])}`;
const completed = (threadId = 'thread-1', turnId = 'turn-1', status = 'completed') => ({
  method: 'workbench/turn-completed', params: { threadId, turnId, status },
});
function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

// Real Web Locks hold a lease until the callback's promise settles. All simulated
// pages share this manager, including leases suppressed by a foreground page.
class Locks {
  held = new Set();
  calls = [];
  queryCount = 0;
  queryGates = [];
  allGates = [];
  failRequest = null;
  failQuery = null;

  client(clientId) {
    return {
      request: (name, options, callback) => {
        if (this.failRequest) throw this.failRequest;
        assert.ok(!options.ifAvailable || !options.signal, 'ifAvailable cannot be combined with an abort signal');
        this.calls.push({ clientId, name, options: plain(options) });
        return Promise.resolve().then(async () => {
          const mode = options.mode || 'exclusive';
          const blocked = [...this.held].some(lock => lock.name === name && (mode !== 'shared' || lock.mode !== 'shared'));
          if (blocked) {
            assert.equal(options.ifAvailable, true, 'only non-queued exclusive request locks may compete');
            return callback(null);
          }
          const lock = { name, mode, clientId };
          this.held.add(lock);
          try { return await callback(lock); }
          finally { this.held.delete(lock); }
        });
      },
      query: () => {
        this.queryCount++;
        if (this.failQuery) return Promise.reject(this.failQuery);
        const snapshot = () => ({ held: [...this.held].map(lock => ({ ...lock })), pending: [] });
        const gate = this.queryGates.shift();
        return gate ? gate.promise.then(snapshot) : Promise.resolve(snapshot());
      },
    };
  }

  pauseNextQuery() {
    const gate = deferred();
    this.queryGates.push(gate);
    this.allGates.push(gate);
    return gate;
  }

  count(name) { return [...this.held].filter(lock => lock.name === name).length; }
}

function harness(t) {
  const locks = new Locks(), pages = [], channels = new Set(), broadcasts = [], broadcastGates = [], allBroadcastGates = [];
  function page(options = {}) {
    const result = {
      id: `page-${pages.length + 1}`, permission: options.permission || 'granted', permissionCalls: 0,
      notifications: [], attempts: 0, changes: 0, focused: 0, opened: [], storageCalls: 0,
      completionSupported: options.completionSupported !== false,
      context: { visibleThreadId: null, activeThreadId: null, windowFocused: false,
        preferences: { approval: true, question: true, completion: 'unfocused' }, threadName: id => `会话 ${id}` },
    };
    const listeners = new Map();
    class NativeNotification {
      static get permission() { return result.permission; }
      static requestPermission() {
        result.permissionCalls++;
        if (result.permissionBehavior) return result.permissionBehavior();
        result.permission = 'granted';
        return Promise.resolve('granted');
      }
      constructor(title, settings) {
        result.attempts++;
        if (options.constructError) throw options.constructError;
        this.title = title;
        this.options = plain(settings);
        this.closed = false;
        this.closeCalls = 0;
        result.notifications.push(this);
      }
      close() { this.closed = true; this.closeCalls++; this.onclose?.(); }
      click() { return this.onclick?.({ preventDefault() {} }); }
      error() { this.onerror?.(); }
    }
    class Channel {
      constructor(name) {
        if (options.channelError) throw options.channelError;
        this.name = name;
        this.closed = false;
        channels.add(this);
      }
      postMessage(data) {
        if (options.broadcastError) throw options.broadcastError;
        assert.equal(this.closed, false);
        const payload = plain(data);
        broadcasts.push({ pageId: result.id, payload });
        const gate = broadcastGates.shift();
        for (const channel of channels) {
          if (channel === this || channel.closed || channel.name !== this.name) continue;
          (gate?.promise || Promise.resolve()).then(() => { if (!channel.closed) channel.onmessage?.({ data: payload }); });
        }
      }
      close() { this.closed = true; channels.delete(this); }
    }
    const storage = {
      getItem() { result.storageCalls++; throw new Error('notifications must not read storage'); },
      setItem() { result.storageCalls++; throw new Error('notifications must not persist requests'); },
    };
    const sandbox = {
      Notification: options.notification === false ? undefined : NativeNotification,
      BroadcastChannel: options.channel === false ? undefined : Channel,
      navigator: { locks: options.locks === false ? undefined : locks.client(result.id) },
      isSecureContext: options.secure !== false,
      localStorage: storage, sessionStorage: storage,
      window: {
        addEventListener: (name, callback) => {
          if (!listeners.has(name)) listeners.set(name, []);
          listeners.get(name).push(callback);
        },
        focus: () => { result.focused++; if (options.focusError) throw options.focusError; },
      },
    };
    vm.createContext(sandbox);
    vm.runInContext(moduleCode, sandbox);
    result.api = sandbox.createNotifications({
      context: () => result.context,
      onChange: () => { result.changes++; },
      openThread: async threadId => { result.opened.push(threadId); await result.openBehavior?.(threadId); },
    });
    result.event = name => { for (const callback of listeners.get(name) || []) callback(); };
    result.sse = (revision, requests = [], connected = true) => result.api.updateStatus({ connected,
      completionNotificationsSupported: result.completionSupported, pendingRequests: { revision, requests } }, { source: 'sse' });
    result.http = (revision, requests = [], connected = true, generation = result.api.generation()) => result.api.updateStatus({ connected,
      completionNotificationsSupported: result.completionSupported, pendingRequests: { revision, requests } }, { source: 'http', generation });
    result.begin = (requests = [], revision = 0) => { result.api.streamOpen(); result.sse(revision, requests); };
    result.complete = (threadId, turnId, status) => result.api.handleEvent(completed(threadId, turnId, status));
    result.pending = (threadId = 'thread-1') => plain(result.api.pendingFor(threadId));
    pages.push(result);
    return result;
  }
  t.after(async () => {
    for (const current of pages) current.event('pagehide');
    for (const gate of locks.allGates) gate.resolve();
    for (const gate of allBroadcastGates) gate.resolve();
    await tick();
    assert.equal(locks.held.size, 0, 'pagehide releases every held browser lock');
    assert.equal(channels.size, 0);
  });
  return { page, locks, broadcasts, pages, notifications: () => pages.flatMap(current => current.notifications),
    pauseNextBroadcast: () => {
      const gate = deferred();
      broadcastGates.push(gate); allBroadcastGates.push(gate);
      return gate;
    },
  };
}

test('two pages deliver one notification per new request and retain the claim until it resolves', async t => {
  const h = harness(t), first = h.page(), second = h.page(), item = request();
  first.begin(); second.begin();
  await tick();
  first.sse(1, [item]); second.sse(1, [item]);
  await tick();
  assert.equal(h.notifications().length, 1);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
  assert.deepEqual(first.pending(), [item]);
  assert.deepEqual(second.pending(), [item]);
  h.notifications()[0].close();
  first.api.contextChanged(); second.api.contextChanged();
  first.sse(2, [item]); second.sse(2, [item]);
  await tick();
  assert.equal(h.notifications().length, 1);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
  first.sse(3); second.sse(3);
  await tick();
  assert.equal(h.locks.count(requestLock(item.id)), 0);
  assert.deepEqual(first.pending(), []);
});

test('a visible conversation in another page suppresses delivery and is not reminded after focus leaves', async t => {
  const h = harness(t), background = h.page(), foreground = h.page(), item = request();
  foreground.context.visibleThreadId = item.threadId;
  background.begin(); foreground.begin();
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 1);
  background.sse(1, [item]); foreground.sse(1, [item]);
  await tick();
  assert.equal(h.notifications().length, 0);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
  foreground.context.visibleThreadId = null;
  foreground.api.contextChanged();
  background.sse(2, [item]); foreground.sse(2, [item]);
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 0);
  assert.equal(h.notifications().length, 0);
  assert.deepEqual(background.pending(), [item]);
});

test('opening a conversation closes its existing notification across pages without clearing pending state', async t => {
  const h = harness(t), background = h.page(), foreground = h.page(), item = request();
  background.begin(); foreground.begin();
  background.sse(1, [item]); foreground.sse(1, [item]);
  await tick();
  const notification = h.notifications()[0];
  assert.equal(notification.closed, false);
  foreground.context.visibleThreadId = item.threadId;
  foreground.api.contextChanged();
  await tick();
  assert.equal(notification.closed, true);
  assert.deepEqual(background.pending(), [item]);
  assert.deepEqual(foreground.pending(), [item]);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
  assert.deepEqual(h.broadcasts, [{ pageId: foreground.id, payload: { type: 'visible', threadId: item.threadId } }]);
  const callCount = h.locks.calls.length;
  for (let i = 0; i < 10; i++) foreground.api.contextChanged();
  await tick();
  assert.equal(h.broadcasts.length, 1, 'output changes do not rebroadcast visibility');
  assert.equal(h.locks.calls.length, callCount, 'an unchanged visible conversation retains its lease');
});

test('a visibility broadcast while query is pending prevents delivery even if that page immediately loses focus', async t => {
  const h = harness(t), background = h.page(), foreground = h.page(), item = request();
  background.begin(); foreground.begin();
  const query = h.locks.pauseNextQuery();
  background.sse(1, [item]);
  await tick();
  foreground.context.visibleThreadId = item.threadId;
  foreground.api.contextChanged();
  await tick();
  foreground.context.visibleThreadId = null;
  foreground.api.contextChanged();
  await tick();
  query.resolve();
  await tick();
  assert.equal(h.notifications().length, 0);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
});

test('a delayed visibility broadcast cannot close a new request after the user has left that conversation', async t => {
  const h = harness(t), background = h.page(), foreground = h.page(), item = request();
  background.begin(); foreground.begin();
  const broadcast = h.pauseNextBroadcast();
  foreground.context.visibleThreadId = item.threadId;
  foreground.api.contextChanged();
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 1);
  foreground.context.visibleThreadId = null;
  foreground.api.contextChanged();
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 0);
  background.sse(1, [item]); foreground.sse(1, [item]);
  await tick();
  const notification = h.notifications()[0], queries = h.locks.queryCount;
  assert.equal(notification.closed, false);
  broadcast.resolve();
  await tick();
  assert.equal(notification.closed, false);
  assert.equal(h.locks.queryCount, queries + 1, 'the recipient takes one native visibility snapshot');
  assert.deepEqual(background.pending(), [item]);
});

test('resolution before the asynchronous lock callback cannot deliver a late notification', async t => {
  const h = harness(t), page = h.page();
  page.begin();
  page.sse(1, [request()]);
  page.sse(2);
  await tick();
  assert.equal(page.attempts, 0);
  assert.equal(h.locks.held.size, 0);
});

test('resolution during the visibility query cancels delivery and releases the request lease', async t => {
  const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
  page.begin(); page.sse(1, [request()]);
  await tick();
  assert.equal(h.locks.count(requestLock('request-1')), 1);
  page.http(2);
  query.resolve();
  await tick();
  assert.equal(page.attempts, 0);
  assert.equal(h.locks.count(requestLock('request-1')), 0);
  assert.deepEqual(page.pending(), []);
});

test('HTTP additions update badges without consuming the later SSE addition', async t => {
  const h = harness(t), page = h.page(), item = request();
  page.begin();
  page.http(1, [item]);
  await tick();
  assert.deepEqual(page.pending(), [item]);
  assert.equal(page.attempts, 0);
  page.sse(1, [item]);
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('newer HTTP resolution filters an older SSE addition while keeping the SSE baseline separate', async t => {
  const h = harness(t), page = h.page(), item = request(), next = request('request-2');
  page.begin();
  page.http(2);
  page.sse(1, [item]);
  await tick();
  assert.equal(page.attempts, 0);
  assert.deepEqual(page.pending(), []);
  page.sse(3, [next]);
  await tick();
  assert.equal(page.notifications.length, 1);
  assert.equal(page.notifications[0].options.tag, 'agents-request-request-2');
  assert.deepEqual(page.pending(), [next]);
});

test('older SSE snapshots cannot replace a newer HTTP pending list', async t => {
  const h = harness(t), page = h.page(), latest = request('latest'), old = request('old');
  page.begin();
  page.http(3, [latest]);
  page.sse(1, [old]);
  await tick();
  assert.deepEqual(page.pending(), [latest]);
  assert.equal(page.attempts, 0);
  page.sse(3, [latest]);
  await tick();
  assert.equal(page.notifications.length, 1);
  assert.deepEqual(page.pending(), [latest]);
});

test('load, refresh and every stream reopen use a silent first SSE snapshot', async t => {
  const h = harness(t), page = h.page(), old = request('old'), current = request('current'), next = request('next');
  page.api.streamOpen();
  page.http(5, [old]);
  page.sse(5, [old]);
  await tick();
  assert.equal(page.attempts, 0);
  assert.deepEqual(page.pending(), [old]);
  const generation = page.api.generation();
  page.api.streamClosed(); page.api.streamOpen();
  page.http(100, [request('outdated')], true, generation);
  page.sse(6, [current]);
  await tick();
  assert.deepEqual(page.pending(), [current]);
  assert.equal(page.attempts, 0);
  page.sse(7, [current, next]);
  await tick();
  assert.equal(page.notifications.length, 1);
  const refreshed = h.page();
  refreshed.begin([current, next], 7);
  await tick();
  assert.equal(refreshed.attempts, 0);
});

test('HTTP responses require the current stream generation and cannot change SSE history', async t => {
  const h = harness(t), page = h.page(), item = request();
  page.begin();
  const generation = page.api.generation();
  page.api.streamOpen();
  page.sse(1);
  page.api.updateStatus({ connected: true, pendingRequests: { revision: 9, requests: [item] } }, { source: 'http' });
  page.http(9, [item], true, generation);
  assert.deepEqual(page.pending(), []);
  page.sse(2, [item]);
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('Codex disconnection clears badges and notifications and starts another silent baseline', async t => {
  const h = harness(t), page = h.page(), item = request();
  page.begin(); page.sse(1, [item]);
  await tick();
  page.sse(2, [], false);
  await tick();
  assert.deepEqual(page.pending(), []);
  assert.equal(page.notifications[0].closed, true);
  assert.equal(h.locks.held.size, 0);
  assert.equal(page.api.permissionState().available, false);
  assert.match(page.api.permissionState().reason, /连接 Codex/);
  page.sse(3, [request('after-reconnect')]);
  await tick();
  assert.equal(page.notifications.length, 1);
  assert.deepEqual(page.pending(), [request('after-reconnect')]);
});

test('a bridge disconnect invalidates HTTP responses issued before it without repeatedly advancing the generation', async t => {
  const h = harness(t), page = h.page(), beforeDisconnect = request('old');
  page.begin();
  const issuedGeneration = page.api.generation();
  page.sse(1, [], false);
  assert.equal(page.api.generation(), issuedGeneration + 1);
  page.http(20, [beforeDisconnect], true, issuedGeneration);
  assert.deepEqual(page.pending(), []);
  assert.equal(page.api.permissionState().available, false);
  page.sse(1, [], false);
  page.sse(2, [], false);
  assert.equal(page.api.generation(), issuedGeneration + 1);
  page.sse(3, [request('restored')]);
  await tick();
  assert.equal(page.attempts, 0);
  assert.deepEqual(page.pending(), [request('restored')]);
});

test('an SSE reconnect invalidates same-revision offline HTTP responses issued while disconnected', async t => {
  const h = harness(t), page = h.page();
  page.begin();
  page.sse(1, [], false);
  const offlineGeneration = page.api.generation();
  page.sse(1, [], true);
  assert.equal(page.api.generation(), offlineGeneration + 1);
  assert.equal(page.api.permissionState().available, true);
  page.http(1, [], false, offlineGeneration);
  assert.equal(page.api.permissionState().available, true);
  assert.equal(page.api.generation(), offlineGeneration + 1);
  page.sse(2, [request()]);
  await tick();
  assert.equal(page.notifications.length, 1, 'stale offline HTTP cannot reset the recovered SSE baseline');
});

test('an HTTP reconnect also invalidates other offline responses before SSE confirms the same revision', async t => {
  const h = harness(t), page = h.page();
  page.begin();
  page.sse(1, [], false);
  const offlineGeneration = page.api.generation();
  page.http(1, [], true, offlineGeneration);
  assert.equal(page.api.generation(), offlineGeneration + 1);
  page.http(1, [], false, offlineGeneration);
  assert.equal(page.api.permissionState().available, true);
  page.sse(1, [], true);
  assert.equal(page.api.generation(), offlineGeneration + 1, 'SSE confirmation does not count as another transition');
  page.sse(2, [request()]);
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('connection transitions renew the visible lease even before the previous callback has acquired it', async t => {
  const h = harness(t), foreground = h.page(), background = h.page(), item = request();
  foreground.context.visibleThreadId = item.threadId;
  foreground.begin(); background.begin();
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 1);
  foreground.sse(1, [], false);
  foreground.sse(1, [], true);
  await tick();
  assert.equal(h.locks.count(visibleLock(item.threadId)), 1, 'the new generation owns a live visible lease');
  background.sse(1, [item]);
  await tick();
  assert.equal(h.notifications().length, 0);
});

test('initial connection snapshots preserve parallel HTTP generations in either arrival order', async t => {
  const h = harness(t);
  for (const connected of [true, false]) {
    for (const firstSource of ['http', 'sse']) {
      const page = h.page();
      page.api.streamOpen();
      const generation = page.api.generation();
      if (firstSource === 'http') page.http(0, [request()], connected, generation);
      else page.sse(0, [request()], connected);
      assert.equal(page.api.generation(), generation, 'a first baseline is not a connection transition');
      if (firstSource === 'http') page.sse(0, [request()], connected);
      else page.http(0, [request()], connected, generation);
      assert.equal(page.api.generation(), generation);
      assert.deepEqual(page.pending(), connected ? [request()] : []);
      page.api.streamOpen();
      const reopenedGeneration = page.api.generation();
      page.http(1, [], !connected, reopenedGeneration);
      assert.equal(page.api.generation(), reopenedGeneration, 'a prior stream cannot make the next initial baseline a transition');
    }
  }
  await tick();
  assert.equal(h.notifications().length, 0);
});

test('the sidebar can retrieve sanitized copies of pending summaries for conversations absent from loaded history', async t => {
  const h = harness(t), page = h.page();
  const first = request('visible', 'loaded-thread'), second = request('outside-list', 'unloaded-thread', 'question');
  page.begin([{ ...first, command: 'private command' }, { ...second, questions: ['private question'] }]);
  const summaries = page.api.pendingFor();
  assert.deepEqual(plain(summaries), [first, second]);
  summaries[0].threadId = 'mutated';
  summaries.pop();
  assert.deepEqual(plain(page.api.pendingFor()), [first, second]);
  assert.deepEqual(page.pending('unloaded-thread'), [second]);
});

test('an SSE transport error closes notifications and locks while retaining pending badges', async t => {
  const h = harness(t), page = h.page(), item = request();
  page.begin(); page.sse(1, [item]);
  await tick();
  page.api.streamClosed();
  await tick();
  assert.equal(page.notifications[0].closed, true);
  assert.equal(h.locks.held.size, 0);
  assert.deepEqual(page.pending(), [item]);
  assert.equal(page.api.permissionState().available, false);
  assert.match(page.api.permissionState().reason, /恢复通知连接/);
  page.sse(2);
  assert.deepEqual(page.pending(), [item], 'closed streams cannot accept late events');
});

test('stream reopen immediately reacquires the current visible conversation lease', async t => {
  const h = harness(t), page = h.page();
  page.context.visibleThreadId = 'thread-1';
  page.begin();
  await tick();
  assert.equal(h.locks.count(visibleLock('thread-1')), 1);
  page.api.streamOpen();
  await tick();
  assert.equal(h.locks.count(visibleLock('thread-1')), 1);
  assert.equal(h.broadcasts.length, 2);
});

test('permission is requested only by the explicit action and concurrent actions share its promise', async t => {
  const h = harness(t), page = h.page({ permission: 'default' }), permission = deferred();
  page.permissionBehavior = () => permission.promise;
  assert.equal(page.api.permissionState().available, null);
  await page.api.requestPermission();
  assert.equal(page.permissionCalls, 0, 'an unknown connection cannot prompt for permission');
  page.begin(); page.sse(1, [request()]);
  await tick();
  assert.equal(page.permissionCalls, 0);
  const first = page.api.requestPermission(), second = page.api.requestPermission();
  assert.equal(page.permissionCalls, 1, 'native permission request starts synchronously within the gesture');
  assert.equal(first, second);
  assert.equal(page.api.permissionState().requesting, true);
  page.permission = 'granted'; permission.resolve('granted');
  await first;
  assert.equal(page.api.permissionState().permission, 'granted');
  assert.equal(page.api.permissionState().requesting, false);
  assert.equal(page.attempts, 0, 'granting permission does not replay existing requests');
  await page.api.requestPermission();
  assert.equal(page.permissionCalls, 1);
  page.sse(2, [request(), request('new')]);
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('denied permission stays explicit without repeated browser prompts', async t => {
  const h = harness(t), page = h.page({ permission: 'default' });
  page.begin();
  page.permissionBehavior = () => { page.permission = 'denied'; return Promise.resolve('denied'); };
  await page.api.requestPermission();
  await page.api.requestPermission();
  page.sse(1, [request()]);
  await tick();
  assert.equal(page.permissionCalls, 1);
  assert.equal(page.attempts, 0);
  assert.equal(page.api.permissionState().supported, true);
  assert.equal(page.api.permissionState().available, true);
  assert.equal(page.api.permissionState().permission, 'denied');
  assert.match(page.api.permissionState().reason, /浏览器已阻止/);
});

test('permission rejection and synchronous failure leave an honest retryable state', async t => {
  for (const behavior of [() => Promise.reject(new Error('cancelled')), () => { throw new Error('blocked'); }]) {
    const h = harness(t), page = h.page({ permission: 'default' });
    page.begin(); page.permissionBehavior = behavior;
    const state = await page.api.requestPermission();
    assert.equal(state.permission, 'default');
    assert.equal(state.requesting, false);
    assert.match(state.reason, /未能完成授权/);
    assert.equal(page.permissionCalls, 1);
    page.permissionBehavior = () => { page.permission = 'granted'; return Promise.resolve('granted'); };
    await page.api.requestPermission();
    assert.equal(page.permissionCalls, 2);
    assert.match(page.api.permissionState().reason, /浏览器已允许/);
  }
});

test('mobile Notification construction failure keeps badges and disables further attempts', async t => {
  const h = harness(t), page = h.page({ constructError: new TypeError('Illegal constructor. Use ServiceWorkerRegistration.showNotification().') });
  page.begin(); page.sse(1, [request()]);
  await tick();
  assert.equal(page.attempts, 1);
  assert.equal(page.api.permissionState().supported, false);
  assert.match(page.api.permissionState().reason, /无法显示系统通知/);
  assert.deepEqual(page.pending(), [request()]);
  assert.equal(h.locks.held.size, 0);
  page.sse(2, [request(), request('second')]);
  await tick();
  assert.equal(page.attempts, 1);
  assert.equal(page.pending().length, 2);
});

test('missing browser APIs and insecure contexts retain pending badges and explain the fallback', async t => {
  for (const options of [{ notification: false }, { locks: false }, { channel: false }, { secure: false }]) {
    const h = harness(t), page = h.page(options);
    page.begin(); page.sse(1, [request()]);
    await tick();
    const state = page.api.permissionState();
    assert.equal(state.supported, false);
    assert.equal(state.available, true, 'backend capability remains distinct from browser support');
    assert.match(state.reason, /当前浏览器/);
    assert.deepEqual(page.pending(), [request()]);
    assert.equal(page.permissionCalls, 0);
    assert.equal(page.attempts, 0);
  }
});

test('an old backend without a pending summary cannot appear notification-ready after browser permission was granted', async t => {
  const h = harness(t), page = h.page();
  page.api.streamOpen();
  page.api.updateStatus({ connected: true }, { source: 'sse' });
  const state = page.api.permissionState();
  assert.equal(state.supported, true);
  assert.equal(state.permission, 'granted');
  assert.equal(state.available, false);
  assert.match(state.reason, /当前连接暂不支持系统通知/);
  assert.deepEqual(page.pending(), []);
  await page.api.requestPermission();
  assert.equal(page.permissionCalls, 0);
});

test('pagehide cancels deferred delivery; pageshow waits for a new silent stream baseline', async t => {
  const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery(), item = request();
  page.begin(); page.sse(1, [item]);
  await tick();
  page.event('pagehide');
  query.resolve();
  await tick();
  assert.equal(page.attempts, 0);
  assert.equal(h.locks.held.size, 0);
  assert.deepEqual(page.pending(), [item]);
  page.event('pageshow');
  page.sse(2, [request('late')]);
  assert.deepEqual(page.pending(), [item]);
  page.api.streamOpen(); page.sse(3, [item]);
  await tick();
  assert.equal(page.attempts, 0);
  page.sse(4, [item, request('new')]);
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('notifications and summaries exclude request bodies and never use persistent storage', async t => {
  const h = harness(t), page = h.page();
  page.context.threadName = threadId => threadId === 'thread-1' ? '工作会话' : '   ';
  page.begin();
  page.sse(1, [
    { ...request(), reason: 'private command rationale', command: 'private command' },
    { ...request('question', 'thread-2', 'question'), questions: ['private question'], answers: ['private answer'] },
    { id: 'invalid', threadId: 'thread-1', kind: 'other', body: 'private body' },
  ]);
  await tick();
  assert.deepEqual(page.pending(), [request()]);
  assert.deepEqual(page.pending('thread-2'), [request('question', 'thread-2', 'question')]);
  assert.deepEqual(page.notifications.map(notification => ({ title: notification.title, ...notification.options })), [
    { title: '需要审批', body: '工作会话', tag: 'agents-request-request-1' },
    { title: '需要你回答', body: '未命名对话', tag: 'agents-request-question' },
  ]);
  assert.equal(page.storageCalls, 0);
  assert.deepEqual(h.broadcasts, []);
  const summary = page.api.pendingFor('thread-1');
  summary[0].kind = 'changed';
  assert.deepEqual(page.pending(), [request()], 'consumers cannot mutate the authoritative summary');
});

test('click focuses the page and awaits navigation without resolving or dismissing the pending request', async t => {
  const h = harness(t), page = h.page(), opened = deferred(), item = request();
  page.openBehavior = () => opened.promise;
  page.begin(); page.sse(1, [item]);
  await tick();
  const notification = page.notifications[0], click = notification.click();
  assert.equal(notification.closed, true);
  assert.equal(page.focused, 1);
  assert.deepEqual(page.opened, [item.threadId]);
  assert.deepEqual(page.pending(), [item]);
  assert.equal(h.locks.count(requestLock(item.id)), 1);
  opened.resolve();
  await click;
  page.sse(2);
  await tick();
  await notification.click();
  assert.equal(page.opened.length, 1, 'a resolved notification cannot navigate later');
});

test('notification click absorbs focus or navigation failures without losing pending state', async t => {
  for (const options of [{ focusError: new Error('focus blocked') }, {}]) {
    const h = harness(t), page = h.page(options);
    page.openBehavior = () => Promise.reject(new Error('navigation failed'));
    page.begin(); page.sse(1, [request()]);
    await tick();
    await assert.doesNotReject(page.notifications[0].click());
    assert.deepEqual(page.pending(), [request()]);
  }
});

test('preference and external permission changes close current notifications without replaying them', async t => {
  const h = harness(t), page = h.page(), approval = request(), question = request('question', 'thread-1', 'question');
  page.begin(); page.sse(1, [approval, question]);
  await tick();
  assert.equal(page.notifications.length, 2);
  page.context.preferences.approval = false;
  page.api.contextChanged();
  assert.equal(page.notifications[0].closed, true);
  assert.equal(page.notifications[1].closed, false);
  page.permission = 'denied';
  const changes = page.changes;
  page.api.contextChanged();
  assert.equal(page.notifications[1].closed, true);
  assert.ok(page.changes > changes, 'external permission changes refresh settings');
  page.permission = 'granted'; page.context.preferences.approval = true;
  page.api.contextChanged(); page.sse(2, [approval, question]);
  await tick();
  assert.equal(page.notifications.length, 2);
  assert.deepEqual(page.pending(), [approval, question]);
});

test('disabling an approval preference before its query returns also suppresses the in-flight candidate', async t => {
  const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
  page.begin(); page.sse(1, [request()]);
  await tick();
  page.context.preferences.approval = false; page.api.contextChanged();
  page.context.preferences.approval = true; page.api.contextChanged();
  query.resolve();
  await tick();
  assert.equal(page.attempts, 0);
  assert.equal(h.locks.count(requestLock('request-1')), 1);
});

test('synchronous lock failure, query rejection, channel failure and native errors degrade without leaking locks', async t => {
  for (const failure of ['request', 'query', 'channel', 'broadcast', 'native']) {
    const h = harness(t), page = h.page(failure === 'channel' ? { channelError: new Error('unsupported') }
      : failure === 'broadcast' ? { broadcastError: new Error('closed') } : {});
    page.begin();
    if (failure === 'request') h.locks.failRequest = new TypeError('invalid option');
    if (failure === 'query') h.locks.failQuery = new Error('query failed');
    if (failure === 'broadcast') { page.context.visibleThreadId = 'other'; page.api.contextChanged(); }
    assert.doesNotThrow(() => page.sse(1, [request()]));
    await tick();
    if (failure === 'native') { page.notifications[0].error(); await tick(); }
    assert.equal(page.api.permissionState().supported, false, failure);
    assert.deepEqual(page.pending(), [request()]);
    assert.equal(h.locks.held.size, 0);
  }
});

test('a synchronous visible-lock failure is contained and retains the side-bar summary', async t => {
  const h = harness(t), page = h.page();
  page.begin();
  h.locks.failRequest = new Error('locks not available');
  page.context.visibleThreadId = 'thread-1';
  assert.doesNotThrow(() => page.api.contextChanged());
  page.sse(1, [request()]);
  await tick();
  assert.equal(page.api.permissionState().supported, false);
  assert.deepEqual(page.pending(), [request()]);
  assert.equal(page.attempts, 0);
});

test('completion capability is separate from pending requests, browser permission and transport readiness', async t => {
  const h = harness(t), legacy = h.page({ completionSupported: false }), page = h.page();
  assert.equal(page.api.permissionState().completionAvailable, null);
  legacy.begin(); page.begin();
  assert.equal(legacy.api.permissionState().available, true);
  assert.equal(legacy.api.permissionState().completionAvailable, false);
  assert.equal(page.api.permissionState().completionAvailable, true);
  legacy.complete();
  await tick();
  assert.equal(legacy.attempts, 0);
  page.complete();
  await tick();
  page.completionSupported = false; page.sse(1);
  assert.equal(page.api.permissionState().available, true);
  assert.equal(page.api.permissionState().completionAvailable, false);
  assert.equal(page.notifications[0].closed, true);
  page.completionSupported = true; page.sse(2);
  page.api.streamClosed();
  assert.equal(page.api.permissionState().completionAvailable, false);
  assert.match(page.api.permissionState().reason, /恢复通知连接/);
  page.api.streamOpen();
  assert.equal(page.api.permissionState().completionAvailable, null);
});

test('only a valid fresh derived SSE event can create a completion reminder', async t => {
  const h = harness(t), page = h.page();
  page.complete();
  page.begin();
  page.http(1);
  page.api.updateStatus({ connected: true, completionNotificationsSupported: true,
    pendingRequests: { revision: 2, requests: [] }, completedTurns: [completed().params] }, { source: 'sse' });
  page.api.handleEvent({ method: 'turn/completed', params: { threadId: 'thread-1', turn: { id: 'turn-1', status: 'completed' } } });
  for (const params of [null, {}, { threadId: 'thread-1', turnId: 'turn-1', status: 'inProgress' },
    { threadId: '', turnId: 'turn-1', status: 'completed' }, { threadId: 'thread-1', turnId: 1, status: 'failed' }]) {
    page.api.handleEvent({ method: 'workbench/turn-completed', params });
  }
  await tick();
  assert.equal(page.attempts, 0);
  page.complete();
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('pages deliver one reminder per terminal turn and keep its lease after dismissal', async t => {
  const h = harness(t), first = h.page(), second = h.page();
  first.begin(); second.begin();
  first.complete(); second.complete();
  await tick();
  assert.equal(h.notifications().length, 1);
  assert.equal(h.locks.count(completionLock()), 1);
  h.notifications()[0].close();
  first.complete(); second.complete();
  first.api.contextChanged(); second.api.contextChanged();
  await tick();
  assert.equal(h.notifications().length, 1);
  assert.equal(h.locks.count(completionLock()), 1);
});

test('all terminal outcomes use the conversation title and a fixed private-content-free body', async t => {
  const h = harness(t), page = h.page();
  page.context.threadName = id => id === 'unnamed' ? ' ' : '研究进展';
  page.begin();
  for (const status of ['completed', 'failed', 'interrupted']) {
    page.api.handleEvent({ ...completed(status, 'turn-1', status),
      params: { ...completed(status, 'turn-1', status).params, command: 'private command',
        reason: 'private reason', lastAgentMessage: 'private response', question: 'private question', files: ['private file'] } });
  }
  page.complete('unnamed');
  await tick();
  assert.deepEqual(page.notifications.map(notification => [notification.title, notification.options.body]), [
    ['研究进展', 'Codex 已结束本轮回复。'], ['研究进展', 'Codex 已结束本轮回复。'],
    ['研究进展', 'Codex 已结束本轮回复。'], ['本轮已结束', 'Codex 已结束本轮回复。'],
  ]);
  assert.equal(page.storageCalls, 0);
  assert.deepEqual(h.broadcasts, []);
});

test('completion defaults to unfocused and its off setting leaves approvals and questions enabled', async t => {
  const h = harness(t), focused = h.page(), disabled = h.page();
  delete focused.context.preferences.completion;
  focused.context.windowFocused = true;
  focused.context.activeThreadId = 'other-thread';
  focused.begin();
  await tick();
  focused.complete();
  await tick();
  assert.equal(focused.attempts, 0);
  focused.context.windowFocused = false; focused.api.contextChanged();
  disabled.context.preferences.completion = 'off'; disabled.begin();
  disabled.complete('disabled-thread');
  disabled.sse(1, [request(), request('question', 'thread-2', 'question')]);
  await tick();
  assert.deepEqual(disabled.notifications.map(notification => notification.title), ['需要审批', '需要你回答']);
});

test('a focused window showing another conversation or settings suppresses completion in every page', async t => {
  const h = harness(t), background = h.page(), foreground = h.page();
  foreground.context.windowFocused = true;
  foreground.context.activeThreadId = 'other-thread';
  foreground.context.visibleThreadId = null;
  background.begin(); foreground.begin();
  await tick();
  background.complete(); foreground.complete();
  await tick();
  assert.equal(h.notifications().length, 0);
  assert.equal(h.locks.count(completionLock()), 1);
  foreground.context.windowFocused = false; foreground.api.contextChanged();
  background.complete(); foreground.complete();
  await tick();
  assert.equal(h.notifications().length, 0, 'losing focus does not replay the suppressed terminal');
  background.complete('thread-1', 'turn-2'); foreground.complete('thread-1', 'turn-2');
  await tick();
  assert.equal(h.notifications().length, 1);
});

test('a focused page retains its attention lease while its own SSE connection is recovering', async t => {
  const h = harness(t), background = h.page(), foreground = h.page();
  foreground.context.windowFocused = true;
  foreground.context.activeThreadId = 'other-thread';
  background.begin(); foreground.begin();
  await tick();
  foreground.api.streamClosed();
  background.complete();
  await tick();
  assert.equal(h.notifications().length, 0);
});

test('always reminders survive unchanged renders and dialog visibility changes in the focused conversation', async t => {
  const h = harness(t), page = h.page();
  page.context.preferences.completion = 'always';
  page.context.windowFocused = true;
  page.context.activeThreadId = 'thread-1'; page.context.visibleThreadId = 'thread-1';
  page.begin();
  await tick();
  page.complete();
  await tick();
  const notification = page.notifications[0], calls = h.locks.calls.length, broadcasts = h.broadcasts.length;
  for (let i = 0; i < 5; i++) page.api.contextChanged();
  page.context.visibleThreadId = null; page.api.contextChanged();
  page.context.visibleThreadId = 'thread-1'; page.api.contextChanged();
  await tick();
  assert.equal(notification.closed, false);
  assert.equal(h.broadcasts.filter(item => item.payload.type === 'attention').length, 1);
  assert.equal(h.locks.calls.length, calls + 1, 'only the pending-request visible lease is reacquired after the dialog');
  assert.equal(h.broadcasts.length, broadcasts + 1);
});

test('navigating back to a conversation closes its always reminder even when the window is unfocused', async t => {
  const h = harness(t), page = h.page();
  page.context.preferences.completion = 'always'; page.context.activeThreadId = 'thread-1';
  page.begin();
  await tick();
  page.complete();
  await tick();
  const notification = page.notifications[0];
  page.context.activeThreadId = 'other-thread'; page.api.contextChanged();
  assert.equal(notification.closed, false);
  page.context.activeThreadId = 'thread-1'; page.api.contextChanged();
  assert.equal(notification.closed, true);
  page.complete();
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('refocusing closes only reminders for the active conversation, including always reminders', async t => {
  const h = harness(t), page = h.page();
  page.context.preferences.completion = 'always'; page.context.activeThreadId = 'thread-1';
  page.begin();
  await tick();
  page.complete(); page.complete('other-thread');
  await tick();
  page.context.windowFocused = true; page.api.contextChanged();
  assert.equal(page.notifications[0].closed, true);
  assert.equal(page.notifications[1].closed, false);
});

test('navigation and refocus in another page withdraw an existing completion reminder', async t => {
  for (const focus of [false, true]) {
    const h = harness(t), background = h.page(), foreground = h.page();
    background.context.preferences.completion = 'always';
    foreground.context.preferences.completion = 'always';
    if (focus) foreground.context.activeThreadId = 'thread-1';
    background.begin(); foreground.begin();
    await tick();
    background.complete(); foreground.complete();
    await tick();
    const notification = h.notifications()[0];
    foreground.context.activeThreadId = 'thread-1';
    foreground.context.windowFocused = focus;
    foreground.api.contextChanged();
    await tick();
    assert.equal(notification.closed, true);
  }
});

test('an earlier delayed attention broadcast cannot withdraw a newer always reminder', async t => {
  const h = harness(t), background = h.page(), foreground = h.page();
  background.context.preferences.completion = 'always'; foreground.context.preferences.completion = 'always';
  background.begin(); foreground.begin();
  const broadcast = h.pauseNextBroadcast();
  foreground.context.activeThreadId = 'thread-1'; foreground.context.windowFocused = true;
  foreground.api.contextChanged();
  await tick();
  background.complete(); foreground.complete();
  await tick();
  const notification = h.notifications()[0];
  broadcast.resolve();
  await tick();
  assert.equal(notification.closed, false);
  foreground.context.windowFocused = false; foreground.api.contextChanged();
  foreground.context.windowFocused = true; foreground.api.contextChanged();
  await tick();
  assert.equal(notification.closed, true, 'a later refocus has a distinct native lease');
});

test('an older attention broadcast arriving during the initial query cannot swallow an always reminder', async t => {
  const h = harness(t), background = h.page(), foreground = h.page();
  background.context.preferences.completion = 'always';
  background.begin(); foreground.begin();
  const broadcast = h.pauseNextBroadcast();
  foreground.context.activeThreadId = 'thread-1'; foreground.context.windowFocused = true;
  foreground.api.contextChanged();
  await tick();
  const query = h.locks.pauseNextQuery();
  background.complete();
  await tick();
  assert.equal(h.locks.count(completionLock()), 1);
  broadcast.resolve();
  await tick();
  assert.equal(background.attempts, 0, 'the initial delivery query is still pending');
  query.resolve();
  await tick();
  assert.equal(background.notifications.length, 1);
  assert.equal(background.notifications[0].closed, false);
});

test('an attention query from an old stream cannot withdraw a new stream completion', async t => {
  const h = harness(t), background = h.page(), foreground = h.page();
  background.context.preferences.completion = 'always'; foreground.context.preferences.completion = 'always';
  background.begin(); foreground.begin();
  background.complete();
  await tick();
  const query = h.locks.pauseNextQuery();
  foreground.context.activeThreadId = 'thread-1'; foreground.context.windowFocused = true;
  foreground.api.contextChanged();
  await tick();
  background.api.streamClosed(); background.begin();
  background.complete('thread-1', 'turn-2');
  await tick();
  assert.equal(background.notifications.length, 2);
  query.resolve();
  await tick();
  assert.equal(background.notifications[1].closed, false);
});

test('starting a newer turn cancels a pending completion query and ignores the older derived terminal', async t => {
  const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
  page.begin(); page.complete();
  await tick();
  page.api.handleEvent({ method: 'turn/started', params: { threadId: 'thread-1', turn: { id: 'turn-2' } } });
  page.complete();
  query.resolve();
  await tick();
  assert.equal(page.attempts, 0);
  assert.equal(h.locks.count(completionLock()), 0);
  page.complete('thread-1', 'turn-2');
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('snapshot-observed running turns can complete after a previous started-observed terminal without new started events', async t => {
  const h = harness(t), page = h.page();
  page.begin();
  page.api.handleEvent({ method: 'turn/started', params: { threadId: 'thread-1', turn: { id: 'turn-1' } } });
  page.complete();
  await tick();
  assert.equal(page.notifications.length, 1);
  // The bridge can observe a running turn through a read-only thread snapshot.
  // That HTTP response does not dispatch a turn/started to this controller.
  for (const [index, turnId] of ['turn-2', 'turn-3'].entries()) {
    page.api.handleEvent({ method: 'turn/completed', params: { threadId: 'thread-1', turn: { id: turnId, status: 'completed' } } });
    await tick();
    assert.equal(page.notifications.length, index + 1, 'the raw terminal does not create a reminder');
    page.complete('thread-1', turnId);
    await tick();
    assert.equal(page.notifications.length, index + 2, 'the fresh verified terminal creates a new reminder');
    page.complete('thread-1', turnId);
    await tick();
    assert.equal(page.notifications.length, index + 2, 'the current terminal remains deduplicated');
    assert.equal(h.locks.count(completionLock('thread-1', turnId)), 1);
  }
  assert.equal(page.notifications.length, 3);
  assert.equal(page.notifications[0].closed, true);
  assert.equal(page.notifications[1].closed, true);
  assert.equal(page.notifications[2].closed, false);
  assert.equal(h.locks.count(completionLock()), 0);
  assert.equal(h.locks.count(completionLock('thread-1', 'turn-2')), 0);
});

test('raw pending requests, active status and archived or closed metadata revoke before the next status summary', async t => {
  const events = [
    { method: 'workbench/request', params: { id: 'new-request', method: 'item/tool/requestUserInput',
      params: { threadId: 'thread-1', questions: ['private question'] } } },
    { method: 'thread/status/changed', params: { threadId: 'thread-1', status: { type: 'active', activeFlags: [] } } },
    { method: 'thread/archived', params: { threadId: 'thread-1' } },
    { method: 'thread/closed', params: { threadId: 'thread-1' } },
  ];
  for (const event of events) {
    for (const waiting of [false, true]) {
      const h = harness(t), page = h.page(), query = waiting ? h.locks.pauseNextQuery() : null;
      page.begin(); page.complete();
      await tick();
      page.api.handleEvent(event);
      query?.resolve();
      await tick();
      assert.equal(page.notifications.filter(notification => !notification.closed).length, 0);
      assert.deepEqual(page.pending(), [], 'raw events never fabricate the authoritative pending summary');
      page.complete();
      await tick();
      assert.equal(page.notifications.length, waiting ? 0 : 1);
      assert.equal(page.storageCalls, 0);
    }
  }
});

test('idle tail frames, unrelated metadata and activity in another conversation retain the current reminder', async t => {
  const h = harness(t), page = h.page();
  page.begin(); page.complete();
  await tick();
  for (const event of [
    { method: 'thread/status/changed', params: { threadId: 'thread-1', status: { type: 'idle' } } },
    { method: 'thread/unarchived', params: { threadId: 'thread-1' } },
    { method: 'thread/name/updated', params: { threadId: 'thread-1', threadName: '新标题' } },
    { method: 'thread/status/changed', params: { threadId: 'other-thread', status: { type: 'active', activeFlags: [] } } },
    { method: 'workbench/request', params: { id: 'other-request', params: { threadId: 'other-thread' } } },
  ]) page.api.handleEvent(event);
  await tick();
  assert.equal(page.notifications[0].closed, false);
});

test('queue and goal changes revoke visible and asynchronous completion candidates without replay', async t => {
  for (const method of ['thread/queue/changed', 'thread/goal/updated', 'thread/goal/cleared']) {
    for (const waiting of [false, true]) {
      const h = harness(t), page = h.page(), query = waiting ? h.locks.pauseNextQuery() : null;
      page.begin(); page.complete();
      await tick();
      page.api.handleEvent({ method, params: { threadId: 'thread-1' } });
      query?.resolve();
      await tick();
      assert.equal(page.notifications.filter(notification => !notification.closed).length, 0);
      page.complete();
      await tick();
      assert.equal(page.notifications.length, waiting ? 0 : 1);
    }
  }
});

test('new pending requests revoke completion candidates from either HTTP or SSE without clearing badges', async t => {
  for (const source of ['http', 'sse']) {
    for (const waiting of [false, true]) {
      const h = harness(t), page = h.page(), query = waiting ? h.locks.pauseNextQuery() : null;
      page.context.preferences.approval = false;
      page.begin(); page.complete();
      await tick();
      page[source](1, [request()]);
      query?.resolve();
      await tick();
      assert.equal(page.notifications.filter(notification => !notification.closed).length, 0);
      assert.deepEqual(page.pending(), [request()]);
      page[source](2);
      page.complete();
      await tick();
      assert.equal(page.notifications.length, waiting ? 0 : 1);
    }
  }
});

test('a completion arriving after a known pending request is suppressed without affecting that request', async t => {
  const h = harness(t), page = h.page();
  page.begin([request()]);
  page.complete();
  await tick();
  assert.equal(page.attempts, 0);
  assert.deepEqual(page.pending(), [request()]);
  page.sse(1); page.complete();
  await tick();
  assert.equal(page.attempts, 0);
});

test('a newer terminal survives an older cancelled query finishing later', async t => {
  const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
  page.begin(); page.complete();
  await tick();
  page.api.handleEvent({ method: 'turn/started', params: { threadId: 'thread-1', turn: { id: 'turn-2' } } });
  page.complete('thread-1', 'turn-2');
  await tick();
  query.resolve();
  await tick();
  assert.equal(page.notifications.length, 1);
  assert.equal(page.notifications[0].closed, false);
  assert.equal(h.locks.count(completionLock('thread-1', 'turn-2')), 1);
});

test('rejected retired queries and native error callbacks cannot disable notifications in a new stream', async t => {
  for (const kind of ['completion', 'pending']) {
    const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
    page.begin();
    if (kind === 'completion') page.complete();
    else page.sse(1, [request()]);
    await tick();
    page.api.streamClosed(); page.begin();
    page.complete('thread-1', 'turn-2');
    await tick();
    query.reject(new Error('retired query failed'));
    await tick();
    assert.equal(page.api.permissionState().supported, true);
    assert.equal(page.notifications[0].closed, false);
  }
  const h = harness(t), page = h.page();
  page.begin(); page.complete();
  await tick();
  const retired = page.notifications[0];
  page.api.streamClosed(); page.begin(); page.complete('thread-1', 'turn-2');
  await tick();
  retired.error();
  assert.equal(page.api.permissionState().supported, true);
  assert.equal(page.notifications[1].closed, false);
});

test('stream errors, bridge disconnects and pagehide cancel deferred completions and never replay status history', async t => {
  for (const disconnect of ['stream', 'bridge', 'pagehide']) {
    const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
    page.begin(); page.complete();
    await tick();
    if (disconnect === 'stream') page.api.streamClosed();
    else if (disconnect === 'bridge') page.sse(1, [], false);
    else page.event('pagehide');
    query.resolve();
    await tick();
    assert.equal(page.attempts, 0);
    assert.equal(h.locks.count(completionLock()), 0);
    page.complete();
    if (disconnect === 'pagehide') page.event('pageshow');
    page.api.streamOpen(); page.http(2); page.sse(2);
    await tick();
    assert.equal(page.attempts, 0);
    page.complete('thread-1', 'turn-2');
    await tick();
    assert.equal(page.notifications.length, 1);
  }
});

test('completion permission is explicit and granting it never replays earlier terminals', async t => {
  const h = harness(t), page = h.page({ permission: 'default' });
  page.begin(); page.complete();
  await tick();
  assert.equal(page.permissionCalls, 0);
  await page.api.requestPermission();
  page.complete();
  await tick();
  assert.equal(page.permissionCalls, 1);
  assert.equal(page.attempts, 0);
  page.complete('thread-1', 'turn-2');
  await tick();
  assert.equal(page.notifications.length, 1);
});

test('completion preference and permission changes cancel candidates without rescheduling them', async t => {
  for (const change of ['off', 'permission']) {
    const h = harness(t), page = h.page(), query = h.locks.pauseNextQuery();
    page.begin(); page.complete();
    await tick();
    if (change === 'off') page.context.preferences.completion = 'off';
    else page.permission = 'denied';
    page.api.contextChanged();
    page.context.preferences.completion = 'always'; page.permission = 'granted'; page.api.contextChanged();
    query.resolve();
    await tick();
    assert.equal(page.attempts, 0);
    page.complete();
    await tick();
    assert.equal(page.attempts, 0);
  }
});

test('completion click focuses and awaits the original conversation; revoked notifications cannot navigate', async t => {
  const h = harness(t), page = h.page(), opened = deferred();
  page.openBehavior = () => opened.promise;
  page.begin(); page.complete();
  await tick();
  const notification = page.notifications[0], click = notification.click();
  assert.equal(page.focused, 1);
  assert.deepEqual(page.opened, ['thread-1']);
  assert.equal(notification.closed, true);
  opened.resolve(); await click;
  page.complete('thread-1', 'turn-2');
  await tick();
  page.api.handleEvent({ method: 'turn/started', params: { threadId: 'thread-1', turn: { id: 'turn-3' } } });
  await page.notifications[1].click();
  assert.equal(page.opened.length, 1);
  assert.equal(page.storageCalls, 0);
});

test('mobile completion construction failure releases its claims and keeps an honest fallback', async t => {
  const h = harness(t), page = h.page({ constructError: new TypeError('Illegal constructor') });
  page.begin(); page.complete();
  await tick();
  assert.equal(page.attempts, 1);
  assert.equal(page.api.permissionState().supported, false);
  assert.equal(page.api.permissionState().completionAvailable, true);
  assert.equal(h.locks.held.size, 0);
  page.complete('thread-1', 'turn-2');
  await tick();
  assert.equal(page.attempts, 1);
});
