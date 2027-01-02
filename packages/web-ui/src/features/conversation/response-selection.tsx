import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { TurnBlock, WorkspaceTurn } from '@agent-yard/agent-core';
import { useComposerContext, type QuoteJump } from '../composer/composer-context.tsx';
import { useQuoteLabels } from '../composer/quote-view.tsx';
import type { MessageDestination } from '../messages/message-navigation.tsx';
import { messageNavigationId } from '../messages/message-navigation-history.ts';

export type ResponseQuote = {
  text: string; messageId: string; start: number; end: number; turnId?: string; sourceScope?: string;
};
type Popup = { quote: ResponseQuote; x: number; y: number; below: boolean };
const bodySelector = '[data-markdown-text-style="assistant-message"]';
const highlightName = 'yard-response-quote';

export function quotedAnswer(jump: QuoteJump | undefined, turn: WorkspaceTurn, blocks: readonly TurnBlock[]) {
  const quote = jump?.quote;
  if (!quote || quote.turnId !== turn.id) return;
  // Opening the Work header also restores omitted items from a summary turn.
  return {
    restore: turn.itemsView !== 'full' && !turn.items.some(item => item.id === quote.messageId),
    sectionKey: blocks.find(block => block.kind === 'answer' && block.item.id === quote.messageId)?.sectionKey,
  };
}

// DOM Range counts UTF-16 units across text nodes. Selection.toString() additionally
// inserts layout breaks between paragraphs, so never use its length for the offsets.
function textRange(body: Element, start: number, end: number) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start) return;
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let offset = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const next = offset + (node as Text).length;
    if (start >= offset && start < next) range.setStart(node, start - offset);
    if (end <= next) { range.setEnd(node, end - offset); return range; }
    offset = next;
  }
}

function readSelection(root: HTMLElement, sourceScope: string): Popup | undefined {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0).cloneRange();
  const node = range.startContainer;
  const body = (node instanceof Element ? node : node.parentElement)?.closest(bodySelector);
  const messageId = body?.closest<HTMLElement>('[data-response-id]')?.dataset.responseId;
  const turnId = body?.closest<HTMLElement>('[data-message-navigation-turn]')?.dataset.messageNavigationTurn;
  if (!body || !messageId || !turnId || !root.contains(body)) return;
  // Triple-click can include trailing line breaks up to the action bar.
  if (!body.contains(range.endContainer)) {
    const suffix = range.cloneRange();
    suffix.setStart(body, body.childNodes.length);
    if (suffix.toString().trim()) return;
    range.setEnd(body, body.childNodes.length);
  }
  const text = selection.toString().trim(), raw = range.toString();
  if (!text || !raw.trim()) return;
  const prefix = document.createRange();
  prefix.selectNodeContents(body);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length + raw.length - raw.trimStart().length;
  const end = start + raw.trim().length;
  const bounds = root.getBoundingClientRect();
  const top = Math.max(0, bounds.top), bottom = Math.min(innerHeight, bounds.bottom);
  const rect = Array.from(textRange(body, start, end)?.getClientRects() ?? []).reverse().find(row =>
    row.width && row.height && row.bottom > top && row.top < bottom && row.right > bounds.left && row.left < bounds.right);
  if (!rect) return;
  const below = rect.bottom + 44 <= bottom || rect.top - top < 44;
  return { quote: { text, messageId, turnId, sourceScope, start, end }, x: rect.right,
    y: below ? Math.min(rect.bottom + 4, bottom - 40) : rect.top - 4, below };
}

function locate(root: HTMLElement, quote: ResponseQuote) {
  const turn = Array.from(root.querySelectorAll<HTMLElement>('[data-message-navigation-turn]'))
    .find(node => node.dataset.messageNavigationTurn === quote.turnId);
  const body = Array.from(turn?.querySelectorAll<HTMLElement>('[data-response-id]') ?? [])
    .find(node => node.dataset.responseId === quote.messageId)?.querySelector(bodySelector);
  if (!body) return;
  const range = textRange(body, quote.start, quote.end);
  if (!range || range.toString().replace(/\s+/gu, '') !== quote.text.replace(/\s+/gu, '')) return;
  if (range.getClientRects().length) return range;
}

function useQuoteJump(root: RefObject<HTMLDivElement | null>, scope: string, clearTarget: () => void, jump?: QuoteJump) {
  useLayoutEffect(() => {
    const node = root.current;
    if (!jump || !node || jump.quote.sourceScope !== scope) return;
    const controller = new AbortController();
    let highlight: Highlight | undefined, timer = 0, frame = 0;
    // A window change or expanding a Work section can mount the answer asynchronously.
    function clear() {
      controller.abort(); observer.disconnect(); clearTimeout(timer); cancelAnimationFrame(frame);
      if (highlight && CSS.highlights.get(highlightName) === highlight) CSS.highlights.delete(highlightName);
    }
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const range = locate(node, jump.quote);
        if (!range) return;
        observer.disconnect(); clearTimeout(timer);
        const box = range.getBoundingClientRect(), viewport = node.getBoundingClientRect();
        if (box.top < viewport.top || box.bottom > viewport.bottom) {
          const scale = viewport.width / node.offsetWidth || 1;
          const offset = Math.max(16, (viewport.height - box.height) / 2);
          const motion = document.documentElement.dataset.reducedMotion;
          const reduced = motion == null ? matchMedia('(prefers-reduced-motion: reduce)').matches : motion === 'true';
          node.scrollTo({ top: node.scrollTop + (box.top - viewport.top - offset) / scale,
            behavior: reduced ? 'instant' : 'smooth' });
        }
        if (CSS.highlights) {
          highlight = new Highlight(range);
          CSS.highlights.set(highlightName, highlight);
        }
        timer = window.setTimeout(clear, 2400);
      });
    };
    const observer = new MutationObserver(schedule);
    observer.observe(node, { subtree: true, childList: true, characterData: true });
    node.addEventListener('wheel', clear, { signal: controller.signal, passive: true });
    node.addEventListener('touchmove', clear, { signal: controller.signal, passive: true });
    timer = window.setTimeout(() => { clear(); clearTarget(); jump.unavailable(); }, 2500);
    schedule();
    return clear;
  }, [root, scope, clearTarget, jump]);
}

export function resolveSelectionPlacement(input: { pointerType: string; coarsePointer: boolean }): 'anchor' | 'dock' {
  return input.pointerType === 'touch' || input.coarsePointer ? 'dock' : 'anchor';
}

export function ResponseSelection({ root, add, side, navigation }: {
  root: RefObject<HTMLDivElement | null>; add(quote: ResponseQuote): void; side?(quote: ResponseQuote): void;
  navigation: { scope: string; reveal(marker: MessageDestination): void; clearTarget(): void; target?: { jump?: QuoteJump } };
}) {
  const { scope, reveal, target } = navigation;
  const labels = useQuoteLabels(), context = useComposerContext();
  const menu = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<'anchor' | 'dock'>('anchor');
  const [popup, setPopup] = useState<Popup>();
  useLayoutEffect(() => {
    if (!context) return;
    context.quoteSource.current = { scope, reveal(jump) {
      const { turnId, messageId } = jump.quote;
      if (turnId) reveal({ id: messageNavigationId(turnId, messageId), turnId, jump });
      else jump.unavailable();
    } };
    return () => { context.quoteSource.current = null; };
  }, [context, scope, reveal]);
  useQuoteJump(root, scope, navigation.clearTarget, target?.jump);
  useEffect(() => {
    // A jump can bring an old native selection back into view. Keep it intact,
    // but only a new selection (not scrolling) should reopen the action menu.
    let dragging = false, dismissed = !!target?.jump, frame = 0;
    if (dismissed) setPopup(undefined);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let pointerType = '', timer = 0;
    const mode = () => resolveSelectionPlacement({ pointerType, coarsePointer: matchMedia('(pointer: coarse)').matches });
    function cancel() { clearTimeout(timer); cancelAnimationFrame(frame); }
    function refresh() {
      cancel();
      if (dragging || dismissed) return;
      const update = () => {
        setPlacement(mode());
        setPopup(root.current ? readSelection(root.current, scope) : undefined);
      };
      if (mode() === 'dock') timer = window.setTimeout(update, 200);
      else frame = requestAnimationFrame(update);
    }
    window.addEventListener('pointerdown', event => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      pointerType = event.pointerType;
      dragging = true;
      dismissed = true;
      cancel();
      if (mode() === 'anchor') setPopup(undefined);
    }, options);
    function release() {
      dragging = false;
      if (dismissed) setPopup(undefined);
      else refresh();
    }
    window.addEventListener('pointerup', release, options);
    window.addEventListener('pointercancel', release, options);
    window.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      dismissed = true; cancel(); setPopup(undefined);
    }, options);
    document.addEventListener('selectionchange', () => { dismissed = false; refresh(); }, options);
    window.addEventListener('resize', refresh, options);
    window.addEventListener('scroll', refresh, { ...options, capture: true });
    return () => { controller.abort(); cancel(); };
  }, [root, scope, target?.jump]);
  if (!popup || popup.quote.sourceScope !== scope) return null;
  function choose(action: (quote: ResponseQuote) => void) {
    setPopup(undefined);
    if (!popup || !root.current) return;
    // A tap can arrive inside the debounce window after adjusting a native handle.
    const quote = placement === 'dock' ? readSelection(root.current, scope)?.quote : popup.quote;
    if (!quote || !locate(root.current, quote)) return;
    window.getSelection()?.removeAllRanges();
    action(quote);
  }
  const composer = placement === 'dock'
    ? root.current?.closest('.yard-source-main')?.querySelector<HTMLElement>('.yard-source-composer')
    : null;
  const composerTop = composer?.getBoundingClientRect().top;
  const dockBottom = composerTop != null && composerTop > 0
    ? Math.min(Math.round(innerHeight * 0.48), Math.max(88, Math.round(innerHeight - composerTop + 12)))
    : undefined;
  return createPortal(<div ref={menu} data-floating-chat-annotation-layer="" className="yard-response-selection"
    data-placement={placement}
    style={placement === 'dock'
      ? (dockBottom ? { '--yard-selection-dock-bottom': `${dockBottom}px` } as CSSProperties : undefined)
      : { left: popup.x, top: popup.y, transform: `translate(clamp(${8 - popup.x}px, 0px, calc(${innerWidth - popup.x - 8}px - 100%)), ${popup.below ? '0' : '-100%'})` }}
    onPointerDown={event => event.preventDefault()}>
    <button type="button" onClick={() => choose(add)}>{labels.quote}</button>
    {side && <button type="button" onClick={() => choose(side)}>{labels.side}</button>}
  </div>, document.body);
}
