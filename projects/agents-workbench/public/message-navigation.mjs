import { itemText } from './state.mjs';
import { parseFileReferenceMessage } from './file-references.mjs';

let navigationId = 0;
const clip = (value, length = 240) => Array.from(typeof value === 'string' ? value : '').slice(0, length).join('');
const placeholderId = turnId => `${turnId}:0:user`;
const partialTurn = turn => Boolean(turn && (turn.itemTailGap || turn.itemNextCursor != null
  || turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded));
const hasLocator = item => item?.turnCursor != null || Number.isInteger(item?.descendingOffset);

function localMessages(turn) {
  const messages = [];
  let current;
  for (const id of turn?.order || []) {
    const item = turn.items.get(id);
    if (!item) continue;
    if (item.type === 'userMessage') {
      const text = itemText(item), files = parseFileReferenceMessage(text);
      current = { itemId: item.id, prompt: clip(files?.text ?? text), response: '', attachments: [
        ...(files?.files || []).map(file => ({ type: 'file', name: file.name })),
        ...(files?.selectedTexts || []).map(() => ({ type: 'text', name: '选中文字' })),
        ...(item.content || []).filter(part => part.type !== 'text').map(part => ({
          type: /image/i.test(part.type) ? 'image' : part.type,
          name: part.name || part.path?.split(/[\\/]/).at(-1) || (/image/i.test(part.type) ? '图片' : '附件'),
        })),
      ] };
      messages.push(current);
    } else if (current && item.type === 'agentMessage') {
      current.response = clip([current.response, itemText(item)].filter(Boolean).join('\n\n'));
    }
  }
  return messages;
}

/** Read-only message navigation. The caller owns history hydration and viewport following. */
export function createMessageNavigation({ scroll, content, mount = scroll.parentElement, getContext, api,
  onReveal, onHoldViewport, renderPreview, showNotice = () => {} }) {
  const doc = scroll.ownerDocument || document, win = doc.defaultView || window;
  const media = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const frame = callback => win.requestAnimationFrame ? win.requestAnimationFrame(callback) : setTimeout(callback, 0);
  const cancelFrame = id => win.cancelAnimationFrame ? win.cancelAnimationFrame(id) : clearTimeout(id);
  const element = (tag, className, text) => {
    const node = doc.createElement(tag); node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const hostClassAdded = !mount.classList.contains('message-navigation-host');
  mount.classList.add('message-navigation-host');
  const nav = element('nav', 'message-navigation'); nav.hidden = true;
  nav.setAttribute('aria-label', '用户消息导航');
  const list = element('div', 'message-navigation-list'); nav.append(list);
  const tooltip = element('div', 'message-navigation-preview'); tooltip.hidden = true;
  tooltip.id = `message-navigation-preview-${++navigationId}`; tooltip.setAttribute('role', 'tooltip');
  const feedback = element('div', 'message-navigation-feedback'); feedback.hidden = true;
  const status = element('span', 'message-navigation-status'); status.setAttribute('role', 'status');
  const retry = element('button', 'message-navigation-retry', '重试'); retry.type = 'button';
  feedback.append(status, retry); mount.append(nav, tooltip, feedback);

  let scope, epoch = 0, destroyed = false, idleReady = false, idleHandle, idleIsTimer = false, measureFrame;
  let index = [], indexComplete = false, indexLoaded = false, indexLoading = false, indexError = '', indexAt = 0, indexController, indexPromise;
  let items = [], byId = new Map(), hoveredId, focusedId, tooltipId, prefetchTimer, tooltipTimer;
  let revealVersion = 0, correctionTimer, pointerId, captureTarget, scrubId, scrubMoved = false, suppressClick = false;
  let currentIds = new Set(), observed = new Map(), intersecting = new Set();
  const buttons = new Map(), groups = new Map(), previews = new Map(), previewRequests = new Map(), previewErrors = new Map();
  const flashes = new Map(), waitFrames = new Map();
  const endpoint = () => `/api/threads/${encodeURIComponent(scope.threadId)}`;
  const current = token => {
    const value = getContext();
    return !destroyed && token === epoch && value.threadId === scope?.threadId
      && Object.is(value.generation, scope?.generation) && Boolean(value.connected) === scope?.connected;
  };
  const enabled = () => Boolean(getContext().enabled && scope?.threadId);
  const complete = () => Boolean(getContext().historyComplete || indexComplete);
  const reducedMotion = () => Boolean(media?.matches);

  function cancelTimers() {
    clearTimeout(prefetchTimer); clearTimeout(tooltipTimer); clearTimeout(correctionTimer);
    prefetchTimer = tooltipTimer = correctionTimer = null;
  }

  function hideTooltip() {
    if (tooltipId) buttons.get(tooltipId)?.removeAttribute('aria-describedby');
    tooltipId = null; tooltip.hidden = true;
  }

  function stopPointer() {
    const captured = captureTarget, id = pointerId;
    pointerId = captureTarget = scrubId = undefined;
    if (captured?.hasPointerCapture?.(id)) captured.releasePointerCapture(id);
    nav.classList.remove('is-scrubbing');
  }

  function abortReads() {
    indexController?.abort(); indexController = null;
    for (const request of previewRequests.values()) request.controller.abort();
    previewRequests.clear(); indexLoading = false; indexPromise = null;
  }

  function syncScope(value) {
    if (scope && scope.threadId === value.threadId && Object.is(scope.generation, value.generation)
      && scope.connected === Boolean(value.connected)) return;
    epoch++; revealVersion++; abortReads(); cancelTimers(); stopPointer(); hideTooltip();
    scope = { threadId: value.threadId, generation: value.generation, connected: Boolean(value.connected) };
    index = []; indexComplete = indexLoaded = false; indexError = ''; indexAt = 0;
    previews.clear(); previewErrors.clear(); currentIds.clear(); hoveredId = focusedId = null;
    intersection?.disconnect(); observed.clear(); intersecting.clear();
  }

  function buildItems() {
    const value = getContext(), turns = value.turns || new Map(), localOrder = value.order || [];
    const positions = new Map(index.map(entry => [entry.turnId, entry]));
    const order = [...positions.keys()];
    for (const id of localOrder) if (!positions.has(id)) { order.push(id); positions.set(id, { turnId: id }); }
    const result = [];
    for (const turnId of order) {
      const turn = turns.get(turnId), loaded = localMessages(turn), local = new Map(loaded.map(message => [message.itemId, message]));
      const remote = previews.get(turnId);
      let messages = [...loaded];
      if (remote && (!turn || partialTurn(turn))) {
        // Both reads are chronological. Shared users anchor the remote opening
        // and tail preview around the larger, contiguous local items window.
        messages = []; let nextLocal = 0, pendingRemote = [];
        const localPositions = new Map(loaded.map((message, index) => [message.itemId, index]));
        for (const [index, message] of remote.previews.entries()) {
          const position = localPositions.get(message.itemId);
          if (position == null) {
            if (index === 0) messages.push(message); else pendingRemote.push(message);
          } else {
            while (nextLocal < position) messages.push(loaded[nextLocal++]);
            messages.push(...pendingRemote, loaded[nextLocal++]); pendingRemote = [];
          }
        }
        messages.push(...loaded.slice(nextLocal), ...pendingRemote);
      }
      const position = positions.get(turnId);
      if (!messages.length) {
        if (remote || turn && !partialTurn(turn)) continue;
        result.push({ ...position, id: placeholderId(turnId), itemId: null, isLoaded: false,
          turnCursor: remote?.turnCursor, prompt: '', response: '', placeholder: true });
      }
      else messages.forEach((message, index) => result.push({ ...position, ...message,
        id: index === 0 ? placeholderId(turnId) : `${turnId}:${message.itemId}`,
        itemId: message.itemId, turnCursor: remote?.turnCursor, isLoaded: local.has(message.itemId), placeholder: false }));
    }
    items = result; byId = new Map(result.map(item => [item.id, item]));
    if (!items.some(item => currentIds.has(item.id))) currentIds = new Set(items.length ? [items.at(-1).id] : []);
  }

  function showFeedback() {
    feedback.hidden = !enabled() || !(indexError || indexLoading && !complete());
    status.textContent = indexError ? `消息导航读取失败：${indexError}` : '正在读取消息导航…';
    retry.hidden = !indexError; retry.disabled = indexLoading;
  }

  function loadIndex(force = false) {
    if (indexLoading) return indexPromise;
    indexPromise = readIndex(force); return indexPromise;
  }

  async function readIndex(force = false) {
    if (!scope?.threadId || !scope.connected || !enabled()
      || !force && (indexError || indexLoaded && Date.now() - indexAt < 30_000)) return;
    const token = epoch, controller = new AbortController(); indexController = controller;
    indexLoading = true; indexError = ''; showFeedback();
    try {
      const result = await api(`${endpoint()}/navigation`, { signal: controller.signal });
      if (!current(token) || controller.signal.aborted) return;
      const entries = Array.isArray(result.items) ? result.items : [];
      index = entries.slice(0, 1000).filter(entry => typeof entry.turnId === 'string' && entry.turnId);
      indexComplete = result.complete === true && !result.nextCursor && entries.length <= 1000;
      indexLoaded = true; indexAt = Date.now();
      buildItems(); renderItems(); scheduleMeasure();
    } catch (error) {
      if (!current(token) || controller.signal.aborted) return;
      indexError = error.message || '请稍后重试。'; indexComplete = false;
    } finally {
      if (current(token) && indexController === controller) {
        indexLoading = false; indexController = null; showFeedback(); scheduleMeasure();
      }
    }
  }

  function tuple(item, view) {
    const query = new URLSearchParams({ view, turnId: item.turnId });
    if (item.turnCursor != null) query.set('turnCursor', item.turnCursor);
    if (item.pageBackwardsCursor != null) query.set('pageBackwardsCursor', item.pageBackwardsCursor);
    if (Number.isInteger(item.descendingOffset)) query.set('descendingOffset', String(item.descendingOffset));
    return query;
  }

  async function ensurePreview(item) {
    if (!item) return false;
    if (previews.has(item.turnId) || item.isLoaded && !partialTurn(getContext().turns?.get(item.turnId))) return true;
    if (previewRequests.has(item.turnId)) return previewRequests.get(item.turnId).promise;
    if (!scope.connected || !enabled()) return false;
    // A new live turn may precede the lightweight index receipt. Keep its local
    // preview usable and let a later hover use the actual server locator.
    if (!hasLocator(item)) return item.isLoaded;
    const token = epoch, controller = new AbortController(), turnId = item.turnId;
    previewErrors.delete(turnId);
    const request = { controller };
    // Defer dispatch so the record exists even if the supplied API rejects synchronously.
    const path = `${endpoint()}/navigation-window?${tuple(item, 'preview')}`;
    request.promise = Promise.resolve().then(async () => {
      try {
        if (!current(token) || controller.signal.aborted) return false;
        const result = await api(path, { signal: controller.signal });
        if (!current(token) || controller.signal.aborted) return false;
        const seen = new Set();
        previews.set(turnId, { turnCursor: result.turnCursor, previews: (result.previews || [])
          .filter(message => typeof message.itemId === 'string' && message.itemId && !seen.has(message.itemId) && seen.add(message.itemId))
          .map(message => ({ itemId: message.itemId, prompt: clip(message.prompt), response: clip(message.response),
            attachments: Array.isArray(message.attachments) ? message.attachments : [] })) });
        buildItems(); renderItems(); scheduleMeasure();
        if (tooltipId) renderTooltip();
        return true;
      } catch (error) {
        if (current(token) && !controller.signal.aborted) {
          if (error.code === 'NAVIGATION_STALE') invalidateIndex();
          else { previewErrors.set(turnId, error.message || '暂时无法预览'); if (tooltipId) renderTooltip(); }
        }
        return false;
      } finally {
        if (previewRequests.get(turnId) === request) previewRequests.delete(turnId);
      }
    });
    previewRequests.set(turnId, request);
    return request.promise;
  }

  function renderTooltip() {
    const item = byId.get(tooltipId), button = buttons.get(tooltipId);
    if (!item || !button || nav.hidden || !enabled()) { hideTooltip(); return; }
    tooltip.replaceChildren();
    const failure = previewErrors.get(item.turnId), loading = item.placeholder && !previews.has(item.turnId) && !failure;
    if (loading) {
      const skeleton = element('div', 'message-navigation-preview-loading', '正在读取消息…');
      skeleton.setAttribute('role', 'status'); tooltip.append(skeleton);
    } else if (failure) {
      tooltip.append(element('p', 'message-navigation-preview-unavailable', '暂时无法预览，重新悬停或点击可重试。'));
    } else {
      tooltip.append(element('p', 'message-navigation-preview-prompt', item.prompt || '无内容'));
      if (item.response) {
        const response = element('div', 'message-navigation-preview-response');
        if (renderPreview) renderPreview(response, item.response); else response.textContent = item.response;
        tooltip.append(response);
      }
      const attachments = item.attachments || [];
      if (attachments.length) {
        const outputs = element('div', 'message-navigation-preview-attachments');
        for (const attachment of attachments.slice(0, 2)) {
          const type = typeof attachment === 'object' && attachment ? attachment.type : '';
          const label = typeof attachment === 'string' ? attachment : attachment?.name || attachment?.label || '附件';
          outputs.append(element('span', 'message-navigation-preview-attachment', `${type === 'image' ? '▧' : '▱'} ${clip(label, 80)}`));
        }
        if (attachments.length > 2) outputs.append(element('span', 'message-navigation-preview-extra', `+${attachments.length - 2}`));
        tooltip.append(outputs);
      }
    }
    tooltip.hidden = false; positionTooltip(button);
  }

  function positionTooltip(button = buttons.get(tooltipId)) {
    if (!button || tooltip.hidden) return;
    const rect = button.getBoundingClientRect(), host = mount.getBoundingClientRect();
    tooltip.style.left = `${rect.right - host.left}px`;
    const height = tooltip.getBoundingClientRect().height;
    const top = Math.max(8, Math.min((win.innerHeight || Infinity) - height - 8, rect.top + rect.height / 2 - height / 2));
    tooltip.style.top = `${top - host.top}px`;
  }

  function openTooltip(id) {
    if (tooltipId !== id) hideTooltip();
    tooltipId = id; buttons.get(id)?.setAttribute('aria-describedby', tooltip.id); renderTooltip();
  }

  function hover(id) {
    clearTimeout(prefetchTimer); clearTimeout(tooltipTimer);
    hoveredId = id; paintMarkers();
    if (pointerId != null) return;
    prefetchTimer = setTimeout(() => { const item = byId.get(id); if (hoveredId === id && item) ensurePreview(item); }, 150);
    tooltipTimer = setTimeout(() => { if (hoveredId === id) openTooltip(id); }, 250);
  }

  function leave(id) {
    if (hoveredId !== id) return;
    hoveredId = null; clearTimeout(prefetchTimer); clearTimeout(tooltipTimer);
    if (focusedId !== id && pointerId == null) hideTooltip();
    paintMarkers();
  }

  function createButton(id) {
    const button = element('button', 'message-navigation-item'); button.type = 'button'; button.dataset.navigationId = id;
    const marker = element('span', 'message-navigation-marker'); marker.setAttribute('aria-hidden', 'true'); button.append(marker);
    button.addEventListener('pointerenter', () => hover(id));
    button.addEventListener('pointerleave', () => leave(id));
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) { focusedId = id; paintMarkers(); openTooltip(id); ensurePreview(byId.get(id)); }
    });
    button.addEventListener('blur', () => { if (focusedId === id) focusedId = null; if (hoveredId !== id) hideTooltip(); paintMarkers(); });
    button.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      const item = byId.get(id); if (item) jump(item, { behavior: 'smooth', flash: true });
    });
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !enabled()) return;
      clearTimeout(prefetchTimer); clearTimeout(tooltipTimer); openTooltip(id);
      ensurePreview(byId.get(id));
      pointerId = event.pointerId; captureTarget = button; scrubId = id; scrubMoved = suppressClick = false;
      button.setPointerCapture?.(pointerId); nav.classList.add('is-scrubbing'); paintMarkers();
    });
    return button;
  }

  function orderChildren(parent, children) {
    children.forEach((child, index) => { if (parent.children[index] !== child) parent.insertBefore(child, parent.children[index] || null); });
    while (parent.children.length > children.length) parent.lastElementChild.remove();
  }

  function renderItems() {
    const retained = new Set(items.map(item => item.id)), retainedGroups = new Set(), groupNodes = [];
    for (const [id, button] of buttons) if (!retained.has(id)) { button.remove(); buttons.delete(id); }
    for (let start = 0; start < items.length; start += 64) {
      const slice = items.slice(start, start + 64), key = slice[0].id;
      let group = groups.get(key);
      if (!group) { group = element('div', 'message-navigation-group'); groups.set(key, group); }
      retainedGroups.add(key); group.style.height = `${slice.length * 10}px`;
      orderChildren(group, slice.map((item, index) => {
        let button = buttons.get(item.id);
        if (!button) { button = createButton(item.id); buttons.set(item.id, button); }
        button.setAttribute('aria-label', `消息 ${start + index + 1}：${clip(item.prompt || '读取消息预览', 80)}`);
        button.setAttribute('aria-posinset', String(start + index + 1)); button.setAttribute('aria-setsize', String(items.length));
        return button;
      }));
      groupNodes.push(group);
    }
    orderChildren(list, groupNodes);
    for (const [key, group] of groups) if (!retainedGroups.has(key)) { group.remove(); groups.delete(key); }
    paintMarkers();
  }

  function paintMarkers() {
    const target = scrubId || hoveredId || focusedId, targetIndex = items.findIndex(item => item.id === target);
    nav.classList.toggle('is-targeting', targetIndex >= 0);
    items.forEach((item, index) => {
      const button = buttons.get(item.id); if (!button) return;
      const distance = targetIndex < 0 ? Infinity : Math.abs(index - targetIndex);
      button.style.setProperty('--message-navigation-progress', String([1, .7, .4, .2][distance] || 0));
      button.classList.toggle('is-target', distance === 0);
      button.classList.toggle('is-wave-neighbor', distance <= 3);
      button.setAttribute('aria-current', String(currentIds.has(item.id)));
    });
  }

  function findTarget(item) {
    if (!item.itemId) return null;
    for (const candidate of content.querySelectorAll('[data-item-id]')) {
      if (candidate.dataset.itemId === item.itemId && candidate.closest('[data-turn-id]')?.dataset.turnId === item.turnId
        && !candidate.closest('[hidden]')) return candidate;
    }
    return null;
  }

  function targetMap() {
    const result = new Map();
    for (const node of content.querySelectorAll('[data-item-id]')) {
      if (node.closest('[hidden]')) continue;
      const turnId = node.closest('[data-turn-id]')?.dataset.turnId; if (!turnId) continue;
      if (!result.has(turnId)) result.set(turnId, new Map());
      result.get(turnId).set(node.dataset.itemId, node);
    }
    return result;
  }

  function resolveItem(item) {
    return item.itemId ? items.find(value => value.turnId === item.turnId && value.itemId === item.itemId) || item : byId.get(item.id);
  }

  function invalidateIndex() {
    epoch++; revealVersion++; abortReads(); cancelTimers(); stopPointer(); hideTooltip();
    index = []; indexComplete = indexLoaded = false; indexAt = 0;
    indexError = '消息位置已变化，请重试读取导航。'; previews.clear(); previewErrors.clear();
    buildItems(); renderItems(); showFeedback(); scheduleMeasure();
  }

  function bubble(target) {
    return target.querySelector('.message-user-content') || target.querySelector('[aria-label="User attachment"], img[alt="User attachment"]') || target;
  }

  function scrollTarget(target, behavior, minimumOffset = 0) {
    const bounds = scroll.getBoundingClientRect();
    const scale = scroll.offsetHeight > 0 ? bounds.height / scroll.offsetHeight : 1;
    const offset = (target.getBoundingClientRect().top - bounds.top) / (scale > 0 ? scale : 1) - scroll.clientTop;
    if (minimumOffset && Math.abs(offset) <= minimumOffset) return;
    // scrollIntoView also scrolls overflow:hidden ancestors, including the shell.
    scroll.scrollTo({ top: scroll.scrollTop + offset, behavior });
  }

  function flashTarget(target) {
    if (reducedMotion()) return;
    const node = bubble(target);
    clearTimeout(flashes.get(node)); node.classList.remove('message-navigation-flash');
    // Restart the single bubble animation when navigating back to the same message.
    node.getBoundingClientRect(); node.classList.add('message-navigation-flash');
    flashes.set(node, setTimeout(() => { node.classList.remove('message-navigation-flash'); flashes.delete(node); }, 1400));
  }

  async function waitForTarget(item, token, version) {
    const deadline = Date.now() + 1500;
    while (current(token) && version === revealVersion && enabled()) {
      const target = findTarget(item); if (target) return target;
      if (Date.now() >= deadline) break;
      await new Promise(resolve => {
        const id = frame(() => { waitFrames.delete(id); resolve(); });
        waitFrames.set(id, resolve);
      });
    }
    return null;
  }

  async function jump(original, { behavior = 'smooth', flash = false, keyboard = false } = {}) {
    if (!original || !enabled() || behavior === 'instant' && !original.isLoaded) return false;
    const token = epoch, version = ++revealVersion;
    clearTimeout(correctionTimer);
    try {
      onHoldViewport?.();
      let item = original, target = findTarget(item), revealed = false;
      if (!target) {
        if (!onReveal || !scope.connected) return false;
        if (!item.isLoaded && !hasLocator(item)) {
          await loadIndex(true);
          if (!current(token) || version !== revealVersion || !enabled()) return false;
          item = resolveItem(original);
          if (!hasLocator(item)) { showNotice('消息索引尚未就绪，可稍后重试。'); return false; }
        }
        if (!item.itemId && !await ensurePreview(item)) {
          if (current(token) && version === revealVersion && enabled()) showNotice('消息预览暂不可用，可再次点击重试。');
          return false;
        }
        if (!current(token) || version !== revealVersion || !enabled()) return false;
        item = resolveItem(original);
        if (!item?.itemId) return false;
        const result = await onReveal({ turnId: item.turnId, itemId: item.itemId, turnCursor: item.turnCursor,
          pageBackwardsCursor: item.pageBackwardsCursor, descendingOffset: item.descendingOffset, id: item.id });
        if (result === false || !current(token) || version !== revealVersion || !enabled()) return false;
        revealed = true; target = await waitForTarget(item, token, version);
      }
      if (!current(token) || version !== revealVersion || !enabled()) return false;
      if (!target) { showNotice('消息位置暂未显示，可再次点击重试。'); return false; }
      const actualBehavior = reducedMotion() || revealed ? 'instant' : behavior;
      scrollTarget(keyboard ? bubble(target) : target, actualBehavior);
      currentIds = new Set([item.id]); paintMarkers();
      if (flash) flashTarget(target);
      if (keyboard && actualBehavior === 'smooth') correctionTimer = setTimeout(() => {
        if (current(token) && version === revealVersion && enabled()) {
          const found = findTarget(item), node = found && bubble(found);
          if (node) scrollTarget(node, 'smooth', 24);
        }
      }, 350);
      return true;
    } catch (error) {
      if (current(token) && version === revealVersion && enabled()) {
        if (error.code === 'NAVIGATION_STALE') invalidateIndex();
        else showNotice(`消息定位失败，可再次点击重试：${error.message}`);
      }
      return false;
    }
  }

  function pointerMove(event) {
    if (event.pointerId !== pointerId || pointerId == null) return;
    const bounds = list.getBoundingClientRect(), first = buttons.get(items[0]?.id)?.getBoundingClientRect(), last = buttons.get(items.at(-1)?.id)?.getBoundingClientRect();
    const top = Math.max(bounds.top, first?.top ?? bounds.top), bottom = Math.min(bounds.bottom, last?.bottom ?? bounds.bottom);
    const y = Math.max(top + 1, Math.min(bottom - 1, event.clientY));
    const button = doc.elementFromPoint(bounds.left + bounds.width / 2, y)?.closest('.message-navigation-item');
    if (!button || !nav.contains(button) || button.dataset.navigationId === scrubId) return;
    scrubId = button.dataset.navigationId; scrubMoved = true; paintMarkers(); openTooltip(scrubId);
    const item = byId.get(scrubId); if (item) jump(item, { behavior: 'instant', flash: true });
  }

  function pointerFinish(event) {
    if (pointerId == null || event.pointerId !== pointerId) return;
    suppressClick = scrubMoved; stopPointer(); paintMarkers();
    if (hoveredId || focusedId) openTooltip(hoveredId || focusedId); else hideTooltip();
  }

  function keydown(event) {
    if (event.defaultPrevented || !event.altKey || event.shiftKey || event.ctrlKey || event.metaKey
      || !['ArrowUp', 'ArrowDown'].includes(event.key) || !enabled()) return;
    const container = event.target?.closest?.('.thread-scroll-container, .conversation-scroll');
    if (container && container !== scroll) return;
    const known = complete() ? items : items.filter(item => item.isLoaded);
    if (!known.length) return;
    const top = scroll.getBoundingClientRect().top, targets = targetMap();
    const rendered = known.flatMap((item, index) => {
      const target = targets.get(item.turnId)?.get(item.itemId); return target ? [{ index, top: bubble(target).getBoundingClientRect().top }] : [];
    });
    let index;
    if (event.key === 'ArrowUp') {
      const previous = rendered.filter(entry => entry.top < top - 24).at(-1);
      index = previous?.index ?? (rendered[0] ? rendered[0].index - 1 : known.findIndex(item => currentIds.has(item.id)) - 1);
    } else {
      const previous = rendered.filter(entry => entry.top <= top + 24).at(-1);
      index = previous ? previous.index + 1 : rendered[0]?.index ?? known.findIndex(item => currentIds.has(item.id)) + 1;
    }
    const item = known[index];
    if (!item || !findTarget(item) && (!onReveal || !scope.connected)) return;
    event.preventDefault(); jump(item, { keyboard: true });
  }

  function setCurrentFromVisibility() {
    const visible = [...intersecting].flatMap(node => observed.get(node) || []);
    if (!visible.length) return;
    currentIds = new Set(items.slice(Math.min(...visible), Math.max(...visible) + 1).map(item => item.id));
    paintMarkers();
    if (pointerId != null || hoveredId || focusedId || nav.hidden) return;
    const button = buttons.get(items[Math.min(...visible)]?.id); if (!button) return;
    const rect = button.getBoundingClientRect(), bounds = list.getBoundingClientRect();
    if (rect.top < bounds.top) list.scrollTop -= bounds.top - rect.top;
    else if (rect.bottom > bounds.bottom) list.scrollTop += rect.bottom - bounds.bottom;
  }

  const intersection = win.IntersectionObserver ? new win.IntersectionObserver(entries => {
    for (const entry of entries) if (observed.has(entry.target)) {
      if (entry.isIntersecting) intersecting.add(entry.target); else intersecting.delete(entry.target);
    }
    setCurrentFromVisibility();
  }, { root: scroll, rootMargin: '-16px 0px 0px 0px' }) : null;

  function observeTargets() {
    const next = new Map(), seenTurns = new Set(), targets = targetMap();
    items.forEach((item, index) => {
      const target = targets.get(item.turnId)?.get(item.itemId); if (!target) return;
      const node = seenTurns.has(item.turnId) ? target : target.closest('[data-turn-id]') || target;
      seenTurns.add(item.turnId);
      if (!next.has(node)) next.set(node, []); next.get(node).push(index);
    });
    for (const node of observed.keys()) if (!next.has(node)) { intersection?.unobserve(node); intersecting.delete(node); }
    if (intersection) for (const node of next.keys()) if (!observed.has(node)) intersection.observe(node);
    observed = next;
    if (!intersection) {
      const bounds = scroll.getBoundingClientRect();
      intersecting = new Set([...observed.keys()].filter(node => {
        const rect = node.getBoundingClientRect(); return rect.bottom > bounds.top + 16 && rect.top < bounds.bottom;
      }));
    }
    setCurrentFromVisibility();
  }

  function measure() {
    measureFrame = null; if (destroyed) return;
    const outer = scroll.getBoundingClientRect(), inner = content.getBoundingClientRect();
    const scale = scroll.offsetWidth > 0 ? outer.width / scroll.offsetWidth : 1;
    nav.hidden = !(enabled() && idleReady && complete() && items.length >= 4 && (inner.left - outer.left) / (scale > 0 ? scale : 1) >= 48);
    nav.classList.toggle('is-reduced-motion', reducedMotion());
    if (nav.hidden) hideTooltip(); else positionTooltip();
    observeTargets(); showFeedback();
  }

  function scheduleMeasure() { if (!destroyed && measureFrame == null) measureFrame = frame(measure); }
  function refresh() {
    if (destroyed) return Promise.resolve();
    syncScope(getContext()); return loadIndex(true);
  }
  function update() {
    if (destroyed) return;
    syncScope(getContext());
    if (!enabled()) { revealVersion++; cancelTimers(); stopPointer(); hoveredId = focusedId = null; hideTooltip(); }
    buildItems(); renderItems(); scheduleMeasure(); loadIndex();
  }

  retry.addEventListener('click', refresh);
  nav.addEventListener('pointermove', pointerMove); nav.addEventListener('pointerup', pointerFinish);
  nav.addEventListener('pointercancel', pointerFinish); nav.addEventListener('lostpointercapture', pointerFinish);
  doc.addEventListener('keydown', keydown);
  scroll.addEventListener('scroll', scheduleMeasure, { passive: true });
  list.addEventListener('scroll', () => positionTooltip(), { passive: true });
  win.addEventListener('resize', scheduleMeasure); media?.addEventListener?.('change', scheduleMeasure);
  const resize = win.ResizeObserver ? new win.ResizeObserver(scheduleMeasure) : null;
  resize?.observe(scroll); resize?.observe(content);
  const mutation = win.MutationObserver ? new win.MutationObserver(scheduleMeasure) : null;
  if (scroll.firstElementChild) mutation?.observe(scroll.firstElementChild, { attributes: true, attributeFilter: ['style'] });
  if (win.requestIdleCallback) idleHandle = win.requestIdleCallback(() => { idleReady = true; scheduleMeasure(); }, { timeout: 2000 });
  else { idleIsTimer = true; idleHandle = setTimeout(() => { idleReady = true; scheduleMeasure(); }, 0); }
  update();

  return { update, refresh, destroy() {
    if (destroyed) return;
    destroyed = true; epoch++; revealVersion++; abortReads(); cancelTimers(); stopPointer(); hideTooltip();
    if (idleIsTimer) clearTimeout(idleHandle); else win.cancelIdleCallback?.(idleHandle);
    if (measureFrame != null) cancelFrame(measureFrame);
    // Let pending DOM waiters settle so a destroyed module retains no dangling promise.
    for (const [id, resolve] of waitFrames) { cancelFrame(id); resolve(); } waitFrames.clear();
    intersection?.disconnect(); resize?.disconnect(); mutation?.disconnect();
    doc.removeEventListener('keydown', keydown); scroll.removeEventListener('scroll', scheduleMeasure);
    win.removeEventListener('resize', scheduleMeasure); media?.removeEventListener?.('change', scheduleMeasure);
    for (const [node, timer] of flashes) { clearTimeout(timer); node.classList.remove('message-navigation-flash'); }
    flashes.clear(); nav.remove(); tooltip.remove(); feedback.remove();
    if (hostClassAdded) mount.classList.remove('message-navigation-host');
  } };
}
