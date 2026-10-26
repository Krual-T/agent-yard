import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parseDiff, splitDiffRows } from '../public/diff.mjs';

const source = (await readFile(new URL('../public/files.mjs', import.meta.url), 'utf8'))
  .replace(/^import\s*\{[^}]+\}\s*from\s*['"]\.\/diff\.mjs['"];?\s*/m, '')
  .replace(/^import\s*\{[^}]+\}\s*from\s*['"]\.\/viewport\.mjs['"];?\s*/m, '')
  .replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

// Exercise the real browser controller with controlled HTTP completion order.
// The DOM substitute only supplies the elements and events used by the file pane.
class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.nodeType = 1; this.children = []; this.parentElement = null; this.dataset = {};
    this.style = { setProperty(name, value) { this[name] = String(value); }, getPropertyValue(name) { return this[name] || ''; },
      removeProperty(name) { const previous = this[name] || ''; delete this[name]; return previous; } };
    this.attributes = new Map(); this.listeners = new Map(); this.className = ''; this.hidden = false;
    this.scrollTop = 0; this.scrollLeft = 0; this.clientWidth = 900; this.clientHeight = 480; this.value = ''; this.disabled = false;
    this.capturedPointers = new Set();
    this.classList = {
      contains: value => this.className.split(' ').includes(value),
      add: value => { if (!this.classList.contains(value)) this.className += ` ${value}`; },
      remove: value => { this.className = this.className.split(' ').filter(item => item !== value).join(' '); },
      toggle: (value, enabled = !this.classList.contains(value)) => { this.classList[enabled ? 'add' : 'remove'](value); return enabled; },
    };
  }
  set textContent(value) { this.replaceChildren(); this.text = value; }
  get textContent() { return this.text || this.children.map(child => child.textContent).join(''); }
  append(...children) {
    for (const child of children) {
      if (child.tag === 'fragment') { this.append(...child.children.slice()); continue; }
      child.remove(); child.parentElement = this; this.children.push(child);
    }
  }
  replaceChildren(...children) { for (const child of this.children) child.parentElement = null; this.children = []; this.text = ''; this.append(...children); }
  remove() {
    if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
    this.parentElement = null;
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  matches(selector) {
    if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
    const tag = selector.match(/^[a-z]+/)?.[0];
    if (tag && this.tag !== tag) return false;
    if (selector.includes(':not(:disabled)') && this.disabled) return false;
    for (const [, name, value] of selector.matchAll(/\[([^=\]]+)(?:="([^"]+)")?\]/g)) {
      const actual = name.startsWith('data-') ? this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] : this.getAttribute(name);
      if (actual === undefined || actual === null || value !== undefined && actual !== value) return false;
    }
    return true;
  }
  querySelectorAll(selector) { return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; }
  contains(element) { return this === element || this.children.some(child => child.contains(element)); }
  addEventListener(name, handler) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(handler); }
  removeEventListener(name, handler) { this.listeners.set(name, (this.listeners.get(name) || []).filter(listener => listener !== handler)); }
  setPointerCapture(pointerId) { this.capturedPointers.add(pointerId); }
  releasePointerCapture(pointerId) { this.capturedPointers.delete(pointerId); }
  hasPointerCapture(pointerId) { return this.capturedPointers.has(pointerId); }
  fire(name, options = {}) {
    const event = { target: this, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...options };
    return Promise.all((this.listeners.get(name) || []).map(handler => handler(event)));
  }
  getBoundingClientRect() {
    if (this.id === 'files-body') return { left: 0, top: 90, right: this.clientWidth, bottom: 90 + this.clientHeight,
      width: this.clientWidth, height: this.clientHeight };
    let scroll = this;
    while (scroll && scroll.id !== 'file-scroll') scroll = scroll.parentElement;
    if (!scroll) return { left: 0, top: 0, right: 900, bottom: 90, width: 900, height: 90 };
    const viewport = { left: 0, top: 100, right: scroll.clientWidth, bottom: 100 + scroll.clientHeight,
      width: scroll.clientWidth, height: scroll.clientHeight };
    if (this === scroll) return viewport;
    // Model ordinary stacked rows in either the content block or a split column.
    // Source coordinates do not participate in this geometry substitute.
    let row = this;
    while (row.parentElement && row.parentElement.id !== 'file-content' && !row.parentElement.classList.contains('diff-column')) row = row.parentElement;
    const index = Math.max(0, row.parentElement?.children.indexOf(row) ?? 0);
    const top = viewport.top + index * 24 - scroll.scrollTop;
    return { ...viewport, top, bottom: top + 24, height: 24 };
  }
  focus() {
    this.focused = true;
    let root = this;
    while (root.parentElement) root = root.parentElement;
    if (root.ownerDocument) root.ownerDocument.activeElement = this;
  }
  scrollIntoView() { this.scrolledIntoView = true; }
  get isConnected() { return Boolean(this.parentElement); }
}

function eventTarget(listeners) {
  const handlers = new Map();
  return {
    addEventListener(name, handler) {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name).add(handler);
      listeners.set(name, event => { for (const listener of [...handlers.get(name)]) listener(event); });
    },
    removeEventListener(name, handler) {
      handlers.get(name)?.delete(handler);
      if (!handlers.get(name)?.size) listeners.delete(name);
    },
  };
}

function harness({ storage = new Map(), viewportWidth = 1400, bodyWidth = 900 } = {}) {
  const elements = new Map(), calls = [], documentListeners = new Map(), windowListeners = new Map(), observers = [];
  const body = new Element('body');
  const ids = ['files-pane', 'files-backdrop', 'toggle-files', 'close-files', 'files-root', 'refresh-files', 'toggle-file-tree',
    'files-body', 'file-tree', 'file-tree-resize',
    'file-title', 'file-source', 'file-diff', 'copy-file-path', 'file-markdown', 'file-scroll', 'file-state', 'file-retry',
    'file-diff-options', 'file-diff-layout', 'file-diff-counts', 'file-wrap', 'file-options', 'file-options-menu', 'file-ignore-whitespace',
    'file-content', 'file-truncation', 'file-pages', 'file-prev', 'file-next', 'file-line-range', 'changes-state', 'changes-retry',
    'changed-files', 'changed-count', 'changed-file-list', 'all-file-tree', 'file-tabs', 'file-tab-menu', 'file-tab-actions',
    'file-viewer-header', 'goal-editor', 'goal-editor-text', 'file-selection-toolbar', 'file-add-selection', 'agent-preview'];
  for (const id of ids) {
    const element = new Element(id === 'file-diff-layout' ? 'select' : ['file-options', 'file-ignore-whitespace'].includes(id) ? 'button' : 'div');
    element.id = id; elements.set(id, element);
  }
  const $ = id => elements.get(id) || body.querySelectorAll('[role="tab"]').find(element => element.id === id);
  body.append($('toggle-files'), $('files-pane'), $('files-backdrop'), $('file-tab-actions'), $('file-options-menu'));
  $('files-pane').append(...ids.filter(id => !['files-pane', 'files-backdrop', 'toggle-files', 'file-tab-actions', 'file-content', 'file-options-menu', 'file-ignore-whitespace'].includes(id)).map($));
  $('file-options-menu').append($('file-ignore-whitespace')); $('file-options-menu').hidden = true;
  $('files-body').append($('file-tree'), $('file-tree-resize'), $('file-scroll'));
  $('file-tree').append($('files-root'), $('changes-state'), $('changes-retry'), $('changed-files'), $('changed-count'), $('changed-file-list'), $('all-file-tree'));
  $('files-body').clientWidth = bodyWidth;
  $('file-scroll').append($('file-content'));
  $('file-diff-options').append($('file-diff-layout'), $('file-diff-counts'));
  $('file-diff-layout').value = 'auto';
  $('files-pane').hidden = true; $('file-tab-actions').hidden = true;
  const current = { cwd: '/workspace', threadId: 'thread-a', canAddToChat: true, canAddSelectedText: true };
  const document = {
    body, createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'),
    querySelector: selector => body.querySelector(selector),
    getSelection: () => document.selection,
    createRange: () => ({ selectNodeContents() {}, setEnd(container, offset) { this.container = container; this.offset = offset; },
      toString() { return this.container.textContent.slice(0, this.offset); } }),
    ...eventTarget(documentListeners),
  };
  body.ownerDocument = document;
  const h = { $, current, calls, document, documentListeners, windowListeners, storage, rendered: [], released: [], added: [], selectedTexts: [], planChanges: [], agentSelections: [], closedAgents: [],
    respond: async path => {
      const url = new URL(path, 'http://workbench.test');
      if (url.pathname.endsWith('/tree')) return { entries: [{ path: 'a.txt', name: 'a.txt' }, { path: 'b.txt', name: 'b.txt' }] };
      if (url.pathname.endsWith('/changes')) return { git: true, entries: [] };
      if (url.pathname.endsWith('/diff')) return { path: url.searchParams.get('path'), kind: 'text', text: replacementPatch(url.searchParams.get('path')),
        ignoreWhitespace: url.searchParams.get('ignoreWhitespace') === '1' };
      return { path: url.searchParams.get('path'), kind: 'text', text: `content ${url.searchParams.get('path')}` };
    },
  };
  const sandbox = {
    document, window: eventTarget(windowListeners),
    innerWidth: viewportWidth, innerHeight: 900, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, structuredClone, parseDiff, splitDiffRows,
    isMobileLayout: () => sandbox.innerWidth <= 700,
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); observers.push(this); }
      observe(element) { this.targets.add(element); }
      unobserve(element) { this.targets.delete(element); }
      disconnect() { this.targets.clear(); }
    },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key) }, navigator: { clipboard: { writeText: async () => {} } },
  };
  vm.createContext(sandbox); vm.runInContext(`${source}\nglobalThis.createFileBrowser = createFileBrowser;`, sandbox);
  h.browser = sandbox.createFileBrowser({ $, context: () => current,
    api: async (path, options) => { calls.push({ path, ...options }); return h.respond(path, options); },
    renderMarkdown: (element, text) => { h.rendered.push(text); element.textContent = text; }, showNotice() {},
    disposeMarkdown: element => h.released.push(element.textContent),
    onAddToChat: path => h.added.push(path),
    onAddSelectedText: value => h.selectedTexts.push(JSON.parse(JSON.stringify(value))),
    onPlanChange: (key, previous) => h.planChanges.push([key, previous]),
    onAgentChange: tab => h.agentSelections.push(tab ? JSON.parse(JSON.stringify(tab)) : null),
    onAgentClose: tab => h.closedAgents.push(JSON.parse(JSON.stringify(tab))),
  });
  h.selectSource = (start, end) => {
    const textNode = line => {
      const span = $('file-content').querySelector(`[data-line="${line + 1}"]`).querySelector('.source-line-text');
      if (!span.children.length) { const text = new Element('text'); text.nodeType = 3; text.textContent = span.textContent; span.append(text); }
      return span.children[0];
    };
    const range = { startContainer: textNode(start.line), startOffset: start.character,
      endContainer: textNode(end.line), endOffset: end.character,
      getBoundingClientRect() { return this.startContainer.parentElement.getBoundingClientRect(); },
      cloneRange() { return { ...this }; } };
    document.selection = { isCollapsed: false, rangeCount: 1, getRangeAt: () => range };
    documentListeners.get('selectionchange')({ target: document });
  };
  h.tabs = () => $('file-tabs').children;
  h.paths = () => h.tabs().map(tab => tab.title);
  h.tab = path => h.tabs().find(tab => tab.title === path);
  h.reads = () => calls.filter(call => /\/workspace\/(file|diff)\?/.test(call.path));
  h.key = options => { const event = { target: body, preventDefault() { this.defaultPrevented = true; }, ...options }; windowListeners.get('keydown')(event); return event; };
  h.resize = async width => {
    $('file-scroll').clientWidth = width;
    for (const observer of observers) if (observer.targets.has($('file-scroll'))) {
      observer.callback([{ target: $('file-scroll'), contentRect: { width } }], observer);
    }
    await tick();
  };
  h.viewport = async (width, nextBodyWidth = width) => {
    sandbox.innerWidth = width; $('files-body').clientWidth = nextBodyWidth;
    for (const observer of observers) if (observer.targets.has($('files-body'))) {
      observer.callback([{ target: $('files-body'), contentRect: { width: nextBodyWidth } }], observer);
    }
    windowListeners.get('resize')?.({ target: sandbox.window }); await tick();
  };
  h.windowEvent = (name, options = {}) => {
    const event = { target: sandbox.window, preventDefault() { this.defaultPrevented = true; }, ...options };
    windowListeners.get(name)?.(event); return event;
  };
  h.documentEvent = (name, options = {}) => {
    const event = { target: document, preventDefault() { this.defaultPrevented = true; }, ...options };
    documentListeners.get(name)?.(event); return event;
  };
  h.treeWidth = () => Number($('file-tree-resize').getAttribute('aria-valuenow'));
  const pointerPositions = new Map();
  h.treePointer = (name, options = {}) => {
    const pointerId = options.pointerId ?? 7;
    const clientX = options.clientX ?? (name === 'pointerdown' ? 600 : pointerPositions.get(pointerId) ?? 600);
    pointerPositions.set(pointerId, clientX);
    return $('file-tree-resize').fire(name, { pointerId, button: 0, ...options, clientX });
  };
  h.layout = async value => { $('file-diff-layout').value = value; await $('file-diff-layout').fire('change'); };
  h.toggleWhitespace = async () => {
    await $('file-options').fire('click'); await $('file-ignore-whitespace').fire('click'); await tick();
  };
  h.diffColumns = () => $('file-content').querySelectorAll('.diff-column');
  h.coordinate = (side, line) => $('file-content').querySelector(`[data-${side}-line="${line}"]`);
  h.alignCoordinate = (side, line, offset = 0) => {
    const target = h.coordinate(side, line); assert.ok(target, `rendered ${side} line ${line}`);
    $('file-scroll').scrollTop += target.getBoundingClientRect().top - $('file-scroll').getBoundingClientRect().top - offset;
    return target.getBoundingClientRect().top;
  };
  return h;
}

function replacementPatch(path, { oldStart = 1, newStart = 1, removed = ['old content'], added = ['new content'] } = {}) {
  return [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`,
    `@@ -${oldStart},${removed.length} +${newStart},${added.length} @@`,
    ...removed.map(line => `-${line}`), ...added.map(line => `+${line}`)].join('\n') + '\n';
}

test('the file-tree command opens the initial tree and toggles only after the pane is open', () => {
  const h = harness();
  h.browser.toggleTree();
  assert.equal(h.$('files-pane').hidden, false);
  assert.equal(h.$('files-pane').classList.contains('tree-hidden'), false);
  h.browser.toggleTree();
  assert.equal(h.$('files-pane').classList.contains('tree-hidden'), true);
  h.browser.toggle(false);
  h.browser.toggleTree();
  assert.equal(h.$('files-pane').classList.contains('tree-hidden'), false);
});

test('dragging the tree saves its constrained width only on release and restores it after reload', async () => {
  const h = harness(); h.browser.toggleTree(); await tick();
  const handle = h.$('file-tree-resize'), calls = h.calls.length;
  assert.equal(handle.hidden, false); assert.equal(h.treeWidth(), 250);
  assert.equal(h.$('files-pane').style.getPropertyValue('--file-tree-width'), '250px');
  assert.equal(handle.getAttribute('aria-valuemin'), '200'); assert.equal(handle.getAttribute('aria-valuemax'), '540');
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 550 });
  assert.equal(h.treeWidth(), 300); assert.equal(handle.hasPointerCapture(7), true);
  assert.equal(h.document.body.classList.contains('resizing-files'), true);
  assert.equal(h.storage.get('agents:file-tree-width'), undefined);
  await h.treePointer('pointermove', { pointerId: 99, clientX: 0 });
  await h.treePointer('pointerup', { pointerId: 99 });
  assert.equal(h.treeWidth(), 300); assert.equal(handle.hasPointerCapture(7), true);
  await h.treePointer('pointerup', { clientX: 540 });
  assert.equal(h.treeWidth(), 310); assert.equal(h.storage.get('agents:file-tree-width'), '310'); assert.equal(handle.hasPointerCapture(7), false);
  assert.equal(h.document.body.classList.contains('resizing-files'), false);
  const reloaded = harness({ storage: h.storage }); reloaded.browser.toggleTree();
  assert.equal(reloaded.treeWidth(), 310);
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 710 });
  assert.equal(h.treeWidth(), 200); await h.treePointer('pointerup');
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: -1600 });
  assert.equal(h.treeWidth(), 540); await h.treePointer('pointerup');
  assert.equal(h.storage.get('agents:file-tree-width'), '540');
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 900 });
  assert.equal(h.treeWidth(), 240);
  await h.treePointer('pointermove', { clientX: 1100 });
  assert.equal(h.$('files-pane').classList.contains('tree-hidden'), true);
  assert.equal(h.treeWidth(), 240); assert.equal(h.storage.get('agents:file-tree-width'), '240');
  assert.equal(handle.hasPointerCapture(7), false); assert.equal(h.document.body.classList.contains('resizing-files'), false);
  h.browser.toggleTree(); assert.equal(h.treeWidth(), 240);
  assert.equal(h.calls.length, calls);
});

test('tree keyboard resizing uses 15px steps and bounded Home or End without touching HTTP', async () => {
  const h = harness({ bodyWidth: 901 }); h.browser.toggleTree(); await tick();
  const handle = h.$('file-tree-resize'), calls = h.calls.length;
  await handle.fire('keydown', { key: 'ArrowLeft' }); assert.equal(h.treeWidth(), 265);
  await handle.fire('keydown', { key: 'ArrowRight' }); assert.equal(h.treeWidth(), 250);
  await handle.fire('keydown', { key: 'Home' }); assert.equal(h.treeWidth(), 200);
  await handle.fire('keydown', { key: 'ArrowRight' }); assert.equal(h.treeWidth(), 200);
  await handle.fire('keydown', { key: 'End' }); assert.equal(h.treeWidth(), 540);
  await handle.fire('keydown', { key: 'ArrowLeft' }); assert.equal(h.treeWidth(), 540);
  await handle.fire('keydown', { key: 'Home', isComposing: true }); assert.equal(h.treeWidth(), 540);
  assert.equal(h.storage.get('agents:file-tree-width'), '540'); assert.equal(h.calls.length, calls);
});

test('narrow windows clamp the displayed tree width while retaining the saved preference', async () => {
  const storage = new Map([['agents:file-tree-width', '480']]);
  const h = harness({ storage }); h.browser.toggleTree();
  assert.equal(h.treeWidth(), 480);
  await h.viewport(900, 600);
  assert.equal(h.treeWidth(), 360); assert.equal(h.$('files-pane').style.getPropertyValue('--file-tree-width'), '360px');
  assert.equal(storage.get('agents:file-tree-width'), '480');
  await h.viewport(1400, 1000); assert.equal(h.treeWidth(), 480);
  await h.viewport(900, 200); assert.equal(h.treeWidth(), 200);
  assert.equal(h.$('file-tree-resize').getAttribute('aria-valuemax'), '200');
  const reloaded = harness({ storage, bodyWidth: 400 }); reloaded.browser.toggleTree();
  assert.equal(reloaded.treeWidth(), 240);
  await reloaded.viewport(1400, 1000); assert.equal(reloaded.treeWidth(), 480);
  assert.equal(storage.get('agents:file-tree-width'), '480');
});

test('phone layouts and hidden trees do not offer the resize handle', async () => {
  const h = harness(); h.browser.toggleTree();
  await h.viewport(390); assert.equal(h.$('file-tree-resize').hidden, true);
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 300 });
  assert.equal(h.document.body.classList.contains('resizing-files'), false);
  assert.equal(h.$('file-tree-resize').hasPointerCapture(7), false);
  await h.viewport(1400, 900); assert.equal(h.$('file-tree-resize').hidden, false);
  h.browser.toggleTree(); assert.equal(h.$('file-tree-resize').hidden, true);
  await h.treePointer('pointerdown'); assert.equal(h.$('file-tree-resize').hasPointerCapture(7), false);
  h.browser.toggleTree(); assert.equal(h.$('file-tree-resize').hidden, false);
});

test('entering phone layout during a tree drag saves its width and ignores late pointer events after returning', async () => {
  const h = harness({ storage: new Map([['agents:file-tree-width', '320']]) }); h.browser.toggleTree();
  const handle = h.$('file-tree-resize');
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 500 });
  assert.equal(h.treeWidth(), 420); assert.equal(handle.hasPointerCapture(7), true);
  assert.equal(h.document.body.classList.contains('resizing-files'), true);
  await h.viewport(700);
  assert.equal(handle.hidden, true); assert.equal(handle.hasPointerCapture(7), false);
  assert.equal(h.document.body.classList.contains('resizing-files'), false);
  assert.equal(h.storage.get('agents:file-tree-width'), '420');
  await h.viewport(1400, 900);
  assert.equal(handle.hidden, false); assert.equal(h.treeWidth(), 420);
  await h.treePointer('pointermove', { clientX: 0 }); await h.treePointer('pointerup');
  assert.equal(h.treeWidth(), 420); assert.equal(h.storage.get('agents:file-tree-width'), '420');
  assert.equal(handle.hasPointerCapture(7), false); assert.equal(h.document.body.classList.contains('resizing-files'), false);
});

test('ending a tree drag releases capture while Escape restores its prior preference', async t => {
  for (const cancellation of ['Escape', 'pointercancel', 'lostpointercapture', 'hidden tree', 'closed pane', 'changed directory']) {
    await t.test(cancellation, async () => {
      const h = harness({ storage: new Map([['agents:file-tree-width', '320']]) }); h.browser.toggleTree();
      const handle = h.$('file-tree-resize');
      await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 500 });
      assert.equal(h.treeWidth(), 420);
      if (cancellation === 'Escape') await handle.fire('keydown', { key: 'Escape' });
      if (cancellation === 'pointercancel') await h.treePointer('pointercancel');
      if (cancellation === 'lostpointercapture') { handle.releasePointerCapture(7); await h.treePointer('lostpointercapture'); }
      if (cancellation === 'hidden tree') h.browser.toggleTree();
      if (cancellation === 'closed pane') h.browser.toggle(false);
      if (cancellation === 'changed directory') { h.current.cwd = '/other'; h.browser.syncContext(); }
      const width = cancellation === 'Escape' ? 320 : 420;
      assert.equal(h.treeWidth(), width); assert.equal(h.storage.get('agents:file-tree-width'), String(width));
      assert.equal(handle.hasPointerCapture(7), false); assert.equal(h.document.body.classList.contains('resizing-files'), false);
      if (cancellation === 'Escape') assert.equal(h.$('files-pane').hidden, false);
      await h.treePointer('pointermove', { clientX: 400 }); await h.treePointer('pointerup');
      assert.equal(h.treeWidth(), width); assert.equal(h.storage.get('agents:file-tree-width'), String(width));
      if (h.$('files-pane').hidden) h.browser.toggle(true);
      if (h.$('files-pane').classList.contains('tree-hidden')) h.browser.toggleTree();
      await h.treePointer('pointerdown', { pointerId: 8 });
      await h.treePointer('pointermove', { pointerId: 8, clientX: 570 }); await h.treePointer('pointerup', { pointerId: 8 });
      assert.equal(h.treeWidth(), width + 30); assert.equal(h.storage.get('agents:file-tree-width'), String(width + 30));
      assert.equal(handle.hasPointerCapture(8), false); assert.equal(h.document.body.classList.contains('resizing-files'), false);
    });
  }
});

test('starting another tree drag ignores delayed events from the released pointer', async () => {
  const h = harness({ storage: new Map([['agents:file-tree-width', '320']]) }); h.browser.toggleTree();
  const handle = h.$('file-tree-resize');
  await h.treePointer('pointerdown'); await h.treePointer('pointermove', { clientX: 500 });
  await h.treePointer('pointerdown', { pointerId: 8 });
  assert.equal(h.treeWidth(), 320); assert.equal(handle.hasPointerCapture(7), false); assert.equal(handle.hasPointerCapture(8), true);
  await h.treePointer('pointermove', { clientX: 0 }); await h.treePointer('pointerup');
  await h.treePointer('lostpointercapture');
  assert.equal(handle.hasPointerCapture(8), true); assert.equal(h.document.body.classList.contains('resizing-files'), true);
  await h.treePointer('pointermove', { pointerId: 8, clientX: 580 }); await h.treePointer('pointerup', { pointerId: 8 });
  assert.equal(h.treeWidth(), 340); assert.equal(h.storage.get('agents:file-tree-width'), '340');
  assert.equal(handle.hasPointerCapture(8), false); assert.equal(h.document.body.classList.contains('resizing-files'), false);
});

test('single selection reuses one preview, double-click keeps it, and normalized paths reuse fixed tabs', async () => {
  const h = harness();
  await h.browser.openFile('a.txt');
  await h.browser.openFile('./b.txt');
  assert.deepEqual(h.paths(), ['b.txt']);
  assert.ok(h.tab('b.txt').classList.contains('file-tab-preview'));
  await h.tab('b.txt').fire('dblclick');
  await h.browser.openFile('src/../a.txt');
  assert.deepEqual(h.paths(), ['b.txt', 'a.txt']);
  const count = h.reads().length;
  await h.browser.openFile('/workspace/./a.txt');
  assert.equal(h.reads().length, count);
  await h.browser.openFile('b.txt');
  assert.equal(h.tab('b.txt').classList.contains('file-tab-preview'), false);
  await h.$('all-file-tree').querySelector('.file-entry').fire('dblclick');
  assert.equal(h.tab('a.txt').classList.contains('file-tab-preview'), false);
  await h.browser.openFile('../outside.txt');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('path'), '../outside.txt');
});

test('Markdown releases its React content before source, another file or project replaces the pane', async () => {
  const h = harness();
  h.browser.syncContext();
  await h.browser.openFile('README.md'); await tick();
  assert.ok(h.rendered.includes('content README.md'));
  h.released.length = 0;
  await h.$('file-markdown').fire('click');
  assert.equal(h.released[0], 'content README.md');
  await h.$('file-markdown').fire('click');
  h.released.length = 0;
  await h.browser.openFile('a.txt'); await tick();
  assert.equal(h.released[0], 'content README.md');
  await h.browser.openPlan('plan', '# Plan'); await tick();
  h.released.length = 0;
  h.current.cwd = '/other'; h.current.threadId = 'other'; h.browser.syncContext(); await tick();
  assert.equal(h.released[0], '# Plan');
});

test('each tab restores independent source, diff, Markdown, page and scroll state', async () => {
  const h = harness(), fallback = h.respond;
  h.respond = async path => path.includes('/file?') && path.includes('path=guide.md')
    ? { path: 'guide.md', kind: 'text', text: Array.from({ length: 2205 }, (_, index) => `line ${index + 1}`).join('\n') }
    : fallback(path);
  await h.browser.openFile('guide.md', { preview: false });
  assert.ok(h.$('file-content').classList.contains('file-markdown-preview'));
  await h.$('file-markdown').fire('click');
  await h.$('file-next').fire('click');
  h.$('file-scroll').scrollTop = 321; h.$('file-scroll').scrollLeft = 17;
  await h.$('file-diff').fire('click');
  h.$('file-scroll').scrollTop = 89;
  await h.browser.openFile('other.txt', { preview: false });
  await h.tab('guide.md').fire('click');
  assert.equal(h.$('file-diff').getAttribute('aria-pressed'), 'true');
  assert.equal(h.$('file-scroll').scrollTop, 89);
  await h.$('file-source').fire('click');
  assert.equal(h.$('file-content').className, 'file-code');
  assert.equal(h.$('file-line-range').textContent, '1001–2000 / 2205 行');
  assert.equal(h.$('file-scroll').scrollTop, 321);
  assert.equal(h.$('file-scroll').scrollLeft, 17);
  await h.$('file-markdown').fire('click');
  await h.tab('other.txt').fire('click');
  await h.tab('guide.md').fire('click');
  assert.ok(h.$('file-content').classList.contains('file-markdown-preview'));
  await h.browser.openFile('guide.md', { line: 2002 });
  assert.equal(h.$('file-content').querySelector('.highlight-line').dataset.line, '2002');
  assert.equal(h.$('file-content').querySelector('.highlight-line').scrolledIntoView, true);
  assert.equal(h.$('file-markdown').hidden, false);
  h.$('file-scroll').scrollTop = 456;
  await h.tab('other.txt').fire('click');
  await h.tab('guide.md').fire('click');
  assert.equal(h.$('file-content').querySelector('.highlight-line').dataset.line, '2002');
  assert.equal(h.$('file-scroll').scrollTop, 456);
});

test('close right, close others and reopen keep the expected tabs and restore the closed view', async () => {
  const h = harness();
  for (const path of ['a.txt', 'b.txt', 'c.txt', 'd.txt']) await h.browser.openFile(path, { preview: false });
  await h.tab('b.txt').fire('click');
  h.browser.closeRight();
  assert.deepEqual(h.paths(), ['a.txt', 'b.txt']);
  await h.browser.reopenClosed();
  assert.deepEqual(h.paths(), ['a.txt', 'b.txt', 'd.txt']);
  h.browser.closeOthers();
  assert.deepEqual(h.paths(), ['d.txt']);
  h.$('file-scroll').scrollTop = 73;
  h.browser.closeActive();
  assert.deepEqual(h.paths(), []);
  assert.equal(h.browser.hasActiveTab(), false);
  assert.equal(h.browser.canReopen(), true);
  await h.browser.reopenClosed();
  assert.deepEqual(h.paths(), ['d.txt']);
  assert.equal(h.$('file-scroll').scrollTop, 73);
  assert.equal(h.tab('d.txt').classList.contains('file-tab-preview'), false);
});

test('tabs, closed files and the last ten recent files are scoped by thread and directory', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { preview: false }); h.$('file-scroll').scrollTop = 42;
  h.current.threadId = 'thread-b'; h.browser.syncContext();
  assert.deepEqual(h.paths(), []); assert.equal(h.browser.recentFiles().length, 0); assert.equal(h.browser.canReopen(), false);
  await h.browser.openFile('b.txt'); h.browser.closeActive();
  h.current.threadId = 'thread-a'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['a.txt']); assert.equal(h.$('file-scroll').scrollTop, 42);
  assert.equal(h.browser.canReopen(), false);
  h.current.cwd = '/other'; h.browser.syncContext();
  for (let index = 0; index < 12; index++) await h.browser.openFile(`file-${index}.txt`);
  assert.deepEqual(Array.from(h.browser.recentFiles(), entry => entry.path), Array.from({ length: 10 }, (_, index) => `file-${11 - index}.txt`));
  h.current.cwd = '/workspace'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['a.txt']); assert.deepEqual(Array.from(h.browser.recentFiles(), entry => entry.path), ['a.txt']);
});

test('reload restores fixed tab order and selection, reads fresh active content and leaves the composer focused', async () => {
  const h = harness(), fallback = h.respond;
  h.respond = async path => path.includes('/diff?')
    ? { path: 'guide.md', kind: 'text', text: replacementPatch('guide.md', { removed: ['private old file line'], added: ['private new file line'] }) }
    : fallback(path);
  await h.browser.openFile('guide.md', { preview: false });
  await h.$('file-markdown').fire('click');
  h.$('file-scroll').scrollTop = 321; h.$('file-scroll').scrollLeft = 17;
  await h.$('file-diff').fire('click'); h.$('file-scroll').scrollTop = 89;
  await h.browser.openFile('kept.txt'); await h.tab('kept.txt').fire('dblclick');
  await h.browser.openFile('preview.txt');
  await h.tab('guide.md').fire('click');
  const record = [...h.storage.values()].find(value => value.includes('activePath'));
  assert.ok(record);
  assert.equal(/private|views|scroll|diffPosition|columnScroll|markdown/.test(record), false);
  assert.deepEqual(Object.keys(JSON.parse(record)).sort(), ['activePath', 'paneOpen', 'tabs', 'version']);

  const reloaded = harness({ storage: h.storage }), composer = new Element('textarea');
  reloaded.document.body.append(composer); composer.focus();
  const reloadFallback = reloaded.respond;
  reloaded.respond = async path => path.includes('/file?') ? { path: 'guide.md', kind: 'text', text: 'fresh file contents' } : reloadFallback(path);
  reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['guide.md', 'kept.txt']);
  assert.ok(reloaded.tabs().every(tab => !tab.classList.contains('file-tab-preview')));
  assert.equal(reloaded.$('file-title').textContent, 'guide.md');
  assert.equal(reloaded.$('file-source').getAttribute('aria-pressed'), 'true');
  assert.equal(reloaded.$('file-content').textContent, 'fresh file contents');
  assert.ok(reloaded.$('file-content').classList.contains('file-markdown-preview'));
  assert.equal(reloaded.$('file-scroll').scrollTop, 0); assert.equal(reloaded.$('file-scroll').scrollLeft, 0);
  assert.equal(reloaded.reads().length, 1);
  assert.equal(new URL(reloaded.reads()[0].path, 'http://test').searchParams.get('path'), 'guide.md');
  assert.equal(reloaded.document.activeElement, composer);
  assert.equal(reloaded.$('files-pane').hidden, false);
});

test('restored explicit line navigation reveals that line without persisting the last scroll position', async () => {
  const h = harness();
  const content = Array.from({ length: 2205 }, (_, index) => `line ${index + 1}`).join('\n');
  const withContent = target => {
    const fallback = target.respond;
    target.respond = async path => path.includes('/file?') ? { path: 'guide.md', kind: 'text', text: content } : fallback(path);
  };
  withContent(h); await h.browser.openFile('guide.md', { line: 2002, preview: false });
  h.$('file-scroll').scrollTop = 456; h.browser.toggle(false);
  const reloaded = harness({ storage: h.storage }); withContent(reloaded);
  reloaded.browser.syncContext();
  assert.equal(reloaded.reads().length, 0);
  reloaded.browser.toggle(true); await tick();
  assert.equal(reloaded.$('file-content').querySelector('.highlight-line').dataset.line, '2002');
  assert.equal(reloaded.$('file-content').querySelector('.highlight-line').scrolledIntoView, true);
  assert.equal(reloaded.$('file-line-range').textContent, '2001–2205 / 2205 行');
  assert.notEqual(reloaded.$('file-scroll').scrollTop, 456);
});

test('phone restoration shows the active file first and can return to the file tree', async () => {
  const h = harness(); await h.browser.openFile('phone.txt', { preview: false });
  const reloaded = harness({ storage: h.storage, viewportWidth: 390 });
  reloaded.browser.syncContext(); await tick();
  assert.equal(reloaded.$('files-pane').hidden, false);
  assert.equal(reloaded.$('files-pane').classList.contains('tree-hidden'), true);
  assert.equal(reloaded.$('file-title').textContent, 'phone.txt');
  await reloaded.$('toggle-file-tree').fire('click');
  assert.equal(reloaded.$('files-pane').classList.contains('tree-hidden'), false);
  assert.equal(reloaded.$('toggle-file-tree').getAttribute('aria-expanded'), 'true');
});

test('saved pane visibility follows the thread and cwd while unseen scopes keep the current visibility', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { preview: false }); h.browser.toggle(false);
  h.current.threadId = 'thread-b'; h.browser.syncContext();
  assert.equal(h.$('files-pane').hidden, true);
  await h.browser.openFile('b.txt', { preview: false });
  h.current.threadId = 'thread-a'; h.current.cwd = '/other'; h.browser.syncContext();
  assert.equal(h.$('files-pane').hidden, false);
  await h.browser.openFile('other.txt', { preview: false });

  const reloaded = harness({ storage: h.storage }); reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['a.txt']); assert.equal(reloaded.$('files-pane').hidden, true);
  assert.equal(reloaded.calls.length, 0);
  reloaded.current.threadId = 'thread-b'; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['b.txt']); assert.equal(reloaded.$('files-pane').hidden, false);
  reloaded.current.threadId = 'thread-a'; reloaded.current.cwd = '/other'; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['other.txt']); assert.equal(reloaded.$('files-pane').hidden, false);
  const reads = reloaded.reads().length;
  reloaded.current.cwd = '/workspace'; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['a.txt']); assert.equal(reloaded.$('files-pane').hidden, true);
  assert.equal(reloaded.reads().length, reads);
});

test('closing and reopening fixed files updates reload state immediately', async () => {
  const h = harness();
  for (const path of ['a.txt', 'b.txt', 'c.txt']) await h.browser.openFile(path, { preview: false });
  await h.tab('a.txt').fire('click'); h.browser.closeRight();
  const afterClose = harness({ storage: h.storage }); afterClose.browser.syncContext(); await tick();
  assert.deepEqual(afterClose.paths(), ['a.txt']);
  await h.browser.reopenClosed(); h.browser.closeOthers();
  const afterReopen = harness({ storage: h.storage }); afterReopen.browser.syncContext(); await tick();
  assert.deepEqual(afterReopen.paths(), ['c.txt']);
  h.browser.closeActive();
  const empty = harness({ storage: h.storage }); empty.browser.syncContext(); await tick();
  assert.deepEqual(empty.paths(), []); assert.equal(empty.browser.canReopen(), false); assert.equal(empty.reads().length, 0);
});

test('an active preview is excluded from reload even when fixed files remain open', async () => {
  const h = harness(); await h.browser.openFile('kept.txt', { preview: false }); await h.browser.openFile('temporary.txt');
  const reloaded = harness({ storage: h.storage }); reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['kept.txt']); assert.equal(reloaded.$('file-title').textContent, 'kept.txt');
  const previewOnly = harness(); await previewOnly.browser.openFile('temporary.txt');
  const empty = harness({ storage: previewOnly.storage }); empty.browser.syncContext(); await tick();
  assert.deepEqual(empty.paths(), []); assert.equal(empty.reads().length, 0);
});

test('canonical file aliases merge before their saved tabs are restored again', async () => {
  const h = harness(), fallback = h.respond;
  h.respond = async path => path.includes('/file?') ? { path: 'real.txt', kind: 'text', text: 'canonical contents' } : fallback(path);
  await h.browser.openFile('real.txt', { preview: false }); await h.browser.openFile('alias.txt', { preview: false });
  assert.deepEqual(h.paths(), ['real.txt']);
  const reloaded = harness({ storage: h.storage }); reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['real.txt']); assert.equal(reloaded.reads().length, 1);
  assert.equal(new URL(reloaded.reads()[0].path, 'http://test').searchParams.get('path'), 'real.txt');
  await reloaded.browser.openFile('/workspace/./real.txt', { preview: false });
  assert.deepEqual(reloaded.paths(), ['real.txt']);
});

test('invalid tab records and unavailable storage keep ordinary in-memory file use working', async t => {
  const seed = harness(); await seed.browser.openFile('old.txt', { preview: false });
  const [key, value] = [...seed.storage.entries()].find(([key]) => key.startsWith('agents:file-tabs:'));
  for (const saved of ['{invalid json', JSON.stringify({ ...JSON.parse(value), version: 999 })]) {
    await t.test(saved.startsWith('{invalid') ? 'corrupt JSON' : 'unsupported version', async () => {
      const storage = new Map([[key, saved]]), h = harness({ storage }); h.browser.syncContext();
      assert.deepEqual(h.paths(), []); assert.equal(h.reads().length, 0);
      await h.browser.openFile('new.txt', { preview: false });
      const reloaded = harness({ storage }); reloaded.browser.syncContext(); await tick();
      assert.deepEqual(reloaded.paths(), ['new.txt']);
    });
  }
  await t.test('disabled storage', async () => {
    const unavailable = { get() { throw new Error('blocked'); }, set() { throw new Error('full'); }, delete() { throw new Error('blocked'); } };
    const h = harness({ storage: unavailable });
    await h.browser.openFile('memory.txt', { preview: false }); h.$('file-scroll').scrollTop = 42;
    h.current.threadId = 'thread-b'; h.browser.syncContext(); await h.browser.openFile('other.txt');
    h.current.threadId = 'thread-a'; h.browser.syncContext(); await tick();
    assert.deepEqual(h.paths(), ['memory.txt']); assert.equal(h.$('file-scroll').scrollTop, 42);
  });
});

test('a restored file that no longer exists remains selected and can be retried', async () => {
  const h = harness(); await h.browser.openFile('missing.txt', { preview: false });
  const reloaded = harness({ storage: h.storage }), fallback = reloaded.respond;
  reloaded.respond = async path => { if (path.includes('/file?')) throw new Error('文件已不存在'); return fallback(path); };
  reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['missing.txt']); assert.equal(reloaded.$('file-retry').hidden, false);
  assert.equal(reloaded.$('file-state').textContent, '文件已不存在');
  const later = harness({ storage: h.storage }); later.browser.syncContext(); await tick();
  assert.deepEqual(later.paths(), ['missing.txt']);
  reloaded.respond = fallback; await reloaded.$('file-retry').fire('click');
  assert.equal(reloaded.$('file-retry').hidden, true);
  assert.equal(reloaded.$('file-content').textContent.includes('content missing.txt'), true);
});

test('a passive restored read and old page lifecycle events do not overwrite a newer tab record', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { preview: false }); await h.browser.openFile('b.txt', { preview: false }); await h.tab('a.txt').fire('click');
  const old = harness({ storage: h.storage }), pending = deferred(), fallback = old.respond;
  old.respond = path => path.includes('/file?') ? pending.promise : fallback(path);
  old.browser.syncContext(); await tick();
  const newer = harness({ storage: h.storage }); newer.browser.syncContext(); await tick(); newer.browser.closeActive(); await tick();
  const saved = [...h.storage.entries()];
  pending.resolve({ path: 'a.txt', kind: 'text', text: 'old read completion' }); await tick();
  old.windowEvent('pagehide'); old.windowEvent('beforeunload'); old.documentEvent('visibilitychange');
  assert.deepEqual([...h.storage.entries()], saved);
  const latest = harness({ storage: h.storage }); latest.browser.syncContext(); await tick();
  assert.deepEqual(latest.paths(), ['b.txt']);
});

test('the project draft moves fixed and preview tabs into its first thread while reload keeps only fixed tabs', async () => {
  const h = harness(); h.current.threadId = null;
  await h.browser.openFile('a.txt', { preview: false }); await h.$('file-diff').fire('click'); h.$('file-scroll').scrollTop = 73;
  await h.browser.openFile('b.txt', { preview: false }); await h.browser.openFile('preview.txt'); await h.tab('a.txt').fire('click');
  const calls = h.calls.length;
  h.browser.carry('project:/workspace', 'created-thread', { move: true, cwd: '/workspace' });
  assert.equal(h.calls.length, calls); assert.deepEqual(h.paths(), []); assert.equal(h.$('files-pane').hidden, true);
  h.current.threadId = 'created-thread'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['a.txt', 'b.txt', 'preview.txt']);
  assert.equal(h.$('file-title').textContent, 'a.txt'); assert.equal(h.$('file-diff').getAttribute('aria-pressed'), 'true');
  assert.equal(h.$('file-scroll').scrollTop, 73);
  const reloaded = harness({ storage: h.storage }); reloaded.current.threadId = 'created-thread'; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['a.txt', 'b.txt']); assert.equal(reloaded.$('file-source').getAttribute('aria-pressed'), 'true');
  reloaded.current.threadId = null; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), []); assert.equal(reloaded.$('files-pane').hidden, true);
});

test('draft copying after a selection change preserves the source and existing target tabs and views', async () => {
  const h = harness(); h.current.threadId = null;
  await h.browser.openFile('shared.txt', { preview: false }); h.$('file-scroll').scrollTop = 201;
  await h.browser.openFile('draft-only.txt', { preview: false });
  h.current.threadId = 'target'; h.browser.syncContext();
  await h.browser.openFile('shared.txt', { preview: false }); h.$('file-scroll').scrollTop = 51;
  await h.browser.openFile('target-only.txt', { preview: false }); h.$('file-scroll').scrollTop = 92; h.browser.toggle(false);
  h.current.threadId = 'elsewhere'; h.browser.syncContext(); await h.browser.openFile('unrelated.txt', { preview: false });
  const calls = h.calls.length;
  h.browser.carry('project:/workspace', 'target', { cwd: '/workspace' });
  assert.deepEqual(h.paths(), ['unrelated.txt']); assert.equal(h.calls.length, calls);
  h.current.threadId = 'target'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['shared.txt', 'target-only.txt', 'draft-only.txt']); assert.equal(h.$('files-pane').hidden, true);
  h.browser.toggle(true); await tick();
  assert.equal(h.$('file-title').textContent, 'target-only.txt'); assert.equal(h.$('file-scroll').scrollTop, 92);
  await h.tab('shared.txt').fire('click'); assert.equal(h.$('file-scroll').scrollTop, 51);
  await h.tab('draft-only.txt').fire('click'); h.$('file-scroll').scrollTop = 400;
  h.current.threadId = null; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['shared.txt', 'draft-only.txt']); assert.equal(h.$('file-scroll').scrollTop, 0);
  await h.tab('shared.txt').fire('click'); assert.equal(h.$('file-scroll').scrollTop, 201);
  const reloaded = harness({ storage: h.storage }); reloaded.current.threadId = null; reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['shared.txt', 'draft-only.txt']);
});

test('draft migration uses the new canonical cwd and preserves absolute paths outside it', async () => {
  const h = harness(); h.current.threadId = null; h.current.cwd = '/alias/workspace';
  await h.browser.openFile('/real/workspace/src/a.txt', { preview: false });
  await h.browser.openFile('src/./a.txt', { preview: false });
  await h.browser.openFile('/outside/notes.txt', { preview: false });
  h.browser.carry('project:/alias/workspace', 'canonical-thread', { move: true, cwd: '/real/workspace' });
  h.current.threadId = 'canonical-thread'; h.current.cwd = '/real/workspace'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['src/a.txt', '/outside/notes.txt']);
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('cwd'), '/real/workspace');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('path'), '/outside/notes.txt');
  const reloaded = harness({ storage: h.storage }); reloaded.current.threadId = 'canonical-thread'; reloaded.current.cwd = '/real/workspace';
  reloaded.browser.syncContext(); await tick();
  assert.deepEqual(reloaded.paths(), ['src/a.txt', '/outside/notes.txt']);
  reloaded.current.threadId = null; reloaded.current.cwd = '/alias/workspace'; reloaded.browser.syncContext();
  assert.deepEqual(reloaded.paths(), []); assert.equal(reloaded.$('files-pane').hidden, true);
});

test('late file responses cannot overwrite another tab, thread, directory, or a closed pane', async t => {
  for (const change of ['tab', 'thread', 'directory', 'unsynchronized context', 'closed tab', 'closed pane', 'mode']) {
    await t.test(change, async () => {
      const h = harness(), pending = deferred(), fallback = h.respond;
      h.respond = path => path.includes('/file?') && path.includes('path=slow.txt') ? pending.promise : fallback(path);
      const opening = h.browser.openFile('slow.txt', { preview: false }); await tick();
      if (change === 'tab') await h.browser.openFile('fast.txt', { preview: false });
      if (change === 'thread' || change === 'unsynchronized context') {
        h.current.threadId = 'thread-b';
        if (change === 'thread') { h.browser.syncContext(); await h.browser.openFile('fast.txt'); }
      }
      if (change === 'directory') { h.current.cwd = '/other'; h.browser.syncContext(); await h.browser.openFile('fast.txt'); }
      if (change === 'closed tab') h.browser.closeActive();
      if (change === 'closed pane') h.browser.toggle(false);
      if (change === 'mode') await h.$('file-diff').fire('click');
      const title = h.$('file-title').textContent, content = h.$('file-content').textContent;
      pending.resolve({ path: 'slow.txt', kind: 'text', text: 'late source response' }); await opening;
      assert.equal(h.$('file-title').textContent, title); assert.equal(h.$('file-content').textContent, content);
      assert.equal(h.$('file-content').textContent.includes('late source response'), false);
    });
  }
});

const numberedPatch = [
  'diff --git a/src/numbered.txt b/src/numbered.txt',
  'index 1234567..7654321 100644', '--- a/src/numbered.txt', '+++ b/src/numbered.txt',
  '@@ -10,5 +20,6 @@ surrounding function', ' before', '-old first', '-old second',
  '+new first', '+new second', '+inserted third', ' after', ' tail',
].join('\n') + '\n';

function useNumberedPatch(h, extra = {}) {
  const fallback = h.respond;
  h.respond = async path => path.includes('/diff?')
    ? { path: 'src/numbered.txt', kind: 'text', text: numberedPatch, additions: 3, deletions: 2, sourceAvailable: true, ...extra }
    : path.includes('/file?')
      ? { path: 'src/numbered.txt', kind: 'text', text: Array.from({ length: 40 }, (_, index) => `current line ${index + 1}`).join('\n') }
      : fallback(path);
}

test('unified differences show source coordinates and leave patch metadata unnumbered', async () => {
  const h = harness(); useNumberedPatch(h); await h.resize(799);
  await h.browser.openFile('src/numbered.txt', { mode: 'diff' });
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  const rows = h.$('file-content').querySelectorAll('.diff-line');
  assert.deepEqual(rows.map(row => [row.dataset.oldLine || null, row.dataset.newLine || null, row.querySelector('.diff-line-text').textContent]), [
    ['10', '20', ' before'], ['11', null, '-old first'], ['12', null, '-old second'],
    [null, '21', '+new first'], [null, '22', '+new second'], [null, '23', '+inserted third'],
    ['13', '24', ' after'], ['14', '25', ' tail'],
  ]);
  for (const section of h.$('file-content').querySelectorAll('.diff-section')) {
    assert.equal(section.dataset.oldLine, undefined); assert.equal(section.dataset.newLine, undefined);
    assert.equal(section.querySelector('.diff-line-number'), null);
  }
  assert.equal(h.$('file-diff-counts').textContent, '+3 −2');
  assert.equal(h.$('file-diff-options').hidden, false);
});

test('automatic differences use the pane width at 800px and layout or wrap changes stay local', async () => {
  const h = harness(); useNumberedPatch(h); await h.resize(799);
  await h.browser.openFile('src/numbered.txt', { mode: 'diff' }); await tick();
  const calls = h.calls.length;
  assert.equal(h.$('file-diff-layout').value, 'auto');
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  await h.resize(800); assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  await h.resize(799); assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  await h.layout('split'); assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  await h.resize(400); assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  await h.layout('unified'); await h.resize(1000);
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  await h.layout('auto'); assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false');
  await h.$('file-wrap').fire('click');
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'true');
  assert.ok(h.$('file-content').classList.contains('file-wrap'));
  await h.$('file-wrap').fire('click');
  assert.equal(h.$('file-content').classList.contains('file-wrap'), false);
  assert.equal(h.calls.length, calls);
});

test('pure additions and deletions remain unified in automatic wide layouts', async t => {
  for (const side of ['add', 'delete']) {
    await t.test(side, async () => {
      const h = harness(), fallback = h.respond;
      h.respond = async path => path.includes('/diff?') ? { path: 'one-sided.txt', kind: 'text',
        text: replacementPatch('one-sided.txt', side === 'add'
          ? { oldStart: 0, removed: [], added: ['first', 'second'] }
          : { newStart: 0, removed: ['first', 'second'], added: [] }) } : fallback(path);
      await h.resize(1200); await h.browser.openFile('one-sided.txt', { mode: 'diff' });
      assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
      assert.equal(h.$('file-content').classList.contains('file-diff-split'), false);
      const rows = h.$('file-content').querySelectorAll('.diff-line');
      assert.deepEqual(rows.map(row => [row.dataset.oldLine || null, row.dataset.newLine || null]),
        side === 'add' ? [[null, '1'], [null, '2']] : [['1', null], ['2', null]]);
    });
  }
});

test('only new source coordinates open the resolved current file and keep its tab', async t => {
  for (const layout of ['unified', 'split']) {
    await t.test(layout, async () => {
      const h = harness(); useNumberedPatch(h);
      await h.browser.openFile('alias.txt', { mode: 'diff' }); await h.layout(layout);
      assert.deepEqual(h.paths(), ['src/numbered.txt']);
      assert.ok(h.tab('src/numbered.txt').classList.contains('file-tab-preview'));
      const old = h.$('file-content').querySelector('[data-old-line="11"]');
      const oldNumber = old.querySelector('.diff-line-number');
      assert.equal(oldNumber.tag, 'span');
      const calls = h.calls.length; await oldNumber.fire('click');
      assert.equal(h.calls.length, calls); assert.equal(h.$('file-source').getAttribute('aria-pressed'), 'false');
      const newNumber = h.$('file-content').querySelectorAll('.diff-new-number').find(number => number.textContent === '22');
      assert.equal(newNumber.tag, 'button'); await newNumber.fire('click');
      assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('path'), 'src/numbered.txt');
      assert.equal(h.$('file-source').getAttribute('aria-pressed'), 'true');
      assert.equal(h.$('file-content').querySelector('.highlight-line').dataset.line, '22');
      assert.equal(h.$('file-content').querySelector('.highlight-line').scrolledIntoView, true);
      assert.equal(h.tab('src/numbered.txt').classList.contains('file-tab-preview'), false);
    });
  }
});

test('unavailable current source keeps new-side coordinates visible without a jump action', async t => {
  for (const [layout, sourceAvailable] of [['unified', false], ['split', false], ['unified', undefined], ['split', undefined]]) {
    await t.test(`${layout}: ${sourceAvailable}`, async () => {
      const h = harness(); useNumberedPatch(h, { sourceAvailable });
      await h.browser.openFile('src/numbered.txt', { mode: 'diff' }); await h.layout(layout);
      const numbers = h.$('file-content').querySelectorAll('.diff-new-number').filter(number => number.textContent);
      assert.deepEqual(numbers.map(number => number.textContent), ['20', '21', '22', '23', '24', '25']);
      assert.ok(numbers.every(number => number.tag === 'span'));
      const calls = h.calls.length;
      for (const number of numbers) await number.fire('click');
      assert.equal(h.calls.length, calls);
      assert.equal(h.$('file-diff').getAttribute('aria-pressed'), 'true');
    });
  }
});

test('source and diff preferences restore independently for each tab', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { preview: false });
  assert.equal(h.$('file-wrap').hidden, false); assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false');
  const calls = h.calls.length; await h.$('file-wrap').fire('click'); assert.equal(h.calls.length, calls);
  h.$('file-scroll').scrollTop = 111; h.$('file-scroll').scrollLeft = 11;
  await h.$('file-diff').fire('click');
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false');
  await h.layout('unified'); h.$('file-scroll').scrollTop = 222; h.$('file-scroll').scrollLeft = 22;
  await h.browser.openFile('b.txt', { preview: false });
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false');
  await h.$('file-diff').fire('click');
  assert.equal(h.$('file-diff-layout').value, 'auto');
  await h.layout('split'); await h.$('file-wrap').fire('click');
  h.$('file-scroll').scrollTop = 333; h.$('file-scroll').scrollLeft = 33;
  await h.tab('a.txt').fire('click');
  assert.equal(h.$('file-diff-layout').value, 'unified'); assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false');
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  assert.equal(h.$('file-scroll').scrollTop, 222); assert.equal(h.$('file-scroll').scrollLeft, 22);
  await h.$('file-source').fire('click');
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'true'); assert.ok(h.$('file-content').classList.contains('file-wrap'));
  assert.equal(h.$('file-diff-options').hidden, true);
  assert.equal(h.$('file-scroll').scrollTop, 111); assert.equal(h.$('file-scroll').scrollLeft, 11);
  await h.tab('b.txt').fire('click');
  assert.equal(h.$('file-diff-layout').value, 'split'); assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'true');
  assert.ok(h.$('file-content').classList.contains('file-diff-split')); assert.ok(h.$('file-content').classList.contains('file-wrap'));
  assert.equal(h.$('file-scroll').scrollTop, 333); assert.equal(h.$('file-scroll').scrollLeft, 33);
  await h.$('file-source').fire('click');
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'false'); assert.equal(h.$('file-content').classList.contains('file-wrap'), false);
});

test('split pagination pairs a replacement across the raw patch boundary before slicing pages', async () => {
  const h = harness(), fallback = h.respond;
  const patch = ['diff --git a/large.txt b/large.txt', 'index 1234567..7654321 100644', '--- a/large.txt', '+++ b/large.txt',
    '@@ -1,996 +1,997 @@', ...Array.from({ length: 994 }, (_, index) => ` unchanged line ${index + 1}`),
    '-original line 995', '+replacement line 995', '+inserted line 996', ' unchanged last line'].join('\n') + '\n';
  h.respond = async path => path.includes('/diff?') ? { path: 'large.txt', kind: 'text', text: patch } : fallback(path);
  await h.browser.openFile('large.txt', { mode: 'diff' });
  const content = h.$('file-content'), calls = h.calls.length;
  assert.ok(content.classList.contains('file-diff-split')); assert.equal(h.diffColumns().length, 2);
  assert.equal(h.diffColumns()[0].children.length, 1000); assert.equal(h.diffColumns()[1].children.length, 1000);
  assert.equal(h.$('file-line-range').textContent, '1–1000 / 1002 行');
  assert.equal(h.diffColumns()[0].children.at(-1).dataset.oldLine, '995');
  assert.equal(h.diffColumns()[1].children.at(-1).dataset.newLine, '995');
  assert.ok(h.diffColumns()[0].children.at(-1).textContent.includes('original line 995'));
  assert.ok(h.diffColumns()[1].children.at(-1).textContent.includes('replacement line 995'));
  await h.$('file-next').fire('click');
  assert.equal(h.$('file-line-range').textContent, '1001–1002 / 1002 行'); assert.equal(h.diffColumns()[0].children.length, 2);
  assert.ok(h.diffColumns()[0].children[0].classList.contains('diff-empty'));
  assert.equal(h.diffColumns()[1].children[0].dataset.newLine, '996');
  assert.equal(h.diffColumns()[0].children[1].dataset.oldLine, '996'); assert.equal(h.diffColumns()[1].children[1].dataset.newLine, '997');
  assert.equal(h.$('file-next').disabled, true);
  await h.layout('unified');
  assert.equal(h.$('file-line-range').textContent, '1001–1003 / 1003 行');
  assert.deepEqual(content.querySelectorAll('.diff-line').map(row => [row.dataset.oldLine || null, row.dataset.newLine || null]),
    [[null, '995'], [null, '996'], ['996', '997']]);
  await h.layout('split'); await h.$('file-prev').fire('click');
  assert.equal(h.diffColumns()[1].children.at(-1).dataset.newLine, '995');
  assert.equal(h.$('file-prev').disabled, true); assert.equal(h.calls.length, calls);
});

function useLargeReplacement(h, { deletedOnly = false } = {}) {
  const fallback = h.respond;
  const text = replacementPatch('replacement.txt', {
    newStart: deletedOnly ? 0 : 1,
    removed: Array.from({ length: 1200 }, (_, index) => `old line ${index + 1}`),
    added: deletedOnly ? [] : Array.from({ length: 1200 }, (_, index) => `new line ${index + 1}`),
  });
  h.respond = async path => path.includes('/diff?') && new URL(path, 'http://test').searchParams.get('path') === 'replacement.txt'
    ? { path: 'replacement.txt', kind: 'text', text } : fallback(path);
}

test('layout changes keep new line 797 at the same viewport position across different pages', async () => {
  const h = harness(); useLargeReplacement(h); await h.resize(799);
  await h.browser.openFile('replacement.txt', { mode: 'diff' }); await h.layout('unified');
  await h.$('file-next').fire('click'); await h.$('file-next').fire('click');
  assert.equal(h.$('file-line-range').textContent, '2001–2404 / 2404 行');
  assert.ok(h.$('file-content').querySelector('.diff-line').textContent.includes('new line 797'));
  const top = h.alignCoordinate('new', 797, -7), calls = h.calls.length;
  await h.layout('split');
  assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  assert.ok(h.coordinate('new', 797));
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  assert.ok(h.$('file-scroll').scrollTop > 0);
  await h.layout('unified');
  assert.equal(h.$('file-line-range').textContent, '2001–2404 / 2404 行');
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  assert.equal(h.calls.length, calls);
});

test('a deleted-only source line remains the reading anchor when changing layouts', async () => {
  const h = harness(); useLargeReplacement(h, { deletedOnly: true });
  await h.browser.openFile('replacement.txt', { mode: 'diff' }); await h.layout('unified');
  await h.$('file-next').fire('click');
  const top = h.alignCoordinate('old', 1003, -11), calls = h.calls.length;
  assert.equal(h.coordinate('new', 1003), null);
  await h.layout('split');
  assert.equal(h.coordinate('new', 1003), null);
  assert.equal(h.coordinate('old', 1003).getBoundingClientRect().top, top);
  await h.layout('unified');
  assert.equal(h.coordinate('old', 1003).getBoundingClientRect().top, top);
  assert.equal(h.calls.length, calls);
});

test('automatic layout keeps the same reading line when the pane shrinks to phone width', async () => {
  const h = harness(); useLargeReplacement(h);
  await h.browser.openFile('replacement.txt', { mode: 'diff' });
  assert.equal(h.$('file-diff-layout').value, 'auto');
  assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  const top = h.alignCoordinate('new', 797, -9), calls = h.calls.length;
  await h.resize(0);
  assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  await h.resize(390);
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  await h.resize(800);
  assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  assert.equal(h.$('file-diff-layout').value, 'auto'); assert.equal(h.calls.length, calls);
});

test('split columns keep independent horizontal positions for each tab and after reopening', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { mode: 'diff', preview: false });
  h.diffColumns()[0].scrollLeft = 123; h.diffColumns()[1].scrollLeft = 456;
  await h.browser.openFile('b.txt', { mode: 'diff', preview: false });
  assert.deepEqual(h.diffColumns().map(column => column.scrollLeft), [0, 0]);
  h.diffColumns()[0].scrollLeft = 32; h.diffColumns()[1].scrollLeft = 64;
  await h.tab('a.txt').fire('click');
  assert.deepEqual(h.diffColumns().map(column => column.scrollLeft), [123, 456]);
  await h.tab('b.txt').fire('click');
  assert.deepEqual(h.diffColumns().map(column => column.scrollLeft), [32, 64]);
  h.browser.closeActive(); await tick();
  assert.deepEqual(h.paths(), ['a.txt']);
  await h.browser.reopenClosed();
  assert.deepEqual(h.paths(), ['a.txt', 'b.txt']);
  assert.deepEqual(h.diffColumns().map(column => column.scrollLeft), [32, 64]);
});

test('inactive and reopened tabs restore a source anchor after automatic layout width changes', async () => {
  const h = harness(); useLargeReplacement(h);
  await h.browser.openFile('replacement.txt', { mode: 'diff', preview: false });
  const top = h.alignCoordinate('new', 797, -13);
  await h.$('file-wrap').fire('click');
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  await h.browser.openFile('other.txt', { preview: false });
  await h.resize(390); await h.tab('replacement.txt').fire('click');
  assert.ok(h.$('file-content').classList.contains('file-diff-unified'));
  assert.equal(h.$('file-line-range').textContent, '2001–2404 / 2404 行');
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  h.browser.closeActive(); await tick(); await h.resize(800);
  await h.browser.reopenClosed();
  assert.ok(h.$('file-content').classList.contains('file-diff-split'));
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  assert.equal(h.$('file-wrap').getAttribute('aria-pressed'), 'true');
});

test('the whitespace option reads its backend state and Escape or Tab closes only its menu', async () => {
  const h = harness();
  await h.browser.openFile('a.txt'); assert.equal(h.$('file-options').hidden, true);
  await h.$('file-diff').fire('click');
  assert.equal(h.$('file-options').hidden, false); assert.equal(h.$('file-ignore-whitespace').disabled, false);
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'false');
  await h.$('file-options').fire('click');
  assert.equal(h.$('file-options-menu').hidden, false); assert.equal(h.$('file-options').getAttribute('aria-expanded'), 'true');
  h.key({ key: 'Escape' });
  assert.equal(h.$('file-options-menu').hidden, true); assert.equal(h.$('files-pane').hidden, false);
  assert.equal(h.$('file-options').focused, true);
  await h.$('file-options').fire('click'); await h.$('file-options-menu').fire('keydown', { key: 'Tab' });
  assert.equal(h.$('file-options-menu').hidden, true); assert.equal(h.$('files-pane').hidden, false);
  await h.toggleWhitespace();
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'true');
  assert.equal(h.storage.get('agents:hide-diff-whitespace'), 'true');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('ignoreWhitespace'), '1');
  assert.equal(h.$('file-options-menu').hidden, true);
});

test('the global whitespace preference applies to every diff and survives a page reload', async () => {
  const storage = new Map([['agents:hide-diff-whitespace', 'true']]);
  const h = harness({ storage });
  await h.browser.openFile('a.txt', { mode: 'diff', preview: false });
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('ignoreWhitespace'), '1');
  await h.browser.openFile('b.txt', { preview: false });
  assert.equal(h.$('file-options').hidden, true);
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.has('ignoreWhitespace'), false);
  await h.$('file-diff').fire('click');
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'true');
  await h.toggleWhitespace();
  assert.equal(storage.get('agents:hide-diff-whitespace'), 'false');
  await h.tab('a.txt').fire('click');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.has('ignoreWhitespace'), false);
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'false');
  const reloaded = harness({ storage }); await reloaded.browser.openFile('a.txt', { mode: 'diff' });
  assert.equal(reloaded.$('file-ignore-whitespace').getAttribute('aria-checked'), 'false');
  assert.equal(new URL(reloaded.reads().at(-1).path, 'http://test').searchParams.has('ignoreWhitespace'), false);
});

test('a newer storage preference keeps its results when an older whitespace read completes late', async () => {
  const h = harness(); await h.browser.openFile('a.txt', { mode: 'diff' });
  const pending = deferred(), fallback = h.respond;
  h.respond = path => {
    const url = new URL(path, 'http://test');
    if (url.pathname.endsWith('/diff')) return url.searchParams.get('ignoreWhitespace') === '1' ? pending.promise
      : { path: 'a.txt', kind: 'text', text: replacementPatch('a.txt', { added: ['current unfiltered result'] }), ignoreWhitespace: false };
    return fallback(path);
  };
  await h.toggleWhitespace(); const old = h.reads().at(-1);
  h.storage.set('agents:hide-diff-whitespace', 'false');
  h.windowEvent('storage', { key: 'agents:hide-diff-whitespace', newValue: 'false' }); await tick();
  assert.equal(old.signal.aborted, true);
  assert.ok(h.$('file-content').textContent.includes('current unfiltered result'));
  pending.resolve({ path: 'a.txt', kind: 'text', text: replacementPatch('a.txt', { added: ['late filtered result'] }), ignoreWhitespace: true });
  await tick();
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'false');
  assert.ok(h.$('file-content').textContent.includes('current unfiltered result'));
  assert.equal(h.$('file-content').textContent.includes('late filtered result'), false);
  assert.equal(h.storage.get('agents:hide-diff-whitespace'), 'false');
});

test('a failed whitespace reload keeps the chosen preference for an explicit retry', async () => {
  const h = harness(); await h.browser.openFile('a.txt', { mode: 'diff' });
  const fallback = h.respond; let failed = false;
  h.respond = async path => {
    if (!failed && path.includes('ignoreWhitespace=1')) { failed = true; throw new Error('差异暂不可读'); }
    return fallback(path);
  };
  await h.toggleWhitespace();
  assert.equal(h.storage.get('agents:hide-diff-whitespace'), 'true');
  assert.equal(h.$('file-retry').hidden, false); assert.ok(h.$('file-state').textContent.includes('差异暂不可读'));
  await h.$('file-retry').fire('click');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('ignoreWhitespace'), '1');
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'true');
  assert.equal(h.$('file-retry').hidden, true); assert.equal(h.$('file-state').textContent, '');
});

test('a whitespace response cannot replace a different tab selected while the read was pending', async () => {
  const h = harness(); await h.browser.openFile('a.txt', { mode: 'diff', preview: false });
  const pending = deferred(), fallback = h.respond;
  h.respond = path => {
    const url = new URL(path, 'http://test');
    return url.pathname.endsWith('/diff') && url.searchParams.get('path') === 'a.txt' && url.searchParams.has('ignoreWhitespace')
      ? pending.promise : fallback(path);
  };
  await h.toggleWhitespace(); const old = h.reads().at(-1);
  await h.browser.openFile('b.txt', { mode: 'diff', preview: false });
  assert.equal(old.signal.aborted, true); assert.equal(h.$('file-title').title, 'b.txt');
  pending.resolve({ path: 'a.txt', kind: 'text', text: replacementPatch('a.txt', { added: ['late a result'] }), ignoreWhitespace: true }); await tick();
  assert.equal(h.$('file-title').title, 'b.txt'); assert.equal(h.$('file-content').textContent.includes('late a result'), false);
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'true');
  assert.equal(h.storage.get('agents:hide-diff-whitespace'), 'true');
});

test('an older backend with no whitespace support leaves the option disabled', async () => {
  const h = harness(), fallback = h.respond;
  h.respond = async path => {
    const result = await fallback(path);
    if (path.includes('/diff?')) delete result.ignoreWhitespace;
    return result;
  };
  await h.browser.openFile('a.txt', { mode: 'diff' }); await h.$('file-options').fire('click');
  assert.equal(h.$('file-ignore-whitespace').disabled, true);
  const calls = h.calls.length; await h.$('file-ignore-whitespace').fire('click'); await tick();
  assert.equal(h.calls.length, calls); assert.equal(h.storage.get('agents:hide-diff-whitespace'), undefined);
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'false');
});

test('whitespace reloads preserve a source anchor even when the patch shrinks to different pages', async () => {
  const h = harness(), fallback = h.respond;
  const full = replacementPatch('replacement.txt', { removed: Array.from({ length: 1200 }, (_, index) => `old ${index + 1}`),
    added: Array.from({ length: 1200 }, (_, index) => `new ${index + 1}`) });
  const reduced = replacementPatch('replacement.txt', { oldStart: 600, newStart: 600,
    removed: Array.from({ length: 601 }, (_, index) => `old ${index + 600}`), added: Array.from({ length: 601 }, (_, index) => `new ${index + 600}`) });
  h.respond = path => {
    const url = new URL(path, 'http://test');
    if (!url.pathname.endsWith('/diff')) return fallback(path);
    const ignoreWhitespace = url.searchParams.get('ignoreWhitespace') === '1';
    return { path: 'replacement.txt', kind: 'text', text: ignoreWhitespace ? reduced : full, ignoreWhitespace };
  };
  await h.resize(799); await h.browser.openFile('replacement.txt', { mode: 'diff' });
  await h.$('file-next').fire('click'); await h.$('file-next').fire('click');
  assert.equal(h.$('file-line-range').textContent, '2001–2404 / 2404 行');
  const top = h.alignCoordinate('new', 797, -7);
  await h.toggleWhitespace();
  assert.equal(h.$('file-line-range').textContent, '1–1000 / 1206 行');
  assert.equal(h.coordinate('new', 797).getBoundingClientRect().top, top);
  assert.equal(h.$('file-ignore-whitespace').getAttribute('aria-checked'), 'true');
});

test('a jump beyond a truncated source preview explains the missing line without inventing a highlight', async () => {
  const h = harness(), fallback = h.respond;
  h.respond = async path => path.includes('/file?')
    ? { path: 'large-source.txt', kind: 'text', text: 'first line\nsecond line\npartial third line', truncated: true }
    : fallback(path);
  await h.browser.openFile('large-source.txt', { line: 2000, preview: false });
  assert.equal(h.$('file-content').querySelector('.highlight-line'), null);
  assert.equal(h.$('file-truncation').hidden, false);
  assert.match(h.$('file-truncation').textContent, /行/);
  assert.equal(h.$('file-content').querySelectorAll('.source-line').length, 3);
});

test('historical links still jump to their source line and Escape respects the active overlay', async () => {
  const h = harness(), anchor = new Element('a'); anchor.dataset.localFile = '/workspace/legacy.txt'; anchor.dataset.fileLine = '2';
  const fallback = h.respond;
  h.respond = path => path.includes('legacy.txt') ? { path: 'legacy.txt', kind: 'text', text: 'one\ntwo\nthree' } : fallback(path);
  h.documentListeners.get('click')({ target: anchor, preventDefault() {} }); await tick();
  assert.equal(h.$('file-content').querySelector('.highlight-line').dataset.line, '2');
  h.key({ key: 'Escape', defaultPrevented: true }); assert.equal(h.$('files-pane').hidden, false);
  h.key({ key: 'Escape', isComposing: true }); assert.equal(h.$('files-pane').hidden, false);
  await h.$('file-tab-menu').fire('click'); assert.equal(h.$('file-tab-actions').hidden, false);
  h.key({ key: 'Escape' }); assert.equal(h.$('file-tab-actions').hidden, true); assert.equal(h.$('files-pane').hidden, false);
  const closeKey = h.key({ key: 'w', ctrlKey: true, target: h.$('file-scroll') });
  assert.equal(closeKey.defaultPrevented, undefined); assert.equal(h.browser.hasActiveTab(), true);
  const reopenKey = h.key({ key: 'T', ctrlKey: true, shiftKey: true, target: h.$('file-scroll') });
  assert.equal(reopenKey.defaultPrevented, undefined);
  h.key({ key: 'Escape' }); assert.equal(h.$('files-pane').hidden, true);
});

test('the goal shares the side panel without sending a fake path to file APIs or disturbing file reading positions', async () => {
  const h = harness(); await h.browser.openFile('a.txt', { preview: false });
  h.$('file-scroll').scrollTop = 240;
  const before = h.reads().length;
  h.browser.openGoal(); await tick();
  assert.deepEqual(h.paths(), ['a.txt', '目标']); assert.equal(h.$('goal-editor').hidden, false);
  assert.equal(h.$('file-scroll').hidden, true); assert.equal(h.$('file-viewer-header').hidden, true);
  assert.equal(h.reads().length, before); assert.equal(h.tab('目标').getAttribute('aria-controls'), 'goal-editor');
  assert.deepEqual(Array.from(h.browser.recentFiles(), item => item.path), ['a.txt']);
  await h.tab('a.txt').fire('click');
  assert.equal(h.$('goal-editor').hidden, true); assert.equal(h.$('file-scroll').hidden, false);
  assert.equal(h.$('file-scroll').scrollTop, 240);
  const saved = JSON.parse([...h.storage].find(([key]) => key.startsWith('agents:file-tabs:'))[1]);
  assert.deepEqual(saved.tabs, [{ path: 'a.txt' }]);
  h.browser.openGoal(); h.browser.closeGoal(); await tick();
  assert.deepEqual(h.paths(), ['a.txt']); assert.equal(h.$('goal-editor').hidden, true);
});

test('a narrow goal panel opens the editor, and clearing its last goal tab returns to the conversation', async () => {
  const h = harness({ viewportWidth: 390, bodyWidth: 390 });
  h.browser.openGoal(); await tick();
  assert.equal(h.$('files-pane').hidden, false); assert.equal(h.$('files-pane').classList.contains('tree-hidden'), true);
  assert.equal(h.$('goal-editor').hidden, false); assert.equal(h.$('goal-editor-text').focused, true);
  h.browser.closeGoal(); assert.equal(h.$('files-pane').hidden, true);
  assert.equal(h.browser.canReopen(), false);
});

test('plan tabs show supplied Markdown, preserve file positions and never become filesystem paths', async () => {
  const h = harness(); await h.browser.openFile('a.txt', { preview: false });
  h.$('file-scroll').scrollTop = 240;
  const before = h.reads().length;
  h.browser.openPlan('thread-a:turn', '# 完整计划\n\n实施步骤', { cwd: '/workspace' }); await tick();
  assert.deepEqual(h.paths(), ['a.txt', '计划']);
  assert.equal(h.$('file-content').textContent, '# 完整计划\n\n实施步骤');
  assert.equal(h.$('goal-editor').hidden, true);
  assert.equal(h.$('file-source').hidden, true); assert.equal(h.$('copy-file-path').hidden, true);
  assert.equal(h.reads().length, before);
  h.$('file-scroll').scrollTop = 108;
  h.browser.updatePlan('thread-a:turn', '# 修订后的计划');
  assert.equal(h.$('file-content').textContent, '# 修订后的计划');
  assert.equal(h.$('file-scroll').scrollTop, 108);
  await h.tab('a.txt').fire('click');
  assert.equal(h.$('file-scroll').scrollTop, 240);
  h.browser.openPlan('thread-a:turn', '# 修订后的计划'); await tick();
  assert.equal(h.$('file-scroll').scrollTop, 108);
  assert.deepEqual(Array.from(h.browser.recentFiles(), item => item.path), ['a.txt']);
  const saved = JSON.parse([...h.storage].find(([key]) => key.startsWith('agents:file-tabs:'))[1]);
  assert.deepEqual(saved.tabs, [{ path: 'a.txt' }]);
  await h.$('file-tab-menu').fire('click');
  assert.equal(h.$('file-tab-actions').children.some(button => button.textContent === '加入对话'), false);
  h.browser.closeActive(); assert.equal(h.browser.canReopen(), false);
  h.current.threadId = 'thread-b'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), []);
});

test('plan card tracks the visible panel and toggles only its own active tab', async () => {
  const h = harness();
  h.browser.openPlan('thread-a:turn', '# 计划'); await tick();
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), true);
  assert.deepEqual(h.planChanges, [['thread-a:turn', null]]);
  h.browser.updatePlan('thread-a:turn', '# 更新');
  assert.equal(h.planChanges.length, 1);
  h.browser.toggle(false);
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), false);
  h.browser.openPlan('thread-a:turn', '# 更新'); await tick();
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), true);
  assert.deepEqual(h.paths(), ['计划']);
  await h.browser.openFile('a.txt', { preview: false });
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), false);
  h.browser.openPlan('thread-a:turn', '# 更新'); await tick();
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), true);
  h.browser.openPlan('thread-a:turn', '# 更新'); await tick();
  assert.equal(h.browser.isPlanOpen('thread-a:turn'), false);
  assert.equal(h.$('files-pane').hidden, false);
  assert.deepEqual(h.paths(), ['a.txt']);
  assert.equal(h.$('file-content').querySelector('.source-line-text').textContent, 'content a.txt');
  h.browser.openPlan('thread-a:other', '# 另一份计划'); await tick();
  h.browser.openPlan('thread-a:other', '# 另一份计划'); await tick();
  h.browser.closeActive();
  h.browser.openPlan('thread-a:last', '# 最后一份计划'); await tick();
  h.browser.openPlan('thread-a:last', '# 最后一份计划'); await tick();
  assert.equal(h.$('files-pane').hidden, true);
  assert.equal(h.browser.canReopen(), true, 'only the file is remembered for reopening');
});

test('switching conversation restores its own goal tab and ignores an older file read', async () => {
  const h = harness(), response = deferred(), fallback = h.respond;
  h.respond = path => path.includes('slow.txt') ? response.promise : fallback(path);
  const opening = h.browser.openFile('slow.txt', { preview: false });
  h.browser.openGoal(); await tick();
  response.resolve({ path: 'slow.txt', kind: 'text', text: 'late file read' }); await opening;
  assert.equal(h.$('goal-editor').hidden, false); assert.equal(h.$('file-content').textContent, '');
  h.current.threadId = 'other'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), []); assert.equal(h.$('goal-editor').hidden, true);
  h.current.threadId = 'thread-a'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['slow.txt', '目标']); assert.equal(h.$('goal-editor').hidden, false);
});

test('file row menus add a canonical path without reading its contents or opening a preview', async () => {
  const h = harness(), respond = h.respond;
  h.current.cwd = '/alias';
  h.respond = async path => path.includes('/tree?') ? { cwd: '/canonical', entries: [{ path: 'nested/a.txt', name: 'a.txt' }] } : respond(path);
  h.browser.toggle(true); await tick();
  const row = h.$('all-file-tree').children[0], more = row.querySelector('.file-entry-menu');
  await more.fire('click');
  assert.equal(h.$('file-tab-actions').getAttribute('aria-label'), 'nested/a.txt 的文件操作');
  assert.equal(more.getAttribute('aria-expanded'), 'true');
  const actions = h.$('file-tab-actions').children;
  assert.deepEqual(actions.map(button => button.textContent), ['打开文件', '加入对话', '复制路径']);
  await actions[1].fire('click');
  assert.deepEqual(h.added, ['/canonical/nested/a.txt']); assert.equal(h.reads().length, 0); assert.deepEqual(h.paths(), []);
  assert.equal(h.$('file-tab-actions').hidden, true); assert.equal(more.getAttribute('aria-expanded'), 'false');
});

test('right-click and keyboard menus keep the file row as their Escape and Tab return target', async () => {
  const h = harness(); h.browser.toggle(true); await tick();
  const row = h.$('all-file-tree').children[0], more = row.querySelector('.file-entry-menu');
  await row.fire('contextmenu', { clientX: 1390, clientY: 895 });
  assert.equal(h.$('file-tab-actions').hidden, false);
  h.key({ key: 'Escape' }); assert.equal(h.$('file-tab-actions').hidden, true); assert.equal(more.focused, true);
  for (const options of [{ key: 'ContextMenu' }, { key: 'F10', shiftKey: true }]) {
    await row.querySelector('.file-entry').fire('keydown', options);
    assert.equal(h.$('file-tab-actions').hidden, false);
    await h.$('file-tab-actions').fire('keydown', { key: 'Tab' });
    assert.equal(h.$('file-tab-actions').hidden, true); assert.equal(h.$('files-pane').hidden, false);
  }
  await more.fire('click'); await more.fire('click'); assert.equal(h.$('file-tab-actions').hidden, true);
  await more.fire('click'); await h.$('file-tab-menu').fire('click');
  assert.equal(h.$('file-tab-actions').getAttribute('aria-label'), '页签操作');
  assert.equal(more.getAttribute('aria-expanded'), 'false');
  await h.$('file-tab-menu').fire('click'); assert.equal(h.$('file-tab-actions').hidden, true);
});

test('a stale row or menu cannot add into another conversation and refresh dismisses a removed row', async () => {
  const h = harness(); h.browser.toggle(true); await tick();
  const row = h.$('all-file-tree').children[0];
  await row.querySelector('.file-entry-menu').fire('click');
  const add = h.$('file-tab-actions').children[1];
  h.current.threadId = 'thread-b';
  await add.fire('click'); assert.deepEqual(h.added, []);
  h.browser.syncContext(); await tick();
  await row.querySelector('.file-entry-menu').fire('click'); assert.equal(h.$('file-tab-actions').hidden, true);
  const current = h.$('all-file-tree').children[0]; await current.querySelector('.file-entry-menu').fire('click');
  await h.$('refresh-files').fire('click'); await tick(); assert.equal(h.$('file-tab-actions').hidden, true);
});

test('opened-file menus gate unavailable sources and keep goal tabs free of file actions', async () => {
  const h = harness(); await h.browser.openFile('a.txt');
  await h.$('file-tab-menu').fire('click'); await h.$('file-tab-actions').children[0].fire('click');
  assert.deepEqual(h.added, ['/workspace/a.txt']);
  h.current.canAddToChat = false;
  await h.$('file-tab-menu').fire('click'); assert.equal(h.$('file-tab-actions').children[0].disabled, true);
  h.current.canAddToChat = true;
  const respond = h.respond;
  h.respond = async path => path.includes('/diff?') ? { path: 'a.txt', text: '', sourceAvailable: false } : respond(path);
  await h.browser.openFile('a.txt', { mode: 'diff' }); await h.$('file-tab-menu').fire('click');
  assert.equal(h.$('file-tab-actions').children[0].disabled, true);
  h.browser.openGoal(); await h.$('file-tab-menu').fire('click');
  assert.equal(h.$('file-tab-actions').children.some(button => button.textContent === '加入对话'), false);
});

test('source selection captures UTF-16 columns and original blank lines without line numbers or placeholders', async () => {
  const h = harness(), respond = h.respond;
  h.respond = path => path.includes('/file?') ? { path: 'a.txt', cwd: '/canonical', kind: 'text', text: 'alpha🙂beta\n  中文\n\nend\n' } : respond(path);
  await h.browser.openFile('a.txt');
  h.selectSource({ line: 0, character: 5 }, { line: 3, character: 3 });
  assert.equal(h.$('file-selection-toolbar').hidden, false);
  await h.$('file-add-selection').fire('click');
  assert.deepEqual(h.selectedTexts[0], { text: '🙂beta\n  中文\n\nend', source: { kind: 'file', path: '/canonical/a.txt',
    range: { start: { line: 0, character: 5 }, end: { line: 3, character: 3 } } } });
  h.selectSource({ line: 1, character: 2 }, { line: 2, character: 1 });
  await h.$('file-add-selection').fire('click');
  assert.equal(h.selectedTexts[1].text, '中文\n');
  assert.deepEqual(h.selectedTexts[1].source.range.end, { line: 2, character: 0 });
});

test('collapsed, refreshed, changed-file and cross-conversation selections cannot add stale source', async () => {
  const h = harness(), start = { line: 0, character: 0 }, end = { line: 0, character: 4 };
  await h.browser.openFile('a.txt'); h.selectSource(start, end);
  h.document.selection = { isCollapsed: true };
  h.documentEvent('selectionchange'); assert.equal(h.$('file-selection-toolbar').hidden, true);
  h.selectSource(start, end); h.current.threadId = 'other';
  await h.$('file-add-selection').fire('click'); assert.deepEqual(h.selectedTexts, []);
  h.current.threadId = 'thread-a'; h.selectSource(start, end);
  await h.browser.openFile('b.txt');
  assert.equal(h.$('file-selection-toolbar').hidden, true);
  await h.$('file-add-selection').fire('click'); assert.deepEqual(h.selectedTexts, []);
  h.selectSource(start, end); await h.$('refresh-files').fire('click'); await tick();
  assert.equal(h.$('file-selection-toolbar').hidden, true);
  await h.$('file-add-selection').fire('click'); assert.deepEqual(h.selectedTexts, []);
  h.current.canAddSelectedText = false; h.selectSource(start, end);
  assert.equal(h.$('file-selection-toolbar').hidden, true);
});

test('selection toolbar waits for pointer release so a short drag cannot land on the floating action', async () => {
  const h = harness(), start = { line: 0, character: 0 }, end = { line: 0, character: 4 };
  await h.browser.openFile('a.txt');
  const span = h.$('file-content').querySelector('.source-line-text');
  await h.$('file-content').fire('pointerdown', { button: 0, target: span });
  h.selectSource(start, end);
  assert.equal(h.$('file-selection-toolbar').hidden, true);
  h.documentEvent('pointerup');
  assert.equal(h.$('file-selection-toolbar').hidden, false);
  await h.$('file-content').fire('pointerdown', { button: 0, target: span });
  h.selectSource(start, end); h.documentEvent('pointercancel');
  assert.equal(h.$('file-selection-toolbar').hidden, true);
  await h.$('file-add-selection').fire('click'); assert.deepEqual(h.selectedTexts, []);
});

test('agents share file and plan tabs without becoming file paths or losing the selected file view', async () => {
  const h = harness();
  await h.browser.openFile('a.txt', { preview: false });
  h.$('file-scroll').scrollTop = 180;
  await h.browser.openAgent({ id: 'agent-a', name: 'Ada', sourceTurnId: 'origin' });
  await h.browser.openAgent({ id: 'agent-b', name: 'Lin', sourceTurnId: 'origin' });
  assert.deepEqual(h.paths(), ['a.txt', 'Ada', 'Lin']);
  assert.equal(h.$('file-scroll').hidden, true);
  assert.equal(h.$('agent-preview').hidden, false);
  assert.equal(h.agentSelections.at(-1).agentId, 'agent-b');
  assert.equal(h.agentSelections.at(-1).parentId, 'thread-a');
  assert.equal(h.reads().length, 1);
  await h.browser.openAgent({ id: 'agent-a', name: 'Ada' });
  assert.deepEqual(h.paths(), ['a.txt', 'Ada', 'Lin']);
  assert.equal(h.agentSelections.at(-1).agentId, 'agent-a');
  h.browser.openPlan('plan', '# Plan');
  assert.equal(h.agentSelections.at(-1), null);
  await h.tab('a.txt').fire('click');
  assert.equal(h.$('file-scroll').scrollTop, 180);
  assert.equal(h.$('agent-preview').hidden, true);
  await h.tab('Ada').fire('click');
  await h.$('file-tab-menu').fire('click');
  assert.equal(h.$('file-tab-actions').children.some(button => button.textContent === '加入对话'), false);
  h.browser.closeAgent('agent-a');
  assert.deepEqual(h.closedAgents, [{ parentId: 'thread-a', id: 'agent-a' }]);
  assert.equal(h.agentSelections.at(-1).agentId, 'agent-b');
});

test('reload restores agent tab order and selection using only routing metadata', async () => {
  const storage = new Map(), first = harness({ storage });
  await first.browser.openAgent({ id: 'agent-a', name: 'Ada', sourceTurnId: 'origin' });
  await first.browser.openFile('a.txt', { preview: false });
  await first.browser.openAgent({ id: 'agent-b', name: 'Lin', sourceTurnId: 'origin-b' });
  first.browser.updateAgent('agent-b', 'Lin · reviewer');
  const saved = JSON.parse([...storage.values()].find(value => value.includes('activeAgentId')));
  assert.deepEqual(saved.tabs, [
    { kind: 'agent', agentId: 'agent-a', name: 'Ada', sourceTurnId: 'origin' },
    { path: 'a.txt' },
    { kind: 'agent', agentId: 'agent-b', name: 'Lin · reviewer', sourceTurnId: 'origin-b' },
  ]);
  const restored = harness({ storage }); restored.browser.syncContext(); await tick();
  assert.deepEqual(restored.paths(), ['Ada', 'a.txt', 'Lin · reviewer']);
  assert.equal(restored.agentSelections.at(-1).agentId, 'agent-b');
  assert.equal(restored.agentSelections.at(-1).sourceTurnId, 'origin-b');
  assert.equal(restored.agentSelections.at(-1).restored, true);
  assert.equal(restored.reads().length, 0);
  assert.equal(restored.$('files-pane').hidden, false);
  assert.equal(restored.$('files-pane').classList.contains('tree-hidden'), true);
  assert.equal(restored.$('files-pane').classList.contains('agent-tab'), true);
  restored.browser.closeAgent('agent-b'); await tick();
  assert.equal(restored.$('file-title').textContent, 'a.txt');
});

test('agent routes stay scoped to the parent conversation and close with the shared tab controls', async () => {
  const h = harness();
  await h.browser.openAgent({ id: 'agent', name: 'Ada', sourceTurnId: 'origin-a' });
  h.current.threadId = 'thread-b'; h.browser.syncContext();
  await h.browser.openAgent({ id: 'agent', name: 'Lin', sourceTurnId: 'origin-b' });
  assert.deepEqual(h.paths(), ['Lin']);
  assert.equal(h.agentSelections.at(-1).parentId, 'thread-b');
  h.current.threadId = 'thread-a'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['Ada']);
  assert.equal(h.agentSelections.at(-1).sourceTurnId, 'origin-a');
  await h.$('file-tabs').fire('keydown', { key: 'Delete', target: h.tab('Ada') });
  assert.deepEqual(h.closedAgents, [{ parentId: 'thread-a', id: 'agent' }]);
  assert.deepEqual(h.paths(), []);
  assert.equal(h.agentSelections.at(-1), null);
  assert.equal(h.$('files-pane').hidden, true);
  h.current.threadId = 'thread-b'; h.browser.syncContext(); await tick();
  assert.deepEqual(h.paths(), ['Lin']);
  h.browser.closeAgent('agent');
  assert.equal(h.$('files-pane').hidden, true);
});
