import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  createFeishuCalendarTriggers,
  isStatutoryHolidayDate,
  renderCalendarPrepPrompt,
  resolveCalendarEventDecision,
} from '../../packages/host-server/src/features/automations/feishu-calendar-triggers.ts';
import type {
  CalendarPrepTarget,
  CalendarTriggerSettings,
} from '../../packages/host-server/src/features/automations/feishu-calendar-triggers.ts';
import { createFeishu, type FeishuConfiguration, type FeishuEvent } from '../../packages/host-server/src/integrations/feishu/feishu.ts';

const app: FeishuConfiguration = {
  appId: 'calendar_fixture',
  appSecret: 'calendar_secret',
  organization: 'Calendar fixture',
};

const respond = (data: object) => Response.json({ code: 0, data });
const shanghai = (value: string) => Date.parse(value);

function event(overrides: Partial<FeishuEvent> = {}): FeishuEvent {
  return {
    id: 'event-sync',
    title: 'DATGS & RAG 同步会',
    start: shanghai('2026-12-28T10:00:00+08:00'),
    end: shanghai('2026-12-28T11:00:00+08:00'),
    recurringEventId: 'series-sync',
    organizerName: 'Alice',
    meetingUrl: 'https://vc.feishu.cn/join/fixture',
    rsvpStatus: 'accept',
    ...overrides,
  };
}

function settings(overrides: Partial<CalendarTriggerSettings> = {}): CalendarTriggerSettings {
  const prepTarget: CalendarPrepTarget = {
    projectId: 'project',
    harness: 'antigravity',
    model: 'gemini-4-neon-high',
    mode: null,
    prepAtEveningBefore: true,
    prepLeadMinutes: 120,
    promptTemplate: 'Prepare {{title}} at {{start}}-{{end}} ({{eventId}}).',
  };
  return {
    enabled: true,
    timeZone: 'Asia/Shanghai',
    eveningPreviewEnabled: true,
    eveningPreviewTime: '21:00',
    reminderLeadMinutes: 20,
    skipStatutoryHolidaysForRecurring: true,
    holidayDates: [],
    defaultDecision: 'remind_only',
    prepTarget,
    seriesRules: [],
    eventOverrides: {},
    ...overrides,
  };
}

test('statutory-holiday detection and calendar decision priority are deterministic', async t => {
  assert.equal(isStatutoryHolidayDate('2027-01-01'), true);
  assert.equal(isStatutoryHolidayDate('2027-01-04'), false);
  assert.equal(isStatutoryHolidayDate('2027-01-04', ['2027-01-04']), true);

  const normal = event({ start: shanghai('2027-01-04T10:00:00+08:00'), end: shanghai('2027-01-04T11:00:00+08:00') });
  const normalKey = `${normal.id}:${normal.start}`;

  await t.test('override wins over every lower layer, including a holiday', () => {
    const holiday = event({
      start: shanghai('2027-01-01T10:00:00+08:00'),
      end: shanghai('2027-01-01T11:00:00+08:00'),
    });
    const holidayKey = `${holiday.id}:${holiday.start}`;
    assert.deepEqual(
      resolveCalendarEventDecision(holiday, settings({
        eventOverrides: {
          [holidayKey]: {
            eventKey: holidayKey,
            eventId: holiday.id,
            start: holiday.start,
            title: holiday.title,
            decision: 'remind_only',
            updatedAt: 1,
          },
        },
      })),
      {
        decision: 'remind_only',
        source: 'override',
        eventKey: holidayKey,
        dateKey: '2027-01-01',
      },
    );
  });

  await t.test('all-day events are skipped before RSVP and series rules', () => {
    const result = resolveCalendarEventDecision(
      event({ start: '2027-01-04', end: '2027-01-05', rsvpStatus: 'accept' }),
      settings({
        seriesRules: [{
          id: 'sync',
          matchType: 'title_contains',
          pattern: '同步会',
          label: 'sync',
          decision: 'prep_and_remind',
        }],
      }),
    );
    assert.equal(result.decision, 'skip');
    assert.equal(result.source, 'all_day');
    assert.equal(result.eventKey, 'event-sync:2027-01-04');
    assert.equal(result.dateKey, '2027-01-04');
  });

  await t.test('declined events are skipped before recurring-holiday and rules', () => {
    const result = resolveCalendarEventDecision(
      normal,
      settings({
        seriesRules: [{
          id: 'sync',
          matchType: 'title_contains',
          pattern: '同步会',
          label: 'sync',
          decision: 'prep_and_remind',
        }],
        eventOverrides: {},
      }),
    );
    const declined = resolveCalendarEventDecision({ ...normal, rsvpStatus: 'decline' }, settings({
      seriesRules: [{
        id: 'sync',
        matchType: 'title_contains',
        pattern: '同步会',
        label: 'sync',
        decision: 'prep_and_remind',
      }],
    }));
    assert.equal(result.source, 'series_rule');
    assert.equal(declined.decision, 'skip');
    assert.equal(declined.source, 'declined');
  });

  await t.test('recurring events on statutory holidays are skipped', () => {
    const holiday = event({
      start: shanghai('2027-01-01T10:00:00+08:00'),
      end: shanghai('2027-01-01T11:00:00+08:00'),
    });
    const result = resolveCalendarEventDecision(holiday, settings({
      seriesRules: [{
        id: 'sync',
        matchType: 'title_contains',
        pattern: '同步会',
        label: 'sync',
        decision: 'prep_and_remind',
      }],
    }));
    assert.deepEqual(result, {
      decision: 'skip',
      source: 'holiday_recurring',
      eventKey: `${holiday.id}:${holiday.start}`,
      dateKey: '2027-01-01',
    });
  });

  await t.test('series rules match recurring ID first and title case-insensitively', () => {
    const recurring = resolveCalendarEventDecision(normal, settings({
      seriesRules: [{
        id: 'by-series',
        matchType: 'recurring_id',
        pattern: 'series-sync',
        label: 'series',
        decision: 'prep_and_remind',
      }, {
        id: 'by-title',
        matchType: 'title_contains',
        pattern: 'rag',
        label: 'title',
        decision: 'skip',
      }],
    }));
    assert.equal(recurring.decision, 'prep_and_remind');
    assert.equal(recurring.source, 'series_rule');
    assert.equal(recurring.ruleId, 'by-series');

    const titleOnly = resolveCalendarEventDecision({ ...normal, recurringEventId: undefined }, settings({
      seriesRules: [{
        id: 'by-title',
        matchType: 'title_contains',
        pattern: 'rag',
        label: 'title',
        decision: 'skip',
      }],
    }));
    assert.equal(titleOnly.decision, 'skip');
    assert.equal(titleOnly.source, 'series_rule');
    assert.equal(titleOnly.ruleId, 'by-title');
  });

  await t.test('default decision is the final fallback', () => {
    const result = resolveCalendarEventDecision(
      { ...normal, recurringEventId: undefined, title: '开放麦' },
      settings({ defaultDecision: 'skip' }),
    );
    assert.deepEqual(result, {
      decision: 'skip',
      source: 'default',
      eventKey: normalKey,
      dateKey: '2027-01-04',
    });
  });
});

test('calendar preparation prompt replaces every supported placeholder safely', () => {
  const rendered = renderCalendarPrepPrompt(
    '{{title}}|{{start}}|{{end}}|{{timeRange}}|{{organizer}}|{{meetingUrl}}|{{eventId}}',
    event(),
    'Asia/Shanghai',
  );
  assert.match(rendered, /DATGS & RAG 同步会/);
  assert.match(rendered, /Alice/);
  assert.match(rendered, /https:\/\/vc\.feishu\.cn\/join\/fixture/);
  assert.match(rendered, /event-sync/);
  assert.doesNotMatch(rendered, /\{\{(?:title|start|end|timeRange|organizer|meetingUrl|eventId)\}\}/);
  assert.ok(rendered.split('|').every(part => part.length > 0));
});

test('createFeishu extracts event metadata and caches tenant access tokens for UUID-keyed bot sends', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-calendar-feishu-'));
  const now = shanghai('2026-12-25T12:00:00+08:00');
  const connectionPath = join(dataDir, 'feishu-connection.json');
  await writeFile(connectionPath, JSON.stringify({
    appId: app.appId,
    account: { name: 'Fixture', openId: 'ou_calendar_fixture' },
    token: { access: 'fixture-access', expiresAt: now + 3_600_000 },
  }), { mode: 0o600 });

  let tenantCalls = 0;
  const messageCalls: Array<{ headers: Headers; body: Record<string, unknown> }> = [];
  const provider: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/primary')) {
      assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer fixture-access');
      return respond({ calendars: [{ calendar: { calendar_id: 'fixture-calendar' } }] });
    }
    if (url.pathname.endsWith('/instance_view')) {
      assert.equal(url.searchParams.get('start_time'), String(Math.floor(now / 1000)));
      assert.equal(url.searchParams.get('end_time'), String(Math.floor(now / 1000) + 86_400));
      return respond({
        items: [{
          event_id: 'metadata-event',
          summary: 'Metadata event',
          start_time: { timestamp: String(Math.floor(now / 1000) + 3_600) },
          end_time: { timestamp: String(Math.floor(now / 1000) + 7_200) },
          recurring_event_id: 'recurring-42',
          event_organizer: { display_name: '  Organizer  ' },
          vchat: { meeting_url: 'https://vc.feishu.cn/join/metadata' },
          self_rsvp_status: 'tentative',
          app_link: 'https://applink.feishu.cn/client/calendar/event',
        }, {
          event_id: 'untrusted-meeting',
          summary: 'Untrusted',
          start_time: { timestamp: String(Math.floor(now / 1000) + 8_600) },
          end_time: { timestamp: String(Math.floor(now / 1000) + 9_200) },
          event_organizer: { display_name: 'x' },
          vchat: { meeting_url: 'https://evil.example/steal' },
          self_rsvp_status: 'not-a-status',
        }],
      });
    }
    if (url.pathname.endsWith('/tenant_access_token/internal')) {
      tenantCalls++;
      assert.deepEqual(JSON.parse(String(init?.body)), { app_id: app.appId, app_secret: app.appSecret });
      return Response.json({
        code: 0,
        tenant_access_token: 'tenant-fixture',
        expire: 7200,
        data: { tenant_access_token: 'tenant-fixture', expire: 7200 },
      });
    }
    if (url.pathname.endsWith('/im/v1/messages')) {
      messageCalls.push({ headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
      return Response.json({
        code: 0,
        message_id: 'message-' + messageCalls.length,
        data: { message_id: 'message-' + messageCalls.length },
      });
    }
    assert.fail(`unexpected Feishu request: ${url}`);
  };

  const feishu = await createFeishu({ dataDir, configuration: app, fetch: provider, now: () => now });
  t.after(async () => {
    await feishu.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  const events = await feishu.listEvents(Math.floor(now / 1000), Math.floor(now / 1000) + 86_400, true);
  assert.equal(events.length, 2);
  assert.deepEqual(events[0], {
    id: 'metadata-event',
    title: 'Metadata event',
    start: now + 3_600_000,
    end: now + 7_200_000,
    url: 'https://applink.feishu.cn/client/calendar/event',
    recurringEventId: 'recurring-42',
    organizerName: 'Organizer',
    meetingUrl: 'https://vc.feishu.cn/join/metadata',
    rsvpStatus: 'tentative',
  });
  assert.equal(events[1]!.meetingUrl, undefined);
  assert.equal(events[1]!.rsvpStatus, undefined);

  const longUuid = 'u'.repeat(80);
  assert.deepEqual(await feishu.sendBotMessage('first', longUuid), { messageId: 'message-1' });
  assert.deepEqual(await feishu.sendBotMessage('second', longUuid), { messageId: 'message-2' });
  assert.equal(tenantCalls, 1);
  assert.equal(messageCalls.length, 2);
  assert.equal(messageCalls[0]!.headers.get('Authorization'), 'Bearer tenant-fixture');
  assert.equal(messageCalls[0]!.body.receive_id, 'ou_calendar_fixture');
  assert.equal(messageCalls[0]!.body.msg_type, 'text');
  assert.equal(messageCalls[0]!.body.uuid, 'u'.repeat(50));
  assert.deepEqual(JSON.parse(String(messageCalls[0]!.body.content)), { text: 'first' });
  assert.deepEqual(JSON.parse(String(messageCalls[1]!.body.content)), { text: 'second' });
});

test('calendar triggers persist evening/pre-reminder/prep dispatches and remain idempotent across restart', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-calendar-trigger-'));
  let now = shanghai('2026-12-27T21:00:00+08:00');
  const events: FeishuEvent[] = [event()];
  const messages: Array<{ text: string; uuid: string }> = [];
  const sessions: Array<{ sessionId: string; input: Record<string, unknown> }> = [];
  let sequence = 0;
  const fakeAcpService = {
    harnessId: 'antigravity',
    async createSession(input: Record<string, unknown>) {
      const sessionId = `calendar-session-${++sequence}`;
      sessions.push({ sessionId, input });
      return { sessionId, harnessId: 'antigravity' };
    },
    subscribe() {
      return () => {};
    },
    getSession() {
      return null;
    },
    async loadSession() {
      return null;
    },
  };
  const fakeRegistry = {
    get(id?: string) {
      return id === 'antigravity' ? fakeAcpService : undefined;
    },
    listHarnesses() {
      return [{ id: 'antigravity' }];
    },
  };
  const fakeFeishu = {
    async listEvents() {
      return events;
    },
    async sendBotMessage(text: string, uuid: string) {
      messages.push({ text, uuid });
      return { messageId: `calendar-message-${messages.length}` };
    },
  };
  const createPrepSession = async (input: Record<string, unknown>) => {
    const sessionId = `calendar-session-${++sequence}`;
    sessions.push({ sessionId, input });
    return { sessionId, harnessId: 'antigravity' };
  };
  fakeAcpService.createSession = createPrepSession;
  const fakeAutomations = {
    createSession: createPrepSession,
    calls: [] as Array<{ endpoint: string; input: Record<string, unknown> }>,
    async fetch(endpoint: string, input: Record<string, unknown>) {
      this.calls.push({ endpoint, input });
      if (endpoint === 'automation-create') {
        return { item: { id: 'calendar-prep-automation' } };
      }
      if (endpoint === 'automation-run-now') {
        const params = (input.params ?? input) as Record<string, unknown>;
        const created = await createPrepSession({
          cwd: '/tmp/calendar-project',
          modelId: params.model ?? 'gemini-4-neon-high',
          modeId: params.mode ?? undefined,
          prompt: params.prompt ?? 'calendar preparation',
          title: params.name ?? 'calendar preparation',
          projectId: params.projectId ?? 'project',
        });
        return {
          run: {
            threadId: created.sessionId,
            engine: 'acp',
            harness: 'antigravity',
            route: `/acp/${created.sessionId}`,
          },
        };
      }
      if (endpoint === 'calendar-trigger-prepare-now') return { endpoint, input };
      return { endpoint, input };
    },
  };
  const options = {
    dataDir,
    feishu: fakeFeishu,
    acp: fakeRegistry,
    acpRegistry: fakeRegistry,
    acpService: fakeAcpService,
    automations: fakeAutomations,
    createSession: createPrepSession,
    listProjects: async () => [{ projectId: 'project', projectKind: 'local', hostId: 'local', path: '/tmp/calendar-project' }],
    now: () => now,
    changed() {},
  } as unknown as Parameters<typeof createFeishuCalendarTriggers>[0];
  let service = createFeishuCalendarTriggers(options);
  t.after(async () => {
    await service.close();
    await rm(dataDir, { recursive: true, force: true });
  });

  await service.fetch('calendar-triggers-save', {
    params: {
      ...settings(),
      prepTarget: {
        ...settings().prepTarget,
        promptTemplate: 'Prepare {{title}} for {{organizer}} at {{meetingUrl}}.',
      },
    },
  });
  await service.fetch('calendar-trigger-upsert-rule', {
    params: {
      matchType: 'title_contains',
      pattern: '同步会',
      label: 'sync',
      decision: 'prep_and_remind',
    },
  });

  await service.tick();
  assert.equal(messages.length, 1, 'the evening preview is delivered once');
  const diagnostic = await service.fetch('calendar-triggers-get', { params: {} });
  assert.equal(sessions.length, 1, JSON.stringify({ sessions, automationCalls: fakeAutomations.calls, diagnostic }));
  assert.match(messages[0]!.text, /DATGS & RAG 同步会/);
  assert.equal(messages[0]!.uuid, 'evening_digest:2026-12-28');
  assert.equal(sessions[0]!.input.modelId, 'gemini-4-neon-high');
  assert.equal(sessions[0]!.input.projectId, 'project');
  assert.equal(sessions[0]!.input.title, '🖊️ 12-28 DATGS & RAG 同步会 准备');

  await service.tick();
  assert.equal(messages.length, 1);
  assert.equal(sessions.length, 1);

  const dispatches = async () => await service.fetch('calendar-triggers-get', {
    params: { eventKeys: [`${events[0]!.id}:${events[0]!.start}`] },
  }) as { dispatches: Record<string, Array<{ kind: string; messageId?: string | null; threadId?: string | null }>> };
  const firstDispatch = await dispatches();
  const firstKinds = Object.values(firstDispatch.dispatches).flat().map(item => item.kind);
  assert.ok(firstKinds.includes('prep_session'));

  const db = new DatabaseSync(join(dataDir, 'feishu-calendar-triggers.sqlite'));
  try {
    assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='calendar_trigger_dispatches'").get());
  } finally {
    db.close();
  }

  await service.close();
  service = createFeishuCalendarTriggers(options);
  await service.tick();
  assert.equal(messages.length, 1, 'restart does not replay the evening digest');
  assert.equal(sessions.length, 1, 'restart does not create a duplicate preparation session');

  now = shanghai('2026-12-28T09:40:00+08:00');
  await service.tick();
  assert.equal(messages.length, 2, 'the 20 minute reminder is sent at the lead window');
  assert.equal(sessions.length, 1);
  assert.equal(messages[1]!.uuid, `pre_reminder:${events[0]!.id}:${events[0]!.start}`);
  await service.tick();
  assert.equal(messages.length, 2);

  const temporary = event({
    id: 'temporary-event',
    title: '临时同步会',
    start: shanghai('2026-12-28T11:00:00+08:00'),
    end: shanghai('2026-12-28T12:00:00+08:00'),
  });
  events.push(temporary);
  now = shanghai('2026-12-28T10:00:00+08:00');
  await service.tick();
  assert.equal(sessions.length, 2, 'a same-day prep_and_remind event starts immediately');

  const reused = await service.fetch('calendar-trigger-prepare-now', {
    params: { event: temporary },
  }) as { threadId: string; reused: boolean };
  assert.equal(reused.reused, true);
  assert.equal(reused.threadId, 'calendar-session-2');
  const forced = await service.fetch('calendar-trigger-prepare-now', {
    params: { event: temporary, forceNew: true },
  }) as { threadId: string; reused: boolean };
  assert.equal(forced.reused, false);
  assert.equal(forced.threadId, 'calendar-session-3');
  assert.equal(sessions.length, 3);
});
