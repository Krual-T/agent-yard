import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Lightbulb } from 'lucide-react';
import type { AppServerTurn } from '@agent-yard/protocol';
import { onConversationHistoryChanged, request } from '../../platform/host.ts';
import type { QuoteJump } from '../composer/composer-context.tsx';
import { useQuoteLabels } from '../composer/quote-view.tsx';
import { messageNavigationHistory, NavigationTargetChanged, messageMarkers, turnMessageMarkers, type MessageMarker, type NavigationWindow } from './message-navigation-history.ts';
import './message-navigation.css';

export type MessageDestination = Pick<MessageMarker, 'id' | 'turnId'> & { jump?: QuoteJump };
type Target = { id: string; instant: boolean; jump?: QuoteJump };
type Elements = { scroller: RefObject<HTMLDivElement | null>; content: RefObject<HTMLDivElement | null> };
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const anchorFor = (root: Element | null, id: string) => Array.from(root?.querySelectorAll<HTMLElement>('[data-message-navigation-id]') ?? [])
  .find(node => node.dataset.messageNavigationId === id);

function mounted(content: HTMLElement | null, marker: MessageDestination) {
  if (!marker.jump) return !!anchorFor(content, marker.id);
  return Array.from(content?.querySelectorAll<HTMLElement>('[data-message-navigation-turn]') ?? [])
    .some(turn => turn.dataset.messageNavigationTurn === marker.turnId);
}

export function useMessageNavigation({ threadId, hostId, recent, scroller, content, follow, onRevealLocalTurn }: Elements & {
  threadId: string; hostId: string; recent: readonly AppServerTurn[]; follow: RefObject<boolean>;
  onRevealLocalTurn?(turnId: string): boolean;
}) {
  const history = useMemo(() => messageNavigationHistory(hostId, threadId, params => request('thread/turns/list', {
    ...params, threadId,
  }, { hostId })), [threadId, hostId]);
  const [revision, update] = useState(0);
  const [past, setPast] = useState<NavigationWindow>();
  const [target, setTarget] = useState<Target>();
  const labels = useQuoteLabels();
  const [busy, setBusy] = useState<false | 'quote' | 'message'>(false);
  const [error, setError] = useState('');
  const navigation = useRef<AbortController | null>(null);
  const retry = useRef<() => void>(() => {});
  const lifetime = useRef(new AbortController());
  const refresh = useRef<() => Promise<void>>(async () => {});
  const rendered = past ? past.turns.map(turn => recent.find(live => live.id === turn.id) ?? turn) : recent;
  const known = useMemo(() => [...(past?.turns ?? []), ...recent], [past, recent]);
  const markers = useMemo(() => messageMarkers(history.complete ? history.locations : [], known, history.previews), [history, known, revision]);

  useEffect(() => {
    const scope = new AbortController();
    lifetime.current = scope;
    let indexing: AbortController | undefined;
    refresh.current = async () => {
      indexing?.abort();
      const controller = indexing = new AbortController();
      try {
        await history.index(controller.signal);
        if (!scope.signal.aborted) {
          if (history.complete) setPast(current => current ? { ...current,
            before: current.turns[0]?.id !== history.locations[0]?.turnId,
            after: current.turns.at(-1)?.id !== history.locations.at(-1)?.turnId,
          } : current);
          update(value => value + 1);
        }
      }
      catch { /* Loaded messages remain navigable when the directory is unavailable. */ }
    };
    setPast(undefined); setTarget(undefined); setError(''); setBusy(false);
    void refresh.current();
    const off = onConversationHistoryChanged(threadId, (reverted, reattach) => {
      history.invalidate(reattach);
      if (reverted) {
        lifetime.current.abort(); lifetime.current = new AbortController();
        navigation.current?.abort(); history.previews.clear();
        setPast(undefined); setTarget(undefined); setError(''); setBusy(false);
      }
      void refresh.current();
    }, hostId);
    return () => { scope.abort(); lifetime.current.abort(); indexing?.abort(); navigation.current?.abort(); off(); };
  }, [history, threadId, hostId]);

  const preview = useCallback(async (marker: MessageMarker) => {
    if (known.some(turn => turn.id === marker.turnId)) return;
    await history.preview(marker.turnId, lifetime.current.signal);
    if (!lifetime.current.signal.aborted) update(value => value + 1);
  }, [history, known]);

  const reveal = useCallback(async (marker: MessageDestination, smooth = true) => {
    navigation.current?.abort();
    const controller = navigation.current = new AbortController();
    if (!marker.jump) retry.current = () => { void reveal(marker); };
    setError('');
    follow.current = false;
    if (mounted(content.current, marker)) {
      setBusy(false); setTarget({ id: marker.id, jump: marker.jump, instant: !smooth }); return;
    }
    if (recent.some(turn => turn.id === marker.turnId)) {
      setPast(undefined);
      onRevealLocalTurn?.(marker.turnId);
      setBusy(false); setTarget({ id: marker.id, jump: marker.jump, instant: true }); return;
    }
    setBusy(marker.jump ? 'quote' : 'message');
    const cancel = () => { controller.abort(); setBusy(false); };
    const node = scroller.current;
    if (marker.jump) {
      setTarget(undefined);
      node?.addEventListener('wheel', cancel, { passive: true, signal: controller.signal });
      node?.addEventListener('touchmove', cancel, { passive: true, signal: controller.signal });
    }
    try {
      let window: NavigationWindow;
      try { window = await history.around(marker.turnId, controller.signal); }
      catch (error) {
        if (!(error instanceof NavigationTargetChanged)) throw error;
        await refresh.current(); controller.signal.throwIfAborted();
        window = await history.around(marker.turnId, controller.signal);
      }
      controller.signal.throwIfAborted();
      setPast(window); setTarget({ id: marker.id, jump: marker.jump, instant: true }); update(value => value + 1);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (marker.jump) marker.jump.unavailable();
      else setError(error instanceof Error ? error.message : String(error));
    } finally {
      node?.removeEventListener('wheel', cancel);
      node?.removeEventListener('touchmove', cancel);
      if (navigation.current === controller && !controller.signal.aborted) setBusy(false);
    }
  }, [history, recent, content, scroller, follow, onRevealLocalTurn]);

  const latest = useCallback(() => {
    navigation.current?.abort(); setPast(undefined); setTarget(undefined); setBusy(false); setError('');
    follow.current = true;
    requestAnimationFrame(() => { const node = scroller.current; if (node) node.scrollTop = node.scrollHeight; });
  }, [follow, scroller]);

  const extend = async (direction: 'before' | 'after') => {
    if (!past || !past[direction] || busy) return;
    navigation.current?.abort();
    const controller = navigation.current = new AbortController();
    retry.current = () => { void extend(direction); };
    const node = scroller.current, first = content.current?.querySelector<HTMLElement>('[data-message-navigation-turn]');
    const top = first?.getBoundingClientRect().top;
    follow.current = false; setBusy('message'); setError('');
    try {
      const window = await history.extend(past, direction, controller.signal);
      controller.signal.throwIfAborted(); setPast(window);
      requestAnimationFrame(() => {
        if (controller.signal.aborted || !node || !first?.isConnected || top === undefined) return;
        const scale = node.getBoundingClientRect().width / node.offsetWidth || 1;
        node.scrollTop += (first.getBoundingClientRect().top - top) / scale;
      });
    } catch (error) { if (!controller.signal.aborted) setError(String(error)); }
    finally { if (navigation.current === controller && !controller.signal.aborted) setBusy(false); }
  };

  useLayoutEffect(() => {
    if (target?.jump) return;
    const node = scroller.current, anchor = target && anchorFor(content.current, target.id);
    if (!node || !anchor) return;
    const scale = node.getBoundingClientRect().width / node.offsetWidth || 1;
    follow.current = false;
    node.scrollTo({ top: node.scrollTop + (anchor.getBoundingClientRect().top - node.getBoundingClientRect().top) / scale - 16,
      behavior: target.instant || reducedMotion() ? 'instant' : 'smooth' });
    anchor.dataset.messageNavigationFlash = 'true';
    const timer = setTimeout(() => { delete anchor.dataset.messageNavigationFlash; }, reducedMotion() ? 0 : 1400);
    return () => { clearTimeout(timer); delete anchor.dataset.messageNavigationFlash; };
  }, [target, scroller, content, follow]);

  const clearTarget = useCallback(() => setTarget(undefined), []);
  return { turns: rendered, past, target, busy: !!busy, extend, latest, reveal, clearTarget, scope: JSON.stringify(['codex', hostId, threadId]),
    rail: <MessageNavigationRail scope={JSON.stringify([hostId, threadId])} markers={markers}
      scroller={scroller} content={content} preview={preview} reveal={reveal} />,
    status: (busy || error) ? <div className="yard-source-message-navigation-status" role={error ? 'alert' : 'status'}>
      {error ? <>Could not open this message. <button type="button" onClick={() => retry.current()}>Retry</button></>
        : busy === 'quote' ? labels.opening : 'Opening message…'}
    </div> : null };
}

/**
 * Lightweight local message navigation rail for engine-agnostic windowed transcripts
 * whose full turn metadata is already available locally (e.g. ACP conversations).
 */
export function useLocalMessageNavigation({
  scope,
  turns,
  scroller,
  content,
  follow,
  ensureTurnMounted,
}: Elements & {
  scope: string;
  turns: readonly AppServerTurn[];
  follow: RefObject<boolean>;
  ensureTurnMounted(turnId: string): boolean;
}) {
  const [target, setTarget] = useState<Target>();
  const markers = useMemo(
    () => turns.filter(turn => !turn.id.startsWith('preparing:')).flatMap(turnMessageMarkers),
    [turns],
  );

  useEffect(() => {
    setTarget(undefined);
  }, [scope]);

  const preview = useCallback(async () => {}, []);

  const reveal = useCallback(async (marker: MessageDestination, smooth = true) => {
    follow.current = false;
    if (mounted(content.current, marker)) {
      setTarget({ id: marker.id, jump: marker.jump, instant: !smooth });
      return;
    }
    if (!ensureTurnMounted(marker.turnId) && marker.jump) { setTarget(undefined); marker.jump.unavailable(); return; }
    setTarget({ id: marker.id, jump: marker.jump, instant: true });
  }, [content, follow, ensureTurnMounted]);

  const clearTarget = useCallback(() => {
    setTarget(undefined);
  }, []);

  useLayoutEffect(() => {
    if (target?.jump) return;
    const node = scroller.current;
    const anchor = target && anchorFor(content.current, target.id);
    if (!node || !anchor) return;
    const scale = node.offsetWidth ? node.getBoundingClientRect().width / node.offsetWidth : 1;
    follow.current = false;
    node.scrollTo({
      top: node.scrollTop + (anchor.getBoundingClientRect().top - node.getBoundingClientRect().top) / (scale || 1) - 16,
      behavior: target.instant || reducedMotion() ? 'instant' : 'smooth',
    });
    anchor.dataset.messageNavigationFlash = 'true';
    const timer = setTimeout(() => { delete anchor.dataset.messageNavigationFlash; }, reducedMotion() ? 0 : 1400);
    return () => { clearTimeout(timer); delete anchor.dataset.messageNavigationFlash; };
  }, [target, scroller, content, follow]);

  return {
    target, scope, reveal,
    clearTarget,
    rail: <MessageNavigationRail scope={scope} markers={markers} scroller={scroller} content={content} preview={preview} reveal={reveal} />,
  };
}

export function MessageNavigationRail({ scope, markers, scroller, content, preview, reveal }: Elements & {
  scope: string; markers: MessageMarker[]; preview(marker: MessageMarker): Promise<void>; reveal(marker: MessageMarker, smooth?: boolean): Promise<void>;
}) {
  const [room, setRoom] = useState(false);
  const [planHost, setPlanHost] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState<string[]>([]);
  const [hover, setHover] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const [tooltip, setTooltip] = useState<string>();
  const [previewError, setPreviewError] = useState<string>();
  const [previewing, setPreviewing] = useState<string>();
  const [tooltipTop, setTooltipTop] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const dragging = useRef(false);
  const suppressClick = useRef(false);
  const pressed = useRef<MessageMarker | undefined>(undefined);
  const keyboardTarget = useRef<string | undefined>(undefined);
  const latest = useRef({ markers, reveal }); latest.current = { markers, reveal };
  const plans = markers.filter(marker => marker.kind === 'plan');
  const railMarkers = planHost ? markers.filter(marker => marker.kind !== 'plan') : markers;
  const singleId = railMarkers.length === 1 && railMarkers[0]!.kind !== 'plan' ? railMarkers[0]!.id : undefined;
  const [offscreen, setOffscreen] = useState(false);
  const visible = room && (singleId !== undefined ? offscreen : railMarkers.length > 0);

  useLayoutEffect(() => {
    setOffscreen(false);
    const root = scroller.current;
    if (!root || singleId === undefined) return;
    const prompt = anchorFor(content.current, singleId);
    if (!prompt) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(entry!.intersectionRatio < 1), { root, threshold: [0, 1] });
    observer.observe(prompt);
    return () => observer.disconnect();
  }, [scope, singleId, scroller, content]);
  const selected = markers.find(marker => marker.id === (hover ?? focused));
  const previewMarker = markers.find(marker => marker.id === tooltip);
  const targetIndex = railMarkers.findIndex(marker => marker.id === hover);

  useLayoutEffect(() => {
    const workspace = scroller.current?.closest('.yard-source-workspace') ?? document.body;
    // Summary mounts independently of the transcript, including its narrow
    // popover. Only the matching conversation can own this portal slot.
    const locate = () => {
      const slot = Array.from(workspace.querySelectorAll<HTMLElement>('[data-plan-navigation-scope]'))
        .find(node => node.dataset.planNavigationScope === scope) ?? null;
      setPlanHost(current => current === slot ? current : slot);
    };
    const observer = new MutationObserver(locate);
    observer.observe(workspace, { childList: true, subtree: true });
    locate();
    return () => observer.disconnect();
  }, [scope, scroller]);

  useEffect(() => {
    const node = scroller.current, body = content.current;
    if (!node || !body) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollRect = node.getBoundingClientRect(), contentRect = body.getBoundingClientRect();
        const scale = node.offsetWidth ? scrollRect.width / node.offsetWidth : 1;
        setRoom((contentRect.left - scrollRect.left) / (scale || 1) >= 48);
      });
    };
    const sizes = new ResizeObserver(measure); sizes.observe(node); sizes.observe(body);
    // The pinned client also observes style changes, which catches CSS zoom and pane transitions.
    const styles = new MutationObserver(measure);
    for (let parent: Element | null = body; parent; parent = parent.parentElement) styles.observe(parent, { attributes: true, attributeFilter: ['style', 'class'] });
    window.addEventListener('resize', measure); measure();
    return () => { sizes.disconnect(); styles.disconnect(); window.removeEventListener('resize', measure); cancelAnimationFrame(frame); };
  }, [scroller, content]);

  useEffect(() => {
    const node = scroller.current, body = content.current;
    if (!node || !body) return;
    const intersecting = new Set<string>();
    const observed = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.messageNavigationTurn!;
        if (entry.isIntersecting) intersecting.add(id); else intersecting.delete(id);
      }
      setActive(markers.filter(marker => intersecting.has(marker.turnId)).map(marker => marker.id));
    }, { root: node, rootMargin: '-16px 0px 0px' });
    const syncObserved = () => {
      const current = new Set(body.querySelectorAll('[data-message-navigation-turn]'));
      for (const el of observed) {
        if (!current.has(el)) {
          observer.unobserve(el);
          observed.delete(el);
          const id = (el as HTMLElement).dataset.messageNavigationTurn;
          if (id) intersecting.delete(id);
        }
      }
      for (const el of current) {
        if (!observed.has(el)) {
          observer.observe(el);
          observed.add(el);
        }
      }
    };
    syncObserved();
    const mutations = new MutationObserver(syncObserved);
    mutations.observe(body, { childList: true });
    return () => { mutations.disconnect(); observer.disconnect(); };
  }, [markers, scroller, content]);

  useEffect(() => {
    if (!visible) { setHover(undefined); setFocused(undefined); setTooltip(undefined); }
  }, [visible]);
  useEffect(() => {
    if (!selected || !visible) return;
    let current = true;
    setPreviewError(undefined);
    const prefetch = setTimeout(() => {
      setPreviewing(selected.id);
      void preview(selected).catch(() => { if (current) setPreviewError(selected.id); })
        .finally(() => { if (current) setPreviewing(undefined); });
    }, 150);
    const show = setTimeout(() => setTooltip(selected.id), 250);
    return () => { current = false; clearTimeout(prefetch); clearTimeout(show); setTooltip(undefined); };
  }, [selected?.id, visible, preview]);
  useLayoutEffect(() => {
    if (!tooltip || !rail.current) return;
    const button = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-marker-id]') ?? []).find(node => node.dataset.markerId === tooltip);
    if (!button) return;
    const rect = rail.current.getBoundingClientRect(), scale = rect.width / rail.current.offsetWidth || 1;
    setTooltipTop((button.getBoundingClientRect().top - rect.top) / scale - 8);
  }, [tooltip]);
  useEffect(() => {
    if (hover || !active.length || !list.current) return;
    const node = Array.from(list.current.querySelectorAll<HTMLElement>('[data-marker-id]')).find(node => node.dataset.markerId === active[0]);
    if (!node) return;
    if (node.offsetTop < list.current.scrollTop || node.offsetTop + 10 > list.current.scrollTop + list.current.clientHeight) {
      list.current.scrollTop = node.offsetTop - list.current.clientHeight / 2;
    }
  }, [active, hover]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        !['ArrowUp', 'ArrowDown'].includes(event.key) || !scroller.current?.parentElement?.contains(document.activeElement)) return;
      const { markers, reveal } = latest.current;
      if (!markers.length) return;
      const current = markers.findIndex(marker => marker.id === (keyboardTarget.current ?? active[0]));
      const index = Math.max(0, Math.min(markers.length - 1, (current < 0 ? markers.length : current) + (event.key === 'ArrowUp' ? -1 : 1)));
      const marker = markers[index]!; keyboardTarget.current = marker.id;
      event.preventDefault(); void reveal(marker);
    };
    window.addEventListener('keydown', onKey);
    const scroll = () => { keyboardTarget.current = undefined; };
    scroller.current?.addEventListener('wheel', scroll, { passive: true });
    return () => { window.removeEventListener('keydown', onKey); scroller.current?.removeEventListener('wheel', scroll); };
  }, [active, scroller]);

  const parent = scroller.current?.parentElement;
  if (!parent || !visible && !(planHost && plans.length)) return null;
  return createPortal(<>{visible && <nav ref={rail} className="yard-source-message-navigation" aria-label="Message navigation"
    onPointerLeave={() => { if (!dragging.current) setHover(undefined); }}>
    <div ref={list} className="yard-source-message-navigation-list" onScroll={() => setTooltip(undefined)}
      onPointerDown={event => {
        if (event.button !== 0) return;
        dragging.current = true; suppressClick.current = false;
        keyboardTarget.current = undefined;
        pressed.current = markers.find(marker => marker.id === (event.target as Element).closest<HTMLElement>('[data-marker-id]')?.dataset.markerId);
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={event => {
        if (!dragging.current) return;
        const node = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-marker-id]');
        const marker = markers.find(marker => marker.id === node?.dataset.markerId);
        if (!marker || marker.id === hover) return;
        setHover(marker.id); suppressClick.current = true;
        if (anchorFor(content.current, marker.id)) { keyboardTarget.current = marker.id; void reveal(marker, false); }
      }} onPointerUp={event => {
        dragging.current = false;
        if (!rail.current?.contains(document.elementFromPoint(event.clientX, event.clientY))) setHover(undefined);
        if (!suppressClick.current && pressed.current) { keyboardTarget.current = pressed.current.id; void reveal(pressed.current); }
        pressed.current = undefined;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }} onPointerCancel={() => { dragging.current = false; suppressClick.current = true; setHover(undefined); }}>
      {Array.from({ length: Math.ceil(railMarkers.length / 64) }, (_, chunk) => <div className="yard-source-message-navigation-group" key={chunk}>
        {railMarkers.slice(chunk * 64, chunk * 64 + 64).map((marker, offset) => {
          const index = chunk * 64 + offset, distance = Math.abs(index - targetIndex);
          return <button type="button" key={marker.id} data-marker-id={marker.id}
            aria-label={marker.kind === 'plan' ? `Go to plan: ${marker.prompt}` : `Go to message ${index + 1}`}
            data-plan-marker={marker.kind === 'plan' || undefined}
            aria-current={active.includes(marker.id) ? 'location' : undefined} aria-describedby={tooltip === marker.id ? 'yard-message-preview-' + encodeURIComponent(marker.id) : undefined}
            data-targeted={marker.id === hover || undefined} data-active={active.includes(marker.id) || undefined}
            onPointerEnter={() => setHover(marker.id)} onFocus={() => { setFocused(marker.id); void preview(marker).catch(() => setPreviewError(marker.id)); }}
            onBlur={() => setFocused(undefined)} onClick={event => {
              if (event.detail === 0) { keyboardTarget.current = marker.id; void reveal(marker); }
            }}>{marker.kind === 'plan' ? <span className="yard-source-plan-navigation-label">Plan</span> :
              <span className="yard-source-message-navigation-marker" data-neighbor-distance={targetIndex >= 0 && distance <= 3 ? distance : undefined} />}</button>;
        })}
      </div>)}
    </div>
    {previewMarker && <div role="tooltip" id={'yard-message-preview-' + encodeURIComponent(previewMarker.id)} className="yard-source-message-navigation-preview"
      style={{ top: Math.max(-rail.current!.offsetTop + 16, Math.min(tooltipTop, parent.clientHeight - rail.current!.offsetTop - 112)) }}>
      {previewError === previewMarker.id ? <p>Preview unavailable</p> : <>
        <strong dir="auto">{previewMarker.prompt || previewMarker.attachments.join(', ') || (previewing === previewMarker.id ? 'Loading…' : 'Message')}</strong>
        {previewMarker.response && <p dir="auto">{previewMarker.response}</p>}
        {!!previewMarker.attachments.length && <small>{previewMarker.attachments.join(', ')}</small>}
      </>}
    </div>}
  </nav>}
    {planHost && !!plans.length && createPortal(<nav className="yard-source-plan-navigation" aria-label="Plan navigation">
      <h3>Plan</h3>
      {plans.map(marker => <button type="button" key={marker.id} aria-label={`Go to plan: ${marker.prompt}`}
        onClick={() => { keyboardTarget.current = marker.id; void reveal(marker); }}>
        <Lightbulb size={16} aria-hidden="true" /><span dir="auto">{marker.prompt}</span>
      </button>)}
    </nav>, planHost)}
  </>, parent);
}
