import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cp, mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { homedir, hostname } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import type { Browser, Page, WebSocketRoute } from 'playwright-core';
import { CodexConnection } from '../lib/codex.mjs';
import { createNativeWorkbench } from '../src/native/server.ts';
import { loadHostCatalog } from '../src/native/hosts.ts';
import { createSshProxyStream, sshArguments } from '../src/native/ssh.ts';
import type { TerminalEvent } from '../src/native/terminal-protocol.ts';

// Run the complete service/browser lifecycle under /tmp/agents-workbench-heavy.lock.
// All keyboard input and output use the original renderer and real PTYs.
// Only disposable test threads and their own shells are opened or closed.
// After build: AGENTS_TEST_CHROMIUM=/path/to/chrome
// AGENTS_TEST_CONFIGURATION_SNAPSHOT=/path/to/configuration-snapshot
// flock /tmp/agents-workbench-heavy.lock npm run test:terminal:ui -- --ssh
// Omit --ssh for local only. The snapshot is an optional read-only bootstrap.
// --project=<registered project id> selects one project for a targeted rerun.
const project = resolve(import.meta.dirname, '..');
const workspace = resolve(project, '../..');
const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex');
const catalog = await loadHostCatalog(codexHome);
const projectFilter = process.argv.find(value => value.startsWith('--project='))?.slice('--project='.length);
const targets = [{ hostId: 'local', cwd: workspace, projectId: workspace },
  ...(process.argv.includes('--ssh') ? catalog.projects.map(item => ({ hostId: item.hostId, cwd: item.remotePath, projectId: item.id })) : [])]
  .filter(target => !projectFilter || target.projectId === projectFilter);
assert.ok(targets.length, 'No matching registered terminal project');
const output = join(project, '.local', 'terminal-evidence', String(Date.now()));
await mkdir(output, { recursive: true });
const dataDir = await mkdtemp('/tmp/aw-tui-');
if (process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT) await cp(process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT, join(dataDir, 'configuration-snapshot'), { recursive: true });
await writeFile(join(dataDir, 'projects.json'), JSON.stringify([{ path: workspace, name: 'Terminal UI fixture' }]));
const connections = new Map<string, CodexConnection>();
const fixtures: { hostId: string; threadId: string; turnId: string; cwd: string; expectedHost: string; expectedCwd: string; projectId: string; connectionError?: string }[] = [];
const results: unknown[] = [];
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined;
let browser: Browser | undefined;

async function until(predicate: () => boolean | Promise<boolean>, label: string, timeout = 30000) {
  const deadline = Date.now() + timeout;
  while (!await predicate()) { if (Date.now() >= deadline) throw Error('Terminal UI timed out: ' + label); await delay(50); }
}
async function openTerminal(page: Page) {
  // The original + button opens a browser on left click and a tab menu on right click.
  await page.getByRole('button', { name: '新建标签页', exact: true }).first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: /^终端/ }).click();
  await page.locator('[data-codex-terminal] .xterm-helper-textarea').waitFor({ state: 'attached', timeout: 30000 });
}
async function running(fixture: typeof fixtures[number], pid: number) {
  const host = catalog.hosts.find(host => host.hostId === fixture.hostId);
  if (host) {
    const result = await promisify(execFile)('ssh', [...sshArguments(host), `ps -p ${pid} -o stat= || true`], { encoding: 'utf8', timeout: 15000 });
    return /^(?!Z)\S/m.test(result.stdout.trim());
  }
  try { const status = await readFile(`/proc/${pid}/stat`, 'utf8'); return status.slice(status.lastIndexOf(')') + 2)[0] !== 'Z'; }
  catch (error) { if (['ENOENT', 'ESRCH'].includes((error as NodeJS.ErrnoException).code ?? '')) return false; throw error; }
}

try {
  for (const target of targets) {
    const host = catalog.hosts.find(host => host.hostId === target.hostId);
    const quotedCwd = "'" + target.cwd.replaceAll("'", "'\\''") + "'";
    const [expectedHost, expectedCwd] = host
      ? (await promisify(execFile)('ssh', [...sshArguments(host), `hostname; cd -- ${quotedCwd} && pwd -P`], { encoding: 'utf8', timeout: 15000 })).stdout.trim().split('\n')
      : [hostname(), await realpath(target.cwd)];
    assert.ok(expectedHost && expectedCwd, 'The selected host must resolve its project directory');
    const fixture: typeof fixtures[number] = { ...target, threadId: '', turnId: '', expectedHost, expectedCwd };
    fixtures.push(fixture);
    let connection = connections.get(target.hostId);
    if (!connection) {
      connection = new CodexConnection(host ? '' : join(codexHome, 'app-server-control', 'app-server-control.sock'), host
        ? { createConnection: () => createSshProxyStream(host), connectTimeout: 20000 } : { cwd: workspace });
      connections.set(target.hostId, connection);
      try { await connection.connect(); }
      catch (error) {
        if (!host) throw error;
        fixture.connectionError = String(error);
        console.log('Using project home without a Codex conversation:', target.hostId, fixture.connectionError);
        continue;
      }
    }
    const { thread } = await connection.request('thread/start', { cwd: target.cwd, approvalPolicy: 'never', sandbox: 'read-only' });
    fixture.threadId = thread.id;
    await connection.request('thread/name/set', { threadId: thread.id, name: 'Terminal UI fixture' });
    const { turn } = await connection.request('turn/start', { threadId: thread.id, input: [{ type: 'text', text: 'Reply exactly TERMINAL_FIXTURE_OK. Do not use any tools.' }] });
    fixture.turnId = turn.id;
  }
  const assignments = Object.fromEntries(fixtures.filter(fixture => fixture.threadId).map(fixture => [fixture.threadId, fixture.hostId === 'local'
    ? { projectKind: 'local', projectId: fixture.projectId }
    : { projectKind: 'remote', projectId: fixture.projectId, hostId: fixture.hostId }]));
  await writeFile(join(dataDir, 'native-state.json'), JSON.stringify({ globals: { 'thread-project-assignments': assignments,
    'remote-connection-auto-connect-by-host-id': Object.fromEntries(fixtures.filter(fixture => fixture.hostId !== 'local').map(fixture => [fixture.hostId, true])) } }));
  app = await createNativeWorkbench({ dataDir, port: 0, workspace });
  browser = await chromium.launch({ headless: true, ...(process.env.AGENTS_TEST_CHROMIUM ? { executablePath: process.env.AGENTS_TEST_CHROMIUM } : {}) });
  for (const [index, fixture] of fixtures.entries()) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const events: { at: number; event: TerminalEvent }[] = [], requests: { operation: string; args: any[] }[] = [], errors: string[] = [];
    const sockets: { page: WebSocketRoute; server: WebSocketRoute; connected: boolean }[] = [];
    const checks: string[] = [];
    const result = { ...fixture, checks, requests, events, errors };
    results.push(result);
    page.on('pageerror', error => errors.push(error.message));
    await page.routeWebSocket('**/native-host', route => {
      const socket = { page: route, server: route.connectToServer(), connected: false };
      sockets.push(socket);
      route.onMessage(raw => {
        const message = JSON.parse(String(raw));
        if (message.type === 'fetch' && message.url?.endsWith('/terminal')) requests.push(JSON.parse(message.body));
        socket.server.send(raw);
      });
      socket.server.onMessage(raw => {
        const message = JSON.parse(String(raw));
        if (message.type === 'terminal-event') events.push({ at: Date.now(), event: message.event });
        if (message.type === 'codex-app-server-connection-changed' && message.hostId === 'local' && message.state === 'connected') socket.connected = true;
        route.send(raw);
      });
    });
    const terminal = page.locator('[data-codex-terminal] .xterm-helper-textarea');
    const text = () => events.map(({ event }) => event.type === 'data' ? event.data : '').join('');
    const waitText = (value: string) => until(() => text().includes(value + '\r\n'), value);
    async function command(value: string) { await terminal.focus(); await page.keyboard.insertText(value); await page.keyboard.press('Enter'); }
    async function checkTarget(label: string) {
      await command(`printf '${label}_HOST=%s\\n${label}_CWD=%s\\n' "$(hostname)" "$(pwd -P)"`);
      await waitText(label + '_HOST=' + fixture.expectedHost);
      await waitText(label + '_CWD=' + fixture.expectedCwd);
    }
    async function pid(label: string) {
      await command(`printf '${label}=%s\\n' "$$"`);
      await until(() => new RegExp(label + '=\\d+').test(text()), label);
      return Number(new RegExp(label + '=(\\d+)').exec(text())![1]);
    }
    async function stopped(processId: number) { await until(async () => !await running(fixture, processId), 'process must exit: ' + processId); }
    async function ready() {
      if (fixture.threadId) await page.getByText('TERMINAL_FIXTURE_OK', { exact: true }).waitFor({ timeout: 90000 });
      else {
        const project = catalog.projects.find(project => project.id === fixture.projectId)!;
        await page.getByRole('button', { name: `在 ${project.label} 中开始新聊天`, exact: true }).click({ timeout: 30000 });
        await page.locator('[contenteditable="true"]').first().waitFor();
      }
    }
    try {
      await page.goto(app.url + '/?initialRoute=' + encodeURIComponent(fixture.threadId ? '/local/' + fixture.threadId : '/'), { waitUntil: 'domcontentloaded', timeout: 90000 });
      await ready();
      await openTerminal(page);
      await until(() => events.some(({ event }) => event.type === 'attached'), 'initial attach');
      await checkTarget('TW');
      const originalPid = await pid('TW_PID');
      checks.push('original tab menu, host, cwd and real shell PID');
      console.log('Terminal UI opened:', fixture.hostId, fixture.cwd);
      await command(`printf 'TW_LINE_A\\nTW_LINE_B\\n'; for i in 1 2 3; do printf 'TW_TICK_%s\\n' "$i"; sleep .4; done`);
      await waitText('TW_TICK_1');
      await page.screenshot({ path: join(output, `${index}-stream-first.png`) });
      await waitText('TW_TICK_3');
      assert.ok(text().includes('TW_LINE_A\r\nTW_LINE_B\r\n'));
      const first = events.find(({ event }) => event.type === 'data' && event.data.includes('TW_TICK_1\r\n'))!;
      const last = events.find(({ event }) => event.type === 'data' && event.data.includes('TW_TICK_3\r\n'))!;
      assert.ok(last.at - first.at >= 400, 'stream output must arrive over time');
      await command(`printf 'TW_RUNNING\\n'; sleep 60`);
      await waitText('TW_RUNNING');
      await page.keyboard.press('Control+c');
      await command(`printf 'TW_INTERRUPTED\\n'`);
      await waitText('TW_INTERRUPTED');
      const previous = requests.filter(request => request.operation === 'resize').at(-1);
      await page.setViewportSize({ width: 1100, height: 800 });
      await until(() => requests.filter(request => request.operation === 'resize').at(-1) !== previous, 'resize request');
      const size = requests.filter(request => request.operation === 'resize').at(-1)!;
      await command(`printf 'TW_SIZE=%s\\n' "$(stty size)"`);
      await waitText(`TW_SIZE=${size.args[2]} ${size.args[1]}`);
      checks.push('multiline input/output, continuous output over time, Ctrl+C and actual PTY dimensions');
      await page.getByRole('button', { name: '隐藏标签页', exact: true }).click();
      await page.getByRole('button', { name: '显示标签页', exact: true }).click();
      assert.equal(await pid('TW_SAME'), originalPid);
      assert.equal(requests.filter(request => request.operation === 'create').length, 1);
      checks.push('hide/reveal preserves one shell');
      await page.screenshot({ path: join(output, `${index}-terminal.png`) });
      await command(`sleep 60 & printf 'TW_CHILD=%s\\n' "$!"`);
      await until(() => /TW_CHILD=\d+/.test(text()), 'background child PID');
      const child = Number(/TW_CHILD=(\d+)/.exec(text())![1]);
      await page.locator('[data-app-shell-tab-close-button]').last().click();
      await stopped(originalPid);
      await stopped(child);
      await openTerminal(page);
      const reopenedPid = await pid('TW_REOPEN');
      assert.notEqual(reopenedPid, originalPid);
      await checkTarget('TW_REOPEN');
      checks.push('tab close reaps shell and child; reopening creates a new shell');
      await command('exit');
      await stopped(reopenedPid);
      await terminal.waitFor({ state: 'detached' });
      await openTerminal(page);
      const beforeRefreshPid = await pid('TW_BEFORE_REFRESH');
      await command(`printf 'TW_ONCE\\n'`);
      await waitText('TW_ONCE');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready();
      await stopped(beforeRefreshPid);
      if (await terminal.count() === 0) await openTerminal(page);
      const afterRefreshPid = await pid('TW_AFTER_REFRESH');
      assert.notEqual(afterRefreshPid, beforeRefreshPid);
      await checkTarget('TW_REFRESH');
      assert.equal(text().split('TW_ONCE\r\n').length - 1, 1);
      checks.push('shell exit, refresh cleanup and no input replay');
      const createCount = requests.filter(request => request.operation === 'create').length;
      const socketCount = sockets.length, socket = sockets.at(-1)!;
      await Promise.all([socket.page.close({ code: 1012, reason: 'isolated terminal reconnect test' }), socket.server.close()]);
      await stopped(afterRefreshPid);
      await until(() => sockets.length > socketCount && sockets.at(-1)!.connected, 'host reconnect');
      assert.equal(requests.filter(request => request.operation === 'create').length, createCount);
      await page.keyboard.press('Control+Backquote');
      await terminal.waitFor({ state: 'attached' });
      const shortcutPid = await pid('TW_AFTER_RECONNECT');
      assert.notEqual(shortcutPid, afterRefreshPid);
      await checkTarget('TW_RECONNECT');
      await page.keyboard.press('Control+Backquote');
      assert.equal(await pid('TW_SHORTCUT_SAME'), shortcutPid);
      assert.equal(requests.filter(request => request.operation === 'create').length, createCount + 1);
      checks.push('connection loss reaps the old shell; reconnect waits for an explicit new terminal');
      checks.push('Ctrl+Backquote uses the original bottom panel and repeated opens reuse one shell');
      await page.screenshot({ path: join(output, `${index}-reconnected.png`) });
      assert.deepEqual(errors, []);
      console.log('Terminal UI verified:', fixture.hostId, fixture.cwd);
    } catch (error) {
      errors.push(String(error));
      await page.screenshot({ path: join(output, `${index}-failure.png`) }).catch(() => {});
      console.error('Terminal UI failure:', (await page.locator('body').innerText()).slice(-1500));
      console.error('Buttons:', (await page.getByRole('button').evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')))).slice(-15));
      throw error;
    } finally {
      await context.close();
      await writeFile(join(output, 'verified.json'), JSON.stringify({ dataDir, results }, null, 2));
    }
  }
  console.log(JSON.stringify({ verified: fixtures.length, output, dataDir }));
} finally {
  await browser?.close();
  await app?.close();
  for (const fixture of fixtures) {
    if (!fixture.threadId) continue;
    const connection = connections.get(fixture.hostId)!;
    if (fixture.turnId) await connection.request('turn/interrupt', { threadId: fixture.threadId, turnId: fixture.turnId }).catch(() => {});
    await connection.request('thread/archive', { threadId: fixture.threadId }).catch(error => console.error('Fixture cleanup:', error.message));
  }
  for (const connection of connections.values()) connection.close();
}
