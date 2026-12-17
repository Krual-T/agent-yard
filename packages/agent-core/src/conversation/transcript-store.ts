import type { AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import type { WorkspaceTurn } from './turn-types.ts';

/** Per-item lifecycle timing tracked like the App's module 47938. */
export interface ItemTiming {
  startedAtMs: number | null;
  completedAtMs: number | null;
  isInProgress?: boolean;
}

export interface ItemSlot {
  index: number;
  itemId: string;
}

export interface NormalizedTurnRecord {
  key: string;
  details: WorkspaceTurn;
  itemSlots: { length: number; entries: ItemSlot[] };
}

export interface TranscriptState {
  turnEntityKeys: string[];
  turnsByKey: Record<string, NormalizedTurnRecord>;
  itemsByKey: Record<string, AppServerItem>;
  itemTimingsById: Record<string, ItemTiming>;
  completedItemIds: Record<string, boolean>;
  agentMessageCompletedAtMsById: Record<string, number>;
  aeonAssistantMessageStartedAtMsById: Record<string, number>;
  commandExecutionStartedAtMsById: Record<string, number>;
  finalAssistantStartedAtMs?: number;
  firstTurnWorkItemStartedAtMs?: number;
}

export const itemKey = (turnKey: string, itemId: string) => `${turnKey}:${itemId}`;

export function createTranscriptState(): TranscriptState {
  return {
    turnEntityKeys: [],
    turnsByKey: {},
    itemsByKey: {},
    itemTimingsById: {},
    completedItemIds: {},
    agentMessageCompletedAtMsById: {},
    aeonAssistantMessageStartedAtMsById: {},
    commandExecutionStartedAtMsById: {},
  };
}

/** n.U: user prompts are excluded from work timing. */
export function isWorkItem(item: AppServerItem) {
  return item.type !== 'userMessage' && item.type !== 'hookPrompt';
}

/** n.h: a terminal assistant answer (phase unknown or final, not async). */
export function isTerminalAnswerItem(item: AppServerItem) {
  return item.type === 'agentMessage' && (item.phase == null || item.phase === 'final_answer') && item.delivery == null;
}

function noteTerminalAssistantStart(state: TranscriptState, method: string, item: AppServerItem) {
  if (item.type !== 'agentMessage') return;
  if (method === 'item/started' && item.phase == null) return;
  if (!isTerminalAnswerItem(item)) return;
  const started = state.aeonAssistantMessageStartedAtMsById[item.id];
  if (started != null) state.finalAssistantStartedAtMs = Math.max(state.finalAssistantStartedAtMs ?? started, started);
}

/** 47938.f: update item timings and completion flags for one lifecycle event. */
export function applyItemLifecycle(state: TranscriptState, method: 'item/started' | 'item/completed',
  params: Record<string, unknown>, options: { reconnect?: boolean; now?: number } = {}) {
  const item = record(params.item);
  if (typeof item.id !== 'string' || !item.id) return;
  const typed = item as AppServerItem;
  const now = options.now ?? Date.now();
  if (isWorkItem(typed) && state.firstTurnWorkItemStartedAtMs === undefined) state.firstTurnWorkItemStartedAtMs = now;
  if (method === 'item/started') {
    const startedAtMs = typeof params.startedAtMs === 'number' ? params.startedAtMs : now;
    if (options.reconnect) state.completedItemIds[item.id] = false;
    state.itemTimingsById[item.id] = { startedAtMs, completedAtMs: null, isInProgress: true };
    if (typed.type === 'commandExecution') state.commandExecutionStartedAtMsById[item.id] = startedAtMs;
    if (typed.type === 'agentMessage') {
      delete state.agentMessageCompletedAtMsById[item.id];
      state.aeonAssistantMessageStartedAtMsById[item.id] = startedAtMs;
      noteTerminalAssistantStart(state, method, typed);
    }
    return;
  }
  const completedAtMs = typeof params.completedAtMs === 'number' ? params.completedAtMs : now;
  if (typed.type === 'agentMessage') {
    noteTerminalAssistantStart(state, method, typed);
    state.agentMessageCompletedAtMsById[item.id] = completedAtMs;
    delete state.completedItemIds[item.id];
  } else if (options.reconnect) state.completedItemIds[item.id] = true;
  const previous = state.itemTimingsById[item.id];
  state.itemTimingsById[item.id] = { startedAtMs: previous?.startedAtMs ?? null, completedAtMs };
  if (typed.type === 'commandExecution' && typeof typed.durationMs === 'number' &&
      state.commandExecutionStartedAtMsById[item.id] == null) {
    state.commandExecutionStartedAtMsById[item.id] = completedAtMs - typed.durationMs;
  }
}

/** 47938.d: merge restored timings without losing a completed timestamp. */
export function mergeItemTimings(previous: Record<string, ItemTiming> | undefined, incoming: Record<string, ItemTiming> | undefined) {
  if (previous == null || incoming == null) return previous ?? incoming;
  const next: Record<string, ItemTiming> = { ...previous };
  for (const [id, timing] of Object.entries(incoming)) {
    const current = previous[id];
    if (current != null) {
      const completedAtMs = current.completedAtMs ?? timing.completedAtMs;
      next[id] = { startedAtMs: current.startedAtMs ?? timing.startedAtMs, completedAtMs,
        ...(completedAtMs == null ? { isInProgress: current.isInProgress ?? timing.isInProgress } : {}) };
    } else next[id] = timing;
  }
  return next;
}

export const maxOutputChars = 20_000;
const truncationPrefix = '[output truncated]\n';

function keepTail(value: string, maxChars: number) {
  const tail = value.slice(-maxChars);
  return value.length > maxChars ? tail : tail;
}

/** rE + applyOutputDeltas: retain the last maxChars characters of command output. */
export function truncateOutputDelta(current: string, delta: string, maxChars = maxOutputChars) {
  if (maxChars <= 0) {
    return { next: '', didTruncate: current.length > 0 || delta.length > 0, retainedLength: 0, appended: '' };
  }
  if (delta.length === 0) {
    return { next: current, didTruncate: current.length > maxChars, retainedLength: current.length, appended: '' };
  }
  if (delta.length >= maxChars) {
    const next = keepTail(delta, maxChars);
    return { next, didTruncate: true, retainedLength: 0, appended: next };
  }
  const truncates = current.length + delta.length > maxChars;
  const retained = truncates ? keepTail(current, maxChars - delta.length) : current;
  return { next: retained + delta, didTruncate: truncates, retainedLength: retained.length, appended: delta };
}

export function applyOutputDelta(item: AppServerItem, delta: string, maxChars = maxOutputChars): AppServerItem {
  const prefix = truncationPrefix;
  const raw = typeof item.aggregatedOutput === 'string' ? item.aggregatedOutput : '';
  const current = raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
  const result = truncateOutputDelta(current, delta, maxChars);
  const keepPrefix = result.didTruncate || current !== raw;
  return { ...item, aggregatedOutput: (keepPrefix ? prefix : '') + result.next };
}

/** Normalized turn/item index kept in sync with the TurnStream projection. */
export class TranscriptStore {
  private state: TranscriptState = createTranscriptState();

  read() { return this.state; }

  replaceTurn(turn: WorkspaceTurn) {
    const key = turn.id;
    const previous = this.state.turnsByKey[key];
    if (!this.state.turnsByKey[key]) this.state.turnEntityKeys.push(key);
    const entries: ItemSlot[] = [];
    const nextItems: Record<string, AppServerItem> = { ...this.state.itemsByKey };
    if (previous) for (const slot of previous.itemSlots.entries) delete nextItems[itemKey(key, slot.itemId)];
    for (const [index, item] of turn.items.entries()) {
      entries.push({ index, itemId: item.id });
      nextItems[itemKey(key, item.id)] = item;
    }
    this.state.itemsByKey = nextItems;
    this.state.turnsByKey[key] = { key, details: turn, itemSlots: { length: entries.length, entries } };
  }

  removeTurn(key: string) {
    const previous = this.state.turnsByKey[key];
    if (!previous) return;
    delete this.state.turnsByKey[key];
    this.state.turnEntityKeys = this.state.turnEntityKeys.filter(id => id !== key);
    const itemsByKey = { ...this.state.itemsByKey };
    for (const slot of previous.itemSlots.entries) delete itemsByKey[itemKey(key, slot.itemId)];
    this.state.itemsByKey = itemsByKey;
  }

  clear() {
    const timings = this.state.itemTimingsById;
    this.state = { ...createTranscriptState(), itemTimingsById: timings };
  }

  selectTurnItems(turnKey: string): AppServerItem[] {
    const turn = this.state.turnsByKey[turnKey];
    if (!turn) return [];
    return turn.itemSlots.entries
      .map(({ itemId }) => this.state.itemsByKey[itemKey(turnKey, itemId)])
      .filter((item): item is AppServerItem => item != null);
  }

  toWorkspaceTurn(turnKey: string): WorkspaceTurn | undefined {
    return this.state.turnsByKey[turnKey]?.details;
  }

  applyLifecycle(method: 'item/started' | 'item/completed', params: Record<string, unknown>, options?: { reconnect?: boolean; now?: number }) {
    const next: TranscriptState = { ...this.state };
    next.itemTimingsById = { ...this.state.itemTimingsById };
    next.completedItemIds = { ...this.state.completedItemIds };
    next.agentMessageCompletedAtMsById = { ...this.state.agentMessageCompletedAtMsById };
    next.aeonAssistantMessageStartedAtMsById = { ...this.state.aeonAssistantMessageStartedAtMsById };
    next.commandExecutionStartedAtMsById = { ...this.state.commandExecutionStartedAtMsById };
    applyItemLifecycle(next, method, params, options);
    this.state = next;
  }
}
