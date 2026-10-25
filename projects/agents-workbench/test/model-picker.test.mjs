import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = (await readFile(new URL('../public/model-picker.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const restrictedChoice = { id: 'ask', label: '请求审批', allowed: true, sandboxMode: 'workspace-write' };
function harness() {
  const elements = new Map(), calls = [], reads = [];
  const doc = { activeElement: null, addEventListener() {} };
  class Element {
    constructor() { this.children = []; this.dataset = {}; this.style = {}; this.attrs = new Map(); this.listeners = new Map(); this.offsetHeight = 280; }
    set textContent(value) { this.text = value; this.children = []; } get textContent() { return this.text; }
    append(...children) { this.children.push(...children); } replaceChildren(...children) { this.children = children; }
    contains(element) { return this === element || this.children.some(child => child.contains(element)); }
    closest() { return null; }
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
  const current = { key: 'A', threadId: 'A', model: 'model', effort: 'high', enabled: true, connected: true,
    settings: { sandboxMode: 'danger-full-access' }, models: [{ id: 'model', displayName: 'Model', supportedReasoningEfforts: [{ reasoningEffort: 'high' }, { reasoningEffort: 'ultra' }] }] };
  const h = { $, current, calls, reads, fallback: restrictedChoice, reader: async () => {} };
  h.writer = async value => {
    if (!value.confirmFullAccess && !value.permissionSelection && sandbox.requiresUltraConfirmation(current.settings, current.effort, value.effort)) {
      return { requiresConfirmation: 'ultraFullAccess', restrictedChoice: h.fallback };
    }
    current.model = value.model; current.effort = value.effort;
    if (value.permissionSelection) current.settings = { sandboxMode: 'workspace-write' };
    return {};
  };
  const picker = h.picker = sandbox.createModelPicker({ $, context: () => current,
    save: async value => { calls.push(value); return h.writer(value); },
    reload: async value => { reads.push(value); return h.reader(value); }, onChange: () => picker.refresh() });
  h.open = () => $('model-trigger').fire('click');
  h.ultra = async () => { $('model-effort').value = '1'; $('model-effort').fire('change'); await tick(); };
  return h;
}

test('Ultra offers restricted continuation and submits one combined choice after confirmation', async () => {
  const h = harness(); h.open(); await h.ultra();
  assert.equal(h.$('model-ultra-dialog').open, true); assert.equal(h.picker.pending('A'), true);
  assert.equal(h.$('model-ultra-restricted').disabled, false); assert.match(h.$('model-ultra-description').textContent, /请求审批/);
  assert.equal(h.calls.length, 1); assert.equal(h.current.effort, 'high');
  h.$('model-ultra-restricted').fire('click'); await tick();
  assert.equal(h.calls.length, 2); assert.equal(h.calls[1].permissionSelection, 'ask'); assert.equal(h.calls[1].confirmFullAccess, undefined);
  assert.equal(h.current.effort, 'ultra'); assert.equal(h.current.settings.sandboxMode, 'workspace-write'); assert.equal(h.picker.pending('A'), false);
});

test('Ultra full access is explicit, while cancel and native dialog dismissal preserve settings', async () => {
  for (const action of ['full', 'cancel', 'dismiss']) {
    const h = harness(); h.open(); await h.ultra();
    if (action === 'dismiss') h.$('model-ultra-dialog').close();
    else h.$(action === 'full' ? 'model-ultra-confirm' : 'model-ultra-cancel').fire('click');
    await tick();
    assert.equal(h.$('model-ultra-dialog').open, false); assert.equal(h.picker.pending('A'), false);
    assert.equal(h.calls.length, action === 'full' ? 2 : 1);
    assert.equal(h.current.effort, action === 'full' ? 'ultra' : 'high');
    if (action === 'full') { assert.equal(h.calls[1].confirmFullAccess, true); assert.equal(h.calls[1].permissionSelection, undefined); }
  }
});

test('Ultra with no safe fallback disables Continue and leaves cancellation and full access available', async () => {
  const h = harness(); h.fallback = null; h.open(); await h.ultra();
  assert.equal(h.$('model-ultra-restricted').disabled, true); assert.match(h.$('model-ultra-description').textContent, /没有可用/);
  h.$('model-ultra-restricted').fire('click'); await tick(); assert.equal(h.calls.length, 1);
  h.$('model-ultra-confirm').fire('click'); await tick(); assert.equal(h.current.effort, 'ultra');
});

test('leaving during Ultra preparation or confirmation does not mutate the new conversation', async () => {
  for (const phase of ['preparing', 'confirming']) {
    const h = harness(), slow = deferred(); if (phase === 'preparing') h.writer = () => slow.promise;
    h.open(); await h.ultra(); h.current.key = 'B'; h.current.threadId = 'B'; h.picker.refresh();
    slow.resolve({ requiresConfirmation: 'ultraFullAccess', restrictedChoice }); await tick();
    assert.equal(h.$('model-ultra-dialog').open || false, false); assert.equal(h.calls.length, 1);
    assert.equal(h.current.effort, 'high'); assert.equal(h.picker.pending('A'), false); assert.equal(h.picker.pending('B'), false);
  }
});

test('an uncertain combined save stays blocked through failed readback and never repeats the write', async () => {
  const h = harness(), writer = h.writer;
  h.writer = value => value.permissionSelection ? Promise.reject(Object.assign(new Error('Lost reply'), { uncertain: true })) : writer(value);
  h.open(); await h.ultra(); h.$('model-ultra-restricted').fire('click'); await tick();
  assert.equal(h.picker.pending('A'), true); assert.equal(h.$('model-picker-reload').hidden, false);
  await h.ultra(); assert.equal(h.calls.length, 2);
  h.reader = async () => { throw new Error('Read failed'); };
  h.$('model-picker-reload').fire('click'); await tick(); assert.equal(h.picker.pending('A'), true);
  h.reader = async () => {}; h.$('model-picker-reload').fire('click'); await tick();
  assert.equal(h.picker.pending('A'), false); assert.equal(h.reads.length, 2); assert.equal(h.calls.length, 2);
});

test('custom full-access profiles and already Ultra selections proceed without the builtin warning', async () => {
  const h = harness(); h.current.settings.permissionProfileId = 'team-full'; h.open(); await h.ultra();
  assert.equal(h.$('model-ultra-dialog').open || false, false); assert.equal(h.current.effort, 'ultra'); assert.equal(h.calls.length, 1);
});
