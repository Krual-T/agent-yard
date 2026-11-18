// Real CLI, throwaway Codex home, and a loopback Responses provider.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { createNativeWorkbench } from '../src/native/server.ts';
import type { Page, RpcMessage, TurnSummary } from '../lib/codex-protocol.ts';
import { record } from '../src/native/protocol.ts';
import { createCliResponsesFixture } from './cli-responses-fixture.ts';

const root = await mkdtemp('/tmp/yard-source-cli-');
const answer = 'Confirmed reply from the isolated CLI.';
const seedAnswer = 'Persisted history from the isolated CLI.';
const prompt = 'Check the source workspace round trip.';
const output = resolve(process.env.AGENTS_SOURCE_WORKSPACE_EVIDENCE ?? '.local/workspace-source-cli');
try {
  const codexHome = join(root, 'codex'), dataDir = join(root, 'data'), workspace = join(root, 'workspace');
  await Promise.all([mkdir(codexHome), mkdir(dataDir), mkdir(workspace), mkdir(output, { recursive: true })]);
  const provider = await createCliResponsesFixture(body => ({ text: body.includes(prompt) ? answer : seedAnswer }));
  try {
    await writeFile(join(codexHome, 'config.toml'), [
      'model = "gpt-5.2-codex"', 'model_provider = "fixture"', 'approval_policy = "on-request"',
      'sandbox_mode = "read-only"', '[model_providers.fixture]', 'name = "Source Workspace Fixture"',
      'base_url = "http://127.0.0.1:' + provider.port + '/v1"', 'wire_api = "responses"', 'requires_openai_auth = false',
    ].join('\n'), { mode: 0o600 });
    const socketPath = join(root, 'backend.sock');
    const daemon = spawn(process.env.AGENTS_TEST_CODEX_BIN ?? 'codex', ['app-server', '--listen', 'unix://' + socketPath], {
      env: { PATH: process.env.PATH, CODEX_HOME: codexHome, HOME: root, LANG: 'C.UTF-8' }, stdio: ['ignore', 'ignore', 'pipe'],
    });
    let log = '', spawnError: Error | undefined;
    daemon.on('error', error => { spawnError = error; });
    daemon.stderr.on('data', chunk => { log += chunk; });
    try {
      for (let ticks = 0; ticks < 100; ticks++) {
        if (spawnError) throw spawnError;
        if (daemon.exitCode !== null || daemon.signalCode !== null) throw new Error(log || 'The fixture CLI exited.');
        try { await access(socketPath); break; } catch {
          if (ticks === 99) throw new Error(log || 'The fixture CLI socket did not appear.');
          await delay(100);
        }
      }
      const app = await createNativeWorkbench({ port: 0, publicOrigin: '', dataDir, codexHome, workspace, socketPath, sourceWorkspace: true,
        hostCatalog: { hosts: [], projects: [], assignments: {} }, httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
      try {
        const { thread, sandbox, approvalPolicy } = await app.control.request('thread/start', { cwd: workspace, historyMode: 'paginated' }, { mutating: true });
        assert.equal(sandbox?.type, 'readOnly');
        assert.equal(approvalPolicy, 'on-request');
        const seeded = new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => { app.control.off('message', listener); reject(new Error('Seed turn timed out.')); }, 20_000);
          function listener(message: RpcMessage) {
            const params = record(message.params);
            if (message.method !== 'turn/completed' || params.threadId !== thread.id) return;
            clearTimeout(timer);
            app.control.off('message', listener);
            if (record(params.turn).status === 'completed') resolve();
            else reject(new Error(JSON.stringify(params.turn)));
          }
          app.control.on('message', listener);
        });
        await Promise.all([seeded, app.control.request('turn/start', { threadId: thread.id,
          input: [{ type: 'text', text: 'Prepare an existing conversation.', text_elements: [] }],
        }, { mutating: true })]);
        const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
          join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'),
        headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
        try {
          const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
          const errors: string[] = [];
          page.on('pageerror', error => errors.push(error.message));
          const failedRequests: unknown[] = [];
          page.on('websocket', socket => socket.on('framereceived', frame => {
            const event = record(JSON.parse(String(frame.payload)));
            if (event.type === 'mcp-response' && record(event.message).error) failedRequests.push(event.message);
          }));
          const editor = page.locator('[data-codex-composer="true"][contenteditable="true"]');
          try {
            await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + thread.id), { waitUntil: 'commit' });
            await page.getByText(seedAnswer, { exact: true }).waitFor({ timeout: 10000 });
            await editor.fill(prompt);
            await page.getByRole('button', { name: 'Send message' }).click({ timeout: 10000 });
            await page.getByText(answer, { exact: true }).waitFor({ timeout: 20000 });
          } catch (error) {
            await writeFile(join(output, 'failure.json'), JSON.stringify({ errors, failedRequests, text: await page.locator('body').innerText() }, null, 2));
            throw error;
          }
          assert.equal(await editor.textContent(), '');
          assert.equal(provider.requests, 2);
          const history = await app.control.request<Page<TurnSummary>>('thread/turns/list', { threadId: thread.id, sortDirection: 'desc', itemsView: 'summary', limit: 2 });
          assert.equal(history.data.length, 2);
          assert.equal(history.data[0]?.status, 'completed');
          assert.ok(history.data[0]?.items.some(item => item.type === 'agentMessage' && item.text === answer));
          assert.deepEqual(errors, []);
          const report = { cli: app.control.server?.userAgent, permission: sandbox.type, approvalPolicy,
            result: 'One user-initiated request, completed reply rendered, draft cleared after acknowledgement', errors };
          await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
          console.log(JSON.stringify(report));
        } finally { await browser.close(); }
      } finally { await app.close(); }
    } finally {
      if (daemon.pid && daemon.exitCode === null && daemon.signalCode === null) {
        const exited = once(daemon, 'exit');
        daemon.kill();
        await exited;
      }
    }
  } finally { await new Promise<void>(resolve => provider.server.close(() => resolve())); }
} finally { await rm(root, { recursive: true, force: true }); }
