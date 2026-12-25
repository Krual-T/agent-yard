import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  adaptAcpTurnFull,
  splitAcpEventTurns,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';
import { getAcpDialect } from '../../packages/agent-core/src/acp/dialects/index.ts';
import { resolveHarnessDefaultPermissionPolicy } from '../../packages/host-server/src/features/acp/acp-host-dialects.ts';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';

function dialectEvents(): AcpTranscriptEvent[] {
  return [
    { kind: 'user_message', id: 'turn-1', text: 'Inspect and wait', timestampMs: 1_000 },
    {
      kind: 'tool_call',
      toolCallId: 'focus-1',
      title: 'Run update_focus',
      toolKind: 'other',
      status: 'completed',
      rawInput: { focus: 'Inspecting the workspace' },
      timestampMs: 2_000,
    },
    {
      kind: 'tool_call',
      toolCallId: 'schedule-1',
      title: 'Run schedule',
      toolKind: 'other',
      status: 'completed',
      rawInput: { DurationSeconds: 45, Prompt: 'Check the build again' },
      timestampMs: 3_000,
    },
    {
      kind: 'tool_call',
      toolCallId: 'exec-1',
      title: 'Run tests',
      toolKind: 'execute',
      status: 'completed',
      rawInput: { CommandLine: 'npm test' },
      rawOutput: 'Duration: 2s\nCommand exited with code 2.\n\nCommand output:\n2 failed\n',
      timestampMs: 4_000,
    },
    { kind: 'agent_message_chunk', text: 'The build needs attention.', timestampMs: 5_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 6_000 },
  ];
}

test('AcpDialect keeps Antigravity translations thin and leaves unknown ACP tools generic', () => {
  assert.equal(getAcpDialect('antigravity').id, 'antigravity');
  assert.notEqual(getAcpDialect('unknown-acp').id, 'antigravity');

  const slice = splitAcpEventTurns(dialectEvents())[0]!;
  const antigravity = adaptAcpTurnFull(slice, {
    cwd: '/workspace',
    harnessId: 'antigravity',
  });
  const antigravityById = new Map(antigravity.turn.items.map(item => [item.id, item as Record<string, unknown>]));
  assert.equal(antigravityById.get('acp-tool-focus-1')?.type, 'reasoning');
  assert.deepEqual(antigravityById.get('acp-tool-focus-1')?.summary, ['Inspecting the workspace']);
  assert.equal(antigravityById.get('acp-tool-schedule-1')?.type, 'sleep');

  const command = antigravityById.get('acp-tool-exec-1')!;
  assert.equal(command.type, 'commandExecution');
  assert.equal(command.exitCode, 2);
  assert.equal(command.aggregatedOutput, '2 failed');
  assert.doesNotMatch(String(command.aggregatedOutput), /Command exited with code/);

  const generic = adaptAcpTurnFull(slice, {
    cwd: '/workspace',
    harnessId: 'unknown-acp',
  });
  const genericById = new Map(generic.turn.items.map(item => [item.id, item as Record<string, unknown>]));
  assert.equal(genericById.get('acp-tool-focus-1')?.type, 'mcpToolCall');
  assert.equal(genericById.get('acp-tool-schedule-1')?.type, 'mcpToolCall');
});

test('resolveHarnessDefaultPermissionPolicy reads only an isolated settings directory and safely falls back to ask', async t => {
  const homeDir = await mkdtemp(join(tmpdir(), 'yard-acp-policy-home-'));
  const geminiDir = join(homeDir, '.gemini');
  const settingsDir = join(geminiDir, 'antigravity-cli');
  const settingsPath = join(settingsDir, 'settings.json');
  t.after(async () => { await rm(homeDir, { recursive: true, force: true }); });
  await mkdir(settingsDir, { recursive: true });

  await writeFile(settingsPath, JSON.stringify({ toolPermission: 'always-proceed' }), 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'full-access');

  await writeFile(settingsPath, JSON.stringify({ toolPermission: 'accept-edits' }), 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'accept-edits');

  await writeFile(settingsPath, '{broken-json', 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'ask');

  await rm(settingsPath);
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'ask');
  assert.equal(resolveHarnessDefaultPermissionPolicy('other-acp', { homeDir }), 'ask');

  const customGeminiDir = join(homeDir, 'custom-gemini');
  await mkdir(join(customGeminiDir, 'antigravity-cli'), { recursive: true });
  await writeFile(join(customGeminiDir, 'antigravity-cli/settings.json'), JSON.stringify({ toolPermission: 'always-proceed' }), 'utf8');
  assert.equal(
    resolveHarnessDefaultPermissionPolicy('antigravity', {
      homeDir,
      env: { GEMINI_DIR: customGeminiDir },
    }),
    'full-access',
  );
});

test('AcpService exposes its default permission policy and loadSession preserves a chosen catalog model', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-acp-model-guard-'));
  t.after(async () => { await rm(dataDir, { recursive: true, force: true }); });

  const script = `
    const readline = require('node:readline');
    const rl = readline.createInterface({ input: process.stdin });
    const send = message => process.stdout.write(JSON.stringify(message) + '\\n');
    rl.on('line', line => {
      if (!line.trim()) return;
      const message = JSON.parse(line);
      if (message.method === 'initialize') {
        send({ jsonrpc: '2.0', id: message.id, result: {
          protocolVersion: 1,
          agentInfo: { name: 'Model Guard Mock', version: '1.0.0' },
          agentCapabilities: {},
          authMethods: [],
        } });
      } else if (message.method === 'session/new') {
        send({ jsonrpc: '2.0', id: message.id, result: {
          sessionId: 'new-session',
          models: {
            currentModelId: 'model-a',
            availableModels: [{ modelId: 'model-a', name: 'Model A' }],
          },
          modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
        } });
      } else if (message.method === 'session/load') {
        send({ jsonrpc: '2.0', id: message.id, result: {
          models: {
            currentModelId: 'model-legacy',
            availableModels: [{ modelId: 'model-legacy', name: 'Legacy model' }],
          },
          modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
        } });
      } else if (message.id !== undefined) {
        send({ jsonrpc: '2.0', id: message.id, result: {} });
      }
    });
  `;

  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', script],
    defaultCwd: '/workspace',
    dataDir,
    harnessId: 'unknown-acp',
  });
  try {
    const status = await service.status();
    assert.equal(status.defaultPermissionPolicy, 'ask');

    await service.createSession({ cwd: '/workspace' });
    assert.equal(service.store.getCatalog('unknown-acp')?.defaultModelId, 'model-a');

    await service.loadSession('legacy-session', '/workspace');
    assert.equal(
      service.store.getCatalog('unknown-acp')?.defaultModelId,
      'model-a',
      'loading an old session must not overwrite the selected default model',
    );
  } finally {
    await service.close();
  }
});
