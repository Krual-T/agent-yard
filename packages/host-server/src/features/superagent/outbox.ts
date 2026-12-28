import { execFile } from 'node:child_process';
import type {
  SuperAgentProfileConfig as Profile,
  SuperAgentTicketRecord as Ticket,
  SuperAgentOutboxRecord as Item,
  BrowserNotification,
} from '@agent-yard/protocol';
import { Store, id } from './store.ts';
import { evaluateOutbound, required } from './policy.ts';
export type Publish = (message: BrowserNotification) => Promise<unknown>;
export interface Outbound {
  sinkId: string;
  idempotencyKey: string;
  title: string;
  body: string;
  payload?: unknown;
}
export function createOutbox(store: Store, publish: Publish, changed: (profile: string) => void) {
  const controller = new AbortController();
  const jobs = new Set<Promise<void>>();
  function enqueue(p: Profile, t: Ticket, a: Outbound) {
    required(a.sinkId, a.idempotencyKey, a.title, a.body);
    const mode = evaluateOutbound(p, t.mandateMode, a.sinkId);
    const key = id(),
      now = Date.now();
    store.run(
      `INSERT OR IGNORE INTO outbox VALUES(?,?,?,?,?,?,?,?,?,?,0,NULL,NULL,NULL,?,?)`,
      key,
      p.id,
      t.id,
      a.sinkId,
      a.idempotencyKey,
      mode === 'confirm' ? 'pending' : 'not_required',
      mode === 'observe' ? 'cancelled' : mode === 'confirm' ? 'pending_approval' : 'queued',
      a.title,
      a.body,
      JSON.stringify(a.payload ?? null),
      now,
      now,
    );
    return store.one<Item>('SELECT * FROM outbox WHERE profile_id=? AND idempotency_key=?', p.id, a.idempotencyKey)!;
  }
  function notify(item: Item) {
    if (item.status === 'pending_approval')
      void publish({
        id: 'sa-approval:' + item.id,
        kind: 'waiting',
        title: item.title,
        body: item.body.slice(0, 160),
        url: '/',
      }).catch(console.warn);
  }
  function decide(key: string, approve: boolean) {
    const item = store.item(key);
    if (item.status !== 'pending_approval') throw Error('Item not pending approval');
    store.run(
      'UPDATE outbox SET approval_status=?,status=?,updated_at=? WHERE id=?',
      approve ? 'approved' : 'rejected',
      approve ? 'queued' : 'cancelled',
      Date.now(),
      key,
    );
    changed(item.profileId);
    return store.item(key);
  }
  async function deliver(p: Profile, o: Item) {
    const now = Date.now();
    if (
      !store.run(
        `UPDATE outbox SET status='sending',attempts=attempts+1,updated_at=? WHERE id=? AND status='queued'`,
        now,
        o.id,
      )
    )
      return;
    try {
      const sink = p.sinks?.find((s) => s.id === o.sinkId && s.enabled !== false);
      if (!sink) throw Error('Sink unavailable');
      const t = o.ticketId ? store.ticket(o.ticketId) : null;
      const mode = evaluateOutbound(p, t?.mandateMode ?? 'observe', o.sinkId);
      if (t?.mandateRevoked || mode === 'observe') {
        store.run("UPDATE outbox SET status='cancelled',updated_at=? WHERE id=?", now, o.id);
        return;
      }
      if (mode === 'confirm' && o.approvalStatus !== 'approved') {
        store.run(
          "UPDATE outbox SET status='pending_approval',approval_status='pending',updated_at=? WHERE id=?",
          now,
          o.id,
        );
        notify(store.item(o.id));
        return;
      }
      const { id: outboxId, profileId, ticketId, idempotencyKey, title, body } = o;
      let receipt: string;
      if (sink.kind === 'yard-notification') {
        await publish({ id: outboxId, kind: 'completed', title, body, url: '/' });
        receipt = JSON.stringify({ outboxId });
      } else
        receipt = await new Promise<string>((resolve, reject) => {
          const child = execFile(
            sink.command,
            sink.args ?? [],
            {
              cwd: sink.cwd ?? p.workspaceCwd,
              env: { ...process.env, ...sink.env },
              signal: controller.signal,
              timeout: sink.timeoutMs ?? 30000,
              killSignal: 'SIGKILL',
            },
            (err, stdout) => (err ? reject(err) : resolve(stdout)),
          );
          child.stdin?.on('error', () => {});
          child.stdin?.end(
            JSON.stringify({
              outboxId,
              profileId,
              ticketId,
              idempotencyKey,
              title,
              body,
              payload: JSON.parse(o.payloadJson),
            }) + '\n',
          );
        });
      store.run(
        "UPDATE outbox SET status='sent',receipt_json=?,last_error=NULL,next_attempt_at=NULL,updated_at=? WHERE id=?",
        receipt,
        Date.now(),
        o.id,
      );
    } catch (e) {
      const failed = o.attempts >= 4;
      store.run(
        'UPDATE outbox SET status=?,last_error=?,next_attempt_at=?,updated_at=? WHERE id=?',
        failed ? 'failed' : 'queued',
        String(e),
        failed ? null : Date.now() + 1000 * 2 ** o.attempts,
        Date.now(),
        o.id,
      );
    } finally {
      changed(p.id);
    }
  }
  function pump(p: Profile) {
    for (const o of store.all<Item>(
      "SELECT * FROM outbox WHERE profile_id=? AND status='queued' AND COALESCE(next_attempt_at,0)<=?",
      p.id,
      Date.now(),
    )) {
      const job = deliver(p, o);
      jobs.add(job);
      void job.finally(() => jobs.delete(job));
    }
  }
  return {
    enqueue,
    notify,
    decide,
    pump,
    async close() {
      controller.abort();
      await Promise.allSettled(jobs);
    },
  };
}
