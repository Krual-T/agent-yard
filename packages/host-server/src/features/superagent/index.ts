import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  SuperAgentProfileConfig as Profile,
  SuperAgentEventEnvelope as Event,
  SuperAgentProfileSnapshot as Snapshot,
  SuperAgentMandateMode as Mode,
  SuperAgentTicketRecord as Ticket,
  SuperAgentTriggerRecord as Trigger,
  SuperAgentOutboxRecord as Item,
} from '@agent-yard/protocol';
import { Store, id } from './store.ts';
import { required, restrict, validate } from './policy.ts';
import { intake } from './intake.ts';
import { startSources } from './sources.ts';
import { createOutbox, type Outbound } from './outbox.ts';
import { createDispatcher, type Host } from './dispatcher.ts';
interface Keys {
  sourceId: string;
  threadKey: string;
}
interface Open {
  profileId: string;
  title: string;
  workerPrompt: string;
  cwd?: string;
  hostId?: string;
  model?: string;
  reasoningEffort?: string;
  threadKeys?: Keys[];
  resourceIds?: string[];
  mandateMode?: Mode;
  sourceTriggerIds?: string[];
}
interface Route {
  profileId: string;
  ticketId: string;
  message: string;
  threadKeys?: Keys[];
  urgent?: boolean;
}
interface Report {
  profileId: string;
  ticketId: string;
  outcome: 'ready' | 'waiting_human' | 'done' | 'out_of_scope';
  summary: string;
  outbound?: Outbound;
  escalateToRouter?: string;
}
interface Caller {
  threadId?: string;
  hostId?: string;
  engine?: string;
  superagentToken?: string;
}
export type SuperAgentService = ReturnType<typeof createSuperAgentService>;
export function createSuperAgentService(options: Host & { dataDir: string; workspace?: string }) {
  const directory = join(options.dataDir, 'superagent', 'profiles');
  const store = new Store(options.dataDir);
  const profiles = new Map<string, Profile>(),
    sources = new Map<string, ReturnType<typeof startSources>>();
  let started = false,
    timer: NodeJS.Timeout | undefined,
    closePromise: Promise<void> | undefined;
  const changed = (profileId: string) => options.broadcast({ type: 'superagent-updated', profileId });
  const dispatcher = createDispatcher(store, options, profiles, changed),
    outbox = createOutbox(store, options.publish, changed);
  function profile(key: string) {
    const p = profiles.get(key);
    if (!started || !p?.enabled) throw Error('Unknown or disabled profile');
    return p;
  }
  function sweep() {
    for (const p of profiles.values())
      if (p.enabled) {
        dispatcher.pump(p);
        outbox.pump(p);
      }
  }
  function ingestEvent(profileId: string, event: Event) {
    const p = profile(profileId);
    const result = intake(store, p, event);
    if (!result.duplicate) {
      changed(p.id);
      dispatcher.pump(p);
    }
    return result;
  }
  function activate(p: Profile) {
    sources.get(p.id)?.close();
    sources.delete(p.id);
    if (p.enabled)
      sources.set(
        p.id,
        startSources(
          store,
          p,
          (e) => ingestEvent(p.id, e),
          () => dispatcher.rotate(p),
          () => changed(p.id),
        ),
      );
    if (!sources.size) {
      clearInterval(timer);
      timer = undefined;
    } else if (!timer) {
      timer = setInterval(sweep, 50);
      timer.unref();
    }
    changed(p.id);
  }
  function upsertProfile(p: Profile) {
    validate(p);
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const path = join(directory, p.id + '.json');
    const tmp = path + '.' + id();
    writeFileSync(tmp, JSON.stringify(p, null, 2), { mode: 0o600 });
    renameSync(tmp, path);
    profiles.set(p.id, p);
    if (started) activate(p);
    return p;
  }
  async function start() {
    if (started) return;
    const paths = options.workspace ? [join(options.workspace, '.yard', 'superagent.json')] : [];
    if (existsSync(directory))
      paths.push(
        ...readdirSync(directory)
          .filter((x) => x.endsWith('.json'))
          .map((x) => join(directory, x)),
      );
    for (const path of paths)
      if (existsSync(path)) {
        try {
          const p: Profile = JSON.parse(readFileSync(path, 'utf8'));
          validate(p);
          profiles.set(p.id, p);
        } catch (e) {
          console.warn('superagent invalid profile', path, String(e));
        }
      }
    await dispatcher.recoverInFlight();
    started = true;
    for (const p of profiles.values()) {
      activate(p);
      if (p.enabled)
        for (const item of store.all<Item>(
          "SELECT * FROM outbox WHERE profile_id=? AND status='pending_approval'",
          p.id,
        ))
          outbox.notify(item);
    }
    sweep();
  }
  function listProfiles(): Snapshot[] {
    return [...profiles.values()].map((p) => {
      const r = dispatcher.session(p.id);
      const count = (sql: string) => store.one<{ n: number }>(sql, p.id)!.n;
      return {
        profile: p,
        activeRouterThreadId: r?.threadId ?? null,
        activeRouterBatches: r?.batchCount ?? 0,
        openTicketCount: count(
          "SELECT COUNT(*) n FROM tickets WHERE profile_id=? AND status NOT IN ('stopped','done')",
        ),
        pendingApprovalCount: count("SELECT COUNT(*) n FROM outbox WHERE profile_id=? AND approval_status='pending'"),
        sourceStates: sources.get(p.id)?.states ?? {},
      };
    });
  }
  function subscribe(p: Profile, ticket: string, keys: Keys[] = []) {
    for (const k of keys) {
      required(k.sourceId, k.threadKey);
      if (!p.sources.some((s) => s.id === k.sourceId)) throw Error('Invalid source');
      store.run(
        'INSERT OR IGNORE INTO thread_subscriptions VALUES(?,?,?,?,?)',
        p.id,
        k.sourceId,
        k.threadKey,
        ticket,
        Date.now(),
      );
    }
  }
  function scoped(p: Profile, key: string) {
    const t = store.active(key);
    if (t.profileId !== p.id) throw Error('Ticket profile mismatch');
    return t;
  }
  function router(p: Profile, caller?: Caller) {
    const r = dispatcher.session(p.id);
    if (!r || (caller && (caller.threadId !== r.threadId || (caller.hostId && caller.hostId !== r.hostId))))
      throw Error('Expected active Router');
    return r;
  }
  function checkResource(p: Profile, resourceId: string) {
    if (
      !/^[a-f0-9]{16,64}$/.test(resourceId) ||
      (!store.one('SELECT 1 FROM triggers WHERE profile_id=? AND payload_resource_id=? LIMIT 1', p.id, resourceId) &&
        !store.one(
          "SELECT 1 FROM pending_inputs WHERE profile_id=? AND json_valid(content) AND json_extract(content,'$.resourceId')=? LIMIT 1",
          p.id,
          resourceId,
        ))
    )
      throw Error('Invalid resourceId');
  }
  function routerEvents(p: Profile) {
    return store.all<Pick<Trigger, 'effectiveMode' | 'urgent' | 'isHumanDirect'>>(
      `SELECT t.effective_mode,t.urgent,t.is_human_direct FROM triggers t JOIN pending_inputs i ON t.id=i.trigger_id WHERE i.profile_id=? AND i.target_id='router' AND i.status IN ('dispatching','dispatched')`,
      p.id,
    );
  }
  async function openTicket(a: Open, caller?: Caller) {
    const p = profile(a.profileId),
      r = router(p, caller);
    required(a.title, a.workerPrompt);
    for (const value of [a.hostId, a.cwd, a.model, a.reasoningEffort]) if (value != null) required(value);
    for (const values of [a.threadKeys, a.resourceIds, a.sourceTriggerIds])
      if (values !== undefined && !Array.isArray(values)) throw Error('Expected array');
    const ticketId = id(),
      now = Date.now();
    let mandateMode = restrict(p.defaultMode, a.mandateMode ?? p.defaultMode);
    for (const resourceId of a.resourceIds ?? []) checkResource(p, resourceId);
    const ids = a.sourceTriggerIds ?? [];
    for (const triggerId of ids) {
      const e = store.trigger(triggerId);
      if (!e || e.profileId !== p.id || e.decision === 'ignored') throw Error('Invalid trigger');
      mandateMode = restrict(mandateMode, e.effectiveMode ?? 'observe');
    }
    // The model cannot omit restrictive events in the current Router turn to elevate authority.
    const events = routerEvents(p);
    for (const e of events) mandateMode = restrict(mandateMode, e.effectiveMode ?? 'observe');
    const prompt = store.compact(a.workerPrompt, p.router.inlineCharLimit);
    store.tx(() => {
      store.run(
        "INSERT INTO tickets VALUES(?,?,?,'open',?,0,?,?,NULL,?,NULL,NULL,?,?)",
        ticketId,
        p.id,
        a.title,
        mandateMode,
        a.hostId ?? p.hostId ?? 'local',
        a.cwd ?? p.worker.defaultCwd ?? p.workspaceCwd,
        r.threadId,
        now,
        now,
      );
      subscribe(p, ticketId, a.threadKeys);
      for (const source of p.sources) {
        if (source.enabled !== false && (source.kind === 'stream-command' || source.kind === 'webhook')) {
          subscribe(p, ticketId, [{ sourceId: source.id, threadKey: 'card:ticket:' + ticketId }]);
        }
      }
      store.queue(
        p.id,
        ticketId,
        {
          ticketId,
          title: a.title,
          workerPrompt: prompt.value,
          resourceId: prompt.resourceId,
          resourceIds: a.resourceIds,
          model: a.model,
          reasoningEffort: a.reasoningEffort,
          mandateMode,
        },
        null,
        events.some((e) => e.isHumanDirect),
      );
    });
    changed(p.id);
    await dispatcher.dispatch(p, ticketId);
    const { workerThreadId, status } = store.ticket(ticketId);
    return { ticketId, workerThreadId, status, mandateMode };
  }
  function routeToTicket(a: Route, caller?: Caller) {
    const p = profile(a.profileId);
    const t = scoped(p, a.ticketId);
    router(p, caller);
    required(a.message);
    const message = store.compact(a.message, p.router.inlineCharLimit);
    const queuedInputId = store.tx(() => {
      subscribe(p, t.id, a.threadKeys);
      const events = routerEvents(p);
      const mode = events.reduce((mode, e) => restrict(mode, e.effectiveMode ?? 'observe'), t.mandateMode);
      store.run('UPDATE tickets SET mandate_mode=?,updated_at=? WHERE id=?', mode, Date.now(), t.id);
      return store.queue(
        p.id,
        t.id,
        { message: message.value, resourceId: message.resourceId },
        null,
        a.urgent === true && events.some((e) => e.urgent),
      );
    });
    changed(p.id);
    dispatcher.pump(p);
    return { ticketId: t.id, queuedInputId, status: t.status };
  }
  function reportTicket(a: Report, caller?: Caller) {
    const p = profile(a.profileId),
      t = scoped(p, a.ticketId);
    if (
      caller &&
      (!t.workerThreadId || caller.threadId !== t.workerThreadId || (caller.hostId && caller.hostId !== t.hostId))
    )
      throw Error('Expected ticket Worker');
    required(a.summary);
    if (!['ready', 'waiting_human', 'done', 'out_of_scope'].includes(a.outcome)) throw Error('Invalid outcome');
    const status = a.outcome === 'out_of_scope' ? 'waiting_human' : a.outcome;
    const item = store.tx(() => {
      store.run('UPDATE tickets SET status=?,summary=?,updated_at=? WHERE id=?', status, a.summary, Date.now(), t.id);
      if (status === 'done') cancelInputs(t.id);
      if (a.outcome === 'out_of_scope' || a.escalateToRouter) {
        const summary = store.compact(
          [a.escalateToRouter, a.summary].filter(Boolean).join('\n'),
          p.router.inlineCharLimit,
        );
        store.queue(p.id, 'router', { ticketId: t.id, summary: summary.value, resourceId: summary.resourceId });
      }
      return a.outbound ? outbox.enqueue(p, t, a.outbound) : undefined;
    });
    if (item) outbox.notify(item);
    changed(p.id);
    sweep();
    return { ticketId: t.id, status, outboxId: item?.id, approvalStatus: item?.approvalStatus };
  }
  function cancelInputs(key: string) {
    store.run(
      "UPDATE pending_inputs SET status='cancelled',updated_at=? WHERE target_id=? AND status IN ('queued','dispatching','uncertain')",
      Date.now(),
      key,
    );
  }
  async function stopTicket(key: string) {
    const t = store.ticket(key);
    store.tx(() => {
      store.run("UPDATE tickets SET status='stopped',mandate_revoked=1,updated_at=? WHERE id=?", Date.now(), key);
      cancelInputs(key);
      store.run(
        "UPDATE outbox SET status='cancelled',approval_status=CASE WHEN approval_status='pending' THEN 'rejected' ELSE approval_status END,updated_at=? WHERE ticket_id=? AND status IN ('queued','pending_approval')",
        Date.now(),
        key,
      );
    });
    changed(t.profileId);
    if (t.workerThreadId) await dispatcher.interrupt(t.hostId, t.workerThreadId, true);
    return store.ticket(key);
  }
  function setTicketMode(key: string, mode: Mode) {
    const t = store.active(key);
    store.run(
      'UPDATE tickets SET mandate_mode=?,updated_at=? WHERE id=?',
      restrict(profile(t.profileId).defaultMode, mode),
      Date.now(),
      key,
    );
    changed(t.profileId);
    return store.ticket(key);
  }
  function callTool(name: string, args: Record<string, unknown>, caller?: Caller) {
    const resolved =
      !caller?.threadId && caller?.superagentToken
        ? dispatcher.resolveCallerToken(caller.superagentToken)
        : caller;
    if (!resolved?.threadId || (resolved.engine && resolved.engine !== 'codex')) {
      throw Error('Expected managed Codex caller');
    }
    switch (name) {
      case 'superagent_open_ticket':
        return openTicket(args as unknown as Open, resolved);
      case 'superagent_route_to_ticket':
        return routeToTicket(args as unknown as Route, resolved);
      case 'superagent_report_ticket':
        return reportTicket(args as unknown as Report, resolved);
      case 'superagent_read_resource': {
        const host = resolved.hostId ?? 'local';
        const owner = store.one<{ profileId: string }>(
          `SELECT profile_id FROM router_sessions WHERE thread_id=? AND host_id=? AND status!='rotated' UNION SELECT profile_id FROM tickets WHERE worker_thread_id=? AND host_id=? AND mandate_revoked=0`,
          resolved.threadId,
          host,
          resolved.threadId,
          host,
        );
        if (!owner) throw Error('Unknown resource caller');
        checkResource(profile(owner.profileId), args.resourceId as string);
        return store.readResource(args.resourceId as string, args.offset as number, args.maxChars as number);
      }
      default:
        throw Error('Unknown tool');
    }
  }
  return {
    start,
    upsertProfile,
    listProfiles,
    ingestEvent,
    openTicket,
    reportTicket,
    routeToTicket,
    stopTicket,
    setTicketMode,
    callTool,
    enabled: () => started && sources.size > 0,
    observe: dispatcher.observe,
    readResource: store.readResource.bind(store),
    rotateRouter: (key: string) => dispatcher.rotate(profile(key)),
    listTriggers: (p: string | null = null, limit = 50) =>
      store.all<Trigger>(
        'SELECT * FROM triggers WHERE (? IS NULL OR profile_id=?) ORDER BY created_at DESC,rowid DESC LIMIT ?',
        p,
        p,
        Math.min(1000, Math.max(1, limit)),
      ),
    listTickets: (p: string | null = null, status: string | null = null) =>
      store.all<Ticket>(
        'SELECT * FROM tickets WHERE (? IS NULL OR profile_id=?) AND (? IS NULL OR status=?) ORDER BY updated_at DESC',
        p,
        p,
        status,
        status,
      ),
    listOutbox: (p: string | null = null, status: string | null = null) =>
      store.all<Item>(
        'SELECT * FROM outbox WHERE (? IS NULL OR profile_id=?) AND (? IS NULL OR approval_status=?) ORDER BY created_at DESC',
        p,
        p,
        status,
        status,
      ),
    decide(key: string, approve: boolean) {
      const p = profile(store.item(key).profileId);
      const item = outbox.decide(key, approve);
      outbox.pump(p);
      return item;
    },
    close() {
      if (closePromise) return closePromise;
      closePromise = (async () => {
        started = false;
        clearInterval(timer);
        timer = undefined;
        for (const s of sources.values()) s.close();
        sources.clear();
        await Promise.all([dispatcher.close(), outbox.close()]);
        store.db.close();
      })();
      return closePromise;
    },
  };
}
