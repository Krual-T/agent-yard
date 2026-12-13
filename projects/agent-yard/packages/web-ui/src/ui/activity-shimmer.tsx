import { useEffect, useRef } from 'react';

// Only sweep while the label is in view and motion is allowed.
export function ActivityShimmer({ text, active = true }: { text: string; active?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    const root = document.documentElement;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sweep = 'yard-activity-shimmer-sweeping';
    let visible = false, playing = false;
    let first = 0, interval = 0, end = 0;
    const stop = () => {
      playing = false;
      clearTimeout(first);
      clearInterval(interval);
      clearTimeout(end);
      element.classList.remove(sweep);
    };
    const scan = () => {
      element.classList.add(sweep);
      end = window.setTimeout(() => element.classList.remove(sweep), 1000);
    };
    const sync = () => {
      const reduced = root.dataset.reducedMotion == null ? motion.matches : root.dataset.reducedMotion === 'true';
      const play = visible && !document.hidden && !reduced;
      if (play === playing) return;
      if (!play) { stop(); return; }
      playing = true;
      first = window.setTimeout(() => { scan(); interval = window.setInterval(scan, 4000); }, 600);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; sync(); });
    observer.observe(element);
    const preferences = new MutationObserver(sync);
    preferences.observe(root, { attributes: true, attributeFilter: ['data-reduced-motion'] });
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stop();
      observer.disconnect();
      preferences.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [active]);
  return <span ref={ref} className={active ? 'yard-activity-shimmer' : undefined}>{text}</span>;
}
