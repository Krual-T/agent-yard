import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadState, isReadState } from '../public/read-state.mjs';

const unread = (revision = 'opaque:unread', turnId) => ({ revision,
  firstUnread: turnId ? { type: 'turn', turnId } : { type: 'threadStart' } });
const read = (revision = 'opaque:read') => ({ revision, firstUnread: null });
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

function harness(initial = unread()) {
  const current = { generation: 1, connected: true, threadId: 'a', visibleThreadId: 'a',
    readState: initial, readStateEventCursor: 2 };
  const writes = [], applied = [], reconciled = [], errors = [];
  let changes = 0, token;
  const h = { current, writes, applied, reconciled, errors,
    respond: async () => ({ readState: read(), readStateEventCursor: 10 }),
    apply: result => {
      if (result.threadId === current.threadId && result.readStateEventCursor >= current.readStateEventCursor) {
        current.readState = result.readState;
        current.readStateEventCursor = result.readStateEventCursor;
      }
    },
    reconcile: () => {},
  };
  const controller = createReadState({
    context: () => current,
    update: params => { writes.push(params); return h.respond(params); },
    apply: result => { applied.push(result); h.apply(result); },
    reconcile: threadId => { reconciled.push(threadId); return h.reconcile(threadId); },
    onChange: () => { changes++; },
    onError: (error, action) => errors.push({ error, ...action }),
  });
  Object.assign(h, { controller,
    open: (threadId = current.threadId, value = current.readState) => {
      current.threadId = threadId;
      token = controller.beginView({ threadId, readState: value });
      return token;
    },
    render: (proof = {}) => controller.rendered({ viewToken: token, generation: current.generation,
      success: true, readState: initial, readStateEventCursor: 2, terminalTurnIds: [], atLatest: true, ...proof }),
    native: (value, cursor, options = {}) => {
      const threadId = options.threadId || current.threadId;
      if (threadId === current.threadId && (options.generation === undefined || options.generation === current.generation)) {
        current.readState = value;
        current.readStateEventCursor = cursor;
      }
      controller.contextChanged({ threadId, readState: value, readStateEventCursor: cursor,
        source: 'native', ...options });
    },
    changes: () => changes,
  });
  return h;
}

test('a viewing action waits for a successful visible DOM proof before consuming threadStart', async () => {
  const h = harness();
  h.open();
  h.controller.contextChanged();
  assert.equal(h.writes.length, 0);
  h.render({ success: false });
  assert.equal(h.writes.length, 0);
  h.render();
  assert.deepEqual(h.writes, [{ threadId: 'a', expectedRevision: 'opaque:unread', operation: { type: 'read' } }]);
  assert.equal(h.controller.pending('a'), true);
  assert.equal(h.controller.pending('b'), false);
  await tick();
  assert.equal(h.controller.pending(), false);
  assert.equal(h.applied.length, 1);
  assert.equal(h.changes(), 2);
});

test('background, unfocused, dialog and mobile overlays wait until the transcript is actually visible', async () => {
  for (const covered of [null, 'other-thread']) {
    const h = harness();
    h.current.visibleThreadId = covered;
    h.open();
    h.render();
    assert.equal(h.writes.length, 0);
    h.controller.contextChanged();
    assert.equal(h.writes.length, 0);
    h.current.visibleThreadId = 'a';
    h.controller.contextChanged();
    assert.equal(h.writes.length, 1);
    await tick();
  }
});

test('a turn is consumed only after that terminal turn is committed at the latest content window', async () => {
  const value = unread('turn-revision', 'turn-2');
  const h = harness(value);
  h.open();
  h.render({ terminalTurnIds: ['turn-1'] });
  h.render({ terminalTurnIds: ['turn-2'], atLatest: false });
  assert.equal(h.writes.length, 0);
  h.render({ terminalTurnIds: ['turn-2'] });
  assert.equal(h.writes.length, 1);
  await tick();
});

test('a native unread receipt can precede the matching terminal DOM commit', async () => {
  const h = harness(read('initial'));
  h.open();
  h.render();
  h.native(unread('new-turn', 'turn-2'), 3);
  assert.equal(h.writes.length, 0);
  h.render({ terminalTurnIds: ['turn-2'] });
  assert.equal(h.writes[0].expectedRevision, 'new-turn');
  await tick();
});

test('a native unread receipt can follow the matching terminal DOM commit', async () => {
  const h = harness(read('initial'));
  h.open();
  h.render({ terminalTurnIds: ['turn-2'] });
  h.native(unread('new-turn', 'turn-2'), 3);
  assert.equal(h.writes[0].expectedRevision, 'new-turn');
  await tick();
});

test('a failed finally render clears the earlier terminal proof', async () => {
  const h = harness(read('initial'));
  h.open();
  h.render({ terminalTurnIds: ['turn-2'] });
  h.render({ success: false, terminalTurnIds: ['turn-2'] });
  h.native(unread('new-turn', 'turn-2'), 3);
  h.controller.contextChanged();
  assert.equal(h.writes.length, 0);
  h.render({ terminalTurnIds: ['turn-2'] });
  assert.equal(h.writes.length, 1);
  await tick();
});

test('a newer native receipt survives repeated renders of an older raw snapshot', async () => {
  const h = harness(unread('snapshot-old', 'turn-1'));
  h.open();
  h.native(unread('native-new', 'turn-2'), 5);
  h.render({ terminalTurnIds: ['turn-2'] });
  assert.equal(h.writes[0].expectedRevision, 'native-new');
  await tick();
  h.render({ terminalTurnIds: ['turn-1', 'turn-2'] });
  assert.equal(h.writes.length, 1);
});

test('native state also wins an equal-cursor disagreement with the snapshot', async () => {
  const h = harness(unread('snapshot-old', 'turn-1'));
  h.current.visibleThreadId = null;
  h.open();
  h.native(unread('native-new', 'turn-2'), 2);
  h.render({ readState: unread('native-new', 'turn-2'), terminalTurnIds: ['turn-2'] });
  h.render({ terminalTurnIds: ['turn-2'] });
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes[0].expectedRevision, 'native-new');
  await tick();
});

test('an older native event cannot roll the receipt backward', async () => {
  const h = harness(read('initial'));
  h.current.visibleThreadId = null;
  h.open();
  h.render({ terminalTurnIds: ['turn-1', 'turn-2'] });
  h.native(unread('newer', 'turn-2'), 5);
  // The caller keeps metadata ordered; the controller independently orders its raw candidate.
  h.controller.contextChanged({ source: 'native', threadId: 'a', readState: unread('older', 'turn-1'), readStateEventCursor: 4 });
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes[0].expectedRevision, 'newer');
  await tick();
});

test('raw snapshot receipt must agree with the current metadata revision', async () => {
  const h = harness(unread('raw', 'turn-1'));
  h.open();
  h.current.readState = unread('different', 'turn-1');
  h.render({ terminalTurnIds: ['turn-1'] });
  h.controller.contextChanged();
  assert.equal(h.writes.length, 0);
  h.render({ readState: h.current.readState, readStateEventCursor: 3, terminalTurnIds: ['turn-1'] });
  assert.equal(h.writes[0].expectedRevision, 'different');
  await tick();
});

test('threadStart introduced while viewing remains unread across refresh, focus and ordinary renders', async () => {
  const h = harness(read('initial'));
  h.open();
  h.render();
  const explicit = unread('manual-elsewhere');
  h.native(explicit, 3);
  h.render({ readState: explicit, readStateEventCursor: 3 });
  h.current.visibleThreadId = null;
  h.controller.contextChanged();
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes.length, 0);
  h.open();
  h.render({ readState: explicit, readStateEventCursor: 3 });
  assert.equal(h.writes[0].expectedRevision, 'manual-elsewhere');
  await tick();
});

test('threadStart introduced while the initial read is pending is held for another viewing action', async () => {
  const h = harness(read('opening'));
  h.open();
  h.native(unread('while-loading'), 3);
  h.render({ readState: h.current.readState, readStateEventCursor: 3 });
  assert.equal(h.writes.length, 0);
  h.open();
  h.render({ readState: h.current.readState, readStateEventCursor: 3 });
  assert.equal(h.writes.length, 1);
  await tick();
});

test('an initial snapshot cannot silently consume a threadStart different from the opening row', () => {
  const h = harness(read('opening'));
  h.open();
  h.current.readState = unread('later-snapshot');
  h.render({ readState: h.current.readState, readStateEventCursor: 3 });
  h.render({ readState: h.current.readState, readStateEventCursor: 3 });
  assert.equal(h.writes.length, 0);
});

test('a duplicate native receipt for the opening threadStart preserves the initial viewing action', async () => {
  const h = harness();
  h.open();
  h.native(unread(), 3);
  h.render({ readStateEventCursor: 3 });
  assert.equal(h.writes.length, 1);
  await tick();
});

test('a direct link without an opening row can consume its first successful raw receipt', async () => {
  const h = harness(undefined);
  h.current.readState = undefined;
  h.open();
  h.current.readState = unread('first-read');
  h.render({ readState: h.current.readState });
  assert.equal(h.writes[0].expectedRevision, 'first-read');
  await tick();
});

test('read, missing, null and malformed receipts never generate automatic or explicit writes', async () => {
  const unavailable = [undefined, null, {}, { revision: 'missing-position' },
    { revision: 1, firstUnread: null }, { revision: 'bad-position', firstUnread: { type: 'turn' } }];
  for (const value of unavailable) {
    assert.equal(isReadState(value), false);
    const h = harness(value);
    h.current.readState = value;
    h.open();
    h.render({ readState: value, terminalTurnIds: ['turn'] });
    assert.equal(await h.controller.mark({ threadId: 'a', readState: value, operation: 'read' }), false);
    assert.equal(h.writes.length, 0);
  }
  const h = harness(read());
  assert.equal(isReadState(read()), true);
  assert.equal(isReadState(unread()), true);
  assert.equal(isReadState(unread('turn', 'turn')), true);
  h.open();
  h.render();
  assert.equal(h.writes.length, 0);
});

test('native updates for another conversation do not supply the selected transcript proof', () => {
  const h = harness(read());
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  h.native(unread('other', 'turn'), 3, { threadId: 'b' });
  h.controller.contextChanged();
  assert.equal(h.writes.length, 0);
});

test('manual unread blocks automatic consumption before the write settles and after later snapshots', async () => {
  const h = harness(read('opening'));
  const reply = deferred();
  h.respond = () => reply.promise;
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  const marked = h.controller.mark({ threadId: 'a', readState: h.current.readState, operation: 'unread' });
  h.native(unread('intermediate', 'turn'), 3);
  h.render({ readState: h.current.readState, readStateEventCursor: 3, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 1);
  const manual = unread('manual');
  reply.resolve({ readState: manual, readStateEventCursor: 4 });
  assert.equal(await marked, true);
  h.native(manual, 4);
  h.render({ readState: manual, readStateEventCursor: 4, terminalTurnIds: ['turn'] });
  h.native(unread('another-terminal', 'turn'), 5);
  h.render({ readState: h.current.readState, readStateEventCursor: 5, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 1);
  h.respond = async () => ({ readState: read('now-read'), readStateEventCursor: 6 });
  h.open();
  h.render({ readState: h.current.readState, readStateEventCursor: 5, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 2);
  await tick();
});

test('manual read is a new action that can release an earlier unread block', async () => {
  const h = harness(read('opening'));
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  h.respond = async () => ({ readState: unread('manual'), readStateEventCursor: 3 });
  await h.controller.mark({ threadId: 'a', readState: h.current.readState, operation: 'unread' });
  h.respond = async () => ({ readState: read('explicit-read'), readStateEventCursor: 4 });
  assert.equal(await h.controller.mark({ threadId: 'a', readState: h.current.readState, operation: 'read' }), true);
  h.native(unread('later-turn', 'turn'), 5);
  assert.equal(h.writes.length, 3);
  await tick();
});

test('explicit actions use the menu-captured operation and revision for a nonselected row', async () => {
  const h = harness(read('selected'));
  h.open();
  const captured = unread('menu-row');
  h.current.readState = unread('new-selected', 'turn');
  assert.equal(await h.controller.mark({ threadId: 'b', readState: captured, operation: 'read' }), true);
  assert.deepEqual(h.writes, [{ threadId: 'b', expectedRevision: 'menu-row', operation: { type: 'read' } }]);
  assert.equal(h.applied[0].threadId, 'b');
});

test('one write is allowed at a time and rejected actions are not queued', async () => {
  const h = harness(read());
  const reply = deferred();
  h.respond = () => reply.promise;
  h.open();
  const first = h.controller.mark({ threadId: 'a', readState: read(), operation: 'unread' });
  assert.equal(h.controller.pending(), true);
  assert.equal(await h.controller.mark({ threadId: 'b', readState: read(), operation: 'unread' }), false);
  assert.equal(h.writes.length, 1);
  reply.resolve({ readState: unread('done'), readStateEventCursor: 3 });
  await first;
  h.controller.contextChanged();
  await tick();
  assert.equal(h.writes.length, 1);
});

test('a CAS conflict blocks rereads, native updates and refocus until a new viewing action', async () => {
  const h = harness(unread('first', 'turn'));
  const conflict = Object.assign(new Error('revision conflict'), { status: 409 });
  h.respond = async () => { throw conflict; };
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  await tick();
  assert.equal(h.errors[0].error, conflict);
  assert.deepEqual(h.reconciled, ['a']);
  h.native(unread('fresh', 'turn'), 3);
  h.render({ readState: h.current.readState, readStateEventCursor: 3, terminalTurnIds: ['turn'] });
  h.current.visibleThreadId = null;
  h.controller.contextChanged();
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes.length, 1);
  h.respond = async () => ({ readState: read('done'), readStateEventCursor: 4 });
  h.open();
  h.render({ readState: h.current.readState, readStateEventCursor: 3, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 2);
  await tick();
});

test('an uncertain manual write only reconciles once even if that readonly query fails', async () => {
  const h = harness(read());
  h.respond = async () => { throw Object.assign(new Error('timeout'), { uncertain: true }); };
  h.reconcile = async () => { throw new Error('offline'); };
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  assert.equal(await h.controller.mark({ threadId: 'a', readState: read(), operation: 'read' }), false);
  await tick();
  h.native(unread('after-timeout', 'turn'), 3);
  h.render({ readState: h.current.readState, readStateEventCursor: 3, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 1);
  assert.deepEqual(h.reconciled, ['a']);
  assert.equal(h.errors[0].error.uncertain, true);
});

test('a malformed successful reply is treated as uncertain rather than retried', async () => {
  const h = harness();
  h.respond = async () => ({ readState: null, readStateEventCursor: 3 });
  h.open();
  h.render();
  await tick();
  h.render();
  assert.equal(h.writes.length, 1);
  assert.equal(h.applied.length, 0);
  assert.deepEqual(h.reconciled, ['a']);
  assert.equal(h.errors[0].error.uncertain, true);
});

test('a failure belonging to an old viewing action cannot block the replacement view', async () => {
  const h = harness(unread('first', 'turn'));
  const reply = deferred();
  h.respond = () => reply.promise;
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  reply.reject(new Error('old write failed'));
  await tick();
  h.respond = async () => ({ readState: read(), readStateEventCursor: 4 });
  h.controller.contextChanged();
  assert.equal(h.writes.length, 2);
  await tick();
});

test('old view tokens cannot replace a newer terminal proof', async () => {
  const value = unread('turn', 'turn');
  const h = harness(value);
  const oldToken = h.open();
  h.current.visibleThreadId = null;
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  h.controller.rendered({ viewToken: oldToken, generation: 1, success: false });
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes.length, 1);
  await tick();
});

test('an old connection reply cannot apply state or clear a newer pending request', async () => {
  const h = harness(unread('first', 'turn'));
  const oldReply = deferred(), newReply = deferred();
  h.respond = () => oldReply.promise;
  h.open();
  h.render({ terminalTurnIds: ['turn'] });
  h.current.generation = 2;
  h.controller.contextChanged();
  assert.equal(h.controller.pending(), false);
  h.respond = () => newReply.promise;
  h.current.readState = unread('new-connection', 'turn');
  h.current.readStateEventCursor = 0;
  h.render({ readState: h.current.readState, readStateEventCursor: 0, terminalTurnIds: ['turn'] });
  assert.equal(h.controller.pending(), true);
  oldReply.resolve({ readState: read('old-response'), readStateEventCursor: 100 });
  await tick();
  assert.equal(h.applied.length, 0);
  assert.equal(h.controller.pending(), true);
  newReply.resolve({ readState: read('new-response'), readStateEventCursor: 1 });
  await tick();
  assert.equal(h.applied.length, 1);
  assert.equal(h.applied[0].readState.revision, 'new-response');
  assert.equal(h.controller.pending(), false);
});

test('an old connection failure cannot report an error or reconcile the new connection', async () => {
  const h = harness();
  const reply = deferred();
  h.respond = () => reply.promise;
  h.open();
  h.render();
  h.current.generation++;
  h.controller.contextChanged();
  reply.reject(new Error('old generation'));
  await tick();
  assert.equal(h.errors.length, 0);
  assert.equal(h.reconciled.length, 0);
});

test('old-connection renders and native receipts cannot supply or clear current proof', async () => {
  const h = harness(read('initial'));
  const token = h.open();
  h.current.generation = 2;
  h.controller.contextChanged();
  h.current.visibleThreadId = null;
  h.current.readState = unread('current', 'turn');
  h.current.readStateEventCursor = 1;
  h.render({ readState: h.current.readState, readStateEventCursor: 1, terminalTurnIds: ['turn'] });
  h.controller.rendered({ viewToken: token, generation: 1, success: false });
  h.controller.contextChanged({ generation: 1, source: 'native', threadId: 'a', readState: unread('old'), readStateEventCursor: 200 });
  h.current.visibleThreadId = 'a';
  h.controller.contextChanged();
  assert.equal(h.writes[0].expectedRevision, 'current');
  await tick();
});

test('reconnecting preserves a manual unread block and does not create a viewing action', async () => {
  const h = harness(read());
  h.open();
  h.respond = async () => ({ readState: unread('manual'), readStateEventCursor: 3 });
  await h.controller.mark({ threadId: 'a', readState: read(), operation: 'unread' });
  h.current.generation++;
  h.controller.contextChanged();
  h.current.readState = unread('terminal', 'turn');
  h.current.readStateEventCursor = 1;
  h.render({ readState: h.current.readState, readStateEventCursor: 1, terminalTurnIds: ['turn'] });
  assert.equal(h.writes.length, 1);
});

test('reconnecting alone also preserves explicit threadStart received while disconnected', () => {
  const h = harness(read());
  h.open();
  h.render();
  h.current.generation++;
  h.controller.contextChanged();
  h.current.readState = unread('offline-manual');
  h.current.readStateEventCursor = 0;
  h.render({ readState: h.current.readState, readStateEventCursor: 0 });
  assert.equal(h.writes.length, 0);
});

test('a successful automatic write cannot repeat its old revision while metadata is catching up', async () => {
  const h = harness();
  h.apply = () => {};
  h.open();
  h.render();
  await tick();
  h.render();
  h.controller.contextChanged();
  assert.equal(h.writes.length, 1);
});

test('cursor zero and an opaque empty revision are valid while revision values are never sorted', async () => {
  const value = unread('', 'turn');
  const h = harness(value);
  h.current.readStateEventCursor = 0;
  h.open();
  h.render({ readStateEventCursor: 0, terminalTurnIds: ['turn'] });
  assert.equal(h.writes[0].expectedRevision, '');
  await tick();
});

test('clearing the selected view discards its proof and disconnected explicit actions cannot write', async () => {
  const h = harness();
  h.current.visibleThreadId = null;
  const token = h.open();
  h.render();
  h.controller.beginView({ threadId: null });
  h.current.visibleThreadId = 'a';
  h.controller.rendered({ viewToken: token, generation: 1, success: true, readState: unread(), readStateEventCursor: 2, atLatest: true });
  h.controller.contextChanged();
  h.current.connected = false;
  assert.equal(await h.controller.mark({ threadId: 'a', readState: unread(), operation: 'read' }), false);
  assert.equal(h.writes.length, 0);
});
