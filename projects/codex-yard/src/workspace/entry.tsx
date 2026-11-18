import { ArrowLeft, ArrowRight, ChevronDown, FolderOpen, PanelLeft, Search, SquarePen } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialWorkspaceRoute } from '../native/history-startup.ts';
import type { StartupSidebar, StartupThread } from '../native/startup-sidebar.ts';
import { browserAtoms, composerSettings, history, projectRoot, sendExistingThread, sendNewThread, sidebar } from './host.ts';
import { Composer, type ComposerHandle } from './composer.tsx';
import { Transcript, useConversation } from './conversation.tsx';
import type { ConversationView } from './conversation.tsx';
import { ConversationPanels } from './conversation-panels.tsx';
import { TurnStream } from './turn-stream.ts';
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
const configured = composerSettings();
recent.catch(() => {});
initialView?.pending?.catch(() => {});
configured.catch(() => {});

type Configured = Awaited<ReturnType<typeof composerSettings>>;

function recentThread(snapshot: StartupSidebar | undefined, thread: StartupThread): StartupSidebar {
  const { projects = [], pinnedIds = [], threads = [] } = snapshot ?? {};
  return { projects, pinnedIds, threads: [thread, ...threads.filter(item => item.id !== thread.id)].slice(0, 50) };
}

function Sidebar({ data, active, select, newChat }: {
  data: StartupSidebar | undefined;
  active: string | null;
  select(id: string): void;
  newChat(): void;
}) {
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState<string>();
  const matching = data?.threads.filter(thread => !filter || thread.title.toLocaleLowerCase().includes(filter.toLocaleLowerCase())) ?? [];
  function row(thread: StartupThread, leadingIcon = false) {
    return <button type="button" key={thread.id} className="yard-source-thread sidebar-item hover:bg-primary-ghost-hover"
      data-app-action-sidebar-thread-row="" data-app-action-sidebar-thread-host-id="local"
      data-app-action-sidebar-thread-id={'local:' + thread.id}
      data-app-action-sidebar-thread-selected={thread.id === active}
      data-app-action-sidebar-thread-title={thread.title} aria-label={thread.title}
      aria-current={thread.id === active ? 'page' : undefined} data-in-project={leadingIcon || undefined} onClick={() => select(thread.id)}>
      <span dir="auto">{thread.title}</span>
    </button>;
  }
  return <div id="app-shell-sidebar" className="select-none relative box-border flex h-full w-full isolate flex-col">
    <div className="yard-source-brand">
      <img alt="" width="22" height="22" src="/brand/icon.svg" /><span>Codex Yard</span><ChevronDown size={12} className="text-tertiary" />
      <button type="button" className="yard-source-search" title="Find conversations" aria-label="Find conversations"
        aria-expanded={filter !== undefined} onClick={() => setFilter(value => value === undefined ? '' : undefined)}><Search size={14} /></button>
    </div>
    {filter !== undefined && <input className="yard-source-filter" autoFocus aria-label="Search conversations" value={filter}
      onChange={event => setFilter(event.currentTarget.value)} />}
    <button type="button" className="yard-source-action sidebar-item hover:bg-primary-ghost-hover" onClick={newChat}>
      <SquarePen size={14} aria-hidden="true" />New chat
    </button>
    <nav className="yard-source-nav">
      {data?.pinnedIds.length ? <section><h2>Pinned</h2>
        {matching.filter(thread => data.pinnedIds.includes(thread.id)).map(thread => row(thread))}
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
        {!closed.has(project.id) && matching.filter(thread => thread.projectId === project.id).map(thread => row(thread, true))}
      </div>)}</section> : null}
      {data && <section><h2>Recents</h2>{matching.map(thread => row(thread))}</section>}
    </nav>
  </div>;
}

function App() {
  const [view, setView] = useState(initialView);
  const stream = view?.stream;
  const id = stream?.threadId;
  const [data, setData] = useState<StartupSidebar>();
  const [settings, setSettings] = useState<{ projectId?: string; value: Configured }>();
  const [fault, setFault] = useState<string>();
  const [projectId, setProject] = useState<string>();
  const generation = useRef(0);
  const workspace = useRef<HTMLDivElement>(null);
  const composer = useRef<ComposerHandle>(null);
  const unlistedThreads = useRef(new Map<string, StartupThread>());
  const [sidebarOpen, setSidebarOpen] = useState(() => !matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    recent.then(data => {
      for (const thread of unlistedThreads.current.values()) data = recentThread(data, thread);
      setData(data);
    }, error => setFault(String(error)));
  }, []);
  useEffect(() => {
    let current = true;
    const pending = projectId ? projectRoot(projectId).then(composerSettings) : configured;
    pending.then(value => { if (current) setSettings({ projectId, value }); }, error => { if (current) setFault(String(error)); });
    return () => { current = false; };
  }, [projectId]);
  useEffect(() => {
    const update = () => { generation.current++; setFault(undefined); setView(openRoute(currentRoute())); };
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  const refreshRecent = useCallback((id: string) => {
    if (!unlistedThreads.current.has(id)) return;
    // Retain confirmed thread identities until the DB-only lister sees them.
    void sidebar().then(data => {
      for (const thread of data.threads) unlistedThreads.current.delete(thread.id);
      for (const thread of unlistedThreads.current.values()) data = recentThread(data, thread);
      setData(data);
    }).catch(console.error);
  }, []);
  const { page, more, fault: historyFault } = useConversation(view, refreshRecent);
  const navigate = useCallback((to: string, prepared?: ConversationView) => {
    generation.current++;
    const url = new URL('/', location.href);
    if (to !== '/') url.searchParams.set('initialRoute', to);
    window.history.pushState(null, '', url);
    setFault(undefined); setView(prepared ?? openRoute(to));
    if (matchMedia('(max-width: 767px)').matches) setSidebarOpen(false);
  }, []);
  function chooseProject(value?: string) {
    if (value === projectId) return;
    generation.current++;
    setFault(undefined); setProject(value);
  }
  const title = page?.thread?.name ?? data?.threads.find(thread => thread.id === id)?.title;
  const project = data?.projects.find(row => row.id === projectId);
  const composerConfig = settings?.projectId === projectId ? settings?.value : undefined;
  return <div className="yard-source-frame relative flex flex-col _Layout_etoz9_2" data-app-shell-frame="true"
    data-app-shell-sidebar-open={sidebarOpen} data-app-shell-responsive-sidebar="true">
    <header className="yard-source-titlebar" data-app-shell-titlebar="true">
      <button type="button" title="Back" aria-label="Back" onClick={() => window.history.back()}><ArrowLeft size={16} /></button>
      <button type="button" title="Forward" aria-label="Forward" onClick={() => window.history.forward()}><ArrowRight size={16} /></button>
      <button type="button" title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'} aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        data-app-shell-sidebar-trigger="true" aria-controls="app-shell-sidebar" aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(value => !value)}><PanelLeft size={16} /></button>
      {id && <span className="yard-source-tab">{title}</span>}
    </header>
    <div className="yard-source-body" data-app-shell-workspace-row="true">
      {sidebarOpen && <aside className="yard-source-sidebar" aria-label="Sidebar">
        <Sidebar data={data} active={id ?? null} newChat={() => navigate('/')}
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
            stream={stream} historyTurns={page?.turns}
            projects={id ? undefined : { options: data?.projects ?? [], selected: project, select: chooseProject }}
            settings={composerConfig && { modelLabel: composerConfig.modelLabel, effort: composerConfig.effort,
              fullAccess: !id && (composerConfig.config.default_permissions === ':danger-full-access'
                || !composerConfig.config.default_permissions && composerConfig.config.sandbox_mode === 'danger-full-access') }}
            onSend={stream ? page ? async text => {
              const sendingGeneration = generation.current;
              const stillSelected = () => generation.current === sendingGeneration && threadId(currentRoute()) === stream.threadId;
              const { turn } = await sendExistingThread(stream.threadId, text, stillSelected);
              if (stillSelected()) stream.acknowledge(turn);
            } : undefined : async text => {
              const sendingGeneration = generation.current;
              const stillComposing = () => generation.current === sendingGeneration && currentRoute() === '/';
              let prepared: TurnStream | undefined;
              try {
                const { thread, turn } = await sendNewThread(projectId, text, stillComposing, id => {
                  prepared = new TurnStream(id);
                  prepared.connect();
                });
                prepared!.acknowledge(turn);
                const item: StartupThread = { id: thread.id, projectId: thread.projectId ?? projectId ?? null,
                  title: thread.name?.trim() || thread.preview?.trim() || text.trim().split('\n')[0]!.slice(0, 240) };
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
