import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parseDiff, splitDiffRows } from '../public/diff.mjs';

const source = (await readFile(new URL('../public/files.mjs', import.meta.url), 'utf8'))
  .replace(/^import\s*\{[^}]+\}\s*from\s*['"]\.\/diff\.mjs['"];?\s*/m, '')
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
    this.tag = tag; this.children = []; this.parentElement = null; this.dataset = {}; this.style = {};
    this.attributes = new Map(); this.listeners = new Map(); this.className = ''; this.hidden = false;
    this.scrollTop = 0; this.scrollLeft = 0; this.clientWidth = 900; this.clientHeight = 480; this.value = ''; this.disabled = false;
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
  fire(name, options = {}) {
    const event = { target: this, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...options };
    return Promise.all((this.listeners.get(name) || []).map(handler => handler(event)));
  }
  getBoundingClientRect() {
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
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolledIntoView = true; }
  get isConnected() { return Boolean(this.parentElement); }
}

function harness() {
  const elements = new Map(), calls = [], documentListeners = new Map(), windowListeners = new Map(), observers = [];
  const body = new Element('body');
  const ids = ['files-pane', 'files-backdrop', 'toggle-files', 'close-files', 'files-root', 'refresh-files', 'toggle-file-tree',
    'file-title', 'file-source', 'file-diff', 'copy-file-path', 'file-markdown', 'file-scroll', 'file-state', 'file-retry',
    'file-diff-options', 'file-diff-layout', 'file-diff-counts', 'file-wrap',
    'file-content', 'file-truncation', 'file-pages', 'file-prev', 'file-next', 'file-line-range', 'changes-state', 'changes-retry',
    'changed-files', 'changed-count', 'changed-file-list', 'all-file-tree', 'file-tabs', 'file-tab-menu', 'file-tab-actions'];
  for (const id of ids) { const element = new Element(id === 'file-diff-layout' ? 'select' : 'div'); element.id = id; elements.set(id, element); }
  const $ = id => elements.get(id) || body.querySelectorAll('[role="tab"]').find(element => element.id === id);
  body.append($('toggle-files'), $('files-pane'), $('files-backdrop'), $('file-tab-actions'));
  $('files-pane').append(...ids.filter(id => !['files-pane', 'files-backdrop', 'toggle-files', 'file-tab-actions', 'file-content'].includes(id)).map($));
  $('file-scroll').append($('file-content'));
  $('file-diff-options').append($('file-diff-layout'), $('file-diff-counts'));
  $('file-diff-layout').value = 'auto';
  $('files-pane').hidden = true; $('file-tab-actions').hidden = true;
  const current = { cwd: '/workspace', threadId: 'thread-a' };
  const document = {
    body, createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'),
    querySelector: selector => body.querySelector(selector),
    addEventListener: (name, handler) => documentListeners.set(name, handler),
  };
  const h = { $, current, calls, document, documentListeners, windowListeners, rendered: [],
    respond: async path => {
      const url = new URL(path, 'http://workbench.test');
      if (url.pathname.endsWith('/tree')) return { entries: [{ path: 'a.txt', name: 'a.txt' }, { path: 'b.txt', name: 'b.txt' }] };
      if (url.pathname.endsWith('/changes')) return { git: true, entries: [] };
      if (url.pathname.endsWith('/diff')) return { path: url.searchParams.get('path'), kind: 'text', text: replacementPatch(url.searchParams.get('path')) };
      return { path: url.searchParams.get('path'), kind: 'text', text: `content ${url.searchParams.get('path')}` };
    },
  };
  const sandbox = {
    document, window: { addEventListener: (name, handler) => windowListeners.set(name, handler) },
    innerWidth: 1400, innerHeight: 900, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, parseDiff, splitDiffRows,
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); observers.push(this); }
      observe(element) { this.targets.add(element); }
      unobserve(element) { this.targets.delete(element); }
      disconnect() { this.targets.clear(); }
    },
    localStorage: { getItem: () => null, setItem() {} }, navigator: { clipboard: { writeText: async () => {} } },
  };
  vm.createContext(sandbox); vm.runInContext(`${source}\nglobalThis.createFileBrowser = createFileBrowser;`, sandbox);
  h.browser = sandbox.createFileBrowser({ $, context: () => current,
    api: async (path, options) => { calls.push({ path, ...options }); return h.respond(path, options); },
    renderMarkdown: (element, text) => { h.rendered.push(text); element.textContent = text; }, showNotice() {},
  });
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
  h.layout = async value => { $('file-diff-layout').value = value; await $('file-diff-layout').fire('change'); };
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
  await h.$('all-file-tree').children[0].fire('dblclick');
  assert.equal(h.tab('a.txt').classList.contains('file-tab-preview'), false);
  await h.browser.openFile('../outside.txt');
  assert.equal(new URL(h.reads().at(-1).path, 'http://test').searchParams.get('path'), '../outside.txt');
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
