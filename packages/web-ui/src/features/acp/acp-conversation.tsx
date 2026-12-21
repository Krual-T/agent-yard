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
  const [session, setSession] = useState<AcpSessionMetaSnapshot | null>(null);
  const [historyTurns, setHistoryTurns] = useState<AcpAdaptedTurn[]>([]);
  const [liveEvents, setLiveEvents] = useState<AcpTranscriptEvent[]>([]);
  const [restoredTurns, setRestoredTurns] = useState<ReadonlyMap<string, AppServerItem[]>>(() => new Map());
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [localError, setLocalError] = useState<string>();
  const [workOpen, setWorkOpen] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const [followUpMode, setFollowUpModeState] = useState<AcpFollowUpMode>(() => readAcpFollowUpMode());
  const [queuePending, setQueuePending] = useState(false);
  const manualRefreshRef = useRef<(() => Promise<void>) | null>(null);
  const pollRefreshRef = useRef<(() => Promise<void>) | null>(null);
  const sessionRunningRef = useRef(false);
  const localComposerRef = useRef<AcpComposerHandle>(null);
  useImperativeHandle(composerRef, () => ({
    focus() { localComposerRef.current?.focus(); },
    appendPrompt(text: string) { localComposerRef.current?.appendPrompt(text); },
    addQuote(quote: { text: string }) { localComposerRef.current?.addQuote(quote); },
    openAttachmentPicker() { localComposerRef.current?.openAttachmentPicker(); },
    restoreDraft(text: string, attachments?: readonly AcpPromptAttachment[]) {
      localComposerRef.current?.restoreDraft(text, attachments);
    },
  }), []);
  const setFollowUpMode = useCallback((next: AcpFollowUpMode) => {
    setFollowUpModeState(next);
    try { localStorage.setItem(ACP_FOLLOW_UP_MODE_KEY, next); } catch { /* ignore storage restrictions */ }
  }, []);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const onSnapshotRef = useRef(onSnapshot);
  const onTurnsChangeRef = useRef(onTurnsChange);
  const onErrorRef = useRef(onError);
  const cwdRef = useRef(cwd);
  const harnessIdRef = useRef(harnessId);
  onSnapshotRef.current = onSnapshot;
  onTurnsChangeRef.current = onTurnsChange;
  onErrorRef.current = onError;
  cwdRef.current = cwd;
  harnessIdRef.current = harnessId;

  // Lightweight local TurnStream handle so Yard's native <TurnActivity /> works
  // identically for ACP turns without touching Codex transports or RPCs.
  const localStream = useMemo(() => new TurnStream(sessionId, 'local'), [sessionId]);
  const loadAcpTurnActivity = useCallback(
    (_threadId: string, turnId: string) => fetchAcpTurnItems(sessionId, turnId, harnessIdRef.current),
    [sessionId],
  );

  useEffect(() => {
    setSession(null);
    setHistoryTurns([]);
    setLiveEvents([]);
    setRestoredTurns(new Map());
    setWorkOpen(new Map());
    follow.current = true;
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    let initialized = false;
    let appliedSeq = 0;
    let lastFocusRefreshAt = 0;
    let buffered: Array<{ seq?: number; event: AcpTranscriptEvent }> = [];
    setLoading(true);
    setLocalError(undefined);
    onErrorRef.current?.(undefined);

    const markVisibleRead = () => {
      if (document.visibilityState !== 'visible') return;
      void setAcpSessionReadState(sessionId, false, harnessIdRef.current).catch(() => {});
    };

    const applyPermissionEvent = (prev: AcpSessionMetaSnapshot, event: AcpTranscriptEvent): AcpSessionMetaSnapshot => {
      if (event.kind !== 'permission_request' || event.autoApproved) return prev;
      const nextPerms = event.resolvedOptionId
        ? prev.pendingPermissions.filter(p => p.requestId !== event.requestId)
        : [...prev.pendingPermissions.filter(p => p.requestId !== event.requestId), event];
      return { ...prev, pendingPermissions: nextPerms };
    };

    const applyView = (loaded: AcpSessionViewSnapshot, options: { isReconnect?: boolean; forceReplace?: boolean } = {}) => {
      const { turns, liveEvents: initialLive, eventSeq, ...meta } = loaded;
      const isReconnect = options.isReconnect === true;
      const forceReplace = options.forceReplace === true && !meta.running;
      if (isReconnect && !forceReplace && initialized && eventSeq < appliedSeq) return;
      let trailing: AcpTranscriptEvent[] = [];
      let nextSeq = eventSeq;
      if (!initialized) {
        trailing = buffered
          .filter(entry => entry.seq === undefined || entry.seq > eventSeq)
          .map(entry => entry.event);
        for (const entry of buffered) {
          if (entry.seq !== undefined && entry.seq > nextSeq) nextSeq = entry.seq;
        }
        buffered = [];
        initialized = true;
      }
      appliedSeq = nextSeq;
      let nextMeta: AcpSessionMetaSnapshot = meta;
      for (const ev of trailing) nextMeta = applyPermissionEvent(nextMeta, ev);
      sessionRunningRef.current = nextMeta.running;
      setSession(nextMeta);
      setHistoryTurns(turns);
      setLiveEvents(trailing.length ? [...initialLive, ...trailing] : initialLive);
      if (forceReplace) setRestoredTurns(new Map());
      onSnapshotRef.current?.(nextMeta);
      setLoading(false);
      if (!nextMeta.running) markVisibleRead();
    };

    const fetchView = (options: { isReconnect?: boolean; refresh?: boolean; forceReplace?: boolean } = {}) => {
      return loadAcpSessionView(sessionId, cwdRef.current, harnessIdRef.current, { refresh: options.refresh }).then(loaded => {
        if (!active) return;
        applyView(loaded, { isReconnect: options.isReconnect, forceReplace: options.forceReplace });
      }, cause => {
        if (!active || options.isReconnect) return;
        const message = cause instanceof Error ? cause.message : String(cause);
        setLocalError(message);
        onErrorRef.current?.(message);
        setLoading(false);
      });
    };

    pollRefreshRef.current = async () => {
      if (!active || sessionRunningRef.current) return;
      await fetchView({ isReconnect: true, refresh: true, forceReplace: true });
    };

    manualRefreshRef.current = async () => {
      if (!active) return;
      setSyncing(true);
      try {
        await fetchAcpSessions(undefined, harnessIdRef.current).catch(() => {});
        await fetchView({ isReconnect: true, refresh: true, forceReplace: true });
      } finally {
        if (active) setSyncing(false);
      }
    };

    // Subscribe without requesting a duplicate full snapshot; buffer any live
    // events that arrive while the lightweight summary view is in flight.
    const unsubscribe = subscribeAcpSession(sessionId, payload => {
      if (!active) return;
      if (payload.type === 'reload') {
        if (payload.externalRunning !== undefined) {
          setSession(prev => {
            if (!prev || prev.sessionId !== payload.sessionId) return prev;
            if (prev.externalRunning === payload.externalRunning) return prev;
            const updated: AcpSessionMetaSnapshot = { ...prev, externalRunning: payload.externalRunning };
            onSnapshotRef.current?.(updated);
            return updated;
          });
        }
        if (!sessionRunningRef.current) {
          void fetchView({ isReconnect: true, refresh: true, forceReplace: true });
        }
        return;
      }
      if (payload.type === 'snapshot') {
        const { events, ...meta } = payload.session;
        initialized = true;
        appliedSeq = events.length;
        buffered = [];
        sessionRunningRef.current = meta.running;
        setSession(meta);
        setHistoryTurns([]);
        setLiveEvents(events);
        onSnapshotRef.current?.(meta);
        setLoading(false);
        if (!meta.running) markVisibleRead();
        return;
      }
      if (payload.type === 'event') {
        if (!initialized) {
          buffered.push({ seq: payload.seq, event: payload.event });
          return;
        }
        if (payload.seq !== undefined && payload.seq <= appliedSeq) return;
        if (payload.seq !== undefined) appliedSeq = payload.seq;
        const event = payload.event;
        setLiveEvents(prev => [...prev, event]);
        if (event.kind === 'turn_complete') markVisibleRead();
        if (event.kind === 'permission_request' && !event.autoApproved) {
          setSession(prev => {
            if (!prev || prev.sessionId !== payload.sessionId) return prev;
            const updated = applyPermissionEvent(prev, event);
            onSnapshotRef.current?.(updated);
            return updated;
          });
        }
        return;
      }
      if (payload.type === 'meta') {
        sessionRunningRef.current = payload.running;
        setSession(prev => {
          if (!prev || prev.sessionId !== payload.sessionId) return prev;
          const updated: AcpSessionMetaSnapshot = {
            ...prev,
            running: payload.running,
            ...(payload.externalRunning !== undefined ? { externalRunning: payload.externalRunning } : {}),
            currentModelId: payload.currentModelId,
            currentModeId: payload.currentModeId,
            title: payload.title,
            permissionPolicy: payload.permissionPolicy,
            planMode: payload.planMode,
            configOptions: payload.configOptions,
            commands: payload.commands,
            usage: payload.usage,
            ...(payload.queuedPrompts !== undefined ? { queuedPrompts: payload.queuedPrompts } : {}),
            ...(payload.queuePaused !== undefined ? { queuePaused: payload.queuePaused } : {}),
          };
          onSnapshotRef.current?.(updated);
          return updated;
        });
      }
    }, undefined, harnessIdRef.current, {
      skipInitialSnapshot: true,
      onReconnect: () => { if (active) void fetchView({ isReconnect: true, refresh: true, forceReplace: true }); },
    });

    const onForeground = () => {
      if (!active || document.visibilityState !== 'visible') return;
      markVisibleRead();
      if (sessionRunningRef.current) return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < 4_000) return;
      lastFocusRefreshAt = now;
      void fetchView({ isReconnect: true, refresh: true, forceReplace: true });
    };
    window.addEventListener('focus', onForeground);
    document.addEventListener('visibilitychange', onForeground);

    // Always request a fresh reload when opening an idle session so external CLI/App updates appear immediately.
    void fetchView({ refresh: true, forceReplace: true });

    return () => {
      active = false;
      manualRefreshRef.current = null;
      pollRefreshRef.current = null;
      window.removeEventListener('focus', onForeground);
      document.removeEventListener('visibilitychange', onForeground);
      unsubscribe();
    };
  }, [sessionId]);

  const externalRunning = Boolean(session?.externalRunning && !session.running);
  useEffect(() => {
    if (!externalRunning) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void pollRefreshRef.current?.();
    }, 3_000);
    return () => window.clearInterval(timer);
  }, [externalRunning, sessionId]);

  const sessionRunning = session?.running ?? false;
  const sessionCwd = session?.cwd;
  const liveAdaptedTurns = useMemo(
    () => (liveEvents.length
      ? acpEventsToTurns(liveEvents, { running: sessionRunning, cwd: sessionCwd, idPrefix: 'acp-live' })
      : []),
    [liveEvents, sessionRunning, sessionCwd],
  );
  const allAdaptedTurns = useMemo(
    () => (liveAdaptedTurns.length ? [...historyTurns, ...liveAdaptedTurns] : historyTurns),
    [historyTurns, liveAdaptedTurns],
  );
  const keyedTurns = useMemo(
    () => allAdaptedTurns.map(adapted => ({ id: adapted.turn.id, adapted })),
    [allAdaptedTurns],
  );
  const allWorkspaceTurns = useMemo<readonly WorkspaceTurn[]>(
    () => allAdaptedTurns.map(({ turn }) => {
      const restored = turn.itemsView !== 'full' && turn.status !== 'inProgress' ? restoredTurns.get(turn.id) : undefined;
      return restored ? { ...turn, itemsView: 'full' as const, items: restored } : turn;
    }),
    [allAdaptedTurns, restoredTurns],
  );

  useEffect(() => {
    onTurnsChangeRef.current?.(allWorkspaceTurns);
  }, [allWorkspaceTurns]);

  const turnWindow = useTurnWindow(keyedTurns, {
    scopeKey: `acp:${sessionId}`,
    scroller,
    content,
    follow,
  });

  const navigation = useLocalMessageNavigation({
    scope: JSON.stringify(['acp', sessionId]),
    turns: allWorkspaceTurns,
    scroller,
    content,
    follow,
    ensureTurnMounted: turnWindow.jumpToTurnId,
  });

  const reportError = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    setLocalError(message);
    onErrorRef.current?.(message);
  }, []);

  const handleSend = useCallback(async (text: string, attachments: AcpPromptAttachment[], mode?: AcpFollowUpMode) => {
    setLocalError(undefined);
    onErrorRef.current?.(undefined);
    if (mode !== 'queue' || !session?.running) {
      navigation.clearTarget();
      turnWindow.jumpToLatest();
      follow.current = true;
    }
    try {
      await sendAcpPrompt(sessionId, text, attachments, mode);
    } catch (cause) {
      reportError(cause);
      throw cause;
    }
  }, [sessionId, session?.running, reportError, navigation, turnWindow]);

  const handleEditQueued = useCallback((item: AcpQueuedPrompt) => {
    setQueuePending(true);
    void deleteAcpQueuedPrompt(sessionId, item.id).then(({ deleted }) => {
      if (deleted) {
        localComposerRef.current?.restoreDraft(item.text, item.attachments);
      }
    }, reportError).finally(() => setQueuePending(false));
  }, [sessionId, reportError]);

  const handleDiscardQueued = useCallback((item: AcpQueuedPrompt) => {
    setQueuePending(true);
    void deleteAcpQueuedPrompt(sessionId, item.id).catch(reportError).finally(() => setQueuePending(false));
  }, [sessionId, reportError]);

  const handleReorderQueued = useCallback((ids: string[]) => {
    setQueuePending(true);
    void reorderAcpQueuedPrompts(sessionId, ids).catch(reportError).finally(() => setQueuePending(false));
  }, [sessionId, reportError]);

  const handleSendQueued = useCallback((item: AcpQueuedPrompt) => {
    setQueuePending(true);
    navigation.clearTarget();
    turnWindow.jumpToLatest();
    follow.current = true;
    void sendAcpQueuedPrompt(sessionId, item.id).catch(reportError).finally(() => setQueuePending(false));
  }, [sessionId, reportError, navigation, turnWindow]);

  const handleCancel = useCallback(() => {
    void cancelAcpTurn(sessionId).catch(reportError);
  }, [sessionId, reportError]);

  const handleSelectModel = useCallback((modelValue: string) => {
    const hasConfigModel = session?.configOptions.some(o => o.id === 'model' || o.category === 'model');
    const op = hasConfigModel
      ? setAcpConfigOption(sessionId, 'model', modelValue)
      : setAcpModel(sessionId, modelValue);
    void op.then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, session?.configOptions, reportError]);

  const handleSelectThoughtLevel = useCallback((level: string) => {
    void setAcpConfigOption(sessionId, 'thought_level', level).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleSelectPermissionPolicy = useCallback((policy: AcpPermissionPolicy) => {
    void setAcpPermissionPolicy(sessionId, policy).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleTogglePlanMode = useCallback((enabled: boolean) => {
    void setAcpPlanMode(sessionId, enabled).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handlePermission = useCallback((requestId: string, optionId: string | null) => {
    void respondAcpPermission(sessionId, requestId, optionId).catch(reportError);
  }, [sessionId, reportError]);

  const latestTurn = allAdaptedTurns.at(-1)?.turn;
  const activePlan = latestTurn?.status === 'inProgress' && latestTurn.plan?.steps.length ? latestTurn.plan : undefined;
  const harnessLabel = session?.harnessLabel || formatAcpHarnessLabel(session?.harnessId ?? harnessId);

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
