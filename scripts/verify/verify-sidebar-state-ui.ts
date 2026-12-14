// Standalone sidebar smoke test. Legacy renderer parity assertions were
// removed with the physical renderer.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createNativeWorkbench } from '../../packages/host-server/src/server.ts';
import { createFakeCodex, fixtureThread } from '../../test/helpers/fake-codex.ts';
const root = await mkdtemp('/tmp/yard-sidebar-ui-');
const dataDir = join(root, 'data');
const output = resolve(process.env.AGENTS_SIDEBAR_STATE_EVIDENCE ?? '.local/sidebar-state-ui-verification');
await mkdir(dataDir, { recursive: true }); await mkdir(output, { recursive: true });
const fake = await createFakeCodex(root); const id = '00000000-0000-4000-8000-000000000188';
fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.164.0 (Linux)' }));
fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
fake.threads.set(id, fixtureThread(id, root, { name: 'Native section member' }));
const app = await createNativeWorkbench({ port: 0, dataDir, workspace: root, socketPath: fake.socketPath, codexHome: join(root, 'codex'), hostCatalog: { hosts: [], projects: [], assignments: {} } });
const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try { const page = await browser.newPage(); await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + id), { waitUntil: 'commit' }); await page.getByLabel('Native section member', { exact: true }).waitFor({ timeout: 20_000 }); await page.screenshot({ path: join(output, 'standalone.png') }); assert.equal((await fetch(app.url + '/api/status')).status, 200); console.log('Sidebar state evidence: ' + output); } finally { await browser.close(); await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); }
