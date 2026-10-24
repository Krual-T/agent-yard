import { parseFileReferenceMessage } from './file-references.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createSessionActions({ $, api, context, showNotice, onFork, applyTurn, setFollowUpQueueMode, onResumeQueue }) {
  let scope = '', connected = false, generation = 0, queueVersion = 0, observedTurnId;
  let queue = [], queueCursor = null, queueError = '', queueLoading = false, queueLoaded = false;
  let queueController, modesController, queueWriting = false, modesLoading = false, modesLoaded = false;
  let modes = [], modeError = '', mode = null, observedMode;
  let editTarget, editBusy = false, editUncertain = false, forkTarget, forkBusy = false, forkUncertain = false;
  const uncertainQueues = new Map();
  function uncertainFor(id = context().threadId) {
    if (!uncertainQueues.has(id)) uncertainQueues.set(id, new Set());
    return uncertainQueues.get(id);
  }
  const key = () => context().threadId || `project:${context().cwd}`;
  const endpoint = id => `/api/threads/${encodeURIComponent(id)}/queue`;
  const ready = () => context().connected && !context().busy && !context().loading && !context().archived;

  function saveMode() { try { if (mode) sessionStorage.setItem(`agents:mode:${key()}`, mode); else sessionStorage.removeItem(`agents:mode:${key()}`); } catch {} }

  function setMode(value) {
    mode = ['plan', 'default'].includes(value) ? value : null; saveMode(); syncControls();
  }

  function syncControls() {
    const current = context();
    $('collaboration-mode').value = mode || 'inherit';
    $('collaboration-mode').disabled = !ready() || Boolean(current.turnId) || modesLoading || !modesLoaded || !modes.length;
    $('collaboration-mode').title = current.turnId ? '本轮结束后可切换模式' : mode === 'plan' ? '先讨论并制定计划' : '直接处理任务';
    $('mode-retry').hidden = !modeError;
    $('mode-retry').title = modeError;
    $('mode-retry').disabled = modesLoading || !current.connected;
    $('submission-kind').hidden = !current.turnId;
    $('submission-kind').disabled = !ready();
    $('submission-kind').value = current.followUpQueueMode === 'steer' ? 'steer' : 'queue';
    $('queue-hint').textContent = current.turnId ? '本轮结束后依次发送' : '点击 ▶ 继续发送';
    const paused = queue.length > 0 && !current.turnId && current.latestTurnStatus === 'interrupted';
    $('queue-paused').hidden = !paused;
    $('queue-heading').hidden = paused;
    $('resume-queue').disabled = !ready() || queueWriting || queueLoading || Boolean(current.submissionPending)
      || current.resumeSupported !== true || uncertainFor(current.threadId).has(queue[0]?.id);
    $('resume-queue').title = current.resumeSupported === true ? '从第一条待发消息继续' : '更新工作台服务后可继续队列';
    const queued = Boolean(current.turnId && $('submission-kind').value !== 'steer');
    if (current.turnId) {
      $('send').setAttribute('aria-label', queued ? '排队发送消息' : '立即补充当前任务');
      $('send-icon').textContent = queued ? '⇥' : '↳';
      $('composer-hint').textContent = `${queued ? '本轮结束后发送' : '立即补充当前任务'} · ${current.sendHint}`;
    }
    for (const button of $('queue-list').querySelectorAll('button')) {
      button.disabled = !ready() || queueWriting || button.dataset.blocked === 'true' || Boolean(current.submissionPending && button.dataset.submission === 'true');
    }
    for (const button of document.querySelectorAll('.implement-plan')) button.disabled = !ready() || Boolean(current.turnId) || Boolean(current.submissionPending) || button.dataset.blocked === 'true';
  }

  async function loadModes() {
    modesController?.abort(); const controller = new AbortController(); modesController = controller;
    modesLoading = true; modeError = ''; syncControls();
    try {
      const result = await api('/api/collaboration-modes', { signal: controller.signal });
      if (controller.signal.aborted) return;
      modes = (result.modes || []).filter(item => item.mode === 'default' || item.mode === 'plan');
      if (!modes.length) modeError = '当前 Codex 未提供对话模式，可以稍后重试。';
      modesLoaded = true;
      const inherit = node('option', '', '沿用模式'); inherit.value = 'inherit';
      $('collaboration-mode').replaceChildren(inherit, ...modes.map(item => {
        const option = node('option', '', item.mode === 'plan' ? '计划' : '默认'); option.value = item.mode; return option;
      }));
      if (mode && !modes.some(item => item.mode === mode)) mode = null;
    } catch (error) { if (!controller.signal.aborted) modeError = `模式暂不可用：${error.message}`; }
    finally { if (modesController === controller) { modesLoading = false; syncControls(); } }
  }

  function syncContext() {
    const current = context(), next = key();
    const reconnected = current.connected && !connected;
    connected = current.connected;
    if (!connected) { modesController?.abort(); queueController?.abort(); }
    const changed = next !== scope;
    if (changed) {
      scope = next; generation++; queueController?.abort(); queueVersion++;
      queue = []; queueCursor = null; queueError = ''; queueLoading = false; queueLoaded = false;
      observedMode = current.collaborationMode;
      try { mode = sessionStorage.getItem(`agents:mode:${next}`) || current.collaborationMode || null; } catch { mode = current.collaborationMode || null; }
      if (!['default', 'plan'].includes(mode)) mode = null;
      renderQueue();
    } else if (current.collaborationMode && observedMode !== current.collaborationMode) {
      const initialMode = observedMode === undefined;
      observedMode = current.collaborationMode;
      if (!initialMode || !mode) setMode(observedMode);
    }
    if (observedTurnId !== current.turnId) { observedTurnId = current.turnId; renderQueue(); }
    if (reconnected) { loadModes(); if (current.threadId && !changed) refreshQueue(); }
    if (current.threadId && connected && !current.loading && !current.archived && !queueLoaded) refreshQueue();
    syncControls();
  }

  function queueButton(label, symbol, action, blocked = false) {
    const button = node('button', 'queue-action', symbol);
    button.type = 'button'; button.title = label; button.setAttribute('aria-label', label);
    button.dataset.blocked = String(blocked); button.addEventListener('click', action);
    return button;
  }

  function renderQueue() {
    const current = context();
    const uncertainItems = uncertainFor(current.threadId);
    $('queue-panel').hidden = !queue.length && !queueError;
    $('queue-count').textContent = String(queue.length);
    $('queue-error').textContent = queueError;
    $('queue-error').hidden = !queueError;
    $('queue-retry').hidden = !queueError;
    $('queue-more').hidden = !queueCursor;
    $('queue-more').disabled = queueLoading;
    $('queue-more').textContent = queueLoading ? '正在读取…' : '加载更多待发送消息';
    $('queue-list').replaceChildren(...queue.map((item, index) => {
      const row = node('li', 'queued-message'); row.dataset.queueId = item.id;
      const original = item.text || inputText(item.input), fileContext = parseFileReferenceMessage(original);
      const text = node('span', 'queued-message-text', (fileContext?.text ?? original) || fileContext?.files.map(file => file.name).join('、') || '附件消息');
      const attachments = (item.input || []).filter(input => input.type !== 'text').length + (fileContext?.files.length || 0);
      text.title = (fileContext?.text ?? original) + (fileContext ? `\n${fileContext.files.map(file => file.path).join('\n')}` : '') + (attachments ? `\n附带 ${attachments} 项上下文` : '');
      const actions = node('span', 'queue-actions');
      const blocked = uncertainItems.has(item.id);
      if (blocked) { row.classList.add('queue-uncertain'); text.title = `操作结果待核对\n${text.title}`; row.append(node('small', 'queue-attachments', '待核对')); }
      const sendNow = queueButton(current.turnId ? '立即补充这条消息' : '立即发送这条消息', current.turnId ? '↳' : '▶', () => start(item), blocked);
      sendNow.dataset.submission = 'true';
      actions.append(
        queueButton('编辑待发送消息', '✎', () => openEdit(item), item.editable === false || blocked),
        queueButton('上移待发送消息', '↑', () => reorder(index, -1), index === 0 || Boolean(queueCursor) || blocked),
        queueButton('下移待发送消息', '↓', () => reorder(index, 1), index === queue.length - 1 || Boolean(queueCursor) || blocked),
        sendNow,
        queueButton('删除待发送消息', '×', () => remove(item)),
      );
      row.append(text); if (attachments) row.append(node('small', 'queue-attachments', `+${attachments}`));
      row.append(actions); return row;
    }));
    syncControls();
  }

  async function refreshQueue({ more = false } = {}) {
    const id = context().threadId;
    if (!id || !context().connected || context().loading || context().archived || more && (!queueCursor || queueLoading)) return;
    queueController?.abort(); const controller = new AbortController(); queueController = controller;
    const version = ++queueVersion, rootVersion = generation;
    queueLoading = true; queueLoaded = true;
    try {
      const query = new URLSearchParams({ limit: '5' }); if (more) query.set('cursor', queueCursor);
      const result = await api(`${endpoint(id)}?${query}`, { signal: controller.signal });
      if (controller.signal.aborted || version !== queueVersion || rootVersion !== generation) return;
      queue = more ? [...new Map([...queue, ...(result.data || [])].map(item => [item.id, item])).values()] : result.data || [];
      queueCursor = result.nextCursor || null; queueError = '';
      if (!queueCursor) for (const itemId of uncertainFor(id)) if (!queue.some(item => item.id === itemId)) uncertainFor(id).delete(itemId);
    } catch (error) {
      if (controller.signal.aborted || version !== queueVersion || rootVersion !== generation) return;
      queueError = `待发送消息读取失败：${error.message}`;
    } finally { if (version === queueVersion && rootVersion === generation) { queueLoading = false; renderQueue(); } }
  }

  async function mutate(action, item) {
    if (queueWriting || !ready()) return false;
    const rootVersion = generation, threadId = context().threadId;
    queueWriting = true; queueError = ''; renderQueue();
    try {
      await action();
      if (rootVersion === generation) await refreshQueue();
      return true;
    } catch (error) {
      if (item && error.uncertain) uncertainFor(threadId).add(item.id);
      if (rootVersion === generation) {
        await refreshQueue();
        queueError = error.uncertain ? `操作结果待核对，请先检查这条消息：${error.message}` : error.message;
      } else showNotice(error.message);
      return false;
    } finally { queueWriting = false; renderQueue(); }
  }

  function remove(item) {
    const id = context().threadId;
    return mutate(() => api(`${endpoint(id)}/${encodeURIComponent(item.id)}`, { method: 'DELETE', body: {} }), item);
  }

  function reorder(index, offset) {
    const ids = queue.map(item => item.id); [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    const id = context().threadId;
    return mutate(() => api(`${endpoint(id)}/reorder`, { body: { queuedSubmissionIds: ids } }));
  }

  function start(item) {
    const current = context();
    if (current.submissionPending) return;
    return mutate(async () => {
      const result = await api(current.turnId ? `${endpoint(current.threadId)}/${encodeURIComponent(item.id)}/steer` : `${endpoint(current.threadId)}/start`,
        { body: current.turnId ? { turnId: current.turnId } : { queuedSubmissionId: item.id } });
      if (result.turn) applyTurn(current.threadId, result);
      if (result.deferred && result.reason === 'compact') showNotice('正在压缩上下文，这条消息仍在队列中。');
    }, item);
  }

  function resumeQueue() {
    const current = context(), first = queue[0];
    if (!first || current.turnId || current.latestTurnStatus !== 'interrupted' || current.submissionPending
      || current.resumeSupported !== true || queueLoading || uncertainFor(current.threadId).has(first.id)) return;
    return mutate(() => onResumeQueue(first), first);
  }

  function openEdit(item) {
    const original = item.text || inputText(item.input), fileContext = parseFileReferenceMessage(original);
    editTarget = { threadId: context().threadId, item, prefix: fileContext ? original.slice(0, -fileContext.text.length - 1) : null };
    editUncertain = false; $('save-queue-edit').disabled = false;
    $('queue-edit-input').value = fileContext?.text ?? original; $('queue-edit-input').required = !fileContext;
    $('queue-edit-files').hidden = !fileContext;
    $('queue-edit-files').textContent = fileContext ? `引用文件：${fileContext.files.map(file => file.name).join('、')}` : '';
    $('queue-edit-error').hidden = true;
    $('queue-edit-dialog').showModal(); $('queue-edit-input').focus();
  }

  async function edit(event) {
    event.preventDefault(); if (editBusy || editUncertain || !editTarget) return;
    const request = $('queue-edit-input').value.trim(); if (!request && editTarget.prefix === null) return;
    const text = editTarget.prefix === null ? request : `${editTarget.prefix}${request}\n`;
    editBusy = true; $('save-queue-edit').disabled = true;
    const target = editTarget;
    try {
      await api(`${endpoint(target.threadId)}/${encodeURIComponent(target.item.id)}`, { method: 'PATCH', body: { text } });
      $('queue-edit-dialog').close(); if (context().threadId === target.threadId) await refreshQueue();
    } catch (error) {
      $('queue-edit-error').textContent = error.uncertain ? `保存结果待核对：${error.message}` : error.message;
      $('queue-edit-error').hidden = false;
      if (error.uncertain) { editUncertain = true; uncertainFor(target.threadId).add(target.item.id); if (context().threadId === target.threadId) await refreshQueue(); }
    } finally { editBusy = false; $('save-queue-edit').disabled = editUncertain; }
  }

  function fork(thread, lastTurnId) {
    if (!thread?.id) return;
    forkTarget = { thread, lastTurnId, version: context().selectionVersion };
    forkUncertain = false; $('confirm-fork').disabled = false;
    $('fork-description').textContent = `${lastTurnId ? '保留到这一轮的记录' : '保留当前已有记录'}，在“${thread.cwd?.split('/').at(-1) || '原项目'}”中创建独立对话。`;
    $('fork-error').hidden = true; $('fork-dialog').showModal();
  }

  async function confirmFork() {
    if (forkBusy || !forkTarget) return;
    forkBusy = true; $('confirm-fork').disabled = true;
    const target = forkTarget;
    try {
      const result = await api(`/api/threads/${encodeURIComponent(target.thread.id)}/fork`, { body: target.lastTurnId ? { lastTurnId: target.lastTurnId } : {} });
      $('fork-dialog').close(); await onFork(result.thread, target.version);
    } catch (error) { forkUncertain = Boolean(error.uncertain); $('fork-error').textContent = error.uncertain ? `分叉结果待确认，请先检查会话列表：${error.message}` : error.message; $('fork-error').hidden = false; }
    finally { forkBusy = false; $('confirm-fork').disabled = forkUncertain; }
  }

  $('collaboration-mode').addEventListener('change', () => setMode($('collaboration-mode').value));
  $('mode-retry').addEventListener('click', loadModes);
  $('submission-kind').addEventListener('change', () => { setFollowUpQueueMode?.($('submission-kind').value); syncControls(); });
  $('queue-retry').addEventListener('click', () => refreshQueue());
  $('queue-more').addEventListener('click', () => refreshQueue({ more: true }));
  $('resume-queue').addEventListener('click', resumeQueue);
  $('queue-edit-form').addEventListener('submit', edit);
  for (const id of ['close-queue-edit', 'cancel-queue-edit']) $(id).addEventListener('click', () => { if (!editBusy) $('queue-edit-dialog').close(); });
  $('queue-edit-dialog').addEventListener('cancel', event => { if (editBusy) event.preventDefault(); });
  for (const id of ['close-fork', 'cancel-fork']) $(id).addEventListener('click', () => { if (!forkBusy) $('fork-dialog').close(); });
  $('fork-dialog').addEventListener('cancel', event => { if (forkBusy) event.preventDefault(); });
  $('confirm-fork').addEventListener('click', confirmFork);
  return {
    syncContext, fork, refreshQueue, setMode,
    submission: () => ({ queued: Boolean(context().turnId && $('submission-kind').value !== 'steer'), mode: modesLoaded && modes.length ? mode : null }),
    handleCommand(text) { if (!['/plan', '/plan-mode'].includes(text) || !ready() || context().turnId || !modes.some(item => item.mode === 'plan')) return false; setMode(mode === 'plan' ? 'default' : 'plan'); return true; },
    afterSubmission(id) { if (id === context().threadId) refreshQueue(); },
    handleEvent(message) { if (message.method === 'thread/queue/changed' && message.params?.threadId === context().threadId) refreshQueue(); },
  };
}

function inputText(input) { return (input || []).filter(item => item.type === 'text').map(item => item.text).join('\n'); }
