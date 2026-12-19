export function sourceWorkspaceRoute({ pathname, search }: Pick<Location, 'pathname' | 'search'>) {
  return new URLSearchParams(search).get('initialRoute')?.trim() || (pathname.startsWith('/local/') || pathname.startsWith('/acp/') ? pathname + search : pathname) || '/';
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
export function isWorkspacePageRoute(route: string) {
  return /^\/(?:settings|plugins|skills|automations|feishu|codeup|usage)(?:[/?#]|$)/.test(route);
}
export function parseWorkspaceAcpRoute(route: string) {
  const queryAt = route.indexOf('?');
  const parts = (queryAt < 0 ? route : route.slice(0, queryAt)).split('/');
  if (parts.length !== 3 || parts[0] !== '' || parts[1] !== 'acp' || !parts[2]) return;
  try {
    return { sessionId: decodeURIComponent(parts[2]) };
  } catch { return; }
}
export function parseWorkspaceThreadRoute(route: string) {
  if (isWorkspacePageRoute(route) || parseWorkspaceAcpRoute(route)) return;
  const queryAt = route.indexOf('?');
  const parts = (queryAt < 0 ? route : route.slice(0, queryAt)).split('/');
  if (parts.length !== 3 || parts[0] !== '' || !parts[1] || !parts[2]) return;
  try {
    const host = decodeURIComponent(parts[1]);
    if (host === 'acp') return;
    const legacyHost = host === 'local' && queryAt >= 0 ? new URLSearchParams(route.slice(queryAt)).get('hostId') : null;
    return { hostId: legacyHost || host, threadId: decodeURIComponent(parts[2]) };
  } catch { return; }
}
