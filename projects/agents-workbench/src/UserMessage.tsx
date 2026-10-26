import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { captureSelection } from './Markdown.tsx';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const LINES = 20;
const PREVIEW_LENGTH = LINES * 512;
interface UserMessageOptions {
  holdViewport?: () => void;
  renderText?: (body: HTMLDivElement, text: string) => void;
  renderContent?: (text: string) => ReactNode;
}

function UserMessageText({ text, holdViewport, renderText, renderContent }: UserMessageOptions & { text: string }) {
  const preview = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const [expandedText, setExpandedText] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState({ text, collapsible: false });
  const [printing, setPrinting] = useState(false);
  const collapsible = text.length > PREVIEW_LENGTH || measurement.text === text && measurement.collapsible;
  const expanded = expandedText === text, collapsed = !printing && collapsible && !expanded;
  const visibleText = collapsed ? text.slice(0, PREVIEW_LENGTH) : text;

  useLayoutEffect(() => {
    if (renderText) renderText(body.current!, visibleText);
    else if (!renderContent) body.current!.textContent = visibleText;
  }, [visibleText, renderText, renderContent]);

  useLayoutEffect(() => {
    const content = body.current!, viewport = preview.current!;
    const clipped = new Map<HTMLElement, string | null>();
    function setVisible(target: HTMLElement, visible: boolean) {
      target.toggleAttribute('inert', !visible);
      const original = clipped.get(target);
      if (!visible) target.setAttribute('aria-hidden', 'true');
      else if (original == null) target.removeAttribute('aria-hidden');
      else target.setAttribute('aria-hidden', original);
    }
    const intersections = (renderText || renderContent) && typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        if (clipped.has(target)) setVisible(target, entry.isIntersecting && (target.matches('a[href]') ? entry.intersectionRatio > 0 : entry.intersectionRatio >= 1));
      }
    }, { root: viewport, threshold: [Number.EPSILON, 1] }) : null;
    function releaseClipped() {
      intersections?.disconnect();
      for (const target of clipped.keys()) setVisible(target, true);
      clipped.clear();
    }
    function layout(folded: boolean) {
      viewport.style.maxHeight = folded ? `${LINES - 1}lh` : '';
      if (!(renderText || renderContent) || !folded || !(Math.floor(content.clientWidth) > 0)) { releaseClipped(); return; }
      const rect = viewport.getBoundingClientRect();
      const scale = viewport.offsetHeight === 0 ? 1 : rect.height / viewport.offsetHeight;
      const lineHeight = Number.parseFloat(window.getComputedStyle(content).lineHeight);
      if (text.length <= PREVIEW_LENGTH && Number.isFinite(lineHeight)) {
        // A folded message keeps any code block crossing its boundary whole.
        let height = Math.ceil(lineHeight * (LINES - 1));
        for (const block of content.querySelectorAll('.message-code')) {
          const bounds = block.getBoundingClientRect();
          const top = (bounds.top - rect.top) / scale, bottom = (bounds.bottom - rect.top) / scale;
          if (top < height && bottom > height) height = Math.ceil(bottom);
        }
        viewport.style.maxHeight = `${height}px`;
      }
      const bounds = viewport.getBoundingClientRect();
      for (const target of content.querySelectorAll<HTMLElement>('a[href], button, pre, [tabindex]')) {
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
    function measure() {
      if (printing) return;
      if (text.length > PREVIEW_LENGTH) { layout(collapsed); return; }
      if (Math.floor(content.clientWidth) <= 0) return;
      const style = window.getComputedStyle(content);
      const fontSize = Number.parseFloat(style.fontSize), lineHeight = Number.parseFloat(style.lineHeight);
      const height = Number.isFinite(lineHeight) ? lineHeight : (Number.isFinite(fontSize) ? fontSize : 13) * 1.5;
      const next = Math.ceil(content.scrollHeight) > Math.ceil(height * LINES) + 1;
      setMeasurement(previous => previous.text === text && previous.collapsible === next ? previous : { text, collapsible: next });
      layout(next && !expanded);
    }
    layout(collapsed); measure();
    const resize = new ResizeObserver(measure); resize.observe(content);
    return () => { resize.disconnect(); releaseClipped(); };
  }, [text, renderText, renderContent, collapsed, expanded, printing]);

  useLayoutEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => flushSync(() => setPrinting(false));
    window.addEventListener('beforeprint', before); window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);

  return <>
    <div ref={preview} className={`message-user-preview${collapsed ? ' is-collapsed' : ''}`}>
      <div ref={body} className={`message-user-text-body${renderText || renderContent ? ' message-content' : ''}`} dir="auto">
        {renderContent?.(visibleText)}
      </div>
    </div>
    <span className="message-user-ellipsis" aria-hidden="true" hidden={!collapsed}>…</span>
    <button type="button" className="message-user-toggle" data-thread-find-skip="true" data-markdown-copy="exclude"
      hidden={printing || !collapsible} aria-expanded={expanded} onClick={() => { holdViewport?.(); setExpandedText(expanded ? null : text); }}>
      {expanded ? '收起' : '展开更多'}
    </button>
  </>;
}

export function createUserMessageText(options: UserMessageOptions = {}) {
  const element = document.createElement('div'); element.className = 'message-user-text';
  const root = createRoot(element);
  let text = '', disposed = false;
  const render = () => {
    const restoreSelection = captureSelection(element);
    flushSync(() => root.render(<UserMessageText {...options} text={text} />));
    restoreSelection();
  };
  render();
  return {
    element,
    update(value: string) { if (!disposed && value !== text) { text = value; render(); } },
    dispose() { if (!disposed) { disposed = true; flushSync(() => root.unmount()); } },
  };
}
