import { nextGoalStatus } from './state.mjs';

const KEY = 'agents:goal-actions';
const EDITORS = 'agents:goal-editors', MODES = 'agents:goal-modes';
const labels = { active: '目标进行中', paused: '目标已暂停', blocked: '目标受阻', usageLimited: '使用受限', budgetLimited: '目标预算已用完', complete: '目标已达成' };
const validGoal = (goal, id) => goal && goal.threadId === id && Object.hasOwn(labels, goal.status)
  && typeof goal.objective === 'string' && Boolean(goal.objective.trim()) && Number.isFinite(goal.createdAt);
const expectedGoal = goal => goal ? { objective: goal.objective, createdAt: goal.createdAt, status: goal.status } : null;
const fileBacked = objective => objective?.startsWith('Read the Codex goal objective file at ') && objective.endsWith(' before continuing.');

export function createGoalControl({ $, api, context, apply, onChange, afterMutation, pane, onAccepted, onEnterMode, storage = globalThis.sessionStorage }) {
  const entries = new Map(), errors = new Map(), editors = new Map(), modes = new Set(), messages = new Map();
  let confirmation;
  try {
    const saved = JSON.parse(storage?.getItem(KEY) || '[]');
    if (Array.isArray(saved)) for (const entry of saved) {
      if (typeof entry?.threadId !== 'string' || !entry.threadId) continue;
      const expectedValid = entry.expectedGoal === null || typeof entry.expectedGoal?.objective === 'string' && Number.isFinite(entry.expectedGoal.createdAt);
      if (expectedValid && (entry.action === 'set' && typeof entry.objective === 'string' && (entry.objective.trim() || entry.attachmentId)
        || entry.action === 'clear' && entry.expectedGoal
        || !entry.action && nextGoalStatus(entry.expectedGoal?.status) === entry.status)) entries.set(entry.threadId, { ...entry, phase: 'unknown' });
    }
  } catch { /* The current page remains usable without session storage. */ }
  try {
    const saved = JSON.parse(storage?.getItem(EDITORS) || '[]');
    if (Array.isArray(saved)) for (const [id, editor] of saved) if (typeof id === 'string' && typeof editor?.draft === 'string'
      && typeof editor.savedObjective === 'string' && typeof editor.sourceObjective === 'string' && Number.isFinite(editor.createdAt)) editors.set(id, editor);
    const savedModes = JSON.parse(storage?.getItem(MODES) || '[]');
    if (Array.isArray(savedModes)) for (const key of savedModes) if (typeof key === 'string') modes.add(key);
  } catch { /* Retain drafts in memory when storage is unavailable. */ }
  const endpoint = id => `/api/threads/${encodeURIComponent(id)}/goal`;
  const modeKey = () => context().draftKey || context().threadId || '';
  const ready = c => c.connected && c.managementSupported && !c.loading && !c.busy && !c.archived && !c.state?.goalReadError && !entries.has(c.threadId);
  function persist() {
    try {
      storage?.setItem(KEY, JSON.stringify([...entries.values()].map(({ checking, phase, input, ...entry }) => entry)));
      storage?.setItem(EDITORS, JSON.stringify([...editors].filter(([, editor]) => !editor.loading)));
      storage?.setItem(MODES, JSON.stringify([...modes]));
    } catch {}
  }
  function render() {
    const c = context(), entry = entries.get(c.threadId), goal = c.state?.goal;
    const readError = c.state?.goalReadError, error = errors.get(c.threadId);
    $('task-goal').hidden = !c.threadId || !goal && !entry && !readError;
    $('goal-status').textContent = labels[goal?.status] || '任务目标';
    const editor = editors.get(c.threadId);
    const raw = goal?.objective || entry?.expectedGoal?.objective || entry?.objective || '';
    $('goal-objective').textContent = editor?.sourceObjective === raw ? editor.savedObjective : fileBacked(raw) ? '长目标 · 点击查看' : raw;
    $('goal-objective').title = $('goal-objective').textContent;
    const used = Number.isFinite(goal?.tokensUsed) && goal.tokensUsed >= 0 ? goal.tokensUsed.toLocaleString('zh-CN') : '';
    $('goal-usage').textContent = used ? `${used}${Number.isFinite(goal.tokenBudget) ? ` / ${goal.tokenBudget.toLocaleString('zh-CN')}` : ''} tokens` : '';
    const action = entry?.phase === 'sending' ? entry.status : nextGoalStatus(goal?.status), pausing = action === 'paused';
    const label = pausing ? '暂停目标' : '继续目标';
    $('goal-toggle').hidden = !action;
    $('goal-toggle').disabled = !c.supported || !c.connected || c.loading || c.busy || c.archived || !validGoal(goal, c.threadId) || Boolean(entry) || Boolean(readError);
    $('goal-toggle').setAttribute('aria-label', label);
    $('goal-toggle').setAttribute('aria-busy', String(entry?.phase === 'sending'));
    $('goal-toggle').title = !c.supported ? '更新工作台服务后可操作目标' : pausing ? '暂停目标，当前回合会继续完成' : '继续目标，空闲时持续执行';
    $('goal-pause-icon').hidden = !pausing || entry?.phase === 'sending';
    $('goal-resume-icon').hidden = pausing || entry?.phase === 'sending';
    $('goal-spinner').hidden = entry?.phase !== 'sending';
    $('goal-feedback').hidden = !entry && !error && !readError;
    $('goal-message').textContent = entry?.checking ? '正在核对目标状态…' : entry?.phase === 'sending' ? entry.action === 'set' ? '正在保存目标…' : entry.action === 'clear' ? '正在清除目标…' : pausing ? '正在暂停目标…' : '正在继续目标…'
      : entry ? error || '目标操作结果待确认，请核对后再操作。' : error || (readError ? `目标读取失败：${readError}` : '');
    $('check-goal').hidden = !readError && !error && entry?.phase !== 'unknown';
    $('check-goal').disabled = !c.supported || !c.connected || c.loading || c.busy || Boolean(entry?.checking);
    $('goal-open').disabled = !goal || goal.status === 'complete' || !c.managementSupported || c.loading;
    $('goal-clear').hidden = !c.managementSupported;
    $('goal-clear').disabled = !goal || !ready(c);
    const activeMode = modes.has(modeKey()), draft = submission(c.promptText || '');
    $('goal-mode').hidden = !c.managementSupported && !activeMode;
    $('goal-mode').disabled = !ready(c);
    $('goal-mode').setAttribute('aria-pressed', String(activeMode));
    $('goal-mode').setAttribute('aria-label', activeMode ? '退出目标模式' : '进入目标模式');
    $('goal-mode').title = activeMode ? '退出目标模式，保留草稿' : '设置持续执行的目标（/goal）';
    $('goal-mode').textContent = activeMode ? '◎ 目标 ×' : '◎ 目标';
    $('collaboration-mode').hidden = activeMode;
    $('prompt').placeholder = activeMode ? '描述目标，写清可衡量的完成条件…' : '描述一个任务，或补充当前对话的要求…';
    if (draft) {
      $('submission-kind').hidden = true;
      $('send').type = 'submit';
      $('send').disabled ||= !ready(c) || !(draft.objective.trim() || c.hasAttachments) || Boolean(c.hasAttachments && !c.contextSupported);
      $('send').setAttribute('aria-label', '设置目标');
      $('send-icon').textContent = '↑';
      $('composer-hint').textContent = c.hasAttachments && !c.contextSupported ? '更新工作台服务后可为目标添加附件，草稿已保留' : '空闲时持续执行，直到目标达成';
      $('send').title = $('composer-hint').textContent;
    }
    if (confirmation && (confirmation.id !== c.threadId || confirmation.key !== modeKey()
      || JSON.stringify(confirmation.expectedGoal) !== JSON.stringify(expectedGoal(goal)))) closeConfirmation(false);
    renderEditor(c, editor, entry);
  }
  function changed() { persist(); render(); onChange?.(); }
  function receipt(id, result) {
    if (!Object.hasOwn(result || {}, 'goal') || result.goal !== null && !validGoal(result.goal, id)
      || !Number.isFinite(result.goalEventCursor)) throw Object.assign(new Error('目标回执不完整'), { uncertain: true });
    return result;
  }
  async function check() {
    const c = context(), id = c.threadId, entry = entries.get(id);
    if (!id || !c.connected || !c.supported || c.loading || c.busy || entry?.checking || entry?.phase === 'sending') return;
    if (entry) entry.checking = true;
    render();
    try {
      const result = receipt(id, await api(endpoint(id)));
      if (entries.get(id) !== entry) return;
      apply(id, result);
      if (entry?.action === 'set') {
        const full = receipt(id, await api(endpoint(id) + '?objective=1'));
        if (entries.get(id) !== entry) return;
        apply(id, full);
        if (full.goal && matches(entry, full)) accepted(entry, full);
      }
      entries.delete(id); errors.delete(id);
    } catch (error) { if (entries.get(id) === entry) errors.set(id, `目标核对失败：${error.message}`); }
    finally { if (entry) entry.checking = false; changed(); }
  }
  function accepted(entry, result) {
    if (entry.action !== 'set') return;
    const editor = editors.get(entry.threadId);
    if (editor && entry.editorSource === editor.sourceObjective) Object.assign(editor, {
      draft: entry.objective, savedObjective: entry.objective, sourceObjective: result.goal.objective,
      createdAt: result.goal.createdAt, savedAtMs: Date.now(), error: '',
    });
    if (entry.composer) {
      const transcript = messages.get(entry.threadId) || [];
      const text = `/goal ${result.goal.objective}`, updatedAt = result.goal.updatedAt;
      if (!transcript.some(message => message.text === text && message.updatedAt === updatedAt)) {
        transcript.push({ text, updatedAt, afterTurnId: entry.composer.afterTurnId ?? null }); messages.set(entry.threadId, transcript);
      }
      modes.delete(entry.composer.key); onAccepted?.(entry.threadId, entry.composer);
    }
  }
  function matches(entry, result) {
    return entry.attachmentId ? result.attachmentId === entry.attachmentId && result.contextObjective === entry.objective
      : result.objectiveText === entry.objective;
  }
  async function mutate(entry) {
    const c = context();
    if (!c.connected || !c.managementSupported || entries.has(entry.threadId)) return false;
    entry.phase = 'sending'; entries.set(entry.threadId, entry); errors.delete(entry.threadId); changed();
    let success = false;
    try {
      const body = { action: entry.action, expectedGoal: entry.expectedGoal,
        ...(entry.action === 'set' ? { objective: entry.input?.objective ?? entry.objective, ...entry.input,
          ...(entry.attachmentId ? { attachmentId: entry.attachmentId } : {}) } : {}), ...(entry.composer ? { mode: 'default' } : {}) };
      const result = receipt(entry.threadId, await api(endpoint(entry.threadId), { body }));
      if (entry.action === 'clear' ? result.goal !== null : result.goal?.status !== 'active' || !matches(entry, result)) {
        throw Object.assign(new Error('目标操作结果待确认'), { uncertain: true });
      }
      apply(entry.threadId, result); accepted(entry, result); entries.delete(entry.threadId); success = true;
    } catch (error) {
      if (error.uncertain) entry.phase = 'unknown';
      else { entries.delete(entry.threadId); errors.set(entry.threadId, `目标操作失败：${error.message}`); }
    } finally { changed(); afterMutation?.(entry.threadId); }
    return success;
  }
  function submission(text) {
    const match = /^\/goal(?:\s+([\s\S]*))?$/.exec(text.trim());
    return match || modes.has(modeKey()) ? { objective: match ? match[1] || '' : text.trim() } : null;
  }
  function setMode(value = !modes.has(modeKey())) {
    if (value && !modes.has(modeKey())) onEnterMode?.();
    if (value) modes.add(modeKey()); else modes.delete(modeKey());
    changed();
  }
  function closeConfirmation(confirmed) {
    const pending = confirmation; confirmation = null;
    $('goal-replace-dialog').close?.();
    pending?.resolve(confirmed);
  }
  async function confirmReplacement(objective, hasAttachments = false) {
    const c = context(), goal = c.state?.goal;
    if (!goal || !hasAttachments && goal.objective === objective) return true;
    closeConfirmation(false);
    $('goal-replace-preview').textContent = objective || '使用附件设置新目标';
    return new Promise(resolve => {
      confirmation = { id: c.threadId, key: modeKey(), expectedGoal: expectedGoal(goal), resolve };
      $('goal-replace-dialog').showModal();
    });
  }
  function renderEditor(c, editor, entry) {
    if (editor && c.state?.goalKnown && (!c.state.goal || c.state.goal.status === 'complete')) pane?.closeGoal();
    const stale = editor && c.state?.goal && (c.state.goal.objective !== editor.sourceObjective || c.state.goal.createdAt !== editor.createdAt);
    const pendingOwn = entry?.action === 'set' && entry.editorSource === editor?.sourceObjective;
    const error = editor?.error || (!pendingOwn && stale ? '目标已在其他位置修改。重新载入后可编辑最新目标。' : '');
    $('goal-editor-state').textContent = editor?.loading ? '正在读取目标…' : entry ? entry.phase === 'sending' ? '正在保存…' : '操作结果待确认，请先核对目标状态' : error;
    $('goal-editor-state').hidden = !editor?.loading && !entry && !error;
    $('goal-editor-reload').hidden = !editor?.error && !(stale && !pendingOwn);
    $('goal-editor-reload').disabled = !c.connected || Boolean(entry) || c.loading || Boolean(editor?.loading);
    if (editor && $('goal-editor-text').value !== editor.draft) $('goal-editor-text').value = editor.draft;
    $('goal-editor-text').disabled = !editor || Boolean(editor.loading || editor.error || entry) || !c.managementSupported || Boolean(!pendingOwn && stale);
    const dirty = editor && editor.draft !== editor.savedObjective;
    $('goal-editor-revert').disabled = !dirty || Boolean(entry || editor?.loading);
    $('goal-editor-save').disabled = !editor || !dirty || !editor.draft.trim() || editor.draft.trim() === editor.savedObjective
      || Boolean(editor.loading || editor.error || stale) || !ready(c);
    $('goal-editor-save').textContent = entry?.phase === 'sending' && entry.action === 'set' ? '正在保存…' : '保存';
    const minutes = editor ? Math.max(0, Math.floor((Date.now() - editor.savedAtMs) / 60000)) : 0;
    $('goal-editor-updated').textContent = editor ? minutes ? `${minutes} 分钟前更新` : '刚刚更新' : '';
  }
  async function openEditor({ reload = false } = {}) {
    const c = context(), id = c.threadId, goal = c.state?.goal;
    if (!goal || goal.status === 'complete' || !c.managementSupported || c.loading || entries.has(id)) return;
    let editor = editors.get(id);
    if (!reload && editor && (editor.draft !== editor.savedObjective
      || editor.sourceObjective === goal.objective && editor.createdAt === goal.createdAt)) { pane?.openGoal(); render(); return; }
    editor = { draft: fileBacked(goal.objective) ? '' : goal.objective, savedObjective: fileBacked(goal.objective) ? '' : goal.objective,
      sourceObjective: goal.objective, createdAt: goal.createdAt, savedAtMs: goal.updatedAt * 1000 || Date.now(), loading: fileBacked(goal.objective) };
    editors.set(id, editor); pane?.openGoal(); changed();
    if (!editor.loading) return;
    try {
      const result = receipt(id, await api(endpoint(id) + '?objective=1'));
      if (editors.get(id) !== editor) return;
      if (typeof result.objectiveText !== 'string' || result.goal?.objective !== goal.objective || result.goal.createdAt !== goal.createdAt) throw new Error('目标已变化，请重新载入');
      editor.draft = editor.savedObjective = result.objectiveText;
    } catch (error) { if (editors.get(id) === editor) editor.error = `目标正文读取失败：${error.message}`; }
    finally { editor.loading = false; changed(); }
  }
  async function saveEditor() {
    const c = context(), editor = editors.get(c.threadId), objective = editor?.draft.trim();
    if (!ready(c) || !editor || editor.loading || editor.error || !objective || objective === editor.savedObjective
      || c.state?.goal?.objective !== editor.sourceObjective || c.state.goal.createdAt !== editor.createdAt) return;
    return mutate({ threadId: c.threadId, action: 'set', objective, expectedGoal: expectedGoal(c.state.goal), editorSource: editor.sourceObjective });
  }
  $('goal-open').addEventListener('click', () => openEditor());
  $('goal-clear').addEventListener('click', () => { const c = context(); if (c.state?.goal && ready(c)) return mutate({ threadId: c.threadId, action: 'clear', expectedGoal: expectedGoal(c.state.goal) }); });
  $('goal-mode').addEventListener('click', () => { if (ready(context())) { setMode(); $('prompt').focus?.({ preventScroll: true }); } });
  $('goal-editor-text').addEventListener('input', () => { const editor = editors.get(context().threadId); if (editor) { editor.draft = $('goal-editor-text').value; changed(); } });
  $('goal-editor-revert').addEventListener('click', () => { const editor = editors.get(context().threadId); if (editor && !entries.has(context().threadId)) { editor.draft = editor.savedObjective; changed(); } });
  $('goal-editor-reload').addEventListener('click', () => openEditor({ reload: true }));
  $('goal-editor-save').addEventListener('click', saveEditor);
  $('goal-editor-text').addEventListener('keydown', event => {
    if (!event.defaultPrevented && !event.isComposing && !event.repeat && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') { event.preventDefault(); saveEditor(); }
  });
  $('goal-replace-cancel').addEventListener('click', () => closeConfirmation(false));
  $('goal-replace-confirm').addEventListener('click', () => closeConfirmation(true));
  $('goal-replace-dialog').addEventListener('cancel', event => { event.preventDefault(); closeConfirmation(false); });
  async function change() {
    const c = context(), goal = c.state?.goal, status = nextGoalStatus(goal?.status);
    if (!status || !validGoal(goal, c.threadId) || !c.supported || !c.connected || c.loading || c.busy || c.archived || c.state?.goalReadError || entries.has(c.threadId)) return;
    const entry = { threadId: c.threadId, status, expectedGoal: { objective: goal.objective, createdAt: goal.createdAt, status: goal.status }, phase: 'sending' };
    entries.set(entry.threadId, entry); errors.delete(entry.threadId); changed();
    try {
      const result = receipt(entry.threadId, await api(endpoint(entry.threadId), { body: { status, expectedGoal: entry.expectedGoal } }));
      if (result.goal?.status !== status || result.goal.objective !== entry.expectedGoal.objective || result.goal.createdAt !== entry.expectedGoal.createdAt) {
        throw Object.assign(new Error('目标更新结果待确认'), { uncertain: true });
      }
      apply(entry.threadId, result); entries.delete(entry.threadId);
    } catch (error) {
      if (error.uncertain) entry.phase = 'unknown';
      else { entries.delete(entry.threadId); errors.set(entry.threadId, `目标更新失败：${error.message}`); }
    } finally { changed(); afterMutation?.(entry.threadId); }
  }
  $('goal-toggle').addEventListener('click', change);
  $('check-goal').addEventListener('click', check);
  return { render, change, check, submission, setMode, confirmReplacement, openEditor, saveEditor,
    setObjective: (threadId, objective, expected, composer, input) => mutate({ threadId, action: 'set', objective: objective.trim(), expectedGoal: expectedGoal(expected),
      ...(composer ? { composer } : {}), ...(input ? { input, ...(input.images?.length || input.pastedTexts?.length ? { attachmentId: crypto.randomUUID() } : {}) } : {}) }),
    messages: id => messages.get(id) || [],
    pending: id => entries.get(id) };
}
