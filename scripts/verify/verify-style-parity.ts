import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import type { AppServerItem } from '@agent-yard/protocol';
import { composerInput } from '../../packages/web-ui/src/features/composer/composer-input.ts';
import { createNativeWorkbench } from '../../packages/host-server/src/server.ts';
import { agentItem, commandItem, createFakeCodex, fixtureThread, fixtureTurn } from '../../test/helpers/fake-codex.ts';

const webSource = 'packages/web-ui/src';
const variableNames = new Set<string>();
const declaredVariables = new Set<string>();
const fallbackVariables = new Set<string>();
const runtimeVariables = new Set(['--activity-sprite', '--tab-offset', '--tab-span']);
for (const file of await readdir(webSource, { recursive: true })) {
  if (!/\.(css|tsx?)$/.test(file)) continue;
  const source = await readFile(join(webSource, file), 'utf8');
  for (const match of source.matchAll(/var\(\s*(--[\w-]+)/g)) variableNames.add(match[1]!);
  for (const match of source.matchAll(/(--[\w-]+)\s*:/g)) declaredVariables.add(match[1]!);
  for (const match of source.matchAll(/setProperty\(\s*['"](--[\w-]+)['"]/g)) declaredVariables.add(match[1]!);
  for (const match of source.matchAll(/var\(\s*(--[\w-]+)\s*,/g)) fallbackVariables.add(match[1]!);
}
const missingVariables = [...variableNames].filter(name => !runtimeVariables.has(name)
  && !declaredVariables.has(name) && !fallbackVariables.has(name));

await mkdir('.local', { recursive: true });
const root = await mkdtemp('/tmp/yard-style-');
const fake = await createFakeCodex(root);
try {
  const threadId = '00000000-0000-4000-8000-000000000218';
  const reportPath = join(root, 'report.md');
  await writeFile(reportPath, '# A synthetic workspace output');
  const firstInput: AppServerItem = { id: 'fixture-input', type: 'userMessage',
    content: [...composerInput('Review the draft and summarize the outcome.', [{ name: 'report.md', path: reportPath, image: false }])] };
  const latestInput: AppServerItem = { id: 'fixture-follow-up', type: 'userMessage',
    content: [{ type: 'text', text: 'Check the last detail too.', text_elements: [] }] };
  const answer = agentItem('fixture-answer', [
    'The draft is ready. Run `npm test` to verify it.',
    '',
    '- Keep the report with the workspace.',
    '- Review the rendered result.',
    '', '| Name | Size |', '| --- | --- |', '| Test | 42 |',
    '', '~~~js', 'const answer = 42', '~~~',
    '',
    '[Open the report](' + reportPath + ') · $x^2 + y^2$',
  ].join('\n'));
  const active = fixtureTurn('style-active', [latestInput], 'inProgress');
  active.startedAt = Math.floor(Date.now() / 1000) - 75;
  const completed = fixtureTurn('style-complete', [firstInput, commandItem('style-command', 'Draft checked.', root), answer]);
  completed.durationMs = 4200;
  fake.threads.set(threadId, fixtureThread(threadId, root, {
    name: 'Style parity fixture', status: { type: 'active' },
    turns: [completed, active],
  }));
  const sideId = '00000000-0000-4000-8000-000000000219';
  fake.threads.set(sideId, fixtureThread(sideId, root, { name: 'Fixture side chat', attachedToThreadId: threadId,
    turns: [fixtureTurn('style-side', [agentItem('side-answer', 'Side chat fixture.')])] }));
  fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.169.1 (Linux)' }));
  fake.handlers.set('fs/getMetadata', params => {
    assert.equal(params.path, reportPath);
    return { isFile: true, isDirectory: false, isSymlink: false, createdAtMs: 0, modifiedAtMs: 1 };
  });
  fake.handlers.set('account/read', () => ({ account: { type: 'apiKey' }, requiresOpenaiAuth: false }));
  const app = await createNativeWorkbench({
    port: 0, workspace: root, dataDir: join(root, 'data'), socketPath: fake.socketPath, codexHome: join(root, 'codex'),
    hostCatalog: { hosts: [], projects: [], assignments: {} }, feishu: false,
    httpFetch: async () => new Response('Offline fixture', { status: 503 }),
  });
  try {
    const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
      join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    try {
      const results = [];
      for (const theme of ['light', 'dark'] as const) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
        page.setDefaultTimeout(10_000);
        try {
          const pageErrors: string[] = [], static404s: string[] = [], fonts = new Set<string>();
          page.on('pageerror', error => pageErrors.push(error.message));
          page.on('response', response => {
            const url = new URL(response.url());
            if (url.origin !== new URL(app.url).origin) return;
            if (response.status() === 404 && ['font', 'image', 'stylesheet', 'script'].includes(response.request().resourceType())) {
              static404s.push(url.pathname);
            }
            if (response.ok() && url.pathname.startsWith('/source-markdown/fonts/')) fonts.add(url.pathname);
          });
          await page.goto(app.url + '/?initialRoute=' + encodeURIComponent('/local/' + threadId));
          await page.locator('html[data-theme="' + theme + '"]').waitFor({ state: 'attached' });
          await page.getByText('The draft is ready.', { exact: false }).waitFor();
          const summary = page.getByRole('complementary', { name: 'Conversation summary' });
          if (!await summary.isVisible()) await page.getByRole('button', { name: 'Summary', exact: true }).click();
          await summary.locator('.yard-source-output-files').getByRole('button', { name: 'report.md', exact: true }).waitFor();
          await summary.getByRole('button', { name: 'Fixture side chat' }).waitFor();
          await summary.getByRole('button', { name: 'Sources', exact: true }).waitFor();
          const create = summary.getByRole('button', { name: 'Create a file or site', exact: true });
          await create.click();
          await page.getByRole('menuitem', { name: 'Create document', exact: true }).waitFor();
          await page.keyboard.press('Escape');
          const summaryButton = page.getByRole('button', { name: 'Summary', exact: true });
          const measureSummaryLayout = () => page.evaluate(() => {
            const box = (selector: string) => {
              const element = document.querySelector<HTMLElement>(selector);
              if (!element) throw new Error('Missing layout element ' + selector);
              const rect = element.getBoundingClientRect();
              return { left: rect.left, right: rect.right, width: rect.width };
            };
            const main = document.querySelector<HTMLElement>('.yard-source-main');
            const scrim = main ? getComputedStyle(main, '::before') : undefined;
            return {
              main: box('.yard-source-main'), summary: box('.yard-source-summary'), transcript: box('.yard-source-transcript'),
              content: box('.yard-source-transcript-content'), composer: box('.yard-source-composer'),
              scrim: { height: scrim?.height, backdropFilter: scrim?.backdropFilter, backgroundImage: scrim?.backgroundImage },
            };
          });
          const summaryLayouts: Record<string, unknown> = {};
          for (const width of [1440, 1920]) {
            await page.setViewportSize({ width, height: 900 });
            await summary.waitFor({ state: 'visible' });
            await page.waitForTimeout(260);
            const opened = await measureSummaryLayout();
            assert.equal(Math.round(opened.summary.width), 300);
            assert.equal(Math.round(opened.main.right - opened.summary.left), 308);
            assert.ok(Math.abs(opened.content.left - opened.composer.left) <= 1);
            assert.ok(Math.abs(opened.content.right - opened.composer.right) <= 1);
            assert.equal(opened.scrim.height, '40px');
            assert.equal(opened.scrim.backdropFilter, 'none');
            assert.match(opened.scrim.backgroundImage ?? '', /linear-gradient/);
            await summaryButton.click();
            await summary.waitFor({ state: 'hidden' });
            await page.waitForTimeout(260);
            const closed = await page.evaluate(() => {
              const box = (selector: string) => {
                const element = document.querySelector<HTMLElement>(selector);
                if (!element) throw new Error('Missing layout element ' + selector);
                const rect = element.getBoundingClientRect();
                return { left: rect.left, right: rect.right, width: rect.width };
              };
              return { content: box('.yard-source-transcript-content'), composer: box('.yard-source-composer') };
            });
            assert.ok(closed.content.left - opened.content.left >= 152 && closed.content.left - opened.content.left <= 156);
            assert.ok(Math.abs(closed.content.left - closed.composer.left) <= 1);
            assert.ok(Math.abs(closed.content.right - closed.composer.right) <= 1);
            summaryLayouts[String(width)] = { opened, closed };
            await summaryButton.click();
            await summary.waitFor({ state: 'visible' });
          }
          const thinking = page.locator('.yard-activity-shimmer').filter({ hasText: /^Thinking$/ });
          await thinking.first().waitFor();
          await thinking.first().scrollIntoViewIfNeeded();
          assert.ok((await thinking.allTextContents()).every(text => text === 'Thinking'));
          const sweep = await page.waitForFunction(() => {
            const label = document.querySelector('.yard-activity-shimmer-sweeping');
            if (!label) return;
            const style = getComputedStyle(label);
            return [style.animationDuration, style.animationTimingFunction, style.backgroundSize, style.backgroundImage, style.color];
          });
          const sample = await sweep.jsonValue();
          assert.ok(sample);
          const [duration, timing, size, gradient, base] = sample;
          assert.deepEqual([duration, timing, size], ['1s', 'steps(48)', '200% 100%']);
          assert.match(gradient!, /90deg.*255, 255, 255, 0.75/);
          console.log(theme, { base, gradient });
          const controls = await page.locator('.yard-source-right-controls button')
            .evaluateAll(buttons => buttons.map(button => ({ x: button.getBoundingClientRect().x,
              icon: button.querySelector('svg')?.getAttribute('data-yard-icon') })).sort((a, b) => a.x - b.x));
          assert.deepEqual(controls.map(button => button.icon), ['summary', 'sidebarClosed']);
          await page.locator('.katex').waitFor();
          await page.evaluate(() => document.fonts.ready);
          assert.ok(fonts.size > 0, 'No KaTeX fonts fetched');
          const editor = page.getByRole('textbox', { name: 'Work with Codex', exact: true });
          await editor.waitFor();
          const composerBody = page.locator('[data-composer-body]').first();
          const border = () => composerBody.evaluate(node => getComputedStyle(node).borderTopColor);
          const idleBorder = await border();
          await editor.focus();
          assert.notEqual(await border(), idleBorder, 'The Composer border responds to keyboard focus');
          await editor.blur();
          const layoutResult = await page.evaluate(() => {
            const headings = [...document.querySelectorAll('h4')].filter(node => /^(You|ChatGPT) said:$/.test(node.textContent ?? ''));
            const unhidden = headings.filter(node => {
              const rect = node.getBoundingClientRect(), css = getComputedStyle(node);
              return (rect.width > 0 || rect.height > 0) &&
                (!node.classList.contains('sr-only') || rect.width > 1 || rect.height > 1 || css.position !== 'absolute' || css.overflow !== 'hidden');
            }).map(node => node.textContent);
            const buttons = [...document.querySelectorAll('.yard-source-sidebar button, .yard-source-composer button')]
              .filter(node => node.getClientRects().length);
            const defaultBorders = buttons.filter(node => {
              const css = getComputedStyle(node);
              return css.borderStyle.includes('outset') || (parseFloat(css.borderTopWidth) > 0 && css.borderTopColor === 'rgb(118, 118, 118)');
            }).map(node => node.getAttribute('aria-label') ?? node.textContent);
            const sidebar = document.querySelector('.yard-source-sidebar')!;
            let sidebarLists = [...sidebar.querySelectorAll('ul, ol')].filter(node => node.getClientRects().length);
            const hasRealSidebarLists = sidebarLists.length > 0;
            const probe = document.createElement('ul');
            if (!hasRealSidebarLists) {
              probe.append(document.createElement('li'));
              sidebar.append(probe);
              sidebarLists = [probe];
            }
            const outputs = [...document.querySelectorAll('.yard-source-outputs ul')];
            const listTypes = [...sidebarLists, ...outputs].map(node => getComputedStyle(node).listStyleType);
            probe.remove();
            const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
            const sidebarBackground = getComputedStyle(sidebar).backgroundColor;
            const mainBackground = style('.yard-source-workspace').backgroundColor;
            const bubble = style('[data-user-message-bubble]');
            const composer = style('[data-composer-body]');
            const code = style('.yard-source-message-markdown code');
            const summary = style('.yard-source-summary');
            const placeholder = getComputedStyle(document.querySelector('.ProseMirror p[data-empty-paragraph]')!, '::before').content;
            return { unhidden, headings: headings.length, defaultBorders, buttons: buttons.length,
              hasRealSidebarLists, outputs: outputs.length, listTypes, sidebarBackground, mainBackground,
              bubbleBackground: bubble.backgroundColor, bubbleRadius: bubble.borderTopLeftRadius,
              composerBackground: composer.backgroundColor, composerRadius: composer.borderTopLeftRadius,
              composerBorder: composer.borderTopWidth, composerShadow: composer.boxShadow,
              summaryBackground: summary.backgroundColor, codeBackground: code.backgroundColor, placeholder,
              markdownList: style('.yard-source-message-markdown ul').listStyleType };
          });
          const result = { ...layoutResult, summaryLayouts };

          assert.ok(result.headings >= 2);
          assert.deepEqual(result.unhidden, []);
          assert.ok(result.buttons >= 5);
          assert.deepEqual(result.defaultBorders, []);
          assert.ok(result.outputs >= 1);
          assert.ok(result.listTypes.every(type => type === 'none'));
          assert.deepEqual(missingVariables, []);
          for (const background of [result.sidebarBackground, result.bubbleBackground, result.composerBackground,
            result.codeBackground, result.summaryBackground]) assert.notEqual(background, 'rgba(0, 0, 0, 0)');
          assert.notEqual(result.sidebarBackground, result.mainBackground);
          assert.equal(result.bubbleRadius, '22px');
          assert.equal(result.composerRadius, '28px');
          assert.equal(result.composerBorder, '1px');
          assert.notEqual(result.composerShadow, 'none');
          assert.equal(result.markdownList, 'disc');
          assert.equal(result.placeholder, '"Work with Codex"');
          await page.screenshot({ path: theme === 'light' ? '.local/style-parity-check.png' : '.local/style-parity-check-dark.png' });
          const working = page.getByRole('button', { name: /^Worked for / });
          await working.waitFor();
          const initialWork = await working.getAttribute('aria-expanded');
          await working.click();
          assert.notEqual(await working.getAttribute('aria-expanded'), initialWork, 'Work details are collapsible');
          const cell = page.locator('.yard-source-table-scroll td').first();
          assert.ok(await cell.evaluate(node => parseFloat(getComputedStyle(node).paddingTop) > 6));
          const block = page.locator('[data-code-block-source] code').first();
          assert.equal(await block.evaluate(node => getComputedStyle(node).paddingLeft), '0px');
          await editor.pressSequentially('- test');
          await editor.locator('ul').waitFor();
          assert.equal(await editor.locator('ul').evaluate(node => getComputedStyle(node).listStyleType), 'disc');
          await editor.press('Control+a');
          await editor.press('Backspace');
          await page.goto(app.url);
          const heading = page.locator('.yard-source-welcome .heading-xl');
          await heading.waitFor();
          for (const width of [1440, 800, 390, 320]) {
            await page.setViewportSize({ width, height: 850 });
            if (width < 768 && await page.locator('[data-app-shell-sidebar-trigger]').getAttribute('aria-expanded') === 'true') {
              await page.locator('[data-app-shell-sidebar-trigger]').click();
            }
            await page.waitForTimeout(320);
            const metrics = await heading.evaluate(title => {
              const box = title.getBoundingClientRect();
              const composer = document.querySelector('.yard-source-project-rail, [data-composer-body]')!.getBoundingClientRect();
              const send = document.querySelector('.yard-source-send')!.getBoundingClientRect();
              return { size: parseFloat(getComputedStyle(title).fontSize), gap: composer.top - box.bottom,
                width: innerWidth, sendRight: send.right, scroll: document.documentElement.scrollWidth };
            });
            assert.ok(metrics.size >= 22 && metrics.gap >= 0 && metrics.gap <= 64, JSON.stringify(metrics));
            assert.ok(metrics.scroll <= width && metrics.sendRight <= width + 1, JSON.stringify(metrics));
          }
          assert.deepEqual(static404s, []);
          assert.deepEqual(pageErrors, []);
          results.push({ theme, variableCount: variableNames.size, ...result, fonts: [...fonts], static404s, pageErrors });
        } finally {
          await page.close();
        }
      }
      console.log(JSON.stringify(results, null, 2));
    } finally {
      await browser.close();
    }
  } finally {
    await app.close();
  }
} finally {
  await fake.close();
  await rm(root, { recursive: true, force: true });
}
