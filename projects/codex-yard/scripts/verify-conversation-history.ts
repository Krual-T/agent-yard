// Use the shared heavy-browser lock; all conversation and account data is synthetic.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { rendererRoot } from '../lib/app-resources.ts';
import { createNativeWorkbench } from '../src/native/server.ts';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn, itemEntry } from '../test/fake-codex.ts';

const root = await mkdtemp('/tmp/yard-history-');
const baseline = process.argv.includes('--baseline');
const output = resolve(process.env.AGENTS_HISTORY_EVIDENCE ?? '.local/conversation-history', baseline ? 'before' : 'after');
await mkdir(output, { recursive: true });
await mkdir(join(root, 'data'));
await writeFile(join(root, 'data/projects.json'), JSON.stringify([{ name: 'History fixture', path: root }]));
const fake = await createFakeCodex(root);
const ids = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'];
for (const [index, id] of ids.entries()) {
  fake.threads.set(id, fixtureThread(id, root, { name: index ? 'Switch history fixture' : 'Large history fixture',
    preview: 'History fixture question', updatedAt: 1_700_000_001 - index,
    path: join(root, id + '.jsonl'), turns: Array.from({ length: 12 }, (_, i) => fixtureTurn(`${index}-turn-${i}`, [
      { id: `${index}-user-${i}`, type: 'userMessage', content: [{ type: 'text', text: `Question ${index}/${i}`, text_elements: [] }] },
      ...Array.from({ length: index === 1 && i === 11 ? 105 : 12 }, (_, j) => commandItem(`${index}-command-${i}-${j}`,
        'Synthetic activity output\n'.repeat(index === 1 && i === 11 ? 1 : 4096), root)),
      agentItem(`${index}-answer-${i}`, `History response ${index}/${i}`),
    ])) }));
}
fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.164.0 (Linux)' }));
fake.handlers.set('getAuthStatus', () => ({ authMethod: 'apikey', authToken: null, requiresOpenaiAuth: false }));
fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
const gates = new Map<string, () => void>();
const released = new Set<string>();
for (const method of ['model/list', 'mcpServerStatus/list', 'thread/resume']) {
  const gate = new Promise<void>(resolve => gates.set(method, () => { released.add(method); resolve(); }));
  fake.handlers.set(method, async params => {
    await gate;
    const result = fake.defaultResult(method, params);
    return method === 'thread/resume' ? { ...result as object, turnsBackwardsCursor: '0', itemsBackwardsCursor: '0' } : result;
  });
}
fake.handlers.set('thread/turns/list', params => {
  const turns = [...fake.threads.get(String(params.threadId))!.turns];
  if (params.sortDirection !== 'asc') turns.reverse();
  const offset = Number(params.cursor ?? 0), limit = Number(params.limit ?? 5);
  return { data: turns.slice(offset, offset + limit).map(turn => ({ ...turn,
    items: params.itemsView === 'notLoaded' ? [] : params.itemsView === 'summary'
      ? turn.items.filter(item => item.type === 'userMessage' || item.type === 'agentMessage') : turn.items,
    itemsView: params.itemsView ?? 'full',
  })), nextCursor: offset + limit < turns.length ? String(offset + limit) : null, backwardsCursor: null };
});
fake.handlers.set('thread/items/list', params => {
  const turns = fake.threads.get(String(params.threadId))!.turns;
  const turn = turns.find(turn => turn.id === params.turnId)!;
  const items = [...turn.items];
  if (params.sortDirection !== 'asc') items.reverse();
  const offset = Number(params.cursor ?? 0), limit = Number(params.limit ?? 100);
  return { data: items.slice(offset, offset + limit).map(item => itemEntry(turn.id, item)),
    nextCursor: offset + limit < items.length ? String(offset + limit) : null };
});
const app = await createNativeWorkbench({ port: 0, dataDir: join(root, 'data'), workspace: root,
  socketPath: fake.socketPath, codexHome: join(root, 'codex'),
  hostCatalog: { hosts: [], projects: [], assignments: {} }, httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'),
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [], checks: string[] = [], wire: Record<string, unknown>[] = [];
const pending = new Map<string, { at: number; method: string }>();
const start = performance.now();
const report: Record<string, unknown> = { baseline, renderer: '26.1013.40934', backend: 'synthetic 0.164.0', checks, errors, wire };
page.on('pageerror', error => errors.push(error.message));
page.on('websocket', socket => {
  socket.on('framesent', frame => {
    const value = JSON.parse(String(frame.payload));
    if (value.request) {
      pending.set(String(value.request.id), { at: performance.now(), method: value.request.method });
      wire.push({ at: Math.round(performance.now() - start), method: value.request.method, params: value.request.params });
    }
  });
  socket.on('framereceived', frame => {
    const value = JSON.parse(String(frame.payload));
    if (value.type !== 'mcp-response') return;
    const request = pending.get(String(value.message.id));
    if (request) wire.push({ method: request.method, responseAt: Math.round(performance.now() - start),
      ms: Math.round(performance.now() - request.at), bytes: Buffer.byteLength(String(frame.payload)), error: value.message.error });
  });
});
try {
  if (baseline) await page.route('**/assets/app-initial-a68277f60b93.js', async route => {
    await route.fulfill({ contentType: 'text/javascript', body: await readFile(join(rendererRoot, 'assets/app-initial-a68277f60b93.js')) });
  });
  await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + ids[0]), { waitUntil: 'commit' });
  // Model catalog, MCP status and runtime restore remain deliberately pending.
  // First persisted messages must be readable before those services return.
  await fake.waitFor(message => message.method === 'thread/read', 30000);
  const first = page.getByText('History response 0/11', { exact: true });
  let visibleWhileBlocked = false;
  try { await first.waitFor({ timeout: baseline ? 4000 : 12000 }); visibleWhileBlocked = true; } catch { /* reported below */ }
  report.visibleWhileBlocked = visibleWhileBlocked;
  report.beforeReleaseMs = Math.round(performance.now() - start);
  report.blockedHistoryCalls = fake.calls('thread/items/list').length;
  if (!baseline) {
    assert.equal(visibleWhileBlocked, true, 'messages must display before model/MCP/resume finish');
    assert.equal(released.size, 0);
    assert.equal(fake.calls('thread/items/list').length, 0, 'no eager tool output');
    checks.push('Latest messages display while model, MCP and runtime resume requests remain pending');
  }
  for (const release of gates.values()) release();
  await first.waitFor({ timeout: 30000 });
  report.firstHistoryMs = Math.round(performance.now() - start);
  await page.waitForTimeout(1500);
  report.initialHistoryCalls = fake.messages.filter(message => message.method?.startsWith('thread/') && /\/(turns|items)\/list$/.test(message.method)).length;
  report.initialToolReads = fake.calls('thread/items/list').length;
  await page.screenshot({ path: join(output, 'initial.png') });
  if (!baseline) {
    assert.equal(fake.calls('thread/items/list').length, 0, 'resuming must not drain tool output');
    assert.ok(fake.calls('thread/turns/list').length <= 2, 'first page should be reused across resume');
    checks.push('Resume reuses the initial bounded page without draining older turns or activity');
    await page.locator('[data-app-action-sidebar-thread-row]').filter({ hasText: 'Switch history fixture' }).first().click();
    const switched = performance.now();
    await page.getByText('History response 1/11', { exact: true }).waitFor({ timeout: 10000 });
    report.switchMs = Math.round(performance.now() - switched);
    checks.push('Same-page sidebar switching renders the selected conversation');
    await page.screenshot({ path: join(output, 'switched.png') });
    await page.getByRole('button', { name: '查看完整过程', exact: true }).last().click();
    await fake.waitFor(message => message.method === 'thread/items/list' && message.params.turnId === '1-turn-11');
    await page.getByRole('button', { name: 'Ran commands', exact: true }).last().waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: '查看完整过程', exact: true }).last().click();
    await fake.waitFor(message => message.method === 'thread/items/list' && message.params.turnId === '1-turn-11' && message.params.cursor != null);
    await page.waitForTimeout(200);
    assert.equal(await page.getByRole('button', { name: '查看完整过程', exact: true }).count(), 2);
    assert.ok(await page.getByText('History response 1/11', { exact: true }).isVisible());
    checks.push('Opening one turn reads its original tool activity and preserves its answer');
    await page.mouse.move(800, 300);
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(0, -20000);
      await page.waitForTimeout(400);
    }
    await page.getByText('History response 1/0', { exact: true }).waitFor({ timeout: 10000 });
    assert.ok(fake.calls('thread/turns/list').some(message => message.params.cursor != null));
    checks.push('Scrolling upward retrieves older messages through their original cursors');
    await writeFile(join(output, 'conversation.txt'), await page.locator('body').ariaSnapshot());
  }
  assert.deepEqual(errors, []);
  report.ok = true;
} catch (error) {
  report.ok = false; report.failure = String(error);
  await page.screenshot({ path: join(output, 'failure.png') });
  await writeFile(join(output, 'failure.txt'), await page.locator('body').ariaSnapshot());
  throw error;
} finally {
  for (const release of gates.values()) release();
  await writeFile(join(output, 'result.json'), JSON.stringify(report, null, 2));
  await browser.close(); await app.close(); await fake.close(); await rm(root, { recursive: true, force: true });
  console.log(JSON.stringify({ ...report, wire: undefined }));
}
