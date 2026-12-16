import type { ProjectColor, ThreadResponse } from '@agent-yard/protocol';
import { requestHostFetch } from '../../platform/host-transport-browser.ts';
import { record } from '@agent-yard/protocol';
import { request, sendHostMessage } from '../../platform/host.ts';

const fetch = <T,>(method: string, params: Record<string, unknown>) =>
  requestHostFetch<T>(method, params, typeof params.hostId === 'string' ? params.hostId : 'local');

export async function markSidebarThread(threadId: string, hostId: string, unread: boolean) {
  const { thread, readState } = await request<ThreadResponse>('thread/read', { threadId, includeTurns: false }, { hostId });
  if (thread.id !== threadId || !readState) throw new Error('This host has not provided read receipts. Refresh the chat and try again.');
  if ((readState.firstUnread != null) === unread) return;
  await request('thread/readState/update', { threadId, expectedRevision: readState.revision,
    operation: { type: unread ? 'unread' : 'read' } }, { hostId });
}

export const moveSidebarThreadProject = (threadId: string, hostId: string, projectId: string | null) =>
  fetch('thread-projects', { operation: 'setMembership', value: { threadId, hostId, projectless: projectId === null,
    assignment: projectId === null ? null : hostId === 'local' ? { projectKind: 'local', projectId } : { projectKind: 'remote', projectId, hostId } } });

export const permanentlyDeleteSidebarThread = (threadId: string, hostId: string) =>
  request('thread/delete', { threadId, confirmedThreadId: threadId }, { hostId, type: 'thread-permanent-delete' });

export async function reorderSidebarProjects(ids: string[]) {
  const current = record(await fetch('get-global-state', { key: 'project-order' }));
  const previous = Array.isArray(current.value) ? current.value.filter((id): id is string => typeof id === 'string') : [];
  await fetch('set-global-state', { key: 'project-order', value: [...new Set([...ids, ...previous])] });
}

const connectionColorKey = 'remote-host-globe-color-by-host-id';

export async function setConnectionColor(hostId: string, color: ProjectColor | null) {
  const { value } = await fetch<{ value?: unknown }>('get-global-state', { key: connectionColorKey });
  const colors = { ...record(value) };
  if (color) colors[hostId] = color; else delete colors[hostId];
  await fetch('set-global-state', { key: connectionColorKey, value: Object.keys(colors).length ? colors : undefined });
}
