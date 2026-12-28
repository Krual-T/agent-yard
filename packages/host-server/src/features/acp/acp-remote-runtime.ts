import { createConnection, type Socket } from 'node:net';
import { readFrames, write, type Frame } from './acp-daemon-protocol.ts';
import { replay } from './acp-local-runtime.ts';
import {
  ACP_DAEMON_PROTOCOL_VERSION as version,
  type AcpRuntime,
  type AcpDaemonInfo,
  type AcpRuntimeSessionSnapshot as Snapshot,
  type AcpRuntimeSessionSummary as Summary,
  type AcpRuntimeStreamPayload as Payload,
  type AcpRuntimeChangeEvent as Change,
  type ChangeListener,
  type StreamListener,
  type SubscriptionOptions,
  type Hello,
  type RuntimeCreateSessionInput,
  type RuntimeLoadSessionInput,
  type RuntimeForkSessionInput,
  type RuntimeSendPromptInput,
} from './acp-runtime-types.ts';
import type { AcpPermissionPolicy } from '@agent-yard/agent-core';
export interface RemoteAcpRuntimeOptions {
  socketPath: string;
  clientVersion?: number;
}
const key = (h: string, id: string) => h + '\0' + id;
type Subscription = {
  harnessId: string;
  sessionId: string;
  listeners: Set<StreamListener>;
  options: SubscriptionOptions;
};
export class RemoteAcpRuntime implements AcpRuntime {
  readonly mode = 'remote';
  connected = false;
  info?: AcpDaemonInfo;
  readonly socketPath: string;
  private readonly clientVersion: number;
  private socket?: Socket;
  private stopped = false;
  private retry?: NodeJS.Timeout;
  private delay = 250;
  private error = 'ACP daemon unavailable';
  private readonly queuedChanges: Change[] = [];
  private seq = 0;
  private changeSeq = 0;
  private readonly pending = new Map<number, (frame: Frame) => void>();
  private readonly subscriptions = new Map<string, Subscription>();
  private readonly changes = new Set<ChangeListener>();
  private readonly connections = new Set<(connected: boolean) => void>();
  // Keep interrupted snapshots readable until an explicit load replaces them.
  private readonly interrupted = new Map<string, Snapshot>();
  private readonly snapshots = new Map<string, Snapshot>();
  private readonly summaries = new Map<string, Summary>();
  constructor(options: RemoteAcpRuntimeOptions | string) {
    this.socketPath = typeof options === 'string' ? options : options.socketPath;
    this.clientVersion = typeof options === 'string' ? version : (options.clientVersion ?? version);
    this.connect();
  }
  private connect() {
    const socket = (this.socket = createConnection(this.socketPath));
    socket.on('error', () => socket.destroy());
    socket.once('close', () => {
      this.connected = false;
      this.queuedChanges.length = 0;
      for (const callback of this.pending.values()) callback({ error: { code: -1, message: this.error } });
      for (const fn of this.connections) fn(false);
      if (!this.stopped) {
        this.retry = setTimeout(() => this.connect(), this.delay);
        this.retry.unref();
        this.delay = Math.min(2000, this.delay * 2);
      }
    });
    readFrames(
      socket,
      (f) => {
        if (typeof f.id === 'number') this.pending.get(f.id)?.(f);
        else if (f.method === 'acp/change') {
          if (this.connected) this.change(f.params as Change);
          else this.queuedChanges.push(f.params as Change);
        } else if (f.method === 'acp/stream') this.stream(f.params as Payload);
      },
      () => socket.destroy(),
    );
    socket.once(
      'connect',
      () =>
        void this.hello().catch((err) => {
          this.error = String(err.message);
          socket.destroy();
        }),
    );
  }
  private async hello() {
    const hello = await this.rpc<Hello>('daemon/hello', {
      clientVersion: this.clientVersion,
      afterChangeSeq: this.changeSeq,
    });
    if (this.stopped || this.socket?.destroyed) return;
    if (hello.info.protocolVersion !== version) throw Error('ACP protocol mismatch; run yard acp-restart');
    const restarted = this.info && this.info.startedAt !== hello.info.startedAt;
    this.info = hello.info;
    this.error = 'ACP daemon unavailable';
    this.summaries.clear();
    for (const s of hello.summaries) this.summaries.set(key(s.harnessId, s.sessionId), s);
    if (restarted) {
      this.changeSeq = 0;
      for (const [k, s] of this.snapshots) {
        if (s.running || s.pendingElicitation || s.pendingPermissions.length) {
          const { harnessId, sessionId, title } = s;
          const message = 'ACP daemon restarted';
          const timestampMs = Date.now();
          this.stream({
            type: 'event',
            harnessId,
            sessionId,
            event: { seq: s.eventSeq + 1, kind: 'error', message, id: `restart-${timestampMs}`, timestampMs },
          });
          const { rawEvents, ...meta } = s;
          this.stream({
            type: 'meta',
            harnessId,
            meta: {
              ...meta,
              running: false,
              cancelling: false,
              workerLoaded: false,
              pendingElicitation: null,
              pendingPermissions: [],
              queuePaused: true,
              lastError: message,
            },
          });
          for (const fn of this.changes)
            fn({ kind: 'turn_error', harnessId, sessionId, title, message, timestampMs, changeSeq: 0 });
        } else this.stream({ type: 'meta', harnessId: s.harnessId, meta: { ...s, workerLoaded: false } });
        this.interrupted.set(k, s);
        this.snapshots.delete(k);
      }
    }
    this.connected = true;
    for (const [k, sub] of this.subscriptions) {
      if (this.summaries.has(k)) this.subscribe(sub);
    }
    for (const e of hello.missedChanges) this.change(e, true);
    this.changeSeq = hello.info.changeSeq;
    for (const e of this.queuedChanges.splice(0)) this.change(e);
    this.delay = 250;
    for (const fn of this.connections) fn(true);
  }
  private change(e: Change, missed = false) {
    if (e.changeSeq <= this.changeSeq) return;
    this.changeSeq = e.changeSeq;
    if (!missed && e.sessionId) {
      const k = key(e.harnessId, e.sessionId);
      if (e.kind === 'session_removed') {
        this.interrupted.delete(k);
        this.snapshots.delete(k);
        this.summaries.delete(k);
      }
      if (e.kind === 'session_meta') this.summaries.set(k, e.summary);
    }
    if (!missed || e.kind !== 'session_meta') for (const fn of this.changes) fn(e);
  }
  private stream(p: Payload) {
    const id = p.type === 'snapshot' ? p.session.sessionId : p.type === 'event' ? p.sessionId : p.meta.sessionId;
    const k = key(p.harnessId, id),
      s = this.snapshots.get(k);
    if (p.type === 'snapshot') this.snapshots.set(k, p.session);
    else if (s) {
      if (p.type === 'meta') Object.assign(s, p.meta);
      else {
        if (p.event.seq <= s.eventSeq) return;
        s.rawEvents.push(p.event);
        s.eventSeq = p.event.seq;
      }
    }
    const sub = this.subscriptions.get(k);
    if (sub) {
      if (p.type === 'event') sub.options.afterSeq = p.event.seq;
      else if (p.type === 'snapshot') sub.options.afterSeq = p.session.eventSeq;
      for (const fn of sub.listeners) fn(p);
    }
  }
  private async rpc<T>(method: string, params: object = {}): Promise<T> {
    if (!this.connected && method !== 'daemon/hello' && !this.stopped)
      await new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(timer);
          this.connections.delete(done);
          resolve();
        };
        const timer = setTimeout(done, 2000);
        this.connections.add(done);
      });
    const socket = this.socket;
    if (!socket || socket.destroyed || this.stopped || (!this.connected && method !== 'daemon/hello'))
      throw Error(this.error);
    return new Promise<T>((resolve, reject) => {
      const id = ++this.seq;
      const timer = setTimeout(
        () => {
          this.pending.delete(id);
          reject(Error('ACP RPC timeout: ' + method));
        },
        method === 'daemon/hello' ? 5000 : 90000,
      );
      this.pending.set(id, ({ result, error }) => {
        clearTimeout(timer);
        this.pending.delete(id);
        if (error)
          reject(
            Object.assign(
              Error(error.code === -32005 ? 'ACP protocol mismatch; run yard acp-restart' : error.message),
              { code: error.code },
            ),
          );
        else resolve(result as T);
      });
      write(socket, { id, method, params });
    });
  }
  private subscribe(sub: Subscription) {
    const { harnessId, sessionId, options } = sub;
    const cached = this.snapshots.get(key(harnessId, sessionId));
    void this.rpc('session/subscribe', {
      harnessId,
      sessionId,
      ...options,
      afterSeq: cached?.eventSeq ?? options.afterSeq,
    }).catch(() => {});
  }
  subscribeSession(harnessId: string, sessionId: string, fn: StreamListener, options: SubscriptionOptions = {}) {
    const k = key(harnessId, sessionId);
    let sub = this.subscriptions.get(k);
    if (!sub) {
      sub = { harnessId, sessionId, options: { ...options }, listeners: new Set() };
      this.subscriptions.set(k, sub);
      if (this.connected) this.subscribe(sub);
    }
    sub.listeners.add(fn);
    const cached = this.snapshots.get(k);
    if (cached) replay({ ...cached, rawEvents: [...cached.rawEvents] }, fn, options);
    return () => {
      sub.listeners.delete(fn);
      if (!sub.listeners.size) {
        this.subscriptions.delete(k);
        if (this.connected) void this.rpc('session/unsubscribe', { harnessId, sessionId }).catch(() => {});
      }
    };
  }
  onChange(fn: ChangeListener) {
    this.changes.add(fn);
    return () => {
      this.changes.delete(fn);
    };
  }
  onConnectionChange(fn: (connected: boolean) => void) {
    this.connections.add(fn);
    return () => {
      this.connections.delete(fn);
    };
  }
  async disconnect() {
    this.stopped = true;
    clearTimeout(this.retry);
    this.connected = false;
    this.socket?.destroy();
  }
  async getInfo() {
    return (this.info = await this.rpc<AcpDaemonInfo>('daemon/info'));
  }
  listHarnessStatuses() {
    return this.info?.harnesses ?? [];
  }
  listSessionSummaries(h: string) {
    return [...this.summaries.values()].filter((s) => s.harnessId === h);
  }
  getCachedSession(h: string, id: string) {
    return this.snapshots.get(key(h, id)) ?? this.interrupted.get(key(h, id)) ?? null;
  }
  getHarnessStatus(harnessId: string): ReturnType<AcpRuntime['getHarnessStatus']> {
    return this.rpc('harness/status', { harnessId });
  }
  listRemoteSessions(harnessId: string, cwd?: string): ReturnType<AcpRuntime['listRemoteSessions']> {
    return this.rpc('session/list', { harnessId, cwd });
  }
  private async snapshot(method: string, params: object) {
    const s = await this.rpc<Snapshot>(method, params);
    const k = key(s.harnessId, s.sessionId);
    this.interrupted.delete(k);
    const previous = this.snapshots.get(k);
    if (previous && previous.eventSeq > s.eventSeq) return previous;
    this.snapshots.set(k, { ...s, rawEvents: [...s.rawEvents] });
    // A daemon restart can leave an existing listener without a server-side subscription.
    if (!previous && this.subscriptions.has(k)) this.subscribe(this.subscriptions.get(k)!);
    return s;
  }
  createSession(harnessId: string, input: RuntimeCreateSessionInput) {
    return this.snapshot('session/create', { harnessId, input });
  }
  loadSession(harnessId: string, sessionId: string, input: RuntimeLoadSessionInput) {
    return this.snapshot('session/load', { harnessId, sessionId, input });
  }
  forkSession(
    harnessId: string,
    sessionId: string,
    input: RuntimeForkSessionInput,
  ): ReturnType<AcpRuntime['forkSession']> {
    return this.rpc('session/fork', { harnessId, sessionId, input });
  }
  closeSession(harnessId: string, sessionId: string) {
    return this.rpc<void>('session/close', { harnessId, sessionId });
  }
  sendPrompt(
    harnessId: string,
    sessionId: string,
    input: RuntimeSendPromptInput,
  ): ReturnType<AcpRuntime['sendPrompt']> {
    return this.rpc('session/prompt', { harnessId, sessionId, input });
  }
  setModel(harnessId: string, sessionId: string, modelId: string) {
    return this.snapshot('session/set_model', { harnessId, sessionId, modelId });
  }
  setMode(harnessId: string, sessionId: string, modeId: string) {
    return this.snapshot('session/set_mode', { harnessId, sessionId, modeId });
  }
  setConfigOption(harnessId: string, sessionId: string, configId: string, value: string) {
    return this.snapshot('session/set_config_option', { harnessId, sessionId, configId, value });
  }
  setPermissionPolicy(harnessId: string, sessionId: string, policy: AcpPermissionPolicy) {
    return this.snapshot('session/set_permission_policy', { harnessId, sessionId, policy });
  }
  setPlanMode(harnessId: string, sessionId: string, enabled: boolean) {
    return this.snapshot('session/set_plan_mode', { harnessId, sessionId, enabled });
  }
  cancelTurn(harnessId: string, sessionId: string) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['cancelTurn']>>>('session/cancel', { harnessId, sessionId });
  }
  respondPermission(harnessId: string, sessionId: string, requestId: string, optionId: string | null) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['respondPermission']>>>('session/respond_permission', {
      harnessId,
      sessionId,
      requestId,
      optionId,
    });
  }
  respondElicitation(
    harnessId: string,
    sessionId: string,
    requestId: string,
    response: Parameters<AcpRuntime['respondElicitation']>[3],
    syntheticAnswer?: Parameters<AcpRuntime['respondElicitation']>[4],
  ) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['respondElicitation']>>>('session/respond_elicitation', {
      harnessId,
      sessionId,
      requestId,
      response,
      syntheticAnswer,
    });
  }
  deleteQueuedPrompt(harnessId: string, sessionId: string, itemId: string) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['deleteQueuedPrompt']>>>('session/queue_delete', {
      harnessId,
      sessionId,
      itemId,
    });
  }
  reorderQueuedPrompts(harnessId: string, sessionId: string, ids: readonly string[]) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['reorderQueuedPrompts']>>>('session/queue_reorder', {
      harnessId,
      sessionId,
      ids,
    });
  }
  sendQueuedPrompt(harnessId: string, sessionId: string, itemId: string) {
    return this.rpc<Awaited<ReturnType<AcpRuntime['sendQueuedPrompt']>>>('session/queue_send', {
      harnessId,
      sessionId,
      itemId,
    });
  }
}
