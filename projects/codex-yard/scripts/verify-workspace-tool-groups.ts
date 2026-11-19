// Disposable App Server fixture; run under /tmp/agents-workbench-heavy.lock.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, type Locator } from 'playwright-core';
import { createNativeWorkbench } from '../src/native/server.ts';
import type { ThreadItemSummary } from '../lib/codex-protocol.ts';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn } from '../test/fake-codex.ts';

const source = process.argv.includes('--source');
const narrow = process.argv.includes('--narrow');
const dark = process.argv.includes('--dark');
const preview = process.argv.includes('--preview');
assert.ok(!preview || source, 'Preview requires --source.');
const output = resolve(process.env.AGENTS_TOOL_GROUP_EVIDENCE ?? '.local/workspace-tool-groups');
const root = await mkdtemp('/tmp/yard-tool-groups-');
const dataDir = join(root, 'data');
await mkdir(dataDir);
await mkdir(output, { recursive: true });
await writeFile(join(dataDir, 'projects.json'), JSON.stringify([{ name: 'Tool fixture', path: root }]));
const fake = await createFakeCodex(root);
const mainId = '00000000-0000-4000-8000-000000000001';
const childId = '00000000-0000-4000-8000-000000000123';
const seedAnswer = 'Saved tool fixture.';
const earlier = { ...agentItem('seed-answer', seedAnswer), phase: 'final_answer' };
const thread = fixtureThread(mainId, root, { name: 'Mixed tool fixture', path: join(root, mainId + '.jsonl'),
  turns: [fixtureTurn('fixture-seed', [earlier])] });
fake.threads.set(mainId, thread);
const child = fixtureThread(childId, root, { name: 'Atlas', parentThreadId: mainId, agentNickname: 'Atlas', agentRole: 'explorer',
  source: { subAgent: { thread_spawn: { parent_thread_id: mainId } } },
  path: join(root, childId + '.jsonl'), turns: [fixtureTurn('child-seed', [
    { id: 'child-prompt', type: 'userMessage', content: [{ type: 'text', text: 'Review the sample table.', text_elements: [] }] },
    { ...agentItem('child-answer', 'The child checked both rows.'), phase: 'final_answer' },
  ])] });
fake.threads.set(childId, child);
fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.169.1 (Linux)' }));
fake.handlers.set('getAuthStatus', () => ({ authMethod: 'apikey', authToken: null, requiresOpenaiAuth: false }));
fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
fake.handlers.set('thread/resume', params => ({ ...fake.defaultResult('thread/resume', params) as object,
  turnsBackwardsCursor: '0', itemsBackwardsCursor: '0' }));
fake.handlers.set('thread/turns/list', params => {
  const turns = [...fake.threads.get(String(params.threadId))!.turns];
  if (params.sortDirection !== 'asc') turns.reverse();
  const offset = Number(params.cursor ?? 0), limit = Number(params.limit ?? 5);
  return { data: turns.slice(offset, offset + limit).map(turn => ({ ...turn, itemsView: params.itemsView ?? 'full',
    items: params.itemsView === 'notLoaded' ? [] : params.itemsView === 'summary'
      ? turn.items.filter(item => item.type === 'userMessage' || item.type === 'agentMessage' && item.phase !== 'commentary') : turn.items,
  })), nextCursor: offset + limit < turns.length ? String(offset + limit) : null, backwardsCursor: null };
});
const app = await createNativeWorkbench({ port: 0, dataDir, workspace: root, socketPath: fake.socketPath,
  codexHome: join(root, 'codex'), sourceWorkspace: source, hostCatalog: { hosts: [], projects: [], assignments: {} },
  httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
  join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: narrow ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  hasTouch: narrow, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
page.setDefaultTimeout(8_000);
const errors: string[] = [];
page.on('pageerror', error => errors.push(error.message));
const transcript = page.getByRole('region', { name: 'Conversation', exact: true });
const snapshots: string[] = [];
async function snapshot(name: string) {
  await page.screenshot({ path: join(output, name + '.png'), animations: 'disabled', caret: 'hide' });
  await writeFile(join(output, name + '.aria.txt'), await transcript.ariaSnapshot());
  snapshots.push(name);
}
async function assertOrder(rows: Locator[]) {
  const positions = await Promise.all(rows.map(async row => (await row.boundingBox())?.y));
  assert.ok(positions.every((y, index) => typeof y === 'number' && (index === 0 || y > positions[index - 1]!)),
    'Timeline order: ' + positions.join(', '));
}

try {
  const route = '/local/' + mainId;
  const url = app.url + '/?initialRoute=' + encodeURIComponent(route);
  await page.goto(url, { waitUntil: 'commit' });
  await page.getByText(seedAnswer, { exact: true }).waitFor({ timeout: 25_000 });
  if (!source) await fake.waitForCall('thread/resume');
  const editor = page.getByRole('textbox', { name: 'Work with Codex', exact: true }).first();
  await editor.fill('Inspect the tool fixture.');
  await page.getByRole('button', { name: /^Send(?: message)?$/, exact: true }).click();
  await fake.waitForCall('turn/start');
  const turn = thread.turns.at(-1)!;
  assert.equal(turn.status, 'inProgress');
  const turnId = turn.id;
  const notify = (method: string, params: Record<string, unknown>) =>
    fake.broadcast({ method, params: { threadId: mainId, turnId, ...params } });
  const finish = (item: ThreadItemSummary) => {
    notify('item/started', { item });
    notify('item/completed', { item });
    turn.items.push(item);
  };
  const say = (id: string, text: string, phase: string) => finish({ ...agentItem(id, text), phase });
  await page.locator('[data-user-message-bubble]').getByText('Inspect the tool fixture.', { exact: true }).waitFor();
  notify('thread/status/changed', { status: thread.status });

  const read = { ...commandItem('read-a', 'Header and two rows', root), command: 'cat sample.md',
    commandActions: [{ type: 'read', command: 'cat sample.md', name: 'sample.md', path: join(root, 'sample.md') }] };
  say('intro', 'Reading the sample and checking the tools.', 'commentary');
  finish(read);
  const command = { ...commandItem('run-b', 'Sample check passed', root), command: 'fixture-check' };
  const mcp = { id: 'mcp-a', type: 'mcpToolCall', server: 'fixture', tool: 'inspect_sample', status: 'completed',
    arguments: { sample: 2 }, result: { content: [{ type: 'text', text: 'MCP inspected two rows.' }], structuredContent: { ready: true } }, error: null };
  const dynamic = { id: 'dynamic-a', type: 'dynamicToolCall', namespace: 'fixture_tools', tool: 'verify_sample',
    status: 'failed', success: false, arguments: { template: 'sample' }, contentItems: [{ type: 'inputText', text: 'Fixture verification failed.' }] };
  finish(command);
  notify('item/started', { item: { ...mcp, status: 'inProgress', result: null } });
  notify('item/mcpToolCall/progress', { itemId: mcp.id, message: 'Comparing rows' });
  await transcript.getByText('Reading the sample and checking the tools.', { exact: true }).waitFor();
  const running = transcript.getByRole('button', { name: 'Inspect sample', exact: true }).first();
  await running.waitFor();
  assert.equal(await transcript.getByRole('button', { name: /^Used Fixture integration/ }).count(), 0);
  await snapshot('mixed-running');
  if (!narrow) {
    await running.hover();
    await snapshot('mixed-running-hover');
  }
  await running.click();
  await transcript.getByRole('button', { name: 'Ran fixture-check', exact: true }).waitFor();
  await snapshot('mixed-running-open');
  if (source) {
    await transcript.getByRole('button', { name: 'Inspect sample', exact: true }).last().click();
    await transcript.getByRole('status').filter({ hasText: 'Comparing rows' }).waitFor();
  }
  notify('item/completed', { item: mcp }); turn.items.push(mcp);
  finish(dynamic);
  finish({ id: 'search-a', type: 'webSearch', query: 'fixture sample reference',
    action: { type: 'search', query: 'fixture sample reference', queries: ['fixture sample reference'] }, results: null });
  say('delegate', 'The main tools are done; handing off the check.', 'commentary');
  const delegated = transcript.getByText('The main tools are done; handing off the check.', { exact: true });
  await delegated.waitFor();
  const group = transcript.getByRole('button', { name: /^Used Fixture integration.*read files.*ran a command.*searched the web.*verify sample/i });
  await group.waitFor();
  if (source) {
    assert.equal(await group.getAttribute('aria-expanded'), 'true', 'Changing the active caption preserves the disclosure.');
    await transcript.getByText('MCP inspected two rows.', { exact: true }).waitFor();
    const verify = transcript.getByRole('button', { name: 'Verify sample', exact: true });
    await verify.click();
    await transcript.getByText('Fixture verification failed.', { exact: true }).waitFor();
    await snapshot('tool-result-detail');
    await verify.click();
    await transcript.getByRole('button', { name: 'Inspect sample', exact: true }).click();
  }
  if (await group.getAttribute('aria-expanded') !== 'true') await group.click();
  await transcript.getByText('Searched the web for fixture sample reference', { exact: true }).waitFor();
  await snapshot('mixed-finished-open');
  await group.click();
  await assertOrder([transcript.getByText('Reading the sample and checking the tools.', { exact: true }), group, delegated]);
  await snapshot('mixed-finished');

  const agent = { id: 'agent-a', type: 'collabAgentToolCall', tool: 'spawnAgent', senderThreadId: mainId,
    status: 'completed', receiverThreadIds: [childId], prompt: 'Review the sample table.',
    agentsStates: { [childId]: { status: 'running', message: null } }, model: 'fixture-model', reasoningEffort: 'medium' };
  finish(agent);
  const wait = { ...agent, id: 'agent-wait', tool: 'wait', status: 'inProgress', prompt: null };
  notify('item/started', { item: wait });
  say('partial-answer', 'The sample contains two rows.', 'partial_answer');
  const partial = transcript.getByText('The sample contains two rows.', { exact: true });
  const created = transcript.getByRole('button', { name: 'Created an agent', exact: true });
  await partial.waitFor();
  await created.waitFor();
  await assertOrder([delegated, created, partial]);
  await snapshot('agent-waiting');
  const finalWait = { ...wait, status: 'completed', agentsStates: { [childId]: { status: 'completed', message: 'Both rows checked.' } } };
  notify('item/completed', { item: finalWait }); turn.items.push(finalWait);
  say('last-progress', 'The child check finished.', 'commentary');
  finish({ ...command, id: 'last-command', command: 'fixture-final-check', aggregatedOutput: 'Final sample check passed' });
  say('end', 'The tool fixture is complete.', 'final_answer');
  const answer = transcript.getByText('The tool fixture is complete.', { exact: true });
  await answer.waitFor();
  await assertOrder([partial, transcript.getByText('The child check finished.', { exact: true }), answer]);
  await snapshot('before-completion');
  turn.status = 'completed';
  turn.durationMs = 42_000;
  thread.status = { type: 'idle' };
  notify('turn/completed', { turn });
  notify('thread/status/changed', { status: thread.status });
  const work = transcript.getByRole('button', { name: 'Worked for 42s', exact: true });
  await work.waitFor();
  await partial.waitFor({ state: 'hidden' });
  assert.ok(await answer.isVisible());
  await snapshot('completed');
  await work.scrollIntoViewIfNeeded();
  const beforeOpen = (await work.boundingBox())!.y;
  await work.click();
  await delegated.waitFor();
  await partial.waitFor();
  if (source) assert.ok(Math.abs((await work.boundingBox())!.y - beforeOpen) <= 1, 'Opening Work keeps the reading position.');
  await snapshot('work-open');
  const reads = () => fake.calls('thread/items/list').filter(call => call.params.threadId === mainId && call.params.turnId === turnId).length;
  const beforeReload = reads();
  await page.reload({ waitUntil: 'commit' });
  await answer.waitFor({ timeout: 25_000 });
  await work.waitFor();
  if (source) assert.equal(reads(), beforeReload, 'Closed historical activity is not fetched eagerly.');
  await work.click();
  await partial.waitFor();
  if (source) assert.ok(reads() > beforeReload, 'Reopening reads the persisted, complete timeline.');
  await assertOrder([delegated, created, partial, answer]);
  await snapshot('history-reopened');

  const name = transcript.getByRole('button', { name: 'Atlas', exact: true });
  await editor.fill('Keep this draft in the parent.');
  await name.click();
  const childTranscript = page.getByText('The child checked both rows.', { exact: true });
  await childTranscript.waitFor();
  await writeFile(join(output, 'agent-pane.aria.txt'), await page.locator('body').ariaSnapshot());
  await page.screenshot({ path: join(output, 'agent-pane.png'), animations: 'disabled', caret: 'hide' });
  snapshots.push('agent-pane');
  if (source) {
    await page.getByRole('button', { name: 'Close tab', exact: true }).click();
    await answer.waitFor();
    assert.equal(await editor.innerText(), 'Keep this draft in the parent.');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, 'Workspace has no horizontal scroll on the test viewport.');
  }
  assert.deepEqual(errors, []);
  if (preview) {
    console.log('PREVIEW_URL=' + url);
    await delay(45 * 60_000);
  }
} catch (error) {
  await snapshot('error').catch(() => {});
  throw error;
} finally {
  await writeFile(join(output, 'report.json'), JSON.stringify({ renderer: source ? 'React/TypeScript' : '26.1013.40934',
    backend: 'fixture on 0.169.1 protocol', snapshots, errors }, null, 2) + '\n');
  await browser.close();
  await app.close();
  await fake.close();
  await rm(root, { recursive: true, force: true });
}
