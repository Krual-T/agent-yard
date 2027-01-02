import '../styles/reset.css';
import '../styles/tokens.css';
import '../styles/utilities.css';
import { Archive, ArrowLeft, ArrowRight, AtSign, CalendarClock, ChevronDown, PanelLeft, Pin, PinOff, SquarePen, SquareTerminal } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { isWorkspacePageRoute, parseWorkspaceAcpRoute, parseWorkspaceThreadRoute, sourceWorkspaceRoute, workspaceAcpRoute, workspaceChatRoute, workspaceThreadRoute } from './routing.ts';
import { compareStartupThreads, DEFAULT_ACP_BIN, DEFAULT_ACP_HARNESS_ID, extractAcpSubagents, reconcileSidebarThread, sidebarActivity, visibleSidebarThreads, type AcpHarnessSummary, type AcpPermissionPolicy, type AcpPromptAttachment, type AcpSessionMetaSnapshot, type WorkspaceTurn } from '@agent-yard/agent-core';
import type { AppServerTurn, StartupHost, StartupProject, StartupProjectSelection, StartupSidebar, StartupThread } from '@agent-yard/protocol';
import { installMobileInput } from '../platform/mobile-input.ts';
import { activeTurnBeforeArchive, archiveThread, browserAtoms, forkConversation, initialHistory, interruptTurn, olderSidebar, onHostListChanged, onSidebarChanged, onThreadName, readProjectFolders, readSidebarThread, remoteHosts, renameThread, selectLocalProject, sendExistingThread, sendHostMessage, sendNewThread, setThreadPinned, sidebar, sidechats, updateSidebarProject, WorkspaceRequestError, type SidebarChange } from '../platform/host.ts';
import { AcpComposer, AcpConversation, type AcpComposerHandle } from '../features/acp/acp-conversation.tsx';
import { createAcpSession, fetchAcpHarnesses, fetchAcpSessions, fetchAcpStatus, fetchAcpTurnItems, forkAcpSession, formatAcpHarnessLabel, renameAcpSession, setAcpSessionArchived, setAcpSessionPinned, type AcpStatusResponse } from '../features/acp/acp-client.ts';
import type { ConversationAssetsSource } from '../features/conversation/use-conversation-assets.ts';
import { Composer, moveComposerDraft, type ComposerHandle } from '../features/composer/composer.tsx';
import { threadDisplayTitle } from '../features/composer/composer-input.ts';
import { AsyncQuestionsProvider } from '../features/tools/async-questions.tsx';
import { HomePendingMessages, Transcript, useConversation } from '../features/conversation/conversation.tsx';
import type { ConversationView } from '../features/conversation/conversation.tsx';
import { ConversationPanels } from '../features/conversation/conversation-panels.tsx';
import { ConversationSurface } from '../features/conversation/conversation-surface.tsx';
import { harnessCapabilities, resolveActiveChatTarget, type ActiveChatTarget } from '../features/conversation/chat-engine.ts';
import { McpAppTabs } from '../features/tools/mcp-app.tsx';
import { TurnStream } from '@agent-yard/agent-core';
import { conversationStream, prepareStream } from '../platform/host.ts';
import { conversationScope, pendingMessages } from '../features/composer/pending-messages.ts';
import { useSubagentDirectory } from '../features/tools/turn-agents.tsx';
import { ArchiveConfirmation, HeaderChatActions } from '../features/sidebar/sidebar-thread-menu.tsx';
import { ThreadNameEditor, ThreadTitle } from '../features/sidebar/thread-title.tsx';
import { copyChat } from '../features/sidebar/thread-copy.ts';
import { isInputRequest, useTurnRequests } from '../features/tools/turn-requests.tsx';
import { TerminalPanel, type WorkspaceTerminalSession } from '../features/terminal/terminal-panel.tsx';
import { HomeFiles } from '../features/files/home-files.tsx';
import { Sidebar, type ArchiveTarget, type RemoteSidebar } from '../features/sidebar/sidebar.tsx';
import { PendingHooksNotice } from '../features/settings/plugins.tsx';
import { HarnessIcon } from '../ui/harness-icon.tsx';
import { FeishuConnectionProvider } from '../features/integrations/feishu/feishu-connection.tsx';
import { CodeupConnectionProvider } from '../features/integrations/codeup/codeup-connection.tsx';
import { startWorkspacePreferences } from '../platform/preferences.ts';
import { type WorkspaceCommand } from '../features/search/workspace-search.tsx';
import { WorkspaceIcon } from '../ui/workspace-icon.tsx';
import { FileContextMenuProvider } from '../features/files/file-context-menu.tsx';
import { ScopedComposerContext } from '../features/composer/composer-context.tsx';
import { WorkspaceMessageActions } from '../features/messages/message-rich-content.tsx';
import { SidebarSplitter } from '../features/sidebar/sidebar-splitter.tsx';
import { useDesktopSidebar } from '../features/sidebar/sidebar-motion.ts';
import { useSidebarGesture } from '../features/sidebar/sidebar-gesture.ts';
import './workspace.css';
import { ActivityRail } from '../features/sidebar/sidebar-product.tsx';
import './navigation.css';
import '../ui/activity-style.css';

installMobileInput();
const ScheduledPage = lazy(() => import('../features/automations/scheduled.tsx'));
const SettingsPage = lazy(() => import('../features/settings/settings.tsx'));
const FeishuPage = lazy(() => import('../features/integrations/feishu/feishu-page.tsx'));
const CodeupPage = lazy(() => import('../features/integrations/codeup/codeup-page.tsx'));
const PluginsPage = lazy(() => import('../features/settings/plugins.tsx'));
const UsagePage = lazy(() => import('../features/usage/usage-page.tsx'));

function currentRoute() {
  return sourceWorkspaceRoute(location);
}

const browserNavigation = (window as Window & { navigation?: EventTarget & {
  readonly canGoBack: boolean; readonly canGoForward: boolean;
} }).navigation;
function subscribeNavigation(listener: () => void) {
  browserNavigation?.addEventListener('currententrychange', listener);
  return () => browserNavigation?.removeEventListener('currententrychange', listener);
}
const canGoBack = () => browserNavigation?.canGoBack ?? true;
const canGoForward = () => browserNavigation?.canGoForward ?? true;

const initialRoute = currentRoute();
const recent = sidebar();
function openRoute(route: string): ConversationView | undefined {
  const thread = parseWorkspaceThreadRoute(route);
  if (!thread) return;
  const { threadId, hostId } = thread;
  const pending = initialHistory(threadId, hostId);
  void pending.catch(() => {});
  return { stream: conversationStream(threadId, hostId), pending };
}
const initialView = openRoute(initialRoute);
function routedView(previous: ConversationView | undefined, route: string) {
  const target = parseWorkspaceThreadRoute(route);
  return target && previous?.stream.threadId === target.threadId && previous.stream.hostId === target.hostId ? previous : openRoute(route);
}
recent.catch(() => {});

function recentThread(snapshot: StartupSidebar | undefined, thread: StartupThread): StartupSidebar {
  const { projects = [], pinnedIds = [], threads = [], selectedProjectId = null, locale = 'zh-CN' } = snapshot ?? {};
  return { ...snapshot, projects, pinnedIds, selectedProjectId, locale, threads: mergeRows([thread], threads) };
}

function mergeRows(leading: StartupThread[], trailing: StartupThread[]) {
  const ids = new Set(leading.map(thread => thread.id));
  return [...leading, ...trailing.filter(thread => !ids.has(thread.id))].sort(compareStartupThreads);
}


function useEngineSwitch(selected: string | undefined, harnesses: readonly AcpHarnessSummary[]) {
  const [group, setGroup] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!group) return;
    const measure = () => {
      const selected = group.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!selected?.offsetWidth) { delete group.dataset.thumbReady; return; }
      group.style.setProperty('--yard-switch-x', `${selected.offsetLeft}px`);
      group.style.setProperty('--yard-switch-w', `${selected.offsetWidth}px`);
      group.dataset.thumbReady = 'true';
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    group.querySelectorAll('button').forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [group, selected, harnesses]);
  return setGroup;
}

function App() {
  const [pageRoute, setPageRoute] = useState(initialRoute);
  const toolPage = isWorkspacePageRoute(pageRoute);
  const [chatMounted, setChatMounted] = useState(!isWorkspacePageRoute(initialRoute));
  const [view, setView] = useState(initialView);
  const stream = view?.stream;
  const id = stream?.threadId;
  const hostId = stream?.hostId ?? 'local';
  const acpSessionId = parseWorkspaceAcpRoute(pageRoute)?.sessionId;
  const activeChatId = id ?? acpSessionId;
  const activeEngine: 'codex' | 'acp' | undefined = id ? 'codex' : acpSessionId ? 'acp' : undefined;
  const route = id ? workspaceThreadRoute(hostId, id) : acpSessionId ? workspaceAcpRoute(acpSessionId) : undefined;
  const [homeTarget, setHomeTargetState] = useState<string>(() => {
    try {
      const savedTarget = localStorage.getItem('yard:home-target');
      if (savedTarget) return savedTarget;
      return localStorage.getItem('yard:home-engine') === 'acp' ? DEFAULT_ACP_HARNESS_ID : 'codex';
    } catch { return 'codex'; }
  });
  const setHomeTarget = useCallback((target: string) => {
    setHomeTargetState(target);
    try {
      localStorage.setItem('yard:home-target', target);
      localStorage.setItem('yard:home-engine', target === 'codex' ? 'codex' : 'acp');
    } catch { /* ignore storage restrictions */ }
  }, []);
  const [acpHarnesses, setAcpHarnesses] = useState<AcpHarnessSummary[]>([]);
  const [defaultAcpHarnessId, setDefaultAcpHarnessId] = useState(DEFAULT_ACP_HARNESS_ID);
  const [acpDefaultCwd, setAcpDefaultCwd] = useState<string | undefined>(undefined);
  const [acpStatusByHarness, setAcpStatusByHarness] = useState<Record<string, AcpStatusResponse>>({});
  const [acpHomeModelByHarness, setAcpHomeModelByHarness] = useState<Record<string, string | null>>({});
  const [acpHomeThoughtByHarness, setAcpHomeThoughtByHarness] = useState<Record<string, string | null>>({});
  const [acpHomeCwd, setAcpHomeCwd] = useState<string | undefined>(undefined);
  const [acpHomePermissionPolicy, setAcpHomePermissionPolicyState] = useState<AcpPermissionPolicy>(() => {
    try {
      const saved = localStorage.getItem('yard:acp-permission-policy');
      return saved === 'accept-edits' || saved === 'full-access' ? saved : 'ask';
    } catch { return 'ask'; }
  });
  const setAcpHomePermissionPolicy = useCallback((policy: AcpPermissionPolicy) => {
    setAcpHomePermissionPolicyState(policy);
    try { localStorage.setItem('yard:acp-permission-policy', policy); } catch { /* ignore storage restrictions */ }
  }, []);
  const [acpHomePlanMode, setAcpHomePlanMode] = useState(false);
  const [acpSyncing, setAcpSyncing] = useState(false);
  const acpSyncedHarnesses = useRef<Set<string>>(new Set());
  const acpComposer = useRef<AcpComposerHandle>(null);
  const [acpSnapshot, setAcpSnapshot] = useState<AcpSessionMetaSnapshot | null>(null);
  const [acpTurns, setAcpTurns] = useState<readonly WorkspaceTurn[]>([]);
  const acpTurnsRef = useRef<readonly WorkspaceTurn[]>([]);
  acpTurnsRef.current = acpTurns;
  useEffect(() => {
    setAcpSnapshot(null);
    setAcpTurns([]);
    acpTurnsRef.current = [];
  }, [acpSessionId]);
  const acpSubagents = useMemo(() => {
    const byId = new Map<string, import('@agent-yard/agent-core').AcpSubagentInfo>();
    for (const sub of acpSnapshot?.subagents ?? []) byId.set(sub.id, sub);
    for (const sub of extractAcpSubagents(acpTurns)) byId.set(sub.id, sub);
    return [...byId.values()];
  }, [acpSnapshot?.subagents, acpTurns]);
  const backEnabled = useSyncExternalStore(subscribeNavigation, canGoBack);
  const forwardEnabled = useSyncExternalStore(subscribeNavigation, canGoForward);
  const [data, setData] = useState<StartupSidebar>();
  const [hosts, setHosts] = useState<StartupHost[]>([]);
  const [snapshots, setSnapshots] = useState(() => new Map<string, RemoteSidebar>());
  const [names, setNames] = useState(() => new Map<string, string>());
  const [fault, setFault] = useState<string>();
  const [sidebarError, setSidebarError] = useState<string>();
  const projectMenu = useId();
  const [projectOverride, setProject] = useState<StartupProjectSelection | null>();
  const projectSelection = projectOverride === undefined ? data?.selectedProject : projectOverride;
  const [remoteProject, setRemoteProject] = useState<{ hostId: string; projectId: string }>();
  const homeHostId = remoteProject?.hostId ?? 'local';
  const homeSnapshot = remoteProject && snapshots.get(remoteProject.hostId);
  const homeHost = remoteProject && hosts.find(host => host.hostId === remoteProject.hostId);
  const localProjectId = projectSelection?.type === 'local' ? projectSelection.projectId : undefined;
  const project = remoteProject
    ? homeSnapshot?.data?.projects.find(row => row.id === remoteProject.projectId)
    : data?.projects.find(row => row.id === localProjectId);
  const projectId = project?.id;
  const homeDestinationKnown = remoteProject ? !!project && !!homeHost && !homeSnapshot?.pending && !homeSnapshot?.disconnected
    : !!data && (projectSelection === null || !!project);
  const homeScope = homeHostId === 'local' ? 'new-conversation' : 'new-conversation:' + homeHostId;
  const terminalKey = route ?? JSON.stringify([homeScope, projectId]);
  const [terminalSessions, setTerminalSessions] = useState(() => new Map<string, WorkspaceTerminalSession>());
  const generation = useRef(0);
  const [newChatSend, setNewChatSend] = useState<number>();
  // The original editor keeps a recovery copy of the submitted draft. Wait
  // for its send to settle before a fresh home editor reads that copy.
  const returningToPendingSend = !id && newChatSend !== undefined && newChatSend !== generation.current;
  const workspace = useRef<HTMLDivElement>(null);
  const composer = useRef<ComposerHandle>(null);
  const [suggestedPrompt, setSuggestedPrompt] = useState<{ text: string }>();
  const positions = useRef(new Map<string, number>());
  const chatActions = useRef<{ show(button: HTMLButtonElement): void }>(null);
  const titleControl = useRef<{ edit(): void }>(null);
  const panels = useRef<import('../features/conversation/conversation-panels.tsx').ConversationPanelsHandle>(null);
  const mcpAppTabs = useMemo<NonNullable<React.ContextType<typeof McpAppTabs>>>(() => ({
    open: app => panels.current?.openMcpApp(app),
    close: id => panels.current?.closeMcpApp(id),
  }), []);
  const openChanges = useCallback((turnId: string) => panels.current?.openChanges(turnId), []);
  const branching = useRef(false);
  const archiving = useRef(false);
  const [confirmation, setConfirmation] = useState<{ target: ArchiveTarget; turnId: string; trigger: HTMLElement }>();
  const unlistedThreads = useRef(new Map<string, StartupThread>());
  const sidebarRevisions = useRef(new Map<string, number>());
  const sidebarChangedThreads = useRef(new Map<string, Set<string>>());
  const sidebarCursors = useRef(new Map<string, Set<string>>());
  const sidebarSizes = useRef(new Map<string, number>());
  const loadedSidebarHosts = useRef(new Set(['local']));
  const sshReconnectTimers = useRef(new Map<string, number>());
  const sshReconnectAttempts = useRef(new Map<string, number>());
  useEffect(() => {
    if (data) sidebarSizes.current.set('local', data.threads.length);
    for (const [hostId, snapshot] of snapshots) if (snapshot.data) sidebarSizes.current.set(hostId, snapshot.data.threads.length);
  }, [data, snapshots]);
  const [sidebarOpen, setSidebarOpen] = useState(() => !matchMedia('(max-width: 767px)').matches);
  const [navigationTransition, setNavigationTransition] = useState(false);
  const navigationTransitionTimer = useRef<number | undefined>(undefined);
  const { frame, mobile } = useSidebarGesture(sidebarOpen, setSidebarOpen);
  // Settings has no desktop titlebar trigger. Keep the rail accessible even when
  // arriving from a collapsed chat or crossing the phone breakpoint.
  const railOpen = sidebarOpen || (!mobile && pageRoute.startsWith('/settings'));
  const desktop = useDesktopSidebar(frame, railOpen, mobile);
  const toggleSidebar = () => { desktop.prepare(); setSidebarOpen(value => !value); };
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'b' ||
        (event.target instanceof Element && event.target.closest('input,textarea,[contenteditable=true],.xterm')) || document.querySelector('dialog:modal')) return;
      event.preventDefault();
      toggleSidebar();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  useEffect(() => {
    const revision = sidebarRevisions.current.get('local') ?? 0;
    recent.then(data => {
      if ((sidebarRevisions.current.get('local') ?? 0) !== revision) return;
      for (const thread of unlistedThreads.current.values()) data = recentThread(data, thread);
      setData(previous => (sidebarRevisions.current.get('local') ?? 0) === revision ? previous ?? data : previous);
    }, error => {
      if ((sidebarRevisions.current.get('local') ?? 0) === revision) setFault(String(error));
    });
  }, []);
  const rememberName = useCallback((id: string, name: string, hostId: string, engine?: 'codex' | 'acp') => {
    const key = workspaceChatRoute(hostId, id, engine);
    setNames(previous => previous.get(key) === name ? previous : new Map(previous).set(key, name));
  }, [pageRoute]);
  useEffect(() => { const unsubscribe = onThreadName(rememberName); return () => { unsubscribe(); }; }, [rememberName]);
  useEffect(() => {
    const update = () => {
      const to = currentRoute();
      generation.current++; setFault(undefined); setPageRoute(to);
      if (!isWorkspacePageRoute(to)) { setChatMounted(true); setView(previous => routedView(previous, to)); }
    };
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const refreshSidebar = useCallback(async (hostId: string) => {
    const revisions = sidebarRevisions.current;
    const revision = (revisions.get(hostId) ?? 0) + 1;
    revisions.set(hostId, revision);
    sidebarCursors.current.delete(hostId);
    if (hostId !== 'local') setSnapshots(previous => {
      const snapshot = previous.get(hostId);
      return snapshot?.data && !snapshot.disconnected ? previous : new Map(previous).set(hostId, { ...snapshot, pending: true });
    });
    try {
      const changed = sidebarChangedThreads.current.get(hostId);
      let next = await sidebar(hostId);
      if (revisions.get(hostId) !== revision) return;
      // Re-read the already visible pages so external archives disappear and
      // recency changes keep backend ordering. Appending the old head keeps ghosts.
      const visibleCount = sidebarSizes.current.get(hostId) ?? 0;
      const cursors = new Set<string>();
      while (next.threads.length < visibleCount && next.nextCursor) {
        const cursor = next.nextCursor;
        if (cursors.has(cursor)) { next = { ...next, nextCursor: null }; break; }
        cursors.add(cursor);
        const page = await olderSidebar(hostId, cursor);
        if (revisions.get(hostId) !== revision) return;
        next = { ...next, threads: mergeRows(next.threads, page.threads), nextCursor: page.nextCursor };
      }
      if (hostId === 'local') {
        // Retain confirmed thread identities until the DB-only lister sees them.
        for (const thread of next.threads) unlistedThreads.current.delete(thread.id);
        for (const thread of unlistedThreads.current.values()) next = recentThread(next, thread);
      }
      const listedIds = new Set([...next.threads, ...next.pinnedThreads ?? []].map(thread => thread.id));
      // Confirm only rows provided by the sidebar lists. A metadata read
      // cannot introduce other conversations into this snapshot.
      const confirmations = await Promise.all([...(changed ?? [])].filter(id => listedIds.has(id)).map(async id => {
        try { return { id, result: await readSidebarThread(id, hostId) }; }
        catch { return { id, result: undefined }; }
      }));
      if (revisions.get(hostId) !== revision) return;
      sidebarCursors.current.set(hostId, cursors);
      loadedSidebarHosts.current.add(hostId);
      const confirmed = new Map(confirmations.map(value => [value.id, value.result]));
      const failed = new Set(confirmations.filter(value => !value.result).map(value => value.id));
      const syncError = failed.size ? 'Some chat statuses could not be refreshed. Retrying…' : undefined;
      for (const { id, result } of confirmations) if (result) changed?.delete(id);
      for (const id of changed ?? []) if (!listedIds.has(id)) changed?.delete(id);
      const apply = (previous?: StartupSidebar) => {
        if (revisions.get(hostId) !== revision) return previous;
        const previousRows = new Map([...previous?.pinnedThreads ?? [], ...previous?.threads ?? []].map(row => [row.id, row]));
        const reconcile = (row: StartupThread) => {
          const result = confirmed.get(row.id);
          if (result) return reconcileSidebarThread(row, result);
          // Keep the last confirmed row while its metadata read is unavailable.
          // It can leave only through the ordinary list or an archive event.
          return failed.has(row.id) ? previousRows.get(row.id) ?? row : row;
        };
        return { ...next, threads: next.threads.map(reconcile).sort(compareStartupThreads),
          pinnedThreads: next.pinnedThreads?.map(reconcile) };
      };
      setNames(previous => {
        if (revisions.get(hostId) !== revision) return previous;
        const names = new Map(previous);
        for (const thread of [...next.threads, ...next.pinnedThreads ?? []]) {
          const key = workspaceChatRoute(hostId, thread.id, thread.engine);
          if (names.get(key) === thread.title) names.delete(key);
        }
        return names.size === previous.size ? previous : names;
      });
      if (hostId !== 'local') {
        setSnapshots(previous => revisions.get(hostId) !== revision ? previous
          : new Map(previous).set(hostId, { data: apply(previous.get(hostId)?.data), error: syncError }));
        return;
      }
      setData(apply);
      setSidebarError(syncError);
    } catch (error) {
      if (revisions.get(hostId) !== revision) return;
      if (hostId === 'local') setSidebarError('Chats may be out of date. Retrying…');
      else setSnapshots(previous => revisions.get(hostId) !== revision ? previous : new Map(previous).set(hostId, { data: previous.get(hostId)?.data, disconnected: true,
        error: error instanceof Error ? error.message : String(error) }));
      throw error;
    }
  }, []);
  useEffect(() => {
    let disposed = false, timer: number | undefined;
    const pending = new Set<string>(), reading = new Set<string>();
    const schedule = () => {
      if (!disposed && timer === undefined) timer = window.setTimeout(flush, 100);
    };
    function flush() {
      timer = undefined;
      if (disposed) return;
      for (const hostId of pending) {
        if (reading.has(hostId)) continue;
        pending.delete(hostId); reading.add(hostId);
        void refreshSidebar(hostId).catch(console.error).finally(() => {
          reading.delete(hostId);
          if (pending.has(hostId)) schedule();
        });
      }
    }
    const refresh = ({ hostId, threadId, removed, active, reconcile, disconnected }: SidebarChange = {}) => {
      if (disposed) return;
      if (hostId && !loadedSidebarHosts.current.has(hostId)) return;
      const hosts = hostId ? [hostId] : [...loadedSidebarHosts.current];
      // Every observed change invalidates older list and metadata responses,
      // including read receipts and requests for input or approval.
      for (const id of hosts) sidebarRevisions.current.set(id, (sidebarRevisions.current.get(id) ?? 0) + 1);
      if (hostId && threadId) {
        let changed = sidebarChangedThreads.current.get(hostId);
        if (removed) changed?.delete(threadId);
        else if (reconcile) {
          if (!changed) { changed = new Set(); sidebarChangedThreads.current.set(hostId, changed); }
          changed.add(threadId);
        }
      }
      // Completion keeps the row until its activity and receipt are confirmed
      // together. An active=false event alone must not hide the conversation.
      if (hostId && threadId && (removed || active === true)) {
        const updateRows = (rows: StartupThread[]) => removed ? rows.filter(thread => thread.id !== threadId)
          : rows.map(thread => thread.id === threadId ? { ...thread, active: true as const } : thread);
        const update = (previous?: StartupSidebar) => previous && {
          ...previous, threads: updateRows(previous.threads),
          pinnedThreads: previous.pinnedThreads && updateRows(previous.pinnedThreads),
        };
        if (hostId === 'local') { if (removed) unlistedThreads.current.delete(threadId); setData(update); }
        else setSnapshots(previous => {
          const snapshot = previous.get(hostId);
          return new Map(previous).set(hostId, { ...snapshot, data: update(snapshot?.data) });
        });
      }
      if (disconnected) {
        if (hosts.includes('local')) setSidebarError('Connection lost. Chat statuses may be out of date.');
        setSnapshots(previous => new Map([...previous].map(([id, snapshot]) => hosts.includes(id)
          ? [id, { ...snapshot, pending: false, disconnected: true, error: 'Connection lost. Chat statuses may be out of date.' }] : [id, snapshot])));
        return;
      }
      for (const id of hosts) pending.add(id);
      schedule();
    };
    const foreground = () => { if (!document.hidden) refresh(); };
    const unsubscribe = onSidebarChanged(refresh);
    window.addEventListener('focus', foreground); window.addEventListener('pageshow', foreground);
    window.addEventListener('online', foreground); document.addEventListener('visibilitychange', foreground);
    const reconcile = window.setInterval(refresh, 15_000);
    return () => {
      disposed = true; if (timer !== undefined) clearTimeout(timer); clearInterval(reconcile); unsubscribe();
      window.removeEventListener('focus', foreground); window.removeEventListener('pageshow', foreground);
      window.removeEventListener('online', foreground); document.removeEventListener('visibilitychange', foreground);
    };
  }, [refreshSidebar]);
  useEffect(() => {
    const unsubscribe = onSidebarChanged(({ hostId, disconnected }) => {
      if (!hostId || hostId === 'local') return;
      const profile = hosts.find(host => host.hostId === hostId);
      if (!profile?.autoConnect) return;
      const timers = sshReconnectTimers.current;
      if (!disconnected) {
        const timer = timers.get(hostId);
        if (timer !== undefined) window.clearTimeout(timer);
        timers.delete(hostId);
        sshReconnectAttempts.current.delete(hostId);
        return;
      }
      if (timers.has(hostId)) return;
      const attempt = sshReconnectAttempts.current.get(hostId) ?? 0;
      const delay = Math.min(30_000, 1_000 * 2 ** Math.min(attempt, 5));
      const timer = window.setTimeout(() => {
        timers.delete(hostId);
        sshReconnectAttempts.current.set(hostId, attempt + 1);
        void refreshSidebar(hostId).catch(() => {
          // The next connection-state event schedules another attempt.
          // Keep a fallback here for transports that report only the error.
          if (!timers.has(hostId)) {
            const retry = window.setTimeout(() => {
              timers.delete(hostId);
              void refreshSidebar(hostId).catch(() => {});
            }, delay);
            timers.set(hostId, retry);
          }
        });
      }, delay);
      timers.set(hostId, timer);
    });
    return () => {
      unsubscribe();
      for (const timer of sshReconnectTimers.current.values()) window.clearTimeout(timer);
      sshReconnectTimers.current.clear();
    };
  }, [hosts, refreshSidebar]);
  const loadOlder = useCallback(async (hostId: string, cursor: string) => {
    const revision = sidebarRevisions.current.get(hostId);
    const page = await olderSidebar(hostId, cursor);
    if (sidebarRevisions.current.get(hostId) !== revision) return;
    const cursors = sidebarCursors.current.get(hostId) ?? new Set<string>();
    cursors.add(cursor);
    sidebarCursors.current.set(hostId, cursors);
    const nextCursor = page.nextCursor != null && !cursors.has(page.nextCursor) ? page.nextCursor : null;
    const append = (previous?: StartupSidebar) => sidebarRevisions.current.get(hostId) === revision && previous?.nextCursor === cursor
      ? { ...previous, threads: mergeRows(previous.threads, page.threads), nextCursor } : previous;
    if (hostId === 'local') setData(append);
    else setSnapshots(previous => {
      const snapshot = previous.get(hostId);
      return new Map(previous).set(hostId, { ...snapshot, data: append(snapshot?.data) });
    });
  }, []);
  const connect = useCallback((hostId: string) => { void refreshSidebar(hostId).catch(console.error); }, [refreshSidebar]);
  useEffect(() => {
    let mounted = true;
    void remoteHosts().then(profiles => {
      if (!mounted) return;
      setHosts(profiles);
      for (const host of profiles) if (host.autoConnect || host.hostId === initialView?.stream.hostId) connect(host.hostId);
    }, console.error);
    return () => { mounted = false; };
  }, [connect]);
  useEffect(() => {
    let live = true;
    const refreshProfiles = () => { void remoteHosts().then(profiles => { if (live) setHosts(profiles); }, console.error); };
    const unsubscribe = onHostListChanged(refreshProfiles);
    return () => { live = false; unsubscribe(); };
  }, []);
  const refreshRecent = useCallback((id: string, hostId: string) => {
    if (hostId === 'local' && unlistedThreads.current.has(id)) void refreshSidebar(hostId).catch(console.error);
  }, [refreshSidebar]);
  const { page, more, fault: historyFault } = useConversation(view, refreshRecent);
  const imageHistory = useRef(page?.turns);
  imageHistory.current = page?.turns;
  const subagents = useSubagentDirectory(page?.thread ? id : undefined, hostId);
  const selectedAcpRow = acpSessionId
    ? (data?.threads.find(thread => thread.id === acpSessionId && thread.engine === 'acp')
      ?? data?.pinnedThreads?.find(thread => thread.id === acpSessionId && thread.engine === 'acp'))
    : undefined;
  const terminalCwd = id ? page?.thread?.cwd : acpSessionId ? (acpSnapshot?.cwd ?? selectedAcpRow?.cwd) : undefined;
  const terminalAvailable = activeChatId ? !!terminalCwd : homeDestinationKnown;
  const toggleTerminal = useCallback(() => {
    if (!terminalAvailable) return;
    const sessionId = crypto.randomUUID();
    setTerminalSessions(previous => {
      const next = new Map(previous);
      if (!next.delete(terminalKey)) next.set(terminalKey, { sessionId, hostId: id ? hostId : acpSessionId ? 'local' : homeHostId, cwd: terminalCwd,
        conversationId: id, projectId: activeChatId ? undefined : projectId });
      return next;
    });
  }, [terminalAvailable, terminalKey, terminalCwd, hostId, homeHostId, id, acpSessionId, activeChatId, projectId]);
  useEffect(() => {
    const shortcut = (event: MessageEvent) => {
      if (event.source === window && event.origin === location.origin && event.data?.type === 'toggle-terminal') toggleTerminal();
    };
    window.addEventListener('message', shortcut);
    return () => window.removeEventListener('message', shortcut);
  }, [toggleTerminal]);
  const navigate = useCallback((to: string, prepared?: ConversationView) => {
    const url = new URL('/', location.href);
    if (to !== '/') url.searchParams.set('initialRoute', to);
    generation.current++;
    window.clearTimeout(navigationTransitionTimer.current);
    const internalSettingsNavigation = pageRoute.startsWith('/settings') && to.startsWith('/settings');
    if (internalSettingsNavigation) {
      setNavigationTransition(false);
    } else {
      setNavigationTransition(true);
      navigationTransitionTimer.current = window.setTimeout(() => setNavigationTransition(false), 300);
    }
    window.history.pushState(null, '', url);
    if (matchMedia('(max-width: 767px)').matches) setSidebarOpen(false);
    setPageRoute(to); setFault(undefined);
    if (!isWorkspacePageRoute(to)) { setChatMounted(true); setView(previous => prepared ?? routedView(previous, to)); }
  }, [pageRoute]);
  useEffect(() => {
    if (suggestedPrompt && !id && composer.current) {
      composer.current.appendPrompt(suggestedPrompt.text); setSuggestedPrompt(undefined);
    }
  }, [suggestedPrompt, id]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== location.origin || event.data?.type !== 'navigate-to-route' ||
          typeof event.data.path !== 'string') return;
      if (event.data.path === '/' || isWorkspacePageRoute(event.data.path) || parseWorkspaceThreadRoute(event.data.path) || parseWorkspaceAcpRoute(event.data.path)) navigate(event.data.path);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [navigate]);
  // Register after the route listener, so a notification received during startup
  // can be delivered without reloading the page or losing its draft.
  useEffect(() => {
    void sendHostMessage({ type: 'browser-sidebar-owner-sync', ownerRoutePath: pageRoute }).catch(console.error);
  }, [pageRoute]);
  const branch = useCallback(async (turnId?: string) => {
    if (!stream || branching.current) return;
    const selected = generation.current;
    branching.current = true;
    setFault(undefined);
    try {
      const thread = await forkConversation(stream.threadId, turnId, stream.hostId);
      if (stream.hostId === 'local') {
        const item: StartupThread = { id: thread.id, projectId: thread.projectId ?? null,
          recencyAt: thread.recencyAt ?? thread.updatedAt ?? thread.createdAt,
          ...(thread.modelProvider ? { modelProvider: thread.modelProvider } : {}),
          title: threadDisplayTitle(thread.name, thread.preview).slice(0, 240) };
        unlistedThreads.current.set(thread.id, item);
        setData(data => recentThread(data, item));
      }
      void refreshSidebar(stream.hostId).catch(console.error);
      if (selected === generation.current) navigate(workspaceThreadRoute(stream.hostId, thread.id));
    } catch (error) {
      if (selected === generation.current) setFault(error instanceof WorkspaceRequestError && error.uncertain
        ? 'The host did not confirm the branch. Check the sidebar before trying again.'
        : error instanceof Error ? error.message : String(error));
    } finally { branching.current = false; }
  }, [stream, navigate, refreshSidebar]);
  const acpHarnessId = acpSnapshot?.harnessId ?? selectedAcpRow?.harnessId;
  const acpCwd = acpSnapshot?.cwd ?? selectedAcpRow?.cwd;
  const activeTarget = useMemo<ActiveChatTarget | undefined>(() => route
    ? resolveActiveChatTarget(route, {
      harnessId: activeEngine === 'acp' ? acpHarnessId : undefined,
      harnessLabel: activeEngine === 'acp' ? (acpSnapshot?.harnessLabel ?? undefined) : undefined,
    })
    : undefined, [route, activeEngine, acpHarnessId, acpSnapshot?.harnessLabel]);
  const activeCapabilities = useMemo(() => activeTarget
    ? harnessCapabilities(activeTarget, { supportsCodexSidechat: activeTarget.engine === 'codex' && sidechats.supportsHost(activeTarget.hostId) })
    : undefined, [activeTarget]);
  const isAcpChat = activeTarget?.engine === 'acp';
  const acpLoadTurnActivity = useCallback(
    (turnId: string) => acpSessionId ? fetchAcpTurnItems(acpSessionId, turnId, acpHarnessId) : Promise.resolve([]),
    [acpSessionId, acpHarnessId],
  );
  const acpAssetsSource = useMemo<ConversationAssetsSource | undefined>(() => {
    if (!acpSessionId) return undefined;
    return {
      list: async () => ({
        data: [...(acpTurnsRef.current as unknown as AppServerTurn[])].reverse(),
        nextCursor: null,
      }),
      activity: turnId => fetchAcpTurnItems(acpSessionId, turnId, acpHarnessId),
    };
  }, [acpSessionId, acpHarnessId]);
  const appendActivePrompt = useCallback((text: string) => {
    if (isAcpChat) acpComposer.current?.appendPrompt(text);
    else composer.current?.appendPrompt(text);
  }, [activeEngine]);
  const insertActiveReference = useCallback((reference: import('../features/composer/composer-references.ts').ComposerReference) => {
    if (activeTarget?.engine === 'acp') acpComposer.current?.insertReference(reference);
    else composer.current?.insertReference(reference);
  }, [activeTarget?.engine]);

  const branchAcp = useCallback(async () => {
    if (!acpSessionId || branching.current) return;
    const selected = generation.current;
    branching.current = true;
    setFault(undefined);
    try {
      const forked = await forkAcpSession(acpSessionId, {
        cwd: acpSnapshot?.cwd ?? selectedAcpRow?.cwd,
        harnessId: acpSnapshot?.harnessId ?? selectedAcpRow?.harnessId,
        projectId: acpSnapshot?.projectId ?? selectedAcpRow?.projectId,
      });
      const item: StartupThread = {
        id: forked.sessionId,
        projectId: forked.projectId ?? null,
        engine: 'acp',
        harnessId: forked.harnessId,
        ...(forked.cwd ? { cwd: forked.cwd } : {}),
        recencyAt: Math.floor(Date.now() / 1000),
        title: forked.title || acpSnapshot?.title || selectedAcpRow?.title
          || `${formatAcpHarnessLabel(forked.harnessId ?? acpSnapshot?.harnessId ?? selectedAcpRow?.harnessId)} chat`,
      };
      setData(prev => recentThread(prev, item));
      void refreshSidebar('local').catch(console.error);
      if (selected === generation.current) navigate(workspaceAcpRoute(forked.sessionId));
    } catch (error) {
      if (selected === generation.current) setFault(error instanceof Error ? error.message : String(error));
    } finally { branching.current = false; }
  }, [acpSessionId, acpSnapshot, selectedAcpRow, navigate, refreshSidebar]);
  const saveProject = useCallback((value?: string) => {
    setProject(value ? { type: 'local', projectId: value } : null);
    const selected = generation.current;
    void selectLocalProject(value).catch(error => {
      if (selected === generation.current) setFault(error instanceof Error ? error.message : String(error));
    });
  }, []);
  function chooseProject(value?: string, owner = 'local') {
    if (homeDestinationKnown && value === projectId && owner === homeHostId) return;
    generation.current++;
    setFault(undefined);
    if (owner !== 'local' && value) setRemoteProject({ hostId: owner, projectId: value });
    else {
      setRemoteProject(undefined);
      saveProject(value);
    }
  }
  const visibleAcpHarnesses = useMemo<AcpHarnessSummary[]>(() => {
    if (acpHarnesses.length) return acpHarnesses;
    return [{
      id: defaultAcpHarnessId,
      label: formatAcpHarnessLabel(defaultAcpHarnessId),
      bin: DEFAULT_ACP_BIN,
      args: ['acp'],
      available: true,
      running: false,
      builtIn: true,
      agentInfo: null,
      models: [],
      defaultModelId: null,
      modes: [],
      defaultModeId: null,
      configOptions: [],
      commands: [],
    }];
  }, [acpHarnesses, defaultAcpHarnessId]);
  const activeHomeHarnessId: string | null = homeHostId !== 'local' || homeTarget === 'codex'
    ? null
    : (visibleAcpHarnesses.some(h => h.id === homeTarget) ? homeTarget : defaultAcpHarnessId);
  const engineSwitch = useEngineSwitch(activeHomeHarnessId ?? undefined, visibleAcpHarnesses);
  const effectiveHomeEngine: 'codex' | 'acp' = activeHomeHarnessId ? 'acp' : 'codex';
  const activeHomeHarness = activeHomeHarnessId
    ? visibleAcpHarnesses.find(h => h.id === activeHomeHarnessId) ?? visibleAcpHarnesses[0]
    : undefined;
  const acpStatus = activeHomeHarnessId ? acpStatusByHarness[activeHomeHarnessId] ?? null : null;
  const acpHomeModelId = activeHomeHarnessId ? (acpHomeModelByHarness[activeHomeHarnessId] ?? null) : null;
  const acpHomeThoughtLevel = activeHomeHarnessId ? (acpHomeThoughtByHarness[activeHomeHarnessId] ?? null) : null;
  const setAcpHomeModelId = useCallback((modelId: string) => {
    if (!activeHomeHarnessId) return;
    setAcpHomeModelByHarness(prev => ({ ...prev, [activeHomeHarnessId]: modelId }));
  }, [activeHomeHarnessId]);
  const setAcpHomeThoughtLevel = useCallback((level: string) => {
    if (!activeHomeHarnessId) return;
    setAcpHomeThoughtByHarness(prev => ({ ...prev, [activeHomeHarnessId]: level }));
  }, [activeHomeHarnessId]);

  useEffect(() => {
    let active = true;
    void fetchAcpHarnesses().then(res => {
      if (!active) return;
      if (res.defaultHarnessId) setDefaultAcpHarnessId(res.defaultHarnessId);
      if (res.defaultCwd) setAcpDefaultCwd(res.defaultCwd);
      if (Array.isArray(res.harnesses)) setAcpHarnesses(res.harnesses);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (homeHostId !== 'local' || !projectId) {
      setAcpHomeCwd(undefined);
      return;
    }
    void readProjectFolders('local', projectId).then(folders => {
      if (active) setAcpHomeCwd(folders.roots[0]);
    }).catch(() => {
      if (active) setAcpHomeCwd(undefined);
    });
    return () => { active = false; };
  }, [homeHostId, projectId]);

  const syncAcpHistory = useCallback(async (targetHarnessId?: string) => {
    const harnessId = targetHarnessId ?? activeHomeHarnessId ?? defaultAcpHarnessId;
    setAcpSyncing(true);
    try {
      const status = await fetchAcpStatus(harnessId);
      setAcpStatusByHarness(prev => ({ ...prev, [harnessId]: status }));
      try {
        const saved = localStorage.getItem('yard:acp-permission-policy');
        if (!saved && status.defaultPermissionPolicy) {
          setAcpHomePermissionPolicyState(status.defaultPermissionPolicy);
          localStorage.setItem('yard:acp-permission-policy', status.defaultPermissionPolicy);
        }
      } catch { /* ignore storage restrictions */ }
      if (status.harnesses?.length) setAcpHarnesses(status.harnesses);
      const modelOpt = status.configOptions?.find(o => o.id === 'model' || o.category === 'model');
      const thoughtOpt = status.configOptions?.find(o => o.id === 'thought_level' || o.category === 'thought_level');
      setAcpHomeModelByHarness(prev => ({
        ...prev,
        [harnessId]: prev[harnessId] ?? modelOpt?.currentValue ?? status.defaultModelId ?? status.models?.[0]?.modelId ?? null,
      }));
      setAcpHomeThoughtByHarness(prev => ({
        ...prev,
        [harnessId]: prev[harnessId] ?? thoughtOpt?.currentValue ?? null,
      }));
      if (status.available) {
        await fetchAcpSessions(undefined, harnessId);
        await refreshSidebar('local').catch(() => {});
      }
    } catch (error) {
      setFault(error instanceof Error ? error.message : String(error));
    } finally {
      setAcpSyncing(false);
    }
  }, [activeHomeHarnessId, defaultAcpHarnessId, refreshSidebar]);
  useEffect(() => {
    if (pageRoute === '/acp' || pageRoute === '/acp/') {
      setHomeTarget(defaultAcpHarnessId);
      navigate('/');
    }
  }, [pageRoute, defaultAcpHarnessId, setHomeTarget, navigate]);
  useEffect(() => {
    if (activeChatId || toolPage || !activeHomeHarnessId) return;
    if (acpStatusByHarness[activeHomeHarnessId] && acpSyncedHarnesses.current.has(activeHomeHarnessId)) return;
    acpSyncedHarnesses.current.add(activeHomeHarnessId);
    void syncAcpHistory(activeHomeHarnessId);
  }, [activeChatId, toolPage, activeHomeHarnessId, acpStatusByHarness, syncAcpHistory]);

  function isAcpThread(threadId: string, ownerHostId: string, engine?: 'codex' | 'acp') {
    if (engine === 'acp') return true;
    if (engine === 'codex' || ownerHostId !== 'local') return false;
    return acpSessionId === threadId || !!(data?.threads.some(row => row.id === threadId && row.engine === 'acp')
      || data?.pinnedThreads?.some(row => row.id === threadId && row.engine === 'acp'));
  }
  async function rename(id: string, name: string, hostId: string, engine?: 'codex' | 'acp') {
    if (isAcpThread(id, hostId, engine)) {
      await renameAcpSession(id, name);
      rememberName(id, name, 'local', 'acp');
      await refreshSidebar('local');
      return;
    }
    await renameThread(id, name, hostId);
    rememberName(id, name, hostId, 'codex');
  }
  async function pin(id: string, pinned: boolean, hostId: string, engine?: 'codex' | 'acp') {
    if (isAcpThread(id, hostId, engine)) {
      await setAcpSessionPinned(id, pinned);
      await refreshSidebar('local');
      return;
    }
    await setThreadPinned(id, pinned, hostId);
    await refreshSidebar(hostId);
  }
  async function archive(id: string, hostId: string, engine?: 'codex' | 'acp', stop = false) {
    if (isAcpThread(id, hostId, engine)) {
      await setAcpSessionArchived(id, true, stop);
      archiveRows('local', [id], 0);
      return;
    }
    await archiveThread(id, hostId);
    archiveRows(hostId, [id], 0);
  }
  function archiveRows(hostId: string, ids: string[], failed: number) {
    if (failed) setFault(`${failed} ${failed === 1 ? 'chat was' : 'chats were'} not archived. Reopen the project menu to review the remaining chats.`);
    if (!ids.length) return;
    const archived = new Set(ids);
    const removeThread = (previous?: StartupSidebar) => previous && { ...previous, threads: previous.threads.filter(thread => !archived.has(thread.id)),
      pinnedThreads: previous.pinnedThreads?.filter(thread => !archived.has(thread.id)),
      pinnedIds: previous.pinnedIds.filter(value => !archived.has(value)) };
    if (hostId === 'local') {
      for (const id of ids) unlistedThreads.current.delete(id);
      setData(removeThread);
    } else setSnapshots(previous => {
      const snapshot = previous.get(hostId);
      return new Map(previous).set(hostId, { ...snapshot, data: removeThread(snapshot?.data) });
    });
    const selected = parseWorkspaceThreadRoute(currentRoute());
    const selectedAcp = parseWorkspaceAcpRoute(currentRoute());
    if ((selected?.hostId === hostId && archived.has(selected.threadId)) || (hostId === 'local' && selectedAcp && archived.has(selectedAcp.sessionId))) navigate('/');
    void refreshSidebar(hostId).catch(console.error);
  }
  function reportFault(error: unknown) { setFault(error instanceof Error ? error.message : String(error)); }
  async function requestArchive(target: ArchiveTarget, trigger: HTMLElement, approvedTurn?: string) {
    if (archiving.current) return;
    archiving.current = true;
    setConfirmation(undefined);
    try {
      if (isAcpThread(target.id, target.hostId, target.engine)) {
        const running = (acpSessionId === target.id && !!acpSnapshot?.running)
          || !!data?.threads.find(row => row.id === target.id && row.engine === 'acp')?.active;
        if (running && !approvedTurn) {
          setConfirmation({ target: { ...target, engine: 'acp' }, turnId: 'acp-running', trigger });
          return;
        }
        await archive(target.id, 'local', 'acp', !!approvedTurn);
        window.dispatchEvent(new CustomEvent('yard-thread-archived', { detail: { ...target, hostId: 'local', engine: 'acp' } }));
        return;
      }
      const turnId = await activeTurnBeforeArchive(target.id, target.hostId);
      if (turnId && turnId !== approvedTurn) {
        setConfirmation({ target, turnId, trigger });
        return;
      }
      if (turnId) await interruptTurn(target.id, turnId, target.hostId);
      await archive(target.id, target.hostId, 'codex');
      window.dispatchEvent(new CustomEvent('yard-thread-archived', { detail: target }));
    } finally { archiving.current = false; }
  }
  const threadSidebar = hostId === 'local' ? data : snapshots.get(hostId)?.data;
  const selectedThread = id
    ? (threadSidebar?.threads.find(thread => thread.id === id) ?? threadSidebar?.pinnedThreads?.find(thread => thread.id === id))
    : selectedAcpRow;
  const title = route ? names.get(route) ?? (id
    ? (page?.thread?.name?.trim() || selectedThread?.title || (page?.thread ? threadDisplayTitle(page.thread.name, page.thread.preview) : undefined))
    : (acpSnapshot?.title || selectedAcpRow?.title
      || `${formatAcpHarnessLabel(selectedAcpRow?.harnessId ?? acpSnapshot?.harnessId)} chat`)) : undefined;
  const openWorkerThread = useCallback((target: import('../features/conversation/conversation-panels.tsx').WorkerThreadTarget) => {
    const targetRoute = workspaceChatRoute(target.hostId, target.id, target.engine);
    const narrow = matchMedia('(max-width: 767px)').matches;
    if (!activeChatId || narrow) {
      navigate(targetRoute);
      return;
    }
    if (!panels.current) {
      navigate(targetRoute);
      return;
    }
    panels.current.openWorkerThread(target);
  }, [activeChatId, navigate]);
  const threadProject = id
    ? threadSidebar?.projects.find(project => project.id === (page?.thread?.projectId ?? selectedThread?.projectId))
    : data?.projects.find(project => project.id === (acpSnapshot?.projectId ?? selectedAcpRow?.projectId));
  const localThreadProjectId = ((id && hostId === 'local') || acpSessionId) ? threadProject?.id : undefined;
  useEffect(() => {
    if (data && localThreadProjectId && localThreadProjectId !== localProjectId) saveProject(localThreadProjectId);
  }, [data, localThreadProjectId, localProjectId, saveProject]);
  function displayNames(data: StartupSidebar | undefined, hostId: string) {
    if (!data || !names.size) return data;
    const applyName = (thread: StartupThread) => {
      const name = names.get(workspaceChatRoute(hostId, thread.id, thread.engine));
      return name ? { ...thread, title: name } : thread;
    };
    return { ...data, threads: data.threads.map(applyName), pinnedThreads: data.pinnedThreads?.map(applyName) };
  }
  const remotes = hosts.map(host => {
    const snapshot = snapshots.get(host.hostId);
    return { ...host, ...snapshot, data: displayNames(snapshot?.data, host.hostId) };
  });
  const homeProjects = [
    ...(data?.projects ?? []).map(project => ({ ...project, hostId: 'local' })),
    ...remotes.flatMap(remote => !remote.pending && !remote.disconnected ? (remote.data?.projects ?? []).map(project => ({
      ...project, hostId: remote.hostId, hostLabel: remote.displayName,
    })) : []),
  ];
  function newChat(target?: { id: string; hostId: string }) {
    navigate('/');
    if (target) chooseProject(target.id, target.hostId);
    else if (activeChatId && hostId === 'local') setRemoteProject(undefined);
    else if (id && threadProject && snapshots.get(hostId)?.data) chooseProject(threadProject.id, hostId);
    requestAnimationFrame(() => {
      if (effectiveHomeEngine === 'acp' && (target?.hostId ?? homeHostId) === 'local') acpComposer.current?.focus();
      else composer.current?.focus();
    });
  }
  async function sendHomeAcp(text: string, attachments: AcpPromptAttachment[]) {
    setFault(undefined);
    const harnessId = activeHomeHarnessId ?? defaultAcpHarnessId;
    let cwd = acpHomeCwd ?? acpStatus?.defaultCwd;
    if (!cwd && projectId) {
      try {
        const folders = await readProjectFolders('local', projectId);
        if (folders.roots[0]) cwd = folders.roots[0];
      } catch { /* fall back to defaultCwd */ }
    }
    const session = await createAcpSession({
      harnessId,
      cwd,
      modelId: acpHomeModelId ?? undefined,
      thoughtLevel: acpHomeThoughtLevel ?? undefined,
      permissionPolicy: acpHomePermissionPolicy,
      planMode: acpHomePlanMode,
      prompt: text,
      attachments,
      projectId: projectId ?? null,
    });
    const item: StartupThread = {
      id: session.sessionId,
      projectId: projectId ?? null,
      active: true,
      engine: 'acp',
      harnessId: session.harnessId ?? harnessId,
      cwd: session.cwd,
      recencyAt: Math.floor(Date.now() / 1000),
      title: session.title,
    };
    setData(prev => recentThread(prev, item));
    navigate(workspaceAcpRoute(session.sessionId));
    void refreshSidebar('local').catch(() => {});
  }
  function commands(): WorkspaceCommand[] {
    return [
      { key: 'new', label: 'New chat', group: 'Quick actions', icon: <SquarePen size={14} />, run: () => newChat() },
      { key: 'standalone', label: 'New standalone chat', group: 'Chat', icon: <SquarePen size={14} />,
        run: () => { chooseProject(undefined); navigate('/'); } },
      { key: 'focus', label: 'Focus main chat', group: 'Navigation', run: () => composer.current?.focus() },
      ...(backEnabled ? [{ key: 'back', label: 'Back', group: 'Navigation', icon: <ArrowLeft size={14} />, run: () => window.history.back() }] : []),
      ...(forwardEnabled ? [{ key: 'forward', label: 'Forward', group: 'Navigation', icon: <ArrowRight size={14} />, run: () => window.history.forward() }] : []),
      { key: 'sidebar', label: 'Toggle sidebar', group: 'Panels', icon: <PanelLeft size={14} />, run: toggleSidebar },
      ...(terminalAvailable ? [{ key: 'terminal', label: 'Open terminal', group: 'Panels', icon: <SquareTerminal size={14} />, run: toggleTerminal }] : []),
      { key: 'scheduled', label: 'Go to scheduled tasks', group: 'Navigation', icon: <CalendarClock size={14} />,
        run: () => navigate('/automations') },
      { key: 'plugins', label: 'Go to skills', group: 'Skills', icon: <AtSign size={14} />, run: () => navigate('/skills') },
      { key: 'settings', label: 'Open settings', group: 'Navigation', run: () => navigate(matchMedia('(max-width: 767px)').matches ? '/settings' : '/settings/general-settings') },
    ];
  }
  return <div ref={frame} className="yard-source-frame relative flex flex-col _Layout_etoz9_2" data-app-shell-frame="true" data-settings-page={pageRoute?.startsWith('/settings')} data-module={toolPage}
    data-app-shell-sidebar-open={railOpen} data-app-shell-responsive-sidebar="true">
    <header className="yard-source-titlebar" data-app-shell-titlebar="true" data-source-chat={!toolPage && activeChatId ? '' : undefined}
      inert={(mobile && sidebarOpen) || undefined} aria-hidden={(mobile && sidebarOpen) || undefined}>
      <button type="button" title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'} aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        data-app-shell-sidebar-trigger={!(mobile && sidebarOpen) ? 'true' : undefined} aria-controls="app-shell-sidebar" aria-expanded={sidebarOpen}
        onPointerMove={() => desktop.hover(true)} onPointerLeave={() => desktop.hover(false)}
        onClick={toggleSidebar}><WorkspaceIcon name={sidebarOpen ? 'sidebar' : 'sidebarClosed'} /></button>
      <button type="button" title="Back" aria-label="Back" disabled={!backEnabled}
        onClick={() => window.history.back()}><WorkspaceIcon name="back" /></button>
      <button type="button" title="Forward" aria-label="Forward" disabled={!forwardEnabled}
        onClick={() => window.history.forward()}><WorkspaceIcon name="back" className="rotate-180" /></button>
      {!toolPage && activeChatId && title && <ThreadTitle key={route} ref={titleControl} actions={button => chatActions.current?.show(button)} name={title} project={threadProject?.label}
        rename={name => rename(activeChatId, name, isAcpChat ? 'local' : hostId, activeEngine)} />}
    </header>
    <div className="yard-source-body" data-app-shell-workspace-row="true">
      <aside inert={!railOpen && !desktop.peek} aria-hidden={!railOpen && !desktop.peek} className="yard-source-sidebar" aria-label="Sidebar"
        data-testid={desktop.peek ? 'app-shell-floating-left-panel' : undefined}
        onPointerEnter={() => { if (desktop.peek) desktop.hover(true); }} onPointerLeave={() => desktop.hover(false)}>
        <button type="button" className="yard-source-drawer-toggle" title="Hide sidebar" aria-label="Hide sidebar"
          data-app-shell-sidebar-trigger={mobile && sidebarOpen ? 'true' : undefined} aria-controls="app-shell-sidebar" aria-expanded={sidebarOpen}
          onClick={toggleSidebar}><WorkspaceIcon name="sidebar" /></button>
        <ActivityRail page={toolPage ? pageRoute : undefined} chat={route ?? '/'} navigate={navigate} />
        <Sidebar data={displayNames(data, 'local')} remotes={remotes} active={pageRoute}
          selectedHomeProject={!activeChatId && projectId ? { id: projectId, hostId: homeHostId } : undefined} syncError={sidebarError}
          currentThread={page?.thread
            ? { id: page.thread.id, hostId, latestTurn: page.turns.at(-1) }
            : acpSessionId
              ? { id: acpSessionId, hostId: 'local', latestTurn: acpTurns.at(-1) }
              : undefined}
          newChat={newChat} rename={rename} updateProject={async (owner, projectId, action) => {
            await updateSidebarProject(owner, projectId, action);
            if (action.operation === 'remove' && owner === 'local') setProject(current =>
              current?.type === 'local' && current.projectId === projectId ? null : current);
            await refreshSidebar(owner);
          }}
          pin={pin} archive={requestArchive} projectArchived={archiveRows} connect={connect} select={to => navigate(to)} loadOlder={loadOlder} commands={commands}
          refresh={refreshSidebar} openWorkerThread={openWorkerThread} deleted={(owner, ids) => {
            archiveRows(owner, ids, 0);
            if ((owner === hostId && id && ids.includes(id)) || (owner === 'local' && acpSessionId && ids.includes(acpSessionId))) navigate('/');
          }} />
        <SidebarSplitter />
      </aside>
      {toolPage && <div className="yard-source-workspace yard-source-tool-workspace" data-app-navigation-transition={navigationTransition ? '' : undefined} inert={mobile && sidebarOpen} aria-hidden={mobile && sidebarOpen}><Suspense fallback={<div className="yard-navigation-loading" role="status" aria-label="Loading"><span aria-hidden="true" /></div>}>
        {(() => {
          const props = { route: pageRoute, navigate, hosts: [{ hostId: 'local', label: 'Local' }, ...hosts.map(host => {
              const remote = remotes.find(item => item.hostId === host.hostId);
              return { hostId: host.hostId, label: host.displayName, state: remote?.pending ? 'Connection pending' :
                remote?.data && !remote.disconnected ? 'Connected' : 'Disconnected' };
            })],
            projects: [{ hostId: 'local', data }, ...remotes].flatMap(source =>
            (source.data?.projects ?? []).map(project => ({ id: project.id, label: project.label, hostId: source.hostId }))) };
          return pageRoute.startsWith('/feishu') ? <FeishuPage route={pageRoute} navigate={navigate} projects={props.projects} /> :
            pageRoute.startsWith('/codeup') ? <CodeupPage navigate={navigate} /> :
            pageRoute.startsWith('/settings') ? <SettingsPage {...props} /> : pageRoute.startsWith('/automations') ? <ScheduledPage {...props} /> :
            pageRoute.startsWith('/usage') ? <UsagePage {...props} /> : <PluginsPage {...props} />;
        })()}
      </Suspense></div>}
      {chatMounted && <div className="yard-source-workspace" ref={workspace} hidden={toolPage} inert={toolPage || (mobile && sidebarOpen)} aria-hidden={toolPage || (mobile && sidebarOpen)}>
      <ScopedComposerContext scope={activeChatId ? conversationScope(activeChatId, isAcpChat ? 'local' : hostId) : homeScope} hostId={activeChatId ? (isAcpChat ? 'local' : hostId) : homeHostId} threadId={activeChatId}
        insertReference={insertActiveReference} appendPrompt={appendActivePrompt}>
      <WorkspaceMessageActions value={{ navigate, suggestTask: text => { navigate('/'); setSuggestedPrompt({ text }); } }}>
      <McpAppTabs value={id ? mcpAppTabs : null}>
      {activeChatId && title && <HeaderChatActions ref={chatActions} key={'header:' + route}
        pinned={(isAcpChat ? data?.pinnedIds.includes(activeChatId) : threadSidebar?.pinnedIds.includes(activeChatId)) ?? false}
        pending={!!confirmation} engine={activeEngine} rename={() => titleControl.current?.edit()}
        pin={() => void pin(activeChatId, !(isAcpChat ? data?.pinnedIds.includes(activeChatId) : threadSidebar?.pinnedIds.includes(activeChatId)), isAcpChat ? 'local' : hostId, activeEngine).catch(reportFault)}
        fork={isAcpChat ? () => void branchAcp() : () => void branch()}
        copy={action => void copyChat(action, activeChatId, isAcpChat ? 'local' : hostId, title, terminalCwd, activeEngine).catch(reportFault)}
        hasDirectory={!!terminalCwd}
        archive={trigger => void requestArchive({ id: activeChatId, hostId: isAcpChat ? 'local' : hostId, title, engine: activeEngine }, trigger).catch(reportFault)}
        sidechat={(isAcpChat || sidechats.supportsHost(hostId)) ? () => panels.current?.createSidechat() : undefined} />}
      <main className="yard-source-main" data-app-shell-main-content-layout="default">
        <AsyncQuestionsProvider key={route ?? '/'} stream={stream} history={page?.turns}>
        {(fault || historyFault) && <p role="alert">{fault ?? historyFault}</p>}
        {!activeChatId && (data || remoteProject) && !homeDestinationKnown && <p role="status">
          {homeHost && (homeSnapshot?.pending || homeSnapshot?.disconnected)
            ? homeSnapshot.pending ? 'Connecting to ' + homeHost.displayName + '…' : homeHost.displayName + ' is offline.'
            : 'Choose a project for this chat.'}
        </p>}
        {stream ? <ConversationSurface target={activeTarget!} capabilities={activeCapabilities!} links={
          { cwd: page?.thread?.cwd ?? '', hostId, threadId: stream.threadId, engine: 'codex',
            open: file => panels.current?.openOutput(file),
            openSession: (target, options) => panels.current?.openSession(target, options),
            openPage: url => panels.current?.openPage(url),
            reveal: file => panels.current?.revealOutput(file),
            appendPrompt: text => composer.current?.appendPrompt(text),
            openImages: (images, selectedId) => panels.current?.openImages(images, selectedId, { composer: () => composer.current, stream,
              turns: page?.turns, readHistory: () => imageHistory.current, title }) }}>
          <Transcript positions={positions.current} key={route} page={page} stream={stream} more={more} branch={branch} openChanges={hostId === 'local' ? openChanges : undefined}
            onQuote={quote => composer.current?.addQuote(quote)}
            onSideQuote={sidechats.supportsHost(hostId) ? quote => panels.current?.createSidechat(quote) : undefined}
            onFollowup={text => composer.current?.appendPrompt(text, 'followup')}
            subagents={subagents} openSubagent={(childId, name) => panels.current?.openSubagent(childId, name)}
            stop={turnId => composer.current?.stop(turnId) ?? Promise.resolve()}
            runMessageEdit={run => composer.current?.runMessageEdit(run) ?? Promise.reject(new Error('The editor is not ready.'))} />
        </ConversationSurface> : acpSessionId ? <ConversationSurface target={activeTarget!} capabilities={activeCapabilities!} links={{
          cwd: acpCwd ?? '',
          hostId: 'local',
          threadId: acpSessionId,
          engine: 'acp',
          harnessId: selectedAcpRow?.harnessId ?? acpSnapshot?.harnessId,
          open: file => panels.current?.openOutput(file),
          openSession: (target, options) => panels.current?.openSession(target, options),
          openPage: url => panels.current?.openPage(url),
          reveal: file => panels.current?.revealOutput(file),
          appendPrompt: text => acpComposer.current?.appendPrompt(text),
          openImages: (images, selectedId) => {
            const selected = images.find(img => img.id === selectedId) ?? images[0];
            if (selected) panels.current?.openImagePreview(selected, 'local');
          },
        }}>
          <AcpConversation
            key={acpSessionId}
            sessionId={acpSessionId}
            harnessId={selectedAcpRow?.harnessId}
            cwd={selectedAcpRow?.cwd}
            composerRef={acpComposer}
            onSnapshot={setAcpSnapshot}
            onTurnsChange={setAcpTurns}
            onError={setFault}
            openChanges={openChanges}
            onSideQuote={quote => panels.current?.createSidechat(quote)}
            openSubagent={(childId, name) => panels.current?.openSubagent(childId, name)}
            openQueuedSidechat={item => panels.current?.openQueuedAcpSidechat(item) ?? Promise.resolve()}
          />
        </ConversationSurface> : <HomePendingMessages scope={homeScope} hostId={homeHostId}><div className="yard-source-welcome">
          <div className="relative size-14" data-testid="home-icon" aria-hidden="true" />
          <div className="heading-xl text-center text-default">{project ? <>
            <span className="inline-block max-w-full">What should we work on in <button type="button" popoverTarget={projectMenu}
              aria-haspopup="dialog" className="yard-source-home-project inline-block max-w-full cursor-interaction align-baseline break-words whitespace-normal underline decoration-text-tertiary decoration-dotted decoration-[1px] underline-offset-4 hover:text-secondary">{project.label}?</button></span>
          </> : 'What should we build?'}</div>
          <div className="yard-engine-switch" role="tablist" aria-label="Agent harness" ref={engineSwitch}>
            <span className="yard-engine-switch-thumb" aria-hidden="true" />
            <button type="button" role="tab" className="yard-engine-switch-btn" aria-selected={effectiveHomeEngine === 'codex'}
              onClick={() => setHomeTarget('codex')}><HarnessIcon harnessId="codex" />Codex</button>
            {visibleAcpHarnesses.map(harness => (
              <button
                key={harness.id}
                type="button"
                role="tab"
                className="yard-engine-switch-btn"
                aria-selected={activeHomeHarnessId === harness.id}
                disabled={homeHostId !== 'local'}
                title={homeHostId !== 'local'
                  ? `${harness.label} 仅支持本机项目`
                  : harness.available
                    ? `使用 ${harness.label} (ACP) 发起对话`
                    : (harness.error || `${harness.label} CLI 不可用`)}
                onClick={() => setHomeTarget(harness.id)}
              >
                <HarnessIcon harnessId={harness.id} />{harness.label}
              </button>
            ))}
          </div>
        </div></HomePendingMessages>}
        {!acpSessionId && <div className="yard-source-composer">
          {stream && page?.thread?.cwd && <PendingHooksNotice hostId={hostId} cwd={page.thread.cwd} />}
          {!stream && activeHomeHarnessId ? <AcpComposer
            ref={acpComposer}
            scope={`acp-home:${activeHomeHarnessId}:${projectId ?? 'standalone'}`}
            cwd={acpHomeCwd ?? acpStatus?.defaultCwd ?? acpDefaultCwd}
            harnessId={activeHomeHarnessId}
            harnessLabel={activeHomeHarness?.label ?? formatAcpHarnessLabel(activeHomeHarnessId)}
            placeholder={acpStatus && !acpStatus.available
              ? (acpStatus.error || `${activeHomeHarness?.label ?? activeHomeHarnessId} CLI unavailable`)
              : 'Do anything'}
            disabled={!homeDestinationKnown || (acpStatus !== null && !acpStatus.available)}
            projects={{ menuId: projectMenu, options: homeProjects,
              selected: project && { ...project, hostId: homeHostId, hostLabel: homeHost?.displayName }, select: chooseProject }}
            configOptions={acpStatus?.configOptions ?? activeHomeHarness?.configOptions ?? []}
            fallbackModels={acpStatus?.models ?? activeHomeHarness?.models ?? []}
            fallbackModelId={acpStatus?.defaultModelId ?? activeHomeHarness?.defaultModelId ?? null}
            selectedModel={acpHomeModelId}
            selectedThoughtLevel={acpHomeThoughtLevel}
            permissionPolicy={acpHomePermissionPolicy}
            planMode={acpHomePlanMode}
            showFullAccessNotice={false}
            commands={acpStatus?.commands ?? activeHomeHarness?.commands ?? []}
            onSelectModel={setAcpHomeModelId}
            onSelectThoughtLevel={setAcpHomeThoughtLevel}
            onSelectPermissionPolicy={setAcpHomePermissionPolicy}
            onTogglePlanMode={setAcpHomePlanMode}
            onSync={() => void syncAcpHistory(activeHomeHarnessId)}
            syncing={acpSyncing}
            onSend={sendHomeAcp}
          /> : !returningToPendingSend && <Composer ref={composer} key={route ?? homeScope} scope={id ? conversationScope(id, hostId) : homeScope} label={id ? 'Work with Codex' : 'Do anything'}
            openGoal={(threadId, hostId) => panels.current?.openGoal(threadId, hostId)}
            stream={stream} historyTurns={page?.turns} projectId={id ? undefined : projectId} draftHostId={homeHostId}
            destinationKnown={!!id || homeDestinationKnown}
            openChanges={id && hostId === 'local' ? openChanges : undefined}
            openQueuedSidechat={id && sidechats.supportsHost(hostId) ? async item => {
              await panels.current?.openQueuedSidechat(item);
            } : undefined}
            projects={id ? undefined : { menuId: projectMenu, options: homeProjects,
              selected: project && { ...project, hostId: homeHostId, hostLabel: homeHost?.displayName }, select: chooseProject }}
            onSend={stream ? page ? async (text, _permission, attachments, clientUserMessageId, options) => {
              const sendingGeneration = generation.current;
              const stillSelected = () => generation.current === sendingGeneration;
              const { turn } = await sendExistingThread(stream.threadId, text, stillSelected, attachments, stream.hostId, clientUserMessageId, options);
              if (stillSelected()) stream.acknowledge(turn);
            } : undefined : homeDestinationKnown ? async (text, permissionChoice, attachments, clientUserMessageId, options) => {
              const sendingGeneration = generation.current;
              const stillComposing = () => generation.current === sendingGeneration && currentRoute() === '/';
              setNewChatSend(sendingGeneration);
              let prepared: TurnStream | undefined;
              try {
                const { thread, turn } = await sendNewThread(projectId, homeHostId, text, id => {
                  prepared = prepareStream(id, homeHostId);
                }, permissionChoice, attachments, clientUserMessageId, options);
                prepared?.acknowledge(turn);
                const threadScope = conversationScope(thread.id, homeHostId);
                if (stillComposing()) pendingMessages.move(homeScope, threadScope, clientUserMessageId, turn.id);
                const item: StartupThread = { id: thread.id, projectId: thread.projectId ?? projectId ?? null,
                  active: true, recencyAt: thread.recencyAt ?? thread.updatedAt ?? thread.createdAt,
                  ...(thread.modelProvider ? { modelProvider: thread.modelProvider } : {}),
                  title: threadDisplayTitle(thread.name, thread.preview || text,
                    attachments[0]?.pastedText?.preview || attachments[0]?.name).slice(0, 240) };
                if (homeHostId === 'local') {
                  unlistedThreads.current.set(thread.id, item);
                  setData(data => recentThread(data, item));
                } else void refreshSidebar(homeHostId).catch(console.error);
                return async () => {
                  try {
                    if (!prepared || !stillComposing()) return;
                    await moveComposerDraft(homeScope, threadScope);
                    if (!stillComposing()) return;
                    navigate(workspaceThreadRoute(homeHostId, thread.id), { stream: prepared, seed: { thread, turns: [], nextCursor: null } });
                    prepared = undefined;
                  } finally {
                    setNewChatSend(undefined);
                  }
                };
              } catch (error) {
                setNewChatSend(undefined);
                if (!stillComposing()) setFault(error instanceof WorkspaceRequestError && error.uncertain
                  ? 'Yard did not confirm the new chat. Check the sidebar before sending again.'
                  : 'Could not send the first message. Your draft is in New chat. ' + (error instanceof Error ? error.message : String(error)));
                throw error;
              }
            } : undefined} />}
        </div>}
        </AsyncQuestionsProvider>
        {[...terminalSessions].map(([key, session]) => <TerminalPanel key={session.sessionId} session={session} visible={key === terminalKey}
          close={() => setTerminalSessions(previous => { const next = new Map(previous); next.delete(key); return next; })} />)}
      </main>
      <HomeFiles key={terminalKey} scope={activeChatId ? undefined : terminalKey} projectId={projectId} hostId={homeHostId} ready={homeDestinationKnown} />
      {activeChatId && <ConversationPanels key={route} ref={panels}
        target={activeTarget}
        capabilities={activeCapabilities}
        engine={activeEngine}
        harnessId={isAcpChat ? acpHarnessId : undefined}
        acpSnapshot={isAcpChat ? acpSnapshot : undefined}
        assetsSource={isAcpChat ? acpAssetsSource : undefined}
        loadTurnActivity={isAcpChat ? acpLoadTurnActivity : undefined}
        acpSubagents={isAcpChat ? acpSubagents : undefined}
        parentId={activeChatId}
        hostId={isAcpChat ? 'local' : hostId}
        title={title}
        workspace={workspace}
        cwd={isAcpChat ? acpCwd : page?.thread?.cwd}
        turns={isAcpChat ? (acpTurns as unknown as AppServerTurn[]) : page?.turns}
        stream={isAcpChat ? undefined : stream}
        subagents={subagents}
        attachSource={() => isAcpChat ? acpComposer.current?.openAttachmentPicker() : composer.current?.openAttachmentPicker()}
        appendPrompt={appendActivePrompt}
        insertReference={insertActiveReference}
        insertPlugin={isAcpChat ? undefined : plugin => composer.current?.insertPlugin(plugin)}
        openBottomTerminal={() => { if (!terminalSessions.has(terminalKey)) toggleTerminal(); }}
        createOutput={type => isAcpChat ? acpComposer.current?.appendPrompt(`Create a ${type.kind}`) : composer.current?.appendOutput(type)} />}
      </McpAppTabs>
      </WorkspaceMessageActions>
      </ScopedComposerContext>
      </div>}
    </div>
    <button type="button" className="yard-source-sidebar-dismiss" aria-label="Close sidebar" tabIndex={-1}
      aria-hidden={!mobile || !sidebarOpen} onClick={() => setSidebarOpen(false)} />
    {confirmation && <ArchiveConfirmation title={confirmation.target.title}
      cancel={() => { setConfirmation(undefined); confirmation.trigger.focus({ preventScroll: true }); }}
      accept={() => void requestArchive(confirmation.target, confirmation.trigger, confirmation.turnId).catch(reportFault)} />}
  </div>;
}

const html = document.documentElement;
const stored = browserAtoms();
const width = stored['sidebar-width'];
if (typeof width === 'number' && Number.isFinite(width)) html.style.setProperty('--yard-source-sidebar-width', Math.max(240, Math.min(520, width)) + 'px');
Object.assign(html.dataset, { codexWindowType: 'electron', windowType: 'electron', codexOs: 'linux', codexWindowChrome: 'application-menu' });
startWorkspacePreferences();
createRoot(document.getElementById('root')!).render(<FileContextMenuProvider>
  <FeishuConnectionProvider><CodeupConnectionProvider><App /></CodeupConnectionProvider></FeishuConnectionProvider>
</FileContextMenuProvider>);
