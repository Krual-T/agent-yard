import { ConfirmDialog } from '../../../ui/settings-controls.tsx';
import { copy } from '../../settings/settings-i18n.ts';
import { ExternalLink, GitPullRequest, KeyRound, Link, Unlink } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { codeupRoute, useCodeup } from './codeup-connection.tsx';
import { failureText, PageError, PageSection, SettingRow } from '../../../app/page-controls.tsx';

const tokenGuide = 'https://help.aliyun.com/zh/yunxiao/user-guide/personal-access-token';

export function CodeupSettings({ navigate }: { navigate(route: string): void }) {
  const { status, error: statusError, reload, connect, disconnect } = useCodeup();
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const account = status && 'account' in status ? status.account : undefined;
  const connected = status?.state === 'connected';

  async function bind(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setError('');
    try {
      await connect(String(fields.get('organizationId') ?? ''), String(fields.get('token') ?? ''));
      form.reset();
      setEdit(false);
    } catch (cause) { setError(failureText(cause)); }
    finally { setBusy(false); }
  }

  async function unlink() {
    setBusy(true); setError('');
    try { await disconnect(); setEdit(false); }
    catch (cause) { setError(failureText(cause)); }
    finally { setBusy(false); setConfirm(false); }
  }

  return <PageSection title={copy("Codeup account")}>
    <PageError error={statusError} retry={() => { void reload(); }} />
    <PageError error={error} />
    {!status ? !statusError && <p role="status">{copy("Checking connection...")}</p> : <>
      {account && <SettingRow label={<><strong>{account.name}</strong>
        <p>{account.organizationId} <span aria-hidden="true">/</span> {connected ? copy("Connected") : copy("Reconnect required")}</p></>}
        control={connected && <button type="button" onClick={() => navigate(codeupRoute)}><GitPullRequest size={14} />{copy("Open merge requests")}</button>} />}
      {(!connected || edit) && <form className="yard-codeup-connect" method="post" onSubmit={event => { void bind(event); }}>
        <label>{copy("Organization ID")}
          <input type="text" name="organizationId" defaultValue={account?.organizationId} required maxLength={128} autoComplete="off" spellCheck={false} disabled={busy} />
        </label>
        <label>{copy("Personal access token")}
          <input type="password" name="token" required maxLength={2048} autoComplete="off" spellCheck={false} disabled={busy} />
        </label>
        <a href={tokenGuide} target="_blank" rel="noreferrer">{copy("Token setup")} <ExternalLink size={13} aria-hidden="true" /></a>
        <div className="yard-page-inline">
          <button type="submit" className="yard-page-primary" disabled={busy}>
            <Link size={14} />{busy ? copy("Checking access...") : connected ? copy("Save token") : account ? copy("Reconnect Codeup") : copy("Connect Codeup")}
          </button>
          {edit && <button type="button" disabled={busy} onClick={() => { setEdit(false); setError(''); }}>{copy("Cancel")}</button>}
        </div>
      </form>}
      <SettingRow label={copy("Required token permissions")} control={copy('Users and merge requests · Read only')} />
      {account && <>
        {connected && !edit && <SettingRow label={copy("Personal access token")} control={<button type="button"
          onClick={() => { setEdit(true); setError(''); }}><KeyRound size={14} />{copy("Replace token")}</button>} />}
        <SettingRow label={copy("Remove this connection from Yard")} control={<button type="button" disabled={busy}
          onClick={() => { setError(''); setConfirm(true); }}><Unlink size={14} />{copy("Disconnect")}</button>} />
      </>}
    </>}
    {confirm && <ConfirmDialog title={copy("Disconnect Codeup?")} close={() => { if (!busy) setConfirm(false); }}>
      <p>{copy("The Codeup entry and its saved token will be removed from Yard.")}</p>
      <footer><button type="button" disabled={busy} onClick={() => setConfirm(false)}>{copy("Cancel")}</button>
        <button type="button" disabled={busy} onClick={() => { void unlink(); }}><Unlink size={14} />{copy("Disconnect")}</button></footer>
    </ConfirmDialog>}
  </PageSection>;
}
