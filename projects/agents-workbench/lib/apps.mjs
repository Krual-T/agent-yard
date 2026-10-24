import { RpcError } from './codex.mjs';

function invalid() {
  return new RpcError('Codex 应用列表返回格式无效。', { code: 'APPS_PROTOCOL_INVALID' });
}
function text(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value !== 'string') throw invalid();
  return value;
}
function identity(app) {
  if (!app || typeof app.id !== 'string' || !app.id || typeof app.name !== 'string') throw invalid();
  if (app.pluginDisplayNames != null && !Array.isArray(app.pluginDisplayNames)
    || app.isAccessible != null && typeof app.isAccessible !== 'boolean'
    || app.isEnabled != null && typeof app.isEnabled !== 'boolean') throw invalid();
  return { id: app.id, name: app.name, description: text(app.description, ''),
    isAccessible: app.isAccessible === true, isEnabled: app.isEnabled !== false,
    developer: text(app.appMetadata?.developer),
    pluginDisplayNames: app.pluginDisplayNames == null ? [] : app.pluginDisplayNames.map(value => text(value, '')) };
}
function unsupported(cause, method) {
  const message = cause?.message?.toLowerCase() || '';
  return cause?.code === -32601 || message.includes('method not found')
    || (message.includes('unknown method') || message.includes('unknown variant')) && message.includes(method);
}

// Native Cgr: installed runtime state owns availability; app/read owns metadata.
// Older daemons use the paginated app/list contract.
export async function readApps(request, forceRefetch = false) {
  try {
    const installed = await request('app/installed', forceRefetch ? { forceRefresh: true } : {});
    if (!Array.isArray(installed?.apps)) throw invalid();
    for (const app of installed.apps) {
      if (!app || typeof app.id !== 'string' || !app.id || typeof app.enabled !== 'boolean' || typeof app.callable !== 'boolean') throw invalid();
    }
    if (!installed.apps.length) return [];
    const batches = [];
    for (let start = 0; start < installed.apps.length; start += 100) batches.push(installed.apps.slice(start, start + 100).map(app => app.id));
    const replies = await Promise.all(batches.map(appIds => request('app/read', { appIds })));
    const metadata = new Map();
    for (const reply of replies) {
      if (!Array.isArray(reply?.apps)) throw invalid();
      for (const app of reply.apps) { const projected = identity(app); metadata.set(projected.id, projected); }
    }
    return installed.apps.map(app => ({ ...(metadata.get(app.id) || { id: app.id,
      name: text(app.runtimeName, app.id), description: '', developer: null, pluginDisplayNames: [] }),
      isAccessible: app.callable, isEnabled: app.enabled }));
  } catch (cause) {
    if (!unsupported(cause, 'app/installed') && !unsupported(cause, 'app/read')) throw cause;
  }
  async function legacy() {
    const apps = [], cursors = new Set();
    let cursor = null;
    do {
      const page = await request('app/list', { cursor, limit: 1000, forceRefetch });
      if (!Array.isArray(page?.data) || page.nextCursor != null && typeof page.nextCursor !== 'string') throw invalid();
      apps.push(...page.data);
      cursor = page.nextCursor;
      if (cursor != null && cursors.has(cursor)) throw invalid();
      cursors.add(cursor);
    } while (cursor != null);
    return apps;
  }
  let apps;
  try { apps = await legacy(); } catch { apps = await legacy(); }
  return apps.map(identity);
}
