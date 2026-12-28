import {
  acpEventsToTurns,
  DEFAULT_ACP_HARNESS_ID,
  mergeAcpLiveEvent,
  extractPendingAcpQuestion,
  shouldAcceptAcpViewSnapshot,
  TurnStream,
  type AcpAdaptedTurn,
  type AcpFollowUpMode,
  type AcpPermissionPolicy,
  type AcpPromptAttachment,
  type AcpQuestionRequest,
  type AcpQueuedPrompt,
  type AcpSessionMetaSnapshot,
  type AcpSessionViewSnapshot,
  type AcpStreamCursorState,
  type AcpTranscriptEvent,
  type WorkspaceTurn,
} from '@agent-yard/agent-core';
import type { AppServerItem } from '@agent-yard/protocol';
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { useLocalMessageNavigation } from '../messages/message-navigation.tsx';
import { useTurnWindow } from '../conversation/transcript-viewport.tsx';
import {
  answerAcpQuestion,
  cancelAcpTurn,
  deleteAcpQueuedPrompt,
  fetchAcpSessions,
  fetchAcpSessionMeta,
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
import type { AcpComposerHandle } from './acp-composer.tsx';

const ACP_FOLLOW_UP_MODE_KEY = 'yard:acp-followup-mode';
const SESSION_VIEW_CACHE_LIMIT = 20;
export const sessionViewCache = new Map<string, AcpSessionViewSnapshot>();

function sessionCacheKey(sessionId: string, harnessId?: string): string {
  return `${harnessId?.trim() || DEFAULT_ACP_HARNESS_ID}:${sessionId}`;
}

function rememberSessionView(key: string, view: AcpSessionViewSnapshot) {
  sessionViewCache.delete(key);
  sessionViewCache.set(key, view);
  while (sessionViewCache.size > SESSION_VIEW_CACHE_LIMIT) {
    const oldest = sessionViewCache.keys().next().value;
    if (oldest === undefined) break;
    sessionViewCache.delete(oldest);
  }
}

function readAcpFollowUpMode(): AcpFollowUpMode {
  try {
    return localStorage.getItem(ACP_FOLLOW_UP_MODE_KEY) === 'queue' ? 'queue' : 'steer';
  } catch {
    return 'steer';
  }
}

export interface UseAcpConversationOptions {
  sessionId: string;
  harnessId?: string;
  cwd?: string;
  onSnapshot?(snapshot: AcpSessionMetaSnapshot): void;
  onTurnsChange?(turns: readonly WorkspaceTurn[]): void;
  onError?(message: string | undefined): void;
}

export interface UseAcpConversationResult {
  session: AcpSessionMetaSnapshot | null;
  historyTurns: readonly AcpAdaptedTurn[];
  liveEvents: readonly AcpTranscriptEvent[];
  restoredTurns: ReadonlyMap<string, AppServerItem[]>;
  loading: boolean;
  syncing: boolean;
  localError?: string;
  workOpen: ReadonlyMap<string, boolean>;
  setWorkOpen: Dispatch<SetStateAction<ReadonlyMap<string, boolean>>>;
  setRestoredTurns: Dispatch<SetStateAction<ReadonlyMap<string, AppServerItem[]>>>;
  followUpMode: AcpFollowUpMode;
  setFollowUpMode(next: AcpFollowUpMode): void;
  queuePending: boolean;
  localComposerRef: RefObject<AcpComposerHandle | null>;
  scroller: RefObject<HTMLDivElement | null>;
  content: RefObject<HTMLDivElement | null>;
  follow: RefObject<boolean>;
  localStream: TurnStream;
  loadAcpTurnActivity(threadId: string, turnId: string, hostId: string): Promise<AppServerItem[]>;
  externalRunning: boolean;
  allAdaptedTurns: readonly AcpAdaptedTurn[];
  allWorkspaceTurns: readonly WorkspaceTurn[];
  turnWindow: ReturnType<typeof useTurnWindow<{ id: string; adapted: AcpAdaptedTurn }>>;
  navigation: ReturnType<typeof useLocalMessageNavigation>;
  manualRefreshRef: React.MutableRefObject<(() => Promise<void>) | null>;
  pendingQuestion: AcpQuestionRequest | null;
  handleAnswerQuestion(toolCallId: string, answers: Record<string, { answers: string[] }>): Promise<void>;
  handleSend(text: string, attachments: AcpPromptAttachment[], mode?: AcpFollowUpMode): Promise<void>;
  handleEditQueued(item: AcpQueuedPrompt): void;
  handleDiscardQueued(item: AcpQueuedPrompt): void;
  handleReorderQueued(ids: string[]): void;
  handleSendQueued(item: AcpQueuedPrompt): void;
  handleCancel(): void;
  handleSelectModel(model: string): void;
  handleSelectThoughtLevel(level: string): void;
  handleSelectPermissionPolicy(policy: AcpPermissionPolicy): void;
  handleTogglePlanMode(enabled: boolean): Promise<void>;
  handlePermission(requestId: string, optionId: string | null): void;
  latestTurn?: WorkspaceTurn;
  activePlan?: WorkspaceTurn['plan'];
  harnessLabel: string;
}

export function useAcpConversation({ sessionId, harnessId, cwd, onSnapshot, onTurnsChange, onError }: UseAcpConversationOptions): UseAcpConversationResult {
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
  const streamCursorRef = useRef<AcpStreamCursorState | null>(null);
  const localComposerRef = useRef<AcpComposerHandle>(null);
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
    const cursor: AcpStreamCursorState = { initialized: false, appliedSeq: 0, running: false, liveEvents: [] };
    streamCursorRef.current = cursor;
    let lastFocusRefreshAt = 0;
    let lastMeta: Pick<AcpSessionMetaSnapshot, 'updatedAt' | 'running' | 'externalRunning'> | undefined;
    let buffered: Array<{ seq?: number; event: AcpTranscriptEvent }> = [];
    const cacheKey = sessionCacheKey(sessionId, harnessIdRef.current);
    const cached = sessionViewCache.get(cacheKey);
    setLoading(!cached);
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
      const forceReplace = options.forceReplace === true && !meta.running;
      if (!shouldAcceptAcpViewSnapshot(cursor, loaded, options)) return;
      let trailing: AcpTranscriptEvent[] = [];
      let nextSeq = eventSeq;
      if (!cursor.initialized) {
        trailing = buffered
          .filter(entry => entry.seq === undefined || entry.seq > eventSeq)
          .map(entry => entry.event);
        for (const entry of buffered) {
          if (entry.seq !== undefined && entry.seq > nextSeq) nextSeq = entry.seq;
        }
        buffered = [];
        cursor.initialized = true;
      }
      cursor.appliedSeq = nextSeq;
      let nextMeta: AcpSessionMetaSnapshot = meta;
      for (const ev of trailing) nextMeta = applyPermissionEvent(nextMeta, ev);
      let nextLive = initialLive;
      for (const event of trailing) nextLive = mergeAcpLiveEvent(nextLive, event);
      cursor.running = nextMeta.running;
      cursor.liveEvents = nextLive;
      sessionRunningRef.current = nextMeta.running;
      setSession(nextMeta);
      setHistoryTurns(turns);
      setLiveEvents(nextLive);
      lastMeta = {
        updatedAt: nextMeta.updatedAt,
        running: nextMeta.running,
        externalRunning: nextMeta.externalRunning,
      };
      rememberSessionView(cacheKey, {
        ...loaded,
        ...nextMeta,
        liveEvents: nextLive,
        eventSeq: nextSeq,
      });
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
        if (!sessionRunningRef.current && payload.externalRunning !== true) {
          void fetchView({ isReconnect: true, refresh: true, forceReplace: true });
        }
        return;
      }
      if (payload.type === 'snapshot') {
        const { events, ...meta } = payload.session;
        const eventSeq = payload.eventSeq ?? events.length;
        if (!shouldAcceptAcpViewSnapshot(cursor, { eventSeq, running: meta.running, liveEvents: events })) return;
        cursor.initialized = true;
        cursor.appliedSeq = eventSeq;
        cursor.running = meta.running;
        cursor.liveEvents = events;
        buffered = [];
        sessionRunningRef.current = meta.running;
        setSession(meta);
        setHistoryTurns([]);
        setLiveEvents(events);
        lastMeta = { updatedAt: meta.updatedAt, running: meta.running, externalRunning: meta.externalRunning };
        onSnapshotRef.current?.(meta);
        setLoading(false);
        if (!meta.running) markVisibleRead();
        return;
      }
      if (payload.type === 'event') {
        if (!cursor.initialized) {
          buffered.push({ seq: payload.seq, event: payload.event });
          return;
        }
        if (payload.seq !== undefined && payload.seq <= cursor.appliedSeq) return;
        if (payload.seq !== undefined) cursor.appliedSeq = payload.seq;
        const event = payload.event;
        const nextLive = mergeAcpLiveEvent(cursor.liveEvents, event);
        cursor.liveEvents = nextLive;
        setLiveEvents(nextLive);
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
        cursor.running = payload.running;
        sessionRunningRef.current = payload.running;
        setSession(prev => {
          if (!prev || prev.sessionId !== payload.sessionId) return prev;
          const updated: AcpSessionMetaSnapshot = {
            ...prev,
            running: payload.running,
            pendingQuestion: payload.pendingQuestion ?? null,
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
            ...(payload.schedules !== undefined ? { schedules: payload.schedules } : {}),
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
      const now = Date.now();
      if (now - lastFocusRefreshAt < 4_000) return;
      lastFocusRefreshAt = now;
      void fetchAcpSessionMeta(sessionId, harnessIdRef.current).then(meta => {
        if (!active) return;
        const changed = !lastMeta
          || meta.updatedAt !== lastMeta.updatedAt
          || meta.running !== lastMeta.running
          || meta.externalRunning !== lastMeta.externalRunning;
        if (!changed) return;
        lastFocusRefreshAt = now;
        void fetchView({ isReconnect: true, refresh: true });
      }).catch(() => {});
    };
    window.addEventListener('focus', onForeground);
    document.addEventListener('visibilitychange', onForeground);

    if (cached) {
      applyView(cached);
      void fetchView({ refresh: false });
    } else {
      void fetchView({ refresh: false });
    }

    return () => {
      active = false;
      if (streamCursorRef.current === cursor) streamCursorRef.current = null;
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

  const pendingQuestion = useMemo(() => session?.pendingQuestion
    ?? extractPendingAcpQuestion(liveEvents, { harnessId: session?.harnessId ?? harnessId }), [liveEvents, session?.pendingQuestion, session?.harnessId, harnessId]);
  const sessionRunning = session?.running ?? false;
  const sessionCwd = session?.cwd;
  const liveAdaptedTurns = useMemo(
    () => (liveEvents.length
      ? acpEventsToTurns(liveEvents, { running: sessionRunning, cwd: sessionCwd, idPrefix: 'acp-live', harnessId })
      : []),
    [liveEvents, sessionRunning, sessionCwd, harnessId],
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

  const applyDelivery = useCallback((cursor: AcpStreamCursorState | null, result: Awaited<ReturnType<typeof sendAcpPrompt>>) => {
    const event = result.questionEvent ?? result.userEvent;
    if (!event || !cursor || streamCursorRef.current !== cursor) return;
    // SSE may already have delivered this update and even the completion that follows it.
    if (result.eventSeq !== undefined && result.eventSeq <= cursor.appliedSeq) return;
    const nextLive = mergeAcpLiveEvent(cursor.liveEvents, event);
    cursor.liveEvents = nextLive;
    cursor.appliedSeq = result.eventSeq ?? cursor.appliedSeq;
    cursor.running = true;
    sessionRunningRef.current = true;
    setLiveEvents(nextLive);
    setSession(prev => prev?.sessionId === sessionId ? { ...prev, running: true, pendingQuestion: null } : prev);
  }, [sessionId]);

  const handleAnswerQuestion = useCallback(async (toolCallId: string, answers: Record<string, { answers: string[] }>) => {
    const cursor = streamCursorRef.current;
    const result = await answerAcpQuestion(sessionId, toolCallId, answers, harnessIdRef.current);
    if (result.questionEvent) applyDelivery(cursor, result);
    else if (streamCursorRef.current === cursor) {
      setSession(prev => prev?.sessionId === sessionId && prev.pendingQuestion?.toolCallId === toolCallId
        ? { ...prev, pendingQuestion: null } : prev);
    }
  }, [sessionId, applyDelivery]);

  const handleSend = useCallback(async (text: string, attachments: AcpPromptAttachment[], mode?: AcpFollowUpMode) => {
    setLocalError(undefined);
    onErrorRef.current?.(undefined);
    if (mode !== 'queue' || !session?.running) {
      navigation.clearTarget();
      turnWindow.jumpToLatest();
      follow.current = true;
    }
    try {
      const cursor = streamCursorRef.current;
      const result = await sendAcpPrompt(sessionId, text, attachments, mode, harnessIdRef.current);
      applyDelivery(cursor, result);
    } catch (cause) {
      reportError(cause);
      throw cause;
    }
  }, [sessionId, session?.running, reportError, navigation, turnWindow, applyDelivery]);

  const handleEditQueued = useCallback((item: AcpQueuedPrompt) => {
    setQueuePending(true);
    void deleteAcpQueuedPrompt(sessionId, item.id, harnessIdRef.current).then(({ deleted }) => {
      if (deleted) {
        localComposerRef.current?.restoreDraft(item.text, item.attachments);
      }
    }, reportError).finally(() => setQueuePending(false));
  }, [sessionId, reportError]);

  const handleDiscardQueued = useCallback((item: AcpQueuedPrompt) => {
    setQueuePending(true);
    void deleteAcpQueuedPrompt(sessionId, item.id, harnessIdRef.current).catch(reportError).finally(() => setQueuePending(false));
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
      ? setAcpConfigOption(sessionId, 'model', modelValue, harnessIdRef.current)
      : setAcpModel(sessionId, modelValue, harnessIdRef.current);
    void op.then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, session?.configOptions, reportError]);

  const handleSelectThoughtLevel = useCallback((level: string) => {
    void setAcpConfigOption(sessionId, 'thought_level', level, harnessIdRef.current).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleSelectPermissionPolicy = useCallback((policy: AcpPermissionPolicy) => {
    void setAcpPermissionPolicy(sessionId, policy, harnessIdRef.current).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleTogglePlanMode = useCallback(async (enabled: boolean) => {
    try {
      const updated = await setAcpPlanMode(sessionId, enabled, harnessIdRef.current);
      setSession(updated);
      onSnapshotRef.current?.(updated);
    } catch (error) {
      reportError(error);
      throw error;
    }
  }, [sessionId, reportError]);

  const handlePermission = useCallback((requestId: string, optionId: string | null) => {
    void respondAcpPermission(sessionId, requestId, optionId).catch(reportError);
  }, [sessionId, reportError]);

  const latestTurn = allAdaptedTurns.at(-1)?.turn;
  const activePlan = latestTurn?.status === 'inProgress' && latestTurn.plan?.steps.length ? latestTurn.plan : undefined;
  const harnessLabel = session?.harnessLabel || formatAcpHarnessLabel(session?.harnessId ?? harnessId);

  return {
    session, historyTurns, liveEvents, restoredTurns, loading, syncing, localError, workOpen, setWorkOpen, setRestoredTurns,
    followUpMode, setFollowUpMode, queuePending, localComposerRef, scroller, content, follow, localStream,
    loadAcpTurnActivity, externalRunning, allAdaptedTurns, allWorkspaceTurns, turnWindow, navigation, manualRefreshRef,
    pendingQuestion, handleAnswerQuestion, handleSend, handleEditQueued, handleDiscardQueued, handleReorderQueued, handleSendQueued, handleCancel,
    handleSelectModel, handleSelectThoughtLevel, handleSelectPermissionPolicy, handleTogglePlanMode, handlePermission,
    latestTurn, activePlan, harnessLabel,
  };
}
