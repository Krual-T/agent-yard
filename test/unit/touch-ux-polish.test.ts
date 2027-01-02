import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
import test from 'node:test';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const loader = `
  import { readFile } from 'node:fs/promises';
  import { fileURLToPath } from 'node:url';
  import { transform } from ${JSON.stringify(import.meta.resolve('esbuild'))};
  export async function load(url, context, nextLoad) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    if (!url.endsWith('.tsx')) return nextLoad(url, context);
    const sourcefile = fileURLToPath(url);
    const { code } = await transform(await readFile(sourcefile, 'utf8'), {
      loader: 'tsx',
      format: 'esm',
      jsx: 'automatic',
      sourcefile,
    });
    return { format: 'module', source: code, shortCircuit: true };
  }
`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, { parentURL: import.meta.url });

function globals(values: Record<string, unknown>) {
  const previous = Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(values)) Object.defineProperty(globalThis, key, { configurable: true, value });
  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  };
}

test('touch or coarse input docks the selection; fine mouse and pen stay anchored', async t => {
  t.after(globals({ matchMedia: () => Object.assign(new EventTarget(), { matches: false }) }));
  const { resolveSelectionPlacement } = await import('../../packages/web-ui/src/features/conversation/response-selection.tsx');
  for (const [pointerType, coarsePointer, expected] of [
    ['touch', false, 'dock'], ['touch', true, 'dock'], ['mouse', true, 'dock'], ['pen', true, 'dock'],
    ['mouse', false, 'anchor'], ['pen', false, 'anchor'], ['', false, 'anchor'],
  ] as const) assert.equal(resolveSelectionPlacement({ pointerType, coarsePointer }), expected);
});

test('sidebar yields at 240ms before movement and always yields to a selection', async t => {
  t.after(globals({ matchMedia: () => Object.assign(new EventTarget(), { matches: false }) }));
  const { SIDEBAR_LONG_PRESS_MS, shouldAbortSidebarDrag } = await import('../../packages/web-ui/src/features/sidebar/sidebar-gesture.ts');
  assert.equal(SIDEBAR_LONG_PRESS_MS, 240);
  for (const [moving, elapsedMs, hasSelection, expected] of [
    [false, 0, false, false], [false, 239, false, false], [false, 240, false, true], [false, 500, false, true],
    [true, 240, false, false], [true, 500, false, false], [false, 1, true, true], [true, 1, true, true],
  ] as const) assert.equal(shouldAbortSidebarDrag({ moving, elapsedMs, hasSelection }), expected,
    JSON.stringify({ moving, elapsedMs, hasSelection }));
});

test('directory URLs encode paths and names once and only include nonlocal host IDs', async () => {
  const { directoryDownloadUrl } = await import('../../packages/web-ui/src/features/outputs/output-types.ts');
  for (const [path, host, name, expected] of [
    ['/home/user/docs', 'local', undefined, 'docs.zip'], ['/srv/app/src', 'fayu-dev', 'src', 'src.zip'],
    ['/srv/中文 + #&', 'ssh:lab', '存档 #1&2.zip', '存档 #1&2.zip'],
  ] as const) {
    const value = directoryDownloadUrl(path, host, name);
    assert.ok(value.startsWith('/api/files/download-directory?'));
    const url = new URL(value, 'http://localhost');
    assert.equal(url.hash, '');
    assert.deepEqual([...url.searchParams].sort(), Object.entries({ path, name: expected,
      ...(host === 'local' ? {} : { hostId: host }) }).sort());
  }
});

// Only the external browser surface used by React DOM and the native clipboard fallback.
// React owns event delegation, hooks, reconciliation and Lucide SVG rendering.
function browser() {
  class Element extends EventTarget {
    nodeType = 1;
    nodeName: string;
    tagName: string;
    ownerDocument: typeof doc;
    parentNode: Element | null = null;
    children: Element[] = [];
    attrs = new Map<string, string>();
    style = {};
    textContent = '';
    constructor(tag: string) {
      super();
      this.nodeName = this.tagName = tag.toUpperCase();
      this.ownerDocument = doc;
    }
    get isConnected() { return this.parentNode !== null; }
    get firstChild() { return this.children[0] ?? null; }
    setAttribute(key: string, value: string) { this.attrs.set(key, String(value)); }
    removeAttribute(key: string) { this.attrs.delete(key); }
    appendChild(child: Element) { this.children.push(child); child.parentNode = this; return child; }
    append(child: Element) { this.appendChild(child); }
    removeChild(child: Element) { this.children.splice(this.children.indexOf(child), 1); child.parentNode = null; }
    remove() { this.parentNode?.removeChild(this); }
    select() {}
  }
  const doc = Object.assign(new EventTarget(), {
    nodeType: 9, activeElement: null, getSelection: () => null, execCommand: () => false,
    createElement: (tag: string): Element => new Element(tag),
    createElementNS: (_ns: string, tag: string): Element => new Element(tag),
  });
  const body = new Element('body');
  const document = Object.assign(doc, { body, documentElement: new Element('html') });
  const container = body.appendChild(new Element('div'));
  return { container, document, HTMLElement: Element, window: { document, HTMLIFrameElement: class {}, setTimeout, clearTimeout } };
}

for (const state of ['copied', 'failed'] as const) {
  test(`MessageCopy renders idle → ${state} after the clipboard settles`, async () => {
    const { MessageCopy } = await import('../../packages/web-ui/src/features/messages/message-copy.tsx');
    const { container, ...dom } = browser();
    const writes: string[] = [];
    const clipboard = { async writeText(text: string) {
      writes.push(text);
      if (state === 'failed') throw new Error('denied');
    } };
    const restore = globals({ ...dom, navigator: { clipboard }, IS_REACT_ACT_ENVIRONMENT: true });
    try {
      const root = createRoot(container as unknown as HTMLElement);
      try {
        await act(async () => root.render(createElement(MessageCopy, { label: 'Copy', text: '正文' })));
        const button = container.children[0];
        assert.equal(button.tagName, 'BUTTON');
        assert.equal(button.attrs.get('data-copy-state'), 'idle');
        const click = new Event('click', { bubbles: true, cancelable: true });
        Object.defineProperty(click, 'target', { value: button });
        await act(async () => { container.dispatchEvent(click); });
        assert.deepEqual(writes, ['正文']);
        const rendered = container.children[0];
        assert.equal(rendered.attrs.get('data-copy-state'), state);
        assert.ok(rendered.attrs.get('aria-label'));
        const icon = rendered.children.find(node => node.tagName === 'SVG');
        assert.match(icon?.attrs.get('class') ?? '', state === 'copied' ? /lucide-check\b/ : /lucide-(circle-alert|alert-circle)\b/);
        assert.ok(container.children.find(node => node.attrs.get('role') === 'status')?.textContent.trim());
      } finally { await act(async () => root.unmount()); }
    } finally { restore(); }
  });
}

const source = (path: string) => readFile(new URL(`../../packages/${path}`, import.meta.url), 'utf8');
const ui = (path: string) => source(`web-ui/src/${path}`);

// Track enclosing blocks rather than accepting an unrelated earlier @media rule.
function rules(css: string) {
  const stack: { selector: string; body: string }[] = [];
  const result: { selector: string; body: string; parents: string[] }[] = [];
  for (const [, text, brace] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)([{}])/g)) {
    if (brace === '{') {
      const parts = text.split(';');
      const selector = parts.pop()!.trim();
      if (stack.length && parts.length) stack[stack.length - 1]!.body += parts.join(';') + ';';
      stack.push({ selector, body: '' });
    } else {
      const frame = stack.pop()!;
      const body = (frame.body + text).trim();
      if (body) result.push({ selector: frame.selector, body, parents: stack.map(item => item.selector) });
    }
  }
  return result;
}

test('reset removes tap flash, preserves keyboard focus and gates discrete overlay motion', async () => {
  const reset = rules(await ui('styles/reset.css'));
  assert.ok(reset.some(r => /\bhtml\b/.test(r.selector) && /-webkit-tap-highlight-color:\s*transparent/.test(r.body)));
  const controls = reset.filter(r => /\bbutton\b/.test(r.selector)).map(r => r.body).join(';');
  assert.match(controls, /touch-action:\s*manipulation/);
  assert.match(controls, /-webkit-touch-callout:\s*none/);
  assert.match(controls, /user-select:\s*none/);
  assert.ok(!reset.some(r => /^(?:\*|:where\(\*.*\))$/.test(r.selector) && /outline:\s*(none|0)/.test(r.body)));
  for (const target of [':popover-open', 'dialog:modal']) {
    const overlay = reset.filter(r => [r.selector, ...r.parents].some(s => s.includes(target)));
    assert.ok(overlay.some(r => (r.selector === '@starting-style' || r.parents.includes('@starting-style')) && /opacity:\s*0/.test(r.body)), target);
    assert.ok(overlay.some(r => /allow-discrete/.test(r.body) && r.parents.some(s => /prefers-reduced-motion:\s*no-preference/.test(s))
      && /:not\(\[data-reduced-motion=["']?true/.test([...r.parents, r.selector].join(' '))), target);
  }
});

test('shell copy, activity caret and inactive tab close hide only on hover-capable devices', async () => {
  const workspace = rules(await ui('app/workspace.css'));
  const conversation = rules(await ui('features/conversation/conversation-sources.css'));
  for (const [sheet, target, opacity] of [
    [workspace, /\.yard-source-shell-log[^{}]*\.yard-source-message-icon/, 0.72],
    [workspace, /\.yard-source-activity-caret/, 0.55],
    [conversation, /\.yard-source-labeled-tab[^{}]*button:not\(/, 0.65],
  ] as const) {
    const matching = sheet.filter(r => target.test(r.selector));
    const hidden = matching.filter(r => /\bopacity:\s*0\s*(?:;|$)/.test(r.body));
    const hover = (r: typeof sheet[number]) => r.parents.some(s => /@media.*\(hover:\s*hover\)/.test(s));
    assert.ok(hidden.length && hidden.every(hover), String(target));
    assert.ok(matching.some(r => !hover(r) && Number(/\bopacity:\s*([.\d]+)/.exec(r.body)?.[1]) === opacity), String(target));
  }
});

test('viewport, dock and dictation account for mobile safe areas and dynamic height', async () => {
  assert.match(await source('host-server/src/server.ts'), /<meta\b[^>]*name=["']viewport["'][^>]*viewport-fit=cover/);
  const workspace = rules(await ui('app/workspace.css'));
  assert.ok(workspace.some(r => r.selector.includes('.yard-source-main') && /padding-bottom:[^;]*safe-area-inset-bottom/.test(r.body)));
  assert.ok(workspace.some(r => /\.yard-response-selection\[data-placement=["']?dock["']?\]/.test(r.selector) && /bottom:/.test(r.body)));
  assert.match(await ui('features/conversation/response-selection.tsx'), /data-placement=\{/);
  assert.match(await ui('features/composer/dictation.css'), /\.yard-dictation-status\s*\{[^}]*max-height:[^;]*100dvh/);
});

test('engine thumb is decorative and sized by the selected button; keyboard focus stays visible', async () => {
  const entry = await ui('app/entry.tsx');
  assert.match(entry, /<span\b(?=[^>]*yard-engine-switch-thumb)(?=[^>]*aria-hidden=(?:["']true["']|\{true\}))[^>]*>/);
  assert.match(entry, /data-thumb-ready=|dataset\.thumbReady\s*=\s*['"]true['"]/);
  const css = await ui('features/acp/acp-conversation.css');
  for (const variable of ['--yard-switch-x', '--yard-switch-w']) {
    assert.ok(entry.includes(variable) && css.includes(variable));
  }
  assert.match(css, /\.yard-engine-switch-thumb\s*\{[^}]*transform:\s*translateX\(/);
  assert.match(css, /\.yard-engine-switch-btn:focus-visible\s*\{[^}]*outline:\s*2px/);
});

test('switching harnesses, motion options, and PR tabs causes zero margin or font-weight layout shift', async () => {
  const acp = rules(await ui('features/acp/acp-conversation.css'));
  const wrap = acp.filter(r => r.selector === '.yard-acp-composer-wrap');
  assert.ok(wrap.length > 0);
  assert.ok(wrap.every(r => !/\bmargin-bottom\s*:/.test(r.body)), 'ACP composer wrap must not add extra bottom margin vs Codex composer');

  const workspace = rules(await ui('app/workspace.css'));
  assert.ok(workspace.some(r => r.selector.includes('[data-composer-placement="home"]') && r.selector.includes('[data-composer-input]') && /min-height:\s*44px/.test(r.body)));

  const pages = rules(await ui('app/workspace-pages.css'));
  assert.ok(pages.some(r => r.selector === '.yard-appearance .yard-motion button' && /font-weight:\s*500/.test(r.body)));
  assert.ok(pages.filter(r => r.selector === '.yard-appearance .yard-motion button[aria-pressed=true]').every(r => !/font-weight/.test(r.body)));

  const codeup = rules(await ui('features/integrations/codeup/codeup-review.css'));
  assert.ok(codeup.some(r => r.selector === '.yard-codeup-pr .yard-codeup-pr-tabs button' && /font-weight:\s*550/.test(r.body)));
  assert.ok(codeup.filter(r => r.selector === '.yard-codeup-pr .yard-codeup-pr-tabs button[aria-selected="true"]').every(r => !/font-weight/.test(r.body)));

  const conversation = rules(await ui('features/conversation/conversation-sources.css'));
  assert.ok(conversation.some(r => r.parents.some(p => /@media.*\(hover:\s*none\)/.test(p))
    && r.selector.includes('.yard-source-labeled-tab[data-active="false"] > button[role="tab"]')
    && /padding-inline-end:\s*29px/.test(r.body)));
});

test('mobile viewport shell bleeds to bottom edge while inner panes reserve safe-area padding', async () => {
  const visual = await source('host-server/src/visual-feedback.ts');
  assert.match(visual, /:root\[data-workbench-mobile-viewport\]\s*#root\s*\{[^}]*height:\s*var\(--workbench-viewport-height\)\s*;/);
  assert.match(visual, /:root\[data-workbench-mobile-viewport\]\s*#root\s*>\s*\[data-app-shell-frame\]\s*\{[^}]*height:\s*calc\(var\(--workbench-viewport-height\)\s*\/\s*var\(--codex-window-zoom,\s*1\)\)\s*!important\s*;/);
  assert.doesNotMatch(visual, /--workbench-viewport-height\)\s*-\s*env\(safe-area-inset-bottom/);

  const workspace = rules(await ui('app/workspace.css'));
  const navigation = rules(await ui('app/navigation.css'));
  assert.ok(workspace.some(r => r.selector === '.yard-source-nav' && /padding:[^;]*safe-area-inset-bottom/.test(r.body)));
  assert.ok(navigation.some(r => r.selector === '.yard-rail' && /padding:[^;]*safe-area-inset-bottom/.test(r.body)));
});

test('mobile overlay drawer locks frame overflow, widens to min(88cqw, 368px), dims full-height scrim, and hides touch quick-action clutter', async () => {
  const workspace = rules(await ui('app/workspace.css'));
  const sidebar = rules(await ui('features/sidebar/sidebar.css'));

  assert.ok(workspace.some(r => r.selector === '.yard-source-frame' && /\boverflow:\s*clip\b/.test(r.body)));
  const mobile = workspace.filter(r => r.parents.some(p => /@media\s*\(max-width:\s*767px\)/.test(p)));
  assert.ok(mobile.some(r => r.selector === '.yard-source-frame' && /--yard-sidebar-width:\s*min\(88cqw,\s*368px\)/.test(r.body)));
  assert.ok(!mobile.some(r => r.selector.includes('.yard-source-workspace') && /translateX\(var\(--yard-sidebar-offset\)\)/.test(r.body)),
    'mobile workspace must remain stationary underneath the overlay drawer');
  assert.ok(mobile.some(r => r.selector === '.yard-source-sidebar-dismiss' && /inset:\s*0\s+0\s+0\s+var\(--yard-sidebar-width\)/.test(r.body)));
  assert.ok(mobile.some(r => r.selector === '.yard-source-sidebar-dismiss::before' && /background:\s*rgb\(15 18 24 \/ 36%\)/.test(r.body)));

  const hoverNoneWorkspace = workspace.filter(r => r.parents.some(p => /@media\s*\(hover:\s*none\)/.test(p)));
  assert.ok(!hoverNoneWorkspace.some(r => r.selector.includes('.yard-source-thread') && /padding-inline-end:\s*64px/.test(r.body)),
    'touch thread rows must not reserve 64px for persistent Pin/Archive buttons');
  assert.ok(hoverNoneWorkspace.some(r => r.selector.includes('.yard-source-thread-group:not([data-has-lineage]) > .yard-source-thread-quick')
    && /opacity:\s*0/.test(r.body) && /pointer-events:\s*none/.test(r.body)));

  const hoverNoneSidebar = sidebar.filter(r => r.parents.some(p => /@media\s*\(hover:\s*none\)/.test(p)));
  assert.ok(!hoverNoneSidebar.some(r => /padding-inline-end:\s*calc\(64px/.test(r.body)),
    'lineage rows on touch must only reserve space for the lineage pill, not 64px + lineage');
  assert.ok(hoverNoneSidebar.some(r => r.selector === '.yard-source-thread-quick-actions'
    && /opacity:\s*0/.test(r.body) && /pointer-events:\s*none/.test(r.body)));
});

test('SidebarThreadRow opens context menu on stationary touch long-press, suppresses click/duplicate contextmenu, and cancels on drag or tap', async () => {
  const { SidebarThreadRow, THREAD_LONG_PRESS_MS, THREAD_LONG_PRESS_MOVE_PX } = await import('../../packages/web-ui/src/features/sidebar/sidebar-thread-row.tsx');
  assert.equal(THREAD_LONG_PRESS_MS, 420);
  assert.equal(THREAD_LONG_PRESS_MOVE_PX, 10);

  const { container, ...dom } = browser();
  const patchStyle = (el: { style: Record<string, unknown>; getBoundingClientRect?: () => unknown; firstElementChild?: unknown; children?: unknown[]; scrollWidth?: number; clientWidth?: number }) => {
    el.style = { setProperty() {}, removeProperty() {} };
    el.scrollWidth = 100;
    el.clientWidth = 100;
    el.getBoundingClientRect = () => ({ x: 10, y: 20, left: 10, top: 20, right: 210, bottom: 50, width: 200, height: 30 });
    Object.defineProperty(el, 'firstElementChild', { configurable: true, get: () => (el.children as unknown[])?.[0] ?? null });
  };
  const origCreate = dom.document.createElement;
  dom.document.createElement = ((tag: string) => { const el = origCreate(tag); patchStyle(el as never); return el; }) as typeof origCreate;
  const origCreateNS = dom.document.createElementNS;
  dom.document.createElementNS = ((ns: string, tag: string) => { const el = origCreateNS(ns, tag); patchStyle(el as never); return el; }) as typeof origCreateNS;
  patchStyle(container as never);

  let scheduled: (() => void) | undefined;
  const fakeSetTimeout = ((fn: () => void) => { scheduled = fn; return 99 as unknown as ReturnType<typeof setTimeout>; }) as typeof setTimeout;
  const fakeClearTimeout = ((id?: ReturnType<typeof setTimeout>) => { if ((id as unknown) === 99) scheduled = undefined; }) as typeof clearTimeout;

  const restore = globals({
    ...dom,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    ResizeObserver: class { observe() {} disconnect() {} },
    IS_REACT_ACT_ENVIRONMENT: true,
  });

  const menus: [number, number][] = [];
  let selects = 0;
  const renderRow = (pending = false) => createElement(SidebarThreadRow, {
    thread: { id: 't-1', projectId: 'p-1', title: 'Long press conversation', recencyAt: 1 },
    hostId: 'local', hostLabel: 'Local', selected: false, inProject: true, pinned: false,
    editing: false, pending, menuOpen: false, needsApproval: false, needsInput: false, running: false,
    select: () => { selects++; },
    rename: async () => {}, finishEdit: () => {},
    menu: (_trigger, x, y) => { menus.push([x, y]); },
    pin: () => {}, archive: () => {},
  });

  function pointer(type: string, props: Record<string, unknown>, target: unknown) {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    for (const [k, v] of Object.entries({ target, button: 0, pointerId: 1, pointerType: 'touch', clientX: 64, clientY: 128, ...props })) {
      Object.defineProperty(ev, k, { configurable: true, value: v });
    }
    return ev;
  }

  try {
    const root = createRoot(container as unknown as HTMLElement);
    try {
      await act(async () => root.render(renderRow(false)));
      const rowGroup = container.children[0]!;
      const rowButton = rowGroup.children[0]!;
      assert.equal(rowButton.tagName, 'BUTTON');

      // 1. Stationary touch long-press opens menu once, deduplicates Android contextmenu, and suppresses click navigation.
      await act(async () => { container.dispatchEvent(pointer('pointerdown', { clientX: 72, clientY: 140 }, rowButton)); });
      assert.ok(scheduled, 'touch pointerdown schedules long-press timer');
      await act(async () => { scheduled?.(); });
      assert.deepEqual(menus, [[72, 140]]);
      await act(async () => { container.dispatchEvent(pointer('contextmenu', { clientX: 72, clientY: 140 }, rowButton)); });
      assert.equal(menus.length, 1, 'Android synthetic contextmenu after long-press must not open menu twice');
      await act(async () => {
        container.dispatchEvent(pointer('pointerup', {}, rowButton));
        container.dispatchEvent(pointer('click', {}, rowButton));
      });
      assert.equal(selects, 0, 'click following long-press must be suppressed');

      // 2. Quick tap (< 420ms) cancels timer and selects the conversation.
      await act(async () => { container.dispatchEvent(pointer('pointerdown', { clientX: 50, clientY: 90 }, rowButton)); });
      assert.ok(scheduled);
      await act(async () => {
        container.dispatchEvent(pointer('pointerup', { clientX: 50, clientY: 90 }, rowButton));
        container.dispatchEvent(pointer('click', { clientX: 50, clientY: 90 }, rowButton));
      });
      assert.equal(scheduled, undefined);
      assert.equal(selects, 1);
      assert.equal(menus.length, 1);

      // 3. Finger movement > 10px cancels long-press before timeout.
      await act(async () => { container.dispatchEvent(pointer('pointerdown', { clientX: 50, clientY: 90 }, rowButton)); });
      assert.ok(scheduled);
      await act(async () => { container.dispatchEvent(pointer('pointermove', { clientX: 65, clientY: 90 }, rowButton)); });
      assert.equal(scheduled, undefined, 'movement beyond 10px cancels long-press');

      // 4. Mouse pointerdown never schedules touch long-press; right-click contextmenu still opens menu.
      await act(async () => { container.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse' }, rowButton)); });
      assert.equal(scheduled, undefined);
      await act(async () => { container.dispatchEvent(pointer('contextmenu', { pointerType: 'mouse', clientX: 88, clientY: 99 }, rowButton)); });
      assert.deepEqual(menus.at(-1), [88, 99]);

      // 5. Pending row ignores touch long-press.
      await act(async () => root.render(renderRow(true)));
      await act(async () => { container.dispatchEvent(pointer('pointerdown', { clientX: 40, clientY: 40 }, container.children[0]!.children[0]!)); });
      assert.equal(scheduled, undefined);
    } finally { await act(async () => root.unmount()); }
  } finally { restore(); }
});

test('sidebar background section sync suppresses transient host-disconnect errors, clears on reconnect, and renders dismissible error alerts', async () => {
  const { clearTransientHostConnectionError, isTransientHostConnectionMessage } = await import('../../packages/web-ui/src/features/sidebar/sidebar-preferences.ts');
  for (const msg of ['The host connection closed.', 'The host connection is closed.', '无法连接工作台宿主']) {
    assert.equal(isTransientHostConnectionMessage(msg), true, msg);
    assert.equal(clearTransientHostConnectionError(msg), undefined, msg);
  }
  for (const msg of ['2 chats could not be marked as read. Refresh and try again.', '后端未返回会话分组快照', undefined]) {
    assert.equal(isTransientHostConnectionMessage(msg), false, String(msg));
    assert.equal(clearTransientHostConnectionError(msg), msg, String(msg));
  }

  const sidebarTsx = await ui('features/sidebar/sidebar.tsx');
  assert.match(sidebarTsx, /setSectionSyncError\(undefined\)/);
  assert.match(sidebarTsx, /setActionError\(clearTransientHostConnectionError\)/);
  assert.match(sidebarTsx, /aria-label="Dismiss sidebar error"/);
  const sidebarCss = rules(await ui('features/sidebar/sidebar.css'));
  assert.ok(sidebarCss.some(r => r.selector.includes('.yard-sidebar-action-error') && /safe-area-inset-bottom/.test(r.body)));
});
