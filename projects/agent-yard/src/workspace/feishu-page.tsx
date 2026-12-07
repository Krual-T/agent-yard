import { ArrowLeft, ArrowRight, CalendarDays, ExternalLink, FileText, Link, ListTodo, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FeishuEvent, FeishuTasks } from '../../lib/feishu.ts';
import { boundFeishu, feishuDocumentsRoute, feishuRoute, feishuSettingsRoute, feishuTasksRoute, FeishuRequestError, readFeishu, useFeishu } from './feishu-connection.tsx';
import { FeishuDocuments } from './feishu-documents.tsx';
import { PageError, usePageData } from './page-controls.tsx';

const calendarDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const calendarTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const pad = (value: number) => String(value).padStart(2, '0');
function dayKey(time: number | string) {
  if (typeof time === 'string') return time;
  const date = new Date(time);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}
const localDate = (value: string) => new Date(value + 'T00:00:00');
const sortTime = (value: number | string) => typeof value === 'number' ? value : +localDate(value);

function dateRange(now: number, week: boolean) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (week) start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const end = new Date(start);
  end.setDate(end.getDate() + (week ? 7 : 1));
  return { start: +start, end: +end };
}

function Agenda() {
  const [week, setWeek] = useState(false);
  const [now, setNow] = useState(Date.now);
  const { reload } = useFeishu();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const { start, end } = dateRange(now, week);
  const read = useCallback(async (fresh: boolean) => {
    try {
      const query = new URLSearchParams({ start: String(start / 1000), end: String(end / 1000) });
      if (fresh) query.set('fresh', '1');
      return (await readFeishu<{ events: FeishuEvent[] }>('agenda?' + query)).events;
    } catch (error) {
      if (error instanceof FeishuRequestError && (error.kind === 'not-connected' || error.kind === 'reconnect')) void reload();
      throw error;
    }
  }, [start, end, reload]);
  const data = usePageData(read, { freshOnRefresh: true });
  const groups = useMemo(() => {
    const days = new Map<string, FeishuEvent[]>();
    const firstDay = dayKey(start);
    for (const event of [...(data.value ?? [])].sort((a, b) => sortTime(a.start) - sortTime(b.start))) {
      const date = dayKey(event.start);
      const key = date < firstDay ? firstDay : date;
      if (days.has(key)) days.get(key)!.push(event);
      else days.set(key, [event]);
    }
    return [...days];
  }, [data.value, start]);
  const next = groups.flatMap(([, events]) => events).find(event => typeof event.start === 'number' && event.start >= now);

  return <div className="yard-integration-content">
    <div className="yard-integration-toolbar">
      <div className="yard-page-segments" role="group" aria-label="Calendar range">
        <button type="button" aria-pressed={!week} onClick={() => setWeek(false)}>Today</button>
        <button type="button" aria-pressed={week} onClick={() => setWeek(true)}>This week</button>
      </div>
      <button type="button" className="yard-integration-refresh" onClick={data.refresh} aria-label="Refresh calendar" title="Refresh calendar">
        <RefreshCw size={15} aria-hidden="true" />
      </button>
    </div>
    <PageError error={data.error} retry={data.refresh} />
    {!data.value ? !data.error && <p role="status" className="yard-page-muted">Loading events...</p>
      : !groups.length ? <section className="yard-page-section"><p>{week ? 'No events this week.' : 'No events today.'}</p></section>
      : groups.map(([date, events]) => <section key={date} className="yard-feishu-day">
        <h2>{calendarDate.format(localDate(date))}</h2>
        <ul>{events.map(event => <li key={event.id + ':' + event.start} className="yard-feishu-event" data-next={event === next || undefined}>
          <div className="yard-feishu-time">{typeof event.start === 'number' ? <>
            <time dateTime={new Date(event.start).toISOString()}>{calendarTime.format(event.start)}</time>
            <small>{calendarTime.format(typeof event.end === 'number' ? event.end : event.start)}</small>
          </> : 'All day'}</div>
          <div className="yard-feishu-summary"><strong>{event.title}</strong>{event === next && <small>Up next</small>}</div>
          {event.url && <a href={event.url} target="_blank" rel="noreferrer" aria-label={'Open in Feishu: ' + event.title} title="Open in Feishu">
            <ExternalLink size={15} aria-hidden="true" />
          </a>}
        </li>)}</ul>
      </section>)}
  </div>;
}

function MyTasks({ navigate }: { navigate(route: string): void }) {
  const [pages, setPages] = useState<(string | null)[]>([null]);
  const pageToken = pages.at(-1);
  const { reload } = useFeishu();
  const read = useCallback(async (fresh: boolean) => {
    const query = new URLSearchParams();
    if (pageToken) query.set('pageToken', pageToken);
    if (fresh) query.set('fresh', '1');
    const path = query.size ? 'tasks?' + query : 'tasks';
    try { return await readFeishu<FeishuTasks>(path); }
    catch (error) {
      if (error instanceof FeishuRequestError && (error.kind === 'not-connected' || error.kind === 'reconnect')) void reload();
      throw error;
    }
  }, [pageToken, reload]);
  const { value, error, refresh } = usePageData(read, { freshOnRefresh: true });
  const now = Date.now();
  const today = dayKey(now);
  const tasks = value && [...value.items].sort((a, b) =>
    (a.due === undefined ? Infinity : sortTime(a.due)) - (b.due === undefined ? Infinity : sortTime(b.due)));
  return <div className="yard-integration-content">
    <div className="yard-integration-toolbar">
      <h2>Assigned to me</h2>
      <button type="button" className="yard-integration-refresh" onClick={refresh} aria-label="Refresh tasks" title="Refresh tasks">
        <RefreshCw size={15} aria-hidden="true" />
      </button>
    </div>
    <PageError error={error} retry={refresh} />
    {error && <button type="button" onClick={() => navigate(feishuSettingsRoute)}>Feishu settings</button>}
    {!tasks ? !error && <p className="yard-page-muted" role="status">Loading tasks...</p>
      : !tasks.length ? <p>{pages.length > 1 || value?.nextPageToken ? 'No pending tasks on this page.' : 'No pending tasks assigned to you.'}</p>
      : <ul className="yard-feishu-tasks" aria-label="Pending Feishu tasks">{tasks.map(task => {
        const due = task.due;
        const overdue = typeof due === 'string' ? due < today : typeof due === 'number' && due < now;
        return <li key={task.id} className="yard-feishu-task">
          <div>
            <strong>{task.title}</strong>
            {task.description && <p>{task.description}</p>}
          </div>
          <div className="yard-feishu-task-due" data-overdue={overdue || undefined}>
            {overdue && <strong>Overdue</strong>}
            {typeof due === 'number' ? <time dateTime={new Date(due).toISOString()}>{calendarDate.format(due)}, {calendarTime.format(due)}</time>
              : due ? <time dateTime={due}>{calendarDate.format(localDate(due))}</time> : <span>No due date</span>}
          </div>
          <a href={task.url} target="_blank" rel="noreferrer" aria-label={'Open in Feishu: ' + task.title} title="Open in Feishu">
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </li>;
      })}</ul>}
    {(pages.length > 1 || value?.nextPageToken) && <nav className="yard-integration-pagination" aria-label="Task pages">
      <button type="button" disabled={pages.length <= 1} onClick={() => setPages(pages.slice(0, -1))}
        aria-label="Previous page" title="Previous page"><ArrowLeft size={15} aria-hidden="true" /></button>
      <span>Page {pages.length}</span>
      <button type="button" disabled={!value?.nextPageToken} onClick={() => {
        if (value?.nextPageToken) setPages([...pages, value.nextPageToken]);
      }} aria-label="Next page" title="Next page"><ArrowRight size={15} aria-hidden="true" /></button>
    </nav>}
  </div>;
}

export default function FeishuPage({ route, navigate }: { route: string; navigate(route: string): void }) {
  const { status, error, reload } = useFeishu();
  const connection = boundFeishu(status);
  const tasks = route === feishuTasksRoute;
  const documents = route === feishuDocumentsRoute;
  const title = documents ? 'Feishu documents' : tasks ? 'Feishu tasks' : 'Feishu calendar';
  const Icon = documents ? FileText : tasks ? ListTodo : CalendarDays;
  return <article className="yard-workspace-page yard-integration-page" aria-label={title}>
    <header><h1><Icon size={21} aria-hidden="true" />{title}</h1>
      {connection?.account.organization && <span className="yard-integration-context">{connection.account.organization}</span>}
    </header>
    {!status ? error ? <PageError error={error} retry={() => { void reload(); }} /> : <p role="status">Checking connection...</p>
      : status.state === 'connected' ? <>
        <div className="yard-integration-content yard-feishu-views">
          <div className="yard-page-segments" role="group" aria-label="Feishu views">
            <button type="button" aria-pressed={!tasks && !documents} onClick={() => navigate(feishuRoute)}>Calendar</button>
            <button type="button" aria-pressed={tasks} onClick={() => navigate(feishuTasksRoute)}>My tasks</button>
            <button type="button" aria-pressed={documents} onClick={() => navigate(feishuDocumentsRoute)}>Documents</button>
          </div>
        </div>
        {tasks ? status.account.taskAccess ? <MyTasks key={status.account.name} navigate={navigate} />
          : <section className="yard-page-section yard-integration-content">
            <p>Task access is not authorized.</p>
            <button type="button" onClick={() => navigate(feishuSettingsRoute)}><Link size={14} aria-hidden="true" />Feishu settings</button>
          </section> : documents ? <FeishuDocuments key={status.account.name} canPreview={status.account.documentAccess === true}
            canSearch={status.account.documentSearchAccess === true} canSelect={status.account.selectorAccess === true}
            canShowMember={status.account.memberProfileAccess === true} navigate={navigate} /> : <Agenda />}
      </>
      : <section className="yard-page-section yard-integration-content">
        <p>{status.state === 'reconnect' ? 'Feishu authorization has expired.' : status.state === 'unconfigured'
          ? 'Feishu is not enabled on this Yard server.' : 'No Feishu account is connected.'}</p>
        <button type="button" onClick={() => navigate(feishuSettingsRoute)}><Link size={14} />
          {status.state === 'reconnect' ? 'Reconnect Feishu' : 'Feishu settings'}</button>
      </section>}
  </article>;
}
