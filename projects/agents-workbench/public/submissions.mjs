const STORAGE_KEY = 'agents:pending-submissions';
const PAGE_BUDGET = 6;
const validId = value => typeof value === 'string' && Boolean(value.trim()) && value.length <= 128 && !/[\x00-\x1f\x7f]/.test(value);
const validPastedTexts = value => value && validId(value.scope) && (!value.sourceScope || typeof value.sourceScope === 'string')
  && Array.isArray(value.items) && value.items.length <= 32 && value.items.every(item => validId(item?.id));

export function validSubmissionReceipt(entry, result) {
  let route = entry.route;
  if (route === 'steer' && result?.submittedAs !== undefined) {
    if (!['turns', 'queue'].includes(result.submittedAs)) return false;
    route = result.submittedAs;
  }
  if (route === 'turns' || route === 'resume') return validId(result?.turn?.id);
  if (route === 'steer') return validId(result?.turnId) && (result.turnId === entry.expectedTurnId
    || result.redirectedFromTurnId === entry.expectedTurnId && validId(entry.expectedTurnId)
      && validId(entry.clientUserMessageId) && result.clientUserMessageId === entry.clientUserMessageId);
  const queued = result?.queuedSubmission;
  return validId(queued?.id) && queued.clientUserMessageId === entry.clientUserMessageId
    && Array.isArray(queued.input) && queued.input.length > 0 && queued.input.every(item => item && typeof item.type === 'string');
}

// Only native acceptance can release an uncertain send. An empty page or an
// idle conversation says nothing about a request whose receipt was lost.
export function createSubmissions({ api, context, onChange, onAccepted, storage }) {
  const pending = new Map();
  let scope, activation = 0;
  const store = () => storage ?? globalThis.sessionStorage;
  function persist() {
    try {
      const records = [...pending.values()].map(({ threadId, clientUserMessageId, route, expectedTurnId, pastedTexts }) =>
        ({ threadId, clientUserMessageId, route, ...(expectedTurnId ? { expectedTurnId } : {}), ...(validPastedTexts(pastedTexts) ? { pastedTexts } : {}) }));
      if (records.length) store().setItem(STORAGE_KEY, JSON.stringify(records));
      else store().removeItem(STORAGE_KEY);
    } catch { /* The in-memory gate still protects this page when storage is unavailable. */ }
  }
  function reset(entry) {
    entry.stage = entry.route === 'turns' || entry.route === 'resume' ? 'history' : 'queue';
    entry.cursor = null;
    entry.exhausted = false;
    entry.cursors = new Set();
  }
  try {
    const records = JSON.parse(store().getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(records)) for (const record of records) {
      if (!validId(record?.threadId) || !validId(record.clientUserMessageId) || !['turns', 'steer', 'queue', 'resume'].includes(record.route)
        || record.route === 'steer' && !validId(record.expectedTurnId)) continue;
      const entry = { threadId: record.threadId, clientUserMessageId: record.clientUserMessageId, route: record.route,
        ...(validPastedTexts(record.pastedTexts) ? { pastedTexts: record.pastedTexts } : {}),
        ...(record.route === 'steer' ? { expectedTurnId: record.expectedTurnId } : {}), phase: 'unknown', restored: true };
      reset(entry); pending.set(entry.threadId, entry);
    }
  } catch { /* A missing or malformed saved record does not invent a submission. */ }

  function accept(entry) {
    if (pending.get(entry.threadId) !== entry) return false;
    pending.delete(entry.threadId);
    entry.controller?.abort();
    entry.wasUnknown = entry.phase === 'unknown';
    entry.phase = 'accepted';
    persist();
    try { entry.accepted?.(); }
    finally { onAccepted?.(entry); onChange?.(entry.threadId); }
    return true;
  }

  function observeItems(threadId, items) {
    const entry = pending.get(threadId);
    if (entry && entry.route !== 'resume' && items?.some(item => item?.type === 'userMessage' && validId(item.id) && item.clientId === entry.clientUserMessageId)) accept(entry);
  }

  async function reconcile(threadId, { restart = false } = {}) {
    const entry = pending.get(threadId), current = context();
    if (!entry || entry.phase !== 'unknown' || entry.checking || !current.connected || current.supported !== true) return;
    if (restart || entry.exhausted || entry.error || entry.readGeneration !== current.generation) reset(entry);
    entry.readGeneration = current.generation;
    const controller = new AbortController();
    entry.controller = controller; entry.checking = true; entry.error = '';
    onChange?.(threadId);
    const valid = () => pending.get(threadId) === entry && entry.controller === controller && !controller.signal.aborted
      && context().connected && context().generation === current.generation;
    try {
      for (let count = 0; count < PAGE_BUDGET; count++) {
        const query = new URLSearchParams(entry.stage === 'queue' ? { limit: '5' } : { clientUserMessageId: entry.clientUserMessageId });
        if (entry.route === 'resume') query.set('kind', 'resume');
        if (entry.cursor) query.set('cursor', entry.cursor);
        const result = await api(`/api/threads/${encodeURIComponent(threadId)}/${entry.stage === 'queue' ? 'queue' : 'submission'}?${query}`, { signal: controller.signal });
        if (!valid()) return;
        let accepted;
        if (entry.stage === 'queue') {
          if (!Array.isArray(result?.data)) throw new Error('待发送记录不完整');
          accepted = result.data.some(item => validId(item?.id) && item.clientUserMessageId === entry.clientUserMessageId);
        } else {
          if (result?.clientUserMessageId !== entry.clientUserMessageId || !['accepted', 'unknown'].includes(result.status)
            || result.status === 'accepted' && (!validId(result.match?.turnId)
              || (entry.route === 'resume' ? result.match.kind !== 'resume' : !validId(result.match?.itemId)))) throw new Error('发送记录不完整');
          accepted = result.status === 'accepted';
        }
        if (accepted) { accept(entry); return; }
        const cursor = result.nextCursor;
        if (cursor !== null && (typeof cursor !== 'string' || !cursor || cursor === entry.cursor || entry.cursors.has(cursor))) throw new Error('发送记录游标没有前进');
        if (cursor) { entry.cursor = cursor; entry.cursors.add(cursor); }
        else if (entry.stage === 'queue') { entry.stage = 'history'; entry.cursor = null; entry.cursors.clear(); }
        else { entry.exhausted = true; return; }
      }
    } catch (error) {
      if (valid()) entry.error = `核对失败：${error.message}`;
    } finally {
      if (entry.controller === controller) { entry.checking = false; entry.controller = null; onChange?.(threadId); }
    }
  }

  return {
    pending: threadId => pending.get(threadId),
    begin(threadId, { clientUserMessageId, route, expectedTurnId, accepted, pastedTexts }) {
      if (pending.has(threadId)) throw new Error('上一条消息的发送结果仍待确认');
      const entry = { threadId, clientUserMessageId, route, expectedTurnId, accepted, pastedTexts, phase: 'sending' };
      reset(entry); pending.set(threadId, entry); persist(); onChange?.(threadId);
      return entry;
    },
    receipt(entry, result) {
      if (!validSubmissionReceipt(entry, result)) throw Object.assign(new Error('发送回执不完整，请先核对发送结果。'), { uncertain: true });
      accept(entry);
    },
    unknown(entry) {
      if (pending.get(entry.threadId) !== entry) return false;
      entry.phase = 'unknown'; persist(); onChange?.(entry.threadId);
      return true;
    },
    reject(entry) {
      if (pending.get(entry.threadId) !== entry) return;
      pending.delete(entry.threadId); persist(); onChange?.(entry.threadId);
    },
    observeItems,
    observeState(state) {
      if (!pending.has(state.id)) return;
      for (const turn of state.turns.values()) {
        observeItems(state.id, [...turn.items.values()]);
        if (!pending.has(state.id)) break;
      }
    },
    observeEvent(event) {
      const params = event.params;
      if (event.method === 'item/started' || event.method === 'item/completed') observeItems(params?.threadId, [params?.item]);
      else if (event.method === 'turn/started' || event.method === 'turn/completed') observeItems(params?.threadId, params?.turn?.items);
    },
    reconcile,
    syncContext() {
      const current = context();
      if (scope !== current.threadId) { scope = current.threadId; activation++; }
      for (const entry of pending.values()) if (entry.controller && (!current.connected || entry.readGeneration !== current.generation)) entry.controller.abort();
      const entry = pending.get(scope), autoKey = `${activation}:${current.generation}`;
      if (!entry || entry.phase !== 'unknown' || !current.connected || current.loading || current.supported !== true || entry.checking || entry.autoKey === autoKey) return;
      entry.autoKey = autoKey;
      reconcile(scope, { restart: true });
    },
  };
}
