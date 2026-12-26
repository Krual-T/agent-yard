import { Bell, CalendarDays, ExternalLink, List, Play, RefreshCw, Settings2, Sparkles, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FeishuEvent } from '../../../integrations/feishu-types.ts';
import { FeishuRequestError, readFeishu, useFeishu } from './feishu-connection.tsx';
import type { mountFeishuWeek } from './feishu-week-runtime.ts';
import { fetchHost, failureText, PageDialog, PageError, usePageData, type PageProject } from '../../../app/page-controls.tsx';
import { fetchAcpHarnesses } from '../../acp/acp-client.ts';
import { workspaceChatRoute } from '../../../platform/history-startup.ts';
import { hostClient as hostEvents } from '../../../platform/host-transport-browser.ts';
import { DEFAULT_ACP_HARNESS_ID } from '@agent-yard/agent-core';

declare const __yardFeishuWeekUrl: string;

const dateRange = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const dayNumber = new Intl.DateTimeFormat(undefined, { day: 'numeric' });
const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const noEvents: FeishuEvent[] = [];

type CalendarPrepDecision = 'remind_only' | 'prep_and_remind' | 'skip';
interface CalendarPrepTarget {
  projectId: string | null; harness: string; model: string | null; mode: string | null;
  prepAtEveningBefore: boolean; prepLeadMinutes: number; promptTemplate: string;
}
interface CalendarSeriesRule {
  id: string; matchType: 'recurring_id' | 'title_contains'; pattern: string; label: string; decision: CalendarPrepDecision;
}
interface CalendarEventOverride {
  eventKey: string; eventId: string; start: number | string; title: string; decision: CalendarPrepDecision; updatedAt: number;
}
interface CalendarTriggerSettings {
  enabled: boolean; timeZone: string; eveningPreviewEnabled: boolean; eveningPreviewTime: string;
  reminderLeadMinutes: number; skipStatutoryHolidaysForRecurring: boolean; holidayDates: string[];
  defaultDecision: CalendarPrepDecision; prepTarget: CalendarPrepTarget; seriesRules: CalendarSeriesRule[];
  eventOverrides: Record<string, CalendarEventOverride>;
}
interface CalendarDispatch {
  dispatchKey: string; kind: 'evening_digest' | 'pre_reminder' | 'prep_session'; targetKey: string; createdAt: number;
  threadId?: string | null; engine?: 'codex' | 'acp'; harness?: string | null; route?: string | null; messageId?: string | null;
}
interface CalendarTriggerData {
  settings: CalendarTriggerSettings;
  dispatches: Record<string, CalendarDispatch[]>;
}

const decisionLabel: Record<CalendarPrepDecision, string> = {
  remind_only: '仅提醒', prep_and_remind: '准备+提醒', skip: '跳过',
};
const defaultPrompt = '请准备下面这场日程，并整理会前背景、需要确认的问题、材料清单和会后动作。\n标题：{{title}}\n时间：{{timeRange}}\n链接：{{meetingUrl}}';
const cnStatutoryHolidays = new Set([
  '2026-01-01', '2026-01-02', '2026-01-03', '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23',
  '2026-04-04', '2026-04-05', '2026-04-06', '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
  '2026-06-19', '2026-06-20', '2026-06-21', '2026-09-25', '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07',
  '2027-01-01', '2027-01-02', '2027-01-03', '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13',
  '2027-04-04', '2027-04-05', '2027-04-06', '2027-05-01', '2027-05-02', '2027-05-03', '2027-05-04', '2027-05-05',
  '2027-06-09', '2027-06-10', '2027-06-11', '2027-09-15', '2027-10-01', '2027-10-02', '2027-10-03', '2027-10-04', '2027-10-05', '2027-10-06', '2027-10-07',
]);
const fallbackSettings = (): CalendarTriggerSettings => ({
  enabled: false, timeZone: 'Asia/Shanghai', eveningPreviewEnabled: true, eveningPreviewTime: '21:00',
  reminderLeadMinutes: 20, skipStatutoryHolidaysForRecurring: true, holidayDates: [], defaultDecision: 'remind_only',
  prepTarget: { projectId: null, harness: DEFAULT_ACP_HARNESS_ID, model: null, mode: null, prepAtEveningBefore: true, prepLeadMinutes: 120, promptTemplate: defaultPrompt },
  seriesRules: [], eventOverrides: {},
});
const eventKey = (event: FeishuEvent) => `${event.id}:${event.start}`;
function eventDateKey(event: FeishuEvent, timeZone: string) {
  if (typeof event.start === 'string') return event.start;
  const milliseconds = Math.abs(event.start) < 1e11 ? event.start * 1000 : event.start;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(milliseconds));
  const values = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function decisionFor(event: FeishuEvent, settings: CalendarTriggerSettings): CalendarPrepDecision {
  const override = settings.eventOverrides[eventKey(event)];
  if (override) return override.decision;
  if (typeof event.start === 'string' || event.rsvpStatus === 'decline') return 'skip';
  if (settings.skipStatutoryHolidaysForRecurring && event.recurringEventId &&
      (cnStatutoryHolidays.has(eventDateKey(event, settings.timeZone)) ||
       settings.holidayDates.includes(eventDateKey(event, settings.timeZone)))) return 'skip';
  for (const rule of settings.seriesRules) {
    if (rule.matchType === 'recurring_id' && event.recurringEventId === rule.pattern ||
        rule.matchType === 'title_contains' && event.title.toLowerCase().includes(rule.pattern.trim().toLowerCase())) return rule.decision;
  }
  return settings.defaultDecision;
}

function offsetDay(date: number, offset: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + offset);
  next.setHours(0, 0, 0, 0);
  return +next;
}

function dateKey(time: number) {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

function WeekGrid({ week, events, fail, onEventClick }: {
  week: string; events: FeishuEvent[]; fail(): void; onEventClick(event: FeishuEvent): void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const instance = useRef<ReturnType<typeof mountFeishuWeek> | undefined>(undefined);
  const latestEvents = useRef(events);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    latestEvents.current = events;
    instance.current?.setEvents(events);
  }, [events]);
  useEffect(() => {
    let current = true;
    void (import(__yardFeishuWeekUrl) as Promise<{ mountFeishuWeek: typeof mountFeishuWeek }>).then(runtime => {
      if (!current || !frame.current) return;
      instance.current = runtime.mountFeishuWeek(frame.current, week, {
        onEventClick: key => {
          const event = latestEvents.current.find(item => eventKey(item) === key);
          if (event) onEventClick(event);
        },
      });
      instance.current.setEvents(latestEvents.current);
      setReady(true);
    }).catch(() => { if (current) fail(); });
    return () => { current = false; instance.current?.destroy(); instance.current = undefined; };
  }, [week, fail, onEventClick]);
  return <div className="yard-feishu-week" role="region" aria-label="Calendar week">
    {!ready && <p role="status" className="yard-page-muted">Loading week view...</p>}
    <div ref={frame} className="yard-feishu-week-grid" />
  </div>;
}

function EventAutomation({ event, settings, dispatches, setOverride, setSeriesRule, prepareNow, navigate }: {
  event: FeishuEvent; settings: CalendarTriggerSettings; dispatches: CalendarDispatch[];
  setOverride(event: FeishuEvent, decision: CalendarPrepDecision | null): void;
  setSeriesRule(event: FeishuEvent, decision: CalendarPrepDecision): void;
  prepareNow(event: FeishuEvent): void; navigate(route: string): void;
}) {
  const decision = decisionFor(event, settings);
  const prep = dispatches.find(item => item.kind === 'prep_session' && item.threadId);
  const reminder = dispatches.some(item => item.kind === 'pre_reminder');
  return <div className="yard-feishu-event-automation">
    <span className={'yard-feishu-policy-badge yard-feishu-policy-' + decision}>{decisionLabel[decision]}</span>
    {reminder && <span className="yard-feishu-dispatch-state"><Bell size={12} aria-hidden="true" />已提醒</span>}
    {prep?.threadId && <button type="button" className="yard-feishu-inline-action" onClick={() => navigate(
      workspaceChatRoute('local', prep.threadId!, prep.engine),
    )}>打开准备会话</button>}
    <button type="button" className="yard-feishu-inline-action" onClick={() => setOverride(event, 'remind_only')}>仅提醒</button>
    <button type="button" className="yard-feishu-inline-action" onClick={() => setOverride(event, 'prep_and_remind')}>准备+提醒</button>
    <button type="button" className="yard-feishu-inline-action" onClick={() => setOverride(event, 'skip')}>跳过</button>
    {settings.eventOverrides[eventKey(event)] && <button type="button" className="yard-feishu-inline-action" onClick={() => setOverride(event, null)}>
      <Undo2 size={12} aria-hidden="true" />恢复默认
    </button>}
    <button type="button" className="yard-feishu-inline-action" onClick={() => prepareNow(event)}><Play size={12} aria-hidden="true" />立即准备</button>
    <button type="button" className="yard-feishu-inline-action" onClick={() => setSeriesRule(event, 'prep_and_remind')} disabled={!event.recurringEventId && !event.title.trim()}>
      <Sparkles size={12} aria-hidden="true" />系列设为准备+提醒
    </button>
  </div>;
}

function DayAgenda({ day, events, today, settings, dispatches, setOverride, setSeriesRule, prepareNow, navigate }: {
  day: number; events: FeishuEvent[]; today: number; settings: CalendarTriggerSettings;
  dispatches: Record<string, CalendarDispatch[]>;
  setOverride(event: FeishuEvent, decision: CalendarPrepDecision | null): void;
  setSeriesRule(event: FeishuEvent, decision: CalendarPrepDecision): void;
  prepareNow(event: FeishuEvent): void; navigate(route: string): void;
}) {
  const nextDay = offsetDay(day, 1);
  const date = dateKey(day);
  const visible = events.filter(event => typeof event.start === 'string'
    ? event.start === date || (event.start < date && typeof event.end === 'string' && date < event.end)
    : event.start < nextDay && (event.start >= day || (typeof event.end === 'number' && event.end > day)));
  const next = day === today ? visible.find(event => typeof event.start === 'number' && event.start >= Date.now()) : undefined;
  return <section className="yard-feishu-day" aria-label="Day agenda">
    <h3>{dayLabel.format(day)}</h3>
    {!visible.length ? <p className="yard-page-muted">No events {day === today ? 'today' : 'on this day'}.</p>
      : <ul>{visible.map(event => <li key={event.id + ':' + event.start} className="yard-feishu-event" data-next={event === next || undefined}>
        <div className="yard-feishu-time">{typeof event.start === 'number' ? <>
          {event.start < day ? <span>Ongoing</span> : <time dateTime={new Date(event.start).toISOString()}>{clock.format(event.start)}</time>}
          {typeof event.end === 'number' && (event.end > nextDay ? <small>Continues</small>
            : <small><time dateTime={new Date(event.end).toISOString()}>{clock.format(event.end)}</time></small>)}
        </> : 'All day'}</div>
        <div className="yard-feishu-summary"><strong>{event.title}</strong>{event === next && <small>Up next</small>}
          <EventAutomation event={event} settings={settings} dispatches={dispatches[eventKey(event)] ?? []}
            setOverride={setOverride} setSeriesRule={setSeriesRule} prepareNow={prepareNow} navigate={navigate} />
        </div>
        {event.url && <a href={event.url} target="_blank" rel="noreferrer" aria-label={'Open in Feishu: ' + event.title} title="Open in Feishu">
          <ExternalLink size={15} aria-hidden="true" />
        </a>}
      </li>)}</ul>}
  </section>;
}

function CalendarSettingsDialog({ settings, projects, close, save }: {
  settings: CalendarTriggerSettings; projects: PageProject[]; close(): void; save(value: CalendarTriggerSettings): Promise<void>;
}) {
  const [value, setValue] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [harnesses, setHarnesses] = useState<Awaited<ReturnType<typeof fetchAcpHarnesses>>['harnesses']>([]);
  useEffect(() => { void fetchAcpHarnesses().then(result => setHarnesses(result.harnesses)).catch(() => {}); }, []);
  const harness = harnesses.find(item => item.id === value.prepTarget.harness);
  const updateTarget = (patch: Partial<CalendarPrepTarget>) => setValue(previous => ({ ...previous, prepTarget: { ...previous.prepTarget, ...patch } }));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { await save(value); close(); } catch (cause) { setError(failureText(cause)); } finally { setBusy(false); }
  }
  return <PageDialog title="日程自动化" close={close} className="yard-feishu-calendar-settings">
    <form onSubmit={event => void submit(event)}><fieldset disabled={busy}>
      <div className="yard-page-inline">
        <label><input type="checkbox" checked={value.enabled} onChange={event => setValue({ ...value, enabled: event.currentTarget.checked })} />启用日程自动化</label>
        <label><input type="checkbox" checked={value.eveningPreviewEnabled} onChange={event => setValue({ ...value, eveningPreviewEnabled: event.currentTarget.checked })} />前晚发送次日预告</label>
        <label><input type="checkbox" checked={value.skipStatutoryHolidaysForRecurring}
          onChange={event => setValue({ ...value, skipStatutoryHolidaysForRecurring: event.currentTarget.checked })} />法定节假日自动跳过循环日程</label>
      </div>
      <div className="yard-schedule-fields">
        <label>前晚预告时间<input type="time" value={value.eveningPreviewTime} onChange={event => setValue({ ...value, eveningPreviewTime: event.currentTarget.value })} /></label>
        <label>会前提醒提前分钟<input type="number" min={1} max={240} value={value.reminderLeadMinutes}
          onChange={event => setValue({ ...value, reminderLeadMinutes: Number(event.currentTarget.value) })} /></label>
      </div>
      <div className="yard-schedule-fields">
        <label>默认策略<select value={value.defaultDecision} onChange={event => setValue({ ...value, defaultDecision: event.currentTarget.value as CalendarPrepDecision })}>
          {Object.entries(decisionLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>准备项目<select value={value.prepTarget.projectId ?? ''} onChange={event => updateTarget({ projectId: event.currentTarget.value || null })}>
          <option value="">独立工作区</option>{projects.filter(project => value.prepTarget.harness === 'codex' || project.hostId === 'local').map(project => <option key={project.hostId + project.id} value={project.id}>{project.label}</option>)}</select></label>
      </div>
      <div className="yard-schedule-fields">
        <label>Harness<select value={value.prepTarget.harness} onChange={event => updateTarget({ harness: event.currentTarget.value, model: null, mode: null })}>
          <option value="codex">Codex</option>{harnesses.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        {value.prepTarget.harness !== 'codex' && <label>ACP 模型<select value={value.prepTarget.model ?? ''} onChange={event => updateTarget({ model: event.currentTarget.value || null })}>
          <option value="">Harness 默认</option>
          {value.prepTarget.model && !harness?.models.some(item => item.modelId === value.prepTarget.model) && <option value={value.prepTarget.model}>{value.prepTarget.model}</option>}
          {harness?.models.map(item => <option key={item.modelId} value={item.modelId}>{item.name}</option>)}
        </select></label>}
        {value.prepTarget.harness !== 'codex' && <label>ACP 模式<select value={value.prepTarget.mode ?? ''} onChange={event => updateTarget({ mode: event.currentTarget.value || null })}>
          <option value="">Harness 默认</option>{harness?.modes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>}
      </div>
      <div className="yard-schedule-fields">
        <label><input type="checkbox" checked={value.prepTarget.prepAtEveningBefore}
          onChange={event => updateTarget({ prepAtEveningBefore: event.currentTarget.checked })} />前晚预先创建准备会话</label>
        <label>当天准备提前分钟<input type="number" min={1} max={1440} value={value.prepTarget.prepLeadMinutes}
          onChange={event => updateTarget({ prepLeadMinutes: Number(event.currentTarget.value) })} /></label>
      </div>
      {value.seriesRules.length > 0 && <fieldset className="yard-schedule-fields"><legend>系列规则</legend>
        {value.seriesRules.map(rule => <div key={rule.id} className="yard-feishu-event-automation">
          <strong>{rule.label || rule.pattern}</strong>
          <small>({rule.matchType === 'recurring_id' ? '循环系列' : '标题包含'})</small>
          <select value={rule.decision} onChange={event => setValue({
            ...value,
            seriesRules: value.seriesRules.map(item => item.id === rule.id ? { ...item, decision: event.currentTarget.value as CalendarPrepDecision } : item),
          })}>
            {Object.entries(decisionLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <button type="button" className="yard-feishu-inline-action" onClick={() => setValue({
            ...value,
            seriesRules: value.seriesRules.filter(item => item.id !== rule.id),
          })}>删除</button>
        </div>)}
      </fieldset>}
      <label>准备提示词模板<textarea rows={6} value={value.prepTarget.promptTemplate}
        onChange={event => updateTarget({ promptTemplate: event.currentTarget.value })} /></label>
      <PageError error={error} /><footer><button type="button" onClick={close}>取消</button>
        <button type="submit" className="yard-page-primary">{busy ? '保存中…' : '保存配置'}</button></footer>
    </fieldset></form>
  </PageDialog>;
}

export function FeishuCalendar({ projects = [], navigate = () => {} }: {
  projects?: PageProject[]; navigate?: (route: string) => void;
}) {
  const [view, setView] = useState<'week' | 'agenda'>('week');
  const [wide, setWide] = useState(false);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const panel = useRef<HTMLElement>(null);
  const [now, setNow] = useState(Date.now);
  const [selected, setSelected] = useState<number>();
  const { reload } = useFeishu();
  useLayoutEffect(() => {
    const element = panel.current!;
    const measure = () => setWide(element.clientWidth >= 640);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const today = +midnight;
  const start = offsetDay(today, -((midnight.getDay() + 6) % 7));
  const end = offsetDay(start, 7);
  const day = selected !== undefined && selected >= start && selected < end ? selected : today;
  const read = useCallback(async (fresh: boolean) => {
    const query = new URLSearchParams({ start: String(start / 1000), end: String(end / 1000) });
    if (fresh) query.set('fresh', '1');
    try { return (await readFeishu<{ events: FeishuEvent[] }>('agenda?' + query)).events; }
    catch (error) {
      if (error instanceof FeishuRequestError && (error.kind === 'not-connected' || error.kind === 'reconnect')) void reload();
      throw error;
    }
  }, [start, end, reload]);
  const { value, error, refresh } = usePageData(read, { freshOnRefresh: true });
  const events = useMemo(() => value?.slice().sort((a, b) => typeof a.start === 'string'
    ? typeof b.start === 'string' ? a.start.localeCompare(b.start) : -1
    : typeof b.start === 'number' ? a.start - b.start : 1) ?? noEvents, [value]);
  const triggerRead = useCallback(() => fetchHost<CalendarTriggerData>('calendar-triggers-get'), []);
  const triggerData = usePageData(triggerRead);
  const settings = triggerData.value?.settings ?? fallbackSettings();
  const dispatches = triggerData.value?.dispatches ?? {};
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => {
    const unsubscribe = hostEvents.subscribe(message => {
      if (message?.type === 'feishu-calendar-triggers-updated' || message?.type === 'automation-runs-updated') {
        triggerData.refresh();
      }
    });
    return unsubscribe;
  }, [triggerData.refresh]);
  const refreshAll = useCallback(() => { refresh(); triggerData.refresh(); }, [refresh, triggerData.refresh]);
  const saveSettings = useCallback(async (next: CalendarTriggerSettings) => {
    await fetchHost('calendar-triggers-save', next as unknown as Record<string, unknown>);
    triggerData.refresh();
  }, [triggerData.refresh]);
  const setOverride = useCallback(async (event: FeishuEvent, decision: CalendarPrepDecision | null) => {
    await fetchHost('calendar-trigger-set-override', {
      eventKey: eventKey(event), eventId: event.id, start: event.start, title: event.title, decision,
    });
    triggerData.refresh();
  }, [triggerData.refresh]);
  const setSeriesRule = useCallback(async (event: FeishuEvent, decision: CalendarPrepDecision) => {
    await fetchHost('calendar-trigger-upsert-rule', {
      matchType: event.recurringEventId ? 'recurring_id' : 'title_contains',
      pattern: event.recurringEventId ?? event.title, label: event.title, decision,
    });
    triggerData.refresh();
  }, [triggerData.refresh]);
  const prepareNow = useCallback(async (event: FeishuEvent) => {
    const result = await fetchHost<{ threadId: string; engine?: 'codex' | 'acp' }>('calendar-trigger-prepare-now', { event });
    if (result.threadId) navigate(workspaceChatRoute('local', result.threadId, result.engine));
  }, [navigate]);
  const selectWeekEvent = useCallback((event: FeishuEvent) => {
    const [year, month, day] = eventDateKey(event, settings.timeZone).split('-').map(Number);
    const selectedDate = new Date(year!, month! - 1, day!).getTime();
    setSelected(selectedDate);
    setView('agenda');
  }, [settings.timeZone]);
  const showWeek = wide && !failed && view === 'week';

  return <section ref={panel} className="yard-integration-content yard-feishu-calendar">
    <div className="yard-integration-toolbar yard-feishu-calendar-toolbar">
      <div>
        <small className="yard-feishu-week-label">This week</small>
        <h2>{dateRange.formatRange(start, offsetDay(start, 6))}</h2>
      </div>
      <div className="yard-feishu-calendar-tools">
        {wide && !failed && <div className="yard-page-segments" role="group" aria-label="Calendar view">
          <button type="button" aria-pressed={showWeek} onClick={() => setView('week')}><CalendarDays size={14} aria-hidden="true" />Week</button>
          <button type="button" aria-pressed={!showWeek} onClick={() => setView('agenda')}><List size={14} aria-hidden="true" />Agenda</button>
        </div>}
        <button type="button" className="yard-feishu-calendar-settings-button" onClick={() => setSettingsOpen(true)}>
          <Settings2 size={15} aria-hidden="true" />日程自动化
        </button>
        <button type="button" className="yard-integration-refresh" onClick={refreshAll} aria-label="Refresh calendar" title="Refresh calendar">
          <RefreshCw size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
    <PageError error={error || triggerData.error} retry={refreshAll} />
    {failed && <p role="status" className="yard-page-muted">Week view unavailable. Showing the agenda.</p>}
    {showWeek ? <div className="yard-feishu-calendar-body" aria-busy={!value && !error}>
      {!value && !error && <p className="yard-feishu-calendar-status yard-page-muted" role="status">Loading events...</p>}
      <WeekGrid key={start} week={dateKey(start)} events={events} fail={fail} onEventClick={selectWeekEvent} />
    </div> : <>
      <div className="yard-feishu-day-strip" role="group" aria-label="Choose a day">
        {Array.from({ length: 7 }, (_, index) => {
          const date = offsetDay(start, index);
          return <button key={date} type="button" aria-label={dayLabel.format(date)} aria-pressed={date === day}
            aria-current={date === today ? 'date' : undefined} onClick={() => setSelected(date)}>
            <span>{weekday.format(date)}</span><strong>{dayNumber.format(date)}</strong>
          </button>;
        })}
      </div>
      {value ? <DayAgenda day={day} events={events} today={today} settings={settings} dispatches={dispatches}
        setOverride={(event, decision) => { void setOverride(event, decision).catch(() => {}); }}
        setSeriesRule={(event, decision) => { void setSeriesRule(event, decision).catch(() => {}); }}
        prepareNow={event => { void prepareNow(event).catch(() => {}); }} navigate={navigate} />
        : !error && <p role="status" className="yard-page-muted">Loading events...</p>}
    </>}
    {settingsOpen && <CalendarSettingsDialog settings={settings} projects={projects} close={() => setSettingsOpen(false)}
      save={saveSettings} />}
  </section>;
}
