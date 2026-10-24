const STORAGE = 'agents:pasted-text:';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const canRestorePastedText = length => length >= 5000 && length <= 25000;
export const pastedTextPreview = text => { const value = text.trim().replace(/\s+/g, ' '); return value.length <= 80 ? value : value.slice(0, 79) + '…'; };
function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createPastedTexts({ $, api, context, onChange, showNotice }) {
  const drafts = new Map();
  let scope, generation = 0, previewVersion = 0, storageFailed = false;
  const key = () => String(context().key || '');
  const editable = () => !context().loading;
  const endpoint = id => '/api/attachments/pasted-text/' + encodeURIComponent(id);
  function itemsFor(scope) {
    if (!drafts.has(scope)) {
      let saved = [];
      try { saved = JSON.parse(sessionStorage.getItem(STORAGE + scope) || '[]'); } catch {}
      drafts.set(scope, Array.isArray(saved) ? saved.filter(item => ID.test(item?.id) && ID.test(item?.attachmentId)
        && typeof item.preview === 'string' && item.preview.length <= 80).slice(0, 32).map(item => ({ ...item, status: 'ready' })) : []);
      readMissingCounts(drafts.get(scope));
    }
    return drafts.get(scope);
  }
  function save() {
    storageFailed = false;
    for (const [scope, items] of drafts) try {
      const saved = items.filter(item => item.status === 'ready').map(({ id, attachmentId, preview, characterCount, path }) => ({ id, attachmentId, preview, characterCount, path }));
      if (saved.length) sessionStorage.setItem(STORAGE + scope, JSON.stringify(saved));
      else sessionStorage.removeItem(STORAGE + scope);
    } catch { storageFailed = true; }
  }
  const live = item => [...drafts.values()].some(items => items.includes(item));
  function readMissingCounts(items) {
    for (const item of items) if (!Number.isInteger(item.characterCount)) api(endpoint(item.attachmentId)).then(result => {
      if (live(item)) { item.characterCount = result.characterCount; changed(); }
    }).catch(() => {});
  }
  function render() {
    const items = itemsFor(key());
    $('composer-pasted-texts').hidden = !items.length;
    $('composer-pasted-texts').replaceChildren(...items.map(item => {
      const card = node('div', 'pasted-text-card'); card.setAttribute('role', 'listitem');
      card.dataset.pastedTextId = item.id; card.dataset.state = item.status;
      const main = node('button', 'pasted-text-open'); main.type = 'button';
      main.append(node('span', 'pasted-text-symbol', '≡'), node('span', 'pasted-text-title', item.preview || '粘贴文本'));
      main.title = item.preview || '粘贴文本'; main.setAttribute('aria-label', `查看粘贴文本 ${item.preview || ''}`);
      main.disabled = item.status !== 'ready'; main.addEventListener('click', () => openPreview(item));
      const footer = node('div', 'pasted-text-footer');
      if (item.status === 'ready' && canRestorePastedText(item.characterCount) || item.status === 'error') {
        const restore = node('button', 'pasted-text-restore', '放回输入框'); restore.type = 'button';
        restore.disabled = !editable() || item.restoring || context().supported !== true && item.text === undefined;
        restore.addEventListener('click', () => restoreText(item)); footer.append(restore);
      } else footer.append(node('span', '', item.status === 'loading' ? '正在添加粘贴文本…' : '粘贴文本'));
      if (item.status === 'error') {
        const retry = node('button', 'pasted-text-retry', '重试'); retry.type = 'button'; retry.disabled = !editable() || context().supported !== true;
        retry.addEventListener('click', () => upload(item)); footer.append(retry);
        const error = node('span', 'pasted-text-error', item.error); error.setAttribute('role', 'status'); card.append(error);
      }
      const remove = node('button', 'pasted-text-remove', '×'); remove.type = 'button'; remove.title = '移除粘贴文本';
      remove.setAttribute('aria-label', remove.title); remove.disabled = !editable();
      remove.addEventListener('click', () => { if (editable()) { drafts.set(key(), itemsFor(key()).filter(value => value !== item)); changed(); } });
      card.append(main, footer, remove); return card;
    }));
  }
  function changed() { save(); render(); onChange?.(); }
  async function upload(item) {
    if (!live(item) || item.status === 'loading') return;
    item.status = 'loading'; item.error = ''; changed();
    try {
      const result = await api('/api/attachments/pasted-text', { body: { text: item.text } });
      if (!live(item)) return;
      if (!ID.test(result?.id) || typeof result.path !== 'string' || typeof result.preview !== 'string'
        || result.characterCount !== item.text.length) throw new Error('附件回执不完整');
      Object.assign(item, { attachmentId: result.id, path: result.path, preview: result.preview, characterCount: result.characterCount, status: 'ready' });
      delete item.text;
    } catch (error) { if (live(item)) { item.status = 'error'; item.error = `添加失败：${error.message}`; } }
    finally { changed(); }
  }
  async function restoreText(item) {
    if (!editable() || item.restoring || !live(item)) return;
    const source = key(), version = generation;
    item.restoring = true; render();
    try {
      const result = item.text !== undefined ? { text: item.text } : await api(endpoint(item.attachmentId));
      if (!live(item) || key() !== source || version !== generation) return;
      if (typeof result.text !== 'string' || item.text === undefined && (!canRestorePastedText(result.characterCount) || result.text.length > 25000)) throw new Error('文本超出可恢复范围');
      const prompt = $('prompt'); prompt.setRangeText(result.text, prompt.selectionStart, prompt.selectionEnd, 'end');
      drafts.set(source, itemsFor(source).filter(value => value !== item)); changed();
      prompt.dispatchEvent(new Event('input', { bubbles: true })); prompt.focus({ preventScroll: true });
    } catch (error) { if (key() === source && version === generation) showNotice?.(`放回输入框失败：${error.message}。附件已保留。`); }
    finally { item.restoring = false; render(); }
  }
  async function openPreview(item) {
    const version = ++previewVersion;
    $('pasted-text-preview-title').textContent = item.preview || '粘贴文本';
    $('pasted-text-preview-content').textContent = '正在读取…';
    if (!$('pasted-text-preview').open) $('pasted-text-preview').showModal();
    try {
      const result = await api(endpoint(item.attachmentId));
      if (previewVersion === version && $('pasted-text-preview').open) $('pasted-text-preview-content').textContent = result.text;
    } catch (error) { if (previewVersion === version && $('pasted-text-preview').open) $('pasted-text-preview-content').textContent = `读取失败：${error.message}。关闭后可重新打开。`; }
  }
  function snapshot(scope = key()) {
    return { scope, items: itemsFor(scope).filter(item => item.status === 'ready').map(({ id, attachmentId, preview, characterCount, path }) => ({ id, attachmentId, preview, characterCount, path })) };
  }
  function clear(sent) {
    if (sent?.scope) itemsFor(sent.scope);
    if (sent?.sourceScope) itemsFor(sent.sourceScope);
    const ids = new Set(sent?.items?.map(item => item.id));
    for (const [scope, items] of drafts) drafts.set(scope, items.filter(item => !ids.has(item.id)));
    changed();
  }
  $('prompt').addEventListener('paste', event => {
    if (event.defaultPrevented || context().supported !== true || !editable() || event.clipboardData?.files?.length) return;
    const text = event.clipboardData?.getData('text/plain');
    if (!text || text.length < 5000) return;
    event.preventDefault();
    if (itemsFor(key()).length >= 32) { showNotice?.('最多添加 32 项粘贴文本，请移除部分附件后重新粘贴。'); return; }
    const item = { id: crypto.randomUUID(), text, preview: pastedTextPreview(text), status: 'new' };
    itemsFor(key()).push(item); upload(item);
  });
  $('pasted-text-preview-close').addEventListener('click', () => $('pasted-text-preview').close());
  $('pasted-text-preview').addEventListener('close', () => { previewVersion++; $('pasted-text-preview-content').textContent = ''; });
  window.addEventListener('beforeunload', event => {
    if ([...drafts.values()].some(items => items.some(item => storageFailed || item.status !== 'ready'))) { event.preventDefault(); event.returnValue = ''; }
  });
  return {
    snapshot, clear, openPreview,
    hasFiles: () => itemsFor(key()).length > 0,
    pending: () => itemsFor(key()).some(item => item.status !== 'ready' || item.restoring),
    syncContext() { if (scope !== key()) { scope = key(); generation++; if ($('pasted-text-preview').open) $('pasted-text-preview').close(); } render(); },
    restore(saved) {
      if (!saved) return;
      drafts.set(saved.scope, (saved.items || []).map(item => ({ ...item, status: 'ready' }))); changed();
      readMissingCounts(itemsFor(saved.scope));
    },
    carry(source, target, { move = false } = {}) {
      if (source === target) return;
      drafts.set(target, [...new Map([...itemsFor(target), ...itemsFor(source)].map(item => [item.id, item])).values()]);
      if (move) drafts.set(source, []); changed();
    },
  };
}
