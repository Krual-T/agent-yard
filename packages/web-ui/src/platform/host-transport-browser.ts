import { record, updatedAtom, type HostMessage, type SidebarBootstrap, type SidebarSectionsBridge, type ProjectSectionDestination } from '@agent-yard/protocol';
import { HostClient, type HostTransport } from '@agent-yard/agent-core';
import { BrowserFiles } from './browser-files.ts';
import { BrowserSidebarSections, sectionAtom } from './browser-sidebar-sections.ts';

type Listener = (message: HostMessage) => void;

class BrowserTransport implements HostTransport {
  private socket?: WebSocket;
  private opening?: Promise<WebSocket>;
  private retry?: number;
  private delay = 1_000;
  private probe?: number;
  private nonce = 0;
  private started = false;

  private wake = () => {
    if (!this.started) return;
    if (document.hidden) {
      window.clearTimeout(this.probe);
      this.probe = undefined;
      return;
    }
    const socket = this.socket;
    if (!socket) {
      void this.connect().catch(() => {});
      return;
    }
    if (socket.readyState === WebSocket.CLOSING || socket.readyState === WebSocket.CLOSED) {
      this.drop(socket);
      void this.connect().catch(() => {});
      return;
    }
    if (socket.readyState !== WebSocket.OPEN || this.probe !== undefined) return;
    const nonce = ++this.nonce;
    this.probe = window.setTimeout(() => {
      this.probe = undefined;
      if (!document.hidden && socket === this.socket) this.drop(socket);
    }, 3_000);
    socket.send(JSON.stringify({ type: 'yard-ping', nonce }));
  };

  private drop(socket: WebSocket) {
    if (this.socket !== socket) return;
    this.socket = undefined;
    this.opening = undefined;
    window.clearTimeout(this.probe);
    this.probe = undefined;
    socket.close();
    if (!document.hidden) {
      this.retry = window.setTimeout(this.wake, this.delay);
      this.delay = Math.min(this.delay * 2, 60_000);
    }
    for (const listener of this.listeners) listener({ type: 'codex-app-server-connection-changed', state: 'disconnected' });
  }
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  setTimeout(callback: () => void, ms: number) { return globalThis.setTimeout(callback, ms); }
  clearTimeout(handle: unknown) { globalThis.clearTimeout(handle as number); }
  getSharedObjectSnapshotValue(key: string) { return this.snapshot[key]; }
  private snapshot: Record<string, unknown> = {};

  async send(message: HostMessage) {
    if (message.type === 'persisted-atom-update' && typeof message.key === 'string') {
      const atoms = record(JSON.parse(storage.getItem('native-atoms') ?? '{}'));
      atoms[message.key] = message.value;
      storage.setItem('native-atoms', JSON.stringify(atoms));
      for (const listener of this.listeners) listener({ ...message, type: 'persisted-atom-updated' });
      return;
    }
    const socket = await this.connect();
    if (socket.readyState !== WebSocket.OPEN) throw new Error('The host connection is closed.');
    socket.send(JSON.stringify(message));
  }

  private connect(): Promise<WebSocket> {
    if (this.opening) return this.opening;
    if (!this.started) {
      this.started = true;
      document.addEventListener('visibilitychange', this.wake);
      for (const event of ['focus', 'online', 'pageshow']) window.addEventListener(event, this.wake);
      window.setInterval(() => { if (this.socket) this.wake(); }, 3_000);
    }
    window.clearTimeout(this.retry);
    return this.opening = new Promise<WebSocket>((resolve, reject) => {
      const socket = this.socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/native-host');
      const fail = () => {
        window.clearTimeout(timeout);
        reject(new Error('无法连接工作台宿主'));
        this.drop(socket);
      };
      const timeout = window.setTimeout(fail, 10_000);
      socket.addEventListener('open', () => {
        if (socket !== this.socket) return;
        window.clearTimeout(timeout);
        socket.send(JSON.stringify({ type: 'ready' }));
        resolve(socket);
        this.wake();
      }, { once: true });
      socket.addEventListener('error', fail, { once: true });
      socket.addEventListener('close', fail, { once: true });
      socket.addEventListener('message', event => {
        if (socket !== this.socket) return;
        let message: HostMessage;
        try { message = JSON.parse(String(event.data)); } catch { return; }
        if (message.type === 'yard-pong') {
          if (message.nonce === this.nonce) {
            window.clearTimeout(this.probe);
            this.probe = undefined;
            this.delay = 1_000;
          }
          return;
        }
        if (message.type === 'shared-object-updated' && typeof message.key === 'string') this.snapshot[message.key] = message.value;
        for (const listener of this.listeners) listener(message);
      });
    });
  }
}

export const hostClient = new HostClient(new BrowserTransport());
export const browserFiles = new BrowserFiles((endpoint, params) => hostClient.fetch(endpoint, params as Record<string, unknown>));
export const requestHostFetch = <T = any,>(endpoint: string, params: Record<string, unknown>, hostId = 'local') => hostClient.fetch<T>(endpoint, params, hostId);

const connectedHosts = new Set(['local']);
const fallbackStorage = new Map<string, string>();
const storage = typeof localStorage === 'undefined' ? {
  getItem: (key: string) => fallbackStorage.get(key) ?? null,
  setItem: (key: string, value: string) => { fallbackStorage.set(key, value); },
  removeItem: (key: string) => { fallbackStorage.delete(key); },
} : localStorage;
const sidebarSections = new BrowserSidebarSections(storage,
  params => requestHostFetch('sidebar-sections', params, typeof params.hostId === 'string' ? params.hostId : 'local'),
  () => [...connectedHosts]);
export const projectSections: SidebarSectionsBridge = {
  snapshot: () => sidebarSections.projectSections(),
  load: () => sidebarSections.load().then(() => sidebarSections.projectSections()),
  move: (id: string, destination: ProjectSectionDestination) => sidebarSections.moveProject(id, destination),
  create: (name: string, hostId?: string) => sidebarSections.create(name, hostId),
  rename: (id: string, name: string) => sidebarSections.rename(id, name),
  remove: (id: string) => sidebarSections.remove(id),
  collapse: (id: string, collapsed: boolean) => sidebarSections.collapse(id, collapsed),
  reorder: (ids: string[]) => sidebarSections.reorder(ids),
  moveThread: (id: string, hostId: string, destination: ProjectSectionDestination, beforeThreadId?: string) =>
    sidebarSections.moveThread(id, hostId, destination, beforeThreadId),
};
void hostClient.subscribe(message => {
  if (message.type === 'codex-app-server-connection-changed' && typeof message.hostId === 'string') {
    if (message.state === 'connected') connectedHosts.add(message.hostId);
    else if (message.hostId !== 'local') connectedHosts.delete(message.hostId);
  }
  if (message.type === 'codex-app-server-initialized' && typeof message.hostId === 'string') connectedHosts.add(message.hostId);
  if (message.type === 'persisted-atom-updated' && message.key === sectionAtom) {
    void sidebarSections.replace(message.deleted ? {} : updatedAtom(sidebarSections.value(), record(message))).catch(() => {});
  }
});

export function getInitialSidebarBootstrap(): SidebarBootstrap | null {
  const value = document.querySelector<HTMLScriptElement>('script[type="application/json"][data-yard-sidebar-bootstrap]')?.textContent;
  if (!value) return null;
  try { return JSON.parse(value) as SidebarBootstrap; } catch { return null; }
}
export const initialSidebarBootstrap = getInitialSidebarBootstrap;

export function getSystemThemeVariant() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
export function subscribeToSystemThemeVariant(callback: (theme: string) => void) {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const listener = () => callback(media.matches ? 'dark' : 'light');
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}
export const systemThemeVariant = getSystemThemeVariant;
export const subscribeSystemThemeVariant = subscribeToSystemThemeVariant;
export const getPathForFile = (file: File) => browserFiles.getPathForFile(file);
