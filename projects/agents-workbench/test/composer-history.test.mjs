import test from 'node:test';
import assert from 'node:assert/strict';
import { createComposerHistory } from '../public/composer-history.mjs';

function harness(t, { text = '', mac = false } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const listeners = new Map(), calls = [];
  let key = 'first', enabled = false, changes = 0;
  const input = { value: text, selectionStart: text.length, selectionEnd: text.length, selectionDirection: 'none', scrollTop: 0,
    addEventListener: (type, callback) => listeners.set(type, callback), closest: () => input,
    setSelectionRange(start, end, direction) { Object.assign(input, { selectionStart: start, selectionEnd: end, selectionDirection: direction }); },
  };
  input.ownerDocument = { activeElement: input };
  const history = createComposerHistory({ input, scope: () => key, mac,
    appHistory: () => ({ can: () => enabled, run: side => calls.push(side) }), onChange: () => { changes++; history.sync(); } });
  const event = overrides => ({ target: input, key: 'z', ctrlKey: !mac, metaKey: mac, cancelable: true,
    preventDefault() { this.defaultPrevented = true; }, ...overrides });
  function emit(type, overrides) { const e = event(overrides); listeners.get(type)?.(e); return e; }
  function edit(text, { type = 'insertText', start = text.length, end = start, before = true, isComposing = false } = {}) {
    if (before) emit('beforeinput', { inputType: type, isComposing });
    input.value = text; input.setSelectionRange(start, end, 'none');
    emit('input', { inputType: type, isComposing });
  }
  function shortcut(side = 'undo', overrides = {}) {
    const e = event({ shiftKey: side === 'redo', ...overrides });
    const handled = history.handleKeydown(e); return { ...e, handled };
  }
  return { input, history, edit, shortcut, emit, calls, event, get changes() { return changes; },
    set available(value) { enabled = value; },
    select(value, text) { key = value; input.value = text; input.setSelectionRange(text.length, text.length, 'none'); history.sync(); },
  };
}

test('adjacent typing groups locally and restores text, selection and scroll without global mutations', t => {
  const h = harness(t, { text: 'draft' }); h.available = true;
  h.input.scrollTop = 17; h.edit('drafta'); t.mock.timers.tick(100); h.edit('draftab');
  assert.equal(h.shortcut().defaultPrevented, true); assert.equal(h.input.value, 'draft');
  assert.deepEqual([h.input.selectionStart, h.input.selectionEnd, h.input.scrollTop], [5, 5, 17]);
  h.shortcut('redo'); assert.equal(h.input.value, 'draftab'); assert.deepEqual(h.calls, []);
});

test('a pause or nonadjacent selection starts a separate text action', t => {
  const h = harness(t); h.edit('ab'); t.mock.timers.tick(501); h.edit('abc');
  h.input.setSelectionRange(0, 0, 'none'); h.edit('Xabc', { start: 1 });
  h.shortcut(); assert.equal(h.input.value, 'abc'); h.shortcut(); assert.equal(h.input.value, 'ab');
  h.shortcut(); assert.equal(h.input.value, '');
});

test('replacement, paste, cut, newline and deletion have reversible boundaries', t => {
  const h = harness(t, { text: 'abc' }); h.input.setSelectionRange(1, 2, 'backward');
  h.edit('aXYc', { type: 'insertFromPaste', start: 3 });
  h.edit('aXc', { type: 'deleteContentBackward', start: 2 });
  h.edit('ac', { type: 'deleteContentBackward', start: 1 });
  h.shortcut(); assert.equal(h.input.value, 'aXYc');
  h.shortcut(); assert.equal(h.input.value, 'abc');
  assert.deepEqual([h.input.selectionStart, h.input.selectionEnd, h.input.selectionDirection], [1, 2, 'backward']);
  h.edit('ac', { type: 'deleteByCut', start: 1 }); h.edit('a\nc', { type: 'insertLineBreak', start: 2 });
  h.shortcut(); assert.equal(h.input.value, 'ac'); h.shortcut(); assert.equal(h.input.value, 'abc');
});

test('empty or whitespace-only Undo goes straight to the application when available', t => {
  const h = harness(t, { text: 'old' }); h.available = true;
  for (const text of ['', ' \n ']) {
    h.input.value = 'old'; h.history.forget(); h.edit(text, { type: 'deleteContentBackward' });
    h.shortcut(); assert.equal(h.input.value, text);
  }
  assert.deepEqual(h.calls, ['undo', 'undo']);
});

test('text Undo falls back to the application only after its local history is exhausted', t => {
  const h = harness(t, { text: 'baseline' }); h.available = true; h.edit('baselinea');
  h.shortcut(); assert.equal(h.input.value, 'baseline'); assert.deepEqual(h.calls, []);
  h.shortcut(); assert.deepEqual(h.calls, ['undo']);
});

test('empty Redo restores local text first, then falls back to the application', t => {
  const h = harness(t); h.edit('a'); h.shortcut(); h.available = true;
  h.shortcut('redo'); assert.equal(h.input.value, 'a'); assert.deepEqual(h.calls, []);
  h.shortcut('redo'); assert.deepEqual(h.calls, ['redo']);
});

test('without an application action, empty Undo can restore deleted text and exhausted history consumes the key', t => {
  const h = harness(t, { text: 'old' }); h.edit('', { type: 'deleteByCut' });
  h.shortcut(); assert.equal(h.input.value, 'old');
  assert.equal(h.shortcut().defaultPrevented, true); assert.deepEqual(h.calls, []);
});

test('chat histories remain separate across selection and programmatic changes reset only their own baseline', t => {
  const h = harness(t, { text: 'first' }); h.edit('firsta');
  h.select('second', 'second'); h.edit('secondb');
  h.select('first', 'firsta'); h.shortcut(); assert.equal(h.input.value, 'first');
  h.select('second', 'secondb'); h.shortcut(); assert.equal(h.input.value, 'second');
  h.input.value = 'restored draft'; h.history.sync(); h.shortcut('redo'); assert.equal(h.input.value, 'restored draft');
});

test('a send or queue restore can explicitly discard a same-text history, including a background draft', t => {
  const h = harness(t); h.edit('secret'); h.edit('', { type: 'deleteByCut' }); h.history.forget();
  h.shortcut(); assert.equal(h.input.value, '');
  h.select('other', ''); h.edit('other'); h.select('first', ''); h.history.forget('other');
  h.select('other', 'other'); h.shortcut(); assert.equal(h.input.value, 'other');
});

test('typing after Undo invalidates the local Redo branch without touching application history', t => {
  const h = harness(t); h.edit('a'); h.shortcut(); h.edit('b'); h.shortcut('redo');
  assert.equal(h.input.value, 'b'); assert.deepEqual(h.calls, []);
});

test('an IME composition is one action, including its final commit after compositionend', t => {
  const h = harness(t, { text: '草稿' }); h.emit('compositionstart');
  h.edit('草稿ni', { type: 'insertCompositionText', isComposing: true });
  t.mock.timers.tick(1500); h.edit('草稿你', { type: 'insertCompositionText', isComposing: true });
  assert.equal(h.shortcut().handled, false);
  h.emit('compositionend'); h.edit('草稿你好', { type: 'insertFromComposition' });
  h.edit('草稿你好!', { type: 'insertText' });
  h.shortcut(); assert.equal(h.input.value, '草稿你好'); h.shortcut(); assert.equal(h.input.value, '草稿');
});

test('native history beforeinput uses the same local-first routing and supports empty application Undo', t => {
  const h = harness(t); h.edit('typed');
  assert.equal(h.emit('beforeinput', { inputType: 'historyUndo' }).defaultPrevented, true);
  assert.equal(h.input.value, ''); h.available = true;
  h.emit('beforeinput', { inputType: 'historyRedo' }); assert.equal(h.input.value, 'typed');
  h.edit('', { type: 'deleteByCut' }); h.emit('beforeinput', { inputType: 'historyUndo' });
  assert.deepEqual(h.calls, ['undo']); assert.equal(h.input.value, '');
});

test('non-cancelable native history never starts a global action and reconciles after the native edit', t => {
  const h = harness(t, { text: 'base' }); h.edit('basea'); h.available = true;
  assert.equal(h.emit('beforeinput', { inputType: 'historyUndo', cancelable: false }).defaultPrevented, undefined);
  h.input.value = 'base'; h.emit('input', { inputType: 'historyUndo' });
  assert.deepEqual(h.calls, []); h.available = false; h.shortcut('redo'); assert.equal(h.input.value, 'base');
});

test('native Undo from another focused field cannot replay a composer edit or an application action', t => {
  const h = harness(t, { text: 'base' }); h.edit('basea'); h.available = true;
  h.input.ownerDocument.activeElement = {};
  assert.equal(h.emit('beforeinput', { inputType: 'historyUndo' }).defaultPrevented, true);
  assert.equal(h.input.value, 'basea'); assert.deepEqual(h.calls, []);
  h.input.ownerDocument.activeElement = h.input;
  h.shortcut(); assert.equal(h.input.value, 'base');
});

test('disabled, readonly, composition, repeat and other editable targets keep their own controls', t => {
  const h = harness(t); h.available = true;
  for (const field of ['disabled', 'readOnly']) {
    h.input[field] = true; assert.equal(h.shortcut().handled, false); h.input[field] = false;
  }
  for (const overrides of [{ isComposing: true }, { keyCode: 229 }, { repeat: true }, { altKey: true }, { defaultPrevented: true }, { target: { closest: () => ({}) } }]) {
    assert.equal(h.shortcut('undo', overrides).handled, false);
  }
  assert.deepEqual(h.calls, []);
});

test('macOS uses Command shortcuts', t => {
  const mac = harness(t, { mac: true }); mac.available = true;
  mac.shortcut(); mac.shortcut('redo'); assert.deepEqual(mac.calls, ['undo', 'redo']);
  assert.equal(mac.shortcut('undo', { ctrlKey: true, metaKey: false }).handled, false);
});

test('Windows/Linux also accepts Ctrl+Y for Redo', t => {
  const linux = harness(t); linux.available = true;
  linux.shortcut('redo', { key: 'y', shiftKey: false }); assert.deepEqual(linux.calls, ['redo']);
});

test('the local history retains the latest 100 separate edits', t => {
  const h = harness(t);
  for (let i = 1; i <= 110; i++) { h.edit(String(i), { type: 'insertFromPaste' }); }
  for (let i = 0; i < 100; i++) h.shortcut();
  assert.equal(h.input.value, '10'); h.shortcut(); assert.equal(h.input.value, '10');
});
