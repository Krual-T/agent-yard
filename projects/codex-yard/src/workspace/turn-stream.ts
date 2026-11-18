import type { ThreadItemSummary, TurnSummary } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';

const empty: readonly TurnSummary[] = [];
function items(previous: ThreadItemSummary[], incoming: ThreadItemSummary[]) {
  const merged = new Map(previous.map(item => [item.id, item]));
  for (const item of incoming) merged.set(item.id, item);
  return [...merged.values()];
}

/** History is authoritative once a terminal turn is persisted. Active
 * summaries can omit agent items, so retain the live items while it runs. */
export function mergeLiveTurns(history: readonly TurnSummary[] = empty, live: readonly TurnSummary[]) {
  if (!live.length) return history;
  const merged = new Map(history.map(turn => [turn.id, turn]));
  for (const turn of live) {
    const saved = merged.get(turn.id);
    if (saved && saved.status !== 'inProgress') continue;
    merged.set(turn.id, saved ? { ...turn, items: items(saved.items, turn.items) } : turn);
  }
  return [...merged.values()];
}

export class TurnStream {
  readonly threadId: string;
  readonly hostId: string;
  private readonly turns = new Map<string, TurnSummary>();
  private readonly listeners = new Set<() => void>();
  private snapshot: readonly TurnSummary[] = empty;
  private frame: number | undefined;
  private listening = false;
  constructor(threadId: string, hostId = 'local') { this.threadId = threadId; this.hostId = hostId; }

  readonly read = () => this.snapshot;
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  connect() {
    if (this.listening) return;
    this.listening = true;
    window.addEventListener('message', this.receive);
    if (this.turns.size) this.schedule();
  }

  disconnect() {
    if (!this.listening) return;
    this.listening = false;
    window.removeEventListener('message', this.receive);
    if (this.frame !== undefined) window.cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }

  private receive = (event: MessageEvent) => {
    if (event.source !== window || event.origin !== location.origin) return;
    const message = record(event.data);
    if (message.type !== 'mcp-notification' || message.hostId !== this.hostId) return;
    const params = record(message.params);
    if (params.threadId !== this.threadId) return;
    if (message.method === 'turn/started' || message.method === 'turn/completed') {
      const turn = record(params.turn);
      if (typeof turn.id !== 'string') return;
      if (turn.status !== 'inProgress' && turn.status !== 'completed' && turn.status !== 'failed' && turn.status !== 'interrupted') return;
      this.patchTurn({ id: turn.id, status: turn.status,
        items: Array.isArray(turn.items) ? turn.items as ThreadItemSummary[] : [],
        ...(typeof turn.startedAt === 'number' ? { startedAt: turn.startedAt } : {}),
        ...(typeof turn.durationMs === 'number' ? { durationMs: turn.durationMs } : {}),
        ...(typeof turn.itemsView === 'string' ? { itemsView: turn.itemsView } : {}),
        ...(turn.error ? { error: turn.error as TurnSummary['error'] } : {}) });
      return;
    }
    if (typeof params.turnId !== 'string') return;
    const current = this.turns.get(params.turnId);
    if (current && current.status !== 'inProgress') return;
    if (message.method === 'item/agentMessage/delta' && typeof params.itemId === 'string' && typeof params.delta === 'string') {
      const previous = current?.items.find(item => item.id === params.itemId);
      this.patchTurn({ id: params.turnId, status: 'inProgress',
        items: [{ ...previous, id: params.itemId, type: 'agentMessage',
          text: (typeof previous?.text === 'string' ? previous.text : '') + params.delta }] });
    } else if (message.method === 'item/started' || message.method === 'item/completed') {
      const item = record(params.item);
      if (typeof item.id !== 'string' || !['agentMessage', 'userMessage', 'commandExecution', 'fileChange', 'reasoning',
          'mcpToolCall', 'dynamicToolCall', 'webSearch'].includes(String(item.type))) return;
      // A start acknowledgement may arrive after the first delta.
      if (message.method === 'item/started' && current?.items.some(previous => previous.id === item.id)) return;
      this.patchTurn({ id: params.turnId, status: 'inProgress', items: [item as ThreadItemSummary] });
    }
  };

  acknowledge(turn: TurnSummary) {
    const existing = this.turns.get(turn.id);
    if (existing) {
      // The RPC reply can arrive later than notifications, including the last
      // delta or the terminal status. Use it only to fill missing items.
      this.turns.set(turn.id, { ...existing, items: items(turn.items, existing.items) });
      this.schedule();
    } else this.patchTurn(turn);
  }

  persisted(turns: readonly TurnSummary[]) {
    let changed = false;
    for (const turn of turns) if (turn.status !== 'inProgress') changed = this.turns.delete(turn.id) || changed;
    if (changed) this.schedule();
  }

  private patchTurn(turn: TurnSummary) {
    const previous = this.turns.get(turn.id);
    if (previous && previous.status !== 'inProgress' && turn.status === 'inProgress') return;
    this.turns.set(turn.id, previous ? { ...previous, ...turn, items: items(previous.items, turn.items) } : turn);
    this.schedule();
  }

  private schedule() {
    if (!this.listening || this.frame !== undefined) return;
    this.frame = window.requestAnimationFrame(() => {
      this.frame = undefined;
      this.snapshot = [...this.turns.values()];
      for (const listener of this.listeners) listener();
    });
  }
}
