import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  acpEventsToTurns,
  adaptAcpTurnSummary,
  antigravityDialect,
  getAcpDialect,
  splitAcpEventTurns,
  type AcpDialectToolContext,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';
import { parseAcpSessionLink } from '../../packages/agent-core/src/acp/dialects/index.ts';
import {
  antigravityHostAdapter,
  resolveAntigravityTranscriptPath,
} from '../../packages/host-server/src/features/acp/adapters/antigravity.ts';
import type { AcpHostAdapterContext } from '../../packages/host-server/src/features/acp/adapters/types.ts';
import {
  openFileInPanelTabs,
  markPanelFileTabDirty,
  normalizeFileTabKey,
  pinPanelFileTab,
  resolveFileRoot,
  type OpenFileTabOptions,
} from '../../packages/web-ui/src/features/conversation/panel-tabs-model.ts';
import { resolveSessionLinkTarget } from '../../packages/web-ui/src/features/messages/session-links.ts';
import { linkedWorkspaceOutputs } from '../../packages/web-ui/src/features/outputs/output-files.ts';
import type { OutputFile } from '../../packages/web-ui/src/features/outputs/output-types.ts';
import { fixtureTurn } from '../helpers/fake-codex.ts';

type FixtureTool =
  | { kind: 'file'; file: OutputFile; hostId: string; root: string; isPreview: boolean; dirty?: boolean; showTree?: boolean; locateNonce: number }
  | { kind: 'chat' }
  | { kind: 'acp-chat' }
  | { kind: 'files'; cwd: string; query?: string }
  | { kind: 'new' };
type FixtureTab = { id: string; tool: FixtureTool };
type FixtureState = {
  tabs: readonly FixtureTab[];
  selectedId?: string;
  activeSurface: 'main' | 'tool';
  tabVisible: boolean;
};

type AnyItem = Record<string, unknown>;
type ReplayUsage = { used: number; size: number };
type ArtifactInfo = {
  path: string;
  name: string;
  summary?: string;
  requestFeedback?: boolean;
  userFacing: boolean;
};
type Phase2HostAdapter = typeof antigravityHostAdapter & {
  readReplayedUsage?: (sessionId: string, ctx: AcpHostAdapterContext) => Promise<ReplayUsage | null>;
};
type Phase2Dialect = typeof antigravityDialect & {
  extractArtifact?: (context: AcpDialectToolContext) => ArtifactInfo | null;
};
const replayAdapter = antigravityHostAdapter as Phase2HostAdapter;
const agyDialect = antigravityDialect as Phase2Dialect;

function outputFile(path: string, line?: number, endLine?: number): OutputFile {
  const name = basename(path);
  return {
    path,
    name,
    preview: 'text',
    ...(line !== undefined ? { line } : {}),
    ...(endLine !== undefined ? { endLine } : {}),
  };
}

function panelState(tabs: FixtureTab[] = [
  { id: 'chat', tool: { kind: 'chat' } },
  { id: 'acp-chat', tool: { kind: 'acp-chat' } },
]): FixtureState {
  return { tabs, selectedId: 'chat', activeSurface: 'main', tabVisible: false };
}

function openFile(state: FixtureState, file: OutputFile, options: OpenFileTabOptions = {}, id = 'generated-file'): FixtureState {
  return openFileInPanelTabs(state, file, options, () => id);
}

function fileTabs(state: FixtureState) {
  return state.tabs.filter((tab): tab is FixtureTab & { tool: Extract<FixtureTool, { kind: 'file' }> } => tab.tool.kind === 'file');
}

function fileTab(state: FixtureState, id: string) {
  const tab = state.tabs.find(row => row.id === id);
  assert.ok(tab, `missing tab ${id}`);
  assert.equal(tab.tool.kind, 'file');
  return tab as FixtureTab & { tool: Extract<FixtureTool, { kind: 'file' }> };
}

function itemMap(turns: ReturnType<typeof acpEventsToTurns>): Map<string, AnyItem> {
  return new Map(turns.flatMap(adapted => adapted.turn.items.map(item => [item.id, item as AnyItem])));
}

function toolContext(overrides: Partial<AcpDialectToolContext>): AcpDialectToolContext {
  return {
    toolCallId: 'fixture-tool',
    title: 'Run fixture-tool',
    toolKind: 'other',
    status: 'completed',
    rawInput: {},
    ...overrides,
  };
}

function transcriptGeneric(content: string, status: string, createdAt: string): string {
  return JSON.stringify({ type: 'GENERIC', content, status, created_at: createdAt });
}

function transcriptPath(geminiDir: string, sessionId: string): string {
  return join(geminiDir, 'antigravity-cli', 'brain', sessionId, '.system_generated', 'logs', 'transcript.jsonl');
}

async function writeTranscript(geminiDir: string, sessionId: string, lines: readonly (string | Record<string, unknown>)[]) {
  const path = transcriptPath(geminiDir, sessionId);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, lines.map(line => typeof line === 'string' ? line : JSON.stringify(line)).join('\n') + '\n', 'utf8');
  return path;
}

async function sourceFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async entry => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:css|js|jsx|mjs|ts|tsx)$/.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

function replayFixtureEvents(): AcpTranscriptEvent[] {
  return [
    { kind: 'user_message', id: 'user-1', text: 'Run the workflow', timestampMs: 1_000 },
    {
      kind: 'tool_call', toolCallId: 'ask-1', title: 'Run ask_question', toolName: 'ask_question',
      toolKind: 'other', status: 'completed', rawInput: { questions: JSON.stringify([{ question: 'Continue?' }]) },
    },
    {
      kind: 'tool_call', toolCallId: 'manage-1', title: 'Run manage_task', toolName: 'manage_task',
      toolKind: 'other', status: 'completed', rawInput: { Action: 'status', TaskId: 'task-1' },
    },
    {
      kind: 'tool_call', toolCallId: 'manage-2', title: 'Run manage_task', toolName: 'manage_task',
      toolKind: 'other', status: 'completed', rawInput: { Action: 'status', TaskId: 'task-2' },
    },
    {
      kind: 'tool_call', toolCallId: 'schedule-1', title: 'Run schedule', toolName: 'schedule',
      toolKind: 'other', status: 'in_progress', rawInput: { DurationSeconds: 60, Prompt: 'Check again' },
    },
    {
      kind: 'tool_call', toolCallId: 'sub-1', title: 'Run invoke_subagent', toolName: 'invoke_subagent',
      toolKind: 'other', status: 'completed', rawInput: { TypeName: 'research', Role: 'Scout' },
    },
    { kind: 'agent_message_chunk', text: 'Done', timestampMs: 8_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 9_000 },
  ];
}

test('A. panel tabs state machine preserves side chats while enforcing preview, pin, dedup, and locate invariants', () => {
  assert.equal(normalizeFileTabKey('local', '/workspace/src///'), 'local\0/workspace/src');
  assert.equal(normalizeFileTabKey('local', '/'), 'local\0/');
  assert.equal(resolveFileRoot('/workspace/src/app.ts', '/workspace'), '/workspace');
  assert.equal(resolveFileRoot('/tmp/app.ts', '/workspace'), '/tmp');
  assert.equal(resolveFileRoot('/app.ts'), '/');

  const emptyPanel = openFile(
    { tabs: [], activeSurface: 'main', tabVisible: false },
    outputFile('/workspace/empty-panel.ts'),
    { mode: 'preview', nonce: 1 },
    'empty-file',
  );
  assert.equal(fileTabs(emptyPanel).length, 1);
  assert.equal(fileTab(emptyPanel, 'empty-file').tool.isPreview, true);
  assert.equal(emptyPanel.tabVisible, true);
  assert.equal(emptyPanel.activeSurface, 'tool');

  let state = openFile(panelState(), outputFile('/workspace/A.ts'), { mode: 'preview', nonce: 10 }, 'file-a');
  assert.equal(state.selectedId, 'file-a');
  assert.equal(state.activeSurface, 'tool');
  assert.equal(state.tabVisible, true);
  assert.equal(fileTabs(state).length, 1);
  assert.equal(fileTab(state, 'file-a').tool.isPreview, true);
  assert.equal(fileTab(state, 'file-a').tool.locateNonce, 10);
  assert.deepEqual(state.tabs.filter(tab => tab.tool.kind !== 'file').map(tab => tab.id), ['chat', 'acp-chat']);

  state = openFile(state, outputFile('/workspace/B.ts'), { mode: 'preview', nonce: 20 }, 'file-b');
  assert.equal(fileTabs(state).length, 1, 'a clean preview must be replaced in place');
  assert.equal(state.tabs[2]?.id, 'file-a', 'preview replacement keeps the original tab id and position');
  assert.equal(fileTab(state, 'file-a').tool.file.path, '/workspace/B.ts');
  assert.equal(fileTab(state, 'file-a').tool.isPreview, true);
  assert.deepEqual(state.tabs.slice(0, 2).map(tab => tab.tool.kind), ['chat', 'acp-chat']);

  const dirtyTabs = markPanelFileTabDirty(state.tabs, 'file-a', true);
  state = { ...state, tabs: dirtyTabs };
  assert.equal(fileTab(state, 'file-a').tool.dirty, true);
  assert.equal(fileTab(state, 'file-a').tool.isPreview, false, 'editing promotes a preview before it can be replaced');

  state = openFile(state, outputFile('/workspace/C.ts'), { mode: 'preview', revealTree: true, nonce: 30 }, 'file-c');
  assert.equal(fileTabs(state).length, 2);
  assert.equal(fileTab(state, 'file-a').tool.file.path, '/workspace/B.ts');
  assert.equal(fileTab(state, 'file-a').tool.isPreview, false);
  assert.equal(fileTab(state, 'file-c').tool.isPreview, true);
  assert.equal(fileTab(state, 'file-c').tool.showTree, true);

  const beforeLocate = fileTab(state, 'file-a').tool.locateNonce;
  state = openFile(state, outputFile('/workspace/B.ts', 50, 60), { mode: 'preview', nonce: 0 }, 'unused-id');
  const afterLocate = fileTab(state, 'file-a').tool.locateNonce;
  assert.equal(fileTabs(state).length, 2, 'same host and path must deduplicate');
  assert.ok(afterLocate > beforeLocate, 'reopening the same location must increment locateNonce');
  assert.deepEqual(
    { line: fileTab(state, 'file-a').tool.file.line, endLine: fileTab(state, 'file-a').tool.file.endLine },
    { line: 50, endLine: 60 },
  );

  const cNonce = fileTab(state, 'file-c').tool.locateNonce;
  state = openFile(state, outputFile('/workspace/C.ts', 50, 50), { mode: 'preview', nonce: cNonce }, 'unused-id-2');
  assert.equal(state.selectedId, 'file-c');
  assert.equal(fileTab(state, 'file-c').tool.isPreview, true, 'activating an inactive preview keeps it as preview');
  const cActiveNonce = fileTab(state, 'file-c').tool.locateNonce;
  assert.ok(cActiveNonce > cNonce);
  state = openFile(state, outputFile('/workspace/C.ts', 50, 50), { mode: 'preview', nonce: cActiveNonce }, 'unused-id-3');
  assert.equal(fileTab(state, 'file-c').tool.isPreview, false, 'clicking the active preview promotes it');
  assert.ok(fileTab(state, 'file-c').tool.locateNonce > cActiveNonce);

  state = openFile(state, outputFile('/workspace/E.ts'), { mode: 'preview', nonce: 40 }, 'file-e');
  assert.equal(fileTab(state, 'file-e').tool.isPreview, true);
  state = openFile(state, outputFile('/workspace/D.ts'), { mode: 'pinned', revealTree: true, nonce: 50 }, 'file-d');
  assert.equal(fileTabs(state).length, 4);
  assert.equal(fileTab(state, 'file-e').tool.isPreview, true, 'pinned opens must not consume the existing preview');
  assert.equal(fileTab(state, 'file-d').tool.isPreview, false);
  assert.equal(fileTab(state, 'file-d').tool.showTree, true);

  state = openFile(state, outputFile('/workspace/D.ts'), { mode: 'pinned', hostId: 'ssh:dev', nonce: 60 }, 'remote-d');
  assert.equal(fileTabs(state).length, 5, 'same path on a different host is a distinct file key');
  assert.equal(fileTab(state, 'remote-d').tool.hostId, 'ssh:dev');

  const pinned = pinPanelFileTab(state.tabs, 'file-e');
  const pinnedFile = (pinned as readonly FixtureTab[]).find((tab: FixtureTab) => tab.id === 'file-e');
  assert.equal((pinnedFile?.tool as Extract<FixtureTool, { kind: 'file' }>).isPreview, false);
  assert.deepEqual(pinPanelFileTab(pinned, 'file-e'), pinned, 'pinning is idempotent');

  const filesState: FixtureState = {
    tabs: [{ id: 'empty-files', tool: { kind: 'files', cwd: '/workspace' } }, { id: 'chat', tool: { kind: 'chat' } }],
    selectedId: 'empty-files', activeSurface: 'tool', tabVisible: true,
  };
  const replaced = openFile(filesState, outputFile('/workspace/report.md'), {
    mode: 'preview', revealTree: true, replaceTabId: 'empty-files', nonce: 99,
  }, 'should-not-be-used');
  assert.equal(replaced.tabs.length, 2);
  assert.equal(replaced.tabs[0]?.id, 'empty-files');
  assert.equal(replaced.tabs[0]?.tool.kind, 'file');
  assert.equal((replaced.tabs[0]?.tool as Extract<FixtureTool, { kind: 'file' }>).showTree, true);
  assert.equal(replaced.tabs.some(tab => tab.tool.kind === 'files'), false, 'replaceTabId removes the empty explorer shell');
});

test('B. unified session links distinguish Codex, registered AGY, unknown harnesses, and malformed paths', () => {
  assert.deepEqual(resolveSessionLinkTarget('thread://t1?hostId=ssh:dev'), {
    engine: 'codex', id: 't1', hostId: 'ssh:dev',
  });

  const conversation = 'conversation://9cb2614b-97b3-4c26-9660-7e34beb1f5a5';
  const agyTarget = { engine: 'acp' as const, id: '9cb2614b-97b3-4c26-9660-7e34beb1f5a5', harnessId: 'antigravity' };
  assert.deepEqual(parseAcpSessionLink(conversation, 'antigravity'), agyTarget);
  assert.deepEqual(resolveSessionLinkTarget(conversation, { engine: 'acp', harnessId: 'antigravity' }), agyTarget);
  assert.deepEqual(parseAcpSessionLink(conversation), agyTarget, 'explicit AGY protocol can be globally recognized');

  assert.equal(parseAcpSessionLink(conversation, 'claude-code'), null);
  assert.equal(resolveSessionLinkTarget(conversation, { engine: 'acp', harnessId: 'claude-code' }), null);
  assert.equal(resolveSessionLinkTarget(conversation, { engine: 'codex', harnessId: 'antigravity' }), null);

  for (const href of ['conversation://../etc', 'conversation://a/b', 'conversation://', 'conversation://abc?x=1', 'conversation://abc#part', 'conversation:// abc']) {
    assert.equal(parseAcpSessionLink(href, 'antigravity'), null, href);
  }
});

test('C. Antigravity replay hydration pairs same-name calls, preserves order, restores usage, and degrades safely', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-acp-phase2-replay-'));
  t.after(async () => { await rm(geminiDir, { recursive: true, force: true }); });

  const sessionId = 'session-42';
  const created = '2026-12-26T10:00:00.000Z';
  const completed = '2026-12-26T10:00:05.000Z';
  const planner = {
    type: 'PLANNER_RESPONSE',
    created_at: created,
    tool_calls: [
      { id: 'ask-1', name: 'ask_question', args: { questions: [{ question: 'Continue?' }] } },
      { id: 'manage-1', name: 'manage_task', args: { Action: 'status', TaskId: 'task-1' } },
      { id: 'manage-2', name: 'manage_task', args: { Action: 'status', TaskId: 'task-2' } },
      { id: 'schedule-1', name: 'schedule', args: { DurationSeconds: 60, Prompt: 'Check again' } },
      { id: 'sub-1', name: 'invoke_subagent', args: { TypeName: 'research', Role: 'Scout' } },
    ],
  };
  const transcript = [
    planner,
    transcriptGeneric(`Created At: ${created}\nCompleted At: ${completed}\nA1: yes`, 'DONE', created),
    '{broken transcript line',
    transcriptGeneric(`Created At: ${created}\nCompleted At: ${completed}\nTaskId: task-1\nfirst log`, 'DONE', created),
    transcriptGeneric(`Created At: ${created}\nCompleted At: ${completed}\nTaskId: task-2\nsecond log`, 'DONE', created),
    transcriptGeneric(`Created At: ${created}\nRUNNING\nschedule log`, 'RUNNING', created),
    transcriptGeneric(`Created At: ${created}\nCompleted At: ${completed}\n{"conversationId":"sub-123"}`, 'DONE', created),
    { type: 'PLANNER_RESPONSE', model: 'gemini-4', input_tokens: 100, cache_read_tokens: 20, output_tokens: 30 },
  ] as const;
  const transcriptFile = await writeTranscript(geminiDir, sessionId, transcript);
  const ctx: AcpHostAdapterContext = { harnessId: 'antigravity', bin: 'agy', geminiDir };
  assert.equal(resolveAntigravityTranscriptPath(sessionId, ctx), transcriptFile);
  assert.equal(resolveAntigravityTranscriptPath('../escape', ctx), null);
  assert.equal(resolveAntigravityTranscriptPath(sessionId, { harnessId: 'antigravity', bin: 'agy' }), null);

  const events = replayFixtureEvents();
  const enriched = await antigravityHostAdapter.enrichReplayedEvents!(sessionId, events, ctx);
  assert.equal(enriched.length, events.length);
  assert.deepEqual(enriched.map(event => event.kind), events.map(event => event.kind));
  const byId = new Map(enriched.flatMap(event => event.kind === 'tool_call' ? [[event.toolCallId, event]] as const : []));
  const ask = byId.get('ask-1');
  assert.equal(ask?.rawOutput, 'Created At: 2026-12-26T10:00:00.000Z\nCompleted At: 2026-12-26T10:00:05.000Z\nA1: yes');
  assert.equal(ask?.timestampMs, Date.parse(created));
  assert.equal((ask?.meta as Record<string, unknown> | undefined)?.completedAtMs, Date.parse(completed));
  assert.equal(byId.get('manage-1')?.rawOutput?.toString().includes('task-1'), true);
  assert.equal(byId.get('manage-2')?.rawOutput?.toString().includes('task-2'), true, 'same-name records must keep their TaskId pairing');
  assert.equal(byId.get('schedule-1')?.timestampMs, Date.parse(created));
  assert.equal((byId.get('schedule-1')?.meta as Record<string, unknown> | undefined)?.taskStatus, 'RUNNING');
  assert.equal(byId.get('sub-1')?.rawOutput?.toString().includes('conversationId'), true);

  assert.ok(replayAdapter.readReplayedUsage);
  assert.deepEqual(await replayAdapter.readReplayedUsage!(sessionId, ctx), { used: 150, size: 1_000_000 });

  const untouched: AcpTranscriptEvent[] = [{
    kind: 'tool_call', toolCallId: 'untouched', title: 'Run ask_question', toolName: 'ask_question',
    toolKind: 'other', status: 'completed',
  }];
  assert.deepEqual(await antigravityHostAdapter.enrichReplayedEvents!('missing', untouched, ctx), untouched);
  assert.equal(await replayAdapter.readReplayedUsage!('missing', ctx), null);
  assert.deepEqual(await antigravityHostAdapter.enrichReplayedEvents!('../escape', untouched, ctx), untouched);
  assert.equal(await replayAdapter.readReplayedUsage!('../escape', ctx), null);
  const emptyContext = { harnessId: 'antigravity', bin: 'agy' } satisfies AcpHostAdapterContext;
  assert.deepEqual(await antigravityHostAdapter.enrichReplayedEvents!(sessionId, untouched, emptyContext), untouched);
  assert.equal(await replayAdapter.readReplayedUsage!(sessionId, emptyContext), null);

  const oversizedSession = 'oversized';
  const oversizedPath = await writeTranscript(geminiDir, oversizedSession, ['{}']);
  await truncate(oversizedPath, 32 * 1024 * 1024 + 1);
  assert.deepEqual(await antigravityHostAdapter.enrichReplayedEvents!(oversizedSession, untouched, ctx), untouched);
  assert.equal(await replayAdapter.readReplayedUsage!(oversizedSession, ctx), null);
});

test('D. Antigravity translates questions, background tasks, schedules, and user-facing artifacts while isolating unknown harnesses', () => {
  const single = agyDialect.translateToolCall(toolContext({
    toolCallId: 'ask-single', toolName: 'ask_question', title: 'Run ask_question',
    rawInput: { questions: JSON.stringify([{ question: 'Pick one', options: ['A', 'B'], is_multi_select: false }]) },
    rawOutput: 'Created At: 2026-12-26T10:00:00.000Z\nCompleted At: 2026-12-26T10:00:01.000Z\nA1: Alpha\ncontinued answer',
  }));
  assert.equal(single.handled, true);
  const singleItem = single.item as AnyItem;
  assert.equal(singleItem.type, 'userInputResponse');
  assert.equal(singleItem.completed, true);
  assert.deepEqual(singleItem.questionsAndAnswers, [{ id: 'q1', question: 'Pick one', answers: ['Alpha\ncontinued answer'] }]);

  const multi = agyDialect.translateToolCall(toolContext({
    toolCallId: 'ask-multi', toolName: 'ask_question', title: 'Run ask_question',
    rawInput: { questions: JSON.stringify([{ question: 'First?' }, { question: 'Second?', is_multi_select: true }]) },
    content: [{ type: 'text', text: 'Created At: ignored\nCompleted At: ignored\nDuration: ignored\nA1: first line\nfirst continuation\nA2: second choice\nsecond continuation' }],
  }));
  assert.deepEqual((multi.item as AnyItem).questionsAndAnswers, [
    { id: 'q1', question: 'First?', answers: ['first line\nfirst continuation'] },
    { id: 'q2', question: 'Second?', answers: ['second choice\nsecond continuation'] },
  ]);

  const noQuestions = agyDialect.translateToolCall(toolContext({
    toolCallId: 'ask-empty', toolName: 'ask_question', title: 'Run ask_question', rawInput: { questions: [] }, rawOutput: 'A1: ignored',
  }));
  assert.deepEqual((noQuestions.item as AnyItem).questionsAndAnswers, []);

  const taskLabels: Array<[string, string, string]> = [
    ['list', 'list_tasks', 'Listed background tasks'],
    ['status', 'task_status', 'Checked background task'],
    ['kill', 'kill_task', 'Stopped background task'],
    ['send_input', 'send_task_input', 'Sent input to background task'],
  ];
  for (const [action, semanticTool, activityLabel] of taskLabels) {
    const translated = agyDialect.translateToolCall(toolContext({
      toolCallId: `task-${action}`, toolName: 'manage_task', title: 'Run manage_task',
      rawInput: { Action: action, TaskId: 'task-42', Input: 'continue' },
      rawOutput: 'Created At: now\nStatus: DONE\nLog: task output',
    }));
    const item = translated.item as AnyItem;
    assert.equal(translated.handled, true);
    assert.equal(item.type, 'mcpToolCall');
    assert.equal(item.server, 'background-task');
    assert.equal(item.tool, semanticTool);
    assert.equal(item.activityLabel, activityLabel);
    assert.deepEqual(item.arguments, { Action: action, TaskId: 'task-42', Input: 'continue' });
    assert.match(JSON.stringify(item.result), /task output/);
  }

  const doneSchedule = agyDialect.extractSchedule!(toolContext({
    toolCallId: 'schedule-done', toolName: 'schedule', title: 'Run schedule',
    rawInput: { DurationSeconds: 60, Prompt: 'Done timer' }, startedAtMs: 1_000,
    meta: { taskStatus: 'DONE' }, hasSubsequentActivity: false,
  }));
  assert.ok(doneSchedule);
  assert.equal(doneSchedule.state, 'fired');
  const runningSchedule = agyDialect.extractSchedule!(toolContext({
    toolCallId: 'schedule-running', toolName: 'schedule', title: 'Run schedule', status: 'in_progress',
    rawInput: { DurationSeconds: 60, Prompt: 'Running timer' }, startedAtMs: 2_000,
    meta: { taskStatus: 'RUNNING' }, hasSubsequentActivity: false,
  }));
  assert.ok(runningSchedule);
  assert.equal(runningSchedule.state, 'scheduled');
  assert.equal(runningSchedule.fireAtMs, 62_000);
  const cancelledSchedule = agyDialect.extractSchedule!(toolContext({
    toolCallId: 'schedule-cancelled', toolName: 'schedule', title: 'Run schedule',
    rawInput: { DurationSeconds: 60 }, startedAtMs: 3_000, meta: { taskStatus: 'CANCELLED' },
  }));
  assert.ok(cancelledSchedule);
  assert.equal(cancelledSchedule.state, 'cancelled');

  const artifactMeta = { UserFacing: true, Summary: 'Visible report', RequestFeedback: true };
  assert.ok(agyDialect.extractArtifact);
  assert.deepEqual(agyDialect.extractArtifact!(toolContext({
    toolCallId: 'artifact-object', toolName: 'write_file', title: 'Write file',
    rawInput: { ArtifactMetadata: artifactMeta },
    locations: [{ path: '/tmp/brain/report.md' }],
  })), {
    path: '/tmp/brain/report.md', name: 'report.md', summary: 'Visible report', requestFeedback: true, userFacing: true,
  });
  assert.deepEqual(agyDialect.extractArtifact!(toolContext({
    toolCallId: 'artifact-json', toolName: 'write_file', title: 'Write file',
    rawInput: JSON.stringify({ file_path: '/tmp/brain/json-report.md', ArtifactMetadata: JSON.stringify(artifactMeta) }),
  })), {
    path: '/tmp/brain/json-report.md', name: 'json-report.md', summary: 'Visible report', requestFeedback: true, userFacing: true,
  });
  assert.equal(agyDialect.extractArtifact!(toolContext({
    toolCallId: 'artifact-hidden', toolName: 'write_file', title: 'Write file',
    rawInput: { Path: '/tmp/brain/hidden.md', ArtifactMetadata: { UserFacing: false } },
  })), null);

  const artifactEvents: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'artifact-user', text: 'Write the report', timestampMs: 1_000 },
    {
      kind: 'tool_call', toolCallId: 'write-1', title: 'Write file', toolName: 'write_file', toolKind: 'edit', status: 'completed',
      rawInput: { Path: '/tmp/brain/report.md', ArtifactMetadata: artifactMeta },
      locations: [{ path: '/tmp/brain/report.md' }],
      content: [{ type: 'diff', path: '/tmp/brain/report.md', oldText: 'old\n', newText: 'new\n' }],
    },
    {
      kind: 'tool_call', toolCallId: 'edit-visible', title: 'Edit file', toolName: 'edit_file', toolKind: 'edit', status: 'completed',
      rawInput: { Path: '/tmp/brain/edited.md', ArtifactMetadata: { ...artifactMeta, Summary: 'Edited report' } },
      locations: [{ path: '/tmp/brain/edited.md' }],
      content: [{ type: 'diff', path: '/tmp/brain/edited.md', oldText: 'before\n', newText: 'after\n' }],
    },
    {
      kind: 'tool_call', toolCallId: 'edit-hidden', title: 'Edit file', toolName: 'edit_file', toolKind: 'edit', status: 'completed',
      rawInput: { Path: '/tmp/brain/hidden.md', ArtifactMetadata: { UserFacing: false } },
      locations: [{ path: '/tmp/brain/hidden.md' }],
      content: [{ type: 'diff', path: '/tmp/brain/hidden.md', oldText: 'old\n', newText: 'hidden\n' }],
    },
    { kind: 'agent_message_chunk', text: 'Finished', timestampMs: 2_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 3_000 },
  ];
  const artifactTurns = acpEventsToTurns(artifactEvents, { cwd: '/workspace', harnessId: 'antigravity' });
  const artifactItems = itemMap(artifactTurns);
  const writeItem = artifactItems.get('acp-tool-write-1');
  assert.equal(writeItem?.type, 'fileChange');
  assert.deepEqual(writeItem?.artifact, {
    path: '/tmp/brain/report.md', name: 'report.md', summary: 'Visible report', requestFeedback: true, userFacing: true,
  });
  assert.match(JSON.stringify(writeItem?.changes), /-old/);
  assert.match(JSON.stringify(writeItem?.changes), /\+new/);
  const editVisible = artifactItems.get('acp-tool-edit-visible');
  assert.deepEqual(editVisible?.artifact, {
    path: '/tmp/brain/edited.md', name: 'edited.md', summary: 'Edited report', requestFeedback: true, userFacing: true,
  });
  assert.match(JSON.stringify(editVisible?.changes), /-before/);
  assert.match(JSON.stringify(editVisible?.changes), /\+after/);
  assert.equal(Object.hasOwn(artifactItems.get('acp-tool-edit-hidden') ?? {}, 'artifact'), false);

  const summary = adaptAcpTurnSummary(splitAcpEventTurns(artifactEvents)[0]!, {
    isLast: true, running: false, cwd: '/workspace', harnessId: 'antigravity',
  });
  const summaryArtifact = summary.turn.items.find(item => item.type === 'fileChange' && Object.hasOwn(item, 'artifact')) as AnyItem | undefined;
  assert.ok(summaryArtifact, 'summary mode must retain a lightweight artifact fileChange');
  assert.deepEqual(summaryArtifact?.artifact, writeItem?.artifact);
  assert.match(JSON.stringify(summaryArtifact?.changes), /report\.md/);

  const workflowEvents = replayFixtureEvents().map(event => event.kind === 'tool_call' ? ({
    ...event,
    ...(event.toolCallId === 'ask-1' ? {
      rawInput: { questions: JSON.stringify([{ question: 'Continue?' }, { question: 'Which?' }]) },
      rawOutput: 'A1: yes\nA2: later',
    } : {}),
    ...(event.toolCallId === 'manage-1' ? { rawOutput: 'Task log' } : {}),
    ...(event.toolCallId === 'schedule-1' ? { meta: { taskStatus: 'DONE' }, status: 'completed' } : {}),
    ...(event.toolCallId === 'sub-1' ? { rawOutput: { conversationId: 'sub-123' } } : {}),
  }) : event) as AcpTranscriptEvent[];
  const workflowItems = itemMap(acpEventsToTurns(workflowEvents, { cwd: '/workspace', harnessId: 'antigravity' }));
  assert.equal(workflowItems.get('acp-tool-ask-1')?.type, 'userInputResponse');
  assert.deepEqual(workflowItems.get('acp-tool-ask-1')?.questionsAndAnswers, [
    { id: 'q1', question: 'Continue?', answers: ['yes'] },
    { id: 'q2', question: 'Which?', answers: ['later'] },
  ]);
  assert.equal(workflowItems.get('acp-tool-manage-1')?.server, 'background-task');
  assert.equal(workflowItems.get('acp-tool-manage-1')?.tool, 'task_status');
  assert.equal(workflowItems.get('acp-tool-schedule-1')?.type, 'sleep');
  assert.equal(workflowItems.get('acp-tool-schedule-1')?.scheduleState, 'fired');
  assert.equal(workflowItems.get('acp-tool-sub-1')?.server, 'subagent');

  assert.equal(getAcpDialect('claude-code').id, 'standard');
  const unknownAsk = getAcpDialect('claude-code').translateToolCall(toolContext({ toolName: 'ask_question', title: 'Run ask_question' }));
  const unknownManage = getAcpDialect('claude-code').translateToolCall(toolContext({ toolName: 'manage_task', title: 'Run manage_task' }));
  assert.equal(unknownAsk.handled, false);
  assert.equal(unknownManage.handled, false);
  const unknownItems = itemMap(acpEventsToTurns(workflowEvents, { cwd: '/workspace', harnessId: 'claude-code' }));
  assert.equal(unknownItems.get('acp-tool-ask-1')?.type, 'mcpToolCall');
  assert.equal(unknownItems.get('acp-tool-ask-1')?.server, 'acp');
  assert.equal(unknownItems.get('acp-tool-manage-1')?.server, 'acp');
  assert.equal(unknownItems.get('acp-tool-schedule-1')?.type, 'mcpToolCall');
  const unknownArtifactItems = itemMap(acpEventsToTurns(artifactEvents, { cwd: '/workspace', harnessId: 'claude-code' }));
  assert.equal(Object.hasOwn(unknownArtifactItems.get('acp-tool-write-1') ?? {}, 'artifact'), false);
});

test('E. linkedWorkspaceOutputs admits explicit user-facing artifacts outside cwd but rejects ordinary traversal links', () => {
  const cwd = '/workspace/project';
  const artifactPath = '/tmp/brain/s1/report.md';
  const artifact = {
    path: artifactPath, name: 'report.md', summary: 'Visible report', requestFeedback: true, userFacing: true,
  };
  const item = {
    id: 'artifact', type: 'fileChange',
    changes: [{ path: artifactPath, kind: { type: 'update' }, diff: '-old\n+new\n' }],
    artifact,
  } as unknown as AppServerItem;
  const turn = fixtureTurn('completed-turn', [
    item,
    { id: 'message', type: 'agentMessage', text: '[escape](../outside.pdf)' } as AppServerItem,
  ]);
  const outputs = linkedWorkspaceOutputs([turn as AppServerTurn], cwd);
  assert.deepEqual(outputs, [{ path: artifactPath, name: 'report.md', preview: 'text' }]);
});

test('F. source tree has no retired workspace renderer or harness-private coupling and composer carries the stable marker', async () => {
  const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
  const webRoot = join(repoRoot, 'packages/web-ui/src');
  const files = await sourceFiles(webRoot);
  const source = await Promise.all(files.map(async path => ({ path, text: await readFile(path, 'utf8') })));
  assert.equal(files.some(path => path.endsWith('/app/workspace-tabs.tsx')), false, 'retired workspace-tabs.tsx must be deleted');
  const retiredReferences = source.filter(({ text }) => /workspace-tabs\.tsx|data-document/.test(text));
  assert.deepEqual(retiredReferences, [], 'workspace-tabs and data-document must be removed from web-ui source');

  const privateLiteral = /antigravity|ask_question|manage_task|ArtifactMetadata|conversation:\/\//i;
  const coupledWebSource = source.filter(({ text }) => privateLiteral.test(text));
  assert.deepEqual(coupledWebSource, [], 'web-ui source must remain harness-neutral');
  const adapterSource = await readFile(join(repoRoot, 'packages/agent-core/src/acp/acp-item-adapter.ts'), 'utf8');
  assert.equal(privateLiteral.test(adapterSource), false, 'generic ACP item adapter must remain harness-neutral');

  const composer = await readFile(join(webRoot, 'features/acp/acp-composer.tsx'), 'utf8');
  assert.match(composer, /data-codex-composer["']?\s*[:=]\s*["']true["']/);
});
