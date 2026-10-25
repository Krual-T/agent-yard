import { queuedDraft } from './queued-draft.mjs';

const STORAGE = 'agents:queue-edits';
const validId = value => typeof value === 'string' && Boolean(value.trim());

export function createQueueEditor({ $, api, context, snapshotDraft, restoreDraft, onChange, showNotice, afterMutation, actionHistory, attachments, storage = () => sessionStorage }) {
  const edits = new Map();
  let restoringImages = Boolean(attachments), metadataSaved = true;
  const portableDraft = draft => draft && ({ text: draft.text, files: draft.files, ...(draft.pastedTexts ? { pastedTexts: draft.pastedTexts } : {}),
    ...(draft.selectedTexts ? { selectedTexts: draft.selectedTexts } : {}),
    ...(draft.imageStorageKey ? { imageStorageKey: draft.imageStorageKey } : {}),
    images: { scope: draft.images.scope, items: [] }, imageCount: draft.images.items.length || draft.imageCount || 0 });
  function encode(entry) {
    if (!entry) return null;
    const { id, threadId, phase, retainedCount, before, previous } = entry;
    return { id, threadId, phase, retainedCount, before: portableDraft(before), undoDraft: portableDraft(entry.undoDraft),
      applyUndoDraft: entry.applyUndoDraft, clientUserMessageId: entry.clientUserMessageId,
      submitDraft: portableDraft(entry.submitDraft), previous: encode(previous) };
  }
  function decode(value) {
    if (!validId(value?.id) || !validId(value.threadId) || typeof value.before?.text !== 'string'
      || !Array.isArray(value.before.files?.items) || !['taking', 'editing', 'restoring', 'unknown-take', 'unknown-restore', 'unknown-submit'].includes(value.phase)) return null;
    return { ...value, before: { text: value.before.text, files: value.before.files, ...(value.before.pastedTexts ? { pastedTexts: value.before.pastedTexts } : {}),
      ...(value.before.selectedTexts ? { selectedTexts: value.before.selectedTexts } : {}), imageCount: value.before.imageCount || 0,
      ...(value.before.imageStorageKey ? { imageStorageKey: value.before.imageStorageKey } : {}),
      images: { scope: value.threadId, items: [] } }, previous: decode(value.previous), needsCheck: true };
  }
  try {
    const saved = JSON.parse(storage().getItem(STORAGE) || '[]');
    if (Array.isArray(saved)) for (const value of saved) { const entry = decode(value); if (entry) edits.set(entry.threadId, entry); }
  } catch { /* Drafts and the current page remain usable without storage. */ }
  const current = () => edits.get(context().threadId);
  const ready = () => { const c = context(); return !restoringImages && c.connected && !c.loading && !c.busy && !c.archived && !c.submissionPending && c.supported; };
  const endpoint = entry => `/api/threads/${encodeURIComponent(entry.threadId)}/queue-edits/${encodeURIComponent(entry.id)}`;
  function history(entry, result) {
    entry.receipt = result;
    if (!actionHistory || !context().historySupported) return;
    if (entry.history) { actionHistory.update(entry.history, result); return; }
    if (!['editing', 'pending', 'unknown'].includes(result.status)) return;
    entry.history = actionHistory.add({ id: entry.id, threadId: entry.threadId, undoStatus: 'editing',
      undoLabel: '正在编辑待发消息', redoLabel: '待发消息已放回队列',
      async transition(side, revision) {
        if (side === 'redo') return redo(entry, revision);
        if (!isCurrent(entry)) return { status: 'unavailable' };
        await undo(entry, { revision, fromHistory: true });
        return entry.receipt;
      },
      async check() { await reconcile(entry); return entry.receipt; },
    }, result);
  }
  function save() {
    try { storage().setItem(STORAGE, JSON.stringify([...edits.values()].map(encode))); metadataSaved = true; }
    catch { metadataSaved = false; }
  }
  function changed() { save(); render(); onChange?.(); }
  function captureDraft(entry, field) {
    const draft = snapshotDraft(entry.threadId);
    const previousKey = entry[field]?.imageStorageKey;
    if (attachments && draft.images.items.length) {
      draft.imageStorageKey = `${STORAGE}:${entry.id}:${field}`;
      attachments.restore({ scope: draft.imageStorageKey, items: draft.images.items });
    } else if (previousKey) attachments?.restore({ scope: previousKey, items: [] });
    entry[field] = draft;
    return draft;
  }
  function previous(entry) {
    if (entry.previous) edits.set(entry.threadId, entry.previous); else edits.delete(entry.threadId);
    for (const field of ['before', 'undoDraft', 'submitDraft']) {
      const key = entry[field]?.imageStorageKey;
      if (key) attachments?.restore({ scope: key, items: [] });
    }
  }
  const isCurrent = entry => edits.get(entry.threadId) === entry;
  function sameDraft(entry, draft) {
    const comparable = value => ({ text: value.text, images: value.images, files: value.files, selectedTexts: value.selectedTexts,
      pastedTexts: value.pastedTexts && { scope: value.pastedTexts.scope, items: value.pastedTexts.items.map(({ id, attachmentId }) => ({ id, attachmentId })) } });
    return JSON.stringify(comparable(snapshotDraft(entry.threadId))) === JSON.stringify(comparable(draft));
  }
  function uncertain(entry, operation, error) {
    entry.phase = `unknown-${operation}`; entry.error = `${operation === 'take' ? '取回' : operation === 'submit' ? '发送' : '恢复'}结果待确认，草稿已保留。${error?.message || ''}`;
    if (entry.history) history(entry, { status: 'unknown' });
    changed();
  }
  function validate(entry, result, status) {
    if (result?.id !== entry.id || result.status !== status || status === 'editing' && !Array.isArray(result.queuedSubmission?.input)) {
      throw Object.assign(new Error('编辑回执不完整，请先核对。'), { uncertain: true });
    }
    return result;
  }
  function render() {
    const entry = current();
    $('queue-edit-status').hidden = !entry;
    $('queue-edit-message').textContent = !entry ? '' : restoringImages ? '正在恢复编辑草稿…' : entry.error || (entry.needsCheck || entry.checking ? '正在核对待发消息…'
      : entry.phase === 'taking' ? '正在取回待发消息…' : entry.phase === 'restoring' ? '正在恢复待发消息…'
        : `正在编辑待发消息${entry.retainedCount ? ` · 保留 ${entry.retainedCount} 项原始上下文` : ''}`);
    $('undo-queue-edit').hidden = !entry || entry.phase !== 'editing';
    $('undo-queue-edit').disabled = !ready() || Boolean(entry?.checking || entry?.needsCheck);
    $('check-queue-edit').hidden = !entry || !entry.phase.startsWith('unknown') && !entry.needsCheck;
    $('check-queue-edit').disabled = !ready() || Boolean(entry?.checking);
  }
  async function finishTake(entry, result, { recovering = false } = {}) {
    if (!isCurrent(entry)) return;
    validate(entry, result, 'editing');
    entry.phase = 'editing'; entry.error = ''; entry.needsCheck = false;
    const draft = queuedDraft(result.queuedSubmission.input);
    entry.retainedCount = draft.retained.length;
    if (context().threadId !== entry.threadId || !sameDraft(entry, entry.before)) {
      actionHistory?.discard(entry.history); entry.history = null;
      if (await undo(entry, { applyDraft: false })) showNotice('输入或会话已变化，原待发消息已放回队列。');
      return;
    }
    restoreDraft(entry.threadId, { text: draft.text,
      files: { scope: entry.threadId, items: draft.files.map(file => ({ ...file, id: crypto.randomUUID() })) },
      ...(draft.pastedTexts || entry.before.pastedTexts ? { pastedTexts: { scope: entry.threadId, items: (draft.pastedTexts || []).map(file => ({ ...file, id: crypto.randomUUID() })) } } : {}),
      ...(draft.selectedTexts || entry.before.selectedTexts ? { selectedTexts: { scope: entry.threadId, items: (draft.selectedTexts || []).map(value => ({ ...value, id: crypto.randomUUID() })) } } : {}),
      images: { scope: entry.threadId, items: draft.images.map(image => ({ ...image, id: crypto.randomUUID() })) } }, { focus: !recovering });
    history(entry, result);
    changed();
  }
  async function take(item) {
    const c = context();
    if (!ready() || c.canEdit === false || pending(c.threadId) || item.editable === false) return;
    const entry = { id: crypto.randomUUID(), threadId: c.threadId, phase: 'taking', previous: current() };
    captureDraft(entry, 'before');
    edits.set(entry.threadId, entry); history(entry, { status: 'pending' }); changed();
    try {
      const result = await api(`/api/threads/${encodeURIComponent(entry.threadId)}/queue/${encodeURIComponent(item.id)}/edit`, {
        body: { editId: entry.id, clientUserMessageId: item.clientUserMessageId, input: item.input } });
      await finishTake(entry, result);
    } catch (error) {
      if (error.uncertain) { uncertain(entry, 'take', error); history(entry, { status: 'unknown' }); }
      else { previous(entry); actionHistory?.discard(entry.history); changed(); showNotice(`取回失败：${error.message}`); }
    } finally { afterMutation?.(entry.threadId); }
  }
  function finishUndo(entry, result, draft, applyDraft) {
    if (!isCurrent(entry)) return;
    validate(entry, result, 'restored');
    if (applyDraft && sameDraft(entry, draft)) {
      restoreDraft(entry.threadId, entry.before, { focus: false });
      if (entry.before.imageCount > entry.before.images.items.length) showNotice('原文字和文件草稿已恢复，部分图片未能恢复，请重新添加。');
    }
    previous(entry); history(entry, result); changed();
    if (result.positionError) showNotice(result.positionError);
  }
  async function undo(entry = current(), { applyDraft = true, revision, fromHistory = false } = {}) {
    if (restoringImages || !entry || entry.phase !== 'editing' || entry.checking || entry.needsCheck || !isCurrent(entry) || !context().connected) return;
    const draft = captureDraft(entry, 'undoDraft');
    entry.applyUndoDraft = applyDraft;
    entry.phase = 'restoring'; entry.error = ''; changed();
    try {
      const result = await api(endpoint(entry) + '/restore', { body: revision == null ? {} : { revision } });
      if (fromHistory && result.status !== 'restored' && result.status !== 'unknown') {
        entry.phase = 'editing'; history(entry, result); changed(); return false;
      }
      finishUndo(entry, result, draft, applyDraft); return true;
    }
    catch (error) {
      if (error.uncertain) uncertain(entry, 'restore', error);
      else { entry.phase = 'editing'; entry.error = `恢复失败：${error.message}`; changed(); }
      if (fromHistory) throw error;
      return false;
    } finally { afterMutation?.(entry.threadId); }
  }
  async function redo(entry, revision) {
    if (!ready() || pending(entry.threadId)) throw new Error('请先完成当前操作。');
    captureDraft(entry, 'before'); entry.previous = current();
    entry.phase = 'taking'; entry.needsCheck = false; entry.error = ''; edits.set(entry.threadId, entry); changed();
    try {
      const result = await api(endpoint(entry) + '/redo', { body: { revision } });
      if (result.status === 'editing') await finishTake(entry, result);
      else { if (isCurrent(entry)) previous(entry); history(entry, result); changed(); }
      return entry.receipt;
    } catch (error) {
      if (error.uncertain) uncertain(entry, 'take', error);
      else { if (isCurrent(entry)) previous(entry); changed(); }
      throw error;
    } finally { afterMutation?.(entry.threadId); }
  }
  async function reconcile(entry = current()) {
    if (!entry || entry.checking || !ready()) return;
    const priorPhase = entry.phase;
    entry.checking = true; entry.autoChecked = true; render(); onChange?.();
    try {
      const result = await api(endpoint(entry));
      if (!isCurrent(entry)) return;
      if (!result || result.status !== 'unknown' && result.id !== entry.id) throw new Error('编辑回执不完整，请重新核对。');
      entry.checking = false;
      if (result.status === 'editing' && ['taking', 'unknown-take'].includes(priorPhase)) await finishTake(entry, result, { recovering: true });
      else if (result.status === 'editing' && ['editing', 'restoring', 'unknown-restore'].includes(priorPhase)) {
        validate(entry, result, 'editing'); entry.phase = 'editing'; entry.needsCheck = false; entry.error = ''; changed();
      }
      else if (result.status === 'restored') finishUndo(entry, result, entry.undoDraft, Boolean(entry.undoDraft) && entry.applyUndoDraft !== false);
      else if (result.status === 'submitted') submitted(entry.threadId, entry.id);
      else if (result.status === 'rejected') { previous(entry); actionHistory?.discard(entry.history); changed(); }
      else { uncertain(entry, result.operation === 'submit' || priorPhase === 'unknown-submit' ? 'submit' : priorPhase.includes('restore') ? 'restore' : 'take'); entry.needsCheck = false; changed(); }
      if (entry.history && result.status !== 'submitted' && result.status !== 'rejected') history(entry, result);
    } catch (error) { if (isCurrent(entry)) { entry.error = `核对失败：${error.message}`; entry.needsCheck = true; } }
    finally { entry.checking = false; if (isCurrent(entry)) changed(); afterMutation?.(entry.threadId); }
  }
  function submitted(id, editId, clearSentDraft) {
    if (restoringImages) { attachments.whenRestored.then(() => submitted(id, editId, clearSentDraft)); return; }
    const entry = edits.get(id);
    if (entry?.id !== editId) { clearSentDraft?.(); return; }
    actionHistory?.discard(entry.history);
    // A second take temporarily replaces the first edit. Return to that draft
    // after submission so the first removed queue item remains recoverable.
    const restorePrevious = entry.previous && entry.submitDraft && sameDraft(entry, entry.submitDraft);
    clearSentDraft?.();
    if (restorePrevious) {
      restoreDraft(id, entry.before, { focus: false });
      if (entry.before.imageCount > entry.before.images.items.length) showNotice('原文字和文件草稿已恢复，部分图片未能恢复，请重新添加。');
    }
    previous(entry); changed();
  }
  function pending(id) { const entry = edits.get(id); return Boolean(entry && (restoringImages || entry.phase !== 'editing' || entry.checking || entry.needsCheck)); }
  $('undo-queue-edit').addEventListener('click', () => { if (ready()) undo(); });
  $('check-queue-edit').addEventListener('click', () => reconcile());
  window.addEventListener('beforeunload', event => {
    const hasImages = entry => Boolean(entry && (['before', 'undoDraft', 'submitDraft'].some(field =>
      entry[field]?.images?.items.length || restoringImages && entry[field]?.imageCount) || hasImages(entry.previous)));
    if ((!attachments || restoringImages || !metadataSaved) && [...edits.values()].some(hasImages)) { event.preventDefault(); event.returnValue = ''; }
  });
  if (attachments) attachments.whenRestored.then(() => {
    function hydrate(entry) {
      if (!entry) return;
      for (const field of ['before', 'undoDraft', 'submitDraft']) {
        const draft = entry[field];
        if (draft?.imageStorageKey) draft.images = { scope: entry.threadId, items: attachments.snapshot(draft.imageStorageKey).items };
      }
      hydrate(entry.previous);
    }
    for (const entry of edits.values()) hydrate(entry);
    restoringImages = false; render(); onChange?.();
  });
  return { take, undo, pending,
    submission(id) { const entry = edits.get(id); return entry?.phase === 'editing' ? { editId: entry.id, retainedCount: entry.retainedCount || 0 } : null; },
    submitted,
    submitting(id, editId, clientUserMessageId) {
      const entry = edits.get(id);
      if (entry?.id === editId) { entry.clientUserMessageId = clientUserMessageId; captureDraft(entry, 'submitDraft'); save(); }
    },
    accepted(id, clientUserMessageId) { const entry = edits.get(id); if (entry?.clientUserMessageId === clientUserMessageId) submitted(id, entry.id); },
    syncContext() { render(); if (current()?.needsCheck && !current().autoChecked && !current().checking && ready()) reconcile(); },
  };
}
