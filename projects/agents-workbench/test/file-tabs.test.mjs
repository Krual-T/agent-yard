import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../public/files.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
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
    this.scrollTop = 0; this.scrollLeft = 0;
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
  getBoundingClientRect() { return { right: 900, bottom: 90 }; }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolledIntoView = true; }
  get isConnected() { return Boolean(this.parentElement); }
}

function harness() {
  const elements = new Map(), calls = [], documentListeners = new Map(), windowListeners = new Map();
  const body = new Element('body');
  const ids = ['files-pane', 'files-backdrop', 'toggle-files', 'close-files', 'files-root', 'refresh-files', 'toggle-file-tree',
    'file-title', 'file-source', 'file-diff', 'copy-file-path', 'file-markdown', 'file-scroll', 'file-state', 'file-retry',
    'file-content', 'file-truncation', 'file-pages', 'file-prev', 'file-next', 'file-line-range', 'changes-state', 'changes-retry',
    'changed-files', 'changed-count', 'changed-file-list', 'all-file-tree', 'file-tabs', 'file-tab-menu', 'file-tab-actions'];
  for (const id of ids) { const element = new Element(); element.id = id; elements.set(id, element); }
  const $ = id => elements.get(id) || body.querySelectorAll('[role="tab"]').find(element => element.id === id);
  body.append($('toggle-files'), $('files-pane'), $('files-backdrop'), $('file-tab-actions'));
  $('files-pane').append(...ids.filter(id => !['files-pane', 'files-backdrop', 'toggle-files', 'file-tab-actions', 'file-content'].includes(id)).map($));
  $('file-scroll').append($('file-content'));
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
      return { path: url.searchParams.get('path'), kind: 'text', text: `content ${url.searchParams.get('path')}` };
    },
  };
  const sandbox = {
    document, window: { addEventListener: (name, handler) => windowListeners.set(name, handler) },
    innerWidth: 1400, innerHeight: 900, URL, URLSearchParams, AbortController, setTimeout, clearTimeout,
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
  return h;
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
  h.respond = async path => path.includes('path=guide.md')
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
