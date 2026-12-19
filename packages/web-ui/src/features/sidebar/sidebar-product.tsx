import { SidebarProfile } from './sidebar-profile.tsx';
import { Blocks, Bot, CalendarClock, Download, Gauge, GitPullRequest, House, Network, Send } from 'lucide-react';
import * as React from 'react';
import { boundFeishu, feishuRoute, feishuSettingsRoute, useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { codeupRoute, codeupSettingsRoute, useCodeup } from '../integrations/codeup/codeup-connection.tsx';
import { newerVersion } from '../../platform/version.ts';

type VersionInfo = {
  version?: string; latest?: string; notes?: string; url?: string; offline?: boolean;
  downloaded?: boolean; updateStatus?: 'idle' | 'running' | 'succeeded' | 'failed';
  updateError?: string; updateReceived?: number; updateTotal?: number;
};

export function ActivityRail({ page, chat, navigate }: { page?: string; chat: string; navigate(route: string): void }) {
  const [info, setInfo] = React.useState<VersionInfo>({});
  const [dialog, setDialog] = React.useState<'available' | 'ready' | 'restarting' | 'error' | null>(null);
  const [error, setError] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    if (dialog && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [dialog]);
  const load = React.useCallback((refresh = false) => fetch('/api/yard/version' + (refresh ? '?refresh=1' : ''))
    .then(response => response.ok ? response.json() : Promise.reject(Error('Unable to check for updates.')))
    .then((next: VersionInfo) => setInfo(next)), []);
  React.useEffect(() => {
    void load().catch(() => {});
    const timer = setInterval(() => void load().catch(() => {}), 3600000);
    return () => clearInterval(timer);
  }, [load]);
  const downloading = info.updateStatus === 'running';
  React.useEffect(() => {
    if (!downloading) return;
    const poll = () => fetch('/api/yard/version').then(response => response.json()).then((next: VersionInfo) => {
      setInfo(next);
      if (next.updateStatus === 'succeeded' && next.downloaded) setDialog('ready');
      else if (next.updateStatus === 'failed') { setError(next.updateError || 'Download failed.'); setDialog('error'); }
    }).catch(() => {});
    poll();
    const timer = setInterval(poll, 500);
    return () => clearInterval(timer);
  }, [downloading]);
  const feishu = boundFeishu(useFeishu().status);
  const codeup = useCodeup().status;
  const newer = newerVersion(info.latest, info.version);
  const downloaded = newer && !!info.downloaded;
  const state = downloading ? 'downloading' : downloaded ? 'downloaded' : newer ? 'available' : null;
  const percent = info.updateTotal ? Math.min(100, Math.round((info.updateReceived ?? 0) / info.updateTotal * 100)) : undefined;
  async function download() {
    setBusy(true); setError(undefined);
    try {
      const response = await fetch('/api/yard/update/download', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
      if (!response.ok) throw Error((await response.json()).error || 'Update could not start.');
      setDialog(null);
      setInfo(current => ({...current, updateStatus: 'running', updateReceived: 0, updateTotal: undefined, updateError: undefined}));
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); setDialog('error'); }
    finally { setBusy(false); }
  }
  async function restart() {
    const previous = info.version;
    setBusy(true); setError(undefined); setDialog('restarting');
    try {
      const response = await fetch('/api/yard/update/restart', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
      if (!response.ok) throw Error((await response.json()).error || 'Update could not restart.');
      const started = Date.now();
      let failure = '';
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        let next: VersionInfo | undefined;
        try {
          const response = await fetch('/api/yard/version');
          if (response.ok) next = await response.json();
        } catch { continue; }
        if (!next) continue;
        if (next.updateStatus === 'failed' && next.updateError) { failure = next.updateError; break; }
        if (next.version && next.version !== previous) { location.reload(); return; }
        if (Date.now() - started > 15000) { failure = 'Agent Yard restarted but is still on version ' + previous + '.'; break; }
      }
      throw Error(failure || 'Agent Yard did not finish restarting. Reload the page to check.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); setDialog('error'); }
    finally { setBusy(false); }
  }
  const items = [
    { label: 'Agent Yard', route: chat, Icon: House, current: !page },
    { label: 'Antigravity', route: '/acp', Icon: Bot, current: page?.startsWith('/acp') },
    { label: 'Feishu', route: feishu ? feishuRoute : feishuSettingsRoute, Icon: Send, current: page?.startsWith(feishuRoute) || page === feishuSettingsRoute },
    { label: 'Codeup', route: codeup && codeup.state !== 'disconnected' ? codeupRoute : codeupSettingsRoute, Icon: GitPullRequest, current: page?.startsWith(codeupRoute) || page === codeupSettingsRoute },
    { label: 'Plugins', route: '/plugins', Icon: Blocks, current: /^\/(plugins|skills)/.test(page ?? '') },
    { label: 'Scheduled', route: '/automations', Icon: CalendarClock, current: page?.startsWith('/automations') },
    { label: 'Usage', route: '/usage', Icon: Gauge, current: page?.startsWith('/usage') },
    { label: 'Connections', route: '/settings/connections', Icon: Network, current: page?.startsWith('/settings/connections') },
  ];
  const updateLabel = state === 'downloaded' ? 'Restart to update to ' + info.latest
    : state === 'downloading' ? 'Downloading update' + (percent === undefined ? '…' : ' ' + percent + '%')
    : 'Software update ' + info.latest + ' available';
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
      </svg> : <Icon size={20} strokeWidth={current && Icon === Bot ? 2.1 : 1.7} fill="none" aria-hidden="true" />}
    </a>)}
    {state && <button type="button" className="yard-rail-update" data-state={state} aria-label={updateLabel} title={updateLabel}
      aria-busy={state === 'downloading' || undefined} onClick={() => {
        if (state === 'downloading') return;
        if (state === 'downloaded') { setError(undefined); setDialog('ready'); return; }
        void load(true).then(() => { setError(undefined); setDialog('available'); })
          .catch(cause => { setError(cause instanceof Error ? cause.message : String(cause)); setDialog('error'); });
      }}>
      {state === 'downloading' ? <>
        <svg className="yard-rail-progress" viewBox="0 0 34 34" aria-hidden="true">
          <circle className="yard-rail-progress-track" cx="17" cy="17" r="15" />
          <circle className="yard-rail-progress-value" cx="17" cy="17" r="15" pathLength="100" transform="rotate(-90 17 17)"
            strokeDasharray={(percent === undefined ? 26 : percent) + ' 100'} />
        </svg>
        <svg className="yard-rail-update-arrow" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className="yard-rail-update-drop">
            <path d="M9 3.2v7.4" />
            <path d="M6.2 7.8 9 10.6l2.8-2.8" />
          </g>
          <path d="M5 14.3h8" />
        </svg>
      </> : state === 'downloaded' ? <>
        <svg className="yard-rail-rocket" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2.5c2.6 1.9 4.3 4.8 4.3 8.5 0 2.6-.6 5-1.9 7.1L12 20.4l-2.4-2.3c-1.3-2.1-1.9-4.5-1.9-7.1 0-3.7 1.7-6.6 4.3-8.5Z" />
          <path d="M8.5 14.2 5.3 16.5v3.9l3.3-1.7" />
          <path d="M15.5 14.2l3.2 2.3v3.9l-3.3-1.7" />
          <circle cx="12" cy="10" r="1.7" />
          <path d="M10.5 20.6c.4.6.9 1.1 1.5 1.4.6-.3 1.1-.8 1.5-1.4" />
        </svg>
        <i aria-hidden="true" />
      </>
        : <><Download size={20} strokeWidth={1.7} aria-hidden="true" /><i aria-hidden="true" /></>}
    </button>}
    {dialog && <dialog ref={dialogRef} className="yard-update-dialog" aria-labelledby="yard-update-title"
      onCancel={event => { event.preventDefault(); if (dialog !== 'restarting') setDialog(null); }}>
      <div className="yard-update-dialog-body">
        <h2 id="yard-update-title">{dialog === 'ready' ? 'Update ready' : dialog === 'restarting' ? 'Restarting Agent Yard' : 'Agent Yard update'}</h2>
        {dialog === 'error' ? <>
          <p role="alert">{error}</p>
          <div className="yard-update-dialog-actions"><button type="button" onClick={() => { setDialog(null); setError(undefined); }}>Close</button></div>
        </> : dialog === 'restarting' ? <p role="status">Restarting Agent Yard with version {info.latest}… This page will reload when it is back.</p>
        : dialog === 'ready' ? <>
          <p>Version {info.latest} has been downloaded. Restart Agent Yard to finish updating?</p>
          {info.notes && <pre>{info.notes}</pre>}
          <div className="yard-update-dialog-actions">
            <button type="button" disabled={busy} onClick={() => void restart()}>Restart now</button>
            <button type="button" disabled={busy} onClick={() => setDialog(null)}>Later</button>
          </div>
        </> : newer ? <>
          <p>Version {info.latest} is available. Current version {info.version}.</p>
          {info.notes && <pre>{info.notes}</pre>}
          {info.updateError && <p role="alert">{info.updateError}</p>}
          <div className="yard-update-dialog-actions">
            <button type="button" disabled={busy} onClick={() => void download()}>Download</button>
            <button type="button" disabled={busy} onClick={() => setDialog(null)}>Cancel</button>
          </div>
        </> : <>
          <p>Agent Yard is up to date.</p>
          <div className="yard-update-dialog-actions"><button type="button" onClick={() => setDialog(null)}>Close</button></div>
        </>}
      </div>
    </dialog>}
    <SidebarProfile navigate={navigate} />
  </nav>;
}
