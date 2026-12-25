import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';
import { createAutomations, type Automation, type AutomationRun } from '../../packages/host-server/src/features/automations/automations.ts';
import { agentItem, createFakeCodex, fixtureTurn } from '../helpers/fake-codex.ts';
import type { ThreadReadState } from '@agent-yard/protocol';

type AcpMode = 'complete' | 'error' | 'waiting' | 'running';

interface AcpRecord {
  input: Record<string, unknown>;
  mode: AcpMode;
  sessionId: string;
}

function acpFixture() {
  const records = new Map<string, AcpRecord>();
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  let sequence = 0;
  let nextMode: AcpMode = 'complete';
  const service = {
    harnessId: 'antigravity',
    setNextMode(mode: AcpMode) {
      nextMode = mode;
    },
    async createSession(input: Record<string, unknown>) {
      const sessionId = `acp-fixture-${++sequence}`;
      records.set(sessionId, { input, mode: nextMode, sessionId });
      return { sessionId, harnessId: 'antigravity' };
    },
    subscribe(sessionId: string, listener: (payload: unknown) => void) {
      const set = listeners.get(sessionId) ?? new Set<(payload: unknown) => void>();
      set.add(listener);
      listeners.set(sessionId, set);
      return () => set.delete(listener);
    },
    getSession(sessionId: string) {
      const record = records.get(sessionId);
      if (!record) return null;
      return snapshot(record);
    },
    async loadSession(sessionId: string) {
      return this.getSession(sessionId);
    },
    finish(sessionId: string, mode: AcpMode) {
      const record = records.get(sessionId);
      assert.ok(record, `unknown ACP session ${sessionId}`);
      record.mode = mode;
      for (const listener of listeners.get(sessionId) ?? []) {
        listener({ type: 'reload', sessionId });
      }
    },
    records,
  };
  return service;
}

function snapshot(record: AcpRecord) {
  const terminal = record.mode === 'complete' || record.mode === 'error';
  return {
    sessionId: record.sessionId,
    harnessId: 'antigravity',
    harnessLabel: 'Antigravity',
    cwd: String(record.input.cwd ?? '/tmp/acp-fixture'),
    title: String(record.input.title ?? 'ACP fixture'),
    running: record.mode === 'running',
    projectId: typeof record.input.projectId === 'string' ? record.input.projectId : null,
    permissionPolicy: 'ask',
    planMode: false,
    models: [],
    currentModelId: typeof record.input.modelId === 'string' ? record.input.modelId : null,
    modes: [],
    currentModeId: typeof record.input.modeId === 'string' ? record.input.modeId : null,
    configOptions: [],
    commands: [],
    usage: null,
    pendingPermissions: record.mode === 'waiting'
      ? [{
        kind: 'permission_request',
        requestId: 'permission-1',
        title: 'Allow fixture command',
        options: [{ optionId: 'allow', name: 'Allow once', kind: 'allow_once' }],
      }]
      : [],
    events: record.mode === 'error'
      ? [
        { kind: 'user_message', id: 'user-1', text: String(record.input.prompt ?? 'Run the fixture'), timestampMs: 1_000 },
        { kind: 'error', id: 'error-1', message: 'ACP fixture failed', timestampMs: 2_000 },
      ]
      : [
        { kind: 'user_message', id: 'user-1', text: String(record.input.prompt ?? 'Run the fixture'), timestampMs: 1_000 },
        {
          kind: 'agent_message_chunk',
          text: terminal ? 'ACP fixture completed successfully' : 'ACP fixture is running',
          timestampMs: 2_000,
        },
        ...(terminal ? [{ kind: 'turn_complete' as const, stopReason: 'end_turn', timestampMs: 3_000 }] : []),
      ],
    queuedPrompts: [],
    queuePaused: false,
  };
}

async function fixture(t: import('node:test').TestContext) {
  const root = await mkdtemp('/tmp/yard-acp-automation-');
  const dataDir = join(root, 'data');
  await mkdir(dataDir);
  const fakeCodex = await createFakeCodex(root);
  const connection = new CodexConnection(fakeCodex.socketPath, { timeout: 500 });
  await connection.connect();
  const acp = acpFixture();
  const readStates = new Map<string, ThreadReadState>();
  let revision = 0;
  let codexOnline = true;
  let connectionCalls = 0;
  let now = Date.parse('2026-12-25T12:00:00Z');
  let projects: Array<Record<string, unknown>> = [{
    projectId: 'project',
    projectKind: 'local',
    hostId: 'local',
    path: root,
    label: 'Fixture',
    hostDisplayName: null,
    isGitRepository: false,
  }];
  function readState(threadId: string): ThreadReadState {
    const existing = readStates.get(threadId);
    if (existing) return existing;
    const created = { revision: String(++revision), firstUnread: null };
    readStates.set(threadId, created);
    return created;
  }
  fakeCodex.handlers.set('thread/read', params => ({
    ...fakeCodex.defaultResult('thread/read', params) as object,
    readState: readState(String(params.threadId)),
  }));
  fakeCodex.handlers.set('thread/turns/list', params => ({
    data: fakeCodex.threads.get(String(params.threadId))?.turns ?? [],
    nextCursor: null,
  }));
  fakeCodex.handlers.set('turn/start', params => {
    const result = fakeCodex.defaultResult('turn/start', params);
    const thread = fakeCodex.threads.get(String(params.threadId))!;
    thread.turns[0]!.status = 'completed';
    thread.turns[0]!.items.push(agentItem('legacy-answer', 'Legacy Codex result'));
    thread.status = { type: 'idle' };
    return { ...result, turn: thread.turns[0] };
  });

  const options = {
    dataDir,
    projectlessRoot: join(root, 'projectless'),
    now: () => now,
    connectionFor: async () => {
      connectionCalls++;
      if (!codexOnline) throw new Error('Codex daemon offline');
      return connection;
    },
    listProjects: async () => projects,
    configFor: () => ({}),
    setMembership: async () => {},
    changed() {},
    intervalMs: 10,
    acp,
  } as unknown as Parameters<typeof createAutomations>[0];

  let automations = createAutomations(options);
  t.after(async () => {
    await automations.close();
    connection.close();
    await fakeCodex.close();
    await rm(root, { recursive: true, force: true });
  });

  async function create(extra: Record<string, unknown> = {}) {
    return (await automations.fetch('automation-create', {
      params: {
        name: 'Fixture automation',
        prompt: 'Run the fixture',
        kind: 'cron',
        projectId: 'project',
        rrule: 'FREQ=DAILY;BYHOUR=23;BYMINUTE=30;BYSECOND=0',
        timeZone: 'Asia/Shanghai',
        ...extra,
      },
    }) as { item: Automation }).item;
  }
  async function history() {
    return (await automations.fetch('automation-runs', {}) as { items: AutomationRun[] }).items;
  }
  async function settled() {
    for (let index = 0; index < 100; index++) {
      if (!(await history()).some(item => item.status === 'starting')) return;
      await delay(5);
    }
    throw new Error('automation dispatch did not settle');
  }
  function databaseCounts() {
    const db = new DatabaseSync(join(dataDir, 'automations.sqlite'));
    try {
      return {
        automations: Number(db.prepare('SELECT count(*) AS n FROM automations').get()!.n),
        runs: Number(db.prepare('SELECT count(*) AS n FROM automation_runs').get()!.n),
      };
    } finally {
      db.close();
    }
  }
  async function restart() {
    await automations.close();
    automations = createAutomations(options);
  }
  return {
    root,
    dataDir,
    fakeCodex,
    connectionCalls: () => connectionCalls,
    setCodexOnline: (value: boolean) => { codexOnline = value; },
    setProjects: (value: Array<Record<string, unknown>>) => { projects = value; },
    setNow: (value: number) => { now = value; },
    acp,
    create,
    history,
    settled,
    databaseCounts,
    restart,
    get service() { return automations; },
  };
}

test('ACP scheduled tasks use real SQLite state while Codex is offline and preserve completion, failure, waiting, inbox, and restart semantics', async t => {
  const h = await fixture(t);
  h.setCodexOnline(false);

  const task = await h.create({
    harness: 'antigravity',
    model: 'gemini-4-neon-high',
    mode: 'default',
    status: 'PAUSED',
  });
  const beforeConnections = h.connectionCalls();
  const result = await h.service.fetch('automation-run-now', { id: task.id }) as { run: AutomationRun };
  await h.settled();
  assert.equal(h.connectionCalls(), beforeConnections, 'ACP launch never asks the Codex daemon for a connection');
  const launched = (await h.history()).find(item => item.id === result.run.id)!;
  assert.equal(launched.engine, 'acp');
  assert.equal(launched.harness, 'antigravity');
  assert.equal(launched.threadId, 'acp-fixture-1');
  assert.equal(launched.turnId, 'acp-1');
  assert.deepEqual(h.acp.records.get('acp-fixture-1')!.input, {
    cwd: h.root,
    modelId: 'gemini-4-neon-high',
    modeId: 'default',
    prompt: 'Run the fixture',
    title: 'Fixture automation',
    projectId: 'project',
  });

  h.acp.finish('acp-fixture-1', 'complete');
  await h.service.tick();
  let current = (await h.history())[0]!;
  assert.equal(current.status, 'completed', JSON.stringify(current));
  assert.equal(current.summary, 'ACP fixture completed successfully');
  assert.equal(current.error, null);

  await h.service.fetch('inbox-item-set-read-state', { id: current.id, isRead: true });
  await h.service.fetch('automation-run-archive', { id: current.id });
  current = (await h.history())[0]!;
  assert.ok(current.readAt);
  assert.equal(current.archived, true);
  assert.equal(h.fakeCodex.calls('thread/readState/update').length, 0, 'ACP inbox state is local');
  assert.equal(h.fakeCodex.calls('thread/archive').length, 0, 'ACP archive state is local');

  await h.restart();
  current = (await h.history())[0]!;
  assert.equal(current.status, 'completed');
  assert.equal(current.summary, 'ACP fixture completed successfully');
  assert.ok(current.readAt);
  assert.equal(current.archived, true);

  h.acp.setNextMode('error');
  const failedTask = await h.create({ harness: 'antigravity', status: 'PAUSED' });
  const failed = await h.service.fetch('automation-run-now', { id: failedTask.id }) as { run: AutomationRun };
  await h.settled();
  const failedLaunched = (await h.history()).find(item => item.id === failed.run.id)!;
  h.acp.finish(failedLaunched.threadId!, 'error');
  await h.service.tick();
  const failedView = (await h.history()).find(item => item.id === failed.run.id)!;
  assert.equal(failedView.status, 'failed');
  assert.match(failedView.error!, /ACP fixture failed/);

  h.acp.setNextMode('waiting');
  const waitingTask = await h.create({ harness: 'antigravity', status: 'PAUSED' });
  const waiting = await h.service.fetch('automation-run-now', { id: waitingTask.id }) as { run: AutomationRun };
  await h.settled();
  await h.service.tick();
  const waitingView = (await h.history()).find(item => item.id === waiting.run.id)!;
  assert.equal(waitingView.status, 'waiting');
  assert.equal(waitingView.error, null);
});

test('ACP harness validation rejects unknown harnesses and remote projects without dirty SQLite writes', async t => {
  const h = await fixture(t);
  h.setProjects([{
    projectId: 'remote-project',
    projectKind: 'remote',
    hostId: 'ssh-host',
    path: '/remote/project',
    label: 'Remote',
  }]);

  await assert.rejects(
    h.service.fetch('automation-create', {
      params: {
        name: 'Remote ACP',
        prompt: 'must fail',
        kind: 'cron',
        projectId: 'remote-project',
        harness: 'antigravity',
        rrule: 'FREQ=DAILY;BYHOUR=23;BYMINUTE=30;BYSECOND=0',
        timeZone: 'Asia/Shanghai',
      },
    }),
    /ACP 定时任务仅支持本机项目/,
  );
  assert.deepEqual(h.databaseCounts(), { automations: 0, runs: 0 });

  h.setProjects([{
    projectId: 'project',
    projectKind: 'local',
    hostId: 'local',
    path: h.root,
    label: 'Fixture',
  }]);
  await assert.rejects(
    h.service.fetch('automation-create', {
      params: {
        name: 'Unknown ACP',
        prompt: 'must fail',
        kind: 'cron',
        projectId: 'project',
        harness: 'unknown-harness',
        rrule: 'FREQ=DAILY;BYHOUR=23;BYMINUTE=30;BYSECOND=0',
        timeZone: 'Asia/Shanghai',
      },
    }),
    /未知的 ACP 引擎：unknown-harness/,
  );
  assert.deepEqual(h.databaseCounts(), { automations: 0, runs: 0 });
});

test('legacy Codex records without engine or harness fields still execute and decode after restart', async t => {
  const h = await fixture(t);
  const task = await h.create({ status: 'PAUSED' });
  const launched = await h.service.fetch('automation-run-now', { id: task.id }) as { run: AutomationRun };
  await h.settled();
  let run = (await h.history())[0]!;
  assert.equal(run.engine, 'codex');
  assert.equal(run.harness, null);

  const db = new DatabaseSync(join(h.dataDir, 'automations.sqlite'));
  try {
    const row = db.prepare('SELECT data FROM automation_runs WHERE id=?').get(launched.run.id) as { data: string };
    const stored = JSON.parse(row.data) as Record<string, unknown>;
    delete stored.engine;
    delete stored.harness;
    db.prepare('UPDATE automation_runs SET data=? WHERE id=?').run(JSON.stringify(stored), launched.run.id);
  } finally {
    db.close();
  }

  await h.restart();
  run = (await h.history())[0]!;
  assert.equal(run.status, 'completed');
  assert.equal(run.summary, 'Legacy Codex result');
  assert.equal(run.engine, 'codex');
  assert.equal(run.harness, null);
});
