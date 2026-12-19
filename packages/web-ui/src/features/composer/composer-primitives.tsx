import { Check, Hand, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
import './composer-commands.css';

const menuControls = '[role^="menuitem"]:not(:disabled), input:not(:disabled)';

export const powerLabels: Record<string, string> = {
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Extra high',
  max: 'Max',
  ultra: 'Ultra',
  persistent: 'Persistent',
};

/** Shared borderless Yard composer toolbar button + anchored popover menu. */
export function ToolbarPopoverMenu({ name, label, placement, menuWidth, opening, children, disabled, triggerRef, className }: {
  name: string;
  label: ReactNode;
  placement: 'start' | 'end';
  menuWidth?: number;
  opening?(): void;
  children(close: () => void): ReactNode;
  disabled?: boolean;
  triggerRef?: RefObject<HTMLButtonElement | null>;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const keyboard = useRef(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (!open) return;
    const menu = ref.current;
    ((keyboard.current ? menu?.querySelector<HTMLElement>(menuControls) : undefined) ?? menu)?.focus();
  }, [open]);

  const close = () => {
    ref.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  };

  function activate(event: MouseEvent<HTMLButtonElement>) {
    if (!ref.current || ref.current.matches(':popover-open')) return;
    keyboard.current = event.detail === 0;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(menuWidth ?? (placement === 'start' ? 429 : 254), innerWidth - 16);
    const footer = event.currentTarget.parentElement?.getBoundingClientRect();
    const left = placement === 'start' ? rect.left + 1 : (footer ? footer.right - 14 : rect.right) - width;
    const gap = placement === 'start' ? 2 : 9;
    Object.assign(ref.current.style, {
      width: width + 'px',
      left: Math.max(8, Math.min(left, innerWidth - width - 8)) + 'px',
      bottom: (innerHeight - rect.top + gap) + 'px',
      maxHeight: Math.max(48, rect.top - gap - 8) + 'px',
    });
    opening?.();
  }

  return <>
    <button
      type="button"
      className={className ?? ('yard-source-toolbar-trigger yard-source-toolbar-' + placement)}
      ref={element => { trigger.current = element; if (triggerRef) triggerRef.current = element; }}
      aria-label={name}
      aria-haspopup="menu"
      aria-expanded={open}
      disabled={disabled}
      popoverTarget={id}
      onClick={activate}
    >
      {label}
    </button>
    <div
      popover="auto"
      role="menu"
      aria-orientation="vertical"
      aria-label={name}
      tabIndex={-1}
      id={id}
      ref={ref}
      className="yard-source-toolbar-menu rounded-2xl bg-surface-elevated-secondary/90 text-default backdrop-blur-sm"
      onToggle={event => setOpen(event.newState === 'open')}
      onKeyDown={event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        if (event.target instanceof HTMLInputElement) return;
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>(menuControls)];
        const current = items.indexOf(document.activeElement as HTMLElement);
        const next = event.key === 'Home' || (current < 0 && event.key === 'ArrowDown') ? 0
          : event.key === 'End' || current < 0 ? items.length - 1
          : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        event.preventDefault();
        items[next]?.focus();
      }}
    >
      {open ? children(close) : null}
    </div>
  </>;
}

/** Shared Yard stepped reasoning-effort slider. */
export function EffortSlider({ efforts, effort, labels = powerLabels, select }: {
  efforts: string[];
  effort?: string;
  labels?: Record<string, string>;
  select(effort: string): void;
}) {
  const chosen = Math.max(0, efforts.indexOf(effort ?? ''));
  const [preview, setPreview] = useState<number>();
  const pointer = useRef<number | undefined>(undefined);
  const index = preview ?? chosen;
  const denom = Math.max(1, efforts.length - 1);
  const progress = (index / denom) * 100 + '%';

  function commit(next: number) {
    if (next !== chosen && efforts[next]) select(efforts[next]!);
  }
  function cancel() {
    pointer.current = undefined;
    setPreview(undefined);
  }

  return (
    <div className="yard-source-power-slider">
      <div aria-hidden="true" className="yard-source-power-rail">
        <span className="yard-source-power-value" style={{ width: progress }} />
        {efforts.map(value => <span key={value} className="yard-source-power-tick" />)}
        <span className="yard-source-power-thumb" style={{ left: progress }} />
      </div>
      <input
        type="range"
        aria-label="Power"
        aria-valuetext={labels[efforts[index] ?? ''] ?? efforts[index] ?? ''}
        value={index}
        min={0}
        max={efforts.length - 1}
        step={1}
        onPointerDown={event => {
          if (event.button !== 0 || pointer.current !== undefined) return;
          pointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={event => {
          if (pointer.current !== event.pointerId) return;
          const value = event.currentTarget.valueAsNumber;
          cancel();
          commit(value);
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onChange={event => {
          const value = event.currentTarget.valueAsNumber;
          if (pointer.current === undefined) commit(value);
          else setPreview(value);
        }}
      />
    </div>
  );
}

export interface PermissionOptionItem {
  id: string;
  title: string;
  description: string;
  tone: 'ask' | 'auto' | 'full-access';
  disabled?: boolean;
}

export function PermissionOptionIcon({ tone, size = 14 }: { tone: PermissionOptionItem['tone']; size?: number }) {
  if (tone === 'full-access') return <ShieldAlert size={size} aria-hidden="true" />;
  if (tone === 'auto') return <ShieldCheck size={size} aria-hidden="true" />;
  return <Hand size={size} aria-hidden="true" />;
}

/** Shared permission choice rows matching Yard's native permission menu. */
export function PermissionMenuList({ intro, choices, selectedId, onSelect }: {
  intro: ReactNode;
  choices: readonly PermissionOptionItem[];
  selectedId: string;
  onSelect(id: string): void;
}) {
  return <>
    <div className="yard-source-toolbar-intro yard-source-permission-intro">{intro}</div>
    {choices.map(choice => (
      <button
        type="button"
        role="menuitem"
        className="yard-source-toolbar-row yard-source-permission-choice"
        key={choice.id}
        data-full-access={choice.tone === 'full-access' || undefined}
        disabled={choice.disabled}
        onClick={() => onSelect(choice.id)}
      >
        <PermissionOptionIcon tone={choice.tone} size={14} />
        <span>
          <strong>{choice.title}</strong>
          <small>{choice.description}</small>
        </span>
        {choice.id === selectedId && <Check size={14} aria-label="Selected" />}
      </button>
    ))}
  </>;
}

export interface SlashSuggestionItem {
  id: string;
  title: string;
  description?: string | null;
  group?: string;
  icon?: ReactNode;
}

/** Shared anchored suggestion popover styled identically to Yard's composer command/mention menu. */
export function SlashCommandPopover({
  anchorRef,
  items,
  selectedIndex,
  onHover,
  onSelect,
  prefix = '/',
  label = 'Slash commands',
  emptyText,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  items: readonly SlashSuggestionItem[];
  selectedIndex: number;
  onHover(index: number): void;
  onSelect(item: SlashSuggestionItem): void;
  prefix?: string;
  label?: string;
  emptyText?: string;
}) {
  const surfaceRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    const anchor = anchorRef.current;
    if (!surface || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(440, rect.width, innerWidth - 16);
    Object.assign(surface.style, {
      width: width + 'px',
      left: Math.max(8, Math.min(rect.left, innerWidth - width - 8)) + 'px',
      bottom: (innerHeight - rect.top + 8) + 'px',
      maxHeight: Math.min(300, Math.max(120, rect.top - 16)) + 'px',
    });
  }, [anchorRef, items.length, emptyText]);

  if (!items.length && !emptyText) return null;

  let lastGroup: string | undefined;
  return (
    <div
      ref={surfaceRef}
      className="yard-composer-commands yard-acp-slash-popover bg-surface-elevated-secondary text-default"
      role="listbox"
      aria-label={label}
    >
      <div role="presentation" className="yard-acp-slash-scroll">
        {!items.length && emptyText && (
          <div className="yard-composer-command-empty text-xs text-tertiary">{emptyText}</div>
        )}
        {items.map((item, idx) => {
          const showGroup = item.group && item.group !== lastGroup;
          lastGroup = item.group;
          return (
            <div key={item.id}>
              {showGroup && (
                <div className="yard-composer-command-heading text-xs text-tertiary">
                  {item.group}
                </div>
              )}
              <button
                type="button"
                role="option"
                aria-selected={idx === selectedIndex}
                data-active={idx === selectedIndex ? 'true' : undefined}
                onMouseDown={event => { event.preventDefault(); onSelect(item); }}
                onMouseEnter={() => onHover(idx)}
              >
                {item.icon}
                <span className="yard-composer-command-title font-medium">{prefix}{item.title}</span>
                {item.description && (
                  <span className="yard-composer-command-description text-xs text-tertiary">
                    {item.description}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
