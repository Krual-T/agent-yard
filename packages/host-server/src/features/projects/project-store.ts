import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { record } from '@agent-yard/protocol';
import type { ObjectValue, SidebarProject } from '@agent-yard/protocol';

const PROJECTS_FILENAME = 'yard-projects.json';
const METADATA_LEGACY_IDS = 'yard.legacyProjectIds';
const METADATA_APPEARANCE = 'yard.projectAppearance';
const METADATA_THREAD_ORDER = 'yard.projectThreadOrder';
const METADATA_PINNED = 'yard.projectPinned';

export interface YardProjectRecord {
  id: string;
  name: string;
  hostId: string;
  rootPaths: string[];
  order: number;
  pinned?: boolean;
  appearance?: unknown;
  threadOrder?: string[];
  legacyIds?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface YardProjectsFile {
  version: 1;
  seededFromHosts: string[];
  deletedBackendIds?: string[];
  projects: YardProjectRecord[];
}

export interface ProjectStoreOptions {
  dataDir: string;
  initialGlobals?: ObjectValue;
  publish?: (message: unknown) => void;
}

export type ProjectStore = Awaited<ReturnType<typeof createProjectStore>>;

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))];
}

function parseJson(value: string | undefined): unknown {
  if (value === undefined) return undefined;
  try { return JSON.parse(value); } catch { return undefined; }
}

function normalizeRoot(path: string): string {
  const trimmed = path.trim();
  if (trimmed.length > 1 && (trimmed.endsWith('/') || trimmed.endsWith('\\'))) {
    return trimmed.replace(/[/\\]+$/, '');
  }
  return trimmed;
}

function equalJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function seedFromGlobals(globals: ObjectValue): YardProjectRecord[] {
  const projects: YardProjectRecord[] = [];
  const appearances = record(globals['project-appearances']);
  const threadOrders = record(globals['sidebar-project-thread-orders']);
  const pinnedIds = new Set(uniqueStrings(globals['pinned-project-ids']));
  const orderList = uniqueStrings(globals['project-order']);
  const orderIndex = new Map<string, number>(orderList.map((id, idx) => [id, idx]));
  const now = Date.now();

  for (const [id, raw] of Object.entries(record(globals['local-projects']))) {
    const obj = record(raw);
    if (obj.projectOrigin === 'chatgpt') continue;
    const roots = uniqueStrings(obj.rootPaths);
    const rootPaths = roots.length ? roots : [id];
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : basename(rootPaths[0]!) || id;
    const threadOrder = uniqueStrings(threadOrders[id]);
    projects.push({
      id,
      name,
      hostId: 'local',
      rootPaths,
      order: orderIndex.get(id) ?? projects.length + 10_000,
      ...(pinnedIds.has(id) ? { pinned: true } : {}),
      ...(appearances[id] !== undefined ? { appearance: appearances[id] } : {}),
      ...(threadOrder.length ? { threadOrder } : {}),
      createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : now,
      updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : now,
    });
  }

  const remoteRaw = Array.isArray(globals['remote-projects']) ? globals['remote-projects'] : [];
  for (const raw of remoteRaw) {
    const obj = record(raw);
    const id = typeof obj.id === 'string' ? obj.id : '';
    const hostId = typeof obj.hostId === 'string' ? obj.hostId : '';
    if (!id || !hostId) continue;
    const roots = uniqueStrings(obj.rootPaths);
    const fallbackPath = typeof obj.remotePath === 'string' && obj.remotePath.trim() ? [obj.remotePath.trim()] : [];
    const rootPaths = roots.length ? roots : fallbackPath;
    if (!rootPaths.length) continue;
    const name = typeof obj.label === 'string' && obj.label.trim()
      ? obj.label.trim()
      : typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : basename(rootPaths[0]!) || id;
    const threadOrder = uniqueStrings(threadOrders[id]);
    projects.push({
      id,
      name,
      hostId,
      rootPaths,
      order: orderIndex.get(id) ?? projects.length + 10_000,
      ...(pinnedIds.has(id) ? { pinned: true } : {}),
      ...(appearances[id] !== undefined ? { appearance: appearances[id] } : {}),
      ...(threadOrder.length ? { threadOrder } : {}),
      createdAt: now,
      updatedAt: now,
    });
  }

  projects.sort((a, b) => a.order - b.order);
  return projects.map((project, idx) => ({ ...project, order: idx }));
}

function normalizeLoadedFile(raw: unknown): YardProjectsFile | null {
  const obj = record(raw);
  if (obj.version !== 1 || !Array.isArray(obj.projects)) return null;
  const seededFromHosts = uniqueStrings(obj.seededFromHosts);
  const projects: YardProjectRecord[] = [];
  const now = Date.now();
  for (const item of obj.projects) {
    const entry = record(item);
    const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : '';
    const hostId = typeof entry.hostId === 'string' && entry.hostId.trim() ? entry.hostId.trim() : '';
    const rootPaths = uniqueStrings(entry.rootPaths);
    if (!id || !hostId || !rootPaths.length) continue;
    const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : basename(rootPaths[0]!) || id;
    const legacyIds = uniqueStrings(entry.legacyIds).filter(alias => alias !== id);
    const threadOrder = uniqueStrings(entry.threadOrder);
    projects.push({
      id,
      name,
      hostId,
      rootPaths,
      order: typeof entry.order === 'number' && Number.isFinite(entry.order) ? entry.order : projects.length,
      ...(entry.pinned === true ? { pinned: true } : {}),
      ...(entry.appearance !== undefined ? { appearance: entry.appearance } : {}),
      ...(threadOrder.length ? { threadOrder } : {}),
      ...(legacyIds.length ? { legacyIds } : {}),
      createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : now,
      updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : now,
    });
  }
  projects.sort((a, b) => a.order - b.order);
  return {
    version: 1,
    seededFromHosts,
    ...(uniqueStrings(obj.deletedBackendIds).length ? { deletedBackendIds: uniqueStrings(obj.deletedBackendIds) } : {}),
    projects: projects.map((project, idx) => ({ ...project, order: idx })),
  };
}

/**
 * First-class, engine-agnostic project registry owned by Agent Yard (`yard-projects.json`).
 * Local and remote SSH projects share one unified schema and one persistence file;
 * Codex and ACP backends attach conversations to Yard projects rather than owning them.
 */
export async function createProjectStore(options: ProjectStoreOptions) {
  const filePath = join(options.dataDir, PROJECTS_FILENAME);
  let persistedExists = false;
  let data: YardProjectsFile = { version: 1, seededFromHosts: [], projects: [] };

  try {
    const raw = JSON.parse(await readFile(filePath, 'utf8'));
    const loaded = normalizeLoadedFile(raw);
    if (loaded) {
      data = loaded;
      persistedExists = true;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

  if (!persistedExists && options.initialGlobals) {
    data.projects = seedFromGlobals(options.initialGlobals);
  }

  let writeQueue = Promise.resolve();
  async function persist(): Promise<void> {
    const snapshot = JSON.stringify(data, null, 2) + '\n';
    const next = writeQueue.catch(() => {}).then(async () => {
      await mkdir(options.dataDir, { recursive: true });
      const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(tmp, snapshot, { mode: 0o600 });
      await rename(tmp, filePath);
    });
    writeQueue = next;
    return next;
  }

  if (!persistedExists && data.projects.length > 0) {
    await persist();
  }

  function reindex() {
    data.projects.sort((a, b) => a.order - b.order);
    data.projects.forEach((project, idx) => { project.order = idx; });
  }

  function findRecord(projectId: string, hostId?: string): YardProjectRecord | undefined {
    return data.projects.find(project => {
      if (hostId !== undefined && project.hostId !== hostId) return false;
      return project.id === projectId || Boolean(project.legacyIds?.includes(projectId));
    });
  }

  function listAll(): YardProjectRecord[] {
    return data.projects.map(project => ({ ...project, rootPaths: [...project.rootPaths] }));
  }

  function listForHost(hostId: string): YardProjectRecord[] {
    return data.projects
      .filter(project => project.hostId === hostId)
      .map(project => ({ ...project, rootPaths: [...project.rootPaths] }));
  }

  function resolveId(projectId: string, hostId?: string): string | undefined {
    return findRecord(projectId, hostId)?.id;
  }

  function hasSeededHost(hostId: string): boolean {
    return data.seededFromHosts.includes(hostId);
  }

  async function ingestBackendProjects(hostId: string, backendProjects: readonly SidebarProject[], markSeeded = false): Promise<boolean> {
    if (markSeeded && data.seededFromHosts.includes(hostId)) return false;
    const deleted = new Set(data.deletedBackendIds ?? []);
    let changed = false;
    const now = Date.now();
    for (const bp of backendProjects) {
      if (deleted.has(bp.id)) continue;
      const roots = uniqueStrings(bp.roots?.map(r => r.path));
      if (!roots.length) continue;
      const legacyFromMeta = uniqueStrings(parseJson(bp.metadata?.[METADATA_LEGACY_IDS]));
      const normPrimary = normalizeRoot(roots[0]!);
      const existing = data.projects.find(p =>
        p.hostId === hostId && (
          p.id === bp.id ||
          Boolean(p.legacyIds?.includes(bp.id)) ||
          legacyFromMeta.some(alias => p.id === alias || Boolean(p.legacyIds?.includes(alias))) ||
          p.rootPaths.some(r => normalizeRoot(r) === normPrimary)
        )
      );
      if (existing) {
        const mergedAliases = [...new Set([
          ...(existing.legacyIds ?? []),
          ...legacyFromMeta,
          ...(existing.id !== bp.id ? [bp.id] : []),
        ])].filter(alias => alias !== existing.id);
        if (!equalJson(mergedAliases, existing.legacyIds ?? [])) {
          existing.legacyIds = mergedAliases.length ? mergedAliases : undefined;
          changed = true;
        }
        continue;
      }
      const appearance = parseJson(bp.metadata?.[METADATA_APPEARANCE]);
      const threadOrder = uniqueStrings(parseJson(bp.metadata?.[METADATA_THREAD_ORDER]));
      const pinned = parseJson(bp.metadata?.[METADATA_PINNED]) === true;
      data.projects.push({
        id: bp.id,
        name: bp.name?.trim() || basename(roots[0]!) || bp.id,
        hostId,
        rootPaths: roots,
        order: data.projects.length,
        ...(pinned ? { pinned: true } : {}),
        ...(appearance !== undefined ? { appearance } : {}),
        ...(threadOrder.length ? { threadOrder } : {}),
        ...(legacyFromMeta.length ? { legacyIds: legacyFromMeta.filter(a => a !== bp.id) } : {}),
        createdAt: typeof bp.createdAt === 'number' && bp.createdAt > 0 ? bp.createdAt * 1000 : now,
        updatedAt: typeof bp.updatedAt === 'number' && bp.updatedAt > 0 ? bp.updatedAt * 1000 : now,
      });
      changed = true;
    }
    if (markSeeded) {
      data.seededFromHosts.push(hostId);
    }
    if (changed || markSeeded) {
      reindex();
      await persist();
    }
    return changed;
  }

  /**
   * One-time read-only import of existing Codex projects for a host.
   * Subsequent CRUD operations stay exclusively in Yard's ProjectStore.
   */
  async function seedFromBackend(hostId: string, backendProjects: readonly SidebarProject[]): Promise<boolean> {
    return ingestBackendProjects(hostId, backendProjects, true);
  }

  async function addProject(hostId: string, name: string, rootPath: string, key?: string): Promise<YardProjectRecord> {
    const id = key ? `yard-sidebar-project:${key}` : `yard-project:${randomUUID()}`;
    const existingById = findRecord(id, hostId);
    if (existingById) return { ...existingById, rootPaths: [...existingById.rootPaths] };
    const cleanRoot = rootPath.trim();
    const cleanName = name.trim() || basename(cleanRoot) || id;
    const now = Date.now();
    const created: YardProjectRecord = {
      id,
      name: cleanName,
      hostId,
      rootPaths: [cleanRoot],
      order: data.projects.length,
      createdAt: now,
      updatedAt: now,
    };
    data.projects.push(created);
    reindex();
    await persist();
    return { ...created, rootPaths: [...created.rootPaths] };
  }

  async function editProject(hostId: string, projectId: string, update: { name: string; roots?: string[] } | null): Promise<boolean> {
    const target = findRecord(projectId, hostId);
    if (!target) throw new Error('项目不存在：' + projectId);
    if (update === null) {
      const removedIds = [target.id, ...(target.legacyIds ?? [])];
      data.deletedBackendIds = [...new Set([...(data.deletedBackendIds ?? []), ...removedIds])];
      data.projects = data.projects.filter(project => project.id !== target.id);
      reindex();
      await persist();
      return true;
    }
    target.name = update.name.trim() || target.name;
    if (update.roots && update.roots.length > 0) {
      target.rootPaths = uniqueStrings(update.roots);
    }
    target.updatedAt = Date.now();
    await persist();
    return true;
  }

  async function setPinned(hostId: string, projectId: string, pinned: boolean): Promise<void> {
    const target = findRecord(projectId, hostId);
    if (!target) throw new Error('项目不存在：' + projectId);
    if (pinned) target.pinned = true; else delete target.pinned;
    target.updatedAt = Date.now();
    await persist();
  }

  async function setAppearance(hostId: string, projectId: string, appearance: unknown): Promise<void> {
    const target = findRecord(projectId, hostId);
    if (!target) throw new Error('项目不存在：' + projectId);
    if (appearance === undefined || appearance === null) delete target.appearance;
    else target.appearance = appearance;
    target.updatedAt = Date.now();
    await persist();
  }

  async function setThreadOrder(hostId: string, projectId: string, threadOrder: string[] | undefined): Promise<void> {
    const target = findRecord(projectId, hostId);
    if (!target) throw new Error('项目不存在：' + projectId);
    const cleaned = uniqueStrings(threadOrder);
    if (cleaned.length) target.threadOrder = cleaned; else delete target.threadOrder;
    target.updatedAt = Date.now();
    await persist();
  }

  async function setProjectOrder(projectIds: readonly string[]): Promise<void> {
    const resolvedOrder: string[] = [];
    for (const rawId of projectIds) {
      const target = findRecord(rawId);
      if (target && !resolvedOrder.includes(target.id)) resolvedOrder.push(target.id);
    }
    for (const project of data.projects) {
      if (!resolvedOrder.includes(project.id)) resolvedOrder.push(project.id);
    }
    const indexMap = new Map(resolvedOrder.map((id, idx) => [id, idx]));
    for (const project of data.projects) {
      project.order = indexMap.get(project.id) ?? resolvedOrder.length;
    }
    reindex();
    await persist();
  }

  function rootsForHost(hostId: string): string[] {
    return data.projects.filter(project => project.hostId === hostId).flatMap(project => project.rootPaths);
  }

  function localProjectRoots(): Array<{ id: string; roots: string[] }> {
    return data.projects
      .filter(project => project.hostId === 'local')
      .map(project => ({ id: project.id, roots: [...project.rootPaths] }));
  }

  function asSidebarProjects(hostId: string): SidebarProject[] {
    return data.projects
      .filter(project => project.hostId === hostId)
      .map((project, position) => {
        const metadata: Record<string, string> = {};
        if (project.legacyIds?.length) metadata[METADATA_LEGACY_IDS] = JSON.stringify(project.legacyIds);
        if (project.appearance !== undefined) metadata[METADATA_APPEARANCE] = JSON.stringify(project.appearance);
        if (project.threadOrder?.length) metadata[METADATA_THREAD_ORDER] = JSON.stringify(project.threadOrder);
        if (project.pinned) metadata[METADATA_PINNED] = 'true';
        return {
          id: project.id,
          name: project.name,
          roots: project.rootPaths.map(path => ({ path })),
          metadata,
          position,
          createdAt: Math.floor(project.createdAt / 1000),
          updatedAt: Math.floor(project.updatedAt / 1000),
        };
      });
  }

  function toGlobalsProjection(): ObjectValue {
    const localProjects: ObjectValue = {};
    const remoteProjects: ObjectValue[] = [];
    const appearances: ObjectValue = {};
    const threadOrders: ObjectValue = {};
    const pinnedProjectIds: string[] = [];
    const projectOrder: string[] = [];

    for (const project of data.projects) {
      projectOrder.push(project.id);
      if (project.hostId === 'local') {
        localProjects[project.id] = {
          id: project.id,
          name: project.name,
          rootPaths: [...project.rootPaths],
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
        };
      } else {
        remoteProjects.push({
          id: project.id,
          hostId: project.hostId,
          label: project.name,
          remotePath: project.rootPaths[0] ?? '',
          rootPaths: [...project.rootPaths],
        });
      }
      if (project.appearance !== undefined) appearances[project.id] = project.appearance;
      if (project.threadOrder?.length) threadOrders[project.id] = [...project.threadOrder];
      if (project.pinned) pinnedProjectIds.push(project.id);
    }

    return {
      'local-projects': localProjects,
      'remote-projects': remoteProjects,
      'project-order': projectOrder,
      'project-appearances': appearances,
      'pinned-project-ids': pinnedProjectIds,
      'sidebar-project-thread-orders': threadOrders,
    };
  }

  function applyToGlobals(globals: ObjectValue): string[] {
    const projected = toGlobalsProjection();
    const changed = Object.keys(projected).filter(key => !equalJson(projected[key], globals[key]));
    Object.assign(globals, projected);
    if (changed.length) options.publish?.({ type: 'global-state-updated', keys: changed });
    return changed;
  }

  return {
    filePath,
    hasSeededHost,
    seedFromBackend,
    ingestBackendProjects,
    listAll,
    listForHost,
    get: findRecord,
    resolveId,
    addProject,
    editProject,
    setPinned,
    setAppearance,
    setThreadOrder,
    setProjectOrder,
    rootsForHost,
    localProjectRoots,
    asSidebarProjects,
    toGlobalsProjection,
    applyToGlobals,
    flush: () => writeQueue.catch(() => {}),
  };
}
