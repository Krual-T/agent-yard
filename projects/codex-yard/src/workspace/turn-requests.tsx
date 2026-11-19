import { ChevronDown, Globe, Pencil, ShieldAlert, SquareTerminal } from 'lucide-react';
import { useSyncExternalStore, type MouseEvent } from 'react';
import type { RpcId, ThreadItemSummary, TurnSummary } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';
import { respondToServerRequest } from './host.ts';
import { InputRequestCard, parseQuestions, type Question, type Answers } from './turn-input.tsx';
import { fileChangeSummary } from './turn-activity.tsx';
import { ToolMenu } from './new-tab-tools.tsx';

const decisionLabels = { decline: 'Deny', cancel: 'Cancel', acceptForSession: 'Allow for this session', accept: 'Allow once' } as const;
type Decision = keyof typeof decisionLabels;
type RequestScope = {
  id: RpcId;
  hostId: string;
  threadId: string;
  turnId: string;
  submitted?: boolean;
  error?: string;
};
type Command = RequestScope & {
  kind: 'command'; label: string; question: string; target: string; permissions?: string; decisions: readonly Decision[];
};
type FileEdit = RequestScope & { kind: 'file'; itemId: string; grantRoot?: string };
type Input = RequestScope & { kind: 'input'; questions: Question[]; blocking: boolean };
type TurnRequest = Command | FileEdit | Input;
const decisionOrder = Object.keys(decisionLabels) as Decision[];
let pending: readonly TurnRequest[] = [];
const listeners = new Set<() => void>();
function publish(next: readonly TurnRequest[]) {
  pending = next;
  for (const notify of listeners) notify();
}

function remove(match: (request: TurnRequest) => boolean) {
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
  if ((typeof id !== 'string' && typeof id !== 'number') ||
      typeof threadId !== 'string' || typeof turnId !== 'string' || pending.some(approval => approval.hostId === hostId && approval.id === id)) return;
  const scope = { id, hostId, threadId, turnId };
  if (method === 'item/fileChange/requestApproval') {
    if (typeof params.itemId === 'string') publish([...pending, { ...scope, kind: 'file', itemId: params.itemId,
      grantRoot: typeof params.grantRoot === 'string' && params.grantRoot.trim() ? params.grantRoot : undefined }]);
    return;
  }
  if (method === 'item/tool/requestUserInput') {
    const questions = parseQuestions(params.questions);
    if (questions.length) publish([...pending, { ...scope, kind: 'input', questions, blocking: params.isBlocking !== false }]);
    return;
  }
  if (method !== 'item/commandExecution/requestApproval') return;
  const network = params.networkApprovalContext != null;
  const { host, protocol } = record(params.networkApprovalContext);
  const target = network ? typeof host === 'string' && typeof protocol === 'string' ? protocol + ': ' + host : ''
    : typeof params.command === 'string' ? params.command : '';
  const offered = Array.isArray(params.availableDecisions) ? params.availableDecisions : ['accept', 'decline'];
  const decisions = decisionOrder.filter(action => offered.includes(action) && (target || action === 'decline' || action === 'cancel'));
  const permissions = params.additionalPermissions && JSON.stringify(params.additionalPermissions, null, 2) || undefined;
  publish([...pending, { ...scope, kind: 'command', decisions, target, permissions: typeof permissions === 'string' ? permissions : undefined,
    label: network ? 'Network access' : 'Terminal', question: typeof params.reason === 'string' && params.reason.trim()
      ? params.reason : network ? 'Allow this network connection?' : 'Allow this command?' }]);
});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function useTurnRequests() {
  return useSyncExternalStore(subscribe, () => pending);
}

export function isBlockingRequest(request: TurnRequest) {
  return request.kind !== 'input' || request.blocking;
}

export function useTurnRequest(threadId?: string, hostId = 'local') {
  return useSyncExternalStore(subscribe, () => {
    if (!threadId) return undefined;
    return pending.find(item => item.hostId === hostId && item.threadId === threadId && isBlockingRequest(item))
      ?? pending.find(item => item.hostId === hostId && item.threadId === threadId);
  });
}

function reply(request: TurnRequest, result: { decision: Decision } | { answers: Answers }) {
  const current = pending.find(item => item.hostId === request.hostId && item.id === request.id);
  if (current !== request || current.submitted) return;
  const submitted = { ...request, submitted: true, error: undefined };
  publish(pending.map(item => item === current ? submitted : item));
  try { respondToServerRequest(request.id, result, request.hostId); }
  catch (error) {
    publish(pending.map(item => item === submitted ? {
      ...item, error: error instanceof Error ? error.message : String(error),
    } : item));
  }
}

function CommandApprovalCard({ approval }: { approval: Command }) {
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
        disabled={approval.submitted} onClick={() => reply(approval, { decision })}>{decisionLabels[decision]}</button>)}
    </div>
  </section>;
}

export function editForRequest(request: TurnRequest, turns: readonly TurnSummary[]): ThreadItemSummary | undefined {
  if (request.kind !== 'file') return undefined;
  return turns.find(turn => turn.id === request.turnId)?.items.find(item => item.id === request.itemId && item.type === 'fileChange');
}

function FileApprovalCard({ request, item }: { request: FileEdit; item?: ThreadItemSummary }) {
  const changes = (Array.isArray(item?.changes) ? item.changes : []).map(record)
    .filter((change): change is { path: string; diff?: unknown } => typeof change.path === 'string' && Boolean(change.path));
  const canAccept = changes.length > 0;
  const decide = (decision: Decision) => {
    if (decision === 'decline' || (canAccept && (decision === 'accept' || decision === 'acceptForSession'))) {
      reply(request, { decision });
    }
  };
  const choose = (event: MouseEvent<HTMLButtonElement>, decision: Decision) => {
    event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
    decide(decision);
  };
  return <section className="yard-source-approval" aria-label="File edit approval" data-source-file-approval=""
    tabIndex={-1} onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.currentTarget.querySelector(':popover-open')) {
        event.preventDefault();
        decide('decline');
      }
    }}>
    <div role="alert">
      <div className="yard-source-approval-kind"><Pencil size={14} aria-hidden="true" />Edit files</div>
      <h3>{changes.length > 1 ? 'Allow ChatGPT to edit the following files?' : 'Allow ChatGPT to edit the following file?'}</h3>
    </div>
    {canAccept ? <div className="yard-source-file-approval-paths">{changes.map(({ path, diff }, index) => {
      const { directory, name, added, removed } = fileChangeSummary(path, diff);
      return <div key={path + ':' + index} className="yard-source-file-approval-path" title={path}>
        <span dir="auto"><span>{directory}</span><strong>{name}</strong></span>
        <span><span className="yard-source-diff-added">+{added}</span> <span className="yard-source-diff-removed">-{removed}</span></span>
      </div>;
    })}</div> : <p role="status">Waiting for file changes…</p>}
    {request.error && <p role="alert">{request.error}</p>}
    <div className="yard-source-approval-actions" aria-busy={request.submitted && !request.error}>
      <button type="button" aria-label="Deny" disabled={request.submitted} onClick={() => decide('decline')}>Deny <kbd>Esc</kbd></button>
      <div className="yard-source-file-approval-primary">
        <button type="button" data-primary="" aria-label="Allow once" disabled={!canAccept || request.submitted}
          onClick={() => decide('accept')}>Allow once <kbd>↵</kbd></button>
        <ToolMenu label="Approval options" side="top" deferContent className="yard-source-file-approval-menu"
          triggerButton={<button type="button" data-primary="" aria-label="Approval options" title="Approval options"
            disabled={!canAccept || request.submitted}><ChevronDown size={13} aria-hidden="true" /></button>}>
          <button type="button" role="menuitem" onClick={event => choose(event, 'accept')}>Allow once</button>
          <button type="button" role="menuitem" title={request.grantRoot} onClick={event => choose(event, 'acceptForSession')}>
            Allow all edits <ShieldAlert size={13} aria-hidden="true" />
          </button>
        </ToolMenu>
      </div>
    </div>
  </section>;
}

export function TurnRequestCard({ request, edit }: { request: TurnRequest; edit?: ThreadItemSummary }) {
  if (request.kind === 'command') return <CommandApprovalCard approval={request} />;
  if (request.kind === 'file') return <FileApprovalCard request={request} item={edit} />;
  return <InputRequestCard questions={request.questions} submitted={request.submitted} error={request.error}
    onAnswer={answers => reply(request, { answers })} />;
}
