import { Check, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react';
import { record } from '../native/protocol.ts';
import type { ThreadItemSummary } from '../../lib/codex-protocol.ts';
import type { WorkspaceTurn } from './turn-types.ts';
import './turn-state.css';

export function TurnStateNotices({ turn }: { turn: WorkspaceTurn }) {
  const hooks = turn.hookRuns ?? [];
  const blocked = hooks.filter(({ run }) => run.status === 'blocked');
  const failed = hooks.filter(({ run }) => run.status === 'failed');
  const running = hooks.filter(({ run }) => run.status === 'running');
  const feedback = hooks.flatMap(({ id, run }) => run.eventName === 'stop' ? run.entries.filter(entry => entry.kind === 'feedback')
    .map((entry, index) => ({ id: id + ':' + index, source: run.source, text: entry.text })) : []);
  const summary = blocked.length ? blocked.some(({ run }) => run.eventName === 'userPromptSubmit') ? 'Hook blocked this prompt' : 'Hook blocked an action'
    : failed.length ? `${failed.length} ${failed.length === 1 ? 'hook failed' : 'hooks failed'}`
    : running.length ? 'Running hooks' : `${hooks.length} ${hooks.length === 1 ? 'hook ran' : 'hooks ran'}`;
  return <>
    {turn.items.filter(item => item.type === 'modelRerouted' && item.reason === 'highRiskCyberActivity').map(item =>
      <p key={item.id} className="yard-source-state-notice" role="status" data-source-model-rerouted="">
        <CircleAlert size={15} aria-hidden="true" />
        <span>This request was routed from {String(item.fromModel)} to {String(item.toModel)} for high-risk cybersecurity activity.</span>
      </p>)}
    {hooks.length > 0 && <details className="yard-source-hook-results" open={blocked.length > 0 || failed.length > 0 || undefined}
      data-source-hook-results="">
      <summary>{running.length ? <LoaderCircle className="yard-source-state-spinner" size={14} aria-hidden="true" /> : blocked.length || failed.length
        ? <CircleAlert size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
        <span role="status">{summary}</span>
      </summary>
      <div>{hooks.map(({ id, run }) => <section key={id} aria-label={run.eventName + ' hook'} data-status={run.status}>
        <p><strong>{run.eventName}</strong> · {run.source} · {run.status}</p>
        {run.statusMessage && <p dir="auto">{run.statusMessage}</p>}
        {run.entries.map(({ kind, text }, index) => <p key={index} dir="auto" data-kind={kind}>{text}</p>)}
      </section>)}</div>
    </details>}
    {feedback.map(entry => <div key={entry.id} className="yard-source-hook-feedback" role="status">
      <strong>{entry.source} hook feedback</strong><p dir="auto">{entry.text}</p>
    </div>)}
  </>;
}

function reviewAction(value: unknown): string | undefined {
  const action = record(value);
  if (action.type === 'command' && typeof action.command === 'string') return action.command;
  if (action.type === 'execve' && typeof action.program === 'string') return [action.program,
    ...(Array.isArray(action.argv) ? action.argv.filter((arg): arg is string => typeof arg === 'string') : [])].join(' ');
  if (action.type === 'writeStdin' && typeof action.stdin === 'string') return action.stdin;
  if (action.type === 'applyPatch' && Array.isArray(action.files)) return action.files.filter(file => typeof file === 'string').join('\n');
  if (action.type === 'networkAccess' && typeof action.host === 'string') return action.host;
  if (action.type === 'mcpToolCall' && typeof action.server === 'string' && typeof action.toolName === 'string') return action.server + ' / ' + action.toolName;
  if (action.type === 'requestPermissions' && typeof action.reason === 'string') return action.reason;
}

export function ApprovalReviewActivity({ item, active }: { item: ThreadItemSummary; active: boolean }) {
  if (item.status === 'approved') return null;
  const ongoing = item.status === 'inProgress' && active;
  const label = ongoing ? 'Reviewing approval' : item.status === 'denied' ? 'Automatic approval review rejected this action'
    : item.status === 'timedOut' ? 'Automatic approval review timed out' : 'Automatic approval review stopped';
  const action = reviewAction(item.action);
  return <section className="yard-source-approval-review" aria-label="Automatic approval review" data-status={item.status}>
    <div>{ongoing ? <LoaderCircle size={15} className="yard-source-state-spinner" aria-hidden="true" /> : <ShieldCheck size={15} aria-hidden="true" />}
      <strong role={ongoing ? 'status' : undefined}>{label}</strong>
    </div>
    {action && <pre dir="auto">{action}</pre>}
    {typeof item.rationale === 'string' && item.rationale && <p dir="auto">{item.rationale}</p>}
  </section>;
}
