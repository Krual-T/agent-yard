import { copy } from './settings-i18n.ts';
import { CustomSelect, ConfirmDialog, PopoverMenu } from '../../ui/settings-controls.tsx';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { PortForwardSnapshot } from '../../platform/port-forwarding-types.ts';
import { requestHostFetch } from '../../platform/host-transport-browser.ts';
import { failureText, PageDialog, PageError, PageSection, SettingRow } from '../../app/page-controls.tsx';

export function PortForwardingSettings() {
  const [data, setData] = useState<PortForwardSnapshot>();
  const [remove, setRemove] = useState<PortForwardSnapshot['rules'][number]>();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: '', sourceHostId: '', targetHostId: 'local', serviceHost: '127.0.0.1', servicePort: '3000', localPort: '3000' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string>();
  const load = useCallback(() => requestHostFetch<PortForwardSnapshot>('port-forwarding', { operation: 'list' }).then(setData).catch(error => setError(failureText(error))), []);
  useEffect(() => { void load(); }, [load]);
  async function mutate(params: Record<string, unknown>) {
    if (busy) return;
    setBusy(String(params.id ?? params.operation)); setError('');
    try { setData(await requestHostFetch<PortForwardSnapshot>('port-forwarding', params)); setAdding(false); setRemove(undefined); }
    catch (error) { setError(failureText(error)); }
    finally { setBusy(undefined); }
  }
  function beginAdd() {
    const source = data?.hosts.find(host => host.hostId !== 'local')?.hostId ?? 'local';
    setDraft(current => ({ ...current, sourceHostId: source, targetHostId: source === 'local' ? (data?.hosts.find(host => host.hostId !== 'local')?.hostId ?? 'local') : 'local' }));
    setAdding(true);
  }
  async function saveDraft(event: FormEvent) {
    event.preventDefault();
    await mutate({ operation: 'save', rule: { ...draft, id: crypto.randomUUID(), servicePort: Number(draft.servicePort), localPort: Number(draft.localPort) } });
  }
  return <PageSection title={copy("Port forwarding")}><div className="yard-page-section-heading"><p>{copy("Connect a service on one host to a local port on another host.")}</p>
    <button type="button" onClick={beginAdd} disabled={!data}>{copy("Add port forwarding")}</button></div>
    <PageError error={error} retry={() => void load()} />
    {adding && <PageDialog title={copy("Add port forwarding")} close={() => setAdding(false)}><PageError error={error}/><form className="yard-port-forward-form" onSubmit={event => void saveDraft(event)}>
      <label>{copy("Name")}<input value={draft.name} placeholder={copy("Optional")} onChange={event => setDraft({ ...draft, name: event.currentTarget.value })} /></label>
      <label>{copy("Service host")}<CustomSelect aria-label={copy("Service host")} value={draft.sourceHostId} onChange={next => setDraft({ ...draft, sourceHostId: next })}>{data?.hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>)}</CustomSelect></label>
      <label>{copy("Receive on")}<CustomSelect aria-label={copy("Receive on")} value={draft.targetHostId} onChange={next => setDraft({ ...draft, targetHostId: next })}>{data?.hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>)}</CustomSelect></label>
      <label>{copy("Service address")}<input required value={draft.serviceHost} onChange={event => setDraft({ ...draft, serviceHost: event.currentTarget.value })} /></label>
      <label>{copy("Service port")}<input required type="number" min="1" max="65535" value={draft.servicePort} onChange={event => setDraft({ ...draft, servicePort: event.currentTarget.value })} /></label>
      <label>{copy("Local port")}<input required type="number" min="1" max="65535" value={draft.localPort} onChange={event => setDraft({ ...draft, localPort: event.currentTarget.value })} /></label>
      <footer><button type="button" onClick={() => setAdding(false)}>{copy("Cancel")}</button><button type="submit" className="yard-page-primary" disabled={!!busy}>{copy("Save forwarding")}</button></footer>
    </form></PageDialog>}
    {remove && <ConfirmDialog title={copy("Remove port forwarding?")} close={() => setRemove(undefined)}>
      <p>{remove.name}</p><PageError error={error}/><footer><button type="button" onClick={() => setRemove(undefined)}>{copy("Cancel")}</button>
      <button type="button" disabled={!!busy} onClick={() => void mutate({ operation: 'remove', id: remove.id, targetHostId: remove.targetHostId })}>{copy("Remove")}</button></footer></ConfirmDialog>}
    {!data && !error ? <p role="status">{copy("Loading port forwarding…")}</p> : null}
    {data?.rules.length === 0 ? <p>{copy("No forwarding rules configured.")}</p> : data?.rules.map(rule => {
      const running = rule.status === 'running' || rule.status === 'starting';
      return <SettingRow key={rule.id} label={rule.name} description={`${rule.serviceHost}:${rule.servicePort} → 127.0.0.1:${rule.localPort} · ${copy(rule.status)}`}
        control={<div className="yard-page-inline"><button type="button" disabled={!!busy} onClick={() => void mutate({ operation: running ? 'stop' : 'start', id: rule.id, targetHostId: rule.targetHostId })}><span aria-hidden="true">{running ? '■' : '▶'}</span>{running ? copy("Stop") : copy("Start")}</button>
          <PopoverMenu disabled={!!busy || running} ariaLabel={rule.name} items={[{ label: copy("Remove"), danger: true, action: () => setRemove(rule) }]}/></div>} />;
    })}
  </PageSection>;
}
