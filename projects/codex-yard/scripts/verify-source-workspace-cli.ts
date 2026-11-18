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
import type { SidebarProject } from '../src/native/backend-sidebar-state.ts';
import { createCliResponsesFixture } from './cli-responses-fixture.ts';

const root = await mkdtemp('/tmp/yard-source-cli-');
const answer = 'Confirmed reply from the isolated CLI.';
const seedAnswer = 'Persisted history from the isolated CLI.';
const prompt = 'Check the source workspace round trip.';
const projectPrompt = 'Start a conversation in the isolated project.';
const projectlessPrompt = 'Start an independent conversation.';
const projectAnswer = 'Project conversation confirmed.';
const projectlessAnswer = 'Independent conversation confirmed.';
const projectName = 'Isolated workspace project';
const interruptPrompt = 'Test the stop control on the current turn.';
const interruptPrefix = 'Reply before interruption';
const reentryPrompt = 'Start from the other CLI connection.';
const reentryPrefix = 'Reply after conversation attachment';
const reentryAnswer = reentryPrefix + ' and navigation.';
function responseGate() {
  let release!: () => void;
  const promise = new Promise<void>(resolve => { release = resolve; });
  return { promise, release };
}
const existingStream = responseGate();
const projectStream = responseGate();
const interruptStream = responseGate();
const reentryStart = responseGate();
const reentryEnd = responseGate();
const firstAnswer = 'Confirmed reply';
const firstProjectAnswer = 'Project conversation';
const output = resolve(process.env.AGENTS_SOURCE_WORKSPACE_EVIDENCE ?? '.local/workspace-source-cli');
try {
  const codexHome = join(root, 'codex'), dataDir = join(root, 'data'), workspace = join(root, 'workspace');
  await Promise.all([mkdir(codexHome), mkdir(dataDir), mkdir(workspace), mkdir(output, { recursive: true })]);
  const provider = await createCliResponsesFixture(body => {
    if (body.includes(reentryPrompt)) return { text: reentryAnswer, wait: reentryStart.promise,
      split: { offset: reentryPrefix.length, wait: reentryEnd.promise } };
    if (body.includes(interruptPrompt)) return { text: interruptPrefix + ' that must not complete.',
      split: { offset: interruptPrefix.length, wait: interruptStream.promise } };
    if (body.includes(projectPrompt)) return { text: projectAnswer, split: { offset: firstProjectAnswer.length, wait: projectStream.promise } };
    if (body.includes(projectlessPrompt)) return { text: projectlessAnswer };
    if (body.includes(prompt)) return { text: answer, split: { offset: firstAnswer.length, wait: existingStream.promise } };
    return { text: seedAnswer };
  });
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
        const { project } = await app.control.request<{ project: SidebarProject }>('project/create', {
          name: projectName, roots: [{ path: workspace }], idempotencyKey: 'yard-source-cli-project',
        }, { mutating: true });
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
          const submitted: Record<string, unknown>[] = [];
          const interrupted: Record<string, unknown>[] = [];
          const reattached = responseGate();
          let pendingResume: unknown;
          let verifyResume = false;
          page.on('websocket', socket => {
            socket.on('framereceived', frame => {
              const event = record(JSON.parse(String(frame.payload)));
              if (event.type === 'mcp-response' && record(event.message).error) failedRequests.push(event.message);
              if (pendingResume && event.type === 'mcp-response' && record(event.message).id === pendingResume &&
                  !record(event.message).error) reattached.release();
            });
            socket.on('framesent', frame => {
              const event = record(JSON.parse(String(frame.payload)));
              const request = record(event.request);
              if (request.method === 'turn/start') submitted.push(record(request.params));
              if (request.method === 'turn/interrupt') interrupted.push(record(request.params));
              if (verifyResume && request.method === 'thread/resume' && record(request.params).threadId === thread.id) pendingResume = request.id;
            });
          });
          const editor = page.locator('[data-codex-composer="true"][contenteditable="true"]');
          const send = page.getByRole('button', { name: 'Send message' });
          async function seeStreaming(prefix: string, full: string, release: () => void) {
            const active = page.locator('[data-turn-status="inProgress"]').getByText(prefix, { exact: true });
            await active.waitFor({ timeout: 12_000 });
            assert.equal(await page.getByText(full, { exact: true }).count(), 0);
            release();
            const done = page.locator('[data-turn-status="completed"]').getByText(full, { exact: true });
            await done.waitFor({ timeout: 12_000 });
            assert.equal(await page.getByText(full, { exact: true }).count(), 1);
          }
          async function verifyNewConversation(text: string, expectedReply: string, projectId?: string) {
            await editor.fill(text);
            await send.click({ timeout: 10_000 });
            if (projectId) await seeStreaming(firstProjectAnswer, expectedReply, projectStream.release);
            else await page.getByText(expectedReply, { exact: true }).waitFor({ timeout: 20_000 });
            const route = new URL(page.url()).searchParams.get('initialRoute');
            assert.ok(route?.startsWith('/local/'));
            const threadId = route!.slice('/local/'.length);
            assert.notEqual(threadId, thread.id);
            const { thread: started } = await app.control.request('thread/read', { threadId, includeTurns: false });
            assert.equal(started.projectId ?? null, projectId ?? null);
            if (projectId) assert.equal(started.cwd, workspace);
            else assert.ok(started.cwd.startsWith(join(dataDir, 'workspaces') + '/chat-'), started.cwd);
            const { sandbox, approvalPolicy } = await app.control.request('thread/resume', { threadId, excludeTurns: true }, { mutating: true });
            assert.equal(sandbox?.type, 'readOnly');
            assert.equal(approvalPolicy, 'on-request');
            assert.equal(await editor.textContent(), '');
            return threadId;
          }
          try {
            await page.goto(app.url + '/local/' + thread.id, { waitUntil: 'commit' });
            await page.getByText(seedAnswer, { exact: true }).waitFor({ timeout: 10000 });
            await editor.fill(prompt);
            await editor.press('Enter');
            await seeStreaming(firstAnswer, answer, existingStream.release);
            assert.equal(provider.requests, 2);
            await page.getByRole('button', { name: 'New chat', exact: true }).click();
            await page.getByRole('button', { name: 'Choose project', exact: true }).click();
            const menu = page.locator('[popover]:popover-open');
            await menu.getByRole('button', { name: projectName, exact: true }).click();
            await verifyNewConversation(projectPrompt, projectAnswer, project.id);
            await page.getByRole('button', { name: 'New chat', exact: true }).click();
            assert.equal(await editor.textContent(), '');
            await page.locator('[data-composer-navigation-target="workspace-project"]').click();
            await menu.getByRole('button', { name: 'No project', exact: true }).click();
            const projectlessId = await verifyNewConversation(projectlessPrompt, projectlessAnswer);
            await editor.fill(interruptPrompt);
            await editor.press('Shift+Enter');
            await page.keyboard.insertText('Second line');
            const cdp = await page.context().newCDPSession(page);
            await cdp.send('Input.imeSetComposition', { text: 'zhongwen', selectionStart: 8, selectionEnd: 8 });
            await editor.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true });
            await page.keyboard.insertText('\u4e2d\u6587');
            await cdp.detach();
            await editor.press('Enter');
            await page.locator('[data-turn-status="inProgress"]').getByText(interruptPrefix, { exact: true }).waitFor({ timeout: 12_000 });
            assert.equal(submitted.length, 4);
            assert.deepEqual(submitted.at(-1)?.input, [{ type: 'text', text: interruptPrompt + '\nSecond line\u4e2d\u6587', text_elements: [] }]);
            await editor.fill('Retain this next draft while stopping.');
            await page.getByRole('button', { name: 'Stop generating' }).click();
            await page.locator('[data-turn-status="interrupted"]').waitFor({ timeout: 12_000 });
            assert.equal(interrupted.length, 1);
            assert.equal(interrupted[0]?.threadId, submitted.at(-1)?.threadId);
            assert.equal(typeof interrupted[0]?.turnId, 'string');
            assert.equal(await editor.textContent(), 'Retain this next draft while stopping.');
            interruptStream.release();
            const external = await app.control.request('turn/start', { threadId: thread.id,
              input: [{ type: 'text', text: reentryPrompt, text_elements: [] }] }, { mutating: true });
            const select = (id: string) => page.locator('[data-app-action-sidebar-thread-id="local:' + id + '"]').first().click();
            verifyResume = true;
            await select(thread.id);
            await Promise.race([reattached.promise, delay(12_000, undefined, { ref: false }).then(() => {
              throw new Error('The renderer did not attach to the running CLI thread.');
            })]);
            reentryStart.release();
            await page.locator('[data-turn-status="inProgress"]').getByText(reentryPrefix, { exact: true }).waitFor({ timeout: 12_000 });
            await select(projectlessId);
            await page.getByText(projectlessAnswer, { exact: true }).waitFor({ timeout: 12_000 });
            assert.equal(await page.getByText(reentryPrefix, { exact: true }).count(), 0);
            reentryEnd.release();
            for (let attempts = 0; attempts < 40; attempts++) {
              const latest = await app.control.request<Page<TurnSummary>>('thread/turns/list', { threadId: thread.id,
                sortDirection: 'desc', itemsView: 'summary', limit: 1 });
              if (latest.data[0]?.id === external.turn.id && latest.data[0]?.status === 'completed') break;
              assert.ok(attempts < 39, 'The external turn must persist.');
              await delay(250);
            }
            assert.equal(await page.getByText(reentryAnswer, { exact: true }).count(), 0);
            assert.equal(await editor.textContent(), 'Retain this next draft while stopping.');
            await select(thread.id);
            await page.locator('[data-turn-status="completed"]').getByText(reentryAnswer, { exact: true }).waitFor({ timeout: 12_000 });
          } catch (error) {
            await writeFile(join(output, 'failure.json'), JSON.stringify({ errors, failedRequests, text: await page.locator('body').innerText() }, null, 2));
            throw error;
          }
          assert.equal(provider.requests, 6);
          const history = await app.control.request<Page<TurnSummary>>('thread/turns/list', { threadId: thread.id, sortDirection: 'desc', itemsView: 'summary', limit: 2 });
          assert.equal(history.data.length, 2);
          assert.equal(history.data[0]?.status, 'completed');
          assert.ok(history.data[1]?.items.some(item => item.type === 'agentMessage' && item.text === answer));
          assert.deepEqual(errors, []);
          const report = { cli: app.control.server?.userAgent, permission: sandbox.type, approvalPolicy,
            result: 'Existing, project and independent sends. Verified gated streaming, IME and newline, scoped interruption, active CLI attachment and isolated navigation.', errors };
          await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
          console.log(JSON.stringify(report));
        } finally {
          existingStream.release();
          projectStream.release();
          interruptStream.release();
          reentryStart.release();
          reentryEnd.release();
          await browser.close();
        }
      } finally { await app.close(); }
    } finally {
      if (daemon.pid && daemon.exitCode === null && daemon.signalCode === null) {
        const exited = once(daemon, 'exit');
        daemon.kill();
        await exited;
      }
    }
  } finally {
    existingStream.release();
    projectStream.release();
    interruptStream.release();
    reentryStart.release();
    reentryEnd.release();
    await new Promise<void>(resolve => provider.server.close(() => resolve()));
  }
} finally { await rm(root, { recursive: true, force: true }); }
