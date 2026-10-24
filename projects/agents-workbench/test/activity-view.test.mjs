import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createActivitySnapshot, reconcileActivitySnapshot, clearReadActivity, expandActivitySnapshot,
  selectActivitySections } from '../public/activity-view.mjs';

const now = new Date(2026, 9, 24, 12).getTime();
const seconds = value => value / 1000;
const unread = { revision: 'native:unread', firstUnread: { type: 'threadStart' } };
const read = { revision: 'native:read', firstUnread: null };
const thread = (id, patch = {}) => ({ id, name: id, updatedAt: seconds(now), status: { type: 'idle' }, ...patch });
const sectionIds = (view, kind) => view.sections.filter(section => section.kind === kind).flatMap(section => section.items.map(item => item.id));
const visibleIds = view => view.sections.flatMap(section => section.items.map(item => item.id));

test('initial Priority uses pending and native waiting flags before unread and active, with recency inside each class', () => {
  const input = { threads: [
    thread('idle'),
    thread('active', { status: { type: 'active' }, recencyAt: seconds(now) + 20 }),
    thread('unread-running', { readState: unread, status: { type: 'active' } }),
    thread('approval', { status: { type: 'active', activeFlags: ['waitingOnApproval'] }, updatedAt: seconds(now) - 20 }),
    thread('question', { status: { type: 'active', activeFlags: ['waitingOnUserInput'] }, updatedAt: seconds(now) - 10 }),
    thread('pending', { readState: unread, recencyAt: seconds(now) + 10 }),
  ], pendingRequests: [{ threadId: 'pending', kind: 'approval' }] };
  const snapshot = createActivitySnapshot(input, now);
  const view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(sectionIds(view, 'priority'), ['pending', 'question', 'approval', 'unread-running', 'active']);
  assert.deepEqual(sectionIds(view, 'recent'), ['idle']);
  assert.equal(view.hasReadPriority, false);
});

test('malformed or unavailable read state does not invent unread candidates, and archived requests stay excluded', () => {
  const input = { threads: [thread('absent'), thread('unavailable', { readState: null }),
    thread('malformed', { readState: { firstUnread: { type: 'threadStart' } } }),
    thread('archived', { archived: true, readState: unread })],
  pendingRequests: [{ threadId: 'archived', kind: 'question' }, { threadId: 'other-request', kind: 'unknown' }] };
  const snapshot = createActivitySnapshot(input, now);
  assert.deepEqual(snapshot.priorityItems, []);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['absent', 'unavailable', 'malformed']);
});

test('read receipts and resolved waiting requests keep existing Priority slots until clear', () => {
  let input = { threads: [thread('waiting'), thread('unread', { readState: unread, readStateEventCursor: 1 }),
    thread('active', { status: { type: 'active' } })], pendingRequests: [{ threadId: 'waiting', kind: 'question' }] };
  let snapshot = createActivitySnapshot(input, now);
  input = { threads: [thread('active'), thread('unread', { readState: read, readStateEventCursor: 2 }), thread('waiting'),
    thread('new-waiting')], pendingRequests: [{ threadId: 'new-waiting', kind: 'approval' }] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'), ['waiting', 'unread', 'active', 'new-waiting']);
  assert.equal(selectActivitySections(snapshot, input, now).hasReadPriority, true);
  const cleared = clearReadActivity(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(cleared, input, now), 'priority'), ['new-waiting']);
  assert.equal(selectActivitySections(cleared, input, now).hasReadPriority, false);
  assert.deepEqual(sectionIds(selectActivitySections(cleared, input, now), 'recent'), ['active', 'unread', 'waiting']);
  assert.equal(cleared.activatedAt, snapshot.activatedAt);
  assert.equal(cleared.visibleCount, snapshot.visibleCount);
  assert.deepEqual(snapshot.priorityItems.map(item => item.thread.id), ['waiting', 'unread', 'active', 'new-waiting']);
});

test('later pages append sorted new candidates without moving held members or treating idle history as Priority', () => {
  let input = { threads: [thread('first-active', { status: { type: 'active' } })] };
  let snapshot = createActivitySnapshot(input, now);
  input = { threads: [...input.threads, thread('old-idle', { updatedAt: seconds(now) - 3600 }),
    thread('later-active', { status: { type: 'active' } }), thread('later-unread', { readState: unread }),
    thread('later-waiting', { status: { type: 'active', activeFlags: ['waitingOnUserInput'] } })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'),
    ['first-active', 'later-waiting', 'later-unread', 'later-active']);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['old-idle']);
  assert.deepEqual(reconcileActivitySnapshot(snapshot, input).priorityItems.map(item => item.thread.id),
    ['first-active', 'later-waiting', 'later-unread', 'later-active']);
});

test('newborn idle threads prepend in source order, while initial and later-page older idle threads remain Recent', () => {
  const activatedAt = now + 750;
  const activationSecond = Math.floor(activatedAt / 1000);
  const initialThreads = [thread('initial-same-second', { createdAt: activationSecond }),
    thread('held-active', { createdAt: activationSecond - 10, status: { type: 'active' } })];
  let input = { threads: initialThreads };
  let snapshot = createActivitySnapshot(input, activatedAt);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, activatedAt), 'priority'), ['held-active']);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, activatedAt), 'recent'), ['initial-same-second']);
  input = { threads: [...initialThreads,
    thread('born-first', { createdAt: activationSecond, recencyAt: seconds(now) - 10 }),
    thread('later-old-idle', { createdAt: activationSecond - 1, recencyAt: seconds(now) + 100 }),
    thread('later-unread', { createdAt: activationSecond - 3600, readState: unread }),
    thread('born-second', { createdAt: activationSecond + 1, recencyAt: seconds(now) + 10 })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  let view = selectActivitySections(snapshot, input, activatedAt);
  assert.deepEqual(sectionIds(view, 'priority'), ['born-first', 'born-second', 'held-active', 'later-unread']);
  assert.deepEqual(sectionIds(view, 'recent'), ['later-old-idle', 'initial-same-second']);
  assert.deepEqual(snapshot.knownThreadIds, new Set(input.threads.map(item => item.id)));
  snapshot = clearReadActivity(snapshot, input);
  snapshot = reconcileActivitySnapshot(snapshot, input);
  view = selectActivitySections(snapshot, input, activatedAt);
  assert.deepEqual(sectionIds(view, 'priority'), ['held-active', 'later-unread']);
  assert.deepEqual(sectionIds(view, 'recent'), ['later-old-idle', 'born-second', 'initial-same-second', 'born-first']);
  assert.deepEqual(snapshot.knownThreadIds, new Set(input.threads.map(item => item.id)));
});

test('pending placeholders use real born metadata before prepending their existing Priority slot', () => {
  for (const bornAfterActivation of [false, true]) {
    const held = thread('held', { readState: unread });
    let input = { threads: [held] };
    let snapshot = createActivitySnapshot(input, now);
    input = { ...input, pendingRequests: [{ threadId: 'pending', kind: 'question' }] };
    snapshot = reconcileActivitySnapshot(snapshot, input);
    assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'), ['held', 'pending']);
    assert.equal(snapshot.knownThreadIds.has('pending'), false);
    input = { threads: [held, thread('pending', { createdAt: seconds(now) - (bornAfterActivation ? 0 : 1) })] };
    snapshot = reconcileActivitySnapshot(snapshot, input);
    const expected = bornAfterActivation ? ['pending', 'held'] : ['held', 'pending'];
    assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'), expected);
    assert.equal(snapshot.knownThreadIds.has('pending'), true);
    assert.equal(snapshot.priorityItems.find(item => item.thread.id === 'pending').pendingOnly, false);
  }
});

test('pending-only metadata survives resolution as idle, yields to a real page, and disappears on archive', () => {
  let input = { pendingRequests: [{ threadId: 'outside-page', kind: 'question' }] };
  let snapshot = createActivitySnapshot(input, now);
  assert.equal(snapshot.priorityItems[0].pendingOnly, true);
  input = {};
  snapshot = reconcileActivitySnapshot(snapshot, input);
  let view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(sectionIds(view, 'priority'), ['outside-page']);
  assert.equal(view.sections[0].items[0].status.type, 'notLoaded');
  assert.deepEqual(clearReadActivity(snapshot, input).priorityItems, []);
  input = { threads: [thread('outside-page', { name: 'Real title', status: { type: 'active' } })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.equal(snapshot.priorityItems[0].pendingOnly, false);
  assert.equal(snapshot.priorityItems[0].thread.name, 'Real title');
  assert.equal(snapshot.priorityItems[0].thread.status.type, 'active');
  input = { threads: [thread('outside-page', { archived: true })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(visibleIds(view), []);
  assert.equal(snapshot.recentRecencyById.has('outside-page'), false);
});

test('Recent freezes real recency on first inclusion, sorts later pages by their timestamps, and refreshes on clear', () => {
  let input = { threads: [thread('a', { recencyAt: seconds(now) - 300 }), thread('b', { updatedAt: seconds(now) - 600 })] };
  let snapshot = createActivitySnapshot(input, now);
  input = { threads: [thread('a', { recencyAt: seconds(now) + 50 }), thread('b', { updatedAt: seconds(now) + 100 }),
    thread('page-two', { recencyAt: seconds(now) - 450, updatedAt: seconds(now) + 1000 })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['a', 'page-two', 'b']);
  assert.equal(snapshot.recentRecencyById.get('page-two'), now - 450_000);
  assert.deepEqual(sectionIds(selectActivitySections(clearReadActivity(snapshot, input), input, now), 'recent'), ['b', 'a', 'page-two']);
});

test('hiding Priority uses live Recent timestamps and restores frozen ordering when Priority returns', () => {
  let input = { threads: [thread('a', { recencyAt: seconds(now) - 300 }), thread('b', { recencyAt: seconds(now) - 600 })] };
  let snapshot = createActivitySnapshot(input, now);
  const frozenRecency = new Map(snapshot.recentRecencyById);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['a', 'b']);
  input = { showPriority: false, threads: [thread('a', { recencyAt: seconds(now) + 50 }), thread('b', { recencyAt: seconds(now) + 100 })] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['b', 'a']);
  assert.deepEqual(snapshot.recentRecencyById, frozenRecency);
  input = { ...input, showPriority: true };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['a', 'b']);
  assert.deepEqual(snapshot.recentRecencyById, frozenRecency);
});

test('native recency falls back through updated and created timestamps without assigning arrival time', () => {
  const input = { threads: [thread('created', { recencyAt: null, updatedAt: null, createdAt: seconds(now) - 600 }),
    thread('updated', { recencyAt: null, updatedAt: seconds(now) - 300 }),
    thread('native', { recencyAt: seconds(now) - 450, updatedAt: seconds(now) + 500 }),
    { id: 'undated', name: 'undated' }] };
  const snapshot = createActivitySnapshot(input, now);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['updated', 'native', 'created']);
  assert.equal(snapshot.recentRecencyById.has('undated'), false);
});

test('Pinned is optional and authoritative, and one total ten-item budget spans all deduplicated sections', () => {
  const threads = [thread('priority', { readState: unread }), thread('pin-unread', { readState: unread }),
    thread('pin-idle'), ...Array.from({ length: 20 }, (_, index) => thread(`recent-${index}`, { updatedAt: seconds(now) - index - 1 }))];
  let input = { threads, pinnedThreads: [thread('pin-idle'), thread('pin-unread', { readState: read, readStateEventCursor: 0 }), thread('pin-idle')] };
  input.threads[1] = { ...input.threads[1], readStateEventCursor: 1 };
  let snapshot = createActivitySnapshot(input, now);
  let view = selectActivitySections(snapshot, input, now);
  assert.equal(view.sections.some(section => section.kind === 'pinned'), false);
  assert.deepEqual(sectionIds(view, 'priority'), ['priority', 'pin-unread']);
  assert.equal(visibleIds(view).length, 10);
  assert.equal(view.totalCount, 23);
  input = { ...input, showPinned: true };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(sectionIds(view, 'priority'), ['priority']);
  assert.deepEqual(sectionIds(view, 'pinned'), ['pin-idle', 'pin-unread']);
  assert.equal(visibleIds(view).length, 10);
  assert.equal(new Set(visibleIds(view)).size, 10);
  assert.equal(view.totalCount, 23);
  assert.equal(view.hasMoreKnown, true);
  snapshot = expandActivitySnapshot(snapshot);
  assert.equal(visibleIds(selectActivitySections(snapshot, input, now)).length, 20);
  snapshot = expandActivitySnapshot(snapshot);
  view = selectActivitySections(snapshot, input, now);
  assert.equal(visibleIds(view).length, 23);
  assert.equal(view.hasMoreKnown, false);
});

test('newly pinned attention items keep their Priority slot until idle, and clear preserves admitted pins', () => {
  let input = { threads: [thread('active', { status: { type: 'active' } })], showPinned: true };
  let snapshot = createActivitySnapshot(input, now);
  input = { ...input, pinnedThreads: input.threads };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  let view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(sectionIds(view, 'priority'), ['active']);
  assert.deepEqual(sectionIds(view, 'pinned'), []);
  assert.deepEqual(snapshot.pinnedItemIds, new Set());
  input = { ...input, threads: [thread('active')], pinnedThreads: [thread('active')] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  view = selectActivitySections(snapshot, input, now);
  assert.deepEqual(sectionIds(view, 'priority'), []);
  assert.deepEqual(sectionIds(view, 'pinned'), ['active']);
  snapshot = clearReadActivity(snapshot, input);
  assert.deepEqual(snapshot.priorityItems, []);
  assert.deepEqual(snapshot.pinnedItemIds, new Set(['active']));
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'pinned'), ['active']);
});

test('hiding either Priority or Pinned admits newly pinned attention items and retains them when shown again', () => {
  for (const option of ['showPinned', 'showPriority']) {
    let input = { threads: [thread('unread', { readState: unread })], showPinned: true, showPriority: true };
    let snapshot = createActivitySnapshot(input, now);
    input = { ...input, pinnedThreads: input.threads };
    snapshot = reconcileActivitySnapshot(snapshot, input);
    assert.deepEqual(snapshot.pinnedItemIds, new Set());
    input = { ...input, [option]: false };
    snapshot = reconcileActivitySnapshot(snapshot, input);
    assert.deepEqual(snapshot.pinnedItemIds, new Set(['unread']));
    input = { ...input, [option]: true };
    snapshot = reconcileActivitySnapshot(snapshot, input);
    const view = selectActivitySections(snapshot, input, now);
    assert.deepEqual(sectionIds(view, 'priority'), []);
    assert.deepEqual(sectionIds(view, 'pinned'), ['unread']);
    assert.deepEqual(visibleIds(view), ['unread']);
  }
});

test('admitted Pinned follows live pin order, forgets unpins, and removes archived metadata', () => {
  const a = thread('a', { status: { type: 'active' } });
  const b = thread('b', { status: { type: 'active' } });
  let input = { threads: [a, b], pinnedThreads: [a, b], showPinned: true };
  let snapshot = createActivitySnapshot(input, now);
  assert.deepEqual(snapshot.pinnedItemIds, new Set(['a', 'b']));
  input = { ...input, pinnedThreads: [b, a] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'pinned'), ['b', 'a']);
  input = { ...input, pinnedThreads: [b] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(snapshot.pinnedItemIds, new Set(['b']));
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'), ['a']);
  input = { ...input, pinnedThreads: [a, b] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(snapshot.pinnedItemIds, new Set(['b']));
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'pinned'), ['b']);
  input = { ...input, threads: [a, { ...b, archived: true }] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(snapshot.pinnedItemIds, new Set());
  assert.deepEqual(visibleIds(selectActivitySections(snapshot, input, now)), ['a']);
});

test('hiding Priority merges saved items into the timeline even beyond seven days without including old idle history', () => {
  let input = { threads: [thread('unread', { readState: unread, recencyAt: seconds(now) - 20 * 86400 }),
    thread('idle'), thread('old-idle', { updatedAt: seconds(now) - 10 * 86400 })] };
  let snapshot = createActivitySnapshot(input, now);
  input = { ...input, showPriority: false };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'priority'), []);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['idle', 'unread']);
  assert.equal(selectActivitySections(snapshot, input, now).hasReadPriority, false);
  assert.deepEqual(snapshot.priorityItems.map(item => item.thread.id), ['unread']);
  input = { ...input, threads: [thread('unread', { readState: unread, recencyAt: seconds(now) + 100 }), thread('idle')] };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.deepEqual(sectionIds(selectActivitySections(snapshot, input, now), 'recent'), ['unread', 'idle']);
});

test('the clear affordance counts idle Priority before slicing but excludes separately displayed Pinned', () => {
  let input = { threads: Array.from({ length: 12 }, (_, index) => thread(`item-${index}`, { readState: unread })) };
  let snapshot = createActivitySnapshot(input, now);
  input = { ...input, threads: input.threads.map(item => item.id === 'item-11' ? { ...item, readState: read } : item) };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.equal(selectActivitySections(snapshot, input, now).hasReadPriority, true);
  input = { ...input, pinnedThreads: [input.threads[11]], showPinned: true };
  snapshot = reconcileActivitySnapshot(snapshot, input);
  assert.equal(selectActivitySections(snapshot, input, now).hasReadPriority, false);
});

test('reconciliation reuses read-state cursor ordering and leaves previous snapshots and caller metadata untouched', () => {
  const input = { threads: [Object.freeze(thread('a', { readState: read, readStateEventCursor: 8 }))] };
  const snapshot = createActivitySnapshot(input, now);
  const previous = structuredClone(snapshot);
  const nextInput = { threads: [Object.freeze(thread('new', { readState: unread })),
    Object.freeze(thread('a', { readState: unread, readStateEventCursor: 7 }))],
  pinnedThreads: [thread('a', { readState: read, readStateEventCursor: 8 })] };
  const next = reconcileActivitySnapshot(snapshot, nextInput);
  assert.deepEqual(snapshot, previous);
  assert.deepEqual(sectionIds(selectActivitySections(next, nextInput, now), 'priority'), ['new']);
  assert.equal(nextInput.threads[1].readState, unread);
  assert.equal(Object.hasOwn(nextInput.threads[1], 'pinned'), false);
});

test('Recent keeps its activation window across local midnight while labels advance through both DST transitions', () => {
  const moduleUrl = new URL('../public/activity-view.mjs', import.meta.url).href;
  const script = `
    import assert from 'node:assert/strict';
    import { createActivitySnapshot, selectActivitySections } from ${JSON.stringify(moduleUrl)};
    const stamp = (month, day, hour = 0, minute = 0) => new Date(2026, month - 1, day, hour, minute).getTime();
    const ids = view => view.sections.flatMap(section => section.items.map(thread => thread.id));
    for (const [month, today, firstDay, previousDay, nextDay] of [[3, 10, 4, 9, 11], [11, 3, 28, 2, 4]]) {
      const firstMonth = month === 11 ? 10 : month;
      const now = stamp(month, today, 23, 59);
      const input = { threads: [
        { id: 'first-midnight', updatedAt: stamp(firstMonth, firstDay) / 1000 },
        { id: 'before-first', updatedAt: (stamp(firstMonth, firstDay) - 1) / 1000 },
        { id: 'today', updatedAt: stamp(month, today, 10) / 1000 },
        { id: 'yesterday', updatedAt: stamp(month, previousDay, 10) / 1000 },
      ] };
      const snapshot = createActivitySnapshot(input, now);
      let view = selectActivitySections(snapshot, input, now);
      assert.deepEqual(ids(view), ['today', 'yesterday', 'first-midnight']);
      assert.deepEqual(view.sections.filter(section => section.kind === 'recent').map(section => section.relativeDay),
        ['today', 'yesterday', 'weekday']);
      view = selectActivitySections(snapshot, input, stamp(month, nextDay));
      assert.deepEqual(ids(view), ['today', 'yesterday', 'first-midnight']);
      assert.deepEqual(view.sections.filter(section => section.kind === 'recent').map(section => section.relativeDay),
        ['yesterday', 'weekday', 'weekday']);
      assert.equal(snapshot.recentRecencyById.get('first-midnight'), stamp(firstMonth, firstDay));
      const nextSnapshot = createActivitySnapshot(input, stamp(month, nextDay));
      assert.deepEqual(ids(selectActivitySections(nextSnapshot, input, stamp(month, nextDay))), ['today', 'yesterday']);
    }
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, TZ: 'America/New_York' }, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});
