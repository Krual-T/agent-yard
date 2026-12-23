import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';
import type { AppServerThread } from '@agent-yard/protocol';
import type { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { createYardMcpHost, normalizeHarnessInput } from '../../packages/host-server/src/tools/yard-mcp-host.ts';
import { resolveYardMcpSocket } from '../../packages/host-server/src/tools/yard-mcp-stdio.ts';

const fakeAcpScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let counter = 0;
const pending = new Map();
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock ACP', version: '1.0' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    const sid = 'acp-' + (++counter);
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: sid,
      models: { currentModelId: 'neon', availableModels: [{ modelId: 'neon', name: 'Neon' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/prompt') {
    const sid = msg.params.sessionId;
    const text = msg.params.prompt[0].text;
    if (text.includes('NEED_PERM')) {
      pending.set('perm-' + sid, { rpcId: msg.id, sid });
      send({ jsonrpc: '2.0', id: 'perm-' + sid, method: 'session/request_permission', params: {
        sessionId: sid,
        toolCall: { toolCallId: 'tc-perm', title: 'Run shell command', kind: 'execute' },
        options: [{ optionId: 'allow', name: 'Allow once', kind: 'allow_once' }],
      } });
      return;
    }
    send({ jsonrpc: '2.0', method: 'session/update', params: {
      sessionId: sid,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'ACP reply: ' + text } },
    } });
    send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
  } else if (msg.id && pending.has(msg.id)) {
    const info = pending.get(msg.id);
    pending.delete(msg.id);
    send({ jsonrpc: '2.0', method: 'session/update', params: {
      sessionId: info.sid,
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Approved and completed!' } },
    } });
    send({ jsonrpc: '2.0', id: info.rpcId, result: { stopReason: 'end_turn' } });
  }
});
`;

class FakeCodexConnection extends EventEmitter {
  threads = new Map<string, AppServerThread & { updatedAt?: number }>();
  archivedActions: Array<{ method: string; threadId: string }> = [];
  private seq = 0;

  async request(method: string, params: Record<string, unknown> = {}) {
    if (method === 'thread/list') {
      return { data: [...this.threads.values()] };
    }
    if (method === 'thread/start') {
      const id = `codex-${++this.seq}`;
      const thread: AppServerThread & { updatedAt?: number } = {
        id,
        name: null,
        preview: '',
        cwd: String(params.cwd ?? '/workspace'),
        projectId: typeof params.projectId === 'string' ? params.projectId : null,
        status: { type: 'idle' },
        turns: [],
        updatedAt: Math.floor(Date.now() / 1000),
      } as unknown as AppServerThread & { updatedAt?: number };
      this.threads.set(id, thread);
      return { thread };
    }
    if (method === 'thread/name/set') {
      const thread = this.threads.get(String(params.threadId));
      if (thread) thread.name = String(params.name);
      return {};
    }
    if (method === 'thread/archive' || method === 'thread/unarchive') {
      this.archivedActions.push({ method, threadId: String(params.threadId) });
      return {};
    }
    if (method === 'thread/read') {
      const thread = this.threads.get(String(params.threadId));
      if (!thread) throw new Error('Thread not found');
      return { thread };
    }
    if (method === 'turn/start') {
      const threadId = String(params.threadId);
      const thread = this.threads.get(threadId);
      if (!thread) throw new Error('Thread not found');
      const input = Array.isArray(params.input) ? params.input as Array<{ text?: string }> : [];
      const text = input.map(p => p.text ?? '').join('\n');
      thread.status = { type: 'active', activeFlags: [] } as AppServerThread['status'];
      setTimeout(() => {
        thread.turns.push({
          id: `turn-${++this.seq}`,
          status: 'completed',
          items: [
            { id: `u-${this.seq}`, type: 'userMessage', content: [{ type: 'text', text }] },
            { id: `a-${this.seq}`, type: 'agentMessage', text: `Codex reply: ${text}` },
          ],
        } as unknown as AppServerThread['turns'][number]);
        thread.status = { type: 'idle' } as AppServerThread['status'];
        thread.updatedAt = Math.floor(Date.now() / 1000);
        this.emit('message', { method: 'turn/completed', params: { threadId } });
      }, 25);
      return { turn: { id: 'turn-pending' } };
    }
    return {};
  }
}

async function spawnStdioClient(socketPath: string, extraEnv: Record<string, string> = {}) {
  const entry = join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts');
  const child = spawn(process.execPath, [entry, '--socket', socketPath], {
    env: { ...process.env, ...extraEnv },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = createInterface({ input: child.stdout });
  const pending = new Map<number, (msg: Record<string, unknown>) => void>();
  rl.on('line', line => {
    if (!line.trim()) return;
    const msg = JSON.parse(line) as Record<string, unknown>;
    if (typeof msg.id === 'number' && pending.has(msg.id)) {
      const fn = pending.get(msg.id)!;
      pending.delete(msg.id);
      fn(msg);
    }
  });
  let seq = 0;
  function rpc(method: string, params: Record<string, unknown> = {}) {
    const id = ++seq;
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`RPC timeout: ${method}`)), 10_000);
      pending.set(id, msg => { clearTimeout(timer); resolve(msg); });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }
  return {
    rpc,
    close() {
      rl.close();
      child.kill();
    },
  };
}

test('normalizeHarnessInput maps codex, agy/antigravity, and custom ACP harnesses', () => {
  assert.deepEqual(normalizeHarnessInput('codex'), { engine: 'codex', harness: 'codex' });
  assert.deepEqual(normalizeHarnessInput('agy'), { engine: 'acp', harness: 'antigravity', harnessId: 'antigravity' });
  assert.deepEqual(normalizeHarnessInput('antigravity'), { engine: 'acp', harness: 'antigravity', harnessId: 'antigravity' });
  assert.deepEqual(normalizeHarnessInput('claude-code'), { engine: 'acp', harness: 'claude-code', harnessId: 'claude-code' });
  assert.deepEqual(normalizeHarnessInput('antigravity'), { engine: 'acp', harness: 'antigravity', harnessId: 'antigravity' });
  assert.equal(normalizeHarnessInput(undefined), null);
});

test('resolveYardMcpSocket respects CLI flag > YARD_MCP_SOCKET > AGENTS_DATA_DIR', () => {
  assert.equal(resolveYardMcpSocket(['--socket', '/tmp/a.sock'], { YARD_MCP_SOCKET: '/tmp/b.sock' }), '/tmp/a.sock');
  assert.equal(resolveYardMcpSocket([], { YARD_MCP_SOCKET: '/tmp/b.sock', AGENTS_DATA_DIR: '/tmp/c' }), '/tmp/b.sock');
  assert.equal(resolveYardMcpSocket([], { AGENTS_DATA_DIR: '/tmp/c' }), '/tmp/c/yard-mcp.sock');
});

test('YardMcpHost + stdio bridge supports cross-engine Codex/ACP creation, early permission wait, reading, and cycle guard', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-'));
  const socketPath = join(dir, 'yard-mcp.sock');
  const acp = createAcpService({
    bin: process.execPath,
    args: ['-e', fakeAcpScript],
    defaultCwd: '/workspace/local-app',
    dataDir: dir,
  });
  const fakeCodex = new FakeCodexConnection();
  const projects = [
    { projectId: 'proj-local', projectKind: 'local' as const, label: 'Local App', path: '/workspace/local-app', hostId: 'local', hostDisplayName: null },
    { projectId: 'proj-remote', projectKind: 'remote' as const, label: 'Remote Lab', path: '/srv/lab', hostId: 'ssh:lab', hostDisplayName: 'Lab' },
  ];

  const codexPinned = new Set<string>();
  const host = await createYardMcpHost({
    socketPath,
    stdioEntryPath: join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts'),
    defaultWorkspace: '/workspace/local-app',
    acp,
    listProjects: async () => projects,
    localProjectRoots: () => [{ id: 'proj-local', roots: ['/workspace/local-app'] }],
    hostIds: () => ['local'],
    connectionFor: async () => fakeCodex as unknown as CodexConnection,
    configFor: async () => ({}),
    setMembership: async () => {},
    setCodexPinned: async (threadId, _hostId, pinned) => {
      if (pinned) codexPinned.add(threadId); else codexPinned.delete(threadId);
    },
  });
  acp.setMcpServersProvider(sid => host.acpMcpServers(sid));

  const client = await spawnStdioClient(socketPath, {
    YARD_CALLER_ENGINE: 'codex',
    YARD_CALLER_THREAD_ID: 'caller-root',
    YARD_CALLER_HOST_ID: 'local',
  });

  try {
    // Socket mode must be private 0600
    const info = await stat(socketPath);
    assert.equal(info.mode & 0o777, 0o600);

    // MCP initialize + tools/list
    const init = await client.rpc('initialize', { protocolVersion: '2025-03-26', clientInfo: { name: 'test', version: '1.0' } });
    assert.equal((init.result as { serverInfo: { name: string } }).serverInfo.name, 'agent-yard');
    const listed = await client.rpc('tools/list');
    const listedTools = (listed.result as { tools: Array<{ name: string; annotations?: Record<string, unknown> }> }).tools;
    const toolNames = listedTools.map(t => t.name);
    assert.deepEqual(toolNames, [
      'yard_list_projects',
      'yard_list_threads',
      'yard_create_thread',
      'yard_send_message',
      'yard_wait_threads',
      'yard_read_thread',
      'yard_manage_thread',
    ]);
    for (const name of ['yard_list_projects', 'yard_list_threads', 'yard_read_thread', 'yard_wait_threads']) {
      const tool = listedTools.find(item => item.name === name)!;
      assert.deepEqual(tool.annotations, { readOnlyHint: true, destructiveHint: false });
    }

    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await client.rpc('tools/call', { name, arguments: args });
      const body = res.result as { content: Array<{ text: string }>; isError?: boolean };
      return { isError: !!body.isError, text: body.content[0]?.text ?? '', data: body.isError ? null : JSON.parse(body.content[0]!.text) };
    };

    // 1. Projects list shows unified harness availability
    const projRes = await call('yard_list_projects');
    assert.equal(projRes.isError, false);
    assert.deepEqual(projRes.data.projects[0].harnesses, ['codex', 'antigravity']);
    assert.deepEqual(projRes.data.projects[1].harnesses, ['codex']);
    assert.deepEqual(projRes.data.harnesses.map((h: { harness: string }) => h.harness), ['codex', 'antigravity']);

    // 2. Reject ACP harness on remote project
    const badRemote = await call('yard_create_thread', { harness: 'agy', projectId: 'proj-remote', prompt: 'hi' });
    assert.equal(badRemote.isError, true);
    assert.match(badRemote.text, /only supported on local projects/);

    // 3. Create & wait on an ACP thread using alias "agy"
    const acpCreated = await call('yard_create_thread', {
      harness: 'agy', projectId: 'proj-local', prompt: 'Hello AGY', title: 'AGY Child', wait: true,
    });
    assert.equal(acpCreated.isError, false);
    assert.equal(acpCreated.data.harness, 'antigravity');
    assert.equal(acpCreated.data.status, 'completed');
    assert.equal(acpCreated.data.assistantSummary, 'ACP reply: Hello AGY');
    assert.equal(acpCreated.data.route, '/acp/' + encodeURIComponent(acpCreated.data.threadId));

    // 4. Create & wait on a Codex thread
    const codexCreated = await call('yard_create_thread', {
      harness: 'codex', projectId: 'proj-local', prompt: 'Hello Codex', title: 'Codex Child', wait: true,
    });
    assert.equal(codexCreated.isError, false);
    assert.equal(codexCreated.data.harness, 'codex');
    assert.equal(codexCreated.data.status, 'completed');
    assert.equal(codexCreated.data.assistantSummary, 'Codex reply: Hello Codex');

    // 5. List threads shows both harnesses and supports filtering by harness
    const threadsRes = await call('yard_list_threads', { projectId: 'proj-local' });
    const harnesses = new Set(threadsRes.data.threads.map((t: { harness: string }) => t.harness));
    assert.ok(harnesses.has('antigravity'));
    assert.ok(harnesses.has('codex'));
    const agyOnly = await call('yard_list_threads', { projectId: 'proj-local', harness: 'agy' });
    assert.equal(agyOnly.data.threads.every((t: { harness: string }) => t.harness === 'antigravity'), true);

    // 6. Early return on awaiting_permission + live control-plane projection.
    const permThread = await call('yard_create_thread', {
      harness: 'antigravity', projectId: 'proj-local', prompt: 'NEED_PERM please run', wait: true, timeoutMs: 5000,
    });
    assert.equal(permThread.isError, false);
    assert.equal(permThread.data.status, 'awaiting_permission');
    assert.equal(permThread.data.pendingPermission.summary, 'Run shell command');
    const liveThreads = await call('yard_list_threads', { projectId: 'proj-local', harness: 'antigravity' });
    const liveThread = liveThreads.data.threads.find((item: { threadId: string }) => item.threadId === permThread.data.threadId);
    assert.equal(liveThread.status, 'awaiting_permission');
    assert.equal(typeof liveThread.updatedAtIso, 'string');
    assert.match(liveThread.updatedAtIso, /T.*(?:Z|[+-]\d{2}:?\d{2})$/);
    assert.match(liveThread.age, /ago$/);
    assert.equal(typeof liveThread.turnCount, 'number');
    assert.equal(typeof liveThread.updatedAt, 'undefined');
    assert.equal(typeof liveThread.live.elapsedSec, 'number');
    assert.equal(liveThread.live.pendingPermission.summary, 'Run shell command');

    // Approve permission in Yard and wait for completion (omitting harness)
    acp.respondPermission(permThread.data.threadId, acp.getSession(permThread.data.threadId)!.pendingPermissions[0]!.requestId, 'allow');
    const waited = await call('yard_wait_threads', {
      targets: [{ threadId: permThread.data.threadId }],
      timeoutMs: 5000,
    });
    assert.equal(waited.isError, false);
    assert.equal(waited.data.results[0].harness, 'antigravity');
    assert.equal(waited.data.results[0].status, 'completed');
    assert.equal(waited.data.results[0].assistantSummary, 'Approved and completed!');

    // 7. Read both ACP and Codex threads (omitting harness; auto-resolved by threadId)
    const readAcp = await call('yard_read_thread', { threadId: permThread.data.threadId });
    assert.equal(readAcp.data.harness, 'antigravity');
    assert.equal(readAcp.data.totalTurns, 1);
    assert.deepEqual(readAcp.data.returnedRange, [1, 1]);
    assert.equal(readAcp.data.truncated, false);
    assert.equal(readAcp.data.turns[0].turnIndex, 1);
    assert.equal(readAcp.data.turns.at(-1).assistant, 'Approved and completed!');
    const readCodex = await call('yard_read_thread', { threadId: codexCreated.data.threadId });
    assert.equal(readCodex.data.harness, 'codex');
    assert.equal(readCodex.data.turns[0].assistant, 'Codex reply: Hello Codex');
    assert.equal(typeof readCodex.data.updatedAt, 'undefined');

    fakeCodex.threads.set('fixture-read', {
      id: 'fixture-read', name: 'Fixture Read', cwd: '/workspace/local-app', projectId: 'proj-local',
      status: { type: 'idle' }, turns: [
        { id: 'empty', status: 'completed', items: [{ id: 'placeholder', type: 'reasoning' }] },
        { id: 'valid', status: 'completed', items: [
          { id: 'user', type: 'userMessage', content: [{ type: 'text', text: 'U'.repeat(800) }] },
          { id: 'tool', type: 'commandExecution', command: 'pytest tests/citations', status: 'completed', durationMs: 18 },
          { id: 'assistant', type: 'agentMessage', text: 'worker done' },
        ] },
      ], updatedAt: Math.floor(Date.now() / 1000),
    } as unknown as AppServerThread & { updatedAt?: number });
    const compact = await call('yard_read_thread', { threadId: 'fixture-read', maxChars: 500, maxUserChars: 20, includeToolTrace: true });
    assert.equal(compact.data.totalTurns, 1);
    assert.deepEqual(compact.data.returnedRange, [1, 1]);
    assert.equal(compact.data.turns[0].userTruncated, true);
    assert.equal(compact.data.turns[0].assistant, 'worker done');
    assert.equal(compact.data.turns[0].toolTrace[0].tool, 'commandExecution');
    const assistantOnly = await call('yard_read_thread', { threadId: 'fixture-read', view: 'assistant_only' });
    assert.equal(Object.hasOwn(assistantOnly.data.turns[0], 'user'), false);
    assert.equal(assistantOnly.data.truncated, false);

    // 8. Manage thread sidebar state symmetrically across ACP & Codex
    const renameAcp = await call('yard_manage_thread', { threadId: acpCreated.data.threadId, action: 'rename', title: 'Renamed AGY' });
    assert.equal(renameAcp.isError, false);
    assert.equal(acp.getSession(acpCreated.data.threadId)?.title, 'Renamed AGY');
    const pinAcp = await call('yard_manage_thread', { threadId: acpCreated.data.threadId, action: 'pin' });
    assert.equal(pinAcp.isError, false);
    const renameCodex = await call('yard_manage_thread', { threadId: codexCreated.data.threadId, action: 'rename', title: 'Renamed Codex' });
    assert.equal(renameCodex.isError, false);
    assert.equal(fakeCodex.threads.get(codexCreated.data.threadId)?.name, 'Renamed Codex');
    const pinCodex = await call('yard_manage_thread', { threadId: codexCreated.data.threadId, action: 'pin' });
    assert.equal(pinCodex.isError, false);
    assert.equal(codexPinned.has(codexCreated.data.threadId), true);
    const archiveCodex = await call('yard_manage_thread', { threadId: codexCreated.data.threadId, action: 'archive' });
    assert.equal(archiveCodex.isError, false);
    assert.equal(fakeCodex.archivedActions[0]?.method, 'thread/archive');

    // 9. Self-call & ancestor cycle guard
    const selfCall = await call('yard_send_message', { harness: 'codex', threadId: 'caller-root', prompt: 'loop!' });
    assert.equal(selfCall.isError, true);
    assert.match(selfCall.text, /self-call guard/);

    const childClient = await spawnStdioClient(socketPath, {
      YARD_CALLER_ENGINE: 'acp',
      YARD_CALLER_THREAD_ID: acpCreated.data.threadId,
      YARD_CALLER_HOST_ID: 'local',
    });
    try {
      const cycleRes = await childClient.rpc('tools/call', {
        name: 'yard_send_message',
        arguments: { harness: 'codex', threadId: 'caller-root', prompt: 'ancestor loop!' },
      });
      const body = cycleRes.result as { content: Array<{ text: string }>; isError?: boolean };
      assert.equal(body.isError, true);
      assert.match(body.content[0]!.text, /cycle guard/);
    } finally {
      childClient.close();
    }
  } finally {
    client.close();
    await host.close();
    await acp.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('yard_list_threads uses cached ACP turnCount without loading and ACP MCP can switch to local HTTP', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-cache-'));
  const acp = createAcpService({ defaultCwd: '/workspace/local-app', dataDir: dir });
  const socketPath = join(dir, 'yard-mcp.sock');
  const host = await createYardMcpHost({
    socketPath,
    stdioEntryPath: join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts'),
    defaultWorkspace: '/workspace/local-app',
    acp,
    listProjects: async () => [{ projectId: 'proj-local', projectKind: 'local', label: 'Local', path: '/workspace/local-app', hostId: 'local', hostDisplayName: null }],
    localProjectRoots: () => [{ id: 'proj-local', roots: ['/workspace/local-app'] }],
    hostIds: () => ['local'],
    connectionFor: async () => { throw new Error('not used'); },
    configFor: async () => ({}),
    setMembership: async () => {},
  });
  let loadCount = 0;
  const originalLoad = acp.loadSession.bind(acp);
  acp.loadSession = (async (...args: Parameters<typeof acp.loadSession>) => {
    loadCount++;
    return originalLoad(...args);
  }) as typeof acp.loadSession;
  acp.store.upsert('cached-1', {
    harnessId: acp.harnessId,
    cwd: '/workspace/local-app',
    title: 'Cached session',
    projectId: 'proj-local',
    updatedAt: new Date().toISOString(),
    turnCount: 7,
  });
  const client = await spawnStdioClient(socketPath);
  try {
    await client.rpc('initialize', { protocolVersion: '2025-03-26' });
    const listed = await client.rpc('tools/call', { name: 'yard_list_threads', arguments: { projectId: 'proj-local' } });
    const body = listed.result as { content: Array<{ text: string }> };
    const data = JSON.parse(body.content[0]!.text) as { threads: Array<{ threadId: string; turnCount: number }> };
    assert.equal(loadCount, 0);
    assert.equal(data.threads.find(thread => thread.threadId === 'cached-1')?.turnCount, 7);
  } finally {
    client.close();
    await host.close();
    await acp.close();
    await rm(dir, { recursive: true, force: true });
  }

  const localDir = await mkdtemp(join(tmpdir(), 'yard-mcp-http-spec-'));
  const localAcp = createAcpService({ defaultCwd: '/workspace/local-app', dataDir: localDir });
  const makeOptions = (socket: string, localHttpUrl?: string) => ({
    socketPath: socket,
    stdioEntryPath: join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts'),
    defaultWorkspace: '/workspace/local-app',
    acp: localAcp,
    listProjects: async () => [],
    localProjectRoots: () => [],
    hostIds: () => ['local'],
    connectionFor: async () => { throw new Error('not used'); },
    configFor: async () => ({}),
    setMembership: async () => {},
    ...(localHttpUrl ? { localHttpUrl } : {}),
  });
  const stdioHost = await createYardMcpHost(makeOptions(join(localDir, 'stdio.sock')));
  const httpHost = await createYardMcpHost(makeOptions(join(localDir, 'http.sock'), 'http://127.0.0.1:18788/yard/mcp'));
  try {
    const stdioSpec = stdioHost.acpMcpServers('sid')[0];
    assert.ok(stdioSpec && !('type' in stdioSpec));
    assert.deepEqual(httpHost.acpMcpServers('sid')[0], {
      type: 'http',
      name: 'yard',
      url: 'http://127.0.0.1:18788/yard/mcp',
      headers: [
        { name: 'X-Yard-Caller-Engine', value: 'acp' },
        { name: 'X-Yard-Caller-Thread-Id', value: 'sid' },
      ],
    });

    // Codex config mirrors localHttpUrl and avoids mixing HTTP/stdio fields with existing config.toml layers.
    assert.equal('command' in stdioHost.codexConfig['mcp_servers.yard'], true);
    assert.equal('url' in stdioHost.codexConfig['mcp_servers.yard'], false);
    assert.deepEqual(httpHost.codexConfig['mcp_servers.yard'], {
      url: 'http://127.0.0.1:18788/yard/mcp',
      http_headers: { 'X-Yard-Caller-Engine': 'codex' },
      enabled: true,
      default_tools_approval_mode: 'approve',
    });
    assert.deepEqual(httpHost.codexConfigFor({ url: 'http://127.0.0.1:18788/yard/mcp' })['mcp_servers.yard'], {
      url: 'http://127.0.0.1:18788/yard/mcp',
      http_headers: { 'X-Yard-Caller-Engine': 'codex' },
      enabled: true,
      default_tools_approval_mode: 'approve',
    });
    assert.equal('command' in httpHost.codexConfigFor({ command: '/usr/local/bin/yard-mcp' })['mcp_servers.yard'], true);
    assert.equal('url' in httpHost.codexConfigFor({ command: '/usr/local/bin/yard-mcp' })['mcp_servers.yard'], false);
    assert.deepEqual(stdioHost.codexConfigFor({ url: 'http://127.0.0.1:18788/yard/mcp' })['mcp_servers.yard'], {
      http_headers: { 'X-Yard-Caller-Engine': 'codex' },
      enabled: true,
      default_tools_approval_mode: 'approve',
    });
  } finally {
    await stdioHost.close();
    await httpHost.close();
    await localAcp.close();
    await rm(localDir, { recursive: true, force: true });
  }
});
