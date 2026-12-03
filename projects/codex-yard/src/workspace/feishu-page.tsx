import { CalendarDays, ExternalLink, Link } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FeishuEvent } from '../../lib/feishu.ts';
import { boundFeishu, feishuSettingsRoute, FeishuRequestError, readFeishu, useFeishu } from './feishu-connection.tsx';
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
  const read = useCallback(async () => {
    try {
      const query = new URLSearchParams({ start: String(start / 1000), end: String(end / 1000) });
      return (await readFeishu<{ events: FeishuEvent[] }>('agenda?' + query)).events;
    } catch (error) {
      if (error instanceof FeishuRequestError && (error.kind === 'not-connected' || error.kind === 'reconnect')) void reload();
      throw error;
    }
  }, [start, end, reload]);
  const data = usePageData(read);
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
    <div className="yard-page-segments" role="group" aria-label="Calendar range">
      <button type="button" aria-pressed={!week} onClick={() => setWeek(false)}>Today</button>
      <button type="button" aria-pressed={week} onClick={() => setWeek(true)}>This week</button>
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

export default function FeishuPage({ navigate }: { navigate(route: string): void }) {
  const { status, error, reload } = useFeishu();
  const connection = boundFeishu(status);
  return <article className="yard-workspace-page yard-integration-page" aria-label="Feishu calendar">
    <header><h1><CalendarDays size={21} aria-hidden="true" />Feishu calendar</h1>
      {connection?.account.organization && <span className="yard-integration-context">{connection.account.organization}</span>}
    </header>
    {!status ? error ? <PageError error={error} retry={() => { void reload(); }} /> : <p role="status">Checking connection...</p>
      : status.state === 'connected' ? <Agenda />
      : <section className="yard-page-section yard-integration-content">
        <p>{status.state === 'reconnect' ? 'Feishu authorization has expired.' : status.state === 'unconfigured'
          ? 'Feishu is not enabled on this Yard server.' : 'No Feishu account is connected.'}</p>
        <button type="button" onClick={() => navigate(feishuSettingsRoute)}><Link size={14} />
          {status.state === 'reconnect' ? 'Reconnect Feishu' : 'Feishu settings'}</button>
      </section>}
  </article>;
}
