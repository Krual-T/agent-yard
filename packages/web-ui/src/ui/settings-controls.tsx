import { Children, isValidElement, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Ellipsis, TriangleAlert } from 'lucide-react';
import { PageDialog } from '../app/page-controls.tsx';
import './settings-controls.css';

interface Item { label: ReactNode; hint?: string; value?: string; icon?: ReactNode; danger?: boolean; action(): void }
function Picker({ ariaLabel, disabled, items, value, menu = false }: {
  ariaLabel: string; disabled?: boolean; items: Item[]; value?: string; menu?: boolean;
}) {
  const id = useId(), trigger = useRef<HTMLButtonElement>(null), popup = useRef<HTMLDivElement>(null), byKeyboard = useRef(false);
  const [open, setOpen] = useState(false);
  const selected = menu ? -1 : items.findIndex(item => item.value === value);
  const sheet = open && matchMedia('(max-width: 767px)').matches;
  function close() { setOpen(false); byKeyboard.current = false; trigger.current?.focus({ preventScroll: true }); }
  useLayoutEffect(() => {
    const box = popup.current, anchor = trigger.current;
    if (!open || !box || !anchor) return;
    if (!sheet) {
      const rect = anchor.getBoundingClientRect();
      const above = innerHeight - rect.bottom < box.offsetHeight + 16 && rect.top > innerHeight - rect.bottom;
      box.style.left = `${Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, rect.right - box.offsetWidth))}px`;
      box.style[above ? 'bottom' : 'top'] = `${(above ? innerHeight - rect.top : rect.bottom) + 6}px`;
      box.style.maxHeight = `${(above ? rect.top : innerHeight - rect.bottom) - 14}px`;
    }
    const scroll = (event: Event) => { if (!sheet && !box.contains(event.target as Node)) close(); };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', scroll, true);
    if (byKeyboard.current) box.querySelectorAll('button')[Math.max(selected, 0)]?.focus({ preventScroll: true });
    else box.focus({ preventScroll: true });
    return () => { window.removeEventListener('resize', close); window.removeEventListener('scroll', scroll, true); };
  }, [open, selected, sheet]);
  return <><button ref={trigger} type="button" className="yard-picker" data-menu={menu || undefined} disabled={disabled || !items.length}
    role={menu ? undefined : 'combobox'} data-value={value} aria-label={ariaLabel} aria-expanded={open}
    aria-controls={id} aria-haspopup={menu ? 'menu' : 'listbox'} onClick={() => { byKeyboard.current = false; setOpen(!open); }}
    onKeyDown={event => { if (['ArrowDown','ArrowUp','Enter',' '].includes(event.key)) { event.preventDefault(); byKeyboard.current = true; setOpen(true); } }}>
    {menu ? <Ellipsis size={16}/> : <><span>{items[selected]?.label ?? value}</span><ChevronDown size={14}/></>}
  </button>{open && createPortal(<div className="yard-picker-layer" data-sheet={sheet}
    onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) { event.preventDefault(); close(); } }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); close(); return; }
      const buttons = Array.from(popup.current!.querySelectorAll('button'));
      if (!buttons.length) return;
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = ({
        Home: 0,
        End: buttons.length - 1,
        ArrowDown: index < 0 ? 0 : index + 1,
        ArrowUp: index <= 0 ? buttons.length - 1 : index - 1,
      } as Record<string, number>)[event.key];
      if (next != null) { event.preventDefault(); buttons[(next + buttons.length) % buttons.length]?.focus(); }
    }}>
    <div className="yard-picker-popup" ref={popup} id={id} tabIndex={-1} role={menu ? 'menu' : 'listbox'} aria-label={ariaLabel} data-presentation={sheet ? 'sheet' : 'popover'}>
      {sheet && <strong>{ariaLabel}</strong>}
      {items.map((item, index) => <div role="presentation" key={item.value ?? index}>
        {item.danger && index > 0 && <hr role="separator"/>}
        <button type="button" role={menu ? 'menuitem' : 'option'} data-danger={item.danger} aria-selected={menu ? undefined : index === selected}
          data-option-value={item.value} onClick={event => { event.preventDefault(); close(); item.action(); }}>
          {item.icon}<span>{item.label}{item.hint && <small>{item.hint}</small>}</span>{index === selected && <Check size={16}/>}
        </button></div>)}
    </div></div>, trigger.current?.closest('dialog') ?? document.body)}</>;
}

export function CustomSelect({ children, value, disabled, onChange, 'aria-label': ariaLabel }: {
  children: ReactNode; value: string; disabled?: boolean; onChange(value: string): void; 'aria-label': string;
}) {
  const items = Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ value?: string; children: ReactNode; 'data-hint'?: string }>(child)) return [];
    const key = child.props.value ?? String(child.props.children);
    return [{ value: key, label: child.props.children, hint: child.props['data-hint'], action: () => onChange(key) }];
  });
  return <Picker {...{ ariaLabel, disabled, value, items }}/>;
}
export function PopoverMenu(props: { ariaLabel: string; items: Item[]; disabled?: boolean }) { return <Picker menu {...props}/>; }
export function SlidingSegmented({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const group = ref.current!;
    const measure = () => {
      const button = group.querySelector('button[aria-pressed=true]') as HTMLElement | null;
      if (!button) return;
      group.style.setProperty('--left', `${button.offsetLeft}px`);
      group.style.setProperty('--width', `${button.offsetWidth}px`);
    };
    measure(); const observer = new ResizeObserver(measure);
    group.querySelectorAll('button').forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [children]);
  return <div ref={ref} role="group" className="yard-segment" aria-label={label}>{children}</div>;
}
export function ScopeBar({ children }: { children: ReactNode }) { return <div className="yard-settings-scope">{children}</div>; }
export function ConfirmDialog(props: Parameters<typeof PageDialog>[0]) {
  return <PageDialog {...props} badge={<span className="yard-confirm-badge" aria-hidden="true"><TriangleAlert size={18}/></span>} className="yard-confirm"/>;
}
