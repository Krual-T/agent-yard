import type { AcpRuntime } from './acp-runtime-types.ts';
import { LocalAcpRuntime } from './acp-local-runtime.ts';
import { readFileSync } from 'node:fs';
import { loadAcpHarnessConfigs } from './acp-harness-config.ts';
export { loadAcpHarnessConfigs } from './acp-harness-config.ts';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_ACP_HARNESS_ID, type AcpHarnessConfig, type AcpHarnessSummary } from '@agent-yard/agent-core';
import type { StartupThread } from '@agent-yard/protocol';
import { AcpService, type AcpChangeEvent, type AcpMcpServerSpec } from './acp-service.ts';
import { AcpStore, type LocalProjectRoot } from './acp-store.ts';
import type { ThreadLineageStore } from '../sidebar/thread-lineage-store.ts';
import { isExecutableAvailable } from './executable.ts';

export { isExecutableAvailable } from './executable.ts';

export interface AcpHarnessRegistryOptions {
  runtime?: AcpRuntime;
  defaultCwd?: string;
  dataDir?: string;
  env?: NodeJS.ProcessEnv;
  harnesses?: readonly AcpHarnessConfig[];
  getProjectRoots?: () => string[];
  getMcpServers?: (sessionId?: string, harnessId?: string) => AcpMcpServerSpec[];
  lineageStore?: ThreadLineageStore;
  geminiDir?: string;
  homeDir?: string;
}

/**
 * Multi-ACP harness registry keyed by `harnessId` (distinct from Codex `providerId`
 * which represents LLM API providers). Harnesses spawn lazily on first use and share
 * a single atomic `AcpStore` (`acp-state.json`).
 */
export class AcpHarnessRegistry {
  readonly runtime: AcpRuntime;
  readonly store: AcpStore;
  readonly defaultCwd: string;
  readonly defaultHarnessId: string;
  private readonly env: NodeJS.ProcessEnv;
  private readonly entries = new Map<string, { config: AcpHarnessConfig; service: AcpService }>();
  private readonly startupChanges: AcpChangeEvent[] = [];
  private readonly changeListeners = new Set<(event: AcpChangeEvent) => void>();

  constructor(options: AcpHarnessRegistryOptions = {}) {
    this.defaultCwd = options.defaultCwd || process.cwd();
    this.env = options.env ?? process.env;
    this.store = new AcpStore(options.dataDir);
    const configs = loadAcpHarnessConfigs(options.dataDir, this.env, options.harnesses);
    if (configs.length === 0) {
      configs.push({
        id: DEFAULT_ACP_HARNESS_ID,
        label: 'Antigravity',
        bin: this.env.AGENTS_ACP_BIN?.trim() || 'agy',
        args: ['acp'],
        enabled: true,
        builtIn: true,
      });
    }
    this.runtime = options.runtime ?? new LocalAcpRuntime({ ...options, harnesses: configs });
    this.defaultHarnessId = configs.some((c) => c.id === DEFAULT_ACP_HARNESS_ID)
      ? DEFAULT_ACP_HARNESS_ID
      : configs[0]!.id;

    for (const config of configs) {
      const mergedEnv = config.env ? { ...this.env, ...config.env } : this.env;
      const service = new AcpService({
        runtime: this.runtime,
        harnessId: config.id,
        harnessLabel: config.label,
        bin: config.bin,
        args: config.args,
        env: mergedEnv,
        defaultCwd: this.defaultCwd,
        store: this.store,
        getProjectRoots: options.getProjectRoots,
        getMcpServers: options.getMcpServers ? (sessionId) => options.getMcpServers!(sessionId, config.id) : undefined,
        lineageStore: options.lineageStore,
        geminiDir: options.geminiDir,
        homeDir:
          options.homeDir ?? (options.geminiDir === undefined ? (options.env ? mergedEnv.HOME : homedir()) : undefined),
      });
      service.onChange((event) => {
        // The daemon handshake may finish before browser notifications are ready.
        if (this.runtime.mode === 'remote' && !this.changeListeners.size && event.kind !== 'sidebar') {
          this.startupChanges.push(event);
          if (this.startupChanges.length > 512) this.startupChanges.shift();
        }
        for (const listener of this.changeListeners) {
          try {
            listener(event);
          } catch {
            /* Listener errors must not break ACP event dispatch. */
          }
        }
      });
      this.entries.set(config.id, { config, service });
    }
  }

  has(harnessId: string): boolean {
    return this.entries.has(this.normalizeHarnessId(harnessId));
  }

  get(harnessId?: string): AcpService {
    const id = this.normalizeHarnessId(harnessId);
    const entry = this.entries.get(id);
    if (!entry) throw new Error(`Unknown ACP harness: ${id}`);
    return entry.service;
  }

  private normalizeHarnessId(harnessId?: string): string {
    const id = harnessId?.trim().toLowerCase() || this.defaultHarnessId;
    if (id === 'agy' && !this.entries.has(id) && this.entries.has(DEFAULT_ACP_HARNESS_ID)) {
      return DEFAULT_ACP_HARNESS_ID;
    }
    return id;
  }

  harnessIds(): string[] {
    return [...this.entries.keys()];
  }

  /** Lightweight non-spawning list of registered harnesses + cached capabilities. */
  listHarnesses(): AcpHarnessSummary[] {
    const out: AcpHarnessSummary[] = [];
    for (const { config } of this.entries.values()) {
      const catalog = this.store.getCatalog(config.id);
      const state = this.runtime.listHarnessStatuses().find((s) => s.id === config.id);
      const running = state?.running ?? false;
      const available = running || isExecutableAvailable(config.bin, this.env);
      out.push({
        id: config.id,
        label: config.label,
        bin: config.bin,
        args: config.args,
        available,
        running,
        ...(config.builtIn ? { builtIn: true } : {}),
        agentInfo: state?.agentInfo ?? null,
        models: catalog?.models ?? [],
        defaultModelId: catalog?.defaultModelId ?? null,
        modes: catalog?.modes ?? [],
        defaultModeId: catalog?.defaultModeId ?? null,
        configOptions: catalog?.configOptions ?? [],
        commands: catalog?.commands ?? [],
        ...(!available ? { error: `Executable not found: ${config.bin}` } : {}),
      });
    }
    return out;
  }

  findSessionHarnessId(sessionId: string): string | null {
    for (const [id, { service }] of this.entries) {
      if (service.getSession(sessionId)) return id;
    }
    const meta = this.store.get(sessionId);
    if (meta?.harnessId) {
      const metaHarnessId = this.normalizeHarnessId(meta.harnessId);
      if (this.entries.has(metaHarnessId)) return metaHarnessId;
    }
    if (meta) return this.defaultHarnessId;
    for (const [id, { service }] of this.entries) {
      if (service.hasSession(sessionId)) return id;
    }
    return null;
  }

  resolveHarnessIdForSession(sessionId: string, hintHarnessId?: string): string {
    if (hintHarnessId) {
      const normalizedHint = this.normalizeHarnessId(hintHarnessId);
      if (this.entries.has(normalizedHint)) return normalizedHint;
    }
    return this.findSessionHarnessId(sessionId) ?? this.defaultHarnessId;
  }

  serviceForSession(sessionId: string, hintHarnessId?: string): AcpService {
    return this.get(this.resolveHarnessIdForSession(sessionId, hintHarnessId));
  }

  setMcpServersProvider(provider: (sessionId?: string, harnessId?: string) => AcpMcpServerSpec[]) {
    for (const [id, { service }] of this.entries) {
      service.setMcpServersProvider((sessionId) => provider(sessionId, id));
    }
  }

  onChange(listener: (event: AcpChangeEvent) => void): () => void {
    this.changeListeners.add(listener);
    for (const event of this.startupChanges.splice(0)) listener(event);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  markSessionsRead(options: { sessionIds?: readonly string[]; harnessId?: string } = {}): {
    updated: number;
    sessionIds: string[];
  } {
    if (Array.isArray(options.sessionIds) && options.sessionIds.length === 0) {
      return { updated: 0, sessionIds: [] };
    }

    if (options.harnessId) {
      const sessionIds = this.get(options.harnessId).markSessionsRead(options.sessionIds);
      return { updated: sessionIds.length, sessionIds };
    }

    if (options.sessionIds !== undefined) {
      const groups = new Map<AcpService, string[]>();
      for (const id of options.sessionIds) {
        if (typeof id !== 'string' || !id.trim()) continue;
        const service = this.serviceForSession(id.trim());
        const group = groups.get(service);
        if (group) group.push(id.trim());
        else groups.set(service, [id.trim()]);
      }
      const sessionIds = [...groups.entries()].flatMap(([service, ids]) => service.markSessionsRead(ids));
      return { updated: sessionIds.length, sessionIds };
    }

    const sessionIds = [...this.entries.values()].flatMap(({ service }) => service.markSessionsRead());
    return { updated: sessionIds.length, sessionIds };
  }

  listSidebarThreads(
    projects: readonly LocalProjectRoot[],
    searchTerm = '',
  ): { threads: StartupThread[]; pinnedIds: string[] } {
    const threads: StartupThread[] = [];
    const seen = new Set<string>();
    const pinnedIds = new Set<string>();
    for (const { service } of this.entries.values()) {
      const part = service.listSidebarThreads(projects, searchTerm);
      for (const thread of part.threads) {
        if (seen.has(thread.id)) continue;
        seen.add(thread.id);
        threads.push(thread);
      }
      for (const id of part.pinnedIds) pinnedIds.add(id);
    }
    threads.sort((a, b) => (b.recencyAt ?? 0) - (a.recencyAt ?? 0));
    return { threads, pinnedIds: [...pinnedIds] };
  }

  /**
   * Non-blocking background sync for available harnesses (default harness + any
   * already-running harnesses) so external CLI/App updates appear in Yard's sidebar
   * and open idle sessions without requiring a manual home-page sync.
   */
  syncAvailableInBackground(minIntervalMs = 10_000): Promise<void> {
    const tasks: Promise<void>[] = [];
    for (const [id, { config, service }] of this.entries) {
      const shouldSync =
        this.runtime.listHarnessStatuses().some((s) => s.id === id && s.running) ||
        (id === this.defaultHarnessId && isExecutableAvailable(config.bin, this.env));
      if (!shouldSync) continue;
      tasks.push(service.syncSessionsIfStale(minIntervalMs).catch(() => {}));
    }
    return Promise.all(tasks).then(() => {});
  }

  async getDaemonStatus() {
    const { mode } = this.runtime;
    const info = this.runtime.connected
      ? await this.runtime.getInfo().catch(() => this.runtime.info)
      : this.runtime.info;
    const connected = this.runtime.connected;
    if (!info)
      return { mode, connected, socketPath: 'socketPath' in this.runtime ? this.runtime.socketPath : undefined };
    const { socketPath, pid, startedAt, protocolVersion, activeTurns, pendingApprovals, loadedSessions } = info;
    let upgradePending = false;
    if (mode === 'remote')
      try {
        upgradePending =
          readFileSync(join(process.cwd(), '.local/acp-daemon.sha256'), 'utf8').trim() !== info.bundleSha256;
      } catch {}
    return {
      mode,
      connected,
      socketPath,
      pid,
      startedAt,
      protocolVersion,
      activeTurns,
      pendingApprovals,
      loadedSessions,
      upgradePending,
    };
  }
  close() {
    return this.disconnect();
  }
  async disconnect() {
    this.changeListeners.clear();
    await Promise.all([...this.entries.values()].map(({ service }) => service.close()));
    await this.runtime.disconnect();
  }
}

export function createAcpHarnessRegistry(options: AcpHarnessRegistryOptions = {}) {
  return new AcpHarnessRegistry(options);
}
