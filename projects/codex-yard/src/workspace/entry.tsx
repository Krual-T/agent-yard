import { ArrowLeft, ArrowRight, ChevronDown, Ellipsis, FolderOpen, PanelLeft, Search, SquarePen } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialWorkspaceRoute } from '../native/history-startup.ts';
import type { StartupSidebar, StartupThread } from '../native/startup-sidebar.ts';
import { archiveThread, browserAtoms, history, onThreadName, renameThread, sendExistingThread, sendNewThread, setThreadPinned, sidebar } from './host.ts';
import { Composer, type ComposerHandle } from './composer.tsx';
import { Transcript, useConversation } from './conversation.tsx';
import type { ConversationView } from './conversation.tsx';
import { ConversationPanels } from './conversation-panels.tsx';
import { TurnStream } from './turn-stream.ts';
import { SidebarThreadMenu, type ThreadAction } from './sidebar-thread-menu.tsx';
import { ThreadNameEditor, ThreadTitle } from './thread-title.tsx';
import { useCommandApprovals } from './command-approvals.tsx';
import './workspace.css';

function currentRoute() {
  // The HTML's route metadata describes only the server's first response.
  return initialWorkspaceRoute(null, location.search, location.pathname);
}

const initialRoute = currentRoute();
const recent = sidebar();
function threadId(route: string) {
  return route.startsWith('/local/') ? route.slice('/local/'.length) : null;
}
function openRoute(route: string, prefetch = false): ConversationView | undefined {
  const id = threadId(route);
  return id ? { stream: new TurnStream(id), pending: prefetch ? history(id) : undefined } : undefined;
}
const initialView = openRoute(initialRoute, true);
recent.catch(() => {});
initialView?.pending?.catch(() => {});

function recentThread(snapshot: StartupSidebar | undefined, thread: StartupThread): StartupSidebar {
  const { projects = [], pinnedIds = [], threads = [] } = snapshot ?? {};
  return { projects, pinnedIds, threads: [thread, ...threads.filter(item => item.id !== thread.id)].slice(0, 50) };
}

function Sidebar({ data, active, select, newChat, rename, pin, archive }: {
  data: StartupSidebar | undefined;
  active: string | null;
  select(id: string): void;
  newChat(): void;
  rename(id: string, name: string): Promise<void>;
  pin(id: string, pinned: boolean): Promise<void>;
  archive(id: string): Promise<void>;
}) {
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState<string>();
  const [menu, setMenu] = useState<{ id: string; key: string; x: number; y: number; trigger: HTMLElement }>();
  const [editing, setEditing] = useState<string>();
  const [pending, setPending] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const approvals = useCommandApprovals();
  const closeMenu = useCallback(() => setMenu(undefined), []);
  const matching = data?.threads.filter(thread => !filter || thread.title.toLocaleLowerCase().includes(filter.toLocaleLowerCase())) ?? [];
  const pinnedIds = data?.pinnedIds ?? [];
  const pinned = pinnedIds.flatMap(id => matching.find(thread => thread.id === id) ?? []);
  const unpinned = matching.filter(thread => !pinnedIds.includes(thread.id));
  const activeProject = matching.find(thread => thread.id === active)?.projectId;
  const selectedSection = active && pinnedIds.includes(active) ? 'pinned'
    : activeProject && !closed.has(activeProject) && data?.projects.some(project => project.id === activeProject) ? 'project' : 'recent';
  async function act(action: ThreadAction) {
    if (!menu || pending) return;
    const { id, key, trigger } = menu;
    setMenu(undefined);
    setActionError(undefined);
    if (action === 'rename') { setEditing(key); return; }
    trigger.focus({ preventScroll: true });
    setPending(id);
    try {
      if (action === 'pin') await pin(id, !pinnedIds.includes(id));
      else await archive(id);
    } catch (error) { setActionError(error instanceof Error ? error.message : String(error)); }
    finally { setPending(undefined); }
  }
  function row(thread: StartupThread, section: 'pinned' | 'project' | 'recent') {
    const selected = thread.id === active && section === selectedSection;
    const key = section + ':' + thread.id;
    return <div key={thread.id} className="yard-source-thread-group" data-in-project={section === 'project' || undefined}>
      {editing === key ? <ThreadNameEditor name={thread.title} rename={name => rename(thread.id, name)}
        finish={() => setEditing(undefined)} /> : <>
      <button type="button" className="yard-source-thread sidebar-item hover:bg-primary-ghost-hover"
      data-app-action-sidebar-thread-row="" data-app-action-sidebar-thread-host-id="local"
      data-app-action-sidebar-thread-id={'local:' + thread.id}
      data-app-action-sidebar-thread-selected={selected}
      data-app-action-sidebar-thread-title={thread.title} aria-label={thread.title}
      aria-current={selected ? 'page' : undefined} onClick={() => { closeMenu(); select(thread.id); }}
      onContextMenu={event => {
        event.preventDefault();
        if (!pending) setMenu({ id: thread.id, key, x: event.clientX, y: event.clientY, trigger: event.currentTarget });
      }}>
        <span dir="auto">{thread.title}</span>
        {approvals.some(approval => approval.threadId === thread.id) && <span className="yard-source-approval-badge">Awaiting approval</span>}
      </button>
      <button type="button" className="yard-source-thread-more" title="Chat actions" aria-label={'Actions for ' + thread.title}
        aria-haspopup="menu" aria-expanded={menu?.key === key} disabled={!!pending} onClick={event => {
          const trigger = event.currentTarget;
          const { x, bottom } = trigger.getBoundingClientRect();
          setMenu(current => current?.key === key ? undefined : { id: thread.id, key, x, y: bottom, trigger });
        }}><Ellipsis size={16} /></button>
      </>}
    </div>;
  }
  return <div id="app-shell-sidebar" className="select-none relative box-border flex h-full w-full isolate flex-col">
    <div className="yard-source-brand">
      <img alt="" width="22" height="22" src="/brand/icon.svg" />
      <span className="yard-source-brand-wide">Codex Yard</span><span className="yard-source-brand-compact">Yard</span>
      <ChevronDown size={12} className="text-tertiary" />
      <button type="button" className="yard-source-search" title="Find conversations" aria-label="Find conversations"
        aria-expanded={filter !== undefined} onClick={() => setFilter(value => value === undefined ? '' : undefined)}><Search size={14} /></button>
    </div>
    {filter !== undefined && <input className="yard-source-filter" autoFocus aria-label="Search conversations" value={filter}
      onChange={event => setFilter(event.currentTarget.value)} />}
    <button type="button" className="yard-source-action sidebar-item hover:bg-primary-ghost-hover" onClick={newChat}>
      <SquarePen size={14} aria-hidden="true" />New chat
    </button>
    <nav className="yard-source-nav">
      {pinned.length ? <section><h2>Pinned</h2>
        {pinned.map(thread => row(thread, 'pinned'))}
      </section> : null}
      {data?.projects.length ? <section><h2>Projects</h2>{data.projects.map(project => <div key={project.id}>
        <button type="button" className="yard-source-action sidebar-item hover:bg-primary-ghost-hover" aria-expanded={!closed.has(project.id)}
          onClick={() => setClosed(previous => {
            const next = new Set(previous);
            if (!next.delete(project.id)) next.add(project.id);
            return next;
          })}>
          <FolderOpen size={16} aria-hidden="true" /><span>{project.label}</span>
        </button>
        {!closed.has(project.id) && unpinned.filter(thread => thread.projectId === project.id).map(thread => row(thread, 'project'))}
      </div>)}</section> : null}
      {data && <section><h2>Recents</h2>{unpinned.map(thread => row(thread, 'recent'))}</section>}
    </nav>
    {menu && <SidebarThreadMenu key={menu.key} x={menu.x} y={menu.y} trigger={menu.trigger} pinned={pinnedIds.includes(menu.id)}
      choose={action => void act(action)} close={closeMenu} />}
    {actionError && <p className="yard-source-sidebar-error" role="alert">{actionError}</p>}
  </div>;
}

function App() {
  const [view, setView] = useState(initialView);
  const stream = view?.stream;
  const id = stream?.threadId;
  const [data, setData] = useState<StartupSidebar>();
  const [names, setNames] = useState(() => new Map<string, string>());
  const [fault, setFault] = useState<string>();
  const [projectId, setProject] = useState<string>();
  const generation = useRef(0);
  const workspace = useRef<HTMLDivElement>(null);
  const composer = useRef<ComposerHandle>(null);
  const unlistedThreads = useRef(new Map<string, StartupThread>());
  const sidebarRevision = useRef(0);
  const [sidebarOpen, setSidebarOpen] = useState(() => !matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    recent.then(data => {
      for (const thread of unlistedThreads.current.values()) data = recentThread(data, thread);
      setData(data);
    }, error => setFault(String(error)));
  }, []);
  const rememberName = useCallback((id: string, name: string) => {
    setNames(previous => previous.get(id) === name ? previous : new Map(previous).set(id, name));
  }, []);
  useEffect(() => onThreadName(rememberName), [rememberName]);
  useEffect(() => {
    const update = () => { generation.current++; setFault(undefined); setView(openRoute(currentRoute())); };
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const refreshSidebar = useCallback(async () => {
    const revision = ++sidebarRevision.current;
    // Retain confirmed thread identities until the DB-only lister sees them.
    let next = await sidebar();
    if (revision !== sidebarRevision.current) return;
    for (const thread of next.threads) unlistedThreads.current.delete(thread.id);
    for (const thread of unlistedThreads.current.values()) next = recentThread(next, thread);
    setData(next);
  }, []);
  const refreshRecent = useCallback((id: string) => {
    if (unlistedThreads.current.has(id)) void refreshSidebar().catch(console.error);
  }, [refreshSidebar]);
  const { page, more, fault: historyFault } = useConversation(view, refreshRecent);
  const navigate = useCallback((to: string, prepared?: ConversationView) => {
    generation.current++;
    const url = new URL('/', location.href);
    if (to !== '/') url.searchParams.set('initialRoute', to);
    window.history.pushState(null, '', url);
    setFault(undefined); setView(prepared ?? openRoute(to));
  }, []);
  function chooseProject(value?: string) {
    if (value === projectId) return;
    generation.current++;
    setFault(undefined); setProject(value);
  }
  async function rename(id: string, name: string) {
    await renameThread(id, name);
    rememberName(id, name);
  }
  async function pin(id: string, pinned: boolean) {
    await setThreadPinned(id, pinned);
    await refreshSidebar();
  }
  async function archive(id: string) {
    await archiveThread(id);
    unlistedThreads.current.delete(id);
    setData(previous => previous && { ...previous, threads: previous.threads.filter(thread => thread.id !== id),
      pinnedIds: previous.pinnedIds.filter(value => value !== id) });
    if (threadId(currentRoute()) === id) navigate('/');
    void refreshSidebar().catch(console.error);
  }
  const selectedThread = data?.threads.find(thread => thread.id === id);
  const title = id ? names.get(id) ?? page?.thread?.name ?? selectedThread?.title : undefined;
  const threadProject = data?.projects.find(project => project.id === (page?.thread?.projectId ?? selectedThread?.projectId));
  const displayedSidebar = data && names.size ? { ...data, threads: data.threads.map(thread => {
    const name = names.get(thread.id);
    return name ? { ...thread, title: name } : thread;
  }) } : data;
  const project = data?.projects.find(row => row.id === projectId);
  return <div className="yard-source-frame relative flex flex-col _Layout_etoz9_2" data-app-shell-frame="true"
    data-app-shell-sidebar-open={sidebarOpen} data-app-shell-responsive-sidebar="true">
    <header className="yard-source-titlebar" data-app-shell-titlebar="true" data-source-chat={id ? '' : undefined}>
      <button type="button" title="Back" aria-label="Back" onClick={() => window.history.back()}><ArrowLeft size={16} /></button>
      <button type="button" title="Forward" aria-label="Forward" onClick={() => window.history.forward()}><ArrowRight size={16} /></button>
      <button type="button" title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'} aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        data-app-shell-sidebar-trigger="true" aria-controls="app-shell-sidebar" aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(value => !value)}><PanelLeft size={16} /></button>
      {id && title && <ThreadTitle key={id} name={title} project={threadProject?.label}
        rename={name => rename(id, name)} />}
    </header>
    <div className="yard-source-body" data-app-shell-workspace-row="true">
      {sidebarOpen && <aside className="yard-source-sidebar" aria-label="Sidebar">
        <Sidebar data={displayedSidebar} active={id ?? null} newChat={() => navigate('/')} rename={rename} pin={pin} archive={archive}
          select={token => navigate('/local/' + token)} />
      </aside>}
      <div className="yard-source-workspace" ref={workspace}>
      <main className="yard-source-main" data-app-shell-main-content-layout="default">
        {(fault || historyFault) && <p role="alert">{fault ?? historyFault}</p>}
        {stream ? <Transcript key={stream.threadId} page={page} stream={stream} more={more} /> : <div className="yard-source-welcome">
          <div className="relative size-14" data-testid="home-icon" aria-hidden="true" />
          <div className="heading-xl text-center text-default">{project ? 'What should we work on in ' + project.label + '?' : 'What should we build?'}</div>
        </div>}
        <div className="yard-source-composer">
          <Composer ref={composer} key={id ?? '/'} scope={id ?? 'new-conversation'} label={id ? 'Work with Codex' : 'Do anything'}
            stream={stream} historyTurns={page?.turns} projectId={id ? undefined : projectId}
            projects={id ? undefined : { options: data?.projects ?? [], selected: project, select: chooseProject }}
            onSend={stream ? page ? async (text, _permission, attachments) => {
              const sendingGeneration = generation.current;
              const stillSelected = () => generation.current === sendingGeneration && threadId(currentRoute()) === stream.threadId;
              const { turn } = await sendExistingThread(stream.threadId, text, stillSelected, attachments);
              if (stillSelected()) stream.acknowledge(turn);
            } : undefined : async (text, permissionChoice, attachments) => {
              const sendingGeneration = generation.current;
              const stillComposing = () => generation.current === sendingGeneration && currentRoute() === '/';
              let prepared: TurnStream | undefined;
              try {
                const { thread, turn } = await sendNewThread(projectId, text, stillComposing, id => {
                  prepared = new TurnStream(id);
                  prepared.connect();
                }, permissionChoice, attachments);
                prepared!.acknowledge(turn);
                const item: StartupThread = { id: thread.id, projectId: thread.projectId ?? projectId ?? null,
                  title: thread.name?.trim() || text.trim().split('\n')[0]!.slice(0, 240) || attachments[0]?.name || thread.preview?.trim() || 'New chat' };
                unlistedThreads.current.set(thread.id, item);
                setData(data => recentThread(data, item));
                return () => {
                  if (!stillComposing()) { prepared!.disconnect(); return; }
                  navigate('/local/' + thread.id, { stream: prepared!, seed: { thread, turns: [], nextCursor: null } });
                };
              } catch (error) {
                prepared?.disconnect();
                throw error;
              }
            }} />
        </div>
      </main>
      {id && <ConversationPanels key={id} parentId={id} workspace={workspace} cwd={page?.thread?.cwd} turns={page?.turns}
        createOutput={type => composer.current?.appendOutput(type)} />}
      </div>
    </div>
  </div>;
}

const theme = matchMedia('(prefers-color-scheme: dark)');
function syncTheme() {
  document.documentElement.dataset.theme = theme.matches ? 'dark' : 'light';
}
const html = document.documentElement;
html.lang = navigator.language;
const stored = browserAtoms();
const width = stored['sidebar-width'];
if (typeof width === 'number' && Number.isFinite(width)) html.style.setProperty('--yard-source-sidebar-width', Math.max(240, Math.min(520, width)) + 'px');
Object.assign(html.dataset, { codexWindowType: 'electron', windowType: 'electron', codexOs: 'linux', codexWindowChrome: 'application-menu' });
html.style.setProperty('--font-ui-size', '14px');
html.style.setProperty('--text-base', '14px');
html.style.setProperty('--text-sm', '13px');
syncTheme();
theme.addEventListener('change', syncTheme);
createRoot(document.getElementById('root')!).render(<App />);
