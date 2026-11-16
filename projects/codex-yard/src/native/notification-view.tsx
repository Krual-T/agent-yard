/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import type * as ReactRuntime from 'react';
import type { Root } from 'react-dom/client';
import { BrowserNotifications } from './browser-notifications.ts';
import type { BrowserNotificationState } from './browser-notifications.ts';
import type { NotificationKind } from './notifications.ts';

let React: typeof ReactRuntime;
const labels: Record<NotificationKind, string> = { completed: '任务完成', failed: '执行失败', waiting: '等待审批或回答' };
const css = `
.yard-notifications-dialog { width:min(520px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); margin:auto; padding:0; border:1px solid var(--color-token-border,#ddd); border-radius:16px; background:var(--color-token-bg-primary,#fff); color:var(--color-token-text-primary,#202123); font:14px/1.6 var(--font-sans,system-ui); box-shadow:0 16px 64px #0003; }
.yard-notifications-dialog::backdrop { background:#0005; }
.yard-notifications { padding:24px; }
.yard-notifications header,.yard-notifications-actions { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.yard-notifications h1 { margin:0; font-size:22px; font-weight:600; letter-spacing:-.4px; }
.yard-notifications p { margin:12px 0; }
.yard-notifications .muted { color:var(--color-token-text-secondary,#666); }
.yard-notifications-status { padding:16px 0; margin-top:12px; border-bottom:1px solid var(--color-token-border,#ddd); }
.yard-notifications fieldset { margin:16px 0; padding:0; border:0; }
.yard-notifications legend { font-weight:600; margin-bottom:8px; }
.yard-notifications label { display:flex; align-items:center; gap:10px; padding:8px 0; cursor:pointer; }
.yard-notifications input { appearance:auto; position:static; opacity:1; margin:0; width:18px; height:18px; flex:0 0 18px; accent-color:#193b65; }
.yard-notifications button { padding:8px 12px; border:1px solid var(--color-token-border,#ddd); border-radius:7px; color:inherit; background:var(--color-token-bg-primary,#fff); font:inherit; cursor:pointer; }
.yard-notifications button:hover:not(:disabled) { background:var(--color-token-bg-secondary,#f4f4f4); }
.yard-notifications button:disabled { opacity:.45; cursor:default; }
.yard-notifications :is(button,input):focus-visible { outline:2px solid #4c82b3; outline-offset:2px; }
.yard-notifications .primary { background:#193b65; color:#fff; border-color:#193b65; }
.yard-notifications .primary:hover:not(:disabled) { background:#28517f; }
.yard-notifications .plain { border-color:transparent; }
.yard-notifications-error { color:var(--color-text-danger,#b42318); overflow-wrap:anywhere; }
@media(max-width:600px) { .yard-notifications { padding:18px; } }
`;

function Surface({ client, close }: { client: BrowserNotifications; close(): void }) {
  const [state, setState] = React.useState<BrowserNotificationState>();
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), [notice, setNotice] = React.useState('');
  const mounted = React.useRef(false), pending = React.useRef(false), revision = React.useRef(0);
  React.useEffect(() => {
    mounted.current = true;
    const load = () => {
      if (pending.current) return;
      const version = revision.current;
      void client.load().then(next => { if (mounted.current && !pending.current && version === revision.current) setState(next); })
        .catch(error => { if (mounted.current && !pending.current && version === revision.current) setError(error.message); });
    };
    load(); window.addEventListener('focus', load);
    return () => { mounted.current = false; window.removeEventListener('focus', load); };
  }, [client]);
  const act = async (operation: () => Promise<unknown>, success = '') => {
    if (pending.current) return;
    pending.current = true; revision.current++; setBusy(true); setError(''); setNotice('');
    try {
      await operation();
      const next = await client.load();
      if (mounted.current) { setState(next); setNotice(success); }
    } catch (error) {
      if (mounted.current) {
        setError((error as Error).message);
        try { const next = await client.load(); if (mounted.current) setState(next); } catch { /* Keep the operation error. */ }
      }
    } finally { pending.current = false; if (mounted.current) setBusy(false); }
  };
  return <section className="yard-notifications" data-codex-character-input-boundary>
    <style>{css}</style>
    <header><h1>浏览器通知</h1><button className="plain" onClick={close} aria-label="关闭浏览器通知设置">关闭</button></header>
    <div className="yard-notifications-status">
      <strong>{!state ? '正在读取通知设置…' : state.enabled ? '本设备通知已开启' : '本设备通知未开启'}</strong>
      <p className="muted">任务有结果或需要你处理时提醒。关闭 Yard 网页后，也可以接收通知。</p>
      {state?.reason ? <p role="status">{state.reason}</p> : null}
      {state?.permission === 'denied' && state.supported ? <p>请在浏览器的网站设置中允许 Yard 发送通知，再点击开启。</p> : null}
    </div>
    <fieldset disabled={!state?.enabled || busy}><legend>提醒我</legend>
      {(Object.keys(labels) as NotificationKind[]).map(kind => <label key={kind}>
        <input type="checkbox" checked={state?.preferences[kind] ?? true} onChange={event => {
          if (state) {
            const preferences = { ...state.preferences, [kind]: event.currentTarget.checked };
            setState({ ...state, preferences }); void act(() => client.update(preferences));
          }
        }} />{labels[kind]}</label>)}
    </fieldset>
    <div className="yard-notifications-actions">
      {state?.enabled ? <><button onClick={() => { void act(() => client.disable(), '本设备通知已关闭。'); }} disabled={busy}>关闭本设备通知</button>
        <button className="primary" onClick={() => { void act(() => client.test(), '测试通知已交给浏览器推送服务，请查看系统通知。'); }} disabled={busy}>测试通知</button></>
        : <button className="primary" onClick={() => { if (state) void act(() => client.enable(state.preferences), '本设备通知已开启，可以发送一条测试通知。'); }} disabled={!state?.supported || busy}>{busy ? '正在开启…' : '开启本设备通知'}</button>}
    </div>
    {error ? <p className="yard-notifications-error" role="alert">{error}</p> : null}
    {notice ? <p role="status">{notice}</p> : null}
    {state?.lastError && !error ? <p className="yard-notifications-error" role="status">最近发送：{state.lastError}</p> : null}
    <p className="muted">每台设备、每个浏览器分别开启。通知到达时间取决于网络和系统后台设置；电脑完全退出浏览器后可能暂停接收。</p>
  </section>;
}

export function installBrowserNotifications(react: typeof ReactRuntime, dom: { createRoot(container: Element): Root }) {
  React = react;
  const client = new BrowserNotifications();
  // Refresh the worker after a Yard upgrade without asking for permission or
  // subscribing a device that the user has not enabled.
  if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistration('/').then(registration => registration?.update()).catch(() => {});
  let dialog: HTMLDialogElement | undefined;
  Object.assign(window, { workbenchOpenNotifications: () => {
    if (dialog?.isConnected) return;
    const previousFocus = document.activeElement;
    const current = document.createElement('dialog'); dialog = current;
    current.className = 'yard-notifications-dialog'; current.setAttribute('aria-label', '浏览器通知');
    current.setAttribute('data-codex-character-input-boundary', ''); document.body.append(current);
    const root = dom.createRoot(current);
    current.addEventListener('close', () => {
      root.unmount(); current.remove(); if (dialog === current) dialog = undefined;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    }, { once: true });
    root.render(react.createElement(Surface, { client, close: () => current.close() })); current.showModal();
  } });
}
