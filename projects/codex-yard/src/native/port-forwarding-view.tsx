/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import type * as ReactRuntime from 'react';
import type { Root } from 'react-dom/client';
import type { PortForwardRule, PortForwardSnapshot } from './port-forwarding.ts';

type Request = (params: unknown) => Promise<PortForwardSnapshot>;
export interface PortForwardingWindow extends Window {
  workbenchPortForwarding: Request;
  workbenchOpenPortForwarding?: () => void;
}
const deviceKey = 'yard-port-forwarding-device-v1';
const statusNames = { stopped: '已停止', starting: '连接中', running: '转发中', error: '连接失败' };
let React: typeof ReactRuntime;
const css = `
.yard-forward-dialog { width:min(900px,calc(100vw - 32px)); max-width:none; max-height:calc(100dvh - 32px); margin:auto; padding:0; border:1px solid var(--color-token-border,#ddd); border-radius:16px; background:var(--color-token-bg-primary,#fff); color:var(--color-token-text-primary,#202123); box-shadow:0 16px 64px #0003; font:14px/1.5 var(--font-sans,system-ui); }
.yard-forward-dialog::backdrop { background:#0005; }
.yard-forward { padding:28px; }
.yard-forward header,.yard-forward-toolbar,.yard-forward-actions,.yard-forward-device { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.yard-forward h1 { margin:0; font-size:22px; font-weight:600; letter-spacing:-.4px; }
.yard-forward h2 { margin:0; font-size:16px; font-weight:600; }
.yard-forward p { margin:6px 0; }
.yard-forward .muted,.yard-forward small { color:var(--color-token-text-secondary,#666); }
.yard-forward button,.yard-forward input,.yard-forward select { font:inherit; color:inherit; }
.yard-forward button { padding:7px 12px; border:1px solid var(--color-token-border,#ddd); border-radius:7px; background:var(--color-token-bg-primary,#fff); cursor:pointer; white-space:nowrap; }
.yard-forward button:hover:not(:disabled) { background:var(--color-token-bg-secondary,#f4f4f4); }
.yard-forward button:disabled { opacity:.45; cursor:default; }
.yard-forward :is(button,input,select):focus-visible { outline:2px solid #4c82b3; outline-offset:2px; }
.yard-forward .primary { background:#193b65; border-color:#193b65; color:white; }
.yard-forward .primary:hover:not(:disabled) { background:#28517f; }
.yard-forward .plain { border-color:transparent; background:transparent; }
.yard-forward .danger { color:var(--color-text-danger,#b42318); }
.yard-forward-device { margin:24px 0; padding:16px 0; border-block:1px solid var(--color-token-border,#ddd); justify-content:flex-start; }
.yard-forward-device label { display:flex; align-items:center; gap:12px; }
.yard-forward-device small { flex-basis:100%; }
.yard-forward input,.yard-forward select { background:var(--color-token-bg-primary,#fff); border:1px solid var(--color-token-border,#ddd); border-radius:7px; padding:9px 10px; min-width:0; max-width:100%; }
.yard-forward select { min-height:42px; }
.yard-forward-form { margin:20px 0; padding:20px; background:var(--color-token-bg-secondary,#f7f7f7); border-radius:10px; }
.yard-forward-fields { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin:16px 0; }
.yard-forward-fields label { display:flex; flex-direction:column; gap:6px; }
.yard-forward-fields .wide { grid-column:1/-1; }
.yard-forward-row { padding:20px 0; border-bottom:1px solid var(--color-token-border,#ddd); }
.yard-forward-row-title { display:flex; align-items:baseline; justify-content:space-between; gap:16px; }
.yard-forward-route { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); align-items:center; gap:16px; margin:14px 0; }
.yard-forward-route div { min-width:0; overflow-wrap:anywhere; }
.yard-forward-route small,.yard-forward-route strong { display:block; }
.yard-forward-route strong { font-weight:500; }
.yard-forward code { overflow-wrap:anywhere; font-size:12px; }
.yard-forward-status { font-size:12px; white-space:nowrap; }
.yard-forward-status[data-state="running"] { color:var(--text-status-success,#247346); }
.yard-forward-status[data-state="error"],.yard-forward-error { color:var(--color-text-danger,#b42318); }
.yard-forward-error { overflow-wrap:anywhere; }
.yard-forward-empty { padding:40px 0; text-align:center; }
.yard-forward-actions { justify-content:flex-end; }
@media(max-width:600px) { .yard-forward-dialog { width:calc(100vw - 16px); max-height:calc(100dvh - 16px); border-radius:12px; } .yard-forward { padding:18px; } .yard-forward-fields { grid-template-columns:1fr; } .yard-forward-form { padding:14px; } .yard-forward-route { gap:10px; } .yard-forward-actions { justify-content:flex-start; } }
`;

function initialDevice() { try { return localStorage.getItem(deviceKey) ?? ''; } catch { return ''; } }
function Surface({ request, close }: { request: Request; close(): void }) {
  const [data, setData] = React.useState<PortForwardSnapshot>();
  const [device, setDevice] = React.useState(initialDevice);
  const [form, setForm] = React.useState<PortForwardRule>();
  const [busy, setBusy] = React.useState('');
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const active = React.useRef(true);
  const pending = React.useRef(false);
  const revision = React.useRef(0);
  React.useEffect(() => {
    active.current = true;
    const load = async () => {
      if (pending.current) return;
      const version = revision.current;
      try { const next = await request({ operation: 'list' }); if (active.current && version === revision.current) setData(next); }
      catch (error) { if (active.current && version === revision.current) setError((error as Error).message); }
    };
    void load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 2000);
    return () => { active.current = false; clearInterval(timer); };
  }, [request]);
  const mutate = async (params: unknown) => {
    if (pending.current) return false;
    pending.current = true; revision.current++; setBusy('working'); setError(''); setNotice('');
    try {
      const next = await request(params);
      if (active.current) setData(next);
      return true;
    } catch (error) {
      if (active.current) {
        setError((error as Error).message);
        try { const next = await request({ operation: 'list' }); if (active.current) setData(next); } catch { /* Retain the actionable operation error. */ }
      }
      return false;
    } finally { pending.current = false; if (active.current) setBusy(''); }
  };
  const hosts = data?.hosts ?? [];
  const hostName = (id: string) => hosts.find(host => host.hostId === id)?.displayName ?? '设备已移除';
  const currentDevice = hosts.some(host => host.hostId === device) ? device : '';
  const create = () => {
    setError(''); setNotice('');
    setForm({ id: crypto.randomUUID(), name: '', sourceHostId: hosts.find(host => host.hostId !== 'local')?.hostId ?? 'local',
      targetHostId: currentDevice, serviceHost: '127.0.0.1', servicePort: 3000, localPort: 13000 });
  };
  const manageDevices = () => {
    window.postMessage({ type: 'navigate-to-route', path: '/settings/connections/ssh' }, location.origin);
    close();
  };
  const options = hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>);
  return <section className="yard-forward" data-codex-character-input-boundary>
    <style>{css}</style>
    <header><div><h1>端口转发管理</h1><p className="muted">选择服务来源和接收设备，在接收设备的本地端口使用服务。</p></div>
      <button className="plain" onClick={close} aria-label="关闭端口转发管理">关闭</button></header>
    <div className="yard-forward-device">
      <label>本设备 <select aria-label="本设备" value={currentDevice} disabled={!data || !!busy} onChange={event => {
        const value = event.target.value; setDevice(value);
        try { localStorage.setItem(deviceKey, value); } catch { setError('浏览器无法保存本设备关联，下次打开需要重新选择'); }
        if (form && !form.targetHostId) setForm({ ...form, targetHostId: value });
      }}><option value="">请选择这台电脑或平板</option>{options}</select></label>
      <button className="plain" onClick={manageDevices}>管理 SSH 设备</button>
      <small>浏览器会记住本设备。私钥保留在 Yard；接收设备需允许 Yard 通过 SSH 登录。</small>
    </div>
    <div className="yard-forward-toolbar"><h2>转发规则{data ? ` · ${data.rules.length}` : ''}</h2>
      <button className="primary" onClick={create} disabled={!data || !!busy || !!form}>新增转发</button></div>
    {error ? <p className="yard-forward-error" role="alert">{error}</p> : null}
    {notice ? <p role="status">{notice}</p> : null}
    {form ? <form className="yard-forward-form" onSubmit={event => {
      event.preventDefault();
      void mutate({ operation: 'save', rule: form }).then(ok => { if (ok && active.current) setForm(undefined); });
    }}>
      <h2>{data?.rules.some(rule => rule.id === form.id) ? '编辑转发' : '新增转发'}</h2>
      <fieldset className="yard-forward-fields" disabled={!!busy} style={{ padding: 0, border: 0 }}>
        <label className="wide">名称（可选）<input aria-label="转发名称" maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="例如：开发服务" /></label>
        <label>来源设备<select aria-label="来源设备" required value={form.sourceHostId} onChange={event => setForm({ ...form, sourceHostId: event.target.value })}>{options}</select></label>
        <label>接收设备<select aria-label="接收设备" required value={form.targetHostId} onChange={event => setForm({ ...form, targetHostId: event.target.value })}><option value="">请选择接收设备</option>{options}</select></label>
        <label>服务地址<input aria-label="服务地址" required value={form.serviceHost} onChange={event => setForm({ ...form, serviceHost: event.target.value })} /><small>从来源设备访问的地址，通常为 127.0.0.1。</small></label>
        <label>服务端口<input aria-label="服务端口" type="number" inputMode="numeric" required min={1} max={65535} value={form.servicePort || ''} onChange={event => setForm({ ...form, servicePort: Number(event.target.value) })} /></label>
        <label>接收设备本地端口<input aria-label="本地端口" type="number" inputMode="numeric" required min={1} max={65535} value={form.localPort || ''} onChange={event => setForm({ ...form, localPort: Number(event.target.value) })} /></label>
      </fieldset>
      <div className="yard-forward-actions"><button type="button" disabled={!!busy} onClick={() => setForm(undefined)}>取消</button>
        <button className="primary" disabled={!!busy || !form.targetHostId} type="submit">{busy ? '保存中…' : '保存规则'}</button></div>
    </form> : null}
    {!data ? <p role="status">正在读取设备和转发规则…</p> : data.rules.length === 0 && !form ? <div className="yard-forward-empty"><p>还没有转发规则</p><p className="muted">新增一条规则，选择服务所在机器和接收设备。</p></div> : null}
    {data?.rules.map(rule => {
      const running = rule.status === 'running' || rule.status === 'starting';
      const url = `http://127.0.0.1:${rule.localPort}`;
      return <article className="yard-forward-row" key={rule.id} data-forward-id={rule.id}>
        <div className="yard-forward-row-title"><h2>{rule.name}</h2><span className="yard-forward-status" data-state={rule.status}>{statusNames[rule.status]}</span></div>
        <div className="yard-forward-route"><div><small>来源设备</small><strong>{hostName(rule.sourceHostId)}</strong><code>{rule.serviceHost}:{rule.servicePort}</code></div>
          <span aria-label="转发到">→</span><div><small>接收设备{rule.targetHostId === currentDevice ? ' · 本设备' : ''}</small><strong>{hostName(rule.targetHostId)}</strong><code>127.0.0.1:{rule.localPort}</code></div></div>
        {rule.error ? <p className="yard-forward-error">{rule.error}</p> : null}
        <div className="yard-forward-actions">
          <button onClick={() => { void mutate({ operation: running ? 'stop' : 'start', id: rule.id }); }} disabled={!!busy}>{running ? '停止' : '启动'}</button>
          <button disabled={!!busy || running} onClick={() => { setError(''); setForm({ id: rule.id, name: rule.name, sourceHostId: rule.sourceHostId,
            targetHostId: rule.targetHostId, serviceHost: rule.serviceHost, servicePort: rule.servicePort, localPort: rule.localPort }); }}>编辑</button>
          <button disabled={!!busy} onClick={async () => { try { await navigator.clipboard.writeText(url); setNotice('已复制本地地址，请在接收设备上使用'); }
            catch { setError('复制失败，请手动复制：' + url); } }}>复制地址</button>
          <button disabled={rule.status !== 'running' || rule.targetHostId !== currentDevice} title={rule.targetHostId !== currentDevice ? `请在 ${hostName(rule.targetHostId)} 打开这个地址` : '用于 HTTP 网页服务'}
            onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}>打开网页</button>
          <button className="plain danger" disabled={!!busy || running} onClick={() => { void mutate({ operation: 'remove', id: rule.id }); }}>删除</button>
        </div>
      </article>;
    })}
    {data?.rules.length ? <p className="muted" style={{ marginTop: 20 }}>关闭页面后转发继续运行；Yard 重启后保留规则，按需重新启动。</p> : null}
  </section>;
}

export function installPortForwarding(react: typeof ReactRuntime, dom: { createRoot(container: Element): Root }) {
  React = react;
  const host = window as unknown as PortForwardingWindow;
  let dialog: HTMLDialogElement | undefined;
  host.workbenchOpenPortForwarding = () => {
    if (dialog?.isConnected) return;
    const previousFocus = document.activeElement;
    dialog = document.createElement('dialog');
    dialog.className = 'yard-forward-dialog'; dialog.setAttribute('aria-label', '端口转发管理');
    dialog.setAttribute('data-codex-character-input-boundary', '');
    document.body.append(dialog);
    const current = dialog, root = dom.createRoot(current);
    current.addEventListener('close', () => {
      root.unmount(); current.remove(); if (dialog === current) dialog = undefined;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    }, { once: true });
    root.render(react.createElement(Surface, { request: host.workbenchPortForwarding, close: () => current.close() }));
    current.showModal();
  };
}
