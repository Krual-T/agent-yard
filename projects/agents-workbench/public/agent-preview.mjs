import { agentActionIds } from './agent-activity.mjs';
import { createThreadState, mergeSnapshot, mergeItemsPage, applyEvent, replayAfterSnapshot, eventThreadId, isRunning } from './state.mjs';

export function createAgentPreview({ $, api, renderTranscript, onIdentity = () => {}, preserveMainViewport = () => () => {} }) {
  const panel = $('agent-preview'), scroll = $('agent-preview-scroll'), content = $('agent-preview-content');
  const note = $('agent-preview-state'), retry = $('agent-preview-retry');
  let parentId, enabled = false, generation = 0, active = null, controller, timer, returnFocus;
  let pending = 0, inertElements;
  const entries = new Map(), queue = [], identities = new Map();
  const mobile = matchMedia('(max-width:700px)');
  const route = (id, sourceTurnId, params = {}) => `/api/threads/${encodeURIComponent(parentId)}/agents/${encodeURIComponent(id)}?`
    + new URLSearchParams({ ...(sourceTurnId ? { sourceTurnId } : {}), ...params });

  function rememberIdentity(thread) {
    const previous = identities.get(thread.id);
    identities.set(thread.id, thread);
    if (!previous || previous.agentNickname !== thread.agentNickname || previous.agentRole !== thread.agentRole) onIdentity();
  }

  function drain() {
    while (enabled && pending < 2 && queue.length) {
      const entry = queue.shift(), epoch = generation, root = parentId;
      pending++;
      api(route(entry.id, entry.sourceTurnId)).then(result => {
        if (epoch !== generation || root !== parentId) return;
        entry.thread = result.thread; rememberIdentity(result.thread);
      }, cause => { if (epoch === generation) entry.error = cause.message; }).finally(() => {
        if (epoch !== generation) return;
        pending--; drain();
      });
    }
  }

  function hydrate(turnId, items) {
    if (!enabled) return;
    for (const item of items) {
      const ids = item.type === 'collabAgentToolCall' ? agentActionIds(item)
        : item.type === 'subAgentActivity' ? [item.agentThreadId] : [];
      for (const id of ids) {
        if (!id || id === parentId) continue;
        const eligible = item.type === 'subAgentActivity' && item.kind !== 'interacted'
          || item.type === 'collabAgentToolCall' && item.tool === 'spawnAgent';
        const previous = entries.get(id);
        if (previous) {
          if (eligible && !previous.eligible) {
            previous.eligible = true; previous.sourceTurnId = turnId;
            if (previous.error) { previous.error = ''; queue.push(previous); }
          }
          continue;
        }
        const entry = { id, sourceTurnId: turnId, eligible };
        entries.set(id, entry); queue.push(entry);
      }
    }
    drain();
  }

  function setMobileState() {
    const modal = mobile.matches && !panel.hidden;
    panel.setAttribute('aria-modal', String(modal));
    if (modal && !inertElements) {
      inertElements = [$('conversation-main'), $('sidebar')].map(element => [element, element.inert]);
      for (const [element] of inertElements) element.inert = true;
    } else if (!modal && inertElements) {
      for (const [element, inert] of inertElements) element.inert = inert;
      inertElements = null;
    }
  }
  function close({ restoreFocus = true } = {}) {
    if (panel.hidden && !active) return;
    const restore = panel.hidden ? null : preserveMainViewport();
    for (const view of active?.views.values() || []) view.dispose?.();
    controller?.abort(); clearTimeout(timer); active = null;
    panel.hidden = true; document.body.classList.remove('agent-preview-open');
    setMobileState();
    restore?.();
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  function context({ threadId, supported }) {
    if (parentId === threadId && enabled === supported) return;
    close({ restoreFocus: false });
    generation++; pending = 0; queue.length = 0; entries.clear(); identities.clear();
    parentId = threadId; enabled = supported;
  }
  function canOpen(id) {
    const entry = entries.get(id);
    return Boolean(enabled && id !== parentId && entry && (entry.eligible || entry.thread));
  }

  function readingPosition() {
    const top = scroll.getBoundingClientRect().top;
    const anchor = [...content.querySelectorAll('[data-item-id]')].find(element => element.getBoundingClientRect().bottom > top);
    return { anchor, offset: anchor?.getBoundingClientRect().top, top: scroll.scrollTop };
  }
  function restorePosition(position) {
    if (position.anchor?.isConnected) scroll.scrollTop += position.anchor.getBoundingClientRect().top - position.offset;
    else scroll.scrollTop = position.top;
  }
  function holdViewport() {
    const target = active, position = readingPosition();
    requestAnimationFrame(() => { if (active === target) restorePosition(position); });
  }

  function render() {
    if (!active) return;
    const target = active, follow = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop < 72;
    const position = readingPosition();
    target.views = renderTranscript(target.state, target.views, {
      earlier: turnId => loadItems(turnId),
      fullOutput: (turnId, itemId) => api(route(target.id, target.sourceTurnId, { view: 'output', turnId, itemId })),
      holdViewport, render,
    });
    if (!target.ready || follow) scroll.scrollTop = scroll.scrollHeight;
    else restorePosition(position);
    target.ready = true;
    note.textContent = target.loading ? '正在读取对话…' : target.error || (!target.state.order.length ? '还没有消息。' : '');
    retry.hidden = !target.error;
    $('agent-preview-status').textContent = ({ active: '进行中', idle: '已完成', notLoaded: '历史对话', systemError: '出错' })[target.state.thread?.status?.type] || '';
  }

  function poll() {
    clearTimeout(timer);
    if (!active || active.error || document.hidden || !enabled || !active.state.order.some(id => isRunning(active.state.turns.get(id)?.status))
      && active.state.thread?.status?.type !== 'active') return;
    timer = setTimeout(() => read(), 2500);
  }
  async function read({ older = false } = {}) {
    const target = active;
    if (!target || target.loading || older && !target.state.nextCursor) return;
    target.loading = true; target.error = ''; render();
    const request = new AbortController(); controller = request;
    const events = []; target.events = events;
    const previousHeight = scroll.scrollHeight, previousTop = scroll.scrollTop;
    try {
      const snapshot = await api(route(target.id, target.sourceTurnId, { view: 'history', ...(older ? { cursor: target.state.nextCursor } : {}) }), { signal: request.signal });
      if (active !== target || request.signal.aborted) return;
      if (older && snapshot.nextCursor && snapshot.nextCursor === target.state.nextCursor) throw new Error('历史位置没有前进，请重试。');
      mergeSnapshot(target.state, snapshot, older ? { prepend: true } : {});
      replayAfterSnapshot(target.state, events, snapshot.eventCursor);
      rememberIdentity(snapshot.thread);
      if (snapshot.thread.agentNickname) $('agent-preview-title').textContent = snapshot.thread.agentNickname;
    } catch (cause) {
      if (active !== target || request.signal.aborted) return;
      target.error = `读取失败：${cause.message}`;
    } finally {
      if (active === target && !request.signal.aborted) {
        target.loading = false; target.events = null; render();
        if (older) scroll.scrollTop = previousTop + scroll.scrollHeight - previousHeight;
        poll();
      }
    }
  }
  async function loadItems(turnId) {
    const target = active, turn = target?.state.turns.get(turnId), view = target?.views.get(turnId);
    if (!turn || !view || view.itemPageBusy) return;
    if (view.itemStart > 0) {
      view.itemLatest = false; view.itemStart = Math.max(0, view.itemStart - 40); view.revision = -1; render(); return;
    }
    if (!turn.itemNextCursor) return;
    view.itemPageBusy = true; view.itemError = ''; view.revision = -1; render();
    try {
      const page = await api(route(target.id, target.sourceTurnId, { view: 'items', turnId, cursor: turn.itemNextCursor }), { signal: controller?.signal });
      if (active !== target) return;
      const length = turn.order.length;
      mergeItemsPage(target.state, turnId, page, { prepend: true });
      view.itemLatest = false; view.itemStart = Math.max(0, view.itemStart + turn.order.length - length - 40);
    } catch (cause) { if (active === target && !controller?.signal.aborted) view.itemError = `活动读取失败：${cause.message}`; }
    finally { if (active === target) { view.itemPageBusy = false; view.revision = -1; render(); } }
  }
  function loadEarlier() {
    if (!active || active.loading || active.error || panel.hidden) return;
    const top = scroll.getBoundingClientRect().top;
    for (const [id, view] of active.views) {
      if (view.hasEarlierItems && !view.itemHistory.hidden && !view.itemError && view.itemHistory.getBoundingClientRect().top < top + 800) {
        loadItems(id); return;
      }
    }
    if (scroll.scrollTop < 800 && active.state.nextCursor) read({ older: true });
  }
  function open(id, name, trigger) {
    if (!canOpen(id)) return;
    close({ restoreFocus: false });
    const restore = preserveMainViewport();
    returnFocus = trigger;
    const entry = entries.get(id);
    active = { id, sourceTurnId: entry.sourceTurnId, state: createThreadState(id), views: new Map(), ready: false };
    content.replaceChildren(); panel.hidden = false; document.body.classList.add('agent-preview-open');
    $('agent-preview-title').textContent = name || entry.thread?.agentNickname || 'Agent';
    setMobileState(); $('agent-preview-close').focus({ preventScroll: true });
    restore();
    read();
  }
  function handleEvent(message) {
    if (!active || eventThreadId(message) !== active.id) return;
    if (active.events) active.events.push(message);
    if (applyEvent(active.state, message)) { render(); poll(); }
  }
  $('agent-preview-close').addEventListener('click', () => close());
  $('agent-preview-refresh').addEventListener('click', () => read());
  retry.addEventListener('click', () => read());
  scroll.addEventListener('scroll', () => {
    if (!active) return;
    if (scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop < 72) {
      let changed = false;
      for (const view of active.views.values()) {
        if (!view.itemLatest) { view.itemLatest = true; view.revision = -1; changed = true; }
      }
      if (changed) render();
    }
    loadEarlier();
  }, { passive: true });
  mobile.addEventListener('change', setMobileState);
  panel.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    if (event.key === 'Tab' && mobile.matches) {
      const controls = [...panel.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')].filter(element => element.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (active) read(); });
  return { context, hydrate, identities, canOpen, open, close, handleEvent,
    refresh: () => active && read(), get isOpen() { return !panel.hidden; } };
}
