import { initialRoute } from '@agent-yard/agent-core';
import type { HostMessage } from '@agent-yard/protocol';
import { appServerRequest } from '@agent-yard/agent-core';

export function initialWorkspaceRoute(metadata: string | null | undefined, search: string, pathname: string) {
  return initialRoute(metadata, new URLSearchParams(search).get('initialRoute'), pathname);
}

export function sourceWorkspaceRoute({ pathname, search }: Pick<Location, 'pathname' | 'search'>) {
  return initialWorkspaceRoute(null, search, pathname.startsWith('/local/') ? pathname + search : pathname);
}

export function workspaceThreadRoute(hostId: string, threadId: string) {
  return '/' + encodeURIComponent(hostId) + '/' + encodeURIComponent(threadId);
}

export function workspaceAcpRoute(sessionId: string) {
  return '/acp/' + encodeURIComponent(sessionId);
}

export function workspaceChatRoute(hostId: string, threadId: string, engine?: 'codex' | 'acp') {
  return engine === 'acp' ? workspaceAcpRoute(threadId) : workspaceThreadRoute(hostId, threadId);
}

export function usesPinnedToolRenderer(route: string) {
  return /^\/avatar-overlay(?:[/?#]|$)/.test(route);
}

export function isWorkspacePageRoute(route: string) {
  return /^\/(?:settings|plugins|skills|automations|feishu|codeup|usage)(?:[/?#]|$)/.test(route);
}

export function parseWorkspaceAcpRoute(route: string) {
  const queryAt = route.indexOf('?');
  const parts = (queryAt < 0 ? route : route.slice(0, queryAt)).split('/');
  if (parts.length !== 3 || parts[0] !== '' || parts[1] !== 'acp' || !parts[2]) return;
  try {
    return { sessionId: decodeURIComponent(parts[2]) };
  }
  catch { /* Invalid URL. */ }
}

export function parseWorkspaceThreadRoute(route: string) {
  if (isWorkspacePageRoute(route) || usesPinnedToolRenderer(route) || parseWorkspaceAcpRoute(route)) return;
  const queryAt = route.indexOf('?');
  const parts = (queryAt < 0 ? route : route.slice(0, queryAt)).split('/');
  if (parts.length !== 3 || parts[0] !== '' || !parts[1] || !parts[2]) return;
  try {
    const host = decodeURIComponent(parts[1]);
    if (host === 'acp') return;
    const legacyHost = host === 'local' && queryAt >= 0 ? new URLSearchParams(route.slice(queryAt)).get('hostId') : null;
    return { hostId: legacyHost || host, threadId: decodeURIComponent(parts[2]) };
  }
  catch { /* Invalid URL. */ }
}

/** Give a directly opened conversation the first rendering frames. Saved SSH
 * hosts remain visible and keep their original connection preferences. Only
 * background reads wait; user interaction and a bounded fallback release them. */
export class HistoryStartup {
  private readonly hostId: string | undefined;
  private readonly threadId: string | undefined;
  private finished = false;
  private pending?: Promise<void>;
  private resolve?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private workspaceTimer?: ReturnType<typeof setTimeout>;
  private readonly timeoutMs: number;
  private readonly homepage: boolean;

  constructor(route: string | null, timeoutMs = 15_000, waitForWorkspace = false) {
    this.timeoutMs = timeoutMs;
    this.homepage = waitForWorkspace && (!route || route === '/');
    const selected = route ? parseWorkspaceThreadRoute(route) : undefined;
    this.hostId = selected?.hostId;
    this.threadId = selected?.threadId;
  }

  wait(message: HostMessage): Promise<void> | undefined {
    const request = appServerRequest(message);
    if (this.finished || !request) return;
    const { method, params } = request;
    if (this.homepage) {
      if (method !== 'thread/list' || params?.cursor == null) return;
    } else if (!this.threadId) return;
    const otherHost = (message.hostId ?? 'local') !== this.hostId;
    const background = this.homepage || method === 'thread/list' && (otherHost || params?.cursor != null || Number(params?.limit) >= 100)
      || method === 'thread/attachment/list' && params?.threadId !== this.threadId
      || otherHost && ['model/list', 'mcpServerStatus/list', 'thread/read', 'thread/loaded/list'].includes(method);
    if (!background) return;
    return this.pending ??= new Promise(resolve => {
      this.resolve = resolve;
      this.timer = setTimeout(() => this.release(), this.timeoutMs);
    });
  }

  workspaceReady() {
    // Do not flood the first interactive frames with older pages from every
    // host. Sidebar navigation can still release them immediately.
    if (this.homepage && !this.finished) this.workspaceTimer ??= setTimeout(() => this.release(), 1500);
  }

  interact(listNavigation = false) {
    if (!this.homepage || listNavigation) this.release();
  }

  release() {
    this.finished = true;
    clearTimeout(this.timer);
    clearTimeout(this.workspaceTimer);
    this.resolve?.();
    this.resolve = undefined;
  }
}
