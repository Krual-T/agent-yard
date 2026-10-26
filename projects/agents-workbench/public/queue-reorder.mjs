// Preview a move without changing DOM order or native queue contents. Commit
// only once on pointerup; replacing the queue cancels the captured gesture.
export function createQueueReorder({ list, scroller, canReorder, onReorder, announce }) {
  let drag = null, frame = null;
  const idsFor = () => [...list.children].map(row => row.dataset.queueId);
  const moved = (ids, from, to) => {
    const result = [...ids], [id] = result.splice(from, 1); result.splice(to, 0, id); return result;
  };
  function cancel() {
    const previous = drag; drag = null;
    if (frame !== null) globalThis.cancelAnimationFrame?.(frame);
    frame = null;
    if (!previous) return;
    for (const row of previous.rows) { row.style.transform = ''; row.classList.remove('is-dragging'); }
    list.classList.remove('is-dragging');
    previous.handle.setAttribute('aria-pressed', 'false');
    if (previous.handle.hasPointerCapture?.(previous.pointerId)) previous.handle.releasePointerCapture(previous.pointerId);
    if (previous.active) announce?.('已取消移动待发送消息。');
  }
  function valid() {
    if (!drag || !canReorder()) return false;
    const ids = idsFor();
    return ids.length === drag.ids.length && ids.every((id, index) => id === drag.ids[index]);
  }
  function preview() {
    if (!valid()) { cancel(); return; }
    const source = drag.rects[drag.from], last = drag.rects.at(-1);
    const delta = Math.max(drag.rects[0].top - source.top,
      Math.min(last.bottom - source.bottom, drag.y - drag.startY + scroller.scrollTop - drag.scrollTop));
    const center = source.top + source.height / 2 + delta;
    let over = drag.from, distance = Infinity;
    for (let i = 0; i < drag.rects.length; i++) {
      const rect = drag.rects[i], next = Math.abs(center - rect.top - rect.height / 2);
      if (next < distance) { over = i; distance = next; }
    }
    if (over !== drag.over) announce?.(`移至第 ${over + 1} 条，共 ${drag.ids.length} 条。`);
    drag.over = over;
    const order = moved(drag.ids, drag.from, over), positions = new Map();
    let top = drag.rects[0].top;
    for (const id of order) {
      const index = drag.ids.indexOf(id);
      positions.set(id, top); top += drag.rects[index].height;
    }
    for (let i = 0; i < drag.rows.length; i++) drag.rows[i].style.transform =
      `translateY(${i === drag.from ? delta : positions.get(drag.ids[i]) - drag.rects[i].top}px)`;
  }
  function autoScroll() {
    frame = null;
    if (!drag?.active) return;
    if (!valid()) { cancel(); return; }
    const bounds = scroller.getBoundingClientRect(), edge = Math.min(28, bounds.height / 4);
    const speed = drag.y < bounds.top + edge ? -Math.min(12, (bounds.top + edge - drag.y) / 2)
      : drag.y > bounds.bottom - edge ? Math.min(12, (drag.y - bounds.bottom + edge) / 2) : 0;
    if (speed) { scroller.scrollTop += speed; preview(); }
    if (drag) frame = globalThis.requestAnimationFrame?.(autoScroll) ?? null;
  }
  function pointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!valid()) { cancel(); return; }
    drag.y = event.clientY;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 6) return;
      drag.active = true;
      list.classList.add('is-dragging'); drag.rows[drag.from].classList.add('is-dragging');
      drag.handle.setAttribute('aria-pressed', 'true');
      announce?.(`正在移动第 ${drag.from + 1} 条待发送消息。`);
      frame = globalThis.requestAnimationFrame?.(autoScroll) ?? null;
    }
    event.preventDefault(); preview();
  }
  function pointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const previous = drag;
    if (previous.active) { previous.y = event.clientY; preview(); }
    const commit = drag && previous.active && valid() && previous.from !== previous.over;
    const ids = commit ? moved(previous.ids, previous.from, previous.over) : null;
    // Clear capture before rendering the new queue and before lostpointercapture.
    previous.active = false; cancel();
    if (ids) { event.preventDefault(); onReorder(ids); }
  }
  function bind(row, handle) {
    const listeners = [];
    const listen = (type, run) => { handle.addEventListener(type, run); listeners.push([type, run]); };
    handle.setAttribute('aria-pressed', 'false');
    listen('pointerdown', event => {
      if (drag || handle.disabled || event.isPrimary === false || event.button !== 0 || !canReorder()) return;
      const rows = [...list.children], ids = idsFor(), from = ids.indexOf(row.dataset.queueId);
      if (from < 0) return;
      drag = { rows, ids, from, over: from, rects: rows.map(item => item.getBoundingClientRect()), handle,
        pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, y: event.clientY, scrollTop: scroller.scrollTop, active: false };
      try { handle.setPointerCapture(event.pointerId); }
      catch { cancel(); return; }
      event.preventDefault(); handle.focus({ preventScroll: true });
    });
    listen('pointermove', pointerMove);
    listen('pointerup', pointerUp);
    for (const type of ['pointercancel', 'lostpointercapture']) listen(type, event => {
      if (event.pointerId === drag?.pointerId) cancel();
    });
    listen('keydown', event => {
      if (!['ArrowUp', 'ArrowDown'].includes(event.key) || event.isComposing || handle.disabled || drag || !canReorder()) return;
      event.preventDefault();
      const ids = idsFor(), from = ids.indexOf(row.dataset.queueId), to = from + (event.key === 'ArrowUp' ? -1 : 1);
      if (from >= 0 && to >= 0 && to < ids.length) onReorder(moved(ids, from, to));
    });
    return () => {
      if (drag?.handle === handle) cancel();
      for (const [type, run] of listeners) handle.removeEventListener(type, run);
    };
  }
  const escape = event => { if (event.key === 'Escape' && drag) { event.preventDefault(); cancel(); } };
  globalThis.window?.addEventListener('keydown', escape);
  for (const type of ['blur', 'resize']) globalThis.window?.addEventListener(type, cancel);
  globalThis.window?.visualViewport?.addEventListener('resize', cancel);
  return { bind, cancel, sync() { if (drag && !valid()) cancel(); }, dispose() {
    cancel(); globalThis.window?.removeEventListener('keydown', escape);
    for (const type of ['blur', 'resize']) globalThis.window?.removeEventListener(type, cancel);
    globalThis.window?.visualViewport?.removeEventListener('resize', cancel);
  } };
}
