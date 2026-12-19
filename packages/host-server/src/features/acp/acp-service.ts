import {
  parseAcpSessionUpdate,
  type AcpModeOption,
  type AcpModelOption,
  type AcpPermissionOption,
  type AcpPermissionRequestEvent,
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
  | { type: 'meta'; sessionId: string; running: boolean; currentModelId: string | null; currentModeId: string | null; title: string };

export type AcpChangeEvent =
  | { kind: 'sidebar'; sessionId?: string }
  | { kind: 'turn_complete'; sessionId: string; title: string; stopReason: string }
  | { kind: 'turn_error'; sessionId: string; title: string; message: string }
  | { kind: 'permission_request'; sessionId: string; title: string; requestId: string; toolTitle: string };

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
  models: AcpModelOption[];
  currentModelId: string | null;
  modes: AcpModeOption[];
  currentModeId: string | null;
  events: AcpTranscriptEvent[];
  pendingPermissions: Map<string, PendingPermission>;
}

export interface CreateAcpSessionInput {
  cwd?: string;
  modelId?: string;
  modeId?: string;
  prompt?: string;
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

export interface AcpMcpServerSpec {
  name: string;
  command: string;
  args: string[];
  env: Array<{ name: string; value: string }>;
}

export interface AcpServiceOptions extends AcpProcessOptions {
  defaultCwd?: string;
  dataDir?: string;
  getProjectRoots?: () => string[];
  getMcpServers?: (sessionId?: string) => AcpMcpServerSpec[];
}

export class AcpService {
  readonly process: AcpProcess;
  readonly defaultCwd: string;
  readonly store: AcpStore;
  private readonly getProjectRoots: () => string[];
  private getMcpServers: (sessionId?: string) => AcpMcpServerSpec[];
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly remoteCache = new Map<string, AcpSessionInfo>();
  private readonly listeners = new Map<string, Set<(payload: AcpStreamPayload) => void>>();
  private readonly changeListeners = new Set<(event: AcpChangeEvent) => void>();
  private authenticated = false;
  private seq = 0;

  constructor(options: AcpServiceOptions = {}) {
    this.defaultCwd = options.defaultCwd || process.cwd();
    this.getProjectRoots = options.getProjectRoots ?? (() => []);
    this.getMcpServers = options.getMcpServers ?? (() => []);
    this.store = new AcpStore(options.dataDir);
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
    for (const listener of this.changeListeners) {
      try { listener(event); } catch { /* Listener errors must not break ACP event dispatch. */ }
    }
  }

  private updateCatalog(models: AcpModelOption[], defaultModelId: string | null, modes: AcpModeOption[], defaultModeId: string | null) {
    if (!models.length && !modes.length) return;
    const prev = this.store.getCatalog();
    this.store.setCatalog({
      models: models.length ? models : (prev?.models ?? []),
      modes: modes.length ? modes : (prev?.modes ?? []),
      defaultModelId: defaultModelId ?? prev?.defaultModelId ?? null,
      defaultModeId: defaultModeId ?? prev?.defaultModeId ?? null,
    });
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
    const catalog = this.store.getCatalog();
    try {
      const init = await this.ensureReady();
      return {
        available: true,
        running: this.process.isRunning,
        bin: this.process.bin,
        defaultCwd: projectRoots[0] || this.defaultCwd,
        projectRoots,
        agentInfo: init.agentInfo ?? null,
        capabilities: init.agentCapabilities ?? null,
        models: catalog?.models ?? [],
        defaultModelId: catalog?.defaultModelId ?? null,
        modes: catalog?.modes ?? [],
        defaultModeId: catalog?.defaultModeId ?? null,
      };
    } catch (error) {
      return {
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

  /** Fast non-spawning projection of ACP sessions into Yard's local sidebar DTOs. */
  listSidebarThreads(projects: readonly LocalProjectRoot[], searchTerm = ''): { threads: StartupThread[]; pinnedIds: string[] } {
    const ids = new Set<string>([
      ...this.sessions.keys(),
      ...this.remoteCache.keys(),
      ...this.store.list().map(item => item.sessionId),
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
      const title = (meta?.customTitle || live?.title || meta?.title || remote?.title || 'Antigravity chat').trim();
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
          cwd: typeof item.cwd === 'string' ? item.cwd : undefined,
          title: typeof item.title === 'string' && item.title ? item.title : null,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : null,
        };
        if (!this.remoteCache.has(sessionId) && !this.store.get(sessionId)) discoveredNew = true;
        this.remoteCache.set(sessionId, info);
        const existingMeta = this.store.get(sessionId);
        this.store.upsert(sessionId, {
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
      ...this.store.list().map(item => item.sessionId),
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
    this.updateCatalog(models, currentModelId, modes, currentModeId);

    const now = new Date().toISOString();
    const initialTitle = input.title?.trim() || (input.prompt?.trim() ? input.prompt.trim().split('\n')[0]!.slice(0, 60) : 'New Antigravity chat');
    const record: SessionRecord = {
      sessionId,
      cwd,
      title: initialTitle,
      updatedAt: now,
      running: false,
      models,
      currentModelId,
      modes,
      currentModeId,
      events: [],
      pendingPermissions: new Map(),
    };
    this.sessions.set(sessionId, record);

    if (input.modelId && input.modelId !== record.currentModelId) {
      await this.process.request('session/set_model', { sessionId, modelId: input.modelId }, 15_000);
      record.currentModelId = input.modelId;
    }
    if (input.modeId && input.modeId !== record.currentModeId) {
      await this.process.request('session/set_mode', { sessionId, modeId: input.modeId }, 15_000);
      record.currentModeId = input.modeId;
    }

    this.store.upsert(sessionId, {
      cwd,
      title: initialTitle,
      ...(input.title?.trim() ? { customTitle: input.title.trim() } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      archived: false,
      updatedAt: now,
    });
    this.emitChange({ kind: 'sidebar', sessionId });

    if (input.prompt?.trim()) {
      await this.sendPrompt(sessionId, input.prompt);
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
    const record: SessionRecord = {
      sessionId,
      cwd: targetCwd,
      title: meta?.customTitle || meta?.title || remote?.title || sessionId.slice(0, 12),
      updatedAt: meta?.updatedAt || remote?.updatedAt || new Date().toISOString(),
      running: false,
      models: [],
      currentModelId: null,
      modes: [],
      currentModeId: null,
      events: [],
      pendingPermissions: new Map(),
    };
    this.sessions.set(sessionId, record);
    try {
      const result = asRecord(await this.process.request('session/load', { sessionId, cwd: targetCwd, mcpServers: this.getMcpServers(sessionId) }, 30_000));
      const { models, currentModelId } = extractModels(result);
      const { modes, currentModeId } = extractModes(result);
      if (models.length) record.models = models;
      if (currentModelId) record.currentModelId = currentModelId;
      if (modes.length) record.modes = modes;
      if (currentModeId) record.currentModeId = currentModeId;
      this.updateCatalog(models, currentModelId, modes, currentModeId);
      this.store.upsert(sessionId, { cwd: targetCwd, title: record.title, updatedAt: record.updatedAt });
      return this.snapshotOf(record);
    } catch (error) {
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

  async sendPrompt(sessionId: string, text: string): Promise<{ accepted: true }> {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Prompt text cannot be empty.');
    if (record.running) throw new Error('This session already has a running turn.');

    await this.ensureReady();
    const meta = this.store.get(sessionId);
    if (record.events.length === 0 && !meta?.customTitle) {
      record.title = trimmed.split('\n')[0]!.slice(0, 60);
    }
    record.running = true;
    record.updatedAt = new Date().toISOString();
    this.store.upsert(sessionId, { cwd: record.cwd, title: record.title, updatedAt: record.updatedAt, archived: false });
    this.pushEvent(record, { kind: 'user_message', id: `acp-user-${++this.seq}`, text: trimmed, timestampMs: Date.now() });
    this.broadcastMeta(record);
    this.emitChange({ kind: 'sidebar', sessionId });

    // Run turn asynchronously so the HTTP POST returns immediately while SSE streams updates.
    void this.process.request('session/prompt', {
      sessionId,
      prompt: [{ type: 'text', text: trimmed }],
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
    this.updateCatalog(record.models, modelId, record.modes, record.currentModeId);
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setMode(sessionId: string, modeId: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    await this.process.request('session/set_mode', { sessionId, modeId }, 15_000);
    record.currentModeId = modeId;
    this.updateCatalog(record.models, record.currentModelId, record.modes, modeId);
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
    const record = this.sessions.get(sessionId);
    if (!record) return;
    const update = asRecord(params.update);
    if (update.sessionUpdate === 'current_mode_update' && typeof update.currentModeId === 'string') {
      record.currentModeId = update.currentModeId;
      this.broadcastMeta(record);
      return;
    }
    const event = parseAcpSessionUpdate(update, Date.now());
    if (event) {
      record.updatedAt = new Date().toISOString();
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
    };
    for (const fn of set) fn(payload);
  }

  private snapshotOf(record: SessionRecord): AcpSessionStateSnapshot {
    const meta = this.store.get(record.sessionId);
    return {
      sessionId: record.sessionId,
      cwd: record.cwd,
      title: meta?.customTitle || record.title,
      running: record.running,
      pinned: meta?.pinned ?? false,
      archived: meta?.archived ?? false,
      projectId: meta?.projectId,
      models: record.models,
      currentModelId: record.currentModelId,
      modes: record.modes,
      currentModeId: record.currentModeId,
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
