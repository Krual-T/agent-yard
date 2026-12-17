import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { hostClient as events } from '../../platform/host-transport-browser.ts';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppServerItem, AppServerThread } from '@agent-yard/protocol';
import type { HostMessage } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { listSubagents } from '../../platform/host.ts';
import { appServerNotification } from '@agent-yard/agent-core';

export const emptySubagents: ReadonlyMap<string, AppServerThread> = new Map();
export type OpenSubagent = (id: string, name: string) => void;

export function useSubagentDirectory(threadId: string | undefined, hostId: string) {
  const [directory, setDirectory] = useState<{ scope: string; rows: ReadonlyMap<string, AppServerThread> }>();
  const scope = JSON.stringify([hostId, threadId]);
  useEffect(() => {
    if (!threadId) return;
    let current = true, revision = 0;
    function refresh() {
      const requested = ++revision;
      void listSubagents(threadId!, hostId).then(rows => {
        if (current && requested === revision) setDirectory({ scope, rows });
      }, () => { /* Tasks remain available from their turn while the directory is unavailable. */ });
    }
    function receive(hostEvent: import('@agent-yard/protocol').HostMessage) {
      if (hostEvent?.hostId !== hostId) return;
      const message = appServerNotification(hostEvent);
      if (!message) return;
      const { params } = message, item = record(params.item);
      if (message.method === 'item/completed' && params.threadId === threadId &&
        item.type === 'collabAgentToolCall' && (item.tool === 'spawnAgent' || item.tool === 'resumeAgent')) refresh();
      if (message.method === 'thread/status/changed' && typeof params.threadId === 'string') {
        const id = params.threadId, status = params.status as AppServerThread['status'] | undefined;
        if (!status) return;
        setDirectory(value => {
          const child = value?.scope === scope && value.rows.get(id);
          if (!child || !value || child.status.type === status.type) return value;
          return { scope, rows: new Map(value.rows).set(id, { ...child, status }) };
        });
      }
    }
    refresh();
    const unsubscribeHost = events.subscribe(receive);
    return () => { current = false; unsubscribeHost(); };
  }, [threadId, hostId, scope]);
  return directory?.scope === scope ? directory.rows : emptySubagents;
}

export const subagentTitle = (child?: AppServerThread) => child?.agentNickname?.trim() || child?.name?.trim() || 'Agent';

export function receivers(item: AppServerItem, parentId: string) {
  return item.senderThreadId === parentId && Array.isArray(item.receiverThreadIds)
    ? item.receiverThreadIds.filter((id): id is string => typeof id === 'string' && !!id && id !== parentId) : [];
}

export function collectTurnAgents(items: readonly AppServerItem[], parentId: string) {
  const rows = new Map<string, string | undefined>();
  for (const item of items) if (item.type === 'collabAgentToolCall') for (const id of receivers(item, parentId)) {
    const state = record(record(item.agentsStates)[id]);
    if (typeof state.status === 'string') rows.set(id, state.status);
    else if (!rows.has(id)) rows.set(id, undefined);
  }
  return rows;
}

export function AgentLink({ id, name, status, open, showStatus = true }: {
  id: string; name: string; status?: string; open?: OpenSubagent; showStatus?: boolean;
}) {
  const active = status === 'running' || status === 'pendingInit';
  const done = status === 'completed';
  const failed = status === 'errored' || status === 'notFound';
  const ended = status === 'interrupted' || status === 'shutdown';
  const label = active ? 'working' : done ? 'finished' : failed ? 'failed' : ended ? 'stopped' : undefined;
  return <div className="yard-source-agent-row" data-agent-thread-id={id}>
    {open ? <button type="button" title={name} onClick={() => open(id, name)}><WorkspaceIcon name="toolAgent" size={14} /><span dir="auto">{name}</span></button> :
      <span><WorkspaceIcon name="toolAgent" size={14} />{name}</span>}
    {showStatus && label && <span className="yard-source-agent-status" data-running={active || undefined}>{active ?
      <LoaderCircle size={12} aria-hidden="true" /> : failed ? <CircleAlert size={12} aria-hidden="true" /> :
      done ? <WorkspaceIcon name="toolSuccess" size={12} /> : null}{label}</span>}
  </div>;
}
