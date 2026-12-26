import type { OutputFile } from '../outputs/output-types.ts';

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
