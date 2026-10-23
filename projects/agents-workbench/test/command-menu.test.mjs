import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../public/command-menu.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

// Supply only the DOM and event primitives used by the real command menu.
// HTTP responses, debounce timers and native dialog close events are controlled
// independently so tests can complete them in the order a browser may observe.
class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parentElement = null; this.dataset = {};
    this.attributes = new Map(); this.listeners = new Map(); this.className = '';
    this.hidden = false; this.disabled = false; this.value = ''; this.open = false;
  }
  set textContent(value) { this.replaceChildren(); this.text = String(value); }
  get textContent() { return this.text || this.children.map(child => child.textContent).join(''); }
  append(...children) {
    for (const child of children) {
      if (child.tag === 'fragment') { this.append(...child.children.slice()); continue; }
      child.remove(); child.parentElement = this; this.children.push(child);
    }
  }
  replaceChildren(...children) {
    for (const child of this.children) child.parentElement = null;
    this.children = []; this.text = ''; this.append(...children);
  }
  remove() {
    if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
    this.parentElement = null;
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  matches(selector) {
    if (selector.startsWith('.')) return this.className.split(' ').includes(selector.slice(1));
    const tag = selector.match(/^[a-z]+/)?.[0];
    if (tag && this.tag !== tag) return false;
    for (const [, name, value] of selector.matchAll(/\[([^=\]]+)(?:="([^"]+)")?\]/g)) {
      const actual = name === 'open' ? (this.open ? '' : null)
        : name.startsWith('data-') ? this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
          : this.getAttribute(name);
      if (actual === undefined || actual === null || value !== undefined && actual !== value) return false;
    }
    return true;
  }
  querySelectorAll(selector) {
    return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  addEventListener(name, handler) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(handler);
  }
  fire(name, options = {}) {
    const event = { target: this, preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.propagationStopped = true; }, ...options };
    event.done = Promise.all((this.listeners.get(name) || []).map(handler => handler(event)));
    return event;
  }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolledIntoView = true; }
}

function harness() {
  const elements = new Map(), timers = new Map(), closeEvents = [], requests = [], actions = [], notices = [];
  let nextTimer = 0;
  const body = new Element('body');
  const ids = ['command-dialog', 'command-query', 'command-results', 'command-error', 'command-retry',
    'command-state', 'command-modes', 'open-commands', 'close-commands'];
  for (const id of ids) {
    const element = new Element(id === 'command-dialog' ? 'dialog' : id === 'command-query' ? 'input' : 'div');
    element.id = id; elements.set(id, element);
  }
  const $ = id => elements.get(id);
  body.append($('open-commands'), $('command-dialog'));
  $('command-dialog').append(...ids.filter(id => !['command-dialog', 'open-commands'].includes(id)).map($));
  for (const mode of ['root', 'chats', 'files']) {
    const button = new Element('button'); button.dataset.commandMode = mode; $('command-modes').append(button);
  }
  $('command-dialog').showModal = () => { $('command-dialog').open = true; };
  $('command-dialog').close = () => {
    if (!$('command-dialog').open) return;
    $('command-dialog').open = false;
    closeEvents.push(() => $('command-dialog').fire('close'));
  };
  const current = { threadId: 'thread-a', cwd: '/workspace', threads: [] };
  const document = {
    body, createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'),
    querySelector: selector => body.querySelector(selector),
  };
  const h = { $, current, requests, actions, notices, document, recent: [],
    commands: [
      { id: 'new', title: '新建对话', description: '开始一个新对话', group: '对话', keywords: ['new chat'], run: () => actions.push(['command', 'new']) },
      { id: 'project', title: '打开项目', description: '选择工作目录', group: '项目', keywords: ['open project'], run: () => actions.push(['command', 'project']) },
    ],
    recentFiles: () => h.recent,
    openThread: async thread => { actions.push(['thread', thread.id]); },
    openFile: async path => { actions.push(['file', path]); },
  };
  const sandbox = {
    document, URLSearchParams, AbortController,
    setTimeout: callback => { timers.set(++nextTimer, callback); return nextTimer; },
    clearTimeout: timer => timers.delete(timer),
  };
  vm.createContext(sandbox);
  vm.runInContext(`${source}\nglobalThis.createCommandMenu = createCommandMenu; globalThis.matchingCommands = matchingCommands;`, sandbox);
  h.menu = sandbox.createCommandMenu({ $, context: () => current, commands: () => h.commands,
    recentFiles: () => h.recentFiles(), openThread: thread => h.openThread(thread), openFile: path => h.openFile(path),
    showNotice: message => notices.push(message),
    api: (path, options) => {
      const pending = deferred(); requests.push({ path, ...options, ...pending }); return pending.promise;
    },
  });
  h.matchingCommands = sandbox.matchingCommands;
  h.rows = () => $('command-results').querySelectorAll('.command-result');
  h.keys = () => h.rows().map(row => row.dataset.commandKey);
  h.row = key => h.rows().find(row => row.dataset.commandKey === key);
  h.selected = () => h.rows().find(row => row.getAttribute('aria-selected') === 'true')?.dataset.commandKey;
  h.key = (key, options) => $('command-query').fire('keydown', { key, ...options });
  h.input = value => { $('command-query').value = value; return $('command-query').fire('input'); };
  h.mode = mode => $('command-modes').querySelectorAll('[data-command-mode]').find(button => button.dataset.commandMode === mode).fire('click');
  h.flushTimers = async () => {
    const queued = [...timers.values()]; timers.clear();
    for (const callback of queued) callback();
    await tick();
  };
  h.type = async value => { h.input(value); await h.flushTimers(); };
  h.flushCloseEvents = async () => {
    for (const dispatch of closeEvents.splice(0)) await dispatch().done;
  };
  return h;
}

function response(mode, name) {
  return mode === 'files' ? { files: [{ path: `${name}.txt`, name: `${name}.txt` }] }
    : { threads: [{ id: name, name }, { id: `${name}-archived`, archived: true }] };
}
const resultKey = (mode, name) => mode === 'files' ? `file:${name}.txt` : `thread:${name}`;

test('command matching normalizes input, searches descriptions and keywords, and keeps tied order', () => {
  const h = harness();
  const commands = [
    { id: 'first', title: 'Alpha', keywords: ['Quick Open'] },
    { id: 'second', title: 'Alpha', description: 'select workspace' },
    { id: 'third', title: 'Unrelated' },
  ];
  const ids = query => Array.from(h.matchingCommands(commands, query), command => command.id);
  assert.deepEqual(ids(' ＡＬＰＨＡ '), ['first', 'second']);
  assert.deepEqual(ids('qop'), ['first']);
  assert.deepEqual(ids('workspace'), ['second']);
  assert.deepEqual(ids('  '), ['first', 'second', 'third']);
});

test('newer searches retain their results when older requests succeed or fail', async t => {
  for (const mode of ['chats', 'files']) for (const completion of ['success', 'failure']) {
    await t.test(`${mode}: late ${completion}`, async () => {
      const h = harness(); h.menu.open(mode);
      await h.type('older'); await h.type('newer');
      assert.equal(h.requests.length, 2);
      assert.equal(h.requests[0].signal.aborted, true);
      const url = new URL(h.requests[1].path, 'http://workbench.test');
      assert.equal(url.pathname, mode === 'files' ? '/api/workspace/search' : '/api/threads');
      assert.equal(url.searchParams.get(mode === 'files' ? 'query' : 'search'), 'newer');
      h.requests[1].resolve(response(mode, 'current')); await tick();
      if (completion === 'success') h.requests[0].resolve(response(mode, 'stale'));
      else h.requests[0].reject(new Error('stale failure'));
      await tick();
      assert.deepEqual(h.keys(), [resultKey(mode, 'current')]);
      assert.equal(h.$('command-error').hidden, true);
      assert.equal(h.$('command-state').textContent.includes('正在查找'), false);
    });
  }
});

test('closing or changing modes discards late successes and failures', async t => {
  for (const transition of ['close', 'mode']) for (const completion of ['success', 'failure']) {
    await t.test(`${transition}: late ${completion}`, async () => {
      const h = harness(); h.menu.open('chats'); await h.type('pending');
      if (transition === 'close') { h.$('close-commands').fire('click'); await h.flushCloseEvents(); }
      else {
        h.mode('files'); assert.equal(h.requests.length, 2);
        h.requests[1].resolve(response('files', 'current')); await tick();
      }
      assert.equal(h.requests[0].signal.aborted, true);
      if (completion === 'success') h.requests[0].resolve(response('chats', 'stale'));
      else h.requests[0].reject(new Error('stale failure'));
      await tick();
      if (transition === 'close') {
        assert.equal(h.$('command-dialog').open, false);
        h.menu.open('chats'); assert.deepEqual(h.keys(), []);
      } else assert.deepEqual(h.keys(), ['file:current.txt']);
      assert.equal(h.$('command-error').hidden, true);
    });
  }
});

test('thread and directory synchronization restarts a search in the current scope', async t => {
  for (const property of ['threadId', 'cwd']) for (const completion of ['success', 'failure']) {
    await t.test(`${property}: late ${completion}`, async () => {
      const h = harness(); h.menu.open('files'); await h.type('config');
      h.current[property] = property === 'threadId' ? 'thread-b' : '/other'; h.menu.syncContext();
      assert.equal(h.requests.length, 2); assert.equal(h.requests[0].signal.aborted, true);
      assert.equal(new URL(h.requests[1].path, 'http://test').searchParams.get('cwd'), h.current.cwd);
      h.requests[1].resolve(response('files', 'current')); await tick();
      if (completion === 'success') h.requests[0].resolve(response('files', 'stale'));
      else h.requests[0].reject(new Error('stale failure'));
      await tick();
      assert.deepEqual(h.keys(), ['file:current.txt']);
      assert.equal(h.$('command-error').hidden, true);
      assert.equal(h.$('command-query').value, 'config');
    });
  }
});

test('an unsynchronized context change cannot surface a stale result or error', async t => {
  for (const property of ['threadId', 'cwd']) for (const completion of ['success', 'failure']) {
    await t.test(`${property}: late ${completion}`, async () => {
      const h = harness(); h.menu.open('files'); await h.type('config');
      h.current[property] = property === 'threadId' ? 'thread-b' : '/other';
      if (completion === 'success') h.requests[0].resolve(response('files', 'stale'));
      else h.requests[0].reject(new Error('failure from the previous scope'));
      await tick();
      assert.deepEqual(h.keys(), []);
      assert.equal(h.$('command-error').hidden, true);
      assert.equal(h.$('command-retry').hidden, true);
    });
  }
});

test('activating a rendered file checks both thread and directory before opening it', async t => {
  for (const property of ['threadId', 'cwd']) {
    await t.test(property, async () => {
      const h = harness(), original = h.current[property];
      h.recentFiles = () => [{ path: h.current[property] === original ? 'old.txt' : 'current.txt' }];
      h.menu.open('files'); assert.equal(h.selected(), 'file:old.txt');
      h.current[property] = property === 'threadId' ? 'thread-b' : '/other';
      h.key('Enter'); await tick();
      assert.deepEqual(h.actions, []); assert.equal(h.$('command-dialog').open, true);
      assert.deepEqual(h.keys(), ['file:current.txt']);
      h.key('Enter'); await tick();
      assert.deepEqual(h.actions, [['file', 'current.txt']]);
    });
  }
});

test('failed requests retry the current query and replace the error with results', async t => {
  for (const failure of ['network', 'string response', 'object response']) {
    await t.test(failure, async () => {
      const h = harness(); h.menu.open('files'); await h.type('config');
      if (failure === 'network') h.requests[0].reject(new Error('暂时不可用'));
      else h.requests[0].resolve({ error: failure === 'string response' ? '暂时不可用' : { message: '暂时不可用' } });
      await tick();
      assert.equal(h.$('command-error').textContent, '暂时不可用');
      assert.equal(h.$('command-error').hidden, false); assert.equal(h.$('command-retry').hidden, false);
      h.$('command-retry').fire('click');
      assert.equal(h.requests.length, 2); assert.equal(h.requests[1].path, h.requests[0].path);
      h.requests[1].resolve(response('files', 'config')); await tick();
      assert.deepEqual(h.keys(), ['file:config.txt']);
      assert.equal(h.$('command-error').hidden, true); assert.equal(h.$('command-retry').hidden, true);
      assert.equal(h.$('command-dialog').open, true); assert.equal(h.$('command-query').value, 'config');
    });
  }
});

test('IME composition waits to search and leaves Enter, Escape and native cancel to the input method', async () => {
  const h = harness(); h.menu.open();
  h.$('command-query').fire('compositionstart'); h.input('新建');
  h.key('Enter'); h.key('Escape'); const cancel = h.$('command-dialog').fire('cancel');
  await h.flushTimers();
  assert.equal(h.requests.length, 0); assert.deepEqual(h.actions, []);
  assert.equal(cancel.defaultPrevented, true); assert.equal(h.$('command-dialog').open, true);
  h.$('command-query').fire('compositionend'); await h.flushTimers();
  assert.equal(h.requests.length, 1);
  h.requests[0].resolve({ threads: [] }); await tick();
  assert.equal(h.selected(), 'command:new');
  h.key('Enter'); await tick();
  assert.deepEqual(h.actions, [['command', 'new']]);
});

test('composition key flags cannot execute or close an open menu', async t => {
  for (const flags of [{ isComposing: true }, { keyCode: 229 }]) {
    await t.test(JSON.stringify(flags), async () => {
      const h = harness(); h.menu.open();
      h.key('Enter', flags); h.key('Escape', flags); await tick();
      assert.deepEqual(h.actions, []); assert.equal(h.$('command-dialog').open, true);
    });
  }
});

test('keyboard navigation skips disabled commands and Tab moves between command groups', async () => {
  const h = harness();
  h.commands.unshift({ id: 'disabled', title: 'Unavailable', enabled: false, group: '对话', run: () => h.actions.push(['disabled']) });
  h.menu.open();
  assert.equal(h.row('command:disabled').disabled, true);
  assert.equal(h.row('command:disabled').getAttribute('aria-disabled'), 'true');
  assert.equal(h.selected(), 'command:new');
  h.row('command:disabled').fire('click'); await tick();
  assert.deepEqual(h.actions, []); assert.equal(h.$('command-dialog').open, true);
  h.key('ArrowUp'); assert.equal(h.selected(), 'command:project');
  h.key('Home'); assert.equal(h.selected(), 'command:new');
  h.key('Tab'); assert.equal(h.selected(), 'command:project');
  h.key('Tab', { shiftKey: true }); assert.equal(h.selected(), 'command:new');
  h.key('End'); assert.equal(h.selected(), 'command:project');
});

test('commands that become disabled after rendering cannot execute by click or Enter', async t => {
  for (const activation of ['click', 'Enter']) {
    await t.test(activation, async () => {
      const h = harness(); h.menu.open();
      const rendered = h.row('command:new'); assert.equal(rendered.disabled, false);
      h.commands = h.commands.map(command => command.id === 'new' ? { ...command, enabled: false } : command);
      if (activation === 'click') rendered.fire('click'); else h.key('Enter');
      await tick();
      assert.deepEqual(h.actions, []); assert.equal(h.$('command-dialog').open, true);
      assert.equal(h.row('command:new').disabled, true); assert.equal(h.selected(), 'command:project');
    });
  }
});

test('a delayed close event cannot clear or cancel a menu that has already reopened', async () => {
  const h = harness(); h.menu.open('files'); await h.type('older');
  h.$('close-commands').fire('click'); assert.equal(h.$('command-dialog').open, false);
  h.menu.open('files'); await h.type('newer');
  assert.equal(h.requests.length, 2); assert.equal(h.requests[0].signal.aborted, true);
  await h.flushCloseEvents();
  assert.equal(h.$('command-dialog').open, true);
  assert.equal(h.$('command-query').getAttribute('aria-expanded'), 'true');
  assert.equal(h.requests[1].signal.aborted, false);
  h.requests[1].resolve(response('files', 'current')); await tick();
  h.requests[0].resolve(response('files', 'stale')); await tick();
  assert.deepEqual(h.keys(), ['file:current.txt']);
  h.key('Enter'); await tick();
  assert.deepEqual(h.actions, [['file', 'current.txt']]);
});

test('opening is blocked by another active dialog and works after that dialog closes', () => {
  const h = harness(), other = new Element('dialog'); other.open = true; h.document.body.append(other);
  h.menu.open('files'); assert.equal(h.$('command-dialog').open, false);
  other.open = false; h.$('open-commands').fire('click');
  assert.equal(h.$('command-dialog').open, true);
  assert.equal(h.$('command-query').focused, true);
});
