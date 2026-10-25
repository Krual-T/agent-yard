// Codex's ordinary user-message path uses 20 lines, a separate ellipsis line,
// and an expanded value tied to the exact text rather than the turn status.
const LINES = 20;
const PREVIEW_LENGTH = LINES * 512;

export function createUserMessageText({ holdViewport = () => {} } = {}) {
  const element = document.createElement('div'); element.className = 'message-user-text';
  const preview = document.createElement('div'); preview.className = 'message-user-preview';
  const body = document.createElement('div'); body.className = 'message-user-text-body';
  const ellipsis = document.createElement('span'); ellipsis.className = 'message-user-ellipsis';
  ellipsis.textContent = '…'; ellipsis.setAttribute('aria-hidden', 'true');
  const toggle = document.createElement('button'); toggle.className = 'message-user-toggle'; toggle.type = 'button';
  toggle.setAttribute('data-thread-find-skip', 'true'); toggle.setAttribute('data-markdown-copy', 'exclude');
  preview.append(body); element.append(preview, ellipsis, toggle);
  let text, expandedText = null, measuredCollapsible = false, printing = false, disposed = false;

  function paint() {
    const collapsible = text.length > PREVIEW_LENGTH || measuredCollapsible;
    const expanded = expandedText === text;
    const collapsed = !printing && collapsible && !expanded;
    const visible = collapsed ? text.slice(0, PREVIEW_LENGTH) : text;
    if (body.textContent !== visible) body.textContent = visible;
    preview.style.maxHeight = collapsed ? `${LINES - 1}lh` : '';
    preview.classList.toggle('is-collapsed', collapsed);
    ellipsis.hidden = !collapsed;
    toggle.hidden = printing || !collapsible;
    toggle.textContent = expanded ? '收起' : '展开更多';
    toggle.setAttribute('aria-expanded', String(expanded));
  }

  function measure() {
    if (disposed || text === undefined || printing || text.length > PREVIEW_LENGTH || Math.floor(body.clientWidth) <= 0) return;
    const style = window.getComputedStyle(body);
    const fontSize = Number.parseFloat(style.fontSize);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const height = Number.isFinite(lineHeight) ? lineHeight : (Number.isFinite(fontSize) ? fontSize : 13) * 1.5;
    const collapsible = Math.ceil(body.scrollHeight) > Math.ceil(height * LINES) + 1;
    if (collapsible !== measuredCollapsible) { measuredCollapsible = collapsible; paint(); }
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
      disposed = true; resize.disconnect();
      window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('afterprint', afterPrint);
    },
  };
}
