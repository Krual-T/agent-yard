import {
  DEFAULT_ACP_HARNESS_ID,
  parseAcpSessionUpdate,
  type AcpCommandInfo,
  type AcpConfigOption,
  type AcpContextUsage,
  type AcpModeOption,
  type AcpModelOption,
  type AcpPermissionOption,
  type AcpPermissionPolicy,
  type AcpPermissionRequestEvent,
  type AcpPromptAttachment,
  type AcpSessionInfo,
  type AcpSessionStateSnapshot,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';
import type { StartupThread } from '@agent-yard/protocol';
import { AcpProcess, type AcpProcessOptions, type JsonRpcNotification, type JsonRpcRequest } from './acp-process.ts';
import { AcpStore, matchProjectForCwd, type LocalProjectRoot } from './acp-store.ts';

export type AcpStreamPayload =
  | { type: 'snapshot'; session: AcpSessionStateSnapshot }
  | { type: 'event'; sessionId: string; event: AcpTranscriptEvent }
  | {
    type: 'meta';
    sessionId: string;
    running: boolean;
    currentModelId: string | null;
    currentModeId: string | null;
    title: string;
    permissionPolicy: AcpPermissionPolicy;
    planMode: boolean;
    configOptions: AcpConfigOption[];
    commands: AcpCommandInfo[];
    usage: AcpContextUsage | null;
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

interface SessionRecord {
  sessionId: string;
  cwd: string;
  title: string;
  updatedAt: string;
  running: boolean;
  replaying?: boolean;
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
  pendingPermissions: Map<string, PendingPermission>;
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

function parseTimestampSeconds(iso: string | null | undefined): number | undefined {
  if (!iso) return undefined;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : undefined;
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

export interface AcpMcpServerSpec {
  name: string;
  command: string;
  args: string[];
  env: Array<{ name: string; value: string }>;
}

export interface AcpServiceOptions extends AcpProcessOptions {
  harnessId?: string;
  harnessLabel?: string;
  defaultCwd?: string;
  dataDir?: string;
  store?: AcpStore;
  getProjectRoots?: () => string[];
  getMcpServers?: (sessionId?: string) => AcpMcpServerSpec[];
}

export class AcpService {
  readonly harnessId: string;
  readonly harnessLabel: string;
  readonly process: AcpProcess;
  readonly defaultCwd: string;
  readonly store: AcpStore;
  private readonly getProjectRoots: () => string[];
  private getMcpServers: (sessionId?: string) => AcpMcpServerSpec[];
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly earlyUpdates = new Map<string, { commands?: AcpCommandInfo[]; usage?: AcpContextUsage }>();
  private readonly remoteCache = new Map<string, AcpSessionInfo>();
  private readonly listeners = new Map<string, Set<(payload: AcpStreamPayload) => void>>();
  private readonly changeListeners = new Set<(event: AcpChangeEvent) => void>();
  private authenticated = false;
  private seq = 0;

  constructor(options: AcpServiceOptions = {}) {
    this.harnessId = options.harnessId?.trim() || DEFAULT_ACP_HARNESS_ID;
    this.harnessLabel = options.harnessLabel?.trim() || (this.harnessId === DEFAULT_ACP_HARNESS_ID ? 'Antigravity' : this.harnessId);
    this.defaultCwd = options.defaultCwd || process.cwd();
    this.getProjectRoots = options.getProjectRoots ?? (() => []);
    this.getMcpServers = options.getMcpServers ?? (() => []);
    this.store = options.store ?? new AcpStore(options.dataDir);
    this.process = new AcpProcess(options);
    this.process.on('notification', msg => this.handleNotification(msg));
    this.process.on('serverRequest', req => this.handleServerRequest(req));
    this.process.on('exit', () => {
      this.authenticated = false;
      for (const session of this.sessions.values()) {
        if (session.running) {
          session.running = false;
          session.pendingPermissions.clear();
          const message = 'ACP process exited unexpectedly.';
          this.pushEvent(session, { kind: 'error', id: `acp-exit-${++this.seq}`, message, timestampMs: Date.now() });
          this.broadcastMeta(session);
          this.emitChange({ kind: 'turn_error', sessionId: session.sessionId, title: session.title, message });
          this.emitChange({ kind: 'sidebar', sessionId: session.sessionId });
        }
      }
    });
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
    const configOptions = patch.configOptions?.length ? patch.configOptions : prev?.configOptions;
    const commands = patch.commands?.length ? patch.commands : prev?.commands;
    if (!models.length && !modes.length && !configOptions?.length && !commands?.length) return;
    this.store.setCatalog({
      models,
      modes,
      defaultModelId: patch.defaultModelId !== undefined ? patch.defaultModelId : (prev?.defaultModelId ?? null),
      defaultModeId: patch.defaultModeId !== undefined ? patch.defaultModeId : (prev?.defaultModeId ?? null),
      ...(configOptions ? { configOptions } : {}),
      ...(commands ? { commands } : {}),
    }, this.harnessId);
  }

  private async ensureReady() {
    const init = await this.process.ensureStarted();
    if (!this.authenticated) {
      const methods = Array.isArray(init.authMethods) ? init.authMethods : [];
      const oauth = methods.find(m => m.id === 'oauth-personal');
      if (oauth) {
        try {
          await this.process.request('authenticate', { methodId: oauth.id }, 15_000);
        } catch {
          // Some ACP servers are already authenticated via CLI login and may reject or ignore authenticate.
        }
      }
      this.authenticated = true;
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
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private buildSessionInfo(sessionId: string): AcpSessionInfo {
    const live = this.sessions.get(sessionId);
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    return {
      sessionId,
      harnessId: meta?.harnessId ?? this.harnessId,
      harnessLabel: this.harnessLabel,
      cwd: live?.cwd ?? meta?.cwd ?? remote?.cwd,
      title: meta?.customTitle || live?.title || meta?.title || remote?.title || null,
      updatedAt: live?.updatedAt ?? meta?.updatedAt ?? remote?.updatedAt ?? null,
      pinned: meta?.pinned ?? false,
      archived: meta?.archived ?? false,
      projectId: meta?.projectId,
      running: live?.running ?? false,
      awaitingApproval: (live?.pendingPermissions.size ?? 0) > 0,
    };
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
      if (meta?.archived) continue;
      const live = this.sessions.get(sessionId);
      const remote = this.remoteCache.get(sessionId);
      const cwd = live?.cwd ?? meta?.cwd ?? remote?.cwd;
      const title = (meta?.customTitle || live?.title || meta?.title || remote?.title || `${this.harnessLabel} chat`).trim();
      if (query && !title.toLocaleLowerCase().includes(query) && !(cwd && cwd.toLocaleLowerCase().includes(query))) continue;

      const projectId = meta?.projectId !== undefined ? meta.projectId : matchProjectForCwd(cwd, projects);
      const updatedAt = live?.updatedAt ?? meta?.updatedAt ?? remote?.updatedAt ?? undefined;
      const recencyAt = parseTimestampSeconds(updatedAt);
      const awaitingApproval = (live?.pendingPermissions.size ?? 0) > 0;
      const lastEvent = live?.events.at(-1);
      const error = !live?.running && lastEvent?.kind === 'error' ? lastEvent.message : undefined;

      const thread: StartupThread = {
        id: sessionId,
        title,
        projectId,
        engine: 'acp',
        harnessId: this.harnessId,
        ...(cwd ? { cwd } : {}),
        ...(recencyAt !== undefined ? { recencyAt } : {}),
        ...(awaitingApproval ? { attention: 'approval' as const } : live?.running ? { active: true as const } : {}),
        ...(error ? { error } : {}),
      };
      threads.push(thread);
      if (meta?.pinned) pinnedIds.push(sessionId);
    }

    threads.sort((a, b) => (b.recencyAt ?? 0) - (a.recencyAt ?? 0));
    return { threads, pinnedIds };
  }

  async listSessions(cwd?: string): Promise<{ sessions: AcpSessionInfo[]; warning?: string }> {
    let warning: string | undefined;
    let discoveredNew = false;
    try {
      await this.ensureReady();
      const params: Record<string, unknown> = {};
      if (cwd) params.cwd = cwd;
      const result = asRecord(await this.process.request('session/list', params, 10_000));
      const rawSessions = Array.isArray(result.sessions) ? result.sessions : [];
      for (const entry of rawSessions) {
        const item = asRecord(entry);
        if (typeof item.sessionId !== 'string') continue;
        const sessionId = item.sessionId;
        const info: AcpSessionInfo = {
          sessionId,
          harnessId: this.harnessId,
          harnessLabel: this.harnessLabel,
          cwd: typeof item.cwd === 'string' ? item.cwd : undefined,
          title: typeof item.title === 'string' && item.title ? item.title : null,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null,
        };
        if (!this.remoteCache.has(sessionId) && !this.store.get(sessionId)) discoveredNew = true;
        this.remoteCache.set(sessionId, info);
        const existingMeta = this.store.get(sessionId);
        this.store.upsert(sessionId, {
          harnessId: this.harnessId,
          ...(info.cwd ? { cwd: info.cwd } : {}),
          ...(info.title && !existingMeta?.title ? { title: info.title } : {}),
          ...(info.updatedAt && !existingMeta?.updatedAt ? { updatedAt: info.updatedAt } : {}),
        });
      }
      if (discoveredNew) this.emitChange({ kind: 'sidebar' });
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
      .filter(info => !info.archived && (!cwd || info.cwd === cwd))
      .sort((a, b) => (parseTimestampSeconds(b.updatedAt) ?? 0) - (parseTimestampSeconds(a.updatedAt) ?? 0));
    return warning ? { sessions, warning } : { sessions };
  }

  async createSession(input: CreateAcpSessionInput = {}): Promise<AcpSessionStateSnapshot> {
    await this.ensureReady();
    const cwd = input.cwd?.trim() || this.defaultCwd;
    const result = asRecord(await this.process.request('session/new', { cwd, mcpServers: this.getMcpServers(undefined) }, 30_000));
    const sessionId = typeof result.sessionId === 'string' ? result.sessionId : '';
    if (!sessionId) throw new Error('ACP session/new did not return a sessionId.');
    const { models, currentModelId } = extractModels(result);
    const { modes, currentModeId } = extractModes(result);
    const configOptions = extractConfigOptions(result.configOptions);

    const permissionPolicy: AcpPermissionPolicy = input.permissionPolicy
      ? normalizePolicy(input.permissionPolicy)
      : input.modeId === 'accept-edits' ? 'accept-edits' : 'ask';
    const planMode = input.planMode === true || input.modeId === 'plan';

    const now = new Date().toISOString();
    const fallbackTitle = input.prompt?.trim()
      ? input.prompt.trim().split('\n')[0]!.slice(0, 60)
      : input.attachments?.length ? input.attachments[0]!.name.slice(0, 60) : `New ${this.harnessLabel} chat`;
    const initialTitle = input.title?.trim() || fallbackTitle;
    const early = this.earlyUpdates.get(sessionId);
    if (early) this.earlyUpdates.delete(sessionId);
    const cachedCommands = early?.commands ?? this.store.getCatalog(this.harnessId)?.commands ?? [];

    const record: SessionRecord = {
      sessionId,
      cwd,
      title: initialTitle,
      updatedAt: now,
      running: false,
      permissionPolicy,
      planMode,
      models,
      currentModelId,
      modes,
      currentModeId,
      configOptions,
      commands: cachedCommands,
      usage: early?.usage ?? null,
      events: [],
      pendingPermissions: new Map(),
    };
    this.sessions.set(sessionId, record);

    const hasModelConfig = record.configOptions.some(o => o.id === 'model');
    if (input.modelId) {
      if (hasModelConfig && record.configOptions.find(o => o.id === 'model')?.options.some(o => o.value === input.modelId)) {
        const res = asRecord(await this.process.request('session/set_config_option', { sessionId, configId: 'model', value: input.modelId }, 15_000));
        const nextConfigs = extractConfigOptions(res.configOptions);
        if (nextConfigs.length) record.configOptions = nextConfigs;
      } else if (input.modelId !== record.currentModelId) {
        await this.process.request('session/set_model', { sessionId, modelId: input.modelId }, 15_000);
        record.currentModelId = input.modelId;
      }
    }
    if (input.thoughtLevel && record.configOptions.some(o => o.id === 'thought_level')) {
      const currentThought = record.configOptions.find(o => o.id === 'thought_level')?.currentValue;
      if (input.thoughtLevel !== currentThought) {
        const res = asRecord(await this.process.request('session/set_config_option', { sessionId, configId: 'thought_level', value: input.thoughtLevel }, 15_000));
        const nextConfigs = extractConfigOptions(res.configOptions);
        if (nextConfigs.length) record.configOptions = nextConfigs;
      }
    }

    const desiredMode = input.modeId && !input.permissionPolicy && input.planMode === undefined
      ? input.modeId
      : effectiveAcpMode(permissionPolicy, planMode);
    if (desiredMode && desiredMode !== record.currentModeId && (!record.modes.length || record.modes.some(m => m.id === desiredMode))) {
      await this.process.request('session/set_mode', { sessionId, modeId: desiredMode }, 15_000);
      record.currentModeId = desiredMode;
      const modeOpt = record.configOptions.find(o => o.id === 'mode');
      if (modeOpt) modeOpt.currentValue = desiredMode;
    }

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
      title: initialTitle,
      ...(input.title?.trim() ? { customTitle: input.title.trim() } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      permissionPolicy,
      archived: false,
      updatedAt: now,
    });
    this.emitChange({ kind: 'sidebar', sessionId });

    if (input.prompt?.trim() || input.attachments?.length) {
      await this.sendPrompt(sessionId, input.prompt ?? '', input.attachments);
    }
    return this.snapshotOf(record);
  }

  async loadSession(sessionId: string, cwd?: string): Promise<AcpSessionStateSnapshot> {
    const existing = this.sessions.get(sessionId);
    if (existing) return this.snapshotOf(existing);
    await this.ensureReady();
    const meta = this.store.get(sessionId);
    const remote = this.remoteCache.get(sessionId);
    const targetCwd = cwd?.trim() || meta?.cwd || remote?.cwd || this.defaultCwd;
    const savedPolicy: AcpPermissionPolicy = meta?.permissionPolicy ?? 'ask';
    const record: SessionRecord = {
      sessionId,
      cwd: targetCwd,
      title: meta?.customTitle || meta?.title || remote?.title || sessionId.slice(0, 12),
      updatedAt: meta?.updatedAt || remote?.updatedAt || new Date().toISOString(),
      running: false,
      permissionPolicy: savedPolicy,
      planMode: false,
      models: [],
      currentModelId: null,
      modes: [],
      currentModeId: null,
      configOptions: [],
      commands: this.store.getCatalog(this.harnessId)?.commands ?? [],
      usage: null,
      events: [],
      pendingPermissions: new Map(),
    };
    this.sessions.set(sessionId, record);
    record.replaying = true;
    try {
      const result = asRecord(await this.process.request('session/load', { sessionId, cwd: targetCwd, mcpServers: this.getMcpServers(sessionId) }, 30_000));
      record.replaying = false;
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
      if (configOptions.length) record.configOptions = configOptions;
      this.updateCatalog({
        models,
        defaultModelId: currentModelId,
        modes,
        defaultModeId: currentModeId,
        configOptions,
      });
      this.store.upsert(sessionId, { harnessId: this.harnessId, cwd: targetCwd, title: record.title, updatedAt: record.updatedAt });
      return this.snapshotOf(record);
    } catch (error) {
      record.replaying = false;
      this.sessions.delete(sessionId);
      throw error;
    }
  }

  getSession(sessionId: string): AcpSessionStateSnapshot | null {
    const record = this.sessions.get(sessionId);
    return record ? this.snapshotOf(record) : null;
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

  async sendPrompt(sessionId: string, text: string, rawAttachments?: AcpPromptAttachment[]): Promise<{ accepted: true }> {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const trimmed = text.trim();
    const attachments = sanitizeAttachments(rawAttachments);
    if (!trimmed && attachments.length === 0) throw new Error('Prompt text or attachments cannot be empty.');
    if (record.running) throw new Error('This session already has a running turn.');

    await this.ensureReady();
    const meta = this.store.get(sessionId);
    if (record.events.length === 0 && !meta?.customTitle) {
      record.title = trimmed ? trimmed.split('\n')[0]!.slice(0, 60) : attachments[0]!.name.slice(0, 60);
    }
    record.running = true;
    record.updatedAt = new Date().toISOString();
    this.store.upsert(sessionId, { cwd: record.cwd, title: record.title, updatedAt: record.updatedAt, archived: false });

    const eventAttachments = attachments.map(att => ({
      kind: att.kind,
      name: att.name,
      mimeType: att.mimeType,
      ...(att.kind === 'image' ? { dataUrl: `data:${att.mimeType};base64,${att.data}` } : {}),
    }));

    this.pushEvent(record, {
      kind: 'user_message',
      id: `acp-user-${++this.seq}`,
      text: trimmed,
      ...(eventAttachments.length ? { attachments: eventAttachments } : {}),
      timestampMs: Date.now(),
    });
    this.broadcastMeta(record);
    this.emitChange({ kind: 'sidebar', sessionId });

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

    // Run turn asynchronously so the HTTP POST returns immediately while SSE streams updates.
    void this.process.request('session/prompt', {
      sessionId,
      prompt: promptBlocks,
    }, 30 * 60_000).then(res => {
      const obj = asRecord(res);
      const stopReason = typeof obj.stopReason === 'string' ? obj.stopReason : 'end_turn';
      record.running = false;
      record.pendingPermissions.clear();
      record.updatedAt = new Date().toISOString();
      this.store.upsert(sessionId, { updatedAt: record.updatedAt });
      this.pushEvent(record, {
        kind: 'turn_complete',
        stopReason,
        timestampMs: Date.now(),
      });
      this.broadcastMeta(record);
      this.emitChange({ kind: 'turn_complete', sessionId, title: record.title, stopReason });
      this.emitChange({ kind: 'sidebar', sessionId });
    }).catch(error => {
      const message = error instanceof Error ? error.message : String(error);
      record.running = false;
      record.pendingPermissions.clear();
      record.updatedAt = new Date().toISOString();
      this.store.upsert(sessionId, { updatedAt: record.updatedAt });
      this.pushEvent(record, {
        kind: 'error',
        id: `acp-err-${++this.seq}`,
        message,
        timestampMs: Date.now(),
      });
      this.broadcastMeta(record);
      this.emitChange({ kind: 'turn_error', sessionId, title: record.title, message });
      this.emitChange({ kind: 'sidebar', sessionId });
    });

    return { accepted: true };
  }

  async cancelTurn(sessionId: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    this.process.notify('session/cancel', { sessionId });
    return { cancelled: true };
  }

  async setModel(sessionId: string, modelId: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    await this.process.request('session/set_model', { sessionId, modelId }, 15_000);
    record.currentModelId = modelId;
    this.updateCatalog({ models: record.models, defaultModelId: modelId, modes: record.modes, defaultModeId: record.currentModeId });
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setMode(sessionId: string, modeId: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    await this.process.request('session/set_mode', { sessionId, modeId }, 15_000);
    record.currentModeId = modeId;
    record.planMode = modeId === 'plan';
    const modeOpt = record.configOptions.find(o => o.id === 'mode');
    if (modeOpt) modeOpt.currentValue = modeId;
    this.updateCatalog({ models: record.models, defaultModelId: record.currentModelId, modes: record.modes, defaultModeId: modeId, configOptions: record.configOptions });
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setConfigOption(sessionId: string, configId: string, value: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    const res = asRecord(await this.process.request('session/set_config_option', { sessionId, configId, value }, 15_000));
    const nextConfigs = extractConfigOptions(res.configOptions);
    if (nextConfigs.length) {
      record.configOptions = nextConfigs;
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
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const normalized = normalizePolicy(policy);
    record.permissionPolicy = normalized;
    this.store.upsert(sessionId, { permissionPolicy: normalized });
    if (!record.planMode) {
      const targetMode = effectiveAcpMode(normalized, false);
      if (targetMode !== record.currentModeId && (!record.modes.length || record.modes.some(m => m.id === targetMode))) {
        await this.ensureReady();
        await this.process.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
        record.currentModeId = targetMode;
        const modeOpt = record.configOptions.find(o => o.id === 'mode');
        if (modeOpt) modeOpt.currentValue = targetMode;
      }
    }
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setPlanMode(sessionId: string, enabled: boolean) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    record.planMode = enabled;
    const targetMode = effectiveAcpMode(record.permissionPolicy, enabled);
    if (targetMode !== record.currentModeId && (!record.modes.length || record.modes.some(m => m.id === targetMode))) {
      await this.ensureReady();
      await this.process.request('session/set_mode', { sessionId, modeId: targetMode }, 15_000);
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
      this.process.respond(pending.rpcId, { outcome: { outcome: 'selected', optionId: chosen.optionId } });
    } else {
      this.process.respond(pending.rpcId, { outcome: { outcome: 'cancelled' } });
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

  subscribe(sessionId: string, listener: (payload: AcpStreamPayload) => void): () => void {
    let set = this.listeners.get(sessionId);
    if (!set) {
      set = new Set();
      this.listeners.set(sessionId, set);
    }
    set.add(listener);
    const record = this.sessions.get(sessionId);
    if (record) listener({ type: 'snapshot', session: this.snapshotOf(record) });
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) this.listeners.delete(sessionId);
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
      }
      return;
    }
    if (kind === 'current_mode_update' && typeof update.currentModeId === 'string') {
      record.currentModeId = update.currentModeId;
      record.planMode = update.currentModeId === 'plan';
      const modeOpt = record.configOptions.find(o => o.id === 'mode');
      if (modeOpt) modeOpt.currentValue = update.currentModeId;
      this.broadcastMeta(record);
      return;
    }
    if (kind === 'config_option_update') {
      const nextConfigs = extractConfigOptions(update.configOptions);
      if (nextConfigs.length) {
        record.configOptions = nextConfigs;
        this.updateCatalog({ configOptions: nextConfigs });
        this.broadcastMeta(record);
      }
      return;
    }
    if (kind === 'available_commands_update') {
      const commands = extractCommands(update.availableCommands);
      record.commands = commands;
      if (commands.length) this.updateCatalog({ commands });
      this.broadcastMeta(record);
      return;
    }
    if (kind === 'usage_update') {
      const used = typeof update.used === 'number' && Number.isFinite(update.used) ? update.used : null;
      const size = typeof update.size === 'number' && Number.isFinite(update.size) ? update.size : null;
      if (used !== null && size !== null && size > 0) {
        record.usage = { used, size };
        this.broadcastMeta(record);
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
    }
  }

  private handleServerRequest(req: JsonRpcRequest) {
    if (req.method === 'session/request_permission') {
      const params = asRecord(req.params);
      const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
      const record = this.sessions.get(sessionId);
      if (!record) {
        this.process.respond(req.id, { outcome: { outcome: 'cancelled' } });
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
          this.process.respond(req.id, { outcome: { outcome: 'selected', optionId: chosen.optionId } });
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
    this.process.respondError(req.id, -32601, `Unsupported client method: ${req.method}`);
  }

  private pushEvent(record: SessionRecord, event: AcpTranscriptEvent) {
    record.events.push(event);
    const set = this.listeners.get(record.sessionId);
    if (!set) return;
    const payload: AcpStreamPayload = { type: 'event', sessionId: record.sessionId, event };
    for (const fn of set) fn(payload);
  }

  private broadcastMeta(record: SessionRecord) {
    const set = this.listeners.get(record.sessionId);
    if (!set) return;
    const payload: AcpStreamPayload = {
      type: 'meta',
      sessionId: record.sessionId,
      running: record.running,
      currentModelId: record.currentModelId,
      currentModeId: record.currentModeId,
      title: record.title,
      permissionPolicy: record.permissionPolicy,
      planMode: record.planMode,
      configOptions: record.configOptions,
      commands: record.commands,
      usage: record.usage,
    };
    for (const fn of set) fn(payload);
  }

  private snapshotOf(record: SessionRecord): AcpSessionStateSnapshot {
    const meta = this.store.get(record.sessionId);
    return {
      sessionId: record.sessionId,
      harnessId: this.harnessId,
      harnessLabel: this.harnessLabel,
      cwd: record.cwd,
      title: meta?.customTitle || record.title,
      running: record.running,
      pinned: meta?.pinned ?? false,
      archived: meta?.archived ?? false,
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
      events: record.events,
      pendingPermissions: [...record.pendingPermissions.values()].map(p => p.event),
    };
  }

  async close() {
    this.listeners.clear();
    this.changeListeners.clear();
    await this.store.flush();
    await this.process.close();
  }
}

export function createAcpService(options: AcpServiceOptions = {}) {
  return new AcpService(options);
}
