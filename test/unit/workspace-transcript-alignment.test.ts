import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  activityForItem, activityIconsForToolIcons, buildTurnTranscriptRows, projectHostItems, projectOrbitMcpCall, stoppedPlanFooterRow,
  transcriptActivityLabel, transcriptResponse, turnPlanFromTodoItem, turnTranscript, turnTranscriptBlocks,
} from '@agent-yard/agent-core';

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
const prompt = (id = 'p') => item(id, 'userMessage', { content: [{ type: 'text', text: id }] });
const delivery = (value: AppServerItem | undefined) => value?.externalDelivery as Record<string, unknown> | undefined;
const todo = (id: string, steps: Array<[string, string]>) => item(id, 'todo-list', {
  plan: steps.map(([step, status]) => ({ step, status })),
});

test('todo-list state accepts in_progress and round-trips to the internal plan status', () => {
  const todoItem = todo('t', [['Read', 'completed'], ['Build', 'in_progress']]);
  assert.deepEqual(turnPlanFromTodoItem(todoItem), {
    explanation: null,
    steps: [{ step: 'Read', status: 'completed' }, { step: 'Build', status: 'inProgress' }],
  });
});

test('only an interrupted turn with an in_progress step appends the latest todo-list to footer', () => {
  const interrupted = [prompt(), todo('old', [['Old', 'in_progress']]), todo('latest', [['Done', 'completed'], ['Blocked', 'in_progress']])];
  const transcript = turnTranscript(interrupted, { turnStatus: 'interrupted' });
  assert.deepEqual(transcript.footer.map(entry => entry.itemKey), ['stopped-plan:latest']);
  assert.equal(transcript.footer[0]!.row.item.id, 'latest');
  assert.deepEqual(turnTranscriptBlocks(interrupted, false, false, { turnStatus: 'interrupted' }).blocks.map(block => block.kind),
    ['prompt', 'todo-list']);

  for (const status of ['completed', 'inProgress']) {
    const inactive = turnTranscript(interrupted, { turnStatus: status });
    assert.deepEqual(inactive.footer, [], status);
  }
  const settledPlan = [prompt(), todo('t', [['Done', 'completed'], ['Next', 'pending']])];
  assert.equal(stoppedPlanFooterRow(settledPlan), undefined);
  assert.deepEqual(turnTranscriptBlocks(settledPlan, false, false, { turnStatus: 'interrupted' }).blocks.map(block => block.kind), ['prompt']);
});

test('Orbit send_message projects receipts into an external assistant message', () => {
  const raw = item('m1', 'mcpToolCall', {
    server: 'codex_apps', tool: 'orbit_user_channel.send_message', status: 'completed',
    appContext: { connectorId: 'connector_openai_orbit_user_channel', actionName: 'send_message' },
    arguments: { channel: 'phone_number', text: 'Hello' },
    result: { content: [], structuredContent: { channel: 'phone_number', status: 'accepted', message_id: 'sms-1', text: 'Hello' } },
  });
  const projected = projectOrbitMcpCall(raw) as AppServerItem | null;
  assert.ok(projected);
  assert.equal(projected.type, 'assistant-message');
  assert.equal(projected.content, 'Hello');
  assert.equal(projected.completed, true);
  assert.equal(projected.aeonSentMessage, true);
  assert.deepEqual(projected.externalDelivery, { provider: 'phone', state: 'accepted', attachmentCount: 0 });
  assert.deepEqual(projectHostItems([raw]).map(entry => entry.type), ['mcpToolCall', 'assistant-message']);
});

test('Orbit imessage transport, partial batches and Slack receipts keep the original delivery shape', () => {
  const imessage = item('im', 'mcpToolCall', {
    server: 'codex_apps', status: 'completed',
    appContext: { connectorId: 'connector_openai_orbit_user_channel', actionName: 'send_message' },
    arguments: { channel: 'imessage', text: 'Fallback' },
    result: { content: [], structuredContent: {
      channel: 'imessage', status: 'accepted', message_id: 'm', text: 'Hi',
      library_file_ids: ['f1', 'f2'],
    } },
  });
  const imessageResult = projectOrbitMcpCall(imessage) as AppServerItem;
  assert.equal(delivery(imessageResult)?.provider, 'imessage');
  assert.equal((imessageResult.externalDelivery as Record<string, unknown>).attachmentCount, 2);
  assert.deepEqual(imessageResult.aeonImessageAction, { actionName: 'send_message', text: 'Hi' });

  const partial = item('partial', 'mcpToolCall', {
    server: 'codex_apps', status: 'failed',
    appContext: { connectorId: 'connector_openai_orbit_user_channel', actionName: 'send_message' },
    arguments: { channel: 'phone_number', text: 'Fallback' },
    result: { content: [], structuredContent: {
      accepted_messages: [{ channel: 'phone_number', transport: 'imessage', message_id: 'a', text: 'A', batch_index: 1 }],
      accepted_messages_without_channel: [{ channel: 'phone_number', transport: 'imessage', message_id: 'b', text: 'B', batch_index: 0 }],
    } },
  });
  const partialResult = projectOrbitMcpCall(partial) as AppServerItem;
  assert.equal(partialResult.content, 'B\nA');

  const slack = item('slack', 'mcpToolCall', {
    server: 'codex_apps', status: 'completed',
    appContext: { connectorId: 'connector_openai_orbit_user_channel', actionName: 'send_message' },
    arguments: { channel: 'slack', text: 'One' },
    result: { content: [], structuredContent: { channel: 'slack', status: 'accepted', messages: [
      { channel: 'slack', workspace_id: 'T1', message_id: 'slack:C123:1700.1:1700.2', text: 'One' },
      { channel: 'slack', workspace_id: 'T1', message_id: 'slack:C123:1700.1:1700.3', text: 'Two' },
    ] } },
  });
  const slackResult = projectOrbitMcpCall(slack) as AppServerItem;
  assert.equal(slackResult.content, 'One\nTwo');
  assert.deepEqual(slackResult.externalDelivery, {
    provider: 'slack', state: 'accepted', attachmentCount: 0,
    channel: { id: 'C123', teamId: 'T1', thread: { rootId: '1700.1' } },
  });
});

test('Slackbot and Teamsbot messages replace the host MCP item; legacy and async messages stay ordered after it', () => {
  const slackbot = item('s1', 'mcpToolCall', {
    server: 'codex_apps', tool: 'slackbot.send_message', status: 'completed',
    result: { content: [], structuredContent: { external_channel_message: {
      channel: 'slack', direction: 'outgoing', binding_id: 'b1', workspace_id: 'T1',
      source_thread_id: '1700.1', message: 'Sent from host', destination: 'C123', delivery_status: 'sent',
    } } },
  });
  assert.deepEqual(projectHostItems([slackbot]).map(entry => entry.type), ['assistant-message']);
  assert.deepEqual((projectHostItems([slackbot])[0] as AppServerItem).externalDelivery, {
    provider: 'slack', state: 'sent',
    channel: { id: 'C123', teamId: 'T1', thread: { rootId: '1700.1' } },
  });

  const aeon = item('aeon', 'mcpToolCall', {
    server: 'codex_apps', status: 'completed',
    appContext: { connectorId: 'connector_openai_aeon_chatgpt_messaging', actionName: 'send_message' },
    arguments: { text: 'Hi', files: [{ file_id: 'f1' }] },
    result: { content: [], structuredContent: { roomId: 'r1', messageId: 'm1', createdAt: '2026-01-02T03:04:05Z' } },
  });
  const legacy = projectHostItems([aeon]);
  assert.deepEqual(legacy.map(entry => entry.type), ['mcpToolCall', 'assistant-message']);
  assert.equal(delivery(legacy[1])?.provider, 'tibro');
  assert.equal(delivery(legacy[1])?.state, 'sent');
  assert.equal((legacy[1]!.externalDelivery as Record<string, unknown>).attachmentCount, 1);
  assert.equal(legacy[1]!.sentAtMs, Date.parse('2026-01-02T03:04:05Z'));

  const asyncMessage = item('async', 'mcpToolCall', {
    server: 'codex_apps', tool: 'async_message.send_async_message', status: 'completed',
    arguments: { message: 'Later' }, result: { content: [], structuredContent: null },
  });
  const asyncProjection = projectHostItems([asyncMessage]);
  assert.deepEqual(asyncProjection.map(entry => entry.type), ['mcpToolCall', 'assistant-message']);
  assert.equal(asyncProjection[1]!.content, 'Later');
  assert.equal(asyncProjection[1]!.externalDelivery, undefined);
});

test('projected external messages participate in the transcript response and keep item order', () => {
  const slackbot = item('s1', 'mcpToolCall', {
    server: 'codex_apps', tool: 'slackbot.send_message', status: 'completed',
    result: { content: [], structuredContent: { external_channel_message: {
      channel: 'slack', direction: 'outgoing', binding_id: 'b1', message: 'Host reply', destination: 'C123', delivery_status: 'sent',
    } } },
  });
  const blocks = turnTranscriptBlocks([prompt(), slackbot], false, false, { turnStatus: 'completed' }).blocks;
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'answer']);
  const answer = blocks[1]!;
  assert.equal(answer.kind, 'answer');
  assert.equal(answer.item.content, 'Host reply');
  assert.equal((answer.item.externalDelivery as Record<string, unknown>).provider, 'slack');
});

test('raw tool rows derive concrete activity labels and immediate priorities', () => {
  const rows = buildTurnTranscriptRows([
    item('cmd', 'commandExecution', { status: 'inProgress', command: 'rg foo', commandActions: [{ type: 'read', name: 'src/a.ts' }] }),
    item('file', 'fileChange', { status: 'completed', changes: [] }),
    item('web', 'webSearch', { status: 'inProgress', action: { type: 'search' }, query: 'codex app' }),
    item('mcp', 'mcpToolCall', { server: 'fixture', tool: 'fixture.lookup', status: 'inProgress' }),
    item('dyn', 'dynamicToolCall', { tool: 'send_async_message', status: 'inProgress' }),
    item('compact', 'contextCompaction', { status: 'inProgress' }),
    item('py', 'chatgpt-python-execution', { status: 'completed', code: 'print(1)', output: '1' }),
    item('py-run', 'chatgpt-python-execution', { status: 'running', code: '', output: '' }),
  ], { streaming: true, turnStatus: 'inProgress' });
  assert.equal(rows[0]!.activity?.label, 'Reading src/a.ts');
  assert.equal(rows[0]!.activity?.labelPriority, 'immediate');
  assert.equal(rows[0]!.runningWork, true);
  assert.equal(rows[1]!.activity?.label, 'Changed files');
  assert.equal(rows[2]!.activity?.label, 'Searching the web for codex app');
  assert.equal(rows[2]!.activity?.labelPriority, 'immediate');
  assert.equal(rows[3]!.activity?.label, 'Using Lookup');
  assert.equal(rows[4]!.activity?.label, 'Using Send async message');
  assert.equal(rows[5]!.activity?.label, 'Compacting conversation');
  assert.equal(rows[6]!.activity?.kind, 'thinking');
  assert.equal(rows[7]!.activity?.label, 'Analyzing');
  assert.equal(rows[7]!.activity?.action, 'python');
  assert.equal(transcriptActivityLabel(rows[0]!.activity), 'Reading src/a.ts');
  assert.equal(transcriptActivityLabel({ kind: 'live', label: 'Grouped tools' }), 'Grouped tools');
  assert.equal(transcriptActivityLabel({ kind: 'tool-status', labelKey: 'python:running' }), 'Analyzing');
});

test('raw tool rows carry the webview icon pair and animation alternate', () => {
  const iconsFor = (value: AppServerItem) =>
    buildTurnTranscriptRows([value], { streaming: true, turnStatus: 'inProgress' })[0]!.activity?.icons;
  assert.deepEqual(iconsFor(item('read', 'commandExecution', { status: 'inProgress', command: 'cat a', commandActions: [{ type: 'read', name: 'a' }] })),
    { original: 'readFile', alternate: 'reading' });
  assert.deepEqual(iconsFor(item('skill', 'commandExecution', { status: 'inProgress', cwd: '/repo', command: 'cat .codex/skills/review/SKILL.md',
    commandActions: [{ type: 'read', name: 'SKILL.md', path: '.codex/skills/review/SKILL.md' }] })),
    { original: 'readSkill', alternate: 'reading' });
  assert.deepEqual(iconsFor(item('skill-plugin', 'commandExecution', { status: 'inProgress', cwd: '/repo',
    command: 'cat .agents/skills/review/SKILL.md',
    commandActions: [{ type: 'read', name: 'SKILL.md', path: '.agents/skills/review/SKILL.md' }] })),
    { original: 'readSkill', alternate: 'reading' });
  assert.deepEqual(iconsFor(item('internal', 'commandExecution', { status: 'inProgress', cwd: '/repo',
    command: 'cat /home/u/.codex/skills/.system/internal-knowledge/SKILL.md',
    commandActions: [{ type: 'read', name: 'SKILL.md', path: '/home/u/.codex/skills/.system/internal-knowledge/SKILL.md' }] })),
    { original: 'readInternalKnowledge', alternate: 'internal-knowledge' });
  assert.deepEqual(iconsFor(item('plain-skill', 'commandExecution', { status: 'inProgress', cwd: '/repo', command: 'cat SKILL.md',
    commandActions: [{ type: 'read', name: 'SKILL.md', path: '/repo/SKILL.md' }] })),
    { original: 'readFile', alternate: 'reading' });
  assert.deepEqual(iconsFor(item('list', 'commandExecution', { status: 'inProgress', command: 'ls', commandActions: [{ type: 'listFiles' }] })),
    { original: 'listFiles', alternate: 'code-searching' });
  assert.deepEqual(iconsFor(item('search', 'commandExecution', { status: 'inProgress', command: 'rg', commandActions: [{ type: 'search', query: 'x' }] })),
    { original: 'searchFiles', alternate: 'search' });
  assert.deepEqual(iconsFor(item('run', 'commandExecution', { status: 'inProgress', command: 'pytest' })),
    { original: 'runCommand', alternate: 'code-thinking' });
  assert.deepEqual(iconsFor(item('curl', 'commandExecution', { status: 'inProgress', command: 'curl https://example.com/docs' })),
    { original: 'searchWeb', alternate: 'web-search' });
  assert.deepEqual(iconsFor(item('curl-local', 'commandExecution', { status: 'inProgress', command: 'curl http://localhost:3000/health' })),
    { original: 'runCommand', alternate: 'code-thinking' });
  assert.deepEqual(iconsFor(item('curl-post', 'commandExecution', { status: 'inProgress', command: 'curl -X POST https://example.com/api' })),
    { original: 'runCommand', alternate: 'code-thinking' });
  assert.deepEqual(iconsFor(item('curl-body', 'commandExecution', { status: 'inProgress', command: 'curl --json {} https://example.com/api' })),
    { original: 'runCommand', alternate: 'code-thinking' });
  assert.deepEqual(iconsFor(item('stop', 'commandExecution', { status: 'interrupted', command: 'sleep 10' })),
    { original: 'stopCommand', alternate: null });
  assert.deepEqual(iconsFor(item('edit', 'fileChange', { status: 'inProgress', changes: [] })),
    { original: 'editFiles', alternate: null });
  assert.deepEqual(iconsFor(item('visualize', 'fileChange', { status: 'inProgress', changes: [], visualizationActivities: [{ path: 'a.png' }] })),
    { original: 'visualize', alternate: null });
  assert.deepEqual(iconsFor(item('web', 'webSearch', { status: 'inProgress', action: { type: 'search' } })),
    { original: 'webSearchActivity', alternate: 'search' });
  assert.deepEqual(iconsFor(item('browser', 'mcpToolCall', { status: 'inProgress', server: 'browser', tool: 'navigate' })),
    { original: 'useBrowser', alternate: 'computer' });
  assert.deepEqual(iconsFor(item('browser-source', 'mcpToolCall', { status: 'inProgress', server: 'fixture', tool: 'navigate', source: { kind: 'browserUse' } })),
    { original: 'useBrowser', alternate: 'computer' });
  assert.deepEqual(iconsFor(item('computer', 'mcpToolCall', { status: 'inProgress', server: 'computer-use', tool: 'click' })),
    { original: 'useComputer', alternate: 'computer' });
  assert.deepEqual(iconsFor(item('compact', 'contextCompaction', { status: 'inProgress' })),
    { original: 'contextCompaction', alternate: null });
  assert.equal(iconsFor(item('mcp', 'mcpToolCall', { status: 'inProgress', server: 'fixture', tool: 'lookup' })), undefined);
  assert.equal(iconsFor(item('dynamic', 'dynamicToolCall', { status: 'inProgress', tool: 'send_async_message' })), undefined);
});

test('reasoning tool_icons resolve to the webview activity pairs, including memory', () => {
  assert.deepEqual(activityIconsForToolIcons(['book-open']), [{ original: 'memory', alternate: 'memory' }]);
  assert.deepEqual(activityIconsForToolIcons([' /images/ecosystem/apps/personal_context/icon.png ']),
    [{ original: 'memory', alternate: 'memory' }]);
  assert.deepEqual(activityIconsForToolIcons(['globe', 'code']), [
    { original: 'searchWeb', alternate: 'web-search' },
    { original: 'runCommand', alternate: 'code-thinking' },
  ]);
  assert.deepEqual(activityIconsForToolIcons(['unknown', 'computer', 'stop', 'edit-files']), [
    { original: 'useComputer', alternate: 'computer' },
    { original: 'stopCommand', alternate: null },
  ]);
  assert.deepEqual(activityIconsForToolIcons('not-an-array'), []);
});

test('immediate activities resist steering direction while other live activities accept it', () => {
  const immediate = buildTurnTranscriptRows([
    item('cmd', 'commandExecution', { status: 'inProgress', command: 'sleep 1' }),
  ], { streaming: true, turnStatus: 'inProgress' })[0]!;
  assert.equal(transcriptResponse([immediate], 'working', { direction: 'Updating plan' }).response.kind, 'label');
  const immediateResponse = transcriptResponse([immediate], 'working', { direction: 'Updating plan' }).response;
  assert.equal(immediateResponse.kind === 'label' && (immediateResponse.status as Record<string, unknown>).label, 'Running command');

  const nonImmediate = {
    ...immediate,
    activity: { kind: 'tool-status', label: 'Using a tool', labelPriority: 'activity', active: true },
    acceptsDirection: true,
  };
  const directed = transcriptResponse([nonImmediate], 'working', { direction: 'Updating plan' }).response;
  assert.equal(directed.kind === 'label' && (directed.status as Record<string, unknown>).label, 'Updating plan');
});

const scheduleStartMs = Date.parse('2026-12-28T00:00:00Z');
const scheduleDeadlineMs = scheduleStartMs + 600_000;
const scheduledSleep = (id = 'acp-tool-inline', fields: Record<string, unknown> = {}) => item(id, 'sleep', {
  mode: 'scheduled',
  scheduleState: 'scheduled',
  status: 'completed',
  durationMs: 600_000,
  startedAtMs: scheduleStartMs,
  fireAtMs: scheduleDeadlineMs,
  prompt: 'Synthetic timer',
  ...fields,
});
const scheduleMessages = (sleep: AppServerItem) => [
  prompt('A'),
  sleep,
  item('B', 'agentMessage', { text: 'B', phase: 'final_answer', status: 'completed' }),
];

test('inline schedule stays between messages outside Work in active and completed turns', t => {
  t.mock.timers.enable({ apis: ['Date'], now: scheduleStartMs + 406_000 });
  const items = scheduleMessages(scheduledSleep());
  const original = structuredClone(items);

  for (const active of [false, true]) {
    for (const collapsed of [false, true]) {
      const options = { streaming: active, turnStatus: active ? 'inProgress' : 'completed', collapsed };
      const rows = buildTurnTranscriptRows(items, options);
      assert.deepEqual(rows.map(row => row.item.id), ['A', 'acp-tool-inline', 'B']);
      assert.equal(rows[1]!.role, 'keep', `active=${active}, collapsed=${collapsed}`);
      const { blocks } = turnTranscriptBlocks(items, active, false, options);
      assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'activity', 'answer']);
      const card = blocks[1]!;
      assert.equal(card.kind, 'activity');
      if (card.kind !== 'activity') assert.fail('expected an inline activity');
      assert.deepEqual(card.itemIds, ['acp-tool-inline']);
      assert.equal(card.sectionKey, undefined);
      assert.notEqual(card.headerOnly, true);
    }
  }
  assert.deepEqual(items, original, 'projection must not reorder or mutate raw items');
});

test('inline schedule releases keep at the exact deadline without events or a fabricated fired state', t => {
  t.mock.timers.enable({ apis: ['Date'], now: scheduleDeadlineMs - 1 });
  const sleep = scheduledSleep();
  const items = scheduleMessages(sleep);
  assert.equal(buildTurnTranscriptRows(items)[1]!.role, 'keep');

  for (const now of [scheduleDeadlineMs, scheduleDeadlineMs + 1, scheduleDeadlineMs + 86_400_000]) {
    t.mock.timers.setTime(now);
    assert.equal(buildTurnTranscriptRows(items)[1]!.role, 'work', `deadline offset ${now - scheduleDeadlineMs}`);
    const { blocks } = turnTranscriptBlocks(items, false);
    const historical = blocks.filter(block => block.kind === 'activity' && block.itemIds?.includes(sleep.id));
    assert.equal(historical.length, 1, 'expired timer must remain available in ordinary Work');
    assert.equal(historical[0]!.sectionKey != null, true);
    assert.equal(sleep.scheduleState, 'scheduled', 'UI expiry does not acknowledge a backend firing');
    assert.equal(sleep.fireAtMs, scheduleDeadlineMs);
  }
});

const scheduleEligibilityCases: Array<{ name: string; fields: Record<string, unknown>; role: 'keep' | 'work' }> = [
  { name: 'completed tool with an outstanding timer', fields: {}, role: 'keep' },
  { name: 'in-progress tool with an outstanding timer', fields: { status: 'inProgress' }, role: 'keep' },
  { name: 'cron without a one-shot deadline', fields: { fireAtMs: undefined, cronExpression: '*/5 * * * *' }, role: 'keep' },
  { name: 'cron ignores a stale one-shot deadline', fields: { fireAtMs: scheduleStartMs, cronExpression: '*/5 * * * *' }, role: 'keep' },
  { name: 'fired timer', fields: { scheduleState: 'fired' }, role: 'work' },
  { name: 'cancelled timer', fields: { scheduleState: 'cancelled' }, role: 'work' },
  { name: 'failed tool despite a scheduled state', fields: { status: 'failed' }, role: 'work' },
  { name: 'failed cron despite a scheduled state', fields: { status: 'failed', cronExpression: '*/5 * * * *' }, role: 'work' },
  { name: 'fired cron', fields: { scheduleState: 'fired', cronExpression: '*/5 * * * *' }, role: 'work' },
  { name: 'cancelled cron', fields: { scheduleState: 'cancelled', cronExpression: '*/5 * * * *' }, role: 'work' },
  { name: 'missing deadline', fields: { fireAtMs: undefined }, role: 'work' },
  { name: 'NaN deadline', fields: { fireAtMs: Number.NaN }, role: 'work' },
  { name: 'infinite deadline', fields: { fireAtMs: Number.POSITIVE_INFINITY }, role: 'work' },
  { name: 'whitespace cron without a deadline', fields: { fireAtMs: undefined, cronExpression: '   ' }, role: 'work' },
  { name: 'missing schedule state', fields: { scheduleState: undefined }, role: 'work' },
  { name: 'ordinary native sleep', fields: { mode: undefined, scheduleState: undefined, status: 'inProgress' }, role: 'work' },
];

for (const { name, fields, role } of scheduleEligibilityCases) {
  test(`inline schedule eligibility: ${name}`, t => {
    t.mock.timers.enable({ apis: ['Date'], now: scheduleStartMs + 406_000 });
    const sleep = scheduledSleep('acp-tool-eligibility', fields);
    const items = scheduleMessages(sleep);
    const rows = buildTurnTranscriptRows(items, { turnStatus: 'completed' });
    assert.equal(rows[1]!.role, role);
    const { blocks } = turnTranscriptBlocks(items, false, false, { turnStatus: 'completed' });
    const cards = blocks.filter(block => block.kind === 'activity' && block.itemIds?.includes(sleep.id));
    assert.equal(cards.length, 1);
    assert.equal(cards[0]!.sectionKey == null, role === 'keep');
  });
}

test('inline schedules with identical content and distinct IDs remain separate without empty Work groups', t => {
  t.mock.timers.enable({ apis: ['Date'], now: scheduleStartMs + 406_000 });
  const items = [
    prompt('A'),
    scheduledSleep('acp-tool-first'),
    scheduledSleep('acp-tool-second'),
    item('B', 'agentMessage', { text: 'B', phase: 'final_answer' }),
  ];
  const { blocks } = turnTranscriptBlocks(items, false);
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'activity', 'activity', 'answer']);
  assert.deepEqual(blocks.filter(block => block.kind === 'activity').map(block => block.itemIds),
    [['acp-tool-first'], ['acp-tool-second']]);
  assert.equal(blocks.some(block => block.kind === 'activity' && block.headerOnly), false);
});

test('inactive inline schedule follows the existing live activity exception after a finished final', t => {
  t.mock.timers.enable({ apis: ['Date'], now: scheduleDeadlineMs + 1 });
  const final = item('finished', 'agentMessage', { text: 'Finished', phase: 'final_answer', completed: true });
  const expired = scheduledSleep();
  const nativeSleep = item('native', 'sleep', { status: 'inProgress', durationMs: 600_000 });
  for (const sleep of [expired, nativeSleep]) {
    const rows = buildTurnTranscriptRows([
      prompt(), final, sleep, item('later-work', 'commandExecution', { status: 'completed', command: 'true' }),
    ], { streaming: true, turnStatus: 'inProgress' });
    assert.equal(rows.find(row => row.item.id === sleep.id)!.role, 'keep');
  }
  assert.equal(expired.scheduleState, 'scheduled');
});

test('inline schedule policy preserves native sleep folding and Codex Plan blocks', t => {
  t.mock.timers.enable({ apis: ['Date'], now: scheduleStartMs + 406_000 });
  const native = item('native', 'sleep', { status: 'inProgress', durationMs: 600_000, startedAtMs: scheduleStartMs });
  const plan = item('codex-plan', 'plan', { text: 'Synthetic plan' });
  const items = [prompt(), native, plan, item('answer', 'agentMessage', { text: 'Done', phase: 'final_answer' })];
  assert.equal(buildTurnTranscriptRows(items)[1]!.role, 'work');
  const { blocks } = turnTranscriptBlocks(items, false);
  assert.equal(blocks.filter(block => block.kind === 'plan' && block.item.id === plan.id).length, 1);
  assert.equal(blocks.filter(block => block.kind === 'activity' && block.itemIds?.includes(native.id)).length, 1);
});
