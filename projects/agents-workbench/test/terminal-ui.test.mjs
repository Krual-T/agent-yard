import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../public/terminal.mjs', import.meta.url), 'utf8'))
  .replace('export function createTerminalPanel', 'function createTerminalPanel')
  .replace("import('/vendor/xterm.mjs')", 'loadTerminal()')
  .replace("import('/vendor/addon-fit.mjs')", 'loadFit()');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((done, fail) => { resolve = done; reject = fail; }); return { promise, resolve, reject }; }
const meta = (id, threadId = null, cwd = '/project') => ({ id, threadId, cwd, shell: '/bin/bash', status: 'running', cols: 80, rows: 20, lastSeq: 0 });
const chunk = (seq, bytes) => ({ seq, dataBase64: Buffer.from(bytes).toString('base64') });

function harness({ terminals = [], opened = false, autoAck = true, aliases = {}, initial = {}, selection = new Map() } = {}) {
  const frameCallbacks = [], frames = [], notices = [], calls = [], imports = [], instances = [];
  const current = { threadId: null, cwd: '/project', loading: false, connected: true, supported: true, ...initial };
  const stored = new Map(opened ? [['agents:terminal-open', 'true']] : []), selected = selection;
  class Element {
    constructor(tag = 'div') {
      this.tag = tag; this.children = []; this.listeners = new Map(); this.attributes = new Map(); this.dataset = {}; this.className = ''; this.hidden = false; this.clientWidth = 800; this.clientHeight = 200;
      this.style = { values: new Map(), setProperty: (key, value) => this.style.values.set(key, value) };
      this.classList = {
        add: name => this.classList.toggle(name, true), remove: name => this.classList.toggle(name, false), contains: name => this.className.split(' ').includes(name),
        toggle: (name, enabled) => { const names = new Set(this.className.split(' ').filter(Boolean)); if (enabled) names.add(name); else names.delete(name); this.className = [...names].join(' '); },
      };
    }
    append(...children) { for (const child of children) { child.remove(); child.parentElement = this; this.children.push(child); } }
    replaceChildren(...children) { for (const child of this.children) child.parentElement = null; this.children = []; this.append(...children); }
    remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(child => child !== this); this.parentElement = null; } }
    setAttribute(name, value) { this.attributes.set(name, value); }
    addEventListener(name, listener) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(listener); }
    emit(name, event = {}) { for (const listener of this.listeners.get(name) || []) listener({ key: '', button: 0, preventDefault() {}, stopPropagation() {}, ...event }); }
    querySelector(selector) { return this.children.find(child => selector.startsWith('.') && child.classList.contains(selector.slice(1))) || this.children.flatMap(child => [child.querySelector(selector)]).find(Boolean); }
    getBoundingClientRect() { return { height: this.id === 'terminal-panel' ? Number.parseInt(this.style.values.get('--terminal-height')) || 0 : this.clientHeight, width: this.clientWidth }; }
    focus() { document.activeElement = this; }
    setPointerCapture(id) { this.captured = id; }
    hasPointerCapture(id) { return this.captured === id; }
    releasePointerCapture() { this.captured = undefined; }
  }
  const main = new Element('main'); main.clientHeight = 800;
  const composer = new Element(); composer.className = 'composer-area'; composer.clientHeight = 160;
  const top = new Element(); top.className = 'topbar'; top.clientHeight = 60;
  const panel = new Element('section'); panel.id = 'terminal-panel';
  const toggle = new Element('button'); toggle.id = 'toggle-terminal'; top.append(toggle); main.append(top, composer, panel);
  const document = { body: new Element('body'), head: new Element('head'), documentElement: new Element('html'), createElement: tag => new Element(tag), getElementById: id => [panel, toggle, ...document.head.children].find(element => element.id === id) };
  document.body.append(main);
  const windowListeners = new Map();
  const window = { innerHeight: 800, addEventListener: (name, listener) => { if (!windowListeners.has(name)) windowListeners.set(name, []); windowListeners.get(name).push(listener); } };
  class Terminal {
    constructor(options) { this.options = options; this.cols = options.cols; this.rows = options.rows; this.writes = []; this.acks = []; this.resets = 0; instances.push(this); }
    loadAddon(addon) { addon.terminal = this; }
    open(mount) { this.mount = mount; }
    onData(callback) { this.data = callback; }
    onResize(callback) { this.resize = callback; }
    attachCustomKeyEventHandler(callback) { this.keyboard = callback; }
    write(bytes, callback) { this.writes.push([...bytes]); if (autoAck) queueMicrotask(callback); else this.acks.push(callback); }
    reset() { this.resets++; }
    focus() { this.focused = true; }
    dispose() { this.disposed = true; }
  }
  class FitAddon { fit() { frames.push(this.terminal); } }
  const server = new Map(terminals.map(terminal => [terminal.id, { ...terminal }]));
  let nextId = 0;
  const normal = async (path, options = {}) => {
    const url = new URL(path, 'http://workbench.test');
    if (url.pathname === '/api/terminals' && options.body) {
      const terminal = meta(`new-${++nextId}`, options.body.threadId || null, aliases[options.body.cwd] || options.body.cwd); server.set(terminal.id, terminal); return { terminal: { ...terminal } };
    }
    if (url.pathname === '/api/terminals') {
      const scope = { threadId: url.searchParams.get('threadId') || null, cwd: aliases[url.searchParams.get('cwd')] || url.searchParams.get('cwd') };
      return { scope, terminals: [...server.values()].filter(terminal => terminal.cwd === scope.cwd && terminal.threadId === scope.threadId).map(terminal => ({ ...terminal })) };
    }
    const [, , , id, action] = url.pathname.split('/');
    const terminal = server.get(id);
    if (!terminal) throw Object.assign(new Error('not found'), { status: 404, code: 'TERMINAL_NOT_FOUND' });
    if (options.method === 'DELETE') { server.delete(id); return { closed: true }; }
    if (options.method === 'PATCH') { terminal.threadId = options.body.threadId; return { terminal: { ...terminal } }; }
    if (action === 'write') return {};
    if (action === 'resize') {
      if (Object.keys(options.body).some(key => key !== 'cols' && key !== 'rows')) throw new Error('invalid resize fields');
      Object.assign(terminal, options.body); return {};
    }
    return { terminal: { ...terminal }, chunks: [], oldestSeq: 1, lastSeq: terminal.lastSeq, truncated: false };
  };
  let respond = normal;
  const context = {
    console, Uint8Array, URLSearchParams, AbortController, atob, queueMicrotask,
    document, window, localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) }, sessionStorage: { getItem: key => selected.get(key), setItem: (key, value) => selected.set(key, value), removeItem: key => selected.delete(key) },
    ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} }, getComputedStyle: () => ({ getPropertyValue: () => '' }), requestAnimationFrame: callback => { frameCallbacks.push(callback); return frameCallbacks.length; },
    loadTerminal: async () => { imports.push('xterm'); return { Terminal }; }, loadFit: async () => { imports.push('fit'); return { FitAddon }; },
    $, api: (path, options) => { calls.push({ path, ...options }); return respond(path, options); }, context: () => current, showNotice: message => notices.push(message),
  };
  function $(id) { return id === 'terminal-panel' ? panel : id === 'toggle-terminal' ? toggle : undefined; }
  vm.createContext(context); vm.runInContext(source, context);
  const terminal = vm.runInContext('createTerminalPanel({ $,api,context,showNotice })', context);
  const flush = async () => { for (let i = 0; i < 5; i++) { await tick(); const pending = frameCallbacks.splice(0); for (const callback of pending) callback(); } };
  const event = (id, update = {}) => terminal.handleEvent({ method: 'workbench/terminal-updated', params: { ...(server.get(id) || meta(id)), ...update } });
  return { terminal, current, panel, toggle, composer, main, imports, instances, notices, calls, server, normal, flush, event, stored, selection,
    respond: callback => { respond = callback; }, tabs: () => panel.querySelector('.terminal-tabs').children, message: () => panel.querySelector('.terminal-state').children[0].textContent,
    requests: action => calls.filter(call => action === 'create' ? call.path === '/api/terminals' && call.body : call.path.includes(action)),
    windowEvent: (name, event) => { for (const listener of windowListeners.get(name) || []) listener(event); } };
}

test('restoration is lazy, does not create processes, and retains readable output when the service disappears', async () => {
  const h = harness({ opened: true, terminals: [meta('saved')] });
  assert.equal(h.imports.length, 0);
  h.terminal.syncContext(); await h.flush();
  assert.equal(h.tabs()[0].dataset.terminalId, 'saved');
  assert.deepEqual(h.imports.sort(), ['fit', 'xterm']);
  assert.equal(h.requests('create').length, 0);
  const screen = h.instances[0];
  h.server.clear(); await h.terminal.resync(); await h.flush();
  assert.equal(h.requests('create').length, 0);
  assert.equal(h.tabs().length, 1);
  assert.equal(screen.disposed, undefined);
  assert.equal(screen.options.disableStdin, true);
  h.current.supported = false; h.terminal.syncContext();
  assert.equal(h.toggle.disabled, true);
  assert.match(h.toggle.title, /不支持终端/);
  assert.equal(screen.mount.hidden, false);
  assert.match(h.message(), /不支持终端/);
});

test('accepted input stays ordered while hiding or switching scope, and an old view cannot write into a new one', async () => {
  const h = harness(); await h.terminal.open(); await h.flush();
  const first = h.instances[0], pending = deferred();
  h.respond((path, options) => path.endsWith('/write') && options.body.data === 'a' ? pending.promise : h.normal(path, options));
  first.data('a'); first.data('b'); h.terminal.toggle();
  assert.deepEqual(h.requests('/write').map(call => call.body.data), ['a']);
  h.current.threadId = 'other'; h.current.cwd = '/different'; h.terminal.syncContext();
  pending.resolve({}); await h.flush();
  assert.deepEqual(h.requests('/write').map(call => call.body.data), ['a', 'b']);
  assert.ok(h.requests('/write').every(call => call.path.includes('/new-1/')));
  await h.terminal.open(); await h.flush();
  assert.equal(h.tabs()[0].dataset.terminalId, 'new-2');
  first.data('wrong scope'); await h.flush();
  assert.equal(h.requests('/write').length, 2);
  h.current.threadId = null; h.current.cwd = '/project'; h.terminal.syncContext(); await h.flush();
  assert.equal(h.tabs()[0].dataset.terminalId, 'new-1');
  assert.equal(h.instances[0], first);
  assert.equal(h.requests('create').length, 2);
});

test('output drains serially, deduplicates sequence numbers and preserves split UTF-8 bytes', async () => {
  const h = harness({ terminals: [meta('stream')], autoAck: false }), firstRead = deferred();
  let reads = 0;
  h.respond((path, options) => {
    if (!path.startsWith('/api/terminals/stream?')) return h.normal(path, options);
    reads++;
    if (reads === 1) return firstRead.promise;
    return Promise.resolve({ terminal: meta('stream'), chunks: [chunk(1, [0xe4]), chunk(2, [0xb8, 0xad])], oldestSeq: 1, lastSeq: 2, truncated: false });
  });
  await h.terminal.open(); await h.flush();
  h.event('stream', { lastSeq: 2 });
  firstRead.resolve({ terminal: meta('stream'), chunks: [chunk(1, [0xe4])], oldestSeq: 1, lastSeq: 1, truncated: false });
  await h.flush();
  const screen = h.instances[0];
  assert.equal(reads, 1);
  assert.deepEqual(screen.writes, [[0xe4]]);
  screen.acks.shift()(); await h.flush();
  assert.equal(reads, 2);
  assert.deepEqual(screen.writes, [[0xe4], [0xb8, 0xad]]);
  screen.acks.shift()(); await h.flush();
  assert.match(h.calls.find(call => call.path.includes('?after=1')).path, /after=1/);
  assert.equal(new TextDecoder().decode(Uint8Array.from(screen.writes.flat())), '中');
  h.respond((path, options) => path.startsWith('/api/terminals/stream?') ? Promise.resolve({ terminal: meta('stream'), chunks: [chunk(7, [65])], oldestSeq: 7, lastSeq: 7, truncated: true }) : h.normal(path, options));
  h.event('stream', { lastSeq: 7 }); await h.flush();
  assert.equal(screen.resets, 1);
  assert.deepEqual(screen.writes.at(-1), [65]);
  screen.acks.shift()(); await h.flush();
  assert.match(h.message(), /较早的输出已截断/);
});

test('failed input drops its unsent queue and never replays it on later output or reconnection', async () => {
  const h = harness(); await h.terminal.open(); await h.flush();
  const screen = h.instances[0], pending = deferred();
  h.respond((path, options) => path.endsWith('/write') && options.body.data === 'a' ? pending.promise : h.normal(path, options));
  screen.data('a'); screen.data('must not replay');
  pending.reject(new Error('connection lost')); await h.flush();
  assert.match(h.message(), /重新输入/);
  h.event('new-1'); await h.flush();
  assert.match(h.message(), /重新输入/);
  h.current.connected = false; h.terminal.syncContext(); h.current.connected = true; h.terminal.syncContext(); await h.flush();
  assert.deepEqual(h.requests('/write').map(call => call.body.data), ['a']);
  screen.data('fresh'); await h.flush();
  assert.deepEqual(h.requests('/write').map(call => call.body.data), ['a', 'fresh']);
  const oldWrite = deferred();
  h.respond((path, options) => path.endsWith('/write') && options.body.data === 'before reconnect' ? oldWrite.promise : h.normal(path, options));
  screen.data('before reconnect'); screen.data('old queued input');
  h.current.connected = false; h.terminal.syncContext(); h.current.connected = true; h.terminal.syncContext(); await h.flush();
  screen.data('after reconnect'); oldWrite.reject(new Error('old request failed')); await h.flush();
  assert.deepEqual(h.requests('/write').map(call => call.body.data), ['a', 'fresh', 'before reconnect', 'after reconnect']);
  h.server.get('new-1').status = 'exited'; h.event('new-1', { status: 'exited' }); await h.flush();
  screen.data('after exit'); await h.flush();
  assert.equal(h.requests('/write').length, 4);
});

test('draft carry moves only its initial snapshot without recreating its screen or process', async () => {
  const h = harness({ terminals: [meta('draft')] }); await h.terminal.open(); await h.flush();
  const screen = h.instances[0], binding = deferred();
  h.respond((path, options) => options?.method === 'PATCH' ? binding.promise : h.normal(path, options));
  const carrying = h.terminal.carry('project:/project', 'thread');
  await h.terminal.newTerminal(); await h.flush();
  h.server.get('draft').threadId = 'thread'; binding.resolve({ terminal: { ...h.server.get('draft') } }); await carrying;
  h.current.threadId = 'thread'; h.terminal.syncContext(); await h.flush();
  assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['draft']);
  assert.equal(h.instances[0], screen);
  assert.equal(h.requests('create').length, 1);
  h.current.threadId = null; h.terminal.syncContext(); await h.flush();
  assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['new-1']);
  h.respond((path, options) => options?.method === 'PATCH' ? Promise.reject(new Error('cannot bind')) : h.normal(path, options));
  await h.terminal.carry('project:/project', 'another-thread'); await h.flush();
  assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['new-1']);
  assert.match(h.notices[0], /项目草稿/);
});

test('closing explicitly kills only the chosen terminal; hiding and late scope responses leave other processes intact', async () => {
  const h = harness({ terminals: [meta('one'), meta('two')] }); await h.terminal.open(); await h.flush();
  h.tabs()[0].children.at(-1).emit('click'); await h.flush();
  assert.equal(h.server.has('one'), false); assert.equal(h.server.has('two'), true);
  assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['two']);
  const pending = deferred();
  h.respond((path, options) => path.startsWith('/api/terminals?') && new URL(path, 'http://test').searchParams.get('cwd') === '/project' ? pending.promise : h.normal(path, options));
  const refreshing = h.terminal.resync();
  h.current.cwd = '/other'; h.current.threadId = 'other'; h.terminal.syncContext(); await h.flush();
  pending.resolve({ scope: { threadId: null, cwd: '/project' }, terminals: [{ ...meta('two') }] }); await refreshing; await h.flush();
  assert.equal(h.tabs().length, 0);
  h.toggle.emit('click'); await h.flush();
  assert.equal(h.server.has('two'), true);
  assert.equal(h.calls.filter(call => call.method === 'DELETE').length, 1);
});

test('terminal keys preserve shell controls and page commands, and canceled or narrow resizing keeps composer space', async () => {
  const h = harness(); await h.terminal.open(); await h.flush();
  const screen = h.instances[0];
  screen.resize({ cols: 100, rows: 25, colsChanged: true, rowsChanged: true }); await h.flush();
  const resized = h.requests('/resize')[0];
  assert.deepEqual(Object.keys(resized.body).sort(), ['cols', 'rows']);
  assert.equal(h.server.get('new-1').cols, 100);
  for (const key of ['c', 'l', 'b', 'n', 'p']) {
    let stopped = false;
    assert.equal(screen.keyboard({ key, ctrlKey: true, stopPropagation: () => { stopped = true; } }), true);
    assert.equal(stopped, true);
  }
  for (const properties of [{ key: 'k', ctrlKey: true }, { key: 'P', metaKey: true, shiftKey: true }, { key: '`', ctrlKey: true, code: 'Backquote' }, { key: 'w', ctrlKey: true }, { key: 't', ctrlKey: true }]) {
    assert.equal(screen.keyboard({ ...properties, stopPropagation() { assert.fail('page or browser shortcut was consumed'); } }), false);
  }
  const separator = h.panel.querySelector('.terminal-resize'), original = h.panel.style.values.get('--terminal-height');
  separator.emit('pointerdown', { pointerId: 1, clientY: 400 }); separator.emit('pointermove', { pointerId: 1, clientY: 300 });
  assert.notEqual(h.panel.style.values.get('--terminal-height'), original);
  separator.emit('pointercancel'); assert.equal(h.panel.style.values.get('--terminal-height'), original);
  h.main.clientHeight = 360; h.composer.clientHeight = 230; h.windowEvent('resize', {}); await h.flush();
  assert.ok(Number.parseInt(h.panel.style.values.get('--terminal-height')) + h.composer.clientHeight + 60 <= 360);
  assert.equal(h.panel.parentElement, h.main);
});

test('draft and historical thread aliases restore the canonical session and keep other threads isolated', async () => {
  for (const threadId of [null, 'history']) {
    const h = harness({ opened: true, terminals: [meta('saved', threadId)], aliases: { '/project-alias': '/project' }, initial: { threadId, cwd: '/project-alias' } });
    h.terminal.syncContext(); await h.flush();
    assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['saved']);
    assert.equal(h.requests('create').length, 0);
    const screen = h.instances[0];
    h.current.cwd = '/project'; h.terminal.syncContext(); await h.flush();
    assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['saved']);
    assert.equal(h.instances.length, 1);
    h.current.cwd = '/project-alias'; h.terminal.syncContext();
    assert.equal(await h.terminal.newTerminal(), true); await h.flush();
    assert.equal(h.requests('create')[0].body.cwd, '/project');
    assert.equal(h.requests('create')[0].body.threadId || null, threadId);
    assert.equal(h.server.size, 2);
    assert.equal(h.instances[0], screen);
    h.current.threadId = 'another-thread'; h.terminal.syncContext(); await h.flush();
    assert.equal(h.tabs().length, 0);
    assert.equal(h.requests('create').length, 1);
    h.current.threadId = threadId; h.terminal.syncContext(); await h.flush();
    assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['saved', 'new-1']);
  }
});

test('new terminals normalize an empty alias scope before spawning and draft carry reuses the same canonical process', async () => {
  for (const threadId of [null, 'history']) {
    const h = harness({ aliases: { '/project-alias': '/project' }, initial: { threadId, cwd: '/project-alias' } });
    assert.equal(await h.terminal.newTerminal(), true); await h.flush();
    const create = h.requests('create')[0], createIndex = h.calls.indexOf(create);
    assert.equal(h.calls.slice(0, createIndex).some(call => call.path.startsWith('/api/terminals?')), true);
    assert.equal(create.body.cwd, '/project');
    assert.equal(h.server.size, 1);
    assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['new-1']);
    assert.doesNotMatch(h.message(), /目录不匹配/);
    if (threadId === null) {
      const screen = h.instances[0];
      await h.terminal.carry('project:/project-alias', 'created-thread');
      h.current.threadId = 'created-thread'; h.terminal.syncContext(); await h.flush();
      assert.deepEqual(h.tabs().map(tab => tab.dataset.terminalId), ['new-1']);
      assert.equal(h.instances[0], screen);
      assert.equal(h.server.get('new-1').threadId, 'created-thread');
      assert.equal(h.requests('create').length, 1);
      h.current.threadId = null; h.terminal.syncContext(); await h.flush();
      assert.equal(h.tabs().length, 0);
    }
  }
});

test('reloading an alias scope restores the second selected terminal without spawning another process', async () => {
  const options = { opened: true, terminals: [meta('first', 'history'), meta('second', 'history')], aliases: { '/project-alias': '/project' }, initial: { threadId: 'history', cwd: '/project-alias' } };
  const before = harness(options); before.terminal.syncContext(); await before.flush();
  before.tabs()[1].emit('click'); await before.flush();
  assert.equal(before.tabs()[1].attributes.get('aria-selected'), 'true');
  const after = harness({ ...options, selection: before.selection });
  after.terminal.syncContext(); await after.flush();
  assert.equal(after.tabs()[0].attributes.get('aria-selected'), 'false');
  assert.equal(after.tabs()[1].attributes.get('aria-selected'), 'true');
  assert.equal(before.requests('create').length + after.requests('create').length, 0);
  after.current.cwd = '/project'; after.terminal.syncContext(); await after.flush();
  assert.equal(after.tabs()[1].attributes.get('aria-selected'), 'true');
});
