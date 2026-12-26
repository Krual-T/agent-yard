import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createAcpService,
  formatAcpPromptError,
  isTransientModelResolutionError,
  mergeAcpConfigOptions,
  parseAgyActiveConversationIds,
  type AcpChangeEvent,
  type AcpStreamPayload,
} from '../../packages/host-server/src/features/acp/acp-service.ts';

const mockAcpScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let pendingPrompt = null;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock ACP', version: '1.0.0' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: 'sess-1',
      models: { currentModelId: 'neon', availableModels: [{ modelId: 'neon', name: 'Gemini 4 Neon' }] },
      modes: { currentModeId: 'auto', availableModes: [{ id: 'auto', name: 'Auto' }] },
    } });
  } else if (msg.method === 'session/prompt') {
    pendingPrompt = msg.id;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-1', update: { sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: 'Checking...' } } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-1', update: { sessionUpdate: 'tool_call', toolCallId: 'tc-1', title: 'Read file', kind: 'read', status: 'in_progress' } } });
    send({ jsonrpc: '2.0', id: 'perm-rpc-1', method: 'session/request_permission', params: {
      sessionId: 'sess-1',
      toolCall: { toolCallId: 'tc-1', title: 'Read file', kind: 'read' },
      options: [{ optionId: 'allow', name: 'Allow once', kind: 'allow_once' }],
    } });
  } else if (msg.id === 'perm-rpc-1' && pendingPrompt !== null) {
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-1', update: { sessionUpdate: 'tool_call_update', toolCallId: 'tc-1', status: 'completed', rawOutput: 'ok' } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'All done.' } } } });
    send({ jsonrpc: '2.0', id: pendingPrompt, result: { stopReason: 'end_turn' } });
    pendingPrompt = null;
  }
});
`;

const cwdIsolationMockScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
let sequence = 0;
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'cwd mock', version: '1' }, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: { sessionId: process.cwd() + '-' + (++sequence) } });
  } else if (msg.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  }
});
`;

test('AcpService isolates ACP processes by normalized cwd and closes the whole process pool', async () => {
  const root = await mkdtemp(join(tmpdir(), 'yard-acp-cwd-pool-'));
  const firstCwd = await mkdtemp(join(root, 'first-'));
  const secondCwd = await mkdtemp(join(root, 'second-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', cwdIsolationMockScript],
    defaultCwd: root,
  });
  try {
    const first = await service.createSession({ cwd: firstCwd });
    const firstAgain = await service.createSession({ cwd: `${firstCwd}/.` });
    const second = await service.createSession({ cwd: secondCwd });
    assert.notEqual(first.sessionId, second.sessionId);
    assert.ok(first.sessionId.startsWith(firstCwd));
    assert.ok(second.sessionId.startsWith(secondCwd));
    assert.equal(first.cwd, firstCwd);
    assert.equal(firstAgain.cwd, firstCwd);
    const pool = (service as unknown as { processPool: Map<string, { cwd?: string }> }).processPool;
    assert.equal(pool.size, 3);
    assert.equal([...pool.values()].filter(item => item.cwd === firstCwd).length, 1);
    assert.equal([...pool.values()].filter(item => item.cwd === secondCwd).length, 1);
  } finally {
    await service.close();
    const pool = (service as unknown as { processPool: Map<string, unknown> }).processPool;
    assert.equal(pool.size, 0);
    await rm(root, { recursive: true, force: true });
  }
});

test('AcpService evicts idle sessions by LRU and reloads them before the next write', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-eviction-'));
  const logPath = join(dir, 'rpc.log');
  const script = `
    const fs = require('node:fs');
    const readline = require('node:readline');
    const rl = readline.createInterface({ input: process.stdin });
    let next = 0;
    const log = method => fs.appendFileSync(process.env.ACP_LOG, method + '\\n');
    const send = msg => process.stdout.write(JSON.stringify(msg) + '\\n');
    rl.on('line', line => {
      const msg = JSON.parse(line); log(msg.method);
      if (msg.method === 'initialize') send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, authMethods: [] } });
      else if (msg.method === 'session/new') send({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'evict-' + (++next) } });
      else if (msg.method === 'session/load') send({ jsonrpc: '2.0', id: msg.id, result: {} });
      else if (msg.method === 'session/prompt') send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
      else if (msg.id !== undefined) send({ jsonrpc: '2.0', id: msg.id, result: {} });
    });
  `;
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    env: { ...process.env, ACP_LOG: logPath },
    defaultCwd: dir,
    idleSessionLimit: 1,
    idleSessionTtlMs: 60_000,
    evictionIntervalMs: 60_000,
  });
  try {
    const first = await service.createSession();
    await new Promise(resolve => setTimeout(resolve, 5));
    const second = await service.createSession();
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    const log = await readFile(logPath, 'utf8');
    assert.match(log, /session\/close/);
    await service.sendPrompt(first.sessionId, 'reload after eviction');
    const after = await readFile(logPath, 'utf8');
    assert.match(after, /session\/load/);
    assert.ok(service.getSession(second.sessionId));
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService honors TTL, active listeners, running sessions, and non-default process eviction', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-eviction-guards-'));
  const logPath = join(dir, 'rpc.log');
  const script = `
    const fs = require('node:fs');
    const readline = require('node:readline');
    const rl = readline.createInterface({ input: process.stdin });
    let next = 0;
    const log = method => fs.appendFileSync(process.env.ACP_LOG, method + ':' + process.pid + '\\n');
    const send = msg => process.stdout.write(JSON.stringify(msg) + '\\n');
    rl.on('line', line => {
      const msg = JSON.parse(line); log(msg.method);
      if (msg.method === 'initialize') send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, authMethods: [] } });
      else if (msg.method === 'session/new') send({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'guard-' + (++next) } });
      else if (msg.method === 'session/load') send({ jsonrpc: '2.0', id: msg.id, result: {} });
      else if (msg.id !== undefined) send({ jsonrpc: '2.0', id: msg.id, result: {} });
    });
  `;
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    env: { ...process.env, ACP_LOG: logPath },
    defaultCwd: dir,
    idleSessionLimit: 10,
    idleSessionTtlMs: 1,
    idleProcessTtlMs: 0,
    evictionIntervalMs: 60_000,
  });
  try {
    const ttl = await service.createSession();
    const subscribed = await service.createSession();
    const running = await service.createSession();
    const unsubscribe = service.subscribe(subscribed.sessionId, () => {});
    const records = (service as unknown as { sessions: Map<string, { lastActivityAt: number; running: boolean; workerLoaded: boolean; process: unknown }> }).sessions;
    records.get(ttl.sessionId)!.lastActivityAt = Date.now() - 100;
    records.get(subscribed.sessionId)!.lastActivityAt = Date.now() - 100;
    records.get(running.sessionId)!.lastActivityAt = Date.now() - 100;
    records.get(running.sessionId)!.running = true;
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    const afterFirst = await readFile(logPath, 'utf8');
    assert.match(afterFirst, /session\/close/);
    assert.equal(records.get(subscribed.sessionId)!.workerLoaded, true);
    assert.equal(records.get(running.sessionId)!.workerLoaded, true);
    unsubscribe();

    const projectCwd = await mkdtemp(join(dir, 'project-'));
    const projectSession = await service.createSession({ cwd: projectCwd });
    const projectRecord = records.get(projectSession.sessionId)!;
    projectRecord.workerLoaded = false;
    (service as unknown as { sessionProcesses: Map<string, unknown> }).sessionProcesses.delete(projectSession.sessionId);
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    const beforeRestart = (await readFile(logPath, 'utf8')).split('\n').filter(line => line.startsWith('initialize:')).length;
    await service.createSession({ cwd: projectCwd });
    const afterRestart = (await readFile(logPath, 'utf8')).split('\n').filter(line => line.startsWith('initialize:')).length;
    assert.ok(afterRestart > beforeRestart);
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService handles session creation, streaming updates, permission approval, and turn completion', async () => {
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', mockAcpScript],
    defaultCwd: '/tmp',
  });
  try {
    const status = await service.status();
    assert.equal(status.available, true);
    assert.equal(status.agentInfo?.name, 'Mock ACP');

    const session = await service.createSession({ cwd: '/tmp' });
    assert.equal(session.sessionId, 'sess-1');
    assert.equal(session.currentModelId, 'neon');

    const received: AcpStreamPayload[] = [];
    let resolveDone!: () => void;
    const done = new Promise<void>(resolve => { resolveDone = resolve; });

    const unsub = service.subscribe('sess-1', payload => {
      received.push(payload);
      if (payload.type === 'event' && payload.event.kind === 'permission_request' && !payload.event.resolvedOptionId) {
        service.respondPermission('sess-1', payload.event.requestId, 'allow');
      }
      if (payload.type === 'event' && payload.event.kind === 'turn_complete') {
        resolveDone();
      }
    });

    await service.sendPrompt('sess-1', 'Hello mock');
    await done;
    unsub();

    const final = service.getSession('sess-1');
    assert.ok(final);
    assert.equal(final.running, false);
    const kinds = final.events.map(e => e.kind);
    assert.ok(kinds.includes('user_message'));
    assert.ok(kinds.includes('agent_thought_chunk'));
    assert.ok(kinds.includes('tool_call'));
    assert.ok(kinds.includes('permission_request'));
    assert.ok(kinds.includes('agent_message_chunk'));
    assert.ok(kinds.includes('turn_complete'));
  } finally {
    await service.close();
  }
});

test('AcpService projects sidebar threads, persists pin/rename/archive, and emits notifications', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-svc-'));
  const events: AcpChangeEvent[] = [];
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', mockAcpScript],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
  });
  service.onChange(event => events.push(event));
  try {
    const created = await service.createSession({ cwd: '/workspace/proj', projectId: 'proj-1' });
    assert.equal(created.sessionId, 'sess-1');

    service.renameSession('sess-1', 'My AGY Thread');
    service.setPinned('sess-1', true);

    const sidebar = service.listSidebarThreads([{ id: 'proj-1', roots: ['/workspace/proj'] }]);
    assert.equal(sidebar.threads.length, 1);
    assert.equal(sidebar.threads[0]?.engine, 'acp');
    assert.equal(sidebar.threads[0]?.title, 'My AGY Thread');
    assert.equal(sidebar.threads[0]?.projectId, 'proj-1');
    assert.deepEqual(sidebar.pinnedIds, ['sess-1']);

    await service.setArchived('sess-1', true);
    const afterArchive = service.listSidebarThreads([{ id: 'proj-1', roots: ['/workspace/proj'] }]);
    assert.equal(afterArchive.threads.length, 0);
    assert.deepEqual(afterArchive.pinnedIds, []);

    await service.setArchived('sess-1', false);
    const afterRestore = service.listSidebarThreads([{ id: 'proj-1', roots: ['/workspace/proj'] }]);
    assert.equal(afterRestore.threads.length, 1);
    assert.ok(events.some(e => e.kind === 'sidebar'));
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

const richMockAcpScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let lastPromptBlocks = null;
let lastPermissionReply = null;
const modeHistory = [];
let pendingPrompt = null;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Rich Mock', version: '1.6.1' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: 'rich-1',
      models: { currentModelId: 'gemini-4-neon-high', availableModels: [{ modelId: 'gemini-4-neon-high', name: 'Gemini Neon (High)' }] },
      modes: { currentModeId: 'default', availableModes: [
        { id: 'default', name: 'Default' },
        { id: 'accept-edits', name: 'Accept edits' },
        { id: 'plan', name: 'Plan' },
      ] },
      configOptions: [
        { id: 'model', name: 'Model', category: 'model', type: 'select', currentValue: 'gemini-4-neon', options: [{ value: 'gemini-4-neon', name: 'Gemini Neon' }, { value: 'claude-opus-5-5', name: 'Claude Opus 5.5' }] },
        { id: 'thought_level', name: 'Thinking Level', category: 'thought_level', type: 'select', currentValue: 'high', options: [{ value: 'low', name: 'Low' }, { value: 'high', name: 'High' }, { value: 'xhigh', name: 'Extra' }] },
      ],
    } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'rich-1', update: { sessionUpdate: 'available_commands_update', availableCommands: [{ name: 'plan', description: 'Plan carefully' }, { name: 'using-mneme', description: 'Memory skill' }] } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'rich-1', update: { sessionUpdate: 'usage_update', used: 24000, size: 1048576 } } });
  } else if (msg.method === 'session/set_mode') {
    modeHistory.push(msg.params.modeId);
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  } else if (msg.method === 'session/set_config_option') {
    send({ jsonrpc: '2.0', id: msg.id, result: { configOptions: [
      { id: 'model', name: 'Model', category: 'model', type: 'select', currentValue: msg.params.configId === 'model' ? msg.params.value : 'gemini-4-neon', options: [{ value: 'gemini-4-neon', name: 'Gemini Neon' }, { value: 'claude-opus-5-5', name: 'Claude Opus 5.5' }] },
      { id: 'thought_level', name: 'Thinking Level', category: 'thought_level', type: 'select', currentValue: msg.params.configId === 'thought_level' ? msg.params.value : 'high', options: [{ value: 'low', name: 'Low' }, { value: 'high', name: 'High' }, { value: 'xhigh', name: 'Extra' }] },
    ] } });
  } else if (msg.method === 'session/prompt') {
    pendingPrompt = msg.id;
    lastPromptBlocks = msg.params.prompt;
    send({ jsonrpc: '2.0', id: 'auto-perm-1', method: 'session/request_permission', params: {
      sessionId: 'rich-1',
      toolCall: { toolCallId: 'tc-auto', title: 'Run npm test', kind: 'execute' },
      options: [
        { optionId: 'allow_always', name: 'Always allow', kind: 'allow_always' },
        { optionId: 'allow_once', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'reject_once', name: 'Reject', kind: 'reject_once' },
      ],
    } });
  } else if (msg.id === 'auto-perm-1' && pendingPrompt !== null) {
    lastPermissionReply = msg.result;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'rich-1', update: {
      sessionUpdate: 'agent_message_chunk',
      content: { type: 'text', text: JSON.stringify({ blocks: lastPromptBlocks.map(b => b.type), perm: lastPermissionReply, modes: modeHistory }) },
    } } });
    send({ jsonrpc: '2.0', id: pendingPrompt, result: { stopReason: 'end_turn' } });
    pendingPrompt = null;
  }
});
`;

test('AcpService supports Full access fast-path allow_once, configOptions, Plan toggle, usage/commands, and image attachments', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-rich-'));
  const notifications: AcpChangeEvent[] = [];
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', richMockAcpScript],
    defaultCwd: '/workspace',
    dataDir: dir,
  });
  service.onChange(e => notifications.push(e));
  try {
    const created = await service.createSession({
      cwd: '/workspace',
      modelId: 'claude-opus-5-5',
      thoughtLevel: 'xhigh',
      permissionPolicy: 'full-access',
    });
    assert.equal(created.permissionPolicy, 'full-access');
    assert.equal(created.planMode, false);
    assert.equal(created.configOptions.find(o => o.id === 'thought_level')?.currentValue, 'xhigh');

    // Toggle Plan on then off: permissionPolicy stays full-access and mode restores to accept-edits
    const planned = await service.setPlanMode('rich-1', true);
    assert.equal(planned.planMode, true);
    assert.equal(planned.currentModeId, 'plan');
    const unplanned = await service.setPlanMode('rich-1', false);
    assert.equal(unplanned.planMode, false);
    assert.equal(unplanned.currentModeId, 'accept-edits');

    let doneResolve!: () => void;
    const done = new Promise<void>(r => { doneResolve = r; });
    const unsub = service.subscribe('rich-1', payload => {
      if (payload.type === 'event' && payload.event.kind === 'turn_complete') doneResolve();
    });

    await service.sendPrompt('rich-1', 'Check image', [
      { kind: 'image', name: 'shot.png', mimeType: 'image/png', data: 'iVBORw0KGgo=' },
      { kind: 'text', name: 'note.txt', mimeType: 'text/plain', data: 'hello file' },
    ]);
    await done;
    unsub();

    const final = service.getSession('rich-1')!;
    assert.equal(final.pendingPermissions.length, 0);
    assert.equal(final.usage?.used, 24000);
    assert.equal(final.usage?.size, 1048576);
    assert.ok(final.commands.some(c => c.name === 'using-mneme'));

    // Auto-approval must never fire a blocking permission_request notification
    assert.equal(notifications.some(n => n.kind === 'permission_request'), false);
    const autoPerm = final.events.find(e => e.kind === 'permission_request');
    assert.ok(autoPerm && autoPerm.kind === 'permission_request');
    assert.equal(autoPerm.autoApproved, true);
    assert.equal(autoPerm.resolvedOptionId, 'allow_once');

    const replyEvent = final.events.find(e => e.kind === 'agent_message_chunk');
    assert.ok(replyEvent && replyEvent.kind === 'agent_message_chunk');
    const echoed = JSON.parse(replyEvent.text);
    assert.deepEqual(echoed.blocks, ['image', 'resource', 'text']);
    assert.equal(echoed.perm.outcome.optionId, 'allow_once');
    assert.deepEqual(echoed.modes, ['accept-edits', 'plan', 'accept-edits']);
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService supports mid-turn steer, queueing, reordering, and auto-drain on completion', async () => {
  const steerAndQueueMock = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let activePrompt = null;
let promptCount = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock Steer', version: '1.0' } } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'sess-sq', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (msg.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  } else if (msg.method === 'session/prompt') {
    promptCount++;
    const text = (msg.params?.prompt || []).map(p => p.text || '').join('');
    if (activePrompt !== null) {
      // Mirror agy acp handover: prior RPC resolves immediately while steered prompt finishes the run.
      send({ jsonrpc: '2.0', id: activePrompt, result: { stopReason: 'end_turn' } });
    }
    activePrompt = msg.id;
    const myId = msg.id;
    const delay = text.includes('HOLD') ? 120 : 25;
    setTimeout(() => {
      if (activePrompt !== myId) return;
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-sq', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'REPLY:' + text } } } });
      send({ jsonrpc: '2.0', id: myId, result: { stopReason: 'end_turn' } });
      activePrompt = null;
    }, delay);
  }
});
`;

  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', steerAndQueueMock],
    defaultCwd: '/tmp',
  });
  try {
    await service.createSession({ cwd: '/tmp' });
    const completions: string[] = [];
    let waitForIdle: (() => void) | null = null;
    const unsub = service.subscribe('sess-sq', payload => {
      if (payload.type === 'event' && payload.event.kind === 'agent_message_chunk') {
        completions.push(payload.event.text);
      }
      if (payload.type === 'meta' && !payload.running && (payload.queuedPrompts?.length ?? 0) === 0 && completions.length >= 2) {
        waitForIdle?.();
      }
    });

    const first = await service.sendPrompt('sess-sq', 'HOLD-1');
    assert.equal(first.delivery, 'sent');
    assert.equal(service.isRunning('sess-sq'), true);

    // Queue two follow-ups while running, reorder them, delete one, and steer immediately.
    const q1 = await service.sendPrompt('sess-sq', 'Q-ONE', undefined, { mode: 'queue' });
    const q2 = await service.sendPrompt('sess-sq', 'Q-TWO', undefined, { mode: 'queue' });
    assert.equal(q1.delivery, 'queued');
    assert.equal(q2.delivery, 'queued');
    assert.equal(service.getSession('sess-sq')?.queuedPrompts?.length, 2);

    service.reorderQueuedPrompts('sess-sq', [q2.queueId!, q1.queueId!]);
    assert.deepEqual(service.getSession('sess-sq')?.queuedPrompts?.map(q => q.text), ['Q-TWO', 'Q-ONE']);
    const removed = service.deleteQueuedPrompt('sess-sq', q1.queueId!);
    assert.equal(removed.deleted, true);

    // Mid-turn steer hands over active RPC without prematurely ending running state.
    const steered = await service.sendPrompt('sess-sq', 'STEER-NOW', undefined, { mode: 'steer' });
    assert.equal(steered.delivery, 'steered');
    assert.equal(service.isRunning('sess-sq'), true);

    await new Promise<void>(resolve => {
      waitForIdle = resolve;
      if (!service.isRunning('sess-sq') && completions.length >= 2) resolve();
    });
    unsub();

    // First steered prompt finished, then queued Q-TWO auto-drained cleanly.
    assert.deepEqual(completions, ['REPLY:STEER-NOW', 'REPLY:Q-TWO']);
    assert.equal(service.getSession('sess-sq')?.queuedPrompts?.length, 0);
  } finally {
    await service.close();
  }
});

test('mergeAcpConfigOptions preserves model/thought_level on partial updates and drops thought_level on orchestrator switch', () => {
  const full = [
    { id: 'model', name: 'Model', category: 'model', type: 'select', currentValue: 'gemini-4-neon', options: [{ value: 'gemini-4-neon', name: 'Gemini Neon' }, { value: 'gemini-pro-orchestrator', name: 'Orchestrator' }] },
    { id: 'thought_level', name: 'Thinking', category: 'thought_level', type: 'select', currentValue: 'high', options: [{ value: 'low', name: 'Low' }, { value: 'high', name: 'High' }] },
    { id: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: 'default', options: [{ value: 'default', name: 'Default' }, { value: 'plan', name: 'Plan' }] },
  ];

  // Mode-only degraded update keeps model & thought_level intact.
  const modeOnly = mergeAcpConfigOptions(full, [
    { id: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: 'plan', options: [{ value: 'default', name: 'Default' }, { value: 'plan', name: 'Plan' }] },
  ]);
  assert.deepEqual(modeOnly.map(o => `${o.id}=${o.currentValue}`), ['model=gemini-4-neon', 'thought_level=high', 'mode=plan']);

  // Switching to Orchestrator (includes model, intentionally omits thought_level) drops thought_level cleanly.
  const orchestrator = mergeAcpConfigOptions(full, [
    { id: 'model', name: 'Model', category: 'model', type: 'select', currentValue: 'gemini-pro-orchestrator', options: full[0]!.options },
    { id: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: 'default', options: full[2]!.options },
  ]);
  assert.deepEqual(orchestrator.map(o => `${o.id}=${o.currentValue}`), ['model=gemini-pro-orchestrator', 'mode=default']);
});

test('AcpService retries transient MODEL_PLACEHOLDER errors once and annotates persistent failures', async () => {
  assert.equal(isTransientModelResolutionError('failed to construct executor: unknown model key MODEL_PLACEHOLDER_M535: model not found'), true);
  assert.match(formatAcpPromptError('failed to construct executor: unknown model key MODEL_PLACEHOLDER_M535: model not found'), /loadCodeAssist EOF/);

  const flakyModelMock = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let attempts = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'sess-retry', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (msg.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  } else if (msg.method === 'session/prompt') {
    attempts++;
    if (attempts === 1) {
      send({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: 'failed to construct executor: unknown model key MODEL_PLACEHOLDER_M535: model not found' } });
    } else {
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-retry', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Recovered!' } } } });
      send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
    }
  }
});
`;

  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', flakyModelMock],
    defaultCwd: '/tmp',
  });
  try {
    await service.createSession({ cwd: '/tmp' });
    let doneResolve!: () => void;
    const done = new Promise<void>(resolve => { doneResolve = resolve; });
    const unsub = service.subscribe('sess-retry', payload => {
      if (payload.type === 'event' && payload.event.kind === 'turn_complete') doneResolve();
    });
    await service.sendPrompt('sess-retry', 'Hello');
    await done;
    unsub();
    const events = service.getSession('sess-retry')?.events ?? [];
    assert.equal(events.some(e => e.kind === 'error'), false);
    assert.equal(events.some(e => e.kind === 'agent_message_chunk' && e.text === 'Recovered!'), true);
  } finally {
    await service.close();
  }
});

test('AcpService loadSessionView deduplicates replay, suppresses replay SSE flood, summarizes folded turns, and lazily loads single-turn activity', async () => {
  const replayMock = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let loadCount = 0;
let pendingPrompt = null;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1 } });
  } else if (msg.method === 'session/load') {
    loadCount++;
    const sid = msg.params.sessionId;
    setTimeout(() => {
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'First question' } } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'tool_call', toolCallId: 'tool-1', title: 'Run ls', kind: 'execute', status: 'completed', rawInput: { CommandLine: 'ls -la' }, rawOutput: 'BIG_OUTPUT_1' } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'First answer' } } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Second question' } } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'tool_call', toolCallId: 'tool-2', title: 'Edit a.ts', kind: 'edit', status: 'completed', content: [{ type: 'diff', path: '/tmp/a.ts', oldText: 'old\\n', newText: 'new\\n' }] } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Second answer (loads=' + loadCount + ')' } } } });
      send({ jsonrpc: '2.0', id: msg.id, result: { modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
    }, 30);
  } else if (msg.method === 'session/prompt') {
    pendingPrompt = msg;
    const sid = msg.params.sessionId;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'tool_call', toolCallId: 'live-tool', title: 'Run pwd', kind: 'execute', status: 'in_progress', rawInput: { CommandLine: 'pwd' } } } });
  } else if (msg.method === 'session/cancel' && pendingPrompt) {
    send({ jsonrpc: '2.0', id: pendingPrompt.id, result: { stopReason: 'cancelled' } });
    pendingPrompt = null;
  }
});
`;

  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', replayMock],
    defaultCwd: '/tmp',
  });
  try {
    const receivedDuringReplay: AcpStreamPayload[] = [];
    const unsub = service.subscribe('sess-lazy', payload => {
      receivedDuringReplay.push(payload);
    }, { skipInitialSnapshot: true });

    // Concurrent loads must deduplicate into a single `session/load` RPC
    const [viewA, viewB] = await Promise.all([
      service.loadSessionView('sess-lazy', '/tmp'),
      service.loadSessionView('sess-lazy', '/tmp'),
    ]);

    assert.equal(receivedDuringReplay.length, 0, 'replay must not broadcast SSE events or duplicate snapshot');
    assert.equal(viewA.turns.length, 2);
    assert.equal(viewB.turns.length, 2);
    assert.equal(viewA.liveEvents.length, 0);
    assert.equal(viewA.eventSeq, 6);

    // Both completed turns are summarized (folded tools omitted)
    for (const adapted of viewA.turns) {
      assert.equal(adapted.turn.itemsView, 'summary');
      assert.deepEqual(adapted.turn.items.map(i => i.type), ['userMessage', 'agentMessage']);
    }
    const secondAnswer = viewA.turns[1]!.turn.items.find(i => i.type === 'agentMessage')!;
    assert.equal(secondAnswer.text, 'Second answer (loads=1)');

    // On-demand single-turn fetch returns full items (including folded tools) and caches it
    const turn1Id = viewA.turns[0]!.turn.id;
    const fullTurn1 = service.getTurnActivity('sess-lazy', turn1Id);
    assert.ok(fullTurn1);
    assert.equal(fullTurn1.turn.itemsView, 'full');
    assert.deepEqual(fullTurn1.turn.items.map(i => i.type), ['userMessage', 'commandExecution', 'agentMessage']);
    assert.equal(service.getTurnActivity('sess-lazy', turn1Id), fullTurn1, 'subsequent reads hit cache');

    // Start a live turn and verify SSE emits monotonic seq > eventSeq, and reload keeps history summarized + active tail in liveEvents
    const liveSeqs: number[] = [];
    let sawLiveTool!: () => void;
    const liveToolReady = new Promise<void>(resolve => { sawLiveTool = resolve; });
    const unsub2 = service.subscribe('sess-lazy', payload => {
      if (payload.type === 'event') {
        assert.equal(typeof payload.seq, 'number');
        liveSeqs.push(payload.seq!);
        if (payload.event.kind === 'tool_call' && payload.event.toolCallId === 'live-tool') sawLiveTool();
      }
    }, { skipInitialSnapshot: true });

    await service.sendPrompt('sess-lazy', 'Third live question');
    await liveToolReady;
    assert.ok(liveSeqs.length >= 2);
    assert.ok(liveSeqs[0]! > viewA.eventSeq);
    assert.ok(liveSeqs[1]! > liveSeqs[0]!);

    const runningView = await service.loadSessionView('sess-lazy', '/tmp');
    assert.equal(runningView.running, true);
    assert.equal(runningView.turns.length, 2, 'completed history turns stay summarized');
    assert.equal(runningView.turns.every(t => t.turn.itemsView === 'summary'), true);
    assert.equal(runningView.liveEvents.length, 2, 'only active running turn events are sent in liveEvents');
    assert.equal(runningView.liveEvents[0]!.kind, 'user_message');
    assert.equal(runningView.liveEvents[1]!.kind, 'tool_call');

    await service.cancelTurn('sess-lazy');
    unsub();
    unsub2();
  } finally {
    await service.close();
  }
});

test('AcpService syncs external updates, emits reload for stale open sessions, handles session_info_update, fork, unread, and delete', async () => {
  const syncAndForkMock = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let listPass = 0;
let forkCount = 0;
let closedIds = [];
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      protocolVersion: 1,
      agentInfo: { name: 'SyncFork Mock', version: '1.6.1' },
      agentCapabilities: { sessionCapabilities: { list: {}, load: {}, fork: {}, close: {} } },
    } });
  } else if (msg.method === 'session/list') {
    listPass++;
    if (listPass === 1) {
      send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [
        { sessionId: 'ext-1', cwd: '/workspace/proj', title: 'Initial External Title', updatedAt: '2026-12-21T08:00:00Z' },
      ] } });
    } else {
      send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [
        { sessionId: 'ext-1', cwd: '/workspace/proj', title: 'Updated External Title', updatedAt: '2026-12-21T10:00:00Z' },
        { sessionId: 'ext-2', cwd: '/workspace/proj', title: 'Brand New External Chat', updatedAt: '2099-12-21T10:05:00Z' },
      ] } });
    }
  } else if (msg.method === 'session/load') {
    const sid = msg.params.sessionId;
    const isUpdated = sid === 'ext-1' && listPass >= 2;
    const isFork = sid.startsWith('fork-');
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: isFork ? 'Forked prompt' : 'Hello external' } } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: isFork ? 'Forked reply history' : (isUpdated ? 'Fresh external reply v2' : 'Old reply v1') } } } });
    if (isUpdated) {
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Second external message' } } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Second external answer' } } } });
    }
    send({ jsonrpc: '2.0', id: msg.id, result: { modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (msg.method === 'session/fork') {
    const forkedId = 'fork-' + (++forkCount);
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: forkedId,
      models: { currentModelId: 'neon', availableModels: [{ modelId: 'neon', name: 'Neon' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/prompt') {
    const sid = msg.params.sessionId;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'session_info_update', title: 'Auto Renamed Live Title' } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Live ok' } } } });
    send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
  } else if (msg.method === 'session/close') {
    closedIds.push(msg.params.sessionId);
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  }
});
`;

  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-sync-fork-'));
  const externallyDeleted: string[] = [];
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', syncAndForkMock],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
    deleteExternalSession: async sid => { externallyDeleted.push(sid); },
  });
  const projects = [{ id: 'proj-1', roots: ['/workspace/proj'] }];
  try {
    // 1. Initial sync discovers ext-1 as read (no unread flood on first import)
    await service.listSessions();
    let sidebar = service.listSidebarThreads(projects);
    assert.equal(sidebar.threads.length, 1);
    assert.equal(sidebar.threads[0]?.title, 'Initial External Title');
    assert.equal(sidebar.threads[0]?.unread, undefined);

    // Load ext-1 into memory (v1) and attach an active SSE subscriber
    const v1 = await service.loadSessionView('ext-1', '/workspace/proj');
    assert.equal(v1.turns.length, 1);
    const reloads: AcpStreamPayload[] = [];
    const unsub = service.subscribe('ext-1', payload => {
      if (payload.type === 'reload') reloads.push(payload);
    }, { skipInitialSnapshot: true });

    // 2. Second sync observes newer updatedAt & title on ext-1 and new session ext-2
    await service.listSessions();
    assert.equal(reloads.length, 1, 'open idle session receives SSE reload signal');
    assert.equal(service.isSessionStale('ext-1'), true);

    sidebar = service.listSidebarThreads(projects);
    const ext1Row = sidebar.threads.find(t => t.id === 'ext-1');
    const ext2Row = sidebar.threads.find(t => t.id === 'ext-2');
    assert.equal(ext1Row?.title, 'Updated External Title');
    assert.equal(ext1Row?.unread, true, 'external update marks existing session unread');
    assert.equal(ext2Row?.title, 'Brand New External Chat');
    assert.equal(ext2Row?.unread, true, 'brand new external session after sync watermark starts unread');

    // Calling loadSessionView automatically reloads because ext-1 is marked stale
    const v2 = await service.loadSessionView('ext-1', '/workspace/proj');
    assert.equal(v2.turns.length, 2, 'reloaded view includes newly arrived external turn');
    assert.equal(service.isSessionStale('ext-1'), false);

    // 3. Mark read / manual unread roundtrip
    service.setReadState('ext-1', false);
    assert.equal(service.listSidebarThreads(projects).threads.find(t => t.id === 'ext-1')?.unread, undefined);
    service.setReadState('ext-1', true);
    assert.equal(service.listSidebarThreads(projects).threads.find(t => t.id === 'ext-1')?.unread, true);

    // 4. session_info_update updates live title when no customTitle is set
    let doneResolve!: () => void;
    const done = new Promise<void>(r => { doneResolve = r; });
    const unsubDone = service.subscribe('ext-1', p => {
      if (p.type === 'event' && p.event.kind === 'turn_complete') doneResolve();
    }, { skipInitialSnapshot: true });
    await service.sendPrompt('ext-1', 'Trigger auto title');
    await done;
    unsubDone();
    assert.equal(service.getSessionMeta('ext-1')?.title, 'Auto Renamed Live Title');

    // Custom title is preserved across subsequent syncs
    service.renameSession('ext-1', 'My Pinned Custom Title');
    await service.listSessions();
    assert.equal(service.getSessionMeta('ext-1')?.title, 'My Pinned Custom Title');

    // 5. Fork session inherits metadata and loads copied transcript via session/load
    await service.setPermissionPolicy('ext-1', 'full-access');
    const forked = await service.forkSession('ext-1', { projectId: 'proj-1' });
    assert.equal(forked.sessionId, 'fork-1');
    assert.equal(forked.forkedFromSessionId, 'ext-1');
    assert.equal(forked.projectId, 'proj-1');
    assert.equal(forked.title, 'My Pinned Custom Title');
    assert.equal(service.getSession('fork-1'), null, 'forked session is not pre-seeded with empty events');

    const forkedView = await service.loadSessionView('fork-1');
    assert.equal(forkedView.permissionPolicy, 'full-access');
    assert.equal(forkedView.turns.length, 1);
    const forkedReply = forkedView.turns[0]!.turn.items.find(i => i.type === 'agentMessage');
    assert.equal(forkedReply?.text, 'Forked reply history');

    // 6. Permanent delete removes from disk hook, memory, and store
    unsub();
    const deleted = await service.deleteSession('fork-1');
    assert.deepEqual(deleted, { deleted: true, sessionId: 'fork-1' });
    assert.deepEqual(externallyDeleted, ['fork-1']);
    assert.equal(service.hasSession('fork-1'), false);
    assert.equal(service.listSidebarThreads(projects).threads.some(t => t.id === 'fork-1'), false);
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('parseAgyActiveConversationIds parses active and running lines from agy conversations list output', () => {
  const sample = [
    'ID                                    STATUS  STEPS  AGE  TITLE',
    '774b04d9-3cdc-430f-8c71-df6b2194f636  active  12     0m   Working on Yard',
    '11111111-2222-3333-4444-555555555555  idle    8      5m   Finished task',
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee  running 3      1m   Another live chat',
    '',
  ].join('\n');
  const active = parseAgyActiveConversationIds(sample);
  assert.deepEqual([...active].sort(), [
    '774b04d9-3cdc-430f-8c71-df6b2194f636',
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  ]);
});

test('AcpService tracks external active status transitions and isolates forked sidechats from main sidebar', async () => {
  const script = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let listCount = 0;
let forkCount = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock Agy', version: '1.6.1' }, agentCapabilities: { sessionCapabilities: { list: {}, load: {}, fork: {} } }, authMethods: [] } });
  } else if (msg.method === 'session/list') {
    listCount++;
    const updatedAt = listCount >= 3 ? '2026-12-21T12:10:00.000Z' : '2026-12-21T12:00:00.000Z';
    send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [
      { sessionId: 'main-1', cwd: '/workspace/proj', title: 'Main Agy Chat', updatedAt },
    ] } });
  } else if (msg.method === 'session/load') {
    const sid = msg.params.sessionId;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Hello' } } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: sid, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: listCount >= 3 ? 'Done externally' : 'Initial' } } } });
    send({ jsonrpc: '2.0', id: msg.id, result: {
      models: { currentModelId: 'm1', availableModels: [{ modelId: 'm1', name: 'M1' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/fork') {
    forkCount++;
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: 'side-' + forkCount,
      models: { currentModelId: 'm1', availableModels: [{ modelId: 'm1', name: 'M1' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  }
});
`;
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-external-sidechat-'));
  let externalActive = new Set<string>();
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
    probeExternalActiveSessions: async () => externalActive,
  });
  const projects = [{ id: 'proj-1', roots: ['/workspace/proj'] }];
  try {
    // 1. Initial idle sync + open session
    await service.listSessions();
    const initialView = await service.loadSessionView('main-1');
    assert.equal(initialView.externalRunning, false);

    const reloads: Array<{ externalRunning?: boolean }> = [];
    const unsub = service.subscribe('main-1', payload => {
      if (payload.type === 'reload') reloads.push({ externalRunning: payload.externalRunning });
    }, { skipInitialSnapshot: true });

    // 2. External session becomes active -> sidebar shows active, unread suppressed, reload pushed
    externalActive = new Set(['main-1']);
    await service.listSessions();
    let row = service.listSidebarThreads(projects).threads.find(t => t.id === 'main-1');
    assert.equal(row?.active, true);
    assert.equal(row?.unread, undefined);
    assert.equal(reloads.at(-1)?.externalRunning, true);

    // 3. External session finishes (idle + newer updatedAt) -> active clears, unread lights up, reload pushed
    externalActive = new Set();
    await service.listSessions();
    row = service.listSidebarThreads(projects).threads.find(t => t.id === 'main-1');
    assert.equal(row?.active, undefined);
    assert.equal(row?.unread, true);
    assert.equal(reloads.at(-1)?.externalRunning, false);

    const refreshedView = await service.loadSessionView('main-1');
    assert.equal(refreshedView.externalRunning, false);
    const reply = refreshedView.turns[0]?.turn.items.find(i => i.type === 'agentMessage');
    assert.equal(reply?.text, 'Done externally');
    unsub();

    // 4. Fork sidechat -> excluded from sidebar and main listSessions, exposed via listSidechats
    const side = await service.forkSession('main-1', { sidechat: true, title: 'Quick question' });
    assert.equal(side.sessionId, 'side-1');
    assert.equal(side.sidechat, true);
    assert.equal(side.parentSessionId, 'main-1');
    assert.equal(service.listSidebarThreads(projects).threads.some(t => t.id === 'side-1'), false);
    const mainList = await service.listSessions();
    assert.equal(mainList.sessions.some(s => s.sessionId === 'side-1'), false);

    const sidechats = service.listSidechats('main-1');
    assert.equal(sidechats.length, 1);
    assert.equal(sidechats[0]?.sessionId, 'side-1');
    assert.equal(sidechats[0]?.title, 'Quick question');
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService keeps long-running session/prompt alive past 30 minutes without timing out', async t => {
  const script = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let pendingPrompt = null;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock Agy', version: '1.6.4' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: 'long-1',
      models: { currentModelId: 'm1', availableModels: [{ modelId: 'm1', name: 'M1' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/prompt') {
    pendingPrompt = msg.id;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'long-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Waiting on scheduled timer...' } } } });
  } else if (msg.method === 'session/list') {
    send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [{ sessionId: 'long-1', cwd: '/workspace/proj', title: 'Long Session', updatedAt: '2026-12-26T02:45:00.000Z' }] } });
    if (pendingPrompt !== null) {
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'long-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: ' Finished after 35m.' } } } });
      send({ jsonrpc: '2.0', id: pendingPrompt, result: { stopReason: 'end_turn' } });
      pendingPrompt = null;
    }
  }
});
`;
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-long-prompt-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
  });
  try {
    const created = await service.createSession({ cwd: '/workspace/proj' });
    const events: AcpStreamPayload[] = [];
    let resolveFirstChunk!: () => void;
    const firstChunkSeen = new Promise<void>(resolve => { resolveFirstChunk = resolve; });
    let resolveComplete!: () => void;
    const completed = new Promise<void>(resolve => { resolveComplete = resolve; });

    const unsub = service.subscribe(created.sessionId, payload => {
      events.push(payload);
      if (payload.type === 'event' && payload.event.kind === 'agent_message_chunk') resolveFirstChunk();
      if (payload.type === 'event' && payload.event.kind === 'turn_complete') resolveComplete();
    }, { skipInitialSnapshot: true });

    t.mock.timers.enable({ apis: ['setTimeout'] });
    await service.sendPrompt(created.sessionId, 'Start scheduled task');
    await firstChunkSeen;

    // Advance past the old hardcoded 30-minute RPC timeout.
    t.mock.timers.tick(35 * 60_000);
    await new Promise<void>(resolve => setImmediate(resolve));

    const midSnapshot = service.getSession(created.sessionId);
    assert.equal(midSnapshot?.running, true, 'session must remain running past 30 minutes');
    assert.equal(
      events.some(e => e.type === 'event' && e.event.kind === 'error'),
      false,
      'must not emit ACP request timed out: session/prompt error',
    );

    // Trigger completion via the mock child and confirm clean turn_complete.
    await service.listSessions();
    await completed;

    const finalSnapshot = service.getSession(created.sessionId);
    assert.equal(finalSnapshot?.running, false);
    assert.equal(
      events.some(e => e.type === 'event' && e.event.kind === 'error'),
      false,
    );
    unsub();
  } finally {
    t.mock.timers.reset();
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService skips destructive session/load and session/close while a loaded session is externally active', async () => {
  const script = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let listCount = 0;
let loadCount = 0;
let closeCount = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock Agy', version: '1.6.4' }, agentCapabilities: { sessionCapabilities: { list: {}, load: {}, close: {} } }, authMethods: [] } });
  } else if (msg.method === 'session/list') {
    listCount++;
    const updatedAt = '2026-12-26T02:' + String(10 + listCount).padStart(2, '0') + ':00.000Z';
    send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [
      { sessionId: 'active-1', cwd: '/workspace/proj', title: 'Active Session', updatedAt },
    ] } });
  } else if (msg.method === 'session/load') {
    loadCount++;
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: msg.params.sessionId, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Work' } } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: msg.params.sessionId, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'load#' + loadCount + ':close#' + closeCount } } } });
    send({ jsonrpc: '2.0', id: msg.id, result: {
      models: { currentModelId: 'm1', availableModels: [{ modelId: 'm1', name: 'M1' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/close') {
    closeCount++;
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  }
});
`;
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-active-guard-'));
  let externalActive = new Set<string>();
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
    idleSessionLimit: 0,
    idleSessionTtlMs: 0,
    probeExternalActiveSessions: async () => externalActive,
  });
  try {
    // 1. Initial load when idle -> load#1
    await service.listSessions();
    const initial = await service.loadSessionView('active-1');
    assert.equal(initial.turns[0]?.turn.items.find(i => i.type === 'agentMessage')?.text, 'load#1:close#0');

    // 2. Session becomes active externally and advances updatedAt
    externalActive = new Set(['active-1']);
    await service.listSessions();

    // Explicit refresh / load while externally active must NOT send session/load (which triggers ForceStopCascadeTree in agy acp)
    const duringActiveView = await service.loadSessionView('active-1', undefined, { refresh: true });
    assert.equal(duringActiveView.externalRunning, true);
    assert.equal(duringActiveView.turns[0]?.turn.items.find(i => i.type === 'agentMessage')?.text, 'load#1:close#0');

    // Idle eviction must NOT send session/close while externally active
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    const afterEvictCheck = await service.loadSession('active-1', undefined, { refresh: true });
    assert.equal(afterEvictCheck.events.filter(e => e.kind === 'agent_message_chunk').at(-1)?.text, 'load#1:close#0');

    // 3. Once external run finishes, reload cleanly fetches updated transcript (load#2) without any premature close
    externalActive = new Set();
    await service.listSessions();
    const afterDone = await service.loadSessionView('active-1');
    assert.equal(afterDone.externalRunning, false);
    assert.equal(afterDone.turns[0]?.turn.items.find(i => i.type === 'agentMessage')?.text, 'load#2:close#0');

    // 4. Now that it is truly idle with no listeners, evictIdle closes it cleanly (close#1) and next load observes close#1
    await (service as unknown as { evictIdle(): Promise<void> }).evictIdle();
    const afterRealEvict = await service.loadSessionView('active-1');
    assert.equal(afterRealEvict.turns[0]?.turn.items.find(i => i.type === 'agentMessage')?.text, 'load#3:close#1');
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpService clears untimed session/prompt cleanly when subprocess exits unexpectedly', async () => {
  const script = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock Agy', version: '1.6.4' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: 'crash-1',
      models: { currentModelId: 'm1', availableModels: [{ modelId: 'm1', name: 'M1' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/prompt') {
    setTimeout(() => process.exit(1), 20);
  }
});
`;
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-crash-prompt-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    defaultCwd: '/workspace/proj',
    dataDir: dir,
  });
  try {
    const created = await service.createSession({ cwd: '/workspace/proj' });
    let resolveErr!: (msg: string) => void;
    const sawErr = new Promise<string>(resolve => { resolveErr = resolve; });
    const unsub = service.subscribe(created.sessionId, payload => {
      if (payload.type === 'event' && payload.event.kind === 'error') resolveErr(payload.event.message);
    }, { skipInitialSnapshot: true });

    await service.sendPrompt(created.sessionId, 'Trigger crash');
    const errMsg = await sawErr;
    assert.match(errMsg, /exited unexpectedly/i);
    assert.equal(service.getSession(created.sessionId)?.running, false);
    unsub();
  } finally {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  }
});
