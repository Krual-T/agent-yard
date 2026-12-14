import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export function useDesktopSidebar(frame: RefObject<HTMLDivElement | null>, open: boolean, mobile: boolean) {
  const [peek, setPeek] = useState(false);
  const pending = useRef<number>(undefined);
  const panelStart = useRef<Keyframe>(undefined);
  const previous = useRef(open);
  const before = useRef<number>(undefined);
  const anchor = () => frame.current?.querySelector<HTMLElement>('.yard-source-workspace:not([hidden]) [data-codex-composer]');
  const cancelPeek = () => window.clearTimeout(pending.current);
  function hover(show: boolean) {
    cancelPeek();
    if (mobile || open || !matchMedia('(hover: hover)').matches) return;
    pending.current = window.setTimeout(() => setPeek(show), show ? 350 : 150);
  }
  useEffect(() => {
    cancelPeek();
    setPeek(false);
    return cancelPeek;
  }, [mobile, open]);
  useLayoutEffect(() => {
    const changed = previous.current !== open;
    previous.current = open;
    const panel = frame.current?.querySelector<HTMLElement>('.yard-source-sidebar');
    const main = frame.current?.querySelector<HTMLElement>('.yard-source-workspace:not([hidden]) main');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const start = before.current;
    before.current = undefined;
    if (mobile || !changed || !panel || motion.matches || document.documentElement.dataset.reducedMotion === 'true') return;
    const options = { id: 'yard-sidebar-transition', duration: 190, easing: 'cubic-bezier(.2,0,.2,1)' };
    const frames = [{ transform: 'translateX(-100%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }];
    const animations = [panel.animate([panelStart.current ?? frames[open ? 0 : 1], frames[open ? 1 : 0]], options)];
    panelStart.current = undefined;
    const editor = anchor();
    if (main && editor && start !== undefined) {
      const zoom = frame.current!.getBoundingClientRect().width / frame.current!.offsetWidth;
      const distance = (start - editor.getBoundingClientRect().left) / zoom;
      animations.push(main.animate([{ transform: 'translateX(' + distance + 'px)' }, { transform: 'none' }], options));
    }
    const stop = () => animations.forEach(animation => animation.cancel());
    window.addEventListener('resize', stop);
    motion.addEventListener('change', stop);
    return () => {
      stop();
      window.removeEventListener('resize', stop);
      motion.removeEventListener('change', stop);
    };
  }, [frame, open, mobile]);
  return { peek: peek && !mobile && !open, hover, prepare() {
    cancelPeek();
    setPeek(false);
    const panel = frame.current?.querySelector<HTMLElement>('.yard-source-sidebar');
    if (panel) {
      const style = getComputedStyle(panel);
      panelStart.current = { transform: style.transform, opacity: style.opacity };
    }
    before.current = anchor()?.getBoundingClientRect().left;
  } };
}
