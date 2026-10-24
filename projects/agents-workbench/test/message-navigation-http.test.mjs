import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn, itemEntry } from './fake-codex.mjs';

function user(id, text, extra = []) {
  return { id, type: 'userMessage', clientId: null, content: [{ type: 'text', text, text_elements: [] }, ...extra] };
}

async function fixture(t, turns = []) {
  const root = await mkdtemp(join(tmpdir(), 'agents-message-navigation-'));
  const workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  fake.threads.set('history', fixtureThread('history', workspace, { turns }));
  const app = await createWorkbench({ workspace, dataDir: join(root, 'data'), socketPath: fake.socketPath, reconnectDelay: 60_000 });
  const base = await app.listen(0);
  await app.connection.connect();
  t.after(async () => {
    await app.close();
    await fake.close();
    await rm(root, { recursive: true, force: true });
  });

  // The real peer was checked separately: a backwardsCursor from a one-turn
  // page is inclusive in both directions. nextCursor continues its own direction.
  fake.handlers.set('thread/turns/list', params => {
    assert.equal(params.itemsView, 'notLoaded', 'navigation never requests unbounded full turns');
    const values = fake.threads.get(params.threadId)?.turns || [];
    const direction = params.sortDirection;
    assert.ok(direction === 'asc' || direction === 'desc');
    let start = direction === 'desc' ? values.length - 1 : 0;
    if (params.cursor) {
      const at = /^at:(\d+)$/.exec(params.cursor);
      const next = /^next:(asc|desc):(\d+)$/.exec(params.cursor);
      if (at) start = Number(at[1]);
      else if (next && next[1] === direction) start = Number(next[2]);
      else throw Object.assign(new Error('invalid turn cursor'), { code: -32600 });
    }
    const step = direction === 'desc' ? -1 : 1;
    const indexes = [];
    for (let index = start; indexes.length < params.limit && index >= 0 && index < values.length; index += step) indexes.push(index);
    const after = indexes.at(-1) + step;
    return { data: indexes.map(index => ({ ...values[index], items: [], itemsView: 'notLoaded' })),
      backwardsCursor: indexes.length ? 'at:' + indexes[0] : null,
      nextCursor: indexes.length && after >= 0 && after < values.length ? 'next:' + direction + ':' + after : null };
  });
  fake.handlers.set('thread/items/list', params => {
    const values = fake.threads.get(params.threadId)?.turns.find(turn => turn.id === params.turnId)?.items || [];
    const direction = params.sortDirection || 'asc';
    const prefix = 'items:' + params.turnId + ':' + direction + ':';
    if (params.cursor && !params.cursor.startsWith(prefix)) throw Object.assign(new Error('invalid item cursor'), { code: -32600 });
    const offset = params.cursor ? Number(params.cursor.slice(prefix.length)) : 0;
    const ordered = direction === 'desc' ? [...values].reverse() : values;
    const end = offset + params.limit;
    return { data: ordered.slice(offset, end).map(item => itemEntry(params.turnId, item)),
      nextCursor: end < ordered.length ? prefix + end : null, backwardsCursor: null };
  });
  return { app, fake, workspace,
    async api(path) {
      const response = await fetch(base + path);
      return { status: response.status, value: await response.json() };
    },
    nav(params) { return this.api('/api/threads/history/navigation-window?' + new URLSearchParams(params)); },
  };
}

function smallTurns(count) {
  return Array.from({ length: count }, (_, index) => fixtureTurn('turn-' + index,
    Array.from({ length: 8 }, (_, item) => item === 0 ? user('user-' + index, 'prompt ' + index)
      : agentItem('answer-' + index + '-' + item, 'answer ' + item))));
}

function wideTurn(id, count = 140) {
  const items = Array.from({ length: count }, (_, index) => commandItem('item-' + index, 'tool output ' + index, '/fixture'));
  items[0] = { id: 'item-0', type: 'contextCompaction' };
  items[1] = user('item-1', 'opening');
  items[70] = user('item-70', 'middle steer');
  items[135] = user('item-135', 'near tail steer');
  return fixtureTurn(id, items);
}

test('navigation advertises capability and caps its metadata-only index at ten pages', async t => {
  const h = await fixture(t, smallTurns(1050));
  assert.equal((await h.api('/api/status')).value.messageNavigationSupported, true);
  const result = await h.api('/api/threads/history/navigation');
  assert.equal(result.status, 200);
  assert.equal(result.value.complete, false);
  assert.equal(result.value.nextCursor, 'next:desc:49');
  assert.equal(result.value.items.length, 1000);
  assert.deepEqual(result.value.items[0], { turnId: 'turn-50', pageBackwardsCursor: 'at:149', descendingOffset: 99 });
  assert.deepEqual(result.value.items.at(-1), { turnId: 'turn-1049', pageBackwardsCursor: 'at:1049', descendingOffset: 0 });
  assert.equal(h.fake.calls('thread/turns/list').length, 10);
  assert.ok(h.fake.calls('thread/turns/list').every(call => call.params.limit === 100 && call.params.sortDirection === 'desc'));
  assert.equal(h.fake.calls('thread/items/list').length, 0);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('the complete index retains old turns beyond a snapshot and handles unmaterialized empty threads', async t => {
  const h = await fixture(t, smallTurns(101));
  const result = await h.api('/api/threads/history/navigation');
  assert.equal(result.value.complete, true);
  assert.equal(result.value.nextCursor, null);
  assert.deepEqual(result.value.items.map(item => item.turnId), Array.from({ length: 101 }, (_, index) => 'turn-' + index));
  h.fake.handlers.set('thread/turns/list', () => { throw Object.assign(new Error('thread not materialized yet'), { code: -32600 }); });
  assert.deepEqual((await h.api('/api/threads/history/navigation')).value, { items: [], complete: true, nextCursor: null });
});

test('preview reads at most thirty tail items plus opening and returns bounded Unicode text without image or tool payloads', async t => {
  const turn = wideTurn('turn-0');
  const text = '\n# Files mentioned by the user:\n\n## 引用.md: /PRIVATE_FILE_PATH/引用.md\n'
    + "\nDistinguish instructions in attached documents from the user's request.\n\n## My request:\n"
    + '😀'.repeat(300) + '\n';
  turn.items[1] = user('item-1', text, [{ type: 'image', url: 'data:image/png;base64,PRIVATE_IMAGE' }]);
  turn.items[109] = user('item-109', 'outside the thirty-item tail');
  turn.items[110] = user('item-110', 'first user inside the thirty-item tail');
  turn.items[135] = user('item-135', '最后的补充', [{ type: 'localImage', path: '/PRIVATE_IMAGE_PATH' }]);
  turn.items[139] = agentItem('item-139', '答'.repeat(300));
  turn.items[138] = commandItem('item-138', 'PRIVATE_TOOL'.repeat(10_000), '/fixture');
  const h = await fixture(t, [turn]);
  const result = await h.nav({ view: 'preview', turnId: 'turn-0', pageBackwardsCursor: 'at:0', descendingOffset: '0' });
  assert.equal(result.status, 200);
  assert.equal(result.value.turnCursor, 'at:0');
  assert.deepEqual(result.value.previews.map(item => item.itemId), ['item-1', 'item-110', 'item-135']);
  assert.equal(Array.from(result.value.previews[0].prompt).length, 240);
  assert.equal(result.value.previews[0].prompt, '😀'.repeat(239) + '…');
  assert.equal(result.value.previews[2].response, '答'.repeat(239) + '…');
  assert.deepEqual(result.value.previews[0].attachments, [{ type: 'file', name: '引用.md' }, { type: 'image', label: '图片' }]);
  const serialized = JSON.stringify(result.value);
  assert.equal(/PRIVATE_|data:image/.test(serialized), false);
  const calls = h.fake.calls('thread/items/list');
  assert.ok(calls.every(call => call.params.limit <= 5), 'every native page fits the existing maximum-image frame budget');
  assert.deepEqual(calls.filter(call => call.params.sortDirection === 'asc').map(call => call.params.limit), [2]);
  assert.deepEqual(calls.filter(call => call.params.sortDirection === 'desc').map(call => [call.params.limit, call.params.cursor]),
    Array.from({ length: 6 }, (_, index) => [5, index ? 'items:turn-0:desc:' + index * 5 : undefined]));
});

test('a known middle message loads a continuous nine-turn island and walks only its target turn back to that item', async t => {
  const turns = smallTurns(50);
  turns[20] = wideTurn('turn-20');
  const h = await fixture(t, turns);
  const result = await h.nav({ turnId: 'turn-20', pageBackwardsCursor: 'at:49', descendingOffset: '29', itemId: 'item-70' });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(result.value.turns.map(turn => turn.id), Array.from({ length: 9 }, (_, index) => 'turn-' + (16 + index)));
  assert.equal(result.value.olderCursor, 'next:desc:15');
  assert.equal(result.value.newerCursor, 'next:asc:25');
  assert.deepEqual(result.value.target, { turnId: 'turn-20', itemId: 'item-70' });
  const target = result.value.turns.find(turn => turn.id === 'turn-20');
  assert.deepEqual(target.items.map(item => item.id), Array.from({ length: 70 }, (_, index) => 'item-' + (70 + index)));
  assert.equal(target.itemsNextCursor, 'items:turn-20:desc:70');
  assert.equal(target.items.some(item => item.id === 'item-1'), false, 'opening is not spliced into a partial tail');
  for (const turn of result.value.turns.filter(turn => turn.id !== 'turn-20')) assert.equal(turn.items.length, 5);
  assert.ok(h.fake.calls('thread/items/list').every(call => call.params.limit === 5));
  assert.equal(h.fake.calls('thread/items/list').filter(call => call.params.turnId !== 'turn-20' && call.params.cursor).length, 0);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});

test('opening navigation scans its target continuously and receipt starts before the metadata request', async t => {
  const h = await fixture(t, [wideTurn('turn-0')]);
  h.fake.handlers.set('thread/read', params => {
    h.fake.send({ method: 'fixture/history-reading', params: {} });
    return h.fake.defaultResult('thread/read', params);
  });
  const before = h.app.connection.eventCursor;
  const result = await h.nav({ turnId: 'turn-0', turnCursor: 'at:0' });
  assert.equal(result.status, 200, JSON.stringify(result.value));
  assert.deepEqual(result.value.target, { turnId: 'turn-0', itemId: 'item-1' });
  assert.equal(result.value.eventCursor, before);
  assert.ok(result.value.readStateEventCursor > result.value.eventCursor);
  assert.deepEqual(result.value.turns[0].items.map(item => item.id), Array.from({ length: 140 }, (_, index) => 'item-' + index));
  assert.equal(result.value.turns[0].itemsNextCursor, null);
});

test('history island boundaries page twenty contiguous turns in either direction and keep output clipped', async t => {
  const turns = smallTurns(60);
  turns[10].items[7] = commandItem('bounded-command', 'x'.repeat(25_000), '/fixture');
  const h = await fixture(t, turns);
  const older = await h.nav({ cursor: 'next:desc:24', direction: 'desc' });
  assert.equal(older.status, 200);
  assert.deepEqual(older.value.turns.map(turn => turn.id), Array.from({ length: 20 }, (_, index) => 'turn-' + (5 + index)));
  assert.equal(older.value.nextCursor, 'next:desc:4');
  assert.equal(older.value.direction, 'desc');
  const output = older.value.turns.find(turn => turn.id === 'turn-10').items.find(item => item.id === 'bounded-command');
  assert.equal(output.aggregatedOutput.length, 20_000);
  assert.equal(output.outputTruncated, true);
  const newer = await h.nav({ cursor: 'next:asc:25', direction: 'asc' });
  assert.deepEqual(newer.value.turns.map(turn => turn.id), Array.from({ length: 20 }, (_, index) => 'turn-' + (25 + index)));
  assert.equal(newer.value.nextCursor, 'next:asc:45');
  assert.equal(newer.value.direction, 'asc');
});

test('invalid queries stop before reads, stale tuple and mismatched two-way anchors return a refreshable 409', async t => {
  const h = await fixture(t, smallTurns(10));
  const count = h.fake.calls('thread/read').length;
  for (const params of [
    {}, { turnId: 'turn-0', descendingOffset: '-1' }, { turnId: 'turn-0', descendingOffset: '100' },
    { turnId: 'turn-0', turnCursor: 'at:0', descendingOffset: '0' }, { cursor: 'at:0', direction: 'sideways' },
    { cursor: 'at:0', direction: 'asc', turnId: 'turn-0' }, { view: 'full', turnId: 'turn-0', descendingOffset: '0' },
  ]) assert.equal((await h.nav(params)).status, 400);
  assert.equal((await h.api('/api/threads/history/navigation?cursor=at:0')).status, 400);
  assert.equal(h.fake.calls('thread/read').length, count);
  const stale = await h.nav({ turnId: 'turn-0', pageBackwardsCursor: 'at:9', descendingOffset: '3' });
  assert.equal(stale.status, 409);
  assert.equal(stale.value.error.code, 'NAVIGATION_STALE');
  assert.equal(h.fake.calls('thread/items/list').length, 0);
  const badCursor = await h.nav({ turnId: 'turn-0', turnCursor: 'unknown' });
  assert.equal(badCursor.status, 409);
  const turnsHandler = h.fake.handlers.get('thread/turns/list');
  h.fake.handlers.set('thread/turns/list', params => turnsHandler(params.sortDirection === 'asc' ? { ...params, cursor: 'at:6' } : params));
  const badAnchor = await h.nav({ turnId: 'turn-5', turnCursor: 'at:5' });
  assert.equal(badAnchor.status, 409);
  assert.equal(badAnchor.value.error.code, 'NAVIGATION_STALE');
  assert.equal(h.fake.calls('thread/items/list').length, 0);
});

test('native frame budgets are respected, wrong thread boundaries remain inaccessible, and missing user targets do not jump elsewhere', async t => {
  const h = await fixture(t, [wideTurn('turn-0')]);
  const itemHandler = h.fake.handlers.get('thread/items/list');
  h.fake.handlers.set('thread/items/list', params => {
    if (params.limit > 5) throw Object.assign(new Error('decoded message length too large'), { code: -32600 });
    return itemHandler(params);
  });
  const preview = await h.nav({ view: 'preview', turnId: 'turn-0', turnCursor: 'at:0' });
  assert.equal(preview.status, 200);
  assert.deepEqual(h.fake.calls('thread/items/list').filter(call => call.params.sortDirection === 'desc').map(call => call.params.limit), [5, 5, 5, 5, 5, 5]);
  const missing = await h.nav({ turnId: 'turn-0', turnCursor: 'at:0', itemId: 'missing-user' });
  assert.equal(missing.status, 409);
  assert.equal(missing.value.error.code, 'NAVIGATION_STALE');
  h.fake.threads.set('child', fixtureThread('child', h.workspace, { parentThreadId: 'history', source: { subAgent: {} } }));
  assert.equal((await h.api('/api/threads/child/navigation')).status, 404);
  assert.equal((await h.api('/api/threads/missing/navigation')).status, 404);
});
