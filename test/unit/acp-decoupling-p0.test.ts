import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { register } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  acpEventsToTurns,
  adaptAcpTurnFull,
  adaptAcpTurnSummary,
  antigravityDialect,
  classifyShellCommand,
  extractAcpSchedulesFromEvents,
  extractAcpSubagentsFromEvents,
  getAcpDialect,
  isRunningWorkItem,
  parseAcpSessionUpdate,
  splitAcpEventTurns,
  standardDialect,
  turnChanges,
  turnTranscriptBlocks,
  type AcpAdaptedTurn,
  type AcpDialectToolContext,
  type AcpScheduleInfo,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';
import {
  antigravityHostAdapter,
  formatAntigravityPromptError,
  isAntigravityTransientModelError,
  parseAgyActiveConversationIds as parseAgyActiveConversationIdsFromAdapter,
} from '../../packages/host-server/src/features/acp/adapters/antigravity.ts';
import {
  getAcpHostAdapter,
  noopHostAdapter,
} from '../../packages/host-server/src/features/acp/adapters/index.ts';
import type {
  AcpHostAdapter,
  AcpHostAdapterContext,
} from '../../packages/host-server/src/features/acp/adapters/types.ts';
import { resolveHarnessDefaultPermissionPolicy } from '../../packages/host-server/src/features/acp/acp-host-dialects.ts';
import {
  createAcpService,
  formatAcpPromptError,
  isTransientModelResolutionError,
  parseAgyActiveConversationIds,
  type AcpService,
  type AcpStreamPayload,
} from '../../packages/host-server/src/features/acp/acp-service.ts';

type ToolItem = Record<string, unknown>;

function itemsById(adapted: AcpAdaptedTurn): Map<string, ToolItem> {
  return new Map(adapted.turn.items.map(item => [item.id, item as ToolItem]));
}

function expectToolCall(event: AcpTranscriptEvent | null): Extract<AcpTranscriptEvent, { kind: 'tool_call' }> {
  assert.ok(event, 'expected a parsed ACP event');
  if (event.kind !== 'tool_call') assert.fail(`expected tool_call, got ${event.kind}`);
  return event;
}

function expectToolCallUpdate(event: AcpTranscriptEvent | null): Extract<AcpTranscriptEvent, { kind: 'tool_call_update' }> {
  assert.ok(event, 'expected a parsed ACP event');
  if (event.kind !== 'tool_call_update') assert.fail(`expected tool_call_update, got ${event.kind}`);
  return event;
}

function parseWireUpdates(updates: Array<Record<string, unknown>>, startMs = 1_000, stepMs = 1_000): AcpTranscriptEvent[] {
  return updates.map((update, index) => {
    const parsed = parseAcpSessionUpdate(update, startMs + index * stepMs);
    assert.ok(parsed, `expected ACP session update #${index} to parse`);
    return parsed;
  });
}

function waitForPayload(
  service: AcpService,
  sessionId: string,
  predicate: (payload: AcpStreamPayload) => boolean,
  timeoutMs = 5_000,
): Promise<AcpStreamPayload> {
  return new Promise((resolve, reject) => {
    let unsubscribe: (() => void) | undefined;
    const timer = setTimeout(() => {
      unsubscribe?.();
      reject(new Error(`Timed out waiting for ACP stream payload on ${sessionId}`));
    }, timeoutMs);
    unsubscribe = service.subscribe(sessionId, payload => {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      unsubscribe?.();
      resolve(payload);
    }, { skipInitialSnapshot: true });
  });
}

function stripSourceComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter(line => !line.trim().startsWith('//'))
    .join('\n')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function stripCouplingNoise(source: string): string {
  return stripSourceComments(source)
    .split('\n')
    .filter(line => !/^\s*(?:export|import)\b.*from\s+['"][^'"]*antigravity[^'"]*['"]/.test(line))
    .join('\n');
}

function errorPromptScript(placeholder: string): string {
  return `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(message) { process.stdout.write(JSON.stringify(message) + '\\n'); }
let attempts = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (message.method === 'initialize') {
    send({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: 1, agentInfo: { name: 'Error Mock', version: '1' }, agentCapabilities: {}, authMethods: [] } });
  } else if (message.method === 'session/new') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessionId: 'sess-err', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (message.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  } else if (message.method === 'session/prompt') {
    attempts += 1;
    send({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: 'failed to construct executor: unknown model key ${placeholder}: model not found (attempt ' + attempts + ')' } });
  } else if (message.id !== undefined) {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  }
});
`;
}

function makeErrorService(dir: string, harnessId: string, placeholder: string, hostAdapter?: AcpHostAdapter): AcpService {
  return createAcpService({
    bin: process.execPath,
    args: ['-e', errorPromptScript(placeholder)],
    defaultCwd: dir,
    dataDir: dir,
    geminiDir: join(dir, 'gemini-empty'),
    harnessId,
    ...(hostAdapter ? { hostAdapter } : {}),
  });
}

const schedulePromptScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(message) { process.stdout.write(JSON.stringify(message) + '\\n'); }
rl.on('line', line => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (message.method === 'initialize') {
    send({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: 1, agentInfo: { name: 'Schedule Mock', version: '1' }, agentCapabilities: {}, authMethods: [] } });
  } else if (message.method === 'session/new') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessionId: 'sched-sess', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (message.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  } else if (message.method === 'session/prompt') {
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sched-sess', update: {
      sessionUpdate: 'tool_call', toolCallId: 'sched-1', name: 'schedule', title: 'Run schedule', kind: 'other', status: 'completed',
      args: { DurationSeconds: 900, Prompt: '检查构建', TimerCondition: 'never' },
    } } });
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sched-sess', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: '定时已启动' } } } });
    send({ jsonrpc: '2.0', id: message.id, result: { stopReason: 'end_turn' } });
  } else if (message.id !== undefined) {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  }
});
`;

const lifecycleMockScript = `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(message) { process.stdout.write(JSON.stringify(message) + '\\n'); }
const cwd = process.env.YARD_TEST_CWD;
rl.on('line', line => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (message.method === 'initialize') {
    send({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: 1, agentInfo: { name: 'Lifecycle Mock', version: '1' }, agentCapabilities: {}, authMethods: [] } });
  } else if (message.method === 'session/new') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessionId: 'sess-life', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (message.method === 'session/list') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessions: [
      { sessionId: 'sess-life', cwd, title: 'Life session', updatedAt: '2020-01-01T00:00:00Z' },
      { sessionId: 'ext-live', cwd, title: 'External live', updatedAt: '2020-01-02T00:00:00Z' },
      { sessionId: 'sess-replay', cwd, title: 'Replay session', updatedAt: '2020-01-03T00:00:00Z' },
      { sessionId: 'sess-enrich-boom', cwd, title: 'Boom session', updatedAt: '2020-01-04T00:00:00Z' },
    ] } });
  } else if (message.method === 'session/load') {
    const sessionId = message.params.sessionId;
    setTimeout(() => {
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId, update: { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Replay prompt' } } } });
      send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Replay answer' } } } });
      send({ jsonrpc: '2.0', id: message.id, result: { modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
    }, 10);
  } else if (message.method === 'session/prompt') {
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: message.params.sessionId, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Live ok' } } } });
    send({ jsonrpc: '2.0', id: message.id, result: { stopReason: 'end_turn' } });
  } else if (message.method === 'session/close') {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  } else if (message.id !== undefined) {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  }
});
`;

// ---------------------------------------------------------------------------
// A. Wire parsing lossless & backward compatible
// ---------------------------------------------------------------------------

test('A1 parseAcpSessionUpdate preserves canonical tool name, raw args, and _meta losslessly', () => {
  const parsed = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call',
    toolCallId: 'mcp-1',
    name: '  call_mcp_tool  ',
    kind: 'execute',
    title: 'MCP Tool yard_read_thread',
    status: 'in_progress',
    args: { ServerName: 'yard', ToolName: 'yard_read_thread', Arguments: { threadId: 't1' } },
    _meta: { traceId: 'trace-1', nested: { ok: true } },
  }, 1_234));
  assert.equal(parsed.toolName, 'call_mcp_tool');
  assert.deepEqual(parsed.rawArgs, { ServerName: 'yard', ToolName: 'yard_read_thread', Arguments: { threadId: 't1' } });
  assert.deepEqual(parsed.meta, { traceId: 'trace-1', nested: { ok: true } });
  assert.equal(parsed.title, 'MCP Tool yard_read_thread');
  assert.equal(parsed.toolKind, 'execute');
  assert.equal(parsed.status, 'in_progress');
  assert.equal(parsed.timestampMs, 1_234);
});

test('A2 parseAcpSessionUpdate preserves extended fields on tool_call_update and applies the title fallback chain', () => {
  const parsed = expectToolCallUpdate(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call_update',
    toolCallId: 'tc-update',
    name: '  run_command  ',
    kind: 'execute',
    status: 'completed',
    args: { CommandLine: 'ls' },
    _meta: { source: 'agy' },
  }, 2_000));
  assert.equal(parsed.toolName, 'run_command');
  assert.deepEqual(parsed.rawArgs, { CommandLine: 'ls' });
  assert.deepEqual(parsed.meta, { source: 'agy' });
  assert.equal(parsed.title, 'run_command');
  assert.equal(parsed.toolKind, 'execute');
  assert.equal(parsed.status, 'completed');

  const byKind = expectToolCallUpdate(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call_update', toolCallId: 'tc-kind', kind: 'execute', status: 'completed',
  }, 2_100));
  assert.equal(byKind.title, 'execute');

  const bare = expectToolCallUpdate(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call_update', toolCallId: 'tc-bare',
  }, 2_200));
  assert.equal(bare.title, undefined, "the 'Tool call' fallback is only defined for tool_call");
  assert.equal(Object.hasOwn(bare, 'toolName'), false);
  assert.equal(Object.hasOwn(bare, 'rawArgs'), false);
  assert.equal(Object.hasOwn(bare, 'meta'), false);
});

test('A3 parseAcpSessionUpdate tool_call title falls back title -> name -> kind -> Tool call', () => {
  const fromName = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 't1', name: 'call_mcp_tool', kind: 'execute', status: 'in_progress',
  }, 10));
  assert.equal(fromName.title, 'call_mcp_tool');

  const fromKind = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 't2', kind: 'execute', status: 'in_progress',
  }, 11));
  assert.equal(fromKind.title, 'execute');

  const fallback = expectToolCall(parseAcpSessionUpdate({ sessionUpdate: 'tool_call', toolCallId: 't3' }, 12));
  assert.equal(fallback.title, 'Tool call');

  const whitespaceTitle = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 't4', title: '   ', name: 'schedule', status: 'completed',
  }, 13));
  assert.equal(whitespaceTitle.title, 'schedule');

  const explicit = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 't5', title: 'Run tests', name: 'run_command', status: 'completed',
  }, 14));
  assert.equal(explicit.title, 'Run tests');
});

test('A4 parseAcpSessionUpdate omits extended keys on plain payloads and tolerates malformed extensions', () => {
  const minimalTool = expectToolCall(parseAcpSessionUpdate(
    { sessionUpdate: 'tool_call', toolCallId: 'tc1', title: 'List files', kind: 'read', status: 'in_progress' },
    12,
  ));
  assert.equal(Object.hasOwn(minimalTool, 'toolName'), false);
  assert.equal(Object.hasOwn(minimalTool, 'rawArgs'), false);
  assert.equal(Object.hasOwn(minimalTool, 'meta'), false);
  assert.equal(minimalTool.title, 'List files');
  assert.equal(minimalTool.toolKind, 'read');
  assert.equal(minimalTool.status, 'in_progress');
  assert.equal(minimalTool.timestampMs, 12);

  const minimalUpdate = expectToolCallUpdate(parseAcpSessionUpdate(
    { sessionUpdate: 'tool_call_update', toolCallId: 'tc1', status: 'completed' },
    13,
  ));
  assert.equal(Object.hasOwn(minimalUpdate, 'toolName'), false);
  assert.equal(Object.hasOwn(minimalUpdate, 'rawArgs'), false);
  assert.equal(Object.hasOwn(minimalUpdate, 'meta'), false);
  assert.equal(minimalUpdate.title, undefined);

  const malformed = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call',
    toolCallId: 'tc2',
    title: 'Malformed',
    name: '   ',
    args: null,
    _meta: ['not', 'a', 'record'],
    status: 'completed',
  }, 14));
  assert.equal(Object.hasOwn(malformed, 'toolName'), false);
  assert.equal(Object.hasOwn(malformed, 'rawArgs'), true);
  assert.equal(malformed.rawArgs, null);
  assert.equal(Object.hasOwn(malformed, 'meta'), false);

  const nonStringName = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 'tc3', title: 'N', name: 42, _meta: 'raw', kind: 'other', status: 'completed',
  }, 15));
  assert.equal(Object.hasOwn(nonStringName, 'toolName'), false);
  assert.equal(Object.hasOwn(nonStringName, 'meta'), false);

  const nullMeta = expectToolCall(parseAcpSessionUpdate({
    sessionUpdate: 'tool_call', toolCallId: 'tc4', title: 'N', _meta: null, status: 'completed',
  }, 16));
  assert.equal(Object.hasOwn(nullMeta, 'meta'), false);

  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }, 17),
    { kind: 'agent_message_chunk', text: 'hi', timestampMs: 17 },
  );
  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'plan', entries: [{ content: 'Step one', status: 'in_progress', priority: 'high' }] }, 18),
    { kind: 'plan', entries: [{ content: 'Step one', priority: 'high', status: 'in_progress' }], timestampMs: 18 },
  );
});

// ---------------------------------------------------------------------------
// B. Dialect registry & zero AGY leakage isolation
// ---------------------------------------------------------------------------

function agyIsolationEvents(): AcpTranscriptEvent[] {
  return [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Run checks' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'focus-1', name: 'update_focus', title: 'Run update_focus',
        kind: 'other', status: 'completed', args: { focus: 'Inspecting repo' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'steps-1', name: 'update_steps', title: 'Run update_steps',
        kind: 'other', status: 'completed',
        args: { steps: [{ title: 'Inspect', status: 'completed' }, { title: 'Patch', status: 'in_progress' }] },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-1', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed',
        args: { DurationSeconds: 900, Prompt: '检查构建', TimerCondition: 'never' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'mcp-1', name: 'call_mcp_tool', title: 'MCP Tool yard_read_thread',
        kind: 'execute', status: 'completed',
        args: { ServerName: 'yard', ToolName: 'yard_read_thread', Arguments: { threadId: 't1' } },
        rawOutput: { content: [{ type: 'text', text: 'thread body' }] },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'exec-1', name: 'run_command', title: 'Run tests',
        kind: 'execute', status: 'completed',
        args: { CommandLine: 'npm test', toolSummary: 'Run unit tests' },
        rawOutput: 'Duration: 2s\nCommand exited with code 2.\n\nCommand output:\n2 failed\n',
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-1', name: 'invoke_subagent', title: 'Run invoke_subagent',
        kind: 'other', status: 'in_progress',
        args: { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' },
      },
      {
        sessionUpdate: 'tool_call_update', toolCallId: 'sub-1', status: 'completed',
        rawOutput: { conversationId: '11111111-2222-3333-4444-555555555555' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Done' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 10_000 },
  ];
}

test('B1 getAcpDialect resolves canonical ids, aliases, whitespace, and standard fallback', () => {
  assert.equal(getAcpDialect('antigravity'), antigravityDialect);
  assert.equal(getAcpDialect('Antigravity'), antigravityDialect);
  assert.equal(getAcpDialect('agy'), antigravityDialect);
  assert.equal(getAcpDialect(' AGY '), antigravityDialect);
  assert.equal(getAcpDialect(), antigravityDialect);
  assert.equal(getAcpDialect('claude-code'), standardDialect);
  assert.equal(getAcpDialect('unknown-acp'), standardDialect);
  assert.equal(getAcpDialect(''), standardDialect);

  assert.equal(antigravityDialect.id, 'antigravity');
  assert.ok(antigravityDialect.aliases?.includes('agy'));
  assert.deepEqual(antigravityDialect.builtinSlashCommands, [
    'goal', 'compact', 'schedule', 'browser', 'plan', 'grill-me', 'teamwork', 'learn', 'boost', 'swarm', 'usage', 'artifact',
  ]);
  assert.equal(standardDialect.id, 'standard');
  assert.deepEqual(standardDialect.builtinSlashCommands, []);
});

test('B2 antigravity dialect translates AGY tool calls end-to-end', () => {
  const events = agyIsolationEvents();
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const byId = itemsById(adapted);

  const focus = byId.get('acp-tool-focus-1');
  assert.equal(focus?.type, 'reasoning');
  assert.deepEqual(focus?.summary, ['Inspecting repo']);
  assert.deepEqual(focus?.content, ['Inspecting repo']);

  assert.equal(byId.has('acp-tool-steps-1'), false);
  assert.deepEqual(adapted.turn.plan, {
    explanation: null,
    steps: [
      { step: 'Inspect', status: 'completed' },
      { step: 'Patch', status: 'inProgress' },
    ],
  });

  const scheduleItem = byId.get('acp-tool-sched-1');
  assert.equal(scheduleItem?.type, 'sleep');
  assert.equal(scheduleItem?.mode, 'scheduled');
  assert.equal(scheduleItem?.scheduleState, 'fired');
  assert.equal(scheduleItem?.durationMs, 900_000);
  assert.equal(scheduleItem?.startedAtMs, 4_000);
  assert.equal(scheduleItem?.fireAtMs, 904_000);
  assert.equal(scheduleItem?.prompt, '检查构建');
  assert.equal(scheduleItem?.timerCondition, 'never');
  assert.equal(scheduleItem?.status, 'completed');
  assert.deepEqual(adapted.schedules, [{
    id: 'sched-1',
    mode: 'scheduled',
    state: 'fired',
    durationMs: 900_000,
    startedAtMs: 4_000,
    fireAtMs: 904_000,
    prompt: '检查构建',
    timerCondition: 'never',
  }]);

  const mcp = byId.get('acp-tool-mcp-1');
  assert.equal(mcp?.type, 'mcpToolCall');
  assert.equal(mcp?.server, 'yard');
  assert.equal(mcp?.tool, 'yard_read_thread');
  assert.deepEqual(mcp?.arguments, { threadId: 't1' });
  assert.equal(mcp?.status, 'completed');
  assert.equal(mcp?.error, null);
  assert.equal(mcp?.acpToolKind, 'execute');
  assert.deepEqual(mcp?.acpLocations, []);

  const exec = byId.get('acp-tool-exec-1');
  assert.equal(exec?.type, 'commandExecution');
  assert.equal(exec?.command, 'npm test');
  assert.equal(exec?.commandSummary, 'Run unit tests');
  assert.equal(exec?.exitCode, 2);
  assert.equal(String(exec?.aggregatedOutput).trim(), '2 failed');
  assert.deepEqual(exec?.commandActions, classifyShellCommand('npm test'));

  const sub = byId.get('acp-tool-sub-1');
  assert.equal(sub?.type, 'mcpToolCall');
  assert.equal(sub?.server, 'subagent');
  assert.equal(sub?.tool, 'research: Codebase Researcher');
  assert.equal(sub?.status, 'completed');
  assert.deepEqual(sub?.arguments, { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' });
  assert.ok(sub?.error === null || sub?.error === undefined);
  assert.ok(sub?.result);

  assert.deepEqual(
    extractAcpSubagentsFromEvents(events, { harnessId: 'antigravity' }),
    [{ id: '11111111-2222-3333-4444-555555555555', name: 'Codebase Researcher', status: 'completed' }],
  );
  assert.deepEqual(
    extractAcpSchedulesFromEvents(events, { harnessId: 'antigravity' }),
    adapted.schedules,
  );
});

test('B3 unregistered harnesses receive zero AGY translation leakage on the same wire stream', () => {
  const events = agyIsolationEvents();
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'claude-code' });
  assert.ok(adapted);
  const byId = itemsById(adapted);

  const focus = byId.get('acp-tool-focus-1');
  assert.equal(focus?.type, 'mcpToolCall');
  assert.equal(focus?.server, 'acp');
  assert.equal(focus?.tool, 'update_focus');

  assert.equal(byId.get('acp-tool-steps-1')?.type, 'mcpToolCall');
  assert.equal(adapted.turn.plan, undefined);

  const sched = byId.get('acp-tool-sched-1');
  assert.equal(sched?.type, 'mcpToolCall');
  assert.equal('schedules' in adapted, false);

  const mcp = byId.get('acp-tool-mcp-1');
  assert.equal(mcp?.type, 'commandExecution');
  assert.equal(Object.hasOwn(mcp ?? {}, 'commandSummary'), false);

  const exec = byId.get('acp-tool-exec-1');
  assert.equal(exec?.type, 'commandExecution');
  assert.equal(Object.hasOwn(exec ?? {}, 'commandSummary'), false);
  assert.match(String(exec?.aggregatedOutput), /Command exited with code 2/);
  assert.notEqual(exec?.exitCode, 2);

  const sub = byId.get('acp-tool-sub-1');
  assert.equal(sub?.type, 'mcpToolCall');
  assert.equal(sub?.server, 'acp');
  assert.equal(sub?.tool, 'invoke_subagent');

  assert.deepEqual(extractAcpSchedulesFromEvents(events, { harnessId: 'claude-code' }), []);
  assert.deepEqual(extractAcpSubagentsFromEvents(events, { harnessId: 'claude-code' }), []);
  assert.deepEqual(
    extractAcpSubagentsFromEvents(events),
    [{ id: '11111111-2222-3333-4444-555555555555', name: 'Codebase Researcher', status: 'completed' }],
  );
});

test('B4 call_mcp_tool wins over execute kind for both name-matched and ServerName/ToolName payloads', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Call MCP', timestampMs: 1_000 },
    {
      kind: 'tool_call', toolCallId: 'mcp-by-server', title: 'MCP Tool', toolKind: 'execute', status: 'completed',
      rawInput: { ServerName: 'yard', ToolName: 'yard_read_thread' }, timestampMs: 2_000,
    },
    {
      kind: 'tool_call', toolCallId: 'mcp-by-name', title: 'MCP Tool broken', toolKind: 'execute', status: 'failed',
      toolName: 'call_mcp_tool', rawInput: { ToolName: 'yard_write_thread' }, rawOutput: 'boom', timestampMs: 3_000,
    },
    { kind: 'agent_message_chunk', text: 'Done', timestampMs: 4_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 4_500 },
  ];
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const byId = itemsById(adapted);

  const byServer = byId.get('acp-tool-mcp-by-server');
  assert.equal(byServer?.type, 'mcpToolCall');
  assert.equal(byServer?.server, 'yard');
  assert.equal(byServer?.tool, 'yard_read_thread');
  assert.deepEqual(byServer?.arguments, {});
  assert.equal(byServer?.status, 'completed');
  assert.equal(byServer?.error, null);
  assert.equal(byServer?.acpToolKind, 'execute');

  const byName = byId.get('acp-tool-mcp-by-name');
  assert.equal(byName?.type, 'mcpToolCall');
  assert.equal(byName?.server, 'acp');
  assert.equal(byName?.tool, 'yard_write_thread');
  assert.equal(byName?.status, 'failed');
  assert.deepEqual(byName?.error, { message: 'boom' });
});

test('B5 antigravity dialect handles empty focus/steps and leaves unknown tools to the standard translator', () => {
  const emptyFocus = antigravityDialect.translateToolCall({
    toolCallId: 'f1', title: 'Run update_focus', toolName: 'update_focus', rawInput: {},
  });
  assert.equal(emptyFocus.handled, true);
  assert.equal(emptyFocus.item, null);

  const focus = antigravityDialect.translateToolCall({
    toolCallId: 'f2', title: 'Any title', toolName: 'update_focus', rawInput: { focus: 'Checking repo' },
  });
  assert.equal(focus.handled, true);
  assert.equal((focus.item as unknown as ToolItem).type, 'reasoning');
  assert.deepEqual((focus.item as unknown as ToolItem).summary, ['Checking repo']);

  const emptySteps = antigravityDialect.translateToolCall({
    toolCallId: 's1', title: 'Run update_steps', toolName: 'update_steps', rawInput: { steps: [] },
  });
  assert.equal(emptySteps.handled, true);
  assert.equal(emptySteps.item, null);
  assert.equal(emptySteps.plan, undefined);

  const steps = antigravityDialect.translateToolCall({
    toolCallId: 's2', title: 'Run update_steps', toolName: 'update_steps',
    rawInput: { steps: [{ title: 'Inspect', status: 'completed' }] },
  });
  assert.equal(steps.handled, true);
  assert.equal(steps.item, null);
  assert.deepEqual(steps.plan, { explanation: null, steps: [{ step: 'Inspect', status: 'completed' }] });

  const unknown = antigravityDialect.translateToolCall({
    toolCallId: 'x1', title: 'Read file', toolName: 'read_file', toolKind: 'read', rawInput: { Path: 'a.ts' },
  });
  assert.equal(unknown.handled, false);
  assert.equal(unknown.item, null);

  assert.deepEqual(
    antigravityDialect.classifySummaryTool?.({
      toolCallId: 'f3', title: 'Run update_focus', toolName: 'update_focus', rawInput: { focus: 'Checking' },
    }),
    { kind: 'reasoning', hasText: true },
  );
  assert.deepEqual(
    antigravityDialect.classifySummaryTool?.({
      toolCallId: 'f4', title: 'Run update_focus', toolName: 'update_focus', rawInput: { focus: '' },
    }),
    { kind: 'reasoning', hasText: false },
  );
  assert.deepEqual(
    antigravityDialect.classifySummaryTool?.({
      toolCallId: 's3', title: 'Run update_steps', toolName: 'update_steps',
      rawInput: { steps: [{ title: 'Inspect', status: 'completed' }] },
    }),
    { kind: 'plan', plan: { explanation: null, steps: [{ step: 'Inspect', status: 'completed' }] } },
  );
  assert.equal(
    antigravityDialect.classifySummaryTool?.({
      toolCallId: 'r1', title: 'Read file', toolKind: 'read', rawInput: { Path: 'a.ts' },
    }),
    null,
  );
});

test('B6 summary projection keeps AGY reasoning/plan un-folded while standard harnesses fold them as work', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u-focus', text: 'Hi', timestampMs: 1_000 },
    {
      kind: 'tool_call', toolCallId: 'focus-1', title: 'Run update_focus', toolKind: 'other', status: 'completed',
      toolName: 'update_focus', rawInput: { focus: 'Replying' }, timestampMs: 2_000,
    },
    {
      kind: 'tool_call', toolCallId: 'steps-1', title: 'Run update_steps', toolKind: 'other', status: 'completed',
      toolName: 'update_steps', rawInput: { steps: [{ title: 'Inspect', status: 'completed' }] }, timestampMs: 2_500,
    },
    { kind: 'agent_message_chunk', text: 'Hello!', timestampMs: 3_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 3_500 },
  ];
  const slice = splitAcpEventTurns(events)[0]!;

  const agySummary = adaptAcpTurnSummary(slice, { isLast: true, running: false, cwd: '/workspace', harnessId: 'antigravity' });
  assert.equal(agySummary.turn.itemsView, 'full');
  assert.deepEqual(agySummary.turn.items.map(item => item.type), ['userMessage', 'agentMessage']);
  assert.deepEqual(agySummary.turn.plan, { explanation: null, steps: [{ step: 'Inspect', status: 'completed' }] });

  const standardSummary = adaptAcpTurnSummary(slice, { isLast: true, running: false, cwd: '/workspace', harnessId: 'claude-code' });
  assert.equal(standardSummary.turn.itemsView, 'summary');
  assert.equal(standardSummary.turn.plan, undefined);
  assert.equal(standardSummary.schedules, undefined);
});

// ---------------------------------------------------------------------------
// C. schedule async state machine & summary propagation
// ---------------------------------------------------------------------------

function scheduleCtx(overrides: Partial<AcpDialectToolContext> = {}): AcpDialectToolContext {
  return {
    toolCallId: 'sched-1',
    toolName: 'schedule',
    title: 'Run schedule',
    toolKind: 'other',
    status: 'completed',
    rawInput: { DurationSeconds: 900, Prompt: '检查构建', TimerCondition: 'never' },
    startedAtMs: 4_000,
    ...overrides,
  };
}

function liveScheduleEvents(): AcpTranscriptEvent[] {
  return [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Set a timer' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-live', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed',
        args: { DurationSeconds: 900, Prompt: '检查构建', TimerCondition: 'never' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: '定时已设置' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 4_000 },
  ];
}

test('C1 antigravityDialect.extractSchedule resolves the full schedule state matrix', () => {
  const extract = (overrides: Partial<AcpDialectToolContext>) =>
    antigravityDialect.extractSchedule?.(scheduleCtx(overrides)) ?? null;

  const live = extract({});
  assert.ok(live);
  assert.equal(live.id, 'sched-1');
  assert.equal(live.mode, 'scheduled');
  assert.equal(live.state, 'scheduled');
  assert.equal(live.durationMs, 900_000);
  assert.equal(live.startedAtMs, 4_000);
  assert.equal(live.fireAtMs, 904_000);
  assert.equal(live.prompt, '检查构建');
  assert.equal(live.timerCondition, 'never');

  assert.equal(extract({ hasSubsequentActivity: true })?.state, 'fired');

  const historical = extract({ startedAtMs: undefined });
  assert.equal(historical?.state, 'fired');
  assert.equal(historical?.fireAtMs, undefined);

  const cron = extract({ rawInput: { CronExpression: '*/5 * * * *' } });
  assert.equal(cron?.state, 'scheduled');
  assert.equal(cron?.cronExpression, '*/5 * * * *');
  assert.equal(cron?.durationMs, 0);
  assert.equal(cron?.fireAtMs, undefined);

  // Cron remains scheduled even with subsequent activity; failure wins over cron.
  assert.equal(
    extract({ rawInput: { CronExpression: '*/5 * * * *' }, hasSubsequentActivity: true })?.state,
    'scheduled',
  );
  assert.equal(
    extract({ rawInput: { CronExpression: '*/5 * * * *', DurationSeconds: 60 }, status: 'failed' })?.state,
    'cancelled',
  );
  assert.equal(extract({ status: 'failed' })?.state, 'cancelled');
  assert.equal(extract({ status: 'error' })?.state, 'cancelled');
});

test('C2 antigravityDialect.extractSchedule clamps malformed durations without NaN or Infinity', () => {
  const extract = (rawInput: Record<string, unknown>) =>
    antigravityDialect.extractSchedule?.(scheduleCtx({ rawInput })) ?? null;

  const negative = extract({ DurationSeconds: -5, Prompt: 'bad' });
  assert.ok(negative);
  assert.equal(negative.durationMs, 0);
  assert.equal(Number.isFinite(negative.durationMs), true);
  assert.equal(negative.fireAtMs, undefined);
  assert.equal(negative.state, 'scheduled');

  const nan = extract({ DurationSeconds: Number.NaN, Prompt: 'nan' });
  assert.ok(nan);
  assert.equal(nan.durationMs, 0);
  assert.equal(Number.isNaN(nan.durationMs), false);

  const infinite = extract({ DurationSeconds: Number.POSITIVE_INFINITY, Prompt: 'inf' });
  assert.ok(infinite);
  assert.equal(infinite.durationMs, 0);
  assert.equal(Number.isFinite(infinite.durationMs), true);

  const zeroMs = extract({ durationMs: 0, Prompt: 'zero' });
  assert.ok(zeroMs);
  assert.equal(zeroMs.durationMs, 0);
  assert.equal(zeroMs.fireAtMs, undefined);

  const explicitMs = extract({ durationMs: 1_500, DurationSeconds: 900, Prompt: 'prefer ms' });
  assert.ok(explicitMs);
  assert.equal(explicitMs.durationMs, 1_500);
  assert.equal(explicitMs.fireAtMs, 5_500);

  const nanMs = extract({ durationMs: Number.NaN, Prompt: 'nan ms' });
  assert.ok(nanMs);
  assert.equal(nanMs.durationMs, 0);
  assert.equal(Number.isFinite(nanMs.durationMs), true);
});

test('C3 live schedule turn produces scheduled state, fire time, and matching schedule extraction', () => {
  const events = liveScheduleEvents();
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  assert.ok(adapted.schedules?.length === 1);
  const sched = adapted.schedules[0]!;
  assert.equal(sched.id, 'sched-live');
  assert.equal(sched.mode, 'scheduled');
  assert.equal(sched.state, 'scheduled');
  assert.equal(sched.durationMs, 900_000);
  assert.equal(sched.startedAtMs, 2_000);
  assert.equal(sched.fireAtMs, 902_000);
  assert.equal(sched.prompt, '检查构建');
  assert.equal(sched.timerCondition, 'never');

  const item = itemsById(adapted).get('acp-tool-sched-live');
  assert.equal(item?.type, 'sleep');
  assert.equal(item?.mode, 'scheduled');
  assert.equal(item?.scheduleState, 'scheduled');
  assert.equal(item?.startedAtMs, 2_000);
  assert.equal(item?.fireAtMs, 902_000);

  const extracted = extractAcpSchedulesFromEvents(events, { harnessId: 'antigravity' });
  assert.deepEqual(extracted, adapted.schedules);
});

test('C4 inline schedule summary retains a standalone item and schedule metadata without empty Work', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 406_000 });
  const events = liveScheduleEvents();
  const [slice] = splitAcpEventTurns(events);
  assert.ok(slice);
  const full = adaptAcpTurnFull(slice, { isLast: true, running: false, cwd: '/workspace', harnessId: 'antigravity' });
  const summary = adaptAcpTurnSummary(slice, { isLast: true, running: false, cwd: '/workspace', harnessId: 'antigravity' });

  assert.equal(summary.turn.id, full.turn.id);
  assert.deepEqual(summary.turn.items.map(item => item.type), ['userMessage', 'sleep', 'agentMessage']);
  assert.deepEqual(summary.turn.items.map(item => item.id), full.turn.items.map(item => item.id));
  assert.equal(summary.turn.plan, undefined);
  assert.ok(summary.schedules?.length === 1);
  assert.deepEqual(summary.schedules, full.schedules);
  assert.equal(summary.schedules[0]!.state, 'scheduled');
  assert.equal(summary.schedules[0]!.fireAtMs, 902_000);

  const projection = turnTranscriptBlocks(summary.turn.items, false, summary.turn.itemsView !== 'full', {
    streaming: false,
    turnStatus: summary.turn.status,
  });
  const cards = projection.blocks.filter(block => block.kind === 'activity' && block.itemIds?.includes('acp-tool-sched-live'));
  assert.equal(cards.length, 1);
  assert.equal(cards[0]!.sectionKey, undefined);
  assert.equal(projection.blocks.some(block => block.kind === 'activity' && block.headerOnly), false);
});

test('C5 a later tool call fires a timer while trailing chunks and tool updates do not', () => {
  const withLaterTool: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Set and continue' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-a', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed', args: { DurationSeconds: 300, Prompt: 'later' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'read-a', name: 'read_file', title: 'Read a.ts',
        kind: 'read', status: 'completed', args: { Path: 'a.ts' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Continuing' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 6_000 },
  ];
  const [afterTool] = acpEventsToTurns(withLaterTool, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(afterTool);
  assert.equal(afterTool.schedules?.[0]?.state, 'fired');
  assert.equal(itemsById(afterTool).get('acp-tool-sched-a')?.scheduleState, 'fired');

  const updateOnly: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Set and wait' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'read-b', name: 'read_file', title: 'Read b.ts',
        kind: 'read', status: 'in_progress', args: { Path: 'b.ts' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-b', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed', args: { DurationSeconds: 300, Prompt: 'wait' },
      },
      { sessionUpdate: 'tool_call_update', toolCallId: 'read-b', status: 'completed' },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Waiting' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 6_000 },
  ];
  const [afterUpdate] = acpEventsToTurns(updateOnly, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(afterUpdate);
  assert.equal(afterUpdate.schedules?.[0]?.state, 'scheduled');
  assert.equal(itemsById(afterUpdate).get('acp-tool-sched-b')?.scheduleState, 'scheduled');
});

test('C6 multi-turn schedule states combine isLast, cron, and failure rules', () => {
  const events: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'First turn' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-turn1', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed', args: { DurationSeconds: 600, Prompt: 'early timer' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'First scheduled' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 5_000 },
    { kind: 'user_message', id: 'u-turn2', text: 'Second turn', timestampMs: 6_000 },
    ...parseWireUpdates([
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-cron', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed', args: { CronExpression: '*/10 * * * *', Prompt: 'cron' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-failed', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'failed', args: { DurationSeconds: 60, Prompt: 'boom' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sched-turn2', name: 'schedule', title: 'Run schedule',
        kind: 'other', status: 'completed', args: { DurationSeconds: 600, Prompt: 'last timer' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Second scheduled' } },
    ], 7_000, 1_000),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 12_000 },
  ];

  const turns = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.equal(turns.length, 2);
  assert.equal(turns[0]?.schedules?.[0]?.id, 'sched-turn1');
  assert.equal(turns[0]?.schedules?.[0]?.state, 'fired');

  const turn2States = new Map((turns[1]?.schedules ?? []).map(schedule => [schedule.id, schedule.state]));
  assert.equal(turn2States.get('sched-cron'), 'scheduled');
  assert.equal(turn2States.get('sched-failed'), 'cancelled');
  assert.equal(turn2States.get('sched-turn2'), 'scheduled');

  const all = extractAcpSchedulesFromEvents(events, { harnessId: 'antigravity' });
  assert.deepEqual(all.map(schedule => schedule.id), ['sched-turn1', 'sched-cron', 'sched-failed', 'sched-turn2']);
  const allStates = new Map(all.map(schedule => [schedule.id, schedule.state]));
  assert.equal(allStates.get('sched-turn1'), 'fired');
  assert.equal(allStates.get('sched-cron'), 'scheduled');
  assert.equal(allStates.get('sched-failed'), 'cancelled');
  assert.equal(allStates.get('sched-turn2'), 'scheduled');
});

test('C7 replayed schedules without timestamps fire one-shot timers while preserving cron schedules', () => {
  const replayedUpdates: Array<Record<string, unknown>> = [
    { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Replayed turn' } },
    {
      sessionUpdate: 'tool_call', toolCallId: 'sched-replay-cron', name: 'schedule', title: 'Run schedule',
      kind: 'other', status: 'completed', args: { CronExpression: '*/15 * * * *', Prompt: 'replay cron' },
    },
    {
      sessionUpdate: 'tool_call', toolCallId: 'sched-replay-failed', name: 'schedule', title: 'Run schedule',
      kind: 'other', status: 'failed', args: { DurationSeconds: 60, Prompt: 'replay failed' },
    },
    {
      sessionUpdate: 'tool_call', toolCallId: 'sched-replay-timer', name: 'schedule', title: 'Run schedule',
      kind: 'other', status: 'completed', args: { DurationSeconds: 300, Prompt: 'replay timer' },
    },
    { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Replayed answer' } },
  ];
  const events: AcpTranscriptEvent[] = replayedUpdates.map(update => {
    const parsed = parseAcpSessionUpdate(update, undefined, { replayed: true });
    if (!parsed) assert.fail('replayed update should parse');
    return parsed;
  });

  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const states = new Map((adapted.schedules ?? []).map(schedule => [schedule.id, schedule]));
  assert.equal(states.get('sched-replay-cron')?.state, 'scheduled');
  assert.equal(states.get('sched-replay-cron')?.cronExpression, '*/15 * * * *');
  assert.equal(states.get('sched-replay-failed')?.state, 'cancelled');

  const timer = states.get('sched-replay-timer');
  assert.equal(timer?.state, 'fired');
  assert.equal(timer?.startedAtMs, undefined);
  assert.equal(timer?.fireAtMs, undefined);

  const item = itemsById(adapted).get('acp-tool-sched-replay-timer');
  assert.equal(item?.type, 'sleep');
  assert.equal(item?.scheduleState, 'fired');
  assert.equal(Object.hasOwn(item ?? {}, 'fireAtMs'), false);
});

test('C8 isRunningWorkItem treats in-progress sleep items as running work', () => {
  type WorkItem = Parameters<typeof isRunningWorkItem>[0];
  const sleepItem = (status?: string) => ({
    id: 's1', type: 'sleep', ...(status ? { status } : {}), durationMs: 900_000,
  } as unknown as WorkItem);

  assert.equal(isRunningWorkItem(sleepItem('inProgress'), 0, 0, true), true);
  assert.equal(isRunningWorkItem(sleepItem('running'), 0, 0, true), true);
  assert.equal(isRunningWorkItem(sleepItem('inProgress'), 0, 1, false), true);
  assert.equal(isRunningWorkItem(sleepItem('completed'), 0, 0, true), false);
  assert.equal(isRunningWorkItem(sleepItem('failed'), 0, 0, true), false);
});

// ---------------------------------------------------------------------------
// D. subagent two-phase merge, edit_file Edits[] fallback, rspill summary
// ---------------------------------------------------------------------------

test('D1 extractAcpSubagentsFromEvents merges two-phase tool_call and tool_call_update payloads', () => {
  const twoPhase: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Run a subagent' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-two-phase', name: 'invoke_subagent',
        title: 'Run invoke_subagent', kind: 'other', status: 'in_progress',
        args: { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' },
      },
      {
        sessionUpdate: 'tool_call_update', toolCallId: 'sub-two-phase', status: 'completed',
        rawOutput: { conversationId: 'aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb' },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Subagent done' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 6_000 },
  ];

  assert.deepEqual(extractAcpSubagentsFromEvents(twoPhase), [{
    id: 'aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb',
    name: 'Codebase Researcher',
    status: 'completed',
  }]);
  assert.deepEqual(
    extractAcpSubagentsFromEvents(twoPhase, { harnessId: 'antigravity' }),
    extractAcpSubagentsFromEvents(twoPhase),
  );
  assert.deepEqual(extractAcpSubagentsFromEvents(twoPhase, { harnessId: 'claude-code' }), []);

  const updateOnly = [
    ...parseWireUpdates([
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-update-only', name: 'invoke_subagent',
        title: 'Subagent task', kind: 'other', status: 'in_progress',
      },
      {
        sessionUpdate: 'tool_call_update', toolCallId: 'sub-update-only', status: 'completed',
        args: { TypeName: 'review', Role: 'Reviewer' },
        rawOutput: { conversationId: 'bbbbbbbb-4444-5555-6666-cccccccccccc' },
      },
    ]),
  ];
  assert.deepEqual(extractAcpSubagentsFromEvents(updateOnly, { harnessId: 'antigravity' }), [{
    id: 'bbbbbbbb-4444-5555-6666-cccccccccccc',
    name: 'Reviewer',
    status: 'completed',
  }]);

  const failed = [
    ...parseWireUpdates([
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-failed', name: 'invoke_subagent',
        title: 'Run invoke_subagent', kind: 'other', status: 'failed',
        args: { TypeName: 'debug', Role: 'Debugger' },
        rawOutput: { conversationId: 'cccccccc-7777-8888-9999-dddddddddddd' },
      },
    ]),
  ];
  assert.deepEqual(extractAcpSubagentsFromEvents(failed, { harnessId: 'antigravity' }), [{
    id: 'cccccccc-7777-8888-9999-dddddddddddd',
    name: 'Debugger',
    status: 'errored',
  }]);

  const noId = [
    ...parseWireUpdates([
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-no-id', name: 'invoke_subagent',
        title: 'Run invoke_subagent', kind: 'other', status: 'completed',
        args: { TypeName: 'research', Role: 'Codebase Researcher' },
        rawOutput: { status: 'ok' },
      },
    ]),
  ];
  assert.deepEqual(extractAcpSubagentsFromEvents(noId, { harnessId: 'antigravity' }), []);
});

test('D2 AGY subagent translation merges updates into mcpToolCall and surfaces failure errors', () => {
  const events: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Delegate' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-two-phase', name: 'invoke_subagent',
        title: 'Run invoke_subagent', kind: 'other', status: 'in_progress',
        args: { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' },
      },
      {
        sessionUpdate: 'tool_call_update', toolCallId: 'sub-two-phase', status: 'completed',
        content: [{ type: 'text', text: 'subagent finished' }],
        rawOutput: { conversationId: 'aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb' },
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'sub-broken', name: 'invoke_subagent',
        title: 'Run invoke_subagent', kind: 'other', status: 'failed',
        args: { TypeName: 'review', Role: 'Reviewer' },
        rawOutput: 'subagent crashed with boom',
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Done' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 6_000 },
  ];
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const byId = itemsById(adapted);

  const ok = byId.get('acp-tool-sub-two-phase');
  assert.equal(ok?.type, 'mcpToolCall');
  assert.equal(ok?.server, 'subagent');
  assert.equal(ok?.tool, 'research: Codebase Researcher');
  assert.equal(ok?.status, 'completed');
  assert.deepEqual(ok?.arguments, { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' });
  assert.ok(ok?.error === null || ok?.error === undefined);
  assert.ok(ok?.result);

  const broken = byId.get('acp-tool-sub-broken');
  assert.equal(broken?.type, 'mcpToolCall');
  assert.equal(broken?.server, 'subagent');
  assert.equal(broken?.tool, 'review: Reviewer');
  assert.equal(broken?.status, 'failed');
  assert.ok(broken?.error);
  assert.match(String((broken?.error as { message?: unknown })?.message ?? ''), /boom/);
});

test('D3 edit_file without diff blocks falls back to Edits[] unified diffs and turnChanges counts', () => {
  const events: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Patch two lines' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'edit-1', name: 'edit_file', title: 'Edit file',
        kind: 'edit', status: 'completed',
        args: {
          Path: 'src/demo.ts',
          Edits: [
            { Target: 'const alpha = 1;', Replacement: 'const alpha = 2;' },
            { Target: 'const beta = 10;', Replacement: 'const beta = 20;' },
          ],
        },
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Patched' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 5_000 },
  ];
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const item = itemsById(adapted).get('acp-tool-edit-1');
  assert.equal(item?.type, 'fileChange');
  const changes = item?.changes as Array<{ path: string; kind: { type: string }; diff: string }>;
  assert.equal(Array.isArray(changes), true);
  assert.equal(changes.length, 1);
  assert.equal(changes[0]!.path, 'src/demo.ts');
  assert.equal(changes[0]!.kind.type, 'update');
  assert.match(changes[0]!.diff, /-const alpha = 1;/);
  assert.match(changes[0]!.diff, /\+const alpha = 2;/);
  assert.match(changes[0]!.diff, /-const beta = 10;/);
  assert.match(changes[0]!.diff, /\+const beta = 20;/);

  const stats = turnChanges(adapted.turn, '/workspace');
  assert.equal(stats.added, 2);
  assert.equal(stats.removed, 2);
  assert.equal(stats.files.length, 1);
  assert.equal(stats.files[0]!.path, 'src/demo.ts');
});

test('D4 run_command relays toolSummary and falls back to a readable rspill commandSummary', () => {
  const events: AcpTranscriptEvent[] = [
    ...parseWireUpdates([
      { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'Run checks' } },
      {
        sessionUpdate: 'tool_call', toolCallId: 'exec-summary', name: 'run_command', title: 'Run tests',
        kind: 'execute', status: 'completed',
        args: { CommandLine: 'npm test', toolSummary: 'Run unit tests' },
        rawOutput: 'Duration: 2s\nCommand exited with code 2.\n\nCommand output:\n2 failed\n',
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'exec-rspill', name: 'run_command', title: 'Run shell',
        kind: 'execute', status: 'completed',
        args: { CommandLine: 'rspill run --b64 ZWNobyBoaQ== --max-lines 20' },
        rawOutput: 'Duration: 1s\nCommand exited with code 0.\n\nCommand output:\nok\n',
      },
      {
        sessionUpdate: 'tool_call', toolCallId: 'exec-plain', name: 'run_command', title: 'List files',
        kind: 'execute', status: 'completed',
        args: { CommandLine: 'ls -la' },
        rawOutput: 'Duration: 0.1s\nCommand exited with code 0.\n\nCommand output:\ntotal 0\n',
      },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Checked' } },
    ]),
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 5_000 },
  ];
  const [adapted] = acpEventsToTurns(events, { cwd: '/workspace', harnessId: 'antigravity' });
  assert.ok(adapted);
  const byId = itemsById(adapted);

  const summarized = byId.get('acp-tool-exec-summary');
  assert.equal(summarized?.type, 'commandExecution');
  assert.equal(summarized?.command, 'npm test');
  assert.equal(summarized?.commandSummary, 'Run unit tests');
  assert.deepEqual(summarized?.commandActions, classifyShellCommand('npm test'));
  assert.equal(summarized?.exitCode, 2);
  assert.equal(String(summarized?.aggregatedOutput).trim(), '2 failed');

  const rspill = byId.get('acp-tool-exec-rspill');
  assert.equal(rspill?.type, 'commandExecution');
  assert.equal(rspill?.command, 'rspill run --b64 ZWNobyBoaQ== --max-lines 20');
  assert.equal(rspill?.commandSummary, 'Run shell command');
  assert.equal(rspill?.exitCode, 0);

  const plain = byId.get('acp-tool-exec-plain');
  assert.equal(plain?.command, 'ls -la');
  assert.equal(Object.hasOwn(plain ?? {}, 'commandSummary'), false);
});

test('D5 antigravity dialect normalizes execute envelopes and resolves command display metadata', () => {
  const normalize = antigravityDialect.normalizeExecuteOutput;
  assert.ok(normalize);
  const envelope = 'Duration: 2s\nCommand exited with code 2.\n\nCommand output:\n2 failed\n';
  const stripped = normalize(envelope, null);
  assert.equal(stripped.exitCode, 2);
  assert.equal(stripped.output.trim(), '2 failed');
  assert.doesNotMatch(stripped.output, /Command exited with code/);

  const explicitExit = normalize(envelope, 7);
  assert.equal(explicitExit.exitCode, 7);
  assert.equal(explicitExit.output.trim(), '2 failed');

  const plain = normalize('plain output', null);
  assert.equal(plain.exitCode, null);
  assert.equal(plain.output.trim(), 'plain output');

  const display = antigravityDialect.extractCommandDisplay;
  assert.ok(display);
  const makeCtx = (overrides: Partial<AcpDialectToolContext>): AcpDialectToolContext => ({
    toolCallId: 'cmd-1',
    title: 'Run command',
    toolKind: 'execute',
    rawInput: {},
    ...overrides,
  });

  assert.deepEqual(
    display(makeCtx({ toolName: 'run_command', rawInput: { CommandLine: 'npm test', toolSummary: 'Run unit tests' } })),
    { command: 'npm test', summary: 'Run unit tests' },
  );
  assert.deepEqual(
    display(makeCtx({ toolName: 'run_command', rawInput: { CommandLine: 'rspill run --b64 abc' } })),
    { command: 'rspill run --b64 abc', summary: 'Run shell command' },
  );
  assert.deepEqual(
    display(makeCtx({ toolName: 'run_command', rawInput: { CommandLine: '  rspill run --b64 xyz --max-lines 5' } })),
    { command: 'rspill run --b64 xyz --max-lines 5', summary: 'Run shell command' },
  );
  assert.deepEqual(
    display(makeCtx({ toolName: 'run_command', rawInput: { CommandLine: 'ls -la' } })),
    { command: 'ls -la' },
  );
  assert.deepEqual(
    display(makeCtx({ toolName: 'custom_exec', toolKind: 'EXECUTE', rawInput: { command: 'pwd' } })),
    { command: 'pwd' },
  );
  assert.deepEqual(
    display(makeCtx({ toolName: 'run_command', toolKind: 'execute', rawInput: {} })),
    { command: 'Run command' },
  );
  assert.equal(
    display(makeCtx({ toolName: 'read_file', toolKind: 'read', rawInput: { Path: 'a.ts' } })),
    null,
  );
});

// ---------------------------------------------------------------------------
// E. AcpHostAdapter isolation & AcpService integration with fake ACP processes
// ---------------------------------------------------------------------------

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));

function fakeAgyBinScript(logPath: string): string {
  return `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
if (args[0] === 'conversations') {
  fs.appendFileSync(${JSON.stringify(logPath)}, args.join(' ') + '\\n');
  if (args[1] === 'list') {
    process.stdout.write('ID                                    STATUS  STEPS  AGE  TITLE\\n774b04d9-3cdc-430f-8c71-df6b2194f636  active  12     0m   Working on Yard\\n');
    process.exit(0);
  }
  if (args[1] === 'clean') {
    const id = args[args.length - 1];
    if (id === 'missing-conv') {
      process.stderr.write('no saved conversations matched ' + id + '\\n');
      process.exit(1);
    }
    process.exit(0);
  }
  process.exit(0);
}
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(message) { process.stdout.write(JSON.stringify(message) + '\\n'); }
rl.on('line', line => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (message.method === 'initialize') {
    send({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: 1, agentInfo: { name: 'Fake AGY', version: '1' }, agentCapabilities: {}, authMethods: [] } });
  } else if (message.method === 'session/new') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessionId: 'missing-conv', modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] } } });
  } else if (message.method === 'session/list') {
    send({ jsonrpc: '2.0', id: message.id, result: { sessions: [] } });
  } else if (message.id !== undefined) {
    send({ jsonrpc: '2.0', id: message.id, result: {} });
  }
});
`;
}

test('E1 getAcpHostAdapter resolves canonical ids and aliases with a noop standard fallback', () => {
  assert.equal(getAcpHostAdapter('antigravity'), antigravityHostAdapter);
  assert.equal(getAcpHostAdapter('Antigravity'), antigravityHostAdapter);
  assert.equal(getAcpHostAdapter('agy'), antigravityHostAdapter);
  assert.equal(getAcpHostAdapter(' AGY '), antigravityHostAdapter);
  assert.equal(getAcpHostAdapter('claude-code'), noopHostAdapter);
  assert.equal(getAcpHostAdapter('unknown-acp'), noopHostAdapter);
  assert.equal(getAcpHostAdapter(''), noopHostAdapter);
  assert.equal(getAcpHostAdapter(), noopHostAdapter);

  assert.equal(antigravityHostAdapter.id, 'antigravity');
  assert.ok(antigravityHostAdapter.aliases?.includes('agy'));
  assert.equal(noopHostAdapter.id, 'standard');
  assert.equal(noopHostAdapter.resolveDefaultPermissionPolicy, undefined);
  assert.equal(noopHostAdapter.probeExternalActiveSessions, undefined);
  assert.equal(noopHostAdapter.deleteExternalSession, undefined);
  assert.equal(noopHostAdapter.enrichReplayedEvents, undefined);
});

test('E2 antigravity host adapter owns session probing, error copy, and permission policy resolution', async t => {
  const sample = [
    'ID                                    STATUS  STEPS  AGE  TITLE',
    '774b04d9-3cdc-430f-8c71-df6b2194f636  active  12     0m   Working on Yard',
    '11111111-2222-3333-4444-555555555555  idle    8      5m   Finished task',
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee  running 3      1m   Another live chat',
    '',
  ].join('\n');

  const adapterActive = parseAgyActiveConversationIdsFromAdapter(sample);
  const forwardedActive = parseAgyActiveConversationIds(sample);
  const expected = ['774b04d9-3cdc-430f-8c71-df6b2194f636', 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'];
  assert.deepEqual([...adapterActive].sort(), expected);
  assert.deepEqual([...forwardedActive].sort(), expected);

  const transient = 'failed to construct executor: unknown model key MODEL_PLACEHOLDER_M535: model not found';
  assert.equal(isAntigravityTransientModelError(transient), true);
  assert.equal(isAntigravityTransientModelError('permission denied'), false);
  assert.equal(isTransientModelResolutionError(transient), isAntigravityTransientModelError(transient));
  assert.match(formatAntigravityPromptError(transient), /loadCodeAssist EOF/);
  assert.match(formatAntigravityPromptError(transient), /Antigravity/);
  assert.equal(formatAntigravityPromptError('permission denied'), 'permission denied');
  assert.equal(formatAcpPromptError(transient), formatAntigravityPromptError(transient));
  assert.equal(antigravityHostAdapter.isTransientModelResolutionError?.(transient), true);
  const adapterFormatted = antigravityHostAdapter.formatPromptError?.(transient);
  assert.equal(typeof adapterFormatted, 'string');
  assert.match(String(adapterFormatted), /loadCodeAssist EOF/);
  const plainFormatted = antigravityHostAdapter.formatPromptError?.('permission denied');
  assert.ok(plainFormatted === null || plainFormatted === 'permission denied');

  const homeDir = await mkdtemp(join(tmpdir(), 'yard-acp-host-policy-'));
  t.after(async () => { await rm(homeDir, { recursive: true, force: true }); });
  const settingsDir = join(homeDir, '.gemini', 'antigravity-cli');
  const settingsPath = join(settingsDir, 'settings.json');
  await mkdir(settingsDir, { recursive: true });

  await writeFile(settingsPath, JSON.stringify({ toolPermission: 'always-proceed' }), 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'full-access');
  assert.equal(resolveHarnessDefaultPermissionPolicy('agy', { homeDir }), 'full-access');
  assert.equal(resolveHarnessDefaultPermissionPolicy('claude-code', { homeDir }), 'ask');

  await writeFile(settingsPath, JSON.stringify({ toolPermission: 'accept-edits' }), 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'accept-edits');
  assert.equal(
    antigravityHostAdapter.resolveDefaultPermissionPolicy?.({ harnessId: 'antigravity', bin: 'agy', homeDir }),
    'accept-edits',
  );

  await writeFile(settingsPath, '{broken-json', 'utf8');
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'ask');

  await rm(settingsPath);
  assert.equal(resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir }), 'ask');

  const customGeminiDir = join(homeDir, 'custom-gemini');
  await mkdir(join(customGeminiDir, 'antigravity-cli'), { recursive: true });
  await writeFile(
    join(customGeminiDir, 'antigravity-cli', 'settings.json'),
    JSON.stringify({ toolPermission: 'always-proceed' }),
    'utf8',
  );
  assert.equal(
    resolveHarnessDefaultPermissionPolicy('antigravity', { homeDir, env: { GEMINI_DIR: customGeminiDir } }),
    'full-access',
  );
});

test('E3 getAcpHostAdapter exposes permission policy only for registered hosts', async t => {
  const homeDir = await mkdtemp(join(tmpdir(), 'yard-acp-host-resolve-'));
  t.after(async () => { await rm(homeDir, { recursive: true, force: true }); });
  const settingsDir = join(homeDir, '.gemini', 'antigravity-cli');
  await mkdir(settingsDir, { recursive: true });
  await writeFile(join(settingsDir, 'settings.json'), JSON.stringify({ toolPermission: 'always-proceed' }), 'utf8');

  const agy = getAcpHostAdapter('agy');
  assert.equal(typeof agy.resolveDefaultPermissionPolicy, 'function');
  assert.equal(
    agy.resolveDefaultPermissionPolicy?.({ harnessId: 'agy', bin: '/usr/local/bin/agy', homeDir }),
    'full-access',
  );

  const standard = getAcpHostAdapter('claude-code');
  assert.equal(standard.resolveDefaultPermissionPolicy, undefined);
  assert.equal(resolveHarnessDefaultPermissionPolicy('unknown-acp', { homeDir }), 'ask');
});

test('E4 antigravity host adapter runs agy CLI only when the binary basename is agy', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-agy-bin-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });
  const logPath = join(dir, 'conversations.log');

  const agyPath = join(dir, 'agy');
  await writeFile(agyPath, fakeAgyBinScript(logPath), 'utf8');
  await chmod(agyPath, 0o755);
  await mkdir(join(dir, 'data-agy'), { recursive: true });

  const agyService = createAcpService({
    bin: agyPath,
    defaultCwd: dir,
    dataDir: join(dir, 'data-agy'),
    harnessId: 'antigravity',
  });
  try {
    const status = await agyService.status();
    assert.equal(status.available, true);

    await agyService.listSessions();
    const created = await agyService.createSession({ cwd: dir });
    assert.equal(created.sessionId, 'missing-conv');
    assert.deepEqual(await agyService.deleteSession('missing-conv'), { deleted: true, sessionId: 'missing-conv' });
    assert.deepEqual(await agyService.deleteSession('ext-clean'), { deleted: true, sessionId: 'ext-clean' });

    const invocations = (await readFile(logPath, 'utf8'))
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
    assert.ok(invocations.includes('conversations list --limit 0 --sort age'));
    assert.ok(invocations.includes('conversations clean --yes missing-conv'));
    assert.ok(invocations.includes('conversations clean --yes ext-clean'));
  } finally {
    await agyService.close();
  }

  const nonAgyLogPath = join(dir, 'not-agy.log');
  const notAgyPath = join(dir, 'not-agy');
  await writeFile(notAgyPath, fakeAgyBinScript(nonAgyLogPath), 'utf8');
  await chmod(notAgyPath, 0o755);
  await mkdir(join(dir, 'data-not-agy'), { recursive: true });

  const nonAgyService = createAcpService({
    bin: notAgyPath,
    defaultCwd: dir,
    dataDir: join(dir, 'data-not-agy'),
    harnessId: 'antigravity',
  });
  try {
    await nonAgyService.listSessions();
    assert.deepEqual(await nonAgyService.deleteSession('ext-clean'), { deleted: true, sessionId: 'ext-clean' });
    const nonAgyLog = await readFile(nonAgyLogPath, 'utf8').catch(() => '');
    assert.equal(nonAgyLog.trim(), '');
  } finally {
    await nonAgyService.close();
  }
});

test('E5 AcpService delegates host lifecycle hooks to an injected hostAdapter', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-host-adapter-lifecycle-'));
  const dataDir = join(dir, 'data');
  const geminiDir = join(dir, 'gemini');
  await mkdir(dataDir, { recursive: true });
  await mkdir(geminiDir, { recursive: true });

  const calls: string[] = [];
  const contexts: AcpHostAdapterContext[] = [];
  let enrichError = false;

  const hostAdapter: AcpHostAdapter = {
    id: 'test-adapter',
    resolveDefaultPermissionPolicy: ctx => {
      calls.push('resolveDefaultPermissionPolicy');
      contexts.push(ctx);
      return 'accept-edits';
    },
    probeExternalActiveSessions: async ctx => {
      calls.push('probeExternalActiveSessions');
      contexts.push(ctx);
      return new Set(['ext-live']);
    },
    deleteExternalSession: async (sessionId, ctx) => {
      calls.push(`deleteExternalSession:${sessionId}`);
      contexts.push(ctx);
    },
    enrichReplayedEvents: async (sessionId, events, ctx) => {
      calls.push(`enrichReplayedEvents:${sessionId}`);
      contexts.push(ctx);
      if (enrichError) throw new Error('enrich failed');
      return [...events, { kind: 'agent_message_chunk', text: 'ENRICHED', timestampMs: 9_000 }];
    },
  };

  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', lifecycleMockScript],
    defaultCwd: dir,
    dataDir,
    geminiDir,
    harnessId: 'custom-acp',
    hostAdapter,
    env: { ...process.env, YARD_TEST_CWD: dir },
  });
  t.after(async () => {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });

  const status = await service.status();
  assert.equal(status.defaultPermissionPolicy, 'accept-edits');
  assert.ok(calls.includes('resolveDefaultPermissionPolicy'));

  await service.listSessions();
  assert.ok(calls.includes('probeExternalActiveSessions'));
  const sidebar = service.listSidebarThreads([{ id: 'proj-life', roots: [dir] }]);
  assert.equal(sidebar.threads.find(thread => thread.id === 'ext-live')?.active, true);

  const replayView = await service.loadSessionView('sess-replay', dir);
  assert.ok(calls.includes('enrichReplayedEvents:sess-replay'));
  assert.match(JSON.stringify(replayView.turns), /ENRICHED/);

  const deleted = await service.deleteSession('sess-life');
  assert.equal(deleted.deleted, true);
  assert.ok(calls.includes('deleteExternalSession:sess-life'));

  enrichError = true;
  const boomView = await service.loadSessionView('sess-enrich-boom', dir);
  assert.ok(calls.includes('enrichReplayedEvents:sess-enrich-boom'));
  assert.match(JSON.stringify(boomView.turns), /Replay answer/);

  assert.ok(contexts.length > 0);
  for (const ctx of contexts) {
    assert.equal(ctx.harnessId, 'custom-acp');
    assert.equal(ctx.bin, process.execPath);
    assert.equal(ctx.geminiDir, geminiDir);
  }
});

test('E6 MODEL_PLACEHOLDER prompt errors respect harness adapter isolation and transient retries', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-model-errors-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });

  const runErrorFlow = async (harnessId: string, placeholder: string, hostAdapter?: AcpHostAdapter) => {
    const subDir = join(dir, `${harnessId}-${placeholder}`);
    await mkdir(subDir, { recursive: true });
    const service = makeErrorService(subDir, harnessId, placeholder, hostAdapter);
    try {
      const session = await service.createSession({ cwd: subDir });
      assert.equal(session.sessionId, 'sess-err');
      const errorPromise = waitForPayload(
        service,
        'sess-err',
        payload => payload.type === 'event' && payload.event.kind === 'error',
        10_000,
      );
      await service.sendPrompt('sess-err', 'Hello');
      const payload = await errorPromise;
      if (payload.type !== 'event' || payload.event.kind !== 'error') assert.fail('expected error event');
      const stored = service.getSession('sess-err')?.events.find(event => event.kind === 'error');
      return {
        message: payload.event.message,
        storedMessage: stored?.kind === 'error' ? stored.message : undefined,
      };
    } finally {
      await service.close();
    }
  };

  const unknown = await runErrorFlow('unknown-acp', 'MODEL_PLACEHOLDER_X');
  assert.match(unknown.message, /MODEL_PLACEHOLDER_X/);
  assert.match(unknown.message, /attempt 1/);
  assert.doesNotMatch(unknown.message, /loadCodeAssist EOF/);
  assert.doesNotMatch(unknown.message, /Antigravity/);
  assert.equal(unknown.storedMessage, unknown.message);

  const antigravity = await runErrorFlow('antigravity', 'MODEL_PLACEHOLDER_M535');
  assert.match(antigravity.message, /attempt 2/);
  assert.match(antigravity.message, /loadCodeAssist EOF/);
  assert.match(antigravity.message, /Antigravity/);

  const customAdapter: AcpHostAdapter = {
    id: 'custom-errors',
    isTransientModelResolutionError: message => message.includes('unknown model key'),
    formatPromptError: message => `custom-advisor: ${message}`,
  };
  const custom = await runErrorFlow('unknown-acp', 'MODEL_PLACEHOLDER_Y', customAdapter);
  assert.match(custom.message, /attempt 2/);
  assert.match(custom.message, /^custom-advisor: /);
});

test('E7 AcpService publishes schedule info through session meta and SSE meta payloads', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-schedule-meta-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', schedulePromptScript],
    defaultCwd: dir,
    dataDir: dir,
    harnessId: 'antigravity',
  });
  t.after(async () => {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });

  const created = await service.createSession({ cwd: dir });
  assert.equal(created.sessionId, 'sched-sess');

  const metaPromise = waitForPayload(
    service,
    'sched-sess',
    payload => payload.type === 'meta'
      && ((payload as unknown as { schedules?: AcpScheduleInfo[] }).schedules ?? []).some(item => item.id === 'sched-1'),
    10_000,
  );
  const donePromise = waitForPayload(
    service,
    'sched-sess',
    payload => payload.type === 'event' && payload.event.kind === 'turn_complete',
    10_000,
  );
  await service.sendPrompt('sched-sess', '启动定时');
  const metaPayload = await metaPromise;
  await donePromise;

  const metaSchedules = (metaPayload as unknown as { schedules?: AcpScheduleInfo[] }).schedules ?? [];
  const sessionMeta = service.getSessionMeta('sched-sess');
  assert.ok(sessionMeta?.schedules?.length === 1);
  const sched = sessionMeta.schedules[0]!;
  assert.equal(sched.id, 'sched-1');
  assert.equal(sched.mode, 'scheduled');
  assert.equal(sched.state, 'scheduled');
  assert.equal(sched.durationMs, 900_000);
  assert.equal(sched.prompt, '检查构建');
  assert.equal(sched.timerCondition, 'never');
  assert.equal(typeof sched.startedAtMs, 'number');
  assert.equal(sched.fireAtMs, sched.startedAtMs! + 900_000);
  assert.deepEqual(metaSchedules, sessionMeta.schedules);
  assert.deepEqual(service.getSession('sched-sess')?.schedules, sessionMeta.schedules);
});

test('E8 non-antigravity harnesses do not leak schedule info into meta payloads', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-schedule-isolation-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', schedulePromptScript],
    defaultCwd: dir,
    dataDir: dir,
    harnessId: 'claude-code',
  });
  t.after(async () => {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });

  const created = await service.createSession({ cwd: dir });
  assert.equal(created.sessionId, 'sched-sess');

  const metaPayloads: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe('sched-sess', payload => {
    if (payload.type === 'meta') metaPayloads.push(payload);
  }, { skipInitialSnapshot: true });
  const donePromise = waitForPayload(
    service,
    'sched-sess',
    payload => payload.type === 'event' && payload.event.kind === 'turn_complete',
    10_000,
  );
  await service.sendPrompt('sched-sess', '启动定时');
  await donePromise;
  unsubscribe();

  const sessionMeta = service.getSessionMeta('sched-sess');
  assert.deepEqual(sessionMeta?.schedules ?? [], []);
  for (const payload of metaPayloads) {
    assert.deepEqual((payload as unknown as { schedules?: AcpScheduleInfo[] }).schedules ?? [], []);
  }
});

// ---------------------------------------------------------------------------
// F. Source-level purity guards (no direct AGY coupling branches)
// ---------------------------------------------------------------------------

test('F1 acp-item-adapter.ts delegates dialect behavior without AGY coupling branches', async () => {
  const source = await readFile(join(REPO_ROOT, 'packages/agent-core/src/acp/acp-item-adapter.ts'), 'utf8');
  const code = stripSourceComments(source);

  assert.doesNotMatch(code, /(?:===?|!==?)\s*['"]antigravity['"]/);
  assert.doesNotMatch(code, /['"]antigravity['"]\s*===?/);
  assert.doesNotMatch(code, /basename\([^)]*\)\s*===?\s*['"]agy['"]/);
  assert.match(code, /getAcpDialect\(/);
  assert.match(code, /classifySummaryTool\?\./);
  assert.match(code, /extractCommandDisplay\?\./);
  assert.match(code, /extractAcpSchedulesFromEvents/);
  assert.match(code, /Edits/);
});

test('F2 acp-service.ts and host dialect shim contain no AGY coupling branches or AGY-only copy', async () => {
  const serviceSource = await readFile(join(REPO_ROOT, 'packages/host-server/src/features/acp/acp-service.ts'), 'utf8');
  const serviceCode = stripCouplingNoise(serviceSource);
  assert.doesNotMatch(serviceCode, /['"]antigravity['"]/);
  assert.doesNotMatch(serviceCode, /basename\([^)]*\)\s*===?\s*['"]agy['"]/);
  assert.doesNotMatch(serviceCode, /Antigravity 暂未能拉取/);
  assert.match(serviceCode, /getAcpHostAdapter\(/);
  assert.match(serviceCode, /this\.hostAdapter/);
  assert.match(serviceCode, /enrichReplayedEvents/);
  assert.match(serviceCode, /extractAcpSchedulesFromEvents/);

  const shimSource = await readFile(join(REPO_ROOT, 'packages/host-server/src/features/acp/acp-host-dialects.ts'), 'utf8');
  const shimCode = stripSourceComments(shimSource);
  assert.match(shimCode, /getAcpHostAdapter\(/);
  assert.doesNotMatch(shimCode, /['"]antigravity['"]/);
  assert.doesNotMatch(shimCode, /antigravity-cli/);
});

test('F3 web-ui ACP surfaces use dialect and harness label primitives instead of hardcoded Antigravity copy', async () => {
  const composer = stripSourceComments(
    await readFile(join(REPO_ROOT, 'packages/web-ui/src/features/acp/acp-composer.tsx'), 'utf8'),
  );
  assert.doesNotMatch(composer, /const BUILTIN_SLASH_NAMES/);
  assert.doesNotMatch(composer, /How should Antigravity actions be approved\?/);
  assert.match(composer, /getAcpDialect\(/);
  assert.match(composer, /builtinSlashCommands/);
  assert.match(composer, /harnessId\?:\s*string/);

  const search = stripSourceComments(
    await readFile(join(REPO_ROOT, 'packages/web-ui/src/features/search/workspace-search.tsx'), 'utf8'),
  );
  assert.doesNotMatch(search, /thread\.engine === 'acp'\s*\?\s*'Antigravity'/);
  assert.match(search, /formatAcpHarnessLabel\(\s*thread\.harnessId\s*\)/);

  const entry = stripSourceComments(
    await readFile(join(REPO_ROOT, 'packages/web-ui/src/app/entry.tsx'), 'utf8'),
  );
  assert.doesNotMatch(entry, /'Antigravity chat'/);
  assert.match(entry, /formatAcpHarnessLabel\(/);
  assert.match(entry, /harnessId=\{activeHomeHarnessId\}/);

  const conversation = stripSourceComments(
    await readFile(join(REPO_ROOT, 'packages/web-ui/src/features/acp/acp-conversation.tsx'), 'utf8'),
  );
  assert.match(conversation, /harnessId=\{\s*session\?\.harnessId\s*\?\?\s*harnessId\s*\}/);
});

test('F4 web client retains SSE schedule metadata without mounting composer schedules', async () => {
  // E7/E8 exercise the actual service/SSE transport. Keep its client type check
  // without requiring the retired composer schedule list or a duplicate strip.
  const client = await readFile(join(REPO_ROOT, 'packages/web-ui/src/features/acp/acp-client.ts'), 'utf8');
  assert.match(client, /schedules\?:\s*AcpScheduleInfo\[\]/);
  const conversation = stripSourceComments(
    await readFile(join(REPO_ROOT, 'packages/web-ui/src/features/acp/acp-conversation.tsx'), 'utf8'),
  );
  assert.equal(/\bdata-acp-active-schedules\b/.test(conversation), false, 'retired composer schedule container must stay absent');
  assert.equal(/<AcpActiveSchedules\b/.test(conversation), false, 'retired composer schedule component must not mount');
});

test('F5 inline schedule summary preserves rendered Step 2 / 5 and an independent timer block', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 406_000 });
  // Transform real TSX and ignore style imports only. No Yard component, hook,
  // adapter, store or service is replaced.
  const loader = `
    import { readFile } from 'node:fs/promises';
    import { fileURLToPath } from 'node:url';
    import { transform } from ${JSON.stringify(import.meta.resolve('esbuild'))};
    export async function load(url, context, nextLoad) {
      if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
      if (!url.endsWith('.tsx')) return nextLoad(url, context);
      const sourcefile = fileURLToPath(url);
      const { code } = await transform(await readFile(sourcefile, 'utf8'), {
        loader: 'tsx', format: 'esm', jsx: 'automatic', sourcefile,
      });
      return { format: 'module', source: code, shortCircuit: true };
    }
  `;
  register(`data:text/javascript,${encodeURIComponent(loader)}`, { parentURL: import.meta.url });
  const { PlanProgress } = await import('../../packages/web-ui/src/features/tools/turn-plan.tsx');
  const events = liveScheduleEvents();
  events.splice(1, 0, {
    kind: 'tool_call', toolCallId: 'inline-steps', toolName: 'update_steps', title: 'Run update_steps',
    toolKind: 'other', status: 'completed', timestampMs: 1_500,
    rawInput: { steps: [
      { title: 'First', status: 'completed' }, { title: 'Second', status: 'in_progress' },
      { title: 'Third', status: 'pending' }, { title: 'Fourth', status: 'pending' },
      { title: 'Fifth', status: 'pending' },
    ] },
  });
  const [slice] = splitAcpEventTurns(events);
  assert.ok(slice);
  const options = { isLast: true, running: false, harnessId: 'antigravity' };
  const full = adaptAcpTurnFull(slice, options);
  const summary = adaptAcpTurnSummary(slice, options);
  assert.deepEqual(summary.turn.plan, full.turn.plan);
  assert.ok(summary.turn.plan);
  const html = renderToStaticMarkup(createElement(PlanProgress, { plan: summary.turn.plan }));
  assert.match(html, /aria-live="polite">Step 2 \/ 5</);
  assert.match(html, /aria-label="20% completed"/);

  const { blocks } = turnTranscriptBlocks(summary.turn.items, false, summary.turn.itemsView !== 'full');
  const timer = blocks.filter(block => block.kind === 'activity' && block.itemIds?.includes('acp-tool-sched-live'));
  assert.equal(timer.length, 1);
  assert.equal(timer[0]!.sectionKey, undefined);
});
