import assert from 'node:assert/strict';
import { createECDH, createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import type { SuperAgentMandateMode, SuperAgentOutboxRecord } from '@agent-yard/protocol';
import { defaultNotificationPreferences } from '../../packages/host-server/src/features/notifications/notifications.ts';
import { runtime, until } from '../integration/superagent.test.ts';

const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const lines = (path: string) => existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : [];

test('§5.5 poll-command: empty, changed, unchanged and structured stdout across restart', async t => {
  const h = await runtime(t);
  const state = join(h.root, 'state'); const log = join(h.root, 'poll.log');
  await writeFile(state, '');
  const script = `const fs = require('node:fs');
    const data = fs.readFileSync('state', 'utf8');
    fs.appendFileSync('poll.log', JSON.stringify(data)+'\\n'); process.stdout.write(data);`;
  await h.profile({ sources: [{ kind: 'poll-command', id: 'probe', command: process.execPath,
    args: ['-e', script], cwd: h.root, intervalMs: 100, eventType: 'changed' }] });
  const events = () => h.rows("SELECT * FROM triggers WHERE source_id='probe' ORDER BY created_at");
  await until('empty probes', () => lines(log).length >= 2); assert.equal(events().length, 0);
  const raw = 'revision-A\nsecond line';
  await writeFile(state, raw);
  await until('first change', () => events().length);
  const first = events()[0];
  assert.deepEqual([first.native_event_id, first.summary, first.event_type], [sha(raw).slice(0, 16), 'revision-A', 'changed']);
  const cursor = () => h.rows("SELECT cursor_value FROM source_cursors WHERE profile_id='alpha' AND source_id='probe'")[0]?.cursor_value;
  assert.equal(cursor(), sha(raw));
  await h.close(); const count = lines(log).length; await h.start();
  await until('unchanged probes', () => lines(log).length >= count + 3);
  assert.equal(events().length, 1); assert.equal(cursor(), sha(raw));
  const json = JSON.stringify({ nativeEventId: 'rev-b', sourceId: 'probe', eventType: 'release', summary: 'revision-B' });
  await writeFile(state, json);
  await until('changed fingerprint', () => cursor() === sha(json));
  assert.deepEqual(events().map(r => r.summary), ['revision-A', 'revision-B']);
  assert.equal(events()[1].native_event_id, 'rev-b');
});

test('§5.5 stream-command: fragmented NDJSON survives garbage, exit and replay', async t => {
  const h = await runtime(t);
  const script = `const fs = require('node:fs');
    fs.appendFileSync('boots', process.pid+'\\n');
    const n = fs.readFileSync('boots','utf8').trim().split('\\n').length;
    const emit = id => JSON.stringify({sourceId:'feed',nativeEventId:id,eventType:'update',summary:id});
    console.log(emit('shared')); console.log('not-json');
    const line = emit('boot-'+n); process.stdout.write(line.slice(0,9));
    setTimeout(() => { console.log(line.slice(9)); if(n===1) process.exitCode=1; }, 20);
    if(n>1) setInterval(()=>{}, 1000);`;
  await h.profile({ sources: [{ id: 'feed', kind: 'stream-command', command: process.execPath,
    args: ['-e', script], cwd: h.root, restartBackoffMs: 100 }] });
  const events = () => h.rows("SELECT native_event_id FROM triggers WHERE source_id='feed' ORDER BY native_event_id");
  await until('second stream', () => events().length >= 3);
  assert.deepEqual(events().map(r => r.native_event_id), ['boot-1', 'boot-2', 'shared']);
  const pids = lines(join(h.root, 'boots')); assert.equal(new Set(pids).size, 2);
  await h.close();
  await until('stream child reaped', () => {
    try { process.kill(Number(pids[1]), 0); return false; } catch (e) { return (e as NodeJS.ErrnoException).code === 'ESRCH'; }
  });
});

async function sinkFixture(t: TestContext, mode: SuperAgentMandateMode, failOnce = false) {
  const h = await runtime(t);
  const log = join(h.root, 'sink.log');
  const script = `const fs = require('node:fs');
    const msg = JSON.parse(fs.readFileSync(0,'utf8'));
    const first = !fs.existsSync('sink.log');
    fs.appendFileSync('sink.log', JSON.stringify(msg)+'\\n');
    if (first && process.env.FAIL_FIRST==='yes') { console.error('temporary failure'); process.exit(7); }
    console.log(JSON.stringify({received:msg.idempotencyKey}));`;
  await h.profile({ defaultMode: mode, sinks: [{ id: 'send', kind: 'command-sink', command: process.execPath,
    cwd: h.root, args: ['-e', script], env: { FAIL_FIRST: failOnce ? 'yes' : 'no' }, timeoutMs: 3000 }] });
  const { trigger } = await h.event('ticket');
  const { workerThreadId, ticketId } = await h.open(await h.router(), trigger, mode === 'observe' ? 'auto' : mode);
  const outbound = { sinkId: 'send', idempotencyKey: 'dispatch-42', title: 'result', body: 'data', payload: { seq: 42 } };
  const report = () => h.rpc(workerThreadId, 'superagent_report_ticket', {
    profileId: 'alpha', ticketId, outcome: 'ready', summary: 'complete', outbound });
  const items = async (filter = '') => (await h.api<{ items: SuperAgentOutboxRecord[] }>('outbox?profileId=alpha' + filter)).items;
  const deliveries = () => lines(log).map(line => JSON.parse(line));
  async function sent(count: number) {
    await until('receipt persisted', async () => (await items())[0]?.status === 'sent', 30_000);
    const all = await items(); assert.equal(all.length, 1);
    const item = all[0]; assert.ok(item.receiptJson);
    assert.deepEqual(JSON.parse(item.receiptJson), { received: outbound.idempotencyKey });
    assert.equal(item.attempts, count);
    assert.equal(h.rows("SELECT id FROM outbox WHERE status='sent'")[0].id, item.id);
    const { sinkId: _, ...fields } = outbound;
    assert.deepEqual(deliveries(), Array(count).fill({ ...fields, outboxId: item.id, profileId: 'alpha', ticketId }));
    return item;
  }
  return { h, items, report, deliveries, sent };
}

test('8.1 #5 observe rejects model escalation and never executes the external sink', async t => {
  const s = await sinkFixture(t, 'observe');
  const reply = await s.report(); assert.ok(!reply.isError, JSON.stringify(reply));
  await delay(200);
  assert.deepEqual(s.deliveries(), []);
  assert.equal(s.h.rows("SELECT id FROM outbox WHERE status NOT IN ('cancelled','failed')").length, 0);
});

for (const action of ['approve', 'reject']) test(`8.1 #9 confirm: Web Push then ${action}`, async t => {
  const s = await sinkFixture(t, 'confirm');
  const key = createECDH('prime256v1'); key.generateKeys();
  await s.h.app.notifications.request({ operation: 'subscribe', preferences: defaultNotificationPreferences,
    subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/fixture', keys: {
      p256dh: key.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') } } });
  const reply = await s.report(); assert.ok(!reply.isError, JSON.stringify(reply));
  const pending = await s.items('&approvalStatus=pending'); assert.equal(pending.length, 1);
  const item = pending[0];
  assert.deepEqual([item.status, item.approvalStatus, item.attempts], ['pending_approval', 'pending', 0]);
  await until('approval notification', () => s.h.pushes.length > 0);
  assert.deepEqual(s.deliveries(), []);
  const result = await s.h.api<{ item: SuperAgentOutboxRecord }>(`outbox/${item.id}/${action}`, {});
  assert.equal(result.item.id, item.id);
  assert.deepEqual(await s.items('&approvalStatus=pending'), []);
  if (action === 'approve') {
    assert.equal((await s.sent(1)).approvalStatus, 'approved');
  } else {
    await delay(200);
    const [rejected] = await s.items();
    assert.deepEqual([rejected.status, rejected.approvalStatus, rejected.attempts], ['cancelled', 'rejected', 0]);
    assert.deepEqual(s.deliveries(), []);
  }
});

test('8.1 #9 / §5.5 auto: nonzero exit retries with same key and records receipt once', async t => {
  const s = await sinkFixture(t, 'auto', true);
  const reply = await s.report(); assert.ok(!reply.isError, JSON.stringify(reply));
  await until('failure recorded before retry', async () => {
    const [item] = await s.items();
    return item?.attempts === 1 && item.lastError && item.nextAttemptAt && item.nextAttemptAt > item.updatedAt;
  });
  const sent = await s.sent(2); assert.equal(sent.approvalStatus, 'not_required');
  await s.report(); await delay(200);
  assert.equal((await s.items()).length, 1); assert.equal(s.deliveries().length, 2);
});

for (const format of ['ndjson', 'array', 'mixed']) test(`poll-command commits ${format} as one cursor across restart`, async t => {
  const h = await runtime(t);
  const items = [{ summary: 'backend', nativeEventId: 'pr83', eventType: 'review' }, { summary: 'frontend' }];
  const first = JSON.stringify(items[0]);
  const raw = format === 'array' ? JSON.stringify(items) : `${first}\r\n\r\n${format === 'mixed' ? 'bad-json' : JSON.stringify(items[1])}`;
  const digest = sha(raw), log = join(h.root, 'probes');
  await h.profile({ sources: [{ id: 'watch', kind: 'poll-command', eventType: 'changed', cwd: h.root,
    intervalMs: 100, command: process.execPath, args: ['-e', `require('node:fs').appendFileSync('probes','1\\n');process.stdout.write(process.argv[1])`, raw] }] });
  const cursor = () => h.rows("SELECT cursor_value FROM source_cursors WHERE source_id='watch'")[0]?.cursor_value;
  const events = () => h.rows("SELECT summary,native_event_id,event_type FROM triggers WHERE source_id='watch' ORDER BY summary")
    .map(row => [row.summary, row.native_event_id, row.event_type]);
  const expected = format === 'mixed' ? [[first, digest.slice(0, 16), 'changed']]
    : [['backend', 'pr83', 'review'], ['frontend', `${digest.slice(0, 14)}:1`, 'changed']];
  await until('poll cursor committed', () => cursor() === digest);
  assert.deepEqual(events(), expected);
  await h.close(); const count = lines(log).length; await h.start();
  await until('same stdout polled again', () => lines(log).length >= count + 2);
  assert.equal(cursor(), digest);
  assert.deepEqual(events(), expected);
});
