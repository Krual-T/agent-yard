import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquarePlus, Quote } from 'lucide-react';

export type ResponseQuote = { text: string; messageId: string; start: number; end: number };
type Popup = { quote: ResponseQuote; x: number; y: number; below: boolean };

function readSelection(root: HTMLElement): Popup | undefined {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0).cloneRange();
  const node = range.startContainer;
  const body = (node instanceof Element ? node : node.parentElement)?.closest('[data-markdown-text-style="assistant-message"]');
  const messageId = body?.closest<HTMLElement>('[data-response-id]')?.dataset.responseId;
  if (!body || !messageId || !root.contains(body)) return;
  // Triple-click can include trailing line breaks up to the action bar.
  if (!body.contains(range.endContainer)) {
    const suffix = range.cloneRange();
    suffix.setStart(body, body.childNodes.length);
    if (suffix.toString().trim()) return;
    range.setEnd(body, body.childNodes.length);
  }
  const text = selection.toString().trim();
  if (!text) return;
  const bounds = root.getBoundingClientRect();
  const top = Math.max(0, bounds.top), bottom = Math.min(innerHeight, bounds.bottom);
  const rect = Array.from(range.getClientRects()).find(row => row.width && row.bottom > top && row.top < bottom);
  if (!rect) return;
  const prefix = document.createRange();
  prefix.selectNodeContents(body);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  const below = rect.top < top + 46;
  return { quote: { text, messageId, start, end: start + range.toString().length },
    x: rect.left + rect.width / 2, y: below ? rect.bottom + 8 : rect.top - 8, below };
}

export function ResponseSelection({ root, add, side }: {
  root: RefObject<HTMLDivElement | null>; add(quote: ResponseQuote): void; side?(quote: ResponseQuote): void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<Popup>();
  useEffect(() => {
    let dragging = false, frame = 0;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    function refresh() {
      cancelAnimationFrame(frame);
      if (!dragging) frame = requestAnimationFrame(() => setPopup(root.current ? readSelection(root.current) : undefined));
    }
    window.addEventListener('pointerdown', event => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      dragging = true;
      cancelAnimationFrame(frame);
      setPopup(undefined);
    }, options);
    function release() { dragging = false; refresh(); }
    window.addEventListener('pointerup', release, options);
    window.addEventListener('pointercancel', release, options);
    window.addEventListener('keyup', event => event.key === 'Escape' ? setPopup(undefined) : refresh(), options);
    document.addEventListener('selectionchange', refresh, options);
    window.addEventListener('resize', refresh, options);
    window.addEventListener('scroll', refresh, { ...options, capture: true });
    return () => { controller.abort(); cancelAnimationFrame(frame); };
  }, [root]);
  if (!popup) return null;
  function choose(action: (quote: ResponseQuote) => void) {
    if (!popup) return;
    window.getSelection()?.removeAllRanges();
    setPopup(undefined);
    action(popup.quote);
  }
  return createPortal(<div ref={menu} data-floating-chat-annotation-layer="" className="yard-response-selection"
    style={{ left: popup.x, top: popup.y, transform: 'translate(clamp(' + (8 - popup.x) + 'px, -50%, calc(' +
      (innerWidth - popup.x - 8) + 'px - 100%)), ' + (popup.below ? '0' : '-100%') + ')' }}
    onMouseDown={event => event.preventDefault()}>
    <button type="button" onClick={() => choose(add)}><Quote size={15} />添加到对话</button>
    {side && <button type="button" onClick={() => choose(side)}><MessageSquarePlus size={15} />在侧边聊天中提问</button>}
  </div>, document.body);
}
