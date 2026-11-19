// Use disposable peers with the same thread, turn and request IDs on both hosts.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createNativeWorkbench } from '../src/native/server.ts';
import { parseWorkspaceThreadRoute, workspaceThreadRoute } from '../src/native/history-startup.ts';
import { record } from '../src/native/protocol.ts';
import { agentItem, createFakeCodex, fixtureThread, fixtureTurn } from '../test/fake-codex.ts';

const root = await mkdtemp('/tmp/yard-source-ssh-');
const localDir = join(root, 'local'), remoteDir = join(root, 'remote'), dataDir = join(root, 'data');
await Promise.all([localDir, remoteDir, dataDir].map(path => mkdir(path)));
const local = await createFakeCodex(localDir), remote = await createFakeCodex(remoteDir);
const threadId = '00000000-0000-4000-8000-000000000001';
const hostId = 'remote-ssh-discovered:source-fixture';
const host = { hostId, displayName: 'SSH fixture', sshAlias: 'fixture', sshHost: 'fixture.invalid', sshPort: null, identity: null };
const project = { id: 'ssh-fixture-project', hostId, label: 'SSH fixture project', remotePath: remoteDir };
const remoteRoute = workspaceThreadRoute(hostId, threadId);
const text = 'Test attachment on the selected host.\n';
const report = { localWorkspaceMs: 0, checks: [] as string[], errors: [] as string[] };
const output = resolve(process.env.AGENTS_SOURCE_SSH_EVIDENCE ?? '.local/source-workspace-ssh');
await mkdir(output, { recursive: true });
let allowRemote!: () => void;
const remoteGate = new Promise<void>(resolve => { allowRemote = resolve; });
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined;
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;

try {
  await writeFile(join(dataDir, 'native-state.json'), JSON.stringify({ globals: {
    'remote-connection-auto-connect-by-host-id': { [hostId]: true },
  } }));
  for (const [peer, cwd, name] of [[local, localDir, 'Local'], [remote, remoteDir, 'Remote']] as const) {
    peer.threads.set(threadId, fixtureThread(threadId, cwd, { name: name + ' thread', ...(peer === remote ? { projectId: project.id } : {}),
      turns: [fixtureTurn('saved-turn', [{ ...agentItem('answer', name + ' history on its own host'), phase: 'final_answer' }])] }));
    peer.handlers.set('initialize', async () => {
      if (peer === remote) await remoteGate;
      return { userAgent: 'codex-tui/0.169.1 (Linux)' };
    });
    peer.handlers.set('thread/turns/list', p => peer.defaultResult('thread/turns/list', { ...p, itemsView: 'full' }));
  }
  function fixturePath(value: unknown, directory = join(remoteDir, 'attachments')) {
    assert.equal(typeof value, 'string');
    const path = String(value), name = relative(directory, path);
    assert.ok(!name.startsWith('..'), 'the peer only accesses its own attachment store');
    return path;
  }
  const staging = (path: unknown) => fixturePath(path, join(dataDir, 'uploads'));
  local.handlers.set('fs/createDirectory', async p => { await mkdir(staging(p.path), { recursive: true }); return {}; });
  local.handlers.set('fs/getMetadata', async p => {
    const info = await stat(staging(p.path));
    return { isFile: info.isFile(), isDirectory: info.isDirectory(), modifiedAtMs: info.mtimeMs };
  });
  remote.handlers.set('fs/createDirectory', async p => { await mkdir(fixturePath(p.path), { recursive: p.recursive === true }); return {}; });
  remote.handlers.set('fs/writeFile', async p => {
    await writeFile(fixturePath(p.path), Buffer.from(String(p.dataBase64), 'base64'), { flag: 'wx' });
    return {};
  });
  app = await createNativeWorkbench({ port: 0, sourceWorkspace: true, dataDir, workspace: root,
    codexHome: localDir, socketPath: local.socketPath, hostCatalog: { hosts: [host], projects: [project], assignments: {} },
    sshStream: (_host, paths) => { paths?.({ homeDirectory: remoteDir, codexHome: remoteDir }); return createConnection(remote.socketPath); },
    remoteFileCommand: async () => { throw new Error('The fixture does not invoke SSH commands'); },
    httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
  browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
    join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  const editor = page.getByRole('textbox', { name: 'Work with Codex' });
  const sidebar = page.locator('#app-shell-sidebar');
  const localRow = sidebar.getByRole('button', { name: 'Local thread', exact: true });
  const projects = sidebar.locator('[data-app-action-sidebar-section-heading="Projects"]');
  const remoteRow = projects.getByRole('button', { name: 'Remote thread', exact: true });
  const back = page.getByRole('button', { name: 'Back', exact: true });
  const forward = page.getByRole('button', { name: 'Forward', exact: true });
  await page.goto(app.url + workspaceThreadRoute('local', threadId), { waitUntil: 'domcontentloaded' });
  await localRow.waitFor();
  await editor.waitFor();
  await page.getByText('Local history on its own host', { exact: true }).waitFor();
  await sidebar.getByRole('button', { name: 'Connecting…', exact: true }).waitFor();
  assert.equal(await remoteRow.count(), 0);
  report.localWorkspaceMs = await page.evaluate(() => new Promise<number>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now())))));
  assert.equal(await localRow.getAttribute('aria-current'), 'page');
  assert.ok(await back.isDisabled() && await forward.isDisabled());
  await editor.fill('local draft kept');
  report.checks.push('Local editor, history and sidebar work while remote initialization is held');
  allowRemote();
  await sidebar.getByRole('button', { name: project.label, exact: true }).waitFor();
  await remoteRow.click();
  await page.getByText('Remote history on its own host', { exact: true }).waitFor();
  assert.equal(await page.getByText('Local history on its own host', { exact: true }).count(), 0);
  assert.deepEqual(parseWorkspaceThreadRoute(new URL(page.url()).searchParams.get('initialRoute') ?? ''), { hostId, threadId });
  assert.equal(await editor.textContent(), '');
  await editor.fill('remote draft kept');
  await back.click();
  assert.equal(await editor.innerText(), 'local draft kept');
  await forward.click();
  assert.equal(await editor.innerText(), 'remote draft kept');
  assert.ok(await forward.isDisabled());
  await localRow.click();
  assert.equal(await editor.innerText(), 'local draft kept');
  await remoteRow.click();
  assert.equal(await editor.innerText(), 'remote draft kept');
  await page.reload();
  await page.getByText('Remote history on its own host', { exact: true }).waitFor();
  assert.equal(await editor.innerText(), 'remote draft kept');
  const legacyRoute = workspaceThreadRoute('local', threadId) + '?hostId=' + encodeURIComponent(hostId);
  await page.goto(app.url + '/?initialRoute=' + encodeURIComponent(legacyRoute), { waitUntil: 'domcontentloaded' });
  await page.getByText('Remote history on its own host', { exact: true }).waitFor();
  assert.equal(await editor.innerText(), 'remote draft kept');
  report.checks.push('Different persisted drafts for equal thread IDs, including reload and the legacy SSH link');

  await page.locator('input[type=file]').setInputFiles({ name: 'host.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  const uploaded = page.locator('.yard-source-attachment-download');
  const uploadError = page.locator('.yard-source-composer-error');
  await uploaded.or(uploadError).first().waitFor({ state: 'attached', timeout: 10_000 });
  if (await uploadError.count()) assert.fail((await uploadError.first().textContent()) ?? 'Attachment transfer failed');
  const transfer = await remote.waitForCall('fs/writeFile');
  const filePath = String(transfer?.params.path);
  assert.equal(await readFile(filePath, 'utf8'), text);
  const download = new URL((await page.locator('.yard-source-attachment-download').getAttribute('href'))!, app.url);
  assert.equal(download.searchParams.get('hostId'), hostId);
  assert.equal(download.searchParams.get('path'), filePath);
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  const sent = await remote.waitForCall('turn/start');
  assert.equal(sent?.params.threadId, threadId);
  const input = record((sent?.params.input as unknown[])[0]).text;
  assert.ok(typeof input === 'string' && input.includes(filePath) && input.includes('remote draft kept'));
  assert.equal(local.calls('turn/start').length, 0);
  assert.equal(local.calls('fs/writeFile').length, 0);
  report.checks.push('SSH attachment bytes, download URL and turn start are scoped to the same remote host');

  const turnId = remote.threads.get(threadId)!.turns.at(-1)!.id;
  const approval = (command: string) => ({ id: 71, method: 'item/commandExecution/requestApproval', params: {
    threadId, turnId, itemId: 'same-item', command, availableDecisions: ['accept', 'decline'],
  } });
  local.broadcast(approval('printf local-request'));
  remote.broadcast(approval('printf remote-request'));
  await page.getByText('printf remote-request', { exact: true }).waitFor();
  assert.equal(await page.getByText('printf local-request', { exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Deny', exact: true }).click();
  const reply = await remote.waitFor(message => message.id === 71 && record(message.result).decision === 'decline');
  assert.equal(record(reply.result).decision, 'decline');
  assert.ok(!local.messages.some(message => message.id === 71));
  remote.broadcast({ method: 'serverRequest/resolved', params: { threadId, requestId: 71 } });
  await page.getByText('printf remote-request', { exact: true }).waitFor({ state: 'hidden' });
  await localRow.click();
  await page.getByText('printf local-request', { exact: true }).waitFor();
  report.checks.push('Approval with the same numeric request ID reaches only its originating daemon');
  local.broadcast({ method: 'serverRequest/resolved', params: { threadId, requestId: 71 } });
  const completed = fixtureTurn('active-turn', [], 'completed');
  remote.threads.get(threadId)!.status = { type: 'idle' };
  remote.broadcast({ method: 'turn/completed', params: { threadId, turn: completed } });
  remote.broadcast({ method: 'thread/status/changed', params: { threadId, status: { type: 'idle' } } });

  const actions = page.getByRole('menu', { name: 'Chat actions' });
  await remoteRow.press('Shift+F10');
  await actions.getByRole('menuitem', { name: 'Rename', exact: true }).click();
  const title = page.getByRole('textbox', { name: 'Chat title', exact: true });
  const changed = 'Renamed on the remote host';
  await title.fill(changed);
  await title.press('Enter');
  const updated = projects.getByRole('button', { name: changed, exact: true });
  await updated.waitFor();
  assert.ok(remote.calls('thread/name/set').some(call => call.params.threadId === threadId && call.params.name === changed));
  assert.deepEqual(local.calls('thread/name/set'), []);
  assert.equal(local.threads.get(threadId)!.name, 'Local thread');
  await updated.press('Shift+F10');
  await actions.getByRole('menuitem', { name: 'Pin', exact: true }).click();
  const pinned = sidebar.getByRole('button', { name: changed, exact: true });
  await updated.waitFor({ state: 'hidden' });
  await pinned.waitFor();
  assert.equal(await pinned.count(), 1);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await pinned.waitFor();
  assert.equal(await updated.count(), 0);
  await pinned.press('Shift+F10');
  await actions.getByRole('menuitem', { name: 'Unpin', exact: true }).click();
  await updated.waitFor();
  await updated.press('Shift+F10');
  await actions.getByRole('menuitem', { name: 'Archive', exact: true }).click();
  await updated.waitFor({ state: 'hidden' });
  assert.equal(await pinned.count(), 0);
  assert.ok(remote.archived.has(threadId));
  assert.ok(!local.archived.has(threadId));
  assert.deepEqual(local.calls('thread/archive'), []);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await localRow.waitFor();
  await sidebar.getByRole('button', { name: project.label, exact: true }).waitFor();
  assert.equal(await pinned.count(), 0);
  report.checks.push('Remote project history, rename, durable pin and unpin, and archive do not write to the local thread with the same ID');
  assert.deepEqual(report.errors, []);
} finally {
  allowRemote();
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser?.close();
  await app?.close();
  await remote.close();
  await local.close();
  await rm(root, { recursive: true, force: true });
}
console.log(JSON.stringify(report));
