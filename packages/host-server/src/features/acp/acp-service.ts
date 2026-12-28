import { LocalAcpRuntime, mergeAcpConfigOptions } from './acp-local-runtime.ts';
export { mergeAcpConfigOptions } from './acp-local-runtime.ts';
import type {
  AcpRuntime,
  AcpRuntimeSessionSummary,
  AcpRuntimeSessionSnapshot,
  AcpRuntimeSessionMeta,
  AcpRuntimeRawEvent,
  AcpRuntimeStreamPayload,
} from './acp-runtime-types.ts';
import { resolve as resolvePath } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import {
  acpSidechatInstructions,
  adaptAcpTurnFull,
  adaptAcpTurnSummary,
  DEFAULT_ACP_HARNESS_ID,
  encodeAcpElicitationContent,
  extractPendingAcpQuestion,
  formatAcpElicitationAnswerSummary,
  parseAcpElicitationForm,
  type ParsedAcpElicitationForm,
  getAcpDialect,
  type AcpQuestionRequest,
  type AcpQuestionDelivery,
  type AcpToolCallUpdateEvent,
  extractAcpSchedulesFromEvents,
  extractAcpSubagentsFromEvents,
  parseAcpSessionUpdate,
  splitAcpEventTurns,
  type AcpAdaptedTurn,
  type AcpCommandInfo,
  type AcpConfigOption,
  type AcpContextUsage,
  type AcpEventTurnSlice,
  type AcpFollowUpMode,
  type AcpModeOption,
  type AcpModelOption,
  type AcpPermissionPolicy,
  type AcpPermissionRequestEvent,
  type AcpPromptAttachment,
  type AcpQueuedPrompt,
  type AcpScheduleInfo,
  type AcpSessionInfo,
  type AcpSessionMetaSnapshot,
  type AcpSessionStateSnapshot,
  type AcpSessionViewSnapshot,
  type AcpTranscriptEvent,
  type AcpUserMessageEvent,
} from '@agent-yard/agent-core';
import type { StartupThread } from '@agent-yard/protocol';
import type { AcpProcess, AcpProcessOptions } from './acp-process.ts';
import { resolveExecutable } from './executable.ts';
import { AcpStore, matchProjectForCwd, type LocalProjectRoot } from './acp-store.ts';
import { getAcpHostAdapter } from './adapters/index.ts';
import type { AcpHostAdapter, AcpHostAdapterContext } from './adapters/types.ts';
import type { ThreadLineageStore } from '../sidebar/thread-lineage-store.ts';

export {
  parseAgyActiveConversationIds,
  isAntigravityTransientModelError as isTransientModelResolutionError,
  formatAntigravityPromptError as formatAcpPromptError,
} from './adapters/antigravity.ts';

export type AcpStreamPayload =
  | { type: 'snapshot'; session: AcpSessionStateSnapshot; eventSeq?: number }
  | { type: 'event'; sessionId: string; seq?: number; event: AcpTranscriptEvent }
  | { type: 'reload'; sessionId: string; updatedAt?: string; externalRunning?: boolean }
  | {
      type: 'meta';
      sessionId: string;
      running: boolean;
      externalRunning?: boolean;
      currentModelId: string | null;
      currentModeId: string | null;
      title: string;
      permissionPolicy: AcpPermissionPolicy;
      planMode: boolean;
      configOptions: AcpConfigOption[];
      commands: AcpCommandInfo[];
      usage: AcpContextUsage | null;
      pendingQuestion?: AcpQuestionRequest | null;
      queuedPrompts: AcpQueuedPrompt[];
      queuePaused: boolean;
      schedules?: AcpScheduleInfo[];
    };

export type AcpChangeEvent =
  | { kind: 'sidebar'; harnessId?: string; harnessLabel?: string; sessionId?: string }
  | {
      kind: 'turn_complete';
      timestampMs?: number;
      harnessId?: string;
      harnessLabel?: string;
      sessionId: string;
      title: string;
      stopReason: string;
    }
  | {
      kind: 'turn_error';
      timestampMs?: number;
      harnessId?: string;
      harnessLabel?: string;
      sessionId: string;
      title: string;
      message: string;
    }
  | {
      kind: 'permission_request';
      harnessId?: string;
      harnessLabel?: string;
      sessionId: string;
      title: string;
      requestId: string;
      toolTitle: string;
    };

interface SessionTurnCache {
  eventCount: number;
  running: boolean;
  slices: AcpEventTurnSlice[];
  sliceById: Map<string, AcpEventTurnSlice>;
  summaryById: Map<string, AcpAdaptedTurn>;
  fullById: Map<string, AcpAdaptedTurn>;
}

interface SessionRecord extends Omit<AcpRuntimeSessionMeta, 'pendingPermissions' | 'pendingElicitation'> {
  events: AcpTranscriptEvent[];
  pendingPermissions: Map<string, { event: AcpPermissionRequestEvent }>;
  pendingElicitation: { requestId: string; parsed: ParsedAcpElicitationForm } | null;
  turnCache?: SessionTurnCache;
  stale?: boolean;
  replaying?: boolean;
  lastActivityAt: number;
  rawSeq: number;
}
export interface ForkAcpSessionInput {
  cwd?: string;
  title?: string;
  projectId?: string | null;
  sidechat?: boolean;
  modelId?: string;
  thoughtLevel?: string;
  permissionPolicy?: AcpPermissionPolicy;
  planMode?: boolean;
}

export interface LoadAcpSessionOptions {
  refresh?: boolean;
}

export interface CreateAcpSessionInput {
  cwd?: string;
  modelId?: string;
  thoughtLevel?: string;
  modeId?: string;
  permissionPolicy?: AcpPermissionPolicy;
  planMode?: boolean;
  prompt?: string;
  attachments?: AcpPromptAttachment[];
  title?: string;
  projectId?: string | null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

// ACP replays have no persistent message IDs. Keep the generated turn anchor
// (also used by draft quotes) only for a prefix of completely identical turns.
// A changed reply, insertion or deletion must not rebind a quote by its text.
function retainReplayAnchors(previous: readonly AcpTranscriptEvent[], incoming: AcpTranscriptEvent[]) {
  let prompt = -1;
  for (let i = 0; i <= previous.length; i++) {
    const before = previous[i],
      after = incoming[i];
    if (prompt >= 0 && (!before || before.kind === 'user_message') && (!after || after.kind === 'user_message')) {
      incoming[prompt] = previous[prompt]!;
    }
    if (!before || !after) return;
    if (before.kind === 'user_message' && after.kind === 'user_message') {
      if (!before.replayed || !after.replayed || !isDeepStrictEqual(before, { ...after, id: before.id })) return;
      prompt = i;
    } else if (!isDeepStrictEqual(before, after)) return;
  }
}

function parseTimestampMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function parseTimestampSeconds(iso: string | null | undefined): number | undefined {
  const ms = parseTimestampMs(iso);
  return ms !== null ? Math.floor(ms / 1000) : undefined;
}

function isNewerTimestamp(candidate: string | null | undefined, baseline: string | null | undefined): boolean {
  const c = parseTimestampMs(candidate);
  if (c === null) return false;
  const b = parseTimestampMs(baseline);
  return b === null ? true : c > b;
}

function latestIsoTimestamp(...values: Array<string | null | undefined>): string | undefined {
  let bestIso: string | undefined;
  let bestMs = -Infinity;
  for (const val of values) {
    if (!val) continue;
    const ms = parseTimestampMs(val);
    if (ms !== null && ms > bestMs) {
      bestMs = ms;
      bestIso = val;
    } else if (bestIso === undefined) {
      bestIso = val;
    }
  }
  return bestIso;
}

function normalizePolicy(value: unknown): AcpPermissionPolicy {
  return value === 'accept-edits' || value === 'full-access' ? value : 'ask';
}

export type AcpMcpServerSpec =
  | { name: string; command: string; args: string[]; env: Array<{ name: string; value: string }> }
  | { type: 'http'; name: string; url: string; headers?: Array<{ name: string; value: string }> };

export interface AcpServiceOptions extends AcpProcessOptions {
  runtime?: AcpRuntime;
  harnessId?: string;
  harnessLabel?: string;
  defaultCwd?: string;
  dataDir?: string;
  store?: AcpStore;
  getProjectRoots?: () => string[];
  getMcpServers?: (sessionId?: string) => AcpMcpServerSpec[];
  deleteExternalSession?: (sessionId: string) => Promise<void>;
  probeExternalActiveSessions?: () => Promise<ReadonlySet<string>>;
  hostAdapter?: AcpHostAdapter;
  idleSessionLimit?: number;
  idleSessionTtlMs?: number;
  idleProcessTtlMs?: number;
  evictionIntervalMs?: number;
  /** Optional wall-clock timeout for `session/prompt`; defaults to `null` (unlimited) so scheduled timers and long turns never falsely time out. */
  promptTimeoutMs?: number | null;
  lineageStore?: ThreadLineageStore;
  geminiDir?: string;
  homeDir?: string;
}

export type PromptDelivery<Extra extends 'answered' = 'answered'> = {
  accepted: true;
  delivery: 'sent' | 'steered' | 'queued' | Extra;
  queueId?: string;
  questionEvent?: AcpToolCallUpdateEvent;
  userEvent?: AcpUserMessageEvent;
  eventSeq?: number;
};

type HarnessProcessInfo = Pick<AcpProcess, 'bin' | 'args' | 'env' | 'isRunning' | 'initializeResult'>;
export class AcpService<Extra extends 'answered' = 'answered'> {
  readonly harnessId: string;
  readonly harnessLabel: string;
  readonly process: HarnessProcessInfo;
  readonly defaultCwd: string;
  readonly store: AcpStore;
  private readonly getProjectRoots: () => string[];
  private getMcpServers: (sessionId?: string) => AcpMcpServerSpec[];
  private readonly deleteExternalSession?: (sessionId: string) => Promise<void>;
  private readonly probeExternalActiveSessions?: () => Promise<ReadonlySet<string>>;
  private readonly hostAdapter: AcpHostAdapter;
  private readonly lineageStore?: ThreadLineageStore;
  private readonly geminiDir?: string;
  private readonly homeDir?: string;
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly inFlightLoads = new Map<string, Promise<SessionRecord>>();
  private inFlightList: Promise<{ sessions: AcpSessionInfo[]; warning?: string }> | null = null;
  private lastSyncAttemptMs = 0;
  private readonly remoteCache = new Map<string, AcpSessionInfo>();
  private externalActiveIds = new Set<string>();
  private readonly listeners = new Map<string, Set<(payload: AcpStreamPayload) => void>>();
  private readonly changeListeners = new Set<(event: AcpChangeEvent) => void>();

  readonly runtime: AcpRuntime;
  private readonly ownsRuntime: boolean;
  private readonly unsubscribe: () => void;
  private readonly stopConnectionWatch?: () => void;
  private readonly streams = new Map<string, () => void>();
  private get local() {
    return this.runtime instanceof LocalAcpRuntime ? this.runtime.harness(this.harnessId) : undefined;
  }
  // Embedded callers may inspect the pool and explicitly request immediate idle eviction.
  get processPool() {
    return this.local?.processPool;
  }
  get sessionProcesses() {
    return this.local?.sessionProcesses;
  }
  async evictIdle() {
    const worker = this.local;
    if (!worker) return;
    for (const [id, r] of this.sessions) {
      const raw = worker.sessions.get(id);
      if (raw) {
        raw.lastActivityAt = r.lastActivityAt;
        raw.running ||= r.running;
        raw.workerLoaded &&= r.workerLoaded;
      }
    }
    await worker.evictIdle();
  }
  constructor(options: AcpServiceOptions = {}) {
    this.harnessId = options.harnessId?.trim() || DEFAULT_ACP_HARNESS_ID;
    this.harnessLabel = options.harnessLabel?.trim() || this.harnessId;
    this.defaultCwd = this.normalizeCwd(options.defaultCwd || process.cwd());
    this.getProjectRoots = options.getProjectRoots ?? (() => []);
    this.getMcpServers = options.getMcpServers ?? (() => []);
    this.deleteExternalSession = options.deleteExternalSession;
    this.probeExternalActiveSessions = options.probeExternalActiveSessions;
    this.hostAdapter = options.hostAdapter ?? getAcpHostAdapter(this.harnessId);
    this.lineageStore = options.lineageStore;
    this.geminiDir =
      options.geminiDir !== undefined ? options.geminiDir.trim() : options.env?.GEMINI_DIR?.trim() || undefined;
    this.homeDir = options.homeDir?.trim() || undefined;
    this.store = options.store ?? new AcpStore(options.dataDir);
    this.ownsRuntime = !options.runtime;
    this.runtime = options.runtime ?? new LocalAcpRuntime({ ...options, harnessId: this.harnessId });
    const runtime = this.runtime,
      harnessId = this.harnessId;
    const state = () => runtime.listHarnessStatuses().find((entry) => entry.id === harnessId);
    this.process = this.local?.process ?? {
      bin: options.bin ?? 'agy',
      args: options.args ?? ['acp'],
      env: options.env,
      get isRunning() {
        return state()?.running ?? false;
      },
      get initializeResult() {
        const agentInfo = state()?.agentInfo;
        return agentInfo ? { agentInfo } : null;
      },
    };
    // Hello summaries are authoritative even if the bounded change log rolled over.
    // They are not changes themselves: never manufacture duplicate changeSeq values.
    const reconcile = (connected: boolean) => {
      if (!connected) return;
      for (const summary of this.runtime.listSessionSummaries(this.harnessId)) this.syncSummary(summary);
      this.emitChange({ kind: 'sidebar' });
    };
    this.stopConnectionWatch = this.runtime.onConnectionChange?.(reconcile);
    if (this.runtime.mode === 'remote' && this.runtime.connected) reconcile(true);
    this.unsubscribe = this.runtime.onChange((e) => {
      if (e.harnessId !== this.harnessId || !e.sessionId) return;
      const sessionId = e.sessionId;
      if (e.kind === 'session_removed') {
        this.forget(sessionId);
      }
      if (e.kind === 'session_meta') this.syncSummary(e.summary);
      if (e.kind === 'turn_complete' || e.kind === 'turn_error' || e.kind === 'permission_request')
        this.emitChange({ ...e, sessionId });
      else if (e.kind === 'elicitation_request')
        this.emitChange({ ...e, sessionId, kind: 'permission_request', toolTitle: 'Question' });
      else this.emitChange({ kind: 'sidebar', sessionId });
    });
  }
  private syncSummary(summary: AcpRuntimeSessionSummary) {
    const { sessionId, cwd, title, updatedAt } = summary;
    this.store.upsert(sessionId, {
      harnessId: this.harnessId,
      cwd,
      updatedAt,
      title: this.store.get(sessionId)?.customTitle || title,
    });
    if (this.runtime.mode === 'remote' && (summary.running || summary.awaitingApproval)) this.watch(sessionId);
  }
  private watch(id: string) {
    if (this.streams.has(id)) return;
    // subscribeSession can synchronously deliver a snapshot and re-enter install().
    this.streams.set(id, () => {});
    this.streams.set(
      id,
      this.runtime.subscribeSession(
        this.harnessId,
        id,
        (p) => this.receive(p),
        this.sessions.has(id) ? { afterSeq: this.sessions.get(id)!.rawSeq } : {},
      ),
    );
  }
  private forget(id: string) {
    this.streams.get(id)?.();
    this.streams.delete(id);
    this.sessions.delete(id);
  }
  private project(raw: AcpRuntimeRawEvent): AcpTranscriptEvent | null {
    const { seq, ...event } = raw;
    switch (event.kind) {
      case 'session_update':
        return (
          parseAcpSessionUpdate(event.update, event.timestampMs, event.replayed ? { replayed: true } : undefined) ??
          null
        );
      case 'permission_request':
        return { ...event.permission, kind: 'permission_request' };
      case 'tool_call_update_synthetic':
        return { ...event, kind: 'tool_call_update' };
      case 'turn_complete': {
        const record = event;
        return {
          kind: 'turn_complete',
          stopReason: event.stopReason,
          timestampMs: event.timestampMs,
          ...(record.planMode ? { planMode: true } : {}),
        };
      }
      case 'error':
        return { ...event, message: this.hostAdapter.formatPromptError?.(event.message) ?? event.message };
      default:
        return event;
    }
  }
  private merge(meta: AcpRuntimeSessionMeta, events?: AcpTranscriptEvent[]) {
    const { sessionId, pendingElicitation: q, pendingPermissions, ...rest } = meta;
    const parsed = q && parseAcpElicitationForm(q.params, q.requestId);
    const prev = this.sessions.get(sessionId);
    // Local UI history replacement keeps the legacy cursor. Wire sequences never rewind.
    const eventSeq =
      this.runtime.mode === 'local' && prev
        ? events
          ? Math.max(prev.eventSeq, events.length)
          : prev.eventSeq
        : meta.eventSeq;
    const r: SessionRecord = {
      ...rest,
      eventSeq,
      rawSeq: meta.eventSeq,
      sessionId,
      title: this.store.get(sessionId)?.customTitle || meta.title,
      usage: meta.usage ?? prev?.usage ?? null,
      lastActivityAt: Date.now(),
      events: events ?? prev?.events ?? [],
      turnCache: events ? undefined : prev?.turnCache,
      pendingElicitation: q && parsed ? { requestId: q.requestId, parsed } : null,
      pendingPermissions: new Map(
        pendingPermissions.map((p) => [p.requestId, { event: { ...p, kind: 'permission_request' } }]),
      ),
    };
    if (events && prev) retainReplayAnchors(prev.events, events);
    const record = prev ? Object.assign(prev, r) : r;
    this.sessions.set(sessionId, record);
    this.updateCatalog({
      models: r.models,
      modes: r.modes,
      configOptions: r.configOptions,
      commands: r.commands,
      defaultModelId: this.inFlightLoads.has(sessionId)
        ? (this.store.getCatalog(this.harnessId)?.defaultModelId ?? r.currentModelId)
        : r.currentModelId,
      defaultModeId: r.currentModeId,
    });
    this.store.upsert(sessionId, {
      harnessId: this.harnessId,
      cwd: r.cwd,
      title: r.title,
      updatedAt: r.updatedAt,
      permissionPolicy: r.permissionPolicy,
    });
    return record;
  }
  private install(s: AcpRuntimeSessionSnapshot) {
    const { rawEvents, ...meta } = s;
    const old = this.sessions.get(s.sessionId);
    if (old && old.workerLoaded && old.rawSeq > s.eventSeq) return old;
    const r = this.merge(
      meta,
      rawEvents.flatMap((e) => this.project(e) ?? []),
    );
    this.watch(s.sessionId);
    return r;
  }
  private receive(p: AcpRuntimeStreamPayload) {
    if (p.type === 'snapshot') {
      if (this.runtime.mode === 'local' && this.inFlightLoads.has(p.session.sessionId)) return;
      const r = this.install(p.session);
      for (const fn of this.listeners.get(r.sessionId) ?? [])
        fn({ type: 'snapshot', session: this.snapshotOf(r), eventSeq: r.eventSeq });
    } else if (p.type === 'meta') {
      if (this.sessions.has(p.meta.sessionId)) this.broadcastMeta(this.merge(p.meta));
    } else {
      const r = this.sessions.get(p.sessionId);
      if (!r || p.event.seq <= r.rawSeq) return;
      r.rawSeq = p.event.seq;
      r.eventSeq = this.runtime.mode === 'remote' ? p.event.seq : r.eventSeq + 1;
      const event = this.project(p.event);
      if (!event) return;
      r.events.push(event);
      if (event.kind === 'permission_request') {
        if (event.resolvedOptionId) r.pendingPermissions.delete(event.requestId);
        else r.pendingPermissions.set(event.requestId, { event });
      }
      if (event.kind === 'user_message')
        this.store.upsert(p.sessionId, { lastReadAt: new Date().toISOString(), manualUnread: false, archived: false });
      for (const fn of this.listeners.get(p.sessionId) ?? [])
        fn({ type: 'event', sessionId: p.sessionId, seq: r.eventSeq, event });
    }
  }
  private hostContext(acpProcess: HarnessProcessInfo = this.process): AcpHostAdapterContext {
    return {
      harnessId: this.harnessId,
      bin: resolveExecutable(acpProcess.bin, acpProcess.env ?? process.env) ?? acpProcess.bin,
      args: acpProcess.args,
      env: acpProcess.env,
      ...(this.geminiDir ? { geminiDir: this.geminiDir } : {}),
      ...(this.homeDir ? { homeDir: this.homeDir } : {}),
    };
  }

  private defaultPermissionPolicy(): AcpPermissionPolicy {
    const context = this.hostContext();
    return this.hostAdapter.resolveDefaultPermissionPolicy?.(context) ?? 'ask';
  }

  private async buildSidechatSessionMeta() {
    const status = await this.runtime.getHarnessStatus(this.harnessId);
    const built = this.hostAdapter.buildSessionMeta?.({
      agentCapabilities: status.capabilities ?? null,
      sidechat: true,
      systemPromptAppend: acpSidechatInstructions,
    });
    return built && Object.keys(built).length ? built : undefined;
  }

  private normalizeCwd(cwd: string): string {
    const trimmed = cwd.trim();
    return resolvePath(this.defaultCwd ?? process.cwd(), trimmed || '.');
  }

  setMcpServersProvider(provider: (sessionId?: string) => AcpMcpServerSpec[]) {
    this.getMcpServers = provider;
  }

  onChange(listener: (event: AcpChangeEvent) => void): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  private emitChange(event: AcpChangeEvent) {
    const tagged: AcpChangeEvent = {
      ...event,
      harnessId: event.harnessId ?? this.harnessId,
      harnessLabel: event.harnessLabel ?? this.harnessLabel,
    };
    for (const listener of this.changeListeners) {
      try {
        listener(tagged);
      } catch {
        /* Listener errors must not break ACP event dispatch. */
      }
    }
  }

  private updateCatalog(patch: {
    models?: AcpModelOption[];
    defaultModelId?: string | null;
    modes?: AcpModeOption[];
    defaultModeId?: string | null;
    configOptions?: AcpConfigOption[];
    commands?: AcpCommandInfo[];
  }) {
    const prev = this.store.getCatalog(this.harnessId);
    const models = patch.models?.length ? patch.models : (prev?.models ?? []);
    const modes = patch.modes?.length ? patch.modes : (prev?.modes ?? []);
    const configOptions = patch.configOptions?.length
      ? mergeAcpConfigOptions(prev?.configOptions ?? [], patch.configOptions)
      : prev?.configOptions;
    const prevCommands = prev?.commands ?? [];
    const incomingCommands = patch.commands ?? [];
    const commands = incomingCommands.length
      ? incomingCommands.length <= 1 && prevCommands.length > 1
        ? prevCommands
        : incomingCommands
      : prevCommands.length
        ? prevCommands
        : undefined;
    if (!models.length && !modes.length && !configOptions?.length && !commands?.length) return;
    const nextDefaultModelId =
      typeof patch.defaultModelId === 'string' && patch.defaultModelId
        ? patch.defaultModelId
        : (prev?.defaultModelId ?? null);
    const nextDefaultModeId =
      typeof patch.defaultModeId === 'string' && patch.defaultModeId
        ? patch.defaultModeId
        : (prev?.defaultModeId ?? null);
    this.store.setCatalog(
      {
        models,
        modes,
        defaultModelId: nextDefaultModelId,
        defaultModeId: nextDefaultModeId,
        ...(configOptions ? { configOptions } : {}),
        ...(commands ? { commands } : {}),
      },
      this.harnessId,
    );
  }

  async status() {
    const projectRoots = [...new Set(this.getProjectRoots().filter((p) => typeof p === 'string' && p.startsWith('/')))];
    const catalog = this.store.getCatalog(this.harnessId);
    const latestSession = [...this.sessions.values()].at(-1);
    const configOptions = catalog?.configOptions?.length ? catalog.configOptions : (latestSession?.configOptions ?? []);
    const commands = catalog?.commands?.length ? catalog.commands : (latestSession?.commands ?? []);
    try {
      const status = await this.runtime.getHarnessStatus(this.harnessId);
      if (!status.available) throw new Error(status.error);
      return {
        harnessId: this.harnessId,
        harnessLabel: this.harnessLabel,
        available: true,
        running: status.running,
        bin: this.process.bin,
        defaultCwd: projectRoots[0] || this.defaultCwd,
        projectRoots,
        agentInfo: status.agentInfo ?? null,
        capabilities: status.capabilities ?? null,
        models: catalog?.models ?? latestSession?.models ?? [],
        defaultModelId: catalog?.defaultModelId ?? latestSession?.currentModelId ?? null,
        modes: catalog?.modes ?? latestSession?.modes ?? [],
        defaultModeId: catalog?.defaultModeId ?? latestSession?.currentModeId ?? null,
        configOptions,
        commands,
        defaultPermissionPolicy: this.defaultPermissionPolicy(),
      };
    } catch (error) {
      return {
        harnessId: this.harnessId,
        harnessLabel: this.harnessLabel,
        available: false,
        running: false,
        bin: this.process.bin,
        defaultCwd: projectRoots[0] || this.defaultCwd,
        projectRoots,
        agentInfo: null,
        capabilities: null,
        models: catalog?.models ?? [],
        defaultModelId: catalog?.defaultModelId ?? null,
        modes: catalog?.modes ?? [],
        defaultModeId: catalog?.defaultModeId ?? null,
        configOptions,
        commands,
        defaultPermissionPolicy: this.defaultPermissionPolicy(),
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private isExternallyRunning(sessionId: string): boolean {
    const live = this.sessions.get(sessionId);
    return !live?.running && this.externalActiveIds.has(sessionId);
  }

  private async readExternalActiveSessions(
    acpProcess: HarnessProcessInfo = this.process,
  ): Promise<ReadonlySet<string> | null> {
    try {
      if (this.probeExternalActiveSessions) {
        return await this.probeExternalActiveSessions();
      }
      return (await this.hostAdapter.probeExternalActiveSessions?.(this.hostContext(acpProcess))) ?? null;
    } catch {
      // External status probing is best-effort and must never fail session listing.
    }
    return null;
  }

  private isSessionUnread(sessionId: string): boolean {
    const live = this.sessions.get(sessionId);
    if (live?.running || this.externalActiveIds.has(sessionId)) return false;
    const meta = this.store.get(sessionId);
    if (meta?.manualUnread === true) return true;
    const remote = this.remoteCache.get(sessionId);
    const updatedAt = latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt);
    if (!updatedAt || !meta?.lastReadAt) return false;
    return isNewerTimestamp(updatedAt, meta.lastReadAt);
  }

  markSessionsRead(sessionIds?: readonly string[]): string[] {
    if (Array.isArray(sessionIds) && sessionIds.length === 0) return [];

    const candidates = new Set<string>();
    if (sessionIds !== undefined) {
      for (const id of sessionIds) {
        if (typeof id !== 'string' || !id.trim()) continue;
        const sessionId = id.trim();
        const meta = this.store.get(sessionId);
        if (
          this.sessions.has(sessionId) ||
          this.remoteCache.has(sessionId) ||
          (meta && (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === this.harnessId)
        ) {
          candidates.add(sessionId);
        }
      }
    } else {
      for (const id of this.sessions.keys()) candidates.add(id);
      for (const id of this.remoteCache.keys()) candidates.add(id);
      for (const meta of this.store.listByHarness(this.harnessId)) candidates.add(meta.sessionId);
    }

    const updatedIds: string[] = [];
    for (const id of candidates) {
      const meta = this.store.get(id);
      if (meta?.archived || meta?.sidechat) continue;
      if (!this.isSessionUnread(id) && meta?.manualUnread !== true) continue;
      const live = this.sessions.get(id);
      const remote = this.remoteCache.get(id);
      const effectiveUpdatedAt =
        latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt) ?? new Date().toISOString();
      this.store.upsert(id, {
        harnessId: meta?.harnessId ?? this.harnessId,
        manualUnread: false,
        lastReadAt: effectiveUpdatedAt,
      });
      updatedIds.push(id);
    }
    if (updatedIds.length > 0) this.emitChange({ kind: 'sidebar' });
    return updatedIds;
  }

  isSessionStale(sessionId: string): boolean {
    const live = this.sessions.get(sessionId);
    if (!live || live.running) return false;
    if (live.stale) return true;
    const remote = this.remoteCache.get(sessionId);
    return isNewerTimestamp(remote?.updatedAt, live.updatedAt);
  }

  private buildSessionInfo(sessionId: string): AcpSessionInfo {
    const live = this.sessions.get(sessionId);
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    const externalRunning = this.isExternallyRunning(sessionId);
    const summary =
      !live && this.runtime.mode === 'remote'
        ? this.runtime.listSessionSummaries(this.harnessId).find((s) => s.sessionId === sessionId)
        : undefined;
    return {
      sessionId,
      harnessId: meta?.harnessId ?? this.harnessId,
      harnessLabel: this.harnessLabel,
      cwd: live?.cwd ?? meta?.cwd ?? remote?.cwd,
      title: meta?.customTitle || live?.title || meta?.title || remote?.title || null,
      updatedAt: latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt) ?? null,
      pinned: meta?.pinned ?? false,
      archived: meta?.archived ?? false,
      unread: this.isSessionUnread(sessionId),
      ...(meta?.forkedFromSessionId ? { forkedFromSessionId: meta.forkedFromSessionId } : {}),
      ...(meta?.parentSessionId ? { parentSessionId: meta.parentSessionId } : {}),
      ...(meta?.sidechat ? { sidechat: true } : {}),
      projectId: meta?.projectId,
      running: live?.running ?? summary?.running ?? false,
      ...(externalRunning ? { externalRunning: true } : {}),
      awaitingApproval:
        summary?.awaitingApproval ||
        (live?.pendingPermissions.size ?? 0) > 0 ||
        Boolean(live && this.pendingQuestionOf(live)),
    };
  }

  listSidechats(parentSessionId: string): AcpSessionInfo[] {
    return this.store
      .listByHarness(this.harnessId)
      .filter((meta) => meta.sidechat === true && meta.parentSessionId === parentSessionId && !meta.archived)
      .map((meta) => this.buildSessionInfo(meta.sessionId))
      .sort((a, b) => (parseTimestampSeconds(b.updatedAt) ?? 0) - (parseTimestampSeconds(a.updatedAt) ?? 0));
  }

  hasSession(sessionId: string): boolean {
    if (
      this.sessions.has(sessionId) ||
      this.remoteCache.has(sessionId) ||
      this.runtime.listSessionSummaries(this.harnessId).some((s) => s.sessionId === sessionId)
    )
      return true;
    const meta = this.store.get(sessionId);
    return !!meta && (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === this.harnessId;
  }

  /** Fast non-spawning projection of ACP sessions into Yard's local sidebar DTOs. */
  listSidebarThreads(
    projects: readonly LocalProjectRoot[],
    searchTerm = '',
  ): { threads: StartupThread[]; pinnedIds: string[] } {
    const ids = new Set<string>([
      ...this.runtime.listSessionSummaries(this.harnessId).map((s) => s.sessionId),
      ...this.sessions.keys(),
      ...this.remoteCache.keys(),
      ...this.store.listByHarness(this.harnessId).map((item) => item.sessionId),
    ]);
    const summaries = new Map(this.runtime.listSessionSummaries(this.harnessId).map((s) => [s.sessionId, s]));
    const query = searchTerm.trim().toLocaleLowerCase();
    const threads: StartupThread[] = [];
    const pinnedIds: string[] = [];

    for (const sessionId of ids) {
      const meta = this.store.get(sessionId);
      if (meta?.archived || meta?.sidechat) continue;
      const live = this.sessions.get(sessionId);
      const remote = this.remoteCache.get(sessionId);
      const cwd = live?.cwd ?? meta?.cwd ?? remote?.cwd;
      const title = (
        meta?.customTitle ||
        live?.title ||
        meta?.title ||
        remote?.title ||
        `${this.harnessLabel} chat`
      ).trim();
      if (query && !title.toLocaleLowerCase().includes(query) && !(cwd && cwd.toLocaleLowerCase().includes(query)))
        continue;

      const projectId = meta?.projectId !== undefined ? meta.projectId : matchProjectForCwd(cwd, projects);
      const updatedAt = latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt);
      const recencyAt = parseTimestampSeconds(updatedAt);
      const awaitingApproval =
        summaries.get(sessionId)?.awaitingApproval ||
        (live?.pendingPermissions.size ?? 0) > 0 ||
        Boolean(live && this.pendingQuestionOf(live));
      const isRunning =
        Boolean(live?.running ?? summaries.get(sessionId)?.running) || this.isExternallyRunning(sessionId);
      const unread = this.isSessionUnread(sessionId);
      const lastEvent = live?.events.at(-1);
      const error = !isRunning && lastEvent?.kind === 'error' ? lastEvent.message : undefined;

      const thread: StartupThread = {
        id: sessionId,
        title,
        projectId,
        engine: 'acp',
        harnessId: this.harnessId,
        ...(cwd ? { cwd } : {}),
        ...(recencyAt !== undefined ? { recencyAt } : {}),
        ...(awaitingApproval ? { attention: 'approval' as const } : isRunning ? { active: true as const } : {}),
        ...(unread ? { unread: true as const } : {}),
        ...(error ? { error } : {}),
      };
      threads.push(thread);
      if (meta?.pinned) pinnedIds.push(sessionId);
    }

    threads.sort((a, b) => (b.recencyAt ?? 0) - (a.recencyAt ?? 0));
    return { threads, pinnedIds };
  }

  async syncSessionsIfStale(minIntervalMs = 10_000): Promise<void> {
    if (this.inFlightList) {
      await this.inFlightList;
      return;
    }
    const now = Date.now();
    if (minIntervalMs > 0 && now - this.lastSyncAttemptMs < minIntervalMs) return;
    this.lastSyncAttemptMs = now;
    await this.listSessions();
  }

  async listSessions(cwd?: string): Promise<{ sessions: AcpSessionInfo[]; warning?: string }> {
    if (!cwd && this.inFlightList) return this.inFlightList;
    const run = this.listSessionsInternal(cwd);
    if (!cwd) {
      this.inFlightList = run;
      try {
        return await run;
      } finally {
        if (this.inFlightList === run) this.inFlightList = null;
      }
    }
    return run;
  }

  private async listSessionsInternal(cwd?: string): Promise<{ sessions: AcpSessionInfo[]; warning?: string }> {
    let warning: string | undefined;
    let sidebarChanged = false;
    const staleOpenSessions = new Map<string, { updatedAt?: string; externalRunning?: boolean }>();
    try {
      const [rawSessions, externalActive] = await Promise.all([
        this.runtime.listRemoteSessions(this.harnessId, cwd),
        cwd ? null : this.readExternalActiveSessions(),
      ]);
      if (externalActive !== null) {
        const prevActive = this.externalActiveIds;
        const nextActive = new Set(externalActive);
        const toggled = new Set<string>();
        for (const id of prevActive) {
          if (!nextActive.has(id)) toggled.add(id);
        }
        for (const id of nextActive) {
          if (!prevActive.has(id)) toggled.add(id);
        }
        this.externalActiveIds = nextActive;
        if (this.local) this.local.external = nextActive;
        if (toggled.size > 0) sidebarChanged = true;
        for (const id of new Set([...toggled, ...nextActive])) {
          const live = this.sessions.get(id);
          if (live && !live.running) {
            live.stale = true;
            this.broadcastMeta(live);
            if (this.listeners.has(id)) {
              staleOpenSessions.set(id, { externalRunning: nextActive.has(id) });
            }
          }
        }
      }

      const existingHarnessSessions = this.store.listByHarness(this.harnessId);
      const prevSyncedAt =
        this.store.getLastSyncedAt(this.harnessId) ??
        latestIsoTimestamp(...existingHarnessSessions.map((s) => s.updatedAt)) ??
        null;
      const syncNowIso = new Date().toISOString();

      for (const entry of rawSessions) {
        const item = asRecord(entry);
        if (typeof item.sessionId !== 'string') continue;
        const sessionId = item.sessionId;
        const info: AcpSessionInfo = {
          sessionId,
          harnessId: this.harnessId,
          harnessLabel: this.harnessLabel,
          cwd: typeof item.cwd === 'string' ? item.cwd : undefined,
          title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : null,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null,
        };
        const prevRemote = this.remoteCache.get(sessionId);
        const existingMeta = this.store.get(sessionId);
        const live = this.sessions.get(sessionId);

        const isNew = !prevRemote && !existingMeta;
        const updatedAtAdvanced = isNewerTimestamp(info.updatedAt, existingMeta?.updatedAt);
        const titleChanged = Boolean(info.title && !existingMeta?.customTitle && info.title !== existingMeta?.title);
        const cwdChanged = Boolean(info.cwd && info.cwd !== existingMeta?.cwd);

        if (isNew || updatedAtAdvanced || titleChanged || cwdChanged) {
          sidebarChanged = true;
        }

        this.remoteCache.set(sessionId, info);

        let nextLastReadAt: string | undefined;
        if (!existingMeta) {
          if (prevSyncedAt && isNewerTimestamp(info.updatedAt, prevSyncedAt)) {
            nextLastReadAt = prevSyncedAt;
          } else if (info.updatedAt) {
            nextLastReadAt = info.updatedAt;
          }
        } else if (updatedAtAdvanced && !existingMeta.lastReadAt && existingMeta.updatedAt) {
          nextLastReadAt = existingMeta.updatedAt;
        }

        this.store.upsert(sessionId, {
          harnessId: this.harnessId,
          ...(info.cwd ? { cwd: info.cwd } : {}),
          ...(info.title && !existingMeta?.customTitle ? { title: info.title } : {}),
          ...(info.updatedAt && (!existingMeta?.updatedAt || updatedAtAdvanced) ? { updatedAt: info.updatedAt } : {}),
          ...(nextLastReadAt !== undefined ? { lastReadAt: nextLastReadAt } : {}),
        });

        if (live) {
          let metaChanged = false;
          if (info.title && !existingMeta?.customTitle && live.title !== info.title) {
            live.title = info.title;
            metaChanged = true;
          }
          if (!live.running && isNewerTimestamp(info.updatedAt, live.updatedAt)) {
            live.stale = true;
            if (this.listeners.has(sessionId)) {
              const prevEntry = staleOpenSessions.get(sessionId);
              staleOpenSessions.set(sessionId, {
                updatedAt: info.updatedAt ?? prevEntry?.updatedAt,
                externalRunning: prevEntry?.externalRunning ?? this.isExternallyRunning(sessionId),
              });
            }
          }
          if (metaChanged) this.broadcastMeta(live);
        }
      }

      if (!cwd) {
        this.lastSyncAttemptMs = Date.now();
        this.store.setLastSyncedAt(syncNowIso, this.harnessId);
      }
      if (sidebarChanged) this.emitChange({ kind: 'sidebar' });
      for (const [sessionId, stale] of staleOpenSessions) {
        this.broadcastReload(sessionId, stale.updatedAt, stale.externalRunning);
      }
    } catch (error) {
      warning = error instanceof Error ? error.message : String(error);
    }

    const ids = new Set<string>([
      ...this.runtime.listSessionSummaries(this.harnessId).map((s) => s.sessionId),
      ...this.sessions.keys(),
      ...this.remoteCache.keys(),
      ...this.store.listByHarness(this.harnessId).map((item) => item.sessionId),
    ]);
    const sessions = [...ids]
      .map((id) => this.buildSessionInfo(id))
      .filter((info) => !info.archived && !info.sidechat && (!cwd || info.cwd === this.normalizeCwd(cwd)))
      .sort((a, b) => (parseTimestampSeconds(b.updatedAt) ?? 0) - (parseTimestampSeconds(a.updatedAt) ?? 0));
    return warning ? { sessions, warning } : { sessions };
  }

  async createSession(input: CreateAcpSessionInput = {}): Promise<AcpSessionStateSnapshot> {
    const raw = await this.runtime.createSession(this.harnessId, {
      ...input,
      cwd: this.normalizeCwd(input.cwd || this.defaultCwd),
      defaultPermissionPolicy: this.defaultPermissionPolicy(),
      catalog: this.store.getCatalog(this.harnessId),
      mcpServers: this.getMcpServers(undefined),
    });
    const { sessionId, cwd, permissionPolicy } = raw;
    const record = this.install(raw);
    this.store.upsert(sessionId, {
      harnessId: this.harnessId,
      cwd,
      title: record.title,
      ...(input.title?.trim() ? { customTitle: input.title.trim() } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      permissionPolicy,
      archived: false,
      updatedAt: record.updatedAt,
      lastReadAt: record.updatedAt,
      manualUnread: false,
    });
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.snapshotOf(record);
  }
  async forkSession(sessionId: string, input: ForkAcpSessionInput = {}): Promise<AcpSessionInfo> {
    const live = this.sessions.get(sessionId);
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    const cwd = this.normalizeCwd(input.cwd || live?.cwd || meta?.cwd || remote?.cwd || this.defaultCwd);
    const {
      sessionId: forkedId,
      models,
      currentModelId,
      modes,
      currentModeId,
      configOptions,
    } = await this.runtime.forkSession(this.harnessId, sessionId, {
      ...input,
      cwd,
      mcpServers: this.getMcpServers(undefined),
      sessionMeta: input.sidechat ? await this.buildSidechatSessionMeta() : undefined,
    });
    this.updateCatalog({
      models,
      defaultModelId: currentModelId,
      modes,
      defaultModeId: currentModeId,
      configOptions,
    });

    const sourceTitle = meta?.customTitle || live?.title || meta?.title || remote?.title || undefined;
    const explicitTitle = input.title?.trim() || undefined;
    const initialTitle = explicitTitle || sourceTitle || `New ${this.harnessLabel} chat`;
    const permissionPolicy = input.permissionPolicy
      ? normalizePolicy(input.permissionPolicy)
      : (live?.permissionPolicy ?? meta?.permissionPolicy ?? this.defaultPermissionPolicy());
    const projectId = input.projectId !== undefined ? input.projectId : meta?.projectId;
    const now = new Date().toISOString();

    // Persist metadata without seeding an empty in-memory SessionRecord, so opening
    // the forked route runs `session/load` and replays the copied transcript history.
    const isSidechat = input.sidechat === true;
    this.store.upsert(forkedId, {
      harnessId: this.harnessId,
      cwd,
      title: initialTitle,
      ...(explicitTitle ? { customTitle: explicitTitle } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      permissionPolicy,
      archived: false,
      updatedAt: now,
      lastReadAt: now,
      manualUnread: false,
      forkedFromSessionId: sessionId,
      ...(isSidechat ? { parentSessionId: sessionId, sidechat: true } : {}),
    });
    this.remoteCache.set(forkedId, {
      sessionId: forkedId,
      harnessId: this.harnessId,
      harnessLabel: this.harnessLabel,
      cwd,
      title: initialTitle,
      updatedAt: now,
      forkedFromSessionId: sessionId,
      ...(isSidechat ? { parentSessionId: sessionId, sidechat: true } : {}),
    });
    this.emitChange({ kind: 'sidebar', sessionId: forkedId });
    if (
      input.modelId !== undefined ||
      input.thoughtLevel !== undefined ||
      input.permissionPolicy !== undefined ||
      input.planMode !== undefined
    ) {
      const forked = await this.ensureSessionLoaded(forkedId, cwd, { apply: input });
      this.store.upsert(forkedId, {
        permissionPolicy: forked.permissionPolicy,
        updatedAt: forked.updatedAt,
      });
      this.broadcastMeta(forked);
    }
    return this.buildSessionInfo(forkedId);
  }

  private async ensureSessionLoaded(
    sessionId: string,
    cwd?: string,
    options: LoadAcpSessionOptions & { apply?: ForkAcpSessionInput } = {},
  ): Promise<SessionRecord> {
    const inFlight = this.inFlightLoads.get(sessionId);
    if (inFlight) return inFlight;
    const existing = this.sessions.get(sessionId);
    if (existing && !existing.replaying) {
      if (existing.running) return existing;
      // Sending `session/load` to an already-loaded active session triggers
      // `ForceStopCascadeTree(..., kill_background_tasks=true)` in `agy acp`.
      if (existing.workerLoaded && (this.pendingQuestionOf(existing) || this.isExternallyRunning(sessionId)))
        return existing;
      const remote = this.remoteCache.get(sessionId);
      const needsReload =
        options.refresh === true ||
        !existing.workerLoaded ||
        existing.stale === true ||
        isNewerTimestamp(remote?.updatedAt, existing.updatedAt);
      if (!needsReload) return existing;
    }

    const loadPromise = (async (): Promise<SessionRecord> => {
      const meta = this.store.get(sessionId);
      const remote = this.remoteCache.get(sessionId);
      const targetCwd = this.normalizeCwd(existing?.cwd || meta?.cwd || remote?.cwd || cwd || this.defaultCwd);
      const raw = await this.runtime.loadSession(this.harnessId, sessionId, {
        ...options,
        cwd: targetCwd,
        refresh: !!existing || options.refresh,
        permissionPolicy: meta?.permissionPolicy,
        defaultPermissionPolicy: this.defaultPermissionPolicy(),
        title: meta?.customTitle || meta?.title || remote?.title || undefined,
        updatedAt: latestIsoTimestamp(meta?.updatedAt, remote?.updatedAt),
        catalog: this.store.getCatalog(this.harnessId),
        mcpServers: this.getMcpServers(sessionId),
        sessionMeta: meta?.sidechat || remote?.sidechat ? await this.buildSidechatSessionMeta() : undefined,
      });
      const record = this.install(raw);
      record.stale = false;
      if (
        !raw.running &&
        !raw.pendingElicitation &&
        !raw.pendingPermissions.length &&
        raw.rawEvents.every((e) => e.kind === 'session_update' && e.replayed)
      ) {
        const replayedEvents = record.events;
        let finalEvents = replayedEvents;
        if (this.hostAdapter.enrichReplayedEvents) {
          try {
            finalEvents = await this.hostAdapter.enrichReplayedEvents(sessionId, replayedEvents, this.hostContext());
          } catch {
            finalEvents = replayedEvents;
          }
        }
        if (record.usage === null && this.hostAdapter.readReplayedUsage) {
          try {
            record.usage = await this.hostAdapter.readReplayedUsage(sessionId, this.hostContext());
          } catch {
            // Replay usage is a best-effort projection; a broken local
            // transcript must never block session/load.
          }
        }
        if (record.rawSeq === raw.eventSeq) {
          record.events = finalEvents;
          record.turnCache = undefined;
        }
      }
      return record;
    })();

    this.inFlightLoads.set(sessionId, loadPromise);
    try {
      return await loadPromise;
    } finally {
      if (this.inFlightLoads.get(sessionId) === loadPromise) {
        this.inFlightLoads.delete(sessionId);
      }
    }
  }

  async loadSession(
    sessionId: string,
    cwd?: string,
    options?: LoadAcpSessionOptions,
  ): Promise<AcpSessionStateSnapshot> {
    const record = await this.ensureSessionLoaded(sessionId, cwd, options);
    return this.snapshotOf(record);
  }

  async loadSessionView(
    sessionId: string,
    cwd?: string,
    options?: LoadAcpSessionOptions,
  ): Promise<AcpSessionViewSnapshot> {
    const record = await this.ensureSessionLoaded(sessionId, cwd, options);
    return this.viewSnapshotOf(record);
  }

  getSession(sessionId: string): AcpSessionStateSnapshot | null {
    const record = this.sessions.get(sessionId);
    return record && !record.replaying ? this.snapshotOf(record) : null;
  }

  getSessionView(sessionId: string): AcpSessionViewSnapshot | null {
    const record = this.sessions.get(sessionId);
    return record && !record.replaying ? this.viewSnapshotOf(record) : null;
  }

  getSessionMeta(sessionId: string): AcpSessionMetaSnapshot | null {
    const record = this.sessions.get(sessionId);
    return record && !record.replaying ? this.metaOf(record) : null;
  }

  getTurnActivity(sessionId: string, turnId: string): AcpAdaptedTurn | null {
    const record = this.sessions.get(sessionId);
    if (!record || record.replaying) return null;
    const cache = this.ensureTurnCache(record);
    const slice = cache.sliceById.get(turnId);
    if (!slice) return null;
    const isLast = slice === cache.slices.at(-1);
    const isLiveTurn = record.running && isLast;
    if (!isLiveTurn) {
      const cached = cache.fullById.get(turnId);
      if (cached) return cached;
    }
    const adapted = adaptAcpTurnFull(slice, {
      isLast,
      running: record.running,
      cwd: record.cwd,
      harnessId: this.harnessId,
    });
    if (!isLiveTurn) cache.fullById.set(turnId, adapted);
    return adapted;
  }

  isRunning(sessionId: string): boolean {
    return (
      this.sessions.get(sessionId)?.running ??
      this.runtime.listSessionSummaries(this.harnessId).some((s) => s.sessionId === sessionId && s.running)
    );
  }

  renameSession(sessionId: string, title: string): AcpSessionInfo {
    const trimmed = title.trim();
    if (!trimmed) throw new Error('Title cannot be empty.');
    const record = this.sessions.get(sessionId);
    if (record) {
      record.title = trimmed;
      this.broadcastMeta(record);
    }
    this.store.upsert(sessionId, { customTitle: trimmed, title: trimmed });
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.buildSessionInfo(sessionId);
  }

  setPinned(sessionId: string, pinned: boolean): AcpSessionInfo {
    this.store.upsert(sessionId, { pinned });
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.buildSessionInfo(sessionId);
  }

  async setArchived(sessionId: string, archived: boolean, options: { stop?: boolean } = {}): Promise<AcpSessionInfo> {
    if (archived && options.stop && this.sessions.get(sessionId)?.running) {
      await this.cancelTurn(sessionId).catch(() => {});
    }
    this.store.upsert(sessionId, { archived, ...(archived ? { pinned: false } : {}) });
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.buildSessionInfo(sessionId);
  }

  setProject(sessionId: string, projectId: string | null): AcpSessionInfo {
    this.store.upsert(sessionId, { projectId });
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.buildSessionInfo(sessionId);
  }

  setReadState(sessionId: string, unread: boolean): AcpSessionInfo {
    const live = this.sessions.get(sessionId);
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    const effectiveUpdatedAt =
      latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt) ?? new Date().toISOString();
    if (unread) {
      this.store.upsert(sessionId, { harnessId: meta?.harnessId ?? this.harnessId, manualUnread: true });
    } else {
      this.store.upsert(sessionId, {
        harnessId: meta?.harnessId ?? this.harnessId,
        manualUnread: false,
        lastReadAt: effectiveUpdatedAt,
      });
    }
    this.emitChange({ kind: 'sidebar', sessionId });
    return this.buildSessionInfo(sessionId);
  }

  async deleteSession(sessionId: string): Promise<{ deleted: true; sessionId: string }> {
    const live = this.sessions.get(sessionId);
    if (live?.running) {
      throw new Error('Stop this chat before permanently deleting it.');
    }
    await this.runtime.closeSession(this.harnessId, sessionId);
    if (this.deleteExternalSession) {
      await this.deleteExternalSession(sessionId);
    } else {
      await this.hostAdapter.deleteExternalSession?.(sessionId, this.hostContext(this.process));
    }
    this.forget(sessionId);
    this.remoteCache.delete(sessionId);
    this.store.remove(sessionId);
    this.lineageStore?.unlink({ engine: 'acp', hostId: 'local', id: sessionId });
    await this.lineageStore?.flush();
    this.emitChange({ kind: 'sidebar', sessionId });
    return { deleted: true, sessionId };
  }

  private pendingQuestionOf(record: SessionRecord) {
    return (
      record.pendingElicitation?.parsed.request ??
      extractPendingAcpQuestion(record.events, { harnessId: this.harnessId })
    );
  }

  async answerQuestion(
    sessionId: string,
    toolCallId: string,
    answers: Readonly<Record<string, readonly string[] | { answers: readonly string[] }>>,
  ) {
    const record =
      this.sessions.get(sessionId) ??
      (this.runtime.mode === 'remote' ? await this.ensureSessionLoaded(sessionId) : undefined);
    if (!record) throw new Error('ACP session not found.');
    const elicit = record.pendingElicitation;
    const pending = this.pendingQuestionOf(record);
    const dialect = getAcpDialect(this.harnessId);
    if (!pending || pending.toolCallId !== toolCallId || (!elicit && !dialect.formatQuestionAnswers)) {
      throw new Error('Pending question not found.');
    }
    const normalized: Record<string, string[]> = Object.create(null);
    for (const { id } of pending.questions) {
      if (!Object.hasOwn(answers, id)) continue;
      const value = answers[id];
      if (value === undefined) continue;
      const values = Array.isArray(value) ? value : asRecord(value).answers;
      if (!Array.isArray(values) || values.some((item) => typeof item !== 'string'))
        throw new Error('Invalid question answers.');
      normalized[id] = values;
    }
    const answerText =
      dialect.formatQuestionAnswers?.(pending, normalized) ?? formatAcpElicitationAnswerSummary(pending, normalized);
    if (elicit) {
      // The original prompt is still running; resume its RPC instead of starting a turn.
      const content = encodeAcpElicitationContent(elicit.parsed, normalized);
      const reply = await this.runtime.respondElicitation(
        this.harnessId,
        sessionId,
        elicit.requestId,
        { action: 'accept', content },
        elicit.parsed.hasToolCall ? { toolCallId, answerText } : undefined,
      );
      const update = elicit.parsed.hasToolCall
        ? { eventSeq: reply.eventSeq, questionEvent: record.events.at(-1) as AcpToolCallUpdateEvent }
        : {};
      return { accepted: true, delivery: 'answered', toolCallId, answerText, ...update } as const;
    }
    const result = await this.runtime.sendPrompt(this.harnessId, sessionId, {
      text: answerText,
      answerToolCallId: toolCallId,
    });
    return { ...result, delivery: 'answered', toolCallId, answerText } as const;
  }
  sendPrompt(
    sessionId: string,
    text: string,
    rawAttachments?: AcpPromptAttachment[],
    options?: { mode?: AcpFollowUpMode },
  ): Promise<PromptDelivery<Extra>>;
  async sendPrompt(
    sessionId: string,
    text: string,
    rawAttachments?: AcpPromptAttachment[],
    options: { mode?: AcpFollowUpMode } = {},
  ): Promise<PromptDelivery> {
    let record = this.sessions.get(sessionId);
    if (!record || (this.runtime.mode === 'remote' && !record.workerLoaded)) {
      if (!this.hasSession(sessionId)) throw new Error('ACP session not found.');
      record = await this.ensureSessionLoaded(sessionId);
    }
    const trimmed = text.trim();
    const pending = this.pendingQuestionOf(record);
    if (
      record.pendingElicitation &&
      pending &&
      options.mode !== 'queue' &&
      pending.questions.length === 1 &&
      !rawAttachments?.length &&
      pending.questions[0]!.allowCustom !== false
    ) {
      return this.answerQuestion(sessionId, pending.toolCallId, { [pending.questions[0]!.id]: [trimmed] });
    }
    return this.delivery(
      sessionId,
      this.runtime.sendPrompt(this.harnessId, sessionId, {
        text,
        attachments: rawAttachments,
        ...options,
        customTitle: !!this.store.get(sessionId)?.customTitle,
        answerToolCallId: !record.running && options.mode !== 'queue' ? pending?.toolCallId : undefined,
      }),
    );
  }
  private async delivery(id: string, result: Promise<PromptDelivery>) {
    const value = await result;
    const r = this.sessions.get(id);
    if (value.eventSeq !== undefined && r && this.runtime.mode === 'local')
      return { ...value, eventSeq: value.eventSeq - r.rawSeq + r.eventSeq };
    return value;
  }
  private async ensureKnown(sessionId: string) {
    if (!this.sessions.get(sessionId)?.workerLoaded) {
      if (!this.hasSession(sessionId)) throw new Error('ACP session not found.');
      await this.ensureSessionLoaded(sessionId);
    }
  }
  async setModel(sessionId: string, modelId: string) {
    await this.ensureKnown(sessionId);
    return this.snapshotOf(this.install(await this.runtime.setModel(this.harnessId, sessionId, modelId)));
  }
  async setMode(sessionId: string, modeId: string) {
    await this.ensureKnown(sessionId);
    return this.snapshotOf(this.install(await this.runtime.setMode(this.harnessId, sessionId, modeId)));
  }
  async setConfigOption(sessionId: string, configId: string, value: string) {
    await this.ensureKnown(sessionId);
    return this.snapshotOf(
      this.install(await this.runtime.setConfigOption(this.harnessId, sessionId, configId, value)),
    );
  }
  async setPermissionPolicy(sessionId: string, policy: AcpPermissionPolicy) {
    await this.ensureKnown(sessionId);
    return this.snapshotOf(this.install(await this.runtime.setPermissionPolicy(this.harnessId, sessionId, policy)));
  }
  async setPlanMode(sessionId: string, enabled: boolean) {
    await this.ensureKnown(sessionId);
    return this.snapshotOf(this.install(await this.runtime.setPlanMode(this.harnessId, sessionId, enabled)));
  }
  cancelTurn(sessionId: string) {
    return this.runtime.cancelTurn(this.harnessId, sessionId);
  }
  respondPermission(sessionId: string, requestId: string, optionId: string | null) {
    return this.runtime.respondPermission(this.harnessId, sessionId, requestId, optionId);
  }
  deleteQueuedPrompt(sessionId: string, itemId: string) {
    return this.runtime.deleteQueuedPrompt(this.harnessId, sessionId, itemId);
  }
  reorderQueuedPrompts(sessionId: string, ids: readonly string[]) {
    return this.runtime.reorderQueuedPrompts(this.harnessId, sessionId, ids);
  }
  sendQueuedPrompt(sessionId: string, itemId: string) {
    return this.delivery(sessionId, this.runtime.sendQueuedPrompt(this.harnessId, sessionId, itemId));
  }
  subscribe(
    sessionId: string,
    listener: (payload: AcpStreamPayload) => void,
    options: { skipInitialSnapshot?: boolean; afterSeq?: number } = {},
  ): () => void {
    let set = this.listeners.get(sessionId);
    if (!set) {
      set = new Set();
      this.listeners.set(sessionId, set);
    }
    set.add(listener);
    this.local?.pinned.add(sessionId);
    this.watch(sessionId);
    const subscribedRecord = this.sessions.get(sessionId);
    if (options.afterSeq !== undefined && subscribedRecord) {
      const raw = this.runtime.getCachedSession(this.harnessId, sessionId);
      if (raw && options.afterSeq >= (raw.rawEvents[0]?.seq ?? 1) - 1 && options.afterSeq <= raw.eventSeq) {
        for (const e of raw.rawEvents)
          if (e.seq > options.afterSeq) {
            const event = this.project(e);
            if (event) listener({ type: 'event', sessionId, seq: e.seq, event });
          }
      } else
        listener({ type: 'snapshot', session: this.snapshotOf(subscribedRecord), eventSeq: subscribedRecord.eventSeq });
    } else if (!options.skipInitialSnapshot) {
      const record = this.sessions.get(sessionId);
      if (record && !record.replaying) {
        listener({ type: 'snapshot', session: this.snapshotOf(record), eventSeq: record.eventSeq });
      }
    }
    return () => {
      set?.delete(listener);
      if (!set?.size) this.local?.pinned.delete(sessionId);
      if (set && set.size === 0) this.listeners.delete(sessionId);
    };
  }

  private broadcastReload(sessionId: string, updatedAt?: string, externalRunning?: boolean) {
    const set = this.listeners.get(sessionId);
    if (!set) return;
    const payload: AcpStreamPayload = {
      type: 'reload',
      sessionId,
      ...(updatedAt ? { updatedAt } : {}),
      ...(externalRunning !== undefined ? { externalRunning } : {}),
    };
    for (const fn of set) fn(payload);
  }

  private broadcastMeta(record: SessionRecord) {
    const set = this.listeners.get(record.sessionId);
    if (!set) return;
    const payload: AcpStreamPayload = {
      type: 'meta',
      sessionId: record.sessionId,
      running: record.running,
      externalRunning: this.isExternallyRunning(record.sessionId),
      currentModelId: record.currentModelId,
      currentModeId: record.currentModeId,
      title: record.title,
      permissionPolicy: record.permissionPolicy,
      planMode: record.planMode,
      configOptions: record.configOptions,
      commands: record.commands,
      usage: record.usage,
      pendingQuestion: this.pendingQuestionOf(record),
      queuedPrompts: [...record.queuedPrompts],
      queuePaused: record.queuePaused,
      schedules: extractAcpSchedulesFromEvents(record.events, { harnessId: this.harnessId }),
    };
    for (const fn of set) fn(payload);
  }

  private ensureTurnCache(record: SessionRecord): SessionTurnCache {
    const prev = record.turnCache;
    if (prev && prev.eventCount === record.events.length && prev.running === record.running) {
      return prev;
    }
    const slices = splitAcpEventTurns(record.events);
    this.store.upsert(record.sessionId, { turnCount: slices.length });
    const sliceById = new Map<string, AcpEventTurnSlice>();
    const summaryById = new Map<string, AcpAdaptedTurn>();
    const fullById = new Map<string, AcpAdaptedTurn>();
    const prevLastId = prev?.slices.at(-1)?.id;
    const nextLastId = slices.at(-1)?.id;

    for (const slice of slices) {
      sliceById.set(slice.id, slice);
      const prevSlice = prev?.sliceById.get(slice.id);
      const demotedFromLast = slice.id === prevLastId && slice.id !== nextLastId;
      const lastSliceRunningFlipped = prev?.running !== record.running && slice.id === nextLastId;
      const unchanged =
        !!prevSlice &&
        prevSlice.startIndex === slice.startIndex &&
        prevSlice.endIndex === slice.endIndex &&
        !(prev?.running && slice.id === prevLastId) &&
        !demotedFromLast &&
        !lastSliceRunningFlipped;
      if (unchanged) {
        const cachedSummary = prev?.summaryById.get(slice.id);
        if (cachedSummary) summaryById.set(slice.id, cachedSummary);
        const cachedFull = prev?.fullById.get(slice.id);
        if (cachedFull) fullById.set(slice.id, cachedFull);
      }
    }

    const next: SessionTurnCache = {
      eventCount: record.events.length,
      running: record.running,
      slices,
      sliceById,
      summaryById,
      fullById,
    };
    record.turnCache = next;
    return next;
  }

  private metaOf(record: SessionRecord): AcpSessionMetaSnapshot {
    const meta = this.store.get(record.sessionId);
    return {
      sessionId: record.sessionId,
      harnessId: this.harnessId,
      harnessLabel: this.harnessLabel,
      updatedAt: latestIsoTimestamp(record.updatedAt) ?? null,
      cwd: record.cwd,
      title: meta?.customTitle || record.title,
      running: record.running,
      externalRunning: this.isExternallyRunning(record.sessionId),
      pinned: meta?.pinned ?? false,
      archived: meta?.archived ?? false,
      unread: this.isSessionUnread(record.sessionId),
      ...(meta?.forkedFromSessionId ? { forkedFromSessionId: meta.forkedFromSessionId } : {}),
      ...(meta?.parentSessionId ? { parentSessionId: meta.parentSessionId } : {}),
      ...(meta?.sidechat ? { sidechat: true } : {}),
      projectId: meta?.projectId,
      permissionPolicy: record.permissionPolicy,
      planMode: record.planMode,
      models: record.models,
      currentModelId: record.currentModelId,
      modes: record.modes,
      currentModeId: record.currentModeId,
      configOptions: record.configOptions,
      commands: record.commands,
      usage: record.usage,
      pendingPermissions: [...record.pendingPermissions.values()].map((p) => p.event),
      pendingQuestion: this.pendingQuestionOf(record),
      queuedPrompts: [...record.queuedPrompts],
      queuePaused: record.queuePaused,
      subagents: extractAcpSubagentsFromEvents(record.events, { harnessId: this.harnessId }),
      schedules: extractAcpSchedulesFromEvents(record.events, { harnessId: this.harnessId }),
    };
  }

  private viewSnapshotOf(record: SessionRecord): AcpSessionViewSnapshot {
    record.eventSeq = Math.max(record.eventSeq, record.events.length);
    const cache = this.ensureTurnCache(record);
    const meta = this.metaOf(record);
    const hasLiveTail = (record.running || Boolean(meta.pendingQuestion)) && cache.slices.length > 0;
    const completedSlices = hasLiveTail ? cache.slices.slice(0, -1) : cache.slices;
    const turns = completedSlices.map((slice, index) => {
      const cached = cache.summaryById.get(slice.id);
      if (cached) return cached;
      const isLast = !hasLiveTail && index === completedSlices.length - 1;
      const summarized = adaptAcpTurnSummary(slice, {
        isLast,
        running: false,
        cwd: record.cwd,
        harnessId: this.harnessId,
      });
      cache.summaryById.set(slice.id, summarized);
      return summarized;
    });
    const liveEvents = hasLiveTail ? record.events.slice(cache.slices.at(-1)!.startIndex) : [];
    return {
      ...meta,
      turns,
      liveEvents,
      eventSeq: record.eventSeq,
    };
  }

  private snapshotOf(record: SessionRecord): AcpSessionStateSnapshot {
    record.eventSeq = Math.max(record.eventSeq, record.events.length);
    return {
      ...this.metaOf(record),
      events: record.events,
    };
  }

  async close() {
    this.stopConnectionWatch?.();
    this.unsubscribe();
    for (const off of this.streams.values()) off();
    this.streams.clear();
    this.listeners.clear();
    this.changeListeners.clear();
    if (this.ownsRuntime) await this.runtime.disconnect();
    await this.store.flush();
  }
}
type EmbeddedService<Id extends string> = {
  deleteQueuedPrompt(sessionId: string, itemId: string): { deleted: boolean; item?: AcpQueuedPrompt };
  reorderQueuedPrompts(sessionId: string, ids: readonly string[]): { queuedPrompts: AcpQueuedPrompt[] };
  respondPermission(sessionId: string, requestId: string, optionId: string | null): { resolved: true };
} & AcpService<AcpQuestionDelivery<Id>>;
export function createAcpService<Id extends string = string>(
  options?: AcpServiceOptions & { harnessId?: Id; runtime?: undefined },
): EmbeddedService<Id>;
export function createAcpService<Id extends string = string>(
  options: AcpServiceOptions & { harnessId?: Id },
): AcpService<AcpQuestionDelivery<Id>>;
export function createAcpService<Id extends string = string>(options: AcpServiceOptions & { harnessId?: Id } = {}) {
  return new AcpService<AcpQuestionDelivery<Id>>(options);
}
