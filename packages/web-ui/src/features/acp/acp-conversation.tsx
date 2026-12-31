import {
  displayItemEntries,
  plainResponseQuoteText,
  isActiveScheduledSleep,
  sectionCollapsed,
  turnTranscriptBlocks,
  type AcpQuestionRequest,
  type AcpFollowUpMode,
  type AcpPermissionOption,
  type AcpPermissionRequestEvent,
  type AcpPromptAttachment,
  type AcpQueuedPrompt,
  type AcpScheduleInfo,
  type AcpSessionMetaSnapshot,
  type WorkspaceTurn,
  latestAcpPlanProposal,
} from '@agent-yard/agent-core';
import type { AppServerItem } from '@agent-yard/protocol';
import { ChevronDown, CircleAlert, Clock, CornerDownRight, FileText, ListEnd, MessageSquarePlus, Pencil, Play, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { ActivityShimmer } from '../../ui/activity-shimmer.tsx';
import { ToolMenu, ToolMenuItem } from '../../ui/new-tab-tools.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { quotedAnswer, ResponseSelection, type ResponseQuote } from '../conversation/response-selection.tsx';
import { TranscriptViewport, useTurnWindow } from '../conversation/transcript-viewport.tsx';
import { InputRequestCard, type Answers } from '../tools/turn-input.tsx';
import { TranscriptTurnBlocks } from '../conversation/transcript-turn-blocks.tsx';
import { MessageActions } from '../messages/message-actions.tsx';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import { useLocalMessageNavigation } from '../messages/message-navigation.tsx';
import { messageNavigationId } from '../messages/message-navigation-history.ts';
import type { OpenSubagent } from '../tools/turn-agents.tsx';
import { TurnChangeCard, type OpenTurnChanges } from '../tools/turn-changes-view.tsx';
import { PlanProgress, PlanProposalBar } from '../tools/turn-plan.tsx';
import { formatActivityDuration } from '../tools/turn-activity-model.ts';
import { AcpComposer, type AcpComposerHandle } from './acp-composer.tsx';
import { useAcpConversation } from './use-acp-conversation.ts';
import './acp-conversation.css';

export { AcpComposer, type AcpComposerHandle, type AcpComposerProps } from './acp-composer.tsx';

const ACP_FOLLOW_UP_MODE_KEY = 'yard:acp-followup-mode';
const MAX_RESOLVED_PLAN_SESSIONS = 200;
const resolvedPlanTurnsBySession = new Map<string, Set<string>>();

function markPlanTurnResolved(sessionId: string, turnId: string): void {
  const normalizedSessionId = sessionId.trim();
  if (!normalizedSessionId || !turnId) return;

  const existing = resolvedPlanTurnsBySession.get(normalizedSessionId);
  if (existing) {
    existing.add(turnId);
    resolvedPlanTurnsBySession.delete(normalizedSessionId);
    resolvedPlanTurnsBySession.set(normalizedSessionId, existing);
    return;
  }

  while (resolvedPlanTurnsBySession.size >= MAX_RESOLVED_PLAN_SESSIONS) {
    const oldest = resolvedPlanTurnsBySession.keys().next().value;
    if (typeof oldest !== 'string') break;
    resolvedPlanTurnsBySession.delete(oldest);
  }
  resolvedPlanTurnsBySession.set(normalizedSessionId, new Set([turnId]));
}

function readAcpFollowUpMode(): AcpFollowUpMode {
  try {
    return localStorage.getItem(ACP_FOLLOW_UP_MODE_KEY) === 'queue' ? 'queue' : 'steer';
  } catch {
    return 'steer';
  }
}

function AcpQueuedMessages({
  items,
  mode,
  active,
  paused,
  disabled,
  edit,
  discard,
  send,
  reorder,
  setMode,
  openSidechat,
}: {
  items: readonly AcpQueuedPrompt[];
  mode: AcpFollowUpMode;
  active: boolean;
  paused: boolean;
  disabled: boolean;
  edit(item: AcpQueuedPrompt): void;
  discard(item: AcpQueuedPrompt): void;
  send(item: AcpQueuedPrompt): void;
  reorder(ids: string[]): void;
  setMode(mode: AcpFollowUpMode): void;
  openSidechat?(item: AcpQueuedPrompt): void;
}) {
  const dragged = useRef<string>(undefined);
  if (!items.length) return null;
  function move(source: string, target: string) {
    if (source === target || disabled) return;
    const ids = items.map(item => item.id);
    const from = ids.indexOf(source);
    const to = ids.indexOf(target);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, source);
    reorder(ids);
  }
  const action = active ? 'Steer' : 'Send';
  return (
    <section className="yard-source-queued" aria-label="Queued messages" data-source-queued-messages="">
      {paused && (
        <div className="yard-source-queue-paused">
          <span>Queue paused because you interrupted</span>
          <button type="button" disabled={disabled} onClick={() => send(items[0]!)}>
            <Play size={13} aria-hidden="true" />Resume
          </button>
        </div>
      )}
      {items.map((item, index) => {
        const text = item.text.trim()
          || item.attachments?.map(file => file.name).join(', ')
          || 'Queued message';
        return (
          <div
            key={item.id}
            className="yard-source-queued-row"
            draggable={items.length > 1 && !disabled}
            onDragStart={event => { dragged.current = item.id; event.dataTransfer.effectAllowed = 'move'; }}
            onDragEnd={() => { dragged.current = undefined; }}
            onDragOver={event => { if (dragged.current) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } }}
            onDrop={event => { if (dragged.current) { event.preventDefault(); move(dragged.current, item.id); dragged.current = undefined; } }}
          >
            <ListEnd size={12} className="yard-source-queued-handle" aria-hidden="true" />
            <div className="yard-source-queued-preview" role="group" aria-label={`Preview queued message ${index + 1}: ${text}`} title={text}>
              <p dir="auto">{text}</p>
            </div>
            <button
              type="button"
              className="yard-source-queued-submit"
              title={active ? 'Steer the current turn with this message' : action}
              aria-label={action}
              disabled={disabled}
              onClick={() => send(item)}
            >
              {active ? <CornerDownRight size={12} aria-hidden="true" /> : <Send size={12} aria-hidden="true" />}
              {action}
            </button>
            <button
              type="button"
              title="Delete queued message"
              aria-label="Delete queued message"
              disabled={disabled}
              onClick={() => discard(item)}
            >
              <Trash2 size={12} aria-hidden="true" />
            </button>
            <ToolMenu
              align="end"
              label="Queued message actions"
              className="yard-source-queued-menu"
              deferContent
              triggerButton={
                <button type="button" aria-label="Queued message actions" title="Queued message actions" disabled={disabled}>
                  <WorkspaceIcon name="more" size={12} />
                </button>
              }
            >
              <ToolMenuItem onSelect={() => edit(item)}>
                <Pencil size={14} aria-hidden="true" />Edit message
              </ToolMenuItem>
              <ToolMenuItem onSelect={() => setMode(mode === 'queue' ? 'steer' : 'queue')}>
                <ListEnd size={14} aria-hidden="true" />{mode === 'queue' ? 'Turn off queueing' : 'Turn on queueing'}
              </ToolMenuItem>
              {openSidechat && (
                <ToolMenuItem onSelect={() => openSidechat(item)}>
                  <MessageSquarePlus size={14} aria-hidden="true" />Open in side chat
                </ToolMenuItem>
              )}
            </ToolMenu>
          </div>
        );
      })}
    </section>
  );
}

function PermissionCard({
  permission,
  onRespond,
}: {
  permission: AcpPermissionRequestEvent;
  onRespond(requestId: string, optionId: string | null): void;
}) {
  const options: AcpPermissionOption[] = permission.options ?? [];
  return (
    <div className="yard-acp-permission" role="region" aria-label="Permission request">
      <div className="yard-acp-permission-head">
        <ShieldAlert size={15} aria-hidden="true" />
        <strong>{permission.title}</strong>
      </div>
      {permission.rawInput !== undefined && (
        <pre className="yard-acp-permission-input">
          {typeof permission.rawInput === 'string'
            ? permission.rawInput
            : JSON.stringify(permission.rawInput, null, 2)}
        </pre>
      )}
      {permission.resolvedLabel ? (
        <div className="yard-acp-status-note">已处理：{permission.resolvedLabel}</div>
      ) : (
        <div className="yard-acp-permission-actions">
          {options.map(opt => (
            <button
              key={opt.optionId}
              type="button"
              className={opt.kind?.startsWith('allow') ? 'yard-acp-perm-allow' : 'yard-acp-perm-btn'}
              onClick={() => onRespond(permission.requestId, opt.optionId)}
            >
              {opt.name}
            </button>
          ))}
          <button
            type="button"
            className="yard-acp-perm-btn"
            onClick={() => onRespond(permission.requestId, null)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function scheduleSummaryLabel(schedule: AcpScheduleInfo): string {
  const cron = typeof schedule.cronExpression === 'string' ? schedule.cronExpression.trim() : '';
  if (cron) return `Scheduled cron ${cron}`;
  const duration = schedule.durationMs > 0 ? formatActivityDuration(schedule.durationMs) : '';
  return duration ? `Scheduled ${duration} timer` : 'Scheduled timer';
}

function TurnScheduleStrip({ schedules }: { schedules?: readonly AcpScheduleInfo[] }) {
  const [expanded, setExpanded] = useState(false);
  if (!schedules?.length) return null;
  const hasDetails = schedules.some(schedule =>
    !!(schedule.prompt?.trim() || schedule.cronExpression?.trim()
      || (schedule.timerCondition?.trim() && schedule.timerCondition.trim() !== 'never')));
  return (
    <div className="yard-acp-turn-schedules" data-acp-turn-schedules="">
      <button
        type="button"
        className="yard-acp-turn-schedules-toggle"
        aria-expanded={expanded}
        disabled={!hasDetails}
        onClick={() => setExpanded(value => !value)}
      >
        <Clock size={13} aria-hidden="true" />
        <span>{schedules.length === 1 ? scheduleSummaryLabel(schedules[0]!) : `${schedules.length} scheduled timers`}</span>
        {hasDetails && <ChevronDown size={12} aria-hidden="true" />}
      </button>
      {expanded && (
        <ul className="yard-acp-turn-schedules-list">
          {schedules.map(schedule => {
            const cron = typeof schedule.cronExpression === 'string' && schedule.cronExpression.trim() ? schedule.cronExpression.trim() : undefined;
            const condition = typeof schedule.timerCondition === 'string' && schedule.timerCondition.trim() ? schedule.timerCondition.trim() : undefined;
            const prompt = typeof schedule.prompt === 'string' && schedule.prompt.trim() ? schedule.prompt.trim() : undefined;
            return (
              <li key={schedule.id}>
                <span className="yard-sleep-badge">{scheduleSummaryLabel(schedule)}</span>
                {schedule.state !== 'scheduled' && <span className="yard-sleep-badge">{schedule.state}</span>}
                {condition && condition !== 'never' && <span className="yard-sleep-badge">until {condition}</span>}
                {cron && <span className="yard-sleep-badge">Cron · {cron}</span>}
                {prompt && <p className="yard-acp-turn-schedule-prompt" dir="auto">{prompt}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export interface AcpConversationProps {
  sessionId: string;
  harnessId?: string;
  cwd?: string;
  composerRef?: Ref<AcpComposerHandle>;
  onSnapshot?(snapshot: AcpSessionMetaSnapshot): void;
  onTurnsChange?(turns: readonly WorkspaceTurn[]): void;
  onError?(message: string | undefined): void;
  openChanges?: OpenTurnChanges;
  onSideQuote?(quote: ResponseQuote): void;
  openSubagent?: OpenSubagent;
  openQueuedSidechat?(item: AcpQueuedPrompt): Promise<void>;
}

function AcpQuestionCard({ request, onAnswer, onDismiss }: {
  request: AcpQuestionRequest;
  onAnswer(toolCallId: string, answers: Answers): Promise<void>;
  onDismiss(): void;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string>();
  return <InputRequestCard autoFocus
    questions={request.questions.map(item => ({
      ...item, custom: item.allowCustom !== false, secret: !!item.secret,
      options: item.options.map(option => ({ ...option, description: option.description ?? '' })),
    }))}
    customPlaceholder="Type your answer"
    submitted={submitted}
    error={error}
    onDismiss={onDismiss}
    onAnswer={async answers => {
      if (submitted) return;
      setSubmitted(true);
      setError(undefined);
      try {
        await onAnswer(request.toolCallId, answers);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
        setSubmitted(false);
      }
    }}
  />;
}

export function AcpConversation({
  sessionId,
  harnessId,
  cwd,
  composerRef,
  onSnapshot,
  onTurnsChange,
  onError,
  openChanges,
  onSideQuote,
  openSubagent,
  openQueuedSidechat,
}: AcpConversationProps) {
  const {
    session, restoredTurns, setRestoredTurns, loading, syncing, localError, workOpen, setWorkOpen, followUpMode, setFollowUpMode,
    latestTurn, activePlan,
    queuePending, localComposerRef, scroller, content, follow, localStream, loadAcpTurnActivity,
    externalRunning, allAdaptedTurns, allWorkspaceTurns, turnWindow, navigation, manualRefreshRef,
    pendingQuestion, handleAnswerQuestion, handleSend, handleEditQueued, handleDiscardQueued, handleReorderQueued, handleSendQueued,
    handleCancel, handleSelectModel, handleSelectThoughtLevel, handleSelectPermissionPolicy,
    handleTogglePlanMode, handlePermission, harnessLabel,
  } = useAcpConversation({ sessionId, harnessId, cwd, onSnapshot, onTurnsChange, onError });
  const [dismissedQuestionId, setDismissedQuestionId] = useState<string | null>(null);
  useEffect(() => setDismissedQuestionId(null), [sessionId, pendingQuestion?.toolCallId]);
  const showQuestion = !!pendingQuestion && dismissedQuestionId !== pendingQuestion.toolCallId;
  const [, refreshPlanProposal] = useState(0);
  const resolvedTurnIds = resolvedPlanTurnsBySession.get(sessionId);
  const planProposal = latestAcpPlanProposal(allWorkspaceTurns, {
    planMode: session?.planMode === true,
    resolvedTurnIds,
  });
  const [, refreshScheduleProjection] = useState(0);
  const nowMs = Date.now();
  const acpSlashCommands = useMemo(
    () => new Set((session?.commands ?? []).map(command => command.name.trim()).filter(Boolean)),
    [session?.commands],
  );
  const visibleTurns = turnWindow.visibleTurns.map(({ adapted }) => {
    const summaryTurn = adapted.turn;
    const restored = summaryTurn.itemsView !== 'full' && summaryTurn.status !== 'inProgress' && restoredTurns.get(summaryTurn.id);
    const turn = restored ? { ...summaryTurn, itemsView: 'full' as const, items: restored } : summaryTurn;
    return { adapted, turn };
  });
  let nextScheduleDeadline: number | undefined;
  for (const { turn } of visibleTurns) {
    for (const item of turn.items) {
      if (!isActiveScheduledSleep(item, nowMs)
          || (typeof item.cronExpression === 'string' && item.cronExpression.trim())) continue;
      const deadline = item.fireAtMs;
      if (typeof deadline === 'number' && (nextScheduleDeadline === undefined || deadline < nextScheduleDeadline)) {
        nextScheduleDeadline = deadline;
      }
    }
  }
  useEffect(() => {
    if (nextScheduleDeadline === undefined) return;
    let timer: number | undefined;
    const syncVisibility = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      refreshScheduleProjection(value => value + 1);
      const remainingMs = nextScheduleDeadline - Date.now();
      if (remainingMs > 0) {
        timer = window.setTimeout(syncVisibility, Math.min(remainingMs, 2_147_483_647));
      }
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [sessionId, nextScheduleDeadline]);

  useImperativeHandle(composerRef, () => ({
    focus() { localComposerRef.current?.focus(); },
    appendPrompt(text: string) { localComposerRef.current?.appendPrompt(text); },
    addQuote(quote: ResponseQuote) { localComposerRef.current?.addQuote(quote); },
    insertReference(reference) { localComposerRef.current?.insertReference(reference); },
    openAttachmentPicker() { localComposerRef.current?.openAttachmentPicker(); },
    restoreDraft(text: string, attachments?: readonly AcpPromptAttachment[]) {
      localComposerRef.current?.restoreDraft(text, attachments);
    },
  }), [localComposerRef]);

  return (
    <>
      <TranscriptViewport
        scrollerRef={scroller}
        contentRef={content}
        followRef={follow}
        label={`${harnessLabel} conversation`}
        hasEarlier={turnWindow.hasEarlier}
        onLoadEarlier={preserve => { turnWindow.shiftEarlier(preserve); }}
        hasLater={turnWindow.hasLater}
        onLoadLater={preserve => { turnWindow.shiftLater(preserve); }}
        isViewingPast={turnWindow.hasLater}
        isRunning={Boolean(session?.running || externalRunning)}
        onScrollToLatest={() => {
          navigation.clearTarget();
          turnWindow.jumpToLatest();
        }}
        rail={navigation.rail}
        beforeContent={
          <ResponseSelection
            key={sessionId}
            navigation={navigation}
            root={scroller}
            add={quote => localComposerRef.current?.addQuote(quote)}
            side={onSideQuote}
          />
        }
      >
        {localError && (
          <div className="yard-source-turn-error" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            <p dir="auto">{localError}</p>
          </div>
        )}

        {loading && !session && (
          <div className="yard-acp-loading-state">正在加载 {harnessLabel} 对话…</div>
        )}

        {session && allAdaptedTurns.length === 0 && !session.running && (
          <div className="yard-acp-loading-state">已连接 {harnessLabel}，发送消息即可开始。</div>
        )}

        {visibleTurns.map(({ adapted, turn }, index) => {
          const { permissions, errors } = adapted;
          const active = turn.status === 'inProgress';
          const displayEntries = displayItemEntries(turn.items, { streaming: active, turnStatus: turn.status, nowMs });
          const locale = typeof document !== 'undefined' ? document.documentElement.lang : undefined;
          const projection = turnTranscriptBlocks(turn.items, active, turn.itemsView !== 'full', {
            streaming: active,
            turnStatus: turn.status,
            locale,
            nowMs,
          });
          const transcript = projection.transcript;
          const expandedFor = (sectionKey: string | undefined) =>
            workOpen.get(turn.id + ':' + (sectionKey ?? 'inline')) ?? workOpen.get(turn.id);
          const quoteTarget = quotedAnswer(navigation.target?.jump, turn, projection.blocks);
          const sectionExpanded = (sectionKey: string | undefined) => {
            const section = sectionKey ? transcript.sections.get(sectionKey) : undefined;
            if (!section || section.kind !== 'disclosure') return true;
            if (quoteTarget?.restore || sectionKey === quoteTarget?.sectionKey) return true;
            const override = expandedFor(sectionKey);
            if (override !== undefined) return override;
            return !sectionCollapsed(transcript.sections, sectionKey);
          };
          const itemsById = new Map(turn.items.map(item => [item.id, item]));
          const sectionHasRenderableBody = (sectionKey: string) =>
            projection.blocks.some(b => {
              if (b.sectionKey !== sectionKey) return false;
              if (b.kind === 'activity' && b.headerOnly === true) return false;
              if (b.kind !== 'activity') return true;
              if (!b.itemIds?.length) return false;
              return b.itemIds.some(id => itemsById.get(id)?.type !== 'reasoning');
            });
          const blocks = projection.blocks.filter(block => {
            if (!block.sectionKey) return true;
            const section = transcript.sections.get(block.sectionKey);
            if (!section || section.kind !== 'disclosure') return true;
            if (block.kind === 'activity' && block.headerOnly === true) {
              return active || turn.itemsView !== 'full' || sectionHasRenderableBody(block.sectionKey);
            }
            return sectionExpanded(block.sectionKey);
          });
          const renderedAnswerIds = new Set(blocks.filter(block => block.kind === 'answer').map(block => block.item.id));
          const answers = blocks.filter(block => block.kind === 'answer');
          const lastAnswer = answers.at(-1);
          const lastActivity = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true).at(-1);
          const changes = !active && openChanges ? <TurnChangeCard turn={turn} open={openChanges} /> : undefined;
          const restoreFull = turn.itemsView !== 'full' && !active
            ? (items: AppServerItem[]) => setRestoredTurns(previous => new Map(previous).set(turn.id, items))
            : undefined;
          const hasPendingPermission = permissions.some(p => !p.resolvedOptionId);
          const nonTerminalErrors = turn.status === 'failed' ? errors.slice(0, -1) : errors;
          const inlineScheduleIds = new Set(turn.items
            .filter(item => item.type === 'sleep' && item.mode === 'scheduled')
            .map(item => item.id));
          const turnSchedules = turn.itemsView !== 'full' && !active
            ? adapted.schedules?.filter(schedule => !inlineScheduleIds.has(`acp-tool-${schedule.id}`))
            : undefined;

          return (
            <div
              className="yard-source-turn"
              key={turn.id}
              data-turn-status={turn.status}
              data-message-navigation-turn={turn.id}
              data-source-earlier-turn={index < turnWindow.visibleTurns.length - 1 || turnWindow.hasLater || undefined}
            >
              <TranscriptTurnBlocks
                waitingForInput={Boolean(pendingQuestion) && index === visibleTurns.length - 1 && !turnWindow.hasLater}
                turn={turn}
                blocks={blocks}
                transcript={transcript}
                stream={localStream}
                displayProjection={displayEntries}
                active={active}
                nowMs={nowMs}
                renderedAnswerIds={renderedAnswerIds}
                lastActivity={lastActivity}
                sectionExpanded={sectionExpanded}
          inlineExpanded={expandedFor(undefined) ?? true}
                changeWork={(key, next) => {
                  if (quoteTarget) navigation.clearTarget();
                  setWorkOpen(previous => {
                    const updated = new Map(previous).set(key, next);
                    if (restoreFull && key !== turn.id + ':inline') updated.set(turn.id, next);
                    return updated;
                  });
                }}
                restorePrompts={restoreFull}
                loadActivity={loadAcpTurnActivity}
                pendingRequest={hasPendingPermission}
                openSubagent={openSubagent}
                renderAnswer={({ item, displayText, finalAnswer }) => <article className="yard-source-agent-message" data-response-id={item.id}>
                  <h4 className="sr-only">{harnessLabel} said:</h4>
                  <MessageBody text={displayText} normalized streaming={active && finalAnswer} />
                  {!active && finalAnswer && changes}
                  {!active && finalAnswer && (
                    <MessageActions>
                      <MessageCopy label="Copy" text={displayText} messageAction />
                    </MessageActions>
                  )}
                </article>}
                renderPrompt={({ item, firstPrompt }) => {
                  const raw = item as unknown as Record<string, unknown>;
                  const parts = Array.isArray(raw.content) ? (raw.content as Array<{ text?: string }>) : [];
                  const text = parts.map(part => part.text ?? '').join('\n');
                  const hasText = text.trim().length > 0;
                  const acpAttachments = Array.isArray(raw.acpAttachments)
                    ? (raw.acpAttachments as Array<{ kind: 'image' | 'text'; name: string; mimeType: string; dataUrl?: string }>)
                    : [];
                  const images = acpAttachments.filter(attachment => attachment.kind === 'image' && attachment.dataUrl);
                  const textFiles = acpAttachments.filter(attachment => attachment.kind === 'text');
                  if (!hasText && images.length === 0 && textFiles.length === 0) return null;
                  const navId = messageNavigationId(turn.id, firstPrompt ? undefined : item.id);
                  return (
                    <div className="yard-source-user-turn" data-message-navigation-id={navId}>
                      <h4 className="sr-only">You said:</h4>
                      {images.length > 0 && (
                        <div className="yard-acp-user-images">
                          {images.map((image, index) => (
                            <img key={index} src={image.dataUrl} alt={image.name} className="yard-acp-user-image" />
                          ))}
                        </div>
                      )}
                      {(hasText || textFiles.length > 0) && (
                        <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
                          {textFiles.length > 0 && (
                            <div className="yard-acp-user-files">
                              {textFiles.map((file, index) => (
                                <span key={index} className="yard-acp-user-file-pill">
                                  <FileText size={13} aria-hidden="true" />
                                  <span>{file.name}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          {hasText && <MessageBody text={text} user slashCommands={acpSlashCommands} />}
                        </div>
                      )}
                      <MessageActions>
                        {hasText && <MessageCopy label="Copy message" text={plainResponseQuoteText(text)} messageAction />}
                      </MessageActions>
                    </div>
                  );
                }}
              />
              <TurnScheduleStrip schedules={turnSchedules} />
              {permissions.map(permission => (
                <PermissionCard
                  key={permission.requestId}
                  permission={permission}
                  onRespond={handlePermission}
                />
              ))}

              {nonTerminalErrors.map(err => (
                <div key={err.id} className="yard-source-turn-error" role="alert">
                  <CircleAlert size={16} aria-hidden="true" />
                  <p dir="auto">{err.message}</p>
                </div>
              ))}

              {!answers.length && changes}

              {turn.status === 'failed' && (
                <div className="yard-source-turn-error" role="alert">
                  <CircleAlert size={16} aria-hidden="true" />
                  <p dir="auto">{turn.error?.message || 'The response failed.'}</p>
                </div>
              )}
            </div>
          );
        })}

        {externalRunning && (
          <p className="yard-source-thinking" role="status">
            <ActivityShimmer text={`Running in another ${harnessLabel} session…`} />
          </p>
        )}
      </TranscriptViewport>

      <div className="yard-source-composer">
        {activePlan && <PlanProgress key={latestTurn!.id} plan={activePlan} />}
        <AcpQueuedMessages
          items={session?.queuedPrompts ?? []}
          mode={followUpMode}
          active={session?.running ?? false}
          paused={session?.queuePaused ?? false}
          disabled={!session || queuePending}
          setMode={setFollowUpMode}
          edit={handleEditQueued}
          discard={handleDiscardQueued}
          send={handleSendQueued}
          reorder={handleReorderQueued}
          openSidechat={openQueuedSidechat ? item => { void openQueuedSidechat(item); } : undefined}
        />
        {!pendingQuestion && !session?.running && planProposal && (
          <PlanProposalBar
            proposalKey={planProposal.turnId + ':' + planProposal.itemId}
            blocked={!session || loading}
            onImplement={async () => {
              await handleTogglePlanMode(false);
              await handleSend('Implement the plan above.', []);
              markPlanTurnResolved(sessionId, planProposal.turnId);
              refreshPlanProposal(value => value + 1);
            }}
            onFeedback={async text => {
              await handleSend(text, []);
              markPlanTurnResolved(sessionId, planProposal.turnId);
              refreshPlanProposal(value => value + 1);
            }}
            onDismiss={async () => {
              await handleTogglePlanMode(false);
              markPlanTurnResolved(sessionId, planProposal.turnId);
              refreshPlanProposal(value => value + 1);
            }}
            feedbackPlaceholder={`No, and tell ${harnessLabel} what to do differently`}
          />
        )}
        {pendingQuestion && (showQuestion ? (
          <AcpQuestionCard key={pendingQuestion.toolCallId} request={pendingQuestion}
            onAnswer={handleAnswerQuestion} onDismiss={() => setDismissedQuestionId(pendingQuestion.toolCallId)} />
        ) : (
          <button type="button" className="yard-acp-restore-question" onClick={() => setDismissedQuestionId(null)}>
            Answer question
          </button>
        ))}
        <div hidden={showQuestion} className="yard-acp-composer-slot">
          <AcpComposer
            ref={localComposerRef}
            scope={`acp:${sessionId}`}
            sessionId={sessionId}
            cwd={session?.cwd ?? cwd}
            harnessId={session?.harnessId ?? harnessId}
            harnessLabel={harnessLabel}
            placeholder={session?.running
              ? (followUpMode === 'queue' ? 'Queue a follow-up message…' : `Steer ${harnessLabel}…`)
              : `Work with ${harnessLabel}`}
            running={session?.running ?? false}
            disabled={!session}
            canFollowUp={!!session}
            followUpMode={followUpMode}
            onSetFollowUpMode={setFollowUpMode}
            canResumeQueue={!session?.running && !!session?.queuePaused && (session?.queuedPrompts?.length ?? 0) > 0}
            onResumeQueue={() => {
              const first = session?.queuedPrompts?.[0];
              if (first) handleSendQueued(first);
            }}
            configOptions={session?.configOptions ?? []}
            fallbackModels={session?.models ?? []}
            fallbackModelId={session?.currentModelId ?? null}
            permissionPolicy={session?.permissionPolicy ?? 'ask'}
            planMode={session?.planMode ?? false}
            commands={session?.commands ?? []}
            usage={session?.usage ?? null}
            onSelectModel={handleSelectModel}
            onSelectThoughtLevel={handleSelectThoughtLevel}
            onSelectPermissionPolicy={handleSelectPermissionPolicy}
            onTogglePlanMode={handleTogglePlanMode}
            onSend={handleSend}
            onCancel={handleCancel}
            onSync={() => void manualRefreshRef.current?.()}
            syncing={syncing}
          />
        </div>
      </div>
    </>
  );
}
