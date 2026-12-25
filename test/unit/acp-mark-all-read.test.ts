import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { AppServerThread, ThreadLineageRef } from '@agent-yard/protocol';
import type { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';
import { AcpStore, type AcpSessionMetadata } from '../../packages/host-server/src/features/acp/acp-store.ts';
import { AcpHarnessRegistry } from '../../packages/host-server/src/features/acp/acp-registry.ts';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { handleAcpHttp } from '../../packages/host-server/src/features/acp/acp-routes.ts';
import { ThreadLineageStore } from '../../packages/host-server/src/features/sidebar/thread-lineage-store.ts';
import { createYardMcpHost } from '../../packages/host-server/src/tools/yard-mcp-host.ts';
import { markAllAcpSessionsRead } from '../../packages/web-ui/src/features/acp/acp-client.ts';

const UPDATED_AT = '2026-12-25T12:00:00.000Z';
const LAST_READ_AT = '2026-12-25T11:00:00.000Z';

function ref(engine: ThreadLineageRef['engine'], id: string, hostId = 'local'): ThreadLineageRef {
  return { engine, hostId, id };
}

function seedUnread(
  store: AcpStore,
  sessionId: string,
  patch: Partial<Omit<AcpSessionMetadata, 'sessionId'>> = {},
) {
  store.upsert(sessionId, {
    harnessId: 'antigravity',
    cwd: '/workspace',
    title: sessionId,
    updatedAt: UPDATED_AT,
    lastReadAt: LAST_READ_AT,
    manualUnread: true,
    ...patch,
  });
}

function isUnread(service: ReturnType<typeof createAcpService>, sessionId: string): boolean {
  return service.listSidebarThreads([]).threads.some(thread => thread.id === sessionId && thread.unread === true);
}

class LineageCodexConnection {
  readonly threads = new Map<string, AppServerThread>();
  private sequence = 0;

  async request<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    if (method === 'thread/start') {
      const id = `codex-child-${++this.sequence}`;
      const thread: AppServerThread = {
        id,
        name: null,
        cwd: String(params.cwd ?? '/workspace'),
        turns: [],
        status: { type: 'idle' },
      };
      this.threads.set(id, thread);
      return { thread } as T;
    }
    if (method === 'thread/name/set') {
      const thread = this.threads.get(String(params.threadId));
      if (thread) thread.name = String(params.name);
      return {} as T;
    }
    if (method === 'thread/read') {
      const thread = this.threads.get(String(params.threadId));
      if (!thread) throw new Error('Thread not found');
      return { thread } as T;
    }
    if (method === 'turn/start') return { turn: { id: `turn-${++this.sequence}` } } as T;
    if (method === 'thread/list') return { data: [...this.threads.values()] } as T;
    return {} as T;
  }
}

test('AcpService.markSessionsRead is subset-scoped, skips archived/sidechat, and emits one sidebar change', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-read-service-'));

  const store = new AcpStore(dir);
  seedUnread(store, 's1');
  seedUnread(store, 's2');
  seedUnread(store, 'sArch', { archived: true });
  seedUnread(store, 'sSide', { sidechat: true });
  store.upsert('sRead', {
    harnessId: 'antigravity',
    cwd: '/workspace',
    updatedAt: UPDATED_AT,
    lastReadAt: UPDATED_AT,
    manualUnread: false,
  });

  const service = createAcpService({
    store,
    defaultCwd: '/workspace',
    bin: process.execPath,
    args: ['-e', ''],
  });
  const events: string[] = [];
  const unsubscribe = service.onChange(event => {
    if (event.kind === 'sidebar') events.push(event.kind);
  });
  t.after(async () => {
    unsubscribe();
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });

  assert.deepEqual(service.markSessionsRead([]), []);
  assert.equal(isUnread(service, 's1'), true);
  assert.equal(events.length, 0);

  assert.deepEqual(service.markSessionsRead(['s1', 'sArch', 'sSide', 'sRead', 's1']), ['s1']);
  assert.equal(store.get('s1')?.manualUnread, false);
  assert.equal(store.get('s1')?.lastReadAt, UPDATED_AT);
  assert.equal(store.get('sArch')?.manualUnread, true);
  assert.equal(store.get('sSide')?.manualUnread, true);
  assert.equal(store.get('sRead')?.manualUnread, false);
  assert.equal(events.length, 1);

  assert.deepEqual(service.markSessionsRead(['s1', 'sRead']), []);
  assert.equal(events.length, 1);
});

test('POST /api/acp/sessions/read-all preserves empty-array semantics and updates only eligible sessions', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-read-route-'));

  const registry = new AcpHarnessRegistry({
    dataDir: dir,
    defaultCwd: '/workspace',
    env: { PATH: '', AGENTS_ACP_BIN: process.execPath },
    harnesses: [{
      id: 'antigravity',
      label: 'Fixture ACP',
      bin: process.execPath,
      args: ['-e', ''],
      enabled: true,
    }],
  });
  seedUnread(registry.store, 's1');
  seedUnread(registry.store, 's2');
  seedUnread(registry.store, 's3');
  seedUnread(registry.store, 'sArch', { archived: true });
  seedUnread(registry.store, 'sSide', { sidechat: true });
  registry.store.upsert('sRead', {
    harnessId: 'antigravity',
    cwd: '/workspace',
    updatedAt: UPDATED_AT,
    lastReadAt: UPDATED_AT,
    manualUnread: false,
  });

  const events: string[] = [];
  const unsubscribe = registry.onChange(event => {
    if (event.kind === 'sidebar') events.push(event.kind);
  });
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? '127.0.0.1'}`);
    void handleAcpHttp(registry, request, response, url, url.pathname);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  t.after(async () => {
    unsubscribe();
    await new Promise<void>(resolve => server.close(() => resolve()));
    await registry.close();
    await rm(dir, { recursive: true, force: true });
  });
  const address = server.address() as AddressInfo;
  const endpoint = `http://127.0.0.1:${address.port}/api/acp/sessions/read-all`;

  async function post(body?: Record<string, unknown>, query = '') {
    const response = await fetch(endpoint + query, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: response.status,
      body: await response.json() as { updated: number; sessionIds: string[] },
    };
  }

  assert.deepEqual((await post({ sessionIds: [] })).body, { updated: 0, sessionIds: [] });
  assert.equal(registry.store.get('s1')?.manualUnread, true);
  assert.equal(events.length, 0);

  assert.deepEqual(
    (await post({ sessionIds: ['s1', 'sArch', 'sRead'] })).body,
    { updated: 1, sessionIds: ['s1'] },
  );
  assert.equal(registry.store.get('s1')?.manualUnread, false);
  assert.equal(registry.store.get('sArch')?.manualUnread, true);
  assert.equal(registry.store.get('sRead')?.manualUnread, false);
  assert.equal(events.length, 1);

  assert.deepEqual((await post({})).body, { updated: 2, sessionIds: ['s2', 's3'] });
  assert.equal(registry.store.get('s2')?.manualUnread, false);
  assert.equal(registry.store.get('s3')?.manualUnread, false);
  assert.equal(registry.store.get('sArch')?.manualUnread, true);
  assert.equal(registry.store.get('sSide')?.manualUnread, true);
  assert.equal(events.length, 2);

  // Query harness selection is accepted without turning an omitted body into
  // an empty-array request.
  assert.equal((await post(undefined, '?harnessId=antigravity')).status, 200);
});

test('markAllAcpSessionsRead serializes an empty subset and harnessId exactly', async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  globalThis.fetch = async (input, init) => {
    calls.push({ input, init });
    return new Response(JSON.stringify({ updated: 0, sessionIds: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  try {
    assert.deepEqual(
      await markAllAcpSessionsRead({ sessionIds: [], harnessId: 'other' }),
      { updated: 0, sessionIds: [] },
    );
    assert.equal(calls.length, 1);
    assert.equal(String(calls[0]!.input), '/api/acp/sessions/read-all');
    assert.equal(calls[0]!.init?.method, 'POST');
    assert.deepEqual(JSON.parse(String(calls[0]!.init?.body)), { sessionIds: [], harnessId: 'other' });

    await markAllAcpSessionsRead();
    assert.deepEqual(JSON.parse(String(calls[1]!.init?.body)), {});
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('yard_create_thread infers an ACP explicit parent when parentHarness is omitted', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-explicit-parent-'));

  const store = new AcpStore(dir);
  store.upsert('acp-parent-1', {
    harnessId: 'antigravity',
    cwd: '/workspace',
    title: 'ACP parent',
    updatedAt: UPDATED_AT,
  });
  const acp = createAcpService({
    store,
    defaultCwd: '/workspace',
    bin: process.execPath,
    args: ['-e', ''],
  });
  const lineageStore = new ThreadLineageStore(dir);
  const codex = new LineageCodexConnection();
  const host = await createYardMcpHost({
    socketPath: join(dir, 'yard-mcp.sock'),
    stdioEntryPath: join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts'),
    defaultWorkspace: '/workspace',
    acp,
    listProjects: async () => [{
      projectId: 'project-1',
      projectKind: 'local',
      label: 'Fixture',
      path: '/workspace',
      hostId: 'local',
      hostDisplayName: null,
    }],
    localProjectRoots: () => [{ id: 'project-1', roots: ['/workspace'] }],
    hostIds: () => ['local'],
    connectionFor: async () => codex as unknown as CodexConnection,
    configFor: () => ({}),
    setMembership: async () => {},
    lineageStore,
  });
  t.after(async () => {
    await host.close();
    await acp.close();
    await rm(dir, { recursive: true, force: true });
  });

  await host.callTool(
    'yard_create_thread',
    {
      harness: 'codex',
      projectId: 'project-1',
      prompt: 'child with an ACP parent',
      parentThreadId: 'acp-parent-1',
    },
    undefined,
    new AbortController().signal,
  );

  assert.deepEqual(
    lineageStore.parentOf(ref('codex', 'codex-child-1')),
    ref('acp', 'acp-parent-1'),
  );
});
