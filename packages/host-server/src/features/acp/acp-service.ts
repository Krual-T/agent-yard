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
import { AcpProcess, type AcpProcessOptions, type JsonRpcNotification, type JsonRpcRequest } from './acp-process.ts';

export type AcpStreamPayload =
  | { type: 'snapshot'; session: AcpSessionStateSnapshot }
  | { type: 'event'; sessionId: string; event: AcpTranscriptEvent }
  | { type: 'meta'; sessionId: string; running: boolean; currentModelId: string | null; currentModeId: string | null; title: string };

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

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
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

export interface AcpServiceOptions extends AcpProcessOptions {
  defaultCwd?: string;
  getProjectRoots?: () => string[];
}

export class AcpService {
  readonly process: AcpProcess;
  readonly defaultCwd: string;
  private readonly getProjectRoots: () => string[];
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly listeners = new Map<string, Set<(payload: AcpStreamPayload) => void>>();
  private authenticated = false;
  private seq = 0;

  constructor(options: AcpServiceOptions = {}) {
    this.defaultCwd = options.defaultCwd || process.cwd();
    this.getProjectRoots = options.getProjectRoots ?? (() => []);
    this.process = new AcpProcess(options);
    this.process.on('notification', msg => this.handleNotification(msg));
    this.process.on('serverRequest', req => this.handleServerRequest(req));
    this.process.on('exit', () => {
      this.authenticated = false;
      for (const session of this.sessions.values()) {
        if (session.running) {
          session.running = false;
          this.pushEvent(session, { kind: 'error', id: `acp-exit-${++this.seq}`, message: 'ACP process exited unexpectedly.', timestampMs: Date.now() });
          this.broadcastMeta(session);
        }
      }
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
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async listSessions(cwd?: string): Promise<{ sessions: AcpSessionInfo[]; warning?: string }> {
    const localList = [...this.sessions.values()].map(s => ({
      sessionId: s.sessionId,
      cwd: s.cwd,
      title: s.title,
      updatedAt: s.updatedAt,
    }));
    try {
      await this.ensureReady();
      const params: Record<string, unknown> = {};
      if (cwd) params.cwd = cwd;
      const result = asRecord(await this.process.request('session/list', params, 10_000));
      const rawSessions = Array.isArray(result.sessions) ? result.sessions : [];
      const merged = new Map<string, AcpSessionInfo>();
      for (const s of localList) merged.set(s.sessionId, s);
      for (const entry of rawSessions) {
        const item = asRecord(entry);
        if (typeof item.sessionId !== 'string') continue;
        const existing = merged.get(item.sessionId);
        merged.set(item.sessionId, {
          sessionId: item.sessionId,
          cwd: typeof item.cwd === 'string' ? item.cwd : existing?.cwd,
          title: typeof item.title === 'string' && item.title ? item.title : (existing?.title ?? null),
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : (existing?.updatedAt ?? null),
        });
      }
      return { sessions: [...merged.values()] };
    } catch (error) {
      return {
        sessions: localList,
        warning: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async createSession(input: { cwd?: string } = {}): Promise<AcpSessionStateSnapshot> {
    await this.ensureReady();
    const cwd = input.cwd?.trim() || this.defaultCwd;
    const result = asRecord(await this.process.request('session/new', { cwd, mcpServers: [] }, 30_000));
    const sessionId = typeof result.sessionId === 'string' ? result.sessionId : '';
    if (!sessionId) throw new Error('ACP session/new did not return a sessionId.');
    const { models, currentModelId } = extractModels(result);
    const { modes, currentModeId } = extractModes(result);
    const record: SessionRecord = {
      sessionId,
      cwd,
      title: 'New Antigravity chat',
      updatedAt: new Date().toISOString(),
      running: false,
      models,
      currentModelId,
      modes,
      currentModeId,
      events: [],
      pendingPermissions: new Map(),
    };
    this.sessions.set(sessionId, record);
    return this.snapshotOf(record);
  }

  async loadSession(sessionId: string, cwd?: string): Promise<AcpSessionStateSnapshot> {
    const existing = this.sessions.get(sessionId);
    if (existing) return this.snapshotOf(existing);
    await this.ensureReady();
    const targetCwd = cwd?.trim() || this.defaultCwd;
    const record: SessionRecord = {
      sessionId,
      cwd: targetCwd,
      title: sessionId.slice(0, 12),
      updatedAt: new Date().toISOString(),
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
      const result = asRecord(await this.process.request('session/load', { sessionId, cwd: targetCwd, mcpServers: [] }, 30_000));
      const { models, currentModelId } = extractModels(result);
      const { modes, currentModeId } = extractModes(result);
      if (models.length) record.models = models;
      if (currentModelId) record.currentModelId = currentModelId;
      if (modes.length) record.modes = modes;
      if (currentModeId) record.currentModeId = currentModeId;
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

  async sendPrompt(sessionId: string, text: string): Promise<{ accepted: true }> {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Prompt text cannot be empty.');
    if (record.running) throw new Error('This session already has a running turn.');

    await this.ensureReady();
    if (record.events.length === 0) {
      record.title = trimmed.split('\n')[0]!.slice(0, 60);
    }
    record.running = true;
    record.updatedAt = new Date().toISOString();
    this.pushEvent(record, { kind: 'user_message', id: `acp-user-${++this.seq}`, text: trimmed, timestampMs: Date.now() });
    this.broadcastMeta(record);

    // Run turn asynchronously so the HTTP POST returns immediately while SSE streams updates.
    void this.process.request('session/prompt', {
      sessionId,
      prompt: [{ type: 'text', text: trimmed }],
    }, 30 * 60_000).then(res => {
      const obj = asRecord(res);
      record.running = false;
      record.updatedAt = new Date().toISOString();
      this.pushEvent(record, {
        kind: 'turn_complete',
        stopReason: typeof obj.stopReason === 'string' ? obj.stopReason : 'end_turn',
        timestampMs: Date.now(),
      });
      this.broadcastMeta(record);
    }).catch(error => {
      record.running = false;
      record.updatedAt = new Date().toISOString();
      this.pushEvent(record, {
        kind: 'error',
        id: `acp-err-${++this.seq}`,
        message: error instanceof Error ? error.message : String(error),
        timestampMs: Date.now(),
      });
      this.broadcastMeta(record);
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
    this.broadcastMeta(record);
    return this.snapshotOf(record);
  }

  async setMode(sessionId: string, modeId: string) {
    const record = this.sessions.get(sessionId);
    if (!record) throw new Error('ACP session not found.');
    await this.ensureReady();
    await this.process.request('session/set_mode', { sessionId, modeId }, 15_000);
    record.currentModeId = modeId;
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
      const event: AcpPermissionRequestEvent = {
        kind: 'permission_request',
        requestId,
        toolCallId: typeof toolCall.toolCallId === 'string' ? toolCall.toolCallId : undefined,
        title: typeof toolCall.title === 'string' && toolCall.title ? toolCall.title : 'Permission requested',
        toolKind: typeof toolCall.kind === 'string' ? toolCall.kind : undefined,
        rawInput: toolCall.rawInput,
        options,
        resolvedOptionId: null,
        resolvedLabel: null,
        timestampMs: Date.now(),
      };
      record.pendingPermissions.set(requestId, { rpcId: req.id, event });
      this.pushEvent(record, event);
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
    return {
      sessionId: record.sessionId,
      cwd: record.cwd,
      title: record.title,
      running: record.running,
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
    await this.process.close();
  }
}

export function createAcpService(options: AcpServiceOptions = {}) {
  return new AcpService(options);
}
