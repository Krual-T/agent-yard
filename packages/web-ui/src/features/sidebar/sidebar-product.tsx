import { SidebarProfile } from './sidebar-profile.tsx';
import { Blocks, CalendarClock, Download, Gauge, GitPullRequest, House, Network, RotateCcw, Send } from 'lucide-react';
import * as React from 'react';
import { boundFeishu, feishuRoute, feishuSettingsRoute, useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { codeupRoute, codeupSettingsRoute, useCodeup } from '../integrations/codeup/codeup-connection.tsx';
import { useYardUpdate } from '../updates/use-yard-update.ts';

export function ActivityRail({ page, chat, navigate }: { page?: string; chat: string; navigate(route: string): void }) {
  const upd = useYardUpdate();
  const [dialog, setDialog] = React.useState<'available' | 'ready' | 'restarting' | 'error' | null>(null);
  const [rollbackOpen, setRollbackOpen] = React.useState(false);
  const [selectedRollback, setSelectedRollback] = React.useState('');
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    if (dialog && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [dialog]);

  React.useEffect(() => {
    if (upd.readyToRestart && dialog === 'available') setDialog('ready');
    if (upd.info.updateStatus === 'failed' && upd.error && dialog && dialog !== 'error') setDialog('error');
  }, [upd.readyToRestart, upd.info.updateStatus, upd.error, dialog]);

  const feishu = boundFeishu(useFeishu().status);
  const codeup = useCodeup().status;
  const state = upd.downloading ? 'downloading' : upd.readyToRestart ? 'downloaded' : upd.newer ? 'available' : null;
  const targetVersion = upd.info.stagedVersion || upd.info.latest;

  async function handleDownload() {
    upd.clearError();
    try {
      await upd.download();
    } catch {
      setDialog('error');
    }
  }

  async function handleRestart() {
    upd.clearError();
    setDialog('restarting');
    try {
      await upd.restart({
        version: upd.info.stagedVersion || upd.info.latest,
        commit: upd.info.stagedCommit || upd.info.commit,
        kind: upd.rollbackReady ? 'rollback' : 'update',
      });
    } catch {
      setDialog('error');
    }
  }

  async function handleRollback() {
    if (!selectedRollback) return;
    upd.clearError();
    try {
      const res = await upd.rollback(selectedRollback);
      if (res.needRestart) setDialog('ready');
    } catch {
      setDialog('error');
    }
  }

  const items = [
    { label: 'Agent Yard', route: chat, Icon: House, current: !page },
    { label: 'Feishu', route: feishu ? feishuRoute : feishuSettingsRoute, Icon: Send, current: page?.startsWith(feishuRoute) || page === feishuSettingsRoute },
    { label: 'Codeup', route: codeup && codeup.state !== 'disconnected' ? codeupRoute : codeupSettingsRoute, Icon: GitPullRequest, current: page?.startsWith(codeupRoute) || page === codeupSettingsRoute },
    { label: 'Plugins', route: '/plugins', Icon: Blocks, current: /^\/(plugins|skills)/.test(page ?? '') },
    { label: 'Scheduled', route: '/automations', Icon: CalendarClock, current: page?.startsWith('/automations') },
    { label: 'Usage', route: '/usage', Icon: Gauge, current: page?.startsWith('/usage') },
    { label: 'Connections', route: '/settings/connections', Icon: Network, current: page?.startsWith('/settings/connections') },
  ];

  const updateLabel = state === 'downloaded'
    ? (upd.rollbackReady ? 'Restart to roll back to ' : 'Restart to update to ') + targetVersion
    : state === 'downloading'
      ? upd.phaseLabel || 'Downloading update…'
      : 'Software update ' + upd.info.latest + ' available';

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
      </svg> : <Icon size={20} strokeWidth={1.7} fill="none" aria-hidden="true" />}
    </a>)}
    {state && <button type="button" className="yard-rail-update" data-state={state} aria-label={updateLabel} title={updateLabel}
      aria-busy={state === 'downloading' || undefined} onClick={() => {
        if (state === 'downloading') { setDialog('available'); return; }
        if (state === 'downloaded') { upd.clearError(); setDialog('ready'); return; }
        void upd.check(true).then(() => { upd.clearError(); setDialog('available'); })
          .catch(() => setDialog('error'));
      }}>
      {state === 'downloading' ? <>
        <svg className="yard-rail-progress" viewBox="0 0 34 34" aria-hidden="true">
          <circle className="yard-rail-progress-track" cx="17" cy="17" r="15" />
          <circle className="yard-rail-progress-value" cx="17" cy="17" r="15" pathLength="100" transform="rotate(-90 17 17)"
            strokeDasharray={(upd.percent === undefined ? 26 : upd.percent) + ' 100'} />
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
        <h2 id="yard-update-title">
          {dialog === 'ready'
            ? (upd.rollbackReady ? 'Rollback ready' : 'Update ready')
            : dialog === 'restarting'
              ? 'Restarting Agent Yard'
              : 'Agent Yard update'}
        </h2>
        {dialog === 'error' ? <>
          <p role="alert">{upd.error || 'Update failed.'}</p>
          <div className="yard-update-dialog-actions">
            <button type="button" onClick={() => { setDialog(null); upd.clearError(); }}>Close</button>
          </div>
        </> : dialog === 'restarting' ? (
          <p role="status">
            Switching Agent Yard to version {targetVersion}… This page will reload automatically as soon as the new worker is ready.
          </p>
        ) : dialog === 'ready' || upd.readyToRestart ? <>
          <p>
            Version {targetVersion} is verified and ready. Restart Agent Yard to finish {upd.rollbackReady ? 'rolling back' : 'updating'}?
          </p>
          {!upd.rollbackReady && upd.info.notes && <pre>{upd.info.notes}</pre>}
          <div className="yard-update-dialog-actions">
            <button type="button" disabled={upd.busy} style={{ background: '#16a34a', color: '#fff' }} onClick={() => void handleRestart()}>
              Restart now
            </button>
            <button type="button" disabled={upd.busy} onClick={() => setDialog(null)}>Later</button>
          </div>
        </> : upd.downloading ? <>
          <p role="status">{upd.phaseLabel || 'Downloading update…'}</p>
          <div className="yard-update-dialog-actions">
            <button type="button" onClick={() => setDialog(null)}>Hide</button>
          </div>
        </> : upd.newer ? <>
          <p>Version {upd.info.latest} is available. Current version {upd.info.version}.</p>
          {upd.info.notes && <pre>{upd.info.notes}</pre>}
          {upd.error && <p role="alert">{upd.error}</p>}
          <div className="yard-update-dialog-actions">
            <button type="button" disabled={upd.busy} onClick={() => void handleDownload()}>Update now</button>
            <button type="button" disabled={upd.busy} onClick={() => setDialog(null)}>Cancel</button>
          </div>
        </> : <>
          <p>Agent Yard {upd.info.version} is up to date.</p>
          <div style={{ marginTop: 12 }}>
            <button type="button" onClick={() => {
              const nextOpen = !rollbackOpen;
              setRollbackOpen(nextOpen);
              if (nextOpen && upd.rollbackVersions.length === 0) void upd.loadRollbackVersions(false);
            }}>
              <RotateCcw size={14} aria-hidden="true" /> Roll back version
            </button>
            {rollbackOpen && <div style={{ marginTop: 8 }}>
              {upd.rollbackLoading ? <p>Loading previous versions…</p>
                : upd.rollbackVersions.length === 0 ? <p>No earlier versions available.</p>
                : <>
                  {upd.rollbackVersions.map(item => (
                    <label key={item.version} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      <input type="radio" name="yard-rollback-version" checked={selectedRollback === item.version}
                        onChange={() => setSelectedRollback(item.version)} />
                      <span>v{item.version}</span>
                      <span>({item.local ? 'Local' : 'Download'})</span>
                    </label>
                  ))}
                  {selectedRollback && <>
                    <pre style={{ fontSize: 11 }}>yard rollback --version v{selectedRollback}</pre>
                    <button type="button" disabled={upd.busy} onClick={() => void handleRollback()}>
                      Roll back to v{selectedRollback}
                    </button>
                  </>}
                </>}
            </div>}
          </div>
          <div className="yard-update-dialog-actions"><button type="button" onClick={() => setDialog(null)}>Close</button></div>
        </>}
      </div>
    </dialog>}
    <SidebarProfile navigate={navigate} />
  </nav>;
}
