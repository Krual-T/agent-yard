import { useCallback, useEffect, useState } from 'react';
import type { PortForwardSnapshot } from '../../platform/port-forwarding-types.ts';
import { requestHostFetch } from '../../platform/host-transport-browser.ts';
import { failureText, PageError, PageSection, SettingRow } from '../../app/page-controls.tsx';

export function PortForwardingSettings() {
  const [data, setData] = useState<PortForwardSnapshot>();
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
  return <PageSection title="Port forwarding"><p>Connect a remote service to this device through an SSH host.</p>
    <PageError error={error} retry={() => void load()} />
    {!data && !error ? <p role="status">Loading port forwarding…</p> : null}
    {data?.rules.length === 0 ? <p>No forwarding rules configured.</p> : data?.rules.map(rule => {
      const running = rule.status === 'running' || rule.status === 'starting';
      return <SettingRow key={rule.id} label={rule.name} description={`${rule.serviceHost}:${rule.servicePort} → 127.0.0.1:${rule.localPort} · ${rule.status}`}
        control={<div className="yard-page-inline"><button type="button" disabled={!!busy} onClick={() => void mutate({ operation: running ? 'stop' : 'start', id: rule.id, targetHostId: rule.targetHostId })}>{running ? 'Stop' : 'Start'}</button>
          <button type="button" disabled={!!busy || running} onClick={() => void mutate({ operation: 'remove', id: rule.id, targetHostId: rule.targetHostId })}>Remove</button></div>} />;
    })}
  </PageSection>;
}
