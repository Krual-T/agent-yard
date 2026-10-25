import { latestEditableMessage, messageEditInput } from './message-edit-input.mjs';

const KEY = 'agents:message-edits';
const validId = value => typeof value === 'string' && Boolean(value.trim()) && value.length <= 128 && !/[\x00-\x1f\x7f]/.test(value);
const EDIT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/></svg>';

export function createMessageEditor({ $, api, context, shouldSend, onChange, onHistoryChanged, showNotice, storage }) {
  const entries = new Map(), forms = new WeakMap();
  const store = () => storage ?? globalThis.sessionStorage;
  function persist() {
    try { store().setItem(KEY, JSON.stringify([...entries.values()].map(({ threadId, turnId, itemId, text, clientUserMessageId, phase, allowEmpty, historyReverted }) =>
      ({ threadId, turnId, itemId, text, clientUserMessageId, phase, allowEmpty, historyReverted })))); } catch { /* In-memory editing remains available. */ }
  }
  try {
    const saved = JSON.parse(store().getItem(KEY) || '[]');
    if (Array.isArray(saved)) for (const entry of saved) {
      if (![entry?.threadId, entry?.turnId, entry?.itemId].every(validId) || typeof entry.text !== 'string' || entry.text.length > 64_000
        || !['editing', 'sending', 'unknown', 'retryable'].includes(entry.phase) || entry.phase !== 'editing' && !validId(entry.clientUserMessageId)) continue;
      entries.set(entry.threadId, { ...entry, phase: entry.phase === 'editing' ? 'editing' : 'unknown', restored: true });
    }
  } catch { /* Invalid saved state does not create an operation. */ }
  const current = entry => entries.get(entry.threadId) === entry;
  function revealEditor() {
    const entry = entries.get(context().threadId), view = entry && forms.get(entry);
    // A short viewport may fit the action row but not the entire editor.
    if (view?.element.isConnected) {
      const form = view.element, scroll = form.closest?.('.conversation-scroll, .message-edit-recovery');
      const target = scroll && form.offsetHeight <= scroll.clientHeight ? form : view.actions;
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }
  function scheduleReveal() { if (globalThis.requestAnimationFrame) requestAnimationFrame(revealEditor); else revealEditor(); }
  globalThis.window?.addEventListener('resize', scheduleReveal);
  globalThis.window?.visualViewport?.addEventListener('resize', scheduleReveal);
  const available = () => { const value = context(); return value.supported && value.connected && !value.loading && !value.busy && !value.submissionPending; };
  function changed(entry) { persist(); renderForm(entry); onChange?.(entry.threadId); }
  function finish(entry) {
    if (!current(entry)) return;
    entries.delete(entry.threadId); forms.get(entry)?.element.remove(); persist();
    onChange?.(entry.threadId);
  }
  function eligible(entry) {
    const value = context(), last = latestEditableMessage(value.state, value.steeredSupported === true);
    return available() && value.threadId === entry.threadId && last?.turnId === entry.turnId && last?.itemId === entry.itemId;
  }
  function element(tag, className, text) {
    const node = document.createElement(tag); node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function formFor(entry) {
    if (forms.has(entry)) return forms.get(entry);
    const form = element('form', 'message-edit-form'), textarea = element('textarea', 'message-edit-input');
    textarea.setAttribute('aria-label', '编辑消息'); textarea.placeholder = '编辑消息'; textarea.maxLength = 64_000; textarea.rows = 3; textarea.value = entry.text;
    const error = element('p', 'message-edit-status'); error.setAttribute('role', 'status');
    const actions = element('div', 'message-edit-actions');
    const cancel = element('button', 'button', '取消'), check = element('button', 'button', '核对结果'), send = element('button', 'button dark', '发送');
    cancel.type = check.type = 'button'; send.type = 'submit'; actions.append(cancel, check, send); form.append(textarea, error, actions);
    textarea.addEventListener('input', () => { if (entry.phase === 'editing') { entry.text = textarea.value; entry.error = ''; changed(entry); scheduleReveal(); } });
    let composing = false;
    textarea.addEventListener('compositionstart', () => { composing = true; });
    textarea.addEventListener('compositionend', () => { composing = false; });
    textarea.addEventListener('keydown', event => {
      if (event.defaultPrevented || composing || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape' && entry.phase === 'editing') { event.preventDefault(); finish(entry); }
      if (shouldSend(event, textarea.value)) { event.preventDefault(); submit(entry); }
    });
    cancel.addEventListener('click', async () => {
      if (entry.phase === 'editing') { finish(entry); return; }
      if (entry.phase !== 'retryable' || !available()) return;
      entry.checking = true; changed(entry);
      try {
        const result = await api(`${path(entry)}/abandon`, { body: {} });
        if (result.clientUserMessageId !== entry.clientUserMessageId || result.status !== 'rejected') throw new Error('编辑回执不完整');
        finish(entry);
        showNotice?.('已结束编辑，对话保留回退后的历史。');
      } catch (error) { entry.error = error.message; }
      finally { entry.checking = false; if (current(entry)) changed(entry); }
    });
    check.addEventListener('click', () => reconcile(entry));
    form.addEventListener('submit', event => { event.preventDefault(); return submit(entry); });
    const view = { element: form, textarea, error, actions, cancel, check, send }; forms.set(entry, view); return view;
  }
  function renderForm(entry) {
    if (!current(entry)) return;
    const view = formFor(entry), editing = entry.phase === 'editing', retryable = entry.phase === 'retryable';
    view.textarea.readOnly = !editing;
    view.cancel.hidden = !editing && !retryable;
    view.cancel.disabled = Boolean(entry.checking);
    view.cancel.textContent = retryable ? '保留回退并结束编辑' : '取消';
    view.send.hidden = entry.phase === 'unknown';
    view.send.disabled = Boolean(entry.checking) || !(retryable ? available() && context().threadId === entry.threadId
      : editing && eligible(entry) && (entry.text.trim() || entry.allowEmpty));
    view.send.textContent = entry.phase === 'sending' ? '正在发送…' : retryable ? '重试发送' : '发送';
    view.check.hidden = entry.phase !== 'unknown';
    view.check.disabled = Boolean(entry.checking) || !available();
    view.element.setAttribute('aria-busy', String(entry.phase === 'sending' || Boolean(entry.checking)));
    view.error.textContent = entry.checking ? '正在核对编辑结果…' : entry.error
      || (entry.phase === 'unknown' ? '编辑结果待确认，输入已保留。请先核对结果。'
        : retryable ? '历史已回退，消息尚未发送。可以重试发送。'
          : editing && !eligible(entry) ? '当前消息已变化或任务仍在运行，请同步后再发送。' : '');
    view.error.hidden = !view.error.textContent;
  }
  const path = entry => `/api/threads/${encodeURIComponent(entry.threadId)}/message-edits/${encodeURIComponent(entry.clientUserMessageId)}`;
  async function receive(entry, result) {
    if (!current(entry)) return;
    if (result?.clientUserMessageId !== entry.clientUserMessageId || !['accepted', 'unknown', 'reverting', 'sending', 'retryable', 'rejected'].includes(result.status)
      || result.turnId !== undefined && result.turnId !== entry.turnId || result.itemId !== undefined && result.itemId !== entry.itemId
      || result.status === 'accepted' && !validId(result.sentTurnId)) throw new Error('编辑回执不完整，请核对结果。');
    entry.historyReverted ||= result.historyReverted === true;
    if (entry.historyReverted && (!entry.historyRefreshed || result.status === 'accepted')) {
      entry.historyRefreshed = true; await onHistoryChanged?.(entry.threadId);
      if (!current(entry)) return;
    }
    if (result.status === 'accepted') { finish(entry); return; }
    if (result.status === 'rejected') { entry.phase = 'editing'; delete entry.clientUserMessageId; }
    else entry.phase = result.status === 'retryable' ? 'retryable' : 'unknown';
    entry.error = result.error || ''; changed(entry);
  }
  async function submit(entry) {
    if (!current(entry) || entry.checking || !['editing', 'retryable'].includes(entry.phase)
      || !(entry.phase === 'editing' ? eligible(entry) && (entry.text.trim() || entry.allowEmpty) : available())) return;
    entry.clientUserMessageId ||= crypto.randomUUID(); entry.phase = 'sending'; entry.error = ''; changed(entry);
    try {
      const result = await api(`/api/threads/${encodeURIComponent(entry.threadId)}/message-edits`, { body: {
        turnId: entry.turnId, itemId: entry.itemId, text: entry.text, clientUserMessageId: entry.clientUserMessageId,
      } });
      await receive(entry, result);
    } catch (error) {
      if (!current(entry)) return;
      if (error.fromServer && !error.uncertain) { entry.phase = entry.historyReverted ? 'retryable' : 'editing'; if (!entry.historyReverted) delete entry.clientUserMessageId; }
      else entry.phase = 'unknown';
      entry.error = error.message; changed(entry);
    }
  }
  async function reconcile(entry) {
    if (!current(entry) || entry.phase !== 'unknown' || entry.checking || !available()) return;
    entry.checking = true; const generation = context().generation; changed(entry);
    try {
      const cursors = new Set();
      for (let count = 0; count < 6; count++) {
        const result = await api(path(entry) + (entry.cursor ? '?' + new URLSearchParams({ cursor: entry.cursor }) : ''));
        if (!current(entry) || !context().connected || context().generation !== generation) return;
        await receive(entry, result);
        if (!current(entry) || entry.phase !== 'unknown') return;
        if (result.nextCursor == null) { entry.cursor = null; return; }
        if (typeof result.nextCursor !== 'string' || !result.nextCursor || result.nextCursor === entry.cursor || cursors.has(result.nextCursor)) throw new Error('编辑记录游标没有前进');
        entry.cursor = result.nextCursor; cursors.add(result.nextCursor);
      }
    } catch (error) { if (current(entry)) entry.error = `核对失败：${error.message}`; }
    finally { entry.checking = false; if (current(entry)) changed(entry); }
  }
  function updateItem(view, item, turnId, owner) {
    const entry = entries.get(owner), value = context(), last = latestEditableMessage(value.state, value.steeredSupported === true);
    const startEditing = () => {
      if (entries.has(owner) || !available() || context().threadId !== owner) return;
      const value = context(), latest = latestEditableMessage(value.state, value.steeredSupported === true), draft = messageEditInput(item.content);
      if (!draft || latest?.turnId !== turnId || latest?.itemId !== item.id) return;
      const entry = { threadId: owner, turnId, itemId: item.id, text: draft.text, allowEmpty: draft.allowEmpty, phase: 'editing' };
      entries.set(owner, entry); changed(entry);
      updateItem(view, item, turnId, owner); formFor(entry).textarea.focus();
    };
    const hidden = Boolean(entry) || !available() || last?.turnId !== turnId || last?.itemId !== item.id || value.threadId !== owner;
    const editing = entry?.turnId === turnId && entry?.itemId === item.id;
    view.element.classList.toggle('is-editing', Boolean(editing));
    if (view.renderEditor) {
      const form = editing ? formFor(entry).element : null;
      const moved = form && form.parentElement?.classList.contains('message-editor-slot') !== true;
      view.renderEditor({ visible: !hidden, editing: Boolean(editing), form, onEdit: startEditing });
      if (editing) { if (moved) scheduleReveal(); renderForm(entry); }
      return;
    }
    if (!view.editButton) {
      const button = element('button', 'message-copy message-edit'); button.type = 'button'; button.innerHTML = EDIT_ICON;
      button.title = '编辑消息'; button.setAttribute('aria-label', '编辑消息');
      button.addEventListener('click', startEditing);
      view.editButton = button; view.actions.element.append(button);
    }
    view.editButton.hidden = hidden;
    view.actions.element.hidden = !view.actions.hasText && view.editButton.hidden;
    if (editing) {
      const form = formFor(entry).element;
      if (form.parentElement !== view.element) { view.element.append(form); scheduleReveal(); }
      view.actions.element.hidden = true; renderForm(entry);
    }
  }
  function syncContext() {
    const value = context(), entry = entries.get(value.threadId), host = $('message-edit-recovery');
    host.hidden = !entry;
    if (entry) {
      const view = formFor(entry);
      if (!view.element.isConnected) host.replaceChildren(view.element);
      host.hidden = view.element.parentElement !== host;
      renderForm(entry);
      const key = `${value.threadId}:${value.generation}`;
      if (entry.phase === 'unknown' && !entry.checking && entry.autoKey !== key && available()) { entry.autoKey = key; reconcile(entry); }
    }
  }
  return { updateItem, syncContext, pending: id => entries.has(id),
    reconcile: id => { const entry = entries.get(id); if (entry) return reconcile(entry); } };
}
