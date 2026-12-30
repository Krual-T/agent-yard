import { outputPreview, type ArtifactNavigation, type OutputFile } from '../outputs/output-types.ts';

export type PanelFileTab = {
  kind: 'file';
  file: OutputFile;
  hostId: string;
  root: string;
  isPreview: boolean;
  dirty?: boolean;
  showTree?: boolean;
  locateNonce: number;
};

export interface PersistedPanelFileTab {
  id: string;
  file: OutputFile;
  hostId: string;
  isPreview: boolean;
  showTree?: boolean;
}

export interface OpenFileTabOptions {
  mode?: 'preview' | 'pinned';
  revealTree?: boolean;
  hostId?: string;
  cwd?: string;
  replaceTabId?: string;
  nonce?: number;
}

export interface PanelTabState<TTab extends { id: string; tool: { kind: string } }> {
  tabs: readonly TTab[];
  selectedId?: string;
  activeSurface: 'main' | 'tool';
  tabVisible: boolean;
}

function stripTrailingSlashes(path: string): string {
  if (path === '/') return path;
  const trimmed = path.replace(/\/+$/, '');
  return trimmed || '/';
}

export function normalizeFileTabKey(hostId: string, path: string): string {
  return `${hostId}\0${stripTrailingSlashes(path)}`;
}

export function resolveFileRoot(filePath: string, cwd?: string): string {
  const normalizedPath = stripTrailingSlashes(filePath);
  const normalizedCwd = cwd?.trim() ? stripTrailingSlashes(cwd.trim()) : '';
  if (normalizedCwd && (normalizedPath === normalizedCwd || normalizedPath.startsWith(normalizedCwd + '/'))) {
    return normalizedCwd;
  }
  const separator = normalizedPath.lastIndexOf('/');
  return separator > 0 ? normalizedPath.slice(0, separator) : '/';
}

function fileTool<TTab extends { id: string; tool: { kind: string } }>(tab: TTab): PanelFileTab | undefined {
  return tab.tool.kind === 'file' ? tab.tool as unknown as PanelFileTab : undefined;
}

function withFileTool<TTab extends { id: string; tool: { kind: string } }>(tab: TTab, tool: PanelFileTab): TTab {
  return { ...tab, tool } as unknown as TTab;
}

function updateState<TTab extends { id: string; tool: { kind: string } }>(
  state: PanelTabState<TTab>,
  tabs: readonly TTab[],
  selectedId: string,
): PanelTabState<TTab> {
  return { ...state, tabs, selectedId, tabVisible: true, activeSurface: 'tool' };
}

export function openFileInPanelTabs<TTab extends { id: string; tool: { kind: string } }>(
  state: PanelTabState<TTab>,
  file: OutputFile,
  options: OpenFileTabOptions = {},
  createId: () => string = () => crypto.randomUUID(),
): PanelTabState<TTab> {
  const mode = options.mode ?? 'preview';
  const hostId = options.hostId ?? 'local';
  const root = resolveFileRoot(file.path, options.cwd);
  const key = normalizeFileTabKey(hostId, file.path);
  const existingIndex = state.tabs.findIndex(tab => {
    const tool = fileTool(tab);
    return tool && normalizeFileTabKey(tool.hostId, tool.file.path) === key;
  });

  if (existingIndex >= 0) {
    const existing = state.tabs[existingIndex]!;
    const existingTool = fileTool(existing)!;
    const nextLocateNonce = Math.max(options.nonce ?? 0, existingTool.locateNonce + 1);
    const shouldPin = mode === 'pinned'
      || (existing.id === state.selectedId && state.tabVisible && state.activeSurface === 'tool')
      || existingTool.dirty === true
      || !existingTool.isPreview;
    const updated = withFileTool(existing, {
      ...existingTool,
      file,
      hostId,
      root,
      isPreview: !shouldPin,
      showTree: options.revealTree ? true : existingTool.showTree,
      locateNonce: nextLocateNonce,
    });
    const tabs = state.tabs.slice();
    tabs[existingIndex] = updated;
    return updateState(state, tabs, existing.id);
  }

  const newTool = (id: string, isPreview: boolean): PanelFileTab => ({
    kind: 'file',
    file,
    hostId,
    root,
    isPreview,
    showTree: options.revealTree === true,
    locateNonce: options.nonce ?? Date.now(),
  });

  if (options.replaceTabId) {
    const replaceIndex = state.tabs.findIndex(tab => tab.id === options.replaceTabId
      && (tab.tool.kind === 'files' || tab.tool.kind === 'new'));
    if (replaceIndex >= 0) {
      const id = state.tabs[replaceIndex]!.id;
      const tabs = state.tabs.slice();
      tabs[replaceIndex] = withFileTool(state.tabs[replaceIndex]!, newTool(id, mode === 'preview'));
      return updateState(state, tabs, id);
    }
  }

  if (mode === 'preview') {
    const previewIndex = state.tabs.findIndex(tab => fileTool(tab)?.isPreview === true);
    if (previewIndex >= 0) {
      const previous = state.tabs[previewIndex]!;
      const previousTool = fileTool(previous)!;
      const tabs = state.tabs.slice();
      if (previousTool.dirty === true) {
        tabs[previewIndex] = withFileTool(previous, { ...previousTool, isPreview: false });
        const id = createId();
        tabs.push(withFileTool({ id, tool: { kind: 'file' } } as unknown as TTab, newTool(id, true)));
        return updateState(state, tabs, id);
      }
      tabs[previewIndex] = withFileTool(previous, newTool(previous.id, true));
      return updateState(state, tabs, previous.id);
    }
  }

  const id = createId();
  return updateState(state, [...state.tabs, withFileTool({ id, tool: { kind: 'file' } } as unknown as TTab, newTool(id, mode === 'preview'))], id);
}

export function pinPanelFileTab<TTab extends { id: string; tool: { kind: string } }>(
  tabs: readonly TTab[],
  tabId: string,
): readonly TTab[] {
  return tabs.map(tab => {
    const tool = fileTool(tab);
    return tool && tab.id === tabId && tool.isPreview ? withFileTool(tab, { ...tool, isPreview: false }) : tab;
  });
}

export function markPanelFileTabDirty<TTab extends { id: string; tool: { kind: string } }>(
  tabs: readonly TTab[],
  tabId: string,
  dirty: boolean,
): readonly TTab[] {
  return tabs.map(tab => {
    const tool = fileTool(tab);
    return tool && tab.id === tabId
      ? withFileTool(tab, { ...tool, dirty, ...(dirty ? { isPreview: false } : {}) })
      : tab;
  });
}

const validPreviewKinds = new Set<NonNullable<OutputFile['preview']>>(['html', 'text', 'image', 'office', 'pdf', 'notebook']);

function sanitizeArtifactNavigation(value: unknown): ArtifactNavigation | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Record<string, unknown>;
  if (raw.artifactKind === 'document' && typeof raw.pageNumber === 'number' && Number.isSafeInteger(raw.pageNumber) && raw.pageNumber > 0) {
    return { artifactKind: 'document', pageNumber: raw.pageNumber };
  }
  if (raw.artifactKind === 'presentation') {
    const out: Extract<ArtifactNavigation, { artifactKind: 'presentation' }> = { artifactKind: 'presentation' };
    if (typeof raw.slideNumber === 'number' && Number.isSafeInteger(raw.slideNumber) && raw.slideNumber > 0) out.slideNumber = raw.slideNumber;
    if (typeof raw.slideId === 'string' && raw.slideId) out.slideId = raw.slideId;
    if (typeof raw.objectId === 'string' && raw.objectId) out.objectId = raw.objectId;
    return out;
  }
  if (raw.artifactKind === 'workbook' && typeof raw.sheet === 'string' && raw.sheet) {
    if (typeof raw.range === 'string' && raw.range) {
      return { artifactKind: 'workbook', sheet: raw.sheet, range: raw.range };
    }
    if (typeof raw.objectId === 'string' && raw.objectId) {
      return {
        artifactKind: 'workbook',
        sheet: raw.sheet,
        objectId: raw.objectId,
        ...(typeof raw.objectKind === 'string' && raw.objectKind ? { objectKind: raw.objectKind } : {}),
      };
    }
  }
  return undefined;
}

function sanitizeOutputFile(value: unknown): OutputFile | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Record<string, unknown>;
  if (typeof raw.path !== 'string') return undefined;
  const path = raw.path.trim();
  if (!path || /[\x00-\x1f]/.test(path)) return undefined;
  const fallbackName = path.split('/').filter(Boolean).at(-1) || path;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : fallbackName;
  const preview: OutputFile['preview'] = raw.preview === null
    ? null
    : typeof raw.preview === 'string' && validPreviewKinds.has(raw.preview as NonNullable<OutputFile['preview']>)
      ? raw.preview as OutputFile['preview']
      : outputPreview(name);
  const line = typeof raw.line === 'number' && Number.isSafeInteger(raw.line) && raw.line > 0 ? raw.line : undefined;
  const endLine = line !== undefined && typeof raw.endLine === 'number' && Number.isSafeInteger(raw.endLine) && raw.endLine >= line
    ? raw.endLine
    : undefined;
  const url = typeof raw.url === 'string' && /^https?:\/\//i.test(raw.url) ? raw.url : undefined;
  const artifactRaw = raw.artifact && typeof raw.artifact === 'object' ? raw.artifact as Record<string, unknown> : undefined;
  const artifactTarget = artifactRaw ? sanitizeArtifactNavigation(artifactRaw.target) : undefined;
  const artifact = artifactTarget ? {
    ...(typeof artifactRaw?.label === 'string' && artifactRaw.label ? { label: artifactRaw.label } : {}),
    target: artifactTarget,
  } : undefined;
  return {
    path,
    name,
    preview,
    ...(url ? { url } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(endLine !== undefined ? { endLine } : {}),
    ...(artifact ? { artifact } : {}),
  };
}

export function serializePanelFileTab(id: string, tool: PanelFileTab): PersistedPanelFileTab | undefined {
  const file = sanitizeOutputFile(tool.file);
  if (!file) return undefined;
  return {
    id,
    file,
    hostId: tool.hostId || 'local',
    isPreview: tool.isPreview === true,
    ...(tool.showTree === true ? { showTree: true } : {}),
  };
}

export function restorePanelFileTabs(
  raw: unknown,
  defaultHostId: string,
  cwd?: string,
): Array<{ id: string; tool: PanelFileTab }> {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const seenFileKeys = new Set<string>();
  const restored: Array<{ id: string; tool: PanelFileTab }> = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.id !== 'string' || !record.id || seenIds.has(record.id)) continue;
    const file = sanitizeOutputFile(record.file);
    if (!file) continue;
    const hostId = typeof record.hostId === 'string' && record.hostId.trim() ? record.hostId.trim() : defaultHostId;
    const fileKey = normalizeFileTabKey(hostId, file.path);
    if (seenFileKeys.has(fileKey)) continue;
    seenIds.add(record.id);
    seenFileKeys.add(fileKey);
    restored.push({
      id: record.id,
      tool: {
        kind: 'file',
        file,
        hostId,
        root: resolveFileRoot(file.path, hostId === defaultHostId ? cwd : undefined),
        isPreview: record.isPreview === true,
        showTree: record.showTree === true,
        locateNonce: 0,
      },
    });
  }
  return restored;
}

export function orderRestoredTabs<TTab extends { id: string }>(
  tabs: readonly TTab[],
  tabOrder: unknown,
): TTab[] {
  if (!Array.isArray(tabOrder) || !tabOrder.length) return [...tabs];
  const orderIndex = new Map<string, number>();
  for (const id of tabOrder) {
    if (typeof id === 'string' && !orderIndex.has(id)) orderIndex.set(id, orderIndex.size);
  }
  if (!orderIndex.size) return [...tabs];
  return [...tabs].sort((left, right) => {
    const leftPos = orderIndex.get(left.id);
    const rightPos = orderIndex.get(right.id);
    if (leftPos === undefined && rightPos === undefined) return 0;
    if (leftPos === undefined) return 1;
    if (rightPos === undefined) return -1;
    return leftPos - rightPos;
  });
}

export function syncPanelFileTabRoots<TTab extends { id: string; tool: { kind: string } }>(
  tabs: readonly TTab[],
  hostId: string,
  cwd: string,
): readonly TTab[] {
  if (!cwd.trim()) return tabs;
  let changed = false;
  const next = tabs.map(tab => {
    const tool = fileTool(tab);
    if (!tool || tool.dirty === true || tool.hostId !== hostId) return tab;
    const nextRoot = resolveFileRoot(tool.file.path, cwd);
    if (nextRoot === tool.root) return tab;
    changed = true;
    return withFileTool(tab, { ...tool, root: nextRoot });
  });
  return changed ? next : tabs;
}
