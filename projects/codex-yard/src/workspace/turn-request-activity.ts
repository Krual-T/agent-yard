import type { RpcId, ThreadItemSummary } from '../../lib/codex-protocol.ts';

export type RequestOutcome = 'accept' | 'decline' | 'cancel' | 'resolved';
type Scope = { hostId: string; threadId: string; turnId: string; id: RpcId };
type Receipt = ThreadItemSummary & {
  type: 'yardMcpRequest';
  requestId: RpcId;
  serverName: string;
  message: string;
  afterItemId?: string | null;
  outcome?: RequestOutcome;
};

// App Server history has no elicitation item. Keep only receipt display fields for this page session.
const history = new Map<string, Map<string, readonly Receipt[]>>();
const listeners = new Set<() => void>();
const empty: readonly Receipt[] = [];
const threadKey = (hostId: string, threadId: string) => JSON.stringify([hostId, threadId]);
let sequence = 0;

export function readRequestActivity(scope: Pick<Scope, 'hostId' | 'threadId' | 'turnId'>) {
  return history.get(threadKey(scope.hostId, scope.threadId))?.get(scope.turnId) ?? empty;
}

export function subscribeRequestActivity(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function notify() { for (const listener of listeners) listener(); }

function save(scope: Scope, receipts: readonly Receipt[]) {
  const key = threadKey(scope.hostId, scope.threadId);
  const thread = history.get(key) ?? new Map<string, readonly Receipt[]>();
  thread.set(scope.turnId, receipts);
  history.set(key, thread);
  notify();
}

export function recordMcpRequest(scope: Scope, serverName: string, message: string) {
  const previous = readRequestActivity(scope);
  if (previous.some(item => !item.outcome && item.requestId === scope.id)) return;
  save(scope, [...previous, {
    type: 'yardMcpRequest', id: 'yard-mcp-request-' + (++sequence), requestId: scope.id, serverName, message,
  }]);
}

function updateOpen(scope: Scope, update: (item: Receipt) => Receipt) {
  const previous = readRequestActivity(scope);
  const target = previous.find(item => !item.outcome && item.requestId === scope.id);
  if (!target) return;
  const next = update(target);
  if (next === target) return;
  save(scope, previous.map(item => item === target ? next : item));
}

export function placeMcpRequest(scope: Scope, afterItemId: string | null) {
  updateOpen(scope, item => item.afterItemId === undefined ? { ...item, afterItemId } : item);
}

export function resolveMcpRequest(scope: Scope, outcome: RequestOutcome) {
  updateOpen(scope, item => ({ ...item, outcome }));
}

export function clearRequestActivity(hostId: string, threadId: string) {
  if (history.delete(threadKey(hostId, threadId))) notify();
}

export function insertRequestActivity(items: readonly ThreadItemSummary[], receipts: readonly Receipt[]) {
  if (!receipts.length) return items;
  const remaining = new Map<string | null | undefined, Receipt[]>();
  for (const receipt of receipts) {
    const after = receipt.afterItemId;
    const bucket = remaining.get(after);
    if (bucket) bucket.push(receipt);
    else remaining.set(after, [receipt]);
  }
  const merged: ThreadItemSummary[] = [...remaining.get(null) ?? []];
  remaining.delete(null);
  for (const item of items) {
    merged.push(item);
    const after = remaining.get(item.id);
    if (after) { merged.push(...after); remaining.delete(item.id); }
  }
  // A summary may omit the anchor. Opening Work loads the full item list.
  for (const after of remaining.values()) merged.push(...after);
  return merged;
}
