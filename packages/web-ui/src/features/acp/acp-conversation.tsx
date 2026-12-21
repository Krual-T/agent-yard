import {
  acpEventsToTurns,
  displayItemEntries,
  isDisplayBubble,
  sectionCollapsed,
  transcriptActivityLabel,
  TurnStream,
  turnTranscriptBlocks,
  type AcpAdaptedTurn,
  type AcpFollowUpMode,
  type AcpPermissionOption,
  type AcpPermissionPolicy,
  type AcpPermissionRequestEvent,
  type AcpPromptAttachment,
  type AcpQueuedPrompt,
  type AcpSessionMetaSnapshot,
  type AcpSessionViewSnapshot,
  type AcpTranscriptEvent,
  type WorkspaceTurn,
} from '@agent-yard/agent-core';
import { record, type AppServerItem } from '@agent-yard/protocol';
import { CircleAlert, CornerDownRight, FileText, ListEnd, Pencil, Play, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { Fragment, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { ActivityShimmer } from '../../ui/activity-shimmer.tsx';
import { ToolMenu, ToolMenuItem } from '../../ui/new-tab-tools.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { ResponseSelection, type ResponseQuote } from '../conversation/response-selection.tsx';
import { TranscriptViewport, useTurnWindow } from '../conversation/transcript-viewport.tsx';
import { MessageActions } from '../messages/message-actions.tsx';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import { useLocalMessageNavigation } from '../messages/message-navigation.tsx';
import { messageNavigationId } from '../messages/message-navigation-history.ts';
import { TurnActivity } from '../tools/turn-activity.tsx';
import type { OpenSubagent } from '../tools/turn-agents.tsx';
import { TurnChangeCard, type OpenTurnChanges } from '../tools/turn-changes-view.tsx';
import { PlanCard, PlanProgress, TodoListCard } from '../tools/turn-plan.tsx';
import {
  cancelAcpTurn,
  deleteAcpQueuedPrompt,
  fetchAcpSessions,
  fetchAcpTurnItems,
  formatAcpHarnessLabel,
  loadAcpSessionView,
  reorderAcpQueuedPrompts,
  respondAcpPermission,
  sendAcpPrompt,
  sendAcpQueuedPrompt,
  setAcpConfigOption,
  setAcpModel,
  setAcpPermissionPolicy,
  setAcpPlanMode,
  setAcpSessionReadState,
  subscribeAcpSession,
} from './acp-client.ts';
import { AcpComposer, type AcpComposerHandle } from './acp-composer.tsx';
import { useAcpConversation } from './use-acp-conversation.ts';
import './acp-conversation.css';

export { AcpComposer, type AcpComposerHandle, type AcpComposerProps } from './acp-composer.tsx';

const ACP_FOLLOW_UP_MODE_KEY = 'yard:acp-followup-mode';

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
            </ToolMenu>
          </div>
        );
      })}
    </section>
  );
}

function turnStatusLabel(status: unknown) {
  return transcriptActivityLabel(status) ?? 'Working';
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
}: AcpConversationProps) {
  const {
    session, restoredTurns, setRestoredTurns, loading, syncing, localError, workOpen, setWorkOpen, followUpMode, setFollowUpMode,
    latestTurn, activePlan,
    queuePending, localComposerRef, scroller, content, follow, localStream, loadAcpTurnActivity,
    externalRunning, allAdaptedTurns, turnWindow, navigation, manualRefreshRef,
    handleSend, handleEditQueued, handleDiscardQueued, handleReorderQueued, handleSendQueued,
    handleCancel, handleSelectModel, handleSelectThoughtLevel, handleSelectPermissionPolicy,
    handleTogglePlanMode, handlePermission, harnessLabel,
  } = useAcpConversation({ sessionId, harnessId, cwd, onSnapshot, onTurnsChange, onError });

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

        {turnWindow.visibleTurns.map(({ adapted }, index) => {
          const { turn: summaryTurn, permissions, errors } = adapted;
          const restored = summaryTurn.itemsView !== 'full' && summaryTurn.status !== 'inProgress' && restoredTurns.get(summaryTurn.id);
          const turn = restored ? { ...summaryTurn, itemsView: 'full' as const, items: restored } : summaryTurn;
          const active = turn.status === 'inProgress';
          const displayEntries = displayItemEntries(turn.items, { streaming: active, turnStatus: turn.status });
          const projection = turnTranscriptBlocks(turn.items, active, turn.itemsView !== 'full', {
            streaming: active,
            turnStatus: turn.status,
          });
          const transcript = projection.transcript;
          const firstPrompt = turn.items.find(isDisplayBubble);
          const expandedFor = (sectionKey: string | undefined) =>
            workOpen.get(turn.id + ':' + (sectionKey ?? 'inline')) ?? workOpen.get(turn.id);
          const sectionExpanded = (sectionKey: string | undefined) => {
            const section = sectionKey ? transcript.sections.get(sectionKey) : undefined;
            if (!section || section.kind !== 'disclosure') return true;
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

          return (
            <div
              className="yard-source-turn"
              key={turn.id}
              data-turn-status={turn.status}
              data-message-navigation-turn={turn.id}
              data-source-earlier-turn={index < turnWindow.visibleTurns.length - 1 || turnWindow.hasLater || undefined}
            >
              {blocks.map(block => {
                if (block.kind === 'status') {
                  const value = record(block.status);
                  const text = turnStatusLabel(block.status);
                  return (
                    <p key={block.key} className="yard-source-thinking" role="status">
                      {value.kind === 'thinking' || value.kind === 'starting' || value.kind === 'wait'
                        ? <ActivityShimmer text={text} />
                        : text}
                    </p>
                  );
                }

                if (block.kind === 'activity') {
                  const section = block.sectionKey ? transcript.sections.get(block.sectionKey) : undefined;
                  const sectionDisclosure = section?.kind === 'disclosure';
                  const sectionOpen = sectionDisclosure ? sectionExpanded(block.sectionKey) : true;
                  const liveHeader = block.live === true;
                  const showHeader = liveHeader || (sectionDisclosure
                    ? block.sectionHeader === true
                    : block.headerKind === 'inline-recap' || block.ownsWorkHeader === true);
                  const stateKey = sectionDisclosure ? block.sectionKey! : 'inline';
                  return (
                    <Fragment key={block.key}>
                      <TurnActivity
                        stream={localStream}
                        turn={turn}
                        range={block}
                        displayProjection={displayEntries}
                        headerOnly={block.headerOnly === true}
                        headerKind={block.headerKind}
                        recapLabel={block.recapLabel}
                        recapDescription={block.recapDescription}
                        recapHeaderAction={block.recapHeaderAction}
                        responseStatus={block.responseStatus}
                        renderedAnswerIds={renderedAnswerIds}
                        restorePrompts={restoreFull}
                        loadActivity={loadAcpTurnActivity}
                        showHeader={showHeader}
                        disclosure={{
                          expanded: sectionDisclosure ? sectionOpen : expandedFor(undefined) ?? true,
                          change: next => setWorkOpen(previous => {
                            const updated = new Map(previous).set(turn.id + ':' + stateKey, next);
                            if (restoreFull && sectionDisclosure) updated.set(turn.id, next);
                            return updated;
                          }),
                        }}
                        toolInspected={false}
                        pendingRequest={block === lastActivity && hasPendingPermission}
                        openSubagent={openSubagent}
                      />
                    </Fragment>
                  );
                }

                if (block.kind === 'plan') {
                  return (
                    <PlanCard
                      key={block.key}
                      item={block.item}
                      active={active}
                      navigationId={messageNavigationId(turn.id, block.item.id)}
                    />
                  );
                }

                if (block.kind === 'todo-list') {
                  return <TodoListCard key={block.key} item={block.item} />;
                }

                if (block.kind === 'answer') {
                  const finalAnswer = block.item === lastAnswer?.item;
                  return (
                    <article key={block.key} className="yard-source-agent-message" data-response-id={block.item.id}>
                      <h4 className="sr-only">{harnessLabel} said:</h4>
                      <MessageBody text={block.displayText} normalized streaming={active && finalAnswer} />
                      {!active && finalAnswer && changes}
                      {!active && finalAnswer && (
                        <MessageActions>
                          <MessageCopy label="Copy" text={block.displayText} messageAction />
                        </MessageActions>
                      )}
                    </article>
                  );
                }

                if (block.kind === 'prompt') {
                  const raw = block.item as unknown as Record<string, unknown>;
                  const parts = Array.isArray(raw.content) ? (raw.content as Array<{ text?: string }>) : [];
                  const text = parts.map(p => p.text ?? '').join('\n');
                  const hasText = text.trim().length > 0;
                  const acpAttachments = Array.isArray(raw.acpAttachments)
                    ? (raw.acpAttachments as Array<{ kind: 'image' | 'text'; name: string; mimeType: string; dataUrl?: string }>)
                    : [];
                  const images = acpAttachments.filter(a => a.kind === 'image' && a.dataUrl);
                  const textFiles = acpAttachments.filter(a => a.kind === 'text');
                  if (!hasText && images.length === 0 && textFiles.length === 0) return null;
                  const navId = messageNavigationId(turn.id, block.item === firstPrompt ? undefined : block.item.id);
                  return (
                    <div key={block.key} className="yard-source-user-turn" data-message-navigation-id={navId}>
                      <h4 className="sr-only">You said:</h4>
                      {images.length > 0 && (
                        <div className="yard-acp-user-images">
                          {images.map((img, i) => (
                            <img key={i} src={img.dataUrl} alt={img.name} className="yard-acp-user-image" />
                          ))}
                        </div>
                      )}
                      {(hasText || textFiles.length > 0) && (
                        <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
                          {textFiles.length > 0 && (
                            <div className="yard-acp-user-files">
                              {textFiles.map((file, i) => (
                                <span key={i} className="yard-acp-user-file-pill">
                                  <FileText size={13} aria-hidden="true" />
                                  <span>{file.name}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          {hasText && <MessageBody text={text} user />}
                        </div>
                      )}
                      <MessageActions>
                        {hasText && <MessageCopy label="Copy message" text={text} messageAction />}
                      </MessageActions>
                    </div>
                  );
                }

                return null;
              })}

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
        />
        <AcpComposer
          ref={localComposerRef}
          scope={`acp:${sessionId}`}
          cwd={session?.cwd ?? cwd}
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
    </>
  );
}
