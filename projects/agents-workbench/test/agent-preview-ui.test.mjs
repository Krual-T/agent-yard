import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as state from '../public/state.mjs';
import { agentActionIds } from '../public/agent-activity.mjs';

const source = (await readFile(new URL('../public/agent-preview.mjs', import.meta.url), 'utf8'))
  .replace(/^import .*;\n/gm, '').replace('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function harness({ mobile = false } = {}) {
  const elements = new Map(), calls = [], renders = [], timers = new Map();
  const document = { hidden: false, addEventListener() {} };
  class Element {
    constructor() { this.children = []; this.attributes = new Map(); this.listeners = new Map(); this.hidden = false; this.scrollTop = 0; this.scrollHeight = 2000; this.clientHeight = 400; }
    setAttribute(key, value) { this.attributes.set(key, value); }
    removeAttribute(key) { this.attributes.delete(key); }
    append(...children) { for (const child of children) { child.remove(); child.parentElement = this; this.children.push(child); } }
    replaceChildren(...children) { for (const child of this.children) child.parentElement = null; this.children = []; this.append(...children); }
    remove() {
      if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
      this.parentElement = null;
      for (const element of [this, ...this.querySelectorAll('*')]) { element.scrollTop = 0; element.scrollLeft = 0; }
    }
    get isConnected() { return this === root || Boolean(this.parentElement?.isConnected); }
    addEventListener(key, handler) { this.listeners.set(key, handler); }
    fire(key, event = {}) { this.listeners.get(key)?.({ preventDefault() {}, stopPropagation() {}, ...event }); }
    querySelectorAll(selector) { return selector === '*' ? this.children.flatMap(child => [child, ...child.querySelectorAll('*')]) : []; }
    getBoundingClientRect() { return { top: 100, bottom: 500 }; }
    focus() { document.activeElement = this; }
  }
  const root = new Element();
  const $ = id => { if (!elements.has(id)) { const element = new Element(); element.id = id; elements.set(id, element); root.append(element); } return elements.get(id); };
  $('agent-preview').hidden = true;
  $('agent-preview').append($('agent-preview-scroll'));
  $('agent-preview-scroll').append($('agent-preview-content'));
  const h = { $, calls, renders, timers, document, disposed: [], closed: [], names: [], states: new Map(), actions: new Map(),
    respond: async path => snapshot(new URL(path, 'http://test').pathname.split('/').at(-1)),
  };
  let timerId = 0;
  const sandbox = { ...state, agentActionIds, document, URLSearchParams, AbortController,
    matchMedia: () => ({ matches: mobile, addEventListener() {} }), requestAnimationFrame: callback => callback(),
    setTimeout: callback => { timers.set(++timerId, callback); return timerId; }, clearTimeout: id => timers.delete(id),
  };
  document.createElement = () => new Element();
  vm.createContext(sandbox); vm.runInContext(`${source}\nglobalThis.createAgentPreview = createAgentPreview;`, sandbox);
  h.preview = sandbox.createAgentPreview({ $, api: (path, options) => { calls.push({ path, options }); return h.respond(path, options); },
    openTab: () => {}, closeTab: id => { h.closed.push(id); h.preview.dispose({ parentId: 'parent', id }); }, closePane: () => h.preview.hide(),
    onTabName: (id, name) => h.names.push([id, name]),
    renderTranscript(owner, views, actions) {
      renders.push(owner.id); h.states.set(owner.id, owner); h.actions.set(owner.id, actions);
      for (const id of owner.order) if (!views.has(id)) {
        const element = new Element(); actions.container.append(element);
        views.set(id, { element, itemLatest: true, dispose: () => h.disposed.push(id) });
      }
      return views;
    },
  });
  h.show = (id, options = {}) => h.preview.show({ parentId: 'parent', agentId: id, name: id, sourceTurnId: 'origin', ...options });
  h.preview.context({ threadId: 'parent', supported: true });
  return h;
}
function snapshot(id, { nickname = id, status = 'completed', nextCursor = null } = {}) {
  return { thread: { id, agentNickname: nickname, status: { type: status === 'inProgress' ? 'active' : 'idle' } }, nextCursor,
    turns: [{ id: `${id}-turn`, status, items: [{ id: `${id}-answer`, type: 'agentMessage', text: id }] }] };
}

test('the welcome screen has no selected agent tab when agent previews become available', () => {
  const h = harness();
  h.preview.context({ threadId: undefined, supported: false });
  assert.doesNotThrow(() => h.preview.context({ threadId: undefined, supported: true }));
  assert.equal(h.preview.isOpen, false);
  assert.equal(h.calls.length, 0);
});

test('agent tab switches keep the same transcript nodes, expanded views and reading position; closing disposes them', async () => {
  const h = harness(); h.show('a'); await tick();
  const container = h.$('agent-preview-content').children[0], element = container.children[0];
  element.expanded = true; element.scrollLeft = 120; element.scrollTop = 90;
  h.$('agent-preview-scroll').scrollTop = 345;
  h.show('b'); await tick();
  assert.equal(container.isConnected, false);
  h.show('a'); await tick();
  assert.equal(h.$('agent-preview-content').children[0], container);
  assert.equal(container.children[0], element);
  assert.equal(element.expanded, true); assert.equal(element.scrollLeft, 120); assert.equal(element.scrollTop, 90);
  assert.equal(h.$('agent-preview-scroll').scrollTop, 345);
  h.preview.dispose({ parentId: 'parent', id: 'a' });
  assert.equal(h.preview.isOpen, false); assert.deepEqual(h.disposed, ['a-turn']);
  h.show('a'); await tick(); assert.notEqual(h.$('agent-preview-content').children[0], container);
});

test('late reads and output actions keep their original agent route across A to B to A switches', async () => {
  const h = harness(), slow = deferred();
  h.respond = () => slow.promise;
  h.show('a'); const first = h.calls.at(-1);
  h.respond = async path => snapshot(new URL(path, 'http://test').pathname.split('/').at(-1));
  h.show('b'); await tick();
  const actionsB = h.actions.get('b');
  h.show('a'); await tick();
  slow.resolve(snapshot('a', { nickname: 'STALE NAME' })); await tick();
  assert.equal(first.options.signal.aborted, true);
  assert.equal(h.$('agent-preview-title').textContent, 'a');
  await actionsB.fullOutput('b-turn', 'b-answer');
  assert.match(h.calls.at(-1).path, /\/agents\/b\?/);
  const before = h.renders.length; actionsB.render(); assert.equal(h.renders.length, before);
});

test('restored invalid agents close their tab, while transient failures retain a retry', async () => {
  const h = harness();
  h.respond = async () => { throw Object.assign(new Error('missing'), { status: 404 }); };
  h.show('gone', { restored: true }); await tick();
  assert.deepEqual(h.closed, ['gone']); assert.equal(h.preview.isOpen, false);
  h.respond = async () => { throw Object.assign(new Error('offline'), { status: 503 }); };
  h.show('retry', { restored: true }); await tick();
  assert.equal(h.$('agent-preview-retry').hidden, false);
  h.respond = async () => snapshot('retry'); h.$('agent-preview-retry').fire('click'); await tick();
  assert.equal(h.$('agent-preview-retry').hidden, true); assert.equal(h.preview.isOpen, true);
  assert.deepEqual(h.closed, ['gone']);
});

test('a restored selection waits for its parent context, aborts when hidden and releases mobile inert state', async () => {
  const h = harness({ mobile: true });
  h.preview.context({ threadId: 'other', supported: true }); h.show('a');
  assert.equal(h.calls.length, 0);
  h.preview.context({ threadId: 'parent', supported: true }); await tick();
  assert.equal(h.preview.isOpen, true); assert.equal(h.$('conversation-main').inert, true);
  assert.equal(h.$('files-pane').attributes.get('aria-modal'), 'true');
  const slow = deferred(); h.respond = () => slow.promise; h.preview.refresh();
  const call = h.calls.at(-1); h.preview.hide();
  assert.equal(call.options.signal.aborted, true); assert.equal(h.$('conversation-main').inert, undefined);
  assert.equal(h.$('files-pane').attributes.has('aria-modal'), false); assert.equal(h.timers.size, 0);
  slow.resolve(snapshot('a')); await tick(); assert.equal(h.preview.isOpen, false);
  h.preview.context({ threadId: 'parent', supported: true }); assert.equal(h.preview.isOpen, false);
});

test('events update cached hidden agents without repainting the selected agent or another parent', async () => {
  const h = harness(); h.show('a'); await tick(); h.show('b'); await tick();
  const before = h.renders.length;
  h.preview.handleEvent({ method: 'thread/status/changed', params: { threadId: 'a', status: { type: 'active' } } });
  assert.equal(h.states.get('a').thread.status.type, 'active'); assert.equal(h.renders.length, before);
  h.preview.context({ threadId: 'other', supported: true });
  h.preview.handleEvent({ method: 'thread/status/changed', params: { threadId: 'a', status: { type: 'systemError' } } });
  assert.equal(h.states.get('a').thread.status.type, 'active');
});
