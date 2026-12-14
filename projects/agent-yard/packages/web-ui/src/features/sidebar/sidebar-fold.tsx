import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

// Keep the rows mounted only for the duration of a close. An interrupted
// animation starts from its painted height, even if it was a "show more".
export function SidebarFold({ open, id, className, inert, limit, children }: {
  open: boolean; id?: string; className?: string; inert?: boolean; limit?: number; children(): ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const previous = useRef(open);
  const motion = useRef<Animation | null>(null);
  const beforeMore = useRef<number | null>(null);
  useLayoutEffect(() => {
    const node = body.current!;
    const changed = open !== previous.current;
    previous.current = open;
    const more = beforeMore.current;
    beforeMore.current = null;
    if (!changed && (more == null || !open)) return;

    const running = motion.current;
    const from = running || !open ? node.getBoundingClientRect().height : more ?? 0;
    const opacity = running ? Number(getComputedStyle(node).opacity) : changed && open ? 0 : 1;
    running?.cancel();
    motion.current = null;
    const to = open ? node.scrollHeight : 0;
    if (from === to || document.documentElement.dataset.reducedMotion === 'true' ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMounted(open);
      return;
    }
    if (open) setMounted(true);
    const animation = node.animate([
      { height: from + 'px', opacity, overflow: 'clip' },
      { height: to + 'px', opacity: open ? 1 : 0, overflow: 'clip' },
    ], { duration: changed ? open ? 160 : 130 : 150, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'both' });
    motion.current = animation;
    animation.onfinish = () => {
      if (motion.current !== animation) return;
      motion.current = null;
      animation.cancel();
      setMounted(open);
    };
  }, [open, limit]);
  useLayoutEffect(() => () => motion.current?.cancel(), []);

  return <div ref={body} id={id} className={className} data-sidebar-fold="" hidden={!open && !mounted}
    inert={inert || !open} onClickCapture={event => {
      const button = (event.target as Element).closest('.yard-source-project-more, [data-source-recent-more]');
      if (event.isTrusted && button?.closest('[data-sidebar-fold]') === event.currentTarget) {
        beforeMore.current = event.currentTarget.getBoundingClientRect().height;
      }
    }}>
    {(open || mounted) && children()}
  </div>;
}
