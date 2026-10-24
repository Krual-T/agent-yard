export function createSidebarPinHistory({ api, history, snapshot, refresh, available, captureNavigation, updateThread, showNotice }) {
  const operations = new Map();
  const keyFor = (kind, id) => `${kind}:${id}`;
  function pending(kind, id) {
    const key = keyFor(kind, id), operation = operations.get(key);
    if (!operation) return false;
    if (operation.active || operation.entry.expiresAt > Date.now()) return true;
    operations.delete(key); return false;
  }
  async function sync() {
    try { return await refresh(); }
    catch (cause) { showNotice(`侧栏暂未同步：${cause.message}`); }
  }
  async function toggle(kind, id) {
    if (pending(kind, id) || !available()) return false;
    const manager = history();
    if (!manager) return false;
    const key = keyFor(kind, id), project = kind === 'project';
    const keys = value => project ? value?.pinnedProjects : value?.pinnedThreads?.map(thread => thread.id);
    const initial = keys(snapshot()), wasPinned = initial.includes(id);
    const previousNext = wasPinned ? initial[initial.indexOf(id) + 1] ?? null : null;
    const title = project ? '项目' : '对话';
    let attempted = { side: 'redo', pinned: !wasPinned, before: null }, entry;
    function confirmed() {
      operations.delete(key);
      return { status: attempted.side === 'undo' ? 'restored' : 'applied', expiresAt: Date.now() + 60_000 };
    }
    async function write() {
      operations.set(key, { entry, active: true });
      try {
        const body = { pinned: attempted.pinned, ...(project ? { path: id } : {}),
          ...(attempted.pinned ? { [project ? 'beforePath' : 'beforeThreadId']: attempted.before } : {}) };
        const result = await api(project ? '/api/projects/pin' : `/api/threads/${encodeURIComponent(id)}/pin`, { body });
        const valid = project ? Array.isArray(result?.pinnedProjects) && result.pinnedProjects.includes(id) === attempted.pinned
          : result?.thread?.id === id && result.thread.pinned === attempted.pinned;
        if (!valid) throw Object.assign(new Error('置顶回执不完整，请核对结果。'), { uncertain: true });
        if (!project) updateThread(result.thread);
        return confirmed();
      } catch (cause) {
        if (cause.uncertain) operations.set(key, { entry, active: false });
        else operations.delete(key);
        throw cause;
      }
    }
    const action = {
      undoStatus: 'applied', undoLabel: `${title}已${wasPinned ? '取消置顶' : '置顶'}`,
      redoLabel: `${title}已${wasPinned ? '恢复置顶' : '取消置顶'}`, unknownLabel: '置顶操作结果待核对',
      available, canCheck: available, navigate: captureNavigation(), afterMutation: sync,
      async transition(side) {
        attempted = { side, pinned: side === 'undo' ? wasPinned : !wasPinned, before: side === 'undo' ? previousNext : null };
        return write();
      },
      async check() {
        const result = await refresh(), order = keys(result);
        if (!Array.isArray(order) || order.includes(id) !== attempted.pinned) return { status: 'unknown' };
        const receipt = confirmed();
        if (attempted.pinned) {
          const next = order[order.indexOf(id) + 1] ?? null;
          if (next !== attempted.before && (attempted.before === null || order.includes(attempted.before))) {
            receipt.positionError = '置顶状态已确认，排列位置发生变化，请检查侧栏。';
          }
        }
        return receipt;
      },
    };
    entry = manager.add(action, { status: 'pending' });
    try { manager.update(entry, await write()); return true; }
    catch (cause) {
      if (cause.uncertain) manager.update(entry, { status: 'unknown' });
      else { manager.discard(entry); showNotice(`${title}置顶设置失败：${cause.message}`); }
      return false;
    } finally { await sync(); }
  }
  return { pending, toggle };
}
