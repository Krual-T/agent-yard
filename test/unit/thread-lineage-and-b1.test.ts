import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { AppServerThread, StartupThread, ThreadLineageRef } from '@agent-yard/protocol';
import { groupSidebarLineage } from '@agent-yard/agent-core';
import { matchesProviderFilter } from '../../packages/web-ui/src/features/sidebar/sidebar-preferences.ts';
import { ThreadLineageStore } from '../../packages/host-server/src/features/sidebar/thread-lineage-store.ts';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { createYardMcpHost } from '../../packages/host-server/src/tools/yard-mcp-host.ts';
import { resolveStdioCaller, sendSocketRpc } from '../../packages/host-server/src/tools/yard-mcp-stdio.ts';
import type { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';

function ref(engine: ThreadLineageRef['engine'], id: string, hostId = 'local'): ThreadLineageRef {
  return { engine, hostId, id };
}

function thread(
  id: string,
  overrides: Partial<StartupThread & { hostId: string }> = {},
): StartupThread & { hostId: string } {
  return {
    id,
    title: id,
    projectId: 'project-1',
    hostId: 'local',
    engine: 'codex',
    recencyAt: 1,
    ...overrides,
  };
}

async function spawnStdioClient(socketPath: string, extraEnv: Record<string, string>) {
  const entry = join(process.cwd(), 'packages/host-server/src/tools/yard-mcp-stdio.ts');
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of [
    'YARD_CALLER_THREAD_ID',
    'YARD_CALLER_ENGINE',
    'YARD_CALLER_HOST_ID',
    'ANTIGRAVITY_CONVERSATION_ID',
    'CODEX_THREAD_ID',
  ] as const) {
    delete env[key];
  }
  const child = spawn(process.execPath, [entry, '--socket', socketPath], {
    env: { ...env, ...extraEnv },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = createInterface({ input: child.stdout });
  const pending = new Map<number, (message: Record<string, unknown>) => void>();
  rl.on('line', line => {
    if (!line.trim()) return;
    const message = JSON.parse(line) as Record<string, unknown>;
    if (typeof message.id === 'number' && pending.has(message.id)) {
      const resolve = pending.get(message.id)!;
      pending.delete(message.id);
      resolve(message);
    }
  });

  let sequence = 0;
  const rpc = (method: string, params: Record<string, unknown> = {}) => {
    const id = ++sequence;
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`RPC timeout: ${method}`)), 10_000);
      pending.set(id, message => {
        clearTimeout(timer);
        resolve(message);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  };

  return {
    rpc,
    close() {
      rl.close();
      child.kill();
    },
  };
}

function toolResponse(value: unknown): { isError: boolean; text: string; data: any } {
  const body = value as { content?: Array<{ text?: string }>; isError?: boolean };
  const text = body.content?.[0]?.text ?? '';
  return {
    isError: body.isError === true,
    text,
    data: body.isError === true ? null : JSON.parse(text),
  };
}

class LineageCodexConnection {
  readonly threads = new Map<string, AppServerThread>();
  private sequence = 0;

  async request(method: string, params: Record<string, unknown> = {}) {
    if (method === 'thread/list') return { data: [...this.threads.values()] };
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
      const thread = this.threads.get(String(params.threadId));
      if (!thread) throw new Error('Thread not found');
      thread.status = { type: 'idle' };
      return { turn: { id: `turn-${++this.sequence}` } };
    }
    return {};
  }
}

test('resolveStdioCaller applies explicit caller first, then Antigravity, Codex, and external fallbacks', () => {
  assert.deepEqual(
    resolveStdioCaller({
      YARD_CALLER_THREAD_ID: ' explicit-thread ',
      YARD_CALLER_ENGINE: 'codex',
      YARD_CALLER_HOST_ID: ' ssh:lab ',
      ANTIGRAVITY_CONVERSATION_ID: 'agy-thread',
      CODEX_THREAD_ID: 'codex-thread',
    }),
    { engine: 'codex', threadId: 'explicit-thread', hostId: 'ssh:lab' },
  );
  assert.deepEqual(
    resolveStdioCaller({
      YARD_CALLER_THREAD_ID: ' ',
      ANTIGRAVITY_CONVERSATION_ID: ' agy-thread ',
      CODEX_THREAD_ID: 'codex-thread',
    }),
    { engine: 'acp', threadId: 'agy-thread', hostId: 'local' },
  );
  assert.deepEqual(
    resolveStdioCaller({
      YARD_CALLER_ENGINE: 'codex',
      ANTIGRAVITY_CONVERSATION_ID: 'outer-agy',
      CODEX_THREAD_ID: 'inner-codex',
    }),
    { engine: 'codex', threadId: 'inner-codex', hostId: 'local' },
  );
  assert.deepEqual(
    resolveStdioCaller({ CODEX_THREAD_ID: ' codex-thread ' }),
    { engine: 'codex', threadId: 'codex-thread', hostId: 'local' },
  );
  assert.deepEqual(resolveStdioCaller({}), { engine: 'external', hostId: 'local' });
});

test('ThreadLineageStore persists, restores, unlinks, tolerates corrupt JSON, and rejects cycles without dirtying edges', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-lineage-store-'));
  t.after(async () => { await rm(dataDir, { recursive: true, force: true }); });

  const parent = ref('acp', 'S1');
  const child = ref('codex', 'W1');
  const sibling = ref('codex', 'W2');
  const store = new ThreadLineageStore(dataDir);
  store.link(child, parent);
  store.link(child, parent);
  store.link(sibling, parent);
  await store.flush();

  const lineageFile = await stat(join(dataDir, 'thread-lineage.json'));
  assert.equal(lineageFile.mode & 0o777, 0o600);
  assert.deepEqual(store.parentOf(child), parent);
  assert.equal(store.hasAncestor(child, parent), true);
  assert.equal(store.hasAncestor(parent, child), false);

  const restored = new ThreadLineageStore(dataDir);
  assert.deepEqual(restored.parentOf(child), parent);
  assert.deepEqual(restored.parentOf(sibling), parent);
  assert.equal(restored.unlink(child), true);
  assert.equal(restored.unlink(child), false);
  await restored.flush();
  assert.equal(new ThreadLineageStore(dataDir).parentOf(child), undefined);

  const corruptDir = await mkdtemp(join(tmpdir(), 'yard-lineage-corrupt-'));
  t.after(async () => { await rm(corruptDir, { recursive: true, force: true }); });
  await writeFile(join(corruptDir, 'thread-lineage.json'), '{not-json', 'utf8');
  const corrupt = new ThreadLineageStore(corruptDir);
  assert.equal(corrupt.parentOf(child), undefined);

  const cycleDir = await mkdtemp(join(tmpdir(), 'yard-lineage-cycle-'));
  t.after(async () => { await rm(cycleDir, { recursive: true, force: true }); });
  const cycle = new ThreadLineageStore(cycleDir);
  const a = ref('codex', 'A');
  const b = ref('codex', 'B');
  const c = ref('codex', 'C');
  cycle.link(a, b);
  cycle.link(b, c);
  await cycle.flush();
  assert.throws(() => cycle.link(a, a), /Lineage cycle detected/);
  assert.throws(() => cycle.link(c, a), /Lineage cycle detected/);
  assert.deepEqual(cycle.parentOf(a), b);
  assert.deepEqual(cycle.parentOf(b), c);
  assert.equal(cycle.parentOf(c), undefined);
  await cycle.flush();
  const afterCycle = new ThreadLineageStore(cycleDir);
  assert.deepEqual(afterCycle.parentOf(a), b);
  assert.deepEqual(afterCycle.parentOf(b), c);
  assert.equal(afterCycle.parentOf(c), undefined);
});

test('yard_create_thread records caller and explicit parent lineage, persists it, and blocks ancestor sends', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-mcp-lineage-'));
  t.after(async () => { await rm(dataDir, { recursive: true, force: true }); });

  const socketPath = join(dataDir, 'yard-mcp.sock');
  const lineageStore = new ThreadLineageStore(dataDir);
  const codex = new LineageCodexConnection();
  codex.threads.set('ancestor', {
    id: 'ancestor',
    name: 'Ancestor',
    cwd: '/workspace',
    turns: [],
    status: { type: 'idle' },
  });
  const acp = createAcpService({ defaultCwd: '/workspace', dataDir });
  const host = await createYardMcpHost({
    socketPath,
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
    configFor: async () => ({}),
    setMembership: async () => {},
    lineageStore,
  });
  t.after(async () => {
    await host.close();
    await acp.close();
  });

  const acpClient = await spawnStdioClient(socketPath, {
    YARD_MCP_SOCKET: socketPath,
    ANTIGRAVITY_CONVERSATION_ID: 'ancestor',
  });

  try {
    await acpClient.rpc('initialize', { protocolVersion: '2025-03-26' });
    const listed = await acpClient.rpc('tools/list');
    const tools = (listed.result as { tools: Array<{ name: string; inputSchema: { properties?: Record<string, unknown> } }> }).tools;
    const createSchema = tools.find(tool => tool.name === 'yard_create_thread')?.inputSchema.properties;
    assert.deepEqual(createSchema?.parentThreadId, {
      type: 'string',
      description: 'Optional parent conversation/session ID that spawned this worker (for example Antigravity Conversation ID), used to group worker threads under the parent in Agent Yard.',
    });
    assert.deepEqual(createSchema?.parentHarness, { type: 'string' });
    assert.deepEqual(createSchema?.parentHostId, { type: 'string' });

    const createFromCaller = toolResponse(await acpClient.rpc('tools/call', {
      name: 'yard_create_thread',
      arguments: { harness: 'codex', projectId: 'project-1', prompt: 'child from ACP caller' },
    }));
    assert.equal(createFromCaller.isError, false);
    const callerChild = createFromCaller.data.threadId as string;
    assert.deepEqual(lineageStore.parentOf(ref('codex', callerChild)), ref('acp', 'ancestor'));

    const explicit = toolResponse(await sendSocketRpc(socketPath, 'tools/call', {
      name: 'yard_create_thread',
      arguments: {
        harness: 'codex',
        projectId: 'project-1',
        prompt: 'child with explicit parent',
        parentThreadId: 'explicit-parent',
        parentHarness: 'codex',
        parentHostId: 'local',
      },
      caller: { engine: 'codex', threadId: 'ancestor', hostId: 'local' },
    }));
    assert.equal(explicit.isError, false);
    const explicitChild = explicit.data.threadId as string;
    assert.deepEqual(lineageStore.parentOf(ref('codex', explicitChild)), ref('codex', 'explicit-parent'));

    await lineageStore.flush();
    const reloaded = new ThreadLineageStore(dataDir);
    assert.deepEqual(reloaded.parentOf(ref('codex', callerChild)), ref('acp', 'ancestor'));
    assert.deepEqual(reloaded.parentOf(ref('codex', explicitChild)), ref('codex', 'explicit-parent'));
  } finally {
    acpClient.close();
  }

  const codexClient = await spawnStdioClient(socketPath, {
    YARD_MCP_SOCKET: socketPath,
    CODEX_THREAD_ID: 'ancestor',
  });
  try {
    await codexClient.rpc('initialize', { protocolVersion: '2025-03-26' });
    const createFromCodexCaller = toolResponse(await codexClient.rpc('tools/call', {
      name: 'yard_create_thread',
      arguments: { harness: 'codex', projectId: 'project-1', prompt: 'child from Codex caller' },
    }));
    assert.equal(createFromCodexCaller.isError, false);
    const codexChild = createFromCodexCaller.data.threadId as string;
    assert.deepEqual(lineageStore.parentOf(ref('codex', codexChild)), ref('codex', 'ancestor'));

    const cycle = toolResponse(await sendSocketRpc(socketPath, 'tools/call', {
      name: 'yard_send_message',
      arguments: { harness: 'codex', threadId: 'ancestor', prompt: 'do not recurse' },
      caller: { engine: 'codex', threadId: codexChild, hostId: 'local' },
    }));
    assert.equal(cycle.isError, true);
    assert.match(cycle.text, /cycle guard/);
  } finally {
    codexClient.close();
  }
});

test('groupSidebarLineage computes B1 stats, breakout rows, active recency, flattening, and orphan fallback', () => {
  const root = thread('root', { engine: 'acp', recencyAt: 10 });
  const running = thread('running', {
    active: true,
    recencyAt: 20,
    parentThread: ref('acp', 'root'),
  });
  const approval = thread('approval', {
    attention: 'approval',
    recencyAt: 30,
    parentThread: ref('acp', 'root'),
  });
  const completed = thread('completed', {
    recencyAt: 5,
    parentThread: ref('acp', 'root'),
  });

  const [group] = groupSidebarLineage([root, running, approval, completed]);
  assert.ok(group);
  assert.equal(group.root, root);
  assert.deepEqual(group.children.map(child => child.id), ['approval', 'running', 'completed']);
  assert.deepEqual(group.breakoutChildren.map(child => child.id), ['approval']);
  assert.deepEqual(group.stats, { total: 3, running: 1, approval: 1, error: 0, completed: 1 });
  assert.equal(group.effectiveRecencyAt, 30);

  const quietRoot = thread('quiet-root', { recencyAt: 42 });
  const quietChild = thread('quiet-child', {
    recencyAt: 999,
    parentThread: ref('codex', 'quiet-root'),
  });
  const [quiet] = groupSidebarLineage([quietRoot, quietChild]);
  assert.ok(quiet);
  assert.deepEqual(quiet.breakoutChildren, []);
  assert.deepEqual(quiet.stats, { total: 1, running: 0, approval: 0, error: 0, completed: 1 });
  assert.equal(quiet.effectiveRecencyAt, 42);

  const s1 = thread('S1', { recencyAt: 1 });
  const w1 = thread('W1', { parentThread: ref('codex', 'S1'), recencyAt: 2 });
  const w2 = thread('W2', { parentThread: ref('codex', 'W1'), recencyAt: 3 });
  const [flattened] = groupSidebarLineage([s1, w1, w2]);
  assert.ok(flattened);
  assert.deepEqual(flattened.children.map(child => child.id), ['W2', 'W1']);
  assert.equal(flattened.children.some(child => child.id === 'W2' && child.parentThread?.id === 'W1'), true);

  const orphan = thread('orphan', { parentThread: ref('codex', 'missing-parent') });
  const [orphanGroup] = groupSidebarLineage([orphan]);
  assert.ok(orphanGroup);
  assert.equal(orphanGroup.root, orphan);
  assert.deepEqual(orphanGroup.children, []);
  assert.equal(orphanGroup.stats.total, 0);
});

test('matchesProviderFilter matches ACP qualified and bare harness providers alongside Codex', () => {
  const route = '/local/project-1';
  const acp = { hostId: 'local', projectId: 'project-1', engine: 'acp' as const, harnessId: 'antigravity' };
  const codex = { hostId: 'local', projectId: 'project-1', engine: 'codex' as const };

  assert.equal(matchesProviderFilter({ [route]: ['acp:antigravity'] }, acp), true);
  assert.equal(matchesProviderFilter({ [route]: ['antigravity'] }, acp), true);
  assert.equal(matchesProviderFilter({ [route]: ['codex'] }, codex), true);
  assert.equal(matchesProviderFilter({ [route]: ['codex'] }, acp), false);
  assert.equal(matchesProviderFilter({ [route]: ['acp:other'] }, acp), false);

  const unknown = { hostId: 'local', projectId: 'project-1' };
  assert.equal(matchesProviderFilter({ [route]: ['DashScope'] }, unknown), true);
  assert.equal(matchesProviderFilter({ [route]: ['acp:antigravity'] }, unknown), false);
});
