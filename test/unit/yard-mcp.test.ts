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
import { createYardMcpHost } from '../../packages/host-server/src/tools/yard-mcp-host.ts';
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
    const toolNames = ((listed.result as { tools: Array<{ name: string }> }).tools).map(t => t.name);
    assert.deepEqual(toolNames, [
      'yard_list_projects',
      'yard_list_threads',
      'yard_create_thread',
      'yard_send_message',
      'yard_wait_threads',
      'yard_read_thread',
    ]);

    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await client.rpc('tools/call', { name, arguments: args });
      const body = res.result as { content: Array<{ text: string }>; isError?: boolean };
      return { isError: !!body.isError, text: body.content[0]?.text ?? '', data: body.isError ? null : JSON.parse(body.content[0]!.text) };
    };

    // 1. Projects list shows engine availability
    const projRes = await call('yard_list_projects');
    assert.equal(projRes.isError, false);
    assert.deepEqual(projRes.data.projects[0].engines, ['codex', 'acp']);
    assert.deepEqual(projRes.data.projects[1].engines, ['codex']);

    // 2. Reject ACP on remote project
    const badRemote = await call('yard_create_thread', { engine: 'acp', projectId: 'proj-remote', prompt: 'hi' });
    assert.equal(badRemote.isError, true);
    assert.match(badRemote.text, /only supported on local projects/);

    // 3. Create & wait on an ACP thread
    const acpCreated = await call('yard_create_thread', {
      engine: 'acp', projectId: 'proj-local', prompt: 'Hello AGY', title: 'AGY Child', wait: true,
    });
    assert.equal(acpCreated.isError, false);
    assert.equal(acpCreated.data.status, 'completed');
    assert.equal(acpCreated.data.reply, 'ACP reply: Hello AGY');
    assert.equal(acpCreated.data.route, '/acp/' + encodeURIComponent(acpCreated.data.threadId));

    // 4. Create & wait on a Codex thread
    const codexCreated = await call('yard_create_thread', {
      engine: 'codex', projectId: 'proj-local', prompt: 'Hello Codex', title: 'Codex Child', wait: true,
    });
    assert.equal(codexCreated.isError, false);
    assert.equal(codexCreated.data.status, 'completed');
    assert.equal(codexCreated.data.reply, 'Codex reply: Hello Codex');

    // 5. List threads shows both engines
    const threadsRes = await call('yard_list_threads', { projectId: 'proj-local' });
    const engines = new Set(threadsRes.data.threads.map((t: { engine: string }) => t.engine));
    assert.ok(engines.has('acp'));
    assert.ok(engines.has('codex'));

    // 6. Early return on awaiting_permission + follow-up read after approval
    const permThread = await call('yard_create_thread', {
      engine: 'acp', projectId: 'proj-local', prompt: 'NEED_PERM please run', wait: true, timeoutMs: 5000,
    });
    assert.equal(permThread.isError, false);
    assert.equal(permThread.data.status, 'awaiting_permission');
    assert.equal(permThread.data.pendingPermissions[0].title, 'Run shell command');

    // Approve permission in Yard and wait for completion
    acp.respondPermission(permThread.data.threadId, permThread.data.pendingPermissions[0].requestId, 'allow');
    const waited = await call('yard_wait_threads', {
      targets: [{ engine: 'acp', threadId: permThread.data.threadId }],
      timeoutMs: 5000,
    });
    assert.equal(waited.isError, false);
    assert.equal(waited.data.results[0].status, 'completed');
    assert.equal(waited.data.results[0].reply, 'Approved and completed!');

    // 7. Read both ACP and Codex threads
    const readAcp = await call('yard_read_thread', { engine: 'acp', threadId: permThread.data.threadId });
    assert.equal(readAcp.data.turns[0].assistant, 'Approved and completed!');
    const readCodex = await call('yard_read_thread', { engine: 'codex', threadId: codexCreated.data.threadId });
    assert.equal(readCodex.data.turns[0].assistant, 'Codex reply: Hello Codex');

    // 8. Self-call & ancestor cycle guard
    const selfCall = await call('yard_send_message', { engine: 'codex', threadId: 'caller-root', prompt: 'loop!' });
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
        arguments: { engine: 'codex', threadId: 'caller-root', prompt: 'ancestor loop!' },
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
