import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/composer-tools.mjs', import.meta.url), 'utf8');
function harness() {
  const elements = new Map(), windowEvents = new Map(), clicks = [], changes = [];
  const document = { activeElement: null, createElement: () => new Element(), listeners: new Map(),
    addEventListener(event, listener) { this.listeners.set(event, listener); } };
  class Element {
    constructor() { this.children = []; this.attributes = new Map(); this.listeners = new Map(); this.dataset = {}; this.style = {};
      this.hidden = false; this.disabled = false; this.options = []; this.offsetWidth = 280; this.offsetHeight = 240; }
    setAttribute(key, value) { this.attributes.set(key, String(value)); }
    getAttribute(key) { return this.attributes.get(key) ?? null; }
    removeAttribute(key) { this.attributes.delete(key); }
    addEventListener(key, listener) { this.listeners.set(key, listener); }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    focus() { document.activeElement = this; }
    click() {
      if (this.disabled) return;
      const event = { target: this, stopPropagation() { this.stopped = true; } };
      this.listeners.get('click')?.(event);
      if (!event.stopped) document.listeners.get('click')?.(event);
    }
    dispatchEvent(event) { this.listeners.get(event.type)?.(event); }
    showPopover() { this.open = true; }
    hidePopover() { this.open = false; }
    getBoundingClientRect() { return { left: 24, top: 284, bottom: 328 }; }
  }
  const $ = id => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  for (const id of ['attach-images', 'attach-files', 'goal-mode', 'mode-retry']) $(id).addEventListener('click', () => clicks.push(id));
  $('goal-mode').setAttribute('aria-label', '进入目标模式'); $('goal-mode').setAttribute('aria-pressed', false);
  $('mode-retry').hidden = true;
  for (const [id, options] of [['collaboration-mode', ['inherit', 'default', 'plan']], ['submission-kind', ['queue', 'steer']]]) {
    $(id).options = options.map(value => ({ value, textContent: value, disabled: false })); $(id).value = options[0];
    $(id).addEventListener('change', () => changes.push([id, $(id).value]));
  }
  const current = { key: 'first', enabled: true };
  const context = { document, window: { innerWidth: 390, innerHeight: 380, visualViewport: new EventTarget(),
    addEventListener: (event, callback) => windowEvents.set(event, callback) }, Event };
  vm.createContext(context); vm.runInContext(source.replace('export function ', 'function '), context);
  const controller = context.createComposerTools({ $, context: () => current });
  const buttons = () => $('composer-tools-menu').children.filter(element => element.dataset.composerTool);
  const item = id => buttons().find(button => button.dataset.composerTool === id);
  const open = () => $('composer-tools-trigger').click();
  const key = key => {
    const event = { key, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    $('composer-tools-menu').listeners.get('keydown')(event); return event;
  };
  return { $, document, current, controller, clicks, changes, buttons, item, open, key, windowEvents };
}

test('compact attachment and goal choices invoke the existing actions and return focus', () => {
  const h = harness(); h.open();
  assert.equal(h.$('composer-tools-trigger').getAttribute('aria-expanded'), 'true');
  h.item('attach-files').click();
  assert.deepEqual(h.clicks, ['attach-files']); assert.equal(h.$('composer-tools-menu').hidden, true);
  assert.equal(h.document.activeElement, h.$('composer-tools-trigger'));
  h.$('goal-mode').setAttribute('aria-pressed', true); h.$('goal-mode').setAttribute('aria-label', '退出目标模式'); h.open();
  assert.equal(h.item('goal-mode').getAttribute('role'), 'menuitemcheckbox');
  assert.equal(h.item('goal-mode').getAttribute('aria-checked'), 'true'); h.item('goal-mode').click();
  assert.deepEqual(h.clicks, ['attach-files', 'goal-mode']);
});

test('mode and follow-up choices use the original change handlers and retain a single checked option', () => {
  const h = harness(); h.open(); h.item('submission-kind:steer').click();
  assert.deepEqual(h.changes, [['submission-kind', 'steer']]); h.open();
  assert.equal(h.item('submission-kind:steer').getAttribute('aria-checked'), 'true');
  assert.equal(h.item('submission-kind:queue').getAttribute('aria-checked'), 'false');
  h.item('collaboration-mode:plan').click(); assert.deepEqual(h.changes.at(-1), ['collaboration-mode', 'plan']);
  assert.equal(h.$('composer-active-mode').hidden, false);
});

test('opening the file picker does not dismiss it with the original menu click', () => {
  const h = harness(); let pickerOpen = false;
  h.$('attach-files').addEventListener('click', () => { pickerOpen = true; });
  h.document.addEventListener('click', event => { if (event.target !== h.$('attach-files')) pickerOpen = false; });
  h.open(); h.item('attach-files').click();
  assert.equal(pickerOpen, true);
});

test('an active plan remains visible outside the menu and exits through the original mode action', () => {
  const h = harness(); h.$('collaboration-mode').value = 'plan'; h.controller.sync();
  const badge = h.$('composer-active-mode');
  assert.equal(badge.hidden, false); assert.equal(badge.getAttribute('aria-label'), '退出计划模式');
  badge.click(); assert.deepEqual(h.changes, [['collaboration-mode', 'default']]); assert.equal(badge.hidden, true);
  h.$('goal-mode').setAttribute('aria-pressed', true); h.controller.sync();
  assert.equal(badge.getAttribute('aria-label'), '退出目标模式'); badge.click(); assert.deepEqual(h.clicks, ['goal-mode']);
});

test('live action gates apply to an open menu and an already captured choice cannot bypass them', () => {
  const h = harness(); h.open(); const file = h.item('attach-files');
  h.$('attach-files').disabled = true; file.click(); assert.deepEqual(h.clicks, []);
  h.$('collaboration-mode').disabled = true; h.controller.sync();
  assert.equal(h.item('collaboration-mode:plan').disabled, true);
  h.$('goal-mode').hidden = true; h.controller.sync(); assert.equal(h.item('goal-mode'), undefined);
  h.current.enabled = false; h.controller.sync();
  assert.equal(h.$('composer-tools-menu').hidden, true); assert.equal(h.$('composer-tools-trigger').disabled, true);
});

test('scope changes close the menu and do not carry a pending action into another chat', () => {
  const h = harness(); h.open(); const file = h.item('attach-files'); h.current.key = 'second';
  file.click(); assert.deepEqual(h.clicks, []); h.controller.sync();
  assert.equal(h.$('composer-tools-menu').hidden, true); h.open();
  h.item('attach-images').click(); assert.deepEqual(h.clicks, ['attach-images']);
});

test('keyboard navigation skips unavailable modes, wraps, and consumes Escape before the task stop handler', () => {
  const h = harness(); h.$('collaboration-mode').disabled = true; h.open();
  h.key('End'); assert.equal(h.document.activeElement, h.item('submission-kind:steer'));
  h.key('ArrowDown'); assert.equal(h.document.activeElement, h.item('attach-images'));
  h.key('ArrowUp'); assert.equal(h.document.activeElement, h.item('submission-kind:steer'));
  const event = h.key('Escape'); assert.ok(event.prevented && event.stopped);
  assert.equal(h.document.activeElement, h.$('composer-tools-trigger')); assert.equal(h.$('composer-tools-menu').hidden, true);
});

test('light dismissal, compact viewport placement and switching back to desktop release the popup', () => {
  const h = harness(); h.open();
  assert.equal(h.$('composer-tools-menu').style.width, '280px');
  assert.ok(Number.parseFloat(h.$('composer-tools-menu').style.top) >= 12);
  h.$('composer-tools-menu').listeners.get('toggle')({ newState: 'closed' });
  assert.equal(h.$('composer-tools-trigger').getAttribute('aria-expanded'), 'false');
  h.open(); h.current.enabled = false; h.windowEvents.get('resize')(); assert.equal(h.$('composer-tools-menu').hidden, true);
});
