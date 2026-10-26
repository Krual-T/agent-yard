import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import type { Page } from 'playwright-core';
import { connectChrome, createBrowserSession, resultText } from '../src/browser-reuse/chrome-mcp.ts';
import type { BrowserTools } from '../src/browser-reuse/chrome-mcp.ts';
import { startBrowserPreview } from '../src/browser-reuse/preview-server.ts';
import { createNativeWorkbench } from '../src/native/server.ts';
import { createFakeCodex, fixtureThread, fixtureTurn, agentItem } from '../test/fake-codex.mjs';

// Run the entire lifecycle under /tmp/agents-workbench-heavy.lock. This runner
// uses the installed Chrome and temporary profiles, never a personal session.
const root = await mkdtemp(join(tmpdir(), 'aw-br-'));
const evidence = new URL('../.local/browser-reuse-verification/', import.meta.url);
await mkdir(evidence, { recursive: true });
const cleanup: (() => Promise<unknown>)[] = [];
const report: Record<string, unknown> = { chromeHost: 'local test runner', personalProfile: false, startedAt: new Date().toISOString() };
async function saveReport() { await writeFile(new URL('result.json', evidence), JSON.stringify(report, null, 2)); }
async function usePage(tools: BrowserTools, pageId: number, name: string, args: Record<string, unknown> = {}) {
  return tools.callTool(name, { pageId, ...args });
}
function uid(tree: string, label: string) {
  const line = tree.split('\n').find(line => line.includes(label));
  const match = line?.match(/uid=(\d+_\d+)/);
  assert.ok(match, 'Missing element: ' + label + '\n' + tree);
  return match[1]!;
}
function pageId(pages: string, url: string) {
  const line = pages.split('\n').find(line => line.includes(url));
  const match = line?.match(/^(\d+):/);
  assert.ok(match, 'Missing page: ' + url + '\n' + pages);
  return Number(match[1]);
}
let activeUiPage: Page | undefined;
const uiErrors: string[] = [];
async function captureUi(page: Page, name: string) {
  // Input tools bring the real target forward. Restore the UI tab before
  // asking headless Chrome to paint a screenshot of that tab.
  await page.bringToFront();
  await page.screenshot({ path: fileURL(new URL(name + '.png', evidence)), fullPage: true, timeout: 15_000 });
}

try {
  let fixtureOrigin = '';
  const fixture = createServer((request, response) => {
    response.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    response.setHeader('X-Frame-Options', 'DENY');
    if (request.url === '/favicon.ico') { response.writeHead(204); response.end(); return; }
    const loggedIn = request.headers.cookie?.includes('browser_reuse_test=owned') ?? false;
    response.setHeader('Set-Cookie', 'browser_reuse_test=owned; HttpOnly; SameSite=Strict; Path=/');
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<!doctype html><html lang="zh-CN"><title>浏览器复用隔离页</title><style>body{font:20px system-ui;padding:40px;background:#eef5f7}input,button{font:inherit;padding:10px}p{color:#245e77}</style><h1>浏览器复用隔离页</h1><p>已有会话：${loggedIn ? '已保留' : '首次建立'}</p><label>测试输入<input aria-label="测试输入"></label><button onclick="document.querySelector('output').textContent='收到：'+document.querySelector('input').value">确认输入</button><p><output>等待输入</output></p><a href="${fixtureOrigin}/external" target="_blank">普通新标签</a></html>`);
  });
  await new Promise<void>(resolve => fixture.listen(0, '127.0.0.1', resolve));
  fixtureOrigin = `http://127.0.0.1:${(fixture.address() as import('node:net').AddressInfo).port}`;
  cleanup.push(() => new Promise<void>(resolve => fixture.close(() => resolve())));
  console.log('Starting isolated installed Chrome');
  const profile = join(root, 'chrome');
  const chrome = spawn(process.env.AGENTS_TEST_CHROME ?? 'google-chrome', [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-sync', '--disable-extensions',
    '--disable-background-networking', '--disable-dev-shm-usage', '--window-size=1100,900',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, fixtureOrigin + '/before',
  ], { stdio: 'ignore' });
  const chromeExited = once(chrome, 'exit');
  cleanup.push(async () => {
    if (chrome.exitCode === null && chrome.signalCode === null) {
      chrome.kill();
      const timer = setTimeout(() => chrome.kill('SIGKILL'), 5000);
      await chromeExited; clearTimeout(timer);
    }
  });
  let debugPort = '';
  for (let attempt = 0; attempt < 450; attempt++) {
    if (chrome.exitCode !== null) throw new Error('Isolated Chrome exited: ' + chrome.exitCode);
    try { debugPort = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]!; break; } catch {}
    await delay(100);
  }
  assert.ok(debugPort, 'Chrome did not expose its temporary debugging endpoint');
  const endpoint = 'http://127.0.0.1:' + debugPort;
  report.browser = (await (await fetch(endpoint + '/json/version')).json()).Browser;
  const connected = await connectChrome({ browserUrl: endpoint });
  const tools = { ...connected, async callTool(name: string, args: Record<string, unknown> = {}) {
    report.lastMcpTool = name;
    return connected.callTool(name, args);
  } };
  cleanup.push(() => tools.close());
  const session = createBrowserSession(tools);
  const pages = (await session.run('pages')).text;
  const target = pageId(pages, fixtureOrigin);
  console.log('Checking existing tab identity, navigation, retained fixture session, screenshots and input');
  const capturedAt = performance.now();
  const before = await session.run('view', { pageId: target });
  const captureMs = Math.round(performance.now() - capturedAt);
  const nav = await session.run('navigate', { pageId: target, url: fixtureOrigin + '/after' });
  assert.match(nav.text, /已有会话：已保留/);
  assert.equal(nav.pageId, target);
  const filled = await session.run('fill', { pageId: target, uid: uid(nav.text, 'textbox "测试输入"'), text: 'Chrome 往返 144+' });
  const clicked = await session.run('click', { pageId: target, uid: uid(filled.text, 'button "确认输入"') });
  assert.match(clicked.text, /收到：Chrome 往返 144\+/);
  assert.notEqual(clicked.image, nav.image);
  await writeFile(new URL('fixture.jpg', evidence), Buffer.from(clicked.image!.split(',')[1]!, 'base64'));
  report.protocol = { existingTab: target, navigationKeptPageId: true, fixtureSessionRetained: true, screenshotChangedAfterInput: true, input: 'Chrome 往返 144+', iframeDenied: true,
    firstViewMs: captureMs, jpegBytes: Buffer.from(before.image!.split(',')[1]!, 'base64').length };

  console.log('Operating the React preview through its actual controls');
  const preview = await startBrowserPreview(tools);
  cleanup.push(() => preview.close());
  // Playwright only drives our test UI in the same installed Chrome. The
  // preview's browser actions continue to use the official MCP connection.
  const ui = await chromium.connectOverCDP(endpoint);
  cleanup.push(() => ui.close());
  const context = ui.contexts()[0]!;
  const previewPage = activeUiPage = await context.newPage();
  previewPage.on('pageerror', error => uiErrors.push(String(error)));
  await previewPage.goto(preview.url);
  await previewPage.getByRole('heading', { name: '连接已有 Chrome' }).waitFor();
  const command = async (label: string, action: string) => {
    console.log('Preview control: ' + action);
    const [response] = await Promise.all([
      previewPage.waitForResponse(response => response.url() === preview.origin + '/command' && response.request().postDataJSON()?.action === action, { timeout: 65_000 }),
      previewPage.getByRole('button', { name: label, exact: true }).click(),
    ]);
    assert.equal(response.status(), 200, JSON.stringify(await response.json()));
    await previewPage.getByRole('status').filter({ hasText: action === 'pages' ? '标签列表已更新' : '预览已更新' }).waitFor();
  };
  await command('读取标签列表', 'pages');
  await previewPage.getByLabel('标签 ID', { exact: true }).fill(String(target));
  await command('刷新画面', 'view');
  await previewPage.getByLabel('网页地址', { exact: true }).fill(fixtureOrigin + '/from-panel');
  await command('在所选标签导航', 'navigate');
  const currentTarget = resultText(await usePage(tools, target, 'take_snapshot'));
  await previewPage.getByLabel('元素 UID', { exact: true }).fill(uid(currentTarget, 'textbox "测试输入"'));
  await previewPage.getByLabel('填入内容', { exact: true }).fill('React 面板输入');
  await command('填入', 'fill');
  // Read the real target's current structure to avoid reusing an old UID.
  const targetTree = resultText(await usePage(tools, target, 'take_snapshot'));
  await previewPage.getByLabel('元素 UID', { exact: true }).fill(uid(targetTree, 'button "确认输入"'));
  await command('点击元素', 'click');
  assert.match(await previewPage.getByLabel('页面结构').innerText(), /收到：React 面板输入/);
  const image = previewPage.getByRole('img', { name: '所选 Chrome 标签的最新画面' });
  await image.waitFor();
  assert.ok(await image.evaluate(async element => { await (element as HTMLImageElement).decode(); return (element as HTMLImageElement).naturalWidth > 0; }));
  report.previewUi = { actualControls: true, navigation: true, fill: true, click: true, screenshotDisplayed: true };
  await captureUi(previewPage, 'preview');

  console.log('Checking the original React workbench Markdown link entry');
  const fake = await createFakeCodex(root);
  cleanup.push(() => fake.close());
  const id = '00000000-0000-4000-8000-000000000144';
  fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.163.0 (Linux)' }));
  // The renderer reads gateway policy even when the provider has no OAuth.
  // Shape confirmed by the official CLI's experimental TypeScript bindings.
  fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
  // This nonempty paginated fixture starts at offset 0 in its existing list
  // handlers. The renderer requires both resume cursors, including nulls.
  fake.handlers.set('thread/resume', (params: Record<string, unknown>) => ({ ...fake.defaultResult('thread/resume', params), turnsBackwardsCursor: '0', itemsBackwardsCursor: '0' }));
  fake.threads.set(id, fixtureThread(id, root, { name: '浏览器链接隔离验收', turns: [fixtureTurn('browser-turn', [agentItem('browser-message', `[打开浏览器验收页](${fixtureOrigin}/native-link)`)]) ] }));
  const app = await createNativeWorkbench({ port: 0, socketPath: fake.socketPath, codexHome: join(root, 'codex-home'), dataDir: join(root, 'data'), workspace: root, hostCatalog: { hosts: [], projects: [], assignments: {} } });
  cleanup.push(() => app.close());
  const nativePage = activeUiPage = await context.newPage();
  nativePage.on('pageerror', error => uiErrors.push(String(error)));
  await nativePage.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + id));
  try { await nativePage.getByRole('link', { name: '打开浏览器验收页' }).waitFor({ timeout: 45_000 }); }
  catch (error) {
    await writeFile(new URL('native-status.json', evidence), JSON.stringify(await (await fetch(app.url + '/api/status')).json()));
    throw error;
  }
  const nativeTree = await nativePage.locator('body').ariaSnapshot();
  await writeFile(new URL('native-before-click.txt', evidence), nativeTree);
  const [popup] = await Promise.all([
    context.waitForEvent('page', { timeout: 15_000 }),
    nativePage.getByRole('link', { name: '打开浏览器验收页' }).click(),
  ]);
  await popup.waitForURL(fixtureOrigin + '/native-link');
  await writeFile(new URL('native-after-click.txt', evidence), await nativePage.locator('body').ariaSnapshot());
  await captureUi(nativePage, 'native-workbench');
  report.nativeUi = { originalRenderer: '26.1013.40934', fixtureBackend: true, markdownLinkOpenedClientTab: true, daemonUsed: false };
  await ui.close();
  await tools.close();
  assert.equal((await fetch(endpoint + '/json/version')).status, 200, 'MCP disconnect must leave the attached Chrome running');
  report.attachedChromeSurvivesDisconnect = true;
  report.passed = true;
} catch (error) {
  report.passed = false; report.error = (error as Error).stack;
  report.uiErrors = uiErrors;
  if (activeUiPage && !activeUiPage.isClosed()) {
    const failedPage = activeUiPage;
    await Promise.race([
      (async () => {
        await failedPage.bringToFront();
        await writeFile(new URL('ui-failure.txt', evidence), await failedPage.locator('body').ariaSnapshot({ timeout: 3000 }).catch(String));
        await captureUi(failedPage, 'ui-failure');
      })().catch(() => {}),
      delay(5000),
    ]);
  }
  throw error;
} finally {
  for (const close of cleanup.reverse()) { try { await close(); } catch (error) { report.cleanupError = String(error); report.passed = false; } }
  try { await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
  catch (error) { report.cleanupError = String(error); report.passed = false; }
  report.finishedAt = new Date().toISOString();
  report.uiErrors = uiErrors;
  await saveReport();
  console.log('Evidence: ' + fileURL(evidence));
  if (report.cleanupError) throw new Error('Cleanup failed: ' + report.cleanupError);
}

function fileURL(url: URL) { return decodeURIComponent(url.pathname); }
