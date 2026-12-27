import { Check, ChevronDown, Circle, ClipboardList, Download, ListTodo, LoaderCircle, Maximize2, X } from 'lucide-react';
import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import { downloadWorkspaceBytes } from '../documents/save-workspace-file.ts';
import { conversationScope, usePendingMessages } from '../composer/pending-messages.ts';
import { WorkspaceRequestError } from '../../platform/host.ts';
import { mergeLiveTurns, type TurnStream } from '@agent-yard/agent-core';
import { latestPlanProposal } from '@agent-yard/agent-core';
import type { TurnPlan } from '@agent-yard/agent-core';
import { latestTodoListItem, planStatusFromTodo, turnPlanFromTodoItem } from '@agent-yard/agent-core';
export { latestPlanProposal } from '@agent-yard/agent-core';
import './turn-state.css';
const unknownPlanDelivery = 'Delivery is unknown. Check the conversation before sending again.';

export function PlanCard({ item, active, navigationId }: { item: AppServerItem; active: boolean; navigationId?: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const text = typeof item.text === 'string' ? item.text : '';
  if (!text.trim()) return null;
  return <article className="yard-source-plan-card" aria-label="Plan" data-source-plan-card="" data-message-navigation-id={navigationId}>
    <header><span><ClipboardList size={16} aria-hidden="true" />Plan</span>
      <div className="yard-source-plan-actions">
        <button type="button" className="yard-source-message-icon" title="Download plan" aria-label="Download plan"
          onClick={() => downloadWorkspaceBytes(new TextEncoder().encode(text), 'plan.md')}><Download size={14} aria-hidden="true" /></button>
        <MessageCopy label="Copy plan" text={text} />
        <button type="button" className="yard-source-message-icon" title="Expand plan" aria-label="Expand plan" aria-haspopup="dialog"
          onClick={() => { setExpanded(true); modal.current?.showModal(); }}><Maximize2 size={14} aria-hidden="true" /></button>
      </div>
    </header>
    <MessageBody text={text} streaming={active} />
    <dialog ref={modal} className="yard-source-plan-dialog" aria-label="Expanded plan" onClose={() => setExpanded(false)}
      onClick={event => { if (event.target === event.currentTarget) modal.current?.close(); }}>
      <header><h2>Plan</h2><div className="yard-source-plan-actions"><MessageCopy label="Copy plan" text={text} />
        <button type="button" className="yard-source-message-icon" title="Close plan" aria-label="Close plan"
          onClick={() => modal.current?.close()}><X size={16} aria-hidden="true" /></button></div></header>
      {expanded && <MessageBody text={text} streaming={active} />}
    </dialog>
  </article>;
}

function normalizedPlanSteps(plan: TurnPlan) {
  return plan.steps.map(({ step, status }) => ({
    step,
    status: planStatusFromTodo(status) ?? 'pending',
  }));
}

export function PlanProgress({ plan }: { plan: TurnPlan }) {
  const bodyId = useId();
  const [expanded, setExpanded] = useState(false);
  const steps = normalizedPlanSteps(plan);
  if (!steps.length) return null;
  const completed = steps.filter(step => step.status === 'completed').length;
  const active = steps.findIndex(step => step.status === 'inProgress');
  const step = active >= 0 ? active + 1 : Math.min(completed + 1, steps.length);
  const percent = Math.round(completed / steps.length * 100);
  return <div className="yard-source-plan-progress" onPointerEnter={event => { if (event.pointerType === 'mouse') setExpanded(true); }}
    onPointerLeave={event => {
      if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) setExpanded(false);
    }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}>
    <button type="button" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(value => !value)}>
      <svg className="yard-source-plan-ring" viewBox="0 0 24 24" role="img" aria-label={`${percent}% completed`}>
        <circle cx="12" cy="12" r="9" fill="none" strokeWidth="2.5" />
        <circle cx="12" cy="12" r="9" fill="none" strokeWidth="2.5" pathLength="100"
          strokeDasharray={`${percent} 100`} strokeLinecap="round" transform="rotate(-90 12 12)" />
      </svg>
      <span aria-live="polite">Step {step} / {steps.length}</span><ChevronDown size={13} aria-hidden="true" />
    </button>
    {expanded && <section id={bodyId} aria-label="Plan progress" className="yard-source-plan-steps">
      {plan.explanation && <p dir="auto">{plan.explanation}</p>}
      <ol>{steps.map(({ step, status }, index) => <li key={index} data-status={status}>
        {status === 'completed' ? <Check size={14} aria-hidden="true" /> : status === 'inProgress'
          ? <LoaderCircle className="yard-source-state-spinner" size={14} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
        <span dir="auto">{step}</span><span className="sr-only">{status === 'inProgress' ? 'In progress' : status === 'completed' ? 'Completed' : 'Pending'}</span>
      </li>)}</ol>
    </section>}
  </div>;
}

/** Stopped plan footer. The App appends it only when an interrupted turn still
 * has an in_progress step; completed and running plans never enter transcript. */
export function TodoListCard({ item }: { item: AppServerItem }) {
  const plan = turnPlanFromTodoItem(item);
  if (!plan?.steps.length) return null;
  return <article className="yard-source-todo-list" data-source-todo-list="">
    <header><ListTodo size={15} aria-hidden="true" /><span>{plan.explanation || 'Stopped plan'}</span></header>
    <ol>{plan.steps.map(({ step, status }, index) => <li key={index} data-status={status}>
      {status === 'completed' ? <Check size={14} aria-hidden="true" /> : status === 'inProgress'
        ? <LoaderCircle className="yard-source-state-spinner" size={14} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
      <span dir="auto">{step}</span>
    </li>)}</ol>
  </article>;
}

/** The caller owns the existing send and settings-write lifecycle. An
 * unsuccessful or uncertain delivery leaves this request available to review. */
type PlanControlsProps = {
  stream: TurnStream; historyTurns?: readonly AppServerTurn[]; blocked?: boolean; showProposal?: boolean;
  onImplement(planText: string): Promise<void>; onFeedback(text: string): Promise<void>; onDismiss(): Promise<void>;
};
export function TurnPlanControls(props: PlanControlsProps) {
  const { stream, historyTurns, blocked, showProposal = true } = props;
  const live = useSyncExternalStore(stream.subscribe, stream.read);
  const deliveryUnknown = usePendingMessages(conversationScope(stream.threadId, stream.hostId))
    .some(message => message.deliveryUnknown);
  const turns = mergeLiveTurns(historyTurns, live);
  const latest = turns.at(-1);
  const latestTodo = latest ? latestTodoListItem(latest.items) : undefined;
  const activePlan = latest?.plan ?? (latestTodo ? turnPlanFromTodoItem(latestTodo) : undefined);
  const proposal = latestPlanProposal(turns);
  if (latest?.status === 'inProgress' && activePlan) return blocked ? null : <PlanProgress key={latest.id} plan={activePlan} />;
  // Composer also blocks while this proposal is being sent. Preserve the
  // mounted request so its feedback, rejection and unknown-delivery lock survive.
  return proposal && showProposal ? <PlanImplementation key={proposal.turnId + ':' + proposal.itemId}
    {...props} proposal={proposal} deliveryUnknown={deliveryUnknown} /> : null;
}

function PlanImplementation({ stream, blocked, onImplement, onFeedback, onDismiss, proposal, deliveryUnknown }: PlanControlsProps & {
  proposal: NonNullable<ReturnType<typeof latestPlanProposal>>; deliveryUnknown: boolean;
}) {
  return <PlanProposalBar
    proposalKey={proposal.turnId + ':' + proposal.itemId}
    blocked={blocked}
    deliveryUnknown={deliveryUnknown}
    onImplement={() => onImplement(proposal.text)}
    onFeedback={onFeedback}
    onDismiss={onDismiss}
    onResolved={() => stream.resolvePlan(proposal.turnId)}
  />;
}

export function PlanProposalBar({
  proposalKey,
  feedbackPlaceholder = 'No, and tell ChatGPT what to do differently',
  blocked = false,
  deliveryUnknown = false,
  onImplement,
  onFeedback,
  onDismiss,
  onResolved,
}: {
  proposalKey: string;
  feedbackPlaceholder?: string;
  blocked?: boolean;
  deliveryUnknown?: boolean;
  onImplement(): Promise<void>;
  onFeedback(text: string): Promise<void>;
  onDismiss(): Promise<void>;
  onResolved?(): void;
}): ReactNode {
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [uncertain, setUncertain] = useState(false);
  const sending = useRef(false);
  const headingId = useId();
  const locked = uncertain || deliveryUnknown;
  const disabled = blocked || pending || locked;

  async function respond(action: 'implement' | 'feedback' | 'dismiss') {
    if (blocked || locked || sending.current || action === 'feedback' && !feedback.trim()) return;
    sending.current = true;
    setPending(true);
    setError(undefined);
    try {
      if (action === 'implement') await onImplement();
      else if (action === 'feedback') await onFeedback(feedback.trim());
      else await onDismiss();
      onResolved?.();
      setFeedback('');
    } catch (cause) {
      if (cause instanceof WorkspaceRequestError && cause.uncertain) {
        setUncertain(true);
        setError(unknownPlanDelivery);
      } else {
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <section key={proposalKey} className="yard-source-plan-implementation yard-source-approval" aria-labelledby={headingId}
    aria-busy={pending} hidden={blocked && !pending && !locked} data-source-plan-implementation="" onKeyDown={event => {
      if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
        event.preventDefault();
        void respond('dismiss');
      }
    }}>
    <div className="yard-source-plan-implementation-heading"><h3 id={headingId}>Implement this plan?</h3>
      <button type="button" aria-label="Dismiss plan" title="Dismiss plan" disabled={disabled} onClick={() => void respond('dismiss')}>
        <X size={14} aria-hidden="true" />
      </button>
    </div>
    <button type="button" className="yard-source-plan-implement" disabled={disabled} onClick={() => void respond('implement')}>
      Yes, implement this plan
    </button>
    <div className="yard-source-plan-feedback">
      <textarea aria-label="Plan feedback" placeholder={feedbackPlaceholder} rows={1}
        value={feedback} disabled={disabled} onChange={event => setFeedback(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && feedback.trim()) {
            event.preventDefault();
            void respond('feedback');
          }
        }} />
      <button type="button" disabled={disabled || !feedback.trim()} onClick={() => void respond('feedback')}>Send feedback</button>
    </div>
    {(error || deliveryUnknown) && <p role="alert">{error ?? unknownPlanDelivery}</p>}
  </section>;
}
