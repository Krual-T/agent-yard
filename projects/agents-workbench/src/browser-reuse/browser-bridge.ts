import type { HostMessage } from '../native/protocol.ts';
import { targetKey, chromeSnapshot } from './protocol.ts';
import type { BrowserTarget, ChromePanelState, ChromeRequest, ChromeTransport } from './protocol.ts';

export class BrowserChrome {
  private readonly listeners = new Map<string, Set<(state: ChromePanelState) => void>>();
  private readonly states = new Map<string, ChromePanelState>();
  private readonly requestHost: (endpoint: string, body: unknown) => Promise<unknown>;
  private readonly publish: (message: HostMessage) => void;
  constructor(requestHost: (endpoint: string, body: unknown) => Promise<unknown>, publish: (message: HostMessage) => void) {
    this.requestHost = requestHost; this.publish = publish;
  }
  request: ChromeTransport = async request => {
    try {
      const state = await this.requestHost('chrome-browser', request) as ChromePanelState;
      if (request.operation === 'release' || request.command?.type === 'close-tab') this.states.delete(targetKey(request));
      else this.states.set(targetKey(request), state);
      for (const listener of this.listeners.get(targetKey(request)) ?? []) listener(state);
      return state;
    } catch (error) {
      const state: ChromePanelState = { configured: true, location: '', pages: [], error: String((error as Error).message) };
      this.states.set(targetKey(request), state);
      for (const listener of this.listeners.get(targetKey(request)) ?? []) listener(state);
      throw error;
    }
  };
  getState(target: BrowserTarget) { return this.states.get(targetKey(target)); }
  subscribe(target: BrowserTarget, listener: (state: ChromePanelState) => void) {
    const key = targetKey(target);
    const listeners = this.listeners.get(key) ?? new Set();
    listeners.add(listener); this.listeners.set(key, listeners);
    const state = this.states.get(key);
    if (state) listener(state);
    return () => { listeners.delete(listener); if (!listeners.size) this.listeners.delete(key); };
  }
  intercept(message: HostMessage) {
    if (message.type !== 'browser-sidebar-command') return false;
    // The original panel emits this on focus/modifier changes. Screenshot
    // surfaces have no design overlay; this is not a Chrome input action.
    if ((message.command as ChromeRequest['command'])?.type === 'set-design-modifier-pressed') return true;
    const target = { conversationId: String(message.conversationId), browserTabId: String(message.browserTabId) };
    const command = message.command as ChromeRequest['command'];
    void this.request({ ...target, operation: 'command', command }).catch(() => {
      // A new tab has no webview until a snapshot arrives. Mount the error
      // surface too, so a refused initial connection has a visible retry.
      if (command?.type === 'navigate' && command.url) this.publish({ type: 'browser-sidebar-state', ...target,
        snapshot: chromeSnapshot({ url: command.url, title: 'Chrome' }) });
    });
    return true;
  }
  attached(target: BrowserTarget, mountGeneration: number) {
    this.publish({ type: 'browser-sidebar-webview-attached', ...target, mountGeneration });
  }
}

/** These are renderer AppHost RPC methods, not daemon methods. Native window
 * registration is replaced by the Web element registered by installChromeWebviews. */
export function chromeRpcService(Base: new () => object) {
  return new class extends Base {
    registerWebviewHostSession(_request: { rendererInstanceId: string }) { return true; }
    registerWebviewHost(_request: BrowserTarget & { hostGeneration: number; rendererInstanceId: string }) { return true; }
    syncView(_request: BrowserTarget & { mountGeneration: number; visible: boolean; presented: boolean }) { return; }
    waitForViewportSize() { return false; } // No native viewport resizing/handoff.
    cancelViewportWait() { return; }
    setAnnotationPresentation() { return; } // Screenshot surfaces have no annotation overlay.
    async subscribePermissionPrompts(_target: BrowserTarget, listener: (prompts: unknown[]) => Promise<unknown> & { [Symbol.dispose]?: () => void }) {
      // Permission prompts remain in the attached Chrome, never auto-approved.
      const result = listener([]);
      try { await result; } finally { result[Symbol.dispose]?.(); }
      return new class extends Base { [Symbol.dispose]() {} }();
    }
    setAudioMuted() { throw new Error('请在真实 Chrome 标签中调整音频'); }
  }();
}

export type ChromeWindow = Window & { workbenchChrome?: BrowserChrome };
