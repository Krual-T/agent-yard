import { Archive, Pencil, Pin, PinOff } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef } from 'react';

export type ThreadAction = 'rename' | 'pin' | 'archive';

export function SidebarThreadMenu({ x, y, trigger, pinned, choose, close }: {
  x: number;
  y: number;
  trigger: HTMLElement;
  pinned: boolean;
  choose(action: ThreadAction): void;
  close(): void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = menu.current!;
    element.showPopover();
    const { width, height } = element.getBoundingClientRect();
    element.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + 'px';
    element.style.top = Math.max(8, y + height + 8 <= innerHeight ? y : y - height) + 'px';
    element.querySelector('button')?.focus();
  }, [x, y]);
  useEffect(() => {
    // The right-click contextmenu event can fire before pointerup in Chromium.
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !trigger.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [close, trigger]);
  return <div ref={menu} role="menu" aria-label="Chat actions" popover="manual" className="yard-source-thread-menu"
    onKeyDown={event => {
      if (event.key === 'Tab' || event.key === 'Escape') {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); }
        trigger.focus({ preventScroll: true });
        close();
        return;
      }
      const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
      const current = buttons.findIndex(button => button === document.activeElement);
      const target = event.key === 'ArrowDown' ? (current + 1) % buttons.length :
        event.key === 'ArrowUp' ? (current - 1 + buttons.length) % buttons.length :
        event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
      if (target >= 0) { event.preventDefault(); buttons[target]?.focus(); }
    }}>
    <button type="button" role="menuitem" onClick={() => choose('rename')}><Pencil size={16} />Rename</button>
    <button type="button" role="menuitem" onClick={() => choose('pin')}>
      {pinned ? <PinOff size={16} /> : <Pin size={16} />}{pinned ? 'Unpin' : 'Pin'}
    </button>
    <div role="separator" />
    <button type="button" role="menuitem" onClick={() => choose('archive')}><Archive size={16} />Archive</button>
  </div>;
}
