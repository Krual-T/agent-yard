import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = (await readFile(new URL('../public/permission-picker.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const choices = [
  { id: 'ask', label: '请求审批', sandboxMode: 'workspace-write', allowed: true },
  { id: 'guardian', label: '自动审查', allowed: false, disabledReason: 'Disabled' },
  { id: 'full-access', label: '完全访问', allowed: true, fullAccess: true },
];
function harness() {
  const elements = new Map(), writes = [], reads = [];
  const doc = { activeElement: null, addEventListener() {} };
  class Element {
    constructor() { this.children = []; this.dataset = {}; this.style = {}; this.attrs = new Map(); this.listeners = new Map(); this.offsetWidth = 320; this.offsetHeight = 300; this.classList = { toggle() {} }; }
    set textContent(value) { this.text = value; this.children = []; } get textContent() { return this.text; }
    append(...children) { this.children.push(...children); } replaceChildren(...children) { this.children = children; }
    contains(element) { return this === element || this.children.some(child => child.contains(element)); }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    addEventListener(name, run) { this.listeners.set(name, run); }
    fire(name, event = {}) { return this.listeners.get(name)?.({ preventDefault() {}, stopPropagation() {}, ...event }); }
    focus() { doc.activeElement = this; } getBoundingClientRect() { return { top: 600, left: 100 }; }
    showModal() { this.open = true; } close() { this.open = false; this.fire('close'); }
    querySelector(selector) { return this.children.find(child => !child.disabled && (!selector.includes('aria-checked') || child.attrs.get('aria-checked') === 'true')); }
    querySelectorAll() { return this.children.filter(child => !child.disabled); }
  }
  doc.createElement = () => new Element();
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  const sandbox = vm.createContext({ document: doc, window: { innerWidth: 1200, innerHeight: 720, addEventListener() {} } });
  vm.runInContext(source, sandbox);
  const current = { key: 'A', model: 'model', settings: { sandboxMode: 'danger-full-access', approvalPolicy: 'never' }, enabled: true, connected: true };
  const h = { $, current, writes, reads, reader: async () => ({ choices }), writer: async () => ({}) };
  const picker = h.picker = sandbox.createPermissionPicker({ $, context: () => current,
    load: async (value, options) => { reads.push({ ...options }); return h.reader(value, options); },
    save: async value => { writes.push(value); return h.writer(value); }, onChange: () => picker.refresh() });
  h.open = async () => { $('session-permissions').fire('click'); await tick(); };
  h.pick = async id => { $('permission-list').children.find(button => button.dataset.selection === id).fire('click'); await tick(); };
  return h;
}

test('full access cancellation and changing conversations do not write settings', async () => {
  const h = harness(); h.current.settings = { sandboxMode: 'workspace-write', approvalPolicy: 'on-request' };
  await h.open(); await h.pick('full-access'); assert.equal(h.$('permission-full-dialog').open, true);
  h.$('permission-full-cancel').fire('click'); await tick(); assert.equal(h.writes.length, 0);
  await h.pick('full-access'); h.current.key = 'B'; h.picker.refresh(); await tick();
  assert.equal(h.$('permission-full-dialog').open, false); assert.equal(h.writes.length, 0);
});

test('an unknown permission write stays blocked until a settings readback succeeds', async () => {
  const h = harness(); h.writer = async () => { throw Object.assign(new Error('Lost reply'), { uncertain: true }); };
  await h.open(); await h.pick('ask'); assert.equal(h.picker.pending('A'), true);
  await h.pick('ask'); assert.equal(h.writes.length, 1);
  h.reader = async () => { throw new Error('Read unavailable'); };
  h.$('permission-picker-reload').fire('click'); await tick(); assert.equal(h.picker.pending('A'), true);
  h.reader = async () => ({ choices }); h.$('permission-picker-reload').fire('click'); await tick();
  assert.equal(h.reads.at(-1).refresh, true); assert.equal(h.picker.pending('A'), false); assert.equal(h.writes.length, 1);
});

test('late reads from another conversation cannot populate its replacement menu', async () => {
  const h = harness(), slow = deferred(); h.reader = () => slow.promise;
  await h.open(); h.current.key = 'B'; h.picker.refresh(); h.reader = async () => ({ choices: choices.slice(0, 1) });
  await h.open(); slow.resolve({ choices }); await tick();
  assert.equal(h.$('permission-list').children.length, 1);
});

test('in-flight settings prevent duplicate choices and allow using another conversation', async () => {
  const h = harness(), slow = deferred(); h.writer = () => slow.promise;
  await h.open(); await h.pick('ask'); await h.pick('ask'); assert.equal(h.writes.length, 1); assert.equal(h.picker.pending('A'), true);
  h.current.key = 'B'; h.picker.refresh(); assert.equal(h.picker.pending('B'), false);
  slow.resolve({}); await tick(); assert.equal(h.picker.pending('A'), false);
});
