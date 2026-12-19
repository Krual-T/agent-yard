export function sourceWorkspaceRoute({ pathname, search }: Pick<Location, 'pathname' | 'search'>) {
  return new URLSearchParams(search).get('initialRoute')?.trim() || (pathname.startsWith('/local/') ? pathname + search : pathname) || '/';
}
export function workspaceThreadRoute(hostId: string, threadId: string) {
  return '/' + encodeURIComponent(hostId) + '/' + encodeURIComponent(threadId);
}
export function isWorkspacePageRoute(route: string) {
  return /^\/(?:settings|plugins|skills|automations|feishu|codeup|usage|acp)(?:[/?#]|$)/.test(route);
}
export function parseWorkspaceThreadRoute(route: string) {
  if (isWorkspacePageRoute(route)) return;
  const queryAt = route.indexOf('?');
  const parts = (queryAt < 0 ? route : route.slice(0, queryAt)).split('/');
  if (parts.length !== 3 || parts[0] !== '' || !parts[1] || !parts[2]) return;
  try {
    const host = decodeURIComponent(parts[1]);
    const legacyHost = host === 'local' && queryAt >= 0 ? new URLSearchParams(route.slice(queryAt)).get('hostId') : null;
    return { hostId: legacyHost || host, threadId: decodeURIComponent(parts[2]) };
  } catch { return; }
}
