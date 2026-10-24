import { actionHistoryShortcut } from './action-history.mjs';

// Textareas share the browser's native undo history with other editable fields.
// Keep the composer's text history local, like the desktop editor's history.
export function createComposerHistory({ input, scope, appHistory, mac = false, onChange }) {
  const histories = new Map();
  let active, beforeInput, composition, composing = false;
  const snapshot = () => ({ text: input.value, start: input.selectionStart, end: input.selectionEnd,
    direction: input.selectionDirection, scrollTop: input.scrollTop });
  const compositionInput = type => ['insertCompositionText', 'deleteCompositionText', 'insertFromComposition'].includes(type);
  const adjacent = (a, b) => a.start === a.end && b.start === b.end && a.start === b.start;

  function sync() {
    const key = scope();
    if (active !== key) { active = key; beforeInput = null; composition = null; composing = false; }
    let entry = histories.get(key);
    // Sends, queue edits, prefills and restored drafts establish a new baseline.
    if (!entry || entry.current.text !== input.value) {
      entry = { current: snapshot(), undo: [], redo: [], group: null };
      histories.set(key, entry);
    }
    return entry;
  }
  function record(event) {
    const key = scope(), entry = histories.get(key) || sync(), after = snapshot();
    const before = beforeInput?.key === key ? beforeInput.value : entry.current;
    const type = event.inputType || beforeInput?.type || '';
    if (['historyUndo', 'historyRedo'].includes(type)) {
      // A non-cancelable native history edit has already happened.
      sync(); beforeInput = null; onChange(); return;
    }
    if (before.text !== after.text) {
      const time = Date.now(), token = composing || event.isComposing || compositionInput(type) ? composition : null;
      const last = entry.undo.at(-1);
      const merge = last && last === entry.group && last.after.text === before.text && (token
        ? last.composition === token
        : !last.composition && ['insertText', 'deleteContentBackward', 'deleteContentForward'].includes(type)
          && last.type === type && time - last.time < 500 && adjacent(last.after, before) && before.start === before.end);
      if (merge) { last.after = after; last.time = time; }
      else {
        entry.undo.push({ before, after, time, type, composition: token });
        if (entry.undo.length > 100) entry.undo.shift();
      }
      entry.redo.length = 0;
      entry.group = entry.undo.at(-1);
    }
    entry.current = after; beforeInput = null;
    onChange();
  }
  function textAction(entry, side) {
    const change = entry[side].pop();
    if (!change) return false;
    const value = side === 'undo' ? change.before : change.after;
    entry[side === 'undo' ? 'redo' : 'undo'].push(change);
    entry.current = value; entry.group = null;
    input.value = value.text;
    input.setSelectionRange(value.start, value.end, value.direction);
    onChange(); input.scrollTop = value.scrollTop;
    return true;
  }
  function route(event, side) {
    if (event.defaultPrevented || event.isComposing || composing || input.disabled || input.readOnly) return false;
    const entry = sync(), history = appHistory(), global = history?.can(side);
    beforeInput = null; composition = null;
    // Desktop skips empty text Undo, and otherwise tries the editor first.
    event.preventDefault();
    if ((!global || side !== 'undo' || input.value.trim()) && textAction(entry, side)) return true;
    if (global) history.run(side);
    // Never let an exhausted composer undo edit a different field on the page.
    return true;
  }

  input.addEventListener('beforeinput', event => {
    const side = event.inputType === 'historyUndo' ? 'undo' : event.inputType === 'historyRedo' ? 'redo' : null;
    if (side) {
      if (event.cancelable) {
        // Native Undo in another field can target an old composer edit.
        if (input.ownerDocument.activeElement !== input) event.preventDefault();
        else route(event, side);
      }
      return;
    }
    sync();
    if (!composing && !compositionInput(event.inputType)) composition = null;
    beforeInput = { key: scope(), value: snapshot(), type: event.inputType };
  });
  input.addEventListener('input', record);
  input.addEventListener('compositionstart', () => { sync(); composing = true; composition = {}; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('blur', () => { const entry = histories.get(active); if (entry) entry.group = null; });
  sync();
  return { sync, forget(key = scope()) { histories.delete(key); if (key === scope()) sync(); }, handleKeydown(event) {
    if (event.target !== input) return false;
    const side = actionHistoryShortcut(event, mac, input);
    return side ? route(event, side) : false;
  } };
}
