import { defer } from '../helpers/teardown.ts';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import {
  adaptAcpTurnFull,
  adaptAcpTurnSummary,
  antigravityDialect,
  getAcpDialect,
  latestAcpPlanProposal,
  splitAcpEventTurns,
  standardDialect,
  type AcpDialectToolContext,
  type AcpEventTurnSlice,
  type AcpTranscriptEvent,
  type WorkspaceTurn,
} from '../../packages/agent-core/src/index.ts';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { antigravityHostAdapter, resolveAntigravityTranscriptPath } from '../../packages/host-server/src/features/acp/adapters/antigravity.ts';
import { getAcpHostAdapter } from '../../packages/host-server/src/features/acp/adapters/index.ts';
import type { AcpHostAdapter, AcpHostAdapterContext } from '../../packages/host-server/src/features/acp/adapters/types.ts';
import { ThreadLineageStore } from '../../packages/host-server/src/features/sidebar/thread-lineage-store.ts';
import { TranscriptLineageReconciler } from '../../packages/host-server/src/features/sidebar/transcript-lineage-reconciler.ts';

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as UnknownRecord
    : {};
}

function workspaceTurn(
  id: string,
  status: string,
  items: readonly UnknownRecord[] = [],
  extra: UnknownRecord = {},
): WorkspaceTurn {
  return { id, status, items, ...extra } as unknown as WorkspaceTurn;
}

function proposal(
  turns: readonly WorkspaceTurn[],
  options: UnknownRecord,
) {
  return latestAcpPlanProposal(
    turns,
    options as unknown as Parameters<typeof latestAcpPlanProposal>[1],
  );
}

function turnComplete(planMode = false, timestampMs = 3_000): AcpTranscriptEvent {
  return {
    kind: 'turn_complete',
    stopReason: 'end_turn',
    timestampMs,
    ...(planMode ? { planMode: true } : {}),
  } as unknown as AcpTranscriptEvent;
}

function completeSlice(id: string, planMode = false, text = 'plan answer'): AcpEventTurnSlice {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: `${id}:user`, text: 'request', timestampMs: 1_000 },
    { kind: 'agent_message_chunk', text, timestampMs: 2_000 },
    turnComplete(planMode),
  ];
  return { id, startIndex: 0, endIndex: events.length, events };
}

function toolSlice(
  id: string,
  toolName: string,
  input: UnknownRecord = {},
  status = 'completed',
): AcpEventTurnSlice {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: `${id}:user`, text: 'request', timestampMs: 1_000 },
    {
      kind: 'tool_call',
      toolCallId: `${id}:tool`,
      title: `Run ${toolName}`,
      toolName,
      status,
      rawInput: input,
      timestampMs: 2_000,
    } as unknown as AcpTranscriptEvent,
    turnComplete(false, 3_000),
  ];
  return { id, startIndex: 0, endIndex: events.length, events };
}

function assertTurnPlanMode(turn: unknown, expected: boolean) {
  const value = record(turn);
  if (expected) {
    assert.equal(value.planMode, true);
  } else {
    assert.equal(Object.hasOwn(value, 'planMode'), false);
  }
}

test('latestAcpPlanProposal scopes fallback to the turn that was completed in Plan mode', () => {
  const message = { id: 'message-1', type: 'agentMessage', text: '  ordinary answer  ' };
  const ordinary = workspaceTurn('ordinary-turn', 'completed', [message]);
  const planned = workspaceTurn('planned-turn', 'completed', [message], { planMode: true });
  const explicitPlan = workspaceTurn('explicit-plan', 'completed', [
    message,
    { id: 'plan-1', type: 'plan', text: '  inspect the files  ' },
  ]);

  assert.equal(
    proposal([ordinary], { planMode: true }),
    undefined,
    'turning Plan mode on must not reclassify the last ordinary answer',
  );
  assert.deepEqual(
    proposal([planned], { planMode: true }),
    { turnId: 'planned-turn', itemId: 'message-1', text: 'ordinary answer' },
  );
  assert.deepEqual(
    proposal([explicitPlan], { planMode: true }),
    { turnId: 'explicit-plan', itemId: 'plan-1', text: 'inspect the files' },
    'an explicit plan item remains authoritative without the turn metadata',
  );
  assert.equal(
    proposal([planned], { planMode: true, resolvedTurnIds: new Set(['planned-turn']) }),
    undefined,
  );
  assert.equal(
    proposal([planned], { planMode: true, resolvedTurnId: 'planned-turn' }),
    undefined,
  );
  assert.equal(proposal([planned], { planMode: false }), undefined);
  assert.equal(
    proposal([workspaceTurn('running', 'inProgress', [{ id: 'p', type: 'plan', text: 'step' }])], { planMode: true }),
    undefined,
  );
  assert.equal(
    proposal([workspaceTurn('resolved', 'completed', [message], { planResolved: true, planMode: true })], { planMode: true }),
    undefined,
  );
});

test('full and summary ACP adapters preserve only an explicit plan-mode completion marker', () => {
  const planFull = adaptAcpTurnFull(completeSlice('plan-turn', true), {
    isLast: false,
    running: false,
  });
  const planSummary = adaptAcpTurnSummary(completeSlice('plan-turn-summary', true), {
    isLast: false,
    running: false,
  });
  const ordinaryFull = adaptAcpTurnFull(completeSlice('ordinary-full'), {
    isLast: false,
    running: false,
  });
  const ordinarySummary = adaptAcpTurnSummary(completeSlice('ordinary-summary'), {
    isLast: false,
    running: false,
  });

  assertTurnPlanMode(planFull.turn, true);
  assertTurnPlanMode(planSummary.turn, true);
  assertTurnPlanMode(ordinaryFull.turn, false);
  assertTurnPlanMode(ordinarySummary.turn, false);
  assert.equal(
    record(planFull.turn).planMode,
    record(planSummary.turn).planMode,
    'full and summary projections must agree on planMode',
  );
});

const planModeServiceScript = String.raw`
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
const sessionId = 'plan-integration-1';
let promptCount = 0;
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: 1,
        agentInfo: { name: 'Plan integration mock', version: '1.0.0' },
        agentCapabilities: {},
        authMethods: [],
      },
    });
  } else if (msg.method === 'session/new') {
    send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        sessionId,
        modes: {
          currentModeId: 'default',
          availableModes: [
            { id: 'default', name: 'Default' },
            { id: 'plan', name: 'Plan' },
          ],
        },
      },
    });
  } else if (msg.method === 'session/set_mode') {
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  } else if (msg.method === 'session/prompt') {
    const text = promptCount++ === 0 ? 'ordinary answer' : 'plan answer';
    send({
      jsonrpc: '2.0',
      method: 'session/update',
      params: {
        sessionId,
        update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } },
      },
    });
    send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
  }
});
`;

test('createAcpService marks only the Plan-mode turn_complete and closes the proposal loop', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-acp-plan-data-'));
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', planModeServiceScript],
    defaultCwd: '/tmp',
    dataDir,
  });
  try {
    const created = await service.createSession({ cwd: '/tmp' });
    const completeEvents: UnknownRecord[] = [];
    const waiters: Array<() => void> = [];
    const unsubscribe = service.subscribe(created.sessionId, payload => {
      if (payload.type !== 'event' || payload.event.kind !== 'turn_complete') return;
      completeEvents.push(payload.event as unknown as UnknownRecord);
      waiters.shift()?.();
    }, { skipInitialSnapshot: true });

    try {
      const waitForComplete = () => new Promise<void>(resolve => { waiters.push(resolve); });

      const ordinaryComplete = waitForComplete();
      await service.sendPrompt(created.sessionId, 'ordinary request');
      await ordinaryComplete;
      assert.equal(completeEvents.length, 1);
      assert.equal(Object.hasOwn(completeEvents[0]!, 'planMode'), false);

      const afterOrdinary = service.getSessionView(created.sessionId);
      assert.ok(afterOrdinary);
      assert.equal(
        proposal(afterOrdinary.turns.map(entry => entry.turn), { planMode: true }),
        undefined,
      );

      await service.setPlanMode(created.sessionId, true);
      const plannedComplete = waitForComplete();
      await service.sendPrompt(created.sessionId, 'plan request');
      await plannedComplete;
      assert.equal(completeEvents.length, 2);
      assert.equal(completeEvents[1]!.planMode, true);

      const snapshot = service.getSession(created.sessionId);
      assert.ok(snapshot);
      const slices = splitAcpEventTurns(snapshot.events);
      const lastSlice = slices.at(-1);
      assert.ok(lastSlice);
      const full = adaptAcpTurnFull(lastSlice, {
        isLast: false,
        running: false,
      });
      assertTurnPlanMode(full.turn, true);

      const afterPlan = service.getSessionView(created.sessionId);
      assert.ok(afterPlan);
      const latest = afterPlan.turns.at(-1)?.turn;
      assert.ok(latest);
      const planProposal = proposal(afterPlan.turns.map(entry => entry.turn), { planMode: true });
      assert.equal(planProposal?.turnId, latest.id);
      assert.equal(planProposal?.text, 'plan answer');
      assert.ok(planProposal?.itemId);
    } finally {
      unsubscribe();
    }
  } finally {
    await service.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});

test('Plan proposal UI, bounded resolution cache, default placeholder, and textarea style match the contract', async () => {
  const [conversationSource, cssSource, planBarSource] = await Promise.all([
    readFile('packages/web-ui/src/features/acp/acp-conversation.tsx', 'utf8'),
    readFile('packages/web-ui/src/features/tools/turn-state.css', 'utf8'),
    readFile('packages/web-ui/src/features/tools/turn-plan.tsx', 'utf8'),
  ]);

  assert.match(
    conversationSource,
    /resolvedPlanTurnsBySession\s*=\s*new Map<string,\s*Set<string>>\(\)/,
  );
  assert.match(
    conversationSource,
    /(?:200[\s\S]{0,400}resolvedPlanTurnsBySession|resolvedPlanTurnsBySession[\s\S]{0,4000}200)/,
  );
  assert.match(conversationSource, /markPlanTurnResolved/);
  assert.match(conversationSource, /resolvedTurnIds/);
  assert.doesNotMatch(
    conversationSource,
    /const\s+\[resolvedTurnId,\s*setResolvedTurnId\]\s*=\s*useState/,
    'resolution must survive a component remount',
  );
  assert.match(
    conversationSource,
    /feedbackPlaceholder=\{`No, and tell \$\{harnessLabel\} what to do differently`\}/,
  );
  assert.match(
    cssSource,
    /\.yard-source-plan-feedback textarea[\s\S]*?resize:\s*none;/,
  );
  assert.match(
    planBarSource,
    /feedbackPlaceholder\s*=\s*'No, and tell ChatGPT what to do differently'/,
  );
});

function translateAgyTool(
  toolName: string,
  input: UnknownRecord,
  status: 'in_progress' | 'completed',
  options: { title?: string; contextToolName?: string } = {},
) {
  const context: AcpDialectToolContext = {
    toolCallId: `agy-${toolName}-${status}`,
    title: options.title ?? `Run ${toolName}`,
    ...(options.contextToolName === undefined ? { toolName } : { toolName: options.contextToolName }),
    status,
    rawInput: input,
  };
  return antigravityDialect.translateToolCall(context);
}

function assertAgyTranslation(
  toolName: string,
  input: UnknownRecord,
  expected: {
    server: string;
    tool: string;
    inProgress: string;
    completed: string;
  },
  options: { title?: string; contextToolName?: string } = {},
) {
  for (const status of ['in_progress', 'completed'] as const) {
    const translated = translateAgyTool(toolName, input, status, options);
    assert.equal(translated.handled, true, `${toolName} must be handled for ${status}`);
    assert.ok(translated.item);
    const item = record(translated.item);
    assert.equal(item.type, 'mcpToolCall');
    assert.equal(item.server, expected.server);
    assert.equal(item.tool, expected.tool);
    assert.equal(item.status, status === 'in_progress' ? 'inProgress' : 'completed');
    assert.deepEqual(item.arguments, input);
    assert.equal(item.activityLabel, status === 'in_progress' ? expected.inProgress : expected.completed);
    assert.equal(item.acpToolKind, 'other');
    assert.deepEqual(item.acpLocations, []);
    assert.equal(item.result, null);
    assert.equal(item.error, null);
  }
}

test('antigravityDialect translates every high-frequency AGY tool and exposes artifact slash command', () => {
  assert.ok(antigravityDialect.builtinSlashCommands?.includes('artifact'));

  assertAgyTranslation(
    'list_resources',
    {},
    {
      server: 'mcp',
      tool: 'list_resources',
      inProgress: 'Listing MCP resources',
      completed: 'Listed MCP resources',
    },
    { contextToolName: undefined },
  );
  assertAgyTranslation(
    'list_resources',
    { ServerName: 'catalog' },
    {
      server: 'catalog',
      tool: 'list_resources',
      inProgress: 'Listing resources on catalog',
      completed: 'Listed resources on catalog',
    },
  );

  const uri = 'u'.repeat(100);
  assertAgyTranslation(
    'read_resource',
    { ServerName: 'docs', Uri: uri },
    {
      server: 'docs',
      tool: 'read_resource',
      inProgress: `Reading resource ${'u'.repeat(79)}…`,
      completed: `Read resource ${'u'.repeat(79)}…`,
    },
  );
  assertAgyTranslation(
    'read_resource',
    {},
    {
      server: 'mcp',
      tool: 'read_resource',
      inProgress: 'Reading MCP resource',
      completed: 'Read MCP resource',
    },
  );

  assertAgyTranslation(
    'send_message',
    { recipient: 'worker-1', message: 'hello' },
    {
      server: 'subagent',
      tool: 'send_message',
      inProgress: 'Sending message to agent',
      completed: 'Sent message to agent',
    },
  );

  const subagentActions = [
    { input: {}, tool: 'list_subagents', inProgress: 'Listing subagents', completed: 'Listed subagents' },
    { input: { action: 'kill' }, tool: 'kill_subagent', inProgress: 'Stopping subagent', completed: 'Stopped subagent' },
    { input: { Action: 'kill_all' }, tool: 'kill_all_subagents', inProgress: 'Stopping all subagents', completed: 'Stopped all subagents' },
    { input: { action: 'pause' }, tool: 'list_subagents', inProgress: 'Managing subagents', completed: 'Managed subagents' },
  ] as const;
  for (const entry of subagentActions) {
    assertAgyTranslation('manage_subagents', entry.input, {
      server: 'subagent',
      tool: entry.tool,
      inProgress: entry.inProgress,
      completed: entry.completed,
    });
  }

  assertAgyTranslation(
    'define_subagent',
    { Name: 'researcher' },
    {
      server: 'subagent',
      tool: 'define: researcher',
      inProgress: 'Defining subagent researcher',
      completed: 'Defined subagent researcher',
    },
  );
  assertAgyTranslation(
    'define_subagent',
    {},
    {
      server: 'subagent',
      tool: 'define_subagent',
      inProgress: 'Defining subagent',
      completed: 'Defined subagent',
    },
  );

  const description = 'd'.repeat(100);
  assertAgyTranslation(
    'run_workflow',
    { Description: description },
    {
      server: 'workflow',
      tool: 'run_workflow',
      inProgress: `Running workflow: ${'d'.repeat(79)}…`,
      completed: `Ran workflow: ${'d'.repeat(79)}…`,
    },
  );
  assertAgyTranslation(
    'run_workflow',
    {},
    {
      server: 'workflow',
      tool: 'run_workflow',
      inProgress: 'Running workflow',
      completed: 'Ran workflow',
    },
  );

  const swarmActions = [
    { input: {}, tool: 'swarm_status', inProgress: 'Checking swarm status', completed: 'Checked swarm status' },
    { input: { Action: 'models' }, tool: 'swarm_models', inProgress: 'Listing swarm models', completed: 'Listed swarm models' },
    { input: { action: 'add', name: 'worker-a' }, tool: 'swarm_add', inProgress: 'Spawning swarm worker worker-a', completed: 'Spawned swarm worker worker-a' },
    { input: { Action: 'model', Name: 'worker-a' }, tool: 'swarm_model', inProgress: 'Switching model for worker-a', completed: 'Switched model for worker-a' },
    { input: { action: 'kill', name: 'worker-a' }, tool: 'swarm_kill', inProgress: 'Stopping swarm worker worker-a', completed: 'Stopped swarm worker worker-a' },
    { input: { Action: 'title', title: 'New title' }, tool: 'swarm_title', inProgress: 'Updating swarm title', completed: 'Updated swarm title' },
    { input: { action: 'pause' }, tool: 'swarm_pause', inProgress: 'Managing swarm', completed: 'Managed swarm' },
  ] as const;
  for (const entry of swarmActions) {
    assertAgyTranslation('swarm', entry.input, {
      server: 'swarm',
      tool: entry.tool,
      inProgress: entry.inProgress,
      completed: entry.completed,
    });
  }

  assertAgyTranslation(
    'list_resources',
    {},
    {
      server: 'mcp',
      tool: 'list_resources',
      inProgress: 'Listing MCP resources',
      completed: 'Listed MCP resources',
    },
    { contextToolName: '', title: 'Run list_resources' },
  );
});

test('unknown harnesses stay on standardDialect and never inherit AGY tools or slash commands', () => {
  const unknown = getAcpDialect('claude-code');
  assert.strictEqual(unknown, standardDialect);
  const unknownHost = getAcpHostAdapter('claude-code');
  assert.equal(unknownHost.id, 'standard');
  assert.equal(record(unknownHost).hasExternalSession, undefined);
  assert.deepEqual(
    unknown.translateToolCall({
      toolCallId: 'unknown-tool',
      title: 'Run swarm',
      toolName: 'swarm',
      rawInput: { action: 'status' },
      status: 'completed',
    }),
    { handled: false, item: null },
  );
  assert.equal(unknown.builtinSlashCommands?.includes('artifact') ?? false, false);

  for (const name of [
    'list_resources',
    'read_resource',
    'send_message',
    'manage_subagents',
    'define_subagent',
    'run_workflow',
    'swarm',
  ]) {
    const adapted = adaptAcpTurnFull(toolSlice(`unknown-${name}`, name), {
      isLast: false,
      running: false,
      harnessId: 'claude-code',
    });
    const item = adapted.turn.items.find(entry => entry.type === 'mcpToolCall');
    assert.ok(item, `${name} should remain a generic MCP item`);
    const raw = record(item);
    assert.equal(raw.server, 'acp');
    assert.equal(Object.hasOwn(raw, 'activityLabel'), false);
  }
});

test('the seven AGY tools remain folded in summary projections', () => {
  for (const name of [
    'list_resources',
    'read_resource',
    'send_message',
    'manage_subagents',
    'define_subagent',
    'run_workflow',
    'swarm',
  ]) {
    const summary = adaptAcpTurnSummary(toolSlice(`summary-${name}`, name), {
      isLast: false,
      running: false,
      harnessId: 'antigravity',
    });
    assert.equal(summary.turn.itemsView, 'summary', `${name} must remain folded in summary view`);
    assert.equal(
      summary.turn.items.some(item => item.type === 'mcpToolCall'),
      false,
      `${name} must not leak into the summary item list`,
    );
  }
});

test('turn-activity renders any activityLabel without a duplicate Running prefix', async () => {
  const source = await readFile('packages/web-ui/src/features/tools/turn-activity.tsx', 'utf8');
  assert.match(
    source,
    /item\.type === 'mcpToolCall' && typeof item\.activityLabel === 'string' && item\.activityLabel\.trim\(\)/,
  );
  assert.match(source, /status === 'failed' && !\/\^failed\\b\/i\.test\(label\)/);
  assert.match(source, /status === 'interrupted' && !\/\^stopped\\b\/i\.test\(label\)/);
  assert.doesNotMatch(source, /item\.type === 'mcpToolCall' && item\.server === 'background-task'/);
});

type ExternalLineageCandidate = {
  parentSessionId: string;
  transcriptPath: string;
  mtimeMs: number;
  size: number;
};

type ExternalLineageScan = {
  children: Array<{ harness: string; hostId: string; threadId: string }>;
  incompleteTail: boolean;
};

type LineageAdapter = AcpHostAdapter & {
  hasExternalSession(sessionId: string, ctx: AcpHostAdapterContext): boolean;
  listExternalLineageCandidates(ctx: AcpHostAdapterContext): Promise<ExternalLineageCandidate[]>;
  scanExternalLineageTranscript(transcriptPath: string): Promise<ExternalLineageScan | null>;
};

function transcriptPath(geminiDir: string, sessionId: string): string {
  return join(
    geminiDir,
    'antigravity-cli',
    'brain',
    sessionId,
    '.system_generated',
    'logs',
    'transcript.jsonl',
  );
}

function plannerLine(toolCalls: readonly UnknownRecord[]): string {
  return JSON.stringify({ type: 'PLANNER_RESPONSE', tool_calls: toolCalls });
}

function genericLine(child: UnknownRecord, options: { truncated?: boolean } = {}): string {
  const body = JSON.stringify(child);
  const content = options.truncated ? `Created At: fixture\n${body.slice(0, -1)}` : body;
  return JSON.stringify({ type: 'GENERIC', content });
}

test('antigravityHostAdapter owns safe lineage discovery and transcript parsing', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-agy-lineage-adapter-'));
  t.after(() => rm(geminiDir, { recursive: true, force: true }));

  const brainDir = join(geminiDir, 'antigravity-cli', 'brain');
  const parentSessionId = 'parent-session-1';
  const path = transcriptPath(geminiDir, parentSessionId);
  await mkdir(dirname(path), { recursive: true });
  const invalidPath = transcriptPath(geminiDir, 'invalid.name');
  await mkdir(dirname(invalidPath), { recursive: true });
  await writeFile(invalidPath, '{}\n', 'utf8');
  await mkdir(join(brainDir, 'missing-transcript'), { recursive: true });

  const transcript = [
    '{not valid json}',
    plannerLine([
      { name: 'yard_create_thread', args: { prompt: 'one' } },
      { name: 'mcp_yard_yard_create_thread', args: { prompt: 'two' } },
      { name: 'call_mcp_tool', args: { ToolName: '"yard_create_thread"' } },
    ]),
    genericLine({ harness: 'codex', hostId: 'local', threadId: 'child-one' }),
    genericLine({ harness: 'acp', hostId: 'remote-a', threadId: 'child-two' }),
    genericLine({ harness: 'codex', hostId: 'local', threadId: 'child-three' }, { truncated: true }),
  ].join('\n') + '\n';
  await writeFile(path, transcript, 'utf8');

  const ctx: AcpHostAdapterContext = {
    harnessId: 'antigravity',
    bin: 'agy',
    geminiDir,
  };
  const adapter = antigravityHostAdapter as unknown as LineageAdapter;
  assert.equal(typeof adapter.hasExternalSession, 'function');
  assert.equal(typeof adapter.listExternalLineageCandidates, 'function');
  assert.equal(typeof adapter.scanExternalLineageTranscript, 'function');

  assert.equal(resolveAntigravityTranscriptPath(parentSessionId, ctx), path);
  assert.equal(adapter.hasExternalSession(parentSessionId, ctx), true);
  assert.equal(adapter.hasExternalSession('missing-transcript', ctx), true);
  for (const invalid of ['', '.', '..', '../parent-session-1', 'nested/child', 'nested\\child', 'bad.name']) {
    assert.equal(adapter.hasExternalSession(invalid, ctx), false, `unsafe session id: ${invalid}`);
  }

  const candidates = await adapter.listExternalLineageCandidates(ctx);
  assert.deepEqual(candidates.map(candidate => candidate.parentSessionId), [parentSessionId]);
  assert.equal(candidates[0]?.transcriptPath, path);
  assert.equal(candidates[0]?.size, Buffer.byteLength(transcript));
  assert.ok((candidates[0]?.mtimeMs ?? 0) > 0);

  const scan = await adapter.scanExternalLineageTranscript(path);
  assert.deepEqual(scan, {
    children: [
      { harness: 'codex', hostId: 'local', threadId: 'child-one' },
      { harness: 'acp', hostId: 'remote-a', threadId: 'child-two' },
      { harness: 'codex', hostId: 'local', threadId: 'child-three' },
    ],
    incompleteTail: false,
  });
  assert.equal(await adapter.scanExternalLineageTranscript(join(geminiDir, 'missing.jsonl')), null);

  const incompletePath = join(geminiDir, 'incomplete.jsonl');
  await writeFile(
    incompletePath,
    [
      plannerLine([{ name: 'yard_create_thread' }]),
      genericLine({ harness: 'codex', hostId: 'local', threadId: 'only-child' }),
      plannerLine([{ name: 'yard_create_thread' }]),
      '{corrupt tail}',
    ].join('\n'),
    'utf8',
  );
  const incomplete = await adapter.scanExternalLineageTranscript(incompletePath);
  assert.deepEqual(incomplete, {
    children: [{ harness: 'codex', hostId: 'local', threadId: 'only-child' }],
    incompleteTail: true,
  });
});

test('TranscriptLineageReconciler delegates adapter hooks, caches complete scans, and isolates unknown harnesses', async t => {
  const root = await mkdtemp(join(tmpdir(), 'yard-lineage-reconciler-'));
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-lineage-store-'));
  defer(t, async () => {
    await rm(root, { recursive: true, force: true });
    await rm(dataDir, { recursive: true, force: true });
  });

  const transcriptPathForAdapter = join(root, 'adapter-transcript.jsonl');
  await writeFile(transcriptPathForAdapter, '{}\n', 'utf8');
  let candidate: ExternalLineageCandidate = {
    parentSessionId: 'parent-adapter',
    transcriptPath: transcriptPathForAdapter,
    mtimeMs: 1,
    size: 2,
  };
  let incompleteTail = false;
  let listCalls = 0;
  let scanCalls = 0;
  let changed = 0;
  const adapter: LineageAdapter = {
    id: 'fixture',
    hasExternalSession: sessionId => sessionId === 'known',
    listExternalLineageCandidates: async () => {
      listCalls++;
      return [candidate];
    },
    scanExternalLineageTranscript: async () => {
      scanCalls++;
      return {
        children: [{ harness: 'codex', hostId: 'local', threadId: 'adapter-child' }],
        incompleteTail,
      };
    },
  };
  const store = new ThreadLineageStore(dataDir);
  const ctx: AcpHostAdapterContext = {
    harnessId: 'fixture',
    bin: 'fixture',
    geminiDir: root,
  };
  const reconciler = new TranscriptLineageReconciler({
    geminiDir: root,
    harnessId: 'fixture',
    adapter,
    adapterContext: ctx,
    lineageStore: store,
    onChanged: () => { changed++; },
  } as unknown as ConstructorParameters<typeof TranscriptLineageReconciler>[0]);
  defer(t, () => reconciler.close());

  assert.equal(reconciler.hasBrainConversation('known'), true);
  assert.equal(await reconciler.reconcile(), 1);
  assert.deepEqual(
    store.parentOf({ engine: 'codex', hostId: 'local', id: 'adapter-child' }),
    { engine: 'acp', hostId: 'local', id: 'parent-adapter' },
  );
  assert.equal(listCalls, 1);
  assert.equal(scanCalls, 1);
  assert.equal(changed, 1);

  assert.equal(await reconciler.reconcile(), 0);
  assert.equal(listCalls, 2);
  assert.equal(scanCalls, 1, 'unchanged candidate metadata must use the reconciler cache');

  candidate = { ...candidate, mtimeMs: 2, size: 3 };
  incompleteTail = true;
  assert.equal(await reconciler.reconcile(), 0);
  assert.equal(scanCalls, 2);
  assert.equal(await reconciler.reconcile(), 0);
  assert.equal(scanCalls, 3, 'incomplete tails must stay uncached for the next probe');

  const unknownGeminiDir = await mkdtemp(join(tmpdir(), 'yard-lineage-unknown-'));
  const unknownDataDir = await mkdtemp(join(tmpdir(), 'yard-lineage-unknown-data-'));
  defer(t, async () => {
    await rm(unknownGeminiDir, { recursive: true, force: true });
    await rm(unknownDataDir, { recursive: true, force: true });
  });
  const unknownTranscript = transcriptPath(unknownGeminiDir, 'known-session');
  await mkdir(dirname(unknownTranscript), { recursive: true });
  await writeFile(
    unknownTranscript,
    [
      plannerLine([{ name: 'yard_create_thread' }]),
      genericLine({ harness: 'codex', hostId: 'local', threadId: 'must-not-link' }),
    ].join('\n'),
    'utf8',
  );
  const unknownStore = new ThreadLineageStore(unknownDataDir);
  const unknownReconciler = new TranscriptLineageReconciler({
    harnessId: 'claude-code',
    geminiDir: unknownGeminiDir,
    lineageStore: unknownStore,
  } as unknown as ConstructorParameters<typeof TranscriptLineageReconciler>[0]);
  defer(t, () => unknownReconciler.close());

  assert.equal(unknownReconciler.hasBrainConversation('known-session'), false);
  assert.equal(await unknownReconciler.reconcile(), 0);
  assert.equal(
    unknownStore.parentOf({ engine: 'codex', hostId: 'local', id: 'must-not-link' }),
    undefined,
  );
});

test('source boundaries keep harness-specific behavior in dialect and host-adapter layers', async () => {
  const [
    itemAdapterSource,
    conversationSource,
    reconcilerSource,
    adapterSource,
    adapterTypesSource,
    adapterIndexSource,
    acpTypesSource,
    turnTypesSource,
    serviceSource,
  ] = await Promise.all([
    readFile('packages/agent-core/src/acp/acp-item-adapter.ts', 'utf8'),
    readFile('packages/web-ui/src/features/acp/acp-conversation.tsx', 'utf8'),
    readFile('packages/host-server/src/features/sidebar/transcript-lineage-reconciler.ts', 'utf8'),
    readFile('packages/host-server/src/features/acp/adapters/antigravity.ts', 'utf8'),
    readFile('packages/host-server/src/features/acp/adapters/types.ts', 'utf8'),
    readFile('packages/host-server/src/features/acp/adapters/index.ts', 'utf8'),
    readFile('packages/agent-core/src/acp/acp-types.ts', 'utf8'),
    readFile('packages/agent-core/src/conversation/turn-types.ts', 'utf8'),
    readFile('packages/host-server/src/features/acp/acp-service.ts', 'utf8'),
  ]);

  assert.doesNotMatch(itemAdapterSource, /antigravity|agy/i);
  assert.doesNotMatch(conversationSource, /antigravity|agy/i);
  for (const forbidden of [
    'antigravity-cli',
    'brain',
    'transcript.jsonl',
    'PLANNER_RESPONSE',
    'GENERIC',
    'call_mcp_tool',
  ]) {
    assert.equal(
      reconcilerSource.includes(forbidden),
      false,
      `TranscriptLineageReconciler must not own ${forbidden}`,
    );
  }
  assert.match(adapterSource, /resolveAntigravityBrainDir/);
  assert.match(adapterSource, /hasExternalSession/);
  assert.match(adapterSource, /listExternalLineageCandidates/);
  assert.match(adapterSource, /scanExternalLineageTranscript/);
  assert.match(adapterTypesSource, /AcpExternalLineageCandidate/);
  assert.match(adapterTypesSource, /AcpExternalLineageScanResult/);
  assert.match(adapterTypesSource, /hasExternalSession\?/);
  assert.match(adapterTypesSource, /listExternalLineageCandidates\?/);
  assert.match(adapterTypesSource, /scanExternalLineageTranscript\?/);
  assert.match(adapterIndexSource, /AcpExternalLineageCandidate/);
  assert.match(adapterIndexSource, /AcpExternalLineageScanResult/);
  assert.match(acpTypesSource, /interface AcpTurnCompleteEvent[\s\S]*planMode\?: boolean/);
  assert.match(turnTypesSource, /WorkspaceTurn[\s\S]*planMode\?: boolean/);
  assert.match(
    serviceSource,
    /\.\.\.\(record\.planMode \? \{ planMode: true \} : \{\}\)/,
  );
});
