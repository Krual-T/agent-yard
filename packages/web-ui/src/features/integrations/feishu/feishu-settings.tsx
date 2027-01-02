import { ConfirmDialog } from '../../../ui/settings-controls.tsx';
import { copy } from '../../settings/settings-i18n.ts';
import { ExternalLink, LogIn, Unlink } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FeishuAuthorization, FeishuAuthorizationResult } from '@agent-yard/protocol';
import { boundFeishu, FeishuAvatar, FeishuRequestError, feishuRoute, readFeishu, useFeishu } from './feishu-connection.tsx';
import { failureText, PageDialog, PageError, PageSection, SettingRow } from '../../../app/page-controls.tsx';

const attemptHeaders = (id: string) => ({ 'X-Yard-Feishu-Attempt': id });
export function FeishuSettings({ navigate }: { navigate(route: string): void }) {
  const { status, error: statusError, reload, disconnect } = useFeishu();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [authorization, setAuthorization] = useState<FeishuAuthorization>();
  const connection = boundFeishu(status);
  const needsSetup = status?.state === 'unconfigured';
  const available = connection?.state === 'connected' ? connection.account : undefined;
  const access = available ? [[copy("Tasks"), available.taskAccess], [copy("Document preview"), available.documentAccess],
    [copy("Full search"), available.documentSearchAccess], [copy("Search component"), available.selectorAccess], [copy("Member cards"), available.memberProfileAccess]] as const : [];
  const missing = access.filter(([, granted]) => !granted).map(([label]) => label);
  useEffect(() => {
    if (!authorization) return;
    const { id, retryAfterMs } = authorization;
    const controller = new AbortController();
    const headers = attemptHeaders(id);
    let timer = window.setTimeout(poll, retryAfterMs);
    async function poll() {
      try {
        const result = await readFeishu<FeishuAuthorizationResult>('authorize/poll', { method: 'POST', headers, signal: controller.signal });
        if (controller.signal.aborted) return;
        if (result.state === 'pending') {
          timer = window.setTimeout(poll, result.retryAfterMs);
          return;
        }
        await reload();
        if (controller.signal.aborted) return;
        setAuthorization(undefined);
        navigate(feishuRoute);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setAuthorization(undefined);
        setError(failureText(cause));
      }
    }
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [authorization, navigate, reload]);

  async function authorize() {
    setBusy(true); setError('');
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      const next = await readFeishu<FeishuAuthorization>('authorize', { method: 'POST' });
      if (new URL(next.url).origin !== 'https://accounts.feishu.cn') throw new FeishuRequestError('unavailable');
      setAuthorization(next);
      try { tab?.location.replace(next.url); } catch { /* The dialog still has the sign-in button. */ }
    } catch (cause) {
      tab?.close();
      setError(failureText(cause));
    } finally { setBusy(false); }
  }

  async function cancelAuthorization() {
    if (!authorization) return;
    setAuthorization(undefined);
    setBusy(true);
    try {
      await readFeishu('authorize', { method: 'DELETE', headers: attemptHeaders(authorization.id) });
      await reload();
    } catch (cause) { setError(failureText(cause)); }
    finally { setBusy(false); }
  }

  async function unlink() {
    setBusy(true); setError('');
    try { await disconnect(); }
    catch (cause) { setError(failureText(cause)); }
    finally { setConfirm(false); setBusy(false); }
  }

  return <PageSection title={copy("Feishu account")}>
    <PageError error={statusError} retry={() => { void reload(); }} />
    <PageError error={error} />
    {!status ? !statusError && <p role="status">{copy("Checking connection...")}</p>
      : <SettingRow label={connection ? <div className="yard-feishu-identity">
        <FeishuAvatar key={connection.account.name} account={connection.account} />
        <div><strong>{connection.account.name}</strong><small>{[connection.account.organization,
          connection.state === 'reconnect' ? copy("Reconnect required") : copy("Connected")].filter(Boolean).join(' · ')}</small></div>
      </div> : needsSetup ? copy("Feishu app setup required") : copy("No Feishu account connected")}
        description={needsSetup ? copy("App ID and App Secret are missing from the Yard server configuration.") : undefined}
        control={<button type="button" className="yard-page-primary" disabled={busy || needsSetup || !!authorization} onClick={() => void authorize()}>
          <LogIn size={14} aria-hidden="true" />{busy ? copy("Opening Feishu...") : available ? copy("Update Feishu access")
            : connection ? copy("Reconnect Feishu") : copy("Sign in with Feishu")}
        </button>} />}
    {available && <SettingRow label={copy("Permissions")}
      description={missing.length ? (copy("Missing:") + ' ') + missing.join(', ') : undefined}
      control={missing.length ? copy("Partially authorized") : copy("All features authorized")} />}
    {(needsSetup || missing.length > 0) &&
      <details className="yard-feishu-app-setup">
        <summary>{copy("Feishu app setup")}</summary>
        {needsSetup && <SettingRow label={copy("Yard server environment")} control={<>
          <code>AGENTS_FEISHU_APP_ID</code><br /><code>AGENTS_FEISHU_APP_SECRET</code>
        </>} />}
        <a href="https://open.feishu.cn/app" target="_blank" rel="noreferrer">
          {copy("Feishu Developer Console")} <ExternalLink size={13} aria-hidden="true" />
        </a>
      </details>}
    {connection && <SettingRow label={copy("Remove this connection from Yard")}
      control={<button type="button" disabled={busy || !!authorization} onClick={() => { setError(''); setConfirm(true); }}><Unlink size={14} />{copy("Disconnect")}</button>} />}
    {authorization && <PageDialog title={copy("Sign in with Feishu")} close={() => void cancelAuthorization()}>
      <p role="status">{copy("Waiting for Feishu authorization…")}</p>
      <footer><button type="button" onClick={() => void cancelAuthorization()}>{copy("Cancel")}</button>
        <button type="button" className="yard-page-primary" onClick={() => window.open(authorization.url, '_blank', 'noopener,noreferrer')}>
          <ExternalLink size={14} aria-hidden="true" />{copy("Open Feishu")}
        </button></footer>
    </PageDialog>}
    {confirm && <ConfirmDialog title={copy("Disconnect Feishu?")} close={() => { if (!busy) setConfirm(false); }}>
      <p>{copy("The Feishu calendar, tasks, documents and account shortcut will be hidden in Yard.")}</p>
      <footer><button type="button" disabled={busy} onClick={() => setConfirm(false)}>{copy("Cancel")}</button>
        <button type="button" disabled={busy} onClick={() => void unlink()}><Unlink size={14} />{copy("Disconnect")}</button></footer>
    </ConfirmDialog>}
  </PageSection>;
}
