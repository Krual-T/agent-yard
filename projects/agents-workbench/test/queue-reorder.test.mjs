import assert from 'node:assert/strict';
import test from 'node:test';
import { createQueueReorder } from '../public/queue-reorder.mjs';

function harness(t, count = 4) {
  const globals = { window: globalThis.window, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame };
  t.after(() => { for (const [key, value] of Object.entries(globals)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } });
  const events = new Map(), frames = new Map(); let nextFrame = 0;
  globalThis.window = { addEventListener: (type, callback) => events.set(type, callback), visualViewport: { addEventListener: (type, callback) => events.set('viewport-' + type, callback) } };
  globalThis.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
  globalThis.cancelAnimationFrame = id => frames.delete(id);
  const element = () => {
    const classes = new Set(), attributes = new Map(), listeners = new Map();
    return { style: {}, dataset: {}, children: [], attributes, listeners, classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
      setAttribute: (name, value) => attributes.set(name, value), addEventListener: (type, callback) => listeners.set(type, callback),
      setPointerCapture(id) { this.captured = id; }, hasPointerCapture(id) { return this.captured === id; }, releasePointerCapture() { this.captured = null; }, focus() {} };
  };
  const list = element(), scroller = { scrollTop: 0, getBoundingClientRect: () => ({ top: 0, bottom: 200, height: 200 }) };
  for (let i = 0; i < count; i++) {
    const row = element(), handle = element(); row.dataset.queueId = `item-${i}`; row.handle = handle;
    row.getBoundingClientRect = () => ({ top: i * 44 - scroller.scrollTop, bottom: (i + 1) * 44 - scroller.scrollTop, height: 44 });
    list.children.push(row);
  }
  const writes = [], announcements = []; let ready = true;
  const reorder = createQueueReorder({ list, scroller, canReorder: () => ready, onReorder: ids => writes.push(ids), announce: text => announcements.push(text) });
  for (const row of list.children) reorder.bind(row, row.handle);
  const fire = (index, type, extra = {}) => {
    const event = { pointerId: 1, button: 0, isPrimary: true, clientX: 10, clientY: 22, preventDefault() { this.prevented = true; }, ...extra };
    list.children[index].handle.listeners.get(type)(event); return event;
  };
  return { list, scroller, reorder, writes, announcements, frames, events, fire, ready: value => { ready = value; },
    frame() { const entry = frames.entries().next().value; if (entry) { frames.delete(entry[0]); entry[1](); } } };
}

test('a drag activates after six pixels, previews vertically and commits the full order only on release', t => {
  const h = harness(t);
  h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 28 });
  assert.equal(h.list.classList.contains('is-dragging'), false);
  h.fire(0, 'pointermove', { clientX: 80, clientY: 116 });
  assert.equal(h.list.classList.contains('is-dragging'), true);
  assert.equal(h.list.children[0].style.transform, 'translateY(94px)');
  assert.equal(h.list.children[1].style.transform, 'translateY(-44px)');
  assert.equal(h.writes.length, 0);
  assert.deepEqual(h.list.children.map(row => row.dataset.queueId), ['item-0', 'item-1', 'item-2', 'item-3']);
  h.fire(0, 'pointerup', { clientY: 116 });
  assert.deepEqual(h.writes, [['item-1', 'item-2', 'item-0', 'item-3']]);
  assert.equal(h.list.children[0].handle.captured, null);
  assert.equal(h.list.classList.contains('is-dragging'), false);
  assert.ok(h.list.children.every(row => row.style.transform === ''));
  assert.equal(h.frames.size, 0);
  h.fire(0, 'pointerup', { clientY: 116 }); assert.equal(h.writes.length, 1);
});

test('a tap, an unchanged destination and a non-primary or secondary pointer never reorder', t => {
  const h = harness(t);
  for (const down of [{}, { isPrimary: false }, { button: 2 }]) {
    h.fire(0, 'pointerdown', down); h.fire(0, 'pointerup');
  }
  h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 30 }); h.fire(0, 'pointerup', { clientY: 30 });
  h.ready(false); h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 120 }); h.fire(0, 'pointerup', { clientY: 120 });
  assert.deepEqual(h.writes, []);
});

for (const reason of ['pointercancel', 'lostpointercapture', 'Escape', 'blur', 'resize', 'viewport-resize', 'context', 'replacement']) {
  test(`${reason} cancels the gesture, releases capture and never writes a new order`, t => {
    const h = harness(t); h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 120 });
    const row = h.list.children[0];
    if (reason === 'pointercancel' || reason === 'lostpointercapture') h.fire(0, reason);
    else if (reason === 'Escape') h.events.get('keydown')({ key: 'Escape', preventDefault() {} });
    else if (reason === 'context') { h.ready(false); h.reorder.sync(); }
    else if (reason === 'replacement') { h.list.children[1].dataset.queueId = 'external'; h.reorder.sync(); }
    else h.events.get(reason)();
    h.fire(0, 'pointerup', { clientY: 120 });
    assert.deepEqual(h.writes, []); assert.equal(row.handle.captured, null);
    assert.equal(row.style.transform, ''); assert.equal(h.frames.size, 0);
    assert.match(h.announcements.at(-1), /已取消/);
  });
}

test('an unrelated pointer cannot move, cancel or finish the captured gesture', t => {
  const h = harness(t); h.fire(0, 'pointerdown');
  for (const type of ['pointermove', 'pointercancel', 'pointerup']) h.fire(0, type, { pointerId: 2, clientY: 160 });
  assert.equal(h.list.children[0].handle.captured, 1); assert.equal(h.writes.length, 0);
  h.fire(0, 'pointermove', { clientY: 100 }); h.fire(0, 'pointerup', { clientY: 100 });
  assert.equal(h.writes.length, 1);
});

test('auto scrolling changes the destination and stops after cancel', t => {
  const h = harness(t, 10); h.scroller.getBoundingClientRect = () => ({ top: 0, bottom: 90, height: 90 });
  h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 88 });
  for (let i = 0; i < 10; i++) h.frame();
  assert.ok(h.scroller.scrollTop > 90);
  h.fire(0, 'pointerup', { clientY: 88 });
  assert.equal(h.writes[0].indexOf('item-0'), 4);
  assert.equal(h.frames.size, 0);
  const after = h.scroller.scrollTop; h.frame(); assert.equal(h.scroller.scrollTop, after);
});

test('keyboard moves obey boundaries, readiness and composition', t => {
  const h = harness(t);
  h.fire(0, 'keydown', { key: 'ArrowUp' }); h.fire(0, 'keydown', { key: 'ArrowDown', isComposing: true });
  h.fire(0, 'keydown', { key: 'ArrowDown' });
  assert.deepEqual(h.writes, [['item-1', 'item-0', 'item-2', 'item-3']]);
  h.ready(false); h.fire(1, 'keydown', { key: 'ArrowDown' }); assert.equal(h.writes.length, 1);
});

test('capture failure and stale membership cannot submit a gesture', t => {
  const h = harness(t); h.list.children[0].handle.setPointerCapture = () => { throw new Error('capture unavailable'); };
  h.fire(0, 'pointerdown'); h.fire(0, 'pointermove', { clientY: 150 }); h.fire(0, 'pointerup', { clientY: 150 });
  assert.equal(h.writes.length, 0);
  h.fire(1, 'pointerdown'); h.fire(1, 'pointermove', { clientY: 120 }); h.list.children.pop();
  h.fire(1, 'pointerup', { clientY: 120 }); assert.equal(h.writes.length, 0);
});
