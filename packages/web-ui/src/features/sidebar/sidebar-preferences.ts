import { record } from '@agent-yard/protocol';
import { compareStartupThreads, type StartupThread } from '@agent-yard/agent-core';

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
