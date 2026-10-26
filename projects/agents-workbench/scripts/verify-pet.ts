// Run after build, with the shared heavy-operation lock held:
// flock /tmp/agents-workbench-heavy.lock node --use-env-proxy scripts/verify-pet.ts
// AGENTS_PLAYWRIGHT_MODULE and AGENTS_CHROMIUM_EXECUTABLE may point to an
// existing Playwright installation/browser. No dependencies are installed here.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createNativeWorkbench } from '../src/native/server.ts';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.AGENTS_PLAYWRIGHT_MODULE || 'playwright-core');
const output = resolve(process.env.AGENTS_PET_EVIDENCE || '.local/pet-evidence/web');
const root = await mkdtemp('/tmp/aw-pet-ui-');
const options = {
  port: 0, dataDir: join(root, 'data'), codexHome: join(root, 'home'), workspace: root,
  socketPath: process.env.AGENTS_CODEX_SOCKET || join(homedir(), '.codex/app-server-control/app-server-control.sock'),
};
const checks: string[] = [], errors: string[] = [];
const motion: Record<string, string[]> = {};
let app: Awaited<ReturnType<typeof createNativeWorkbench>> | undefined;
let browser: any, page: any;
let failure: string | null = null;
const passed = (name: string) => { checks.push(name); console.log('PASS', name); };

try {
  await mkdir(output, { recursive: true });
  const pet = join(options.codexHome, 'pets/local-owl');
  await mkdir(pet, { recursive: true });
  // Exercise the original local manifest contract using a shipped sprite.
  await copyFile('.local/renderer-26.1013.40934/assets/hoots-spritesheet-v8-21cacd193ace.webp', join(pet, 'spritesheet.webp'));
  await writeFile(join(pet, 'pet.json'), JSON.stringify({ displayName: '验收猫头鹰', spriteVersionNumber: 2 }));
  app = await createNativeWorkbench(options);
  browser = await chromium.launch({ headless: true, executablePath: process.env.AGENTS_CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', (error: Error) => errors.push(error.message));
  page.setDefaultTimeout(15000);
  const overlay = page.locator('[data-workbench-pet]');
  const show = page.getByRole('button', { name: /^(显示 Mini|Show mini|唤醒 Mini|Wake Mini)$/i });
  const hide = page.getByRole('button', { name: /^(隐藏 Mini|Hide mini|关闭 Mini|Close Mini)$/i });
  const sprite = () => overlay.locator('.web-pet-sprite');
  async function waitFor(check: () => Promise<boolean>, message: string) {
    const end = Date.now() + 10000;
    while (!await check()) {
      assert.ok(Date.now() < end, message);
      await page.waitForTimeout(100);
    }
  }
  async function frames(count = 12) {
    const positions: string[] = [];
    for (let i = 0; i < count; i++) {
      positions.push(await sprite().evaluate((element: HTMLElement) => {
        const frame = [...element.querySelectorAll('*')].find(node => getComputedStyle(node).backgroundImage !== 'none');
        return frame ? getComputedStyle(frame).backgroundPosition : 'missing';
      }));
      await page.waitForTimeout(140);
    }
    return positions;
  }
  async function decodedSprite() {
    return sprite().evaluate(async (element: HTMLElement) => {
      const frame = element.querySelector<HTMLElement>('[data-codex-pet-id]')!;
      const image = new Image();
      image.src = JSON.parse(getComputedStyle(frame).backgroundImage.slice(4, -1));
      await image.decode();
      return [image.naturalWidth, image.naturalHeight, frame.clientWidth, frame.clientHeight];
    });
  }

  await page.goto(app.url);
  // A fresh browser initializes the original remote configuration before the
  // profile menu appears. This can exceed the normal interaction timeout.
  await page.getByRole('button', { name: /^(打开个人资料菜单|Open profile menu)$/i }).click({ timeout: 60000 });
  await page.getByRole('menuitem', { name: /^(显示虚拟宠物|显示 Mini|Show (pet|mini))(\s|$)/i }).click();
  await overlay.waitFor();
  await overlay.getByRole('button', { name: '关闭宠物' }).click();
  await overlay.waitFor({ state: 'detached' });
  passed('the original profile menu can open the pet and the floating close control closes it');
  await page.getByRole('button', { name: /^(打开个人资料菜单|Open profile menu)$/i }).click();
  await page.getByRole('menuitem', { name: /^(设置|Settings)(\s|$)/i }).click();
  await page.getByText(/^(Mini 与虚拟宠物|Mini & Pets)$/i).first().click();
  await show.waitFor();
  await page.getByRole('button', { name: /^Hoots\b/ }).click();
  await show.click();
  await overlay.waitFor();
  await hide.waitFor();
  assert.equal(await sprite().getAttribute('aria-label'), '抚摸 Hoots');
  await hide.click();
  await overlay.waitFor({ state: 'detached' });
  await show.click();
  await sprite().waitFor();
  assert.deepEqual(await decodedSprite(), [1536, 2288, 112, 121]);
  passed('profile menu → settings → Mini & Pets → Show mini displays the shipped Hoots sprite');
  await page.mouse.move(1400, 20);
  motion.idle = await frames(24);
  assert.ok(new Set(motion.idle).size > 1 && !motion.idle.includes('missing'), 'idle sprite must animate across time');
  await sprite().hover();
  await waitFor(async () => await sprite().locator('[data-codex-pet-state]').getAttribute('data-codex-pet-state') === 'jumping', 'hover did not start jumping');
  motion.hover = await frames();
  assert.ok(new Set(motion.hover).size > 1, 'hover sprite must animate across time');
  assert.notEqual(motion.hover[2], motion.idle[2], 'hover must change the sprite row');
  await sprite().click();
  await waitFor(async () => await sprite().locator('[data-codex-pet-state]').getAttribute('data-codex-pet-state') === 'waving', 'click did not start waving');
  motion.click = await frames();
  assert.notEqual(motion.click[1], motion.hover[1], 'click must change the sprite row');
  await page.screenshot({ path: join(output, 'open.png') });
  passed('idle, hover/jump and click/wave advance through different sprite frames');

  await page.getByRole('button', { name: /^(自定义|Customize)$/i }).click();
  await page.locator('#pet-size').press('End');
  await waitFor(async () => await sprite().evaluate((e: HTMLElement) => e.clientWidth) === 224, 'size did not reach 224');
  await page.keyboard.press('Escape');
  await page.reload();
  await overlay.waitFor();
  assert.equal(await sprite().getAttribute('aria-label'), '抚摸 Hoots');
  assert.equal(await sprite().evaluate((e: HTMLElement) => e.clientWidth), 224);
  passed('original selection, size and open toggle persist after refresh');
  await page.getByRole('button', { name: /^(无|None)(\s|$)/i }).click();
  await waitFor(async () => await sprite().count() === 0, 'None did not hide the sprite');
  await page.reload();
  await overlay.waitFor();
  assert.equal(await sprite().count(), 0);
  await page.getByRole('button', { name: /^Hoots\b/ }).click();
  await sprite().waitFor();
  passed('the original None choice persists; choosing a pet restores its shape');

  const local = page.getByRole('button', { name: /^验收猫头鹰/ });
  await local.click();
  await waitFor(async () => await sprite().getAttribute('aria-label') === '抚摸 验收猫头鹰', 'custom sprite was not loaded');
  const customImage = await sprite().evaluate((e: HTMLElement) => [...e.querySelectorAll('*')].some(node => getComputedStyle(node).backgroundImage.includes('data:image/webp;base64,')));
  assert.ok(customImage, 'custom pet must use its manifest sprite');
  assert.deepEqual(await decodedSprite(), [1536, 2288, 224, 243]);
  await page.reload();
  await waitFor(async () => await sprite().getAttribute('aria-label') === '抚摸 验收猫头鹰', 'custom selection did not survive refresh');
  passed('original customAvatars service loads and preserves a local manifest pet');

  await page.getByRole('button', { name: /^(自定义|Customize)$/i }).click();
  await page.getByRole('button', { name: /^(重置|Reset)$/i }).click();
  await page.keyboard.press('Escape');
  await waitFor(async () => await sprite().evaluate((e: HTMLElement) => e.clientWidth) === 112, 'size reset failed');
  const handle = overlay.getByRole('button', { name: '拖动宠物' });
  const before = await overlay.boundingBox(), grip = await handle.boundingBox();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2 + 80, grip.y + grip.height / 2 - 60, { steps: 8 });
  await page.mouse.up();
  await waitFor(async () => (await overlay.boundingBox()).x > before.x + 70, 'pointer drag did not move the pet');
  const moved = await overlay.boundingBox();
  await handle.focus();
  await handle.press('ArrowUp');
  await waitFor(async () => (await overlay.boundingBox()).y < moved.y - 5, 'keyboard position did not move the pet');
  const positioned = await overlay.boundingBox();
  await page.reload();
  await overlay.waitFor();
  const restored = await overlay.boundingBox();
  assert.ok(Math.abs(restored.x - positioned.x) < 2 && Math.abs(restored.y - positioned.y) < 2);
  passed('pointer drag and keyboard positioning persist after refresh');

  // Restart only this runner's host to verify disk persistence, with the daemon untouched.
  const port = Number(new URL(app.url).port);
  await app.close();
  app = undefined;
  app = await createNativeWorkbench({ ...options, port });
  await page.goto(app.url);
  await overlay.waitFor();
  await waitFor(async () => await sprite().getAttribute('aria-label') === '抚摸 验收猫头鹰', 'custom selection did not survive host restart');
  const restarted = await overlay.boundingBox();
  assert.ok(Math.abs(restarted.x - positioned.x) < 2 && Math.abs(restarted.y - positioned.y) < 2);
  passed('open state, selection and position survive an isolated host restart');
  const editor = page.locator('[contenteditable=true]').first();
  await editor.waitFor();
  await editor.fill('宠物验收草稿，不发送。');
  await editor.focus();
  const petBounds = await overlay.boundingBox(), editorBounds = await editor.boundingBox();
  assert.ok(petBounds.x + petBounds.width <= editorBounds.x || petBounds.x >= editorBounds.x + editorBounds.width ||
    petBounds.y + petBounds.height <= editorBounds.y || petBounds.y >= editorBounds.y + editorBounds.height, 'pet overlaps the chat input');
  await sprite().click();
  assert.ok(await editor.evaluate((e: HTMLElement) => e === document.activeElement || e.contains(document.activeElement)));
  await page.keyboard.type('继续输入');
  assert.ok((await editor.innerText()).includes('继续输入'));
  await page.screenshot({ path: join(output, 'chat-focus.png') });
  passed('the pet leaves the chat input unobstructed and mouse interaction preserves its draft and focus');

  // The shipped configuration can hide this preference. Exercise its original
  // host setting contract, then use a real outside click to verify Web behavior.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => { window.removeEventListener('message', listener); reject(Error('visibility setting timed out')); }, 10000);
    const listener = (event: MessageEvent) => {
      if (event.source !== window || event.data.type !== 'workbench-pet-state' || event.data.state.visibility !== 'on-demand') return;
      window.clearTimeout(timeout); window.removeEventListener('message', listener); resolve();
    };
    window.addEventListener('message', listener);
    void (window as any).electronBridge.sendMessageFromView({ type: 'fetch', requestId: crypto.randomUUID(), url: 'vscode://codex/set-setting',
      body: JSON.stringify({ key: 'pet-visibility', value: 'on-demand' }) }).catch(reject);
  }));
  await page.waitForTimeout(150);
  await editor.click();
  await overlay.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /^(打开个人资料菜单|Open profile menu)$/i }).click();
  await page.getByRole('menuitem', { name: /^(显示虚拟宠物|显示 Mini|Show (pet|mini))(\s|$)/i }).click();
  await overlay.waitFor();
  passed('the original on-demand preference hides on outside click and can reopen from the menu');

  await page.setViewportSize({ width: 402, height: 844 });
  const small = await overlay.boundingBox();
  assert.ok(small.x >= 0 && small.x + small.width <= 402 && small.y >= 0 && small.y + small.height <= 844);
  await page.screenshot({ path: join(output, 'narrow.png') });
  passed('the floating pet remains inside a 402px viewport');
  await overlay.getByRole('button', { name: '关闭宠物' }).click();
  await overlay.waitFor({ state: 'detached' });
  await page.reload();
  await page.locator('[contenteditable=true]').first().waitFor();
  assert.equal(await overlay.count(), 0);
  const saved = JSON.parse(await readFile(join(options.dataDir, 'native-state.json'), 'utf8'));
  assert.equal(saved.globals['electron-avatar-overlay-open'], false);
  assert.equal(saved.settings['pet-visibility'], 'on-demand');
  passed('close remains closed after refresh and is saved to disk');
  const status = await (await fetch(app.url + '/api/status')).json();
  assert.ok(!status.unsupported.some((method: string) => /avatar|pet/i.test(method)), 'a pet host method is still unsupported');
  assert.deepEqual(errors, []);
  passed('no page errors or unsupported pet host requests');
} catch (error) {
  failure = String(error);
  if (page) await page.screenshot({ path: join(output, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  try { await writeFile(join(output, 'report.json'), JSON.stringify({ checks, errors, motion, failure }, null, 2)); }
  finally {
    try { if (browser) await browser.close(); }
    finally {
      try { if (app) await app.close(); }
      finally { await rm(root, { recursive: true, force: true }); }
    }
  }
}
