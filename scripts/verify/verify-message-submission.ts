// Standalone workspace send smoke test. Legacy fixed-renderer patch probes were
// retired with the physical renderer removal.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createNativeWorkbench } from '../../packages/host-server/src/server.ts';
import { createFakeCodex, fixtureThread, agentItem } from '../../test/helpers/fake-codex.ts';

const root = await mkdtemp('/tmp/yard-send-ui-');
const dataDir = join(root, 'data');
const output = resolve(process.env.AGENTS_SEND_EVIDENCE ?? '.local/message-submission');
await mkdir(dataDir, { recursive: true });
await mkdir(output, { recursive: true });
const fake = await createFakeCodex(root);
const threadId = '00000000-0000-4000-8000-000000000001';
const thread = fixtureThread(threadId, root, { name: 'Send fixture' });
thread.turns.push({ id: 'turn-1', status: 'inProgress', items: [] });
thread.status = { type: 'active', activeFlags: [] };
fake.threads.set(threadId, thread);
fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.164.0 (Linux)' }));
fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
fake.handlers.set('turn/start', params => {
  const turn = thread.turns.at(-1)!;
  const text = String((params.input as { text?: string }[])[0]?.text ?? '');
  const item = { ...agentItem('answer-' + Date.now(), 'Completed ' + text), phase: 'final_answer' as const };
  turn.items.push(item); turn.status = 'completed'; thread.status = { type: 'idle' };
  queueMicrotask(() => fake.broadcast({ method: 'turn/completed', params: { threadId, turn } }));
  return fake.defaultResult('turn/start', params);
});
const app = await createNativeWorkbench({ port: 0, dataDir, workspace: root, socketPath: fake.socketPath, codexHome: join(root, 'codex'),
  hostCatalog: { hosts: [], projects: [], assignments: {} } });
const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + threadId), { waitUntil: 'commit' });
  const editor = page.getByRole('textbox').last();
  await editor.waitFor({ timeout: 20_000 });
  await editor.fill('YARD_SEND_OK');
  await editor.press('Enter');
  await page.getByText('YARD_SEND_OK', { exact: true }).waitFor({ timeout: 20_000 });
  await page.screenshot({ path: join(output, 'standalone.png') });
  assert.equal((await fetch(app.url + '/api/status')).status, 200);
  console.log(JSON.stringify({ checks: ['standalone send'], errors: [], renderer: 'yard-source', ok: true }));
} finally {
  await browser.close(); await app.close(); await fake.close(); await rm(root, { recursive: true, force: true });
}
