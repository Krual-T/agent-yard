export const OUTPUT_LIMIT = 20_000;

export function nextGoalStatus(status) {
  return status === 'active' ? 'paused' : ['paused', 'blocked', 'usageLimited'].includes(status) ? 'active' : null;
}

// Read-state revisions are opaque. Only the response/event dispatch cursor can
// order receipts, independently of the thread's last message timestamp.
export function mergeReadStateMetadata(previous, incoming) {
  const result = { ...previous, ...incoming };
  const sampled = Object.hasOwn(incoming || {}, 'readStateEventCursor');
  const receipt = Object.hasOwn(incoming || {}, 'readState');
  const older = typeof previous?.readStateEventCursor === 'number'
    && (typeof incoming?.readStateEventCursor !== 'number' || incoming.readStateEventCursor < previous.readStateEventCursor);
  if (older || !sampled && !receipt) {
    for (const field of ['readState', 'readStateEventCursor']) {
      if (Object.hasOwn(previous || {}, field)) result[field] = previous[field];
      else delete result[field];
    }
  } else if (sampled && !receipt) delete result.readState;
  return result;
}

export function mergeThreadMetadata(...lists) {
  const byId = new Map();
  for (const thread of lists.flat()) {
    if (!thread?.id) continue;
    const previous = byId.get(thread.id);
    const older = previous && (thread.updatedAt ?? previous.updatedAt) < previous.updatedAt;
    const metadata = older ? previous : {
      id: thread.id,
      name: thread.name || thread.preview?.slice(0, 120) || previous?.name || '新对话',
      cwd: thread.cwd ?? previous?.cwd ?? '',
      createdAt: thread.createdAt ?? previous?.createdAt ?? 0,
      updatedAt: thread.updatedAt ?? previous?.updatedAt ?? 0,
      recencyAt: thread.recencyAt ?? previous?.recencyAt,
      status: thread.status ?? previous?.status,
      archived: thread.archived ?? previous?.archived ?? false,
      pinned: thread.pinned ?? previous?.pinned ?? false,
    };
    const read = mergeReadStateMetadata(previous, thread);
    for (const field of ['readState', 'readStateEventCursor']) {
      if (Object.hasOwn(read, field)) metadata[field] = read[field];
      else delete metadata[field];
    }
    byId.set(thread.id, metadata);
  }
  return [...byId.values()].sort((left, right) => right.updatedAt - left.updatedAt);
}

export function groupThreads(threads, projects) {
  const groups = [];
  const byPath = new Map();
  for (const project of projects) {
    if (byPath.has(project.path)) continue;
    const group = { ...project, threads: [] };
    groups.push(group);
    byPath.set(project.path, group);
  }
  const other = { path: null, name: '其他对话', threads: [] };
  for (const thread of threads) (byPath.get(thread.cwd) || other).threads.push(thread);
  if (other.threads.length) groups.push(other);
  return groups;
}

// Stream chunks stay separate until a view reads them. Tool output is bounded
// here as well as in the DOM, so a busy command cannot grow the browser heap.
class TextBuffer {
  constructor(text = '', limit = Infinity) {
    this.limit = limit;
    this.parts = [];
    this.head = 0;
    this.length = 0;
    this.truncated = false;
    this.append(text);
  }
  append(text) {
    if (!text) return;
    text = String(text);
    this.parts.push(text);
    this.length += text.length;
    while (this.length > this.limit) {
      const excess = this.length - this.limit;
      const first = this.parts[this.head];
      if (first.length <= excess) {
        this.length -= first.length;
        this.head++;
      } else {
        this.parts[this.head] = first.slice(excess);
        this.length -= excess;
      }
      this.truncated = true;
    }
    if (this.head > 128) {
      this.parts = this.parts.slice(this.head);
      this.head = 0;
    }
  }
  read() {
    if (this.parts.length - this.head > 1 || this.head) {
      this.parts = [this.parts.slice(this.head).join('')];
      this.head = 0;
    }
    return this.parts[0] || '';
  }
}

export function createThreadState(id) {
  return { id, thread: null, turns: new Map(), order: [], requests: new Map(), requestsRevision: null, nextCursor: null, turnPagesLoaded: false, revision: 0, settingsRevision: 0 };
}

function turnFor(state, id) {
  if (!id) return null;
  let turn = state.turns.get(id);
  if (!turn) {
    turn = { id, status: 'inProgress', items: new Map(), order: [], revision: 0 };
    state.turns.set(id, turn);
    state.order.push(id);
  }
  return turn;
}

function itemFor(turn, id, type = 'agentMessage') {
  if (!id) return null;
  let item = turn.items.get(id);
  if (!item) {
    item = { id, type, revision: 0, _complete: false };
    turn.items.set(id, item);
    turn.order.push(id);
  }
  return item;
}

function mergeItem(turn, incoming, complete = false) {
  const item = itemFor(turn, incoming.id, incoming.type);
  if (!item) return;
  complete ||= incoming.completedAtMs != null;
  if (item._complete && !complete) return;
  const { aggregatedOutput, output, ...metadata } = incoming;
  Object.assign(item, metadata);
  if (typeof incoming.text === 'string') item._text = new TextBuffer(incoming.text);
  if (item.type === 'reasoning') {
    for (const [field, buffer] of [['summary', '_reasoningSummary'], ['content', '_reasoningContent']]) {
      if (Array.isArray(incoming[field])) item[buffer] = incoming[field].map(part => new TextBuffer(typeof part === 'string' ? part : part.text || ''));
    }
    delete item._text;
  }
  if (typeof incoming.aggregatedOutput === 'string') item._output = new TextBuffer(incoming.aggregatedOutput, OUTPUT_LIMIT);
  if (typeof incoming.output === 'string') item._output = new TextBuffer(incoming.output, OUTPUT_LIMIT);
  if (Array.isArray(incoming.output)) {
    item._output = new TextBuffer(incoming.output.map(part => part.type === 'input_text' ? part.text : part.type === 'input_image' ? '[图片结果]' : part.type === 'input_audio' ? '[音频结果]' : '[加密结果]').join('\n'), OUTPUT_LIMIT);
  }
  item._complete ||= complete;
  item.revision++;
  turn.revision++;
}

function mergeTurn(state, incoming, complete = false, latestSnapshot = false) {
  const turn = turnFor(state, incoming.id);
  if (!turn) return;
  const { items, itemsNextCursor, ...metadata } = incoming;
  Object.assign(turn, metadata);
  if (Object.hasOwn(incoming, 'itemsNextCursor')) {
    if (latestSnapshot && turn.order.length && items?.length && !items.some(item => turn.items.has(item.id))) {
      turn.items = new Map();
      turn.order = [];
    }
    if (!turn.itemPagesLoaded || latestSnapshot && !turn.order.length) {
      turn.itemNextCursor = itemsNextCursor ?? null;
      turn.itemPagesLoaded = true;
    }
  }
  for (const item of items || []) mergeItem(turn, item, complete);
  turn.revision++;
}

export function mergeSnapshot(state, snapshot, { prepend = false } = {}) {
  if (snapshot.historyRevision !== undefined) state.historyRevision = snapshot.historyRevision;
  if (snapshot.thread) state.thread = mergeReadStateMetadata(state.thread, snapshot.thread);
  if (typeof snapshot.liveUpdates === 'boolean') state.liveUpdates = snapshot.liveUpdates;
  if (Object.hasOwn(snapshot, 'goalReadError')) state.goalReadError = snapshot.goalReadError;
  if (Object.hasOwn(snapshot, 'goal')) mergeGoal(state, snapshot.goal, snapshot.goalEventCursor);
  const turns = snapshot.turns || snapshot.thread?.turns || [];
  const previous = [...state.order];
  for (const turn of turns) {
    if (!prepend || !state.turns.has(turn.id)) {
      mergeTurn(state, turn, !isRunning(turn.status), !prepend);
      if (isRunning(turn.status)) {
        for (const item of state.turns.get(turn.id).items.values()) item._recovering = true;
      }
    }
  }
  const incoming = turns.map(turn => turn.id);
  const seen = new Set(incoming);
  state.order = prepend
    ? [...incoming, ...previous.filter(id => !seen.has(id))]
    : [...previous.filter(id => !seen.has(id)), ...incoming];
  if (prepend || !state.turnPagesLoaded || !previous.length) state.nextCursor = snapshot.nextCursor ?? null;
  state.turnPagesLoaded = true;
  if (!prepend && Array.isArray(snapshot.requests)) {
    const versioned = typeof snapshot.requestsRevision === 'number';
    if (!versioned || typeof state.requestsRevision !== 'number' || snapshot.requestsRevision >= state.requestsRevision) {
      state.requests = new Map(snapshot.requests.filter(request => request.method !== 'item/tool/call').map(request => [String(request.id), request]));
      state.requestsRevision = versioned ? snapshot.requestsRevision : null;
    }
  }
  state.revision++;
  return state;
}

function mergeGoal(state, goal, cursor) {
  if (typeof state.goalEventCursor === 'number' && (typeof cursor !== 'number' || cursor < state.goalEventCursor)) return false;
  state.goal = goal;
  state.goalKnown = true;
  state.goalReadError = '';
  state.goalEventCursor = cursor;
  return true;
}

export function mergeItemsPage(state, turnId, page, { prepend = false } = {}) {
  const turn = state.turns.get(turnId);
  if (!turn) return;
  const previous = [...turn.order];
  const ids = [];
  for (const entry of page.items || []) {
    if (entry.turnId && entry.turnId !== turnId) continue;
    const item = entry.item || entry;
    ids.push(item.id);
    if (!turn.items.has(item.id)) {
      mergeItem(turn, item, !isRunning(turn.status) || entry.completedAtMs != null);
      if (isRunning(turn.status)) turn.items.get(item.id)._recovering = true;
    }
  }
  const seen = new Set(ids);
  turn.order = prepend ? [...ids, ...previous.filter(id => !seen.has(id))] : [...previous.filter(id => !seen.has(id)), ...ids];
  if (turn.openingItemId && turn.items.has(turn.openingItemId)) {
    turn.order = [turn.openingItemId, ...turn.order.filter(id => id !== turn.openingItemId)];
  }
  turn.itemNextCursor = page.nextCursor ?? null;
  turn.itemPagesLoaded = true;
  turn.revision++;
  state.revision++;
}

export function replayAfterSnapshot(state, events, eventCursor) {
  for (const event of events) {
    const terminal = event.method === 'item/completed' || event.method === 'turn/completed';
    const versionedRequest = (event.method === 'workbench/request' || event.method === 'serverRequest/resolved') && typeof event.requestsRevision === 'number';
    const readReceipt = event.method === 'thread/readState/changed';
    const goalReceipt = event.method === 'thread/goal/updated' || event.method === 'thread/goal/cleared';
    if (!terminal && !versionedRequest && !readReceipt && !goalReceipt && typeof eventCursor === 'number' && typeof event.seq === 'number' && event.seq <= eventCursor) continue;
    applyEvent(state, event);
  }
  return state;
}

export function eventThreadId(event) {
  const params = event.params || {};
  return params.threadId || params.thread?.id || params.params?.threadId;
}

export function applyEvent(state, event) {
  const { method, params = {} } = event;
  const threadId = eventThreadId(event);
  if (threadId && threadId !== state.id) return false;
  if ((method === 'workbench/request' || method === 'serverRequest/resolved') && typeof event.requestsRevision === 'number') {
    if (typeof state.requestsRevision === 'number' && event.requestsRevision <= state.requestsRevision) return false;
    state.requestsRevision = event.requestsRevision;
  }
  if (method === 'workbench/request') {
    // Host tool execution does not ask the person reading the conversation for input.
    if (params.method === 'item/tool/call') return false;
    state.requests.set(String(params.id), params);
    state.revision++;
    return true;
  }
  if (method === 'serverRequest/resolved') {
    state.requests.delete(String(params.requestId ?? params.id));
    state.revision++;
    return true;
  }
  if (method === 'thread/name/updated') {
    if (state.thread) state.thread.name = params.threadName ?? params.name;
    state.revision++;
    return true;
  }
  if (method === 'thread/status/changed') {
    if (state.thread) state.thread.status = params.status;
    state.revision++;
    return true;
  }
  if (method === 'thread/goal/updated' || method === 'thread/goal/cleared') {
    if (threadId !== state.id || method === 'thread/goal/updated' && !Object.hasOwn(params, 'goal')) return false;
    if (!mergeGoal(state, method === 'thread/goal/cleared' ? null : params.goal, event.seq)) return false;
    state.revision++;
    return true;
  }
  if (method === 'thread/readState/changed') {
    if (threadId !== state.id || !Object.hasOwn(params, 'readState')) return false;
    state.thread = mergeReadStateMetadata(state.thread || { id: state.id }, {
      readState: params.readState, ...(typeof event.seq === 'number' ? { readStateEventCursor: event.seq } : {}),
    });
    state.revision++;
    return true;
  }
  if (method === 'thread/settings/updated') {
    if (threadId !== state.id || !params.settings) return false;
    let changed = false;
    for (const field of ['model', 'modelProvider', 'reasoningEffort', 'approvalPolicy', 'sandboxMode', 'serviceTier', 'collaborationMode', 'approvalsReviewer', 'permissionProfileId']) {
      if (!Object.hasOwn(params.settings, field)) continue;
      (state.thread ||= { id: state.id })[field] = params.settings[field];
      changed = true;
    }
    if (changed) { state.revision++; state.settingsRevision++; }
    return changed;
  }
  if (method === 'turn/started' || method === 'turn/completed') {
    if (!params.turn?.id) return false;
    const existing = state.turns.get(params.turn.id);
    if (method === 'turn/started' && existing && !isRunning(existing.status)) return false;
    mergeTurn(state, params.turn, method === 'turn/completed');
    state.revision++;
    return true;
  }
  if (method === 'error' && params.turnId) {
    const turn = turnFor(state, params.turnId);
    turn.error = params.error || { message: '执行发生错误' };
    turn.revision++;
    state.revision++;
    return true;
  }
  if (method === 'item/started' || method === 'item/completed') {
    const turn = turnFor(state, params.turnId);
    if (!turn || !params.item?.id) return false;
    if (method === 'item/started' && turn.items.get(params.item.id)?._recovering) return false;
    let item = params.item;
    if (item.type === 'contextCompaction') {
      item = { ...item, completed: method === 'item/completed',
        ...(method === 'item/started' ? { startedAtMs: turn.items.get(item.id)?.startedAtMs ?? item.startedAtMs ?? Date.now() } : {}) };
    }
    mergeItem(turn, item, method === 'item/completed');
    state.revision++;
    return true;
  }
  const isOutput = method === 'item/commandExecution/outputDelta' || method === 'item/fileChange/outputDelta';
  const isText = method === 'item/agentMessage/delta';
  const isPlan = method === 'item/plan/delta';
  const isReasoning = method === 'item/reasoning/summaryTextDelta' || method === 'item/reasoning/textDelta';
  if (isOutput || isText || isReasoning || isPlan) {
    const reasoningIndex = (method === 'item/reasoning/summaryTextDelta' ? params.summaryIndex : params.contentIndex) ?? 0;
    if (isReasoning && (!Number.isSafeInteger(reasoningIndex) || reasoningIndex < 0)) return false;
    const turn = turnFor(state, params.turnId);
    if (!turn || !params.itemId) return false;
    const item = itemFor(turn, params.itemId, isOutput ? 'commandExecution' : isReasoning ? 'reasoning' : isPlan ? 'plan' : 'agentMessage');
    // Final item snapshots supersede the deltas that preceded them.
    if (item._complete || item._recovering) return false;
    if (isReasoning) {
      const summary = method === 'item/reasoning/summaryTextDelta';
      const field = summary ? '_reasoningSummary' : '_reasoningContent';
      item[field] ||= [];
      item[field][reasoningIndex] ||= new TextBuffer();
      item[field][reasoningIndex].append(params.delta);
    } else {
      const field = isOutput ? '_output' : '_text';
      item[field] ||= new TextBuffer('', isOutput ? OUTPUT_LIMIT : Infinity);
      item[field].append(params.delta);
    }
    item.revision++;
    turn.revision++;
    state.revision++;
    return true;
  }
  return false;
}

export function isRunning(status) {
  return status === 'inProgress' || status === 'in_progress';
}

// Codex offers Resume after an interruption or a retryable transport/model error.
export function canResumeTurn(turn) {
  if (turn?.status === 'interrupted') return true;
  if (turn?.status !== 'failed' || !turn.error) return false;
  const { codexErrorInfo: info, message } = turn.error;
  if (info === 'serverOverloaded' || info === 'internalServerError') return true;
  if (info && typeof info === 'object') return ['httpConnectionFailed', 'responseStreamConnectionFailed',
    'responseStreamDisconnected', 'responseTooManyFailedAttempts'].some(key => Object.hasOwn(info, key));
  return info === 'other' && !/\b(?:usage|quota|rate[\s_-]+limit(?:s|ed|ing)?|billing|credits?)\b/i.test(message || '')
    && /\bmodel\s+is\s+temporarily\s+unavailable\b|^stream\s+disconnected\s+before\s+completion:\s*we['’]re\s+currently\s+processing\s+too\s+many\s+requests\b/i.test(message || '');
}

export function activeTurn(state) {
  for (let index = state.order.length - 1; index >= 0; index--) {
    const turn = state.turns.get(state.order[index]);
    if (isRunning(turn.status)) return turn;
  }
  return null;
}

export function itemText(item) {
  if (item.type === 'reasoning') return reasoningSummary(item).join('\n\n');
  if (item._text) return item._text.read();
  if (typeof item.text === 'string') return item.text;
  if (item.type === 'userMessage') {
    return (item.content || []).map(part => part.type === 'text' ? part.text : part.type === 'image' ? '[图片]' : part.type === 'localImage' ? `[图片：${part.path}]` : '').join('\n');
  }
  return '';
}

export function reasoningSummary(item) {
  return Array.from(item._reasoningSummary || item.summary || [], part => part instanceof TextBuffer ? part.read() : typeof part === 'string' ? part : part?.text || '');
}

export function itemOutput(item) {
  return item._output?.read() || '';
}

export function outputTruncated(item) {
  return Boolean(item._output?.truncated || item.outputTruncated);
}

export function visibleTurnIds(state, start, limit = 24) {
  return state.order.slice(Math.max(0, start), Math.max(0, start) + limit);
}
