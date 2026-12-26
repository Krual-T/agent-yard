import { accessSync, constants, existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';
import {
  DEFAULT_ACP_HARNESS_ID,
  type AcpHarnessConfig,
  type AcpHarnessSummary,
} from '@agent-yard/agent-core';
import type { StartupThread } from '@agent-yard/protocol';
import {
  AcpService,
  type AcpChangeEvent,
  type AcpMcpServerSpec,
} from './acp-service.ts';
import { AcpStore, type LocalProjectRoot } from './acp-store.ts';
import type { ThreadLineageStore } from '../sidebar/thread-lineage-store.ts';

const HARNESS_ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const RESERVED_HARNESS_IDS = new Set(['codex', 'all']);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function isExecutableAvailable(bin: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (!bin || !bin.trim()) return false;
  if (isAbsolute(bin) || bin.includes('/')) {
    try {
      accessSync(bin, constants.X_OK);
      return true;
    } catch {
      return false;
    }
  }
  const pathVar = env.PATH ?? '';
  for (const dir of pathVar.split(delimiter)) {
    if (!dir) continue;
    try {
      accessSync(join(dir, bin), constants.X_OK);
      return true;
    } catch {
      // continue searching PATH
    }
  }
  return false;
}

function normalizeHarnessEntry(raw: unknown): AcpHarnessConfig | null {
  const obj = asRecord(raw);
  const id = typeof obj.id === 'string' ? obj.id.trim().toLowerCase() : '';
  if (!id || !HARNESS_ID_RE.test(id) || RESERVED_HARNESS_IDS.has(id)) return null;
  const bin = typeof obj.bin === 'string' ? obj.bin.trim() : '';
  if (!bin) return null;
  const label = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : id;
  const args = Array.isArray(obj.args)
    ? obj.args.filter((a): a is string => typeof a === 'string')
    : [];
  let env: Record<string, string> | undefined;
  if (obj.env && typeof obj.env === 'object' && !Array.isArray(obj.env)) {
    env = {};
    for (const [k, v] of Object.entries(obj.env as Record<string, unknown>)) {
      if (typeof v === 'string') env[k] = v;
    }
  }
  const enabled = obj.enabled !== false;
  return { id, label, bin, args, ...(env ? { env } : {}), enabled };
}

function parseRawHarnessList(parsed: unknown): AcpHarnessConfig[] {
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(asRecord(parsed).harnesses)
      ? asRecord(parsed).harnesses as unknown[]
      : [];
  const out: AcpHarnessConfig[] = [];
  for (const entry of list) {
    const normalized = normalizeHarnessEntry(entry);
    if (normalized) out.push(normalized);
  }
  return out;
}

/**
 * Load configured ACP harnesses in deterministic precedence order:
 * 1. Built-in default `antigravity` (`AGENTS_ACP_BIN` or `agy acp`)
 * 2. Optional `${dataDir}/acp-harnesses.json` (may add new harnesses or override `antigravity`)
 * 3. Optional `AGENTS_ACP_HARNESSES` JSON env var (highest precedence, handy for CI/tests)
 */
export function loadAcpHarnessConfigs(
  dataDir?: string,
  env: NodeJS.ProcessEnv = process.env,
  explicit?: readonly AcpHarnessConfig[],
): AcpHarnessConfig[] {
  const byId = new Map<string, AcpHarnessConfig>();
  byId.set(DEFAULT_ACP_HARNESS_ID, {
    id: DEFAULT_ACP_HARNESS_ID,
    label: 'Antigravity',
    bin: env.AGENTS_ACP_BIN?.trim() || 'agy',
    args: ['acp'],
    enabled: true,
    builtIn: true,
  });

  if (dataDir) {
    const filePath = join(dataDir, 'acp-harnesses.json');
    if (existsSync(filePath)) {
      try {
        const raw = JSON.parse(readFileSync(filePath, 'utf8'));
        for (const item of parseRawHarnessList(raw)) {
          const prev = byId.get(item.id);
          byId.set(item.id, { ...prev, ...item, builtIn: prev?.builtIn });
        }
      } catch {
        // Ignore malformed optional config file rather than blocking host startup.
      }
    }
  }

  if (env.AGENTS_ACP_HARNESSES?.trim()) {
    try {
      const raw = JSON.parse(env.AGENTS_ACP_HARNESSES);
      for (const item of parseRawHarnessList(raw)) {
        const prev = byId.get(item.id);
        byId.set(item.id, { ...prev, ...item, builtIn: prev?.builtIn });
      }
    } catch {
      // Ignore malformed env JSON.
    }
  }

  if (explicit?.length) {
    for (const item of explicit) {
      const normalized = normalizeHarnessEntry(item);
      if (!normalized) continue;
      const prev = byId.get(normalized.id);
      byId.set(normalized.id, { ...prev, ...normalized, builtIn: prev?.builtIn ?? item.builtIn });
    }
  }

  return [...byId.values()].filter(h => h.enabled !== false);
}

export interface AcpHarnessRegistryOptions {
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
  readonly store: AcpStore;
  readonly defaultCwd: string;
  readonly defaultHarnessId: string;
  private readonly env: NodeJS.ProcessEnv;
  private readonly entries = new Map<string, { config: AcpHarnessConfig; service: AcpService }>();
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
    this.defaultHarnessId = configs.some(c => c.id === DEFAULT_ACP_HARNESS_ID)
      ? DEFAULT_ACP_HARNESS_ID
      : configs[0]!.id;

    for (const config of configs) {
      const mergedEnv = config.env ? { ...this.env, ...config.env } : this.env;
      const service = new AcpService({
        harnessId: config.id,
        harnessLabel: config.label,
        bin: config.bin,
        args: config.args,
        env: mergedEnv,
        defaultCwd: this.defaultCwd,
        store: this.store,
        getProjectRoots: options.getProjectRoots,
        getMcpServers: options.getMcpServers
          ? sessionId => options.getMcpServers!(sessionId, config.id)
          : undefined,
        lineageStore: options.lineageStore,
        geminiDir: options.geminiDir,
        homeDir: options.homeDir ?? (options.geminiDir === undefined ? (options.env ? mergedEnv.HOME : homedir()) : undefined),
      });
      service.onChange(event => {
        for (const listener of this.changeListeners) {
          try { listener(event); } catch { /* Listener errors must not break ACP event dispatch. */ }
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
    for (const { config, service } of this.entries.values()) {
      const catalog = this.store.getCatalog(config.id);
      const running = service.process.isRunning;
      const available = running || isExecutableAvailable(config.bin, this.env);
      out.push({
        id: config.id,
        label: config.label,
        bin: config.bin,
        args: config.args,
        available,
        running,
        ...(config.builtIn ? { builtIn: true } : {}),
        agentInfo: service.process.initializeResult?.agentInfo ?? null,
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
      service.setMcpServersProvider(sessionId => provider(sessionId, id));
    }
  }

  onChange(listener: (event: AcpChangeEvent) => void): () => void {
    this.changeListeners.add(listener);
    return () => { this.changeListeners.delete(listener); };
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

  listSidebarThreads(projects: readonly LocalProjectRoot[], searchTerm = ''): { threads: StartupThread[]; pinnedIds: string[] } {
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
      const shouldSync = service.process.isRunning
        || (id === this.defaultHarnessId && isExecutableAvailable(config.bin, this.env));
      if (!shouldSync) continue;
      tasks.push(service.syncSessionsIfStale(minIntervalMs).catch(() => {}));
    }
    return Promise.all(tasks).then(() => {});
  }

  async close() {
    this.changeListeners.clear();
    await Promise.all([...this.entries.values()].map(({ service }) => service.close()));
  }
}

export function createAcpHarnessRegistry(options: AcpHarnessRegistryOptions = {}) {
  return new AcpHarnessRegistry(options);
}
