import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { CodeupAccount, CodeupChange, CodeupChangeDetail, CodeupChangeFile, CodeupChangeFiles, CodeupChanges, CodeupStateFilter, CodeupStatus, CodeupView } from '../../lib/codeup.ts';
import { IntegrationReadCache } from './integration-read-cache.ts';
import { record } from './protocol.ts';

const api = 'https://openapi-rdc.aliyuncs.com/oapi/v1';
const pageSize = 20;
const maxBodySize = 8192;
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const validOrganization = (value: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validToken = (value: string) => /^[!-~]{1,2048}$/.test(value);
const validPage = (value: number) => Number.isSafeInteger(value) && value >= 1;
const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
const flag = (value: unknown) => value === true || value === 'true';

interface Connection {
  account: CodeupAccount;
  userId: string;
  token: string | null;
}
type ActiveConnection = Connection & { token: string };

class CodeupError extends Error {
  readonly kind: 'invalid-connection' | 'invalid-page' | 'invalid-change' | 'not-connected' | 'reconnect' | 'change-unavailable' | 'unavailable';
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
  if (!title || typeof value.projectId !== 'number' || !validPage(value.projectId) ||
    typeof value.localId !== 'number' || !validPage(value.localId)) return;
  const author = record(value.author);
  const state = text(value.state).slice(0, 64);
  const ended = state === 'CLOSED' || state === 'MERGED';
  if (view !== 'all' && ended) return;
  const draft = !ended && (value.workInProgress === true || state === 'UNDER_DEV');
  if (view === 'review') {
    const reviewers = Array.isArray(value.reviewers) ? value.reviewers.map(record) : [];
    const reviewer = reviewers.find(reviewer => reviewer.userId === userId);
    if (draft || !reviewer || reviewer.hasReviewed === true ||
      reviewer.reviewOpinionStatus === 'PASS' || reviewer.reviewOpinionStatus === 'NOT_PASS') return;
  } else if (view === 'opened' && author.userId !== userId) return;
  const url = changeLink(value.detailUrl) ?? changeLink(value.webUrl);
  let repository = 'Repository #' + value.projectId;
  const path = url?.pathname.match(/^\/(.+)\/(?:change|merge_request|merge_requests)\/[^/]+\/?$/)?.[1];
  if (path) {
    try { repository = decodeURIComponent(path).slice(0, 240); } catch {}
  }
  return { id: value.projectId + ':' + value.localId, title, repository,
    source: text(value.sourceBranch).slice(0, 240), target: text(value.targetBranch).slice(0, 240),
    author: (text(author.name) || text(author.username)).slice(0, 180), updatedAt: text(value.updatedAt).slice(0, 60),
    state, draft, ...(url ? { url: url.href } : {}) };
}

function changeDetail(body: unknown): CodeupChangeDetail {
  const value = record(body);
  if (!text(value.title)) throw new CodeupError('unavailable', 502);
  const reviewers = (Array.isArray(value.reviewers) ? value.reviewers : []).slice(0, 100).flatMap((item): CodeupChangeDetail['reviewers'] => {
    const reviewer = record(item);
    const name = (text(reviewer.name) || text(reviewer.username)).slice(0, 180);
    if (!name) return [];
    return [{ name, status: reviewer.reviewOpinionStatus === 'PASS' ? 'approved'
      : reviewer.reviewOpinionStatus === 'NOT_PASS' ? 'not-approved' : reviewer.hasReviewed === true ? 'reviewed' : 'pending' }];
  });
  return { description: text(value.description).slice(0, 16_000), status: text(value.status),
    conflictStatus: text(value.conflictCheckStatus), requirementsPass: typeof value.allRequirementsPass === 'boolean' ? value.allRequirementsPass : undefined,
    reviewers, totalComments: count(value.totalCommentCount), unresolvedComments: count(value.unResolvedCommentCount) };
}

function changeFiles(body: unknown): CodeupChangeFiles {
  const value = record(body);
  if (!Array.isArray(value.changedTreeItems)) throw new CodeupError('unavailable', 502);
  const files = value.changedTreeItems.slice(0, 200).flatMap((item): CodeupChangeFile[] => {
    const file = record(item);
    const oldPath = text(file.oldPath).slice(0, 2048), newPath = text(file.newPath).slice(0, 2048);
    const kind = flag(file.deletedFile) ? 'deleted' : flag(file.newFile) ? 'added' : flag(file.renamedFile) ? 'renamed' : 'modified';
    const path = (kind === 'deleted' ? oldPath || newPath : newPath || oldPath);
    return path ? [{ path, previousPath: kind === 'renamed' && oldPath !== path ? oldPath || undefined : undefined, kind,
      binary: file.isBinary === true, additions: count(file.addLines), deletions: count(file.delLines) }] : [];
  });
  return { files, total: count(value.count) ?? value.changedTreeItems.length, additions: count(value.totalAddLines), deletions: count(value.totalDelLines) };
}

function comparison(patches: unknown) {
  if (!Array.isArray(patches)) throw new CodeupError('unavailable', 502);
  const latest = new Map<string, { id: string; version: number }>();
  for (const item of patches) {
    const patch = record(item);
    const type = text(patch.relatedMergeItemType), id = text(patch.patchSetBizId), version = count(patch.versionNo);
    if ((type === 'MERGE_TARGET' || type === 'MERGE_SOURCE') && id && id.length <= 128 && version !== undefined &&
      version > (latest.get(type)?.version ?? -1)) latest.set(type, { id, version });
  }
  const fromPatchSetId = latest.get('MERGE_TARGET')?.id, toPatchSetId = latest.get('MERGE_SOURCE')?.id;
  return fromPatchSetId && toPatchSetId ? new URLSearchParams({ fromPatchSetId, toPatchSetId }) : undefined;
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

export async function createCodeup({ dataDir, fetch: fetcher = fetch, now = Date.now }: { dataDir: string; fetch?: typeof fetch; now?: () => number }) {
  const file = join(dataDir, 'codeup-connection.json');
  const lists = new IntegrationReadCache<CodeupChanges>(32, 20_000, now);
  let connection: Connection | null = null;
  let rejected: Connection | undefined;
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
    rejected = undefined;
    lists.clear();
  }

  function status(): CodeupStatus {
    return connection ? { state: connection.token && connection !== rejected ? 'connected' : 'reconnect', account: connection.account } : { state: 'disconnected' };
  }

  async function get(path: string, token: string, scope: 'list' | 'connect' | 'change' = 'list') {
    const unavailable = new CodeupError('unavailable', 502);
    let response;
    try {
      response = await fetcher(api + path, { headers: { Accept: 'application/json', 'x-yunxiao-token': token },
        redirect: 'error', signal: AbortSignal.timeout(10_000) });
    } catch { throw unavailable; }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      // Repository-level denial should not invalidate an organization token.
      if (scope === 'change' && [403, 404].includes(response.status)) throw new CodeupError('change-unavailable', response.status);
      if ([401, 403].includes(response.status) || scope === 'connect' && [400, 404].includes(response.status)) throw new CodeupError('reconnect', 403);
      throw unavailable;
    }
    try { return { body: await response.json() as unknown, headers: response.headers }; } catch { throw unavailable; }
  }

  const organizationPath = (current: Connection) => '/codeup/organizations/' + current.account.organizationId;

  async function changes(current: ActiveConnection, view: CodeupView, page: number, state?: CodeupStateFilter, checkingAccess = false): Promise<CodeupChanges> {
    const query = new URLSearchParams({ page: String(page), perPage: String(pageSize), orderBy: 'updated_at', sort: 'desc' });
    const filter = view === 'all' ? state : 'opened';
    if (filter) query.set('state', filter);
    if (view !== 'all') query.set(view === 'review' ? 'reviewerIds' : 'authorIds', current.userId);
    const path = organizationPath(current) + '/changeRequests?' + query;
    const { body, headers } = await get(path, current.token, checkingAccess ? 'connect' : 'list');
    if (!Array.isArray(body)) throw new CodeupError('unavailable', 502);
    const next = Number(headers.get('x-next-page'));
    const hasNext = next === page + 1 || Number(headers.get('x-total-pages')) > page;
    const items = body.slice(0, pageSize).map(value => normalize(value, view, current.userId))
      .filter((value): value is CodeupChange => value !== undefined);
    return { items, ...(hasNext && validPage(page + 1) ? { nextPage: page + 1 } : {}) };
  }

  async function readConnected<T>(read: (current: ActiveConnection) => Promise<T>) {
    const current = connection;
    if (!current) throw new CodeupError('not-connected', 409);
    if (!current.token || current === rejected) throw new CodeupError('reconnect', 403);
    let result;
    try { result = await read({ ...current, token: current.token }); }
    catch (error) {
      if (error instanceof CodeupError && error.kind === 'reconnect' && connection === current && current !== rejected) {
        rejected = current;
        lists.clear();
        await update(async () => { if (connection === current) await save({ ...current, token: null }); });
      }
      throw error;
    }
    if (connection !== current) throw new CodeupError('unavailable', 502);
    if (current === rejected) throw new CodeupError('reconnect', 403);
    return result;
  }

  function json(response: ServerResponse, statusCode: number, body: object) {
    response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(body));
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
            const profile = record((await get('/platform/user', token, 'connect')).body);
            const userId = text(profile.id).slice(0, 128);
            if (!/^[a-zA-Z0-9_-]+$/.test(userId)) throw new CodeupError('unavailable', 502);
            const account = { organizationId, name: (text(profile.name) || text(profile.nickName) || text(profile.username) || userId).slice(0, 180) };
            const next = { account, userId, token };
            await changes(next, 'all', 1, undefined, true);
            await save(next);
          } catch (error) {
            if (error instanceof CodeupError && error.kind === 'reconnect') throw new CodeupError('invalid-connection', 403);
            throw error;
          }
        });
        json(response, 200, status()); return;
      }
      if (path === '/api/codeup/changes' && request.method === 'GET') {
        const view = url.searchParams.get('view') ?? 'all';
        const page = Number(url.searchParams.get('page') ?? 1);
        const state = url.searchParams.get('state');
        if ((view !== 'all' && view !== 'review' && view !== 'opened') || !validPage(page) ||
          (state !== null && (view !== 'all' || (state !== 'opened' && state !== 'merged' && state !== 'closed')))) {
          throw new CodeupError('invalid-page', 400);
        }
        const key = JSON.stringify([view, page, state]);
        json(response, 200, await readConnected(current =>
          lists.read(key, url.searchParams.get('fresh') === '1', () => changes(current, view, page, state ?? undefined)))); return;
      }
      if ((path === '/api/codeup/change' || path === '/api/codeup/change/files') && request.method === 'GET') {
        const ids = /^([1-9]\d{0,15}):([1-9]\d{0,15})$/.exec(url.searchParams.get('id') ?? '');
        if (!ids || !validPage(Number(ids[1])) || !validPage(Number(ids[2]))) throw new CodeupError('invalid-change', 400);
        const result = await readConnected(async current => {
          const endpoint = organizationPath(current) + '/repositories/' + ids[1] + '/changeRequests/' + ids[2];
          const read = async (suffix: string) => (await get(endpoint + suffix, current.token, 'change')).body;
          if (path === '/api/codeup/change') return changeDetail(await read(''));
          const query = comparison(await read('/diffs/patches'));
          return { comparison: query ? changeFiles(await read('/diffs/changeTree?' + query)) : null };
        });
        json(response, 200, result); return;
      }
      response.writeHead(404).end();
    } catch (error) {
      const failure = error instanceof CodeupError ? error : new CodeupError('unavailable', 502);
      json(response, failure.status, { error: failure.kind });
    }
  };
}
