import { ArrowLeft, ArrowRight, ChevronDown, FolderOpen, PanelLeft, Search, SquarePen } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialWorkspaceRoute } from '../native/history-startup.ts';
import type { StartupSidebar, StartupThread } from '../native/startup-sidebar.ts';
import { browserAtoms, composerSettings, history, onTurnCompleted, projectRoot, sendExistingThread, sendNewThread, sidebar } from './host.ts';
import { Composer } from './composer.tsx';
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
let initialHistory = threadId(initialRoute) ? history(threadId(initialRoute)!) : null;
const configured = composerSettings();
recent.catch(() => {});
initialHistory?.catch(() => {});
configured.catch(() => {});

type History = Awaited<ReturnType<typeof history>>;
type Configured = Awaited<ReturnType<typeof composerSettings>>;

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

function Transcript({ page, more }: { page?: History; more(): void }) {
  return <div className="yard-source-transcript">
    {page?.nextCursor ? <button type="button" onClick={more}>Load earlier messages</button> : null}
    {page?.turns.flatMap(turn => turn.items.map(item => {
      const key = turn.id + ':' + item.id;
      if (item.type === 'agentMessage' && typeof item.text === 'string') return <article key={key}><p>{item.text}</p></article>;
      if (item.type !== 'userMessage' || !Array.isArray(item.content)) return null;
      return <div key={key} className="yard-source-user-message">
        {item.content.map((part, index) => part?.type === 'text' && typeof part.text === 'string' ? <p key={index}>{part.text}</p> : null)}
      </div>;
    }))}
  </div>;
}

function App() {
  const [route, setRoute] = useState(initialRoute);
  const id = threadId(route);
  const [data, setData] = useState<StartupSidebar>();
  const [settings, setSettings] = useState<{ projectId?: string; value: Configured }>();
  const [selected, setSelected] = useState<{ id: string; page: History }>();
  const [fault, setFault] = useState<string>();
  const [projectId, setProject] = useState<string>();
  const generation = useRef(0);
  const [sidebarOpen, setSidebarOpen] = useState(() => !matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    recent.then(setData, error => setFault(String(error)));
  }, []);
  useEffect(() => {
    let current = true;
    const pending = projectId ? projectRoot(projectId).then(composerSettings) : configured;
    pending.then(value => { if (current) setSettings({ projectId, value }); }, error => { if (current) setFault(String(error)); });
    return () => { current = false; };
  }, [projectId]);
  useEffect(() => {
    const update = () => { generation.current++; setFault(undefined); setRoute(currentRoute()); };
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  useEffect(() => {
    if (!id) return;
    let current = true;
    const pending = route === initialRoute && initialHistory ? initialHistory : history(id);
    initialHistory = null;
    pending.then(page => { if (current) setSelected({ id, page }); }, error => { if (current) setFault(String(error)); });
    return () => { current = false; };
  }, [id, route]);
  useEffect(() => {
    if (!id) return;
    let sequence = 0;
    const unsubscribe = onTurnCompleted(id, () => {
      const requested = ++sequence;
      void history(id).then(latest => {
        if (requested !== sequence) return;
        setSelected(current => {
          if (current?.id !== id) return current;
          const latestIds = new Set(latest.turns.map(turn => turn.id));
          return { id, page: { ...current.page, thread: latest.thread ?? current.page.thread,
            turns: [...current.page.turns.filter(turn => !latestIds.has(turn.id)), ...latest.turns] } };
        });
      }, error => { if (requested === sequence) setFault(String(error)); });
    });
    return () => { sequence++; unsubscribe(); };
  }, [id]);
  const navigate = useCallback((to: string) => {
    generation.current++;
    const url = new URL('/', location.href);
    if (to !== '/') url.searchParams.set('initialRoute', to);
    window.history.pushState(null, '', url);
    setFault(undefined); setRoute(to);
    if (matchMedia('(max-width: 767px)').matches) setSidebarOpen(false);
  }, []);
  function chooseProject(value?: string) {
    if (value === projectId) return;
    generation.current++;
    setFault(undefined); setProject(value);
  }
  const page = selected?.id === id ? selected?.page : undefined;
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
        <Sidebar data={data} active={id} newChat={() => navigate('/')}
          select={token => navigate('/local/' + token)} />
      </aside>}
      <main className="yard-source-main" data-app-shell-main-content-layout="default">
        {fault && <p role="alert">{fault}</p>}
        {id ? <Transcript page={page} more={() => {
          if (page?.nextCursor) void history(id, page.nextCursor).then(older => {
            setSelected(current => current?.id === id && current.page === page
              ? { id, page: { ...page, turns: [...older.turns, ...page.turns], nextCursor: older.nextCursor } } : current);
          }, error => setFault(String(error)));
        }} /> : <div className="yard-source-welcome">
          <div className="relative size-14" data-testid="home-icon" aria-hidden="true" />
          <div className="heading-xl text-center text-default">{project ? 'What should we work on in ' + project.label + '?' : 'What should we build?'}</div>
        </div>}
        <div className="yard-source-composer">
          <Composer key={id ?? '/'} scope={id ?? 'new-conversation'} label={id ? 'Work with Codex' : 'Do anything'}
            projects={id ? undefined : { options: data?.projects ?? [], selected: project, select: chooseProject }}
            settings={composerConfig && { modelLabel: composerConfig.modelLabel, effort: composerConfig.effort,
              fullAccess: !id && (composerConfig.config.default_permissions === ':danger-full-access'
                || !composerConfig.config.default_permissions && composerConfig.config.sandbox_mode === 'danger-full-access') }}
            onSend={id ? page ? async text => {
              const sendingGeneration = generation.current;
              const stillSelected = () => generation.current === sendingGeneration && threadId(currentRoute()) === id;
              const { turn } = await sendExistingThread(id, text, stillSelected);
              if (stillSelected()) setSelected(current => current?.id === id && !current.page.turns.some(row => row.id === turn.id)
                ? { id, page: { ...current.page, turns: [...current.page.turns, turn] } }
                : current);
            } : undefined : async text => {
              const sendingGeneration = generation.current;
              const stillComposing = () => generation.current === sendingGeneration && currentRoute() === '/';
              const { thread, turn } = await sendNewThread(projectId, text, stillComposing);
              void sidebar().then(setData, error => setFault(String(error)));
              return () => {
                if (!stillComposing()) return;
                setSelected({ id: thread.id, page: { thread, turns: [turn], nextCursor: null } });
                navigate('/local/' + thread.id);
              };
            }} />
        </div>
      </main>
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
