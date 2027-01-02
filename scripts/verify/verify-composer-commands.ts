// Run after building, under /tmp/agents-workbench-heavy.lock. No personal account.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, type Browser, type Locator, type Page } from 'playwright-core';
import type { ThreadResponse, ThreadSettingsResponse } from '@agent-yard/protocol';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createCliResponsesFixture } from '../../test/helpers/cli-responses-fixture.ts';

const root = await mkdtemp('/tmp/yard-commands-'), codexHome = join(root, 'codex'), dataDir = join(root, 'data');
const evidence = resolve(process.env.AGENTS_COMPOSER_EVIDENCE ?? '.local/composer-commands');
const skillName = 'composer-menu-fixture', skillDir = join(codexHome, 'skills', '中文 (fixture)');
await Promise.all([mkdir(skillDir, { recursive: true }), mkdir(dataDir), mkdir(evidence, { recursive: true })]);
await writeFile(join(root, 'mention-fixture.md'), 'Composer file reference');
await writeFile(join(skillDir, 'SKILL.md'), `---\nname: ${skillName}\ndescription: Exercise the composer skill menu\n---\nCOMPOSER_SKILL_FIXTURE_INSTRUCTION\n`);
// Keep the home composer projectless. A legacy path-as-ID catalog entry cannot
// be resolved by CLI project/read and would prevent the initial config/read.
const title = 'Composer fixture response 1';
const twelve = '一二三四五六七八九十甲👩🏽‍💻';
const twentyFour = twelve + '一二三四五六七八九十乙👨‍👩‍👧‍👦';
const quoteResponse = [title, '先 **刷新**，再 👩🏽‍💻 **刷新** 完成。', twentyFour, twentyFour + '末',
  '多行 **完整尾句**。', '`<b>literal</b>`',
  ...Array.from({ length: 26 }, (_, i) => `Context paragraph ${i + 1}.`)].join('\n\n');
const bodies: string[] = [];
let holdNext = false, releaseHeld: (() => void) | undefined;
const provider = await createCliResponsesFixture(body => {
  bodies.push(body);
  const text = bodies.length === 1 ? quoteResponse : 'Composer fixture response ' + bodies.length + (bodies.length === 2 ? '\n\n刷新' : '');
  return { text,
    ...(holdNext ? { wait: new Promise<void>(resolve => { holdNext = false; releaseHeld = resolve; }) } : {}) };
});
await writeFile(join(codexHome, 'config.toml'), `model = "gpt-5.2-codex"
model_provider = "fixture"
approval_policy = "never"
sandbox_mode = "danger-full-access"
[features]
code_mode = false
[model_providers.fixture]
name = "Composer fixture"
base_url = "http://127.0.0.1:${provider.port}/v1"
wire_api = "responses"
requires_openai_auth = false
`, { mode: 0o600 });
const socketPath = join(root, 'backend.sock');
const cli = spawn(process.env.AGENTS_TEST_CODEX_BIN ?? 'codex', ['app-server', '--listen', 'unix://' + socketPath], {
  cwd: root, env: { PATH: process.env.PATH, CODEX_HOME: codexHome, LANG: 'C.UTF-8' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let cliLog = '';
cli.stdout.on('data', value => { cliLog = (cliLog + value).slice(-32000); });
cli.stderr.on('data', value => { cliLog = (cliLog + value).slice(-32000); });
let app: Awaited<ReturnType<typeof createYardServer>> | undefined, browser: Browser | undefined, page: Page | undefined;
const checks: string[] = [], errors: string[] = [];
const draftHeights: Record<string, unknown>[] = [];
const report: Record<string, unknown> = { reference: '26.1013.40934', checks, errors, draftHeights };
async function waitFor(check: () => boolean | Promise<boolean>, label: string) {
  for (let attempt = 0; attempt < 200; attempt++) { if (await check()) return; await delay(100); }
  throw new Error('Timed out: ' + label);
}

async function selectBackwards(source: Locator, extent: 'exact' | 'two-paragraphs' | 'padded' = 'exact') {
  const { text, backwards } = await source.evaluate(async (element, extent) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    // Let the editor observe the keyboard selection first. Unlike a real drag
    // into a reply, setBaseAndExtent alone doesn't blur the focused composer.
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    await frame();
    await frame();
    document.querySelector<HTMLElement>('[data-codex-composer="true"]:focus')?.blur();
    const range = document.createRange();
    range.selectNodeContents(element);
    if (extent === 'two-paragraphs') {
      const last = element.nextElementSibling!;
      range.setEnd(last, last.childNodes.length);
    } else if (extent === 'padded') {
      const before = element.previousSibling as Text, after = element.nextSibling as Text;
      range.setStart(before, before.length - 1);
      range.setEnd(after, 1);
    }
    const selection = getSelection()!;
    selection.setBaseAndExtent(range.endContainer, range.endOffset, range.startContainer, range.startOffset);
    await frame();
    return {
      text: selection.toString(),
      backwards: selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset &&
        selection.focusNode === range.startContainer && selection.focusOffset === range.startOffset,
    };
  }, extent);
  assert.ok(backwards && text.trim(), `Expected a backward ${extent} reply selection, got ${JSON.stringify(text)}`);
  return text;
}

async function checkAnchor(menu: Locator, last: Locator) {
  await menu.waitFor({ timeout: 5000 });
  const endpoint = await last.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = Array.from(range.getClientRects()).filter(r => r.width && r.height).at(-1)!;
    return { x: rect.right, y: rect.bottom + 4 };
  });
  const box = await menu.boundingBox();
  assert.ok(box && Math.abs(box.x - endpoint.x) <= 2 && Math.abs(box.y - endpoint.y) <= 2,
    `Menu ${JSON.stringify(box)} must start just after the last line ${JSON.stringify(endpoint)}`);
}

async function checkMentionStyle(chip: Locator, kind: string) {
  await chip.waitFor();
  const style = await chip.evaluate(node => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--yard-custom-accent, var(--color-text-accent))';
    node.closest('.ProseMirror')!.parentElement!.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const { color, backgroundColor, borderRadius } = getComputedStyle(node);
    return { color, accent, backgroundColor, borderRadius, kind: node.getAttribute('data-mention-kind') };
  });
  assert.equal(style.kind, kind);
  assert.equal(style.color, style.accent, kind);
  assert.notEqual(style.backgroundColor, 'rgba(0, 0, 0, 0)', kind);
  assert.equal(style.borderRadius, '5px', kind);
}

// Selection text includes rendered paragraph breaks; DOM Range offsets do not.
async function expectedQuote(target: Locator, text: string, threadId: string, twoParagraphs = false) {
  const { id, turn, start, end } = await target.evaluate((node, two) => {
    const body = node.closest('[data-markdown-text-style="assistant-message"]')!;
    const range = document.createRange();
    range.selectNodeContents(body);
    range.setEndBefore(node);
    const start = range.toString().length;
    range.setEndAfter(two ? node.nextElementSibling! : node);
    return { start, end: range.toString().length, id: body.closest('[data-response-id]')!.getAttribute('data-response-id'),
      turn: body.closest('[data-message-navigation-turn]')!.getAttribute('data-message-navigation-turn') };
  }, twoParagraphs);
  assert.ok(id && turn);
  const scope = JSON.stringify(['codex', 'local', threadId]).replaceAll('"', '&quot;');
  return `<quote msg="${id}" range="${start}-${end}" turn="${turn}" scope="${scope}">${text}</quote>`;
}

// A wrapped inline's bounding-box center may be over unrelated text.
async function clickPreview(page: Page, quote: Locator, wrapped = false) {
  const hit = await quote.locator('[data-quote-preview]:visible').evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = Array.from(range.getClientRects()).filter(r => r.width && r.height);
    const last = lines.at(-1)!;
    const x = last.left + last.width / 2, y = last.top + last.height / 2;
    return { x, y, wrapped: last.top > lines[0]!.top + lines[0]!.height * .6,
      matches: document.elementFromPoint(x, y)?.closest('[data-response-quote]') === element.closest('[data-response-quote]') };
  });
  assert.ok(hit.matches, 'Click must land on the requested quote');
  if (wrapped) assert.ok(hit.wrapped, 'The long preview should wrap within the narrow sentence');
  await page.mouse.click(hit.x, hit.y);
}

// Compare DOM text offsets, not range node identity: boundaries between two
// inline text nodes have multiple equivalent Range representations.
async function checkHighlight(page: Page, source: Locator, twoParagraphs = false) {
  await waitFor(() => source.evaluate((target, twoParagraphs) => {
    const selector = '[data-markdown-text-style="assistant-message"]';
    const body = target.closest(selector)!;
    const ranges = [...CSS.highlights.values()].flatMap(highlight => [...highlight]).filter(range =>
      (range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement)?.closest(selector));
    const [actual] = ranges;
    if (ranges.length !== 1 || !actual || !body.contains(actual.startContainer) || !body.contains(actual.endContainer)) return false;
    const prefix = document.createRange();
    prefix.selectNodeContents(body);
    const offset = (node: Node, index: number) => {
      prefix.setEnd(node, index);
      return prefix.toString().length;
    };
    const last = twoParagraphs ? target.nextElementSibling! : target;
    const viewport = target.closest('[role="region"]')!.getBoundingClientRect();
    return offset(actual.startContainer, actual.startOffset) === offset(target, 0) &&
      offset(actual.endContainer, actual.endOffset) === offset(last, last.childNodes.length) &&
      target.getBoundingClientRect().top >= viewport.top - 1 && last.getBoundingClientRect().bottom <= viewport.bottom + 1;
  }, twoParagraphs), 'only the exact original reply range is highlighted inside its conversation');
  assert.equal(await page.locator('.yard-response-selection').count(), 0, 'Jumping must not re-select the source');
}

async function draftLines(editor: Locator) {
  return editor.evaluate(element => Array.from(element.children, block => {
    const copy = block.cloneNode(true) as Element;
    for (const quote of copy.querySelectorAll('span[data-response-quote]')) quote.replaceWith('❝');
    return copy.textContent;
  }));
}

async function checkShortQuoteLine(preview: Locator, suffix: '' | 'x') {
  const row = await preview.evaluate(element => {
    const paragraph = element.closest('p')!, quote = element.closest('[data-response-quote]')!;
    const selection = getSelection();
    if (!selection?.isCollapsed || !selection.rangeCount || !paragraph.contains(selection.focusNode)) {
      throw new Error('The side draft must have a caret in the quote paragraph');
    }
    const caret = selection.getRangeAt(0), after = document.createRange();
    after.setStartAfter(quote);
    if (after.comparePoint(caret.startContainer, caret.startOffset) < 0) throw new Error('Caret before the quote');
    after.setEnd(caret.startContainer, caret.startOffset);
    const box = paragraph.getBoundingClientRect(), text = element.getBoundingClientRect();
    const style = getComputedStyle(paragraph);
    const line = parseFloat(style.lineHeight) || Math.max(text.height, parseFloat(style.fontSize) * 1.2);
    const delta = (rect?: DOMRect) => rect?.height ? Math.abs((text.top + text.bottom - rect.top - rect.bottom) / 2) : null;
    // Chromium can return an empty collapsed Range at an element boundary.
    // Measure the paragraph itself (the editor has a min-height) and the next real glyph too.
    return { line, height: box.height, room: box.right - text.right, suffix: after.toString(),
      caretDelta: delta(caret.getBoundingClientRect()), glyphDelta: delta([...after.getClientRects()].find(r => r.width && r.height)) };
  });
  assert.equal(row.suffix, suffix);
  assert.ok(row.room > row.line, 'The short side quote must have room for another character without wrapping');
  assert.ok(row.height < row.line * 1.5 && (row.caretDelta === null || row.caretDelta < row.line / 2),
    `An inline quote must not put the caret on an empty next line: ${JSON.stringify(row)}`);
  if (suffix) assert.ok(row.glyphDelta !== null && row.glyphDelta < row.line / 2, `Typing must stay on the quote line: ${JSON.stringify(row)}`);
  return row;
}

try {
  if (process.env.AGENTS_TEST_MASKED_APP) {
    assert.deepEqual(await readdir(process.env.AGENTS_TEST_MASKED_APP), []);
    report.desktopInstallationUnavailable = true;
  }
  await waitFor(async () => { try { await access(socketPath); return true; } catch { return false; } }, 'CLI socket');
  app = await createYardServer({ port: 0, dataDir, codexHome, workspace: root, socketPath, sourceWorkspace: true,
    hostCatalog: { hosts: [], projects: [], assignments: {} }, httpFetch: async () => new Response('Offline fixture', { status: 503 }) });
  report.cli = app.control.server?.userAgent;
  const { thread } = await app.control.request<ThreadResponse>('thread/start', { cwd: root, historyMode: 'paginated' }, { mutating: true });
  await app.control.request('thread/name/set', { threadId: thread.id, name: 'Composer command fixture' }, { mutating: true });
  browser = await chromium.launch({ executablePath: process.env.AGENTS_TEST_CHROMIUM ??
    join(homedir(), '.cache/ms-playwright/chromium-1228/chrome-linux64/chrome'), headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  page = await context.newPage();
  let deferConfig = false;
  const configIds = new Set<string>(), heldConfig: (() => void)[] = [];
  await page.routeWebSocket('**/native-host', socket => {
    const backend = socket.connectToServer();
    socket.onMessage(bytes => {
      const message = JSON.parse(String(bytes));
      if (deferConfig && message.type === 'mcp-request' && message.request?.method === 'config/read') configIds.add(message.request.id);
      backend.send(bytes);
    });
    backend.onMessage(bytes => {
      const message = JSON.parse(String(bytes));
      if (deferConfig && message.type === 'mcp-response' && configIds.has(message.message?.id)) heldConfig.push(() => socket.send(bytes));
      else socket.send(bytes);
    });
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(app.url + '/local/' + thread.id, { waitUntil: 'commit' });
  const editor = () => page!.locator('main [data-codex-composer="true"]').first();
  const replaceDraft = async (text: string) => {
    await editor().press('ControlOrMeta+a'); await editor().press('Backspace');
    if (text) await page!.keyboard.insertText(text);
  };
  const enterNarrowViewport = async () => {
    // Collapse on desktop rather than racing the mobile drawer's first render.
    await page!.getByRole('button', { name: 'Hide sidebar', exact: true, expanded: true }).click();
    await page!.getByRole('button', { name: 'Show sidebar', exact: true, expanded: false }).waitFor();
    await page!.setViewportSize({ width: 390, height: 844 });
    await waitFor(() => editor().evaluate(node => {
      const box = node.getBoundingClientRect();
      return innerWidth === 390 && innerHeight === 844 && !node.closest('[inert]') &&
        box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
    }), 'narrow composer is interactive and fully inside the viewport');
  };
  const verifyDraftHeight = async (label: string) => {
    const draft = Array.from({ length: 80 }, (_, index) => `第${index + 1}行：长草稿应在输入区内滚动。`).join('\n');
    const measure = () => editor().evaluate(element => {
      const scroll = element.parentElement!, rect = scroll.getBoundingClientRect();
      return { height: rect.height, top: rect.top, bottom: rect.bottom, viewport: innerHeight,
        client: scroll.clientHeight, content: scroll.scrollHeight, scrollTop: scroll.scrollTop };
    });
    await replaceDraft('Short draft');
    const short = await measure();
    const expand = page!.getByRole('button', { name: 'Expand text input', exact: true });
    const collapse = page!.getByRole('button', { name: 'Collapse text input', exact: true });
    await waitFor(async () => !await expand.isVisible(), label + ': no expansion control for short drafts');
    await replaceDraft(draft);
    const long = await measure();
    draftHeights.push({ label, short, long });
    assert.ok(long.height > short.height && long.height <= long.viewport / 4 + 1, label + ': bounded growth');
    assert.ok(long.top >= 0 && long.bottom < long.viewport && long.content > long.client, label + ': internal scrolling');
    assert.equal((await editor().locator('p').allTextContents()).join('\n'), draft);
    await editor().press('ControlOrMeta+End');
    await waitFor(async () => { const value = await measure(); return value.scrollTop + value.client >= value.content - 1; }, label + ': last line reachable');
    const sendButton = page!.getByRole('button', { name: 'Send message', exact: true });
    const send = await sendButton.boundingBox();
    assert.ok(send && send.y >= 0 && send.y + send.height <= long.viewport, label + ': send stays visible');
    await page!.screenshot({ path: join(evidence, label.toLowerCase().replaceAll(' ', '-') + '.png') });
    await editor().press('ControlOrMeta+Home');
    await waitFor(async () => (await measure()).scrollTop === 0, label + ': first line reachable');
    await expand.click();
    await waitFor(async () => (await measure()).height > long.height + 1, label + ': expands upward');
    const expanded = await measure();
    draftHeights.push({ label: label + ' expanded', ...expanded });
    assert.ok(expanded.height <= expanded.viewport * .6 + 1 && expanded.top >= 46, label + ': expanded editor fits the viewport');
    assert.ok(expanded.top < long.top && Math.abs(expanded.bottom - long.bottom) <= 1, label + ': footer stays anchored');
    assert.equal((await editor().locator('p').allTextContents()).join('\n'), draft);
    assert.equal(await collapse.getAttribute('aria-expanded'), 'true');
    await page!.screenshot({ path: join(evidence, label.toLowerCase().replaceAll(' ', '-') + '-expanded.png') });
    if (label === 'Desktop composer') {
      await page!.setViewportSize({ width: 1440, height: 460 });
      await waitFor(async () => {
        const [value, button] = await Promise.all([measure(), sendButton.boundingBox()]);
        return value.height <= 276 && value.top >= 46 && !!button && button.y >= 0 && button.y + button.height <= 460;
      }, 'expanded composer and send button adapt to a reduced viewport');
      const resizedSend = await sendButton.boundingBox();
      assert.ok(resizedSend && resizedSend.y >= 0 && resizedSend.y + resizedSend.height <= 460, 'expanded send remains visible after viewport resize');
      await page!.setViewportSize({ width: 1440, height: 1000 });
    }
    await collapse.press('Enter');
    await waitFor(async () => (await measure()).height === long.height, label + ': keyboard collapse restores the default limit');
    await editor().press('ControlOrMeta+z');
    assert.notEqual((await editor().locator('p').allTextContents()).join('\n'), draft, label + ': undo history retained');
    await editor().press('ControlOrMeta+Shift+z');
    assert.equal((await editor().locator('p').allTextContents()).join('\n'), draft, label + ': redo retains the original draft');
    await expand.click();
    await replaceDraft('');
    await waitFor(async () => !await collapse.isVisible() && !await expand.isVisible(), label + ': clearing an expanded editor resets the control');
    await replaceDraft('Short draft');
    assert.equal((await measure()).height, short.height, label + ': shrinks after deletion');
    await replaceDraft('');
    checks.push(label + ': 80-line drafts stay bounded, expand upward, collapse by keyboard, preserve text and undo history, scroll to both ends and reset after clearing.');
  };
  const menu = () => page!.getByRole('dialog', { name: 'Composer commands', exact: true });
  const option = (name: string) => menu().getByRole('option', { name, exact: true });
  const choose = async (query: string, name: string) => {
    await replaceDraft('/' + query);
    await option(name).click();
  };
  await editor().waitFor({ timeout: 60000 });
  await waitFor(async () => (await editor().getAttribute('contenteditable')) === 'true', 'editor');
  assert.equal(await editor().getAttribute('spellcheck'), 'false', 'The composer opts out of browser spellcheck');
  checks.push('The composer disables browser spellcheck.');
  await verifyDraftHeight('Desktop composer');
  await replaceDraft('/');
  await option(skillName).waitFor();
  await page.screenshot({ path: join(evidence, 'slash-desktop.png') });
  await replaceDraft('/status');
  await option('Status').waitFor();
  await menu().getByRole('status').waitFor({ state: 'hidden' });
  // CLI versions may also expose skills such as create-statusline for /status.
  // Wait for discovery before testing stable keyboard selection.
  await editor().press('ArrowDown'); await editor().press('ArrowUp'); await editor().press('Enter');
  await page.getByRole('dialog', { name: 'Conversation status' }).waitFor();
  assert.equal(bodies.length, 0, 'Choosing a command must not send a model request');
  await page.getByRole('dialog', { name: 'Conversation status' }).getByRole('button', { name: 'Close' }).click();
  await replaceDraft('Keep this unsent draft /sta');
  await menu().waitFor(); await editor().press('Escape');
  await menu().waitFor({ state: 'hidden' });
  assert.equal(await editor().innerText(), 'Keep this unsent draft /sta');
  await editor().press('Home');
  await menu().waitFor({ state: 'hidden' });
  await replaceDraft('/tmp/example/file.txt');
  await menu().waitFor({ state: 'hidden' });
  checks.push('Slash filtering, arrow/Enter selection and Escape retain the draft; paths stay literal and commands do not send messages.');

  await replaceDraft('Keep this draft');
  await page.getByRole('button', { name: 'Add files and more', exact: true }).click();
  await option('Files and folders').waitFor();
  assert.equal(await menu().getByRole('searchbox').count(), 0);
  assert.equal(await option('Model').count(), 0);
  assert.equal(await menu().getByText('Add', { exact: true }).count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await editor().innerText(), 'Keep this draft');
  await editor().press('End'); await page.keyboard.insertText(' /model');
  await option('Model').click();
  await page.getByRole('menuitem', { name: 'Select model', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await editor().innerText(), 'Keep this draft ');
  await choose('permissions', 'Permissions');
  await page.getByRole('menu', { name: 'Change permissions' }).waitFor();
  await page.keyboard.press('Escape');
  checks.push('Plus presents the native Add section without a search field or settings; slash commands open existing model and permissions pickers and retain the draft.');

  await choose('mcp', 'MCP');
  await page.getByRole('dialog', { name: 'MCP servers', exact: true }).waitFor();
  await page.getByRole('dialog', { name: 'MCP servers', exact: true }).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Add files and more', exact: true }).click();
  const chosenFile = page.waitForEvent('filechooser');
  await option('Files and folders').click();
  await (await chosenFile).setFiles({ name: 'selected.txt', mimeType: 'text/plain', buffer: Buffer.from('Selected file bytes') });
  await page.getByRole('button', { name: 'Preview selected.txt', exact: true }).waitFor();
  checks.push('File selection uploads actual bytes through the existing attachment pipeline; MCP opens its existing host page.');

  await replaceDraft('$composer-menu');
  await option(skillName).click();
  await checkMentionStyle(editor().locator('[data-skill-name="composer-menu-fixture"]'), 'skill');
  await editor().press('End'); await page.keyboard.insertText(' @mention-fixture');
  await option('mention-fixture.md').click();
  await checkMentionStyle(editor().locator('[data-composer-reference-kind="file"]'), 'file');
  checks.push('$skill and @file selections have an accent foreground and a visible rounded background.');

  await replaceDraft('/composer-menu-fixture');
  await option(skillName).waitFor(); await editor().press('Tab');
  await editor().locator('[data-skill-name="composer-menu-fixture"]').waitFor();
  await editor().press('End'); await page.keyboard.insertText(' Follow the selected skill.');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await waitFor(() => bodies.length > 0, 'skill request');
  assert.match(bodies.at(-1)!, /COMPOSER_SKILL_FIXTURE_INSTRUCTION/, 'The real CLI must load the selected skill content');
  await page.getByText('Composer fixture response 1', { exact: true }).waitFor();
  checks.push('A real CLI loads the selected skill, including a path with spaces, parentheses and Chinese characters.');

  const replyBody = page.locator('.yard-source-agent-message').filter({ hasText: title }).first();
  const reply = replyBody.getByText(title, { exact: true });
  const transcript = page.getByRole('region', { name: 'Conversation', exact: true }).first();
  const selectionMenu = page.locator('.yard-response-selection');
  const action = (name: string) => selectionMenu.getByRole('button', { name, exact: true });
  const quote = editor().locator('p > span[data-response-quote]');
  const previews = quote.locator('[data-quote-preview]:visible');
  const exact = replyBody.getByText(twentyFour, { exact: true });
  const long = replyBody.getByText(twentyFour + '末', { exact: true });
  await replaceDraft('我能在和之间继续发消息吗？');
  await editor().press('Home');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await reply.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await reply.click({ clickCount: 3 });
  await checkAnchor(selectionMenu, reply);
  await selectionMenu.screenshot({ path: join(evidence, 'menu.png') });
  await action('Side Question').waitFor({ timeout: 5000 });
  await action('Quote').click();
  await quote.waitFor({ timeout: 5000 });
  assert.equal(await quote.getAttribute('data-response-quote'), await replyBody.getAttribute('data-response-id'));
  assert.deepEqual(await draftLines(editor()), ['我能在❝和之间继续发消息吗？']);
  assert.equal(await previews.textContent(), title.slice(0, 24) + '…');
  assert.ok(await previews.evaluate(node => {
    const style = getComputedStyle(node), text = getComputedStyle(node.closest('p')!);
    return style.fontSize === text.fontSize && style.color !== text.color;
  }), 'The inline preview uses the surrounding text size and its own accent');

  await page.keyboard.press('ArrowRight');
  await selectBackwards(long);
  await action('Quote').click();
  assert.equal(await previews.nth(1).textContent(), twentyFour + '…', 'The 25th grapheme triggers truncation');
  await page.keyboard.press('ControlOrMeta+z');
  assert.deepEqual(await draftLines(editor()), ['我能在❝和之间继续发消息吗？']);
  await selectBackwards(exact);
  await action('Quote').click();
  assert.deepEqual(await previews.allTextContents(), [title.slice(0, 24) + '…', twentyFour]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await selectBackwards(exact);
  await action('Quote').click();
  const three = ['我能在❝和❝之间❝继续发消息吗？'], two = ['我能在❝和❝之间继续发消息吗？'];
  assert.deepEqual(await draftLines(editor()), three);
  await editor().screenshot({ path: join(evidence, 'multiple.png') });
  await page.keyboard.press('Backspace');
  assert.deepEqual(await draftLines(editor()), two);
  await page.keyboard.press('ControlOrMeta+z');
  assert.deepEqual(await draftLines(editor()), three);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  assert.deepEqual(await draftLines(editor()), two);
  await transcript.evaluate(node => { node.scrollTop = node.scrollHeight; });
  assert.ok(await reply.evaluate(node => node.getBoundingClientRect().bottom < node.closest('[role="region"]')!.getBoundingClientRect().top));
  const height = await editor().evaluate(node => node.clientHeight);
  await clickPreview(page, quote.first());
  await checkHighlight(page, reply);
  assert.equal(await editor().evaluate(node => node.clientHeight), height);
  assert.equal(await page.locator('.yard-quote-popup').count(), 0);
  await page.keyboard.insertText('正常');
  assert.deepEqual(await draftLines(editor()), ['我能在❝和❝之间正常继续发消息吗？']);
  await page.screenshot({ path: join(evidence, 'jump.png') });
  await page.waitForFunction(() => [...CSS.highlights.values()].every(highlight => ![...highlight].some(range =>
    range.startContainer.parentElement?.closest('[data-response-id]'))), undefined, { timeout: 4200 });
  checks.push('Real cursor insertion, duplicate-only Backspace, undo/redo, scrolling to the selected text and typing at the unchanged cursor.');

  await page.keyboard.press('End');
  await page.keyboard.insertText(' Explain this');
  await editor().screenshot({ path: join(evidence, 'comment.png') });
  await page.keyboard.press('Shift+Enter');
  const followup = 'Follow-up text 请再解释下面这句：';
  await page.keyboard.insertText(followup);
  const selected = (await selectBackwards(long, 'two-paragraphs')).trim();
  assert.ok(selected.startsWith(twentyFour + '末\n') && selected.endsWith('多行 完整尾句。'));
  await checkAnchor(selectionMenu, replyBody.locator('p').filter({ hasText: '完整尾句' }));
  await action('Quote').click();
  assert.equal(await previews.nth(2).textContent(), twentyFour + '…');
  const richDraft = ['我能在❝和❝之间正常继续发消息吗？ Explain this', followup + '❝'];
  assert.deepEqual(await draftLines(editor()), richDraft);
  await page.locator('main [data-composer-body]').first().screenshot({ path: join(evidence, 'response-quote.png') });
  const settings = await context.newPage();
  await settings.goto(app.url + '/?initialRoute=/settings/general-settings', { waitUntil: 'commit' });
  const language = settings.getByRole('combobox', { name: /^(Language|界面语言|语言)$/ });
  await language.click(); await settings.locator('[role="option"][data-option-value="zh-CN"]').click();
  await page.bringToFront();
  await selectBackwards(exact);
  await action('引用').waitFor({ timeout: 5000 });
  await action('侧边提问').waitFor({ timeout: 5000 });
  await page.keyboard.press('Escape');
  await selectionMenu.waitFor({ state: 'hidden' });
  assert.deepEqual(await draftLines(editor()), richDraft);
  await page.reload();
  await quote.nth(2).waitFor({ timeout: 5000 });
  assert.deepEqual(await draftLines(editor()), richDraft);
  await reply.dblclick({ position: { x: 20, y: 10 } });
  await action('引用').waitFor({ timeout: 5000 });
  await settings.bringToFront();
  await language.click(); await settings.locator('[role="option"][data-option-value="en-US"]').click();
  await action('Quote').waitFor({ timeout: 5000 });
  await action('Side Question').waitFor({ timeout: 5000 });
  await settings.close();
  await page.bringToFront();
  await transcript.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await selectionMenu.waitFor({ state: 'hidden' });
  checks.push('Explicit language changes reach an existing menu; selection dismissal, locale and the rich draft survive reload without translating the content.');

  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await enterNarrowViewport();
  await waitFor(async () => (await previews.nth(2).textContent()) === twelve + '…', '12 intact graphemes on narrow screens');
  assert.ok(await editor().evaluate(node => node.scrollWidth <= node.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth));
  await clickPreview(page, quote.nth(2), true);
  await checkHighlight(page, long, true);
  await page.screenshot({ path: join(evidence, 'quote-mobile-dark.png') });
  await selectBackwards(exact);
  await selectionMenu.waitFor();
  const menuBox = await selectionMenu.boundingBox();
  assert.ok(menuBox && menuBox.x >= 7 && menuBox.y >= 7 && menuBox.x + menuBox.width <= 383 && menuBox.y + menuBox.height <= 837);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await waitFor(async () => (await previews.nth(2).textContent()) === twentyFour + '…', 'desktop preview restored');
  assert.deepEqual(await draftLines(editor()), richDraft);
  const firstWire = await expectedQuote(reply, title, thread.id);
  const exactWire = await expectedQuote(exact, twentyFour, thread.id);
  const longWire = await expectedQuote(long, selected, thread.id, true);
  await editor().press('Enter');
  await waitFor(() => bodies.length >= 2, 'quote request');
  const expected = `我能在${firstWire}和${exactWire}之间正常继续发消息吗？ Explain this\n${followup}${longWire}`;
  const inputs: { role: string; content: { type: string; text: string }[] }[] = JSON.parse(bodies.at(-1)!).input;
  const lastUser = inputs.filter(item => item.role === 'user').at(-1)!;
  assert.deepEqual(lastUser.content.filter(part => part.type === 'input_text').map(part => part.text), [expected]);
  report.quoteRequest = expected;
  const secondReply = page.getByText('Composer fixture response 2', { exact: true });
  await secondReply.waitFor();
  checks.push('A wrapped 390px dark preview jumps from its last line. The real CLI receives full quotes and the exact typed paragraphs.');

  const sent = transcript.locator('[data-markdown-text-style="user-message"]').filter({ hasText: followup });
  const chips = sent.locator('span[data-response-quote]');
  await chips.nth(2).waitFor({ timeout: 5000 });
  assert.deepEqual(await chips.locator('[data-quote-preview]:visible').allTextContents(),
    [title.slice(0, 24) + '…', twentyFour, twentyFour + '…']);
  assert.equal(await chips.locator('[role="link"][tabindex="0"]').count(), 3);
  assert.equal(await chips.getByRole('button').count(), 0);
  assert.ok(!(await sent.innerText()).includes('<quote'));
  assert.equal(await chips.first().getAttribute('data-response-quote'), await replyBody.getAttribute('data-response-id'));
  await chips.first().scrollIntoViewIfNeeded();
  await clickPreview(page, chips.first());
  await checkHighlight(page, reply);
  checks.push('Sent user chips retain their previews and jump back to the exact highlighted source.');

  const end = await secondReply.elementHandle();
  assert.ok(end);
  await replyBody.getByText('Context paragraph 26.', { exact: true }).evaluate(async (start, end) => {
    start.scrollIntoView({ block: 'center', behavior: 'instant' });
    getSelection()!.setBaseAndExtent(start, 0, end, end.childNodes.length);
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, end);
  assert.equal(await selectionMenu.count(), 0, 'Selections spanning two assistant replies must not offer a quote');
  await replaceDraft('主聊草稿');
  const repeated = replyBody.locator('strong').filter({ hasText: '刷新' });
  assert.equal(await repeated.count(), 2);
  assert.equal(await selectBackwards(repeated.last(), 'padded'), ' 刷新 ');
  await action('Side Question').click({ timeout: 5000 });
  const sideEditor = page.locator('.yard-source-sidechat [data-codex-composer="true"]');
  const sideQuote = sideEditor.locator('p > span[data-response-quote]');
  await sideQuote.waitFor({ timeout: 5000 });
  assert.equal(await sideQuote.locator('[data-quote-preview]:visible').textContent(), '刷新');
  assert.deepEqual(await draftLines(sideEditor), ['❝']);
  assert.equal(await editor().textContent(), '主聊草稿');
  assert.equal(await quote.count(), 0);
  const sidePreview = sideQuote.locator('[data-quote-preview]:visible');
  await waitFor(() => sideEditor.evaluate(node => node === document.activeElement), 'side composer focus after the first quote');
  const alone = await checkShortQuoteLine(sidePreview, '');
  await page.keyboard.press('x');
  assert.deepEqual(await draftLines(sideEditor), ['❝x']);
  report.sideQuoteLines = { alone, typed: await checkShortQuoteLine(sidePreview, 'x') };
  await page.keyboard.press('Backspace');
  assert.deepEqual(await draftLines(sideEditor), ['❝']);
  checks.push('The first short side quote, trailing caret and the next typed glyph share one physical line.');
  await sideQuote.evaluate(element => {
    const link = element.tabIndex >= 0 ? element : element.querySelector<HTMLElement>('[tabindex="0"], a, button');
    link?.focus();
  });
  assert.ok(await sideQuote.evaluate(element => element.contains(document.activeElement)));
  await page.keyboard.press('Enter');
  await checkHighlight(page, repeated.last());
  assert.equal(bodies.length, 2, 'Keyboard navigation must not submit the side draft');
  await page.screenshot({ path: join(evidence, 'side-quote.png') });
  await sideEditor.press('End');
  await page.keyboard.press('Backspace');
  await sideQuote.waitFor({ state: 'detached', timeout: 5000 });
  assert.equal(await editor().textContent(), '主聊草稿');
  checks.push('A padded reverse selection targets only the second matching word in the parent; side-chat Enter navigates and Backspace removes just that quote.');

  await editor().press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  assert.equal(await editor().evaluate(() => getSelection()?.toString()), '主');
  const literal = replyBody.getByText('<b>literal</b>', { exact: true });
  await selectBackwards(literal);
  await action('Quote').click();
  assert.deepEqual(await draftLines(editor()), ['主❝聊草稿']);
  assert.equal(await previews.textContent(), '<b>literal</b>');
  assert.equal(await previews.locator('b').count(), 0, 'Selected text is not HTML');
  await replaceDraft('');
  await page.keyboard.type('```');
  const pre = editor().locator('pre');
  const code = pre.locator('code');
  await pre.waitFor({ state: 'visible' });
  await code.waitFor({ state: 'attached' });
  await page.keyboard.insertText('a+b');
  await code.waitFor({ state: 'visible' });
  assert.equal(await code.textContent(), 'a+b');
  await page.keyboard.press('ArrowLeft');
  await selectBackwards(exact);
  await action('Quote').click();
  assert.equal(await code.textContent(), `a+“${twentyFour}”b`);
  assert.equal(await quote.count(), 0);
  checks.push('A nonempty editor selection stays intact, HTML-looking text is literal, and code receives plain full quotes at the cursor.');

  deferConfig = true;
  await page.goto(app.url + '/', { waitUntil: 'commit' });
  await editor().waitFor();
  await waitFor(() => heldConfig.length > 0, 'delayed composer settings');
  assert.ok(await page.locator('.yard-source-model-trigger-group button[aria-haspopup="menu"]').isDisabled());
  await replaceDraft('/status'); await option('Status').waitFor({ timeout: 5000 });
  deferConfig = false; heldConfig.splice(0).forEach(release => release()); configIds.clear();
  await waitFor(() => page!.locator('.yard-source-model-trigger-group button[aria-haspopup="menu"]').isEnabled(), 'loaded model settings');
  await option('Status').click();
  await page.getByRole('dialog', { name: 'Conversation status' }).getByRole('button', { name: 'Close' }).click();
  checks.push('A slash menu opened before new-chat settings load remains usable after the real config reply arrives.');
  await choose('plan', 'Plan mode');
  await page.getByRole('button', { name: 'Turn off plan mode', exact: true }).waitFor();
  await replaceDraft('Plan the composer fixture task.');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await page.waitForURL(url => (url.searchParams.get('initialRoute') ?? url.pathname).startsWith('/local/'));
  await waitFor(() => bodies.length >= 3, 'new plan request');
  const location = new URL(page.url());
  const planId = (location.searchParams.get('initialRoute') ?? location.pathname).split('/local/')[1]!;
  await page.getByText('Composer fixture response 3', { exact: true }).waitFor();
  const planned = await app.control.request<ThreadSettingsResponse>('thread/resume', { threadId: planId, historyMode: 'paginated' });
  assert.equal(typeof planned.collaborationMode === 'string' ? planned.collaborationMode : planned.collaborationMode?.mode, 'plan');
  await choose('chat', 'Chat mode');
  await waitFor(async () => {
    const current = await app!.control.request<ThreadSettingsResponse>('thread/resume', { threadId: planId, historyMode: 'paginated' });
    return (typeof current.collaborationMode === 'string' ? current.collaborationMode : current.collaborationMode?.mode) === 'default';
  }, 'default collaboration mode');
  checks.push('Plan mode reaches the first turn of a new real CLI chat; Chat mode changes the existing conversation back to default.');

  await choose('compact', 'Compact');
  await waitFor(() => bodies.length >= 4, 'context compaction');
  await waitFor(async () => {
    const result = await app!.control.request<ThreadResponse>('thread/read', { threadId: planId, includeTurns: true });
    return result.thread.turns?.some(turn => turn.items.some(item => item.type === 'contextCompaction')) ?? false;
  }, 'native compaction item');
  checks.push('Compact calls the real backend and records a native contextCompaction item.');

  holdNext = true;
  await replaceDraft('HOLD_COMPOSER_TURN');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await waitFor(() => !!releaseHeld, 'running turn');
  await replaceDraft('/compact'); await option('Compact').waitFor();
  assert.equal(await option('Compact').isDisabled(), true);
  const count = bodies.length;
  await editor().press('Enter');
  assert.equal(await editor().innerText(), '/compact');
  assert.equal(bodies.length, count);
  await editor().press('Escape'); await replaceDraft('');
  await page.getByRole('button', { name: 'Stop generating', exact: true }).click();
  await waitFor(async () => {
    const current = await app!.control.request<ThreadResponse>('thread/read', { threadId: planId, includeTurns: true });
    return current.thread.turns?.at(-1)?.status === 'interrupted';
  }, 'stop receipt before releasing the held model response');
  releaseHeld?.(); releaseHeld = undefined;
  checks.push('A running task disables Compact; Enter cannot send the disabled command or create another request.');

  const dismissNotice = page.getByRole('button', { name: 'Dismiss Full access warning for this session', exact: true });
  if (await dismissNotice.isVisible()) await dismissNotice.click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await enterNarrowViewport();
  await verifyDraftHeight('Narrow composer');
  await page.setViewportSize({ width: 390, height: 460 });
  await verifyDraftHeight('Reduced viewport composer');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Add files and more', exact: true }).click();
  await menu().waitFor();
  const box = await menu().boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.y >= 0);
  await page.screenshot({ path: join(evidence, 'plus-mobile-dark.png') });
  await page.keyboard.press('Escape');
  await replaceDraft('/status');
  await option('Status').waitFor();
  await page.screenshot({ path: join(evidence, 'slash-mobile-dark.png') });
  const slashBox = await menu().boundingBox();
  assert.ok(slashBox && slashBox.x >= 0 && slashBox.x + slashBox.width <= 390 && slashBox.y >= 0);
  await editor().press('Enter');
  await page.getByRole('dialog', { name: 'Conversation status' }).waitFor();
  checks.push('Plus and slash menus fit 390px dark screens and execute filtered slash commands.');
  assert.deepEqual(errors, []);
  report.ok = true;
} catch (error) {
  report.ok = false; report.error = error instanceof Error ? error.stack : String(error);
  if (page && !page.isClosed()) {
    await page.screenshot({ path: join(evidence, 'failure.png') }).catch(() => {});
    await writeFile(join(evidence, 'failure.txt'), await page.locator('body').ariaSnapshot().catch(() => 'Unavailable'));
  }
  process.exitCode = 1;
} finally {
  releaseHeld?.();
  await writeFile(join(evidence, 'result.json'), JSON.stringify(report, null, 2));
  await writeFile(join(evidence, 'cli.log'), cliLog);
  await browser?.close(); await app?.close();
  if (cli.exitCode === null && cli.signalCode === null) {
    const closed = once(cli, 'close');
    cli.kill('SIGTERM'); await closed;
  }
  await new Promise<void>(resolve => provider.server.close(() => resolve()));
  await rm(root, { recursive: true, force: true });
  console.log(JSON.stringify(report, null, 2));
}
