import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAcpService, type AcpChangeEvent, type AcpStreamPayload } from '../../packages/host-server/src/features/acp/acp-service.ts';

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
