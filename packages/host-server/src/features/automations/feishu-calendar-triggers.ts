import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import type { AppServerThread } from '@agent-yard/protocol';
import { errorMessage, record } from '@agent-yard/protocol';
import type { FeishuEvent } from '../../integrations/feishu.ts';
import type { CodexConnection } from '../../codex/codex.ts';
import type { NativeProject } from '../../tools/codex-app-tools.ts';
import { AcpHarnessRegistry } from '../acp/acp-registry.ts';
import type { AcpService } from '../acp/acp-service.ts';

export type CalendarPrepDecision = 'remind_only' | 'prep_and_remind' | 'skip';

export interface CalendarPrepTarget {
  projectId: string | null;
  harness: string;
  model: string | null;
  mode: string | null;
  prepAtEveningBefore: boolean;
  prepLeadMinutes: number;
  promptTemplate: string;
}

export interface CalendarSeriesRule {
  id: string;
  matchType: 'recurring_id' | 'title_contains';
  pattern: string;
  label: string;
  decision: CalendarPrepDecision;
}

export interface CalendarEventOverride {
  eventKey: string;
  eventId: string;
  start: number | string;
  title: string;
  decision: CalendarPrepDecision;
  updatedAt: number;
}

export interface CalendarTriggerSettings {
  enabled: boolean;
  timeZone: string;
  eveningPreviewEnabled: boolean;
  eveningPreviewTime: string;
  reminderLeadMinutes: number;
  skipStatutoryHolidaysForRecurring: boolean;
  holidayDates: string[];
  defaultDecision: CalendarPrepDecision;
  prepTarget: CalendarPrepTarget;
  seriesRules: CalendarSeriesRule[];
  eventOverrides: Record<string, CalendarEventOverride>;
}

export interface CalendarTriggerDispatchRecord {
  dispatchKey: string;
  kind: 'evening_digest' | 'pre_reminder' | 'prep_session';
  targetKey: string;
  createdAt: number;
  threadId?: string | null;
  engine?: 'codex' | 'acp';
  harness?: string | null;
  route?: string | null;
  messageId?: string | null;
}

export interface FeishuCalendarClient {
  listEvents(startSec: number, endSec: number, fresh?: boolean): Promise<FeishuEvent[]>;
  sendBotMessage(text: string, uuid: string): Promise<{ messageId: string }>;
}

export interface FeishuCalendarTriggersOptions {
  dataDir: string;
  feishu: FeishuCalendarClient;
  acp?: AcpHarnessRegistry | AcpService;
  acpRegistry?: AcpHarnessRegistry;
  acpService?: AcpService;
  connectionFor?: (hostId: string) => Promise<CodexConnection>;
  listProjects?: () => Promise<NativeProject[]>;
  projectIdForStart?: (project: NativeProject, hostId: string) => Promise<string | null | undefined>;
  configFor?: (hostId: string, cwd: string) => Promise<Record<string, unknown>>;
  setMembership?: (threadId: string, hostId: string, project: NativeProject | null, cwd: string, thread?: AppServerThread) => Promise<void>;
  projectlessRoot?: string;
  deferUnload?(hostId: string, threadId: string, unload: () => Promise<unknown>): boolean;
  request?: (hostId: string, connection: CodexConnection, method: string, params: Record<string, unknown>, options?: { mutating?: boolean }) => Promise<unknown>;
  changed?: () => void;
  now?: () => number;
  intervalMs?: number;
}

export interface FeishuCalendarTriggers {
  observe(hostId: string, message: { method?: string; params?: unknown }): void;
  fetch(endpoint: string, input: Record<string, unknown>): Promise<unknown>;
  tick(): Promise<void>;
  start(): void;
  close(): Promise<void>;
  status(): { running: boolean; diagnostic: string | null };
}

const decisionValues: readonly CalendarPrepDecision[] = ['remind_only', 'prep_and_remind', 'skip'];
const defaultPromptTemplate = [
  '请准备下面这场日程，并把结果整理成可直接带进会议的清单。',
  '标题：{{title}}',
  '时间：{{timeRange}}',
  '组织者：{{organizer}}',
  '会议链接：{{meetingUrl}}',
  '请列出会前背景、要确认的问题、需要带上的材料和会后动作。',
].join('\n');

/**
 * The table intentionally contains holiday breaks rather than make-up workdays.
 * Weekend days inside a holiday break remain statutory rest days; separate
 * Saturday/Sunday workdays are not included.
 */
export const CN_STATUTORY_HOLIDAYS: ReadonlySet<string> = new Set([
  // 2026 元旦、春节、清明、劳动节、端午、中秋、国庆
  '2026-01-01', '2026-01-02', '2026-01-03',
  '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23',
  '2026-04-04', '2026-04-05', '2026-04-06',
  '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
  '2026-06-19', '2026-06-20', '2026-06-21',
  '2026-09-25',
  '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07',
  // 2027 元旦、春节、清明、劳动节、端午、中秋、国庆
  '2027-01-01', '2027-01-02', '2027-01-03',
  '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13',
  '2027-04-04', '2027-04-05', '2027-04-06',
  '2027-05-01', '2027-05-02', '2027-05-03', '2027-05-04', '2027-05-05',
  '2027-06-09', '2027-06-10', '2027-06-11',
  '2027-09-15',
  '2027-10-01', '2027-10-02', '2027-10-03', '2027-10-04', '2027-10-05', '2027-10-06', '2027-10-07',
]);

const isDecision = (value: unknown): value is CalendarPrepDecision => decisionValues.includes(value as CalendarPrepDecision);
const isDateKey = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isTime = (value: unknown): value is string => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function isStatutoryHolidayDate(dateKey: string, extraDates: readonly string[] = []): boolean {
  return CN_STATUTORY_HOLIDAYS.has(dateKey) || extraDates.includes(dateKey);
}

function partsAt(time: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(time));
  const values = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return { year: values.year!, month: values.month!, day: values.day!, hour: values.hour!, minute: values.minute! };
}

function dateKeyAt(time: number, timeZone: string): string {
  const value = partsAt(time, timeZone);
  return [value.year, value.month, value.day].map(part => String(part).padStart(2, '0')).join('-');
}

function addDateKey(dateKey: string, days: number): string {
  const date = new Date(dateKey + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function zonedTime(dateKey: string, timeZone: string, hour = 0, minute = 0): number {
  const [year, month, day] = dateKey.split('-').map(Number);
  let candidate = Date.UTC(year!, month! - 1, day!, hour, minute);
  for (let i = 0; i < 3; i++) {
    const local = partsAt(candidate, timeZone);
    const wall = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute);
    const desired = Date.UTC(year!, month! - 1, day!, hour, minute);
    candidate += desired - wall;
  }
  return candidate;
}

function eventStartMs(start: number | string): number | null {
  if (typeof start === 'string') return null;
  if (!Number.isFinite(start)) return null;
  return Math.abs(start) < 1e11 ? start * 1000 : start;
}

function eventDateKey(event: FeishuEvent, timeZone: string): string {
  return typeof event.start === 'string' ? event.start : dateKeyAt(eventStartMs(event.start) ?? event.start, timeZone);
}

function eventKey(event: FeishuEvent): string {
  return `${event.id}:${event.start}`;
}

export function resolveCalendarEventDecision(event: FeishuEvent, settings: CalendarTriggerSettings): {
  decision: CalendarPrepDecision;
  source: 'override' | 'declined' | 'all_day' | 'holiday_recurring' | 'series_rule' | 'default';
  ruleId?: string;
  eventKey: string;
  dateKey: string;
} {
  const key = eventKey(event);
  const dateKey = eventDateKey(event, settings.timeZone);
  const override = settings.eventOverrides[key];
  if (override) return { decision: override.decision, source: 'override', eventKey: key, dateKey };
  if (typeof event.start === 'string') return { decision: 'skip', source: 'all_day', eventKey: key, dateKey };
  if (event.rsvpStatus === 'decline') return { decision: 'skip', source: 'declined', eventKey: key, dateKey };
  if (settings.skipStatutoryHolidaysForRecurring && Boolean(event.recurringEventId) &&
      isStatutoryHolidayDate(dateKey, settings.holidayDates)) {
    return { decision: 'skip', source: 'holiday_recurring', eventKey: key, dateKey };
  }
  for (const rule of settings.seriesRules) {
    if (rule.matchType === 'recurring_id' && event.recurringEventId === rule.pattern ||
        rule.matchType === 'title_contains' && event.title.toLowerCase().includes(rule.pattern.trim().toLowerCase())) {
      return { decision: rule.decision, source: 'series_rule', ruleId: rule.id, eventKey: key, dateKey };
    }
  }
  return { decision: settings.defaultDecision, source: 'default', eventKey: key, dateKey };
}

function formatDateTime(value: number | string, timeZone: string): string {
  if (typeof value === 'string') return value;
  const ms = eventStartMs(value) ?? value;
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone, dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(ms));
}

export function renderCalendarPrepPrompt(template: string, event: FeishuEvent, timeZone: string): string {
  const start = formatDateTime(event.start, timeZone);
  const end = formatDateTime(event.end, timeZone);
  const values: Record<string, string> = {
    title: event.title,
    start,
    end,
    timeRange: `${start} - ${end}`,
    organizer: event.organizerName ?? '',
    meetingUrl: event.meetingUrl ?? event.url ?? '',
    eventId: event.id,
  };
  return template.replace(/\{\{(title|start|end|timeRange|organizer|meetingUrl|eventId)\}\}/g,
    (_match, key: string) => values[key] ?? '');
}

function defaultSettings(): CalendarTriggerSettings {
  return {
    enabled: false,
    timeZone: 'Asia/Shanghai',
    eveningPreviewEnabled: true,
    eveningPreviewTime: '21:00',
    reminderLeadMinutes: 20,
    skipStatutoryHolidaysForRecurring: true,
    holidayDates: [],
    defaultDecision: 'remind_only',
    prepTarget: {
      projectId: null,
      harness: 'antigravity',
      model: null,
      mode: null,
      prepAtEveningBefore: true,
      prepLeadMinutes: 120,
      promptTemplate: defaultPromptTemplate,
    },
    seriesRules: [],
    eventOverrides: {},
  };
}

function cloneSettings(settings: CalendarTriggerSettings): CalendarTriggerSettings {
  return JSON.parse(JSON.stringify(settings)) as CalendarTriggerSettings;
}

function validateSettings(input: CalendarTriggerSettings): CalendarTriggerSettings {
  if (typeof input.enabled !== 'boolean' || typeof input.eveningPreviewEnabled !== 'boolean' ||
      typeof input.skipStatutoryHolidaysForRecurring !== 'boolean') {
    throw new Error('无效的日程自动化开关。');
  }
  if (!isTime(input.eveningPreviewTime)) throw new Error('无效的前晚预告时间。');
  if (!Number.isInteger(input.reminderLeadMinutes) || input.reminderLeadMinutes < 1 || input.reminderLeadMinutes > 240) {
    throw new Error('提醒提前分钟数必须在 1 到 240 之间。');
  }
  if (!Number.isInteger(input.prepTarget.prepLeadMinutes) || input.prepTarget.prepLeadMinutes < 1 || input.prepTarget.prepLeadMinutes > 1440) {
    throw new Error('准备提前分钟数必须在 1 到 1440 之间。');
  }
  new Intl.DateTimeFormat('en', { timeZone: input.timeZone }).format();
  if (!isDecision(input.defaultDecision)) throw new Error('无效的默认日程策略。');
  if (!input.prepTarget.harness.trim()) throw new Error('ACP 引擎不能为空。');
  if (!input.prepTarget.promptTemplate.trim()) throw new Error('准备提示词不能为空。');
  for (const date of input.holidayDates) if (!isDateKey(date)) throw new Error('无效的节假日日期。');
  for (const rule of input.seriesRules) {
    if (!rule.id || !rule.pattern.trim() || !['recurring_id', 'title_contains'].includes(rule.matchType) || !isDecision(rule.decision)) {
      throw new Error('无效的日程系列规则。');
    }
  }
  for (const [key, override] of Object.entries(input.eventOverrides)) {
    if (!override || override.eventKey !== key || !override.eventId || !isDecision(override.decision) ||
        (typeof override.start !== 'number' && typeof override.start !== 'string') || !Number.isFinite(override.updatedAt)) {
      throw new Error('无效的单场日程覆盖。');
    }
  }
  return input;
}

function decode<T>(row: unknown): T {
  return JSON.parse(String(record(row).data)) as T;
}

function routeFor(engine: 'codex' | 'acp', hostId: string, threadId: string): string {
  return engine === 'acp'
    ? '/acp/' + encodeURIComponent(threadId)
    : '/' + encodeURIComponent(hostId) + '/' + encodeURIComponent(threadId);
}

function isNotConnected(error: unknown): boolean {
  const kind = record(error).kind;
  return kind === 'not-connected' || kind === 'reconnect' || kind === 'unavailable';
}

export const calendarTriggerEndpoints = new Set([
  'calendar-triggers-get',
  'calendar-triggers-save',
  'calendar-trigger-set-override',
  'calendar-trigger-upsert-rule',
  'calendar-trigger-prepare-now',
]);

export function createFeishuCalendarTriggers(options: FeishuCalendarTriggersOptions): FeishuCalendarTriggers {
  const db = new DatabaseSync(join(options.dataDir, 'feishu-calendar-triggers.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS calendar_trigger_settings (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS calendar_trigger_dispatches (
      dispatch_key TEXT PRIMARY KEY, target_key TEXT NOT NULL, created_at INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS calendar_trigger_dispatch_target ON calendar_trigger_dispatches(target_key);`);
  const saved = db.prepare('SELECT data FROM calendar_trigger_settings WHERE id=1').get();
  const savedSettings = saved ? decode<Partial<CalendarTriggerSettings>>(saved) : undefined;
  let settings = savedSettings ? validateSettings({ ...defaultSettings(), ...savedSettings,
    prepTarget: { ...defaultSettings().prepTarget, ...savedSettings.prepTarget } }) : defaultSettings();
  const now = options.now ?? Date.now;
  let closing = false;
  let started = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let checking: Promise<void> | undefined;
  let diagnostic: string | null = null;

  function saveSettings(next: CalendarTriggerSettings) {
    settings = validateSettings(cloneSettings(next));
    db.prepare('INSERT INTO calendar_trigger_settings(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data')
      .run(JSON.stringify(settings));
    options.changed?.();
    return { settings: cloneSettings(settings) };
  }
  function dispatch(key: string): CalendarTriggerDispatchRecord | undefined {
    const row = db.prepare('SELECT data FROM calendar_trigger_dispatches WHERE dispatch_key=?').get(key);
    return row ? decode<CalendarTriggerDispatchRecord>(row) : undefined;
  }
  function writeDispatch(value: CalendarTriggerDispatchRecord) {
    db.prepare('INSERT INTO calendar_trigger_dispatches(dispatch_key,target_key,created_at,data) VALUES(?,?,?,?) ON CONFLICT(dispatch_key) DO UPDATE SET data=excluded.data')
      .run(value.dispatchKey, value.targetKey, value.createdAt, JSON.stringify(value));
  }
  function deleteDispatch(key: string) {
    db.prepare('DELETE FROM calendar_trigger_dispatches WHERE dispatch_key=?').run(key);
  }
  function dispatches(eventKeys?: string[]) {
    const rows = eventKeys?.length
      ? eventKeys.flatMap(key => db.prepare('SELECT data FROM calendar_trigger_dispatches WHERE target_key=? ORDER BY created_at').all(key))
      : db.prepare('SELECT data FROM calendar_trigger_dispatches ORDER BY created_at').all();
    const result: Record<string, CalendarTriggerDispatchRecord[]> = {};
    for (const row of rows) {
      const value = decode<CalendarTriggerDispatchRecord>(row);
      (result[value.targetKey] ??= []).push(value);
    }
    return result;
  }

  function acpService(harness?: string): AcpService {
    const registry = options.acpRegistry ?? (
      options.acp && typeof (options.acp as AcpHarnessRegistry).get === 'function'
        ? options.acp as AcpHarnessRegistry
        : undefined
    );
    if (registry) return registry.get(harness);
    const service = options.acpService ?? (
      options.acp && typeof (options.acp as AcpService).createSession === 'function'
        ? options.acp as AcpService
        : undefined
    );
    if (service) return service;
    throw new Error('ACP 引擎未配置。');
  }

  function preparationTitle(event: FeishuEvent): string {
    const dateKey = eventDateKey(event, settings.timeZone);
    return `🖊️ ${dateKey.slice(5)} ${event.title} 准备`;
  }

  const activePrepThreads = new Set<string>();
  function observe(hostId: string, message: { method?: string; params?: unknown }) {
    if (closing || !activePrepThreads.size) return;
    const { threadId, status } = record(message.params);
    if (typeof threadId !== 'string') return;
    if (message.method !== 'turn/completed' && !(message.method === 'thread/status/changed' && record(status).type === 'idle')) return;
    if (!activePrepThreads.delete(JSON.stringify([hostId, threadId]))) return;
    void options.connectionFor?.(hostId)
      .then(c => {
        const unload = () => c.request('thread/unsubscribe', { threadId }, { mutating: true });
        if (!options.deferUnload?.(hostId, threadId, unload)) return unload();
      })
      .catch(() => {});
  }

  async function createCodexSession(event: FeishuEvent, target: CalendarPrepTarget, prompt: string) {
    if (!options.connectionFor) throw new Error('Codex 连接不可用。');
    const projects = options.listProjects ? await options.listProjects() : [];
    const project = target.projectId ? projects.find(item => item.projectId === target.projectId) ?? null : null;
    if (target.projectId && !project) throw new Error('准备目标项目不存在。');
    if (project && project.hostId !== 'local') throw new Error('日历准备会话仅支持本机项目。');
    const hostId = 'local';
    const projectId = project && options.projectIdForStart ? await options.projectIdForStart(project, hostId) : project?.projectId;
    const cwd = project?.path ?? await (async () => {
      const root = options.projectlessRoot ?? join(options.dataDir, 'workspaces');
      await mkdir(root, { recursive: true });
      return mkdtemp(join(root, 'calendar-prep-'));
    })();
    const connection = await options.connectionFor(hostId);
    const config = options.configFor ? await options.configFor(hostId, cwd) : {};
    const request = (method: string, params: Record<string, unknown>) => options.request
      ? options.request(hostId, connection, method, params, { mutating: true })
      : connection.request(method, params, { mutating: true });
    const model = target.model ? { model: target.model } : {};
    const result = record(await request('thread/start', {
      cwd, historyMode: 'paginated', ...(projectId ? { projectId } : {}), config, ...model,
    }));
    const thread = record(result.thread) as unknown as AppServerThread;
    const threadId = typeof thread.id === 'string' ? thread.id : '';
    if (!threadId) throw new Error('Codex 未返回准备会话 ID。');
    if (options.setMembership) await options.setMembership(threadId, hostId, project, cwd, thread);
    await connection.request('thread/name/set', { threadId, name: preparationTitle(event) }, { mutating: true });
    const key = JSON.stringify([hostId, threadId]);
    activePrepThreads.add(key);
    try {
      await request('turn/start', {
        threadId, ...model, clientUserMessageId: randomUUID(), input: [{ type: 'text', text: prompt, text_elements: [] }],
      });
    } catch (error) {
      activePrepThreads.delete(key);
      throw error;
    }
    return { threadId, engine: 'codex' as const, harness: null, route: routeFor('codex', hostId, threadId) };
  }

  async function createPreparation(event: FeishuEvent): Promise<CalendarTriggerDispatchRecord> {
    const decision = resolveCalendarEventDecision(event, settings);
    const target = settings.prepTarget;
    const prompt = renderCalendarPrepPrompt(target.promptTemplate, event, settings.timeZone);
    const harness = target.harness.trim().toLowerCase();
    const result = harness === 'codex'
      ? await createCodexSession(event, target, prompt)
      : await (async () => {
        const service = acpService(harness);
        const projects = options.listProjects ? await options.listProjects() : [];
        const project = target.projectId ? projects.find(item => item.projectId === target.projectId) : null;
        if (target.projectId && !project) throw new Error('准备目标项目不存在。');
        if (project && project.hostId !== 'local') throw new Error('日历准备会话仅支持本机项目。');
        const cwd = project?.path ?? options.projectlessRoot ?? process.cwd();
        const session = await service.createSession({
          cwd, modelId: target.model ?? undefined, modeId: target.mode ?? undefined,
          prompt, title: preparationTitle(event), projectId: project?.projectId ?? null,
        });
        return { threadId: session.sessionId, engine: 'acp' as const, harness: session.harnessId ?? service.harnessId,
          route: routeFor('acp', 'local', session.sessionId) };
      })();
    const value: CalendarTriggerDispatchRecord = {
      dispatchKey: 'prep_session:' + decision.eventKey, kind: 'prep_session', targetKey: decision.eventKey,
      createdAt: now(), threadId: result.threadId, engine: result.engine, harness: result.harness, route: result.route,
    };
    writeDispatch(value);
    return value;
  }

  async function sendReminder(event: FeishuEvent, decision: ReturnType<typeof resolveCalendarEventDecision>) {
    const dispatchKey = 'pre_reminder:' + decision.eventKey;
    const existing = dispatch(dispatchKey);
    if (existing) return existing;
    const start = formatDateTime(event.start, settings.timeZone);
    const meetingUrl = event.meetingUrl ?? event.url;
    const text = [
      `日程提醒：${event.title}`,
      `开始时间：${start}`,
      event.organizerName ? `组织者：${event.organizerName}` : '',
      meetingUrl ? `会议链接：${meetingUrl}` : '',
      '请提前打开会议并准备好需要的材料。',
    ].filter(Boolean).join('\n');
    const response = await options.feishu.sendBotMessage(text, dispatchKey);
    const value: CalendarTriggerDispatchRecord = {
      dispatchKey, kind: 'pre_reminder', targetKey: decision.eventKey, createdAt: now(), messageId: response.messageId,
    };
    writeDispatch(value);
    return value;
  }

  async function sendEveningDigest(dateKey: string, events: FeishuEvent[]) {
    const dispatchKey = 'evening_digest:' + dateKey;
    if (dispatch(dispatchKey)) return;
    const rows = events.map(event => {
      const decision = resolveCalendarEventDecision(event, settings);
      const start = formatDateTime(event.start, settings.timeZone);
      return `- ${event.title}（${start}，${decision.decision === 'prep_and_remind' ? '准备+提醒' : '仅提醒'}）`;
    });
    if (!rows.length) return;
    const response = await options.feishu.sendBotMessage(`明日日程预告（${dateKey}）\n${rows.join('\n')}`, dispatchKey);
    writeDispatch({ dispatchKey, kind: 'evening_digest', targetKey: dateKey, createdAt: now(), messageId: response.messageId });
  }

  async function processEvents(events: FeishuEvent[]) {
    const current = now();
    for (const event of events) {
      const start = eventStartMs(event.start);
      if (start === null || start <= current) continue;
      const decision = resolveCalendarEventDecision(event, settings);
      if (decision.decision === 'skip') continue;
      const leadAt = start - settings.reminderLeadMinutes * 60_000;
      if (decision.decision === 'prep_and_remind' && current >= start - settings.prepTarget.prepLeadMinutes * 60_000 &&
          current < start && !dispatch('prep_session:' + decision.eventKey)) {
        try { await createPreparation(event); }
        catch (error) { diagnostic = errorMessage(error); if (!isNotConnected(error)) console.warn('[calendar-trigger] preparation failed', diagnostic); }
      }
      if (current >= leadAt && current < start) {
        try {
          await sendReminder(event, decision);
        } catch (error) {
          diagnostic = errorMessage(error);
          if (!isNotConnected(error)) console.warn('[calendar-trigger] dispatch failed', diagnostic);
        }
      }
    }
  }

  async function tickInternal() {
    if (closing || !settings.enabled) return;
    diagnostic = null;
    try {
      const current = now();
      const today = dateKeyAt(current, settings.timeZone);
      const tomorrow = addDateKey(today, 1);
      const start = zonedTime(today, settings.timeZone);
      const end = zonedTime(addDateKey(tomorrow, 1), settings.timeZone);
      const events = await options.feishu.listEvents(Math.floor(start / 1000), Math.floor(end / 1000), true);
      const tomorrowEvents = events.filter(event => eventDateKey(event, settings.timeZone) === tomorrow);
      if (settings.eveningPreviewEnabled) {
        const local = partsAt(current, settings.timeZone);
        const [hour, minute] = settings.eveningPreviewTime.split(':').map(Number);
        if (local.hour > hour! || local.hour === hour && local.minute >= minute!) {
          await sendEveningDigest(tomorrow, tomorrowEvents.filter(event => resolveCalendarEventDecision(event, settings).decision !== 'skip'));
          for (const event of tomorrowEvents) {
            const decision = resolveCalendarEventDecision(event, settings);
            if (decision.decision !== 'prep_and_remind' || !settings.prepTarget.prepAtEveningBefore) continue;
            if (!dispatch('prep_session:' + decision.eventKey)) {
              try { await createPreparation(event); }
              catch (error) { diagnostic = errorMessage(error); if (!isNotConnected(error)) console.warn('[calendar-trigger] preparation failed', diagnostic); }
            }
          }
        }
      }
      await processEvents(events.filter(event => eventDateKey(event, settings.timeZone) === today));
    } catch (error) {
      diagnostic = errorMessage(error);
      if (!isNotConnected(error)) console.warn('[calendar-trigger] tick failed', diagnostic);
    }
  }

  async function prepareNow(event: FeishuEvent, forceNew = false) {
    const key = eventKey(event);
    const dispatchKey = 'prep_session:' + key;
    const existing = dispatch(dispatchKey);
    if (existing && !forceNew) {
      return { threadId: existing.threadId, engine: existing.engine, harness: existing.harness, route: existing.route, reused: true };
    }
    if (forceNew && existing) deleteDispatch(dispatchKey);
    const value = await createPreparation(event);
    return { threadId: value.threadId, engine: value.engine, harness: value.harness, route: value.route, reused: false };
  }

  async function fetch(endpoint: string, input: Record<string, unknown>) {
    const params = record(input.params ?? input);
    switch (endpoint) {
      case 'calendar-triggers-get': {
        const eventKeys = Array.isArray(params.eventKeys) ? params.eventKeys.filter((key): key is string => typeof key === 'string') : undefined;
        return { settings: cloneSettings(settings), dispatches: dispatches(eventKeys) };
      }
      case 'calendar-triggers-save': {
        const patch = params as Partial<CalendarTriggerSettings>;
        const base = cloneSettings(settings);
        const next = {
          ...base, ...patch,
          prepTarget: { ...base.prepTarget, ...(record(patch.prepTarget) as Partial<CalendarPrepTarget>) },
          seriesRules: Array.isArray(patch.seriesRules) ? patch.seriesRules : base.seriesRules,
          eventOverrides: patch.eventOverrides === undefined
            ? base.eventOverrides
            : record(patch.eventOverrides) as Record<string, CalendarEventOverride>,
        };
        return saveSettings(next);
      }
      case 'calendar-trigger-set-override': {
        const key = typeof params.eventKey === 'string' ? params.eventKey : '';
        const decision = params.decision;
        if (!key || decision !== null && !isDecision(decision)) throw new Error('无效的日程覆盖策略。');
        const next = cloneSettings(settings);
        if (decision === null) delete next.eventOverrides[key];
        else {
          const eventId = typeof params.eventId === 'string' ? params.eventId : '';
          const start = typeof params.start === 'number' || typeof params.start === 'string' ? params.start : undefined;
          if (!eventId || start === undefined || key !== `${eventId}:${start}`) throw new Error('无效的单场日程覆盖。');
          next.eventOverrides[key] = {
            eventKey: key, eventId, start,
            title: typeof params.title === 'string' ? params.title.slice(0, 500) : '',
            decision, updatedAt: now(),
          };
        }
        return saveSettings(next);
      }
      case 'calendar-trigger-upsert-rule': {
        const next = cloneSettings(settings);
        if (params.delete === true) {
          if (typeof params.id !== 'string' || !params.id) throw new Error('无效的系列规则 ID。');
          next.seriesRules = next.seriesRules.filter(rule => rule.id !== params.id);
        } else {
          const id = typeof params.id === 'string' && params.id ? params.id : randomUUID();
          if (!['recurring_id', 'title_contains'].includes(String(params.matchType)) ||
              !isDecision(params.decision) || typeof params.pattern !== 'string' || !params.pattern.trim()) {
            throw new Error('无效的系列规则。');
          }
          const rule: CalendarSeriesRule = {
            id, matchType: params.matchType as CalendarSeriesRule['matchType'], pattern: params.pattern.trim().slice(0, 300),
            label: typeof params.label === 'string' && params.label.trim() ? params.label.trim().slice(0, 120) : params.pattern.trim().slice(0, 120),
            decision: params.decision,
          };
          const index = next.seriesRules.findIndex(item => item.id === id);
          if (index < 0) next.seriesRules.push(rule); else next.seriesRules[index] = rule;
        }
        return saveSettings(next);
      }
      case 'calendar-trigger-prepare-now': {
        const event = params.event as FeishuEvent;
        if (!event || typeof event.id !== 'string' || typeof event.title !== 'string' ||
            (typeof event.start !== 'number' && typeof event.start !== 'string') ||
            (typeof event.end !== 'number' && typeof event.end !== 'string')) {
          throw new Error('无效的日程。');
        }
        return prepareNow(event, params.forceNew === true);
      }
      default: throw new Error('不支持的日历触发操作：' + endpoint);
    }
  }

  function tick() {
    if (closing) return Promise.resolve();
    if (checking) return checking;
    checking = tickInternal().finally(() => { checking = undefined; });
    return checking;
  }

  function start() {
    if (started || closing) return;
    started = true;
    void tick();
    timer = setInterval(() => { void tick(); }, options.intervalMs ?? 30_000);
    timer.unref();
  }

  async function close() {
    if (closing) return;
    closing = true;
    if (timer) clearInterval(timer);
    await checking;
    await operationQueue;
    activePrepThreads.clear();
    db.close();
  }

  let operationQueue: Promise<unknown> = Promise.resolve();
  return {
    fetch: (endpoint, input) => {
      const result = operationQueue.then(() => fetch(endpoint, input));
      operationQueue = result.catch(() => {});
      return result;
    },
    observe,
    tick,
    start,
    close,
    status: () => ({ running: started && !closing, diagnostic }),
  };
}
