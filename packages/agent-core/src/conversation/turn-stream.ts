import type { AppServerItem, ThreadResponse, AppServerTurn } from '@agent-yard/protocol';
import { ResumeBuffer } from './resume-buffer.ts';
import { record } from '@agent-yard/protocol';
import { questionReplies } from './async-questions.ts';
import { applyTurnItemEvent, isActivity } from './turn-item-events.ts';
import { isDisplayAnswer } from './turn-display-model.ts';
import { readAppServerEvent, type AppServerEventEnvelope } from './app-server-event-model.ts';
import { isSourceItem, type SourceItemsByTurn } from './conversation-sources-model.ts';
import { TranscriptStore, isTerminalAnswerItem, isWorkItem } from './transcript-store.ts';
import { placeRequestActivity } from './turn-request-activity.ts';
import { mcpAppUri } from './mcp-app-model.ts';
import { conversationScope, pendingMessages } from '../messaging/pending-messages-store.ts';
import { lastMatching, notificationStateItem, readHookRun, readTurnPlan, retainedStateItem, reviewEvent, todoListItemFromPlan, upsertHookRun } from './turn-state-events.ts';
import type { WorkspaceTurn } from './turn-types.ts';
export type { WorkspaceTurn } from './turn-types.ts';

const empty: readonly WorkspaceTurn[] = [];
export interface FrameScheduler { schedule(callback: () => void): () => void; }
export type AppServerTransportMessage = { source?: unknown; origin?: string; data: unknown };
type MessageSubscription = (receive: (message: AppServerTransportMessage) => void) => () => void;
const defaultScheduler: FrameScheduler = { schedule(callback) { let active = true; Promise.resolve().then(() => { if (active) callback(); }); return () => { active = false; }; } };
function observedState(turn: WorkspaceTurn) {
  return { ...(turn.plan !== undefined ? { plan: turn.plan } : {}),
    ...(turn.planResolved !== undefined ? { planResolved: turn.planResolved } : {}),
    ...(turn.hookRuns !== undefined ? { hookRuns: turn.hookRuns } : {}) };
}
const hasObservedState = (turn: WorkspaceTurn) => turn.plan !== undefined || turn.planResolved !== undefined || !!turn.hookRuns?.length;
function workTiming(turn: WorkspaceTurn) {
  return {
    ...(turn.firstTurnWorkItemStartedAtMs != null ? { firstTurnWorkItemStartedAtMs: turn.firstTurnWorkItemStartedAtMs } : {}),
    ...(turn.finalAssistantStartedAtMs != null ? { finalAssistantStartedAtMs: turn.finalAssistantStartedAtMs } : {}),
    ...(turn.interruptedByThisClient ? { interruptedByThisClient: true as const } : {}),
  };
}
const unanchoredDeltas = new WeakSet<AppServerItem>();
function items(previous: readonly AppServerItem[], incoming: readonly AppServerItem[], mode?: 'history-first' | 'prefer-live' | 'recover') {
  if (mode === 'prefer-live') {
    const observed = new Map(previous.map(item => [item.id, item]));
    incoming = incoming.map(item => {
      const previous = observed.get(item.id);
      if (!previous) return item;
      // A saved final reply can repair a missed suffix after a disconnect.
      if (item.type === 'agentMessage' && typeof item.text === 'string' &&
          typeof previous.text === 'string' && item.text.startsWith(previous.text)) return { ...previous, ...item };
      return previous;
    });
  }
  const positions = new Map(incoming.map((item, index) => [item.id, index]));
  const merged: AppServerItem[] = [];
  let cursor = 0;
  for (const item of previous) {
    const at = positions.get(item.id);
    if (at === undefined) merged.push(item);
    else if (at >= cursor) {
      // A summary contains the user messages but omits the activity between
      // them. Shared IDs anchor the intervening streamed items in place.
      merged.push(...incoming.slice(cursor, at + 1));
      cursor = at + 1;
    }
  }
  // During reconnect a delta can arrive before the history page, with no
  // item/started or phase. The page may even contain the missing prompt.
  // Never move a shared reply, a partial answer or an async question.
  const tail = incoming.slice(cursor);
  const last = merged.at(-1);
  const recoveringDelta = mode === 'recover' && last && unanchoredDeltas.has(last) &&
    (cursor === 0 || tail.every(isActivity));
  const finalAhead = (mode === 'history-first' || mode === 'recover') &&
    !!last && isDisplayAnswer(last) && tail.every(isActivity);
  if (tail.length && last?.type === 'agentMessage' && last.delivery !== 'async' &&
      !positions.has(last.id) && (recoveringDelta || finalAhead)) {
    merged.splice(merged.length - 1, 0, ...tail);
  } else merged.push(...tail);
  return merged;
}

function retainedActivity(saved: AppServerTurn, observed: readonly AppServerItem[], inspectedTurnId?: string) {
  const anchors = new Set(saved.items.map(item => item.id));
  // A running app frame keeps its activity anchors until a full saved read.
  // Otherwise a summary would move it past the final answer and remount it.
  if (saved.itemsView === 'full') return observed.some(notificationStateItem)
    ? observed.filter(item => notificationStateItem(item) || anchors.has(item.id)) : [];
  const expanded = saved.status === 'interrupted' || saved.id === inspectedTurnId || observed.some(mcpAppUri);
  // Summaries can omit both an async question and its mid-turn user reply.
  // Keep the receipt alongside the question until a full read replaces them.
  return observed.filter(item => item.type === 'agentMessage' || retainedStateItem(item) || mcpAppUri(item) ||
    anchors.has(item.id) || (item.type === 'userMessage' && questionReplies(item).length > 0) || expanded && isActivity(item));
}

/** Summaries fill saved items without removing observed assistant blocks.
 * A full saved turn can replace the corresponding transient contents. */
export function mergeLiveTurns(history: readonly AppServerTurn[] = empty, live: readonly WorkspaceTurn[],
  inspectedTurnId?: string): readonly WorkspaceTurn[] {
  if (!live.length) return history;
  const merged = new Map<string, WorkspaceTurn>(history.map(turn => [turn.id, turn]));
  for (const turn of live) {
    const saved = merged.get(turn.id);
    if (saved && saved.status !== 'inProgress') {
      const activity = retainedActivity(saved, turn.items, inspectedTurnId);
      if (activity.length || turn.diff !== undefined || turn.retryMessage !== undefined || hasObservedState(turn)) {
        merged.set(turn.id, { ...saved, ...observedState(turn),
          items: activity.length ? items(activity, saved.items, saved.itemsView === 'full' ? undefined : 'prefer-live') : saved.items,
          ...(turn.diff !== undefined ? { diff: turn.diff } : {}),
          ...(turn.retryMessage !== undefined ? { retryMessage: turn.retryMessage } : {}),
          ...workTiming(turn) });
      }
      continue;
    }
    merged.set(turn.id, saved ? { ...turn, items: items(saved.items, turn.items, 'history-first') } : turn);
  }
  const ordered = [...merged.values()];
  for (const admission of live) {
    if (!admission.hookAdmission || !admission.hookAdmissionBeforeTurnId) continue;
    const position = ordered.findIndex(turn => turn.id === admission.id);
    if (position < 0) continue;
    const [observed] = ordered.splice(position, 1);
    const before = ordered.findIndex(turn => turn.id === admission.hookAdmissionBeforeTurnId);
    // A historical admission belongs to its original position, not after newer work.
    if (before >= 0) ordered.splice(before, 0, observed!);
  }
  return ordered;
}

export class TurnStream {
  readonly threadId: string;
  readonly hostId: string;
  private readonly turns = new Map<string, WorkspaceTurn & { historyOwned?: true }>();
  private readonly pendingSteers = new Map<string, AppServerItem[]>();
  readonly transcript = new TranscriptStore();
  private inspectedTurnId?: string;
  private readonly finishedItems = new Map<string, Set<string>>();
  private readonly interruptedByClient = new Set<string>();
  private activeHistoryAnchor?: { turnId: string; itemId?: string };
  private readonly listeners = new Set<() => void>();
  private snapshot: readonly WorkspaceTurn[] = empty;
  private sourceItems: SourceItemsByTurn = new Map();
  private sourceSnapshot = this.sourceItems;
  // A revert notification carries no turn id. Only narrow its scope while
  // this client is reverting a validated latest turn.
  editingTurnId?: string;

  private historyRevision = 0;
  private readonly activityReads = new Map<string, Promise<AppServerItem[]>>();
  private attachment?: { result: Promise<ThreadResponse>; pending: boolean };
  private cancelFrame?: () => void;
  private unsubscribe?: () => void;
  private listening = false;
  constructor(threadId: string, hostId = 'local') { this.threadId = threadId; this.hostId = hostId; }

  readonly read = () => this.snapshot;
  readonly readTranscript = () => this.transcript.read();
  readonly readSources = () => this.sourceSnapshot;
  readonly readInspectedTurn = () => this.inspectedTurnId;
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  /** One attachment per view, shared by history and composer settings. A
   * reconnect or settings write refreshes it; overlapping refreshes still join. */
  resume(load: (threadId: string, hostId: string) => Promise<ThreadResponse>, refresh = false) {
    if (this.attachment && (!refresh || this.attachment.pending)) return this.attachment.result;
    const entry = { result: load(this.threadId, this.hostId), pending: true };
    this.attachment = entry;
    void entry.result.then(() => { entry.pending = false; }, () => {
      if (this.attachment === entry) this.attachment = undefined;
    });
    return entry.result;
  }

  connect(subscribe?: MessageSubscription, scheduler: FrameScheduler = defaultScheduler, source?: unknown, origin?: string) {
    if (this.listening) return;
    this.listening = true;
    if (subscribe) this.unsubscribe = subscribe(this.receive);
    this.scheduler = scheduler;
    this.messageSource = source;
    this.messageOrigin = origin;
    if (this.turns.size || this.sourceSnapshot !== this.sourceItems) this.schedule();
  }

  private buffer?: ResumeBuffer;

  private recoveryOwner?: object;
  beginRecovery(owner?: object) {
    if (this.buffer && this.recoveryOwner !== owner) return;
    this.buffer ??= new ResumeBuffer();
    this.recoveryOwner = owner;
  }

  finishRecovery(history: readonly AppServerTurn[] = [], owner?: object) {
    if (owner && this.recoveryOwner !== owner) return;
    this.recoveryOwner = undefined;
    const buffered = this.buffer;
    this.buffer = undefined;
    buffered?.replay(history, message => this.applyMessage(message));
  }

  // A view can leave during its history read. Its pending callback is
  // cancelled, so drain queued events now and keep consuming live deltas.
  releaseRecovery(owner: object) {
    this.finishRecovery([], owner);
  }

  leaveView() {
    this.finishRecovery();
    // Saved turns reopen from paginated history with Work folded. Keeping
    // their old live blocks here would render them outside Work on reentry.
    this.inspectedTurnId = undefined;
    for (const [id, turn] of this.turns) {
      if (turn.status === 'inProgress') continue;
      this.turns.delete(id);
      this.transcript.removeTurn(id);
      this.finishedItems.delete(id);
    }
    this.schedule();
    this.attachment = undefined;
  }

  disconnect() {
    this.recoveryOwner = undefined;
    this.buffer = undefined;
    if (!this.listening) return;
    this.listening = false;
    this.attachment = undefined;
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.cancelFrame?.();
    this.cancelFrame = undefined;
  }

  markInterrupted(turnId: string) {
    this.interruptedByClient.add(turnId);
    const turn = this.turns.get(turnId);
    if (turn && !turn.interruptedByThisClient) {
      const marked = { ...turn, interruptedByThisClient: true as const };
      this.turns.set(turnId, marked);
      this.transcript.replaceTurn(marked);
      this.schedule();
    }
  }

  inspectTool(turnId: string) {
    if (this.inspectedTurnId === turnId) return;
    if (this.inspectedTurnId !== undefined && this.turns.get(this.inspectedTurnId)?.status === 'completed') {
      this.dropHistoryActivity(this.inspectedTurnId);
    }
    this.inspectedTurnId = turnId;
    this.schedule();
  }

  private scheduler: FrameScheduler = defaultScheduler;
  private messageSource?: unknown;
  private messageOrigin?: string;
  readonly receive = (event: AppServerTransportMessage) => {
    if (this.messageSource !== undefined && event.source !== this.messageSource) return;
    if (this.messageOrigin !== undefined && event.origin !== this.messageOrigin) return;
    const raw = record(event.data);
    if (raw.hostId !== this.hostId) return;
    if (raw.type === 'codex-app-server-connection-changed' && raw.state !== 'connected') {
      this.historyRevision++;
      this.activityReads.clear();
      this.activeHistoryAnchor = undefined;
      this.attachment = undefined;
      this.buffer = undefined;
      this.recoveryOwner = undefined;
    }
    const message = readAppServerEvent(raw);
    if (!message || message.params.threadId !== this.threadId) return;
    if (message.method === 'thread/reverted') { this.buffer = undefined; this.recoveryOwner = undefined; }
    if (this.buffer) {
      this.buffer.push(message);
      return;
    }
    this.applyMessage(message);
  };

  private applyMessage(message: AppServerEventEnvelope) {
    if (message.source === 'request') {
      const { threadId, turnId } = message.params, { id } = message;
      if ((message.method === 'mcpServer/elicitation/request' || message.method === 'item/tool/requestUserInput') &&
          threadId === this.threadId && typeof turnId === 'string' &&
          (typeof id === 'string' || typeof id === 'number')) {
        const anchor = this.turns.get(turnId)?.items.at(-1)?.id ??
          (this.activeHistoryAnchor?.turnId === turnId ? this.activeHistoryAnchor.itemId : undefined);
        placeRequestActivity({ hostId: this.hostId, threadId, turnId, id }, anchor ?? null);
      }
      return;
    }
    const params = message.params;
    if (message.method === 'thread/reverted') {
      const id = this.editingTurnId;
      if (id) {
        this.turns.delete(id);
        this.pendingSteers.delete(id);
        this.transcript.removeTurn(id);
        this.finishedItems.delete(id);
        this.interruptedByClient.delete(id);
        if (this.inspectedTurnId === id) this.inspectedTurnId = undefined;
        const remaining = new Map(this.sourceItems);
        remaining.delete(id);
        this.sourceItems = remaining;
      } else {
        this.turns.clear();
        this.pendingSteers.clear();
        this.transcript.clear();
        this.inspectedTurnId = undefined;
        this.finishedItems.clear();
        this.interruptedByClient.clear();
        this.sourceItems = new Map();
      }
      this.activeHistoryAnchor = undefined;
      this.historyRevision++;
      this.schedule();
      return;
    }
    if (message.method === 'turn/started' || message.method === 'turn/completed') {
      const turn = record(params.turn);
      if (typeof turn.id !== 'string') return;
      if (turn.status !== 'inProgress' && turn.status !== 'completed' && turn.status !== 'failed' && turn.status !== 'interrupted') return;
      if (message.method === 'turn/started') {
        for (const admission of this.turns.values()) if (admission.hookAdmission) {
          if (admission.hookRuns?.some(({ run }) => run.status === 'blocked' || run.status === 'failed' || run.status === 'stopped')) {
            if (!admission.hookAdmissionBeforeTurnId) {
              const flagged = { ...admission, hookAdmissionBeforeTurnId: turn.id };
              this.turns.set(admission.id, flagged);
              this.transcript.replaceTurn(flagged);
            }
            continue;
          }
          this.turns.delete(admission.id);
          this.transcript.removeTurn(admission.id);
          const prior = this.turns.get(turn.id);
          const merged: WorkspaceTurn = { id: turn.id, status: turn.status as WorkspaceTurn['status'], items: [], ...prior,
            hookRuns: [...admission.hookRuns ?? [], ...prior?.hookRuns ?? []] };
          this.turns.set(turn.id, merged);
          this.transcript.replaceTurn(merged);
        }
      }
      const started = message.method === 'turn/started';
      const existing = this.turns.get(turn.id);
      this.patchTurn({ id: turn.id, status: turn.status,
        // Like the pinned client, completion owns status/timing, not items.
        // Its sparse item snapshot may predate deltas already on screen.
        items: started && Array.isArray(turn.items) ? turn.items as AppServerItem[] : [],
        ...(typeof turn.startedAt === 'number' ? { startedAt: turn.startedAt }
          : started ? { startedAt: existing?.startedAt ?? Date.now() / 1000 } : {}),
        ...(typeof turn.completedAt === 'number' ? { completedAt: turn.completedAt } : {}),
        ...(typeof turn.durationMs === 'number' ? { durationMs: turn.durationMs } : {}),
        // A completion event often carries a sparse summary view. Keep the
        // live full view already accumulated from items and turn/started.
        ...(started && !existing?.itemsView && typeof turn.itemsView === 'string' ? { itemsView: turn.itemsView } : {}),
        ...(started && !existing ? { firstTurnWorkItemStartedAtMs: null, finalAssistantStartedAtMs: null } : {}),
        ...(turn.error ? { error: turn.error as AppServerTurn['error'] } : {}),
        // A terminal lifecycle event ends any transient retry notice.
        retryMessage: undefined });
      return;
    }
    if (message.method === 'hook/started' || message.method === 'hook/completed') {
      const run = readHookRun(params.run);
      if (!run) return;
      const matched = lastMatching(this.turns.values(), turn => !!turn.hookRuns?.some(entry => entry.run.id === run.id &&
        (entry.run.status === 'running' || run.completedAt !== null && entry.run.completedAt === run.completedAt)));
      const active = lastMatching(this.turns.values(), turn => turn.status === 'inProgress');
      const turnId = typeof params.turnId === 'string' ? params.turnId : matched?.id ?? active?.id ?? this.activeHistoryAnchor?.turnId ?? 'hook-admission:' + run.id;
      const current = this.turns.get(turnId);
      const admission = params.turnId == null && !active && !this.activeHistoryAnchor && (!current || current.hookAdmission);
      this.patchTurn({ id: turnId, status: current?.status ?? (admission ? 'completed' : 'inProgress'), items: [],
        hookRuns: upsertHookRun(current?.hookRuns, run), ...(admission ? { hookAdmission: true } : {}) });
      return;
    }
    if (typeof params.turnId !== 'string') return;
    const current = this.turns.get(params.turnId);
    if (message.method === 'turn/plan/updated' && (!current || current.status === 'inProgress')) {
      const plan = readTurnPlan(params);
      if (plan) this.patchTurn({ id: params.turnId, status: 'inProgress', items: [todoListItemFromPlan(params.turnId, plan)], plan });
      return;
    }
    if (message.method === 'model/rerouted' && typeof params.fromModel === 'string' && typeof params.toModel === 'string' && typeof params.reason === 'string') {
      const item = { id: 'model-rerouted:' + JSON.stringify([params.fromModel, params.toModel, params.reason]), type: 'modelRerouted',
        fromModel: params.fromModel, toModel: params.toModel, reason: params.reason };
      this.patchTurn({ id: params.turnId, status: current?.status ?? 'inProgress', items: [item] });
      return;
    }
    const reviewId = 'automatic-approval-review:' + params.reviewId;
    const review = reviewEvent(message.method, params, current?.items.find(item => item.id === reviewId));
    if (review) {
      this.patchTurn({ id: params.turnId, status: current?.status ?? 'inProgress', items: [review] });
      return;
    }
    if (message.method === 'turn/diff/updated' && typeof params.diff === 'string') {
      this.patchTurn({ id: params.turnId, status: current?.status ?? 'inProgress', items: [], diff: params.diff });
      return;
    }
    if (current && current.status !== 'inProgress') return;
    if (message.method === 'error' && params.willRetry === true) {
      const { message } = record(params.error);
      if (typeof message === 'string' && message) {
        this.patchTurn({ id: params.turnId, status: 'inProgress', items: [], retryMessage: message.replace(/^Reconnecting(?:\.{3}|…)/, 'Reconnecting') });
      }
      return;
    }
    if (!message.method.startsWith('item/')) return;
    const lifecycle = message.method === 'item/started' || message.method === 'item/completed';
    if (lifecycle) this.transcript.applyLifecycle(message.method as 'item/started' | 'item/completed', params);
    const timing = lifecycle ? this.workTimingFor(message.method as 'item/started' | 'item/completed', params as Record<string, unknown>, current) : {};
    const itemId = lifecycle ? record(params.item).id : params.itemId;
    if (typeof itemId !== 'string') return;
    const finished = this.finishedItems.get(params.turnId);
    if (finished?.has(itemId) && message.method !== 'item/completed') return;
    const prior = current?.items.find(item => item.id === itemId);
    const applied = applyTurnItemEvent(message.method, params, prior);
    if (!applied) return;
    // steeringUserMessage belongs to the turn it steers, not the turn that
    // happened to accept it. Relocate immediately or hold until targetTurnId arrives.
    if (applied.type === 'steeringUserMessage' && typeof applied.targetTurnId === 'string' &&
        applied.targetTurnId !== params.turnId) {
      const target = this.turns.get(applied.targetTurnId);
      if (target) {
        this.patchTurn({ id: target.id, status: target.status, items: [applied] });
        return;
      }
      const queued = this.pendingSteers.get(applied.targetTurnId) ?? [];
      const index = queued.findIndex(existing => existing.id === applied.id);
      if (index >= 0) queued[index] = applied;
      else queued.push(applied);
      this.pendingSteers.set(applied.targetTurnId, queued);
      return;
    }
    const item = applied;
    // A lifecycle record replaces the provisional item and supplies its own ordering.
    if (message.method === 'item/agentMessage/delta' && (!prior || unanchoredDeltas.has(prior))) {
      unanchoredDeltas.add(item);
    }
    if (message.method === 'item/completed') {
      const set = finished ?? new Set<string>();
      set.add(item.id);
      if (!finished) this.finishedItems.set(params.turnId, set);
    }
    this.patchTurn({ id: params.turnId, status: 'inProgress', items: [item], retryMessage: undefined, ...timing });
  };

  /** 47938.eL + eU: keep per-turn work timing independent from saved history. */
  private workTimingFor(method: 'item/started' | 'item/completed', params: Record<string, unknown>, turn: WorkspaceTurn | undefined): Partial<WorkspaceTurn> {
    const item = record(params.item);
    if (typeof item.id !== 'string') return {};
    const typed = item as AppServerItem;
    const update: Partial<WorkspaceTurn> = {};
    if (isWorkItem(typed) && turn?.firstTurnWorkItemStartedAtMs == null) update.firstTurnWorkItemStartedAtMs = Date.now();
    if (typed.type === 'agentMessage' && isTerminalAnswerItem(typed) && !(method === 'item/started' && typed.phase == null)) {
      const started = this.transcript.read().aeonAssistantMessageStartedAtMsById[item.id];
      if (typeof started === 'number') {
        const latest = Math.max(turn?.finalAssistantStartedAtMs ?? started, started);
        if (turn?.finalAssistantStartedAtMs !== latest) update.finalAssistantStartedAtMs = latest;
      }
    }
    return update;
  }

  acknowledge(turn: AppServerTurn) {
    const existing = this.turns.get(turn.id);
    if (existing) {
      // The RPC reply can arrive later than notifications, including the last
      // delta or the terminal status. Use it only to fill missing items.
      const combined = items(turn.items, existing.items, 'history-first');
      const acknowledged = { ...existing, items: combined };
      this.turns.set(turn.id, acknowledged);
      this.transcript.replaceTurn(acknowledged);
      this.rememberSources(turn.id, combined);
      this.schedule();
    } else this.patchTurn(turn);
  }

  resolvePlan(turnId: string) {
    const turn = this.turns.get(turnId);
    this.patchTurn({ id: turnId, status: turn?.status ?? 'completed', items: [], planResolved: true });
  }

  persisted(turns: readonly AppServerTurn[]) {
    let changed = false;
    const latest = turns.at(-1);
    this.activeHistoryAnchor = latest?.status === 'inProgress' ? { turnId: latest.id, itemId: latest.items.at(-1)?.id } : undefined;
    for (const turn of turns) if (turn.status !== 'inProgress') {
      const live = this.turns.get(turn.id);
      const activity = live ? retainedActivity(turn, live.items, this.inspectedTurnId) : [];
      if (live && (activity.length || live.diff !== undefined || live.retryMessage !== undefined || hasObservedState(live))) {
        if (!live.historyOwned || live.items.length !== activity.length || live.status !== turn.status) {
          const settled = {
            id: turn.id, status: turn.status, items: activity, diff: live.diff, retryMessage: live.retryMessage,
            ...observedState(live), ...workTiming(live), historyOwned: true as const,
          };
          this.turns.set(turn.id, settled);
          this.transcript.replaceTurn(settled);
          changed = true;
        }
      } else { changed = this.turns.delete(turn.id) || changed; this.transcript.removeTurn(turn.id); }
      this.finishedItems.delete(turn.id);
    }
    if (changed) this.schedule();
  }

  recover(turns: readonly AppServerTurn[]) {
    this.persisted(turns);
    for (const turn of turns) {
      if (turn.status !== 'inProgress') continue;
      const previous = this.turns.get(turn.id);
      const known = new Map(previous?.items.map(item => [item.id, item]));
      const restored = turn.items.map(saved => {
        const observed = known.get(saved.id);
        if (!observed) return saved;
        if (this.finishedItems.get(turn.id)?.has(saved.id)) return observed;
        const next = { ...saved };
        // A read can finish after another delta. Preserve a longer streamed
        // prefix, while a complete snapshot repairs any gap from a disconnect.
        for (const key of ['text', 'aggregatedOutput', 'activityOutput']) {
          const text = observed[key], base = saved[key];
          if (typeof text === 'string' && typeof base === 'string' && text.startsWith(base)) next[key] = text;
        }
        const observedSummary = observed.summary;
        const savedSummary = saved.summary;
        if (Array.isArray(savedSummary) && Array.isArray(observedSummary)) next.summary = Array.from({
          length: Math.max(savedSummary.length, observedSummary.length),
        }, (_, index) => {
          const base = savedSummary[index];
          const text = observedSummary[index];
          return base === undefined || typeof text === 'string' && typeof base === 'string' && text.startsWith(base) ? text : base;
        });
        return next;
      });
      this.patchTurn({ ...turn, items: items(previous?.items ?? [], restored, 'recover'),
        startedAt: typeof turn.startedAt === 'number' ? turn.startedAt : previous?.startedAt }, true);
    }
  }

  private patchTurn(turn: WorkspaceTurn, replaceItems = false) {
    const previous = this.turns.get(turn.id);
    if (previous && previous.status !== 'inProgress' && turn.status === 'inProgress') return;
    const queuedSteers = this.pendingSteers.get(turn.id);
    if (queuedSteers) this.pendingSteers.delete(turn.id);
    const incoming = queuedSteers?.length ? items(turn.items, queuedSteers) : turn.items;
    const marker = this.interruptedByClient.has(turn.id) ? { interruptedByThisClient: true as const } : {};
    const nextTurn = previous ? { ...previous, ...turn, ...marker, items: replaceItems ? incoming : items(previous.items, incoming) } : { ...turn, ...marker, items: incoming };
    this.turns.set(turn.id, nextTurn);
    this.transcript.replaceTurn(nextTurn);
    this.rememberSources(turn.id, incoming, turn.itemsView === 'full' && turn.status !== 'inProgress');
    this.schedule();
  }

  async readActivity(turnId: string, load: (threadId: string, turnId: string, hostId: string) => Promise<AppServerItem[]>) {
    const pending = this.activityReads.get(turnId);
    if (pending) return pending;
    const revision = this.historyRevision;
    const read = load(this.threadId, turnId, this.hostId).then(activity => {
      if (revision !== this.historyRevision) throw new Error('The conversation changed while loading activity.');
      const observed = this.turns.get(turnId)?.items ?? [];
      const combined = observed.some(notificationStateItem) ? items(observed.filter(item => notificationStateItem(item) || !isActivity(item)), activity) : activity;
      if (this.dropHistoryActivity(turnId)) this.schedule();
      this.rememberSources(turnId, activity, true);
      return combined;
    }).finally(() => { if (this.activityReads.get(turnId) === read) this.activityReads.delete(turnId); });
    this.activityReads.set(turnId, read);
    return read;
  }

  private dropHistoryActivity(turnId: string) {
    const settled = this.turns.get(turnId);
    if (!settled?.historyOwned || !settled.items.length) return false;
    const stateItems = settled.items.filter(item => retainedStateItem(item) || item.type === 'agentMessage' || !isActivity(item));
    if (stateItems.length === settled.items.length) return false;
    if (settled.diff !== undefined || settled.retryMessage !== undefined || hasObservedState(settled) || stateItems.length) {
      const pruned = { ...settled, items: stateItems };
      this.turns.set(turnId, pruned);
      this.transcript.replaceTurn(pruned);
    }
    else { this.turns.delete(turnId); this.transcript.removeTurn(turnId); }
    return true;
  }

  private rememberSources(turnId: string, incoming: readonly AppServerItem[], full = false) {
    const found = incoming.filter(isSourceItem);
    const previous = this.sourceItems.get(turnId) ?? [];
    if (!found.length && (!full || !previous.length)) return;
    const next = full ? found : items(previous, found);
    if (previous.length === next.length && previous.every((item, index) => item === next[index])) return;
    const sourceItems = new Map(this.sourceItems);
    if (next.length) sourceItems.set(turnId, next);
    else sourceItems.delete(turnId);
    this.sourceItems = sourceItems;
    this.schedule();
  }

  private schedule() {
    if (!this.listening || this.cancelFrame) return;
    this.cancelFrame = this.scheduler.schedule(() => {
      this.cancelFrame = undefined;
      const state = this.transcript.read();
      this.snapshot = state.turnEntityKeys.map(key => state.turnsByKey[key]!.details);
      this.sourceSnapshot = this.sourceItems;
      pendingMessages.confirm(conversationScope(this.threadId, this.hostId), this.snapshot);
      for (const listener of this.listeners) listener();
    });
  }
}
