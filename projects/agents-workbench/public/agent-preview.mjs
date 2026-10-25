import { agentActionIds } from './agent-activity.mjs';
import { createThreadState, mergeSnapshot, mergeItemsPage, applyEvent, replayAfterSnapshot, eventThreadId, isRunning } from './state.mjs';

export function createAgentPreview({ $, api, renderTranscript, openTab, closeTab, closePane,
  onTabName = () => {}, onIdentity = () => {}, preserveMainViewport = () => () => {} }) {
  const panel = $('agent-preview'), scroll = $('agent-preview-scroll'), content = $('agent-preview-content');
  const note = $('agent-preview-state'), retry = $('agent-preview-retry');
  let parentId, enabled = false, generation = 0, active = null, timer, returnFocus, selectedTab;
  let pending = 0, inertElements;
  const entries = new Map(), queue = [], identities = new Map(), previews = new Map();
  const mobile = matchMedia('(max-width:700px)');
  const previewKey = (root, id) => `${root}\0${id}`;
  const route = (target, params = {}) => `/api/threads/${encodeURIComponent(target.parentId)}/agents/${encodeURIComponent(target.id)}?`
    + new URLSearchParams({ ...(target.sourceTurnId ? { sourceTurnId: target.sourceTurnId } : {}), ...params });

  function rememberIdentity(thread) {
    const previous = identities.get(thread.id);
    identities.set(thread.id, thread);
    if (thread.agentNickname) onTabName(thread.id, thread.agentNickname);
    if (!previous || previous.agentNickname !== thread.agentNickname || previous.agentRole !== thread.agentRole) onIdentity();
  }

  function drain() {
    while (enabled && pending < 2 && queue.length) {
      const entry = queue.shift(), epoch = generation, root = parentId;
      pending++;
      api(route({ ...entry, parentId: root })).then(result => {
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
    const host = $('files-pane');
    if (modal) { host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); }
    else { host.removeAttribute('role'); host.removeAttribute('aria-modal'); }
    if (modal && !inertElements) {
      inertElements = [$('conversation-main'), $('sidebar')].map(element => [element, element.inert]);
      for (const [element] of inertElements) element.inert = true;
    } else if (!modal && inertElements) {
      for (const [element, inert] of inertElements) element.inert = inert;
      inertElements = null;
    }
  }
  function hide({ keepSelection = false } = {}) {
    if (!keepSelection) selectedTab = null;
    if (active) {
      active.scrollTop = scroll.scrollTop;
      active.scrollPositions = [...active.container.querySelectorAll('*')]
        .filter(element => element.scrollTop || element.scrollLeft)
        .map(element => ({ element, top: element.scrollTop, left: element.scrollLeft }));
      active.controller?.abort(); active.loading = false; active.events = null;
      for (const request of active.itemRequests) request.abort();
      active.itemRequests.clear();
      for (const view of active.views.values()) view.itemPageBusy = false;
    }
    clearTimeout(timer); active = null;
    content.replaceChildren(); panel.hidden = true;
    setMobileState();
  }
  function close({ restoreFocus = true } = {}) {
    const restore = preserveMainViewport();
    closePane();
    restore();
    if (restoreFocus && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  function context({ threadId, supported }) {
    if (parentId === threadId && enabled === supported) return;
    hide({ keepSelection: true });
    generation++; pending = 0; queue.length = 0; entries.clear(); identities.clear();
    parentId = threadId; enabled = supported;
    if (selectedTab && selectedTab.parentId === parentId && enabled) show(selectedTab);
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
      container: target.container,
      earlier: turnId => active === target && loadItems(turnId),
      fullOutput: (turnId, itemId) => api(route(target, { view: 'output', turnId, itemId })),
      holdViewport: () => { if (active === target) holdViewport(); },
      render: () => { if (active === target) render(); },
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
    const request = new AbortController(); target.controller = request;
    const events = []; target.events = events;
    let position;
    try {
      const snapshot = await api(route(target, { view: 'history', ...(older ? { cursor: target.state.nextCursor } : {}) }), { signal: request.signal });
      if (active !== target || request.signal.aborted) return;
      if (older && snapshot.nextCursor && snapshot.nextCursor === target.state.nextCursor) throw new Error('历史位置没有前进，请重试。');
      if (older) position = readingPosition();
      mergeSnapshot(target.state, snapshot, older ? { prepend: true } : {});
      replayAfterSnapshot(target.state, events, snapshot.eventCursor);
      rememberIdentity(snapshot.thread);
      target.restored = false;
      if (snapshot.thread.agentNickname) $('agent-preview-title').textContent = snapshot.thread.agentNickname;
    } catch (cause) {
      if (active !== target || request.signal.aborted) return;
      if (target.restored && cause.status === 404) { closeTab(target.id); return; }
      target.error = `读取失败：${cause.message}`;
    } finally {
      if (active === target && !request.signal.aborted) {
        target.loading = false; target.events = null; render();
        if (position) restorePosition(position);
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
    const request = new AbortController(); target.itemRequests.add(request);
    view.itemPageBusy = true; view.itemError = ''; view.revision = -1; render();
    try {
      const page = await api(route(target, { view: 'items', turnId, cursor: turn.itemNextCursor }), { signal: request.signal });
      if (active !== target || request.signal.aborted) return;
      const position = readingPosition();
      const length = turn.order.length;
      mergeItemsPage(target.state, turnId, page, { prepend: true });
      view.itemLatest = false; view.itemStart = Math.max(0, view.itemStart + turn.order.length - length - 40);
      view.itemPageBusy = false; view.revision = -1; render(); restorePosition(position);
    } catch (cause) { if (active === target && !request.signal.aborted) view.itemError = `活动读取失败：${cause.message}`; }
    finally {
      target.itemRequests.delete(request);
      if (active === target && !request.signal.aborted && view.itemPageBusy) { view.itemPageBusy = false; view.revision = -1; render(); }
    }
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
    const restore = preserveMainViewport();
    returnFocus = trigger;
    const entry = entries.get(id);
    openTab({ id, sourceTurnId: entry.sourceTurnId, name: name || entry.thread?.agentNickname || 'Agent' });
    $('agent-preview-close').focus({ preventScroll: true });
    restore();
  }
  function show(tab) {
    selectedTab = tab;
    if (!enabled || tab.parentId !== parentId) { hide({ keepSelection: true }); return; }
    if (active?.id === tab.agentId && !panel.hidden) return;
    hide({ keepSelection: true });
    const key = previewKey(parentId, tab.agentId);
    if (!previews.has(key)) {
      const container = document.createElement('div'); container.className = 'agent-preview-transcript';
      previews.set(key, { id: tab.agentId, parentId, sourceTurnId: tab.sourceTurnId, restored: tab.restored,
        state: createThreadState(tab.agentId), views: new Map(), container, ready: false, scrollTop: 0, itemRequests: new Set() });
    }
    active = previews.get(key);
    content.replaceChildren(active.container); panel.hidden = false;
    $('agent-preview-title').textContent = identities.get(active.id)?.agentNickname || tab.name || 'Agent';
    scroll.scrollTop = active.scrollTop; setMobileState(); render();
    for (const position of active.scrollPositions || []) {
      if (position.element.isConnected) { position.element.scrollTop = position.top; position.element.scrollLeft = position.left; }
    }
    read();
  }
  function dispose({ parentId: root, id }) {
    const key = previewKey(root, id), target = previews.get(key);
    if (!target) return;
    if (active === target) hide();
    for (const view of target.views.values()) view.dispose?.();
    previews.delete(key);
  }
  function handleEvent(message) {
    const id = eventThreadId(message);
    for (const target of previews.values()) {
      if (target.parentId !== parentId || target.id !== id) continue;
      if (target.events) target.events.push(message);
      if (applyEvent(target.state, message) && active === target) { render(); poll(); }
    }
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
  $('files-pane').addEventListener('keydown', event => {
    if (!active || panel.hidden) return;
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    if (event.key === 'Tab' && mobile.matches) {
      const controls = [...$('files-pane').querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')].filter(element => element.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (active) read(); });
  return { context, hydrate, identities, canOpen, open, close, show, hide, dispose, handleEvent,
    refresh: () => active && read(), get isOpen() { return !panel.hidden; } };
}
