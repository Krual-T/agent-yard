import { normalizeSelectedText, selectedTextLocation } from './file-references.mjs';

const PREFIX = 'agents:selected-text:';
const sameSelection = (a, b) => a.text === b.text && a.source.path === b.source.path
  && ['start', 'end'].every(point => a.source.range[point].line === b.source.range[point].line
    && a.source.range[point].character === b.source.range[point].character);
const node = (tag, className, text) => {
  const element = document.createElement(tag); element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

export function createSelectedTexts({ $, context, onChange, showNotice }) {
  const drafts = new Map();
  const storageFailures = new Set();
  let scope;
  const key = () => String(context().key || '');
  function validate(items) {
    const result = [], ids = new Set();
    for (const item of Array.isArray(items) ? items : []) {
      const value = normalizeSelectedText(item);
      if (!value || typeof item.id !== 'string' || !item.id || ids.has(item.id)) continue;
      result.push({ id: item.id, ...value }); ids.add(item.id);
      if (result.length === 32) break;
    }
    return result;
  }
  function itemsFor(id) {
    if (!drafts.has(id)) {
      let saved; try { saved = JSON.parse(sessionStorage.getItem(PREFIX + id) || '[]'); } catch {}
      drafts.set(id, validate(saved));
    }
    return drafts.get(id);
  }
  function save(id, items) {
    drafts.set(id, items);
    try {
      if (items.length) sessionStorage.setItem(PREFIX + id, JSON.stringify(items)); else sessionStorage.removeItem(PREFIX + id);
      storageFailures.delete(id);
    } catch {
      storageFailures.add(id);
      showNotice(items.length ? '选中文字已保留在本页，浏览器暂时无法保存，刷新前请先发送。'
        : '本页已移除选中文字，浏览器暂时无法同步保存，刷新后可能仍会显示旧草稿。');
    }
  }
  function openPreview(items) {
    const content = $('selected-text-preview-content'); content.replaceChildren();
    for (const item of items) {
      const section = node('section', 'selected-text-snippet');
      section.append(node('p', 'selected-text-location', selectedTextLocation(item)), node('pre', '', item.text));
      content.append(section);
    }
    if (!$('selected-text-preview').open) $('selected-text-preview').showModal();
  }
  function render() {
    const id = key(), items = itemsFor(id), host = $('composer-selected-text');
    host.hidden = !items.length; host.replaceChildren();
    if (!items.length) return;
    const chip = node('div', 'composer-file-reference');
    const open = node('button', 'file-reference-open', `${items.length} 处选中文字`); open.type = 'button';
    open.setAttribute('aria-label', `查看 ${items.length} 处选中文字`);
    open.title = items.map(item => item.text.slice(0, 160)).join('\n\n');
    open.addEventListener('click', () => { if (id === key()) openPreview(items); });
    const remove = node('button', 'file-reference-remove', '×'); remove.type = 'button';
    remove.setAttribute('aria-label', '移除选中文字'); remove.title = '移除选中文字';
    remove.addEventListener('click', () => { if (id === key()) { save(id, []); changed(); } });
    chip.append(open, remove); host.append(chip);
  }
  function changed() { render(); onChange?.(); }
  $('selected-text-preview-close').addEventListener('click', () => $('selected-text-preview').close());
  $('selected-text-preview').addEventListener('close', () => $('selected-text-preview-content').replaceChildren());
  window.addEventListener('beforeunload', event => {
    if ([...storageFailures].some(id => drafts.get(id)?.length)) { event.preventDefault(); event.returnValue = ''; }
  });
  return {
    add(value) {
      const c = context(); if (c.loading || c.supported !== true) return 'unavailable';
      value = normalizeSelectedText(value); if (!value) return 'invalid';
      const id = key(), items = itemsFor(id);
      if (items.some(item => sameSelection(item, value))) return 'existing';
      if (items.length >= 32) return 'full';
      save(id, [...items, { id: crypto.randomUUID(), ...value }]); changed(); return 'added';
    },
    openPreview,
    syncContext() { if (scope !== key()) { scope = key(); if ($('selected-text-preview').open) $('selected-text-preview').close(); } render(); },
    hasFiles: () => itemsFor(key()).length > 0,
    snapshot(id = key()) { return { scope: id, items: itemsFor(id).map(item => structuredClone(item)) }; },
    restore(saved) { if (saved) { save(saved.scope, validate(saved.items)); changed(); } },
    carry(from, to, { move = false } = {}) {
      if (from === to || !itemsFor(from).length) return;
      const items = [...itemsFor(from)];
      for (const item of itemsFor(to)) if (!items.some(other => sameSelection(other, item))) items.push(item);
      save(to, items.slice(0, 32)); if (move) save(from, []); changed();
    },
    clear(sent) {
      if (typeof sent?.scope === 'string') itemsFor(sent.scope);
      if (typeof sent?.sourceScope === 'string') itemsFor(sent.sourceScope);
      const ids = new Set(sent?.items?.map(item => item.id));
      for (const [id, items] of drafts) if (items.some(item => ids.has(item.id))) save(id, items.filter(item => !ids.has(item.id)));
      changed();
    },
  };
}
