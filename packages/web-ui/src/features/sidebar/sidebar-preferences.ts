import { record } from '@agent-yard/protocol';
import { compareStartupThreads, DEFAULT_ACP_HARNESS_ID, type StartupThread } from '@agent-yard/agent-core';

import { workspaceThreadRoute } from '../../platform/history-startup.ts';

export const hiddenProjectsKey = 'sidebar-hidden-projects-v1';
export function projectVisibility(atoms: Record<string, unknown>, projects: readonly {hostId: string; id: string; pinned?: boolean}[]) {
  const saved = atoms[hiddenProjectsKey];
  const hidden = new Set(Array.isArray(saved) ? saved.filter((key): key is string => typeof key === 'string') : []);
  const pinned = new Set(projects.filter(p => p.pinned).map(p => workspaceThreadRoute(p.hostId, p.id)));
  const visible = (hostId: string, id: string | null) => !id || !hidden.has(workspaceThreadRoute(hostId, id));
  const inRecents = ({ hostId, projectId }: { hostId: string; projectId: string | null }) =>
    !projectId || (visible(hostId, projectId) && atoms['sidebar-keep-projects-in-recent-v1'] !== false &&
      !pinned.has(workspaceThreadRoute(hostId, projectId)));
  return { hidden, visible, inRecents };
}

export const providerFilterKey = 'sidebar-provider-filter-v1';

function selectedProviders(value: unknown): string[] {
  if (typeof value === 'string') return value ? [value] : [];
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry !== '') : [];
}

/** Per-project model provider filter, stored as project route -> selected provider IDs.
 * A single provider ID saved by the first version is read as a one-item selection. */
export function providerFilterFor(atoms: Record<string, unknown>, hostId: string, projectId: string): string[] {
  return selectedProviders(record(atoms[providerFilterKey])[workspaceThreadRoute(hostId, projectId)]);
}

export function matchesProviderFilter(filters: Record<string, unknown>, thread: {
  hostId: string;
  projectId: string | null;
  modelProvider?: string;
  engine?: 'codex' | 'acp';
  harnessId?: string;
}) {
  if (!thread.projectId) return true;
  const selected = selectedProviders(filters[workspaceThreadRoute(thread.hostId, thread.projectId)]);
  if (!selected.length) return true;
  const selectedLower = selected.map(value => value.toLowerCase());
  if (thread.engine === 'acp') {
    if (!thread.harnessId) return false;
    const harness = thread.harnessId.toLowerCase();
    return selectedLower.includes(harness) || selectedLower.includes(`acp:${harness}`);
  }
  if (!thread.modelProvider) {
    if (selectedLower.includes('codex')) return true;
    const onlyAcpFilters = selectedLower.every(value => value.startsWith('acp:') || value === DEFAULT_ACP_HARNESS_ID);
    return !onlyAcpFilters;
  }
  const providers = new Set([thread.modelProvider.toLowerCase()]);
  if (thread.engine === 'codex') providers.add('codex');
  return selectedLower.some(value => providers.has(value));
}

export type SidebarOrganization = 'project' | 'connection' | 'list';
export const projectExpandedKey = (id: string) => 'sidebar-project-expanded-v1-codex:' + id;

export function sidebarPreferences(atoms: Record<string, unknown>) {
  const organize = atoms['sidebar-organize-mode-v1'];
  return {
    organize: organize === 'connection' || organize === 'list' ? organize : 'project' as SidebarOrganization,
    keepProjectsInRecents: atoms['sidebar-keep-projects-in-recent-v1'] !== false,
    projectsExpanded: atoms['sidebar-project-list-expanded-v1'] !== false,
    collapsed: record(atoms['sidebar-collapsed-sections-v1']),
  };
}

export function sortSidebarThreads<T extends StartupThread>(threads: readonly T[]): T[] {
  return [...threads].sort(compareStartupThreads);
}

/** Replace the visible order while retaining unloaded identities in their slots. */
export function reorderSidebarItems(stored: readonly string[], visible: readonly string[], moved: string, before?: string) {
  const ordered = [...new Set(visible)].filter(id => id !== moved);
  const index = before ? ordered.indexOf(before) : -1;
  ordered.splice(index < 0 ? ordered.length : index, 0, moved);
  const visibleIds = new Set(visible);
  let next = 0;
  return [...new Set([...stored.map(id => visibleIds.has(id) ? ordered[next++] : id).filter((id): id is string => !!id), ...ordered.slice(next)])];
}

export function isTransientHostConnectionMessage(message: string | undefined): boolean {
  return message === 'The host connection closed.' ||
    message === 'The host connection is closed.' ||
    message === '无法连接工作台宿主';
}

export function clearTransientHostConnectionError(previous: string | undefined): string | undefined {
  return isTransientHostConnectionMessage(previous) ? undefined : previous;
}
