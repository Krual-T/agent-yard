import * as React from 'react';
import { createNewTab, type NewTabMenu } from '../native/new-tab-view.tsx';

export const NewTab = createNewTab(React);

type DropdownProps = React.ComponentProps<NewTabMenu['Dropdown']>;
export function ToolMenu({ triggerButton, onCloseAutoFocus, children, label, align = 'end', className = '' }:
  Omit<DropdownProps, 'align' | 'onCloseAutoFocus'> & {
    label: string; align?: 'start' | 'end'; className?: string; onCloseAutoFocus?: DropdownProps['onCloseAutoFocus'];
  }) {
  const id = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  return <>
    {React.cloneElement(triggerButton as React.ReactElement<React.ComponentPropsWithRef<'button'>>, {
      ref: trigger, popoverTarget: id, 'aria-haspopup': 'menu', 'aria-expanded': open,
    })}
    <div id={id} role="menu" aria-label={label} popover="auto"
      className={'yard-source-message-menu bg-surface-elevated-secondary/90 backdrop-blur-sm ' + className}
      onToggle={event => {
        const surface = event.currentTarget;
        const active = event.newState === 'open';
        setOpen(active);
        if (active && trigger.current) {
          const anchor = trigger.current.getBoundingClientRect();
          const { width, height } = surface.getBoundingClientRect();
          surface.style.left = Math.max(8, Math.min(align === 'start' ? anchor.left : anchor.right - width, innerWidth - width - 8)) + 'px';
          surface.style.top = Math.max(8, Math.min(anchor.bottom + 4, innerHeight - height - 8)) + 'px';
          surface.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
        } else {
          let restore = true;
          onCloseAutoFocus?.({ preventDefault: () => { restore = false; } });
          const focused = document.activeElement;
          if (restore && (focused === document.body || surface.contains(focused))) trigger.current?.focus({ preventScroll: true });
        }
      }}
      onKeyDown={event => {
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
        if (!items.length) return;
        const current = items.findIndex(item => item === document.activeElement);
        const next = event.key === 'ArrowDown' ? (current + 1) % items.length :
          event.key === 'ArrowUp' ? (current > 0 ? current : items.length) - 1 :
          event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1;
        if (next >= 0) { event.preventDefault(); items[next]?.focus(); }
      }}>
      {children}
    </div>
  </>;
}

const Dropdown: NewTabMenu['Dropdown'] = props => <ToolMenu {...props} label="更多工具" />;

export const ToolMenuItem: NewTabMenu['Item'] = ({ onSelect, children }) =>
  <button type="button" role="menuitem" tabIndex={-1} onClick={event => {
    event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
    onSelect();
  }}>{children}</button>;

export const newTabMenu: NewTabMenu = { Dropdown, Item: ToolMenuItem };
