import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AppServerThread, AppServerTurn, SuperAgentProfileConfig as Profile } from '@agent-yard/protocol';
import type { NativeProject } from '../../tools/codex-app-tools.ts';
import type { CodexConnection } from '../../codex/codex.ts';
import type { ThreadLineageStore } from '../sidebar/thread-lineage-store.ts';
import { readAutomationThread } from '../automations/automation-projection.ts';
import { Store, id } from './store.ts';
import type { Publish } from './outbox.ts';
export interface Host {
  connectionFor(host: string): Promise<CodexConnection>;
  configFor(host: string, cwd: string): Promise<Record<string, unknown>>;
  listProjects(): Promise<NativeProject[]>;
  projectIdForStart(project: NativeProject, host: string): Promise<string | null>;
  setMembership(
    thread: string,
    host: string,
    project: NativeProject | null,
    cwd: string,
    started: AppServerThread,
  ): Promise<void>;
  lineageStore: ThreadLineageStore;
  broadcast(message: unknown): void;
  publish: Publish;
  deferUnload?(hostId: string, threadId: string, unload: () => Promise<unknown>): boolean;
  request?: (
    hostId: string,
    connection: CodexConnection,
    method: string,
    input: Record<string, unknown> | null | undefined,
    options?: { mutating?: boolean },
  ) => Promise<unknown>;
  rotateTimeoutMs?: number;
}
interface Session {
  id: string;
  threadId: string;
  hostId: string;
  status: string;
  batchCount: number;
  profileId: string;
}
interface Input {
  id: string;
  content: string;
  deliveryMode: string;
  createdAt: number;
  batchId: string | null;
  targetId: string;
  profileId: string;
  status: string;
}
const key = (host: string, thread: string) => JSON.stringify([host, thread]);
export function createDispatcher(
  store: Store,
  host: Host,
  profiles: Map<string, Profile>,
  changed: (profile: string) => void,
) {
  const active = new Map<string, string>(),
    locks = new Map<string, Promise<void>>(),
    rotations = new Map<string, NodeJS.Timeout>(),
    loaded = new Set<string>(),
    busyWorkers = new Set<string>();
  const retries = new Map<string, number>();
  const probes = new Map<string, Promise<void>>();
  const completed = new Map<string, string>();
  const callerTokens = new Map<string, { hostId: string; threadId?: string }>();
  const starting = new Set<string>();
  const pendingUnload = new Set<string>();

  function rpc<T>(hostId: string, connection: CodexConnection, method: string, params: Record<string, unknown>,
    options: { mutating?: boolean }): Promise<T> {
    return host.request
      ? host.request(hostId, connection, method, params, options) as Promise<T>
      : connection.request<T>(method, params, options);
  }

  async function unload(hostId: string, threadId: string) {
    const k = key(hostId, threadId);
    // A rotation timeout or manual stop can race the turn/start response.
    if (active.has(k) || starting.has(k)) {
      pendingUnload.add(k);
      return;
    }
    pendingUnload.delete(k);
    loaded.delete(k);
    completed.delete(k);
    for (const [token, entry] of callerTokens) {
      if (entry.hostId === hostId && entry.threadId === threadId) callerTokens.delete(token);
    }
    try {
      const connection = await host.connectionFor(hostId);
      const release = () => rpc(hostId, connection, 'thread/unsubscribe', { threadId }, { mutating: true });
      if (!host.deferUnload?.(hostId, threadId, release)) await release();
    } catch (error) {
      console.warn('superagent unsubscribe', threadId, String(error));
    }
  }

  async function startTurn(hostId: string, connection: CodexConnection, params: Record<string, unknown> & { threadId: string }) {
    const k = key(hostId, params.threadId);
    starting.add(k);
    try {
      const { turn } = await rpc<{ turn: AppServerTurn }>(hostId, connection, 'turn/start', params, { mutating: true });
      if (turn.status === 'inProgress' && completed.get(k) !== turn.id) active.set(k, turn.id);
      return turn;
    } finally {
      starting.delete(k);
      if (pendingUnload.has(k) && !active.has(k)) void unload(hostId, params.threadId);
    }
  }

  function withCallerToken(settings: Record<string, unknown>, token: string): Record<string, unknown> {
    const yard = settings['mcp_servers.yard'];
    if (!yard || typeof yard !== 'object' || Array.isArray(yard)) return settings;
    const yardObj = yard as Record<string, unknown>;
    if (yardObj.env && typeof yardObj.env === 'object' && !Array.isArray(yardObj.env)) {
      return {
        ...settings,
        'mcp_servers.yard': {
          ...yardObj,
          env: { ...(yardObj.env as Record<string, unknown>), YARD_SUPERAGENT_TOKEN: token },
        },
      };
    }
    return settings;
  }
  function resolveCallerToken(token: string) {
    const entry = callerTokens.get(token);
    return entry?.threadId ? { engine: 'codex' as const, hostId: entry.hostId, threadId: entry.threadId } : undefined;
  }
  let nextProbe = 0;
  let closed = false;
  const session = (profile: string) =>
    store.one<Session>("SELECT * FROM router_sessions WHERE profile_id=? AND status!='rotated'", profile);
  function destination(p: Profile, target: string) {
    const t = target === 'router' ? null : store.ticket(target),
      r = t ? null : session(p.id);
    return {
      t,
      r,
      hostId: t?.hostId ?? r?.hostId ?? p.hostId ?? 'local',
      threadId: t ? t.workerThreadId : r?.threadId,
    };
  }
  function batch(profileId: string, batchId: string, status: string) {
    store.run(
      "UPDATE pending_inputs SET status=?,updated_at=? WHERE profile_id=? AND batch_id=? AND status IN ('dispatching','dispatched')",
      status,
      Date.now(),
      profileId,
      batchId,
    );
  }
  function uncertain(p: Profile, target: string, b: string, e: unknown) {
    batch(p.id, b, 'uncertain');
    if (target !== 'router')
      store.run(
        "UPDATE tickets SET status='uncertain',last_error=? WHERE id=? AND mandate_revoked=0",
        String(e),
        target,
      );
    void host
      .publish({
        id: 'sa-uncertain:' + b,
        kind: 'failed',
        title: p.name,
        body: 'Dispatch uncertain: ' + String(e),
        url: '/',
      })
      .catch(console.warn);
    changed(p.id);
  }
  async function reconcile(p: Profile, target: string, b: string, dispatched = false) {
    const { threadId, hostId } = destination(p, target);
    try {
      if (!threadId) throw Error('No target thread');
      const connection = await host.connectionFor(hostId);
      const clientId = 'sa-batch:' + b;
      const { thread, turns, turn } = await readAutomationThread(connection, { threadId, id: clientId, turnId: null });
      const found = turn ?? thread.turns?.find((t) => t.items.some((i) => i.clientId === clientId));
      const running = [...turns, ...(thread.turns ?? [])].reverse().find((t) => t.status === 'inProgress');
      if (running) active.set(key(hostId, threadId), running.id);
      else if (thread.status.type === 'active') throw Error('Thread active without a verifiable current turn');
      if (found || dispatched) {
        store.tx(() => {
          batch(p.id, b, 'dispatched');
          if (!dispatched && target === 'router') {
            // Reconciliation is idempotent even if the receipt was already counted.
            const seen = new Set(
              [...turns, ...(thread.turns ?? [])]
                .flatMap((t) => t.items.map((i) => i.clientId))
                .filter((id) => typeof id === 'string' && id.startsWith('sa-batch:')),
            );
            store.run(
              'UPDATE router_sessions SET batch_count=MAX(batch_count,?) WHERE profile_id=? AND thread_id=?',
              seen.size,
              p.id,
              threadId,
            );
          }
        });
      } else if (!running && ['idle', 'notLoaded'].includes(thread.status.type)) batch(p.id, b, 'queued');
      else throw Error('Cannot verify idle thread');
    } catch (e) {
      uncertain(p, target, b, e);
    }
  }
  async function recoverInFlight() {
    store.run("UPDATE outbox SET status='queued' WHERE status='sending'");
    store.run("UPDATE router_sessions SET status='rotated',rotated_at=? WHERE status='rotating'", Date.now());
    for (const row of store.all<Input>(
      "SELECT * FROM pending_inputs WHERE status IN ('dispatching','dispatched') AND batch_id IS NOT NULL GROUP BY profile_id,target_id,batch_id",
    )) {
      const p = profiles.get(row.profileId);
      if (p?.enabled) await reconcile(p, row.targetId, row.batchId!, row.status === 'dispatched');
    }
  }
  function finishRotation(r: Session) {
    clearTimeout(rotations.get(r.id));
    rotations.delete(r.id);
    settling.delete(r.id);
    store.run("UPDATE router_sessions SET status='rotated',rotated_at=? WHERE id=?", Date.now(), r.id);
    void unload(r.hostId, r.threadId);
    changed(r.profileId);
  }
  function rotate(p: Profile) {
    const r = session(p.id);
    if (!r) return { rotating: false, previousThreadId: null };
    if (r.status === 'active') {
      store.run("UPDATE router_sessions SET status='rotating' WHERE id=?", r.id);
      const timer = setTimeout(() => finishRotation(r), host.rotateTimeoutMs ?? 120000);
      timer.unref();
      rotations.set(r.id, timer);
      changed(p.id);
      void dispatch(p, 'router');
    }
    return { rotating: true, previousThreadId: r.threadId };
  }
  const settling = new Set<string>();
  async function settle(p: Profile, r: Session) {
    if (settling.has(r.id)) return;
    settling.add(r.id);
    try {
      const c = await host.connectionFor(r.hostId);
      if (!rotations.has(r.id) || closed) return;
      const turn = await startTurn(r.hostId, c, {
        threadId: r.threadId,
        clientUserMessageId: 'sa-rotate:' + r.id,
        input: [{
          type: 'text',
          text: `Router rotation: 沉淀当前状态、未完成事项与交接信息到 ${p.router.stateFilePath ?? '工作区账本'}。`,
          text_elements: [],
        }],
      });
      if (rotations.has(r.id) && turn.status !== 'inProgress') finishRotation(r);
    } catch (e) {
      console.warn('superagent rotation', e);
      finishRotation(r);
    }
  }
  function complete(hostId: string, threadId: string, turnId?: string) {
    const k = key(hostId, threadId);
    if (turnId && active.has(k) && active.get(k) !== turnId) return;
    const lastTurn = turnId ?? active.get(k);
    if (lastTurn && completed.get(k) === lastTurn) return;
    active.delete(k);
    if (pendingUnload.has(k)) {
      if (lastTurn) completed.set(k, lastTurn);
      void unload(hostId, threadId);
      return;
    }
    const r = store.one<Session>(
      "SELECT * FROM router_sessions WHERE host_id=? AND thread_id=? AND status!='rotated'",
      hostId,
      threadId,
    );
    const worker = store.one<{ id: string; profileId: string; status: string }>(
      'SELECT id,profile_id,status FROM tickets WHERE host_id=? AND worker_thread_id=?',
      hostId,
      threadId,
    );
    const profile = r?.profileId ?? worker?.profileId;
    if (!profile) return;
    const terminal = worker?.status === 'done' || worker?.status === 'stopped';
    if (lastTurn) completed.set(k, lastTurn);
    store.run(
      "UPDATE pending_inputs SET status='consumed',updated_at=? WHERE profile_id=? AND target_id=? AND status='dispatched'",
      Date.now(),
      profile,
      worker?.id ?? 'router',
    );
    if (terminal) void unload(hostId, threadId);
    if (r && settling.delete(r.id)) finishRotation(r);
    changed(profile);
    const p = profiles.get(profile);
    if (p?.enabled) pump(p);
  }
  function observe(hostId: string, message: { method?: string; params?: unknown }) {
    if (closed || !profiles.size) return;
    const a = message.params as { threadId: string; turn?: AppServerTurn; status?: { type: string } };
    if (!a?.threadId) return;
    const k = key(hostId, a.threadId);
    if (message.method === 'turn/started' && a.turn && loaded.has(k)) active.set(k, a.turn.id);
    if (
      (message.method === 'turn/completed' && (active.has(k) || loaded.has(k))) ||
      (message.method === 'thread/status/changed' && a.status?.type === 'idle' && active.has(k))
    )
      complete(hostId, a.threadId, a.turn?.id);
  }
  async function run(p: Profile, target: string) {
    if (closed || profiles.get(p.id) !== p) return;
    const { t, r, hostId, threadId: existingThread } = destination(p, target);
    let threadId = existingThread;
    if (
      store.one(
        "SELECT 1 FROM pending_inputs WHERE profile_id=? AND target_id=? AND status IN ('uncertain','dispatching')",
        p.id,
        target,
      )
    )
      return;
    if (t && (t.mandateRevoked || ['done', 'uncertain'].includes(t.status))) return;
    const running = threadId && active.get(key(hostId, threadId));
    if (r?.status === 'rotating') {
      if (!running) await settle(p, r);
      return;
    }
    if (r && !running && r.batchCount >= (p.router.maxBatchesBeforeRotate ?? 40)) {
      rotate(p);
      return;
    }
    let rows = store.all<Input>(
      `SELECT * FROM pending_inputs WHERE profile_id=? AND target_id=? AND status='queued' ${running ? "AND delivery_mode='steer'" : ''} ORDER BY batch_id IS NULL,created_at,rowid LIMIT ?`,
      p.id,
      target,
      p.router.maxBatchSize ?? 16,
    );
    if (!rows.length) return;
    const first = rows[0];
    rows = rows.filter((x) => x.batchId === first.batchId);
    const urgent = rows.some((x) => x.deliveryMode === 'steer');
    if (!t && !urgent && !first.batchId && Date.now() - first.createdAt < (p.router.debounceMs ?? 5000)) return;
    if (t && !running) {
      const count = store
        .all<{ id: string; hostId: string; workerThreadId: string }>(
          "SELECT id,host_id,worker_thread_id FROM tickets WHERE profile_id=? AND status NOT IN ('done','stopped')",
          p.id,
        )
        .filter((w) => busyWorkers.has(w.id) || active.has(key(w.hostId, w.workerThreadId))).length;
      if (count >= (p.worker.maxConcurrent ?? 3) + Number(urgent)) return;
      busyWorkers.add(t.id);
    }
    const cwd = t?.cwd ?? p.workspaceCwd;
    const config = t ? p.worker : p.router;
    // Only the initial Worker card carries per-ticket model overrides.
    const initial = t
      ? store.one<{ model: string | null; reasoningEffort: string | null }>(
          `SELECT json_extract(content,'$.model') model,json_extract(content,'$.reasoningEffort') reasoning_effort
       FROM pending_inputs WHERE profile_id=? AND target_kind='ticket' AND target_id=? AND json_valid(content) ORDER BY rowid LIMIT 1`,
          p.id,
          target,
        )
      : undefined;
    const model = initial?.model ?? config.model,
      effort = initial?.reasoningEffort ?? config.reasoningEffort;
    const valid = () =>
      !closed &&
      profiles.get(p.id) === p &&
      (!t || (!store.ticket(target).mandateRevoked && store.ticket(target).status !== 'done'));
    const c = await host.connectionFor(hostId);
    if (!threadId) {
      const project = p.projectId
        ? ((await host.listProjects()).find((x) => x.projectId === p.projectId && x.hostId === hostId) ?? null)
        : null;
      const projectId = project ? await host.projectIdForStart(project, hostId) : null;
      const settings = await host.configFor(hostId, cwd);
      if (!valid()) return;
      const callerToken = id();
      callerTokens.set(callerToken, { hostId });
      const { thread } = await rpc<{ thread: AppServerThread }>(
        hostId, c, 'thread/start',
        {
          cwd,
          historyMode: 'paginated',
          projectId: projectId ?? undefined,
          model: model ?? undefined,
          config: { ...withCallerToken(settings, callerToken), ...(effort ? { model_reasoning_effort: effort } : {}) },
        },
        { mutating: true },
      );
      threadId = thread.id;
      callerTokens.set(callerToken, { hostId, threadId });
      if (!valid()) return;
      if (t) {
        store.run('UPDATE tickets SET worker_thread_id=?,updated_at=? WHERE id=?', threadId, Date.now(), target);
        if (t.routerThreadId) {
          host.lineageStore.link(
            { engine: 'codex', hostId, id: threadId },
            { engine: 'codex', hostId: p.hostId ?? 'local', id: t.routerThreadId },
          );
          await host.lineageStore.flush();
          host.broadcast({ type: 'yard-sidebar-updated' });
        }
      } else
        store.run(
          "INSERT INTO router_sessions VALUES(?,?,?,?,'active',0,?,NULL)",
          id(),
          p.id,
          threadId,
          hostId,
          Date.now(),
        );
      loaded.add(key(hostId, threadId));
      await host.setMembership(threadId, hostId, project, cwd, thread);
      changed(p.id);
    } else if (!loaded.has(key(hostId, threadId)) && !running) {
      const config = await host.configFor(hostId, cwd);
      const callerToken = id();
      callerTokens.set(callerToken, { hostId, threadId });
      await rpc(hostId, c, 'thread/resume', { threadId, ...(model ? { model } : {}), config: withCallerToken(config, callerToken) }, { mutating: true });
      loaded.add(key(hostId, threadId));
    }
    if (!valid()) return;
    const k = key(hostId, threadId);
    if (!t && session(p.id)?.threadId !== threadId) return;
    if (active.has(k) && !running) return;
    const batchId = first.batchId ?? id();
    const text = [
      JSON.stringify({
        profileId: p.id,
        role: t ? 'worker' : 'router',
        ticketId: t?.id,
        mandateMode: t?.mandateMode ?? p.defaultMode,
      }),
      ...rows.map((x) => x.content),
    ];
    if (!t && (!r || r.batchCount === 0) && hostId === 'local') {
      const path = resolve(cwd, p.router.systemPromptPath ?? 'AGENTS.md');
      if (existsSync(path)) text.unshift(readFileSync(path, 'utf8'));
    }
    store.tx(() => {
      for (const row of rows)
        store.run(
          "UPDATE pending_inputs SET status='dispatching',batch_id=?,updated_at=? WHERE id=? AND status='queued'",
          batchId,
          Date.now(),
          row.id,
        );
      if (t)
        store.run("UPDATE tickets SET status='running',last_error=NULL,updated_at=? WHERE id=?", Date.now(), target);
    });
    const params = {
      threadId,
      clientUserMessageId: 'sa-batch:' + batchId,
      input: [{ type: 'text', text: text.join('\n'), text_elements: [] }],
    };
    let turn: AppServerTurn | undefined;
    try {
      let steered = false;
      if (urgent && active.has(k)) {
        try {
          await c.request('turn/steer', { ...params, expectedTurnId: active.get(k) }, { mutating: true });
          steered = true;
        } catch (e) {
          if (
            (e as { uncertain?: boolean }).uncertain ||
            !/no active|not active|no .*turn|unsupported|not supported|not found|not running|completed|mismatch|unknown method/i.test(
              String(e),
            )
          )
            throw e;
          console.warn({ event: 'superagent-steer-fallback', threadId, error: String(e) });
        }
      }
      if (!steered && !valid()) {
        batch(p.id, batchId, 'queued');
        return;
      }
      if (!steered) {
        turn = await startTurn(hostId, c, { ...params, model: model ?? undefined, effort: effort ?? undefined });
      }
      store.tx(() => {
        batch(p.id, batchId, 'dispatched');
        if (!t)
          store.run(
            'UPDATE router_sessions SET batch_count=batch_count+1 WHERE profile_id=? AND thread_id=?',
            p.id,
            threadId!,
          );
      });
      if (turn && completed.get(k) === turn.id) batch(p.id, batchId, 'consumed');
      if (turn && turn.status !== 'inProgress') complete(hostId, threadId, turn.id);
      if (t && store.ticket(t.id).mandateRevoked && turn) await interrupt(hostId, threadId);
      changed(p.id);
    } catch (e) {
      await reconcile(p, target, batchId, false);
      throw e;
    }
  }
  function dispatch(p: Profile, target: string) {
    const k = key(p.id, target);
    if (closed || (retries.get(k) ?? 0) > Date.now()) return Promise.resolve();
    retries.delete(k);
    const prior = locks.get(k);
    if (prior) return prior;
    const job = Promise.resolve()
      .then(() => run(p, target))
      .catch((e) => {
        retries.set(k, Date.now() + 1000);
        if (target !== 'router') store.run('UPDATE tickets SET last_error=? WHERE id=?', String(e), target);
        console.warn('superagent dispatch', p.id, target, String(e));
        changed(p.id);
      })
      .finally(() => {
        locks.delete(k);
        busyWorkers.delete(target);
      });
    locks.set(k, job);
    return job;
  }
  // A missing completion notification must not strand the queue. Probe only
  // tracked live turns and ignore stale replies after a concurrent completion.
  function checkActive() {
    if (Date.now() < nextProbe || closed) return;
    nextProbe = Date.now() + 5000;
    for (const [k, turnId] of active) {
      if (probes.has(k)) continue;
      const [hostId, threadId] = JSON.parse(k) as [string, string];
      const job = host
        .connectionFor(hostId)
        .then(async (c) => {
          const { thread } = await c.request('thread/read', { threadId, includeTurns: false });
          if (closed || active.get(k) !== turnId) return;
          if (thread.status.type === 'idle' || thread.status.type === 'notLoaded') complete(hostId, threadId, turnId);
        })
        .catch((e) => console.warn('superagent thread probe', threadId, String(e)))
        .finally(() => probes.delete(k));
      probes.set(k, job);
    }
  }
  function pump(p: Profile) {
    if (closed) return;
    checkActive();
    const r = session(p.id);
    if (r && (r.status === 'rotating' || r.batchCount >= (p.router.maxBatchesBeforeRotate ?? 40)))
      void dispatch(p, 'router');
    for (const { targetId } of store.all<Input>(
      "SELECT DISTINCT target_id FROM pending_inputs WHERE profile_id=? AND status='queued'",
      p.id,
    ))
      void dispatch(p, targetId);
  }
  async function interrupt(hostId: string, threadId: string, unloadWhenIdle = false) {
    const turnId = active.get(key(hostId, threadId));
    if (!turnId) {
      if (unloadWhenIdle) await unload(hostId, threadId);
      return;
    }
    try {
      await (await host.connectionFor(hostId)).request('turn/interrupt', { threadId, turnId }, { mutating: true });
    } catch (e) {
      console.warn('superagent interrupt', String(e));
    }
  }
  return {
    observe,
    dispatch,
    pump,
    session,
    rotate,
    recoverInFlight,
    interrupt,
    resolveCallerToken,
    async close() {
      closed = true;
      for (const t of rotations.values()) clearTimeout(t);
      await Promise.allSettled([...locks.values(), ...probes.values()]);
    },
  };
}
