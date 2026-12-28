import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';
import { join } from 'node:path';
import { openSync, closeSync, mkdirSync, readFileSync, writeFileSync, constants } from 'node:fs';
import type {
  SuperAgentTicketRecord as Ticket,
  SuperAgentTriggerRecord as Trigger,
  SuperAgentOutboxRecord as Outbox,
} from '@agent-yard/protocol';

const schema = `PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS triggers (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  native_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  thread_key TEXT,
  actor_id TEXT,
  actor_name TEXT,
  is_human_direct INTEGER NOT NULL DEFAULT 0,
  urgent INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  payload_resource_id TEXT,
  decision TEXT NOT NULL,
  effective_mode TEXT,
  ticket_id TEXT,
  occurred_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(profile_id, source_id, native_event_id)
);
CREATE INDEX IF NOT EXISTS idx_triggers_0 ON triggers(profile_id, created_at DESC);
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  mandate_mode TEXT NOT NULL,
  mandate_revoked INTEGER NOT NULL DEFAULT 0,
  host_id TEXT NOT NULL,
  cwd TEXT NOT NULL,
  worker_thread_id TEXT,
  router_thread_id TEXT,
  summary TEXT,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tickets_0 ON tickets(profile_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_1 ON tickets(worker_thread_id);
CREATE TABLE IF NOT EXISTS thread_subscriptions (
  profile_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  thread_key TEXT NOT NULL,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(profile_id, source_id, thread_key, ticket_id)
);
CREATE INDEX IF NOT EXISTS idx_thread_subscriptions_0 ON thread_subscriptions(profile_id, thread_key);
CREATE TABLE IF NOT EXISTS pending_inputs (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  target_kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  trigger_id TEXT,
  delivery_mode TEXT NOT NULL,
  content TEXT NOT NULL,
  batch_id TEXT,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pending_inputs_0 ON pending_inputs(profile_id, target_kind, target_id, status, created_at);
CREATE TABLE IF NOT EXISTS router_sessions (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  host_id TEXT NOT NULL,
  status TEXT NOT NULL,
  batch_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  rotated_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_router_sessions_0 ON router_sessions(profile_id, status);
CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  ticket_id TEXT,
  sink_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  approval_status TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER,
  receipt_json TEXT,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(profile_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_outbox_0 ON outbox(status, next_attempt_at);
CREATE TABLE IF NOT EXISTS source_cursors (
  profile_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  cursor_value TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(profile_id, source_id)
);
`;
export const hash = (text: string) => createHash('sha256').update(text).digest('hex');
export const id = () => randomUUID();
export class Store {
  db: DatabaseSync;
  blobs: string;
  constructor(dataDir: string) {
    this.blobs = join(dataDir, 'superagent', 'blobs');
    mkdirSync(this.blobs, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(dataDir, 'superagent.sqlite'));
    this.db.exec(schema);
  }
  tx<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      this.db.exec('COMMIT');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args).changes;
  }
  all<T>(sql: string, ...args: SQLInputValue[]): T[] {
    return this.db
      .prepare(sql)
      .all(...args)
      .map(
        (row) =>
          Object.fromEntries(
            Object.entries(row).map(([key, value]) => [
              key.replace(/_([a-z])/g, (_, c) => c.toUpperCase()),
              ['mandate_revoked', 'is_human_direct', 'urgent'].includes(key) ? !!value : value,
            ]),
          ) as T,
      );
  }
  one<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
    return this.all<T>(sql, ...args)[0];
  }
  ticket(key: string) {
    const t = this.one<Ticket>('SELECT * FROM tickets WHERE id=?', key);
    if (!t) throw Error('Unknown ticket');
    return t;
  }
  active(key: string) {
    const t = this.ticket(key);
    if (t.mandateRevoked || t.status === 'stopped') throw Error('Ticket is stopped and mandate is revoked');
    if (t.status === 'done') throw Error('Ticket is done');
    return t;
  }
  trigger(key: string) {
    return this.one<Trigger>('SELECT * FROM triggers WHERE id=?', key);
  }
  item(key: string) {
    const o = this.one<Outbox>('SELECT * FROM outbox WHERE id=?', key);
    if (!o) throw Error('Unknown outbox item');
    return o;
  }
  queue(profile: string, target: string, content: unknown, trigger: string | null = null, steer = false) {
    const key = id(),
      now = Date.now();
    this.run(
      `INSERT INTO pending_inputs VALUES(?,?,?,?,?,?,?,NULL,'queued',?,?)`,
      key,
      profile,
      target === 'router' ? 'router' : 'ticket',
      target,
      trigger,
      steer ? 'steer' : 'queue',
      JSON.stringify(content),
      now,
      now,
    );
    return key;
  }
  compact(value: unknown, limit = 2048) {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    if (!text || text.length <= limit) return { value, resourceId: null };
    const resourceId = hash(text);
    try {
      writeFileSync(join(this.blobs, resourceId + '.txt'), text, { mode: 0o600, flag: 'wx' });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
    return { value: text.slice(0, Math.min(limit, 512)), resourceId };
  }
  readResource(resourceId: string, offset = 0, maxChars = 2048) {
    if (typeof resourceId !== 'string' || !/^[a-f0-9]{16,64}$/.test(resourceId)) throw Error('Invalid resourceId');
    if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(maxChars) || maxChars < 1)
      throw Error('Invalid range');
    const fd = openSync(join(this.blobs, resourceId + '.txt'), constants.O_RDONLY | constants.O_NOFOLLOW);
    let text: string;
    try {
      text = readFileSync(fd, 'utf8');
    } finally {
      closeSync(fd);
    }
    const content = text.slice(offset, offset + Math.min(maxChars, 65536));
    return { resourceId, totalChars: text.length, offset, content, hasMore: offset + content.length < text.length };
  }
}
