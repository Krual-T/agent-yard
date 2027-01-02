import { AlertCircle } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ProjectColor, SidebarLineageGroup, StartupThread } from '@agent-yard/agent-core';
import { ThreadNameEditor } from './thread-title.tsx';
import { formatAcpHarnessLabel } from '../acp/acp-client.ts';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { SidebarLineageBadge } from './sidebar-lineage-badge.tsx';

export const THREAD_LONG_PRESS_MS = 420;
export const THREAD_LONG_PRESS_MOVE_PX = 10;

export function SidebarThreadRow({ thread, hostId, hostLabel, projectLabel, selected, inProject, pinned, pinnedSection, connectionColor,
  editing, pending, menuOpen, needsApproval, needsInput, running, select, rename, finishEdit, menu, pin, archive,
  lineage, lineageOpen, toggleLineage, lineageChild }: {
  thread: StartupThread; hostId: string; hostLabel: string; projectLabel?: string; selected: boolean; inProject: boolean;
  pinned: boolean; pinnedSection?: boolean; connectionColor?: ProjectColor;
  editing: boolean; pending: boolean; menuOpen: boolean; needsApproval: boolean; needsInput: boolean; running: boolean;
  select(event?: React.MouseEvent): void; rename(name: string): Promise<void>; finishEdit(): void;
  menu(trigger: HTMLElement, x: number, y: number): void; pin(trigger: HTMLElement): void; archive(trigger: HTMLElement): void;
  lineage?: SidebarLineageGroup; lineageOpen?: boolean; toggleLineage?(): void; lineageChild?: boolean;
}) {
  const [card, setCard] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touchPress = useRef<{ id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | undefined>(undefined);
  const suppressTouchClick = useRef(false);
  const longPressOpened = useRef(false);
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const title = useRef<HTMLSpanElement>(null);
  const badgeSlot = useRef<HTMLSpanElement>(null);
  const hasLineage = Boolean(lineage && toggleLineage && lineage.stats.total > 0);
  const cardId = useId();
  const clear = () => clearTimeout(timer.current);
  const cancelTouchPress = () => {
    if (touchPress.current) {
      clearTimeout(touchPress.current.timer);
      touchPress.current = undefined;
    }
  };
  const dismiss = () => { clear(); setCard(false); };
  useEffect(() => () => { clearTimeout(timer.current); cancelTouchPress(); }, []);
  useLayoutEffect(() => {
    if (!card || !panel.current || !anchor.current) return;
    const element = panel.current;
    element.showPopover();
    const { right, top, bottom } = anchor.current.getBoundingClientRect();
    const { width, height } = element.getBoundingClientRect();
    element.style.left = Math.max(8, Math.min(right + 5, innerWidth - width - 8)) + 'px';
    element.style.top = Math.max(8, Math.min(right + width + 8 < innerWidth ? top : bottom + 4, innerHeight - height - 8)) + 'px';
    const close = (event: Event) => {
      if (event.target instanceof Node && element.contains(event.target)) return;
      setCard(false);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('pointerdown', close, true);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('pointerdown', close, true);
      if (element.matches(':popover-open')) element.hidePopover();
    };
  }, [card]);
  useLayoutEffect(() => {
    const span = title.current;
    const group = anchor.current;
    const badge = badgeSlot.current;
    if (!span) return;
    const measure = () => {
      if (group) {
        if (badge) group.style.setProperty('--yard-lineage-width', Math.ceil(badge.getBoundingClientRect().width) + 'px');
        else group.style.removeProperty('--yard-lineage-width');
      }
      const distance = Math.max(0, span.scrollWidth - span.clientWidth);
      span.style.setProperty('--yard-title-overflow', '-' + distance + 'px');
      setOverflow(distance > 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(span);
    if (span.firstElementChild instanceof HTMLElement) observer.observe(span.firstElementChild);
    if (badge) observer.observe(badge);
    return () => observer.disconnect();
  }, [thread.title, editing, hasLineage, lineage?.stats.total, lineage?.stats.running, lineage?.stats.approval, lineage?.stats.error]);
  const status = needsApproval ? 'Awaiting approval' : needsInput ? 'Needs input' : thread.error ? 'Error' : running ? 'Working' : thread.unread ? 'Unread' : 'Idle';
  return <div ref={anchor} className={`yard-source-thread-group${lineageChild ? ' is-lineage-child' : ''}`} data-in-project={inProject || undefined}
    data-has-lineage={hasLineage || undefined}
    draggable={false} onPointerEnter={event => {
      if (event.pointerType === 'touch' || menuOpen || editing) return;
      clear();
      timer.current = setTimeout(() => setCard(true), 450);
    }} onPointerLeave={() => { clear(); timer.current = setTimeout(() => setCard(false), 160); }}>
    {editing ? <ThreadNameEditor name={thread.title} rename={rename} finish={finishEdit} /> : <>
      <button type="button" className="yard-source-thread sidebar-item hover:bg-primary-ghost-hover"
        data-app-action-sidebar-thread-row="" data-app-action-sidebar-thread-host-id={hostId}
        data-app-action-sidebar-thread-id={hostId + ':' + thread.id} data-app-action-sidebar-thread-selected={selected}
        data-app-action-sidebar-thread-title={thread.title} aria-label={thread.title} aria-current={selected ? 'page' : undefined}
        aria-describedby={card ? cardId : undefined}
        onPointerDown={event => {
          suppressTouchClick.current = false;
          longPressOpened.current = false;
          cancelTouchPress();
          if (event.pointerType !== 'touch' || pending || event.button !== 0) return;
          const trigger = event.currentTarget;
          const x = event.clientX, y = event.clientY, id = event.pointerId;
          const timerId = setTimeout(() => {
            touchPress.current = undefined;
            suppressTouchClick.current = true;
            longPressOpened.current = true;
            dismiss();
            menu(trigger, x, y);
          }, THREAD_LONG_PRESS_MS);
          touchPress.current = { id, x, y, timer: timerId };
        }}
        onPointerMove={event => {
          const current = touchPress.current;
          if (!current || event.pointerId !== current.id) return;
          if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > THREAD_LONG_PRESS_MOVE_PX) cancelTouchPress();
        }}
        onPointerUp={cancelTouchPress}
        onPointerCancel={cancelTouchPress}
        onClick={event => {
          cancelTouchPress();
          if (suppressTouchClick.current) {
            suppressTouchClick.current = false;
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          dismiss();
          select(event);
        }}
        onContextMenu={event => {
          event.preventDefault();
          cancelTouchPress();
          dismiss();
          if (longPressOpened.current) {
            longPressOpened.current = false;
            return;
          }
          if (!pending) menu(event.currentTarget, event.clientX, event.clientY);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && card) { event.preventDefault(); dismiss(); }
          if (event.key === 'ArrowRight') { event.preventDefault(); clear(); setCard(true); }
          if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
          event.preventDefault(); dismiss();
          const trigger = event.currentTarget, box = trigger.getBoundingClientRect();
          if (!pending) menu(trigger, box.x, box.bottom);
        }}>
        {pinnedSection && <span className="yard-sidebar-pinned-leading" aria-hidden="true"><WorkspaceIcon name="pinnedChat" size={16} /></span>}
        <span ref={title} dir="auto" className="yard-sidebar-thread-title" data-overflow={overflow ? 'true' : undefined}><span>{thread.title}</span></span>
        <span className="yard-sidebar-status-rail">
          {needsApproval ? <span className="yard-source-approval-badge">Awaiting approval</span>
            : needsInput ? <span className="yard-source-approval-badge" data-needs-input="">Needs input</span>
            : thread.error ? <span className="yard-sidebar-thread-error" role="status" aria-label="Chat error" title={thread.error}><AlertCircle size={15} /></span>
            : running ? <span className="yard-source-pinned-spinner text-text/70" role="status" aria-label="Working"><WorkspaceIcon name="runningSpinner" className="motion-safe:animate-spin" /></span>
            : thread.unread ? <span className="yard-source-unread" aria-label="Unread" /> : null}
          {needsInput && running && <span className="yard-source-pinned-spinner text-text/70" role="status" aria-label="Working">
            <WorkspaceIcon name="runningSpinner" className="motion-safe:animate-spin" /></span>}
          {!inProject && hostId !== 'local' && <span className="yard-sidebar-remote-icon" data-connection-color={connectionColor} title={hostLabel}>
            <WorkspaceIcon name="project:globe" size={12} />
          </span>}
        </span>
      </button>
      <div className="yard-source-thread-quick" data-menu-open={menuOpen || undefined}>
        <span className="yard-source-thread-quick-actions">
          <button type="button" title={pinned ? 'Unpin chat' : 'Pin chat'} aria-label={pinned ? 'Unpin chat' : 'Pin chat'}
            disabled={pending} onClick={event => { dismiss(); pin(event.currentTarget); }}><WorkspaceIcon name={pinned ? 'unpin' : 'pin'} /></button>
          <button type="button" title="Archive chat" aria-label="Archive chat" disabled={pending}
            onClick={event => { dismiss(); archive(event.currentTarget); }}><WorkspaceIcon name="archive" /></button>
        </span>
        {hasLineage && <span ref={badgeSlot} className="yard-sidebar-lineage-slot">
          <SidebarLineageBadge stats={lineage!.stats} open={lineageOpen === true} toggle={() => { dismiss(); toggleLineage!(); }} />
        </span>}
      </div>
    </>}
    {card && !menuOpen && !editing && <section ref={panel} id={cardId} popover="manual" role="tooltip"
      className="yard-sidebar-thread-card bg-surface-elevated-secondary" onPointerEnter={clear}
      onPointerLeave={dismiss}>
      <strong dir="auto">{thread.title}</strong>
      <dl>{projectLabel && <><dt>Project</dt><dd>{projectLabel}</dd></>}
        {thread.engine === 'acp' && <><dt>Harness</dt><dd>{formatAcpHarnessLabel(thread.harnessId)}</dd></>}
        <dt>Connection</dt><dd>{hostLabel}</dd>{thread.cwd && <><dt>Folder</dt><dd dir="auto">{thread.cwd}</dd></>}
        <dt>Status</dt><dd>{status}</dd></dl>
      {thread.error && <p className="yard-sidebar-thread-error">{thread.error}</p>}
    </section>}
  </div>;
}
