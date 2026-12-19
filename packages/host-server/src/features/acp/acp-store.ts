import { existsSync, readFileSync } from 'node:fs';
import { chmod, mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { AcpCommandInfo, AcpConfigOption, AcpModeOption, AcpModelOption, AcpPermissionPolicy } from '@agent-yard/agent-core';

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
  cwd?: string;
  title?: string;
  customTitle?: string;
  pinned?: boolean;
  archived?: boolean;
  projectId?: string | null;
  permissionPolicy?: AcpPermissionPolicy;
  updatedAt?: string;
}

interface PersistedState {
  version: 1;
  catalog?: AcpCatalogCache;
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
  private catalog: AcpCatalogCache | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(dataDir?: string) {
    this.filePath = dataDir ? join(dataDir, 'acp-state.json') : null;
    this.loadSync();
  }

  private loadSync() {
    if (!this.filePath || !existsSync(this.filePath)) return;
    try {
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<PersistedState>;
      if (raw?.catalog && Array.isArray(raw.catalog.models) && Array.isArray(raw.catalog.modes)) {
        this.catalog = {
          models: raw.catalog.models,
          modes: raw.catalog.modes,
          defaultModelId: typeof raw.catalog.defaultModelId === 'string' ? raw.catalog.defaultModelId : null,
          defaultModeId: typeof raw.catalog.defaultModeId === 'string' ? raw.catalog.defaultModeId : null,
          ...(Array.isArray(raw.catalog.configOptions) ? { configOptions: raw.catalog.configOptions } : {}),
          ...(Array.isArray(raw.catalog.commands) ? { commands: raw.catalog.commands } : {}),
        };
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
          ...(typeof value.cwd === 'string' ? { cwd: value.cwd } : {}),
          ...(typeof value.title === 'string' ? { title: value.title } : {}),
          ...(typeof value.customTitle === 'string' ? { customTitle: value.customTitle } : {}),
          ...(typeof value.pinned === 'boolean' ? { pinned: value.pinned } : {}),
          ...(typeof value.archived === 'boolean' ? { archived: value.archived } : {}),
          ...(value.projectId === null || typeof value.projectId === 'string' ? { projectId: value.projectId } : {}),
          ...(policy ? { permissionPolicy: policy } : {}),
          ...(typeof value.updatedAt === 'string' ? { updatedAt: value.updatedAt } : {}),
        });
      }
    } catch {
      // Ignore corrupt/unreadable state file rather than blocking host startup.
    }
  }

  getCatalog(): AcpCatalogCache | null {
    return this.catalog;
  }

  setCatalog(catalog: AcpCatalogCache): void {
    this.catalog = catalog;
    this.scheduleSave();
  }

  get(sessionId: string): AcpSessionMetadata | undefined {
    return this.sessions.get(sessionId);
  }

  list(): AcpSessionMetadata[] {
    return [...this.sessions.values()];
  }

  upsert(sessionId: string, patch: Partial<Omit<AcpSessionMetadata, 'sessionId'>>): AcpSessionMetadata {
    const existing = this.sessions.get(sessionId) ?? { sessionId };
    const next: AcpSessionMetadata = {
      ...existing,
      ...(patch.cwd !== undefined ? { cwd: patch.cwd } : {}),
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.customTitle !== undefined ? { customTitle: patch.customTitle } : {}),
      ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
      ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
      ...(patch.projectId !== undefined ? { projectId: patch.projectId } : {}),
      ...(patch.permissionPolicy !== undefined ? { permissionPolicy: patch.permissionPolicy } : {}),
      ...(patch.updatedAt !== undefined ? { updatedAt: patch.updatedAt } : {}),
    };
    this.sessions.set(sessionId, next);
    this.scheduleSave();
    return next;
  }

  private scheduleSave() {
    if (!this.filePath) return;
    const targetPath = this.filePath;
    const snapshot: PersistedState = {
      version: 1,
      ...(this.catalog ? { catalog: this.catalog } : {}),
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
