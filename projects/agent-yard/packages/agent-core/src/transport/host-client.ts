import type { HostMessage, RpcReply } from '@agent-yard/protocol';

export type HostEventListener = (message: HostMessage) => void;

export interface HostTransport {
  send(message: HostMessage): Promise<void>;
  subscribe(listener: HostEventListener): () => void;
  setTimeout?(callback: () => void, ms: number): unknown;
  clearTimeout?(handle: unknown): void;
  reconnect?(): Promise<void>;
  getSharedObjectSnapshotValue?(key: string): unknown;
}

export class HostRequestError extends Error {
  readonly uncertain: boolean;
  constructor(message: string, uncertain = false) { super(message); this.name = 'HostRequestError'; this.uncertain = uncertain; }
}

export class HostTimeoutError extends HostRequestError {}

export interface HostClientOptions {
  id?: () => string;
  timeoutMs?: number;
  now?: () => number;
}

const uncertainMethods = (method: string) => ['turn/start', 'turn/steer', 'thread/fork', 'thread/revert',
  'thread/settings/update', 'thread/goal/set', 'thread/goal/clear', 'config/batchWrite'].includes(method) ||
  method.startsWith('thread/queue/') && method !== 'thread/queue/list';

type Pending<T> = { resolve(value: T): void; reject(error: unknown): void; timer?: unknown; hostId?: string; method?: string };

/** Environment-neutral request/response and event projection over a host transport. */
export class HostClient {
  private readonly transport: HostTransport;
  private readonly pending = new Map<string, Pending<unknown>>();
  private readonly fetchPending = new Map<string, Pending<unknown>>();
  private readonly listeners = new Set<HostEventListener>();
  private readonly id: () => string;
  private readonly timeoutMs: number;
  private readonly unsubscribe: () => void;
  private readonly shared = new Map<string, unknown>();
  private connected = true;

  constructor(transport: HostTransport, options: HostClientOptions = {}) {
    this.transport = transport;
    this.id = options.id ?? (() => Math.random().toString(36).slice(2) + Date.now().toString(36));
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.unsubscribe = transport.subscribe(message => this.receive(message));
  }

  get isConnected() { return this.connected; }
  subscribe(listener: HostEventListener) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  getSharedObjectSnapshotValue(key: string) { return this.shared.has(key) ? this.shared.get(key) : this.transport.getSharedObjectSnapshotValue?.(key); }

  async send(message: HostMessage) { await this.transport.send(message); }

  request<T = any>(method: string, params: Record<string, unknown>, options: { type?: string; hostId?: string; timeoutMs?: number } = {}) {
    const id = this.id();
    return new Promise<T>((resolve, reject) => {
      const timer = this.transport.setTimeout?.(() => this.fail(this.pending, id, new HostTimeoutError('The host did not respond.', uncertainMethods(method))), options.timeoutMs ?? this.timeoutMs);
      this.pending.set(id, { resolve: resolve as (value: unknown) => void, reject, timer, method, hostId: options.hostId ?? 'local' });
      void this.send({ type: options.type ?? 'mcp-request', hostId: options.hostId ?? 'local', request: { id, method, params } }).catch(error => this.fail(this.pending, id, error));
    });
  }

  fetch<T = any>(endpoint: string, params: Record<string, unknown>, hostId = typeof params.hostId === 'string' ? params.hostId : 'local') {
    const requestId = this.id();
    return new Promise<T>((resolve, reject) => {
      const timer = this.transport.setTimeout?.(() => this.fail(this.fetchPending, requestId, new HostTimeoutError('The host did not respond.', params.operation === 'create')), this.timeoutMs);
      this.fetchPending.set(requestId, { hostId, method: params.operation === 'create' ? 'create' : undefined, resolve: resolve as (value: unknown) => void, reject, timer });
      void this.send({ type: 'fetch', hostId, requestId, url: 'vscode://codex/' + endpoint,
        body: JSON.stringify({ ...params, hostId }) }).catch(error => this.fail(this.fetchPending, requestId, error));
    });
  }

  close(error = new HostRequestError('The host connection closed.')) {
    this.connected = false;
    for (const [id, pending] of this.pending) { if (pending.timer !== undefined) this.transport.clearTimeout?.(pending.timer); pending.reject(error); this.pending.delete(id); }
    for (const [id, pending] of this.fetchPending) { if (pending.timer !== undefined) this.transport.clearTimeout?.(pending.timer); pending.reject(error); this.fetchPending.delete(id); }
    this.unsubscribe();
  }

  private fail(map: Map<string, Pending<unknown>>, id: string, error: unknown) {
    const pending = map.get(id); if (!pending) return;
    map.delete(id); if (pending.timer !== undefined) this.transport.clearTimeout?.(pending.timer); pending.reject(error);
  }

  private receive(message: HostMessage) {
    if (message.type === 'codex-app-server-connection-changed') this.connected = message.state === 'connected';
    // A page socket loss invalidates all outstanding calls, across hosts.
    if (message.type === 'codex-app-server-connection-changed' && message.state === 'disconnected') {
      for (const [id, call] of this.pending) if (!message.hostId || call.hostId === message.hostId) this.fail(this.pending, id,
        new HostRequestError('The host connection closed.', uncertainMethods(call.method ?? '')));
      for (const [id, call] of this.fetchPending) if (!message.hostId || call.hostId === message.hostId) this.fail(this.fetchPending, id,
        new HostRequestError('The host connection closed.', call.method === 'create'));
    }
    if (message.type === 'global-state-updated' && Array.isArray(message.keys)) {
      for (const key of message.keys) this.shared.delete(String(key));
    }
    if (message.type === 'shared-object-updated' && typeof message.key === 'string') this.shared.set(message.key, message.value);
    const replyMessage = message.message as RpcReply | undefined;
    if (message.type === 'mcp-response' && message.hostId && replyMessage) {
      const id = String(replyMessage.id), pending = this.pending.get(id);
      if (pending) {
        this.pending.delete(id); if (pending.timer !== undefined) this.transport.clearTimeout?.(pending.timer);
        const reply = replyMessage;
        if (reply.error) pending.reject(new HostRequestError(reply.error.message, !!(reply.error.data as { uncertain?: unknown } | undefined)?.uncertain));
        else pending.resolve(reply.result);
      }
    }
    if (message.type === 'fetch-response' && typeof message.requestId === 'string') {
      const pending = this.fetchPending.get(message.requestId);
      if (pending) {
        this.fetchPending.delete(message.requestId); if (pending.timer !== undefined) this.transport.clearTimeout?.(pending.timer);
        if (message.responseType === 'success') pending.resolve(message.body);
        else pending.reject(new HostRequestError(typeof message.error === 'string' ? message.error : 'The host request failed.'));
      }
    }
    for (const listener of this.listeners) listener(message);
  }
}
