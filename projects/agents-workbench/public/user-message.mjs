// Codex's ordinary user-message path uses 20 lines, a separate ellipsis line,
// and an expanded value tied to the exact text rather than the turn status.
const LINES = 20;
const PREVIEW_LENGTH = LINES * 512;

export function createUserMessageText({ holdViewport = () => {}, renderText } = {}) {
  const element = document.createElement('div'); element.className = 'message-user-text';
  const preview = document.createElement('div'); preview.className = 'message-user-preview';
  const body = document.createElement('div'); body.className = 'message-user-text-body' + (renderText ? ' message-content' : '');
  body.setAttribute('dir', 'auto');
  const ellipsis = document.createElement('span'); ellipsis.className = 'message-user-ellipsis';
  ellipsis.textContent = '…'; ellipsis.setAttribute('aria-hidden', 'true');
  const toggle = document.createElement('button'); toggle.className = 'message-user-toggle'; toggle.type = 'button';
  toggle.setAttribute('data-thread-find-skip', 'true'); toggle.setAttribute('data-markdown-copy', 'exclude');
  preview.append(body); element.append(preview, ellipsis, toggle);
  let text, visibleText, expandedText = null, measuredCollapsible = false, printing = false, disposed = false;
  const clipped = new Map();
  const intersections = renderText && typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const entry of entries) if (clipped.has(entry.target)) {
      setVisible(entry.target, entry.isIntersecting && (entry.target.matches('a[href]') ? entry.intersectionRatio > 0 : entry.intersectionRatio >= 1));
    }
  }, { root: preview, threshold: [Number.EPSILON, 1] }) : null;

  function setVisible(target, visible) {
    target.toggleAttribute('inert', !visible);
    const original = clipped.get(target);
    if (!visible) target.setAttribute('aria-hidden', 'true');
    else if (original === null) target.removeAttribute('aria-hidden');
    else target.setAttribute('aria-hidden', original);
  }

  function releaseClipped() {
    intersections?.disconnect();
    for (const target of clipped.keys()) setVisible(target, true);
    clipped.clear();
  }

  function layout(collapsed) {
    preview.style.maxHeight = collapsed ? `${LINES - 1}lh` : '';
    if (!renderText || !collapsed || !(Math.floor(body.clientWidth) > 0)) { releaseClipped(); return; }
    const rect = preview.getBoundingClientRect();
    const scale = preview.offsetHeight === 0 ? 1 : rect.height / preview.offsetHeight;
    const lineHeight = Number.parseFloat(window.getComputedStyle(body).lineHeight);
    if (text.length <= PREVIEW_LENGTH && Number.isFinite(lineHeight)) {
      // An ordinary folded message never cuts through an embedded code block.
      let height = Math.ceil(lineHeight * (LINES - 1));
      for (const block of body.querySelectorAll('.message-code')) {
        const bounds = block.getBoundingClientRect();
        const top = (bounds.top - rect.top) / scale, bottom = (bounds.bottom - rect.top) / scale;
        if (top < height && bottom > height) height = Math.ceil(bottom);
      }
      preview.style.maxHeight = `${height}px`;
    }
    const bounds = preview.getBoundingClientRect();
    // Chromium also puts scrollable pre elements in the keyboard tab order.
    for (const target of body.querySelectorAll('a[href], button, pre, [tabindex]')) {
      if (!clipped.has(target)) {
        if (target.hasAttribute('inert')) continue;
        clipped.set(target, target.getAttribute('aria-hidden')); intersections?.observe(target);
      }
      const box = target.getBoundingClientRect();
      const visible = target.matches('a[href]')
        ? Math.min(box.right, bounds.right) > Math.max(box.left, bounds.left) && Math.min(box.bottom, bounds.bottom) > Math.max(box.top, bounds.top)
        : box.top >= bounds.top && box.bottom <= bounds.bottom && box.left >= bounds.left && box.right <= bounds.right;
      setVisible(target, visible);
    }
  }

  function paint() {
    const collapsible = text.length > PREVIEW_LENGTH || measuredCollapsible;
    const expanded = expandedText === text;
    const collapsed = !printing && collapsible && !expanded;
    const visible = collapsed ? text.slice(0, PREVIEW_LENGTH) : text;
    if (visibleText !== visible) {
      releaseClipped();
      if (renderText) renderText(body, visible); else body.textContent = visible;
      visibleText = visible;
    }
    preview.classList.toggle('is-collapsed', collapsed);
    ellipsis.hidden = !collapsed;
    toggle.hidden = printing || !collapsible;
    toggle.textContent = expanded ? '收起' : '展开更多';
    toggle.setAttribute('aria-expanded', String(expanded));
    layout(collapsed);
  }

  function measure() {
    if (disposed || text === undefined || printing) return;
    if (text.length > PREVIEW_LENGTH) { layout(expandedText !== text); return; }
    if (Math.floor(body.clientWidth) <= 0) return;
    const style = window.getComputedStyle(body);
    const fontSize = Number.parseFloat(style.fontSize);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const height = Number.isFinite(lineHeight) ? lineHeight : (Number.isFinite(fontSize) ? fontSize : 13) * 1.5;
    const collapsible = Math.ceil(body.scrollHeight) > Math.ceil(height * LINES) + 1;
    if (collapsible !== measuredCollapsible) { measuredCollapsible = collapsible; paint(); }
    else layout(collapsible && expandedText !== text);
  }

  const resize = new ResizeObserver(measure); resize.observe(body);
  toggle.addEventListener('click', () => {
    holdViewport();
    expandedText = expandedText === text ? null : text;
    paint();
  });
  const beforePrint = () => { printing = true; if (text !== undefined) paint(); };
  const afterPrint = () => { printing = false; if (text !== undefined) { paint(); measure(); } };
  window.addEventListener('beforeprint', beforePrint); window.addEventListener('afterprint', afterPrint);
  return {
    element,
    update(value) {
      if (disposed || value === text) return;
      text = value; measuredCollapsible = false;
      paint(); measure();
    },
    dispose() {
      disposed = true; resize.disconnect(); releaseClipped();
      window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('afterprint', afterPrint);
    },
  };
}
