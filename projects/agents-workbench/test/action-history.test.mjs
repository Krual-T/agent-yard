import test from 'node:test';
import assert from 'node:assert/strict';
import { createActionHistory, actionHistoryShortcut } from '../public/action-history.mjs';

const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
function harness(t) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const elements = new Map(), calls = [], notices = [];
  let connected = true, blocked = false, selected = 'thread', response, navigation = async id => { selected = id; return true; };
  const $ = id => { if (!elements.has(id)) elements.set(id, { listeners: new Map(), addEventListener(type, fn) { this.listeners.set(type, fn); } }); return elements.get(id); };
  const history = createActionHistory({ $, available: () => connected && !blocked, canCheck: () => connected,
    navigate: id => navigation(id), showNotice: text => notices.push(text) });
  function add(id = 'remove-1', threadId = 'thread', status = 'removed') {
    let revision = 1;
    return history.add({ id, threadId,
      async transition(side, value) { calls.push({ id, threadId, side, revision: value }); return response ?? { id, status: side === 'undo' ? 'restored' : 'removed', revision: ++revision, expiresAt: Date.now() + 60_000 }; },
      async check() { calls.push({ id, check: true }); return response; },
    }, { id, status, revision: 1, expiresAt: Date.now() + 60_000 });
  }
  return { $, history, calls, notices, add, get selected() { return selected; }, set response(value) { response = value; },
    set blocked(value) { blocked = value; history.sync(); },
    set connected(value) { connected = value; history.sync(); }, set navigate(fn) { navigation = fn; } };
}

test('Undo and Redo use application order and navigate to the original chat', async t => {
  const h = harness(t); h.add('A', 'first'); h.add('B', 'second');
  assert.equal(h.history.can('undo'), true);
  await h.history.run('undo'); assert.equal(h.selected, 'second');
  await h.history.run('undo'); assert.equal(h.selected, 'first');
  await h.history.run('redo'); await h.history.run('redo');
  assert.deepEqual(h.calls.map(call => [call.id, call.side]), [['B', 'undo'], ['A', 'undo'], ['A', 'redo'], ['B', 'redo']]);
  assert.equal(h.history.can('redo'), false);
});

test('a pending editor can gate mutations while its action receipt remains available to read', async t => {
  const h = harness(t); h.add('uncertain-edit', 'thread', 'unknown'); h.blocked = true;
  assert.equal(h.history.can('undo'), false); assert.equal(h.$('action-history-check').disabled, false);
  h.response = { status: 'removed', revision: 1, expiresAt: 61_000 };
  await h.$('action-history-check').listeners.get('click')();
  assert.deepEqual(h.calls, [{ id: 'uncertain-edit', check: true }]);
  assert.equal(h.history.can('undo'), false); h.blocked = false; assert.equal(h.history.can('undo'), true);
});

test('double activation performs once and a new committed action invalidates Redo', async t => {
  const h = harness(t); h.add(); const result = deferred(); h.response = result.promise;
  const undo = h.history.run('undo');
  assert.equal(await h.history.run('undo'), false);
  result.resolve({ status: 'restored', revision: 2, expiresAt: 61_000 }); await undo;
  assert.equal(h.calls.length, 1); assert.equal(h.history.can('redo'), true);
  h.add('new'); assert.equal(h.history.can('redo'), false);
});

test('unknown action blocks mutations, and a read-only receipt recovers a lost HTTP response', async t => {
  const h = harness(t); h.add('older'); h.add('unknown', 'thread', 'unknown');
  assert.equal(h.history.can('undo'), false);
  assert.equal(h.$('action-history-check').hidden, false);
  h.response = { status: 'removed', revision: 1, expiresAt: 61_000 };
  await h.$('action-history-check').listeners.get('click')();
  assert.equal(h.history.can('undo'), true);
  assert.deepEqual(h.calls, [{ id: 'unknown', check: true }]);
});

test('a confirmed unknown action invalidates an older Redo branch', async t => {
  const h = harness(t); h.add('A'); await h.history.run('undo'); h.add('B', 'thread', 'unknown');
  assert.equal(h.history.can('redo'), false);
  h.response = { status: 'removed', revision: 1, expiresAt: 61_000 };
  await h.$('action-history-check').listeners.get('click')();
  assert.equal(h.history.can('redo'), false);
});

test('a rejected unknown new action makes the earlier Redo branch available again', async t => {
  const h = harness(t); h.add('A'); await h.history.run('undo'); h.add('B', 'thread', 'unknown');
  assert.equal(await h.history.run('redo'), false);
  h.response = { status: 'rejected' }; await h.$('action-history-check').listeners.get('click')();
  assert.equal(h.history.can('redo'), true);
});

test('an unresolved new action timing out invalidates the earlier Redo branch', async t => {
  const h = harness(t); h.add('A');
  h.response = { status: 'restored', revision: 2, expiresAt: Date.now() + 1_800_000 };
  await h.history.run('undo'); h.response = undefined; t.mock.timers.tick(1000);
  h.add('B', 'thread', 'unknown'); t.mock.timers.tick(60_000);
  assert.equal(h.history.can('redo'), false); assert.equal(h.history.can('undo'), false);
});

test('uncertain Undo keeps its side until a read-only receipt confirms restoration', async t => {
  const h = harness(t); h.add(); h.response = Promise.reject(Object.assign(new Error('lost'), { uncertain: true }));
  await h.history.run('undo'); assert.equal(h.history.can('undo'), false); assert.equal(h.history.can('redo'), false);
  h.response = { status: 'restored', revision: 2, expiresAt: 61_000 };
  await h.$('action-history-check').listeners.get('click')();
  assert.equal(h.history.can('redo'), true);
});

test('expiry and disconnect disable controls; dismiss retains the command history', async t => {
  const h = harness(t); h.add(); h.connected = false;
  assert.equal(h.history.can('undo'), false); assert.equal(h.$('action-history-undo').disabled, true);
  h.connected = true; h.$('action-history-dismiss').listeners.get('click')();
  assert.equal(h.$('action-toast').hidden, true); assert.equal(h.history.can('undo'), true);
  t.mock.timers.tick(60_000);
  assert.equal(h.history.can('undo'), false); assert.equal(h.$('action-toast').hidden, true);
});

test('navigation cancelled by a newer selection preserves the action without a native mutation', async t => {
  const h = harness(t); h.add(); h.navigate = async () => false;
  assert.equal(await h.history.run('undo'), false); assert.equal(h.calls.length, 0); assert.equal(h.history.can('undo'), true);
});

test('successful transition after the old deadline receives its new lifetime', async t => {
  const h = harness(t); h.add(); const result = deferred(); h.response = result.promise;
  const undo = h.history.run('undo'); t.mock.timers.tick(70_000);
  result.resolve({ status: 'restored', revision: 2, expiresAt: Date.now() + 60_000 }); await undo;
  assert.equal(h.history.can('redo'), true); t.mock.timers.tick(60_000); assert.equal(h.history.can('redo'), false);
});

test('global shortcuts defer to editable fields, terminals, IME, repeat and other modifiers', () => {
  const key = { key: 'z', ctrlKey: true, target: { closest: () => null } };
  assert.equal(actionHistoryShortcut(key), 'undo');
  assert.equal(actionHistoryShortcut({ ...key, shiftKey: true }), 'redo');
  assert.equal(actionHistoryShortcut({ ...key, key: 'y' }), 'redo');
  const command = { ...key, ctrlKey: false, metaKey: true };
  assert.equal(actionHistoryShortcut(command, true), 'undo');
  assert.equal(actionHistoryShortcut({ ...command, shiftKey: true }, true), 'redo');
  assert.equal(actionHistoryShortcut({ ...command, key: 'y' }, true), null);
  assert.equal(actionHistoryShortcut(key, true), null);
  for (const other of [{ target: { closest: () => ({}) } }, { isComposing: true }, { keyCode: 229 }, { defaultPrevented: true }, { repeat: true }, { altKey: true }, { metaKey: true }]) {
    assert.equal(actionHistoryShortcut({ ...key, ...other }), null);
  }
});
