import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { groupThreads, mergeReadStateMetadata } from '../public/state.mjs';
import { parseFileReferenceMessage } from '../public/file-references.mjs';

const sources = await Promise.all(['navigation', 'session-actions'].map(async name =>
  (await readFile(new URL(`../public/${name}.mjs`, import.meta.url), 'utf8')).replace(/^import .*;\n/gm, '').replace('export function ', 'function ')));
const tick = () => new Promise(resolve => setImmediate(resolve));

class Element {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.value = ''; this.textContent = ''; this.dataset = {};
    this.attributes = new Map(); this.listeners = new Map(); this.hidden = false;
    this.style = { setProperty() {} };
    const classes = new Set();
    this.classList = { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value),
      toggle(value, enabled) { if (enabled ?? !classes.has(value)) classes.add(value); else classes.delete(value); } };
  }
  append(...children) { this.children.push(...children.flatMap(child => child.tag === 'fragment' ? child.children : [child])); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  querySelector(tag) { if (tag === 'kbd') return { textContent: 'Ctrl' }; return this.querySelectorAll(tag)[0]; }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tag === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  find(predicate) { return this.children.find(predicate) || this.children.map(child => child.find(predicate)).find(Boolean); }
}

function harness(saved = new Map()) {
  const elements = new Map(), events = new Map(), calls = [], notices = [], turns = [], resumed = [];
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  const current = { threadId: 'thread', selectedId: 'thread', cwd: '/fixture', defaultCwd: '/fixture', turnId: 'running', connected: true,
    projects: [], threads: [], threadLists: new Map(), status: { connected: true }, sendHint: 'Enter 发送' };
  let actions, navigation, respond = path => path === '/api/collaboration-modes'
    ? { modes: [{ mode: 'default' }, { mode: 'plan' }] } : { data: [], nextCursor: null };
  current.updateControls = () => actions?.syncContext();
  const context = { groupThreads, mergeReadStateMetadata, parseFileReferenceMessage, URLSearchParams, AbortController,
    isMobileLayout: () => false, usesTouchInput: () => false, navigator: { platform: 'Linux' },
    localStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    window: { addEventListener: (name, callback) => events.set(name, callback) },
    document: { documentElement: new Element(), body: new Element(), addEventListener() {}, createElement: tag => new Element(tag),
      createDocumentFragment: () => new Element('fragment'), querySelectorAll: () => [],
      querySelector: selector => selector.startsWith('meta') ? {} : null },
  };
  vm.createContext(context); vm.runInContext(sources.join('\n'), context);
  const api = async (path, options) => { calls.push({ path, options }); return respond(path, options); };
  const showNotice = message => notices.push(message);
  navigation = context.createNavigation({ $, api, context: () => current, showNotice });
  actions = context.createSessionActions({ $, api, showNotice, context: () => ({ ...current, followUpQueueMode: navigation.followUpQueueMode() }),
    onResumeQueue: async item => { resumed.push(item); },
    setFollowUpQueueMode: value => navigation.setFollowUpQueueMode(value), applyTurn: (id, result) => turns.push({ id, result }) });
  actions.syncContext();
  return { $, saved, current, calls, notices, actions, navigation, turns, resumed,
    respond: value => { respond = value; }, storageEvent: () => events.get('storage')({ key: 'agents:preferences' }),
    choose(value) { $('submission-kind').value = value; $('submission-kind').listeners.get('change')(); },
  };
}

test('follow-up defaults to queue and a steer choice survives scope changes, idle state and refresh', async () => {
  const h = harness(); await tick();
  assert.equal(h.$('submission-kind').value, 'queue');
  assert.equal(h.actions.submission().queued, true);
  h.choose('steer');
  assert.equal(h.actions.submission().queued, false);
  assert.match(h.$('composer-hint').textContent, /立即补充/);
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext();
  assert.equal(h.$('submission-kind').value, 'steer');
  h.current.turnId = undefined; h.actions.syncContext();
  assert.equal(h.$('submission-kind').hidden, true);
  h.current.turnId = 'next-turn'; h.actions.syncContext();
  assert.equal(h.$('submission-kind').value, 'steer');
  const reloaded = harness(h.saved);
  assert.equal(reloaded.$('submission-kind').value, 'steer');
});

test('legacy interrupt migrates to steer, preserves other preferences and syncs to another page', () => {
  const saved = new Map([['agents:preferences', JSON.stringify({ followUpQueueMode: 'interrupt', theme: 'dark' })]]);
  const first = harness(saved), second = harness(saved);
  assert.equal(first.$('submission-kind').value, 'steer');
  assert.deepEqual(JSON.parse(saved.get('agents:preferences')), { followUpQueueMode: 'steer', theme: 'dark' });
  first.choose('queue'); second.storageEvent();
  assert.equal(second.$('submission-kind').value, 'queue');
  assert.equal(second.actions.submission().queued, true);
  first.choose('steer'); second.storageEvent();
  assert.equal(second.$('submission-kind').value, 'steer');
  assert.equal(second.actions.submission().queued, false);
});

test('queue editing controls follow live capabilities and pending state while preserving steer preference', async () => {
  const h = harness(); await tick();
  h.choose('steer');
  h.respond(() => ({ data: [{ id: 'queued', input: [{ type: 'text', text: 'queued' }], editable: true }], nextCursor: null }));
  await h.actions.refreshQueue();
  const edit = h.$('queue-list').find(element => element.attributes.get('aria-label') === '编辑待发送消息');
  assert.equal(edit.disabled, true);
  h.current.queueEditingSupported = true; h.actions.syncContext(); assert.equal(edit.disabled, false);
  h.current.submissionPending = true; h.actions.syncContext(); assert.equal(edit.disabled, true);
  h.current.submissionPending = false; h.current.canEditQueue = false; h.actions.syncContext(); assert.equal(edit.disabled, true);
  h.current.canEditQueue = true; h.current.editingQueue = true; h.actions.syncContext();
  assert.equal(edit.disabled, false);
  assert.equal(h.$('submission-kind').disabled, true); assert.equal(h.$('submission-kind').value, 'queue');
  assert.equal(h.navigation.followUpQueueMode(), 'steer');
  h.current.editingQueue = false; h.actions.syncContext(); assert.equal(h.$('submission-kind').value, 'steer');
});

test('a compact deferred queue action keeps the native row and shows feedback without projecting a turn', async () => {
  const h = harness(), item = { id: 'queued', clientUserMessageId: 'client', input: [{ type: 'text', text: 'keep queued' }] };
  await tick();
  h.respond(path => path.endsWith('/steer') ? { deferred: true, reason: 'compact' } : { data: [item], nextCursor: null });
  await h.actions.refreshQueue();
  const sendNow = h.$('queue-list').find(element => element.attributes.get('aria-label') === '立即补充这条消息');
  assert.ok(sendNow);
  await sendNow.listeners.get('click')();
  assert.equal(h.notices.at(-1), '正在压缩上下文，这条消息仍在队列中。');
  assert.deepEqual(h.turns, []);
  assert.equal(h.$('queue-list').children[0].dataset.queueId, 'queued');
  assert.equal(h.calls.filter(call => call.options?.body).length, 1);
});

test('a stopped native queue shows Resume, retains the first input and obeys pending and service gates', async () => {
  const h = harness(), first = { id: 'first', clientUserMessageId: 'client', input: [{ type: 'text', text: 'first' }] };
  await tick(); h.current.turnId = undefined; h.current.latestTurnStatus = 'interrupted'; h.current.resumeSupported = true;
  h.respond(() => ({ data: [first, { ...first, id: 'second' }], nextCursor: null }));
  await h.actions.refreshQueue();
  assert.equal(h.$('queue-paused').hidden, false);
  assert.equal(h.$('queue-heading').hidden, true);
  assert.equal(h.$('resume-queue').disabled, false);
  h.current.submissionPending = true; h.actions.syncContext();
  assert.equal(h.$('resume-queue').disabled, true);
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed.length, 0);
  h.current.submissionPending = false; h.current.resumeSupported = false; h.actions.syncContext();
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed.length, 0);
  h.current.resumeSupported = true; h.actions.syncContext();
  await h.$('resume-queue').listeners.get('click')(); assert.equal(h.resumed[0], first);
  h.current.turnId = 'continued'; h.actions.syncContext();
  assert.equal(h.$('queue-paused').hidden, true);
  h.current.turnId = undefined; h.current.latestTurnStatus = 'completed'; h.actions.syncContext();
  assert.equal(h.$('queue-paused').hidden, true);
  h.current.threadId = h.current.selectedId = 'other'; h.actions.syncContext(); await tick();
  assert.equal(h.$('queue-paused').hidden, true, 'a different conversation does not inherit the stopped header');
});
