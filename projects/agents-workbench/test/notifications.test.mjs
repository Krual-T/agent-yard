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
      context: { visibleThreadId: null, preferences: { approval: true, question: true }, threadName: id => `会话 ${id}` },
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
    result.sse = (revision, requests = [], connected = true) => result.api.updateStatus({ connected, pendingRequests: { revision, requests } }, { source: 'sse' });
    result.http = (revision, requests = [], connected = true, generation = result.api.generation()) => result.api.updateStatus({ connected, pendingRequests: { revision, requests } }, { source: 'http', generation });
    result.begin = (requests = [], revision = 0) => { result.api.streamOpen(); result.sse(revision, requests); };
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
  assert.match(state.reason, /当前连接暂不支持待处理通知/);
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
