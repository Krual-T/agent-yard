import type { SuperAgentProfileConfig as Profile, SuperAgentEventEnvelope as Event } from '@agent-yard/protocol';
import { Store, id } from './store.ts';
import { evaluate, restrict } from './policy.ts';
export function intake(store: Store, p: Profile, e: Event) {
  const { mode, ignore, direct, urgent } = evaluate(p, e);
  const now = Date.now(),
    key = id();
  return store.tx(() => {
    const inserted = store.run(
      `INSERT OR IGNORE INTO triggers VALUES (?,?,?,?,?,?,?,?,?,?,?,NULL,'pending',?,NULL,?,?)`,
      key,
      p.id,
      e.sourceId,
      e.nativeEventId,
      e.eventType,
      e.threadKey ?? null,
      e.actorId ?? null,
      e.actorName ?? null,
      +direct,
      +urgent,
      e.summary,
      mode,
      e.occurredAt ?? now,
      now,
    );
    if (!inserted) {
      const old = store.one<{ id: string }>(
        'SELECT id FROM triggers WHERE profile_id=? AND source_id=? AND native_event_id=?',
        p.id,
        e.sourceId,
        e.nativeEventId,
      )!;
      return { accepted: false, duplicate: true, trigger: store.trigger(old.id)! };
    }
    const t =
      !ignore && e.threadKey
        ? store.one<{ id: string }>(
            `SELECT t.id FROM thread_subscriptions s JOIN tickets t ON t.id=s.ticket_id AND t.profile_id=s.profile_id WHERE s.profile_id=? AND s.source_id=? AND s.thread_key=? AND t.status NOT IN ('stopped','done') AND t.mandate_revoked=0 ORDER BY s.created_at DESC,s.rowid DESC LIMIT 1`,
            p.id,
            e.sourceId,
            e.threadKey,
          )
        : undefined;
    const limit = p.router.inlineCharLimit ?? 2048;
    const summary = e.summary.slice(0, limit);
    const blob = store.compact(summary === e.summary ? e.payload : e, limit);
    store.run(
      'UPDATE triggers SET decision=?,ticket_id=?,payload_resource_id=? WHERE id=?',
      ignore ? 'ignored' : t ? 'routed_to_ticket' : 'routed_to_router',
      t?.id ?? null,
      blob.resourceId,
      key,
    );
    const trigger = store.trigger(key)!;
    if (!ignore) {
      if (t)
        store.run(
          'UPDATE tickets SET mandate_mode=?,updated_at=? WHERE id=?',
          restrict(store.active(t.id).mandateMode, mode),
          now,
          t.id,
        );
      store.queue(
        p.id,
        t?.id ?? 'router',
        { ...trigger, summary, triggerId: key, payload: blob.value, resourceId: blob.resourceId },
        key,
        urgent,
      );
    }
    return { accepted: true, duplicate: false, trigger };
  });
}
