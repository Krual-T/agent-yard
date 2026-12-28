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
  type AcpPermissionOption,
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
import { AcpProcess, type AcpProcessOptions, type JsonRpcNotification, type JsonRpcRequest } from './acp-process.ts';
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
  | { kind: 'turn_complete'; harnessId?: string; harnessLabel?: string; sessionId: string; title: string; stopReason: string }
  | { kind: 'turn_error'; harnessId?: string; harnessLabel?: string; sessionId: string; title: string; message: string }
  | { kind: 'permission_request'; harnessId?: string; harnessLabel?: string; sessionId: string; title: string; requestId: string; toolTitle: string };

interface PendingPermission {
  rpcId: number | string;
  event: AcpPermissionRequestEvent;
}

interface SessionTurnCache {
  eventCount: number;
  running: boolean;
  slices: AcpEventTurnSlice[];
  sliceById: Map<string, AcpEventTurnSlice>;
  summaryById: Map<string, AcpAdaptedTurn>;
  fullById: Map<string, AcpAdaptedTurn>;
}

interface SessionRecord {
  sessionId: string;
  cwd: string;
  process: AcpProcess;
  title: string;
  updatedAt: string;
  running: boolean;
  replaying?: boolean;
  stale?: boolean;
  replayBuffer?: AcpTranscriptEvent[];
  activePromptGen: number;
  cancelling: boolean;
  queuedPrompts: AcpQueuedPrompt[];
  queuePaused: boolean;
  permissionPolicy: AcpPermissionPolicy;
  planMode: boolean;
  models: AcpModelOption[];
  currentModelId: string | null;
  modes: AcpModeOption[];
  currentModeId: string | null;
  configOptions: AcpConfigOption[];
  commands: AcpCommandInfo[];
  usage: AcpContextUsage | null;
  events: AcpTranscriptEvent[];
  eventSeq: number;
  pendingElicitation: { rpcId: number | string; parsed: ParsedAcpElicitationForm } | null;
  pendingPermissions: Map<string, PendingPermission>;
  turnCache?: SessionTurnCache;
  lastActivityAt: number;
  workerLoaded: boolean;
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
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

// ACP replays have no persistent message IDs. Keep the generated turn anchor
// (also used by draft quotes) only for a prefix of completely identical turns.
// A changed reply, insertion or deletion must not rebind a quote by its text.
function retainReplayAnchors(previous: readonly AcpTranscriptEvent[], incoming: AcpTranscriptEvent[]) {
  let prompt = -1;
  for (let i = 0; i <= previous.length; i++) {
    const before = previous[i], after = incoming[i];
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

function effectiveAcpMode(policy: AcpPermissionPolicy, planMode: boolean): string {
  if (planMode) return 'plan';
  return policy === 'accept-edits' || policy === 'full-access' ? 'accept-edits' : 'default';
}

function extractModels(raw: Record<string, unknown>): { models: AcpModelOption[]; currentModelId: string | null } {
  const modelsObj = asRecord(raw.models);
  const list = Array.isArray(modelsObj.availableModels) ? modelsObj.availableModels : [];
  const models: AcpModelOption[] = list.flatMap(entry => {
    const item = asRecord(entry);
    if (typeof item.modelId !== 'string') return [];
    return [{
      modelId: item.modelId,
      name: typeof item.name === 'string' && item.name ? item.name : item.modelId,
      description: typeof item.description === 'string' ? item.description : null,
    }];
  });
  const currentModelId = typeof modelsObj.currentModelId === 'string' ? modelsObj.currentModelId : null;
  return { models, currentModelId };
}

function extractModes(raw: Record<string, unknown>): { modes: AcpModeOption[]; currentModeId: string | null } {
  const modesObj = asRecord(raw.modes);
  const list = Array.isArray(modesObj.availableModes) ? modesObj.availableModes : [];
  const modes: AcpModeOption[] = list.flatMap(entry => {
    const item = asRecord(entry);
    if (typeof item.id !== 'string') return [];
    return [{
      id: item.id,
      name: typeof item.name === 'string' && item.name ? item.name : item.id,
      description: typeof item.description === 'string' ? item.description : null,
    }];
  });
  const currentModeId = typeof modesObj.currentModeId === 'string' ? modesObj.currentModeId : null;
  return { modes, currentModeId };
}

function extractConfigOptions(rawList: unknown): AcpConfigOption[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.flatMap(entry => {
    const item = asRecord(entry);
    if (typeof item.id !== 'string' || typeof item.currentValue !== 'string') return [];
    const rawOpts = Array.isArray(item.options) ? item.options : [];
    const options = rawOpts.flatMap(opt => {
      const o = asRecord(opt);
      if (typeof o.value !== 'string') return [];
      return [{
        value: o.value,
        name: typeof o.name === 'string' && o.name ? o.name : o.value,
        description: typeof o.description === 'string' ? o.description : null,
      }];
    });
    return [{
      id: item.id,
      name: typeof item.name === 'string' && item.name ? item.name : item.id,
      category: typeof item.category === 'string' ? item.category : null,
      type: typeof item.type === 'string' ? item.type : 'select',
      currentValue: item.currentValue,
      options,
    }];
  });
}

/**
 * Merge partial ACP `configOptions` updates without losing `model` / `thought_level`
 * when a harness emits a degraded or single-option update (e.g., mode-only during a
 * transient upstream `loadCodeAssist` failure). If the incoming list explicitly includes
 * `model`, an omitted `thought_level` is respected (for models without thinking levels).
 */
export function mergeAcpConfigOptions(
  previous: readonly AcpConfigOption[],
  incoming: readonly AcpConfigOption[],
): AcpConfigOption[] {
  if (!incoming.length) return previous.map(o => ({ ...o, options: [...o.options] }));
  if (!previous.length) return incoming.map(o => ({ ...o, options: [...o.options] }));
  const hasIncomingModel = incoming.some(o => o.id === 'model' || o.category === 'model');
  const incomingById = new Map(incoming.map(o => [o.id, o]));
  const result: AcpConfigOption[] = [];
  const seen = new Set<string>();

  for (const prevOpt of previous) {
    const replacement = incomingById.get(prevOpt.id);
    if (replacement) {
      result.push({ ...replacement, options: [...replacement.options] });
      seen.add(prevOpt.id);
      continue;
    }
    const isThought = prevOpt.id === 'thought_level' || prevOpt.category === 'thought_level';
    if (isThought && hasIncomingModel) continue;
    result.push({ ...prevOpt, options: [...prevOpt.options] });
    seen.add(prevOpt.id);
  }
  for (const nextOpt of incoming) {
    if (seen.has(nextOpt.id)) continue;
    result.push({ ...nextOpt, options: [...nextOpt.options] });
    seen.add(nextOpt.id);
  }
  return result;
}

function extractCommands(rawList: unknown): AcpCommandInfo[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.flatMap(entry => {
    const item = asRecord(entry);
    if (typeof item.name !== 'string' || !item.name.trim()) return [];
    return [{
      name: item.name.trim(),
      description: typeof item.description === 'string' ? item.description : null,
    }];
  });
}

function sanitizeAttachments(raw: unknown): AcpPromptAttachment[] {
  if (!Array.isArray(raw)) return [];
  const out: AcpPromptAttachment[] = [];
  for (const entry of raw) {
    const item = asRecord(entry);
    const kind = item.kind === 'image' || item.kind === 'text' ? item.kind : null;
    if (!kind || typeof item.name !== 'string' || typeof item.mimeType !== 'string' || typeof item.data !== 'string') continue;
    out.push({ kind, name: item.name.slice(0, 200), mimeType: item.mimeType.slice(0, 100), data: item.data });
  }
  return out.slice(0, 12);
}

export type AcpMcpServerSpec =
  | { name: string; command: string; args: string[]; env: Array<{ name: string; value: string }> }
  | { type: 'http'; name: string; url: string; headers?: Array<{ name: string; value: string }> };

export interface AcpServiceOptions extends AcpProcessOptions {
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

type PromptDelivery<Extra extends 'answered' = 'answered'> = {
  accepted: true;
  delivery: 'sent' | 'steered' | 'queued' | Extra;
  queueId?: string;
  questionEvent?: AcpToolCallUpdateEvent;
  userEvent?: AcpUserMessageEvent;
  eventSeq?: number;
};

export class AcpService<Extra extends 'answered' = 'answered'> {
  readonly harnessId: string;
  readonly harnessLabel: string;
  readonly process: AcpProcess;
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
  private readonly processPool = new Map<string, AcpProcess>();
  private readonly authenticatedProcesses = new WeakSet<AcpProcess>();
  private readonly processOptions: AcpProcessOptions;
  private readonly sessionProcesses = new Map<string, AcpProcess>();
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly inFlightLoads = new Map<string, Promise<SessionRecord>>();
  private inFlightList: Promise<{ sessions: AcpSessionInfo[]; warning?: string }> | null = null;
  private lastSyncAttemptMs = 0;
  private readonly earlyUpdates = new Map<string, { commands?: AcpCommandInfo[]; usage?: AcpContextUsage; title?: string; updatedAt?: string }>();
  private readonly remoteCache = new Map<string, AcpSessionInfo>();
  private externalActiveIds = new Set<string>();
  private readonly listeners = new Map<string, Set<(payload: AcpStreamPayload) => void>>();
  private readonly changeListeners = new Set<(event: AcpChangeEvent) => void>();
  private readonly idleSessionLimit: number;
  private readonly idleSessionTtlMs: number;
  private readonly idleProcessTtlMs: number;
  private readonly promptTimeoutMs: number | null;
  private readonly processEmptySince = new Map<string, number>();
  private readonly evictionTimer: ReturnType<typeof setInterval>;
  private seq = 0;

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
    this.geminiDir = options.geminiDir !== undefined
      ? options.geminiDir.trim()
      : options.env?.GEMINI_DIR?.trim() || undefined;
    this.homeDir = options.homeDir?.trim() || undefined;
    this.idleSessionLimit = Math.max(0, options.idleSessionLimit ?? 10);
    this.idleSessionTtlMs = Math.max(0, options.idleSessionTtlMs ?? 3 * 60 * 60 * 1000);
    this.idleProcessTtlMs = Math.max(0, options.idleProcessTtlMs ?? 15 * 60 * 1000);
    this.promptTimeoutMs = options.promptTimeoutMs ?? null;
    this.store = options.store ?? new AcpStore(options.dataDir);
    this.processOptions = { bin: options.bin, args: options.args, env: options.env };
    this.process = this.createProcess(this.defaultCwd);
    this.evictionTimer = setInterval(() => { void this.evictIdle(); }, Math.max(1, options.evictionIntervalMs ?? 60_000));
    this.evictionTimer.unref?.();
  }

  private hostContext(acpProcess: AcpProcess = this.process): AcpHostAdapterContext {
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

  private isKnownSession(sessionId: string): boolean {
    if (this.sessions.has(sessionId) || this.remoteCache.has(sessionId) || this.sessionProcesses.has(sessionId)) return true;
    const meta = this.store.get(sessionId);
    return !!meta && (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === this.harnessId;
  }

  private buildSidechatSessionMeta(acpProcess: AcpProcess): Record<string, unknown> | undefined {
    const built = this.hostAdapter.buildSessionMeta?.({
      agentCapabilities: acpProcess.initializeResult?.agentCapabilities ?? null,
      sidechat: true,
      systemPromptAppend: acpSidechatInstructions,
    });
    return built && Object.keys(built).length ? built : undefined;
  }

  private async applySessionOptions(
    record: SessionRecord,
    input: Pick<CreateAcpSessionInput, 'modelId' | 'thoughtLevel' | 'modeId' | 'permissionPolicy' | 'planMode'>,
    baseline: {
      modelId?: string | null;
      thoughtLevel?: string | null;
      modeId?: string | null;
    } = {},
  ): Promise<void> {
    const acpProcess = this.processForSession(record);
    await this.ensureReady(acpProcess);

    if (input.permissionPolicy !== undefined) {
      record.permissionPolicy = normalizePolicy(input.permissionPolicy);
      this.store.upsert(record.sessionId, { permissionPolicy: record.permissionPolicy });
    }
    if (input.planMode !== undefined) record.planMode = input.planMode === true;

    const initialModelId = baseline.modelId !== undefined ? baseline.modelId : record.currentModelId;
    const initialThoughtLevel = baseline.thoughtLevel !== undefined
      ? baseline.thoughtLevel
      : record.configOptions.find(option => option.id === 'thought_level' || option.category === 'thought_level')?.currentValue;
    const initialModeId = baseline.modeId !== undefined ? baseline.modeId : record.currentModeId;
    const requestedModel = typeof input.modelId === 'string' && input.modelId.trim() ? input.modelId.trim() : undefined;
    const modelOpt = record.configOptions.find(option => option.id === 'model' || option.category === 'model');

    if (requestedModel && requestedModel !== initialModelId) {
      if (modelOpt?.options.some(option => option.value === requestedModel)) {
        const res = asRecord(await acpProcess.request('session/set_config_option', {
          sessionId: record.sessionId,
          configId: modelOpt.id,
          value: requestedModel,
        }, 15_000));
        const nextConfigs = extractConfigOptions(res.configOptions);
        record.configOptions = nextConfigs.length
          ? mergeAcpConfigOptions(record.configOptions, nextConfigs)
          : record.configOptions.map(option => option.id === modelOpt.id
            ? { ...option, currentValue: requestedModel } : option);
      } else {
        await acpProcess.request('session/set_model', { sessionId: record.sessionId, modelId: requestedModel }, 15_000);
      }
      record.currentModelId = requestedModel;
    }

    const requestedThoughtLevel = typeof input.thoughtLevel === 'string' && input.thoughtLevel.trim()
      ? input.thoughtLevel.trim() : undefined;
    const thoughtOpt = record.configOptions.find(option => option.id === 'thought_level' || option.category === 'thought_level');
    if (requestedThoughtLevel
      && thoughtOpt?.options.some(option => option.value === requestedThoughtLevel)
      && requestedThoughtLevel !== initialThoughtLevel) {
      const res = asRecord(await acpProcess.request('session/set_config_option', {
        sessionId: record.sessionId,
        configId: thoughtOpt.id,
        value: requestedThoughtLevel,
      }, 15_000));
      const nextConfigs = extractConfigOptions(res.configOptions);
      record.configOptions = nextConfigs.length
        ? mergeAcpConfigOptions(record.configOptions, nextConfigs)
        : record.configOptions.map(option => option.id === thoughtOpt.id
          ? { ...option, currentValue: requestedThoughtLevel } : option);
    }

    const desiredMode = input.modeId && input.permissionPolicy === undefined && input.planMode === undefined
      ? input.modeId
      : effectiveAcpMode(record.permissionPolicy, record.planMode);
    if (desiredMode && desiredMode !== initialModeId
      && (!record.modes.length || record.modes.some(mode => mode.id === desiredMode))) {
      await acpProcess.request('session/set_mode', { sessionId: record.sessionId, modeId: desiredMode }, 15_000);
      record.currentModeId = desiredMode;
      const modeOpt = record.configOptions.find(option => option.id === 'mode');
      if (modeOpt) modeOpt.currentValue = desiredMode;
    }

    this.updateCatalog({
      models: record.models,
      defaultModelId: record.currentModelId,
      modes: record.modes,
      defaultModeId: record.currentModeId,
      configOptions: record.configOptions,
    });
  }

  private normalizeCwd(cwd: string): string {
    const trimmed = cwd.trim();
    return resolvePath(this.defaultCwd ?? process.cwd(), trimmed || '.');
  }

  private createProcess(cwd: string): AcpProcess {
    const childProcess = new AcpProcess({ ...this.processOptions, cwd });
    this.processPool.set(cwd, childProcess);
    childProcess.on('notification', msg => this.handleNotification(msg));
    childProcess.on('serverRequest', req => this.handleServerRequest(req, childProcess));
    childProcess.on('exit', () => {
      this.authenticatedProcesses.delete(childProcess);
      for (const session of this.sessions.values()) {
        if (session.process !== childProcess) continue;
        session.workerLoaded = false;
        this.sessionProcesses.delete(session.sessionId);
        if (session.running || this.pendingQuestionOf(session)) {
          session.activePromptGen++;
          session.running = false;
          session.cancelling = false;
          session.pendingElicitation = null;
          session.pendingPermissions.clear();
          if (session.queuedPrompts.length) session.queuePaused = true;
          const message = 'ACP process exited unexpectedly.';
          this.pushEvent(session, { kind: 'error', id: `acp-exit-${++this.seq}`, message, timestampMs: Date.now() });
          this.broadcastMeta(session);
          this.emitChange({ kind: 'turn_error', sessionId: session.sessionId, title: session.title, message });
          this.emitChange({ kind: 'sidebar', sessionId: session.sessionId });
        }
      }
    });
    return childProcess;
  }

  private processForCwd(cwd: string): AcpProcess {
    const normalized = this.normalizeCwd(cwd);
    return this.processPool.get(normalized) ?? this.createProcess(normalized);
  }

  private processForSession(session: SessionRecord): AcpProcess {
    return session.process;
  }

  private touch(record: SessionRecord) {
    record.lastActivityAt = Date.now();
  }

  private async ensureWritableSession(sessionId: string): Promise<SessionRecord> {
    let record = this.sessions.get(sessionId);
    if (!record) {
      if (!this.isKnownSession(sessionId)) throw new Error('ACP session not found.');
      record = await this.ensureSessionLoaded(sessionId);
    }
    this.touch(record);
    if (!record.workerLoaded || !record.process.isRunning) {
      record = await this.ensureSessionLoaded(sessionId, record.cwd, { refresh: true });
    }
    return record;
  }

  private async evictIdle() {
    const now = Date.now();
    const candidates = [...this.sessions.values()]
      .filter(record => record.workerLoaded
        && !record.running
        && !this.isExternallyRunning(record.sessionId)
        && record.queuedPrompts.length === 0
        && !this.pendingQuestionOf(record)
        && record.pendingPermissions.size === 0
        && !this.listeners.has(record.sessionId));
    const victims = new Set<string>();
    for (const record of candidates) {
      if (now - record.lastActivityAt >= this.idleSessionTtlMs) victims.add(record.sessionId);
    }
    const remaining = candidates.filter(record => !victims.has(record.sessionId))
      .sort((a, b) => a.lastActivityAt - b.lastActivityAt);
    for (const record of remaining.slice(0, Math.max(0, remaining.length - this.idleSessionLimit))) {
      victims.add(record.sessionId);
    }
    for (const sessionId of victims) {
      const record = this.sessions.get(sessionId);
      if (!record || !record.workerLoaded) continue;
      void record.process.request('session/close', { sessionId }, 5_000).catch(() => {});
      record.workerLoaded = false;
      this.sessionProcesses.delete(sessionId);
      this.touch(record);
    }

    for (const [cwd, acpProcess] of this.processPool) {
      if (cwd === this.normalizeCwd(this.defaultCwd)) continue;
      const hasLiveSession = [...this.sessions.values()].some(record =>
        record.process === acpProcess && (record.workerLoaded || record.running || record.queuedPrompts.length > 0 || record.pendingPermissions.size > 0
          || this.pendingQuestionOf(record)));
      if (hasLiveSession) {
        this.processEmptySince.delete(cwd);
        continue;
      }
      const emptySince = this.processEmptySince.get(cwd) ?? now;
      this.processEmptySince.set(cwd, emptySince);
      if (now - emptySince >= this.idleProcessTtlMs) {
        this.processPool.delete(cwd);
        this.processEmptySince.delete(cwd);
        await acpProcess.close().catch(() => {});
      }
    }
  }

  setMcpServersProvider(provider: (sessionId?: string) => AcpMcpServerSpec[]) {
    this.getMcpServers = provider;
  }

  onChange(listener: (event: AcpChangeEvent) => void): () => void {
    this.changeListeners.add(listener);
    return () => { this.changeListeners.delete(listener); };
  }

  private emitChange(event: AcpChangeEvent) {
    const tagged: AcpChangeEvent = {
      ...event,
      harnessId: event.harnessId ?? this.harnessId,
      harnessLabel: event.harnessLabel ?? this.harnessLabel,
    };
    for (const listener of this.changeListeners) {
      try { listener(tagged); } catch { /* Listener errors must not break ACP event dispatch. */ }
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
      ? (incomingCommands.length <= 1 && prevCommands.length > 1 ? prevCommands : incomingCommands)
      : (prevCommands.length ? prevCommands : undefined);
    if (!models.length && !modes.length && !configOptions?.length && !commands?.length) return;
    const nextDefaultModelId = typeof patch.defaultModelId === 'string' && patch.defaultModelId
      ? patch.defaultModelId
      : (prev?.defaultModelId ?? null);
    const nextDefaultModeId = typeof patch.defaultModeId === 'string' && patch.defaultModeId
      ? patch.defaultModeId
      : (prev?.defaultModeId ?? null);
    this.store.setCatalog({
      models,
      modes,
      defaultModelId: nextDefaultModelId,
      defaultModeId: nextDefaultModeId,
      ...(configOptions ? { configOptions } : {}),
      ...(commands ? { commands } : {}),
    }, this.harnessId);
  }

  private async ensureReady(acpProcess: AcpProcess = this.process) {
    const init = await acpProcess.ensureStarted();
    if (!this.authenticatedProcesses.has(acpProcess)) {
      const methods = Array.isArray(init.authMethods) ? init.authMethods : [];
      const oauth = methods.find(m => m.id === 'oauth-personal');
      if (oauth) {
        try {
          await acpProcess.request('authenticate', { methodId: oauth.id }, 15_000);
        } catch {
          // Some ACP servers are already authenticated via CLI login and may reject or ignore authenticate.
        }
      }
      this.authenticatedProcesses.add(acpProcess);
    }
    return init;
  }

  async status() {
    const projectRoots = [...new Set(this.getProjectRoots().filter(p => typeof p === 'string' && p.startsWith('/')))];
    const catalog = this.store.getCatalog(this.harnessId);
    const latestSession = [...this.sessions.values()].at(-1);
    const configOptions = catalog?.configOptions?.length ? catalog.configOptions : (latestSession?.configOptions ?? []);
    const commands = catalog?.commands?.length ? catalog.commands : (latestSession?.commands ?? []);
    try {
      const init = await this.ensureReady();
      return {
        harnessId: this.harnessId,
        harnessLabel: this.harnessLabel,
        available: true,
        running: this.process.isRunning,
        bin: this.process.bin,
        defaultCwd: projectRoots[0] || this.defaultCwd,
        projectRoots,
        agentInfo: init.agentInfo ?? null,
        capabilities: init.agentCapabilities ?? null,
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

  private async readExternalActiveSessions(acpProcess: AcpProcess = this.process): Promise<ReadonlySet<string> | null> {
    try {
      if (this.probeExternalActiveSessions) {
        return await this.probeExternalActiveSessions();
      }
      return await this.hostAdapter.probeExternalActiveSessions?.(this.hostContext(acpProcess)) ?? null;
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
        if (this.sessions.has(sessionId) || this.remoteCache.has(sessionId)
          || (meta && (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === this.harnessId)) {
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
      const effectiveUpdatedAt = latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt)
        ?? new Date().toISOString();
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
      running: live?.running ?? false,
      ...(externalRunning ? { externalRunning: true } : {}),
      awaitingApproval: (live?.pendingPermissions.size ?? 0) > 0 || Boolean(live && this.pendingQuestionOf(live)),
    };
  }

  listSidechats(parentSessionId: string): AcpSessionInfo[] {
    return this.store.listByHarness(this.harnessId)
      .filter(meta => meta.sidechat === true && meta.parentSessionId === parentSessionId && !meta.archived)
      .map(meta => this.buildSessionInfo(meta.sessionId))
      .sort((a, b) => (parseTimestampSeconds(b.updatedAt) ?? 0) - (parseTimestampSeconds(a.updatedAt) ?? 0));
  }

  hasSession(sessionId: string): boolean {
    if (this.sessions.has(sessionId) || this.remoteCache.has(sessionId)) return true;
    const meta = this.store.get(sessionId);
    return !!meta && (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === this.harnessId;
  }

  /** Fast non-spawning projection of ACP sessions into Yard's local sidebar DTOs. */
  listSidebarThreads(projects: readonly LocalProjectRoot[], searchTerm = ''): { threads: StartupThread[]; pinnedIds: string[] } {
    const ids = new Set<string>([
      ...this.sessions.keys(),
      ...this.remoteCache.keys(),
      ...this.store.listByHarness(this.harnessId).map(item => item.sessionId),
    ]);
    const query = searchTerm.trim().toLocaleLowerCase();
    const threads: StartupThread[] = [];
    const pinnedIds: string[] = [];

    for (const sessionId of ids) {
      const meta = this.store.get(sessionId);
      if (meta?.archived || meta?.sidechat) continue;
      const live = this.sessions.get(sessionId);
      const remote = this.remoteCache.get(sessionId);
      const cwd = live?.cwd ?? meta?.cwd ?? remote?.cwd;
      const title = (meta?.customTitle || live?.title || meta?.title || remote?.title || `${this.harnessLabel} chat`).trim();
      if (query && !title.toLocaleLowerCase().includes(query) && !(cwd && cwd.toLocaleLowerCase().includes(query))) continue;

      const projectId = meta?.projectId !== undefined ? meta.projectId : matchProjectForCwd(cwd, projects);
      const updatedAt = latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt);
      const recencyAt = parseTimestampSeconds(updatedAt);
      const awaitingApproval = (live?.pendingPermissions.size ?? 0) > 0 || Boolean(live && this.pendingQuestionOf(live));
      const isRunning = Boolean(live?.running) || this.isExternallyRunning(sessionId);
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
      const targetCwd = cwd ? this.normalizeCwd(cwd) : this.defaultCwd;
      const acpProcess = this.processForCwd(targetCwd);
      const processes = cwd ? [acpProcess] : [...this.processPool.values()];
      await Promise.all(processes.map(processForCwd => this.ensureReady(processForCwd)));
      const params: Record<string, unknown> = {};
      if (cwd) params.cwd = targetCwd;
      const [rawResults, externalActive] = await Promise.all([
        Promise.all(processes.map(processForCwd => processForCwd.request('session/list', params, 10_000))),
        cwd ? Promise.resolve(null) : this.readExternalActiveSessions(this.process),
      ]);
      const rawSessions = rawResults.flatMap(rawResult => {
        const result = asRecord(rawResult);
        return Array.isArray(result.sessions) ? result.sessions : [];
      });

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
      const prevSyncedAt = this.store.getLastSyncedAt(this.harnessId)
        ?? latestIsoTimestamp(...existingHarnessSessions.map(s => s.updatedAt))
        ?? null;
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
      ...this.sessions.keys(),
      ...this.remoteCache.keys(),
      ...this.store.listByHarness(this.harnessId).map(item => item.sessionId),
    ]);
    const sessions = [...ids]
      .map(id => this.buildSessionInfo(id))
      .filter(info => !info.archived && !info.sidechat && (!cwd || info.cwd === this.normalizeCwd(cwd)))
      .sort((a, b) => (parseTimestampSeconds(b.updatedAt) ?? 0) - (parseTimestampSeconds(a.updatedAt) ?? 0));
    return warning ? { sessions, warning } : { sessions };
  }

  async createSession(input: CreateAcpSessionInput = {}): Promise<AcpSessionStateSnapshot> {
    const cwd = this.normalizeCwd(input.cwd || this.defaultCwd);
    const acpProcess = this.processForCwd(cwd);
    await this.ensureReady(acpProcess);
    const result = asRecord(await acpProcess.request('session/new', { cwd, mcpServers: this.getMcpServers(undefined) }, 30_000));
    const sessionId = typeof result.sessionId === 'string' ? result.sessionId : '';
    if (!sessionId) throw new Error('ACP session/new did not return a sessionId.');
    const { models, currentModelId } = extractModels(result);
    const { modes, currentModeId } = extractModes(result);
    const configOptions = extractConfigOptions(result.configOptions);

    const permissionPolicy: AcpPermissionPolicy = input.permissionPolicy
      ? normalizePolicy(input.permissionPolicy)
      : input.modeId === 'accept-edits'
        ? 'accept-edits'
        : this.defaultPermissionPolicy();
    const planMode = input.planMode === true || input.modeId === 'plan';

    const now = new Date().toISOString();
    const fallbackTitle = input.prompt?.trim()
      ? input.prompt.trim().split('\n')[0]!.slice(0, 60)
      : input.attachments?.length ? input.attachments[0]!.name.slice(0, 60) : `New ${this.harnessLabel} chat`;
    const early = this.earlyUpdates.get(sessionId);
    if (early) this.earlyUpdates.delete(sessionId);
    const initialTitle = input.title?.trim() || early?.title || fallbackTitle;
    const catalog = this.store.getCatalog(this.harnessId);
    const cachedCommands = early?.commands?.length
      ? (early.commands.length <= 1 && (catalog?.commands?.length ?? 0) > 1 ? catalog!.commands! : early.commands)
      : (catalog?.commands ?? []);
    const hydratedModels = models.length ? models : (catalog?.models ?? []);
    const hydratedCurrentModelId = currentModelId ?? catalog?.defaultModelId ?? null;
    const hydratedConfigOptions = mergeAcpConfigOptions(catalog?.configOptions ?? [], configOptions);

    const record: SessionRecord = {
      sessionId,
      cwd,
      process: acpProcess,
      title: initialTitle,
      updatedAt: now,
      running: false,
      activePromptGen: 0,
      cancelling: false,
      queuedPrompts: [],
      queuePaused: false,
      permissionPolicy,
      planMode,
      models: hydratedModels,
      currentModelId: hydratedCurrentModelId,
      modes: modes.length ? modes : (catalog?.modes ?? []),
      currentModeId: currentModeId ?? catalog?.defaultModeId ?? null,
      configOptions: hydratedConfigOptions,
      commands: cachedCommands,
      usage: early?.usage ?? null,
      events: [],
      eventSeq: 0,
      pendingElicitation: null,
      pendingPermissions: new Map(),
      lastActivityAt: Date.now(),
      workerLoaded: true,
    };
    this.sessions.set(sessionId, record);
    this.sessionProcesses.set(sessionId, acpProcess);
    this.processEmptySince.delete(cwd);

    const desiredMode = input.modeId && !input.permissionPolicy && input.planMode === undefined
      ? input.modeId
      : effectiveAcpMode(permissionPolicy, planMode);
    const initialCurrentModelId = record.currentModelId;
    const initialThoughtLevel = record.configOptions.find(option => option.id === 'thought_level' || option.category === 'thought_level')?.currentValue;
    const initialModeId = record.currentModeId;
    const persistSession = () => {
      this.updateCatalog({
        models,
        defaultModelId: record.currentModelId,
        modes,
        defaultModeId: record.currentModeId,
        configOptions: record.configOptions,
      });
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
    };
    const applySessionOptions = () => this.applySessionOptions(record, input, {
      modelId: initialCurrentModelId,
      thoughtLevel: initialThoughtLevel,
      modeId: initialModeId,
    });
    const initialText = input.prompt?.trim() ?? '';
    const initialAttachments = sanitizeAttachments(input.attachments);
    const hasInitialPrompt = !!initialText || !!input.attachments?.length;
    if (hasInitialPrompt) {
      if (input.modelId && (!record.configOptions.some(option => option.id === 'model')
        || record.configOptions.find(option => option.id === 'model')?.options.some(option => option.value === input.modelId))) {
        record.currentModelId = input.modelId;
        record.configOptions = record.configOptions.map(option => option.id === 'model'
          ? { ...option, currentValue: input.modelId! } : option);
      }
      if (input.thoughtLevel) {
        const thoughtOpt = record.configOptions.find(option => option.id === 'thought_level');
        if (thoughtOpt?.options.some(option => option.value === input.thoughtLevel)) {
          record.configOptions = record.configOptions.map(option => option.id === 'thought_level'
            ? { ...option, currentValue: input.thoughtLevel! } : option);
        }
      }
      if (desiredMode && desiredMode !== initialModeId && (!record.modes.length || record.modes.some(mode => mode.id === desiredMode))) {
        record.currentModeId = desiredMode;
        const modeOpt = record.configOptions.find(option => option.id === 'mode');
        if (modeOpt) modeOpt.currentValue = desiredMode;
      }

      const eventAttachments = initialAttachments.map(att => ({
        kind: att.kind,
        name: att.name,
        mimeType: att.mimeType,
        ...(att.kind === 'image' ? { dataUrl: `data:${att.mimeType};base64,${att.data}` } : {}),
      }));
      const promptBlocks: Array<Record<string, unknown>> = [];
      for (const att of initialAttachments) {
        if (att.kind === 'image') {
          promptBlocks.push({ type: 'image', data: att.data, mimeType: att.mimeType });
        } else {
          promptBlocks.push({
            type: 'resource',
            resource: {
              uri: `file:///${encodeURIComponent(att.name)}`,
              mimeType: att.mimeType || 'text/plain',
              text: att.data,
            },
          });
        }
      }
      if (initialText) promptBlocks.push({ type: 'text', text: initialText });
      const myGen = ++record.activePromptGen;
      record.running = true;
      record.cancelling = false;
      record.queuePaused = false;
      record.updatedAt = new Date().toISOString();
      this.pushEvent(record, {
        kind: 'user_message',
        id: `acp-user-${++this.seq}`,
        text: initialText,
        ...(eventAttachments.length ? { attachments: eventAttachments } : {}),
        timestampMs: Date.now(),
      });
      persistSession();
      this.broadcastMeta(record);
      void (async () => {
        try {
          if (!initialText && initialAttachments.length === 0) {
            throw new Error('Prompt text or attachments cannot be empty.');
          }
          await applySessionOptions();
          persistSession();
          this.dispatchPromptRpc(record, promptBlocks, myGen, false);
        } catch (error) {
          this.finishPromptError(record, error);
        }
      })();
      return this.snapshotOf(record);
    }

    await applySessionOptions();
    persistSession();
    return this.snapshotOf(record);
  }

  async forkSession(sessionId: string, input: ForkAcpSessionInput = {}): Promise<AcpSessionInfo> {
    const live = this.sessions.get(sessionId);
    if (live && !live.workerLoaded) await this.ensureWritableSession(sessionId);
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    const cwd = this.normalizeCwd(input.cwd || live?.cwd || meta?.cwd || remote?.cwd || this.defaultCwd);
    const acpProcess = live?.process ?? this.processForCwd(cwd);
    const init = await this.ensureReady(acpProcess);
    const capabilities = asRecord(init.agentCapabilities);
    const sessionCapabilitiesRaw = capabilities.sessionCapabilities ?? capabilities.session_capabilities;
    if (sessionCapabilitiesRaw && typeof sessionCapabilitiesRaw === 'object' && !Array.isArray(sessionCapabilitiesRaw)) {
      const sessionCapabilities = asRecord(sessionCapabilitiesRaw);
      if (sessionCapabilities.fork === undefined || sessionCapabilities.fork === null || sessionCapabilities.fork === false) {
        throw new Error(`This ACP harness (${this.harnessLabel}) does not support session/fork.`);
      }
    }
    const forkMeta = input.sidechat === true ? this.buildSidechatSessionMeta(acpProcess) : undefined;
    const result = asRecord(await acpProcess.request('session/fork', {
      sessionId,
      cwd,
      mcpServers: this.getMcpServers(undefined),
      ...(forkMeta ? { _meta: forkMeta } : {}),
    }, 30_000));
    const forkedId = typeof result.sessionId === 'string' ? result.sessionId.trim() : '';
    if (!forkedId) throw new Error('ACP session/fork did not return a sessionId.');
    this.sessionProcesses.set(forkedId, acpProcess);

    const { models, currentModelId } = extractModels(result);
    const { modes, currentModeId } = extractModes(result);
    const configOptions = extractConfigOptions(result.configOptions);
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
    if (input.modelId !== undefined || input.thoughtLevel !== undefined
      || input.permissionPolicy !== undefined || input.planMode !== undefined) {
      const forked = await this.ensureSessionLoaded(forkedId, cwd);
      await this.applySessionOptions(forked, input);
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
    options: LoadAcpSessionOptions = {},
  ): Promise<SessionRecord> {
    const inFlight = this.inFlightLoads.get(sessionId);
    if (inFlight) return inFlight;
    const existing = this.sessions.get(sessionId);
    if (existing && !existing.replaying) {
      if (existing.running) return existing;
      // Sending `session/load` to an already-loaded active session triggers
      // `ForceStopCascadeTree(..., kill_background_tasks=true)` in `agy acp`.
      if (existing.workerLoaded && (this.pendingQuestionOf(existing) || this.isExternallyRunning(sessionId))) return existing;
      const remote = this.remoteCache.get(sessionId);
      const needsReload = options.refresh === true
        || !existing.workerLoaded
        || existing.stale === true
        || isNewerTimestamp(remote?.updatedAt, existing.updatedAt);
      if (!needsReload) return existing;
    }

    const loadPromise = (async (): Promise<SessionRecord> => {
      const meta = this.store.get(sessionId);
      const remote = this.remoteCache.get(sessionId);
      const targetCwd = this.normalizeCwd(existing?.cwd || meta?.cwd || remote?.cwd || cwd || this.defaultCwd);
      const mappedProcess = this.sessionProcesses.get(sessionId);
      const acpProcess = (existing?.process?.isRunning ? existing.process : undefined)
        ?? (mappedProcess?.isRunning ? mappedProcess : this.processForCwd(targetCwd));
      await this.ensureReady(acpProcess);
      const savedPolicy: AcpPermissionPolicy = existing?.permissionPolicy
        ?? meta?.permissionPolicy
        ?? this.defaultPermissionPolicy();
      const catalog = this.store.getCatalog(this.harnessId);
      const isReload = Boolean(existing);
      const record: SessionRecord = existing ?? {
        sessionId,
        cwd: targetCwd,
        process: acpProcess,
        title: meta?.customTitle || meta?.title || remote?.title || sessionId.slice(0, 12),
        updatedAt: latestIsoTimestamp(meta?.updatedAt, remote?.updatedAt) || new Date().toISOString(),
        running: false,
        activePromptGen: 0,
        cancelling: false,
        queuedPrompts: [],
        queuePaused: false,
        permissionPolicy: savedPolicy,
        planMode: false,
        models: catalog?.models ?? [],
        currentModelId: catalog?.defaultModelId ?? null,
        modes: catalog?.modes ?? [],
        currentModeId: catalog?.defaultModeId ?? null,
        configOptions: catalog?.configOptions ? mergeAcpConfigOptions(catalog.configOptions, []) : [],
        commands: catalog?.commands ?? [],
        usage: null,
        events: [],
        eventSeq: 0,
        pendingElicitation: null,
        pendingPermissions: new Map(),
        lastActivityAt: Date.now(),
        workerLoaded: false,
      };
      if (!isReload) {
        this.sessions.set(sessionId, record);
        this.sessionProcesses.set(sessionId, acpProcess);
      }
      record.replayBuffer = [];
      record.replaying = true;
      try {
        record.process = acpProcess;
        this.sessionProcesses.set(sessionId, acpProcess);
        this.processEmptySince.delete(targetCwd);
        const sidechatMeta = meta?.sidechat === true || remote?.sidechat === true
          ? this.buildSidechatSessionMeta(acpProcess)
          : undefined;
        const result = asRecord(await acpProcess.request('session/load', {
          sessionId,
          cwd: targetCwd,
          mcpServers: this.getMcpServers(sessionId),
          ...(sidechatMeta ? { _meta: sidechatMeta } : {}),
        }, 30_000));
        const replayedEvents = record.replayBuffer ?? [];
        record.replayBuffer = undefined;
        record.replaying = false;
        record.stale = false;
        record.workerLoaded = true;
        this.touch(record);
        let finalEvents = replayedEvents;
        if (this.hostAdapter.enrichReplayedEvents) {
          try {
            finalEvents = await this.hostAdapter.enrichReplayedEvents(sessionId, replayedEvents, this.hostContext(acpProcess));
          } catch {
            finalEvents = replayedEvents;
          }
        }
        if (record.usage === null && this.hostAdapter.readReplayedUsage) {
          try {
            record.usage = await this.hostAdapter.readReplayedUsage(sessionId, this.hostContext(acpProcess));
          } catch {
            // Replay usage is a best-effort projection; a broken local
            // transcript must never block session/load.
          }
        }
        const { models, currentModelId } = extractModels(result);
        const { modes, currentModeId } = extractModes(result);
        const configOptions = extractConfigOptions(result.configOptions);
        if (models.length) record.models = models;
        if (currentModelId) record.currentModelId = currentModelId;
        if (modes.length) record.modes = modes;
        if (currentModeId) {
          record.currentModeId = currentModeId;
          record.planMode = currentModeId === 'plan';
          if (!meta?.permissionPolicy && currentModeId === 'accept-edits') {
            record.permissionPolicy = 'accept-edits';
          }
        }
        if (configOptions.length) {
          record.configOptions = mergeAcpConfigOptions(record.configOptions, configOptions);
        }
        const latestRemote = this.remoteCache.get(sessionId);
        const latestMeta = this.store.get(sessionId);
        const freshUpdatedAt = latestIsoTimestamp(latestRemote?.updatedAt, latestMeta?.updatedAt, record.updatedAt);
        if (freshUpdatedAt) record.updatedAt = freshUpdatedAt;
        if (!latestMeta?.customTitle && latestRemote?.title && record.title !== latestRemote.title) {
          record.title = latestRemote.title;
        }
        this.updateCatalog({
          models,
          ...(this.store.getCatalog(this.harnessId)?.defaultModelId ? {} : { defaultModelId: currentModelId }),
          modes,
          defaultModeId: currentModeId,
          configOptions,
        });
        this.store.upsert(sessionId, {
          harnessId: this.harnessId,
          cwd: targetCwd,
          ...(!latestMeta?.customTitle && record.title ? { title: record.title } : {}),
          updatedAt: record.updatedAt,
        });
        if (!record.running) {
          retainReplayAnchors(record.events, finalEvents);
          record.events = finalEvents;
          record.eventSeq = Math.max(record.eventSeq, finalEvents.length);
          record.turnCache = undefined;
        }
        return record;
      } catch (error) {
        record.replayBuffer = undefined;
        record.replaying = false;
        if (!isReload) {
          this.sessions.delete(sessionId);
          this.sessionProcesses.delete(sessionId);
        }
        throw error;
      }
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

  async loadSession(sessionId: string, cwd?: string, options?: LoadAcpSessionOptions): Promise<AcpSessionStateSnapshot> {
    const record = await this.ensureSessionLoaded(sessionId, cwd, options);
    return this.snapshotOf(record);
  }

  async loadSessionView(sessionId: string, cwd?: string, options?: LoadAcpSessionOptions): Promise<AcpSessionViewSnapshot> {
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
    return this.sessions.get(sessionId)?.running ?? false;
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
    const effectiveUpdatedAt = latestIsoTimestamp(live?.updatedAt, meta?.updatedAt, remote?.updatedAt)
      ?? new Date().toISOString();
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
    const sessionProcess = live?.process;
    if (sessionProcess?.isRunning) {
      await sessionProcess.request('session/close', { sessionId }, 5_000).catch(() => {});
    }
    if (this.deleteExternalSession) {
      await this.deleteExternalSession(sessionId);
    } else {
      await this.hostAdapter.deleteExternalSession?.(sessionId, this.hostContext(sessionProcess ?? this.process));
    }
    this.sessions.delete(sessionId);
    this.sessionProcesses.delete(sessionId);
    this.remoteCache.delete(sessionId);
    this.earlyUpdates.delete(sessionId);
    this.store.remove(sessionId);
    this.lineageStore?.unlink({ engine: 'acp', hostId: 'local', id: sessionId });
    await this.lineageStore?.flush();
    this.emitChange({ kind: 'sidebar', sessionId });
    return { deleted: true, sessionId };
  }

  private pendingQuestionOf(record: SessionRecord) {
    return record.pendingElicitation?.parsed.request ?? extractPendingAcpQuestion(record.events, { harnessId: this.harnessId });
  }

  private broadcastQuestion(record: SessionRecord) {
    this.broadcastMeta(record);
    this.emitChange({ kind: 'sidebar', sessionId: record.sessionId });
  }

  private beginPrompt(record: SessionRecord) {
    const { sessionId, running: wasRunning } = record;
    const myGen = ++record.activePromptGen;
    record.running = true;
    record.cancelling = false;
    if (!wasRunning) record.queuePaused = false;
    record.updatedAt = new Date().toISOString();
    this.store.upsert(sessionId, {
      cwd: record.cwd,
      title: record.title,
      updatedAt: record.updatedAt,
      lastReadAt: record.updatedAt,
      manualUnread: false,
      archived: false,
    });
    return myGen;
  }

  private pushAnswerEvent(record: SessionRecord, toolCallId: string, answerText: string) {
    const questionEvent: AcpToolCallUpdateEvent = {
      kind: 'tool_call_update', toolCallId, status: 'in_progress', rawOutput: answerText, timestampMs: Date.now(),
    };
    this.pushEvent(record, questionEvent);
    return { questionEvent, eventSeq: record.eventSeq };
  }

  private dispatchAnswer(record: SessionRecord, toolCallId: string, answerText: string, promptBlocks: Array<Record<string, unknown>>) {
    const myGen = this.beginPrompt(record);
    const update = this.pushAnswerEvent(record, toolCallId, answerText);
    this.broadcastQuestion(record);
    this.dispatchPromptRpc(record, promptBlocks, myGen, false);
    return { accepted: true, delivery: 'answered', toolCallId, answerText, ...update } as const;
  }

  async answerQuestion(sessionId: string, toolCallId: string, answers: Readonly<Record<string, readonly string[] | { answers: readonly string[] }>>) {
    const record = this.sessions.get(sessionId);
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
      if (!Array.isArray(values) || values.some(item => typeof item !== 'string')) throw new Error('Invalid question answers.');
      normalized[id] = values;
    }
    const answerText = dialect.formatQuestionAnswers?.(pending, normalized)
      ?? formatAcpElicitationAnswerSummary(pending, normalized);
    if (elicit) {
      // The original prompt is still running; resume its RPC instead of starting a turn.
      const content = encodeAcpElicitationContent(elicit.parsed, normalized);
      record.pendingElicitation = null;
      this.processForSession(record).respond(elicit.rpcId, { action: 'accept', content });
      const update = elicit.parsed.hasToolCall ? this.pushAnswerEvent(record, toolCallId, answerText) : {};
      this.broadcastQuestion(record);
      return { accepted: true, delivery: 'answered', toolCallId, answerText, ...update } as const;
    }
    return this.dispatchAnswer(record, toolCallId, answerText, [{ type: 'text', text: answerText }]);
  }

  sendPrompt(sessionId: string, text: string, rawAttachments?: AcpPromptAttachment[],
    options?: { mode?: AcpFollowUpMode }): Promise<PromptDelivery<Extra>>;
  async sendPrompt(
    sessionId: string,
    text: string,
    rawAttachments?: AcpPromptAttachment[],
    options: { mode?: AcpFollowUpMode } = {},
  ): Promise<PromptDelivery> {
    let record = this.sessions.get(sessionId);
    if (!record) {
      if (!this.isKnownSession(sessionId)) throw new Error('ACP session not found.');
      record = await this.ensureSessionLoaded(sessionId);
    }
    const trimmed = text.trim();
    const attachments = sanitizeAttachments(rawAttachments);
    if (!trimmed && attachments.length === 0) throw new Error('Prompt text or attachments cannot be empty.');

    if (options.mode === 'queue' && (record.running || this.pendingQuestionOf(record))) {
      const queued: AcpQueuedPrompt = {
        id: `acp-q-${++this.seq}`,
        text: trimmed,
        ...(attachments.length ? { attachments } : {}),
        createdAtMs: Date.now(),
      };
      record.queuedPrompts.push(queued);
      this.broadcastMeta(record);
      return { accepted: true, delivery: 'queued', queueId: queued.id };
    }

    record = await this.ensureWritableSession(sessionId);
    await this.ensureReady(this.processForSession(record));
    const elicit = record.pendingElicitation;
    if (options.mode !== 'queue' && elicit) {
      const { toolCallId, questions } = elicit.parsed.request;
      if (questions.length === 1 && !attachments.length && questions[0]!.allowCustom !== false) {
        return this.answerQuestion(sessionId, toolCallId, { [questions[0]!.id]: [trimmed] });
      }
      record.pendingElicitation = null;
      this.processForSession(record).respond(elicit.rpcId, { action: 'decline' });
      this.broadcastMeta(record);
    }
    const wasRunning = record.running;
    const meta = this.store.get(sessionId);
    if (record.events.length === 0 && !meta?.customTitle) {
      record.title = trimmed ? trimmed.split('\n')[0]!.slice(0, 60) : attachments[0]!.name.slice(0, 60);
    }
    const promptBlocks: Array<Record<string, unknown>> = [];
    for (const att of attachments) {
      if (att.kind === 'image') {
        promptBlocks.push({ type: 'image', data: att.data, mimeType: att.mimeType });
      } else {
        promptBlocks.push({
          type: 'resource',
          resource: {
            uri: `file:///${encodeURIComponent(att.name)}`,
            mimeType: att.mimeType || 'text/plain',
            text: att.data,
          },
        });
      }
    }
    if (trimmed) promptBlocks.push({ type: 'text', text: trimmed });

    const pending = !elicit && !record.running && options.mode !== 'queue' ? this.pendingQuestionOf(record) : null;
    if (pending) {
      const answerText = trimmed || attachments.map(attachment => attachment.name).join(', ');
      return this.dispatchAnswer(record, pending.toolCallId, answerText, promptBlocks);
    }
    const myGen = this.beginPrompt(record);
    const eventAttachments = attachments.map(att => ({
      kind: att.kind,
      name: att.name,
      mimeType: att.mimeType,
      ...(att.kind === 'image' ? { dataUrl: `data:${att.mimeType};base64,${att.data}` } : {}),
    }));

    const userEvent: AcpUserMessageEvent = {
      kind: 'user_message',
      id: `acp-user-${++this.seq}`,
      text: trimmed,
      ...(eventAttachments.length ? { attachments: eventAttachments } : {}),
      timestampMs: Date.now(),
    };
    this.pushEvent(record, userEvent);
    const eventSeq = record.eventSeq;
    this.broadcastMeta(record);
    this.emitChange({ kind: 'sidebar', sessionId });

    // Run turn asynchronously so the HTTP POST returns immediately while SSE streams updates.
    // Sending a second `session/prompt` while one is active steers the session natively;
    // the superseded RPC resolves immediately and is ignored via `activePromptGen`.
    this.dispatchPromptRpc(record, promptBlocks, myGen, false);

    return { accepted: true, delivery: wasRunning ? 'steered' : 'sent', userEvent, eventSeq };
  }

  private finishPromptError(record: SessionRecord, error: unknown) {
    const rawMessage = error instanceof Error ? error.message : String(error);
    const message = this.hostAdapter.formatPromptError?.(rawMessage) ?? rawMessage;
    record.running = false;
    record.cancelling = false;
    record.pendingElicitation = null;
    record.pendingPermissions.clear();
    if (record.queuedPrompts.length > 0) record.queuePaused = true;
    record.updatedAt = new Date().toISOString();
    this.store.upsert(record.sessionId, { updatedAt: record.updatedAt });
    this.pushEvent(record, {
      kind: 'error',
      id: `acp-err-${++this.seq}`,
      message,
      timestampMs: Date.now(),
    });
    this.broadcastMeta(record);
    this.emitChange({ kind: 'turn_error', sessionId: record.sessionId, title: record.title, message });
    this.emitChange({ kind: 'sidebar', sessionId: record.sessionId });
  }

  private dispatchPromptRpc(
    record: SessionRecord,
    promptBlocks: Array<Record<string, unknown>>,
    myGen: number,
    retried: boolean,
  ) {
    const sessionId = record.sessionId;
    void this.processForSession(record).request('session/prompt', {
      sessionId,
      prompt: promptBlocks,
    }, this.promptTimeoutMs).then(res => {
      if (record.activePromptGen !== myGen) return;
      const obj = asRecord(res);
      const stopReason = typeof obj.stopReason === 'string' ? obj.stopReason : 'end_turn';
      const interrupted = record.cancelling || stopReason === 'cancelled' || stopReason === 'interrupted';
      record.running = false;
      record.cancelling = false;
      record.pendingElicitation = null;
      record.pendingPermissions.clear();
      record.updatedAt = new Date().toISOString();
      this.store.upsert(sessionId, { updatedAt: record.updatedAt });
      this.pushEvent(record, {
        kind: 'turn_complete',
        stopReason,
        ...(record.planMode ? { planMode: true } : {}),
        timestampMs: Date.now(),
      });
      if (interrupted && record.queuedPrompts.length > 0) {
        record.queuePaused = true;
      }
      this.broadcastMeta(record);
      this.emitChange({ kind: 'turn_complete', sessionId, title: record.title, stopReason });
      this.emitChange({ kind: 'sidebar', sessionId });

      if (!interrupted && !record.queuePaused && record.queuedPrompts.length > 0 && !this.pendingQuestionOf(record)) {
        const next = record.queuedPrompts.shift()!;
        this.broadcastMeta(record);
        void this.sendPrompt(sessionId, next.text, next.attachments, { mode: 'steer' }).catch(err => {
          const msg = err instanceof Error ? err.message : String(err);
          record.queuePaused = true;
          this.pushEvent(record, { kind: 'error', id: `acp-err-${++this.seq}`, message: msg, timestampMs: Date.now() });
          this.broadcastMeta(record);
        });
      }
    }).catch(error => {
      if (record.activePromptGen !== myGen) return;
      const rawMessage = error instanceof Error ? error.message : String(error);
      const transient = this.hostAdapter.isTransientModelResolutionError?.(rawMessage) === true;
      if (!retried && !record.cancelling && transient) {
        setTimeout(() => {
          if (record.activePromptGen !== myGen || record.cancelling) return;
          this.dispatchPromptRpc(record, promptBlocks, myGen, true);
        }, 900);
        return;
      }
      this.finishPromptError(record, rawMessage);
    });
  }

  async cancelTurn(sessionId: string) {
    const existing = this.sessions.get(sessionId);
    if (!existing) throw new Error('ACP session not found.');
    if (!existing.running && !existing.workerLoaded) {
      existing.queuePaused = true;
      this.broadcastMeta(existing);
      return { cancelled: true };
    }
    const record = await this.ensureWritableSession(sessionId);
    record.cancelling = true;
    if (record.queuedPrompts.length > 0) {
      record.queuePaused = true;
      this.broadcastMeta(record);
    }
    const acpProcess = this.processForSession(record);
    await this.ensureReady(acpProcess);
    if (record.pendingElicitation) {
      const { rpcId } = record.pendingElicitation;
      record.pendingElicitation = null;
      acpProcess.respond(rpcId, { action: 'cancel' });
      this.broadcastQuestion(record);
    }
    acpProcess.notify('session/cancel', { sessionId });
    return { cancelled: true };
  }

  deleteQueuedPrompt(sessionId: string, itemId: string): { deleted: boolean; item?: AcpQueuedPrompt } {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const index = record.queuedPrompts.findIndex(item => item.id === itemId);
    if (index < 0) return { deleted: false };
    const [item] = record.queuedPrompts.splice(index, 1);
    if (record.queuedPrompts.length === 0) record.queuePaused = false;
    this.broadcastMeta(record);
    return { deleted: true, item };
  }

  reorderQueuedPrompts(sessionId: string, ids: readonly string[]): { queuedPrompts: AcpQueuedPrompt[] } {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const byId = new Map(record.queuedPrompts.map(item => [item.id, item]));
    const reordered: AcpQueuedPrompt[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
      const entry = byId.get(id);
      if (entry && !seen.has(id)) {
        reordered.push(entry);
        seen.add(id);
      }
    }
    for (const entry of record.queuedPrompts) {
      if (!seen.has(entry.id)) reordered.push(entry);
    }
    record.queuedPrompts = reordered;
    this.broadcastMeta(record);
    return { queuedPrompts: [...record.queuedPrompts] };
  }

  async sendQueuedPrompt(sessionId: string, itemId: string): Promise<{ accepted: true; delivery: 'sent' | 'steered' | 'queued' | 'answered' }> {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const index = record.queuedPrompts.findIndex(item => item.id === itemId);
    if (index < 0) throw new Error('Queued prompt not found.');
    const [item] = record.queuedPrompts.splice(index, 1);
    record.queuePaused = false;
    this.broadcastMeta(record);
    return this.sendPrompt(sessionId, item!.text, item!.attachments, { mode: 'steer' });
  }

  async setModel(sessionId: string, modelId: string) {
    const record = await this.ensureWritableSession(sessionId);
    const acpProcess = this.processForSession(record);
    await this.ensureReady(acpProcess);
    await acpProcess.request('session/set_model', { sessionId, modelId }, 15_000);
    record.currentModelId = modelId;
    this.updateCatalog({ models: record.models, defaultModelId: modelId, modes: record.modes, defaultModeId: record.currentModeId });
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setMode(sessionId: string, modeId: string) {
    const record = await this.ensureWritableSession(sessionId);
    const acpProcess = this.processForSession(record);
    await this.ensureReady(acpProcess);
    await acpProcess.request('session/set_mode', { sessionId, modeId }, 15_000);
    record.currentModeId = modeId;
    record.planMode = modeId === 'plan';
    const modeOpt = record.configOptions.find(o => o.id === 'mode');
    if (modeOpt) modeOpt.currentValue = modeId;
    this.updateCatalog({ models: record.models, defaultModelId: record.currentModelId, modes: record.modes, defaultModeId: modeId, configOptions: record.configOptions });
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setConfigOption(sessionId: string, configId: string, value: string) {
    const record = await this.ensureWritableSession(sessionId);
    const acpProcess = this.processForSession(record);
    await this.ensureReady(acpProcess);
    const res = asRecord(await acpProcess.request('session/set_config_option', { sessionId, configId, value }, 15_000));
    const nextConfigs = extractConfigOptions(res.configOptions);
    if (nextConfigs.length) {
      record.configOptions = mergeAcpConfigOptions(record.configOptions, nextConfigs);
    } else {
      const target = record.configOptions.find(o => o.id === configId);
      if (target) target.currentValue = value;
    }
    if (configId === 'mode') {
      record.currentModeId = value;
      record.planMode = value === 'plan';
    }
    this.updateCatalog({ configOptions: record.configOptions });
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setPermissionPolicy(sessionId: string, policy: AcpPermissionPolicy) {
    const record = await this.ensureWritableSession(sessionId);
    const normalized = normalizePolicy(policy);
    record.permissionPolicy = normalized;
    this.store.upsert(sessionId, { permissionPolicy: normalized });
    if (!record.planMode) {
      const targetMode = effectiveAcpMode(normalized, false);
      if (targetMode !== record.currentModeId && (!record.modes.length || record.modes.some(m => m.id === targetMode))) {
        const acpProcess = this.processForSession(record);
        await this.ensureReady(acpProcess);
        await acpProcess.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
        record.currentModeId = targetMode;
        const modeOpt = record.configOptions.find(o => o.id === 'mode');
        if (modeOpt) modeOpt.currentValue = targetMode;
      }
    }
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setPlanMode(sessionId: string, enabled: boolean) {
    const record = await this.ensureWritableSession(sessionId);
    record.planMode = enabled;
    const targetMode = effectiveAcpMode(record.permissionPolicy, enabled);
    if (targetMode !== record.currentModeId && (!record.modes.length || record.modes.some(m => m.id === targetMode))) {
      const acpProcess = this.processForSession(record);
      await this.ensureReady(acpProcess);
      await acpProcess.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
      record.currentModeId = targetMode;
      const modeOpt = record.configOptions.find(o => o.id === 'mode');
      if (modeOpt) modeOpt.currentValue = targetMode;
    }
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  respondPermission(sessionId: string, requestId: string, optionId: string | null) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const pending = record.pendingPermissions.get(requestId);
    if (!pending) throw new Error('Pending permission request not found.');
    record.pendingPermissions.delete(requestId);

    const chosen = optionId ? pending.event.options.find(o => o.optionId === optionId) : undefined;
    if (chosen) {
      this.processForSession(record).respond(pending.rpcId, { outcome: { outcome: 'selected', optionId: chosen.optionId } });
    } else {
      this.processForSession(record).respond(pending.rpcId, { outcome: { outcome: 'cancelled' } });
    }
    const resolved: AcpPermissionRequestEvent = {
      ...pending.event,
      resolvedOptionId: chosen?.optionId ?? 'cancelled',
      resolvedLabel: chosen?.name ?? 'Cancelled',
      timestampMs: Date.now(),
    };
    this.pushEvent(record, resolved);
    this.emitChange({ kind: 'sidebar', sessionId });
    return { resolved: true };
  }

  subscribe(
    sessionId: string,
    listener: (payload: AcpStreamPayload) => void,
    options: { skipInitialSnapshot?: boolean } = {},
  ): () => void {
    let set = this.listeners.get(sessionId);
    if (!set) {
      set = new Set();
      this.listeners.set(sessionId, set);
    }
    set.add(listener);
    const subscribedRecord = this.sessions.get(sessionId);
    if (subscribedRecord) this.touch(subscribedRecord);
    if (!options.skipInitialSnapshot) {
      const record = this.sessions.get(sessionId);
      if (record && !record.replaying) {
        listener({ type: 'snapshot', session: this.snapshotOf(record), eventSeq: record.eventSeq });
      }
    }
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) this.listeners.delete(sessionId);
      const currentRecord = this.sessions.get(sessionId);
      if (currentRecord) this.touch(currentRecord);
    };
  }

  private handleNotification(msg: JsonRpcNotification) {
    if (msg.method !== 'session/update') return;
    const params = asRecord(msg.params);
    const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
    const update = asRecord(params.update);
    const kind = update.sessionUpdate;
    const record = this.sessions.get(sessionId);
    if (!record) {
      // Notifications sent immediately after `session/new` can arrive in the
      // same stdout chunk before the `createSession` microtask registers `record`.
      if (sessionId && kind === 'available_commands_update') {
        const commands = extractCommands(update.availableCommands);
        if (commands.length) this.updateCatalog({ commands });
        const pending = this.earlyUpdates.get(sessionId) ?? {};
        pending.commands = commands;
        this.earlyUpdates.set(sessionId, pending);
      } else if (sessionId && kind === 'usage_update') {
        const used = typeof update.used === 'number' && Number.isFinite(update.used) ? update.used : null;
        const size = typeof update.size === 'number' && Number.isFinite(update.size) ? update.size : null;
        if (used !== null && size !== null && size > 0) {
          const pending = this.earlyUpdates.get(sessionId) ?? {};
          pending.usage = { used, size };
          this.earlyUpdates.set(sessionId, pending);
        }
      } else if (sessionId && kind === 'session_info_update') {
        const title = typeof update.title === 'string' && update.title.trim() ? update.title.trim() : undefined;
        const updatedAt = typeof update.updatedAt === 'string' && update.updatedAt.trim() ? update.updatedAt.trim() : undefined;
        if (title || updatedAt) {
          const pending = this.earlyUpdates.get(sessionId) ?? {};
          if (title) pending.title = title;
          if (updatedAt) pending.updatedAt = updatedAt;
          this.earlyUpdates.set(sessionId, pending);
        }
      }
      return;
    }
    this.touch(record);
    if (kind === 'session_info_update') {
      const meta = this.store.get(sessionId);
      const nextTitle = typeof update.title === 'string' && update.title.trim() ? update.title.trim() : undefined;
      const nextUpdatedAt = typeof update.updatedAt === 'string' && update.updatedAt.trim() ? update.updatedAt.trim() : undefined;
      let changed = false;
      if (nextTitle && !meta?.customTitle && record.title !== nextTitle) {
        record.title = nextTitle;
        changed = true;
      }
      if (nextUpdatedAt && isNewerTimestamp(nextUpdatedAt, record.updatedAt)) {
        record.updatedAt = nextUpdatedAt;
        changed = true;
      }
      if (changed) {
        this.store.upsert(sessionId, {
          harnessId: this.harnessId,
          ...(nextTitle && !meta?.customTitle ? { title: nextTitle } : {}),
          ...(nextUpdatedAt && isNewerTimestamp(nextUpdatedAt, meta?.updatedAt) ? { updatedAt: nextUpdatedAt } : {}),
        });
        if (!record.replaying) {
          this.broadcastMeta(record);
          this.emitChange({ kind: 'sidebar', sessionId });
        }
      }
      return;
    }
    if (kind === 'current_mode_update' && typeof update.currentModeId === 'string') {
      record.currentModeId = update.currentModeId;
      record.planMode = update.currentModeId === 'plan';
      const modeOpt = record.configOptions.find(o => o.id === 'mode');
      if (modeOpt) modeOpt.currentValue = update.currentModeId;
      if (!record.replaying) this.broadcastMeta(record);
      return;
    }
    if (kind === 'config_option_update') {
      const nextConfigs = extractConfigOptions(update.configOptions);
      if (nextConfigs.length) {
        record.configOptions = mergeAcpConfigOptions(record.configOptions, nextConfigs);
        const modeOpt = record.configOptions.find(option => option.id === 'mode' || option.category === 'mode');
        const modeValue = modeOpt?.currentValue.trim();
        if (modeValue) {
          record.currentModeId = modeValue;
          record.planMode = modeValue === 'plan';
        }
        const modelOpt = record.configOptions.find(option => option.id === 'model' || option.category === 'model');
        const modelValue = modelOpt?.currentValue.trim();
        if (modelValue) record.currentModelId = modelValue;
        this.updateCatalog({
          defaultModelId: record.currentModelId,
          defaultModeId: record.currentModeId,
          configOptions: record.configOptions,
        });
        if (!record.replaying) this.broadcastMeta(record);
      }
      return;
    }
    if (kind === 'available_commands_update') {
      const commands = extractCommands(update.availableCommands);
      if (commands.length > 1 || record.commands.length <= 1) {
        record.commands = commands;
      }
      if (commands.length) this.updateCatalog({ commands });
      if (!record.replaying) this.broadcastMeta(record);
      return;
    }
    if (kind === 'usage_update') {
      const used = typeof update.used === 'number' && Number.isFinite(update.used) ? update.used : null;
      const size = typeof update.size === 'number' && Number.isFinite(update.size) ? update.size : null;
      if (used !== null && size !== null && size > 0) {
        record.usage = { used, size };
        if (!record.replaying) this.broadcastMeta(record);
      }
      return;
    }
    const event = parseAcpSessionUpdate(
      update,
      record.replaying ? undefined : Date.now(),
      record.replaying ? { replayed: true } : undefined,
    );
    if (event) {
      if (!record.replaying) record.updatedAt = new Date().toISOString();
      this.pushEvent(record, event);
      const parsed = record.pendingElicitation?.parsed;
      if (event.kind === 'tool_call_update' && parsed?.hasToolCall && parsed.request.toolCallId === event.toolCallId
        && (event.status === 'completed' || event.status === 'failed' || event.status === 'error')) {
        record.pendingElicitation = null;
        if (!record.replaying) this.broadcastQuestion(record);
      }
    }
  }

  private handleServerRequest(req: JsonRpcRequest, acpProcess: AcpProcess) {
    if (req.method === 'elicitation/create') {
      const params = asRecord(req.params);
      const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
      const record = this.sessions.get(sessionId);
      if (!record) return acpProcess.respond(req.id, { action: 'cancel' });
      const parsed = parseAcpElicitationForm(req.params, `elicit-${++this.seq}`);
      if (!parsed) return acpProcess.respondError(req.id, -32601, 'Unsupported elicitation request.');
      if (record.pendingElicitation) {
        this.processForSession(record).respond(record.pendingElicitation.rpcId, { action: 'cancel' });
      }
      record.pendingElicitation = { rpcId: req.id, parsed };
      this.touch(record);
      this.broadcastQuestion(record);
      return;
    }
    if (req.method === 'session/request_permission') {
      const params = asRecord(req.params);
      const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
      const record = this.sessions.get(sessionId);
      if (!record) {
        acpProcess.respond(req.id, { outcome: { outcome: 'cancelled' } });
        return;
      }
      const toolCall = asRecord(params.toolCall);
      const rawOptions = Array.isArray(params.options) ? params.options : [];
      const options: AcpPermissionOption[] = rawOptions.flatMap(entry => {
        const o = asRecord(entry);
        if (typeof o.optionId !== 'string') return [];
        return [{
          optionId: o.optionId,
          name: typeof o.name === 'string' && o.name ? o.name : o.optionId,
          kind: typeof o.kind === 'string' ? o.kind : undefined,
        }];
      });
      const requestId = `perm-${++this.seq}`;
      const toolTitle = typeof toolCall.title === 'string' && toolCall.title ? toolCall.title : 'Permission requested';

      // Fast-path: in Full access (Turbo) mode, auto-approve synchronously on the local pipe
      // using allow_once so global ~/.gemini permission settings are never mutated and
      // consecutive tool calls incur sub-millisecond overhead with zero disk/sidebar churn.
      if (record.permissionPolicy === 'full-access' && !record.planMode) {
        const chosen = options.find(o => o.kind === 'allow_once')
          ?? options.find(o => o.kind?.startsWith('allow'))
          ?? options.find(o => /allow/i.test(o.optionId))
          ?? options[0];
        if (chosen) {
          acpProcess.respond(req.id, { outcome: { outcome: 'selected', optionId: chosen.optionId } });
          this.pushEvent(record, {
            kind: 'permission_request',
            requestId,
            toolCallId: typeof toolCall.toolCallId === 'string' ? toolCall.toolCallId : undefined,
            title: toolTitle,
            toolKind: typeof toolCall.kind === 'string' ? toolCall.kind : undefined,
            rawInput: toolCall.rawInput,
            options,
            resolvedOptionId: chosen.optionId,
            resolvedLabel: chosen.name,
            autoApproved: true,
            timestampMs: Date.now(),
          });
          return;
        }
      }

      const event: AcpPermissionRequestEvent = {
        kind: 'permission_request',
        requestId,
        toolCallId: typeof toolCall.toolCallId === 'string' ? toolCall.toolCallId : undefined,
        title: toolTitle,
        toolKind: typeof toolCall.kind === 'string' ? toolCall.kind : undefined,
        rawInput: toolCall.rawInput,
        options,
        resolvedOptionId: null,
        resolvedLabel: null,
        timestampMs: Date.now(),
      };
      record.pendingPermissions.set(requestId, { rpcId: req.id, event });
      this.pushEvent(record, event);
      this.emitChange({ kind: 'permission_request', sessionId, title: record.title, requestId, toolTitle });
      this.emitChange({ kind: 'sidebar', sessionId });
      return;
    }
    acpProcess.respondError(req.id, -32601, `Unsupported client method: ${req.method}`);
  }

  private pushEvent(record: SessionRecord, event: AcpTranscriptEvent) {
    this.touch(record);
    // Buffer replayed events atomically while `session/load` is in flight so
    // reload failures never wipe existing events and SSE clients are not flooded.
    if (record.replaying && record.replayBuffer) {
      record.replayBuffer.push(event);
      return;
    }
    record.events.push(event);
    if (record.replaying) return;
    record.eventSeq += 1;
    const set = this.listeners.get(record.sessionId);
    if (!set) return;
    const payload: AcpStreamPayload = { type: 'event', sessionId: record.sessionId, seq: record.eventSeq, event };
    for (const fn of set) fn(payload);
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
      const unchanged = !!prevSlice
        && prevSlice.startIndex === slice.startIndex
        && prevSlice.endIndex === slice.endIndex
        && !(prev?.running && slice.id === prevLastId)
        && !demotedFromLast
        && !lastSliceRunningFlipped;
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
      pendingPermissions: [...record.pendingPermissions.values()].map(p => p.event),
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
    const liveEvents = hasLiveTail
      ? record.events.slice(cache.slices.at(-1)!.startIndex)
      : [];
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
    clearInterval(this.evictionTimer);
    this.listeners.clear();
    this.changeListeners.clear();
    for (const session of this.sessions.values()) {
      session.activePromptGen++;
      session.running = false;
      session.cancelling = false;
      session.pendingElicitation = null;
      session.pendingPermissions.clear();
    }
    await Promise.all([...this.processPool.values()].map(acpProcess => acpProcess.close()));
    this.processPool.clear();
    this.sessionProcesses.clear();
    await this.store.flush();
  }
}

export function createAcpService<Id extends string = string>(options: AcpServiceOptions & { harnessId?: Id } = {}) {
  return new AcpService<AcpQuestionDelivery<Id>>(options);
}
