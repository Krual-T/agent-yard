import { hostClient as events } from '../../platform/host-transport-browser.ts';
import { ChevronRight, Ghost, LifeBuoy, Settings } from 'lucide-react';
import * as React from 'react';
import type { HostMessage } from '@agent-yard/protocol';
import { appServerNotification } from '@agent-yard/agent-core';
import { PageDialog } from '../../app/page-controls.tsx';
import { profileLabel } from '../../platform/host.ts';
import { AccountUsageSummary, remaining, validWindow, useConversationUsage } from '../conversation/conversation-usage.tsx';
import { rateLimitBuckets, rateLimitLabel } from '../conversation/conversation-metrics.ts';
import { FeishuSidebarAccount } from '../integrations/feishu/feishu-connection.tsx';

export const workspacePlugins = '/?initialRoute=/plugins';
export function scheduledTasksUrl(returnRoute?: string) {
  const query = new URLSearchParams({ initialRoute: '/automations' });
  if (returnRoute) query.set('workspaceReturn', returnRoute);
  return '/?' + query;
}
export interface MiniCapability {
  isAvailable(): boolean;
  isOpen?(): boolean;
  toggle(): Promise<void>;
}
let miniCapability: MiniCapability = { isAvailable: () => false, toggle: async () => {} };
export function registerMiniCapability(capability: MiniCapability) { miniCapability = capability; }

export function settingsUrl(section: string, returnRoute?: string) {
  const query = new URLSearchParams({ initialRoute: '/settings/' + section });
  if (returnRoute) query.set('workspaceReturn', returnRoute);
  return '/?' + query;
}

const limitKey = 'yard.providerBalanceLimitUSD';
function readLimit() {
  try {
    const value = Number(localStorage.getItem(limitKey));
    if (Number.isFinite(value) && value >= 0.01) return value;
  } catch { /* Storage may be disabled. */ }
  return 2500;
}

const balanceKey = 'yard.lastProviderBalance';
type Balance = { amount: number; unit: string; timestamp: number };
function recentBalance(): Balance | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(balanceKey) ?? 'null');
    if (Number.isFinite(value?.amount) && Date.now() - value.timestamp < 5 * 60_000) return value;
  } catch { /* Storage may be disabled. */ }
}

export function SidebarProfile({ navigate }: { navigate(route: string): void }) {
  const usage = useConversationUsage(null, 'local');
  const id = React.useId();
  const helpId = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const surface = React.useRef<HTMLDivElement>(null);
  const helpTrigger = React.useRef<HTMLButtonElement>(null);
  const helpSurface = React.useRef<HTMLDivElement>(null);
  const focusHelp = React.useRef(false);
  const [label, setLabel] = React.useState('Settings');
  const [showProfile, setShowProfile] = React.useState(false);
  const [showHelp, setShowHelp] = React.useState(false);
  const [error, setError] = React.useState<string>();

  React.useEffect(() => {
    let revision = 0;
    const refresh = () => {
      const request = ++revision;
      void profileLabel().then(label => { if (request === revision) setLabel(label); });
    };
    const receive = (hostEvent: import('@agent-yard/protocol').HostMessage) => {
      const message = appServerNotification(hostEvent);
      if (message?.hostId === 'local' &&
          (message.method === 'account/updated' || message.method === 'account/gatewayOAuth/changed')) refresh();
    };
    let paint = requestAnimationFrame(() => {
      paint = requestAnimationFrame(() => {
        refresh();
      });
    });
    const unsubscribeHost = events.subscribe(receive);
    return () => {
      cancelAnimationFrame(paint);
      revision++;
      unsubscribeHost();
    };
  }, []);

  React.useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      if (event.key === ',' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        navigate(matchMedia('(max-width: 767px)').matches ? '/settings' : '/settings/general-settings');
      } else if (event.code === 'KeyP' && event.altKey && event.metaKey && !event.ctrlKey && !event.shiftKey) {
        event.preventDefault();
        void toggleMini();
      }
    };
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, [navigate]);

  async function toggleMini() {
    setError(undefined);
    if (!miniCapability.isAvailable()) return;
    try { await miniCapability.toggle(); } catch { setError('Unable to change Mini visibility.'); }
  }
  function selectHelp(keyboard: boolean) {
    const parent = surface.current, submenu = helpSurface.current, button = helpTrigger.current;
    if (!parent || !submenu || !button) return;
    const bounds = parent.getBoundingClientRect(), row = button.getBoundingClientRect();
    const beside = innerWidth - bounds.right >= 200;
    submenu.style.left = (beside ? bounds.right + 4 : bounds.left + 4) + 'px';
    submenu.style.bottom = (innerHeight - (beside ? row.bottom : bounds.top) + 4) + 'px';
    if (!submenu.matches(':popover-open')) {
      focusHelp.current = keyboard;
      submenu.showPopover();
    } else if (keyboard) submenu.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }
  function closeProfile() {
    surface.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }
  function closeHelp(event: React.KeyboardEvent) {
    if (event.key !== 'ArrowLeft' || !helpSurface.current?.matches(':popover-open')) return false;
    event.preventDefault();
    helpSurface.current.hidePopover();
    helpTrigger.current?.focus();
    return true;
  }
  function moveInMenu(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>(':scope > [role="menuitem"]:not([aria-disabled])')];
    if (!entries.length) return;
    event.preventDefault();
    const current = entries.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 :
      (current < 0 ? (event.key === 'ArrowDown' ? 0 : entries.length - 1) :
        (current + (event.key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length);
    entries[next]?.focus();
  }

  const windows = rateLimitBuckets(usage.rateLimits).flatMap(({ snapshot }) =>
    [snapshot.primary, snapshot.secondary]).filter(validWindow);
  const limiting = windows.sort((a, b) => b.usedPercent - a.usedPercent)[0];
  const [limit, setLimit] = React.useState(readLimit);
  const [editing, setEditing] = React.useState(false);
  const [balance, setBalance] = React.useState<Balance | null | undefined>(recentBalance);
  const [checking, setChecking] = React.useState(false);
  const [stale, setStale] = React.useState(true);
  const [refreshId, refreshBalance] = React.useReducer(n => n + 1, 0);
  const useProvider = !limiting && !usage.loading;
  React.useEffect(() => {
    if (!useProvider) return;
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    setChecking(true);
    void fetch('/api/yard/provider-balance', { signal: controller.signal })
      .then(response => response.json())
      .then(value => {
        if (controller.signal.aborted) return;
        if (!Number.isFinite(value?.amount)) throw Error('Balance unavailable');
        const next = { amount: value.amount, unit: value.unit, timestamp: Date.now() };
        setBalance(next);
        setStale(false);
        setChecking(false);
        try { sessionStorage.setItem(balanceKey, JSON.stringify(next)); } catch { /* Keep in memory. */ }
        retry = setTimeout(refreshBalance, value?.stale ? 5_000 : 60_000);
      }).catch(() => {
        if (controller.signal.aborted) return;
        setChecking(false);
        setBalance(previous => previous && Date.now() - previous.timestamp < 5 * 60_000 ? previous : null);
        setStale(true);
        retry = setTimeout(refreshBalance, 15_000);
      });
    return () => { controller.abort(); if (retry) clearTimeout(retry); };
  }, [useProvider, refreshId]);
  const usd = balance?.unit === 'USD';
  const percent = limiting ? remaining(limiting) : usd && balance
    ? Math.min(100, Math.max(0, balance.amount / limit * 100)) : undefined;
  const description = limiting ? rateLimitLabel(limiting.windowDurationMins) + ' · ' + Math.round(percent!) + '% remaining'
    : balance ? ((stale ? 'Last balance · ' : 'Balance · ') + balance.amount.toFixed(2) + ' ' + balance.unit).trim()
    : balance === undefined || checking ? 'Loading usage' : 'Usage unavailable';
  const tooltip = ['Settings', label === 'Settings' ? '' : label, description].filter(Boolean).join(' · ');
  return <footer className="yard-source-profile">
    <div className="yard-source-profile-row">
    <button ref={trigger} type="button" className="yard-source-profile-trigger sidebar-item hover:bg-primary-ghost-hover"
      title={tooltip} aria-label={tooltip} aria-haspopup="menu" aria-expanded={showProfile} popoverTarget={id} onClick={event => {
        const menu = surface.current;
        if (!menu) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        menu.style.left = (bounds.left + 1) + 'px';
        menu.style.bottom = (innerHeight - bounds.top + 7) + 'px';
        menu.style.width = '288px';
      }}>
      <svg className="yard-quota" width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="11" stroke="currentColor" opacity={.32} strokeWidth="1.4" />
        {percent !== undefined && <circle cx="12" cy="12" r="11" pathLength="100" transform="rotate(-90 12 12)"
          stroke={percent <= 10 ? 'var(--color-text-danger, #dc563e)' : 'currentColor'}
          strokeWidth="1.4" strokeDasharray={percent + ' 100'} />}
        <Settings x="6" y="6" size={12} aria-hidden="true" />
      </svg>
    </button>
    <FeishuSidebarAccount navigate={navigate} />
    </div>
    {error && <p role="alert" className="yard-source-sidebar-error">{error}</p>}
    <div ref={surface} id={id} className="yard-source-profile-menu bg-surface-elevated-secondary/90 backdrop-blur-sm"
      popover="auto" role="menu" aria-label={label} tabIndex={-1}
      onKeyDown={event => { if (!closeHelp(event)) moveInMenu(event); }} onToggle={event => {
        if (event.target !== event.currentTarget) return;
        const open = event.newState === 'open';
        setShowProfile(open);
        if (open) { void usage.refresh(); refreshBalance(); }
        if (open && !event.currentTarget.contains(document.activeElement)) event.currentTarget.focus();
      }}>
      <div role="menuitem" aria-disabled="true">{label}</div>
      <div role="separator" />
      {!limiting ? <>
        <div role="menuitem" aria-disabled="true">{description}</div>
        {usd && <button type="button" role="menuitem" tabIndex={-1} onClick={() => { closeProfile(); setEditing(true); }}>
          Set display limit… <kbd>{limit.toLocaleString('en-US')} USD · {percent?.toFixed(1)}%</kbd>
        </button>}
      </> : <>
        <div role="group" aria-label="Usage remaining"><AccountUsageSummary rateLimits={usage.rateLimits} /></div>
        <div role="separator" />
      </>}
      {miniCapability.isAvailable() && <button type="button" role="menuitem" tabIndex={-1} onClick={() => { closeProfile(); void toggleMini(); }}>
        <Ghost size={14} aria-hidden="true" />{miniCapability.isOpen?.() ? 'Hide Mini' : 'Show Mini'}<kbd>Alt+Super+P</kbd>
      </button>}
      <a role="menuitem" tabIndex={-1} href={settingsUrl('general-settings')} onClick={event => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); closeProfile(); navigate(matchMedia('(max-width: 767px)').matches ? '/settings' : '/settings/general-settings'); }
      }}>
        <Settings size={14} aria-hidden="true" />Settings<kbd>Ctrl+,</kbd>
      </a>
      <div role="separator" />
      <button ref={helpTrigger} type="button" role="menuitem" tabIndex={-1} aria-haspopup="menu" aria-expanded={showHelp}
        aria-controls={helpId} onClick={event => selectHelp(event.detail === 0)}
        onKeyDown={event => { if (event.key === 'ArrowRight') { event.preventDefault(); selectHelp(true); } }}>
        <LifeBuoy size={14} aria-hidden="true" />Help<ChevronRight size={14} className="yard-source-profile-caret" aria-hidden="true" />
      </button>
      <div ref={helpSurface} id={helpId} popover="auto" role="menu" aria-label="Help" tabIndex={-1}
        className="yard-source-profile-menu yard-source-profile-help bg-surface-elevated-secondary/90 backdrop-blur-sm"
        onToggle={event => {
          const open = event.newState === 'open';
          setShowHelp(open);
          if (open && focusHelp.current) event.currentTarget.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
        }} onKeyDown={event => {
          if (!closeHelp(event)) moveInMenu(event);
          if (event.defaultPrevented) event.stopPropagation();
        }}>
        <a role="menuitem" tabIndex={-1} href="https://developers.openai.com/codex/changelog" target="_blank" rel="noreferrer" onClick={closeProfile}>What's new</a>
        <a role="menuitem" tabIndex={-1} href={settingsUrl('keyboard-shortcuts')} onClick={event => {
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); helpSurface.current?.hidePopover(); closeProfile(); navigate('/settings/keyboard-shortcuts'); }
        }}>Keyboard shortcuts</a>
        <a role="menuitem" tabIndex={-1} href="https://learn.chatgpt.com/docs/quickstart" target="_blank" rel="noreferrer" onClick={closeProfile}>User guide</a>
      </div>
    </div>
    {editing && <PageDialog title="Set display limit" close={() => setEditing(false)}>
      <form onSubmit={event => {
        event.preventDefault();
        const value = Number(new FormData(event.currentTarget).get('limit'));
        if (!Number.isFinite(value) || value < 0.01) return;
        setLimit(value);
        setError(undefined);
        try { localStorage.setItem(limitKey, String(value)); }
        catch { setError('Display limit changed for this session only.'); }
        setEditing(false);
      }}>
        <label>Display limit (USD)<input name="limit" type="number" min="0.01" step="0.01" required defaultValue={limit} /></label>
        <p>Only changes the balance ring in this browser. Default: 2,500 USD.</p>
        <footer>
          <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          <button type="submit" className="yard-page-primary">Save</button>
        </footer>
      </form>
    </PageDialog>}
  </footer>;
}
