import { hostClient as events } from '../../platform/host-transport-browser.ts';
import { Check, ChevronDown, LoaderCircle, Monitor } from 'lucide-react';
import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { workspaceAcpRoute, workspaceChatRoute, workspaceThreadRoute } from '../../platform/history-startup.ts';
import { deleteAcpSession, forkAcpSession, formatAcpHarnessLabel, markAllAcpSessionsRead, setAcpSessionArchived, setAcpSessionProject, setAcpSessionReadState } from '../acp/acp-client.ts';
import { groupSidebarLineage, modelProviderOptions, sidebarActivity, type ModelProviderOption, type SidebarLineageGroup, type StartupHost, type StartupProject, type StartupSidebar, type StartupThread } from '@agent-yard/agent-core';
import { activeTurnBeforeArchive, archiveProjectTargets, archiveThread, browserAtoms, composerModels, forkConversation, onSidebarChanged, projectSections, request, updateSidebarProject, writeAtom } from '../../platform/host.ts';
import { DeleteChatConfirmation, SidebarThreadMenu, type ThreadAction } from './sidebar-thread-menu.tsx';
import { isBlockingRequest, isInputRequest, useTurnRequests } from '../tools/turn-requests.tsx';
import { SidebarFold } from './sidebar-fold.tsx';
import { SidebarProjectRow } from './sidebar-project.tsx';
import { WorkspaceSearch, type WorkspaceCommand } from '../search/workspace-search.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { SidebarThreadRow } from './sidebar-thread-row.tsx';
import type { WorkerThreadTarget } from '../conversation/conversation-panels.tsx';
import { AddProjectButton, SidebarOptions, SidebarSectionDialog, SidebarSectionHeading } from './sidebar-controls.tsx';
import { ProjectMarker } from './project-marker.tsx';
import { clearTransientHostConnectionError, hiddenProjectsKey, isTransientHostConnectionMessage, matchesProviderFilter, projectVisibility, projectExpandedKey, providerFilterFor, providerFilterKey, reorderSidebarItems, sidebarPreferences, sortSidebarThreads } from './sidebar-preferences.ts';
import { markSidebarThread, moveSidebarThreadProject, permanentlyDeleteSidebarThread, reorderSidebarProjects } from './sidebar-host.ts';
import { copyChat } from './thread-copy.ts';
import { record } from '@agent-yard/protocol';
import { appServerNotification } from '@agent-yard/agent-core';
import { sectionAtom, type ProjectSection } from '../../platform/browser-sidebar-sections.ts';
import { useSidebarSectionThreads } from './sidebar-section-threads.ts';
import './sidebar.css';

const projectPreviewRows = 10;
const recentPageRows = 20;
const AddProject = lazy(() => import('../settings/project-settings.tsx').then(module => ({ default: module.AddSidebarProject })));
export type RemoteSidebar = { data?: StartupSidebar; pending?: boolean; disconnected?: boolean; error?: string };
export type ArchiveTarget = { id: string; hostId: string; title: string; engine?: 'codex' | 'acp' };
type ThreadTarget = ArchiveTarget & Omit<StartupThread, 'id' | 'title'> & { pinned: boolean; key: string };
type HostedThread = StartupThread & { hostId: string };
type HostedProject = StartupProject & { hostId: string };
const sidebarIdentity = ({ hostId, id, engine }: { hostId: string; id: string; engine?: 'codex' | 'acp' }) => workspaceChatRoute(hostId, id, engine);

function SidebarActivity({ text }: { text: string }) {
  return text ? <span className="yard-source-sidebar-activity" title={'Loaded chats: ' + text} aria-hidden="true">{text}</span> : null;
}

function GroupHeading({ label, count, editCount, id, open, toggle, activity, children }: {
  label: string; count?: string; editCount?(): void; id: string; open: boolean; toggle(): void; activity: string; children?: ReactNode;
}) {
  return <h2 className="yard-sidebar-section-heading">
    <button type="button" className="yard-source-projects-toggle" aria-label={label}
      aria-expanded={open} aria-controls={id} aria-description={activity ? 'Loaded chats: ' + activity : undefined}
      onClick={toggle}>
      <span>{label}</span>{count && !editCount && <small className="yard-project-count">{count}</small>}<ChevronDown size={13} aria-hidden="true" /><SidebarActivity text={activity} />
    </button>
    {count && editCount && <button type="button" className="yard-project-count" title="Project visibility"
      aria-label={'Project visibility ' + count} onClick={editCount}>{count}</button>}
    {children}
  </h2>;
}

export function Sidebar({ data, remotes, active, currentThread, selectedHomeProject, syncError, select, newChat, updateProject, connect, rename, pin, archive, projectArchived, loadOlder, commands, refresh, deleted, openWorkerThread }: {
  data: StartupSidebar | undefined;
  remotes: Array<StartupHost & RemoteSidebar>;
  active?: string;
  currentThread?: { id: string; hostId: string; latestTurn?: { status?: string; error?: { message?: string } | null } };
  selectedHomeProject?: { id: string; hostId: string };
  syncError?: string;
  select(route: string): void;
  newChat(project?: { id: string; hostId: string }): void;
  updateProject(hostId: string, projectId: string, action: Parameters<typeof updateSidebarProject>[2]): Promise<void>;
  connect(hostId: string): void;
  rename(id: string, name: string, hostId: string, engine?: 'codex' | 'acp'): Promise<void>;
  pin(id: string, pinned: boolean, hostId: string, engine?: 'codex' | 'acp'): Promise<void>;
  archive(target: ArchiveTarget, trigger: HTMLElement): Promise<void>;
  projectArchived(hostId: string, ids: string[], failed: number): void;
  loadOlder(hostId: string, cursor: string): Promise<void>;
  commands(): WorkspaceCommand[];
  refresh(hostId: string): Promise<void>;
  deleted(hostId: string, ids: string[]): void;
  openWorkerThread?(target: WorkerThreadTarget): void;
}) {
  const [atoms, setAtoms] = useState(browserAtoms);
  const [modelProviders, setModelProviders] = useState<Record<string, ModelProviderOption[]>>({});
  const [providerRevision, setProviderRevision] = useState(0);
  const preferences = sidebarPreferences(atoms);
  const [beforeEdit, setBeforeEdit] = useState<Set<string>>();
  const [leaving, setLeaving] = useState(false);
  const choosing = !!beforeEdit && preferences.organize === 'project';
  const projectSection = useRef<HTMLElement>(null);
  const finishChoosing = useCallback(() => {
    if (document.documentElement.dataset.reducedMotion === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBeforeEdit(undefined);
    } else setLeaving(true);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => { setBeforeEdit(undefined); setLeaving(false); }, 140);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  useEffect(() => {
    if (!beforeEdit || leaving) return;
    const outside = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('.yard-source-sidebar') &&
          !projectSection.current?.contains(event.target)) finishChoosing();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      changePreference(hiddenProjectsKey, [...beforeEdit]);
      finishChoosing();
    };
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [beforeEdit, leaving, finishChoosing]);
  const [customSections, setCustomSections] = useState(projectSections.snapshot);
  const [projectLimits, setProjectLimits] = useState<Map<string, number>>(() => new Map());
  const [recentLimits, setRecentLimits] = useState(() => new Map<string, number>());
  const [pageErrors, setPageErrors] = useState(() => new Map<string, string>());
  const loadingPages = useRef(new Set<string>());
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState<ThreadTarget & { x: number; y: number; trigger: HTMLElement }>();
  const [editing, setEditing] = useState<string>();
  const [pending, setPending] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const [sectionSyncError, setSectionSyncError] = useState<string>();
  const [addingProject, setAddingProject] = useState<string>();
  const [deleting, setDeleting] = useState<ThreadTarget & { trigger: HTMLElement; error?: string }>();
  const [sectionDialog, setSectionDialog] = useState<{ mode: 'create' | 'rename' | 'remove' | 'archive'; section?: ProjectSection; thread?: ThreadTarget; error?: string }>();
  const [runtimeErrors, setRuntimeErrors] = useState(() => new Map<string, string | undefined>());
  const [undo, setUndo] = useState<ArchiveTarget & { pinned?: boolean; pending?: boolean }>();
  const turnRequests = useTurnRequests();
  const loadedSources = [{ hostId: 'local', displayName: 'Local', color: undefined, data }, ...remotes].filter((source): source is typeof source & { data: StartupSidebar } => !!source.data);
  const sectionThreads = useSidebarSectionThreads(customSections, loadedSources, {
    list: (hostId, params) => request('thread/list', params, { hostId }), subscribe: onSidebarChanged,
  });
  function decorateThread(thread: StartupThread, hostId: string): StartupThread {
    const route = workspaceChatRoute(hostId, thread.id, thread.engine);
    const historyError = currentThread?.id === thread.id && currentThread.hostId === hostId && currentThread.latestTurn?.status === 'failed'
      ? currentThread.latestTurn.error?.message : undefined;
    const error = runtimeErrors.has(route) ? runtimeErrors.get(route) : historyError && !thread.active && !thread.attention ? historyError : thread.error;
    const blocking = turnRequests.find(request => request.threadId === thread.id && request.hostId === hostId && isBlockingRequest(request));
    return { ...thread, error, ...(blocking ? { active: undefined, attention: isInputRequest(blocking) ? 'input' as const : 'approval' as const } : {}) };
  }
  const sources = loadedSources.map(source => ({ ...source, data: { ...source.data,
    threads: [...source.data.threads, ...[...sectionThreads.threads.entries()].filter(([key, thread]) =>
      key === source.hostId + ':' + thread.id && !source.data.threads.some(row => row.id === thread.id) &&
      customSections.some(section => section.threads?.some(member => member.id === thread.id && member.hostId === source.hostId))).map(([, thread]) => thread)]
      .map(thread => decorateThread(thread, source.hostId)) } }));
  const byProject = preferences.organize === 'project', byConnection = preferences.organize === 'connection';
  const allProjects = sources.flatMap(source => source.data.projects.map(project => ({ ...project, hostId: source.hostId })))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  const visibility = projectVisibility(atoms, allProjects);
  const rawThreads = sources.flatMap(source => source.data.threads.map(thread => ({ ...thread, hostId: source.hostId })));
  const rawThreadsByKey = new Map(rawThreads.map(thread => [sidebarIdentity(thread), thread]));
  function isVisibleWithLineage(thread: HostedThread) {
    if (visibility.visible(thread.hostId, thread.projectId)) return true;
    const seen = new Set<string>();
    let parent = thread.parentThread;
    while (parent) {
      const key = sidebarIdentity(parent);
      if (seen.has(key)) return false;
      seen.add(key);
      const ancestor = rawThreadsByKey.get(key);
      if (!ancestor) return false;
      if (visibility.visible(ancestor.hostId, ancestor.projectId)) return true;
      parent = ancestor.parentThread;
    }
    return false;
  }
  const loadedThreads = sortSidebarThreads(rawThreads.filter(isVisibleWithLineage));
  const providerFilters = record(atoms[providerFilterKey]);
  const allThreads = loadedThreads.filter(thread => matchesProviderFilter(providerFilters, thread));
  const threadsByKey = new Map(loadedThreads.map(thread => [sidebarIdentity(thread), thread]));
  for (const source of sources) for (const thread of source.data.pinnedThreads ?? []) {
    const key = workspaceChatRoute(source.hostId, thread.id, thread.engine);
    const hosted = { ...decorateThread(thread, source.hostId), hostId: source.hostId };
    if (isVisibleWithLineage(hosted) && !threadsByKey.has(key) && source.data.pinnedIds.includes(thread.id)) {
      threadsByKey.set(key, hosted);
    }
  }
  const pinnedRoots = sources.flatMap(source => source.data.pinnedIds.flatMap(id =>
    threadsByKey.get(workspaceThreadRoute(source.hostId, id))
    ?? (source.hostId === 'local' ? threadsByKey.get(workspaceAcpRoute(id)) : undefined)
    ?? []));
  const pinnedRootKeys = new Set(pinnedRoots.map(sidebarIdentity));
  function hasPinnedAncestor(thread: HostedThread) {
    const seen = new Set<string>();
    let parent = thread.parentThread;
    while (parent) {
      const parentKey = sidebarIdentity(parent);
      if (pinnedRootKeys.has(parentKey)) return true;
      if (seen.has(parentKey)) return false;
      seen.add(parentKey);
      parent = threadsByKey.get(parentKey)?.parentThread;
    }
    return false;
  }
  const pinnedChildren = allThreads.filter(thread => !pinnedRootKeys.has(sidebarIdentity(thread)) && hasPinnedAncestor(thread));
  const pinned = [...pinnedRoots, ...pinnedChildren];
  const pinnedKeys = new Set(pinned.map(sidebarIdentity));
  const sectionByThread = new Map(customSections.flatMap(section => (section.threads ?? []).map(thread => [sidebarIdentity(thread), section.id] as const)));
  const sectionByProject = new Map(customSections.flatMap(section => section.projectIds.map(id => [id, section.id] as const)));
  const unpinned = allThreads.filter(thread => !pinnedKeys.has(sidebarIdentity(thread)));
  const unfiled = unpinned.filter(thread => !sectionByThread.has(sidebarIdentity(thread)));
  const unfiledByKey = new Map(unfiled.map(thread => [sidebarIdentity(thread), thread]));
  function unfiledOwner(thread: HostedThread): HostedThread {
    let owner = thread;
    let cursor = thread;
    const seen = new Set<string>();
    while (cursor.parentThread) {
      const parentKey = sidebarIdentity(cursor.parentThread);
      if (seen.has(parentKey)) break;
      seen.add(parentKey);
      const parent = unfiledByKey.get(parentKey);
      if (!parent) break;
      owner = parent;
      cursor = parent;
    }
    return owner;
  }
  const recents = unfiled.filter(thread => {
    const owner = unfiledOwner(thread);
    return !owner.projectId || !sectionByProject.has(owner.projectId) && visibility.inRecents(owner);
  });
  const pendingIds = new Set(turnRequests.flatMap(request => [
    workspaceThreadRoute(request.hostId, request.threadId),
    workspaceAcpRoute(request.threadId),
  ]));
  const showError = (error: unknown) => setActionError(error instanceof Error ? error.message : String(error));
  function changePreference(key: string, value: unknown) {
    setAtoms(previous => ({ ...previous, [key]: value }));
    void writeAtom(key, value).catch(showError);
  }
  function loadedThreadsForProject(project: HostedProject): HostedThread[] {
    const result = new Map<string, HostedThread>();
    for (const thread of unfiled) {
      const owner = unfiledOwner(thread);
      if (owner.hostId === project.hostId && owner.projectId === project.id) result.set(sidebarIdentity(thread), thread);
    }
    for (const source of sources) {
      for (const thread of [...source.data.threads, ...(source.data.pinnedThreads ?? [])]) {
        if (source.hostId !== project.hostId || thread.projectId !== project.id) continue;
        const hosted = { ...thread, hostId: source.hostId };
        result.set(sidebarIdentity(hosted), hosted);
      }
    }
    return [...result.values()];
  }
  function projectHasUnread(project: HostedProject): boolean {
    return loadedThreadsForProject(project).some(thread => thread.unread);
  }
  const hasAnyUnread = sources.some(source =>
    [...source.data.threads, ...(source.data.pinnedThreads ?? [])].some(thread => thread.unread));
  function loadedThread(hostId: string, id: string): HostedThread | undefined {
    return threadsByKey.get(workspaceThreadRoute(hostId, id))
      ?? (hostId === 'local' ? threadsByKey.get(workspaceAcpRoute(id)) : undefined);
  }
  async function markAllRead() {
    if (pending) return;
    setPending('mark-all-read');
    setActionError(undefined);
    const failed: string[] = [];
    try {
      const codex = new Map<string, { id: string; hostId: string }>();
      for (const source of sources) {
        for (const thread of [...source.data.threads, ...(source.data.pinnedThreads ?? [])]) {
          if (!thread.unread || thread.engine === 'acp') continue;
          codex.set(source.hostId + ':' + thread.id, { id: thread.id, hostId: source.hostId });
        }
      }
      const tasks: Promise<void>[] = [
        markAllAcpSessionsRead().then(() => {}, () => { failed.push('ACP'); }),
        ...[...codex.values()].map(async target => {
          try { await markSidebarThread(target.id, target.hostId, false); }
          catch { failed.push(target.id); }
        }),
      ];
      await Promise.all(tasks);
      await Promise.all([...new Set(['local', ...[...codex.values()].map(target => target.hostId)])].map(refresh));
      if (failed.length) showError(`${failed.length} chats could not be marked as read. Refresh and try again.`);
    } catch (error) {
      showError(error);
    } finally {
      setPending(undefined);
    }
  }
  async function markProjectRead(project: HostedProject) {
    if (pending) return;
    setPending('project-read:' + sidebarIdentity(project));
    setActionError(undefined);
    const failed: string[] = [];
    try {
      const acpIds = new Set<string>();
      const codexIds = new Set<string>();
      for (const thread of loadedThreadsForProject(project)) {
        if (!thread.unread) continue;
        if (thread.engine === 'acp') acpIds.add(thread.id);
        else codexIds.add(thread.id);
      }
      try {
        const archivedTargets = await archiveProjectTargets(project.hostId, project.id);
        for (const id of archivedTargets) {
          const loaded = threadsByKey.get(workspaceThreadRoute(project.hostId, id));
          if (!loaded) codexIds.add(id);
          else if (loaded.engine !== 'acp' && loaded.unread) codexIds.add(id);
        }
      } catch {
        failed.push('project-targets');
      }
      const tasks: Promise<void>[] = [];
      if (acpIds.size) {
        tasks.push(markAllAcpSessionsRead({ sessionIds: [...acpIds] }).then(() => {}, () => { failed.push('ACP'); }));
      }
      tasks.push(...[...codexIds].map(async id => {
        try { await markSidebarThread(id, project.hostId, false); }
        catch { failed.push(id); }
      }));
      await Promise.all(tasks);
      const refreshHosts = new Set([project.hostId]);
      if (acpIds.size && project.hostId !== 'local') refreshHosts.add('local');
      await Promise.all([...refreshHosts].map(refresh));
      if (failed.length) showError(`${failed.length} chats could not be marked as read. Refresh and try again.`);
    } catch (error) {
      showError(error);
    } finally {
      setPending(undefined);
    }
  }
  useEffect(() => {
    const receive = (hostEvent: import('@agent-yard/protocol').HostMessage) => {
      const message = record(hostEvent), event = appServerNotification(message);
      const params = event?.params, turn = record(params?.turn), threadId = params?.threadId;
      if (event?.hostId && typeof threadId === 'string') {
        const key = workspaceThreadRoute(event.hostId, threadId);
        if (event.method === 'turn/started' || event.method === 'turn/completed' || event.method === 'thread/status/changed') {
          const status = record(params?.status);
          const error = record(turn.error).message;
          if (event.method !== 'thread/status/changed' || status.type === 'systemError' || status.type === 'active') {
            setRuntimeErrors(previous => new Map(previous).set(key, typeof error === 'string' ? error
              : status.type === 'systemError' ? 'This chat encountered a system error.' : undefined));
          }
        }
      }
      if (hostEvent.type === 'codex-app-server-connection-changed' && hostEvent.state === 'connected' && (!hostEvent.hostId || hostEvent.hostId === 'local')) {
        setActionError(clearTransientHostConnectionError);
      }
      if (hostEvent.type === 'yard-model-providers-changed') { setProviderRevision(value => value + 1); return; }
      const key = hostEvent.key;
      if (hostEvent.type !== 'persisted-atom-updated' || typeof key !== 'string') return;
      setAtoms(previous => ({ ...previous, [key]: hostEvent.value }));
      if (hostEvent.key === sectionAtom) setCustomSections(projectSections.snapshot());
    };
    const unsubscribeHost = events.subscribe(receive);
    return () => unsubscribeHost();
  }, []);
  const providerHostKey = ['local', ...remotes.filter(remote => remote.data).map(remote => remote.hostId)].join(',');
  useEffect(() => {
    let live = true;
    for (const hostId of providerHostKey.split(',')) {
      void composerModels(hostId).then(catalog => {
        if (live) setModelProviders(previous => ({ ...previous, [hostId]: modelProviderOptions(catalog.models, catalog.providers) }));
      }, () => {});
    }
    return () => { live = false; };
  }, [providerHostKey, providerRevision]);
  useEffect(() => {
    let live = true;
    const load = () => void projectSections.load().then(next => {
      if (!live) return;
      setCustomSections(next);
      setSectionSyncError(undefined);
    }, error => {
      if (!live) return;
      const message = error instanceof Error ? error.message : String(error);
      if (!isTransientHostConnectionMessage(message)) setSectionSyncError(message);
    });
    load();
    const stop = onSidebarChanged(change => {
      if (change.disconnected) return;
      setActionError(clearTransientHostConnectionError);
      if (!change.reconcile) load();
    });
    return () => { live = false; stop(); };
  }, []);
  useEffect(() => {
    const archived = (event: Event) => { const target = (event as CustomEvent<ArchiveTarget>).detail; if (target?.id && target.hostId) setUndo(target); };
    window.addEventListener('yard-thread-archived', archived);
    return () => window.removeEventListener('yard-thread-archived', archived);
  }, []);
  async function undoArchive() {
    if (!undo || undo.pending) return;
    setUndo({ ...undo, pending: true });
    try {
      if (undo.engine === 'acp') await setAcpSessionArchived(undo.id, false);
      else await request('thread/unarchive', { threadId: undo.id }, { hostId: undo.hostId });
      if (undo.pinned) await pin(undo.id, true, undo.hostId, undo.engine);
      await refresh(undo.hostId);
      setUndo(undefined);
    } catch (error) { showError(error); setUndo(previous => previous && { ...previous, pending: false }); }
  }
  useEffect(() => {
    if (!undo || undo.pending) return;
    const timer = setTimeout(() => setUndo(undefined), 10000);
    const shortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.shiftKey || event.altKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || document.querySelector('dialog:modal') ||
          event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return;
      event.preventDefault(); void undoArchive();
    };
    window.addEventListener('keydown', shortcut);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', shortcut); };
  }, [undo, refresh]);
  const closeMenu = useCallback(() => setMenu(undefined), []);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat || (!event.ctrlKey && !event.metaKey) ||
          event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      if (document.querySelector('dialog:modal')) return;
      event.preventDefault();
      setSearchOpen(true);
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  async function act(action: ThreadAction, target: ThreadTarget, trigger: HTMLElement) {
    if (pending) return;
    const { id, hostId, key, pinned } = target;
    setMenu(undefined); setActionError(undefined);
    if (action === 'rename') { setEditing(key); return; }
    if (action === 'delete') { setDeleting({ ...target, trigger }); return; }
    if (action === 'new-section') { setSectionDialog({ mode: 'create', thread: target }); return; }
    trigger.focus({ preventScroll: true });
    setPending(key);
    try {
      if (action === 'pin') await pin(id, !pinned, hostId, target.engine);
      else if (action === 'archive') await archive(target, trigger);
      else if (action === 'read' || action === 'unread') {
        if (target.engine === 'acp') {
          await setAcpSessionReadState(id, action === 'unread', target.harnessId);
          await refresh('local');
        } else {
          await markSidebarThread(id, hostId, action === 'unread');
          await refresh(hostId);
        }
      }
      else if (action === 'fork') {
        if (target.engine === 'acp') {
          const forked = await forkAcpSession(id, { cwd: target.cwd, harnessId: target.harnessId, projectId: target.projectId });
          await refresh('local');
          select(workspaceAcpRoute(forked.sessionId));
        } else {
          const thread = await forkConversation(id, undefined, hostId);
          await refresh(hostId);
          select(workspaceThreadRoute(hostId, thread.id));
        }
      }
      else await copyChat(action === 'copy-link' ? 'link' : action === 'copy-directory' ? 'directory' : 'markdown', id, hostId, target.title, target.cwd, target.engine);
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  async function moveThread(target: ThreadTarget, kind: 'project' | 'section', id: string | null) {
    setMenu(undefined); setActionError(undefined); setPending(target.key);
    try {
      if (kind === 'project') {
        if (target.engine === 'acp') await setAcpSessionProject(target.id, id);
        else await moveSidebarThreadProject(target.id, target.hostId, id);
      }
      else setCustomSections(await projectSections.moveThread(target.id, target.hostId, id ? { id } : null));
      await refresh(target.hostId);
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  async function deleteChat() {
    if (!deleting || pending) return;
    setPending(deleting.key);
    try {
      if (deleting.engine === 'acp') {
        await deleteAcpSession(deleting.id, deleting.harnessId);
      } else {
        await permanentlyDeleteSidebarThread(deleting.id, deleting.hostId);
      }
      deleted(deleting.hostId, [deleting.id]);
      setDeleting(undefined);
      await refresh(deleting.hostId);
    } catch (error) { setDeleting(previous => previous && { ...previous, error: error instanceof Error ? error.message : String(error) }); }
    finally { setPending(undefined); }
  }
  async function sectionMembers(section: ProjectSection) {
    const members = new Map((section.threads ?? []).map(thread => [thread.hostId + ':' + thread.id, thread]));
    for (const source of sources) for (const id of section.projectIds.filter(id => source.data.projects.some(project => project.id === id))) {
      for (const threadId of await archiveProjectTargets(source.hostId, id)) members.set(source.hostId + ':' + threadId, { id: threadId, hostId: source.hostId });
    }
    return [...members.values()];
  }
  async function markSectionRead(section: ProjectSection) {
    if (pending) return;
    setPending('section:' + section.id); setActionError(undefined);
    try {
      const members = await sectionMembers(section);
      const targets = new Map<string, { id: string; hostId: string; engine: 'codex' | 'acp'; unread: boolean }>();
      for (const member of members) {
        const loaded = loadedThread(member.hostId, member.id);
        const engine = loaded?.engine === 'acp' ? 'acp' : 'codex';
        const target: { id: string; hostId: string; engine: 'codex' | 'acp'; unread: boolean } = {
          id: member.id,
          hostId: member.hostId,
          engine,
          unread: loaded?.unread === true,
        };
        targets.set(sidebarIdentity({ ...target, engine }), target);
      }
      for (const thread of loadedThreads) {
        if (thread.engine !== 'acp' || !thread.projectId || !section.projectIds.includes(thread.projectId)) continue;
        targets.set(sidebarIdentity(thread), {
          id: thread.id,
          hostId: thread.hostId,
          engine: 'acp',
          unread: thread.unread === true,
        });
      }
      const acpIds = [...targets.values()].filter(target => target.engine === 'acp' && target.unread).map(target => target.id);
      const codex = [...targets.values()].filter(target => target.engine === 'codex' && (!loadedThread(target.hostId, target.id) || target.unread));
      const failed: string[] = [];
      const tasks: Promise<void>[] = [];
      if (acpIds.length) {
        tasks.push(markAllAcpSessionsRead({ sessionIds: [...new Set(acpIds)] }).then(() => {}, () => { failed.push('ACP'); }));
      }
      tasks.push(...codex.map(async member => {
        try { await markSidebarThread(member.id, member.hostId, false); } catch { failed.push(member.id); }
      }));
      await Promise.all(tasks);
      const refreshHosts = new Set<string>([...targets.values()].map(member => member.hostId));
      if (acpIds.length) refreshHosts.add('local');
      await Promise.all([...refreshHosts].map(refresh));
      if (failed.length) showError(`${failed.length} chats could not be marked as read. Refresh and try again.`);
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  async function saveSection(name: string) {
    if (!sectionDialog || pending) return;
    setPending('section-dialog');
    try {
      const { mode, section, thread } = sectionDialog;
      if (mode === 'create') setCustomSections(await (thread ? projectSections.moveThread(thread.id, thread.hostId, { name }) : projectSections.create(name)));
      else if (mode === 'rename') setCustomSections(await projectSections.rename(section!.id, name));
      else if (mode === 'remove') setCustomSections(await projectSections.remove(section!.id));
      else {
        const members = await sectionMembers(section!);
        // Check the complete target before changing any chat. A confirmation of
        // a section operation does not authorize stopping running conversations.
        for (const member of members) if (await activeTurnBeforeArchive(member.id, member.hostId)) throw new Error('Stop running chats before archiving this section.');
        const archived = new Map<string, string[]>();
        let failed = 0;
        for (const member of members) {
          try { await archiveThread(member.id, member.hostId); archived.set(member.hostId, [...archived.get(member.hostId) ?? [], member.id]); }
          catch { failed++; }
        }
        for (const [hostId, ids] of archived) projectArchived(hostId, ids, 0);
        if (failed) throw new Error(`${failed} chats could not be archived. Review the remaining chats and try again.`);
      }
      await Promise.all(sources.map(source => refresh(source.hostId)));
      setSectionDialog(undefined);
    } catch (error) { setSectionDialog(previous => previous && { ...previous, error: error instanceof Error ? error.message : String(error) }); }
    finally { setPending(undefined); }
  }
  async function showMore(scope: string, limit: number, hostId?: string, cursor?: string | null) {
    const grow = () => setRecentLimits(previous => (previous.get(scope) ?? recentPageRows) === limit
      ? new Map(previous).set(scope, limit + recentPageRows) : previous);
    if (hostId == null || cursor == null) { grow(); return; }
    if (loadingPages.current.has(hostId)) return;
    loadingPages.current.add(hostId);
    try {
      await loadOlder(hostId, cursor);
      setPageErrors(previous => {
        if (!previous.has(hostId)) return previous;
        const next = new Map(previous);
        next.delete(hostId);
        return next;
      });
      grow();
    } catch (error) {
      setPageErrors(previous => new Map(previous).set(hostId, error instanceof Error ? error.message : String(error)));
    } finally { loadingPages.current.delete(hostId); }
  }
  function revealNearEnd(scroll: HTMLElement) {
    const { top, bottom } = scroll.getBoundingClientRect();
    for (const sentinel of scroll.querySelectorAll<HTMLButtonElement>('[data-source-recent-more]')) {
      const { top: next } = sentinel.getBoundingClientRect();
      if (next >= top && next <= bottom + 64 && !sentinel.dataset.retry) sentinel.click();
    }
  }
  function toggleGroup(key: string) {
    changePreference('sidebar-collapsed-sections-v1', { ...preferences.collapsed, [key]: preferences.collapsed[key] !== true });
  }
  function toggleLineage(thread: HostedThread) {
    const key = sidebarIdentity(thread);
    const current = record(atoms['sidebar-lineage-open-v1']);
    changePreference('sidebar-lineage-open-v1', { ...current, [key]: current[key] !== true });
  }
  type RowSection = 'pinned' | 'project' | 'recent' | `custom:${string}`;
  function row(thread: HostedThread, hostId: string, section: RowSection, selectedSection: string, lineage?: SidebarLineageGroup, lineageChild = false) {
    const route = workspaceChatRoute(hostId, thread.id, thread.engine);
    const selected = route === active && section === selectedSection;
    const key = section + ':' + route;
    const source = sources.find(source => source.hostId === hostId);
    const target = { ...thread, hostId, pinned: source?.data.pinnedIds.includes(thread.id) ?? false, key };
    const requests = turnRequests.filter(request => request.hostId === hostId && request.threadId === thread.id);
    const needsApproval = thread.attention === 'approval' || requests.some(request => !isInputRequest(request));
    const needsInput = !needsApproval && (thread.attention === 'input' || requests.some(isInputRequest));
    const isRunning = !!thread.active && !needsApproval && !requests.some(isBlockingRequest) && thread.attention !== 'input';
    return <SidebarThreadRow key={hostId + ':' + thread.id} thread={thread} hostId={hostId} hostLabel={source?.displayName ?? hostId}
      projectLabel={source?.data.projects.find(project => project.id === thread.projectId)?.label}
      selected={selected} inProject={section === 'project'} pinned={target.pinned} pinnedSection={section === 'pinned'}
      connectionColor={hostId === 'local' ? undefined : source?.color}
      editing={editing === key} pending={!!pending}
      menuOpen={menu?.key === key} needsApproval={needsApproval} needsInput={needsInput} running={isRunning}
      select={event => {
        closeMenu();
        const modified = !!event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        const isCurrentThread = currentThread?.id === thread.id && currentThread.hostId === hostId;
        if (lineageChild && currentThread && active && !isCurrentThread && !modified && openWorkerThread) {
          openWorkerThread?.({
            id: thread.id,
            hostId,
            engine: thread.engine ?? 'codex',
            harnessId: thread.harnessId,
            cwd: thread.cwd,
            title: thread.title,
          });
        } else select(route);
      }} rename={name => rename(thread.id, name, hostId, thread.engine)} finishEdit={() => setEditing(undefined)}
      menu={(trigger, x, y) => setMenu({ ...target, x, y, trigger })} pin={trigger => void act('pin', target, trigger)} archive={trigger => void act('archive', target, trigger)}
      lineage={lineage} lineageOpen={lineage ? record(atoms['sidebar-lineage-open-v1'])[sidebarIdentity(thread)] === true : undefined}
      toggleLineage={lineage ? () => toggleLineage(thread) : undefined} lineageChild={lineageChild}
      />;
  }
  async function reorderSection(id: string, direction: -1 | 1) {
    if (pending) return;
    const ids = customSections.map(section => section.id), index = ids.indexOf(id);
    if (index < 0 || index + direction < 0 || index + direction >= ids.length) return;
    const before = direction === -1 ? ids[index - 1] : ids[index + 2];
    setPending('section:' + id);
    try { setCustomSections(await projectSections.reorder(reorderSidebarItems(ids, ids, id, before))); }
    catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  async function reorderProject(id: string, direction: -1 | 1) {
    if (pending) return;
    const ids = allProjects.map(project => project.id), index = ids.indexOf(id);
    if (index < 0 || index + direction < 0 || index + direction >= ids.length) return;
    const before = direction === -1 ? ids[index - 1] : ids[index + 2];
    setPending('project:' + id);
    try {
      await reorderSidebarProjects(reorderSidebarItems(ids, ids, id, before));
      await Promise.all(sources.map(source => refresh(source.hostId)));
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  function dragValue(event: DragEvent) {
    if (!event.dataTransfer.types.includes('application/x-yard-sidebar')) return;
    event.preventDefault(); event.stopPropagation();
    try { return JSON.parse(event.dataTransfer.getData('application/x-yard-sidebar')) as { type: string; id: string; hostId?: string }; }
    catch { return; }
  }
  async function dropOnSection(event: DragEvent, sectionId: string) {
    const item = dragValue(event);
    if (!item || pending) return;
    setPending('section:' + sectionId); setActionError(undefined);
    try {
      if (item.type === 'project') setCustomSections(await projectSections.move(item.id, { id: sectionId }));
      else if (item.type === 'section' && item.id !== sectionId) {
        const ids = customSections.map(section => section.id);
        setCustomSections(await projectSections.reorder(reorderSidebarItems(ids, ids, item.id, sectionId)));
      }
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  async function dropOnProject(event: DragEvent, projectId: string) {
    const item = dragValue(event);
    if (!item || pending) return;
    setPending('project:' + projectId); setActionError(undefined);
    try {
      if (item.type === 'project' && item.id !== projectId) {
        const ids = allProjects.map(project => project.id);
        await reorderSidebarProjects(reorderSidebarItems(ids, ids, item.id, projectId));
        await Promise.all(sources.map(source => refresh(source.hostId)));
      }
    } catch (error) { showError(error); }
    finally { setPending(undefined); }
  }
  const activity = (threads: readonly HostedThread[]) => sidebarActivity(threads, pendingIds, sidebarIdentity);
  function lineagePreview(threads: readonly HostedThread[], limit: number) {
    const groups = groupSidebarLineage(threads);
    let visibleGroups = 0;
    let hidden = 0;
    const selected = (thread: HostedThread) => {
      const id = sidebarIdentity(thread);
      return thread.active || thread.unread || thread.attention || thread.error || id === active || pendingIds.has(id);
    };
    const visible = groups.filter(group => {
      const important = [group.root, ...group.children].some(selected);
      if (visibleGroups < limit || important) {
        visibleGroups++;
        return true;
      }
      hidden++;
      return false;
    });
    return { groups: visible, hidden };
  }
  function connectionControl(remote: Pick<StartupHost, 'hostId' | 'displayName' | 'color'> & RemoteSidebar, compact = false) {
    if (remote.data && !remote.error) return null;
    const verb = remote.pending ? remote.error ? 'Reconnecting' : 'Connecting' : remote.error ? 'Retry' : 'Connect';
    return <>
      <button type="button" className="yard-source-action yard-sidebar-connect sidebar-item hover:bg-primary-ghost-hover"
        disabled={remote.pending} onClick={() => connect(remote.hostId)}>
        {remote.pending ? <LoaderCircle size={14} className="yard-host-spinner" aria-hidden="true" /> : compact && <Monitor size={16} className="yard-connection-icon" data-connection-color={remote.color} aria-hidden="true" />}
        <span>{compact ? verb + (remote.error ? ' ' : ' to ') + remote.displayName
          : remote.pending ? verb + '…' : remote.error ? 'Try again' : 'Connect'}</span>
      </button>
      {!remote.pending && remote.error && <p className="yard-source-sidebar-error" role="alert">{remote.error}</p>}
    </>;
  }
  function navigationSections() {
    if (!sources.length && !remotes.length) return null;
    const projectThreads = new Map<string, HostedThread[]>();
    for (const thread of unfiled) {
      const owner = unfiledOwner(thread);
      if (!owner.projectId) continue;
      const key = workspaceThreadRoute(owner.hostId, owner.projectId);
      const rows = projectThreads.get(key);
      if (rows) rows.push(thread);
      else projectThreads.set(key, [thread]);
    }
    const projectRows = (project: HostedProject) => projectThreads.get(sidebarIdentity(project)) ?? [];
    const projectView = (project: HostedProject) => {
      const rows = projectRows(project);
      return lineagePreview(rows, projectLimits.get(sidebarIdentity(project)) ?? projectPreviewRows);
    };
    const catalog = [...allProjects, ...remotes.flatMap(remote => remote.data ? [] :
      remote.projects.map(project => ({ ...project, hostId: remote.hostId })))];
    const shown = catalog.filter(p => visibility.visible(p.hostId, p.id));
    const pinnedProjects = choosing ? [] : shown.filter(p => p.pinned);
    const listedProjects = choosing ? [] : shown.filter(p => !p.pinned);
    const selected = active ? threadsByKey.get(active) : undefined;
    const selectedProject = selected?.projectId ? allProjects.find(project =>
      (byProject || project.pinned) && project.id === selected.projectId && project.hostId === selected.hostId) : undefined;
    const selectedProjectSection = selectedProject ? sectionByProject.get(selectedProject.id) : undefined;
    const selectedSection = !selected ? 'recent' : pinnedKeys.has(sidebarIdentity(selected)) ? 'pinned'
      : sectionByThread.has(sidebarIdentity(selected)) ? 'custom:' + sectionByThread.get(sidebarIdentity(selected))
      : selectedProject?.pinned ? atoms[projectExpandedKey(selectedProject.id)] !== false ? 'project' : 'pinned'
      : !byProject && selected.projectId && sectionByProject.has(selected.projectId) ? 'custom:' + sectionByProject.get(selected.projectId)
      : selectedProject && atoms[projectExpandedKey(selectedProject.id)] !== false &&
        (selectedProjectSection ? !customSections.find(section => section.id === selectedProjectSection)?.collapsed : preferences.projectsExpanded)
        ? 'project' : 'recent';
    const rows = (threads: readonly HostedThread[], section: RowSection) =>
      groupSidebarLineage(threads).map(group => {
        const key = sidebarIdentity(group.root);
        const open = record(atoms['sidebar-lineage-open-v1'])[key] === true;
        const children = (open ? group.children : group.breakoutChildren).map(child =>
          row(child, child.hostId, section, selectedSection, undefined, true));
        return <Fragment key={section + ':' + key}>
          {row(group.root, group.root.hostId, section, selectedSection, group)}
          {open
            ? <SidebarFold open className="yard-sidebar-lineage-children">{() => children}</SidebarFold>
            : children.length ? <div className="yard-sidebar-lineage-children">{children}</div> : null}
        </Fragment>;
      });
    function projectNode(project: HostedProject) {
      const key = sidebarIdentity(project), hostId = project.hostId;
      const providerFilter = providerFilterFor(atoms, hostId, project.id);
      const catalogProviders = modelProviders[hostId] ?? [];
      const lineageProviders = [...new Map(projectRows(project).flatMap(thread => {
        if (thread.engine === 'codex') return [['codex', { id: 'codex', name: 'Codex' }] as const];
        if (thread.engine === 'acp' && thread.harnessId) {
          const id = `acp:${thread.harnessId}`;
          return [[id, { id, name: formatAcpHarnessLabel(thread.harnessId) }] as const];
        }
        return [];
      })).values()];
      const providers = [...catalogProviders, ...lineageProviders, ...providerFilter
        .filter(id => !catalogProviders.some(provider => provider.id.toLowerCase() === id.toLowerCase()))
        .map(id => ({ id, name: id }))];
      const open = atoms[projectExpandedKey(project.id)] !== false;
      const view = projectView(project);
      const remote = remotes.find(remote => remote.hostId === hostId);
      const state = remote?.pending ? remote.error || remote.disconnected ? 'reconnecting' : 'connecting'
        : remote?.data && !remote.disconnected ? 'connected' : remote?.error ? 'error' : 'offline';
      const canManage = !remote || state === 'connected';
      const connection = remote && { label: remote.displayName, state, error: remote.error, connect: () => connect(hostId) } as const;
      return <div key={key} className="yard-sidebar-project-container"
        onDragOver={event => { if (canManage && event.dataTransfer.types.includes('application/x-yard-sidebar')) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } }}
        onDrop={canManage ? event => void dropOnProject(event, project.id) : undefined}>
        <SidebarProjectRow drag={canManage && !pending ? event => { event.dataTransfer.setData('application/x-yard-sidebar', JSON.stringify({ type: 'project', id: project.id, hostId })); } : undefined}
            project={project} hostId={hostId} connectionColor={remote?.color} connection={connection} expanded={open}
          activity={!open ? activity(projectRows(project)) : undefined}
          selected={selectedHomeProject?.hostId === hostId && selectedHomeProject.id === project.id}
          toggle={() => changePreference(projectExpandedKey(project.id), !open)}
          start={canManage ? () => newChat(project) : undefined} update={action => updateProject(hostId, project.id, action)}
          sections={customSections} setSections={setCustomSections} onArchived={(ids, failed) => projectArchived(hostId, ids, failed)}
          markRead={() => void markProjectRead(project)} hasUnread={projectHasUnread(project)}
          providerFilter={providerFilter} providers={providers}
          setProviderFilter={next => {
            const updated = { ...record(atoms[providerFilterKey]) };
            if (next.length) updated[key] = next; else delete updated[key];
            changePreference(providerFilterKey, updated);
          }}
          reorder={direction => void reorderProject(project.id, direction)} />
        <SidebarFold open={open} limit={projectLimits.get(key)}>{() => <>
          {rows(view.groups.flatMap(group => [group.root, ...group.children]), 'project')}
          {view.hidden > 0 && <button type="button" className="yard-source-project-more"
            onClick={() => setProjectLimits(previous => new Map(previous).set(key, (previous.get(key) ?? projectPreviewRows) + 10))}>
            Show more
          </button>}
        </>}</SidebarFold>
      </div>;
    }
    function recentRows(threads: HostedThread[], group: string, displayedSources: typeof sources) {
      const limit = recentLimits.get(group) ?? recentPageRows;
      const view = lineagePreview(threads, limit);
      const pageSources = displayedSources.filter(source => source.data.nextCursor != null);
      return <>
        {rows(view.groups.flatMap(group => [group.root, ...group.children]), 'recent')}
        {!threads.length && !pageSources.length && <p className="yard-source-sidebar-empty">No chats</p>}
        {(view.hidden > 0 ? [undefined] : pageSources).map((source, index) => {
            const error = source ? pageErrors.get(source.hostId) : undefined;
            const suffix = source && pageSources.length > 1 ? ' from ' + source.displayName : '';
            return <div key={index === 0 ? 'more' : source!.hostId}>
              <button type="button" data-source-recent-more="" data-retry={error ? 'true' : undefined}
                className={error || !threads.length ? 'yard-source-project-more' : 'yard-source-recent-more'}
                onClick={() => void showMore(group, limit, source?.hostId, source?.data.nextCursor)}>
                {error ? 'Retry loading more chats' + suffix : 'Load more chats' + suffix}
              </button>
              {error && <p role="status" className="yard-source-sidebar-error">{error}</p>}
            </div>;
          })}
      </>;
    }
    const pinnedOpen = preferences.collapsed.pinned !== true;
    const recentsOpen = preferences.collapsed.threads !== true;
    const projectsOpen = choosing || preferences.projectsExpanded;
    const connectionsOpen = preferences.collapsed.connections !== true;
    const projects = listedProjects.filter(project => !sectionByProject.has(project.id));
    const needsConnect = remotes.filter(remote => !remote.data || remote.error);
    const projectConnectControls = needsConnect.filter(remote => !catalog.some(project => project.hostId === remote.hostId) ||
      remote.data && !remote.disconnected);
    const projectActivity = projectsOpen ? '' : activity(projects.flatMap(projectRows));
    const recentsActivity = recentsOpen ? '' : activity(recents);
    const connectionsActivity = connectionsOpen ? '' : activity(recents);
    const createSection = () => setSectionDialog({ mode: 'create' });
    const addProject = <AddProjectButton localReady={!!data}
      remotes={remotes.filter(remote => remote.data && !remote.disconnected)} add={setAddingProject} />;
    return <>
      {(pinned.length > 0 || pinnedProjects.length > 0) && <section data-app-action-sidebar-section-heading="Pinned">
        <GroupHeading label="Pinned" id="yard-sidebar-pinned" open={pinnedOpen} toggle={() => toggleGroup('pinned')}
          activity={pinnedOpen ? '' : activity([...pinned, ...pinnedProjects.flatMap(projectRows)])} />
        <SidebarFold id="yard-sidebar-pinned" open={pinnedOpen}>{() => <>{rows(pinned, 'pinned')}{pinnedProjects.map(projectNode)}</>}</SidebarFold>
      </section>}
      {customSections.map(section => {
        const id = 'custom:' + section.id, open = !section.collapsed;
        const projects = listedProjects.filter(project => sectionByProject.get(project.id) === section.id);
        const members = unpinned.filter(thread => {
          const owner = sectionByThread.get(sidebarIdentity(thread));
          const projectOwner = unfiledOwner(thread);
          return owner != null ? owner === section.id : !byProject && !pinnedProjects.some(p => p.hostId === projectOwner.hostId && p.id === projectOwner.projectId)
            && projectOwner.projectId != null && sectionByProject.get(projectOwner.projectId) === section.id;
        });
        const limit = projectLimits.get(id) ?? projectPreviewRows;
        const view = lineagePreview(members, limit);
        const visibleProjects = new Map(projects.map(project => [project.id, project]));
        const content = byProject ? section.items?.map(item => {
          if (item.type === 'project') {
            const project = visibleProjects.get(item.id);
            if (!project) return null;
            visibleProjects.delete(item.id);
            return projectNode(project);
          }
          return null;
        }) : null;
        return <section key={id} data-app-action-sidebar-section-heading={section.name}
          onDragOver={event => { if (event.dataTransfer.types.includes('application/x-yard-sidebar')) event.preventDefault(); }}
          onDrop={event => void dropOnSection(event, section.id)}>
          <SidebarSectionHeading drag={!pending ? event => { event.dataTransfer.setData('application/x-yard-sidebar', JSON.stringify({ type: 'section', id: section.id })); } : undefined}
            section={section} open={open}
            activity={activity(byProject ? [...members, ...projects.flatMap(projectRows)] : members)}
            toggle={() => void projectSections.collapse(section.id, open).then(setCustomSections, showError)}
            edit={() => setSectionDialog({ mode: 'rename', section })} remove={() => setSectionDialog({ mode: 'remove', section })}
            markRead={() => void markSectionRead(section)} archive={() => setSectionDialog({ mode: 'archive', section })}
            reorder={direction => void reorderSection(section.id, direction)} />
          <SidebarFold id={id} open={open} limit={limit}>{() => <>
            {content}
            {rows(view.groups.flatMap(group => [group.root, ...group.children]), `custom:${section.id}`)}
            {byProject && [...visibleProjects.values()].map(projectNode)}
            {view.hidden > 0 && <button type="button" className="yard-source-project-more"
              onClick={() => setProjectLimits(previous => new Map(previous).set(id, limit + 10))}>Show more ({view.hidden})</button>}
            {!projects.length && !members.length && !section.projectIds.length && !section.threads?.length &&
              <p className="yard-source-sidebar-empty">Move chats here from their menu or drop projects here</p>}
          </>}</SidebarFold>
        </section>;
      })}
      {byProject && <section ref={projectSection} data-app-action-sidebar-section-heading="Projects"
        data-choosing={choosing || undefined} data-leaving={leaving || undefined}>
        <GroupHeading label="Projects"
          count={choosing || shown.length < catalog.length ? shown.length + '/' + catalog.length : undefined}
          editCount={choosing ? undefined : () => setBeforeEdit(visibility.hidden)}
          id="yard-sidebar-projects" open={projectsOpen} activity={projectActivity}
          toggle={() => choosing ? finishChoosing() : changePreference('sidebar-project-list-expanded-v1', !projectsOpen)}>
          {choosing ? <button type="button" className="yard-sidebar-heading-action yard-choice-action"
            aria-label="Finish project selection" title="Finish project selection" onClick={finishChoosing}><Check size={17} /></button> : <>
            <SidebarOptions kind="project" preferences={preferences} change={changePreference}
              chooseProjects={() => setBeforeEdit(visibility.hidden)}
              markAllRead={() => void markAllRead()} hasUnread={hasAnyUnread} />
            {addProject}
          </>}
        </GroupHeading>
        <SidebarFold id="yard-sidebar-projects" open={projectsOpen} inert={leaving}>{() => choosing ? catalog.map(project => {
          const key = sidebarIdentity(project);
          const remote = remotes.find(host => host.hostId === project.hostId);
          return <label key={key} className="yard-project-choice yard-source-project-row sidebar-item hover:bg-primary-ghost-hover">
            <span className="yard-choice-check"><input type="checkbox" checked={!visibility.hidden.has(key)} onChange={event => {
              const next = new Set(visibility.hidden);
              if (event.target.checked) next.delete(key); else next.add(key);
              changePreference(hiddenProjectsKey, [...next]);
            }} /><Check size={12} strokeWidth={2.6} aria-hidden="true" /></span>
            <ProjectMarker appearance={project.appearance} variant="closed" />
            <span className="yard-source-project-label" dir="auto">{project.label}</span>
            {remote && <small>{remote.displayName}</small>}
          </label>;
        }) : <>
          {projects.map(projectNode)}
          {projectConnectControls.map(remote =>
            <div key={remote.hostId} data-source-sidebar-host={remote.hostId}>{connectionControl(remote, true)}</div>)}
          {!catalog.length && !projectConnectControls.length && <p className="yard-source-sidebar-empty">No projects</p>}
        </>}</SidebarFold>
      </section>}
      {byConnection ? <section data-app-action-sidebar-section-heading="Connections">
        <GroupHeading label="Connections" id="yard-sidebar-connections" open={connectionsOpen} activity={connectionsActivity}
          toggle={() => toggleGroup('connections')}>
          <SidebarOptions kind="connection" preferences={preferences} change={changePreference} create={createSection}
            markAllRead={() => void markAllRead()} hasUnread={hasAnyUnread} />
          {addProject}
        </GroupHeading>
        <SidebarFold id="yard-sidebar-connections" open={connectionsOpen}>{() =>
          [...(data ? [{ hostId: 'local', displayName: 'Local', autoConnect: false, color: undefined, data }] : []), ...remotes].map(host => {
            const group = 'connection:' + host.hostId, open = preferences.collapsed[group] !== true;
            const threads = recents.filter(thread => thread.hostId === host.hostId);
            const source = sources.find(source => source.hostId === host.hostId);
            const summary = open ? '' : activity(threads);
            return <div key={host.hostId} data-source-sidebar-host={host.hostId}>
              <button type="button" className="yard-source-action yard-sidebar-host sidebar-item hover:bg-primary-ghost-hover"
                aria-expanded={open} aria-controls={'yard-sidebar-' + group}
                aria-description={summary ? 'Loaded chats: ' + summary : undefined} onClick={() => toggleGroup(group)}>
                <Monitor size={16} className="yard-connection-icon" data-connection-color={host.color} aria-hidden="true" /><span dir="auto">{host.displayName}</span>
                <SidebarActivity text={summary} /><ChevronDown size={13} aria-hidden="true" className="yard-sidebar-host-chevron" />
              </button>
              <SidebarFold id={'yard-sidebar-' + group} className="yard-sidebar-host-body" open={open} limit={recentLimits.get(group)}>{() => <>
                {source && recentRows(threads, group, [source])}
                {connectionControl(host)}
              </>}</SidebarFold>
            </div>;
          })}
        </SidebarFold>
      </section> : <>
        {(sources.length > 0 || !byProject) && <section data-app-action-sidebar-section-heading="Recents">
          <GroupHeading label="Recents" id="yard-sidebar-recents" open={recentsOpen} activity={recentsActivity}
            toggle={() => toggleGroup('threads')}>
            <SidebarOptions kind="chat" preferences={preferences} change={changePreference} create={createSection}
              markAllRead={() => void markAllRead()} hasUnread={hasAnyUnread} />
          </GroupHeading>
          <SidebarFold id="yard-sidebar-recents" open={recentsOpen} limit={recentLimits.get('recents')}>
            {() => recentRows(recents, 'recents', sources)}
          </SidebarFold>
        </section>}
        {!byProject && needsConnect.map(remote =>
          <div key={remote.hostId} data-source-sidebar-host={remote.hostId}>{connectionControl(remote, true)}</div>)}
      </>}
    </>;
  }
  return <div id="app-shell-sidebar" className="select-none relative box-border flex h-full w-full isolate flex-col">
    <div className="yard-source-brand">
      <span>Agent Yard</span>
      <button type="button" className="yard-source-search" title="Search" aria-label="Search" aria-haspopup="dialog"
        aria-expanded={searchOpen} aria-keyshortcuts="Control+K Meta+K" onClick={() => setSearchOpen(true)}><WorkspaceIcon name="search" /></button>
    </div>
    <nav className="yard-source-nav" data-app-action-sidebar-scroll=""
      onScroll={event => revealNearEnd(event.currentTarget)}
      onWheel={event => { if (event.deltaY > 0) revealNearEnd(event.currentTarget); }}>
      {syncError && <p role="status" className="yard-source-sidebar-error">{syncError}</p>}
      {sectionThreads.error && <p role="alert" className="yard-source-sidebar-error">{sectionThreads.error} <button type="button" onClick={sectionThreads.retry}>Retry loading section chats</button></p>}
      {navigationSections()}
    </nav>
    {menu && <SidebarThreadMenu key={menu.key} x={menu.x} y={menu.y} trigger={menu.trigger} pinned={menu.pinned}
      unread={menu.unread} running={!!menu.active || !!menu.attention} hasDirectory={!!menu.cwd} engine={menu.engine}
      projects={sources.find(source => source.hostId === menu.hostId)?.data.projects} projectId={menu.projectId}
      sections={customSections} sectionId={customSections.find(section => section.threads?.some(thread => thread.id === menu.id && thread.hostId === menu.hostId))?.id}
      moveProject={id => void moveThread(menu, 'project', id)} moveSection={id => void moveThread(menu, 'section', id)}
      choose={action => void act(action, menu, menu.trigger)} close={closeMenu} />}
    {searchOpen && <WorkspaceSearch sources={[{ hostId: 'local', data }, ...remotes.flatMap(remote =>
      remote.data ? [{ hostId: remote.hostId, data: remote.data, label: remote.displayName }] : [])]}
      commands={[...commands(), ...(hasAnyUnread ? [{
        key: 'sidebar-mark-all-read',
        group: 'Actions',
        label: 'Mark all as read',
        run: () => void markAllRead(),
      }] : [])]} select={select} close={() => setSearchOpen(false)} />}
    {deleting && <DeleteChatConfirmation title={deleting.title} pending={!!pending} error={deleting.error}
      cancel={() => { deleting.trigger.focus({ preventScroll: true }); setDeleting(undefined); }} accept={() => void deleteChat()} />}
    {sectionDialog && <SidebarSectionDialog mode={sectionDialog.mode} name={sectionDialog.section?.name} busy={!!pending} error={sectionDialog.error}
      close={() => setSectionDialog(undefined)} accept={name => void saveSection(name)} />}
    {addingProject && <Suspense fallback={null}><AddProject hostId={addingProject} close={() => setAddingProject(undefined)} added={() => {
      if (!byProject) changePreference('sidebar-organize-mode-v1', 'project');
      changePreference('sidebar-project-list-expanded-v1', true);
      void refresh(addingProject).catch(showError);
    }} /></Suspense>}
    {undo && <div className="yard-sidebar-undo" role="status"><span>Archived “{undo.title}”</span>
      <button type="button" disabled={undo.pending} aria-keyshortcuts="Control+Z Meta+Z" onClick={() => void undoArchive()}>{undo.pending ? 'Restoring…' : 'Undo'}</button>
      <button type="button" aria-label="Dismiss archive notification" onClick={() => setUndo(undefined)}>×</button>
    </div>}
    {(actionError || sectionSyncError) && <div className="yard-source-sidebar-error yard-sidebar-action-error" role="alert">
      <span>{actionError ?? sectionSyncError}</span>
      <button type="button" aria-label="Dismiss sidebar error" onClick={() => { setActionError(undefined); setSectionSyncError(undefined); }}>×</button>
    </div>}
  </div>;
}
