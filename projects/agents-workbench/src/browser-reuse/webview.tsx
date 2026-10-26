/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as ReactRuntime from 'react';
import type { Root } from 'react-dom/client';
import type { BrowserChrome, ChromeWindow } from './browser-bridge.ts';
import type { BrowserTarget, ChromePanelState, ChromeRequest } from './protocol.ts';

interface ManagedWebview {
  webview: HTMLElement | null;
  disposed: boolean;
  getConversationId(): string;
  getBrowserTabId(): string;
  getMountGeneration(): number;
  dispose(): void;
}
interface Presentation { isVisible: boolean; shouldPaint?: boolean; shouldBootstrap?: boolean; mountGeneration?: number }
export interface BrowserPages {
  getWebview(conversationId: string, browserTabId: string, initialUrl: string, options?: unknown): ManagedWebview;
  syncElectronWebview(host: ManagedWebview, state: Presentation, ref: unknown, kind?: string): void;
  detachElectronWebview(host: ManagedWebview, ref: unknown, kind?: string, generation?: number): void;
}
export interface BrowserRenderer { NWt(): void; MWt: { pages: BrowserPages } }
let React: typeof ReactRuntime;

function ChromeSurface({ target, bridge, visible }: { target: BrowserTarget; bridge: BrowserChrome; visible: boolean }) {
  const [state, setState] = React.useState<ChromePanelState>();
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [refresh, setRefresh] = React.useState(false);
  const inFlight = React.useRef(0);
  const composing = React.useRef(false);
  const action = React.useCallback(async (operation: ChromeRequest['operation'], value: Partial<ChromeRequest> = {}) => {
    if (inFlight.current && ['state', 'capture'].includes(operation)) return false;
    inFlight.current++; setBusy(true);
    try { await bridge.request({ ...value, ...target, operation }); return true; }
    catch { return false; }
    finally { inFlight.current--; setBusy(inFlight.current > 0); }
  }, [bridge, target]);
  React.useEffect(() => bridge.subscribe(target, next => {
    setState(previous => next.error && !next.location ? { ...previous, ...next, location: previous?.location ?? '', pages: previous?.pages ?? [], pageId: previous?.pageId, frame: undefined } : next);
  }), [bridge, target]);
  React.useEffect(() => { if (visible && !bridge.getState(target)) void action('state'); }, [visible, action, bridge, target]);
  React.useEffect(() => {
    if (!visible || !refresh || !state?.pageId || state.error) return;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void action('capture'); }, 2500);
    return () => clearInterval(timer);
  }, [action, visible, refresh, state?.pageId, state?.error]);
  const frame = state?.frame;
  const sendText = async () => { if (text && await action('text', { pageId: state?.pageId, text })) setText(''); };
  // The original renderer's character-input routing excludes this boundary;
  // otherwise typing on a focusable image redirects to the chat composer.
  return <section aria-label="Chrome 网页画面" data-workbench-chrome data-codex-character-input-boundary style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--color-surface, #fff)', color: 'var(--color-text, #222)', font: '12px system-ui' }}>
    <div style={{ display: 'flex', gap: 8, padding: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span>{state?.location || 'Chrome'}</span>
      <select aria-label="已有 Chrome 标签" value={state?.pageId ?? ''} disabled={busy} style={{ minWidth: 80, maxWidth: '100%', flex: 1 }}
        onChange={event => { if (event.target.value) void action('select', { pageId: Number(event.target.value) }); }}>
        <option value="">选择已有标签</option>
        {state?.pages.map(page => <option key={page.id} value={page.id}>{page.id} · {page.url}</option>)}
      </select>
      <button disabled={busy} onClick={() => { void action('state'); }}>刷新</button>
      <label><input type="checkbox" checked={refresh} onChange={event => setRefresh(event.target.checked)} />自动刷新</label>
    </div>
    <div role="status" style={{ padding: '0 8px 6px' }}>{busy ? '正在读取 Chrome…' : state?.error || (frame ? '点击画面后可键入；中文可在下方输入。' : '选择 Chrome 已有标签，或在上方地址栏打开网页。')}</div>
    <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
      {frame ? <img src={frame.image} alt="Chrome 标签的最新画面" tabIndex={0} draggable={false}
        style={{ display: 'block', width: '100%', height: 'auto', cursor: busy ? 'wait' : 'default' }}
        onClick={event => {
          event.currentTarget.focus();
          const rect = event.currentTarget.getBoundingClientRect();
          void action('click', { pageId: frame.pageId, x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height });
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') return;
          event.preventDefault(); event.stopPropagation();
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) void action('text', { pageId: frame.pageId, text: event.key });
          else void action('key', { pageId: frame.pageId, key: [event.ctrlKey && 'Control', event.metaKey && 'Meta', event.altKey && 'Alt', event.shiftKey && 'Shift', event.key].filter(Boolean).join('+') });
        }} onPaste={event => { event.preventDefault(); void action('text', { pageId: frame.pageId, text: event.clipboardData.getData('text/plain') }); }} /> : null}
    </div>
    <form style={{ display: 'flex', padding: 8, gap: 8 }} onSubmit={event => { event.preventDefault(); if (!composing.current) void sendText(); }}>
      <input aria-label="向网页输入" placeholder="点击网页输入框后，在此输入中文" value={text} disabled={!state?.pageId}
        style={{ flex: 1, minWidth: 0, border: '1px solid #aaa', borderRadius: 4, padding: 6 }}
        onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
        onKeyDown={event => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current)) event.preventDefault(); }}
        onChange={event => setText(event.target.value)} />
      <button disabled={busy || !text || !state?.pageId}>输入</button>
    </form>
  </section>;
}

/** Keep the original pages manager, native host object, presentation transitions,
 * tabs and address bar. Only replace the inert Web <webview>'s pixel surface. */
export function installChromeWebviews(react: typeof ReactRuntime, dom: { createRoot(element: Element): Root }, application: BrowserRenderer) {
  React = react;
  application.NWt();
  const pages = application.MWt.pages;
  const bridge = (window as ChromeWindow).workbenchChrome;
  if (!bridge) throw new Error('Chrome Web 宿主未初始化');
  const mounted = new WeakMap<ManagedWebview, { render(visible: boolean): void; visible: boolean; generation: number }>();
  const getWebview = pages.getWebview.bind(pages);
  pages.getWebview = (...args) => {
    const host = getWebview(...args);
    if (!mounted.has(host) && host.webview) {
      const target = { conversationId: host.getConversationId(), browserTabId: host.getBrowserTabId() };
      host.webview.style.display = 'block';
      const root = dom.createRoot(host.webview);
      const view = { visible: false, generation: -1, render(visible: boolean) {
        queueMicrotask(() => { if (!host.disposed) root.render(<ChromeSurface target={target} bridge={bridge} visible={visible} />); });
      } };
      mounted.set(host, view); view.render(false);
      const dispose = host.dispose.bind(host);
      host.dispose = () => {
        if (!host.disposed) {
          queueMicrotask(() => root.unmount());
          void bridge.request({ ...target, operation: 'release' }).catch(() => {});
        }
        dispose();
      };
    }
    return host;
  };
  const sync = pages.syncElectronWebview.bind(pages);
  pages.syncElectronWebview = (host, state, ref, kind) => {
    sync(host, state, ref, kind);
    const view = mounted.get(host);
    if (!view) return;
    const visible = state.isVisible && state.shouldPaint !== false && !state.shouldBootstrap;
    if (view.visible !== visible) { view.visible = visible; view.render(visible); }
    const generation = state.mountGeneration ?? host.getMountGeneration();
    if (visible && generation !== view.generation) {
      view.generation = generation;
      queueMicrotask(() => { if (!host.disposed) bridge.attached({ conversationId: host.getConversationId(), browserTabId: host.getBrowserTabId() }, generation); });
    }
  };
  const detach = pages.detachElectronWebview.bind(pages);
  pages.detachElectronWebview = (host, ref, kind, generation) => {
    detach(host, ref, kind, generation);
    const view = mounted.get(host);
    if (view && (generation == null || generation === host.getMountGeneration())) { view.visible = false; view.render(false); }
  };
}
