function receipt(value) {
  if (!value || typeof value.revision !== 'string') return null;
  const position = value.firstUnread;
  if (position === null) return { revision: value.revision, firstUnread: null };
  if (position?.type === 'threadStart') return { revision: value.revision, firstUnread: { type: 'threadStart' } };
  if (position?.type === 'turn' && typeof position.turnId === 'string' && position.turnId) {
    return { revision: value.revision, firstUnread: { type: 'turn', turnId: position.turnId } };
  }
  return null;
}

const validCursor = value => Number.isSafeInteger(value) && value >= 0;
const sameReceipt = (first, second) => first && second && first.revision === second.revision &&
  first.firstUnread?.type === second.firstUnread?.type && first.firstUnread?.turnId === second.firstUnread?.turnId;

export const isReadState = value => Boolean(receipt(value));

export function createReadState({ context, update, apply, reconcile, onChange = () => {}, onError = () => {} }) {
  let view = null, attempt = null;

  function currentContext() {
    const current = context();
    if (view && view.generation !== current.generation) {
      view.generation = current.generation;
      view.proof = null;
      view.readState = null;
      view.cursor = -1;
      view.source = null;
      // Reconnecting is not another explicit viewing action.
      view.threadStartBlocked = true;
      view.threadStartRevision = null;
      view.firstProof = false;
      view.attemptedRevision = null;
    }
    if (attempt && attempt.generation !== current.generation) attempt = null;
    return current;
  }

  function acceptReceipt(target, value, cursor, source) {
    if (!validCursor(cursor) || cursor < target.cursor) return;
    const next = receipt(value);
    // An equal-cursor snapshot must not replace a native change already observed.
    if (cursor === target.cursor && target.source === 'native' && source !== 'native') return;
    target.readState = next;
    target.cursor = cursor;
    target.source = source;
  }

  function beginView({ threadId, readState } = {}) {
    const current = currentContext();
    if (typeof threadId !== 'string' || !threadId) { view = null; return null; }
    const openingReceipt = receipt(readState === undefined && current.threadId === threadId ? current.readState : readState);
    const token = {};
    view = { token, threadId, generation: current.generation, openingReceipt, proof: null,
      readState: null, cursor: -1, source: null, blocked: false, firstProof: true,
      threadStartBlocked: false, threadStartRevision: null, attemptedRevision: null };
    return token;
  }

  function pending(threadId) {
    currentContext();
    return Boolean(attempt && (threadId === undefined || attempt.threadId === threadId));
  }

  async function write(threadId, readState, operation, targetView) {
    const current = currentContext();
    if (!current.connected || attempt) return false;
    const request = { threadId, generation: current.generation };
    attempt = request;
    if (targetView) targetView.attemptedRevision = readState.revision;
    onChange();
    try {
      const result = await update({ threadId, expectedRevision: readState.revision, operation: { type: operation } });
      const latest = currentContext();
      if (attempt !== request || latest.generation !== request.generation) return false;
      if (!receipt(result?.readState) || !validCursor(result.readStateEventCursor)) {
        throw Object.assign(new Error('已读状态更新结果无效。'), { uncertain: true });
      }
      apply({ ...result, threadId });
      return true;
    } catch (error) {
      const latest = currentContext();
      if (attempt !== request || latest.generation !== request.generation) return false;
      if (view === targetView && view?.threadId === threadId) view.blocked = true;
      onError(error, { threadId, operation });
      // A failed/uncertain write may have reached Codex. Reconcile without retrying.
      try { Promise.resolve(reconcile(threadId)).catch(() => {}); } catch {}
      return false;
    } finally {
      if (attempt === request) { attempt = null; onChange(); }
    }
  }

  function consume() {
    const current = currentContext(), target = view;
    if (!target || target.blocked || attempt || !current.connected || current.threadId !== target.threadId ||
      current.visibleThreadId !== target.threadId || !target.proof?.atLatest) return;
    const value = target.readState;
    if (!sameReceipt(value, receipt(current.readState)) || !value.firstUnread ||
      target.attemptedRevision === value.revision) return;
    const position = value.firstUnread;
    if (position.type === 'threadStart') {
      if (target.threadStartBlocked || target.threadStartRevision !== value.revision) return;
    } else if (!target.proof.terminalTurnIds.has(position.turnId)) return;
    void write(target.threadId, value, 'read', target);
  }

  function rendered({ viewToken, generation, success, readState, readStateEventCursor, terminalTurnIds = [], atLatest = false } = {}) {
    const current = currentContext(), target = view;
    if (!target || target.token !== viewToken || generation !== current.generation) return;
    if (success !== true) { target.proof = null; return; }
    const raw = receipt(readState);
    if (target.firstProof) {
      target.firstProof = false;
      if (!target.threadStartBlocked && raw?.firstUnread?.type === 'threadStart' &&
        (!target.openingReceipt || sameReceipt(target.openingReceipt, raw))) target.threadStartRevision = raw.revision;
    }
    target.proof = { atLatest: atLatest === true, terminalTurnIds: new Set(terminalTurnIds) };
    acceptReceipt(target, readState, readStateEventCursor, 'snapshot');
    consume();
  }

  function contextChanged({ threadId, readState, readStateEventCursor, source = 'context', generation } = {}) {
    const current = currentContext(), target = view;
    if (generation !== undefined && generation !== current.generation) return;
    if (source === 'native' && target?.threadId === threadId && validCursor(readStateEventCursor) &&
      readStateEventCursor >= target.cursor) {
      const next = receipt(readState);
      if (next?.firstUnread?.type === 'threadStart' && !sameReceipt(next, target.openingReceipt)) target.threadStartBlocked = true;
      acceptReceipt(target, readState, readStateEventCursor, 'native');
    }
    consume();
  }

  function mark({ threadId, readState, operation } = {}) {
    const current = currentContext(), value = receipt(readState);
    if (!current.connected || attempt || typeof threadId !== 'string' || !threadId || !value ||
      !['read', 'unread'].includes(operation)) return Promise.resolve(false);
    const target = view?.threadId === threadId ? view : null;
    if (target) {
      target.blocked = operation === 'unread';
      target.threadStartBlocked = operation === 'unread';
      target.threadStartRevision = null;
      target.firstProof = false;
      target.attemptedRevision = null;
    }
    return write(threadId, value, operation, target);
  }

  return { beginView, rendered, contextChanged, mark, pending };
}
