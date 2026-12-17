import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { access, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { inflateSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';
import { createNativeWorkbench } from '../../packages/host-server/src/server.ts';
import type { SshHost } from '../../packages/host-server/src/hosts/ssh.ts';
import type { ObjectValue } from '@agent-yard/protocol';

// Build first, then hold /tmp/agents-workbench-heavy.lock for this entire process.
// Uses disposable real CLI backends, a loopback model provider and a private
// dataDir/port/profile; no account, shared daemon or registered host is used.
// --ssh additionally exercises one disposable conversation over an isolated SSH
// fixture backend.
// AGENTS_TEST_BASELINE_HOST can point to a saved pre-fix native-host.js to verify
// the original trusted-paste failure; this mode does not submit image turns.
// AGENTS_TEST_CHROMIUM and AGENTS_TEST_CONFIGURATION_SNAPSHOT are optional paths.
// AGENTS_TEST_CODEX_BIN selects the CLI executable (default: codex).
// AGENTS_TEST_MODEL selects an available fixture model without changing host configuration.
const project = resolve(import.meta.dirname, '../..');
const root = await mkdtemp('/tmp/aw-clipboard-ui-');
const dataDir = join(root, 'data');
const localWorkspace = dataDir;
const remoteId = 'remote-ssh-discovered:clipboard';
const remoteWorkspace = join(root, 'remote-workspace');
const useSsh = process.argv.includes('--ssh');
await mkdir(dataDir, { recursive: true });
const output = join(project, '.local', 'clipboard-evidence', String(Date.now()));
await mkdir(output, { recursive: true });
const onlyHost = process.argv.find(value => value.startsWith('--host='))?.slice('--host='.length);
const targets = [{ hostId: 'local', cwd: localWorkspace, projectId: localWorkspace },
  ...(useSsh ? [{ hostId: remoteId, cwd: remoteWorkspace, projectId: remoteWorkspace }] : [])]
  .filter(target => !onlyHost || target.hostId === onlyHost);
assert.ok(targets.length, 'No matching clipboard test host');
const fixtures: { hostId: string; cwd: string; projectId: string; threadId: string; connection: CodexConnection }[] = [];
const results: ObjectValue[] = [];
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined;
let browser: Browser | undefined;
let passed = false;

function pngSolidColor(dataUrl: string) {
  const prefix = 'data:image/png;base64,';
  assert.ok(dataUrl.startsWith(prefix), 'fixture model expected a PNG image');
  const png = Buffer.from(dataUrl.slice(prefix.length), 'base64');
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'fixture model expected a PNG signature');
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat: Buffer[] = [];
  for (let offset = 8; offset + 12 <= png.length;) {
    const length = png.readUInt32BE(offset), type = png.toString('ascii', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length); offset += 12 + length;
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]!; colorType = data[9]!; interlace = data[12]!; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
  }
  assert.equal(bitDepth, 8, 'fixture model expected an 8-bit PNG');
  assert.equal(interlace, 0, 'fixture model expected a non-interlaced PNG');
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  assert.ok(channels, 'fixture model expected an RGB or RGBA PNG');
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels, pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const row = pixels.subarray(y * stride, (y + 1) * stride), previous = y ? pixels.subarray((y - 1) * stride, y * stride) : undefined;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? row[x - channels]! : 0, up = previous ? previous[x]! : 0, upLeft = previous && x >= channels ? previous[x - channels]! : 0;
      const predictor = filter === 0 ? 0 : filter === 1 ? left : filter === 2 ? up : filter === 3 ? Math.floor((left + up) / 2) :
        filter === 4 ? (() => { const estimate = left + up - upLeft, a = Math.abs(estimate - left), b = Math.abs(estimate - up), c = Math.abs(estimate - upLeft);
          return a <= b && a <= c ? left : b <= c ? up : upLeft; })() : (() => { throw new Error('unsupported PNG filter ' + filter); })();
      row[x] = (source[x]! + predictor) & 255;
    }
  }
  const center = Math.floor(height / 2) * stride + Math.floor(width / 2) * channels;
  const [r, g, b] = [pixels[center]!, pixels[center + 1]!, pixels[center + 2]!];
  if (r > 180 && g < 80 && b < 80) return 'red';
  if (g > 180 && r < 80 && b < 80) return 'green';
  if (b > 180 && r < 80 && g < 80) return 'blue';
  throw new Error(`fixture model expected a solid red, green or blue image, got ${r},${g},${b}`);
}

let replies = 0;
const provider = createServer(async (request, response) => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  let body: { input?: unknown } = {};
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { input?: unknown }; } catch { /* fall back to the ready reply */ }
  const texts: string[] = [], images: string[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) { for (const item of value) visit(item); return; }
    if (!value || typeof value !== 'object') return;
    const item = value as Record<string, unknown>;
    if (item.type === 'input_text' && typeof item.text === 'string') texts.push(item.text);
    if (item.type === 'input_image' && typeof item.image_url === 'string') images.push(item.image_url);
    for (const [key, child] of Object.entries(item)) if (key !== 'image_url') visit(child);
  };
  visit(body.input);
  const reply = texts.join('\n').includes('Name the solid colors') ? images.map(pngSolidColor).join(', ') : 'CLIPBOARD_READY';
  const id = 'clipboard-response-' + ++replies;
  const item = { id: 'clipboard-message-' + replies, type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: reply, annotations: [] }] };
  response.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const [type, data] of [
    ['response.created', { response: { id, object: 'response', status: 'in_progress', output: [] } }],
    ['response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress' } }],
    ['response.output_item.done', { output_index: 0, item }],
    ['response.completed', { response: { id, object: 'response', status: 'completed', output: [item], usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }],
  ] as const) response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  response.end();
});
await new Promise<void>(done => provider.listen(0, '127.0.0.1', done));
const providerPort = (provider.address() as import('node:net').AddressInfo).port;
const backends: { home: string; socket: string; child: ReturnType<typeof spawn>; connection: CodexConnection; log: string }[] = [];

async function startBackend(name: string) {
  const home = join(root, name); await mkdir(home);
  await writeFile(join(home, 'config.toml'), `model="gpt-5.2-codex"\nmodel_provider="fixture"\napproval_policy="never"\nsandbox_mode="danger-full-access"\n[model_providers.fixture]\nname="Clipboard fixture"\nbase_url="http://127.0.0.1:${providerPort}/v1"\nwire_api="responses"\nrequires_openai_auth=false\n[features]\ncode_mode=false\n`);
  const socket = join(root, name + '.sock');
  const child = spawn(process.env.AGENTS_TEST_CODEX_BIN ?? 'codex', ['app-server', '--listen', 'unix://' + socket], {
    env: { PATH: process.env.PATH, CODEX_HOME: home, LANG: 'C.UTF-8' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const connection = new CodexConnection(socket), backend = { home, socket, child, connection, log: '' };
  backends.push(backend);
  child.stdout!.on('data', chunk => { backend.log += chunk; }); child.stderr!.on('data', chunk => { backend.log += chunk; });
  await until(async () => { try { await access(socket); return true; } catch { if (child.exitCode != null) throw new Error(backend.log); return false; } }, name + ' CLI socket');
  await connection.connect();
  return backend;
}

// The disposable remote backend shares this filesystem, so remote host file
// commands run through a local shell instead of SSH. Daemon RPC still uses a
// separate isolated CODEX_HOME and socket via the sshStream fixture below.
function localRemoteFileCommand(_host: SshHost, command: string, maxBytes: number, signal: AbortSignal, input?: Buffer) {
  return new Promise<Buffer>((done, reject) => {
    const child = spawn('/bin/sh', ['-c', `LC_ALL=C; export LC_ALL; ${command}`], {
      env: { ...process.env, HOME: root }, stdio: ['pipe', 'pipe', 'pipe'],
    });
    const chunks: Buffer[] = [], errors: Buffer[] = [];
    let size = 0, settled = false;
    const cleanup = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); };
    const fail = (error: Error) => { if (settled) return; settled = true; cleanup(); child.kill('SIGTERM'); reject(error); };
    const abort = () => fail(signal.reason instanceof Error ? signal.reason : new Error('remote file command aborted'));
    const timer = setTimeout(() => fail(new Error('remote file command timed out')), input ? 120_000 : 30_000);
    if (signal.aborted) abort(); else signal.addEventListener('abort', abort, { once: true });
    child.on('error', error => fail(error));
    child.stdout!.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) { fail(new Error('remote file response exceeded size limit')); return; }
      chunks.push(Buffer.from(chunk));
    });
    child.stderr!.on('data', chunk => { if (errors.length < 16) errors.push(Buffer.from(chunk)); });
    child.on('close', code => {
      if (settled) return;
      settled = true; cleanup();
      if (code !== 0) { reject(new Error('remote file command failed: ' + Buffer.concat(errors).toString().trim())); return; }
      done(Buffer.concat(chunks));
    });
    child.stdin!.on('error', () => {});
    child.stdin!.end(input);
  });
}

async function until(predicate: () => boolean | Promise<boolean>, label: string, timeout = 30000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { if (await predicate()) return; await delay(150); }
  throw new Error('Timed out: ' + label);
}
async function imageCount(page: Page) {
  return page.locator('img').evaluateAll(elements => elements.filter(image => image instanceof HTMLImageElement && image.naturalWidth === 80 && image.naturalHeight === 80).length);
}
async function copyImage(page: Page, color: string) {
  return page.evaluate(async color => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 80;
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = color; ctx.fillRect(0, 0, 80, 80);
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(value => resolve(value!), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return canvas.toDataURL();
  }, color);
}

try {
  if (process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT) await cp(process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT, join(dataDir, 'configuration-snapshot'), { recursive: true });
  const localBackend = await startBackend('local');
  const remoteBackend = useSsh ? await startBackend('remote') : undefined;
  if (remoteBackend) await mkdir(remoteWorkspace, { recursive: true });
  await writeFile(join(dataDir, 'projects.json'), JSON.stringify([{ path: localWorkspace, name: 'Clipboard acceptance fixture' }]));
  for (const target of targets) {
    const connection = (target.hostId === 'local' ? localBackend : remoteBackend!).connection;
    const { thread } = await connection.request('thread/start', { cwd: target.cwd, approvalPolicy: 'never', sandbox: 'read-only',
      ...(process.env.AGENTS_TEST_MODEL ? { model: process.env.AGENTS_TEST_MODEL } : {}), config: { model_reasoning_effort: 'low' } });
    fixtures.push({ ...target, threadId: thread.id, connection });
    await connection.request('thread/name/set', { threadId: thread.id, name: 'Clipboard acceptance fixture' });
    // A new thread has no persisted rollout until its first turn. Seed only
    // this disposable conversation so the native renderer can resume it.
    await connection.request('turn/start', { threadId: thread.id, input: [{ type: 'text', text: 'Reply exactly CLIPBOARD_READY. Do not use any tools.' }] });
    await until(async () => {
      const current = await connection.request('thread/read', { threadId: thread.id, includeTurns: true });
      const failed = current.thread.turns.find(turn => turn.status === 'failed');
      if (failed) throw new Error('Fixture initialization failed: ' + JSON.stringify(failed.error));
      return current.thread.turns.length > 0 && current.thread.turns.every((turn: { status: string }) => turn.status === 'completed');
    }, 'fixture initialization', 120000);
  }
  await writeFile(join(dataDir, 'yard-state.json'), JSON.stringify({ globals: {
    'thread-project-assignments': Object.fromEntries(fixtures.map(f => [f.threadId, f.hostId === 'local'
      ? { projectKind: 'local', projectId: f.projectId }
      : { projectKind: 'remote', projectId: f.projectId, hostId: f.hostId }])),
    'remote-connection-auto-connect-by-host-id': Object.fromEntries(fixtures.filter(f => f.hostId !== 'local').map(f => [f.hostId, true])),
  } }));
  const hostCatalog = remoteBackend ? {
    hosts: [{ hostId: remoteId, displayName: 'Clipboard SSH fixture', sshAlias: null, sshHost: '127.0.0.1', sshPort: null, identity: null }] as SshHost[],
    projects: [{ id: remoteWorkspace, hostId: remoteId, remotePath: remoteWorkspace, label: 'Clipboard acceptance fixture' }],
    assignments: {},
  } : { hosts: [], projects: [], assignments: {} };
  app = await createNativeWorkbench({ dataDir, workspace: localWorkspace, port: 0,
    codexHome: localBackend.home, socketPath: localBackend.socket, hostCatalog,
    remoteFileCommand: remoteBackend ? localRemoteFileCommand : undefined,
    sshStream: remoteBackend ? (_host, onPaths) => {
      onPaths?.({ homeDirectory: root, codexHome: remoteBackend.home });
      return createConnection(remoteBackend.socket);
    } : undefined,
    httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
  browser = await chromium.launch({ headless: true, ...(process.env.AGENTS_TEST_CHROMIUM ? { executablePath: process.env.AGENTS_TEST_CHROMIUM } : {}) });
  for (const [index, fixture] of fixtures.entries()) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    await page.addLocatorHandler(page.getByRole('button', { name: /^(Continue with current model|继续使用当前模型)$/ }), async button => { await button.click(); });
    if (process.env.AGENTS_TEST_BASELINE_HOST) {
      const baselineHost = await readFile(process.env.AGENTS_TEST_BASELINE_HOST, 'utf8');
      await page.route('**/native-host.js', route => route.fulfill({ contentType: 'text/javascript', body: baselineHost }));
    }
    const errors: string[] = [], calls: { hostId: string; method: string; params: ObjectValue }[] = [];
    const uploads: { fsPath: string }[] = [];
    const checks: string[] = [];
    const result: ObjectValue = { hostId: fixture.hostId, threadId: fixture.threadId, checks, errors };
    results.push(result);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().includes('/api/files/upload?') && response.ok()) void response.json().then(value => uploads.push(value));
    });
    await page.routeWebSocket('**/native-host', route => {
      const server = route.connectToServer();
      route.onMessage(raw => {
        const m = JSON.parse(String(raw));
        if (m.type === 'mcp-request') calls.push({ hostId: m.hostId ?? 'local', ...m.request });
        server.send(raw);
      });
      server.onMessage(raw => route.send(raw));
    });
    try {
      const url = app.url + '/?initialRoute=' + encodeURIComponent('/' + encodeURIComponent(fixture.hostId) + '/' + encodeURIComponent(fixture.threadId));
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.getByText('CLIPBOARD_READY', { exact: true }).waitFor({ timeout: 60000 });
      const editor = page.locator('.ProseMirror[contenteditable=true]').last();
      await editor.waitFor({ timeout: 60000 });
      await editor.click();
      await page.evaluate(() => {
        (window as unknown as { clipboardPastes: unknown[] }).clipboardPastes = [];
        document.addEventListener('paste', event => {
          const files = [...event.clipboardData!.files];
          const entry = { trusted: event.isTrusted, types: [...event.clipboardData!.types],
            files: files.map(f => ({ type: f.type, size: f.size, dataBase64: '' })) };
          (window as unknown as { clipboardPastes: unknown[] }).clipboardPastes.push(entry);
          void Promise.all(files.map(async (file, index) => {
            const bytes = new Uint8Array(await file.arrayBuffer());
            entry.files[index]!.dataBase64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
          }));
        }, true);
      });
      const red = await copyImage(page, '#ff0000');
      await editor.press('Control+V');
      if (process.env.AGENTS_TEST_BASELINE_HOST) {
        await until(() => errors.some(error => error.includes('persistImageFileToTemp')), 'baseline missing AppHost service');
        assert.equal(await imageCount(page), 0);
        result.pastes = await page.evaluate(() => (window as unknown as { clipboardPastes: unknown[] }).clipboardPastes);
        checks.push('baseline trusted Ctrl+V fails before thumbnail because fileAttachments service is absent');
        await page.screenshot({ path: join(output, `${index}-baseline.png`) });
        console.log(JSON.stringify(result));
        continue;
      }
      await until(async () => await imageCount(page) === 1 && uploads.length === 1, 'trusted paste thumbnail and staging upload');
      const pastes = await page.evaluate(() => (window as unknown as { clipboardPastes: { trusted: boolean; files: { dataBase64: string }[] }[] }).clipboardPastes);
      assert.ok(pastes.some(p => p.trusted)); result.pastes = pastes;
      // Chromium can re-encode a PNG when writing the OS clipboard. Fidelity
      // starts at the File delivered by the trusted paste event.
      const pastedBase64 = pastes.find(p => p.trusted)!.files[0]!.dataBase64;
      assert.ok(pastedBase64);
      assert.deepEqual(await readFile(uploads[0]!.fsPath), Buffer.from(pastedBase64, 'base64'));
      checks.push('real browser ClipboardItem write + trusted Ctrl+V; original thumbnail; exact staged PNG bytes');

      let expectedImages = 1;
      if (fixture.hostId === 'local') {
        // Chromium exposes one native ClipboardItem per write. Multiple file
        // items use an explicit DOM fixture, handled by the same native editor.
        await editor.evaluate(element => {
          const data = new DataTransfer();
          for (const color of ['#0000ff', '#00ff00']) {
            const canvas = document.createElement('canvas'); canvas.width = canvas.height = 80;
            const ctx = canvas.getContext('2d')!; ctx.fillStyle = color; ctx.fillRect(0, 0, 80, 80);
            const bytes = Uint8Array.from(atob(canvas.toDataURL().split(',')[1]!), c => c.charCodeAt(0));
            data.items.add(new File([bytes], 'image.png', { type: 'image/png' }));
          }
          element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
        });
        await until(async () => await imageCount(page) === 3 && uploads.length === 3, 'multiple image paste');
        assert.equal(new Set(uploads.map(u => u.fsPath)).size, 3);
        await page.evaluate(() => navigator.clipboard.writeText('CLIPBOARD_TEXT_COEXISTENCE '));
        await editor.press('Control+V');
        assert.match(await editor.innerText(), /CLIPBOARD_TEXT_COEXISTENCE/);
        // The official mixed text/image policy prefers non-filename text.
        await editor.evaluate((element, red) => {
          const data = new DataTransfer(); data.setData('text/plain', 'MIXED_TEXT_PRESERVED ');
          const bytes = Uint8Array.from(atob(red.split(',')[1]!), c => c.charCodeAt(0));
          data.items.add(new File([bytes], 'image.png', { type: 'image/png' }));
          element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
        }, red);
        assert.match(await editor.innerText(), /MIXED_TEXT_PRESERVED/);
        assert.equal(await imageCount(page), 3);
        checks.push('two images with equal filenames keep distinct attachments; text coexists; native mixed clipboard text preference retained');
        await page.route('**/api/files/uploads', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Clipboard acceptance upload failure' }) }));
        await copyImage(page, '#0000ff');
        await editor.press('Control+V');
        await page.getByText('image.png: Clipboard acceptance upload failure', { exact: true }).waitFor();
        const retryUpload = page.getByRole('button', { name: 'Retry upload image.png', exact: true });
        await retryUpload.waitFor();
        await until(async () => await imageCount(page) === 4, 'failed upload local preview thumbnail');
        await page.unroute('**/api/files/uploads');
        await retryUpload.click();
        await until(async () => uploads.length === 4, 'retried attachment upload');
        expectedImages = 4;
        checks.push('upload failure surfaces the original error and retry control; retry uploads the attachment before send');
      } else {
        const attachments = join(remoteBackend!.home, 'attachments');
        let remotePath = '';
        await until(async () => {
          const directories = await readdir(attachments).catch(() => [] as string[]);
          for (const directory of directories) {
            const target = join(attachments, directory, 'image.png');
            try { if ((await readFile(target)).equals(Buffer.from(pastedBase64, 'base64'))) { remotePath = target; return true; } } catch { /* attachment still being written */ }
          }
          return false;
        }, 'official SSH attachment transfer');
        result.remoteAttachmentPath = remotePath;
        assert.ok(remotePath.includes('/attachments/'));
        checks.push('official attachment manager copied exact local bytes to the selected SSH host');
      }
      // Allow the original queued persistence callback to apply localPath.
      await delay(500);
      await editor.fill(`Name the solid colors of the ${expectedImages} attached images in order, using English color names only. Do not call any tools.`);
      await page.screenshot({ path: join(output, `${index}-composer.png`) });
      await editor.press('Enter');
      await until(() => calls.some(c => c.method === 'turn/start'), 'original turn/start payload');
      const sent = calls.find(c => c.method === 'turn/start')!;
      assert.equal(sent.hostId, fixture.hostId);
      const input = sent.params.input as ObjectValue[];
      result.input = input;
      const images = input.filter(i => i.type === 'image' || i.type === 'localImage');
      assert.equal(images.length, expectedImages);
      if (fixture.hostId === 'local') {
        assert.equal(images.filter(i => i.type === 'localImage').length, expectedImages);
        assert.equal(images.filter(i => i.type === 'image').length, 0);
        for (const image of images.filter(i => i.type === 'localImage')) assert.ok(uploads.some(u => u.fsPath === image.path));
      } else {
        assert.ok(images.every(i => i.type === 'localImage' && i.path === result.remoteAttachmentPath));
        assert.ok(!JSON.stringify(input).includes(dataDir), 'remote input must never reference Web host staging paths');
      }
      let reply = '';
      await until(async () => {
        const response = await fixture.connection.request('thread/read', { threadId: fixture.threadId, includeTurns: true });
        const turns = response.thread.turns as { status: string; items: ObjectValue[] }[];
        reply = (turns.at(-1)?.items ?? []).filter(i => i.type === 'agentMessage').map(i => String(i.text)).join('\n');
        return turns.length > 1 && turns.every(t => t.status === 'completed');
      }, 'model completion', 120000);
      assert.match(reply.toLowerCase(), /red/);
      if (fixture.hostId === 'local') assert.match(reply.toLowerCase(), /blue[\s\S]*green[\s\S]*blue/);
      result.reply = reply;
      checks.push('unmodified official send payload reached model; model recognized fixture colors');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await until(async () => await imageCount(page) >= expectedImages, 'history images after page reload', 60000);
      await page.screenshot({ path: join(output, `${index}-history.png`) });
      checks.push('official history restores all image previews after reload');
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ hostId: fixture.hostId, checks, reply }));
    } catch (error) {
      result.failure = String(error);
      await page.screenshot({ path: join(output, `${index}-failure.png`) }).catch(() => {});
      console.error((await page.locator('body').innerText()).slice(-2200));
      throw error;
    } finally { await context.close(); }
  }
  passed = true;
} finally {
  await browser?.close();
  await app?.close();
  for (const fixture of fixtures) {
    try {
      const response = await fixture.connection.request('thread/read', { threadId: fixture.threadId, includeTurns: true });
      for (const turn of response.thread.turns) if (turn.status === 'inProgress') await fixture.connection.request('turn/interrupt', { threadId: fixture.threadId, turnId: turn.id });
      await fixture.connection.request('thread/archive', { threadId: fixture.threadId });
      const attachment = results.find(r => r.threadId === fixture.threadId)?.remoteAttachmentPath;
      if (typeof attachment === 'string') await fixture.connection.request('fs/remove', { path: dirname(attachment), recursive: true, force: true });
    } catch (error) { results.push({ hostId: fixture.hostId, cleanupError: String(error) }); }
    finally { fixture.connection.close(); }
  }
  await writeFile(join(output, 'result.json'), JSON.stringify({ passed, results }, null, 2));
  for (const backend of backends) {
    backend.connection.close();
    if (backend.child.exitCode === null && backend.child.signalCode === null) { backend.child.kill('SIGTERM'); await once(backend.child, 'exit'); }
  }
  await new Promise<void>(done => provider.close(() => done()));
  await writeFile(join(output, 'daemons.log'), backends.map(backend => `== ${backend.home} ==\n${backend.log}`).join('\n'));
  await rm(root, { recursive: true, force: true });
  console.log(JSON.stringify({ passed, evidence: output }));
}
