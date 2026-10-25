import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/viewport.mjs', import.meta.url), 'utf8');
const navigation = await readFile(new URL('../public/navigation.mjs', import.meta.url), 'utf8');
function phone({ visual = true, height = 844, visualHeight = height } = {}) {
  const values = new Map(), attributes = new Set(), frames = [];
  const root = {
    style: { setProperty: (key, value) => values.set(key, value), removeProperty: key => values.delete(key) },
    toggleAttribute(key, enabled) { if (enabled) attributes.add(key); else attributes.delete(key); },
    removeAttribute: key => attributes.delete(key),
  };
  const window = new EventTarget();
  window.innerHeight = height;
  const document = new EventTarget();
  document.documentElement = root;
  document.activeElement = { tagName: 'BODY' };
  const viewport = visual ? Object.assign(new EventTarget(), { height: visualHeight, offsetTop: 0, scale: 1 }) : null;
  window.visualViewport = viewport;
  const c = { window, document, mobile: true, matchMedia: () => ({ matches: c.mobile }),
    requestAnimationFrame: callback => frames.push(callback), Event };
  vm.createContext(c);
  vm.runInContext(source.replaceAll('export ', '') + '\nfollowVisualViewport();', c);
  return { c, window, document, viewport, values, attributes, frames,
    flush() { while (frames.length) frames.shift()(); },
    change(target, event = 'resize') { target.dispatchEvent(new Event(event)); this.flush(); } };
}

test('an inset visual viewport keeps the actual window available without a software keyboard', () => {
  for (const [height, visualHeight] of [[874, 812], [852, 793]]) {
    const h = phone({ height, visualHeight });
    assert.equal(h.values.get('--viewport-height'), `${height}px`);
    assert.equal(h.values.get('--viewport-top'), '0px');
    assert.ok(!h.attributes.has('data-keyboard-open'));
    h.document.activeElement = { tagName: 'TEXTAREA' };
    h.change(h.document, 'focusin');
    assert.equal(h.values.get('--viewport-height'), `${height}px`, 'focus alone must not shrink the layout');
    assert.ok(!h.attributes.has('data-keyboard-open'));
  }
});

test('an installed iPhone app fits a window already shortened by the status bar', () => {
  for (const [height, restoredHeight] of [[812, 874], [793, 852]]) {
    const h = phone({ height });
    assert.equal(h.values.get('--viewport-height'), `${height}px`);
    h.document.activeElement = { tagName: 'TEXTAREA' };
    Object.assign(h.viewport, { height: 390, offsetTop: 12 });
    h.change(h.viewport);
    assert.equal(h.values.get('--viewport-height'), '390px');
    h.document.activeElement = { tagName: 'BODY' };
    h.change(h.document, 'focusout');
    assert.equal(h.values.get('--viewport-height'), `${height}px`);
    assert.equal(h.values.get('--viewport-top'), '0px');
    h.window.innerHeight = restoredHeight;
    h.viewport.height = restoredHeight;
    h.change(h.window, 'pageshow');
    assert.equal(h.values.get('--viewport-height'), `${restoredHeight}px`);
  }
});

test('blur releases keyboard geometry before delayed visual viewport restoration', () => {
  const h = phone({ height: 874, visualHeight: 812 });
  h.document.activeElement = { tagName: 'TEXTAREA' };
  Object.assign(h.viewport, { height: 390, offsetTop: 18 });
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '390px');
  assert.ok(h.attributes.has('data-keyboard-open'));
  h.document.activeElement = { tagName: 'BODY' };
  h.change(h.document, 'focusout');
  assert.equal(h.values.get('--viewport-height'), '874px');
  assert.equal(h.values.get('--viewport-top'), '0px');
  assert.ok(!h.attributes.has('data-keyboard-open'));
  Object.assign(h.viewport, { height: 812, offsetTop: 0 });
  h.change(h.window, 'pageshow');
  assert.equal(h.values.get('--viewport-height'), '874px');
});

test('a software keyboard keeps the app inside the visible viewport and releases the home indicator inset', () => {
  const h = phone();
  assert.equal(h.values.get('--viewport-height'), '844px');
  h.document.activeElement = { tagName: 'TEXTAREA' };
  Object.assign(h.viewport, { height: 368, offsetTop: 18 });
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '368px');
  assert.equal(h.values.get('--viewport-top'), '18px');
  assert.ok(h.attributes.has('data-keyboard-open'));
  Object.assign(h.viewport, { height: 844, offsetTop: 0 });
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '844px');
  assert.ok(!h.attributes.has('data-keyboard-open'));
});

test('pinch zoom leaves the layout unchanged and restores normal viewport tracking when zoom ends', () => {
  const h = phone();
  h.document.activeElement = { tagName: 'TEXTAREA' };
  Object.assign(h.viewport, { height: 390, offsetTop: 18 });
  h.change(h.viewport);
  Object.assign(h.viewport, { height: 422, offsetTop: 70, scale: 2 });
  h.change(h.viewport, 'scroll');
  assert.equal(h.values.get('--viewport-height'), '390px');
  assert.equal(h.values.get('--viewport-top'), '18px');
  Object.assign(h.viewport, { height: 390, offsetTop: 0, scale: 1 });
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '390px');
  Object.assign(h.viewport, { height: 844, offsetTop: 0 });
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '844px');
});

test('focus transitions and restored pages update the keyboard inset without waiting for a window resize', () => {
  const h = phone();
  h.viewport.height = 390;
  h.change(h.viewport);
  assert.equal(h.values.get('--viewport-height'), '844px');
  assert.ok(!h.attributes.has('data-keyboard-open'));
  h.document.activeElement = { tagName: 'INPUT' };
  h.change(h.document, 'focusin');
  assert.equal(h.values.get('--viewport-height'), '390px');
  assert.ok(h.attributes.has('data-keyboard-open'));
  h.document.activeElement = { tagName: 'BODY' };
  h.change(h.document, 'focusout');
  assert.equal(h.values.get('--viewport-height'), '844px');
  assert.ok(!h.attributes.has('data-keyboard-open'));
  h.viewport.height = 844;
  h.change(h.window, 'pageshow');
  assert.equal(h.values.get('--viewport-height'), '844px');
});

test('desktop layout clears phone measurements; engines without VisualViewport use the window height', () => {
  const h = phone({ visual: false });
  h.window.innerHeight = 500;
  h.change(h.window);
  assert.equal(h.values.get('--viewport-height'), '500px');
  assert.equal(h.values.get('--viewport-top'), '0px');
  h.c.mobile = false;
  h.change(h.window);
  assert.equal(h.values.size, 0);
  assert.equal(h.attributes.size, 0);
});

test('the native touch rule keeps Windows on its configured Enter behavior and gives coarse pointer phones a newline', () => {
  for (const [platform, coarse, expected] of [
    ['Win32', true, false], ['Win32', false, false],
    ['iPhone', true, true], ['MacIntel', true, true], ['Linux armv8l', true, true],
    ['MacIntel', false, false], ['Linux x86_64', false, false],
  ]) {
    const context = { navigator: { platform }, matchMedia: query => ({ matches: query === '(pointer:coarse)' && coarse }) };
    assert.equal(vm.runInNewContext(source.replaceAll('export ', '') + '\nusesTouchInput()', context), expected, `${platform}, coarse=${coarse}`);
  }
});

test('touch keyboards insert newlines while an explicit modified Enter can send', () => {
  const start = navigation.indexOf('    sendHint() {');
  const end = navigation.indexOf('    handleEvent(message)', start);
  assert.ok(start >= 0 && end > start);
  const c = { touch: true, preferences: {}, text: '', mod: '⌘',
    usesTouchInput: () => c.touch, $: () => ({ value: c.text }) };
  const shortcuts = vm.runInNewContext(`({${navigation.slice(start, end)}})`, c);
  const enter = { key: 'Enter', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  for (const sendShortcut of ['enter', 'smart', 'mod-enter']) {
    c.preferences.sendShortcut = sendShortcut;
    assert.equal(Boolean(shortcuts.shouldSend(enter)), false);
    assert.equal(Boolean(shortcuts.shouldSend({ ...enter, metaKey: true })), true);
    assert.equal(Boolean(shortcuts.shouldSend({ ...enter, metaKey: true, shiftKey: true })), false);
    assert.equal(Boolean(shortcuts.shouldSend(enter, 'editing\nmore text')), false);
    assert.equal(Boolean(shortcuts.shouldSend({ ...enter, ctrlKey: true }, 'editing')), true);
  }
  assert.match(shortcuts.sendHint(), /点 ↑ 发送/);
  c.touch = false;
  c.preferences.sendShortcut = 'enter';
  assert.equal(Boolean(shortcuts.shouldSend(enter)), true);
  for (const sendShortcut of ['enter', 'smart', 'mod-enter']) {
    c.preferences.sendShortcut = sendShortcut;
    for (const modifier of ['ctrlKey', 'metaKey']) {
      const explicit = { ...enter, [modifier]: true };
      for (const text of ['single line', 'two\nlines']) {
        assert.equal(Boolean(shortcuts.shouldSend(explicit, text)), true, `${sendShortcut} accepts ${modifier} for plain text`);
        assert.equal(Boolean(shortcuts.shouldSend({ ...explicit, shiftKey: true }, text)), false);
        assert.equal(Boolean(shortcuts.shouldSend({ ...explicit, altKey: true }, text)), false);
      }
    }
  }
  c.preferences.sendShortcut = 'smart';
  c.text = '第一行\n第二行';
  assert.equal(Boolean(shortcuts.shouldSend(enter)), false);
  assert.equal(Boolean(shortcuts.shouldSend({ ...enter, ctrlKey: true })), true);
  assert.equal(Boolean(shortcuts.shouldSend(enter, 'single line edit')), true, 'smart mode reads the edited text independently of the composer');
  c.text = 'single line draft';
  assert.equal(Boolean(shortcuts.shouldSend(enter, 'two line\nedit')), false);
  assert.equal(Boolean(shortcuts.shouldSend({ ...enter, metaKey: true }, 'two line\nedit')), true);
  c.preferences.sendShortcut = 'mod-enter';
  assert.equal(Boolean(shortcuts.shouldSend(enter, 'single line edit')), false);
  assert.equal(Boolean(shortcuts.shouldSend({ ...enter, ctrlKey: true }, 'single line edit')), true);
  assert.equal(Boolean(shortcuts.shouldSend({ ...enter, metaKey: true, altKey: true }, 'single line edit')), false);
});
