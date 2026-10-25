import { parseFileReferenceMessage } from './file-references.mjs';
import { createQueueReorder } from './queue-reorder.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createSessionActions({ $, api, context, showNotice, onFork, applyTurn, setFollowUpQueueMode, onResumeQueue, onEditQueue, actionHistory }) {
  let scope = '', connected = false, generation = 0, queueVersion = 0, observedTurnId;
  let queue = [], queueCursor = null, queueError = '', queueLoading = false, queueLoaded = false;
  let queueController, queueRefresh, modesController, queueWriting = false, modesLoading = false, modesLoaded = false;
  let modes = [], modeError = '', mode = null, observedMode;
  let forkTarget, forkBusy = false, forkUncertain = false;
  const uncertainQueues = new Map();
  function uncertainFor(id = context().threadId) {
    if (!uncertainQueues.has(id)) uncertainQueues.set(id, new Set());
    return uncertainQueues.get(id);
  }
  const key = () => context().threadId || `project:${context().cwd}`;
  const endpoint = id => `/api/threads/${encodeURIComponent(id)}/queue`;
  const ready = () => context().connected && !context().busy && !context().loading && !context().archived;
  const reorderable = () => ready() && !queueWriting && !queueLoading && !queueCursor && !queueError && queue.length > 1
    && !context().submissionPending && queue.every(item => !uncertainFor().has(item.id) && (!item.status || item.status === 'queued'));
  const queueReorder = createQueueReorder({ list: $('queue-list'), scroller: $('queue-panel'), canReorder: reorderable,
    onReorder: reorderTo, announce: text => { $('queue-reorder-status').textContent = text; } });

  function saveMode() { try { if (mode) sessionStorage.setItem(`agents:mode:${key()}`, mode); else sessionStorage.removeItem(`agents:mode:${key()}`); } catch {} }

  function setMode(value) {
    mode = ['plan', 'default'].includes(value) ? value : null; saveMode(); syncControls();
  }

  function syncControls() {
    const current = context();
    queueReorder.sync();
    $('collaboration-mode').value = mode || 'inherit';
    $('collaboration-mode').disabled = !ready() || Boolean(current.turnId) || modesLoading || !modesLoaded || !modes.length;
    $('collaboration-mode').title = current.turnId ? '本轮结束后可切换模式' : mode === 'plan' ? '先讨论并制定计划' : '直接处理任务';
    $('mode-retry').hidden = !modeError;
    $('mode-retry').title = modeError;
    $('mode-retry').disabled = modesLoading || !current.connected;
    $('submission-kind').hidden = !current.turnId;
    $('submission-kind').disabled = !ready() || Boolean(current.editingQueue);
    $('submission-kind').value = current.editingQueue ? 'queue' : current.followUpQueueMode === 'steer' ? 'steer' : 'queue';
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
      $('composer-hint').textContent = current.stopConfirmationVisible ? '再按一次 Esc 停止当前任务'
        : `${queued ? '本轮结束后发送' : '立即补充当前任务'} · ${current.sendHint}`;
      $('send').title = $('composer-hint').textContent;
    }
    for (const button of $('queue-list').querySelectorAll('button')) {
      button.disabled = !ready() || queueWriting || button.dataset.blocked === 'true' || Boolean(current.submissionPending && button.dataset.submission === 'true')
        || button.dataset.edit === 'true' && (current.queueEditingSupported !== true || current.canEditQueue === false || Boolean(current.submissionPending))
        || button.dataset.reorder === 'true' && !reorderable();
    }
    for (const button of document.querySelectorAll('.implement-plan')) button.disabled = !ready() || Boolean(current.turnId) || Boolean(current.submissionPending) || button.dataset.blocked === 'true';
    actionHistory?.sync();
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
    queueReorder.cancel();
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
      const handle = queueButton('拖动排序；方向键上下移动', '⠿', () => {});
      handle.classList.add('queue-drag-handle'); handle.dataset.reorder = 'true';
      handle.setAttribute('aria-label', `调整第 ${index + 1} 条待发送消息的顺序`);
      queueReorder.bind(row, handle); row.append(handle);
      const original = item.text || inputText(item.input), fileContext = parseFileReferenceMessage(original);
      const text = node('span', 'queued-message-text', (fileContext?.text ?? original) || fileContext?.files.map(file => file.name).join('、')
        || fileContext?.pastedTexts?.map(file => file.preview || '粘贴文本').join('、') || (fileContext?.selectedTexts?.length ? '选中文字' : '附件消息'));
      const attachments = (item.input || []).filter(input => input.type !== 'text').length + (fileContext?.files.length || 0) + (fileContext?.pastedTexts?.length || 0) + (fileContext?.selectedTexts?.length || 0);
      text.title = (fileContext?.text ?? original) + (fileContext ? `\n${[...fileContext.files, ...(fileContext.pastedTexts || [])].map(file => file.path).join('\n')}` : '') + (attachments ? `\n附带 ${attachments} 项上下文` : '');
      const actions = node('span', 'queue-actions');
      const blocked = uncertainItems.has(item.id);
      if (blocked) { row.classList.add('queue-uncertain'); text.title = `操作结果待核对\n${text.title}`; row.append(node('small', 'queue-attachments', '待核对')); }
      const sendNow = queueButton(current.turnId ? '立即补充这条消息' : '立即发送这条消息', current.turnId ? '↳' : '▶', () => start(item), blocked);
      sendNow.dataset.submission = 'true';
      const edit = queueButton('编辑待发送消息', '✎', () => mutate(() => onEditQueue?.(item)), item.editable === false || blocked);
      edit.dataset.edit = 'true';
      const up = queueButton('上移待发送消息', '↑', () => reorder(index, -1), index === 0);
      const down = queueButton('下移待发送消息', '↓', () => reorder(index, 1), index === queue.length - 1);
      up.dataset.reorder = down.dataset.reorder = 'true';
      actions.append(
        edit,
        up, down,
        sendNow,
        queueButton('删除待发送消息', '×', () => remove(item), blocked),
      );
      row.append(text); if (attachments) row.append(node('small', 'queue-attachments', `+${attachments}`));
      row.append(actions); return row;
    }));
    syncControls();
  }

  async function refreshQueue({ more = false } = {}) {
    const id = context().threadId;
    if (!id || !context().connected || context().loading || context().archived || more && (!queueCursor || queueLoading)) return;
    if (queueRefresh && !queueController.signal.aborted) {
      queueRefresh.dirty = true;
      return queueRefresh.promise;
    }
    queueController?.abort(); const controller = new AbortController(); queueController = controller;
    const version = ++queueVersion, rootVersion = generation;
    queueLoading = true; queueLoaded = true;
    queueReorder.cancel(); syncControls();
    const refresh = { dirty: false };
    queueRefresh = refresh;
    refresh.promise = (async () => {
      try {
        do {
          refresh.dirty = false;
          // Keep the expanded window, and repeat a read invalidated in flight.
          // The server bounds each page to five messages.
          const pageBudget = more ? 1 : Math.max(1, Math.ceil(queue.length / 5));
          const data = [], cursors = new Set(); let cursor = more ? queueCursor : null;
          for (let page = 0; page < pageBudget; page++) {
            const query = new URLSearchParams({ limit: '5' }); if (cursor) query.set('cursor', cursor);
            const result = await api(`${endpoint(id)}?${query}`, { signal: controller.signal });
            if (controller.signal.aborted || version !== queueVersion || rootVersion !== generation) return;
            data.push(...(result.data || []));
            const nextCursor = result.nextCursor || null;
            if (nextCursor && (nextCursor === cursor || cursors.has(nextCursor))) throw new Error('队列游标没有前进，请重新核对。');
            cursor = nextCursor; cursors.add(cursor);
            if (!cursor) break;
          }
          queue = more ? [...new Map([...queue, ...data].map(item => [item.id, item])).values()] : data;
          queueCursor = cursor; queueError = '';
          more = false;
        } while (refresh.dirty);
        if (!queueCursor) for (const itemId of uncertainFor(id)) if (!queue.some(item => item.id === itemId)) uncertainFor(id).delete(itemId);
      } catch (error) {
        if (controller.signal.aborted || version !== queueVersion || rootVersion !== generation) return;
        queueError = `待发送消息读取失败：${error.message}`;
      } finally {
        if (queueRefresh === refresh) queueRefresh = null;
        if (version === queueVersion && rootVersion === generation) { queueLoading = false; renderQueue(); }
      }
    })();
    return refresh.promise;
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
    if (context().queueUndoSupported !== true || !actionHistory) {
      return mutate(() => api(`${endpoint(id)}/${encodeURIComponent(item.id)}`, { method: 'DELETE', body: {} }), item);
    }
    const actionId = crypto.randomUUID(), path = `/api/threads/${encodeURIComponent(id)}/queue-removals/${actionId}`;
    const action = { id: actionId, threadId: id,
      check: () => api(path),
      transition: (side, revision) => api(`${path}/${side}`, { body: { revision } }),
      afterMutation: () => { if (id === context().threadId) return refreshQueue(); },
    };
    return mutate(async () => {
      try {
        const result = await api(`${endpoint(id)}/${encodeURIComponent(item.id)}/remove`,
          { body: { actionId, clientUserMessageId: item.clientUserMessageId, input: item.input } });
        actionHistory.add(action, result);
      } catch (cause) {
        if (cause.uncertain) actionHistory.add(action, { status: 'unknown' });
        throw cause;
      }
    }, item);
  }

  function reorder(index, offset) {
    if (index < 0 || index + offset < 0 || index + offset >= queue.length) return;
    const ids = queue.map(item => item.id); [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    return reorderTo(ids);
  }

  async function reorderTo(ids) {
    if (!reorderable() || ids.length !== queue.length || new Set(ids).size !== queue.length
      || ids.some(id => !queue.some(item => item.id === id)) || ids.every((id, index) => id === queue[index].id)) return false;
    const id = context().threadId;
    const focused = document.activeElement, restoreFocus = focused?.classList.contains('queue-drag-handle');
    const movedId = focused?.parentElement?.dataset.queueId;
    queue = ids.map(id => queue.find(item => item.id === id));
    const result = await mutate(() => api(`${endpoint(id)}/reorder`, { body: { queuedSubmissionIds: ids } }));
    if (context().threadId === id) {
      $('queue-reorder-status').textContent = result ? '已更新待发送消息的顺序。' : '移动未确认，请核对队列。';
      if (restoreFocus && document.activeElement === document.body) [...$('queue-list').children]
        .find(row => row.dataset.queueId === movedId)?.querySelector('.queue-drag-handle')?.focus({ preventScroll: true });
    }
    return result;
  }

  function start(item) {
    const current = context();
    if (current.submissionPending) return;
    return mutate(async () => {
      const result = await api(current.turnId ? `${endpoint(current.threadId)}/${encodeURIComponent(item.id)}/steer` : `${endpoint(current.threadId)}/start`,
        { body: current.turnId ? { turnId: current.turnId } : { queuedSubmissionId: item.id } });
      if (result.turn || result.redirectedFromTurnId) await applyTurn(current.threadId, result);
      if (result.deferred && result.reason === 'compact') showNotice('正在压缩上下文，这条消息仍在队列中。');
    }, item);
  }

  function resumeQueue() {
    const current = context(), first = queue[0];
    if (!first || current.turnId || current.latestTurnStatus !== 'interrupted' || current.submissionPending
      || current.resumeSupported !== true || queueLoading || uncertainFor(current.threadId).has(first.id)) return;
    return mutate(() => onResumeQueue(first), first);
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
  for (const id of ['close-fork', 'cancel-fork']) $(id).addEventListener('click', () => { if (!forkBusy) $('fork-dialog').close(); });
  $('fork-dialog').addEventListener('cancel', event => { if (forkBusy) event.preventDefault(); });
  $('confirm-fork').addEventListener('click', confirmFork);
  return {
    syncContext, fork, refreshQueue, setMode, pending: () => queueWriting,
    submission: () => ({ queued: Boolean(context().turnId && $('submission-kind').value !== 'steer'), mode: modesLoaded && modes.length ? mode : null }),
    handleCommand(text) { if (!['/plan', '/plan-mode'].includes(text) || !ready() || context().turnId || !modes.some(item => item.mode === 'plan')) return false; setMode(mode === 'plan' ? 'default' : 'plan'); return true; },
    afterSubmission(id) { if (id === context().threadId) refreshQueue(); },
    handleEvent(message) {
      if (['thread/queue/changed', 'turn/started', 'turn/completed'].includes(message.method)
        && message.params?.threadId === context().threadId) {
        if (context().loading) queueLoaded = false;
        else refreshQueue();
      }
    },
  };
}

function inputText(input) { return (input || []).filter(item => item.type === 'text').map(item => item.text).join('\n'); }
