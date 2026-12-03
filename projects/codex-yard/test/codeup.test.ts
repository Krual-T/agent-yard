import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createCodeup } from '../src/native/codeup.ts';

test('Codeup validates and privately persists a read-only PAT, filters changes and recovers from revocation', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-codeup-test-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const stored = join(dataDir, 'codeup-connection.json');
  let calls = 0;
  let resultStatus = 200;
  const provider: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const token = new Headers(init?.headers).get('x-yunxiao-token');
    calls++;
    assert.equal(url.origin, 'https://openapi-rdc.aliyuncs.com');
    assert.equal(init?.method ?? 'GET', 'GET');
    assert.equal(init?.redirect, 'error');
    if (token !== 'pt-fixture') return Response.json({ error: token }, { status: 401 });
    if (url.pathname === '/oapi/v1/platform/user') return Response.json({ id: 'codeup-test-user', name: 'Test Account', email: 'private@example.com' });
    assert.equal(url.pathname, '/oapi/v1/codeup/organizations/test-organization/changeRequests');
    if (resultStatus !== 200) return new Response('temporary provider response', { status: resultStatus });
    assert.equal(url.searchParams.get('perPage'), '20');
    assert.equal(url.searchParams.get('state'), 'opened');
    assert.equal(url.searchParams.get('orderBy'), 'updated_at');
    assert.equal(url.searchParams.get('sort'), 'desc');
    const base = { localId: 37, projectId: 3, title: 'Improve keyboard shortcuts', author: { name: 'Reviewer colleague', userId: 'someone-else' },
      sourceBranch: 'work/shortcuts', targetBranch: 'main', updatedAt: '2026-12-04T08:00:00Z',
      detailUrl: 'https://codeup.aliyun.com/test-organization/yard/change/37', state: 'UNDER_REVIEW',
      reviewers: [{ userId: 'codeup-test-user', hasReviewed: false, hasCommented: true }] };
    if (url.searchParams.get('authorIds')) {
      assert.equal(url.searchParams.get('authorIds'), 'codeup-test-user');
      assert.equal(url.searchParams.has('reviewerIds'), false);
      return Response.json([{ ...base, localId: 38, author: { userId: 'codeup-test-user', name: 'Test Account' },
        detailUrl: 'javascript:alert(1)', webUrl: 'https://codeup.aliyun.com.other.example/change/38', workInProgress: true }, base]);
    }
    assert.equal(url.searchParams.get('reviewerIds'), 'codeup-test-user');
    const items = [
      { ...base, localId: 1, reviewers: [{ userId: 'codeup-test-user', reviewOpinionStatus: 'NOT_PASS' }] },
      { ...base, localId: 2, reviewers: [{ userId: 'codeup-test-user', hasReviewed: true }] },
      { ...base, localId: 3, reviewers: [{ userId: 'someone-else' }] },
      { ...base, localId: 4, workInProgress: true },
    ];
    return url.searchParams.get('page') === '1' ? Response.json(items, { headers: { 'x-next-page': '2' } }) : Response.json([base]);
  };
  let handle = await createCodeup({ dataDir, fetch: provider });
  const server = createServer((request, response) => {
    const url = new URL(request.url!, 'http://localhost');
    void handle(request, response, url, url.pathname);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const api = 'http://127.0.0.1:' + address.port + '/api/codeup/';
  const request = (path: string, init?: RequestInit) => fetch(api + path, init);
  const bind = (organizationId: string, token: string) => request('connection', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ organizationId, token }) });
  const disconnected = { state: 'disconnected' };
  const account = { organizationId: 'test-organization', name: 'Test Account' };
  const connected = { state: 'connected', account };

  assert.deepEqual(await (await request('status')).json(), disconnected);
  assert.equal((await request('changes')).status, 409);
  assert.equal((await bind('../other-path', 'pt-fixture')).status, 400);
  assert.equal((await bind('test-organization', 'z'.repeat(8192))).status, 400);
  assert.equal(calls, 0);
  assert.equal((await bind('test-organization', 'invalid-fixture')).status, 403);
  await assert.rejects(stat(stored), { code: 'ENOENT' });
  assert.deepEqual(await (await bind('test-organization', 'pt-fixture')).json(), connected);
  assert.equal((await stat(stored)).mode & 0o777, 0o600);

  handle = await createCodeup({ dataDir, fetch: provider });
  assert.deepEqual(await (await request('status')).json(), connected);
  assert.deepEqual(await (await request('changes?view=review')).json(), { items: [], nextPage: 2 });
  assert.deepEqual(await (await request('changes?view=review&page=2')).json(), { items: [{
    id: '3:37', title: 'Improve keyboard shortcuts', repository: 'test-organization/yard',
    source: 'work/shortcuts', target: 'main', author: 'Reviewer colleague', updatedAt: '2026-12-04T08:00:00Z', draft: false,
    url: 'https://codeup.aliyun.com/test-organization/yard/change/37',
  }] });
  const opened = await (await request('changes?view=opened')).json();
  assert.equal(opened.items.length, 1);
  assert.equal(opened.items[0].draft, true);
  assert.equal(opened.items[0].url, undefined);
  assert.equal((await request('changes?view=review&page=-1')).status, 400);
  assert.equal((await request('changes?view=unknown')).status, 400);

  resultStatus = 503;
  assert.equal((await request('changes')).status, 502);
  assert.deepEqual(await (await request('status')).json(), connected);
  resultStatus = 403;
  assert.deepEqual(await (await request('changes')).json(), { error: 'reconnect' });
  assert.deepEqual(await (await request('status')).json(), { state: 'reconnect', account });
  assert.equal(JSON.parse(await readFile(stored, 'utf8')).token, null);
  resultStatus = 200;
  assert.deepEqual(await (await bind('test-organization', 'pt-fixture')).json(), connected);
  assert.deepEqual(await (await request('connection', { method: 'DELETE' })).json(), disconnected);
  await assert.rejects(stat(stored), { code: 'ENOENT' });
});
