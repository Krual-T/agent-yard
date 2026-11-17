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
.yard-forward-dialog { --forward-bg:var(--color-token-bg-primary,#fff); --forward-surface:var(--color-token-bg-secondary,#f6f7f9); --forward-border:var(--color-token-border-default,#e2e6eb); --forward-muted:var(--color-token-text-secondary,#626b77); --forward-accent:light-dark(#245b8f,#8ebfe8); width:min(800px,calc(100vw - 40px)); max-width:none; max-height:calc(100dvh - 40px); margin:auto; padding:0; border:1px solid var(--forward-border); border-radius:20px; background:var(--forward-bg); color:var(--color-token-text-primary,#20242a); box-shadow:0 24px 96px #0003; font:14px/1.5 var(--font-sans,system-ui); }
.yard-forward-dialog::backdrop { background:#161c2866; }
.yard-forward { padding:28px; }
.yard-forward header,.yard-forward-toolbar,.yard-forward-actions,.yard-forward-device { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.yard-forward header { align-items:flex-start; gap:20px; }
.yard-forward-heading { display:flex; align-items:center; gap:12px; }
.yard-forward-mark { display:grid; place-items:center; width:40px; height:40px; border:1px solid color-mix(in srgb,var(--forward-accent) 18%,transparent); border-radius:12px; color:var(--forward-accent); background:color-mix(in srgb,var(--forward-accent) 7%,var(--forward-bg)); flex-shrink:0; }
.yard-forward .yard-forward-mark svg { width:22px; height:22px; }
.yard-forward h1 { margin:0; font-size:21px; font-weight:600; letter-spacing:-.5px; }
.yard-forward h2 { margin:0; font-size:15px; font-weight:600; }
.yard-forward p { margin:6px 0; }
.yard-forward .muted,.yard-forward small { color:var(--forward-muted); }
.yard-forward button,.yard-forward input,.yard-forward select { font:inherit; color:inherit; }
.yard-forward button { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:36px; padding:7px 12px; border:1px solid var(--forward-border); border-radius:8px; background:var(--forward-bg); cursor:pointer; white-space:nowrap; line-height:20px; }
.yard-forward button:hover:not(:disabled) { background:var(--forward-surface); }
.yard-forward button:disabled { opacity:.4; cursor:default; }
.yard-forward :is(button,input,select):focus-visible { outline:2px solid var(--forward-accent); outline-offset:3px; }
.yard-forward button.primary { background:var(--color-token-text-primary,#20242a); border-color:transparent; color:var(--forward-bg); font-weight:500; }
.yard-forward button.primary:hover:not(:disabled) { opacity:.85; }
.yard-forward button.plain { border-color:transparent; background:transparent; }
.yard-forward button.plain:hover:not(:disabled) { background:var(--forward-surface); }
.yard-forward button.danger { color:var(--color-text-danger,light-dark(#b42318,#ff9c94)); }
.yard-forward button.icon { width:32px; min-height:32px; padding:6px; flex-shrink:0; }
.yard-forward svg { width:16px; height:16px; flex-shrink:0; }
.yard-forward-device { margin:24px 0; padding:14px 16px; border-radius:12px; background:var(--forward-surface); flex-wrap:wrap; }
.yard-forward-device label { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
.yard-forward-device label > svg { color:var(--forward-muted); width:20px; height:20px; }
.yard-forward-device label > span { white-space:nowrap; font-size:13px; }
.yard-forward-device select { flex:1; max-width:280px; }
.yard-forward-device button { font-size:12px; color:var(--forward-muted); }
.yard-forward input,.yard-forward select { background:var(--forward-bg); border:1px solid var(--forward-border); border-radius:8px; padding:7px 10px; min-width:0; max-width:100%; min-height:36px; }
.yard-forward select { appearance:auto; }
.yard-forward-toolbar { margin-bottom:12px; }
.yard-forward-count { display:inline-block; margin-left:8px; padding:1px 7px; border-radius:6px; background:var(--forward-surface); color:var(--forward-muted); font-size:12px; font-weight:500; vertical-align:1px; }
.yard-forward-filter { display:flex; align-items:center; flex-wrap:wrap; gap:8px 16px; margin-bottom:16px; font-size:12px; color:var(--forward-muted); }
.yard-forward-filter label { display:flex; align-items:center; gap:8px; min-width:0; }
.yard-forward-filter select { min-height:32px; padding:4px 8px; max-width:280px; font-size:12px; color:var(--color-token-text-primary,#20242a); }
.yard-forward-form { margin:16px 0; padding:20px; border:1px solid var(--forward-border); border-radius:12px; background:var(--forward-surface); }
.yard-forward-fields { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin:16px 0; }
.yard-forward-fields label { display:flex; flex-direction:column; gap:6px; font-size:13px; }
.yard-forward-fields .wide { grid-column:1/-1; }
.yard-forward-endpoint { display:flex; flex-direction:column; gap:16px; min-width:0; }
.yard-forward-source-address { display:grid; grid-template-columns:minmax(0,1fr) 90px; gap:10px; }
.yard-forward-list { display:grid; gap:12px; }
.yard-forward-row { padding:18px 20px 0; border:1px solid var(--forward-border); border-radius:12px; }
.yard-forward-row-title { display:flex; align-items:center; justify-content:space-between; gap:16px; }
.yard-forward-row-title h2 { overflow-wrap:anywhere; font-size:16px; }
.yard-forward-route { display:grid; grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr); align-items:center; gap:16px; margin:18px 0; }
.yard-forward-route > div { min-width:0; overflow-wrap:anywhere; }
.yard-forward-route small,.yard-forward-route strong { display:block; }
.yard-forward-route small { margin-bottom:3px; font-size:11px; }
.yard-forward-route strong { margin-bottom:2px; font-size:14px; font-weight:500; }
.yard-forward-route > svg { width:40px; height:18px; color:var(--forward-muted); opacity:.55; }
.yard-forward code { overflow-wrap:anywhere; font:12px/1.6 var(--font-mono,ui-monospace,monospace); color:var(--forward-muted); }
.yard-forward-local { display:inline-block; margin-left:6px; padding:1px 5px; border-radius:4px; background:var(--forward-surface); color:var(--forward-accent); font-size:10px; vertical-align:1px; }
.yard-forward-status { display:inline-flex; align-items:center; gap:6px; padding:3px 8px; border-radius:6px; color:var(--forward-muted); background:var(--forward-surface); font-size:11px; white-space:nowrap; }
.yard-forward-status::before { content:''; width:5px; height:5px; border-radius:50%; background:currentColor; }
.yard-forward-status[data-state="running"] { color:light-dark(#24704b,#80d2a5); background:color-mix(in srgb,currentColor 9%,transparent); }
.yard-forward-status[data-state="starting"] { color:var(--forward-accent); background:color-mix(in srgb,currentColor 9%,transparent); }
.yard-forward-status[data-state="error"],.yard-forward-error { color:var(--color-text-danger,light-dark(#b42318,#ff9c94)); }
.yard-forward-error { overflow-wrap:anywhere; }
.yard-forward-empty { padding:32px 16px; border:1px dashed var(--forward-border); border-radius:12px; text-align:center; }
.yard-forward-empty > svg { width:28px; height:28px; margin:0 auto 8px; color:var(--forward-muted); }
.yard-forward-empty p:first-of-type { font-weight:500; }
.yard-forward-empty button { margin-top:8px; }
.yard-forward-actions { justify-content:flex-end; flex-wrap:wrap; gap:6px; }
.yard-forward-row > .yard-forward-actions { margin:0 -20px; padding:10px 12px; border-top:1px solid var(--forward-border); }
.yard-forward-row > .yard-forward-actions button { min-height:32px; padding:5px 8px; font-size:12px; }
.yard-forward-row > .yard-forward-actions .yard-forward-toggle { margin-right:auto; min-width:70px; }
.yard-forward-toggle[data-running="true"] { background:var(--forward-surface); }
@media(max-width:600px) { .yard-forward-dialog { width:calc(100vw - 16px); max-height:calc(100dvh - 16px); border-radius:16px; } .yard-forward { padding:20px 16px; } .yard-forward h1 { font-size:19px; } .yard-forward-heading { gap:10px; } .yard-forward-mark { display:none; } .yard-forward-device { margin:20px 0; padding:12px; gap:8px; } .yard-forward-device select { max-width:none; } .yard-forward-device button { width:36px; padding:8px; flex-shrink:0; } .yard-forward-device button span { display:none; } .yard-forward-fields { grid-template-columns:1fr; } .yard-forward-form { padding:14px; } .yard-forward-filter { gap:6px; } .yard-forward-filter label { width:100%; } .yard-forward-filter select { flex:1; max-width:none; } .yard-forward-route { grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr); gap:10px; } .yard-forward-route > svg { width:24px; } .yard-forward-route strong { font-size:13px; } .yard-forward-row { padding:16px 14px 0; } .yard-forward-row > .yard-forward-actions { margin:0 -14px; padding:8px; gap:2px; } .yard-forward-row > .yard-forward-actions button { padding:5px 6px; } .yard-forward-row > .yard-forward-actions .yard-forward-toggle { min-width:60px; } .yard-forward-local { margin-left:0; } }
`;

function Icon({ name }: { name: 'transfer' | 'device' | 'close' | 'plus' | 'arrow' | 'play' | 'stop' | 'external' | 'settings' }) {
  const paths = {
    transfer: <><rect x="3" y="3" width="6" height="6" rx="1.5" /><rect x="15" y="15" width="6" height="6" rx="1.5" /><path d="M9 6h6a3 3 0 0 1 3 3v6M15 12l3 3 3-3M15 18H9a3 3 0 0 1-3-3v-3" /></>,
    device: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M2 12h19m-5-5 5 5-5 5" />,
    play: <path d="m8 5 11 7-11 7Z" />,
    stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
    external: <><path d="M14 3h7v7m0-7L11 13" /><path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" /></>,
    settings: <><path d="m9 3-1 3-3 1v3l-2 2 2 2v3l3 1 1 3h6l1-3 3-1v-3l2-2-2-2V7l-3-1-1-3Z" /><circle cx="12" cy="12" r="3" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function initialDevice() { try { return localStorage.getItem(deviceKey) ?? ''; } catch { return ''; } }
function Surface({ request, close }: { request: Request; close(): void }) {
  const [data, setData] = React.useState<PortForwardSnapshot>();
  const [device, setDevice] = React.useState(initialDevice);
  const [filter, setFilter] = React.useState('current');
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
  const target = filter === 'current' ? currentDevice : filter === 'all' ? '' : filter;
  const rules = data?.rules ?? [];
  const visibleRules = target ? rules.filter(rule => rule.targetHostId === target) : rules;
  const targetIds = [...new Set([...hosts.map(host => host.hostId), ...rules.map(rule => rule.targetHostId)])];
  const create = () => {
    setError(''); setNotice('');
    setForm({ id: crypto.randomUUID(), name: '', sourceHostId: hosts.find(host => host.hostId !== 'local')?.hostId ?? 'local',
      targetHostId: hosts.some(host => host.hostId === target) ? target : currentDevice, serviceHost: '127.0.0.1', servicePort: 3000, localPort: 13000 });
  };
  const manageDevices = () => {
    window.postMessage({ type: 'navigate-to-route', path: '/settings/connections/ssh' }, location.origin);
    close();
  };
  const options = hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.displayName}</option>);
  return <section className="yard-forward" data-codex-character-input-boundary>
    <style>{css}</style>
    <header><div className="yard-forward-heading"><span className="yard-forward-mark"><Icon name="transfer" /></span><h1>端口转发管理</h1></div>
      <button className="plain icon" onClick={close} aria-label="关闭端口转发管理" title="关闭"><Icon name="close" /></button></header>
    <div className="yard-forward-device">
      <label><Icon name="device" /><span>本设备</span><select aria-label="本设备" value={currentDevice} disabled={!data || !!busy} onChange={event => {
        const value = event.target.value; setDevice(value);
        try { localStorage.setItem(deviceKey, value); } catch { setError('浏览器无法保存本设备关联，下次打开需要重新选择'); }
        if (form && !form.targetHostId) setForm({ ...form, targetHostId: value });
      }}><option value="">请选择这台电脑或平板</option>{options}</select></label>
      <button className="plain" onClick={manageDevices} aria-label="管理 SSH 设备" title="管理 SSH 设备"><Icon name="settings" /><span>管理 SSH 设备</span></button>
    </div>
    <div className="yard-forward-toolbar"><h2>转发规则{data ? <span className="yard-forward-count">{visibleRules.length}</span> : null}</h2>
      <button className="primary" onClick={create} disabled={!data || !!busy || !!form}><Icon name="plus" />新增转发</button></div>
    <div className="yard-forward-filter">
      <label>接收设备<select aria-label="按接收设备筛选" value={filter === 'current' && !currentDevice ? 'all' : filter} disabled={!data} onChange={event => setFilter(event.target.value)}>
        {currentDevice ? <option value="current">本设备 · {hostName(currentDevice)}</option> : null}
        <option value="all">全部设备{data ? ` (${rules.length})` : ''}</option>
        {targetIds.map(id => <option key={id} value={id}>{hostName(id)}</option>)}
      </select></label>
    </div>
    {error ? <p className="yard-forward-error" role="alert">{error}</p> : null}
    {notice ? <p role="status">{notice}</p> : null}
    {form ? <form className="yard-forward-form" onSubmit={event => {
      event.preventDefault();
      void mutate({ operation: 'save', rule: form }).then(ok => { if (ok && active.current) setForm(undefined); });
    }}>
      <h2>{data?.rules.some(rule => rule.id === form.id) ? '编辑转发' : '新增转发'}</h2>
      <fieldset className="yard-forward-fields" disabled={!!busy} style={{ padding: 0, border: 0 }}>
        <label className="wide">名称（可选）<input aria-label="转发名称" maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="例如：开发服务" /></label>
        <div className="yard-forward-endpoint"><label>来源设备<select aria-label="来源设备" required value={form.sourceHostId} onChange={event => setForm({ ...form, sourceHostId: event.target.value })}>{options}</select></label>
          <div className="yard-forward-source-address"><label>服务地址<input aria-label="服务地址" required value={form.serviceHost} onChange={event => setForm({ ...form, serviceHost: event.target.value })} /></label>
            <label>服务端口<input aria-label="服务端口" type="number" inputMode="numeric" required min={1} max={65535} value={form.servicePort || ''} onChange={event => setForm({ ...form, servicePort: Number(event.target.value) })} /></label></div></div>
        <div className="yard-forward-endpoint"><label>接收设备<select aria-label="接收设备" required value={form.targetHostId} onChange={event => setForm({ ...form, targetHostId: event.target.value })}><option value="">请选择接收设备</option>{options}</select></label>
          <label>本地端口<input aria-label="本地端口" type="number" inputMode="numeric" required min={1} max={65535} value={form.localPort || ''} onChange={event => setForm({ ...form, localPort: Number(event.target.value) })} /></label></div>
      </fieldset>
      <div className="yard-forward-actions"><button type="button" disabled={!!busy} onClick={() => setForm(undefined)}>取消</button>
        <button className="primary" disabled={!!busy || !form.targetHostId} type="submit">{busy ? '保存中…' : '保存规则'}</button></div>
    </form> : null}
    {!data ? <p role="status">正在读取设备和转发规则…</p> : visibleRules.length === 0 && !form ? <div className="yard-forward-empty"><Icon name="transfer" /><p>{rules.length === 0 ? '还没有转发规则' : '这台设备还没有转发规则'}</p>{rules.length > 0 ? <button onClick={() => setFilter('all')}>查看全部规则</button> : null}</div> : null}
    <div className="yard-forward-list">{visibleRules.map(rule => {
      const running = rule.status === 'running' || rule.status === 'starting';
      const url = `http://127.0.0.1:${rule.localPort}`;
      return <article className="yard-forward-row" key={rule.id} data-forward-id={rule.id}>
        <div className="yard-forward-row-title"><h2>{rule.name}</h2><span className="yard-forward-status" data-state={rule.status}>{statusNames[rule.status]}</span></div>
        <div className="yard-forward-route"><div><small>来源设备</small><strong>{hostName(rule.sourceHostId)}</strong><code>{rule.serviceHost}:{rule.servicePort}</code></div>
          <Icon name="arrow" /><div><small>接收设备{rule.targetHostId === currentDevice ? <span className="yard-forward-local">本设备</span> : null}</small><strong>{hostName(rule.targetHostId)}</strong><code>127.0.0.1:{rule.localPort}</code></div></div>
        {rule.error ? <p className="yard-forward-error">{rule.error}</p> : null}
        <div className="yard-forward-actions">
          <button className={`yard-forward-toggle${running ? '' : ' primary'}`} data-running={running} onClick={() => { void mutate({ operation: running ? 'stop' : 'start', id: rule.id }); }} disabled={!!busy}><Icon name={running ? 'stop' : 'play'} />{running ? '停止' : '启动'}</button>
          <button className="plain" disabled={!!busy || running} title={running ? '停止转发后可编辑' : '编辑规则'} onClick={() => { setError(''); setForm({ id: rule.id, name: rule.name, sourceHostId: rule.sourceHostId,
            targetHostId: rule.targetHostId, serviceHost: rule.serviceHost, servicePort: rule.servicePort, localPort: rule.localPort }); }}>编辑</button>
          <button className="plain" disabled={!!busy} onClick={async () => { try { await navigator.clipboard.writeText(url); setNotice(`已复制地址，请在 ${hostName(rule.targetHostId)} 上使用`); }
            catch { setError('复制失败，请手动复制：' + url); } }}>复制地址</button>
          <button className="plain" disabled={rule.status !== 'running' || rule.targetHostId !== currentDevice} title={rule.targetHostId !== currentDevice ? `请在 ${hostName(rule.targetHostId)} 打开这个地址` : '用于 HTTP 网页服务'}
            onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}>打开网页<Icon name="external" /></button>
          <button className="plain danger" disabled={!!busy || running} title={running ? '停止转发后可删除' : '删除规则'} onClick={() => { void mutate({ operation: 'remove', id: rule.id }); }}>删除</button>
        </div>
      </article>;
    })}</div>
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
