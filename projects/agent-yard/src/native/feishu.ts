import { createHash, randomBytes } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { FeishuAccount, FeishuEvent, FeishuStatus } from '../../lib/feishu.ts';

const accounts = 'https://accounts.feishu.cn';
const open = 'https://open.feishu.cn';
export const feishuCallback = '/feishu/callback';
const cookieName = 'yard_feishu_oauth';
const authorizationLifetime = 600;
const calendarScopes = ['calendar:calendar:read', 'calendar:calendar.event:read'];
const scope = [...calendarScopes, 'offline_access'].join(' ');
const expiryMargin = 60_000;
const day = 86_400;
const maxAvatarSize = 512 * 1024;

export interface FeishuConfiguration {
  appId: string;
  appSecret: string;
  organization?: string;
}

export function feishuFromEnvironment(): FeishuConfiguration | undefined {
  const { AGENTS_FEISHU_APP_ID: appId, AGENTS_FEISHU_APP_SECRET: appSecret,
    AGENTS_FEISHU_ORGANIZATION: organization } = process.env;
  return appId?.trim() && appSecret?.trim() ? { appId: appId.trim(), appSecret: appSecret.trim(), organization: organization?.trim() } : undefined;
}

interface Token {
  access: string;
  expiresAt: number;
  refresh?: string;
  refreshExpiresAt?: number;
}

interface Connection {
  appId: string;
  account: { name: string; avatar?: string };
  token: Token | null;
}

interface Attempt { state: string; verifier: string; redirect: string; expiresAt: number }
type Json = Record<string, unknown>;
const object = (value: unknown): Json => value && typeof value === 'object' ? value as Json : {};
const string = (value: unknown) => typeof value === 'string' ? value : '';
const array = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const opaque = () => randomBytes(32).toString('base64url');

interface FeishuDiagnostic {
  httpStatus?: number;
  providerCode?: number;
  reason?: 'timeout' | 'fetch-failed' | 'unreadable-response' | 'missing-token-fields' | 'missing-profile-name';
}

class FeishuError extends Error {
  readonly kind: 'permissions' | 'reconnect' | 'unavailable' | 'not-connected';
  readonly diagnostic?: FeishuDiagnostic;
  constructor(kind: FeishuError['kind'], diagnostic?: FeishuDiagnostic) {
    super(kind);
    this.kind = kind;
    this.diagnostic = diagnostic;
  }
}

function trustedHttps(value: unknown, domains: readonly string[]) {
  try {
    const url = new URL(string(value));
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      domains.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain))) return url.href;
  } catch {}
}

const avatarUrl = (value: unknown) => trustedHttps(value, ['feishucdn.com', 'feishu.cn', 'larksuitecdn.com']);

function eventTime(input: unknown) {
  const value = object(input);
  if (typeof value.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && Number.isFinite(Date.parse(value.date))) return value.date;
  const timestamp = Number(value.timestamp) * 1000;
  if (Number.isSafeInteger(timestamp) && timestamp > 0 && timestamp <= 8.64e15) return timestamp;
}

function eventList(items: unknown): FeishuEvent[] {
  return array(items).slice(0, 1000).flatMap(item => {
    const event = object(item);
    const id = string(event.event_id);
    const start = eventTime(event.start_time);
    const end = eventTime(event.end_time);
    if (!id || event.status === 'cancelled' || start === undefined || end === undefined || typeof start !== typeof end || end < start) return [];
    const url = trustedHttps(event.app_link, ['applink.feishu.cn', 'applink.larksuite.com']);
    return [{ id, title: string(event.summary).trim().slice(0, 500) || 'Busy', start, end, ...(url ? { url } : {}) }];
  });
}

export async function createFeishu({ dataDir, configuration, fetch: fetcher = fetch, now = Date.now }: {
  dataDir: string; configuration?: FeishuConfiguration; fetch?: typeof fetch; now?: () => number;
}) {
  const file = join(dataDir, 'feishu-connection.json');
  let connection: Connection | null = null;
  if (configuration) {
    try {
      const saved = object(JSON.parse(await readFile(file, 'utf8')));
      const account = object(saved.account);
      const token = object(saved.token);
      if (saved.appId === configuration.appId && typeof account.name === 'string' && account.name) {
        connection = { appId: configuration.appId, account: { name: account.name, avatar: avatarUrl(account.avatar) },
          token: typeof token.access === 'string' && typeof token.expiresAt === 'number'
            ? { access: token.access, expiresAt: token.expiresAt, refresh: string(token.refresh) || undefined,
              refreshExpiresAt: typeof token.refreshExpiresAt === 'number' ? token.refreshExpiresAt : undefined } : null };
      }
    } catch {}
  }

  async function save(next: Connection | null) {
    if (!next) await rm(file, { force: true });
    else {
      const tmp = file + '.' + opaque() + '.tmp';
      try {
        await writeFile(tmp, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
        await rename(tmp, file);
      } finally {
        await rm(tmp, { force: true }).catch(() => {});
      }
    }
    connection = next;
  }

  // A refresh token is single-use; serialize credential changes and calendar reads.
  let queue: Promise<unknown> = Promise.resolve();
  function serial<T>(run: () => Promise<T>) {
    const result = queue.then(run);
    queue = result.catch(() => {});
    return result;
  }
  const attempts = new Map<string, Attempt>();
  const canRefresh = (token: Token | null) => Boolean(token?.refresh && (!token.refreshExpiresAt || token.refreshExpiresAt > now()));

  function status(): FeishuStatus {
    if (!configuration) return { state: 'unconfigured' };
    if (!connection) return { state: 'disconnected' };
    const account: FeishuAccount = { name: connection.account.name, organization: configuration.organization,
      ...(connection.account.avatar ? { avatarUrl: '/api/feishu/avatar' } : {}) };
    return { state: connection.token && (connection.token.expiresAt > now() || canRefresh(connection.token)) ? 'connected' : 'reconnect', account };
  }

  async function provider(url: string, init: RequestInit, tokenRequest = false) {
    let response: Response;
    try {
      response = await fetcher(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(8000) });
    } catch (error) {
      throw new FeishuError('unavailable', { reason: error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'fetch-failed' });
    }
    let body: Json;
    try { body = object(await response.json()); }
    catch { throw new FeishuError('unavailable', { httpStatus: response.status, reason: 'unreadable-response' }); }
    const code = Number(body.code ?? 0);
    if (!response.ok || code !== 0 || body.error) {
      const diagnostic = { httpStatus: response.status, ...(Number.isSafeInteger(code) && code > 0 ? { providerCode: code } : {}) };
      if (code === 20068 || code === 99991672 || code === 99991679 || response.status === 403) throw new FeishuError('permissions', diagnostic);
      if (response.status === 401 && !tokenRequest || tokenRequest && ([20008, 20009, 20010, 20024, 20026, 20037, 20064, 20066, 20073].includes(code) || body.error === 'invalid_grant') ||
        !tokenRequest && [20005, 99991663, 99991668, 99991677].includes(code)) throw new FeishuError('reconnect', diagnostic);
      throw new FeishuError('unavailable', diagnostic);
    }
    return body;
  }

  async function exchange(grant: Record<string, string>): Promise<Token> {
    if (!configuration) throw new FeishuError('not-connected');
    const result = await provider(accounts + '/oauth/v3/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: configuration.appId, client_secret: configuration.appSecret, scope, ...grant }).toString(),
    }, true);
    const access = string(result.access_token);
    const expires = Number(result.expires_in);
    if (!access || !Number.isFinite(expires) || expires <= 0) throw new FeishuError('unavailable', { reason: 'missing-token-fields' });
    const granted = string(result.scope).split(/\s+/).filter(Boolean);
    if (!calendarScopes.every(item => granted.includes(item)) || granted.some(item => ![...calendarScopes, 'offline_access', 'auth:user.id:read', 'user_profile'].includes(item))) {
      throw new FeishuError('permissions');
    }
    const refresh = string(result.refresh_token) || undefined;
    const refreshExpires = Number(result.refresh_token_expires_in);
    return { access, expiresAt: now() + 1000 * expires, refresh,
      refreshExpiresAt: refresh && Number.isFinite(refreshExpires) ? now() + 1000 * refreshExpires : undefined };
  }

  async function accessToken(force = false) {
    if (!connection) throw new FeishuError('not-connected');
    const current = connection;
    const token = current.token;
    if (token && !force && token.expiresAt - now() > (canRefresh(token) ? expiryMargin : 0)) return token.access;
    if (token?.refresh && canRefresh(token)) {
      try {
        const replacement = await exchange({ grant_type: 'refresh_token', refresh_token: token.refresh });
        await save({ ...current, token: replacement });
        return replacement.access;
      } catch (error) {
        if (!(error instanceof FeishuError) || error.kind !== 'reconnect') throw error;
      }
    }
    if (token) await save({ ...current, token: null });
    throw new FeishuError('reconnect');
  }

  async function calendar(access: string, start: number, end: number) {
    const headers = { Authorization: 'Bearer ' + access };
    const primary = await provider(open + '/open-apis/calendar/v4/calendars/primary', { method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' }, body: '{}' });
    const id = string(object(object(array(object(primary.data).calendars)[0]).calendar).calendar_id);
    if (!id) throw new FeishuError('unavailable');
    const query = new URLSearchParams({ start_time: String(start), end_time: String(end) });
    const events = await provider(open + '/open-apis/calendar/v4/calendars/' + encodeURIComponent(id) + '/events/instance_view?' + query, { headers });
    return eventList(object(events.data).items);
  }

  function agenda(start: number, end: number) {
    return serial(async () => {
      const access = await accessToken();
      try { return await calendar(access, start, end); }
      catch (error) { if (!(error instanceof FeishuError) || error.kind !== 'reconnect') throw error; }
      const replacement = await accessToken(true);
      try { return await calendar(replacement, start, end); }
      catch (error) {
        if (error instanceof FeishuError && error.kind === 'reconnect' && connection) await save({ ...connection, token: null });
        throw error;
      }
    });
  }

  function authorizationCookie(value: string, redirect: string, seconds: number) {
    return cookieName + '=' + value + '; Max-Age=' + seconds + '; Path=' + feishuCallback +
      '; HttpOnly; SameSite=Lax' + (redirect.startsWith('https:') ? '; Secure' : '');
  }
  function startAuthorization(origin: string) {
    if (!configuration) throw new FeishuError('not-connected');
    const redirect = origin + feishuCallback;
    const attempt = { state: opaque(), verifier: opaque(), redirect, expiresAt: now() + authorizationLifetime * 1000 };
    for (const [key, value] of attempts) if (value.expiresAt <= now()) attempts.delete(key);
    if (attempts.size >= 8) attempts.delete(attempts.keys().next().value!);
    attempts.set(attempt.state, attempt);
    const query = new URLSearchParams({ client_id: configuration.appId, redirect_uri: redirect, response_type: 'code', scope,
      state: attempt.state, code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'), code_challenge_method: 'S256' });
    return { url: accounts + '/open-apis/authen/v1/authorize?' + query, cookie: authorizationCookie(attempt.state, redirect, authorizationLifetime) };
  }

  const json = (response: ServerResponse, statusCode: number, body: object) => {
    response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(body));
  };

  async function callback(request: IncomingMessage, response: ServerResponse, url: URL) {
    if (request.method !== 'GET') { response.writeHead(405).end(); return; }
    response.setHeader('Referrer-Policy', 'no-referrer');
    const state = url.searchParams.get('state') ?? '';
    const attempt = attempts.get(state);
    const cookie = request.headers.cookie?.split(/;\s*/).find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!configuration || !attempt || cookie !== state || attempt.expiresAt <= now() || new URL(attempt.redirect).host !== request.headers.host ||
      request.headers['sec-fetch-dest'] && request.headers['sec-fetch-dest'] !== 'document') {
      json(response, 400, { error: 'invalid-state' }); return;
    }
    attempts.delete(state);
    response.setHeader('Set-Cookie', authorizationCookie('', attempt.redirect, 0));
    const code = url.searchParams.get('code');
    let destination = '/?initialRoute=/settings/feishu&feishu=denied';
    if (code && code.length <= 2048 && !url.searchParams.has('error')) {
      let stage: 'token' | 'profile' | 'storage' = 'token';
      try {
        await serial(async () => {
          const token = await exchange({ grant_type: 'authorization_code', code, redirect_uri: attempt.redirect, code_verifier: attempt.verifier });
          stage = 'profile';
          const info = object((await provider(open + '/open-apis/authen/v1/user_info', { headers: { Authorization: 'Bearer ' + token.access } })).data);
          const name = string(info.name).trim().slice(0, 180);
          if (!name) throw new FeishuError('unavailable', { reason: 'missing-profile-name' });
          stage = 'storage';
          await save({ appId: configuration.appId, account: { name, avatar: avatarUrl(info.avatar_url) }, token });
        });
        destination = '/?initialRoute=/feishu';
      } catch (error) {
        const failure = error instanceof FeishuError ? error : undefined;
        // Never log the upstream body, callback URL or raw exception: they may contain credentials.
        console.warn('[feishu] authorization failed', JSON.stringify({ stage, kind: failure?.kind ?? 'unavailable', ...failure?.diagnostic }));
        destination = '/?initialRoute=/settings/feishu&feishu=' + (failure?.kind === 'permissions' ? 'permissions' : 'failed');
      }
    }
    response.writeHead(303, { Location: destination }).end();
  }

  async function photo(response: ServerResponse) {
    const url = avatarUrl(connection?.account.avatar);
    if (!url) { response.writeHead(404).end(); return; }
    try {
      const upstream = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
      const type = upstream.headers.get('content-type')?.split(';')[0];
      if (!upstream.ok || !upstream.body || !type || !/^image\/(?:png|jpeg|webp|gif|avif)$/.test(type)) {
        await upstream.body?.cancel(); response.writeHead(404).end(); return;
      }
      const reader = upstream.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxAvatarSize) { await reader.cancel(); response.writeHead(404).end(); return; }
        chunks.push(value);
      }
      response.writeHead(200, { 'Content-Type': type }).end(Buffer.concat(chunks, size));
    } catch { response.writeHead(404).end(); }
  }

  return async function handle(request: IncomingMessage, response: ServerResponse, url: URL, path: string) {
    try {
      if (path === feishuCallback) { await callback(request, response, url); return; }
      if (path === '/api/feishu/status' && request.method === 'GET') { json(response, 200, status()); return; }
      if (path === '/api/feishu/authorize' && request.method === 'POST') {
        const origin = request.headers.origin;
        if (!origin || new URL(origin).host !== request.headers.host) { response.writeHead(403).end(); return; }
        const result = startAuthorization(origin);
        response.setHeader('Set-Cookie', result.cookie);
        json(response, 200, { url: result.url }); return;
      }
      if (path === '/api/feishu/connection' && request.method === 'DELETE') {
        attempts.clear();
        await serial(() => save(null));
        json(response, 200, status()); return;
      }
      if (path === '/api/feishu/avatar' && request.method === 'GET') { await photo(response); return; }
      if (path === '/api/feishu/agenda' && request.method === 'GET') {
        const start = Number(url.searchParams.get('start'));
        const end = Number(url.searchParams.get('end'));
        const current = now() / 1000;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end <= start || end - start > 8 * day ||
          start < current - 9 * day || end > current + 9 * day) { json(response, 400, { error: 'invalid-range' }); return; }
        json(response, 200, { events: await agenda(start, end) }); return;
      }
      response.writeHead(404).end();
    } catch (error) {
      const kind = error instanceof FeishuError ? error.kind : 'unavailable';
      json(response, kind === 'permissions' ? 403 : kind === 'unavailable' ? 502 : 409, { error: kind });
    }
  };
}
