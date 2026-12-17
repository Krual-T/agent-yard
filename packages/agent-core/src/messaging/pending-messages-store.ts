import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';
import { reduceMessage, type MessageDelivery, type MessageState } from './message-state-machine.ts';

export type PendingMessage = Omit<MessageState, 'delivery' | 'updatedAt'> & {
  input: readonly unknown[]; startedAt: number; delivery?: MessageDelivery; updatedAt?: number;
};
const empty: readonly PendingMessage[] = [];

export const conversationScope = (threadId: string, hostId: string) => hostId === 'local' ? threadId : hostId + ':' + threadId;

/** External store for optimistic prompts. Every delivery update is applied by
 * the message reducer so terminal outcomes cannot be resurrected by a late RPC. */
export class PendingMessagesStore {
  private readonly messages = new Map<string, readonly PendingMessage[]>();
  private readonly listeners = new Map<string, Set<() => void>>();

  getSnapshot(scope: string) { return this.messages.get(scope) ?? empty; }
  read(scope: string) { return this.getSnapshot(scope); }
  subscribe(scope: string, listener: () => void) {
    let listeners = this.listeners.get(scope);
    if (!listeners) this.listeners.set(scope, listeners = new Set());
    listeners.add(listener);
    return () => { listeners.delete(listener); if (!listeners.size) this.listeners.delete(scope); };
  }

  private write(scope: string, messages: readonly PendingMessage[]) {
    if (messages.length) this.messages.set(scope, messages); else this.messages.delete(scope);
    for (const listener of this.listeners.get(scope) ?? []) listener();
  }

  private update(scope: string, id: string, action: Parameters<typeof reduceMessage>[1]) {
    const before = this.getSnapshot(scope);
    const after = before.map(message => message.id === id ? reduceMessage({ ...message, delivery: message.delivery ?? 'preparing', updatedAt: message.updatedAt ?? message.startedAt }, action) as PendingMessage : message);
    if (after.some((message, index) => message !== before[index])) this.write(scope, after);
  }

  add(scope: string, message: PendingMessage) {
    const prepared = reduceMessage(undefined, { type: 'prepare', message: { ...message, updatedAt: message.updatedAt ?? message.startedAt }, at: message.updatedAt ?? message.startedAt }) as PendingMessage;
    this.write(scope, [...this.getSnapshot(scope), message.delivery ? message : prepared]);
  }
  queue(scope: string, id: string) { this.update(scope, id, { type: 'queue', id, at: Date.now() }); }
  accept(scope: string, id: string, turnId?: string) { this.update(scope, id, { type: 'accepted', id, turnId, at: Date.now() }); }
  remove(scope: string, id: string) {
    const before = this.getSnapshot(scope), after = before.filter(message => message.id !== id);
    if (before.length !== after.length) this.write(scope, after);
  }
  markUnknown(scope: string, id: string, deliveryUnknown: 'creation' | 'delivery') {
    this.update(scope, id, { type: 'unknown', id, at: Date.now(), deliveryUnknown });
  }
  move(from: string, to: string, id: string, turnId?: string) {
    const message = this.getSnapshot(from).find(message => message.id === id);
    if (!message) return;
    const moved = { ...message, ...(turnId ? { turnId } : {}) };
    this.write(to, [...this.getSnapshot(to).filter(entry => entry.id !== id), moved]);
    if (from !== to) this.remove(from, id);
  }
  confirm(scope: string, turns: readonly AppServerTurn[]) {
    const ids = new Set(turns.flatMap(turn => turn.items.flatMap(item =>
      item.type === 'userMessage' && typeof item.clientId === 'string' ? [item.clientId] : [])));
    const before = this.getSnapshot(scope), after = before.filter(message => !ids.has(message.id));
    if (before.length !== after.length) this.write(scope, after);
  }
}

export const pendingMessages = new PendingMessagesStore();
export const PendingMessages = PendingMessagesStore;

export function withPendingMessages<T extends AppServerTurn>(turns: readonly T[], pending: readonly PendingMessage[]): readonly (T | AppServerTurn)[] {
  if (!pending.length) return turns;
  const confirmed = new Set(turns.flatMap(turn => turn.items.flatMap(item =>
    item.type === 'userMessage' && typeof item.clientId === 'string' ? [item.clientId] : [])));
  const result: (T | AppServerTurn)[] = [...turns];
  const remaining = new Set(pending.map(message => message.id));
  for (const message of pending) {
    remaining.delete(message.id);
    if (message.delivery === 'rejected' || message.delivery === 'cancelled' || confirmed.has(message.id)) continue;
    const item: AppServerItem = { id: 'preparing:' + message.id, type: 'userMessage', clientId: message.id,
      content: message.input, preparing: true };
    const index = message.turnId === undefined ? -1 : result.findIndex(turn => turn.id === message.turnId);
    const turn = result[index];
    if (turn) {
      const items = [...turn.items];
      const anchor = message.after === undefined ? items.length - 1 : items.findIndex(item => item.id === message.after);
      // Several sends can share the same last observed tool. Keep earlier
      // local prompts in front, including ones already replaced by receipts.
      let at = anchor < 0 ? items.length : anchor + 1;
      while (items[at]?.type === 'userMessage') {
        const receipt = items[at]?.clientId;
        if (typeof receipt !== 'string' || remaining.has(receipt)) break;
        at++;
      }
      items.splice(at, 0, item);
      result[index] = { ...turn, items };
    } else {
      const anchor = message.afterTurnId === undefined ? -1 : turns.findIndex(turn => turn.id === message.afterTurnId);
      const next = message.turnId === undefined && (message.afterTurnId === undefined || anchor >= 0) ? turns[anchor + 1] : undefined;
      const at = next ? result.findIndex(turn => turn.id === next.id) : result.length;
      result.splice(at, 0, { id: 'preparing:' + message.id, status: 'inProgress', itemsView: 'full',
        items: [item], startedAt: message.startedAt });
    }
  }
  return result;
}
