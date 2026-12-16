import { SidebarProfile } from './sidebar-profile.tsx';
import { Blocks, CalendarClock, Download, GitPullRequest, House, Network, Send } from 'lucide-react';
import * as React from 'react';
import { boundFeishu, feishuRoute, feishuSettingsRoute, useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { codeupRoute, codeupSettingsRoute, useCodeup } from '../integrations/codeup/codeup-connection.tsx';

export function ActivityRail({ page, chat, navigate }: { page?: string; chat: string; navigate(route: string): void }) {
  const [available, setAvailable] = React.useState(false);
  const [update, setUpdate] = React.useState<{open: boolean; version?: string; latest?: string; notes?: string; updating?: boolean; received?: number; total?: number; error?: string}>({open: false});
  React.useEffect(() => {
    const check = () => fetch('/api/yard/version').then(response => response.ok ? response.json() : undefined)
      .then(info => setAvailable(!!info?.latest && info.latest !== info.version)).catch(() => {});
    check(); const timer = setInterval(check, 3600000); return () => clearInterval(timer);
  }, []);
  React.useEffect(() => {
    if (!update.updating) return;
    const poll = () => fetch('/api/yard/version').then(response => response.json()).then(info => setUpdate(current => ({...current, updating: info.updating, received: info.updateReceived, total: info.updateTotal, error: info.updateError})) ).catch(() => {});
    poll(); const timer = setInterval(poll, 500); return () => clearInterval(timer);
  }, [update.updating]);
  const feishu = boundFeishu(useFeishu().status);
  const codeup = useCodeup().status;
  const items = [
    { label: 'Agent Yard', route: chat, Icon: House, current: !page },
    { label: 'Feishu', route: feishu ? feishuRoute : feishuSettingsRoute, Icon: Send, current: page?.startsWith(feishuRoute) || page === feishuSettingsRoute },
    { label: 'Codeup', route: codeup && codeup.state !== 'disconnected' ? codeupRoute : codeupSettingsRoute, Icon: GitPullRequest, current: page?.startsWith(codeupRoute) || page === codeupSettingsRoute },
    { label: 'Plugins', route: '/plugins', Icon: Blocks, current: /^\/(plugins|skills)/.test(page ?? '') },
    { label: 'Scheduled', route: '/automations', Icon: CalendarClock, current: page?.startsWith('/automations') },
    { label: 'Connections', route: '/settings/connections', Icon: Network, current: page?.startsWith('/settings/connections') },
  ];
  return <nav className="yard-rail" data-app-navigation-rail="" aria-label="Workspace navigation">
    {items.map(({ label, route, Icon, current }) => <a key={label} aria-label={label} title={label}
      href={'/?initialRoute=' + encodeURIComponent(route)} aria-current={current ? 'page' : undefined}
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        navigate(route);
      }}>
      {Icon === House ? <svg className="yard-home" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
        fill={current ? 'currentColor' : 'none'} stroke={current ? 'none' : 'currentColor'} strokeWidth={1.7} strokeLinejoin="round">
        <path d="M2 10.2a2 2 0 0 1 .7-1.52l8-6.85a2 2 0 0 1 2.6 0l8 6.85a2 2 0 0 1 .7 1.52V19a3 3 0 0 1-3 3h-4v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8H5a3 3 0 0 1-3-3Z" />
      </svg> : current && Icon === CalendarClock ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4 3h3V1h2v2h6V1h2v2h2q3 0 3 3v4a8 8 0 0 0-12 12H5q-3 0-3-3V6q0-3 2-3Z" />
        <circle cx="16" cy="16" r="6.5" />
        <path d="M16 12v4l2.5 2M3 8h14" stroke="var(--color-surface-secondary)" strokeWidth="1.6" fill="none" />
      </svg> : <Icon size={20} strokeWidth={1.7} aria-hidden="true" />}
    </a>)}
    {(available || update.open || update.updating) && <button type="button" className={'yard-rail-update' + (update.updating ? ' is-updating' : '')} aria-label="Software updates" title={available ? 'Software update available' : 'Software updates'} onClick={() => {
      if (update.updating) return;
      void fetch('/api/yard/version?refresh=1').then(response => response.json()).then(info => {
        setAvailable(!!info?.latest && info.latest !== info.version);
        setUpdate({open: true, version: info.version, latest: info.latest, notes: info.notes, updating: info.updating});
      }).catch(error => setUpdate({open: true, error: error instanceof Error ? error.message : 'Unable to check for updates.'}));
    }}>
      <Download size={20} strokeWidth={1.7} />{available && !update.updating && <i aria-hidden="true" />}{update.updating && <b aria-hidden="true" />}
    </button>}
    {update.open && <dialog className="yard-update-dialog" open aria-labelledby="yard-update-title">
      <div className="yard-update-dialog-body"><h2 id="yard-update-title">Agent Yard update</h2>
        {update.error ? <p role="alert">{update.error}</p> : update.latest && update.latest !== update.version ? <>
          <p>Version {update.latest} is available. Current version {update.version}.</p>
          {update.notes && <pre>{update.notes}</pre>}
        </> : <p>Agent Yard is up to date.</p>}
        {update.error && <button type="button" onClick={() => setUpdate({open: false})}>Close</button>}
        {!update.error && update.latest && update.latest !== update.version && <div className="yard-update-dialog-actions"><button type="button" disabled={update.updating} onClick={() => {
          setUpdate(current => ({...current, updating: true, error: undefined}));
          void fetch('/api/yard/update', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'}).then(async response => {
            if (!response.ok) throw Error((await response.json()).error || 'Update could not start.');
          }).catch(error => setUpdate(current => ({...current, updating: false, error: error instanceof Error ? error.message : String(error)})));
        }}>{update.updating ? 'Updating…' : 'Update now'}</button><button type="button" disabled={update.updating} onClick={() => setUpdate({open: false})}>Cancel</button></div>}
        {update.updating && <p role="status">Downloading and installing the update{update.total ? ` ${Math.round((update.received ?? 0) / update.total * 100)}%` : '…'}. Keep this page open.</p>}
      </div>
    </dialog>}
    <SidebarProfile navigate={navigate} />
  </nav>;
}
