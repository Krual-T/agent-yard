import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { PortForwardSnapshot } from '../../platform/port-forwarding-types.ts';
import { requestHostFetch } from '../../platform/host-transport-browser.ts';
import { failureText, PageError, PageSection, SettingRow } from '../../app/page-controls.tsx';

export function PortForwardingSettings() {
  const [data, setData] = useState<PortForwardSnapshot>();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: '', sourceHostId: '', targetHostId: 'local', serviceHost: '127.0.0.1', servicePort: '3000', localPort: '3000' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string>();
  const load = useCallback(() => requestHostFetch<PortForwardSnapshot>('port-forwarding', { operation: 'list' }).then(setData).catch(error => setError(failureText(error))), []);
  useEffect(() => { void load(); }, [load]);
  async function mutate(params: Record<string, unknown>) {
    if (busy) return;
    setBusy(String(params.id ?? params.operation)); setError('');
    try { setData(await requestHostFetch<PortForwardSnapshot>('port-forwarding', params)); }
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
    setAdding(false);
  }
  return <PageSection title="Port forwarding"><div className="yard-page-section-heading"><p>Connect a service on one host to a local port on another host.</p>
    <button type="button" onClick={beginAdd} disabled={!data}>Add port forwarding</button></div>
    <PageError error={error} retry={() => void load()} />
    {adding && <form className="yard-port-forward-form" onSubmit={event => void saveDraft(event)}>
      <label>Name<input value={draft.name} placeholder="Optional" onChange={event => setDraft({ ...draft, name: event.currentTarget.value })} /></label>
      <label>Service host<select value={draft.sourceHostId} onChange={event => setDraft({ ...draft, sourceHostId: event.currentTarget.value })}>{data?.hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>)}</select></label>
      <label>Receive on<select value={draft.targetHostId} onChange={event => setDraft({ ...draft, targetHostId: event.currentTarget.value })}>{data?.hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>)}</select></label>
      <label>Service address<input required value={draft.serviceHost} onChange={event => setDraft({ ...draft, serviceHost: event.currentTarget.value })} /></label>
      <label>Service port<input required type="number" min="1" max="65535" value={draft.servicePort} onChange={event => setDraft({ ...draft, servicePort: event.currentTarget.value })} /></label>
      <label>Local port<input required type="number" min="1" max="65535" value={draft.localPort} onChange={event => setDraft({ ...draft, localPort: event.currentTarget.value })} /></label>
      <div className="yard-page-inline"><button type="submit" disabled={!!busy}>Save forwarding</button><button type="button" onClick={() => setAdding(false)}>Cancel</button></div>
    </form>}
    {!data && !error ? <p role="status">Loading port forwarding…</p> : null}
    {data?.rules.length === 0 ? <p>No forwarding rules configured.</p> : data?.rules.map(rule => {
      const running = rule.status === 'running' || rule.status === 'starting';
      return <SettingRow key={rule.id} label={rule.name} description={`${rule.serviceHost}:${rule.servicePort} → 127.0.0.1:${rule.localPort} · ${rule.status}`}
        control={<div className="yard-page-inline"><button type="button" disabled={!!busy} onClick={() => void mutate({ operation: running ? 'stop' : 'start', id: rule.id, targetHostId: rule.targetHostId })}>{running ? 'Stop' : 'Start'}</button>
          <button type="button" disabled={!!busy || running} onClick={() => void mutate({ operation: 'remove', id: rule.id, targetHostId: rule.targetHostId })}>Remove</button></div>} />;
    })}
  </PageSection>;
}
