import { existsSync, readFileSync } from 'node:fs';
import { chmod, mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import {
  DEFAULT_ACP_HARNESS_ID,
  type AcpCommandInfo,
  type AcpConfigOption,
  type AcpModeOption,
  type AcpModelOption,
  type AcpPermissionPolicy,
} from '@agent-yard/agent-core';

export interface AcpCatalogCache {
  models: AcpModelOption[];
  modes: AcpModeOption[];
  defaultModelId: string | null;
  defaultModeId: string | null;
  configOptions?: AcpConfigOption[];
  commands?: AcpCommandInfo[];
}

export interface AcpSessionMetadata {
  sessionId: string;
  harnessId?: string;
  cwd?: string;
  title?: string;
  customTitle?: string;
  pinned?: boolean;
  archived?: boolean;
  projectId?: string | null;
  permissionPolicy?: AcpPermissionPolicy;
  updatedAt?: string;
  lastReadAt?: string;
  manualUnread?: boolean;
  forkedFromSessionId?: string;
  parentSessionId?: string;
  sidechat?: boolean;
  turnCount?: number;
}

interface PersistedState {
  version: 1;
  /** Legacy single-harness catalog retained for backward compatibility with older snapshots. */
  catalog?: AcpCatalogCache;
  /** Per-harness cached catalog keyed by `harnessId`. */
  catalogs?: Record<string, AcpCatalogCache>;
  /** Per-harness timestamp of the most recent completed `session/list` sync. */
  lastSyncedAt?: Record<string, string>;
  sessions: Record<string, AcpSessionMetadata>;
}

export interface LocalProjectRoot {
  id: string;
  roots: readonly string[];
}

function normalizePath(value: string): string {
  const resolved = resolve(value);
  return resolved.length > 1 && resolved.endsWith('/') ? resolved.slice(0, -1) : resolved;
}

function normalizeCatalog(raw: unknown): AcpCatalogCache | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<AcpCatalogCache>;
  if (!Array.isArray(obj.models) || !Array.isArray(obj.modes)) return null;
  return {
    models: obj.models,
    modes: obj.modes,
    defaultModelId: typeof obj.defaultModelId === 'string' ? obj.defaultModelId : null,
    defaultModeId: typeof obj.defaultModeId === 'string' ? obj.defaultModeId : null,
    ...(Array.isArray(obj.configOptions) ? { configOptions: obj.configOptions } : {}),
    ...(Array.isArray(obj.commands) ? { commands: obj.commands } : {}),
  };
}

/** Longest normalized root-path prefix match against local Yard projects. */
export function matchProjectForCwd(cwd: string | undefined, projects: readonly LocalProjectRoot[]): string | null {
  if (!cwd || !cwd.startsWith('/')) return null;
  const target = normalizePath(cwd);
  let bestId: string | null = null;
  let bestLength = -1;
  for (const project of projects) {
    for (const root of project.roots) {
      if (!root || !root.startsWith('/')) continue;
      const normalized = normalizePath(root);
      const matches = target === normalized || target.startsWith(normalized === '/' ? '/' : normalized + '/');
      if (matches && normalized.length > bestLength) {
        bestLength = normalized.length;
        bestId = project.id;
      }
    }
  }
  return bestId;
}

/** Lightweight persistent metadata store for ACP sessions in Yard's dataDir. */
export class AcpStore {
  private readonly filePath: string | null;
  private readonly sessions = new Map<string, AcpSessionMetadata>();
  private readonly catalogs = new Map<string, AcpCatalogCache>();
  private readonly lastSyncedAt = new Map<string, string>();
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(dataDir?: string) {
    this.filePath = dataDir ? join(dataDir, 'acp-state.json') : null;
    this.loadSync();
  }

  private loadSync() {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<PersistedState>;
      const legacyCatalog = normalizeCatalog(raw?.catalog);
      if (legacyCatalog) {
        this.catalogs.set(DEFAULT_ACP_HARNESS_ID, legacyCatalog);
      }
      if (raw?.catalogs && typeof raw.catalogs === 'object' && !Array.isArray(raw.catalogs)) {
        for (const [harnessId, entry] of Object.entries(raw.catalogs)) {
          const parsed = normalizeCatalog(entry);
          if (harnessId && parsed) this.catalogs.set(harnessId, parsed);
        }
      }
      if (raw?.lastSyncedAt && typeof raw.lastSyncedAt === 'object' && !Array.isArray(raw.lastSyncedAt)) {
        for (const [harnessId, iso] of Object.entries(raw.lastSyncedAt)) {
          if (harnessId && typeof iso === 'string' && iso.trim()) {
            this.lastSyncedAt.set(harnessId, iso.trim());
          }
        }
      }
      const entries = raw?.sessions;
      if (!entries || typeof entries !== 'object') return;
      for (const [id, value] of Object.entries(entries)) {
        if (!value || typeof value !== 'object') continue;
        const sessionId = typeof value.sessionId === 'string' && value.sessionId ? value.sessionId : id;
        const policy = value.permissionPolicy === 'ask' || value.permissionPolicy === 'accept-edits' || value.permissionPolicy === 'full-access'
          ? value.permissionPolicy : undefined;
        this.sessions.set(sessionId, {
          sessionId,
          ...(typeof value.harnessId === 'string' && value.harnessId.trim() ? { harnessId: value.harnessId.trim() } : {}),
          ...(typeof value.cwd === 'string' ? { cwd: value.cwd } : {}),
          ...(typeof value.title === 'string' ? { title: value.title } : {}),
          ...(typeof value.customTitle === 'string' ? { customTitle: value.customTitle } : {}),
          ...(typeof value.pinned === 'boolean' ? { pinned: value.pinned } : {}),
          ...(typeof value.archived === 'boolean' ? { archived: value.archived } : {}),
          ...(value.projectId === null || typeof value.projectId === 'string' ? { projectId: value.projectId } : {}),
          ...(policy ? { permissionPolicy: policy } : {}),
          ...(typeof value.updatedAt === 'string' ? { updatedAt: value.updatedAt } : {}),
          ...(typeof value.lastReadAt === 'string' ? { lastReadAt: value.lastReadAt } : {}),
          ...(typeof value.manualUnread === 'boolean' ? { manualUnread: value.manualUnread } : {}),
          ...(typeof value.forkedFromSessionId === 'string' && value.forkedFromSessionId.trim()
            ? { forkedFromSessionId: value.forkedFromSessionId.trim() }
            : {}),
          ...(typeof value.parentSessionId === 'string' && value.parentSessionId.trim()
            ? { parentSessionId: value.parentSessionId.trim() }
            : {}),
          ...(typeof value.sidechat === 'boolean' ? { sidechat: value.sidechat } : {}),
          ...(typeof value.turnCount === 'number' && Number.isFinite(value.turnCount) ? { turnCount: value.turnCount } : {}),
        });
      }
    } catch {
      // Ignore corrupt/unreadable state file rather than blocking host startup.
    }
  }

  getCatalog(harnessId = DEFAULT_ACP_HARNESS_ID): AcpCatalogCache | null {
    return this.catalogs.get(harnessId) ?? null;
  }

  setCatalog(catalog: AcpCatalogCache, harnessId = DEFAULT_ACP_HARNESS_ID): void {
    this.catalogs.set(harnessId, catalog);
    this.scheduleSave();
  }

  getLastSyncedAt(harnessId = DEFAULT_ACP_HARNESS_ID): string | null {
    return this.lastSyncedAt.get(harnessId) ?? null;
  }

  setLastSyncedAt(iso: string, harnessId = DEFAULT_ACP_HARNESS_ID): void {
    if (!iso.trim()) return;
    this.lastSyncedAt.set(harnessId, iso.trim());
    this.scheduleSave();
  }

  get(sessionId: string): AcpSessionMetadata | undefined {
    return this.sessions.get(sessionId);
  }

  remove(sessionId: string): boolean {
    const existed = this.sessions.delete(sessionId);
    if (existed) this.scheduleSave();
    return existed;
  }

  list(): AcpSessionMetadata[] {
    return [...this.sessions.values()];
  }

  listByHarness(harnessId: string): AcpSessionMetadata[] {
    return [...this.sessions.values()].filter(meta => (meta.harnessId ?? DEFAULT_ACP_HARNESS_ID) === harnessId);
  }

  upsert(sessionId: string, patch: Partial<Omit<AcpSessionMetadata, 'sessionId'>>): AcpSessionMetadata {
    const existing = this.sessions.get(sessionId) ?? { sessionId };
    const next: AcpSessionMetadata = {
      ...existing,
      ...(patch.harnessId !== undefined ? { harnessId: patch.harnessId } : {}),
      ...(patch.cwd !== undefined ? { cwd: patch.cwd } : {}),
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.customTitle !== undefined ? { customTitle: patch.customTitle } : {}),
      ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
      ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
      ...(patch.projectId !== undefined ? { projectId: patch.projectId } : {}),
      ...(patch.permissionPolicy !== undefined ? { permissionPolicy: patch.permissionPolicy } : {}),
      ...(patch.updatedAt !== undefined ? { updatedAt: patch.updatedAt } : {}),
      ...(patch.lastReadAt !== undefined ? { lastReadAt: patch.lastReadAt } : {}),
      ...(patch.manualUnread !== undefined ? { manualUnread: patch.manualUnread } : {}),
      ...(patch.forkedFromSessionId !== undefined ? { forkedFromSessionId: patch.forkedFromSessionId } : {}),
      ...(patch.parentSessionId !== undefined ? { parentSessionId: patch.parentSessionId } : {}),
      ...(patch.sidechat !== undefined ? { sidechat: patch.sidechat } : {}),
      ...(patch.turnCount !== undefined ? { turnCount: patch.turnCount } : {}),
    };
    this.sessions.set(sessionId, next);
    this.scheduleSave();
    return next;
  }

  private scheduleSave() {
    if (!this.filePath) return;
    const targetPath = this.filePath;
    const defaultCatalog = this.catalogs.get(DEFAULT_ACP_HARNESS_ID);
    const snapshot: PersistedState = {
      version: 1,
      ...(defaultCatalog ? { catalog: defaultCatalog } : {}),
      ...(this.catalogs.size ? { catalogs: Object.fromEntries(this.catalogs.entries()) } : {}),
      ...(this.lastSyncedAt.size ? { lastSyncedAt: Object.fromEntries(this.lastSyncedAt.entries()) } : {}),
      sessions: Object.fromEntries(this.sessions.entries()),
    };
    const body = JSON.stringify(snapshot, null, 2) + '\n';
    this.writeQueue = this.writeQueue.catch(() => {}).then(async () => {
      await mkdir(dirname(targetPath), { recursive: true });
      const tmp = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(tmp, body, { mode: 0o600 });
      await rename(tmp, targetPath);
      await chmod(targetPath, 0o600).catch(() => {});
    });
  }

  async flush(): Promise<void> {
    await this.writeQueue.catch(() => {});
  }
}
