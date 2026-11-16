// Isolated CLI, scripted local model and Chromium. Web Push envelopes are
// decrypted by a local receiver and delivered through Chrome's test protocol;
// no personal chats, browser profiles or live push subscriptions are touched.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createECDH, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { access, cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import type { Browser, CDPSession } from 'playwright-core';
import { createNativeWorkbench } from '../src/native/server.ts';
import type { BrowserNotification } from '../src/native/notifications.ts';

const root = await mkdtemp('/tmp/yard-notifications-cli-'), codexHome = join(root, 'codex'), dataDir = join(root, 'data');
const output = resolve(process.env.AGENTS_NOTIFICATIONS_EVIDENCE ?? '.local/browser-notifications');
await Promise.all([mkdir(codexHome), mkdir(dataDir), mkdir(output, { recursive: true })]);
if (process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT) await cp(process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT, join(dataDir, 'configuration-snapshot'), { recursive: true });
const require = createRequire(import.meta.url);
const ece = require(require.resolve('http_ece', { paths: [dirname(require.resolve('web-push'))] })) as { decrypt(body: Buffer, options: object): Buffer };
const receiver = createECDH('prime256v1'); receiver.generateKeys(); const auth = randomBytes(16);
const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/isolated-ui-fixture', keys: {
  p256dh: receiver.getPublicKey().toString('base64url'), auth: auth.toString('base64url'),
} };
let release: (() => void) | undefined;
let modelCalls = 0;
const provider = createServer(async (request, response) => {
  let body = ''; for await (const chunk of request) body += chunk;
  if (body.includes('DELAYED_PUSH_FIXTURE')) await new Promise<void>(resolve => { release = resolve; });
  const id = 'notification-response-' + ++modelCalls, item = { id: 'notification-message-' + modelCalls, type: 'message', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: 'NOTIFICATION_FIXTURE_OK', annotations: [] }] };
  response.writeHead(200, { 'Content-Type': 'text/event-stream' });
  for (const [type, data] of [
    ['response.created', { response: { id, object: 'response', status: 'in_progress', output: [] } }],
    ['response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress' } }],
    ['response.output_item.done', { output_index: 0, item }],
    ['response.completed', { response: { id, object: 'response', status: 'completed', output: [item], usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }],
  ] as const) response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  response.end();
});
await new Promise<void>(resolve => provider.listen(0, '127.0.0.1', resolve));
const modelPort = (provider.address() as import('node:net').AddressInfo).port;
await writeFile(join(codexHome, 'config.toml'), `model = "gpt-5.2-codex"\nmodel_provider = "fixture"\napproval_policy = "never"\nsandbox_mode = "read-only"\n[model_providers.fixture]\nname = "Notification fixture"\nbase_url = "http://127.0.0.1:${modelPort}/v1"\nwire_api = "responses"\nrequires_openai_auth = false\n[features]\ncode_mode = false\n`);
const socketPath = join(root, 'backend.sock');
const child = spawn(process.env.AGENTS_TEST_CODEX_BIN ?? 'codex', ['app-server', '--listen', 'unix://' + socketPath], {
  env: { PATH: process.env.PATH, CODEX_HOME: codexHome, LANG: 'C.UTF-8' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let backendLog = ''; child.stdout.on('data', chunk => { backendLog += chunk; }); child.stderr.on('data', chunk => { backendLog += chunk; });
let startupError: Error | undefined; child.on('error', error => { startupError = error; });
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined, browser: Browser | undefined, cdp: CDPSession | undefined, registrationId = '';
const payloads: BrowserNotification[] = [], checks: string[] = [], errors: string[] = [];
const report: Record<string, unknown> = { renderer: '26.1013.40934', checks, errors, pushTransport: 'local encrypted receiver + Chromium ServiceWorker.deliverPushMessage' };
async function waitUntil(read: () => Promise<boolean>, label: string) {
  const until = Date.now() + 60000;
  while (Date.now() < until) { if (await read()) return; await delay(100); }
  throw new Error('Notification fixture timed out: ' + label);
}
try {
  if (process.env.AGENTS_TEST_MASKED_APP) { assert.deepEqual(await readdir(process.env.AGENTS_TEST_MASKED_APP), []); report.desktopInstallationUnavailable = true; }
  await waitUntil(async () => { if (startupError) throw startupError; try { await access(socketPath); return true; } catch { if (child.exitCode != null) throw new Error(backendLog); return false; } }, 'CLI startup');
  app = await createNativeWorkbench({ port: 0, socketPath, codexHome, dataDir, workspace: root, hostCatalog: { hosts: [], projects: [], assignments: {} },
    httpFetch: async () => new Response('Offline fixture', { status: 503 }), notificationFetch: async (_url, init) => {
      const payload = JSON.parse(ece.decrypt(Buffer.from(init!.body as Uint8Array), { version: 'aes128gcm', privateKey: receiver, authSecret: auth }).toString()) as BrowserNotification;
      payloads.push(payload);
      assert.ok(cdp && registrationId);
      await cdp.send('ServiceWorker.deliverPushMessage', { origin: app!.url, registrationId, data: JSON.stringify(payload) });
      return new Response(null, { status: 201 });
    },
  });
  report.cli = app.control.server?.userAgent;
  const { thread } = await app.control.request('thread/start', { cwd: root });
  await app.control.request('thread/name/set', { threadId: thread.id, name: '浏览器通知验收' });
  await app.control.request('turn/start', { threadId: thread.id, input: [{ type: 'text', text: 'Initialize the notification fixture.' }] }, { mutating: true });
  await waitUntil(async () => (await app!.control.request('thread/read', { threadId: thread.id, includeTurns: false })).thread.status.type === 'idle', 'seed response');
  browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.grantPermissions(['notifications'], { origin: app.url });
  await context.addInitScript(({ fixture }) => {
    function current() {
      if (localStorage.getItem('fixture-notification-subscribed') !== 'true') return null;
      return { ...fixture, options: { applicationServerKey: null }, toJSON: () => fixture,
        unsubscribe: async () => { localStorage.removeItem('fixture-notification-subscribed'); return true; } };
    }
    Object.defineProperty(PushManager.prototype, 'getSubscription', { value: async () => current() });
    Object.defineProperty(PushManager.prototype, 'subscribe', { value: async () => { localStorage.setItem('fixture-notification-subscribed', 'true'); return current(); } });
  }, { fixture: subscription });
  // Keep only a blank control target so CDP can inject a push after all Yard
  // pages close. It does not open Yard, connect a WebSocket or own a task.
  const controller = await context.newPage(); cdp = await context.newCDPSession(controller);
  cdp.on('ServiceWorker.workerRegistrationUpdated', event => {
    for (const registration of event.registrations) if (registration.scopeURL === app!.url + '/' && !registration.isDeleted) registrationId = registration.registrationId;
  });
  await cdp.send('ServiceWorker.enable');
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
  // Upstream model onboarding can appear after Settings is already open.
  const keepModel = page.getByRole('button', { name: /^(继续使用当前模型|Continue with current model)$/, includeHidden: true });
  await page.addLocatorHandler(keepModel, async () => { await keepModel.evaluate(button => (button as HTMLButtonElement).click()); });
  await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + thread.id));
  const trigger = page.locator('#app-shell-sidebar button[aria-haspopup="menu"]').filter({ has: page.locator('svg[viewBox="0 0 53.225983 18"]') });
  await trigger.click({ timeout: 60000 });
  assert.equal(await page.getByRole('menuitem', { name: /^浏览器通知/ }).count(), 0);
  await page.keyboard.press('Escape');
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByRole('button', { name: /^(打开个人资料菜单|Open profile menu|打开设置|Open settings)$/ }).click();
    try { await page.getByRole('menuitem', { name: /^(设置|Settings)/ }).click({ timeout: 5000 }); break; }
    catch (error) { if (attempt === 2) throw error; }
  }
  const settings = page.locator('#notifications').getByRole('region', { name: '浏览器通知', exact: true }); await settings.waitFor();
  await page.getByRole('button', { name: '开启本设备通知', exact: true }).click();
  await page.getByText('本设备通知已开启', { exact: true }).waitFor();
  await writeFile(join(output, 'enabled.txt'), await page.locator('body').ariaSnapshot());
  await page.screenshot({ path: join(output, 'enabled.png') });
  await waitUntil(async () => !!registrationId, 'worker registration');
  const worker = context.serviceWorkers().find(worker => worker.url().endsWith('/notification-worker.js'));
  assert.ok(worker);
  const notifications = () => worker.evaluate(async () => (await (globalThis as unknown as ServiceWorkerGlobalScope).registration.getNotifications()).map(notification => ({ title: notification.title, data: notification.data })));
  await page.getByRole('button', { name: '测试通知', exact: true }).click();
  await waitUntil(async () => (await notifications()).some(notification => notification.title === 'Yard · 测试通知'), 'test notification');
  checks.push('Existing Settings opens browser notification controls without an extra product-menu item; enabling creates a subscription and the real worker displays a test push');
  await settings.getByRole('switch', { name: '执行失败', exact: true }).click();
  await waitUntil(async () => {
    const status = await app!.notifications.request({ operation: 'status', endpoint: subscription.endpoint }); return status.preferences?.failed === false;
  }, 'device preferences');
  await waitUntil(() => settings.getByRole('switch', { name: '执行失败', exact: true }).isEnabled(), 'preference save finished');
  await page.screenshot({ path: join(output, 'desktop.png') });
  await page.reload();
  await settings.waitFor();
  await page.getByText('本设备通知已开启', { exact: true }).waitFor();
  await page.getByRole('heading', { name: /^(常规|General)$/, exact: true }).waitFor();
  assert.equal(await settings.getByRole('switch', { name: '执行失败', exact: true }).getAttribute('aria-checked'), 'false');
  assert.equal(app.notifications.status().devices, 1);
  checks.push('The existing General Notifications section preserves saved preferences and the device subscription across a page reload');
  await page.setViewportSize({ width: 800, height: 1280 });
  const geometry = await settings.evaluate(element => ({ scroll: element.scrollWidth, width: element.clientWidth }));
  assert.ok(geometry.scroll <= geometry.width + 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await settings.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, 'tablet.png') });
  checks.push('The 800px tablet Settings page fits without horizontal overflow');
  await page.getByRole('button', { name: '关闭本设备通知', exact: true }).click();
  await page.getByText('本设备通知未开启', { exact: true }).waitFor();
  assert.equal(app.notifications.status().devices, 0);
  await page.getByRole('button', { name: '开启本设备通知', exact: true }).click();
  await page.getByText('本设备通知已开启', { exact: true }).waitFor();
  checks.push('Disabling removes the server subscription; re-enabling uses the existing browser permission');
  await app.control.request('turn/start', { threadId: thread.id, input: [{ type: 'text', text: 'DELAYED_PUSH_FIXTURE' }] }, { mutating: true });
  await waitUntil(async () => !!release && app!.notifications.status().watching > 0, 'background turn');
  await page.close();
  assert.equal(context.pages().filter(page => page.url().startsWith(app!.url)).length, 0);
  release!();
  await waitUntil(async () => payloads.some(payload => payload.kind === 'completed'), 'completed push');
  await waitUntil(async () => (await notifications()).some(notification => notification.title === 'Yard · 任务已完成'), 'background notification');
  const completion = (await notifications()).find(notification => notification.title === 'Yard · 任务已完成')!;
  assert.equal(completion.data.url, '/?initialRoute=' + encodeURIComponent('/local/' + thread.id));
  await app.notifications.tick(); assert.equal(payloads.filter(payload => payload.kind === 'completed').length, 1);
  checks.push('An actual CLI turn completes with every Yard page closed; the worker displays one notification containing the correct conversation route');
  report.payloadKinds = payloads.map(payload => payload.kind); report.status = app.notifications.status();
  assert.deepEqual(errors, []); report.ok = true;
} catch (error) {
  for (const page of browser?.contexts().flatMap(context => context.pages()) ?? []) {
    if (page.url().startsWith(app?.url ?? 'invalid:')) {
      await writeFile(join(output, 'failure.txt'), await page.locator('body').ariaSnapshot()).catch(() => {});
      await page.screenshot({ path: join(output, 'failure.png') }).catch(() => {});
    }
  }
  report.failure = (error as Error).stack; await writeFile(join(output, 'backend.log'), backendLog); process.exitCode = 1;
} finally {
  release?.(); await browser?.close(); await app?.close(); child.kill('SIGTERM');
  if (child.exitCode === null && child.signalCode === null) await once(child, 'exit');
  await new Promise<void>(resolve => provider.close(() => resolve()));
  await writeFile(join(output, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  await rm(root, { recursive: true, force: true }); console.log(JSON.stringify(report));
}
