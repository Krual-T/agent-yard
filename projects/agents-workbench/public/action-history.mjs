export function actionHistoryShortcut(event, mac = false, composer = null) {
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.repeat || event.altKey
    || (mac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)) return null;
  // Only the main composer can explicitly route its own text history here.
  if (event.target !== composer && event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), .xterm')) return null;
  const key = event.key?.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  return key === 'y' && !mac && !event.shiftKey ? 'redo' : null;
}

export function createActionHistory({ $, available, canCheck = available, navigate, showNotice, onChange = () => {} }) {
  const undo = [], redo = [];
  let toast, working, timer;
  const unconfirmed = entry => ['pending', 'unknown'].includes(entry.status);
  const stack = side => side === 'undo' ? undo : redo;
  const ready = entry => entry?.available ? entry.available() : available();
  const checkReady = entry => entry?.canCheck ? entry.canCheck() : canCheck(entry);
  function forget(entry) {
    for (const list of [undo, redo]) { const index = list.indexOf(entry); if (index >= 0) list.splice(index, 1); }
    if (toast === entry) toast = null;
  }
  function invalidateRedo() { for (const entry of [...redo]) forget(entry); }
  function prune() {
    for (const entry of [...undo, ...redo]) if (entry !== working && entry.expiresAt <= Date.now()) {
      if (unconfirmed(entry) && !entry.committed) invalidateRedo();
      forget(entry);
    }
  }
  const pendingNewAction = () => undo.some(entry => unconfirmed(entry) && !entry.committed);
  const can = side => { prune(); return Boolean(!working && ready(stack(side).at(-1)) && (side !== 'redo' || !pendingNewAction())
    && !unconfirmed(stack(side).at(-1) || {}) && stack(side).length); };
  function render() {
    prune(); clearTimeout(timer);
    const entries = [...undo, ...redo].filter(entry => entry !== working);
    if (entries.length) timer = setTimeout(() => { render(); onChange(); }, Math.max(1, Math.min(...entries.map(entry => entry.expiresAt)) - Date.now()));
    $('action-toast').hidden = !toast;
    const uncertain = toast?.status === 'unknown', pending = toast?.status === 'pending';
    $('action-history-text').textContent = !toast ? '' : working === toast || pending ? '正在处理…' : uncertain ? toast.unknownLabel || '待发消息的操作结果待核对'
      : toast.error || (toast.side === 'undo' ? toast.undoLabel || '已删除待发消息' : toast.redoLabel || '待发消息已恢复');
    for (const side of ['undo', 'redo']) {
      const button = $('action-history-' + side);
      button.hidden = !toast || toast.side !== side || uncertain || pending;
      button.disabled = Boolean(working) || !ready(toast);
    }
    $('action-history-check').hidden = !uncertain;
    $('action-history-check').disabled = Boolean(working) || !checkReady(toast);
  }
  function announce() { render(); onChange(); }
  function apply(entry, result) {
    if (['expired', 'unavailable', 'rejected'].includes(result.status)) {
      if (result.status === 'expired' && unconfirmed(entry) && !entry.committed) invalidateRedo();
      forget(entry);
      showNotice(result.status === 'unavailable' ? '这条消息已发送或移除，请检查队列和对话记录。'
        : result.status === 'expired' ? '撤销时间已过，请检查队列。' : '删除未成功，原消息已保留。');
      return;
    }
    Object.assign(entry, result); delete entry.error;
    if (unconfirmed(result)) return;
    if (![entry.undoStatus || 'removed', 'restored'].includes(result.status)) throw new Error('操作回执不完整，请核对结果。');
    if (!entry.committed) {
      invalidateRedo();
      entry.committed = true;
    }
    const side = result.status === (entry.undoStatus || 'removed') ? 'undo' : 'redo';
    if (entry.side !== side) { forget(entry); entry.side = side; stack(side).push(entry); }
    toast = entry;
    if (result.positionError) showNotice(result.positionError);
  }
  function add(action, result) {
    const entry = { ...action, side: 'undo', expiresAt: Date.now() + 60_000 };
    undo.push(entry); toast = entry; apply(entry, result); announce(); return entry;
  }
  async function run(side, entry = stack(side).at(-1), { check = false } = {}) {
    prune();
    if (!entry || working || !(check ? checkReady(entry) : ready(entry)) || ![...undo, ...redo].includes(entry)
      || !check && (entry.side !== side || unconfirmed(entry) || side === 'redo' && pendingNewAction())) return false;
    working = entry; toast = entry; announce();
    try {
      if (!check && await (entry.navigate ? entry.navigate() : navigate(entry.threadId)) === false) return false;
      const result = await (check ? entry.check() : entry.transition(side, entry.revision));
      if (![...undo, ...redo].includes(entry)) return false;
      apply(entry, result);
      return result.status === (side === 'undo' ? 'restored' : entry.undoStatus || 'removed');
    } catch (cause) {
      if (cause.uncertain) entry.status = 'unknown';
      entry.error = cause.uncertain ? '操作结果待核对' : cause.message;
      if (!cause.uncertain) showNotice(cause.message);
      return false;
    } finally {
      working = null;
      try { await entry.afterMutation?.(); } catch {}
      announce();
    }
  }
  for (const side of ['undo', 'redo']) $('action-history-' + side).addEventListener('click', () => run(side, toast));
  $('action-history-check').addEventListener('click', () => run(toast?.side, toast, { check: true }));
  $('action-history-dismiss').addEventListener('click', () => { toast = null; render(); });
  render();
  return { add, can, run, sync: render,
    update(entry, result) { if ([...undo, ...redo].includes(entry)) { apply(entry, result); announce(); } },
    discard(entry) { forget(entry); announce(); },
  };
}
