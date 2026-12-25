import { Archive, ArrowDown, ArrowUp, Check, Filter, Folder, Globe, LoaderCircle, List, MailOpen, MessageCircle, Pin, PinOff } from 'lucide-react';
import { type DragEvent, lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ProjectSection, ProjectSectionDestination } from '../../platform/browser-sidebar-sections.ts';
import type { ModelProviderOption, ProjectColor, SidebarProjectDetails, StartupProject } from '@agent-yard/agent-core';
import { projectSections, readSidebarProject, type ProjectAction } from '../../platform/host.ts';
import { ToolMenu, ToolMenuItem, ToolSubmenu } from '../../ui/new-tab-tools.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { ProjectMarker } from './project-marker.tsx';
import { ProjectMarkerPicker } from './project-marker-picker.tsx';
import { ConnectionColorDialog } from './connection-color.tsx';
import { setConnectionColor } from './sidebar-host.ts';

const ProjectSettings = lazy(() => import('../settings/project-settings.tsx'));
const ProjectMenuDialog = lazy(() => import('./project-menu-dialog.tsx'));
type ProjectDialog = 'edit' | 'remove' | 'section' | 'files' | 'archive' | 'connection';

export function SidebarProjectRow({ project, hostId, connectionColor, connection, expanded, selected, activity, toggle, start, update, sections, setSections, onArchived, providerFilter, providers, setProviderFilter, reorder, drag, markRead, hasUnread }: {
  drag?(event: DragEvent): void;
  project: StartupProject; hostId: string; connectionColor?: ProjectColor; expanded: boolean; selected: boolean;
  providerFilter?: readonly string[]; providers?: readonly ModelProviderOption[]; setProviderFilter?(providers: string[]): void;
  connection?: { label: string; state: 'connected' | 'connecting' | 'reconnecting' | 'error' | 'offline'; error?: string; connect(): void };
  activity?: string;
  toggle(): void; start?: () => void; update(action: ProjectAction): Promise<void>;
  sections: ProjectSection[]; setSections(next: ProjectSection[]): void;
  onArchived(ids: string[], failed: number): void;
  reorder?(direction: -1 | 1): void;
  markRead?(): void; hasUnread?: boolean;
}) {
  const [card, setCard] = useState<'pointer' | 'keyboard'>();
  const [editing, setEditing] = useState<ProjectDialog>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const row = useRef<HTMLDivElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const restore = useRef<HTMLElement | null>(null);
  const detailsId = useId();
  const offline = connection?.state === 'offline' || connection?.state === 'error';
  const connecting = connection?.state === 'connecting' || connection?.state === 'reconnecting';
  const canOpen = !offline && !connecting;
  const clear = () => clearTimeout(timer.current);
  function dismiss() { clear(); setCard(undefined); }
  function leave() {
    clear();
    timer.current = setTimeout(() => setCard(current => current === 'pointer' ? undefined : current), 220);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    const element = panel.current, anchor = row.current;
    if (!canOpen || !card || !element || !anchor) return;
    element.showPopover();
    const position = () => {
      const { left, right, top, bottom } = anchor.getBoundingClientRect();
      const { width, height } = element.getBoundingClientRect();
      const x = getComputedStyle(anchor).direction === 'rtl' ? left - width - 3 : right + 3;
      const y = x >= 8 && x + width + 8 <= innerWidth ? top : bottom + 4;
      element.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + 'px';
      element.style.top = Math.max(8, Math.min(y, innerHeight - height - 8)) + 'px';
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(element);
    if (card === 'keyboard') element.querySelector('button')?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || element.querySelector('.yard-project-marker-picker:popover-open')) return;
      event.preventDefault();
      setCard(undefined);
      if (card === 'keyboard' || element.contains(document.activeElement)) toggleButton.current?.focus({ preventScroll: true });
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && (element.contains(event.target) || anchor.contains(event.target))) return;
      setCard(undefined);
    };
    const scroll = (event: Event) => {
      if (event.target instanceof Node && element.contains(event.target)) return;
      setCard(undefined);
    };
    window.addEventListener('keydown', escape, true);
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', position);
    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', position);
      if (element.matches(':popover-open')) element.hidePopover();
    };
  }, [canOpen, card]);
  function openSettings(mode: ProjectDialog, trigger?: HTMLElement) {
    restore.current = trigger ?? row.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]') ?? toggleButton.current;
    dismiss();
    setEditing(mode);
  }
  function closeSettings() {
    setEditing(undefined);
    requestAnimationFrame(() => restore.current?.focus({ preventScroll: true }));
  }
  async function locate(destination: ProjectSectionDestination) {
    const next = await projectSections.move(project.id, destination);
    setSections(next);
    requestAnimationFrame(() => {
      const moved = Array.from(document.querySelectorAll<HTMLElement>('[data-app-action-sidebar-project-id]')).find(row =>
        row.dataset.appActionSidebarProjectId === project.id);
      moved?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.focus({ preventScroll: true });
    });
  }
  const showError = (failure: unknown) => setError(failure instanceof Error ? failure.message : String(failure));
  const sectionId = sections.find(section => section.projectIds.includes(project.id))?.id;
  async function pin() {
    if (pending) return;
    setError(undefined);
    setPending(true);
    try { await update({ operation: 'pin', pinned: !project.pinned }); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { setPending(false); }
  }
  const pinLabel = project.pinned ? 'Unpin' : 'Pin';
  const PinIcon = project.pinned ? PinOff : Pin;
  const connectionLabel = connection && connection.label + ' · ' + connection.state;
  const selectedProviders = providerFilter ?? [];
  const providerNames = selectedProviders.map(id => providers?.find(provider => provider.id.toLowerCase() === id.toLowerCase())?.name ?? id);
  const providerSummary = providerNames.join(', ');
  const description = [connectionLabel, providerSummary && 'Showing only ' + providerSummary + ' chats', activity && 'Loaded chats: ' + activity].filter(Boolean).join('. ');
  return <>
    <div ref={row} draggable={!!drag} onDragStart={drag} className="yard-source-project-group" data-app-action-sidebar-project-row=""
      data-app-action-sidebar-project-id={project.id} data-app-action-sidebar-project-label={project.label}
      data-card-open={card !== undefined || undefined}
      onPointerEnter={event => {
        if (!canOpen || event.pointerType === 'touch' || row.current?.querySelector('[role="menu"]:popover-open') || editing) return;
        clear();
        timer.current = setTimeout(() => setCard(open => open ?? 'pointer'), 350);
      }} onPointerLeave={leave}>
      <button ref={toggleButton} type="button" className="yard-source-action yard-source-project-row sidebar-item hover:bg-primary-ghost-hover"
        aria-label={project.label} aria-description={description || undefined}
        aria-expanded={canOpen ? expanded : undefined} aria-current={selected ? 'true' : undefined}
        aria-controls={canOpen && card ? detailsId : undefined} aria-keyshortcuts={canOpen ? 'ArrowRight' : undefined}
        disabled={connecting} title={offline ? (connection.state === 'error' ? 'Retry connection to ' : 'Connect to ') + connection.label + (connection.error ? ': ' + connection.error : '') : connectionLabel}
        onClick={() => { dismiss(); if (offline) connection.connect(); else toggle(); }} onKeyDown={event => {
          if (canOpen && event.key === 'ArrowRight') { event.preventDefault(); clear(); setCard('keyboard'); }
        }}>
        {connection ? <span className="yard-sidebar-remote-mark">
          <ProjectMarker appearance={project.appearance} variant={expanded ? undefined : 'closed'} /><Globe className="yard-sidebar-remote-icon" data-connection-color={connectionColor} size={9} aria-hidden="true" />
        </span> : <ProjectMarker appearance={project.appearance} variant={expanded ? undefined : 'closed'} />}
        <span dir="auto" className="yard-source-project-label">{project.label}</span>
        {providerNames.length > 0 && <span className="yard-source-project-filter" title={'Showing only ' + providerSummary + ' chats'}>
          {providerNames.length === 1 ? providerNames[0] : providerNames[0] + ' +' + (providerNames.length - 1)}</span>}
        {activity && <span className="yard-source-sidebar-activity" title={'Loaded chats: ' + activity} aria-hidden="true">{activity}</span>}
        {connection && <>
          <span dir="auto" className="yard-sidebar-remote-label" aria-hidden="true">{connection.label}</span>
          <span className="yard-sidebar-remote-status" data-state={connection.state} aria-hidden="true">
            {connecting && <LoaderCircle size={12} className="yard-host-spinner" />}
          </span>
        </>}
      </button>
      {canOpen && <div className="yard-source-project-quick">
        <ToolMenu align="start" className="yard-source-project-actions" label={project.label} deferContent
          triggerButton={<button type="button" title="Project actions" aria-label={'Project actions for ' + project.label}
            onClick={dismiss}><WorkspaceIcon name="more" /></button>}>
          <ToolMenuItem onSelect={() => void pin()}><PinIcon size={15} aria-hidden="true" />{pinLabel}</ToolMenuItem>
          <ToolMenuItem onSelect={() => openSettings('edit')}><WorkspaceIcon name="gear" />Edit</ToolMenuItem>
          {hostId !== 'local' && <ToolMenuItem onSelect={() => openSettings('connection')}><Globe size={15} aria-hidden="true" />Edit connection…</ToolMenuItem>}
          {reorder && <><ToolMenuItem onSelect={() => reorder(-1)}><ArrowUp size={15} />Move up</ToolMenuItem>
            <ToolMenuItem onSelect={() => reorder(1)}><ArrowDown size={15} />Move down</ToolMenuItem></>}
          <div role="separator" />
          <ToolSubmenu label="Section" icon={<List size={15} aria-hidden="true" />} onOpen={() => {
            setError(undefined);
            void projectSections.load().then(setSections, showError);
          }}>
            {sections.map(section => <ToolMenuItem key={section.id} onSelect={() => void locate({ id: section.id }).catch(showError)}>
              {section.name}{sectionId === section.id && <Check size={14} aria-hidden="true" />}
            </ToolMenuItem>)}
            {sectionId && <ToolMenuItem onSelect={() => void locate(null).catch(showError)}>Remove from section</ToolMenuItem>}
            <ToolMenuItem onSelect={() => openSettings('section')}><WorkspaceIcon name="projectOpen" />New section…</ToolMenuItem>
          </ToolSubmenu>
          {(providers?.length ?? 0) > 0 && <ToolSubmenu label={'Provider' + (selectedProviders.length ? ' (' + selectedProviders.length + ')' : '')} icon={<Filter size={15} aria-hidden="true" />}>
            <ToolMenuItem onSelect={event => { event.preventDefault(); setProviderFilter?.([]); }}>
              <span className="yard-source-provider-check">{selectedProviders.length === 0 && <Check size={14} aria-hidden="true" />}</span>
              All providers
            </ToolMenuItem>
            {providers!.map(provider => {
              const selected = selectedProviders.some(id => id.toLowerCase() === provider.id.toLowerCase());
              return <ToolMenuItem key={provider.id} onSelect={event => {
                event.preventDefault();
                setProviderFilter?.(selected
                  ? selectedProviders.filter(id => id.toLowerCase() !== provider.id.toLowerCase())
                  : [...selectedProviders, provider.id]);
              }}>
                <span className="yard-source-provider-check">{selected && <Check size={14} aria-hidden="true" />}</span>
                {provider.name}
              </ToolMenuItem>;
            })}
          </ToolSubmenu>}
          {hostId === 'local' && <ToolMenuItem onSelect={() => openSettings('files')}><WorkspaceIcon name="projectOpen" />Open in File Manager</ToolMenuItem>}
          <div role="separator" />
          {markRead && <ToolMenuItem disabled={!hasUnread} onSelect={markRead}><MailOpen size={15} aria-hidden="true" />Mark all as read</ToolMenuItem>}
          <ToolMenuItem onSelect={() => openSettings('archive')}><Archive size={15} aria-hidden="true" />Archive chats</ToolMenuItem>
          <div role="separator" />
          <ToolMenuItem onSelect={() => openSettings('remove')}><WorkspaceIcon name="close" />Remove project</ToolMenuItem>
        </ToolMenu>
        {start && <button type="button" title="New chat" aria-label={'Start new chat in ' + project.label}
          onClick={() => { dismiss(); start(); }}><WorkspaceIcon name="projectChat" /></button>}
      </div>}
      {canOpen && card && <ProjectCard id={detailsId} reference={panel} project={project} hostId={hostId}
        enter={clear} leave={leave} edit={() => openSettings('edit', toggleButton.current ?? undefined)} pin={() => void pin()}
        changeMarker={appearance => update({ operation: 'appearance', appearance })} pending={pending} error={error} />}
    </div>
    {error && !card && <p role="alert" className="yard-source-sidebar-error">{error}</p>}
    {editing && <Suspense fallback={null}>
      {editing === 'connection' ?
        <ConnectionColorDialog hostLabel={connection?.label ?? project.label} value={connectionColor} close={closeSettings}
          save={async color => { await setConnectionColor(hostId, color); closeSettings(); }} /> :
        editing === 'edit' || editing === 'remove' ?
        <ProjectSettings mode={editing} project={project} hostId={hostId} apply={update} close={closeSettings} /> :
        <ProjectMenuDialog mode={editing} project={project} hostId={hostId} createSection={name => locate({ name })}
          onArchived={onArchived} close={closeSettings} />}
    </Suspense>}
  </>;
}

function ProjectCard({ id, reference, project, hostId, enter, leave, edit, pin, changeMarker, pending, error }: {
  id: string; reference: React.RefObject<HTMLElement | null>; project: StartupProject; hostId: string;
  enter(): void; leave(): void; edit(): void; pin(): void; pending: boolean; error?: string;
  changeMarker: React.ComponentProps<typeof ProjectMarkerPicker>['change'];
}) {
  const [details, setDetails] = useState<SidebarProjectDetails>();
  const [fault, setFault] = useState(false);
  const [request, retry] = useState(0);
  const [copied, setCopied] = useState<string>();
  useEffect(() => {
    let live = true;
    void readSidebarProject(hostId, project.id).then(result => {
      if (live) { setDetails(result); setFault(false); }
    }, () => { if (live) setFault(true); });
    return () => { live = false; };
  }, [hostId, project.id, request]);
  const pinLabel = project.pinned ? 'Unpin project' : 'Pin project';
  const PinIcon = project.pinned ? PinOff : Pin;
  const count = details ? (details.partial ? 'At least ' : '') + details.count + (details.count === 1 ? ' chat' : ' chats') : '';
  return <section id={id} ref={reference} popover="manual" className="yard-source-project-card bg-surface-elevated-secondary"
    aria-label={project.label} onPointerEnter={enter} onPointerLeave={leave}>
    <header>
      <ProjectMarkerPicker name={project.label} appearance={project.appearance} change={changeMarker} disabled={pending} />
      <button type="button" className="yard-source-project-card-title" onClick={edit}>{project.label}</button>
      <button type="button" disabled={pending} title={pinLabel} aria-label={pinLabel} onClick={pin}>
        <PinIcon size={13} aria-hidden="true" />
      </button>
    </header>
    <div className="yard-source-project-stats">
      <MessageCircle size={14} aria-hidden="true" />
      {details ? <><span>{count}</span>{details.active > 0 && <><span aria-hidden="true" className="yard-source-project-mid">·</span><span>{details.active} active</span></>}</>
        : fault ? <button type="button" onClick={() => { setFault(false); retry(value => value + 1); }}>Retry loading chats</button>
          : <span role="status">Loading chats…</span>}
    </div>
    {!!details?.roots.length && <div className="yard-source-project-locations">
      {details.roots.map(path => <button key={path} type="button" title={path} aria-label={'Copy project folder: ' + path} onClick={() => {
        void navigator.clipboard.writeText(path).then(() => setCopied(path), () => setCopied('Copy failed'));
      }}><Folder size={14} aria-hidden="true" /><span dir="auto">{path}</span></button>)}
      {copied && <span className="sr-only" role="status">{copied === 'Copy failed' ? copied : 'Folder copied'}</span>}
    </div>}
    <footer><button type="button" onClick={edit}><WorkspaceIcon name="gear" />Edit project</button></footer>
    {error && <p role="alert" className="yard-source-sidebar-error">{error}</p>}
  </section>;
}
