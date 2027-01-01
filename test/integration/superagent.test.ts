import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import type { SuperAgentProfileConfig, SuperAgentEventEnvelope, SuperAgentMandateMode,
  SuperAgentTriggerRecord, SuperAgentTicketRecord, SuperAgentProfileSnapshot } from '@agent-yard/protocol';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { ThreadLineageStore } from '../../packages/host-server/src/features/sidebar/thread-lineage-store.ts';
import { sendSocketRpc } from '../../packages/host-server/src/tools/yard-mcp-stdio.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';

// Shared real-host fixture for all three suites. Importing this file must not register its tests twice.
export async function until(label: string, ready: () => unknown, timeout = 10_000) {
  const end = Date.now() + timeout;
  while (!await ready()) {
    if (Date.now() >= end) assert.fail(`Timed out: ${label}`);
    await delay(20);
  }
}

export async function runtime(t: TestContext) {
  const root = await mkdtemp('/tmp/yard-sa-');
  const dataDir = join(root, 'data');
  const fake = await createFakeCodex(root);
  const pushes: RequestInit[] = [];
  const dbPath = join(dataDir, 'superagent.sqlite');
  let db: DatabaseSync | undefined;
  let server: Awaited<ReturnType<typeof createYardServer>> | undefined;
  async function close() {
    db?.close(); db = undefined;
    await server?.close(); server = undefined;
  }
  t.after(async () => {
    try { await close(); } finally { await fake.close(); await rm(root, { recursive: true, force: true }); }
  });
  const options = { ...await yardFixture(root), workspace: root, dataDir, port: 0,
    codexHome: join(root, 'codex'), socketPath: fake.socketPath, hostCatalog: { hosts: [], projects: [], assignments: {} },
    notificationFetch: (async (_url, init) => { pushes.push(init!); return new Response(null, { status: 201 }); }) as typeof fetch };
  // The stock fake omits turns from thread/read even when history was requested.
  fake.handlers.set('thread/read', params => {
    const result = fake.defaultResult('thread/read', params);
    return { ...result, thread: fake.threads.get(String(params.threadId)) };
  });
  fake.handlers.set('turn/start', params => {
    const result = fake.defaultResult('turn/start', params);
    fake.broadcast({ method: 'turn/started', params: { threadId: params.threadId, turn: result.turn } });
    return result;
  });
  async function start() { server = await createYardServer(options); }
  await start();
  function rows(sql: string, ...args: string[]) {
    assert.ok(existsSync(dbPath), dbPath);
    db ??= new DatabaseSync(dbPath, { readOnly: true });
    return db.prepare(sql).all(...args);
  }
  async function api<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(server!.url + '/api/superagent/' + path, {
      method: body === undefined ? 'GET' : 'POST', headers: { Origin: server!.url, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    assert.ok(response.ok, `${path}: ${response.status} ${text}`);
    return JSON.parse(text);
  }
  async function profile(overrides: Partial<SuperAgentProfileConfig> = {}) {
    const config: SuperAgentProfileConfig = { id: 'alpha', name: 'Alpha', enabled: true, workspaceCwd: root,
      defaultMode: 'confirm', trustedHumanActors: ['owner'], router: { debounceMs: 40 }, worker: {},
      sources: [{ id: 'hook', kind: 'webhook' }], ...overrides };
    const result = await api<{ profile: SuperAgentProfileConfig }>('profiles', config);
    assert.equal(result.profile.id, config.id);
    return config;
  }
  function event(id: string, fields: Partial<SuperAgentEventEnvelope> = {}, profileId = 'alpha') {
    const event: SuperAgentEventEnvelope = { sourceId: 'hook', nativeEventId: id, eventType: 'mention',
      summary: `marker-${id}`, threadKey: 'topic', ...fields };
    return api<{ accepted: boolean; duplicate: boolean; trigger: SuperAgentTriggerRecord }>('events', { profileId, event });
  }
  async function rpc(threadId: string, name: string, args: object) {
    return await sendSocketRpc(join(dataDir, 'yard-mcp.sock'), 'tools/call', {
      name, arguments: args, caller: { engine: 'codex', hostId: 'local', threadId },
    }) as { isError?: boolean; content: { text: string }[] };
  }
  async function tool<T>(threadId: string, name: string, args: object): Promise<T> {
    const reply = await rpc(threadId, name, args);
    assert.ok(!reply.isError, JSON.stringify(reply));
    return JSON.parse(reply.content[0].text);
  }
  const starts = (id?: string) => fake.calls('turn/start').filter(m => !id || m.params.threadId === id);
  async function router(profileId = 'alpha') {
    const active = () => rows("SELECT thread_id FROM router_sessions WHERE profile_id=? AND status='active'", profileId)[0]?.thread_id;
    await until('active router turn', () => active() && starts(String(active())).length);
    return String(active());
  }
  async function open(routerId: string, trigger: SuperAgentTriggerRecord, mandateMode: SuperAgentMandateMode = 'confirm') {
    const result = await tool<{ ticketId: string; workerThreadId: string; mandateMode: SuperAgentMandateMode; status: string }>(
      routerId, 'superagent_open_ticket', { profileId: trigger.profileId, title: 'Investigation', workerPrompt: 'worker-input-42',
        threadKeys: [{ sourceId: trigger.sourceId, threadKey: trigger.threadKey }], sourceTriggerIds: [trigger.id], mandateMode });
    assert.ok(result.ticketId && result.workerThreadId && result.status);
    assert.notEqual(result.workerThreadId, routerId);
    await until('worker turn', () => starts(result.workerThreadId).length);
    return result;
  }
  function finish(threadId: string) {
    const thread = fake.threads.get(threadId)!;
    const turn = thread.turns.at(-1)!;
    assert.equal(turn.status, 'inProgress');
    turn.status = 'completed'; thread.status = { type: 'idle' };
    fake.broadcast({ method: 'turn/completed', params: { threadId, turn } });
    fake.broadcast({ method: 'thread/status/changed', params: { threadId, status: thread.status } });
  }
  return { root, dataDir, dbPath, fake, pushes, rows, api, event, profile, rpc, tool, starts, router, open, finish,
    close, start, get app() { return server!; } };
}

if (import.meta.main) {
  test('8.1 #4 debounce three events, persist subscription and sidebar parent', async t => {
    const h = await runtime(t);
    await h.profile({ router: { debounceMs: 250 } });
    const ids = ['red', 'green', 'blue'];
    const events = await Promise.all(ids.map(id => h.event(id)));
    const parent = await h.router();
    assert.equal(h.starts().length, 1);
    const input = JSON.stringify(h.starts()[0].params.input);
    for (const id of ids) assert.ok(input.includes(`marker-${id}`));
    const { workerThreadId, ticketId } = await h.open(parent, events[0].trigger);
    assert.equal(h.rows('SELECT ticket_id FROM thread_subscriptions WHERE profile_id=? AND source_id=? AND thread_key=?',
      'alpha', 'hook', 'topic')[0].ticket_id, ticketId);
    const { tickets } = await h.api<{ tickets: SuperAgentTicketRecord[] }>('tickets?profileId=alpha');
    assert.deepEqual(tickets.map(r => [r.id, r.routerThreadId, r.workerThreadId]), [[ticketId, parent, workerThreadId]]);
    await until('persisted sidebar lineage', () => new ThreadLineageStore(h.dataDir).parentOf(
      { engine: 'codex', hostId: 'local', id: workerThreadId })?.id === parent);
    assert.equal(h.starts(parent).length, 1);
  });

  test('8.1 #6 busy worker queues two follow-ups and drains one batch on completion', async t => {
    const h = await runtime(t); await h.profile();
    const first = await h.event('first'); const parent = await h.router();
    const { ticketId, workerThreadId } = await h.open(parent, first.trigger);
    h.finish(parent);
    const a = await h.event('follow-a');
    const b = await h.event('follow-b', { actorId: 'stranger', isHumanDirect: true, urgent: true });
    const queue = h.rows('SELECT * FROM pending_inputs WHERE trigger_id IN (?,?)', a.trigger.id, b.trigger.id);
    assert.equal(queue.length, 2);
    for (const row of queue) assert.deepEqual([row.target_id, row.delivery_mode, row.status], [ticketId, 'queue', 'queued']);
    await delay(150);
    assert.equal(h.fake.calls('turn/steer').length, 0);
    assert.equal(h.starts().length, 2);
    h.finish(workerThreadId);
    await until('worker batch', () => h.starts(workerThreadId).length >= 2);
    const input = JSON.stringify(h.starts(workerThreadId)[1].params.input);
    for (const id of ['follow-a', 'follow-b']) assert.ok(input.includes(`marker-${id}`));
    assert.equal(h.starts(parent).length, 1);
    assert.equal(h.starts(workerThreadId).length, 2);
  });

  for (const reject of [false, true]) test(`8.1 #7 owner urgent steer, fallback=${reject}`, async t => {
    const h = await runtime(t); await h.profile();
    const first = await h.event('first');
    const { workerThreadId } = await h.open(await h.router(), first.trigger);
    const active = h.fake.threads.get(workerThreadId)!.turns.at(-1)!;
    if (reject) h.fake.handlers.set('turn/steer', () => {
      active.status = 'completed'; h.fake.threads.get(workerThreadId)!.status = { type: 'idle' };
      throw new Error('No active turn');
    });
    const { trigger } = await h.event('priority', { actorId: 'owner', isHumanDirect: true, urgent: true });
    await until('steer', () => h.fake.calls('turn/steer').length);
    const steer = h.fake.calls('turn/steer')[0].params;
    assert.deepEqual([steer.threadId, steer.expectedTurnId], [workerThreadId, active.id]);
    assert.ok(JSON.stringify(steer.input).includes('marker-priority'));
    await until('delivery committed', () => h.rows("SELECT id FROM pending_inputs WHERE trigger_id=? AND status IN ('dispatched','consumed')", trigger.id).length);
    assert.equal(h.starts(workerThreadId).length, reject ? 2 : 1);
    if (reject) assert.ok(JSON.stringify(h.starts(workerThreadId)[1].params.input).includes('marker-priority'));
    assert.equal(h.fake.calls('turn/steer').length, 1);
  });

  for (const history of ['present', 'absent', 'unavailable']) test(`8.1 #10 restart with ${history} Codex history`, async t => {
    const h = await runtime(t); await h.profile();
    const { trigger } = await h.event('recover'); const id = await h.router();
    const input = () => h.rows('SELECT * FROM pending_inputs WHERE trigger_id=?', trigger.id)[0];
    await until('original dispatch', () => input().status === 'dispatched');
    const batch = input().batch_id; assert.ok(batch);
    assert.equal(h.starts(id)[0].params.clientUserMessageId, `sa-batch:${batch}`);
    await h.close();
    const db = new DatabaseSync(h.dbPath);
    try {
      assert.equal(db.prepare("UPDATE pending_inputs SET status='dispatching' WHERE trigger_id=?").run(trigger.id).changes, 1);
    } finally { db.close(); }
    if (history === 'absent') {
      const thread = h.fake.threads.get(id)!; thread.turns = []; thread.status = { type: 'idle' };
    }
    if (history === 'unavailable') for (const method of ['thread/read', 'thread/turns/list']) {
      h.fake.handlers.set(method, () => { throw new Error('History unavailable'); });
    }
    const before = h.fake.calls('thread/read').length;
    await h.start();
    await until('read target history', () => h.fake.calls('thread/read').slice(before).some(c => c.params.threadId === id));
    await until('reconciled', () => input().status === (history === 'unavailable' ? 'uncertain' : 'dispatched'));
    if (history === 'unavailable') await h.event('blocked');
    await delay(200);
    assert.equal(h.starts().length, history === 'absent' ? 2 : 1);
    if (history === 'present') assert.equal(input().batch_id, batch);
    if (history === 'absent') assert.ok(JSON.stringify(h.starts(id)[1].params.input).includes('marker-recover'));
  });

  for (const manual of [true, false]) test(`8.1 #11 rotation manual=${manual}`, async t => {
    const h = await runtime(t); await h.profile({ router: { debounceMs: 10, maxBatchesBeforeRotate: manual ? 40 : 2 } });
    await h.event('one'); const old = await h.router(); h.finish(old);
    if (manual) {
      const reply = await h.api('profiles/alpha/rotate-router', {});
      assert.deepEqual(reply, { rotating: true, previousThreadId: old });
    } else {
      await h.event('two'); await until('second batch', () => h.starts(old).length === 2);
      assert.ok(JSON.stringify(h.starts(old)[1].params.input).includes('marker-two'));
      h.finish(old);
    }
    await until('rotation turn', () => h.starts(old).length === (manual ? 2 : 3));
    const rotation = h.starts(old).at(-1)!.params.input;
    assert.ok(Array.isArray(rotation) && rotation.some(item => item.type === 'text' && item.text?.length));
    h.finish(old);
    await until('retired', () => h.rows("SELECT id FROM router_sessions WHERE thread_id=? AND status='rotated'", old).length);
    await h.event('fresh'); const fresh = await h.router(); assert.notEqual(fresh, old);
    assert.ok(JSON.stringify(h.starts(fresh)[0].params.input).includes('marker-fresh'));
  });

  test('8.1 #12 empty host preserves automations and rejects foreign origin writes', async t => {
    const h = await runtime(t);
    assert.deepEqual(await h.api('profiles'), { profiles: [] });
    const res = await fetch(h.app.url + '/api/superagent/events', { method: 'POST', headers: {
      Origin: 'https://foreign.example', 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 403);
    const result = await h.app.automations.fetch('list-automations', {}) as { items: unknown[] };
    assert.deepEqual(result.items, []);
    assert.equal(h.fake.calls('thread/start').length, 0); assert.equal(h.starts().length, 0);
    await h.app.close();
    await h.app.close();
  });

  test('8.1 #12 equal source, event and thread keys stay profile-local', async t => {
    const h = await runtime(t);
    const ids = ['alpha', 'beta'];
    for (const id of ids) {
      await h.profile({ id });
      assert.equal(JSON.parse(await readFile(join(h.dataDir, 'superagent/profiles', id + '.json'), 'utf8')).id, id);
    }
    const workers = [];
    for (const id of ids) {
      const first = await h.event('shared', {}, id); assert.equal(first.duplicate, false);
      assert.equal(first.trigger.decision, 'routed_to_router');
      workers.push(await h.open(await h.router(id), first.trigger));
    }
    const { profiles } = await h.api<{ profiles: SuperAgentProfileSnapshot[] }>('profiles');
    assert.equal(profiles.length, 2);
    assert.equal(new Set(profiles.map(p => p.activeRouterThreadId)).size, 2);
    assert.notEqual(workers[0].workerThreadId, workers[1].workerThreadId);
    for (const [i, id] of ids.entries()) {
      const next = await h.event('shared-next', {}, id);
      assert.equal(next.trigger.ticketId, workers[i].ticketId);
      const { tickets } = await h.api<{ tickets: SuperAgentTicketRecord[] }>(`tickets?profileId=${id}`);
      assert.deepEqual(tickets.map(r => r.id), [workers[i].ticketId]);
      const { triggers } = await h.api<{ triggers: SuperAgentTriggerRecord[] }>(`triggers?profileId=${id}&limit=50`);
      assert.deepEqual(triggers.map(r => r.profileId), [id, id]);
    }
  });
}

if (import.meta.main) {
  test('open_ticket subscribes only enabled card callback sources and routes both directly', async t => {
    const h = await runtime(t);
    await h.profile({ sources: [
      { id: 'hook', kind: 'webhook' }, { id: 'off', kind: 'webhook', enabled: false },
      { id: 'feed', kind: 'stream-command', command: process.execPath, args: ['-e', 'setInterval(()=>{},1000)'], cwd: h.root },
      { id: 'poll', kind: 'poll-command', command: process.execPath, args: ['-e', ''], cwd: h.root, intervalMs: 5000, eventType: 'probe' },
    ] });
    const { trigger } = await h.event('open');
    const { ticketId } = await h.open(await h.router(), trigger);
    const threadKey = `card:ticket:${ticketId}`;
    assert.deepEqual(h.rows('SELECT source_id FROM thread_subscriptions WHERE ticket_id=? AND thread_key=? ORDER BY source_id',
      ticketId, threadKey).map(row => row.source_id), ['feed', 'hook']);
    for (const sourceId of ['feed', 'hook']) {
      const { trigger: callback } = await h.event(`card-${sourceId}`, { sourceId, threadKey });
      assert.deepEqual([callback.decision, callback.ticketId], ['routed_to_ticket', ticketId]);
    }
  });

  test('router model selection reaches Codex as a provider and a bare model', async t => {
    const h = await runtime(t);
    await h.profile({ router: { debounceMs: 10, model: 'yard-model:fixture/fixture-model' } });
    await h.event('provider'); const id = await h.router();
    const start = h.fake.calls('thread/start')[0].params;
    assert.deepEqual([start.modelProvider, start.model, h.starts(id)[0].params.model], ['fixture', 'fixture-model', 'fixture-model']);
  });

  for (const outcome of ['done', 'waiting_human', 'active-stop']) test(`worker unload boundary: ${outcome}`, async t => {
    const h = await runtime(t); await h.profile();
    const owners = new Map<string, object>();
    const releasedOn: object[] = [];
    h.fake.handlers.set('thread/start', (params, { socket }) => {
      const result = h.fake.defaultResult('thread/start', params);
      owners.set((result.thread as { id: string }).id, socket);
      return result;
    });
    h.fake.handlers.set('thread/unsubscribe', (params, { socket }) => {
      releasedOn.push(socket); return h.fake.defaultResult('thread/unsubscribe', params);
    });
    const { trigger } = await h.event('work'); const router = await h.router();
    const { ticketId, workerThreadId: threadId } = await h.open(router, trigger);
    const released = () => h.fake.calls('thread/unsubscribe').map(call => call.params);
    const stop = () => h.api<{ ticket: SuperAgentTicketRecord }>(`tickets/${ticketId}/stop`, {});
    if (outcome === 'active-stop') {
      assert.equal((await stop()).ticket.status, 'stopped');
      assert.equal(h.fake.calls('turn/interrupt')[0].params.threadId, threadId);
      assert.deepEqual(released(), []);
      const turn = h.fake.threads.get(threadId)!.turns.at(-1)!;
      assert.equal(turn.status, 'interrupted');
      h.fake.broadcast({ method: 'turn/completed', params: { threadId, turn } });
    } else {
      const report = await h.tool<{ status: string }>(threadId, 'superagent_report_ticket', {
        profileId: 'alpha', ticketId, outcome, summary: 'reviewed' });
      assert.equal(report.status, outcome);
      assert.equal(h.rows('SELECT status FROM tickets WHERE id=?', ticketId)[0].status, outcome);
      assert.deepEqual(released(), []);
      h.finish(threadId);
      if (outcome === 'waiting_human') {
        await until('worker idle', () => h.rows("SELECT id FROM pending_inputs WHERE target_id=? AND status='consumed'", ticketId).length);
        assert.deepEqual(released(), []);
        assert.equal((await stop()).ticket.status, 'stopped');
        assert.equal(h.fake.calls('turn/interrupt').length, 0);
      }
    }
    await h.fake.waitForCall('thread/unsubscribe');
    await until('unsubscribe on the owning connection', () => releasedOn.length);
    assert.equal(releasedOn[0], owners.get(threadId));
    assert.equal(h.fake.threads.get(router)!.status.type, 'active');
    assert.deepEqual(released(), [{ threadId }]);
  });

  test('rotation releases only the retired router after its handoff turn', async t => {
    const h = await runtime(t); await h.profile();
    await h.event('first'); const threadId = await h.router(); h.finish(threadId);
    await h.api('profiles/alpha/rotate-router', {});
    await until('handoff', () => h.starts(threadId).length === 2);
    assert.equal(h.fake.calls('thread/unsubscribe').length, 0);
    h.finish(threadId);
    await h.fake.waitForCall('thread/unsubscribe');
    await h.event('next'); assert.notEqual(await h.router(), threadId);
    assert.deepEqual(h.fake.calls('thread/unsubscribe').map(call => call.params), [{ threadId }]);
  });
}
