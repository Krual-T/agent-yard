import { fileDaemonFixture } from "../../test/helpers/file-daemon-fixture.ts";
// Run under /tmp/agents-workbench-heavy.lock. The daemon and chats are disposable fixtures.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { createNativeWorkbench } from '../../packages/host-server/src/server.ts';
import { agentItem, createFakeCodex, fixtureThread, fixtureTurn } from '../../test/helpers/fake-codex.ts';

const root = await mkdtemp('/tmp/aw-tabs-');
const output = resolve(process.env.AGENTS_TABS_EVIDENCE ?? '.local/workspace-tabs-verification');
await mkdir(output, { recursive: true });
const fake = await createFakeCodex(root);
const files = fileDaemonFixture();
for (const method of ["fs/getMetadata","fs/readFile","fs/readDirectory","fs/writeFile"]) fake.handlers.set(method, params => files(method, params));
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined;
let browser: Browser | undefined;
let page: Page | undefined;
const errors: string[] = [];
const checks: string[] = [];
const report: Record<string, unknown> = { renderer: 'standalone', referenceVersion: '26.1013.40934', realDaemonUsed: false, checks, errors };
async function capture(name: string) {
  if (!page || page.isClosed()) return;
  await writeFile(join(output, name + '.txt'), await page.locator('body').ariaSnapshot());
  await page.screenshot({ path: join(output, name + '.png') });
}
try {
  if (process.env.AGENTS_TEST_MASKED_APP) {
    assert.deepEqual(await readdir(process.env.AGENTS_TEST_MASKED_APP), []);
    report.desktopInstallationUnavailable = true;
  }
  const threadId = '00000000-0000-4000-8000-000000000175';
  fake.handlers.set('account/rateLimits/read', () => ({ rateLimits: {
    primary: { usedPercent: 34, windowDurationMins: 300, resetsAt: null },
    secondary: { usedPercent: 12, windowDurationMins: 10080, resetsAt: null },
  } }));
  fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.169.1 (Linux)' }));
  fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
  fake.handlers.set('thread/resume', params => ({ ...fake.defaultResult('thread/resume', params), turnsBackwardsCursor: '0', itemsBackwardsCursor: '0' }));
  const other = threadId.slice(0, -1) + '6';
  fake.threads.set(other,fixtureThread(other, root, {name:'第二个对话',turns:[fixtureTurn('t2',[agentItem('a2','其他内容')])]}));
  for(const f of ['alpha','beta']) await writeFile(join(root,f+'.ts'),'const '+f+' = 42;');
  fake.threads.set(threadId, fixtureThread(threadId, root, { name: '工作区标签栏验收',
    turns: [fixtureTurn('tabs-turn', [{ ...agentItem('tabs-answer', '标签栏验收内容\n\n[alpha.ts]('+root+'/alpha.ts) [beta.ts]('+root+'/beta.ts)'), phase: 'final_answer' }])] }));
  // Summary pages retain chat text in CLI 0.164; the shared fixture's empty
  // summary only suits tests which explicitly load their own item pages.
  fake.handlers.set('thread/turns/list', params => {
    const turns = [...fake.threads.get(String(params.threadId))!.turns];
    if (params.sortDirection !== 'asc') turns.reverse();
    const offset = Number(params.cursor ?? 0), limit = Number(params.limit ?? 5);
    return { data: turns.slice(offset, offset + limit).map(turn => ({ ...turn,
      items: params.itemsView === 'notLoaded' ? [] : turn.items, itemsView: params.itemsView ?? 'full',
    })), nextCursor: offset + limit < turns.length ? String(offset + limit) : null, backwardsCursor: null };
  });
  const dataDir = join(root, 'data');
  if (process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT) await cp(process.env.AGENTS_TEST_CONFIGURATION_SNAPSHOT, join(dataDir, 'configuration-snapshot'), { recursive: true });
  app = await createNativeWorkbench({ port: 0, dataDir, workspace: root, socketPath: fake.socketPath, codexHome: join(root, 'codex'),
    hostCatalog: { hosts: [], projects: [], assignments: {} },
    httpFetch: async () => new Response('External telemetry disabled for tabs fixture', { status: 503 }) });
  browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ?? join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'),
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.addLocatorHandler(page.getByRole('button', { name: '继续使用当前模型', exact: true }), async button => { await button.click(); });
  await page.route('**/api/feishu/status', route => route.fulfill({ json: { state: 'connected', account: { name: '林', organization: 'Demo' } } }));
  await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + threadId), { waitUntil: 'commit' });
  await page.getByText('标签栏验收内容', { exact: true }).waitFor({ timeout: 60000 });

  const rail = page.locator('.yard-rail');
  await rail.locator('.yard-feishu-avatar-button').waitFor();
  const quota = rail.locator('.yard-source-profile-trigger');
  await rail.locator('[title*="66% remaining"]').waitFor();
  const home = rail.locator('a[aria-current] .yard-home path');
  assert.deepEqual(await home.evaluate(path => {
    const shape = path as SVGPathElement;
    return [6, 12, 18].map(x => shape.isPointInFill(new DOMPoint(x, 18)));
  }), [true, false, true]);
  const homeShape = await home.getAttribute('d');
  await page.screenshot({ path: join(output, 'home.png'), clip: { x: 0, y: 0, width: 340, height: 130 } });
  assert.equal(await page.locator('.yard-source-main').evaluate(node => getComputedStyle(node, '::before').backdropFilter), 'blur(7px)');
  await capture('chat');
  assert.equal(await page.getByRole('button', { name: 'Toggle terminal' }).count(), 0);
  const selectedTitle = page.locator('.yard-tabs .yard-source-chat-title');
  await selectedTitle.hover();
  assert.equal(await selectedTitle.evaluate(node => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.equal(await page.locator('.yard-source-tab-project').count(), 0);
  await page.screenshot({ path: join(output, 'selected-title.png'), clip: { x: 320, y: 0, width: 620, height: 55 } });
  assert.equal(await page.getByRole('button', { name: 'Chat actions' }).count(), 0);
  await selectedTitle.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rename', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await selectedTitle.click();
  await page.getByRole('textbox', { name: 'Chat title' }).waitFor();
  await page.keyboard.press('Escape');
  checks.push('One tab surface, no project icon and inline rename still opens');
  const edges = await page.evaluate(async () => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const samples: number[] = [];
    for (const selector of ['[data-app-shell-sidebar-trigger]', '.yard-source-right-controls button:last-child']) {
      for (let i = 0; i < 2; ++i) {
        document.querySelector<HTMLElement>(selector)!.click();
        const start = performance.now();
        do {
          await new Promise(requestAnimationFrame);
          const edge = Math.min(innerWidth, box('.yard-source-sidechat').left);
          samples.push(Math.abs(box('.yard-source-main > .yard-source-transcript').right - edge));
        } while (performance.now() - start < 350);
      }
    }
    return Math.max(...samples);
  });
  report.maximumScrollEdgeError = edges;
  assert.ok(edges < 2, 'scrollbar detached from the pane by ' + edges);
  checks.push('Transcript scrollbar tracks the workspace edge during both panel transitions');
  for (const side of ['left', 'right']) {
    if (side === 'right') await page.getByRole('button', { name: 'Open right sidebar', exact: true }).click();
    const splitter: import('playwright-core').Locator = page.locator(side === 'left' ? '.yard-source-sidebar-splitter' : '.yard-source-splitter');
    await splitter.waitFor();
    await page.waitForTimeout(300);
    const start = (await splitter.boundingBox())!;
    const dx = side === 'left' ? 72 : -72;
    await page.mouse.move(start.x + 3, start.y + 70);
    await page.mouse.down();
    await page.mouse.move(start.x + 3 + dx, start.y + 70, { steps: 12 });
    const beforeRelease: number = (await splitter.boundingBox())!.x;
    await page.mouse.up();
    await page.waitForTimeout(300);
    const settled = (await splitter.boundingBox())!.x;
    assert.ok(Math.abs(beforeRelease - start.x - dx) < 2 && Math.abs(settled - beforeRelease) < 2,
      JSON.stringify({ side, start, beforeRelease, settled }));
    await splitter.dblclick();
    if (side === 'right') await page.getByRole('button', { name: 'Close right sidebar', exact: true }).click();
  }
  checks.push('Both splitters follow the mouse and stay in place after release');

  await quota.click();
  const summary = page.getByRole('group', { name: 'Usage remaining' });
  await summary.getByText('88%').waitFor();
  await summary.getByText('66%').waitFor();
  await capture('usage');
  await page.keyboard.press('Escape');
  checks.push('Home selection, blur, Feishu avatar and limiting account window with both balances');
  await page.locator('.yard-rail a[aria-label="Scheduled"]').click();
  await page.locator('.yard-source-tool-workspace').waitFor();
  await page.locator('.yard-source-tool-workspace h1').first().waitFor();
  const outline = rail.locator('a:not([aria-current]) .yard-home path');
  assert.equal(await outline.getAttribute('d'), homeShape);
  assert.deepEqual(await outline.evaluate(node => {
    const shape = node as SVGPathElement;
    return [getComputedStyle(shape).fill, shape.isPointInStroke(new DOMPoint(12, 22)), shape.isPointInStroke(new DOMPoint(6, 22))];
  }), ['none', false, true]);
  await page.screenshot({ path: join(output, 'outline.png'), clip: { x: 0, y: 42, width: 48, height: 44 } });
  checks.push('Both home states share the same path with an open doorway');
  await capture('module');
  assert.equal(await page.locator('.yard-source-nav').isVisible(),false);
  await page.locator('.yard-rail a[aria-label="Agent Yard"]').click();
  await page.locator('.yard-source-nav').getByText('第二个对话',{exact:true}).first().click();
  await page.locator('.yard-tabs .yard-tab').nth(1).waitFor();
  await page.locator('.yard-tab-label').first().click();
  await page.getByText('alpha.ts',{exact:true}).first().click();
  await page.locator('.yard-document:visible').waitFor();
  await page.locator('.yard-document:visible').getByText(/const alpha/).first().waitFor();
  await capture('preview');
  await page.keyboard.press('Escape');
  await page.getByText('beta.ts',{exact:true}).first().click();
  await page.locator('[aria-label="Keep open"]').click();
  await page.keyboard.press('Escape');
  await page.getByText('alpha.ts',{exact:true}).first().click();
  assert.equal(await page.locator('.yard-tabs .yard-tab').count(), 4);
  await page.keyboard.press('Escape');

  await page.locator('[data-app-shell-sidebar-trigger]').click();
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 500, height: 874 });
  const overflow = page.getByRole('button', { name: 'Hidden tabs' });
  const hiddenTabs = page.getByRole('menu', { name: 'Hidden tabs' });
  await overflow.click();
  await hiddenTabs.waitFor();
  const clipped = await page.locator('.yard-tabs').evaluate(strip => {
    const bounds = strip.getBoundingClientRect();
    return Array.from(strip.querySelectorAll('.yard-tab')).filter(tab => {
      const rect = tab.getBoundingClientRect();
      return rect.left < bounds.left - 1 || rect.right > bounds.right + 1;
    }).map(tab => tab.querySelector('.yard-tab-label, .yard-source-chat-title')!.textContent);
  });
  assert.deepEqual(await hiddenTabs.getByRole('menuitem').allTextContents(), clipped);
  assert.equal(await page.evaluate(() => window.scrollX), 0);
  await page.screenshot({ path: join(output, 'overflow.png'), clip: { x: 0, y: 0, width: 500, height: 220 } });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await hiddenTabs.waitFor({ state: 'hidden' });
  await overflow.click();
  await hiddenTabs.getByText('第二个对话', { exact: true }).click();
  await page.locator('.yard-source-chat-title').filter({ hasText: '第二个对话' }).waitFor();
  await overflow.click();
  await hiddenTabs.getByText('工作区标签栏验收', { exact: true }).click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await overflow.waitFor({ state: 'hidden' });
  await page.locator('[data-app-shell-sidebar-trigger][aria-expanded=false]').click();
  await page.waitForTimeout(300);
  checks.push('Overflow menu selects clipped tabs on either edge and disappears when tabs fit');
  checks.push('Rail replaces chat navigation, two chat tabs stay open and preview files can be replaced or kept');
  const trigger = page.locator('[data-app-shell-sidebar-trigger]');
  const panel = page.locator('.yard-source-sidebar');
  await trigger.click();
  await page.waitForFunction(() => {
    const opacity = Number(getComputedStyle(document.querySelector('.yard-source-sidebar')!).opacity);
    return opacity > 0 && opacity < 1;
  }, undefined, { polling: 'raf', timeout: 2000 });
  await trigger.click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.yard-source-sidebar')!).opacity === '1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  assert.equal(await panel.evaluate(node => node.getAnimations().length), 0);
  await trigger.click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  checks.push('Sidebar reverses during motion and respects reduced motion');
  await capture('01-chat');
  const chatTab = page.getByRole('tab', { name: /工作区标签栏验收/ });
  await page.getByRole('button', { name: 'Open right sidebar', exact: true }).click();
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  await chatTab.click();
  assert.equal(await chatTab.getAttribute('aria-selected'), 'true');
  checks.push('The current chat is the selected official workspace tab');
  const editor = page.getByRole('textbox', { name: 'Work with Codex', exact: true });
  await editor.fill('标签切换后保留的草稿');
  await page.getByRole('button', { name: 'New tab', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索文件或输入网址', exact: true }).waitFor();
  const firstCard = page.locator('.yard-new-tab-card').first();
  const cardBounds = (await firstCard.boundingBox())!;
  await page.mouse.move(cardBounds.x + cardBounds.width / 2, cardBounds.y + cardBounds.height / 2);
  await page.mouse.down();
  await page.waitForFunction(() => {
    const card = document.querySelector('.yard-new-tab-card')!;
    return new DOMMatrixReadOnly(getComputedStyle(card).transform).m42 > 0;
  });
  // Release away from the card, leaving its navigation action unselected.
  await page.mouse.move(0, 0); await page.mouse.up();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.yard-new-tab-card')!).transform === 'none');
  checks.push('New-tab cards visibly respond to press and release without triggering a cancelled click');
  await capture('02-new-tab');
  await page.getByRole('button', { name: '更多工具', exact: true }).click();
  const toolsMenu = page.locator('.yard-new-tab-menu[role="menu"]');
  await toolsMenu.waitFor();
  await capture('02-tool-menu');
  await toolsMenu.getByRole('menuitem', { name: '取消固定 Files', exact: true }).click();
  assert.equal(await page.locator('.yard-new-tab-card').getByText('Files', { exact: true }).count(), 0);
  assert.equal(await toolsMenu.isVisible(), true);
  await toolsMenu.getByRole('menuitem', { name: 'Customize', exact: true }).click();
  const customize = page.getByRole('dialog', { name: 'Customize tools', exact: true });
  await customize.waitFor();
  await customize.getByRole('checkbox', { name: 'Files', exact: true }).check();
  await customize.getByRole('button', { name: '上移 Files', exact: true }).click();
  await customize.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: '更多工具', exact: true }).click();
  await toolsMenu.getByRole('menuitem', { name: 'Reset to default', exact: true }).click();
  await toolsMenu.waitFor({ state: 'hidden' });
  checks.push('The standalone workspace supports pin, Customize, reset and menu focus lifecycle');

  assert.equal(await page.locator('.yard-new-tab-card').getByText('Changes', { exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Exit full screen', exact: true }).click();
  await page.getByRole('searchbox', { name: '搜索文件或输入网址', exact: true }).waitFor();
  for (const viewport of [{ width: 800, height: 1100 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await capture('02-side-panel-new-tab-' + viewport.width);
    for (const label of ['Terminal', 'Side chat', 'Files']) {
      assert.ok(await page.locator('.yard-new-tab-card').getByText(label, { exact: true }).isVisible());
    }
    assert.equal(await page.locator('.yard-new-tab-card').getByText('Changes', { exact: true }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.reload({ waitUntil: 'commit' });
  await page.getByRole('searchbox', { name: '搜索文件或输入网址', exact: true }).waitFor();
  checks.push('The right-panel New tab keeps its search and cards in tablet portrait, landscape and after refresh');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  await page.locator('.yard-new-tab-card').filter({ hasText: /^Files$/ }).click();
  await page.getByRole('tab', { name: /Files/ }).waitFor();
  await capture('03-files');
  await page.getByRole('button', { name: 'Exit full screen', exact: true }).click();
  await page.getByRole('treeitem', { name: 'alpha.ts', exact: true }).first().click();
  await page.locator('.yard-document:visible').getByText(/const alpha/).first().waitFor();
  await page.locator('.yard-tabs [data-current=true]').getByText('alpha.ts').waitFor();
  await capture('explorer-preview');
  await page.keyboard.press('Escape');
  await page.getByRole('treeitem', { name: 'beta.ts', exact: true }).first().waitFor();
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  checks.push('Explorer files use the main strip and Escape restores the tree');
  checks.push('The + button opens New tab and its Files card opens the existing Files tab without a Changes card');
  await page.keyboard.press('Control+1');
  await chatTab.and(page.locator('[aria-selected="true"]')).waitFor({ timeout: 3000 });
  checks.push('Ctrl+1 selects the chat through the official command handler');
  await page.keyboard.down('Control');
  await page.getByText('Ctrl+1', { exact: true }).waitFor({ timeout: 3000 });
  await capture('03-shortcuts');
  await page.keyboard.up('Control');
  checks.push('Holding Ctrl shows the official tab shortcut hints');
  await chatTab.click();
  assert.equal(await chatTab.getAttribute('aria-selected'), 'true');
  assert.ok((await editor.innerText()).includes('标签切换后保留的草稿'));
  checks.push('Returning to the chat keeps its unsent draft');
  await page.reload({ waitUntil: 'commit' });
  await page.getByText('标签栏验收内容', { exact: true }).waitFor({ timeout: 60000 });
  await chatTab.waitFor();
  assert.ok((await editor.innerText()).includes('标签切换后保留的草稿'));
  await capture('04-refresh');
  checks.push('Refresh keeps the official chat tab, route and draft');
  await page.setViewportSize({ width: 402, height: 874 });
  await capture('05-mobile');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  checks.push('The 402px layout has no horizontal overflow');
  assert.equal(fake.calls('turn/start').length, 0);
  assert.deepEqual(errors, []);
  report.ok = true;
} catch (error) {
  report.ok = false;
  report.failure = String(error);
  await capture('failure').catch(() => {});
  throw error;
} finally {
  await writeFile(join(output, 'result.json'), JSON.stringify(report, null, 2));
  await browser?.close();
  await app?.close();
  await fake.close();
  await rm(root, { recursive: true, force: true });
  console.log('Workspace tabs evidence:', output);
}
