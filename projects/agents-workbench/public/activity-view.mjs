import { mergeReadStateMetadata } from './state.mjs';
import { isReadState } from './read-state.mjs';

const ranks = { waiting: 0, unread: 1, active: 2, idle: 3 };
const waitingFlags = ['waitingOnApproval', 'waitingOnUserInput'];

function recency(thread) {
  for (const value of [thread.recencyAt, thread.updatedAt, thread.createdAt]) {
    if (typeof value === 'number' && Number.isFinite(value)) return value * 1000;
  }
  return 0;
}

function dayStart(now) {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function recentStart(now) {
  const date = new Date(dayStart(now));
  date.setDate(date.getDate() - 6);
  return date.getTime();
}

function attention(thread, pendingIds) {
  if (pendingIds.has(thread.id) || waitingFlags.some(flag => thread.status?.activeFlags?.includes(flag))) return 'waiting';
  if (isReadState(thread.readState) && thread.readState.firstUnread) return 'unread';
  return thread.status?.type === 'active' ? 'active' : 'idle';
}

function readInput(input) {
  const threads = new Map();
  const realIds = new Set();
  const pinnedIds = new Set();
  for (const thread of input.pinnedThreads || []) {
    if (thread?.id && thread.pinned !== false && !thread.archived) pinnedIds.add(thread.id);
  }
  for (const thread of input.threads || []) {
    if (!thread?.id) continue;
    threads.set(thread.id, mergeReadStateMetadata(threads.get(thread.id), thread));
    realIds.add(thread.id);
  }
  for (const thread of input.pinnedThreads || []) {
    if (!thread?.id) continue;
    const previous = threads.get(thread.id);
    threads.set(thread.id, mergeReadStateMetadata(thread, previous || {}));
    realIds.add(thread.id);
  }
  const pendingIds = new Set((input.pendingRequests || [])
    .filter(request => ['approval', 'question'].includes(request.kind) && request.threadId)
    .map(request => request.threadId));
  for (const id of pendingIds) {
    if (!threads.has(id)) threads.set(id, { id, name: '待处理对话', status: { type: 'notLoaded' } });
  }
  for (const [id, thread] of threads) {
    if (thread.archived) pinnedIds.delete(id);
    threads.set(id, { ...thread, pinned: pinnedIds.has(id) });
  }
  return { threads, realIds, pinnedIds, pendingIds };
}

function liveItem(item, source) {
  const incoming = source.realIds.has(item.thread.id) ? source.threads.get(item.thread.id) : null;
  const thread = mergeReadStateMetadata(item.thread, incoming || {});
  if (thread.archived) return null;
  const pendingOnly = item.pendingOnly && !incoming;
  if (pendingOnly) thread.status = { type: 'notLoaded' };
  thread.pinned = source.pinnedIds.has(thread.id);
  return { thread, pendingOnly: Boolean(pendingOnly) };
}

function allThreads(priorityItems, source) {
  const threads = new Map(source.threads);
  for (const { thread } of priorityItems) threads.set(thread.id, thread);
  return threads;
}

function rememberRecent(snapshot, input, source) {
  const remembered = new Map(snapshot.recentRecencyById);
  const priorityIds = new Set(snapshot.priorityItems.map(({ thread }) => thread.id));
  const showPriority = input.showPriority !== false;
  const cutoff = recentStart(snapshot.activatedAt);
  for (const thread of allThreads(snapshot.priorityItems, source).values()) {
    if (thread.archived) { remembered.delete(thread.id); continue; }
    if (showPriority && (priorityIds.has(thread.id) || attention(thread, source.pendingIds) !== 'idle')) continue;
    if (input.showPinned === true && snapshot.pinnedItemIds.has(thread.id)) continue;
    const at = recency(thread);
    if ((at >= cutoff || !showPriority && priorityIds.has(thread.id)) && !remembered.has(thread.id)) remembered.set(thread.id, at);
  }
  return remembered;
}

// Keep this snapshot in the navigation session. The module never stores a
// catalog or changes Codex read state; callers reconcile when metadata changes.
export function createActivitySnapshot(input, now = Date.now()) {
  const source = readInput(input);
  return reconcileActivitySnapshot({ activatedAt: now, priorityItems: [], pinnedItemIds: source.pinnedIds, knownThreadIds: source.realIds,
    recentRecencyById: new Map(), visibleCount: 10 }, input);
}

export function reconcileActivitySnapshot(snapshot, input) {
  const source = readInput(input);
  const newborns = [...source.threads.values()].filter(thread => source.realIds.has(thread.id)
    && !snapshot.knownThreadIds.has(thread.id) && !thread.archived
    && typeof thread.createdAt === 'number' && Number.isFinite(thread.createdAt)
    && thread.createdAt >= Math.floor(snapshot.activatedAt / 1000));
  const newbornIds = new Set(newborns.map(thread => thread.id));
  const priorityItems = [
    ...newborns.map(thread => ({ thread: { ...thread }, pendingOnly: false })),
    ...snapshot.priorityItems.map(item => liveItem(item, source)).filter(Boolean)
      .filter(({ thread }) => !newbornIds.has(thread.id)),
  ];
  const heldIds = new Set(priorityItems.map(({ thread }) => thread.id));
  const candidates = [...source.threads.values()].filter(thread => !thread.archived && !heldIds.has(thread.id)
    && attention(thread, source.pendingIds) !== 'idle');
  candidates.sort((left, right) => ranks[attention(left, source.pendingIds)] - ranks[attention(right, source.pendingIds)]
    || recency(right) - recency(left));
  for (const thread of candidates) {
    priorityItems.push({ thread: { ...thread }, pendingOnly: !source.realIds.has(thread.id) });
    heldIds.add(thread.id);
  }
  const pinnedItemIds = new Set([...snapshot.pinnedItemIds].filter(id => source.pinnedIds.has(id)));
  for (const id of source.pinnedIds) {
    if (input.showPinned !== true || input.showPriority === false
      || attention(source.threads.get(id), source.pendingIds) === 'idle' || !heldIds.has(id) || snapshot.pinnedItemIds.has(id)) {
      pinnedItemIds.add(id);
    }
  }
  const knownThreadIds = new Set([...snapshot.knownThreadIds, ...source.realIds]);
  const next = { ...snapshot, priorityItems, pinnedItemIds, knownThreadIds };
  next.recentRecencyById = rememberRecent(next, input, source);
  return next;
}

export function clearReadActivity(snapshot, input) {
  const source = readInput(input);
  const current = reconcileActivitySnapshot(snapshot, input);
  return reconcileActivitySnapshot({ ...current,
    priorityItems: current.priorityItems.filter(({ thread }) => attention(thread, source.pendingIds) !== 'idle'),
    recentRecencyById: new Map(),
  }, input);
}

export function expandActivitySnapshot(snapshot) {
  return { ...snapshot, visibleCount: snapshot.visibleCount + 10 };
}

export function selectActivitySections(snapshot, input, now = Date.now()) {
  const source = readInput(input);
  const held = snapshot.priorityItems.map(item => liveItem(item, source)).filter(Boolean);
  const threads = allThreads(held, source);
  const showPriority = input.showPriority !== false;
  const showPinned = input.showPinned === true;
  const pinnedIds = new Set([...source.pinnedIds].filter(id => snapshot.pinnedItemIds.has(id)));
  const priorityIds = new Set(showPriority ? held.map(({ thread }) => thread.id) : []);
  const heldIds = new Set(held.map(({ thread }) => thread.id));
  const sections = [];
  const priority = showPriority ? held.filter(({ thread }) => !showPinned || !pinnedIds.has(thread.id))
    .map(({ thread }) => thread) : [];
  if (showPriority) sections.push({ kind: 'priority', items: priority });
  if (showPinned) {
    const pinned = [...pinnedIds].map(id => threads.get(id)).filter(thread => thread && !thread.archived);
    if (pinned.length) sections.push({ kind: 'pinned', items: pinned });
  }
  const cutoff = recentStart(snapshot.activatedAt);
  const recent = [...threads.values()].filter(thread => !thread.archived && !priorityIds.has(thread.id)
    && (!showPinned || !pinnedIds.has(thread.id))
    && (!showPriority || attention(thread, source.pendingIds) === 'idle'))
    .map(thread => ({ thread, at: showPriority ? snapshot.recentRecencyById.get(thread.id) ?? recency(thread) : recency(thread) }))
    .filter(({ thread, at }) => at >= cutoff || !showPriority && heldIds.has(thread.id))
    .sort((left, right) => right.at - left.at);
  const today = dayStart(now);
  const previousDay = new Date(today);
  previousDay.setDate(previousDay.getDate() - 1);
  for (const { thread, at } of recent) {
    const day = dayStart(at);
    const previous = sections.at(-1);
    if (previous?.kind === 'recent' && previous.dayStart === day) previous.items.push(thread);
    else sections.push({ kind: 'recent', dayStart: day,
      relativeDay: day === today ? 'today' : day === previousDay.getTime() ? 'yesterday' : 'weekday', items: [thread] });
  }
  const totalCount = sections.reduce((total, section) => total + section.items.length, 0);
  let remaining = snapshot.visibleCount;
  return {
    sections: sections.flatMap(section => {
      const items = section.items.slice(0, remaining);
      remaining -= items.length;
      return items.length || section.kind === 'priority' ? [{ ...section, items }] : [];
    }),
    totalCount,
    hasMoreKnown: totalCount > snapshot.visibleCount,
    hasReadPriority: priority.some(thread => attention(thread, source.pendingIds) === 'idle'),
  };
}
