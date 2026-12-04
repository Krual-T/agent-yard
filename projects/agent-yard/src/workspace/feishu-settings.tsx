import { CalendarDays, ExternalLink, LogIn, Unlink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { boundFeishu, connectFeishu, FeishuAvatar, feishuRoute, useFeishu } from './feishu-connection.tsx';
import { failureText, PageDialog, PageError, PageSection, SettingRow } from './page-controls.tsx';

function callbackMessage() {
  const issue = new URLSearchParams(location.search).get('feishu');
  if (issue === 'denied') return 'Feishu authorization was canceled.';
  if (issue === 'permissions') return 'Feishu did not grant calendar read access. Check the application permissions and reconnect.';
  return issue === 'failed' ? 'Could not finish Feishu authorization. Try again.' : '';
}

export function FeishuSettings({ navigate }: { navigate(route: string): void }) {
  const { status, error: statusError, reload, disconnect } = useFeishu();
  const [error, setError] = useState(callbackMessage);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const connection = boundFeishu(status);
  const needsSetup = status?.state === 'unconfigured';
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has('feishu')) {
      url.searchParams.delete('feishu');
      history.replaceState(history.state, '', url);
    }
  }, []);

  async function authorize() {
    setBusy(true); setError('');
    try { await connectFeishu(); }
    catch (cause) { setError(failureText(cause)); setBusy(false); }
  }

  async function unlink() {
    setBusy(true); setError('');
    try { await disconnect(); }
    catch (cause) { setError(failureText(cause)); }
    finally { setConfirm(false); setBusy(false); }
  }

  return <PageSection title="Feishu account">
    <PageError error={statusError} retry={() => { void reload(); }} />
    <PageError error={error} />
    {!status ? !statusError && <p role="status">Checking connection...</p>
      : <SettingRow label={connection ? <div className="yard-feishu-identity">
        <FeishuAvatar key={connection.account.name} account={connection.account} />
        <div><strong>{connection.account.name}</strong><small>{[connection.account.organization,
          connection.state === 'reconnect' ? 'Reconnect required' : 'Connected'].filter(Boolean).join(' · ')}</small></div>
      </div> : needsSetup ? 'Feishu app setup required' : 'No Feishu account connected'}
        description={needsSetup ? 'App ID and App Secret are missing from the Yard server configuration.' : undefined}
        control={connection?.state === 'connected'
          ? <button type="button" onClick={() => navigate(feishuRoute)}><CalendarDays size={14} />Open calendar</button>
          : <button type="button" className="yard-page-primary" disabled={busy || needsSetup} onClick={() => void authorize()}>
            <LogIn size={14} aria-hidden="true" />{busy ? 'Opening Feishu...' : connection ? 'Reconnect Feishu' : 'Sign in with Feishu'}
          </button>} />}
    {status && <SettingRow label="Calendar access" control="Read only" />}
    {status && (!connection || connection.state === 'reconnect') &&
      <details className="yard-feishu-app-setup">
        <summary>Feishu app setup</summary>
        <SettingRow label="OAuth redirect URL" description="Feishu Developer Console / Security Settings"
          control={<code>{location.origin}/feishu/callback</code>} />
        {needsSetup && <SettingRow label="Yard server environment" control={<>
          <code>AGENTS_FEISHU_APP_ID</code><br /><code>AGENTS_FEISHU_APP_SECRET</code>
        </>} />}
        <a href="https://open.feishu.cn/app" target="_blank" rel="noreferrer">
          Feishu Developer Console <ExternalLink size={13} aria-hidden="true" />
        </a>
      </details>}
    {connection && <SettingRow label="Remove this connection from Yard"
      control={<button type="button" disabled={busy} onClick={() => { setError(''); setConfirm(true); }}><Unlink size={14} />Disconnect</button>} />}
    {confirm && <PageDialog title="Disconnect Feishu?" close={() => { if (!busy) setConfirm(false); }}>
      <p>The Feishu calendar and account shortcut will be hidden in Yard.</p>
      <footer><button type="button" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
        <button type="button" disabled={busy} onClick={() => void unlink()}><Unlink size={14} />Disconnect</button></footer>
    </PageDialog>}
  </PageSection>;
}
