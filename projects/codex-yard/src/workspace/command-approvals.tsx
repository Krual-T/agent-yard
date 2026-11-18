import { Globe, SquareTerminal } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import type { RpcId } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';
import { respondToServerRequest } from './host.ts';

const decisionLabels = { decline: 'Deny', cancel: 'Cancel', acceptForSession: 'Allow for this session', accept: 'Allow once' } as const;
type Decision = keyof typeof decisionLabels;
type Approval = {
  id: RpcId;
  hostId: string;
  threadId: string;
  turnId: string;
  label: string;
  question: string;
  target: string;
  permissions?: string;
  decisions: readonly Decision[];
  submitted?: boolean;
  error?: string;
};
const decisionOrder = Object.keys(decisionLabels) as Decision[];
let pending: readonly Approval[] = [];
const listeners = new Set<() => void>();
function publish(next: readonly Approval[]) {
  pending = next;
  for (const notify of listeners) notify();
}

function remove(match: (approval: Approval) => boolean) {
  const next = pending.filter(approval => !match(approval));
  if (next.length !== pending.length) publish(next);
}

window.addEventListener('message', event => {
  if (event.source !== window || event.origin !== location.origin) return;
  const message = record(event.data);
  const { hostId } = message;
  if (typeof hostId !== 'string') return;
  if (message.type === 'codex-app-server-connection-changed' && message.state !== 'connected') {
    remove(approval => approval.hostId === hostId);
    return;
  }
  if (message.type === 'mcp-notification') {
    const params = record(message.params);
    if (message.method === 'serverRequest/resolved') remove(approval => approval.hostId === hostId && approval.id === params.requestId && approval.threadId === params.threadId);
    if (message.method === 'turn/completed') remove(approval => approval.hostId === hostId && approval.threadId === params.threadId && approval.turnId === record(params.turn).id);
    if (message.method === 'thread/closed') remove(approval => approval.hostId === hostId && approval.threadId === params.threadId);
    return;
  }
  if (message.type !== 'mcp-request') return;
  const request = record(message.request), params = record(request.params);
  const { id, method } = request, { threadId, turnId } = params;
  if (method !== 'item/commandExecution/requestApproval' || (typeof id !== 'string' && typeof id !== 'number') ||
      typeof threadId !== 'string' || typeof turnId !== 'string' || pending.some(approval => approval.hostId === hostId && approval.id === id)) return;
  const network = params.networkApprovalContext != null;
  const { host, protocol } = record(params.networkApprovalContext);
  const target = network ? typeof host === 'string' && typeof protocol === 'string' ? protocol + ': ' + host : ''
    : typeof params.command === 'string' ? params.command : '';
  const offered = Array.isArray(params.availableDecisions) ? params.availableDecisions : ['accept', 'decline'];
  const decisions = decisionOrder.filter(action => offered.includes(action) && (target || action === 'decline' || action === 'cancel'));
  const permissions = params.additionalPermissions && JSON.stringify(params.additionalPermissions, null, 2) || undefined;
  publish([...pending, { id, hostId, threadId, turnId, decisions, target, permissions: typeof permissions === 'string' ? permissions : undefined,
    label: network ? 'Network access' : 'Terminal', question: typeof params.reason === 'string' && params.reason.trim()
      ? params.reason : network ? 'Allow this network connection?' : 'Allow this command?' }]);
});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useCommandApprovals() {
  return useSyncExternalStore(subscribe, () => pending);
}

export function useCommandApproval(threadId?: string, hostId = 'local') {
  return useSyncExternalStore(subscribe, () => threadId ? pending.find(item => item.hostId === hostId && item.threadId === threadId) : undefined);
}

function decide(approval: Approval, decision: Decision) {
  const current = pending.find(item => item.hostId === approval.hostId && item.id === approval.id);
  if (current !== approval || current.submitted || !current.decisions.includes(decision)) return;
  const submitted = { ...approval, submitted: true, error: undefined };
  publish(pending.map(item => item === current ? submitted : item));
  try { respondToServerRequest(approval.id, { decision }, approval.hostId); }
  catch (error) {
    publish(pending.map(item => item === submitted ? {
      ...item, error: error instanceof Error ? error.message : String(error),
    } : item));
  }
}

export function CommandApprovalCard({ approval }: { approval: Approval }) {
  const Icon = approval.label === 'Terminal' ? SquareTerminal : Globe;
  return <section className="yard-source-approval" aria-label={approval.label + ' approval'} data-source-command-approval="">
    <div role="alert">
      <div className="yard-source-approval-kind"><Icon size={14} aria-hidden="true" />{approval.label}</div>
      <h3>{approval.question}</h3>
    </div>
    {approval.target && <pre>{approval.target}</pre>}
    {approval.permissions && <pre>{approval.permissions}</pre>}
    {approval.error && <p role="alert">{approval.error}</p>}
    <div className="yard-source-approval-actions" aria-busy={approval.submitted && !approval.error}>
      {approval.decisions.map(decision => <button key={decision} type="button" data-primary={decision === 'accept' || undefined}
        disabled={approval.submitted} onClick={() => decide(approval, decision)}>{decisionLabels[decision]}</button>)}
    </div>
  </section>;
}
