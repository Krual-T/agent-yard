import { copy } from './settings-i18n.ts';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { BrowserNotifications, type BrowserNotificationState } from '../../platform/browser-notifications.ts';
import type { NotificationKind } from '@agent-yard/protocol';
import { requestHostFetch } from '../../platform/host-transport-browser.ts';

type Row = ComponentType<{ label: ReactNode; description?: ReactNode; control: ReactNode }>;
type Toggle = ComponentType<{ checked: boolean; disabled: boolean; onChange(checked: boolean): void; ariaLabel: string }>;
type Button = ComponentType<{ color: 'outline'; size: 'toolbar'; type: 'button'; disabled: boolean; onClick(): void; children: ReactNode }>;
const labels: Record<NotificationKind, string> = { completed: '任务完成', failed: '执行失败', waiting: '等待审批或回答' };

export function NotificationSettings({ Row, Toggle, Button }: { Row: Row; Toggle: Toggle; Button: Button }) {
  const client = useRef(new BrowserNotifications(body => requestHostFetch('notifications', body as Record<string, unknown>))).current;
  const [state, setState] = useState<BrowserNotificationState>();
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    const load = () => void client.load().then(next => { if (active) setState(next); }).catch(error => { if (active) setError(error.message); });
    load(); window.addEventListener('focus', load);
    if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistration('/').then(registration => registration?.update()).catch(() => {});
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [client]);
  async function act(operation: () => Promise<unknown>, success = '') {
    if (busy) return; setBusy(true); setError(''); setNotice('');
    try { await operation(); setState(await client.load()); setNotice(success); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="yard-notifications" aria-label={copy("浏览器通知")}>
    <Row label={!state ? copy("正在读取通知设置…") : state.enabled ? copy("本设备通知已开启") : copy("本设备通知未开启")}
      description={copy("任务有结果或需要你处理时提醒。关闭 Yard 网页后，也可以接收通知。")}
      control={<Button color="outline" size="toolbar" type="button" disabled={!state?.supported || busy} onClick={() => {
        if (state) void act(() => state.enabled ? client.disable() : client.enable(state.preferences), state.enabled ? copy("本设备通知已关闭。") : copy("本设备通知已开启，可以发送一条测试通知。"));
      }}>{state?.enabled ? copy("关闭本设备通知") : busy ? copy("正在开启…") : copy("开启本设备通知")}</Button>} />
    {state?.reason ? <p role="status">{copy(state.reason)}</p> : null}
    {state?.permission === 'denied' && state.supported ? <p>{copy("请在浏览器的网站设置中允许 Yard 发送通知，再点击开启。")}</p> : null}
    {(Object.keys(labels) as NotificationKind[]).map(kind => <Row key={kind} label={copy(labels[kind])}
      control={<Toggle checked={state?.preferences[kind] ?? true} disabled={!state?.enabled || busy} ariaLabel={copy(labels[kind])} onChange={checked => {
        if (state) { const preferences = { ...state.preferences, [kind]: checked }; void act(() => client.update(preferences)); }
      }} />} />)}
    <Row label={copy("测试通知")} description={copy("发送一条通知，检查本设备能否收到。")}
      control={<Button color="outline" size="toolbar" type="button" disabled={!state?.enabled || busy} onClick={() => { void act(() => client.test(), copy("测试通知已交给浏览器推送服务，请查看系统通知。")); }}>{copy("测试通知")}</Button>} />
    {error ? <p role="alert">{copy(error)}</p> : null}{notice ? <p role="status">{notice}</p> : null}
    {state?.lastError && !error ? <p role="status">{copy("最近发送：")}{state.lastError}</p> : null}
  </section>;
}
