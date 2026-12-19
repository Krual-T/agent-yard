import test from 'node:test';
import assert from 'node:assert/strict';
import { createAcpService, type AcpStreamPayload } from '../../packages/host-server/src/features/acp/acp-service.ts';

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
