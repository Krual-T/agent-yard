import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { CodeupAccount, CodeupChange, CodeupChanges, CodeupStatus, CodeupView } from '../../lib/codeup.ts';
import { record } from './protocol.ts';

const api = 'https://openapi-rdc.aliyuncs.com/oapi/v1';
const pageSize = 20;
const maxBodySize = 8192;
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const validOrganization = (value: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validToken = (value: string) => /^[!-~]{1,2048}$/.test(value);
const validPage = (value: number) => Number.isSafeInteger(value) && value >= 1;

interface Connection {
  account: CodeupAccount;
  userId: string;
  token: string | null;
}

class CodeupError extends Error {
  readonly kind: 'invalid-connection' | 'invalid-page' | 'not-connected' | 'reconnect' | 'unavailable';
  readonly status: number;
  constructor(kind: CodeupError['kind'], status: number) { super(kind); this.kind = kind; this.status = status; }
}

function changeLink(value: unknown) {
  try {
    const url = new URL(text(value));
    if (url.origin === 'https://codeup.aliyun.com' && !url.username && !url.password) return url;
  } catch {}
}

function normalize(item: unknown, view: CodeupView, userId: string): CodeupChange | undefined {
  const value = record(item);
  const title = text(value.title).slice(0, 500);
  if (!title || !Number.isSafeInteger(value.projectId) || !Number.isSafeInteger(value.localId) ||
    value.state === 'CLOSED' || value.state === 'MERGED') return;
  const author = record(value.author);
  const draft = value.workInProgress === true || value.state === 'UNDER_DEV';
  if (view === 'review') {
    const reviewers = Array.isArray(value.reviewers) ? value.reviewers.map(record) : [];
    const reviewer = reviewers.find(reviewer => reviewer.userId === userId);
    if (draft || !reviewer || reviewer.hasReviewed === true ||
      reviewer.reviewOpinionStatus === 'PASS' || reviewer.reviewOpinionStatus === 'NOT_PASS') return;
  } else if (author.userId !== userId) return;
  const url = changeLink(value.detailUrl) ?? changeLink(value.webUrl);
  let repository = 'Repository #' + value.projectId;
  const path = url?.pathname.match(/^\/(.+)\/(?:change|merge_request|merge_requests)\/[^/]+\/?$/)?.[1];
  if (path) {
    try { repository = decodeURIComponent(path).slice(0, 240); } catch {}
  }
  return { id: value.projectId + ':' + value.localId, title, repository,
    source: text(value.sourceBranch).slice(0, 240), target: text(value.targetBranch).slice(0, 240),
    author: (text(author.name) || text(author.username)).slice(0, 180), updatedAt: text(value.updatedAt).slice(0, 60),
    draft, ...(url ? { url: url.href } : {}) };
}

async function credentials(request: IncomingMessage) {
  const invalid = new CodeupError('invalid-connection', 400);
  if (!/^application\/json\s*(?:;|$)/i.test(request.headers['content-type'] ?? '') ||
    Number(request.headers['content-length']) > maxBodySize) throw invalid;
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maxBodySize) { request.resume(); throw invalid; }
    chunks.push(chunk);
  }
  let input;
  try { input = record(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { throw invalid; }
  const organizationId = text(input.organizationId), token = text(input.token);
  if (!validOrganization(organizationId) || !validToken(token)) throw invalid;
  return { organizationId, token };
}

export async function createCodeup({ dataDir, fetch: fetcher = fetch }: { dataDir: string; fetch?: typeof fetch }) {
  const file = join(dataDir, 'codeup-connection.json');
  let connection: Connection | null = null;
  try {
    const saved = record(JSON.parse(await readFile(file, 'utf8')));
    const account = record(saved.account);
    const organizationId = text(account.organizationId), name = text(account.name), userId = text(saved.userId);
    if (validOrganization(organizationId) && name && userId) connection = { account: { organizationId, name }, userId,
      token: validToken(text(saved.token)) ? text(saved.token) : null };
  } catch {}

  let pending: Promise<unknown> = Promise.resolve();
  function update<T>(run: () => Promise<T>) {
    const result = pending.then(run);
    pending = result.catch(() => {});
    return result;
  }

  async function save(next: Connection | null) {
    if (!next) await rm(file, { force: true });
    else {
      const tmp = file + '.' + randomUUID() + '.tmp';
      try {
        await writeFile(tmp, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
        await rename(tmp, file);
      } finally {
        await rm(tmp, { force: true }).catch(() => {});
      }
    }
    connection = next;
  }

  function status(): CodeupStatus {
    return connection ? { state: connection.token ? 'connected' : 'reconnect', account: connection.account } : { state: 'disconnected' };
  }

  async function get(path: string, token: string, checkingAccess = false) {
    const unavailable = new CodeupError('unavailable', 502);
    let response;
    try {
      response = await fetcher(api + path, { headers: { Accept: 'application/json', 'x-yunxiao-token': token },
        redirect: 'error', signal: AbortSignal.timeout(10_000) });
    } catch { throw unavailable; }
    if ([401, 403].includes(response.status) || checkingAccess && [400, 404].includes(response.status)) {
      await response.body?.cancel().catch(() => {});
      throw new CodeupError('reconnect', 403);
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw unavailable;
    }
    try { return { body: await response.json() as unknown, headers: response.headers }; } catch { throw unavailable; }
  }

  async function changes(current: Connection & { token: string }, view: CodeupView, page: number, checkingAccess = false): Promise<CodeupChanges> {
    const query = new URLSearchParams({ page: String(page), perPage: String(pageSize), state: 'opened', orderBy: 'updated_at', sort: 'desc',
      [view === 'review' ? 'reviewerIds' : 'authorIds']: current.userId });
    const path = '/codeup/organizations/' + current.account.organizationId + '/changeRequests?' + query;
    const { body, headers } = await get(path, current.token, checkingAccess);
    if (!Array.isArray(body)) throw new CodeupError('unavailable', 502);
    const next = Number(headers.get('x-next-page'));
    const hasNext = next === page + 1 || Number(headers.get('x-total-pages')) > page;
    const items = body.slice(0, pageSize).map(value => normalize(value, view, current.userId))
      .filter((value): value is CodeupChange => value !== undefined);
    return { items, ...(hasNext && validPage(page + 1) ? { nextPage: page + 1 } : {}) };
  }

  function json(response: ServerResponse, statusCode: number, body: object) {
    response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
  }

  return async (request: IncomingMessage, response: ServerResponse, url: URL, path: string) => {
    try {
      if (path === '/api/codeup/status' && request.method === 'GET') { json(response, 200, status()); return; }
      if (path === '/api/codeup/connection' && request.method === 'DELETE') {
        await update(() => save(null));
        json(response, 200, status()); return;
      }
      if (path === '/api/codeup/connection' && request.method === 'POST') {
        const { organizationId, token } = await credentials(request);
        await update(async () => {
          try {
            const profile = record((await get('/platform/user', token, true)).body);
            const userId = text(profile.id).slice(0, 128);
            if (!/^[a-zA-Z0-9_-]+$/.test(userId)) throw new CodeupError('unavailable', 502);
            const account = { organizationId, name: (text(profile.name) || text(profile.nickName) || text(profile.username) || userId).slice(0, 180) };
            const next = { account, userId, token };
            await changes(next, 'review', 1, true);
            await save(next);
          } catch (error) {
            if (error instanceof CodeupError && error.kind === 'reconnect') throw new CodeupError('invalid-connection', 403);
            throw error;
          }
        });
        json(response, 200, status()); return;
      }
      if (path === '/api/codeup/changes' && request.method === 'GET') {
        const view = url.searchParams.get('view') || 'review';
        const page = Number(url.searchParams.get('page') ?? 1);
        if ((view !== 'review' && view !== 'opened') || !validPage(page)) throw new CodeupError('invalid-page', 400);
        const current = connection;
        if (!current) throw new CodeupError('not-connected', 409);
        if (!current.token) throw new CodeupError('reconnect', 403);
        let result;
        try { result = await changes({ ...current, token: current.token }, view, page); }
        catch (error) {
          if (error instanceof CodeupError && error.kind === 'reconnect') {
            await update(async () => { if (connection === current) await save({ ...current, token: null }); });
          }
          throw error;
        }
        if (connection !== current) throw new CodeupError('unavailable', 502);
        json(response, 200, result); return;
      }
      response.writeHead(404).end();
    } catch (error) {
      const failure = error instanceof CodeupError ? error : new CodeupError('unavailable', 502);
      json(response, failure.status, { error: failure.kind });
    }
  };
}
