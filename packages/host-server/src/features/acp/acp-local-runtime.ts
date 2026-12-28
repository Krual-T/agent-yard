import type {
  AcpCommandInfo,
  AcpConfigOption,
  AcpContextUsage,
  AcpModeOption,
  AcpModelOption,
  AcpPermissionPolicy,
  AcpQueuedPrompt,
  AcpPromptAttachment,
  AcpFollowUpMode,
} from '@agent-yard/agent-core';
import { resolve as resolvePath } from 'node:path';
import { AcpProcess, type AcpProcessOptions, type JsonRpcNotification, type JsonRpcRequest } from './acp-process.ts';
import type {
  AcpPermissionOption,
  AcpPermissionRequestEvent,
  AcpUserMessageEvent,
  AcpToolCallUpdateEvent,
  AcpHarnessConfig,
} from '@agent-yard/agent-core';
import type { AcpCatalogCache } from './acp-store.ts';
import type { AcpServiceOptions, CreateAcpSessionInput, PromptDelivery, AcpChangeEvent } from './acp-service.ts';
import { loadAcpHarnessConfigs } from './acp-harness-config.ts';
import { ACP_DAEMON_PROTOCOL_VERSION } from './acp-runtime-types.ts';
import type {
  AcpRuntime,
  AcpRuntimeRawEvent,
  AcpRuntimeSessionSnapshot,
  AcpRuntimeSessionMeta,
  AcpRuntimeSessionSummary,
  AcpRuntimeChangeEvent,
  AcpRuntimeStreamPayload,
  AcpRuntimeElicitationRecord,
  AcpDaemonInfo,
  RuntimeCreateSessionInput,
  RuntimeForkSessionInput,
  RuntimeLoadSessionInput,
  RuntimeSendPromptInput,
  ChangeListener,
  StreamListener,
  SubscriptionOptions,
  Hello,
} from './acp-runtime-types.ts';
const DEFAULT_ACP_HARNESS_ID = 'antigravity';
function permissionRecord(e: AcpPermissionRequestEvent) {
  const { kind, ...rest } = e;
  return {
    ...rest,
    resolvedOptionId: e.resolvedOptionId ?? null,
    resolvedLabel: e.resolvedLabel ?? null,
    timestampMs: e.timestampMs ?? Date.now(),
  };
}
interface PendingPermission {
  rpcId: number | string;
  event: AcpPermissionRequestEvent;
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
  replayBuffer?: AcpRuntimeRawEvent[];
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
  events: AcpRuntimeRawEvent[];
  eventSeq: number;
  pendingElicitation: ({ rpcId: number | string } & AcpRuntimeElicitationRecord) | null;
  pendingPermissions: Map<string, PendingPermission>;

  lastActivityAt: number;
  workerLoaded: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function parseTimestampMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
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
  const models: AcpModelOption[] = list.flatMap((entry) => {
    const item = asRecord(entry);
    if (typeof item.modelId !== 'string') return [];
    return [
      {
        modelId: item.modelId,
        name: typeof item.name === 'string' && item.name ? item.name : item.modelId,
        description: typeof item.description === 'string' ? item.description : null,
      },
    ];
  });
  const currentModelId = typeof modelsObj.currentModelId === 'string' ? modelsObj.currentModelId : null;
  return { models, currentModelId };
}

function extractModes(raw: Record<string, unknown>): { modes: AcpModeOption[]; currentModeId: string | null } {
  const modesObj = asRecord(raw.modes);
  const list = Array.isArray(modesObj.availableModes) ? modesObj.availableModes : [];
  const modes: AcpModeOption[] = list.flatMap((entry) => {
    const item = asRecord(entry);
    if (typeof item.id !== 'string') return [];
    return [
      {
        id: item.id,
        name: typeof item.name === 'string' && item.name ? item.name : item.id,
        description: typeof item.description === 'string' ? item.description : null,
      },
    ];
  });
  const currentModeId = typeof modesObj.currentModeId === 'string' ? modesObj.currentModeId : null;
  return { modes, currentModeId };
}

function extractConfigOptions(rawList: unknown): AcpConfigOption[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.flatMap((entry) => {
    const item = asRecord(entry);
    if (typeof item.id !== 'string' || typeof item.currentValue !== 'string') return [];
    const rawOpts = Array.isArray(item.options) ? item.options : [];
    const options = rawOpts.flatMap((opt) => {
      const o = asRecord(opt);
      if (typeof o.value !== 'string') return [];
      return [
        {
          value: o.value,
          name: typeof o.name === 'string' && o.name ? o.name : o.value,
          description: typeof o.description === 'string' ? o.description : null,
        },
      ];
    });
    return [
      {
        id: item.id,
        name: typeof item.name === 'string' && item.name ? item.name : item.id,
        category: typeof item.category === 'string' ? item.category : null,
        type: typeof item.type === 'string' ? item.type : 'select',
        currentValue: item.currentValue,
        options,
      },
    ];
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
  if (!incoming.length) return previous.map((o) => ({ ...o, options: [...o.options] }));
  if (!previous.length) return incoming.map((o) => ({ ...o, options: [...o.options] }));
  const hasIncomingModel = incoming.some((o) => o.id === 'model' || o.category === 'model');
  const incomingById = new Map(incoming.map((o) => [o.id, o]));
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
  return rawList.flatMap((entry) => {
    const item = asRecord(entry);
    if (typeof item.name !== 'string' || !item.name.trim()) return [];
    return [
      {
        name: item.name.trim(),
        description: typeof item.description === 'string' ? item.description : null,
      },
    ];
  });
}

function sanitizeAttachments(raw: unknown): AcpPromptAttachment[] {
  if (!Array.isArray(raw)) return [];
  const out: AcpPromptAttachment[] = [];
  for (const entry of raw) {
    const item = asRecord(entry);
    const kind = item.kind === 'image' || item.kind === 'text' ? item.kind : null;
    if (!kind || typeof item.name !== 'string' || typeof item.mimeType !== 'string' || typeof item.data !== 'string')
      continue;
    out.push({ kind, name: item.name.slice(0, 200), mimeType: item.mimeType.slice(0, 100), data: item.data });
  }
  return out.slice(0, 12);
}

type Change = Omit<AcpRuntimeChangeEvent, 'changeSeq' | 'timestampMs'> &
  (
    | { kind: 'session_meta'; summary: AcpRuntimeSessionSummary }
    | { kind: 'session_removed' }
    | { kind: 'elicitation_request'; requestId: string; title: string }
    | Exclude<AcpChangeEvent, { kind: 'sidebar' }>
  );
class Harness {
  catalog?: AcpCatalogCache;
  private readonly notify: (event: Change) => void;
  private readonly observers = new Map<string, Set<StreamListener>>();
  external: ReadonlySet<string> = new Set();
  private readonly transient?: (message: string) => boolean;
  readonly pinned = new Set<string>();
  readonly contexts = new Map<string, RuntimeLoadSessionInput>();
  readonly harnessId: string;
  readonly harnessLabel: string;
  readonly process: AcpProcess;
  readonly defaultCwd: string;
  readonly processPool = new Map<string, AcpProcess>();
  private readonly authenticatedProcesses = new WeakSet<AcpProcess>();
  private readonly processOptions: AcpProcessOptions;
  readonly sessionProcesses = new Map<string, AcpProcess>();
  readonly sessions = new Map<string, SessionRecord>();
  private readonly inFlightLoads = new Map<string, Promise<SessionRecord>>();
  private readonly earlyUpdates = new Map<
    string,
    { commands?: AcpCommandInfo[]; usage?: AcpContextUsage; title?: string; updatedAt?: string }
  >();
  private readonly idleSessionLimit: number;
  private readonly idleSessionTtlMs: number;
  private readonly idleProcessTtlMs: number;
  private readonly promptTimeoutMs: number | null;
  private readonly processEmptySince = new Map<string, number>();
  private readonly evictionTimer: ReturnType<typeof setInterval>;
  private seq = 0;

  constructor(options: AcpServiceOptions, notify: (event: Change) => void) {
    this.notify = notify;
    this.transient = options.hostAdapter?.isTransientModelResolutionError;
    this.harnessId = options.harnessId?.trim() || DEFAULT_ACP_HARNESS_ID;
    this.harnessLabel = options.harnessLabel?.trim() || this.harnessId;
    this.defaultCwd = this.normalizeCwd(options.defaultCwd || process.cwd());
    this.idleSessionLimit = Math.max(0, options.idleSessionLimit ?? 10);
    this.idleSessionTtlMs = Math.max(0, options.idleSessionTtlMs ?? 3 * 60 * 60 * 1000);
    this.idleProcessTtlMs = Math.max(0, options.idleProcessTtlMs ?? 15 * 60 * 1000);
    this.promptTimeoutMs = options.promptTimeoutMs ?? null;
    this.processOptions = { bin: options.bin, args: options.args, env: options.env };
    this.process = this.createProcess(this.defaultCwd);
    this.evictionTimer = setInterval(
      () => {
        void this.evictIdle();
      },
      Math.max(1, options.evictionIntervalMs ?? 60_000),
    );
    this.evictionTimer.unref?.();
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
    }
    if (input.planMode !== undefined) record.planMode = input.planMode === true;

    const initialModelId = baseline.modelId !== undefined ? baseline.modelId : record.currentModelId;
    const initialThoughtLevel =
      baseline.thoughtLevel !== undefined
        ? baseline.thoughtLevel
        : record.configOptions.find((option) => option.id === 'thought_level' || option.category === 'thought_level')
            ?.currentValue;
    const initialModeId = baseline.modeId !== undefined ? baseline.modeId : record.currentModeId;
    const requestedModel = typeof input.modelId === 'string' && input.modelId.trim() ? input.modelId.trim() : undefined;
    const modelOpt = record.configOptions.find((option) => option.id === 'model' || option.category === 'model');

    if (requestedModel && requestedModel !== initialModelId) {
      if (modelOpt?.options.some((option) => option.value === requestedModel)) {
        const res = asRecord(
          await acpProcess.request(
            'session/set_config_option',
            {
              sessionId: record.sessionId,
              configId: modelOpt.id,
              value: requestedModel,
            },
            15_000,
          ),
        );
        const nextConfigs = extractConfigOptions(res.configOptions);
        record.configOptions = nextConfigs.length
          ? mergeAcpConfigOptions(record.configOptions, nextConfigs)
          : record.configOptions.map((option) =>
              option.id === modelOpt.id ? { ...option, currentValue: requestedModel } : option,
            );
      } else {
        await acpProcess.request('session/set_model', { sessionId: record.sessionId, modelId: requestedModel }, 15_000);
      }
      record.currentModelId = requestedModel;
    }

    const requestedThoughtLevel =
      typeof input.thoughtLevel === 'string' && input.thoughtLevel.trim() ? input.thoughtLevel.trim() : undefined;
    const thoughtOpt = record.configOptions.find(
      (option) => option.id === 'thought_level' || option.category === 'thought_level',
    );
    if (
      requestedThoughtLevel &&
      thoughtOpt?.options.some((option) => option.value === requestedThoughtLevel) &&
      requestedThoughtLevel !== initialThoughtLevel
    ) {
      const res = asRecord(
        await acpProcess.request(
          'session/set_config_option',
          {
            sessionId: record.sessionId,
            configId: thoughtOpt.id,
            value: requestedThoughtLevel,
          },
          15_000,
        ),
      );
      const nextConfigs = extractConfigOptions(res.configOptions);
      record.configOptions = nextConfigs.length
        ? mergeAcpConfigOptions(record.configOptions, nextConfigs)
        : record.configOptions.map((option) =>
            option.id === thoughtOpt.id ? { ...option, currentValue: requestedThoughtLevel } : option,
          );
    }

    const desiredMode =
      input.modeId && input.permissionPolicy === undefined && input.planMode === undefined
        ? input.modeId
        : effectiveAcpMode(record.permissionPolicy, record.planMode);
    if (
      desiredMode &&
      desiredMode !== initialModeId &&
      (!record.modes.length || record.modes.some((mode) => mode.id === desiredMode))
    ) {
      await acpProcess.request('session/set_mode', { sessionId: record.sessionId, modeId: desiredMode }, 15_000);
      record.currentModeId = desiredMode;
      const modeOpt = record.configOptions.find((option) => option.id === 'mode');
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
    childProcess.on('notification', (msg) => this.handleNotification(msg));
    childProcess.on('serverRequest', (req) => this.handleServerRequest(req, childProcess));
    childProcess.on('exit', () => {
      this.authenticatedProcesses.delete(childProcess);
      for (const session of this.sessions.values()) {
        if (session.process !== childProcess) continue;
        session.workerLoaded = false;
        this.sessionProcesses.delete(session.sessionId);
        if (this.active(session) || this.pendingQuestionOf(session)) {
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

  private async ensureWritableSession(id: string) {
    const loading = this.inFlightLoads.get(id);
    if (loading) return loading;
    const record = this.sessions.get(id);
    if (!record) throw new Error('ACP session not found.');
    this.touch(record);
    if (!record.workerLoaded || !record.process.isRunning) return this.ensureSessionLoaded(id, this.contexts.get(id));
    return record;
  }
  async evictIdle() {
    const now = Date.now();
    const candidates = [...this.sessions.values()].filter(
      (record) =>
        record.workerLoaded &&
        !record.running &&
        record.queuedPrompts.length === 0 &&
        !this.pendingQuestionOf(record) &&
        record.pendingPermissions.size === 0 &&
        !this.external.has(record.sessionId) &&
        !this.pinned.has(record.sessionId),
    );
    const victims = new Set<string>();
    for (const record of candidates) {
      if (now - record.lastActivityAt >= this.idleSessionTtlMs) victims.add(record.sessionId);
    }
    const remaining = candidates
      .filter((record) => !victims.has(record.sessionId))
      .sort((a, b) => a.lastActivityAt - b.lastActivityAt);
    for (const record of remaining.slice(0, Math.max(0, remaining.length - this.idleSessionLimit))) {
      victims.add(record.sessionId);
    }
    for (const sessionId of victims) {
      const record = this.sessions.get(sessionId);
      if (!record || !record.workerLoaded) continue;
      const closing = record.process.request('session/close', { sessionId }, 5_000).catch(() => {});
      record.workerLoaded = false;
      this.sessionProcesses.delete(sessionId);
      this.broadcastMeta(record);
      this.touch(record);
      await closing;
    }

    for (const [cwd, acpProcess] of this.processPool) {
      if (cwd === this.normalizeCwd(this.defaultCwd)) continue;
      const hasLiveSession = [...this.sessions.values()].some(
        (record) =>
          record.process === acpProcess &&
          (record.workerLoaded ||
            record.running ||
            record.queuedPrompts.length > 0 ||
            record.pendingPermissions.size > 0 ||
            this.pendingQuestionOf(record)),
      );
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

  private updateCatalog(patch: {
    models?: AcpModelOption[];
    defaultModelId?: string | null;
    modes?: AcpModeOption[];
    defaultModeId?: string | null;
    configOptions?: AcpConfigOption[];
    commands?: AcpCommandInfo[];
  }) {
    const prev = this.catalog;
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
    this.catalog = {
      models,
      modes,
      defaultModelId: nextDefaultModelId,
      defaultModeId: nextDefaultModeId,
      ...(configOptions ? { configOptions } : {}),
      ...(commands ? { commands } : {}),
    };
  }

  private async ensureReady(acpProcess: AcpProcess = this.process) {
    const init = await acpProcess.ensureStarted();
    if (!this.authenticatedProcesses.has(acpProcess)) {
      const methods = Array.isArray(init.authMethods) ? init.authMethods : [];
      const oauth = methods.find((m) => m.id === 'oauth-personal');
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
    const bin = this.process.bin;
    try {
      const init = await this.ensureReady();
      return {
        available: true,
        running: this.process.isRunning,
        bin,
        agentInfo: init.agentInfo ?? null,
        capabilities: init.agentCapabilities ?? null,
      };
    } catch (e) {
      return { available: false, running: false, bin, agentInfo: null, capabilities: null, error: String(e) };
    }
  }
  async list(cwd?: string) {
    const targetCwd = cwd ? this.normalizeCwd(cwd) : this.defaultCwd;
    const acpProcess = this.processForCwd(targetCwd);
    const processes = cwd ? [acpProcess] : [...this.processPool.values()];
    await Promise.all(processes.map((processForCwd) => this.ensureReady(processForCwd)));
    const params: Record<string, unknown> = {};
    if (cwd) params.cwd = targetCwd;
    const rawResults = await Promise.all(processes.map((proc) => proc.request('session/list', params, 10000)));
    return rawResults.flatMap((raw) => {
      const rows = asRecord(raw).sessions;
      return Array.isArray(rows)
        ? rows.flatMap((row) => {
            const { sessionId, cwd, title, updatedAt } = asRecord(row);
            return typeof sessionId === 'string'
              ? [
                  {
                    sessionId,
                    cwd: typeof cwd === 'string' ? cwd : undefined,
                    title: typeof title === 'string' ? title : null,
                    updatedAt: typeof updatedAt === 'string' ? updatedAt : null,
                  },
                ]
              : [];
          })
        : [];
    });
  }
  async createSession(input: RuntimeCreateSessionInput) {
    this.catalog ??= input.catalog ?? undefined;
    const cwd = this.normalizeCwd(input.cwd || this.defaultCwd);
    const acpProcess = this.processForCwd(cwd);
    await this.ensureReady(acpProcess);
    const result = asRecord(
      await acpProcess.request(
        'session/new',
        { cwd, mcpServers: input.mcpServers ?? [], ...(input.sessionMeta ? { _meta: input.sessionMeta } : {}) },
        30_000,
      ),
    );
    const sessionId = typeof result.sessionId === 'string' ? result.sessionId : '';
    if (!sessionId) throw new Error('ACP session/new did not return a sessionId.');
    const { models, currentModelId } = extractModels(result);
    const { modes, currentModeId } = extractModes(result);
    const configOptions = extractConfigOptions(result.configOptions);

    const permissionPolicy: AcpPermissionPolicy = input.permissionPolicy
      ? normalizePolicy(input.permissionPolicy)
      : input.modeId === 'accept-edits'
        ? 'accept-edits'
        : (input.defaultPermissionPolicy ?? 'ask');
    const planMode = input.planMode === true || input.modeId === 'plan';

    const now = new Date().toISOString();
    const fallbackTitle = input.prompt?.trim()
      ? input.prompt.trim().split('\n')[0]!.slice(0, 60)
      : input.attachments?.length
        ? input.attachments[0]!.name.slice(0, 60)
        : `New ${this.harnessLabel} chat`;
    const early = this.earlyUpdates.get(sessionId);
    if (early) this.earlyUpdates.delete(sessionId);
    const initialTitle = input.title?.trim() || early?.title || fallbackTitle;
    const catalog = this.catalog;
    const cachedCommands = early?.commands?.length
      ? early.commands.length <= 1 && (catalog?.commands?.length ?? 0) > 1
        ? catalog!.commands!
        : early.commands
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
    this.contexts.set(sessionId, { cwd, mcpServers: input.mcpServers, sessionMeta: input.sessionMeta });
    this.sessionProcesses.set(sessionId, acpProcess);
    this.processEmptySince.delete(cwd);

    const desiredMode =
      input.modeId && !input.permissionPolicy && input.planMode === undefined
        ? input.modeId
        : effectiveAcpMode(permissionPolicy, planMode);
    const initialCurrentModelId = record.currentModelId;
    const initialThoughtLevel = record.configOptions.find(
      (option) => option.id === 'thought_level' || option.category === 'thought_level',
    )?.currentValue;
    const initialModeId = record.currentModeId;
    const persistSession = () => {
      this.updateCatalog({
        models,
        defaultModelId: record.currentModelId,
        modes,
        defaultModeId: record.currentModeId,
        configOptions: record.configOptions,
      });
      this.emitChange({ kind: 'sidebar', sessionId });
    };
    const applySessionOptions = () =>
      this.applySessionOptions(record, input, {
        modelId: initialCurrentModelId,
        thoughtLevel: initialThoughtLevel,
        modeId: initialModeId,
      });
    const initialText = input.prompt?.trim() ?? '';
    const initialAttachments = sanitizeAttachments(input.attachments);
    const hasInitialPrompt = !!initialText || !!input.attachments?.length;
    if (hasInitialPrompt) {
      if (
        input.modelId &&
        (!record.configOptions.some((option) => option.id === 'model') ||
          record.configOptions
            .find((option) => option.id === 'model')
            ?.options.some((option) => option.value === input.modelId))
      ) {
        record.currentModelId = input.modelId;
        record.configOptions = record.configOptions.map((option) =>
          option.id === 'model' ? { ...option, currentValue: input.modelId! } : option,
        );
      }
      if (input.thoughtLevel) {
        const thoughtOpt = record.configOptions.find((option) => option.id === 'thought_level');
        if (thoughtOpt?.options.some((option) => option.value === input.thoughtLevel)) {
          record.configOptions = record.configOptions.map((option) =>
            option.id === 'thought_level' ? { ...option, currentValue: input.thoughtLevel! } : option,
          );
        }
      }
      if (
        desiredMode &&
        desiredMode !== initialModeId &&
        (!record.modes.length || record.modes.some((mode) => mode.id === desiredMode))
      ) {
        record.currentModeId = desiredMode;
        const modeOpt = record.configOptions.find((option) => option.id === 'mode');
        if (modeOpt) modeOpt.currentValue = desiredMode;
      }

      const eventAttachments = initialAttachments.map((att) => ({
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
          if (record.activePromptGen !== myGen) return;
          persistSession();
          this.dispatchPromptRpc(record, promptBlocks, myGen, false);
        } catch (error) {
          if (record.activePromptGen === myGen) this.finishPromptError(record, error);
        }
      })();
      return this.snapshotOf(record);
    }

    await applySessionOptions();
    persistSession();
    return this.snapshotOf(record);
  }

  async forkSession(sessionId: string, input: RuntimeForkSessionInput) {
    const live = this.sessions.get(sessionId);
    if (live && !live.workerLoaded) await this.ensureWritableSession(sessionId);
    const cwd = this.normalizeCwd(input.cwd || live?.cwd || this.defaultCwd);
    const acpProcess = live?.process ?? this.processForCwd(cwd);
    const init = await this.ensureReady(acpProcess);
    const capabilities = asRecord(init.agentCapabilities);
    const sessionCapabilitiesRaw = capabilities.sessionCapabilities ?? capabilities.session_capabilities;
    if (
      sessionCapabilitiesRaw &&
      typeof sessionCapabilitiesRaw === 'object' &&
      !Array.isArray(sessionCapabilitiesRaw)
    ) {
      const sessionCapabilities = asRecord(sessionCapabilitiesRaw);
      if (
        sessionCapabilities.fork === undefined ||
        sessionCapabilities.fork === null ||
        sessionCapabilities.fork === false
      ) {
        throw new Error(`This ACP harness (${this.harnessLabel}) does not support session/fork.`);
      }
    }
    const result = asRecord(
      await acpProcess.request(
        'session/fork',
        {
          sessionId,
          cwd,
          mcpServers: input.mcpServers ?? [],
          ...(input.sessionMeta ? { _meta: input.sessionMeta } : {}),
        },
        30_000,
      ),
    );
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
    return { sessionId: forkedId, cwd, models, currentModelId, modes, currentModeId, configOptions };
  }
  async loadSession(id: string, input: RuntimeLoadSessionInput) {
    const record = await this.ensureSessionLoaded(id, input);
    if (input.apply && !this.active(record)) await this.applySessionOptions(record, input.apply);
    return this.snapshotOf(record);
  }
  active(record: SessionRecord) {
    return record.running || record.pendingPermissions.size > 0 || !!record.pendingElicitation;
  }
  private async ensureSessionLoaded(sessionId: string, options: RuntimeLoadSessionInput = {}): Promise<SessionRecord> {
    this.catalog ??= options.catalog ?? undefined;
    this.contexts.set(sessionId, {
      cwd: options.cwd,
      mcpServers: options.mcpServers,
      sessionMeta: options.sessionMeta,
    });
    const inFlight = this.inFlightLoads.get(sessionId);
    if (inFlight) return inFlight;
    const existing = this.sessions.get(sessionId);
    if (
      existing &&
      (this.active(existing) || (existing.workerLoaded && (!options.refresh || this.pendingQuestionOf(existing))))
    )
      return existing;
    const loadPromise = (async (): Promise<SessionRecord> => {
      const meta = options;
      const targetCwd = this.normalizeCwd(existing?.cwd || options.cwd || this.defaultCwd);
      const mappedProcess = this.sessionProcesses.get(sessionId);
      const acpProcess =
        (existing?.process?.isRunning ? existing.process : undefined) ??
        (mappedProcess?.isRunning ? mappedProcess : this.processForCwd(targetCwd));
      await this.ensureReady(acpProcess);
      const savedPolicy: AcpPermissionPolicy =
        existing?.permissionPolicy ?? meta?.permissionPolicy ?? options.defaultPermissionPolicy ?? 'ask';
      const catalog = this.catalog;
      const isReload = Boolean(existing);
      const record: SessionRecord = existing ?? {
        sessionId,
        cwd: targetCwd,
        process: acpProcess,
        title: meta.title || sessionId.slice(0, 12),
        updatedAt: latestIsoTimestamp(meta.updatedAt) || new Date().toISOString(),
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
      if (this.active(record)) return record;
      record.replayBuffer = [];
      record.replaying = true;
      try {
        record.process = acpProcess;
        this.sessionProcesses.set(sessionId, acpProcess);
        this.processEmptySince.delete(targetCwd);
        const sidechatMeta = options.sessionMeta;
        const result = asRecord(
          await acpProcess.request(
            'session/load',
            {
              sessionId,
              cwd: targetCwd,
              mcpServers: options.mcpServers ?? [],
              ...(sidechatMeta ? { _meta: sidechatMeta } : {}),
            },
            30_000,
          ),
        );
        const replayedEvents = record.replayBuffer ?? [];
        record.replayBuffer = undefined;
        record.replaying = false;
        record.stale = false;
        record.workerLoaded = true;
        this.touch(record);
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
        this.updateCatalog({
          models,
          ...(this.catalog?.defaultModelId ? {} : { defaultModelId: currentModelId }),
          modes,
          defaultModeId: currentModeId,
          configOptions,
        });
        record.events = replayedEvents;
        // A history replacement is a new snapshot, not a burst of live events.
        for (const event of record.events) event.seq = ++record.eventSeq;
        record.updatedAt = latestIsoTimestamp(record.updatedAt, options.updatedAt) ?? record.updatedAt;
        if (options.title) record.title = options.title;
        this.publish({ type: 'snapshot', harnessId: this.harnessId, session: this.snapshotOf(record) });
        this.changed(record);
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

  private pendingQuestionOf(record: SessionRecord) {
    if (record.pendingElicitation) return true;
    const finished = new Set<unknown>();
    for (let i = record.events.length - 1; i >= 0; i--) {
      const e = record.events[i]!;
      if (e.kind === 'user_message' || e.kind === 'tool_call_update_synthetic') break;
      if (e.kind !== 'session_update') continue;
      const u = e.update;
      if (u.sessionUpdate === 'user_message_chunk') break;
      if (['completed', 'failed', 'error'].includes(String(u.status))) finished.add(u.toolCallId);
      if (u.sessionUpdate === 'tool_call')
        return !finished.has(u.toolCallId) && /ask_question/i.test(String(u.name ?? u.toolName ?? u.title));
    }
    return false;
  }
  private broadcastQuestion(record: SessionRecord) {
    this.broadcastMeta(record);
  }

  private beginPrompt(record: SessionRecord) {
    const { sessionId, running: wasRunning } = record;
    const myGen = ++record.activePromptGen;
    record.running = true;
    record.cancelling = false;
    if (!wasRunning) record.queuePaused = false;
    record.updatedAt = new Date().toISOString();
    return myGen;
  }

  private pushAnswerEvent(record: SessionRecord, toolCallId: string, answerText: string) {
    const questionEvent: AcpToolCallUpdateEvent = {
      kind: 'tool_call_update',
      toolCallId,
      status: 'in_progress',
      rawOutput: answerText,
      timestampMs: Date.now(),
    };
    this.pushEvent(record, questionEvent);
    return { questionEvent, eventSeq: record.eventSeq };
  }

  private dispatchAnswer(
    record: SessionRecord,
    toolCallId: string,
    answerText: string,
    promptBlocks: Array<Record<string, unknown>>,
  ) {
    const myGen = this.beginPrompt(record);
    const update = this.pushAnswerEvent(record, toolCallId, answerText);
    this.broadcastQuestion(record);
    this.dispatchPromptRpc(record, promptBlocks, myGen, false);
    return { accepted: true, delivery: 'answered', toolCallId, answerText, ...update } as const;
  }

  async respondElicitation(
    sessionId: string,
    id: string,
    response: { action: 'accept' | 'decline' | 'cancel'; content?: Record<string, unknown> },
    answer?: { toolCallId: string; answerText: string },
  ) {
    const r = this.sessions.get(sessionId);
    if (!r) throw new Error('ACP session not found.');
    const pending = r.pendingElicitation;
    if (!pending || pending.requestId !== id) throw new Error('Pending elicitation not found.');
    r.pendingElicitation = null;
    r.process.respond(pending.rpcId, response);
    if (answer) this.pushAnswerEvent(r, answer.toolCallId, answer.answerText);
    this.broadcastQuestion(r);
    return { resolved: true as const, eventSeq: r.eventSeq };
  }
  async sendPrompt(
    sessionId: string,
    text: string,
    rawAttachments?: AcpPromptAttachment[],
    options: Partial<RuntimeSendPromptInput> = {},
  ): Promise<PromptDelivery> {
    let record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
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
      record.pendingElicitation = null;
      this.processForSession(record).respond(elicit.rpcId, { action: 'decline' });
      this.broadcastMeta(record);
    }
    const wasRunning = record.running;
    if (!record.events.length && !options.customTitle) {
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

    if (options.answerToolCallId)
      return this.dispatchAnswer(
        record,
        options.answerToolCallId,
        trimmed || attachments.map((a) => a.name).join(', '),
        promptBlocks,
      );
    const myGen = this.beginPrompt(record);
    const eventAttachments = attachments.map((att) => ({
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

    // Run turn asynchronously so the HTTP POST returns immediately while SSE streams updates.
    // Sending a second `session/prompt` while one is active steers the session natively;
    // the superseded RPC resolves immediately and is ignored via `activePromptGen`.
    this.dispatchPromptRpc(record, promptBlocks, myGen, false);

    return { accepted: true, delivery: wasRunning ? 'steered' : 'sent', userEvent, eventSeq };
  }

  private finishPromptError(record: SessionRecord, error: unknown) {
    const rawMessage = error instanceof Error ? error.message : String(error);
    const message = rawMessage;
    record.running = false;
    record.cancelling = false;
    record.pendingElicitation = null;
    record.pendingPermissions.clear();
    if (record.queuedPrompts.length > 0) record.queuePaused = true;
    record.updatedAt = new Date().toISOString();
    this.pushEvent(record, {
      kind: 'error',
      id: `acp-err-${++this.seq}`,
      message,
      timestampMs: Date.now(),
    });
    this.broadcastMeta(record);
    this.emitChange({ kind: 'turn_error', sessionId: record.sessionId, title: record.title, message });
  }

  private dispatchPromptRpc(
    record: SessionRecord,
    promptBlocks: Array<Record<string, unknown>>,
    myGen: number,
    retried: boolean,
  ) {
    const sessionId = record.sessionId;
    void this.processForSession(record)
      .request(
        'session/prompt',
        {
          sessionId,
          prompt: promptBlocks,
        },
        this.promptTimeoutMs,
      )
      .then((res) => {
        if (record.activePromptGen !== myGen) return;
        const obj = asRecord(res);
        const stopReason = typeof obj.stopReason === 'string' ? obj.stopReason : 'end_turn';
        const interrupted = record.cancelling || stopReason === 'cancelled' || stopReason === 'interrupted';
        record.running = false;
        record.cancelling = false;
        const unanswered = !!record.pendingElicitation || record.pendingPermissions.size > 0;
        record.pendingElicitation = null;
        record.pendingPermissions.clear();
        record.updatedAt = new Date().toISOString();
        this.pushEvent(record, {
          kind: 'turn_complete',
          stopReason,
          ...(record.planMode ? { planMode: true } : {}),
          timestampMs: Date.now(),
        });
        if ((interrupted || unanswered) && record.queuedPrompts.length > 0) {
          record.queuePaused = true;
        }
        this.broadcastMeta(record);
        this.emitChange({ kind: 'turn_complete', sessionId, title: record.title, stopReason });

        if (!interrupted && !record.queuePaused && record.queuedPrompts.length > 0 && !this.pendingQuestionOf(record)) {
          const next = record.queuedPrompts.shift()!;
          this.broadcastMeta(record);
          void this.sendPrompt(sessionId, next.text, next.attachments, { mode: 'steer' }).catch((err) => {
            const msg = err instanceof Error ? err.message : String(err);
            record.queuePaused = true;
            this.pushEvent(record, {
              kind: 'error',
              id: `acp-err-${++this.seq}`,
              message: msg,
              timestampMs: Date.now(),
            });
            this.broadcastMeta(record);
          });
        }
      })
      .catch((error) => {
        if (record.activePromptGen !== myGen) return;
        const rawMessage = error instanceof Error ? error.message : String(error);
        const transient = this.transient
          ? this.transient(rawMessage)
          : this.harnessId === DEFAULT_ACP_HARNESS_ID &&
            /unknown model key MODEL_PLACEHOLDER_\w+|failed to construct executor:\s*unknown model key/i.test(
              rawMessage,
            );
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
      return { cancelled: true as const };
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
    return { cancelled: true as const };
  }

  deleteQueuedPrompt(sessionId: string, itemId: string): { deleted: boolean; item?: AcpQueuedPrompt } {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const index = record.queuedPrompts.findIndex((item) => item.id === itemId);
    if (index < 0) return { deleted: false };
    const [item] = record.queuedPrompts.splice(index, 1);
    if (record.queuedPrompts.length === 0) record.queuePaused = false;
    this.broadcastMeta(record);
    return { deleted: true, item };
  }

  reorderQueuedPrompts(sessionId: string, ids: readonly string[]): { queuedPrompts: AcpQueuedPrompt[] } {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const byId = new Map(record.queuedPrompts.map((item) => [item.id, item]));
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

  async sendQueuedPrompt(
    sessionId: string,
    itemId: string,
  ): Promise<{ accepted: true; delivery: 'sent' | 'steered' | 'queued' | 'answered' }> {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const index = record.queuedPrompts.findIndex((item) => item.id === itemId);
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
    this.updateCatalog({
      models: record.models,
      defaultModelId: modelId,
      modes: record.modes,
      defaultModeId: record.currentModeId,
    });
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
    const modeOpt = record.configOptions.find((o) => o.id === 'mode');
    if (modeOpt) modeOpt.currentValue = modeId;
    this.updateCatalog({
      models: record.models,
      defaultModelId: record.currentModelId,
      modes: record.modes,
      defaultModeId: modeId,
      configOptions: record.configOptions,
    });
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
      const target = record.configOptions.find((o) => o.id === configId);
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
    if (!record.planMode) {
      const targetMode = effectiveAcpMode(normalized, false);
      if (
        targetMode !== record.currentModeId &&
        (!record.modes.length || record.modes.some((m) => m.id === targetMode))
      ) {
        const acpProcess = this.processForSession(record);
        await this.ensureReady(acpProcess);
        await acpProcess.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
        record.currentModeId = targetMode;
        const modeOpt = record.configOptions.find((o) => o.id === 'mode');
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
    if (
      targetMode !== record.currentModeId &&
      (!record.modes.length || record.modes.some((m) => m.id === targetMode))
    ) {
      const acpProcess = this.processForSession(record);
      await this.ensureReady(acpProcess);
      await acpProcess.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
      record.currentModeId = targetMode;
      const modeOpt = record.configOptions.find((o) => o.id === 'mode');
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

    const chosen = optionId ? pending.event.options.find((o) => o.optionId === optionId) : undefined;
    if (chosen) {
      this.processForSession(record).respond(pending.rpcId, {
        outcome: { outcome: 'selected', optionId: chosen.optionId },
      });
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
    return { resolved: true as const };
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
        const updatedAt =
          typeof update.updatedAt === 'string' && update.updatedAt.trim() ? update.updatedAt.trim() : undefined;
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
      const nextTitle = typeof update.title === 'string' && update.title.trim() ? update.title.trim() : undefined;
      const nextUpdatedAt =
        typeof update.updatedAt === 'string' && update.updatedAt.trim() ? update.updatedAt.trim() : undefined;
      let changed = false;
      if (nextTitle && record.title !== nextTitle) {
        record.title = nextTitle;
        changed = true;
      }
      if (nextUpdatedAt && isNewerTimestamp(nextUpdatedAt, record.updatedAt)) {
        record.updatedAt = nextUpdatedAt;
        changed = true;
      }
      if (changed) {
        if (!record.replaying) {
          this.broadcastMeta(record);
        }
      }
      return;
    }
    if (kind === 'current_mode_update' && typeof update.currentModeId === 'string') {
      record.currentModeId = update.currentModeId;
      record.planMode = update.currentModeId === 'plan';
      const modeOpt = record.configOptions.find((o) => o.id === 'mode');
      if (modeOpt) modeOpt.currentValue = update.currentModeId;
      if (!record.replaying) this.broadcastMeta(record);
      return;
    }
    if (kind === 'config_option_update') {
      const nextConfigs = extractConfigOptions(update.configOptions);
      if (nextConfigs.length) {
        record.configOptions = mergeAcpConfigOptions(record.configOptions, nextConfigs);
        const modeOpt = record.configOptions.find((option) => option.id === 'mode' || option.category === 'mode');
        const modeValue = modeOpt?.currentValue.trim();
        if (modeValue) {
          record.currentModeId = modeValue;
          record.planMode = modeValue === 'plan';
        }
        const modelOpt = record.configOptions.find((option) => option.id === 'model' || option.category === 'model');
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
    if (!record.replaying) record.updatedAt = new Date().toISOString();
    this.pushEvent(record, {
      kind: 'session_update',
      update,
      ...(record.replaying ? { replayed: true } : { timestampMs: Date.now() }),
    });
    if (
      kind === 'tool_call_update' &&
      record.pendingElicitation?.toolCallId &&
      record.pendingElicitation.toolCallId === update.toolCallId &&
      ['completed', 'failed', 'error'].includes(String(update.status))
    ) {
      record.pendingElicitation = null;
      this.broadcastQuestion(record);
    }
  }
  private handleServerRequest(req: JsonRpcRequest, acpProcess: AcpProcess) {
    if (req.method === 'elicitation/create') {
      const params = asRecord(req.params);
      const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
      const record = this.sessions.get(sessionId);
      if (!record) return acpProcess.respond(req.id, { action: 'cancel' });
      if (
        params.mode !== 'form' ||
        asRecord(params.requestedSchema).type !== 'object' ||
        !Object.keys(asRecord(asRecord(params.requestedSchema).properties)).length
      )
        return acpProcess.respondError(req.id, -32601, 'Unsupported elicitation request.');
      if (record.pendingElicitation) {
        this.processForSession(record).respond(record.pendingElicitation.rpcId, { action: 'cancel' });
      }
      const requestId = `elicit-${++this.seq}`;
      record.pendingElicitation = {
        rpcId: req.id,
        params,
        requestId,
        createdAtMs: Date.now(),
        toolCallId: typeof params.toolCallId === 'string' ? params.toolCallId : undefined,
      };
      this.notify({
        harnessId: this.harnessId,
        sessionId,
        kind: 'elicitation_request',
        requestId,
        title: record.title,
      });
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
      const options: AcpPermissionOption[] = rawOptions.flatMap((entry) => {
        const o = asRecord(entry);
        if (typeof o.optionId !== 'string') return [];
        return [
          {
            optionId: o.optionId,
            name: typeof o.name === 'string' && o.name ? o.name : o.optionId,
            kind: typeof o.kind === 'string' ? o.kind : undefined,
          },
        ];
      });
      const requestId = `perm-${++this.seq}`;
      const toolTitle = typeof toolCall.title === 'string' && toolCall.title ? toolCall.title : 'Permission requested';

      // Fast-path: in Full access (Turbo) mode, auto-approve synchronously on the local pipe
      // using allow_once so global ~/.gemini permission settings are never mutated and
      // consecutive tool calls incur sub-millisecond overhead with zero disk/sidebar churn.
      if (record.permissionPolicy === 'full-access' && !record.planMode) {
        const chosen =
          options.find((o) => o.kind === 'allow_once') ??
          options.find((o) => o.kind?.startsWith('allow')) ??
          options.find((o) => /allow/i.test(o.optionId)) ??
          options[0];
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

  private pushEvent(
    r: SessionRecord,
    input:
      | AcpPermissionRequestEvent
      | AcpToolCallUpdateEvent
      | AcpUserMessageEvent
      | { kind: 'session_update'; update: Record<string, unknown>; timestampMs?: number; replayed?: boolean }
      | { kind: 'error'; id: string; message: string; timestampMs: number }
      | { kind: 'turn_complete'; stopReason: string; timestampMs: number; planMode?: boolean },
  ) {
    this.touch(r);
    const seq = r.replaying ? 0 : ++r.eventSeq;
    const event: AcpRuntimeRawEvent =
      input.kind === 'permission_request'
        ? { seq, kind: input.kind, permission: permissionRecord(input), timestampMs: input.timestampMs! }
        : input.kind === 'tool_call_update'
          ? {
              seq,
              kind: 'tool_call_update_synthetic',
              status: 'in_progress',
              toolCallId: input.toolCallId,
              rawOutput: String(input.rawOutput),
              timestampMs: input.timestampMs!,
            }
          : { ...input, seq, timestampMs: input.timestampMs! };
    if (r.replayBuffer) {
      r.replayBuffer.push(event);
      return;
    }
    r.events.push(event);
    this.publish({ type: 'event', harnessId: this.harnessId, sessionId: r.sessionId, event });
  }
  meta(r: SessionRecord): AcpRuntimeSessionMeta {
    const {
      process,
      events,
      activePromptGen,
      replaying,
      replayBuffer,
      stale,
      lastActivityAt,
      pendingPermissions,
      pendingElicitation,
      ...rest
    } = r;
    const last = events.at(-1);
    const question = pendingElicitation && {
      requestId: pendingElicitation.requestId,
      params: pendingElicitation.params,
      toolCallId: pendingElicitation.toolCallId,
      createdAtMs: pendingElicitation.createdAtMs,
    };
    return {
      ...rest,
      harnessId: this.harnessId,
      queuedPrompts: [...r.queuedPrompts],
      pendingPermissions: [...pendingPermissions.values()].map((p) => permissionRecord(p.event)),
      pendingElicitation: question,
      lastError: last?.kind === 'error' ? last.message : undefined,
    };
  }
  snapshotOf(r: SessionRecord): AcpRuntimeSessionSnapshot {
    return { ...this.meta(r), rawEvents: [...r.events] };
  }
  summary(r: SessionRecord): AcpRuntimeSessionSummary {
    const { sessionId, title, cwd, updatedAt, running, eventSeq } = r;
    const last = r.events.at(-1);
    return {
      harnessId: this.harnessId,
      sessionId,
      title,
      cwd,
      updatedAt,
      running,
      eventSeq,
      awaitingApproval: r.pendingPermissions.size > 0 || this.pendingQuestionOf(r),
      lastError: last?.kind === 'error' ? last.message : undefined,
    };
  }
  private changed(r: SessionRecord) {
    this.notify({ kind: 'session_meta', harnessId: this.harnessId, sessionId: r.sessionId, summary: this.summary(r) });
  }
  private emitChange(e: AcpChangeEvent) {
    if (e.kind !== 'sidebar') this.notify({ ...e, harnessId: this.harnessId });
    else if (e.sessionId) {
      const r = this.sessions.get(e.sessionId);
      if (r) this.broadcastMeta(r);
    }
  }
  private broadcastMeta(r: SessionRecord) {
    this.publish({ type: 'meta', harnessId: this.harnessId, meta: this.meta(r) });
    this.changed(r);
  }
  private publish(payload: AcpRuntimeStreamPayload) {
    const id =
      payload.type === 'snapshot'
        ? payload.session.sessionId
        : payload.type === 'meta'
          ? payload.meta.sessionId
          : payload.sessionId;
    for (const fn of this.observers.get(id) ?? []) fn(payload);
  }
  subscribe(id: string, listener: StreamListener, options: SubscriptionOptions = {}) {
    const listeners = this.observers.get(id) ?? new Set<StreamListener>();
    this.observers.set(id, listeners);
    listeners.add(listener);
    const r = this.sessions.get(id);
    if (r) {
      this.touch(r);
      replay(this.snapshotOf(r), listener, options);
    }
    return () => {
      listeners.delete(listener);
      if (!listeners.size) this.observers.delete(id);
    };
  }
  async close() {
    clearInterval(this.evictionTimer);
    this.observers.clear();
    for (const session of this.sessions.values()) {
      session.activePromptGen++;
      session.running = false;
      session.cancelling = false;
      session.pendingElicitation = null;
      session.pendingPermissions.clear();
    }
    await Promise.all([...this.processPool.values()].map((acpProcess) => acpProcess.close()));
    this.processPool.clear();
    this.sessionProcesses.clear();
  }
}

export function replay(s: AcpRuntimeSessionSnapshot, listener: StreamListener, options: SubscriptionOptions) {
  const { afterSeq } = options;
  const { sessionId, harnessId, rawEvents, ...rest } = s;
  if (afterSeq !== undefined && afterSeq >= (rawEvents[0]?.seq ?? 1) - 1 && afterSeq <= s.eventSeq) {
    for (const event of rawEvents) if (event.seq > afterSeq) listener({ type: 'event', harnessId, sessionId, event });
    listener({ type: 'meta', harnessId, meta: { sessionId, harnessId, ...rest } });
  } else if (!options.skipInitialSnapshot || afterSeq !== undefined)
    listener({ type: 'snapshot', harnessId, session: s });
}
export interface LocalAcpRuntimeOptions extends AcpServiceOptions {
  harnesses?: readonly AcpHarnessConfig[];
  socketPath?: string;
  bundleSha256?: string | null;
}
export class LocalAcpRuntime implements AcpRuntime {
  readonly mode = 'local';
  connected = true;
  private readonly workers = new Map<string, Harness>();
  private readonly changes: AcpRuntimeChangeEvent[] = [];
  private readonly listeners = new Set<ChangeListener>();
  private readonly startedAt = new Date().toISOString();
  private readonly options: LocalAcpRuntimeOptions;
  private seq = 0;
  constructor(options: LocalAcpRuntimeOptions = {}) {
    this.options = options;
    const configs =
      options.harnessId || options.bin
        ? [
            {
              id: options.harnessId || DEFAULT_ACP_HARNESS_ID,
              label: options.harnessLabel,
              bin: options.bin,
              args: options.args,
              env: options.env,
            },
          ]
        : loadAcpHarnessConfigs(options.dataDir, options.env, options.harnesses);
    for (const c of configs)
      this.workers.set(
        c.id,
        new Harness(
          {
            ...options,
            harnessId: c.id,
            harnessLabel: c.label,
            bin: c.bin,
            args: c.args,
            env: c.env ? { ...(options.env ?? process.env), ...c.env } : options.env,
          },
          (event) => this.change(event),
        ),
      );
  }
  harness(h: string) {
    const w = this.workers.get(h);
    if (!w) throw new Error('HARNESS_UNKNOWN');
    return w;
  }
  private change(event: Change) {
    const e = { ...event, changeSeq: ++this.seq, timestampMs: Date.now() } as AcpRuntimeChangeEvent;
    this.changes.push(e);
    if (this.changes.length > 2048) this.changes.shift();
    for (const fn of this.listeners) fn(e);
  }
  onChange(fn: ChangeListener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  listHarnessStatuses() {
    return [...this.workers.values()].map((w) => ({
      id: w.harnessId,
      label: w.harnessLabel,
      bin: w.process.bin,
      args: w.process.args,
      running: [...w.processPool.values()].some((p) => p.isRunning),
      agentInfo: w.process.initializeResult?.agentInfo ?? null,
    }));
  }
  listSessionSummaries(h: string) {
    const w = this.harness(h);
    return [...w.sessions.values()].map((r) => w.summary(r));
  }
  get info(): AcpDaemonInfo {
    const all = [...this.workers.values()].flatMap((w) => [...w.sessions.values()]);
    return {
      protocolVersion: ACP_DAEMON_PROTOCOL_VERSION,
      pid: process.pid,
      startedAt: this.startedAt,
      bundleSha256: this.options.bundleSha256 ?? null,
      socketPath: this.options.socketPath ?? '',
      activeTurns: all.filter((r) => r.running).length,
      pendingApprovals: all.reduce((n, r) => n + r.pendingPermissions.size + Number(!!r.pendingElicitation), 0),
      loadedSessions: all.filter((r) => r.workerLoaded).length,
      changeSeq: this.seq,
      harnesses: this.listHarnessStatuses(),
    };
  }
  async getInfo() {
    return this.info;
  }
  hello(after = 0): Hello {
    return {
      info: this.info,
      summaries: [...this.workers.keys()].flatMap((h) => this.listSessionSummaries(h)),
      missedChanges: this.changes.filter((e) => e.changeSeq > after),
      truncated: after > this.seq || after < this.seq - this.changes.length,
    };
  }
  getHarnessStatus(h: string) {
    return this.harness(h).status();
  }
  getCachedSession(h: string, id: string) {
    const w = this.harness(h);
    const r = w.sessions.get(id);
    return r ? w.snapshotOf(r) : null;
  }
  listRemoteSessions(h: string, cwd?: string) {
    return this.harness(h).list(cwd);
  }
  createSession(h: string, input: RuntimeCreateSessionInput) {
    return this.harness(h).createSession(input);
  }
  loadSession(h: string, id: string, input: RuntimeLoadSessionInput) {
    return this.harness(h).loadSession(id, input);
  }
  forkSession(h: string, id: string, input: RuntimeForkSessionInput) {
    return this.harness(h).forkSession(id, input);
  }
  async closeSession(h: string, id: string) {
    const w = this.harness(h);
    const r = w.sessions.get(id);
    if (!r) return;
    if (w.active(r)) throw new Error('Stop this chat before permanently deleting it.');
    if (r.workerLoaded) await r.process.request('session/close', { sessionId: id }, 5000).catch(() => {});
    w.sessions.delete(id);
    w.sessionProcesses.delete(id);
    w.contexts.delete(id);
    this.change({ kind: 'session_removed', harnessId: h, sessionId: id });
  }
  sendPrompt(h: string, id: string, input: RuntimeSendPromptInput) {
    return this.harness(h).sendPrompt(id, input.text, input.attachments, input);
  }
  subscribeSession(h: string, id: string, fn: StreamListener, options?: SubscriptionOptions) {
    return this.harness(h).subscribe(id, fn, options);
  }
  async disconnect() {
    this.connected = false;
    this.listeners.clear();
    await Promise.all([...this.workers.values()].map((w) => w.close()));
  }
  setModel(h: string, id: string, modelId: string) {
    return this.harness(h).setModel(id, modelId);
  }
  setMode(h: string, id: string, modeId: string) {
    return this.harness(h).setMode(id, modeId);
  }
  setConfigOption(h: string, id: string, configId: string, value: string) {
    return this.harness(h).setConfigOption(id, configId, value);
  }
  setPermissionPolicy(h: string, id: string, policy: AcpPermissionPolicy) {
    return this.harness(h).setPermissionPolicy(id, policy);
  }
  setPlanMode(h: string, id: string, enabled: boolean) {
    return this.harness(h).setPlanMode(id, enabled);
  }
  cancelTurn(h: string, id: string) {
    return this.harness(h).cancelTurn(id);
  }
  respondPermission(h: string, id: string, requestId: string, optionId: string | null) {
    return this.harness(h).respondPermission(id, requestId, optionId);
  }
  respondElicitation(
    h: string,
    id: string,
    requestId: string,
    response: Parameters<AcpRuntime['respondElicitation']>[3],
    syntheticAnswer?: Parameters<AcpRuntime['respondElicitation']>[4],
  ) {
    return this.harness(h).respondElicitation(id, requestId, response, syntheticAnswer);
  }
  deleteQueuedPrompt(h: string, id: string, itemId: string) {
    return this.harness(h).deleteQueuedPrompt(id, itemId);
  }
  reorderQueuedPrompts(h: string, id: string, ids: readonly string[]) {
    return this.harness(h).reorderQueuedPrompts(id, ids);
  }
  sendQueuedPrompt(h: string, id: string, itemId: string) {
    return this.harness(h).sendQueuedPrompt(id, itemId);
  }
}
