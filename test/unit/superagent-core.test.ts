import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import type { SuperAgentTicketRecord } from '@agent-yard/protocol';
import { runtime, until } from '../integration/superagent.test.ts';

test('8.1 #1 replay before and after restart keeps a single trigger and input per source', async t => {
  const h = await runtime(t);
  await h.profile({ router: { debounceMs: 5000 }, sources: [
    { kind: 'webhook', id: 'hook' }, { kind: 'webhook', id: 'other' },
  ] });
  const first = await h.event('repeat');
  assert.equal(first.accepted, true); assert.equal(first.duplicate, false);
  assert.equal((await h.event('repeat')).duplicate, true);
  await h.close(); await h.start();
  assert.equal((await h.event('repeat')).duplicate, true);
  assert.deepEqual(h.rows('SELECT id FROM triggers').map(r => r.id), [first.trigger.id]);
  assert.deepEqual(h.rows('SELECT trigger_id FROM pending_inputs').map(r => r.trigger_id), [first.trigger.id]);
  assert.equal((await h.event('repeat', { sourceId: 'other' })).duplicate, false);
  assert.equal(h.rows('SELECT id FROM triggers').length, 2);
});

test('8.1 #2 ignored chatter is audited but never queued or sent to Codex', async t => {
  const h = await runtime(t);
  await h.profile({ policyRules: [{ id: 'noise', sourceIds: ['hook'], summaryPattern: '^chatter:', action: 'ignore' }] });
  const { trigger } = await h.event('noise', { summary: 'chatter:hello' });
  assert.equal(trigger.decision, 'ignored');
  assert.equal(h.rows('SELECT decision FROM triggers WHERE id=?', trigger.id)[0].decision, 'ignored');
  await delay(150);
  assert.equal(h.rows('SELECT id FROM pending_inputs').length, 0);
  assert.equal(h.starts().length, 0);
  await h.event('signal'); await h.router();
  assert.equal(h.starts().length, 1);
  assert.ok(!JSON.stringify(h.starts()[0].params.input).includes('chatter:hello'));
});

test('8.1 #3 inline vs spill, bounded resource pages and path traversal rejection', async t => {
  const h = await runtime(t); await h.profile({ router: { inlineCharLimit: 2048, debounceMs: 50 } });
  const small = await h.event('small', { payload: 'inline-data-42' });
  assert.equal(small.trigger.payloadResourceId, null);
  const parent = await h.router();
  assert.ok(JSON.stringify(h.starts(parent)[0].params.input).includes('inline-data-42'));
  h.finish(parent);
  const payload = '文'.repeat(4988) + 'secret-end42';
  assert.equal(payload.length, 5000);
  const { trigger } = await h.event('large', { payload });
  const resourceId = trigger.payloadResourceId;
  assert.ok(resourceId); assert.match(resourceId, /^[a-f0-9]{16,64}$/);
  assert.equal(await readFile(join(h.dataDir, 'superagent/blobs', resourceId + '.txt'), 'utf8'), payload);
  await until('spill card', () => h.starts(parent).length === 2);
  const card = JSON.stringify(h.starts(parent)[1].params.input);
  assert.ok(card.includes(resourceId)); assert.ok(!card.includes('secret-end42'));
  type Page = { resourceId: string; totalChars: number; offset: number; content: string; hasMore: boolean };
  let text = '';
  while (text.length < payload.length) {
    const offset = text.length;
    const page: Page = await h.tool<Page>(
      parent, 'superagent_read_resource', { resourceId, offset, maxChars: 733 });
    assert.deepEqual([page.resourceId, page.offset, page.totalChars], [resourceId, offset, 5000]);
    assert.ok(page.content.length > 0 && page.content.length <= 733);
    text += page.content;
    assert.equal(page.hasMore, text.length < 5000);
  }
  assert.equal(text, payload);
  await writeFile(join(h.dataDir, 'superagent/secret.txt'), 'canary-8745');
  for (const invalid of ['../secret', 'a'.repeat(15), 'b'.repeat(65)]) {
    const result = await h.rpc(parent, 'superagent_read_resource', { resourceId: invalid });
    assert.equal(result.isError, true);
    assert.ok(!JSON.stringify(result).includes('canary-8745'));
  }
});

for (const [limit, requested, expected] of [['observe', 'auto', 'observe'], ['confirm', 'auto', 'confirm'],
  ['auto', 'observe', 'observe']] as const) {
  test(`8.1 #5 mandate ${limit} + model request ${requested} => ${expected}`, async t => {
    const h = await runtime(t); await h.profile({ defaultMode: limit });
    const { trigger } = await h.event('open');
    const result = await h.open(await h.router(), trigger, requested);
    assert.equal(result.mandateMode, expected);
    assert.equal(h.rows('SELECT mandate_mode FROM tickets WHERE id=?', result.ticketId)[0].mandate_mode, expected);
  });
}

test('8.1 #8 stop revokes mandate, cancels pending work and redirects later events', async t => {
  const h = await runtime(t); await h.profile();
  const first = await h.event('open'); const parent = await h.router();
  const { ticketId, workerThreadId } = await h.open(parent, first.trigger);
  const path = `tickets/${ticketId}`;
  const changed = await h.api<{ ticket: SuperAgentTicketRecord }>(path + '/mode', { mandateMode: 'observe' });
  assert.equal(changed.ticket.mandateMode, 'observe');
  const { trigger } = await h.event('pending');
  assert.deepEqual([trigger.decision, trigger.ticketId], ['routed_to_ticket', ticketId]);
  const status = () => h.rows('SELECT status FROM pending_inputs WHERE trigger_id=? AND target_id=?', trigger.id, ticketId)[0].status;
  assert.equal(status(), 'queued');
  const { ticket } = await h.api<{ ticket: SuperAgentTicketRecord }>(path + '/stop', {});
  assert.deepEqual([ticket.id, ticket.status, ticket.mandateRevoked], [ticketId, 'stopped', true]);
  assert.equal(status(), 'cancelled');
  assert.equal(h.rows("SELECT mandate_revoked FROM tickets WHERE id=? AND status='stopped'", ticketId)[0].mandate_revoked, 1);
  const blocked = await h.rpc(parent, 'superagent_route_to_ticket', { profileId: 'alpha', ticketId, message: 'late-route' });
  assert.equal(blocked.isError, true);
  const late = await h.event('late');
  assert.deepEqual([late.trigger.decision, late.trigger.ticketId], ['routed_to_router', null]);
  assert.equal(h.rows('SELECT target_kind FROM pending_inputs WHERE trigger_id=?', late.trigger.id)[0].target_kind, 'router');
  h.finish(parent);
  await until('rerouted late event', () => h.starts(parent).length === 2);
  assert.ok(JSON.stringify(h.starts(parent)[1].params.input).includes('marker-late'));
  assert.equal(h.starts(workerThreadId).length, 1);
  assert.equal(h.rows("SELECT id FROM pending_inputs WHERE target_id=? AND status='queued'", ticketId).length, 0);
});
