import {
  DEFAULT_TURN_WINDOW_CONFIG,
  initialTurnWindow,
  jumpTurnWindowToIndex,
  jumpTurnWindowToLatest,
  reconcileTurnWindow,
  shiftTurnWindowEarlier,
  shiftTurnWindowLater,
  turnWindowBounds,
  type TurnWindowConfig,
  type TurnWindowState,
} from '@agent-yard/agent-core';
import { ChevronRight } from 'lucide-react';
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';

interface ScrollAnchor {
  turnId: string;
  top: number;
}

function findTurnElements(content: HTMLElement | null): HTMLElement[] {
  if (!content) return [];
  return Array.from(content.querySelectorAll<HTMLElement>('[data-message-navigation-turn]'));
}

function captureVisibleAnchor(scroller: HTMLElement | null, content: HTMLElement | null, edge: 'top' | 'bottom'): ScrollAnchor | null {
  if (!scroller || !content) return null;
  const nodes = findTurnElements(content);
  if (!nodes.length) return null;
  const viewRect = scroller.getBoundingClientRect();
  if (edge === 'top') {
    const visible = nodes.find(node => node.getBoundingClientRect().bottom > viewRect.top + 4) ?? nodes[0]!;
    const turnId = visible.dataset.messageNavigationTurn;
    return turnId ? { turnId, top: visible.getBoundingClientRect().top } : null;
  }
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]!;
    if (node.getBoundingClientRect().top < viewRect.bottom - 4) {
      const turnId = node.dataset.messageNavigationTurn;
      if (turnId) return { turnId, top: node.getBoundingClientRect().top };
    }
  }
  const fallback = nodes.at(-1)!;
  const turnId = fallback.dataset.messageNavigationTurn;
  return turnId ? { turnId, top: fallback.getBoundingClientRect().top } : null;
}

export interface UseTurnWindowOptions {
  scopeKey: string;
  scroller: RefObject<HTMLDivElement | null>;
  content: RefObject<HTMLDivElement | null>;
  follow: RefObject<boolean>;
  config?: Partial<TurnWindowConfig>;
}

export interface TurnWindowHandle<T> {
  visibleTurns: readonly T[];
  start: number;
  end: number;
  hasEarlier: boolean;
  hasLater: boolean;
  isAtLatest: boolean;
  shiftEarlier(preservePosition?: boolean): boolean;
  shiftLater(preservePosition?: boolean): boolean;
  jumpToTurnId(turnId: string): boolean;
  jumpToLatest(): void;
  captureTopAnchor(): void;
}

/**
 * Shared bounded sliding-window hook over an ordered list of turns.
 * Keeps at most `maxSize` turns mounted in the DOM and preserves exact scroll
 * position across both head prepends and head/tail evictions.
 */
export function useTurnWindow<T extends { id: string }>(
  turns: readonly T[],
  { scopeKey, scroller, content, follow, config }: UseTurnWindowOptions,
): TurnWindowHandle<T> {
  const effectiveConfig = useMemo<TurnWindowConfig>(() => ({
    initialSize: config?.initialSize ?? DEFAULT_TURN_WINDOW_CONFIG.initialSize,
    stepSize: config?.stepSize ?? DEFAULT_TURN_WINDOW_CONFIG.stepSize,
    maxSize: config?.maxSize ?? DEFAULT_TURN_WINDOW_CONFIG.maxSize,
  }), [config?.initialSize, config?.stepSize, config?.maxSize]);

  const turnIds = useMemo(() => turns.map(turn => turn.id), [turns]);
  const [state, setState] = useState<{ scope: string; ids: readonly string[]; window: TurnWindowState }>(() => ({
    scope: scopeKey,
    ids: turnIds,
    window: initialTurnWindow(turnIds.length, effectiveConfig),
  }));

  const pendingAnchor = useRef<ScrollAnchor | null>(null);

  // Reconcile synchronously in render state whenever scope or backing turn IDs change.
  let activeWindow = state.window;
  if (state.scope !== scopeKey) {
    activeWindow = initialTurnWindow(turnIds.length, effectiveConfig);
    setState({ scope: scopeKey, ids: turnIds, window: activeWindow });
  } else if (state.ids !== turnIds) {
    const sameOrder = state.ids.length === turnIds.length && state.ids.every((id, i) => id === turnIds[i]);
    if (!sameOrder) {
      activeWindow = reconcileTurnWindow(state.window, state.ids, turnIds, effectiveConfig);
      setState({ scope: scopeKey, ids: turnIds, window: activeWindow });
    }
  }

  const bounds = turnWindowBounds(activeWindow, turns.length);
  const visibleTurns = useMemo(
    () => turns.slice(bounds.start, bounds.end),
    [turns, bounds.start, bounds.end],
  );

  // Restore scroll anchor synchronously before browser paint after any shift or prepend.
  useLayoutEffect(() => {
    const anchor = pendingAnchor.current;
    const node = scroller.current;
    const body = content.current;
    if (!anchor || !node || !body) return;
    const match = findTurnElements(body).find(el => el.dataset.messageNavigationTurn === anchor.turnId);
    if (!match) return;
    pendingAnchor.current = null;
    const scale = node.offsetWidth ? node.getBoundingClientRect().width / node.offsetWidth : 1;
    const delta = (match.getBoundingClientRect().top - anchor.top) / (scale || 1);
    if (Math.abs(delta) > 0.5) node.scrollTop += delta;
  }, [bounds.start, bounds.end, visibleTurns, scroller, content]);

  const captureTopAnchor = useCallback(() => {
    pendingAnchor.current = captureVisibleAnchor(scroller.current, content.current, 'top');
  }, [scroller, content]);

  const shiftEarlier = useCallback((preservePosition = true): boolean => {
    const result = shiftTurnWindowEarlier(activeWindow, turns.length, effectiveConfig);
    if (!result.changed) return false;
    follow.current = false;
    pendingAnchor.current = preservePosition ? captureVisibleAnchor(scroller.current, content.current, 'top') : null;
    setState({ scope: scopeKey, ids: turnIds, window: result.state });
    return true;
  }, [activeWindow, turns.length, effectiveConfig, follow, scroller, content, scopeKey, turnIds]);

  const shiftLater = useCallback((preservePosition = true): boolean => {
    const result = shiftTurnWindowLater(activeWindow, turns.length, effectiveConfig);
    if (!result.changed) return false;
    follow.current = false;
    pendingAnchor.current = preservePosition ? captureVisibleAnchor(scroller.current, content.current, 'bottom') : null;
    setState({ scope: scopeKey, ids: turnIds, window: result.state });
    return true;
  }, [activeWindow, turns.length, effectiveConfig, follow, scroller, content, scopeKey, turnIds]);

  const jumpToTurnId = useCallback((turnId: string): boolean => {
    const index = turns.findIndex(turn => turn.id === turnId);
    if (index < 0) return false;
    if (index >= bounds.start && index < bounds.end) return true;
    follow.current = false;
    pendingAnchor.current = null;
    setState({
      scope: scopeKey,
      ids: turnIds,
      window: jumpTurnWindowToIndex(index, turns.length, effectiveConfig),
    });
    return true;
  }, [turns, bounds.start, bounds.end, follow, scopeKey, turnIds, effectiveConfig]);

  const jumpToLatest = useCallback(() => {
    pendingAnchor.current = null;
    setState({
      scope: scopeKey,
      ids: turnIds,
      window: jumpTurnWindowToLatest(turns.length, effectiveConfig),
    });
  }, [scopeKey, turnIds, turns.length, effectiveConfig]);

  return {
    visibleTurns,
    start: bounds.start,
    end: bounds.end,
    hasEarlier: bounds.hasEarlier,
    hasLater: bounds.hasLater,
    isAtLatest: bounds.isAtLatest,
    shiftEarlier,
    shiftLater,
    jumpToTurnId,
    jumpToLatest,
    captureTopAnchor,
  };
}

export interface TranscriptViewportProps {
  scrollerRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  followRef: RefObject<boolean>;
  label: string;
  hasEarlier: boolean;
  earlierLoading?: boolean;
  onLoadEarlier(preservePosition: boolean): void;
  hasLater: boolean;
  laterLoading?: boolean;
  onLoadLater(preservePosition: boolean): void;
  isViewingPast: boolean;
  isRunning?: boolean;
  onScrollToLatest(): void;
  onScrollStateChange?(canScrollToEnd: boolean): void;
  rail?: ReactNode;
  status?: ReactNode;
  beforeContent?: ReactNode;
  afterContent?: ReactNode;
  children: ReactNode;
}

const EDGE_THRESHOLD_PX = 48;
const EDGE_COOLDOWN_MS = 140;

/**
 * Shared transcript viewport for Codex and ACP conversations:
 * manages sticky follow-to-bottom, top/bottom windowed edge loading,
 * message navigation rail hosting, and the floating scroll-to-latest control.
 */
export function TranscriptViewport({
  scrollerRef,
  contentRef,
  followRef,
  label,
  hasEarlier,
  earlierLoading = false,
  onLoadEarlier,
  hasLater,
  laterLoading = false,
  onLoadLater,
  isViewingPast,
  isRunning = false,
  onScrollToLatest,
  onScrollStateChange,
  rail,
  status,
  beforeContent,
  afterContent,
  children,
}: TranscriptViewportProps) {
  const [canScrollToEnd, setCanScrollToEnd] = useState(false);
  const lastEdgeTrigger = useRef(0);
  const prevScrollTop = useRef<number | null>(null);
  const onScrollStateChangeRef = useRef(onScrollStateChange);
  onScrollStateChangeRef.current = onScrollStateChange;

  const updateScrollButton = useCallback((next: boolean) => {
    setCanScrollToEnd(prev => {
      if (prev !== next) onScrollStateChangeRef.current?.(next);
      return next;
    });
  }, []);

  const maybeLoadEarlier = useCallback((preservePosition: boolean) => {
    if (!hasEarlier || earlierLoading) return;
    const now = Date.now();
    if (now - lastEdgeTrigger.current < EDGE_COOLDOWN_MS) return;
    lastEdgeTrigger.current = now;
    onLoadEarlier(preservePosition);
  }, [hasEarlier, earlierLoading, onLoadEarlier]);

  const maybeLoadLater = useCallback((preservePosition: boolean) => {
    if (!hasLater || laterLoading) return;
    const now = Date.now();
    if (now - lastEdgeTrigger.current < EDGE_COOLDOWN_MS) return;
    lastEdgeTrigger.current = now;
    onLoadLater(preservePosition);
  }, [hasLater, laterLoading, onLoadLater]);

  useLayoutEffect(() => {
    const node = scrollerRef.current;
    const body = contentRef.current;
    if (!node || !body) return;
    const sync = () => {
      const bottom = node.scrollHeight - node.clientHeight;
      if (followRef.current && !isViewingPast && !hasLater && bottom > 0 && bottom !== node.scrollTop) {
        node.scrollTop = bottom;
      }
      prevScrollTop.current = node.scrollTop;
      updateScrollButton(bottom - node.scrollTop > 12);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    observer.observe(body);
    return () => observer.disconnect();
  }, [scrollerRef, contentRef, followRef, isViewingPast, hasLater, updateScrollButton]);

  const showScrollButton = canScrollToEnd || isViewingPast || hasLater;

  return (
    <div
      className="yard-source-transcript overflow-y-auto"
      role="region"
      aria-label={label}
      ref={scrollerRef}
      onClickCapture={event => {
        if (event.target instanceof Element && event.target.closest('[data-source-inspect]')) {
          followRef.current = false;
        }
      }}
      onWheel={event => {
        const node = event.currentTarget;
        if (event.deltaY < 0 && node.scrollTop <= EDGE_THRESHOLD_PX) {
          maybeLoadEarlier(true);
        } else if (event.deltaY > 0 && hasLater) {
          const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
          if (distance <= EDGE_THRESHOLD_PX) maybeLoadLater(true);
        }
      }}
      onScroll={event => {
        const node = event.currentTarget;
        const previousTop = prevScrollTop.current;
        const currentTop = node.scrollTop;
        prevScrollTop.current = currentTop;
        const movedUp = previousTop !== null && currentTop < previousTop - 0.5;
        const movedDown = previousTop !== null && currentTop > previousTop + 0.5;
        const distance = node.scrollHeight - currentTop - node.clientHeight;
        followRef.current = !isViewingPast && !hasLater && distance <= 12;
        updateScrollButton(!followRef.current);
        if (movedUp && currentTop <= EDGE_THRESHOLD_PX) {
          maybeLoadEarlier(true);
        } else if (movedDown && hasLater && distance <= EDGE_THRESHOLD_PX) {
          maybeLoadLater(true);
        }
      }}
    >
      {beforeContent}
      {rail}
      <div
        className="yard-source-transcript-content"
        ref={contentRef}
        data-thread-user-message-navigation-content="true"
      >
        {hasEarlier && (
          <button
            type="button"
            disabled={earlierLoading}
            className="yard-source-earlier-messages"
            onClick={() => onLoadEarlier(false)}
          >
            Load earlier messages <ChevronRight size={14} aria-hidden="true" />
          </button>
        )}
        {children}
        {hasLater && (
          <button
            type="button"
            disabled={laterLoading}
            className="yard-source-earlier-messages"
            onClick={() => onLoadLater(true)}
          >
            Load later messages <ChevronRight size={14} aria-hidden="true" />
          </button>
        )}
        {afterContent}
      </div>
      {status}
      <div
        className="yard-source-scroll-end"
        data-visible={showScrollButton}
        aria-hidden={!showScrollButton}
        inert={!showScrollButton}
      >
        <button
          type="button"
          aria-label={isViewingPast || hasLater ? 'Back to latest messages' : 'Scroll to bottom'}
          title={isViewingPast || hasLater ? 'Back to latest messages' : 'Scroll to bottom'}
          onClick={() => {
            onScrollToLatest();
            const node = scrollerRef.current;
            if (!node) return;
            followRef.current = true;
            requestAnimationFrame(() => {
              const target = scrollerRef.current;
              if (!target) return;
              target.scrollTop = target.scrollHeight - target.clientHeight;
              updateScrollButton(false);
            });
          }}
        >
          {isRunning && showScrollButton && (
            <span aria-hidden="true" className="yard-scroll-wave"><i /><i /><i /></span>
          )}
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10 3.32v13.19M4.15 10.8 10 16.51l5.85-5.71" />
          </svg>
        </button>
      </div>
    </div>
  );
}
