// Run under the shared heavy-browser lock. Conversations and hosts are synthetic.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { agentItem, createFakeCodex, fixtureThread, fixtureTurn } from '../test/fake-codex.ts';

const source = resolve(process.env.AGENTS_STARTUP_SOURCE ?? '.');
const { createNativeWorkbench } = await import(pathToFileURL(join(source, 'src/native/server.ts')).href) as typeof import('../src/native/server.ts');
const output = resolve(process.env.AGENTS_STARTUP_EVIDENCE ?? '.local/sidebar-startup');
const root = await mkdtemp('/tmp/yard-startup-');
const dataDir = join(root, 'data');
await mkdir(output, { recursive: true });
await mkdir(dataDir);
if (process.env.AGENTS_STARTUP_CONFIGURATION) {
  await cp(process.env.AGENTS_STARTUP_CONFIGURATION, join(dataDir, 'configuration-snapshot'), { recursive: true });
}
const fake = await createFakeCodex(root);
const ids = Array.from({ length: 180 }, (_, i) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`);
const projectPaths = Array.from({ length: 5 }, (_, i) => join(root, 'project-' + i));
await Promise.all(projectPaths.map(path => mkdir(path)));
await writeFile(join(dataDir, 'projects.json'), JSON.stringify(projectPaths.map((path, i) => ({ path, name: `Startup project ${i}` }))));
for (const [i, id] of ids.entries()) {
  fake.threads.set(id, fixtureThread(id, projectPaths[i % 5]!, { name: `Startup conversation ${i}`,
    preview: `Startup question ${i}`, updatedAt: 1_700_001_000 - i, path: join(root, id + '.jsonl'),
    turns: [fixtureTurn(`turn-${i}`, [
      { id: `user-${i}`, type: 'userMessage', content: [{ type: 'text', text: `Startup question ${i}`, text_elements: [] }] },
      { ...agentItem(`answer-${i}`, `Startup answer ${i}`), phase: 'final_answer' },
    ])] }));
}
fake.handlers.set('initialize', () => ({ userAgent: 'codex-tui/0.164.0 (Linux)' }));
fake.handlers.set('getAuthStatus', () => ({ authMethod: 'apikey', authToken: null, requiresOpenaiAuth: false }));
fake.handlers.set('account/gatewayOAuth/read', () => ({ providerId: 'fixture', providerName: 'Fixture', required: false, status: null, error: null }));
fake.handlers.set('thread/resume', params => ({ ...fake.defaultResult('thread/resume', params) as object,
  turnsBackwardsCursor: '0', itemsBackwardsCursor: '0' }));
fake.handlers.set('thread/turns/list', params => {
  const turns = [...fake.threads.get(String(params.threadId))!.turns];
  if (params.sortDirection !== 'asc') turns.reverse();
  const offset = Number(params.cursor ?? 0), limit = Number(params.limit ?? 5);
  return { data: turns.slice(offset, offset + limit).map(turn => ({ ...turn,
    items: params.itemsView === 'notLoaded' ? [] : turn.items, itemsView: params.itemsView ?? 'full',
  })), nextCursor: offset + limit < turns.length ? String(offset + limit) : null, backwardsCursor: null };
});
const hosts = Array.from({ length: 3 }, (_, i) => ({ hostId: `remote-ssh-startup-${i}`,
  displayName: `Startup host ${i}`, sshAlias: `fixture-${i}`, sshHost: 'fixture.invalid', sshPort: null, identity: null }));
await writeFile(join(dataDir, 'native-state.json'), JSON.stringify({ globals: {
  'remote-connection-auto-connect-by-host-id': Object.fromEntries(hosts.map(host => [host.hostId, true])),
} }));
const app = await createNativeWorkbench({ port: 0, dataDir, workspace: root, socketPath: fake.socketPath,
  codexHome: join(root, 'codex'), hostCatalog: { hosts, projects: [], assignments: {} },
  sshStream: (_host, onPaths) => {
    onPaths?.({ homeDirectory: root, codexHome: join(root, 'codex') });
    return createConnection(fake.socketPath);
  }, httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
const browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
  join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const reports: Record<string, unknown>[] = [];
try {
  for (let round = 1; round <= Number(process.env.AGENTS_STARTUP_ROUNDS ?? 3); round++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const state = { firstRow: 0, paint: 0, hosts: [] as string[], longTasks: [] as { at: number; ms: number }[] };
      Object.assign(window, { yardStartupProbe: state });
      window.addEventListener('message', event => {
        if (event.source !== window || event.origin !== location.origin) return;
        const message = event.data;
        if (message?.type === 'codex-app-server-connection-changed' && message.state === 'connected' && !state.hosts.includes(message.hostId)) {
          state.hosts.push(message.hostId);
        }
      });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) state.longTasks.push({ at: entry.startTime, ms: entry.duration });
      }).observe({ type: 'longtask', buffered: true });
      let scheduled = false;
      const observer = new MutationObserver(() => {
        if (scheduled || state.firstRow) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          const row = [...document.querySelectorAll('#app-shell-sidebar [data-app-action-sidebar-thread-row]')]
            .find(row => row.getBoundingClientRect().height > 0 && row.textContent?.trim());
          if (!row) return;
          state.firstRow = performance.now();
          observer.disconnect();
          requestAnimationFrame(() => requestAnimationFrame(() => { state.paint = performance.now(); }));
        });
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const warm of [false, true]) {
      if (warm) await page.reload({ waitUntil: 'commit' });
      else await page.goto(app.url, { waitUntil: 'commit' });
      try {
        await page.waitForFunction(() => (window as unknown as { yardStartupProbe: { paint: number } }).yardStartupProbe.paint > 0,
          undefined, { timeout: 30000 });
      } catch (error) {
        await page.screenshot({ path: join(output, 'failure.png') });
        await writeFile(join(output, 'failure.txt'), await page.locator('body').ariaSnapshot());
        await writeFile(join(output, 'failure.json'), JSON.stringify({ errors, messages: fake.messages }, null, 2));
        throw error;
      }
      const report = await page.evaluate(() => ({
        ...(window as unknown as { yardStartupProbe: object }).yardStartupProbe,
        marks: performance.getEntriesByType('mark').map(entry => ({ name: entry.name, at: entry.startTime })),
        resources: performance.getEntriesByType('resource').map(entry => {
          const resource = entry as PerformanceResourceTiming;
          return { name: resource.name, at: resource.startTime, ms: resource.duration, transfer: resource.transferSize, decoded: resource.decodedBodySize };
        }),
      }));
      const entry = { round, warm, ...report, errors: [...errors] };
      reports.push(entry);
      console.log(JSON.stringify({ ...entry, resources: undefined, longTasks: undefined }));
      if (!warm) await page.screenshot({ path: join(output, `cold-${round}.png`) });
      if (warm) {
        await page.evaluate(() => {
          document.addEventListener('click', () => performance.mark('startup-probe-click'), { once: true, capture: true });
        });
        const click = performance.now();
        await page.locator('#app-shell-sidebar [data-app-action-sidebar-thread-row]')
          .filter({ hasText: 'Startup conversation 0' }).first().click();
        try { await page.getByText('Startup answer 0', { exact: true }).waitFor({ timeout: 15000 }); }
        catch (error) {
          await page.screenshot({ path: join(output, 'history-failure.png') });
          await writeFile(join(output, 'history-failure.txt'), await page.locator('body').ariaSnapshot());
          await writeFile(join(output, 'history-failure.json'), JSON.stringify({ errors, messages: fake.messages }, null, 2));
          throw error;
        }
        Object.assign(entry, { clickToHistoryMs: performance.now() - click,
          clickDispatchMs: await page.evaluate(() => {
            const event = performance.getEntriesByName('startup-probe-click')[0];
            const ready = (window as unknown as { yardStartupProbe: { paint: number } }).yardStartupProbe.paint;
            return event ? event.startTime - ready : null;
          }) });
        await page.screenshot({ path: join(output, `history-${round}.png`) });
        await page.waitForFunction(() => (window as unknown as { yardStartupProbe: { hosts: string[] } }).yardStartupProbe.hosts.length === 4,
          undefined, { timeout: 10000 });
        assert.ok(fake.calls('thread/list').some(call => call.params.cursor != null), 'background pagination must resume');
      }
      assert.deepEqual(errors, []);
    }
    await context.close();
  }
  if (process.argv.includes('--check-empty')) {
    fake.threads.clear();
    const context = await browser.newContext();
    const page = await context.newPage();
    const previous = fake.calls('model/list').length;
    await page.goto(app.url, { waitUntil: 'commit' });
    await page.locator('#app-shell-sidebar').waitFor({ timeout: 15000 });
    await fake.waitForCall('model/list', previous + 1);
    assert.equal(await page.locator('[data-app-action-sidebar-thread-row]').count(), 0);
    reports.push({ emptySidebarLoads: true });
    await context.close();

    // A hidden mobile sidebar has no visible rows. Model setup must still run
    // without relying on the sidebar being opened.
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const mobilePage = await mobile.newPage();
    const previousMobile = fake.calls('model/list').length;
    await mobilePage.goto(app.url, { waitUntil: 'commit' });
    await mobilePage.locator('[data-app-shell-sidebar-trigger][aria-expanded="false"]:visible').first().waitFor({ timeout: 15000 });
    await fake.waitForCall('model/list', previousMobile + 1);
    reports.push({ collapsedSidebarLoads: true });
    await mobile.close();
  }
} finally {
  await writeFile(join(output, 'result.json'), JSON.stringify({ source, reports }, null, 2));
  await browser.close();
  await app.close();
  await fake.close();
  await rm(root, { recursive: true, force: true });
}
