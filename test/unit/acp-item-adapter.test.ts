import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acpDisplayRows,
  acpEventsToItems,
  acpEventsToTurns,
  adaptAcpTurnFull,
  adaptAcpTurnSummary,
  buildUnifiedDiff,
  classifyShellCommand,
  displayItemEntries,
  extractAcpSubagentFromItem,
  extractAcpSubagents,
  extractAcpSubagentsFromEvents,
  parseAcpSessionUpdate,
  splitAcpEventTurns,
  turnChanges,
  turnTranscriptBlocks,
  type AcpAdaptedTurn,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';

test('acpEventsToItems + displayItemEntries folds earlier reply and native tool items into Work while keeping final reply top-level', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Check package.json', timestampMs: 1_000 },
    { kind: 'agent_thought_chunk', text: 'Let me inspect ', timestampMs: 2_000 },
    { kind: 'agent_thought_chunk', text: 'the file.', timestampMs: 2_500 },
    { kind: 'agent_message_chunk', text: 'I will read package.json now.', timestampMs: 3_000 },
    {
      kind: 'tool_call',
      toolCallId: 't1',
      title: 'File package.json',
      toolKind: 'read',
      status: 'in_progress',
      rawInput: { Path: '/repo/package.json', StartLine: 1, EndLine: 20 },
      locations: [{ path: '/repo/package.json' }],
      timestampMs: 4_000,
    },
    {
      kind: 'tool_call_update',
      toolCallId: 't1',
      status: 'completed',
      rawOutput: '{"name":"agent-yard"}',
      timestampMs: 5_000,
    },
    { kind: 'agent_message_chunk', text: 'The package name is ', timestampMs: 6_000 },
    { kind: 'agent_message_chunk', text: '`agent-yard`.', timestampMs: 6_500 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 7_000 },
  ];

  const items = acpEventsToItems(events, { cwd: '/repo' });
  const entries = displayItemEntries(items);

  assert.equal(entries.length, 5);
  assert.deepEqual(
    entries.map(e => [e.item.type, e.role, e.layout]),
    [
      ['userMessage', 'bubble', 'start-slice'],
      ['reasoning', 'work', 'fold'],
      ['agentMessage', 'commentary', 'fold'],
      ['commandExecution', 'work', 'fold'],
      ['agentMessage', 'final', 'readable-reply'],
    ],
  );

  const readItem = entries[3]!.item as Record<string, unknown>;
  assert.equal(readItem.status, 'completed');
  assert.deepEqual(readItem.commandActions, [
    { type: 'read', command: '/repo/package.json (L1-L20)', name: 'package.json', path: '/repo/package.json' },
  ]);

  const rows = acpDisplayRows(events, { cwd: '/repo' });
  assert.deepEqual(
    rows.map(r => r.kind === 'work-section' ? `work(${r.workEntries?.length})` : r.entry?.item.type),
    ['userMessage', 'work(3)', 'agentMessage'],
  );
  assert.equal(rows[2]?.entry?.displayText, 'The package name is `agent-yard`.');

  const turns = acpEventsToTurns(events, { cwd: '/repo' });
  assert.equal(turns.length, 1);
  assert.equal(turns[0]!.turn.itemsView, 'full');
  assert.equal(turns[0]!.turn.status, 'completed');
  assert.equal(turns[0]!.turn.startedAt, 1);
  assert.equal(turns[0]!.turn.completedAt, 7);
  assert.equal(turns[0]!.turn.durationMs, 6_000);
  assert.equal(turns[0]!.turn.firstTurnWorkItemStartedAtMs, 2_000);
  assert.equal(turns[0]!.turn.finalAssistantStartedAtMs, 6_000);

  const projection = turnTranscriptBlocks(turns[0]!.turn.items, false, false, { turnStatus: 'completed' });
  assert.equal(projection.blocks.some(b => b.kind === 'activity' && b.headerOnly === true), true);
  assert.equal(projection.blocks.at(-1)?.kind, 'answer');
});

test('toolKind translations map read(image), execute, edit/diff, search(web & local), fetch, mcp, and heartbeat tools', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Inspect and patch', replayed: true },
    // update_focus -> reasoning (live caption only, omitted from finished Work cards)
    {
      kind: 'tool_call',
      toolCallId: 'focus-1',
      title: 'Run update_focus',
      toolKind: 'other',
      status: 'completed',
      rawInput: { focus: 'Inspecting workspace files' },
      replayed: true,
    },
    // update_steps -> turn.plan (no tool row clutter)
    {
      kind: 'tool_call',
      toolCallId: 'steps-1',
      title: 'Run update_steps',
      toolKind: 'other',
      status: 'completed',
      rawInput: {
        steps: [
          { title: 'Inspect files', status: 'done' },
          { title: 'Apply patch', status: 'in_progress' },
        ],
      },
      replayed: true,
    },
    // image read -> imageView
    {
      kind: 'tool_call',
      toolCallId: 'img-1',
      title: 'File screenshot.png',
      toolKind: 'read',
      status: 'completed',
      rawInput: { Path: '/repo/screenshot.png', ImageOptions: { MediaResolution: 'high' } },
      locations: [{ path: '/repo/screenshot.png' }],
      rawOutput: 'Showing binary file of type image/png (MediaResolution=high)',
      replayed: true,
    },
    // execute with AGY envelope output + non-zero exit code
    {
      kind: 'tool_call',
      toolCallId: 'exec-1',
      title: 'ssh dev "pytest"',
      toolKind: 'execute',
      status: 'completed',
      rawInput: { CommandLine: 'ssh dev "pytest"', WaitMsBeforeAsync: 10000 },
      rawOutput: JSON.stringify({
        output: 'Duration: 12s\nCommand exited with code 1.\n\nCommand output:\n1 failed in 12.0s\n',
        exit_code: 1,
      }),
      replayed: true,
    },
    // edit with ACP diff block -> fileChange with unified diff
    {
      kind: 'tool_call',
      toolCallId: 'edit-1',
      title: 'File src/app.ts',
      toolKind: 'edit',
      status: 'completed',
      rawInput: { Path: '/repo/src/app.ts' },
      content: [{ type: 'diff', path: '/repo/src/app.ts', oldText: 'const a = 1;\nconst b = 2;\n', newText: 'const a = 1;\nconst b = 3;\nconst c = 4;\n' }],
      locations: [{ path: '/repo/src/app.ts' }],
      replayed: true,
    },
    // web search -> webSearch
    {
      kind: 'tool_call',
      toolCallId: 'web-1',
      title: '"agent client protocol" on Web',
      toolKind: 'search',
      status: 'completed',
      rawInput: { query: 'agent client protocol', domain: 'antigravity.google' },
      replayed: true,
    },
    // local search -> commandExecution with search commandAction
    {
      kind: 'tool_call',
      toolCallId: 'grep-1',
      title: 'Search TurnActivity',
      toolKind: 'search',
      status: 'completed',
      rawInput: { pattern: 'TurnActivity', path: 'packages/web-ui' },
      replayed: true,
    },
    // fetch -> webSearch openPage
    {
      kind: 'tool_call',
      toolCallId: 'fetch-1',
      title: 'Fetch docs',
      toolKind: 'fetch',
      status: 'completed',
      rawInput: { url: 'https://example.com/docs' },
      replayed: true,
    },
    // MCP call -> mcpToolCall with server & tool
    {
      kind: 'tool_call',
      toolCallId: 'mcp-1',
      title: 'Run call_mcp_tool',
      toolKind: 'other',
      status: 'completed',
      rawInput: { ServerName: 'mneme_mneme', ToolName: 'mneme_search', Arguments: { query: 'yard' } },
      rawOutput: { hits: 2 },
      replayed: true,
    },
    // autoApproved permission does not duplicate a tool row
    {
      kind: 'permission_request',
      requestId: 'auto-1',
      toolCallId: 'exec-1',
      title: 'ssh dev "pytest"',
      options: [{ optionId: 'allow', name: 'Allow once', kind: 'allow_once' }],
      resolvedOptionId: 'allow',
      resolvedLabel: 'Allow once',
      autoApproved: true,
      replayed: true,
    },
    { kind: 'agent_message_chunk', text: 'Done.', replayed: true },
  ];

  const turns = acpEventsToTurns(events, { cwd: '/repo' });
  assert.equal(turns.length, 1);
  const { turn } = turns[0]!;

  // Replayed turns must not synthesize bogus 0s durations
  assert.equal(turn.startedAt, undefined);
  assert.equal(turn.completedAt, undefined);
  assert.equal(turn.durationMs, undefined);

  // update_steps populates turn.plan without emitting a tool row
  assert.deepEqual(turn.plan, {
    explanation: null,
    steps: [
      { step: 'Inspect files', status: 'completed' },
      { step: 'Apply patch', status: 'inProgress' },
    ],
  });

  const byId = new Map(turn.items.map(item => [item.id, item as Record<string, unknown>]));
  assert.equal(byId.has('acp-tool-steps-1'), false);
  assert.equal(byId.has('acp-perm-auto-1'), false);

  assert.equal(byId.get('acp-tool-focus-1')?.type, 'reasoning');
  assert.deepEqual(byId.get('acp-tool-focus-1')?.summary, ['Inspecting workspace files']);

  assert.equal(byId.get('acp-tool-img-1')?.type, 'imageView');
  assert.deepEqual(byId.get('acp-tool-img-1')?.imagePaths, ['/repo/screenshot.png']);

  const execItem = byId.get('acp-tool-exec-1')!;
  assert.equal(execItem.type, 'commandExecution');
  assert.equal(execItem.status, 'failed');
  assert.equal(execItem.exitCode, 1);
  assert.equal(execItem.aggregatedOutput, '1 failed in 12.0s');
  assert.deepEqual(execItem.commandActions, [{ type: 'unknown', command: 'ssh dev "pytest"' }]);

  const editItem = byId.get('acp-tool-edit-1')!;
  assert.equal(editItem.type, 'fileChange');
  const changes = editItem.changes as Array<{ path: string; kind: { type: string }; diff: string }>;
  assert.equal(changes.length, 1);
  assert.equal(changes[0]!.path, '/repo/src/app.ts');
  assert.equal(changes[0]!.kind.type, 'update');
  assert.match(changes[0]!.diff, /-const b = 2;/);
  assert.match(changes[0]!.diff, /\+const b = 3;/);
  assert.match(changes[0]!.diff, /\+const c = 4;/);

  const webItem = byId.get('acp-tool-web-1')!;
  assert.equal(webItem.type, 'webSearch');
  assert.equal(webItem.query, 'agent client protocol');

  const localSearch = byId.get('acp-tool-grep-1')!;
  assert.equal(localSearch.type, 'commandExecution');
  assert.deepEqual(localSearch.commandActions, [
    { type: 'search', command: 'TurnActivity in packages/web-ui', query: 'TurnActivity', path: 'packages/web-ui' },
  ]);

  const fetchItem = byId.get('acp-tool-fetch-1')!;
  assert.equal(fetchItem.type, 'webSearch');
  assert.deepEqual(fetchItem.action, { type: 'openPage', url: 'https://example.com/docs' });

  const mcpItem = byId.get('acp-tool-mcp-1')!;
  assert.equal(mcpItem.type, 'mcpToolCall');
  assert.equal(mcpItem.server, 'mneme_mneme');
  assert.equal(mcpItem.tool, 'mneme_search');
  assert.deepEqual(mcpItem.arguments, { query: 'yard' });
});

test('classifyShellCommand translates pure read/search/list commands and keeps mutating/remote/compound commands unknown', () => {
  assert.deepEqual(
    classifyShellCommand("rg -in \"ai4ss|datgs\" memory/ -g '*.md' | head -n 80"),
    [{ type: 'search', command: "rg -in \"ai4ss|datgs\" memory/ -g '*.md' | head -n 80", query: 'ai4ss|datgs', path: 'memory/' }],
  );
  assert.deepEqual(
    classifyShellCommand("grep -Rni 'foo' src/ --include='*.ts' | head -n 20"),
    [{ type: 'search', command: "grep -Rni 'foo' src/ --include='*.ts' | head -n 20", query: 'foo', path: 'src/' }],
  );
  assert.deepEqual(
    classifyShellCommand('ls -la packages/web-ui/src 2>/dev/null'),
    [{ type: 'listFiles', command: 'ls -la packages/web-ui/src 2>/dev/null', path: 'packages/web-ui/src' }],
  );
  assert.deepEqual(
    classifyShellCommand("find memory/ -maxdepth 4 -type f -name '*.md' | sort -nr | head -n 30"),
    [{ type: 'listFiles', command: "find memory/ -maxdepth 4 -type f -name '*.md' | sort -nr | head -n 30", path: 'memory/' }],
  );
  assert.deepEqual(
    classifyShellCommand("sed -n '1,120p' packages/agent-core/src/acp/acp-types.ts"),
    [{
      type: 'read',
      command: "sed -n '1,120p' packages/agent-core/src/acp/acp-types.ts",
      name: 'acp-types.ts',
      path: 'packages/agent-core/src/acp/acp-types.ts',
    }],
  );
  assert.deepEqual(
    classifyShellCommand("bash -lc 'cat package.json'"),
    [{ type: 'read', command: "bash -lc 'cat package.json'", name: 'package.json', path: 'package.json' }],
  );

  // Conservative fallbacks to unknown
  for (const cmd of [
    "ssh fayu-dev-tsk 'ls -la'",
    'sed -i s/a/b/ foo.txt',
    'ls -la && git status',
    'cat a.txt | tee b.txt',
    'find . -name "*.tmp" -delete',
    'npm test',
    'curl -s https://example.com',
  ]) {
    assert.deepEqual(classifyShellCommand(cmd), [{ type: 'unknown', command: cmd }], `expected unknown for: ${cmd}`);
  }
});

test('buildUnifiedDiff handles new, deleted, and edited files accurately', () => {
  const created = buildUnifiedDiff('a.ts', undefined, 'line1\nline2\n');
  assert.match(created, /^--- \/dev\/null\n\+\+\+ b\/a\.ts\n@@ -0,0 \+1,2 @@\n\+line1\n\+line2$/);

  const deleted = buildUnifiedDiff('a.ts', 'old1\n', undefined);
  assert.match(deleted, /^--- a\/a\.ts\n\+\+\+ \/dev\/null\n@@ -1,1 \+0,0 @@\n-old1$/);

  const edited = buildUnifiedDiff('a.ts', 'l1\nl2\nl3\nl4\nl5\n', 'l1\nl2\nl3_mod\nl4\nl5\n');
  assert.match(edited, /-l3\n\+l3_mod/);
  assert.doesNotMatch(edited, /\+l1/);

  // Multi-hunk diff separated by > 6 unchanged lines must emit 2 distinct hunks without looping
  const baseLines = Array.from({ length: 20 }, (_, i) => `line-${i + 1}`);
  const nextLines = [...baseLines];
  nextLines[1] = 'line-2-changed';
  nextLines[17] = 'line-18-changed';
  const multiHunk = buildUnifiedDiff('multi.ts', baseLines.join('\n') + '\n', nextLines.join('\n') + '\n');
  assert.equal((multiHunk.match(/^@@ /gm) ?? []).length, 2);
  assert.match(multiHunk, /-line-2\n\+line-2-changed/);
  assert.match(multiHunk, /-line-18\n\+line-18-changed/);
});

test('permission_request, plan, and error stay keep at top-level without reordering', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Run tests', timestampMs: 1 },
    { kind: 'plan', entries: [{ content: 'Run unit tests', status: 'in_progress' }], timestampMs: 2 },
    { kind: 'tool_call', toolCallId: 't1', title: 'npm test', toolKind: 'execute', status: 'pending', timestampMs: 3 },
    {
      kind: 'permission_request',
      requestId: 'req-1',
      toolCallId: 't1',
      title: 'Run npm test',
      options: [
        { optionId: 'allow', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'deny', name: 'Reject', kind: 'reject_once' },
      ],
      timestampMs: 4,
    },
    { kind: 'error', id: 'e1', message: 'User rejected command', timestampMs: 5 },
  ];

  const rows = acpDisplayRows(events, { streaming: true });
  assert.deepEqual(
    rows.map(r => r.kind === 'work-section' ? `work(${r.workEntries?.length})` : r.entry?.item.type),
    ['userMessage', 'todo-list', 'work(1)', 'permissionRequest', 'error'],
  );

  const turns = acpEventsToTurns(events, { running: false });
  assert.equal(turns.length, 1);
  assert.equal(turns[0]!.turn.status, 'failed');
  assert.equal(turns[0]!.permissions.length, 1);
  assert.equal(turns[0]!.errors[0]?.message, 'User rejected command');
});

test('parseAcpSessionUpdate normalizes message, thought, tool_call, plan, and replayed payloads', () => {
  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }, 10),
    { kind: 'agent_message_chunk', text: 'hi', timestampMs: 10 },
  );
  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: 'hmm' } }, 11),
    { kind: 'agent_thought_chunk', text: 'hmm', timestampMs: 11 },
  );
  const replayed = parseAcpSessionUpdate(
    { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'old prompt' } },
    undefined,
    { replayed: true },
  );
  assert.equal(replayed?.kind, 'user_message');
  assert.equal(replayed?.replayed, true);
  assert.equal(replayed?.timestampMs, undefined);

  const tool = parseAcpSessionUpdate({ sessionUpdate: 'tool_call', toolCallId: 'tc1', title: 'List files', kind: 'read', status: 'in_progress' }, 12);
  assert.equal(tool?.kind, 'tool_call');
  assert.equal(tool?.kind === 'tool_call' ? tool.title : '', 'List files');
});

test('acpEventsToTurns translates schedule/sleep waiting tools into native sleep work items with live timestamps', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Monitor build', timestampMs: 1_000 },
    {
      kind: 'tool_call',
      toolCallId: 'sched-1',
      title: 'Run schedule',
      toolKind: 'other',
      status: 'in_progress',
      rawInput: { DurationSeconds: 45, Prompt: 'Check build status', TimerCondition: 'any' },
      timestampMs: 2_000,
    },
    {
      kind: 'tool_call_update',
      toolCallId: 'sched-1',
      status: 'completed',
      timestampMs: 47_000,
    },
    {
      kind: 'tool_call',
      toolCallId: 'sched-cron',
      title: 'Run schedule',
      toolKind: 'other',
      status: 'completed',
      rawInput: { CronExpression: '*/5 * * * *', Prompt: 'Poll status' },
      replayed: true,
    },
    { kind: 'agent_message_chunk', text: 'Build finished.', timestampMs: 48_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 49_000 },
  ];

  const [adapted] = acpEventsToTurns(events, { running: false });
  assert.ok(adapted);
  const byId = new Map(adapted.turn.items.map(i => [i.id, i]));

  const timer = byId.get('acp-tool-sched-1') as Record<string, unknown>;
  assert.equal(timer.type, 'sleep');
  assert.equal(timer.durationMs, 45_000);
  assert.equal(timer.prompt, 'Check build status');
  assert.equal(timer.timerCondition, 'any');
  assert.equal(timer.status, 'completed');
  assert.equal(timer.startedAtMs, 2_000);
  assert.equal(timer.completedAtMs, 47_000);

  const cron = byId.get('acp-tool-sched-cron') as Record<string, unknown>;
  assert.equal(cron.type, 'sleep');
  assert.equal(cron.cronExpression, '*/5 * * * *');
  assert.equal(cron.startedAtMs, undefined);

  const rows = acpDisplayRows(events, { streaming: false });
  assert.deepEqual(
    rows.map(r => r.kind === 'work-section' ? `work(${r.workEntries?.length})` : r.entry?.item.type),
    ['userMessage', 'work(1)', 'sleep', 'agentMessage'],
  );
  assert.deepEqual(rows[1]?.workEntries?.map(entry => entry.item.id), ['acp-tool-sched-1']);
  assert.equal(rows[2]?.entry?.item.id, 'acp-tool-sched-cron');
});

test('adaptAcpTurnSummary omits folded tools and reasoning while preserving visible items, timing, and matching IDs with adaptAcpTurnFull', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'turn-sum-1', text: 'Inspect and edit app.ts', timestampMs: 10_000 },
    { kind: 'agent_thought_chunk', text: 'Thinking deeply...', timestampMs: 11_000 },
    { kind: 'agent_message_chunk', text: 'Let me check the files first.', timestampMs: 12_000 },
    {
      kind: 'tool_call',
      toolCallId: 'exec-heavy',
      title: 'Run npm test',
      toolKind: 'execute',
      status: 'completed',
      rawInput: { CommandLine: 'npm test' },
      rawOutput: 'x'.repeat(20_000),
      timestampMs: 13_000,
    },
    {
      kind: 'tool_call',
      toolCallId: 'edit-heavy',
      title: 'Edit app.ts',
      toolKind: 'edit',
      status: 'completed',
      content: [{ type: 'diff', path: '/repo/app.ts', oldText: 'const a = 1;\n', newText: 'const a = 2;\n' }],
      timestampMs: 14_000,
    },
    {
      kind: 'tool_call',
      toolCallId: 'img-view-1',
      title: 'Read preview.png',
      toolKind: 'read',
      status: 'completed',
      rawInput: { Path: '/repo/preview.png' },
      locations: [{ path: '/repo/preview.png' }],
      timestampMs: 15_000,
    },
    { kind: 'agent_message_chunk', text: 'Updated app.ts and verified preview.', timestampMs: 16_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 18_000 },
  ];

  const slices = splitAcpEventTurns(events);
  assert.equal(slices.length, 1);
  const summary = adaptAcpTurnSummary(slices[0]!, { isLast: false, running: false, cwd: '/repo' });
  const full = adaptAcpTurnFull(slices[0]!, { isLast: false, running: false, cwd: '/repo' });

  assert.equal(summary.turn.id, 'turn-sum-1');
  assert.equal(summary.turn.id, full.turn.id);
  assert.equal(summary.turn.itemsView, 'summary');
  assert.equal(full.turn.itemsView, 'full');

  const summaryChanges = turnChanges(summary.turn, '/repo');
  assert.deepEqual(summaryChanges.files.map(file => file.path), ['app.ts']);
  assert.equal(summaryChanges.added, 1);
  assert.equal(summaryChanges.removed, 1);

  // Folded tools, diffs, reasoning, and superseded commentary are omitted from summary
  assert.deepEqual(
    summary.turn.items.map(i => i.type),
    ['userMessage', 'imageView', 'agentMessage'],
  );
  // Final answer and user bubble keep identical IDs across summary and full restore
  const summaryAnswer = summary.turn.items.find(i => i.type === 'agentMessage')!;
  const fullAnswers = full.turn.items.filter(i => i.type === 'agentMessage');
  assert.equal(summaryAnswer.id, fullAnswers.at(-1)!.id);
  assert.equal(summaryAnswer.text, 'Updated app.ts and verified preview.');

  // Exact timing metadata preserved so collapsed Work header duration matches
  assert.equal(summary.turn.startedAt, full.turn.startedAt);
  assert.equal(summary.turn.completedAt, full.turn.completedAt);
  assert.equal(summary.turn.durationMs, full.turn.durationMs);
  assert.equal(summary.turn.firstTurnWorkItemStartedAtMs, full.turn.firstTurnWorkItemStartedAtMs);
  assert.equal(summary.turn.finalAssistantStartedAtMs, full.turn.finalAssistantStartedAtMs);

  // turnTranscriptBlocks renders a collapsed disclosure header for the summary turn
  const projection = turnTranscriptBlocks(summary.turn.items, false, true, {
    streaming: false,
    turnStatus: summary.turn.status,
  });
  const headerBlock = projection.blocks.find(
    (b): b is Extract<typeof b, { kind: 'activity' }> => b.kind === 'activity' && b.headerOnly === true,
  );
  assert.ok(headerBlock, 'summary turn must emit a collapsed disclosure header');
  assert.equal(headerBlock.headerKind, 'disclosure');
  assert.equal(headerBlock.sectionCollapsed, true);
});

test('adaptAcpTurnSummary keeps itemsView full for reasoning-only, active, and failed turns', () => {
  const reasoningOnlyEvents: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'turn-plain', text: 'Hi' },
    { kind: 'agent_thought_chunk', text: 'Short greeting.' },
    { kind: 'tool_call', toolCallId: 'focus-1', title: 'Run update_focus', toolKind: 'other', status: 'completed', rawInput: { focus: 'Replying' } },
    { kind: 'agent_message_chunk', text: 'Hello!' },
    { kind: 'turn_complete', stopReason: 'end_turn' },
  ];
  const [plainSlice] = splitAcpEventTurns(reasoningOnlyEvents);
  const plainSummary = adaptAcpTurnSummary(plainSlice!, { isLast: false, running: false });
  assert.equal(plainSummary.turn.itemsView, 'full');
  assert.deepEqual(plainSummary.turn.items.map(i => i.type), ['userMessage', 'agentMessage']);

  const failedEvents: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'turn-fail', text: 'Run task' },
    { kind: 'tool_call', toolCallId: 'cmd-1', title: 'Run cmd', toolKind: 'execute', status: 'failed', rawInput: { CommandLine: 'false' }, rawOutput: 'Command exited with code 1.' },
    { kind: 'error', id: 'err-1', message: 'Execution failed' },
  ];
  const [failSlice] = splitAcpEventTurns(failedEvents);
  const failSummary = adaptAcpTurnSummary(failSlice!, { isLast: false, running: false });
  assert.equal(failSummary.turn.itemsView, 'full');
  assert.equal(failSummary.turn.status, 'failed');
  assert.equal(failSummary.turn.items.some(i => i.type === 'commandExecution'), true);

  const liveAdapted = acpEventsToTurns([{ kind: 'agent_message_chunk', text: 'Orphan live chunk' }], {
    running: true,
    idPrefix: 'acp-live',
  });
  assert.equal(liveAdapted[0]!.turn.id, 'acp-live-turn-1');
});

test('extractAcpSubagents and extractAcpSubagentsFromEvents surface spawned subagents across structured and text outputs', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Investigate codebase' },
    {
      kind: 'tool_call',
      toolCallId: 'sub-1',
      title: 'Run invoke_subagent',
      toolKind: 'other',
      status: 'completed',
      rawInput: { TypeName: 'research', Role: 'Codebase Researcher', Prompt: 'Inspect ACP' },
      rawOutput: { conversationId: '11111111-2222-3333-4444-555555555555', state: 'completed' },
    },
    {
      kind: 'tool_call',
      toolCallId: 'sub-2',
      title: 'Run invoke_subagent',
      toolKind: 'other',
      status: 'in_progress',
      rawInput: { TypeName: 'browser', Role: 'UI Verifier', Prompt: 'Check panel' },
      content: [{ type: 'content', content: { type: 'text', text: 'Launched subagent conversationId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"' } }],
    },
    { kind: 'agent_message_chunk', text: 'Spawned two subagents.' },
    { kind: 'turn_complete', stopReason: 'end_turn' },
  ];

  const fromEvents = extractAcpSubagentsFromEvents(events);
  const directItem = {
    id: 'acp-subagent-item',
    type: 'mcpToolCall',
    server: 'subagent',
    tool: 'invoke_subagent',
    status: 'completed',
    arguments: { Role: 'Codebase Researcher' },
    result: { structuredContent: { conversationId: '11111111-2222-3333-4444-555555555555' } },
  } as never;
  assert.deepEqual(extractAcpSubagentFromItem(directItem), fromEvents[0]);
  assert.deepEqual(fromEvents, [
    { id: '11111111-2222-3333-4444-555555555555', name: 'Codebase Researcher', status: 'completed' },
    { id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', name: 'UI Verifier', status: 'running' },
  ]);

  const turns = acpEventsToTurns(events, { running: false }).map(a => a.turn);
  const fromTurns = extractAcpSubagents(turns);
  assert.deepEqual(fromTurns, fromEvents);
});

const inlineStartMs = Date.parse('2026-12-28T00:00:00Z');
const inlineInput = { DurationSeconds: 600, Prompt: 'Synthetic timer', TimerCondition: 'never' };
const inlineOptions = { isLast: true, running: false, cwd: '/fixture', harnessId: 'antigravity' };

function inlineTimerEvents(overrides: Record<string, unknown> = {}): AcpTranscriptEvent[] {
  return [
    { kind: 'user_message', id: 'inline-turn', text: 'A', timestampMs: inlineStartMs - 1_000 },
    {
      kind: 'tool_call', toolCallId: 'inline-timer', toolName: 'schedule', title: 'Run schedule',
      toolKind: 'other', status: 'in_progress', rawInput: { ...inlineInput, ...overrides }, timestampMs: inlineStartMs,
    },
    { kind: 'tool_call_update', toolCallId: 'inline-timer', status: 'completed', timestampMs: inlineStartMs + 2_000 },
    { kind: 'agent_message_chunk', text: 'B', timestampMs: inlineStartMs + 3_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: inlineStartMs + 4_000 },
  ];
}

function inlineTimerFields(adapted: AcpAdaptedTurn) {
  return adapted.turn.items.filter(item => item.type === 'sleep').map(item => ({
    id: item.id,
    type: item.type,
    mode: item.mode,
    scheduleState: item.scheduleState,
    status: item.status,
    durationMs: item.durationMs,
    startedAtMs: item.startedAtMs,
    fireAtMs: item.fireAtMs,
    cronExpression: item.cronExpression,
    prompt: item.prompt,
    timerCondition: item.timerCondition,
  }));
}

test('inline schedule summary preserves the full adapter identity, deadline, and message position', () => {
  const [slice] = splitAcpEventTurns(inlineTimerEvents());
  assert.ok(slice);
  const full = adaptAcpTurnFull(slice, inlineOptions);
  const summary = adaptAcpTurnSummary(slice, inlineOptions);
  const expected = [{
    id: 'acp-tool-inline-timer', type: 'sleep', mode: 'scheduled', scheduleState: 'scheduled',
    status: 'completed', durationMs: 600_000, startedAtMs: inlineStartMs, fireAtMs: inlineStartMs + 600_000,
    cronExpression: undefined, prompt: inlineInput.Prompt, timerCondition: 'never',
  }];
  assert.deepEqual(inlineTimerFields(full), expected);
  assert.deepEqual(inlineTimerFields(summary), expected);
  assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
  assert.deepEqual(summary.schedules, full.schedules);
  assert.deepEqual(summary.turn.items.map(item => item.id), full.turn.items.map(item => item.id));
  assert.deepEqual(summary.turn.items.map(item => item.type), ['userMessage', 'sleep', 'agentMessage']);
});

test('inline schedule repeated updates replace one summary item without restarting its deadline or retaining raw output', () => {
  const events = inlineTimerEvents();
  const largeOutput = 'synthetic-output-'.repeat(10_000);
  events.splice(3, 0,
    { kind: 'tool_call_update', toolCallId: 'inline-timer', status: 'completed', rawOutput: largeOutput, timestampMs: inlineStartMs + 2_500 },
    { kind: 'tool_call_update', toolCallId: 'inline-timer', status: 'completed', timestampMs: inlineStartMs + 2_800 });
  const [slice] = splitAcpEventTurns(events);
  assert.ok(slice);
  const summary = adaptAcpTurnSummary(slice, inlineOptions);
  const full = adaptAcpTurnFull(slice, inlineOptions);
  assert.equal(inlineTimerFields(full).length, 1);
  assert.equal(inlineTimerFields(full)[0]!.fireAtMs, inlineStartMs + 600_000);
  const sleeps = summary.turn.items.filter(item => item.id === 'acp-tool-inline-timer');
  assert.equal(sleeps.length, 1);
  assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
  assert.equal(sleeps[0]!.fireAtMs, inlineStartMs + 600_000);
  assert.equal(summary.schedules?.length, 1);
  assert.equal(summary.schedules[0]!.fireAtMs, inlineStartMs + 600_000);
  assert.equal(JSON.stringify(summary).includes(largeOutput), false);
});

test('inline schedule summary and full agree on later-tool firing while retaining both distinct IDs', () => {
  const events = inlineTimerEvents();
  events.splice(3, 0, {
    kind: 'tool_call', toolCallId: 'second-timer', toolName: 'schedule', title: 'Run schedule',
    toolKind: 'other', status: 'completed', rawInput: inlineInput, timestampMs: inlineStartMs + 2_500,
  });
  const [slice] = splitAcpEventTurns(events);
  assert.ok(slice);
  const full = adaptAcpTurnFull(slice, inlineOptions);
  const summary = adaptAcpTurnSummary(slice, inlineOptions);
  assert.deepEqual(inlineTimerFields(full).map(item => [item.id, item.scheduleState]),
    [['acp-tool-inline-timer', 'fired'], ['acp-tool-second-timer', 'scheduled']]);
  assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
  assert.deepEqual(summary.schedules, full.schedules);
});

test('inline schedule identical cron content stays distinct within and across turns', () => {
  const events: AcpTranscriptEvent[] = [];
  for (const turn of ['first', 'second']) {
    events.push(
      { kind: 'user_message', id: `${turn}-turn`, text: 'A', timestampMs: inlineStartMs },
      ...['a', 'b'].map((suffix): AcpTranscriptEvent => ({
        kind: 'tool_call', toolCallId: `${turn}-${suffix}`, toolName: 'schedule', title: 'Run schedule',
        toolKind: 'other', status: 'completed',
        rawInput: { CronExpression: '*/5 * * * *', Prompt: 'Identical synthetic cron' },
        timestampMs: inlineStartMs,
      })),
      { kind: 'agent_message_chunk', text: 'B', timestampMs: inlineStartMs + 1_000 },
      { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: inlineStartMs + 2_000 },
    );
  }
  const slices = splitAcpEventTurns(events);
  assert.equal(slices.length, 2);
  const seen: string[] = [];
  for (const [index, slice] of slices.entries()) {
    const options = { ...inlineOptions, isLast: index === slices.length - 1 };
    const full = adaptAcpTurnFull(slice, options);
    const summary = adaptAcpTurnSummary(slice, options);
    const sleeps = inlineTimerFields(summary);
    assert.equal(inlineTimerFields(full).length, 2);
    assert.deepEqual(inlineTimerFields(full).map(item => item.scheduleState), ['scheduled', 'scheduled']);
    assert.equal(sleeps.length, 2);
    assert.deepEqual(sleeps, inlineTimerFields(full));
    assert.deepEqual(summary.schedules, full.schedules);
    assert.deepEqual(sleeps.map(item => item.scheduleState), ['scheduled', 'scheduled']);
    seen.push(...sleeps.map(item => item.id));
  }
  assert.deepEqual(seen, ['acp-tool-first-a', 'acp-tool-first-b', 'acp-tool-second-a', 'acp-tool-second-b']);
});

for (const cron of [false, true]) {
  test(`inline schedule ${cron ? 'cron' : 'timer'} failure remains cancelled through summary restore`, () => {
    const events = inlineTimerEvents(cron ? { CronExpression: '*/5 * * * *' } : {});
    events[2] = { kind: 'tool_call_update', toolCallId: 'inline-timer', status: 'failed', timestampMs: inlineStartMs + 2_000 };
    const [slice] = splitAcpEventTurns(events);
    assert.ok(slice);
    const summary = adaptAcpTurnSummary(slice, inlineOptions);
    const full = adaptAcpTurnFull(slice, inlineOptions);
    assert.equal(inlineTimerFields(full)[0]?.scheduleState, 'cancelled');
    assert.equal(inlineTimerFields(full)[0]?.status, 'failed');
    assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
    assert.equal(inlineTimerFields(summary)[0]?.scheduleState, 'cancelled');
    assert.equal(inlineTimerFields(summary)[0]?.status, 'failed');
    assert.deepEqual(summary.schedules, full.schedules);
  });
}

test('inline schedule replay without timestamps never invents a fresh deadline', () => {
  const events = inlineTimerEvents().map(event => ({ ...event, timestampMs: undefined, replayed: true }));
  const [slice] = splitAcpEventTurns(events);
  assert.ok(slice);
  const full = adaptAcpTurnFull(slice, inlineOptions);
  const summary = adaptAcpTurnSummary(slice, inlineOptions);
  assert.equal(inlineTimerFields(full)[0]?.fireAtMs, undefined);
  assert.equal(inlineTimerFields(full)[0]?.startedAtMs, undefined);
  assert.equal(inlineTimerFields(full)[0]?.scheduleState, 'fired');
  assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
  assert.equal(inlineTimerFields(summary)[0]?.fireAtMs, undefined);
  assert.equal(inlineTimerFields(summary)[0]?.startedAtMs, undefined);
  assert.equal(inlineTimerFields(summary)[0]?.scheduleState, 'fired');
});

test('inline schedule with no reliable deadline remains a static summary record', () => {
  const [slice] = splitAcpEventTurns(inlineTimerEvents({ DurationSeconds: 0 }));
  assert.ok(slice);
  const summary = adaptAcpTurnSummary(slice, inlineOptions);
  const full = adaptAcpTurnFull(slice, inlineOptions);
  assert.equal(inlineTimerFields(full)[0]?.fireAtMs, undefined);
  assert.equal(inlineTimerFields(full)[0]?.scheduleState, 'scheduled');
  assert.deepEqual(inlineTimerFields(summary), inlineTimerFields(full));
  assert.equal(inlineTimerFields(summary)[0]?.fireAtMs, undefined);
  assert.equal(inlineTimerFields(summary)[0]?.scheduleState, 'scheduled');
});

test('antigravity /compact prompt synthesizes contextCompaction lifecycle across live, completed, interrupted, failed, and summary views', () => {
  const liveEvents: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u-compact', text: '/compact', timestampMs: 1_000 },
  ];
  const [live] = acpEventsToTurns(liveEvents, { running: true, harnessId: 'antigravity' });
  assert.ok(live);
  assert.equal(live.turn.status, 'inProgress');
  assert.equal(live.turn.firstTurnWorkItemStartedAtMs, 1_000);
  assert.deepEqual(live.turn.items.map(item => item.type), ['userMessage', 'contextCompaction']);
  const liveCompaction = live.turn.items[1] as Record<string, unknown>;
  assert.equal(liveCompaction.id, 'u-compact:compaction');
  assert.equal(liveCompaction.completed, false);
  assert.equal(liveCompaction.source, 'manual');
  assert.equal(liveCompaction.startedAtMs, 1_000);
  const liveProjection = turnTranscriptBlocks(live.turn.items, true, false, { turnStatus: live.turn.status });
  assert.equal(liveProjection.transcript.response.kind, 'label');
  if (liveProjection.transcript.response.kind === 'label') {
    const status = liveProjection.transcript.response.status as Record<string, unknown>;
    assert.equal(status.action, 'compaction');
    assert.equal(status.label, 'Compacting conversation');
  }

  const completedEvents: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u-compact-args', text: '/compact keep file paths', timestampMs: 2_000 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 10_000 },
  ];
  const [completedSlice] = splitAcpEventTurns(completedEvents);
  assert.ok(completedSlice);
  const completedFull = adaptAcpTurnFull(completedSlice, { isLast: true, running: false, harnessId: 'agy' });
  const completedSummary = adaptAcpTurnSummary(completedSlice, { isLast: false, running: false, harnessId: 'agy' });
  assert.equal(completedFull.turn.status, 'completed');
  assert.equal(completedSummary.turn.itemsView, 'full');
  assert.deepEqual(completedSummary.turn.items, completedFull.turn.items);
  const doneCompaction = completedFull.turn.items[1] as Record<string, unknown>;
  assert.equal(doneCompaction.completed, true);
  assert.equal(doneCompaction.source, 'manual');
  assert.equal(doneCompaction.initiallyExpanded, true);
  const doneProjection = turnTranscriptBlocks(completedFull.turn.items, false, false, { turnStatus: 'completed' });
  const recapHeader = doneProjection.blocks.find(block => block.kind === 'activity' && block.headerOnly === true);
  assert.equal(recapHeader?.kind === 'activity' ? recapHeader.sectionCollapsed : undefined, false);

  const cancelledSlice = splitAcpEventTurns([
    { kind: 'user_message', id: 'u-cancel', text: '/compact', timestampMs: 3_000 },
    { kind: 'turn_complete', stopReason: 'cancelled', timestampMs: 4_000 },
  ])[0]!;
  const cancelledFull = adaptAcpTurnFull(cancelledSlice, { isLast: true, running: false, harnessId: 'antigravity' });
  const cancelledSummary = adaptAcpTurnSummary(cancelledSlice, { isLast: false, running: false, harnessId: 'antigravity' });
  assert.equal(cancelledFull.turn.status, 'interrupted');
  assert.equal((cancelledFull.turn.items[1] as Record<string, unknown>).completed, false);
  assert.equal((cancelledSummary.turn.items[1] as Record<string, unknown>).completed, false);

  const failedSlice = splitAcpEventTurns([
    { kind: 'user_message', id: 'u-fail', text: '/compact', timestampMs: 5_000 },
    { kind: 'error', id: 'err-1', message: 'Compaction failed', timestampMs: 6_000 },
  ])[0]!;
  const failedFull = adaptAcpTurnFull(failedSlice, { isLast: true, running: false, harnessId: 'antigravity' });
  const failedSummary = adaptAcpTurnSummary(failedSlice, { isLast: false, running: false, harnessId: 'antigravity' });
  assert.equal(failedFull.turn.status, 'failed');
  assert.equal((failedFull.turn.items[1] as Record<string, unknown>).completed, false);
  assert.equal((failedSummary.turn.items[1] as Record<string, unknown>).completed, false);

  const replayedSlice = splitAcpEventTurns([
    { kind: 'user_message', id: 'u-replay', text: '/compact', replayed: true },
  ])[0]!;
  const replayedSummary = adaptAcpTurnSummary(replayedSlice, { isLast: false, running: false, harnessId: 'antigravity' });
  const replayedCompaction = replayedSummary.turn.items[1] as Record<string, unknown>;
  assert.equal(replayedCompaction.type, 'contextCompaction');
  assert.equal(replayedCompaction.completed, true);
  assert.equal(replayedCompaction.startedAtMs, undefined);
});

test('non-compact prompts and standard ACP harnesses do not synthesize contextCompaction', () => {
  for (const text of ['/compaction', 'please run /compact later', 'compact']) {
    const [adapted] = acpEventsToTurns([{ kind: 'user_message', id: 'u1', text }], { running: true, harnessId: 'antigravity' });
    assert.deepEqual(adapted?.turn.items.map(item => item.type), ['userMessage'], text);
  }
  const [standard] = acpEventsToTurns(
    [{ kind: 'user_message', id: 'u-std', text: '/compact' }],
    { running: true, harnessId: 'claude-code' },
  );
  assert.deepEqual(standard?.turn.items.map(item => item.type), ['userMessage']);
});
