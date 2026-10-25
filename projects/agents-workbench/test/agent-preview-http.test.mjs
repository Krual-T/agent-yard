import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, agentItem, commandItem, itemEntry } from './fake-codex.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'agents-preview-')), workspace = join(root, 'workspace');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  fake.threads.set('parent', fixtureThread('parent', workspace, { turns: [fixtureTurn('origin', [
    { id: 'spawn', type: 'collabAgentToolCall', tool: 'spawnAgent', status: 'completed', senderThreadId: 'parent', receiverThreadIds: ['child', 'legacy'] },
    { id: 'notification', type: 'subAgentActivity', kind: 'started', agentThreadId: 'external', agentPath: '/root/audit' },
  ])] }));
  fake.threads.set('child', fixtureThread('child', workspace, { parentThreadId: 'parent', source: { subAgent: {} }, agentNickname: 'Ada', agentRole: 'explorer' }));
  fake.threads.set('legacy', fixtureThread('legacy', workspace, { source: { subAgent: {} }, agentNickname: 'Lin' }));
  fake.threads.set('external', fixtureThread('external', workspace, { source: { subAgent: {} } }));
  fake.threads.set('foreign', fixtureThread('foreign', workspace, { parentThreadId: 'unrelated', source: { subAgent: {} } }));
  fake.threads.set('unrelated', fixtureThread('unrelated', workspace));
  fake.handlers.set('thread/items/list', params => {
    const turn = fake.threads.get(params.threadId)?.turns.find(turn => turn.id === params.turnId);
    const items = [...(turn?.items || [])];
    if (params.sortDirection === 'desc') items.reverse();
    const offset = Number(params.cursor || 0), end = offset + params.limit;
    return { data: items.slice(offset, end).map(item => itemEntry(params.turnId, item)), nextCursor: end < items.length ? String(end) : null };
  });
  const app = await createWorkbench({ workspace, socketPath: fake.socketPath, dataDir: join(root, 'data'), reconnectDelay: 60_000 });
  const base = await app.listen(0); await app.connection.connect();
  t.after(async () => { await app.close(); await fake.close(); await rm(root, { recursive: true }); });
  return { fake, app, workspace, async api(path, options) {
    const response = await fetch(base + path, options);
    return { status: response.status, body: await response.json() };
  }, agent: (id, query = '') => `/api/threads/parent/agents/${id}?sourceTurnId=origin${query}` };
}

test('agent metadata is read independently without promoting children to interactive main sessions', async t => {
  const h = await fixture(t);
  const result = await h.api(h.agent('child'));
  assert.equal(result.status, 200);
  assert.equal(result.body.thread.agentNickname, 'Ada');
  assert.equal(result.body.thread.agentRole, 'explorer');
  assert.equal(result.body.turns, undefined);
  assert.equal(h.fake.calls('thread/turns/list').filter(c => c.params.threadId === 'child').length, 0);
  assert.equal((await h.api('/api/threads/child')).status, 404);
  assert.equal((await h.api('/api/threads/child/navigation')).status, 404);
  const list = (await h.api('/api/threads')).body.threads;
  assert.equal(list.some(thread => thread.id === 'child'), false);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length + h.fake.calls('thread/readState/update').length, 0);
});

test('preview authorizes descendants and verifies native references when ancestry is absent', async t => {
  const h = await fixture(t);
  h.fake.threads.set('nested', fixtureThread('nested', h.workspace, { parentThreadId: 'child', source: { subAgent: {} } }));
  for (const id of ['nested', 'legacy', 'external']) assert.equal((await h.api(h.agent(id))).status, 200, id);
  assert.equal((await h.api(h.agent('foreign'))).status, 404);
  assert.equal((await h.api(h.agent('unrelated'))).status, 404);
  assert.equal((await h.api(h.agent('parent'))).status, 404);
  assert.equal((await h.api('/api/threads/parent/agents/legacy')).status, 404);
  assert.equal((await h.api('/api/threads/child/agents/nested')).status, 404);
  h.fake.threads.get('foreign').parentThreadId = 'foreign';
  assert.equal((await h.api(h.agent('foreign'))).status, 404);
  assert.equal((await h.api(h.agent('child'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 404);
});

test('agent history and tool items paginate in their own thread and full output stays available', async t => {
  const h = await fixture(t);
  const child = h.fake.threads.get('child');
  child.turns = Array.from({ length: 24 }, (_, index) => fixtureTurn('turn-' + index, [agentItem('answer-' + index, 'Answer ' + index)]));
  child.turns.at(-1).items = [{ id: 'opening', type: 'userMessage', content: [{ type: 'text', text: 'Check the long turn' }] }, ...Array.from({ length: 7 }, (_, index) => commandItem('shell-' + index, index === 6 ? 'x'.repeat(21_000) : 'output ' + index, h.workspace))];
  h.fake.handlers.set('thread/turns/list', params => {
    const values = [...(h.fake.threads.get(params.threadId)?.turns || [])].reverse();
    const offset = Number(params.cursor || 0), end = offset + params.limit;
    return { data: values.slice(offset, end), nextCursor: end < values.length ? String(end) : null };
  });
  const result = await h.api(h.agent('child', '&view=history'));
  assert.equal(result.status, 200);
  assert.equal(result.body.turns.length, 20);
  assert.equal(result.body.turns[0].id, 'turn-4');
  assert.equal(result.body.nextCursor, '20');
  const last = result.body.turns.at(-1);
  assert.equal(last.items.length, 6);
  assert.equal(last.items[0].id, 'opening', 'opening question stays beside the latest response without loading all tools');
  assert.equal(last.items.at(-1).aggregatedOutput.length, 20_000);
  assert.equal(last.items.at(-1).outputTruncated, true);
  const earlier = await h.api(h.agent('child', '&view=history&cursor=20'));
  assert.deepEqual(earlier.body.turns.map(turn => turn.id), ['turn-0', 'turn-1', 'turn-2', 'turn-3']);
  const items = await h.api(h.agent('child', '&view=items&turnId=turn-23&cursor=' + encodeURIComponent(last.itemsNextCursor)));
  assert.deepEqual(items.body.items.map(entry => entry.item.id), ['opening', 'shell-0', 'shell-1']);
  const output = await h.api(h.agent('child', '&view=output&turnId=turn-23&itemId=shell-6'));
  assert.equal(output.body.text.length, 21_000);
  assert.equal((await h.api(h.agent('child', '&view=items'))).status, 400);
  assert.equal((await h.api(h.agent('child', '&view=invalid'))).status, 400);
  assert.equal(h.fake.calls('thread/resume').length + h.fake.calls('turn/start').length, 0);
});
