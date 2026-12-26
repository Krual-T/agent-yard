import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  adaptAcpTurnFull,
  adaptAcpTurnSummary,
  hasAnsweringReply,
  mergeAcpLiveEvent,
  shouldAcceptAcpViewSnapshot,
  splitAcpEventTurns,
  turnTranscriptBlocks,
  type AcpStreamCursorState,
  type AcpTranscriptEvent,
  type AcpUserMessageEvent,
  type TurnTranscriptProjection,
} from '@agent-yard/agent-core';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  createAcpService,
  type AcpService,
  type AcpStreamPayload,
} from '../../packages/host-server/src/features/acp/acp-service.ts';

// Blind tests against Plan §§3, 5.1–5.4, 6–8; no implementation-tree imports.
const user: AcpUserMessageEvent = { kind: 'user_message', id: 'turn-order', text: 'Inspect the fixture', timestampMs: 1_000 };
const message = (text: string): AcpTranscriptEvent => ({ kind: 'agent_message_chunk', text });
const tool = (id: string, status = 'completed'): AcpTranscriptEvent => ({
  kind: 'tool_call', toolCallId: id, title: 'Run fixture command', toolKind: 'execute',
  status, rawInput: { CommandLine: 'printf fixture' },
});
const complete: AcpTranscriptEvent = { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 9_000 };

function sliceOf(events: readonly AcpTranscriptEvent[]) {
  const slices = splitAcpEventTurns(events);
  assert.equal(slices.length, 1);
  return slices[0]!;
}

function adapt(events: readonly AcpTranscriptEvent[], options: { isLast?: boolean; running?: boolean } = {}) {
  return adaptAcpTurnFull(sliceOf(events), { isLast: true, running: false, harnessId: 'blind-contract', ...options }).turn;
}

function replies(items: readonly AppServerItem[]) {
  return items.filter(item => item.type === 'agentMessage' && typeof item.text === 'string' && item.text.trim());
}

function blockItemIds(projection: TurnTranscriptProjection): string[] {
  return projection.blocks.flatMap(block => {
    if (block.kind === 'activity') return block.headerOnly ? [] : block.itemIds ?? [];
    if (block.kind === 'images') return block.items.map(item => item.id);
    return 'item' in block ? [block.item.id] : [];
  });
}

function assertInline(projection: TurnTranscriptProjection) {
  assert.equal(projection.transcript.phase, 'working');
  assert.equal(projection.blocks.some(block => block.kind === 'activity' && block.headerKind === 'disclosure'), false);
}

test('ACP-ORDER: every live frame keeps commentary and tools in their original chronology', () => {
  const frames: Array<{ events: AcpTranscriptEvent[]; expected: string[] }> = [
    { events: [user, tool('first', 'in_progress')], expected: ['userMessage', 'commandExecution'] },
    { events: [user, tool('first'), message('progress')], expected: ['userMessage', 'commandExecution', 'agentMessage:progress'] },
    {
      events: [user, tool('first'), message('progress'), tool('second', 'in_progress')],
      expected: ['userMessage', 'commandExecution', 'agentMessage:progress', 'commandExecution'],
    },
    {
      events: [user, tool('first'), message('progress'), tool('second'), message('done')],
      expected: ['userMessage', 'commandExecution', 'agentMessage:progress', 'commandExecution', 'agentMessage:done'],
    },
  ];
  for (const { events, expected } of frames) {
    const turn = adapt(events, { running: true });
    assert.equal(turn.status, 'inProgress');
    assert.deepEqual(turn.items.map(item => item.type === 'agentMessage' ? `${item.type}:${item.text}` : item.type), expected);
    assert.deepEqual(replies(turn.items).map(item => item.phase), replies(turn.items).map(() => 'commentary'));
    assert.equal(hasAnsweringReply(turn.items, turn.status), false);
    const projection = turnTranscriptBlocks(turn.items, true, false, { turnStatus: turn.status });
    assertInline(projection);
    // Mutation: premature final_answer or a block reorder breaks these assertions.
    assert.deepEqual(blockItemIds(projection), turn.items.map(item => item.id));
  }
});

test('ACP-FINAL: only the terminal reply leaves the finished Work section', () => {
  const events = [user, tool('first'), message('progress'), tool('second'), message('done'), complete];
  const turn = adapt(events);
  const answers = replies(turn.items);
  assert.deepEqual(answers.map(item => [item.text, item.phase]), [['progress', 'commentary'], ['done', 'final_answer']]);
  const projection = turnTranscriptBlocks(turn.items, false, false, { turnStatus: turn.status });
  assert.equal(projection.transcript.phase, 'finished');
  assert.equal(projection.blocks.some(block => block.kind === 'activity' && block.headerOnly && block.sectionCollapsed), true);
  const last = projection.blocks.at(-1);
  assert.ok(last?.kind === 'answer');
  assert.equal(last.item.id, answers[1]!.id);
  assert.equal(last.sectionKey, undefined);
  const earlier = projection.transcript.entries.find(entry => entry.kind === 'row' && entry.row.key === answers[0]!.id);
  assert.ok(earlier?.kind === 'row');
  assert.ok(earlier.sectionKey, 'earlier commentary belongs to Work');

  const summary = adaptAcpTurnSummary(sliceOf(events), { isLast: true, running: false, harnessId: 'blind-contract' });
  const summaryAnswer = replies(summary.turn.items);
  assert.equal(summaryAnswer.length, 1);
  assert.equal(summaryAnswer[0]!.phase, 'final_answer');
  assert.equal(summaryAnswer[0]!.id, answers[1]!.id);
});

const workAfterReply: Array<{ name: string; event: AcpTranscriptEvent; type: string }> = [
  { name: 'tool_call', event: tool('after-text'), type: 'commandExecution' },
  {
    name: 'tool_call_update without an earlier call',
    event: { kind: 'tool_call_update', toolCallId: 'late-tool', title: 'Run fixture command', toolKind: 'execute', status: 'completed', rawInput: { CommandLine: 'pwd' } },
    type: 'commandExecution',
  },
  {
    name: 'file edit',
    event: {
      kind: 'tool_call', toolCallId: 'edit-tail', title: 'Edit fixture.ts', toolKind: 'edit', status: 'completed',
      content: [{ type: 'diff', path: '/repo/fixture.ts', oldText: 'old\n', newText: 'new\n' }],
    },
    type: 'fileChange',
  },
  {
    name: 'web search',
    event: {
      kind: 'tool_call', toolCallId: 'search-tail', title: '"fixture" on Web', toolKind: 'search',
      status: 'completed', rawInput: { query: 'fixture', domain: 'example.test' },
    },
    type: 'webSearch',
  },
  {
    name: 'MCP call',
    event: {
      kind: 'tool_call', toolCallId: 'mcp-tail', title: 'Run call_mcp_tool', toolKind: 'other',
      status: 'completed', rawInput: { ServerName: 'fixture', ToolName: 'inspect', Arguments: {} },
    },
    type: 'mcpToolCall',
  },
  {
    name: 'image read',
    event: {
      kind: 'tool_call', toolCallId: 'image-tail', title: 'File fixture.png', toolKind: 'read', status: 'completed',
      rawInput: { Path: '/repo/fixture.png' }, locations: [{ path: '/repo/fixture.png' }],
      rawOutput: 'Showing binary file of type image/png',
    },
    type: 'imageView',
  },
  { name: 'thought', event: { kind: 'agent_thought_chunk', text: 'more work' }, type: 'reasoning' },
  {
    name: 'permission',
    event: { kind: 'permission_request', requestId: 'permission-tail', title: 'Approve fixture', options: [{ optionId: 'allow', name: 'Allow', kind: 'allow_once' }] },
    type: 'permissionRequest',
  },
];

for (const { name, event, type } of workAfterReply) {
  test(`ACP-FINAL: a trailing ${name} prevents promoting earlier text`, () => {
    const events = [user, message('progress'), event, complete];
    const turn = adapt(events);
    const answers = replies(turn.items);
    assert.equal(answers.length, 1);
    assert.equal(answers[0]!.phase, 'commentary');
    assert.ok(turn.items.findIndex(item => item.type === type) > turn.items.indexOf(answers[0]!));
    const projection = turnTranscriptBlocks(turn.items, false, false, { turnStatus: turn.status });
    assert.equal(projection.transcript.phase, 'finished');
    assert.deepEqual(projection.transcript.rows.map(row => row.key), turn.items.map(item => item.id));
    const summary = adaptAcpTurnSummary(sliceOf(events), { isLast: true, running: false, harnessId: 'blind-contract' });
    assert.deepEqual(replies(summary.turn.items).map(item => [item.text, item.phase]), [['progress', 'commentary']]);
  });
}

test('ACP-FINAL: whitespace after work cannot turn a superseded message into the final answer', () => {
  const turn = adapt([user, message('progress'), tool('last-tool'), message(''), message('   '), complete]);
  assert.deepEqual(replies(turn.items).map(item => [item.text, item.phase]), [['progress', 'commentary']]);
});

test('ACP-CHAT: pure chat keeps its item identity and has no Work disclosure while streaming', () => {
  const events = [user, message('hello'), message(''), message(' world')];
  const live = adapt(events, { running: true });
  const finished = adapt([...events, complete]);
  const historical = adapt([...events, complete], { isLast: false, running: true });
  assert.deepEqual(replies(live.items).map(item => [item.text, item.phase]), [['hello world', 'commentary']]);
  assert.deepEqual(replies(finished.items).map(item => [item.text, item.phase]), [['hello world', 'final_answer']]);
  assert.equal(replies(live.items)[0]!.id, replies(finished.items)[0]!.id);
  assert.equal(replies(historical.items)[0]!.phase, 'final_answer', 'running alone does not make a historical turn active');
  const projection = turnTranscriptBlocks(live.items, true);
  assertInline(projection);
  assert.deepEqual(projection.blocks.map(block => block.kind), ['prompt', 'answer']);
  assert.deepEqual(blockItemIds(projection), live.items.map(item => item.id));
});

test('ACP-CHAT: an empty stream creates no answering reply or fabricated Work section', () => {
  for (const events of [[], [user], [user, message('')]] satisfies AcpTranscriptEvent[][]) {
    const slices = splitAcpEventTurns(events);
    const turn = slices[0] ? adaptAcpTurnFull(slices[0], { isLast: true, running: true }).turn : { items: [] };
    assert.equal(replies(turn.items).length, 0);
    assert.equal(hasAnsweringReply(turn.items, 'inProgress'), false);
    assertInline(turnTranscriptBlocks(turn.items, true));
  }
});

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
const runningWork: Array<[string, Record<string, unknown>]> = [
  ['commandExecution', { status: 'inProgress', command: 'pwd', commandActions: [] }],
  ['exec', { status: 'inProgress', command: 'pwd' }],
  ['fileChange', { status: 'inProgress', changes: [] }],
  ['patch', { success: null }],
  ['mcpToolCall', { status: 'inProgress', server: 'fixture', tool: 'inspect' }],
  ['webSearch', { status: 'inProgress', query: 'fixture' }],
  ['reasoning', { completed: false, summary: ['fixture'] }],
  ['dynamicToolCall', { status: 'inProgress', namespace: 'fixture', tool: 'inspect' }],
  ['collabAgentToolCall', { status: 'inProgress', tool: 'spawnAgent', senderThreadId: 'parent' }],
];

for (const [type, fields] of runningWork) {
  test(`CODEX-ORDER: unphased text followed by active ${type} remains working`, () => {
    const items = [
      item('prompt', 'userMessage', { content: [{ type: 'text', text: 'fixture' }] }),
      item('previous-tool', 'commandExecution', { status: 'completed', command: 'pwd', commandActions: [] }),
      item('progress', 'agentMessage', { text: 'progress without provider phase' }),
      item('live-work', type, fields),
    ];
    // Mutation: removing the running-work guard makes the earlier reply answer prematurely.
    assert.equal(hasAnsweringReply(items, 'inProgress'), false);
    const projection = turnTranscriptBlocks(items, true);
    // Codex App Usao.S may attach a disclosure recap to completed work preceding an unphased
    // message, but the turn must stay `working` and live work must stay inline after `progress`.
    assert.equal(projection.transcript.phase, 'working');
    assert.deepEqual(projection.transcript.rows.map(row => row.key), items.map(value => value.id));
    const liveRow = projection.transcript.rows.find(row => row.key === 'live-work');
    assert.equal(liveRow?.recap, undefined);
    const progressIndex = projection.blocks.findIndex(block => block.kind === 'answer' && block.item.id === 'progress');
    assert.ok(progressIndex >= 0);
    if (type === 'commandExecution' || type === 'exec') {
      assert.deepEqual(blockItemIds(projection), items.map(value => value.id));
      const liveBlockIndex = projection.blocks.findIndex(block => block.kind === 'activity' && block.itemIds?.includes('live-work'));
      assert.ok(progressIndex < liveBlockIndex);
      const liveSectionKey = projection.blocks[liveBlockIndex]?.sectionKey;
      assert.equal(liveSectionKey ? projection.transcript.sections.get(liveSectionKey)?.kind : 'inline', 'inline');
    }
  });
}

test('CODEX-ORDER: todo aliases do not block a final reply, but an active command does', () => {
  const prompt = item('prompt', 'userMessage');
  const final = item('answer', 'agentMessage', { text: 'done', phase: 'final_answer' });
  for (const type of ['todo-list', 'todoList']) {
    const todo = item('todo', type, { plan: [{ step: 'fixture', status: 'inProgress' }] });
    assert.equal(hasAnsweringReply([prompt, final, todo], 'inProgress'), true);
    assert.equal(hasAnsweringReply([prompt, final, item('command', 'commandExecution', { status: 'inProgress' }), todo], 'inProgress'), false);
  }
  assert.equal(hasAnsweringReply([prompt, final, item('command', 'commandExecution', { status: 'inProgress' })], 'inProgress'), false);
  assert.equal(hasAnsweringReply([prompt, item('command', 'commandExecution', { status: 'completed' }), final], 'inProgress'), true);
  assert.equal(hasAnsweringReply([prompt, item('command', 'commandExecution', { status: 'inProgress' }), final], 'inProgress'), true);
  assert.equal(hasAnsweringReply([prompt, final, item('follow-up', 'userMessage')], 'inProgress'), false);
  for (const status of ['completed', 'complete', 'failed', 'interrupted', 'cancelled']) {
    assert.equal(hasAnsweringReply([prompt, final], status), false, status);
  }
});

const cursor = (fields: Partial<AcpStreamCursorState> = {}): AcpStreamCursorState => ({
  initialized: true, appliedSeq: 81, running: true, liveEvents: [user], ...fields,
});
type IncomingView = Parameters<typeof shouldAcceptAcpViewSnapshot>[1];
const incoming = (fields: Partial<IncomingView> = {}): IncomingView => ({ eventSeq: 80, running: false, liveEvents: [], ...fields });

test('ACP-VIEW: stale snapshots are rejected for both refresh and reconnect', () => {
  for (const options of [undefined, { isReconnect: false }, { isReconnect: true }]) {
    assert.equal(shouldAcceptAcpViewSnapshot(cursor(), incoming(), options), false);
    assert.equal(shouldAcceptAcpViewSnapshot(cursor({ running: false, liveEvents: [] }), incoming(), options), false);
  }
});

test('ACP-VIEW: forceReplace is allowed only for a stopped view and initialization accepts the first view', () => {
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), incoming(), { forceReplace: true }), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), incoming({ running: true }), { forceReplace: true }), false);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor({ initialized: false }), incoming()), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor({ initialized: false }), incoming({ running: true })), true);
});

test('ACP-VIEW: equal-sequence protection requires every condition in Plan 5.3', () => {
  const equal = incoming({ eventSeq: 81 });
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), equal), false);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), equal, { isReconnect: true }), false);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor({ running: false }), equal), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor({ liveEvents: [] }), equal), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), { ...equal, running: true }), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), { ...equal, liveEvents: [user] }), true);
  assert.equal(shouldAcceptAcpViewSnapshot(cursor(), incoming({ eventSeq: 82 })), true);
});

test('ACP-MERGE: response/SSE duplicates are idempotent in either arrival order without mutating input', () => {
  for (const event of [user, { kind: 'error', id: 'error-1', message: 'fixture failure' }] satisfies AcpTranscriptEvent[]) {
    const original = Object.freeze([] as AcpTranscriptEvent[]);
    const responseFirst = mergeAcpLiveEvent(original, event);
    const sseCopy = structuredClone(event);
    assert.equal(mergeAcpLiveEvent(responseFirst, sseCopy), responseFirst);
    assert.equal(mergeAcpLiveEvent(responseFirst, { ...event, timestampMs: 99_000, replayed: true }), responseFirst);
    const sseFirst = mergeAcpLiveEvent(original, sseCopy);
    assert.equal(mergeAcpLiveEvent(sseFirst, event), sseFirst);
    assert.deepEqual(responseFirst, [event]);
    assert.deepEqual(original, []);
  }
});

test('ACP-MERGE: distinct kinds/ids and idless or empty-id events remain separate', () => {
  const error: AcpTranscriptEvent = { kind: 'error', id: user.id, message: 'fixture failure' };
  const otherUser: AcpTranscriptEvent = { ...user, id: 'other-user' };
  const events = Object.freeze([user]);
  assert.deepEqual(mergeAcpLiveEvent(events, error), [user, error]);
  assert.deepEqual(mergeAcpLiveEvent(events, otherUser), [user, otherUser]);
  for (const event of [message('same delta'), { ...user, id: '' }, { kind: 'error', id: '', message: 'fixture' }] satisfies AcpTranscriptEvent[]) {
    const once = mergeAcpLiveEvent([], event);
    assert.deepEqual(mergeAcpLiveEvent(once, structuredClone(event)), [event, event]);
  }
  assert.deepEqual(events, [user]);
});

// A real stdio JSON-RPC peer. Only the ACP process is fake; service, store,
// event parsing, replay replacement, queue and public snapshots remain real.
const fakeAcpScript = String.raw`
const fs = require('node:fs');
const readline = require('node:readline');
const pending = new Map();
let nextSession = 0;
const send = value => process.stdout.write(JSON.stringify(value) + '\n');
const update = (sessionId, value) => send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId, update: value } });
readline.createInterface({ input: process.stdin }).on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  const sid = msg.params?.sessionId;
  const text = (msg.params?.prompt || []).map(part => part.text || '').join('');
  if (msg.method) fs.appendFileSync(process.env.ACP_CONTRACT_LOG, JSON.stringify({ method: msg.method, sessionId: sid, text }) + '\n');
  const result = value => { if (msg.id !== undefined) send({ jsonrpc: '2.0', id: msg.id, result: value }); };
  if (msg.method === 'initialize') {
    result({ protocolVersion: 1, agentInfo: { name: 'contract-fixture', version: '1' }, authMethods: [] });
  } else if (msg.method === 'session/new') {
    result({ sessionId: 'contract-' + (++nextSession) });
  } else if (msg.method === 'session/load') {
    update(sid, { sessionUpdate: 'user_message_chunk', content: { type: 'text', text: 'compact replay question' } });
    if (fs.existsSync(process.env.ACP_CONTRACT_FAIL_LOAD)) {
      send({ jsonrpc: '2.0', id: msg.id, error: { code: -32001, message: 'fixture replay failure' } });
    } else {
      update(sid, { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'compact replay answer' } });
      result({});
    }
  } else if (msg.method === 'session/prompt') {
    const previous = pending.get(sid);
    if (previous !== undefined) send({ jsonrpc: '2.0', id: previous, result: { stopReason: 'end_turn' } });
    pending.delete(sid);
    if (text.startsWith('HOLD')) {
      pending.set(sid, msg.id);
      update(sid, { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hold-ready' } });
    } else {
      for (let index = 0; index < 32; index++) {
        update(sid, { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'delta-' + index } });
      }
      result({ stopReason: 'end_turn' });
    }
  } else if (msg.method === 'session/cancel') {
    const active = pending.get(sid);
    pending.delete(sid);
    if (active !== undefined) send({ jsonrpc: '2.0', id: active, result: { stopReason: 'cancelled' } });
    result({});
  } else {
    result({});
  }
});
`;

async function waitUntil(check: () => boolean | Promise<boolean>, label: string) {
  const deadline = Date.now() + 5_000;
  while (!(await check())) {
    assert.ok(Date.now() < deadline, `timed out waiting for ${label}`);
    await delay(10);
  }
}

async function serviceFixture(t: TestContext, evict = false) {
  const root = await mkdtemp(join(tmpdir(), 'yard-acp-stream-contract-'));
  const logPath = join(root, 'rpc.jsonl');
  const failLoadPath = join(root, 'fail-load');
  await writeFile(logPath, '');
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', fakeAcpScript],
    harnessId: 'blind-contract',
    defaultCwd: root,
    dataDir: join(root, 'data'),
    env: { ...process.env, ACP_CONTRACT_LOG: logPath, ACP_CONTRACT_FAIL_LOAD: failLoadPath },
    idleSessionLimit: 10,
    idleSessionTtlMs: evict ? 80 : 60_000,
    evictionIntervalMs: evict ? 25 : 60_000,
  });
  t.after(async () => {
    try { await service.close(); }
    finally { await rm(root, { recursive: true, force: true }); }
  });
  const created = await service.createSession();
  const readRpcLog = async (): Promise<Array<{ method: string; sessionId?: string }>> =>
    (await readFile(logPath, 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  return { service, sessionId: created.sessionId, failLoadPath, readRpcLog };
}

// Plan 5.4's response extension. Assertions below require the optional fields
// for sent/steered; this annotation also keeps baseline-only type checks useful.
type PromptResult = {
  accepted: true;
  delivery: 'sent' | 'steered' | 'queued';
  queueId?: string;
  userEvent?: AcpUserMessageEvent;
  eventSeq?: number;
};
type EventFrame = Extract<AcpStreamPayload, { type: 'event' }>;

function eventFrames(payloads: readonly AcpStreamPayload[]): EventFrame[] {
  return payloads.filter((payload): payload is EventFrame => payload.type === 'event');
}

function assertDelivered(result: PromptResult, delivery: 'sent' | 'steered', payloads: readonly AcpStreamPayload[]) {
  assert.equal(result.accepted, true);
  assert.equal(result.delivery, delivery);
  assert.ok(result.userEvent);
  assert.equal(result.userEvent.kind, 'user_message');
  assert.ok(result.userEvent.id.length > 0);
  assert.equal(typeof result.eventSeq, 'number');
  const frame = eventFrames(payloads).find(frame =>
    frame.event.kind === 'user_message' && frame.event.id === result.userEvent!.id);
  assert.ok(frame, 'the response event must be the event actually published over SSE');
  assert.deepEqual(result.userEvent, frame.event);
  assert.equal(result.eventSeq, frame.seq);
  return result.userEvent;
}

function requireView(service: AcpService, sessionId: string) {
  const view = service.getSessionView(sessionId);
  assert.ok(view);
  return view;
}

function assertConsecutive(frames: readonly EventFrame[], previous: number) {
  assert.ok(frames.length > 0);
  for (const frame of frames) {
    assert.equal(frame.seq, previous + 1);
    previous = frame.seq!;
  }
  return previous;
}

test('ACP-SEQ: idle eviction and shorter replay preserve the cursor and immediate send delivery', { timeout: 20_000 }, async t => {
  const { service, sessionId, readRpcLog } = await serviceFixture(t, true);
  const firstPayloads: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe(sessionId, payload => firstPayloads.push(payload), { skipInitialSnapshot: true });
  t.after(unsubscribe);
  const first: PromptResult = await service.sendPrompt(sessionId, 'BURST before eviction');
  assertDelivered(first, 'sent', firstPayloads);
  await waitUntil(() => !service.isRunning(sessionId), 'first turn completion');
  const before = requireView(service, sessionId);
  const oldEvents = structuredClone(service.getSession(sessionId)!.events);
  assert.ok(oldEvents.length > 10, 'fixture must actually create a stream longer than replay');
  assert.equal(assertConsecutive(eventFrames(firstPayloads), 0), before.eventSeq);
  unsubscribe();
  await waitUntil(async () => (await readRpcLog()).some(entry => entry.method === 'session/close' && entry.sessionId === sessionId), 'automatic idle eviction');

  const afterPayloads: AcpStreamPayload[] = [];
  const stop = service.subscribe(sessionId, payload => afterPayloads.push(payload), { skipInitialSnapshot: true });
  t.after(stop);
  const sent: PromptResult = await service.sendPrompt(sessionId, 'HOLD after eviction');
  const delivered = assertDelivered(sent, 'sent', afterPayloads);
  assert.equal(delivered.text, 'HOLD after eviction');
  // Mutation: assigning eventSeq = replay.length (or events.length) fails here.
  assert.equal(sent.eventSeq, before.eventSeq + 1);
  await waitUntil(() => eventFrames(afterPayloads).some(frame => frame.event.kind === 'agent_message_chunk'), 'post-replay live frame');
  const state = service.getSession(sessionId)!;
  assert.ok(state.events.length < oldEvents.length, 'session/load must replace the long event array with a shorter replay');
  assert.ok(state.events.some(event => event.kind === 'user_message' && event.text === 'compact replay question'));
  assert.ok((await readRpcLog()).some(entry => entry.method === 'session/load' && entry.sessionId === sessionId));
  assert.equal(eventFrames(afterPayloads).filter(frame => 'replayed' in frame.event && frame.event.replayed).length, 0);

  const liveView = requireView(service, sessionId);
  assert.equal(assertConsecutive(eventFrames(afterPayloads), before.eventSeq), liveView.eventSeq);
  assert.ok(liveView.eventSeq > state.events.length);
  let responseEvents: AcpTranscriptEvent[] = mergeAcpLiveEvent([], delivered);
  for (const frame of eventFrames(afterPayloads)) responseEvents = mergeAcpLiveEvent(responseEvents, frame.event);
  assert.equal(responseEvents.filter(event => event.kind === 'user_message' && event.id === delivered.id).length, 1);
  assert.equal(shouldAcceptAcpViewSnapshot({
    initialized: true, appliedSeq: sent.eventSeq!, running: true, liveEvents: responseEvents,
  }, before), false, 'a pre-send view arriving late must not erase the delivered message');

  const snapshots: AcpStreamPayload[] = [];
  const stopSnapshot = service.subscribe(sessionId, payload => snapshots.push(payload));
  t.after(stopSnapshot);
  const snapshot = snapshots.find(payload => payload.type === 'snapshot');
  assert.ok(snapshot?.type === 'snapshot');
  assert.ok('eventSeq' in snapshot);
  assert.equal(snapshot.eventSeq, liveView.eventSeq);
  assert.equal(snapshot.session.events.length, state.events.length);
  await service.cancelTurn(sessionId);
  await waitUntil(() => !service.isRunning(sessionId), 'post-eviction cancellation');
  assert.equal(assertConsecutive(eventFrames(afterPayloads), before.eventSeq), requireView(service, sessionId).eventSeq);
});

test('ACP-DELIVERY: sent and steered return their published user event while queued returns no user event', { timeout: 20_000 }, async t => {
  const { service, sessionId } = await serviceFixture(t);
  const payloads: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe(sessionId, payload => payloads.push(payload), { skipInitialSnapshot: true });
  t.after(unsubscribe);
  const first: PromptResult = await service.sendPrompt(sessionId, 'HOLD first');
  const firstEvent = assertDelivered(first, 'sent', payloads);
  assert.equal(service.isRunning(sessionId), true);
  const countBeforeQueue = eventFrames(payloads).filter(frame => frame.event.kind === 'user_message').length;
  const queued: PromptResult = await service.sendPrompt(sessionId, 'queued follow-up', undefined, { mode: 'queue' });
  assert.equal(queued.accepted, true);
  assert.equal(queued.delivery, 'queued');
  assert.equal(typeof queued.queueId, 'string');
  assert.equal('userEvent' in queued, false);
  assert.equal('eventSeq' in queued, false);
  assert.equal(eventFrames(payloads).filter(frame => frame.event.kind === 'user_message').length, countBeforeQueue);
  assert.equal(service.getSession(sessionId)?.queuedPrompts?.length, 1);
  const steered: PromptResult = await service.sendPrompt(sessionId, 'HOLD steer', undefined, { mode: 'steer' });
  const steerEvent = assertDelivered(steered, 'steered', payloads);
  assert.notEqual(steerEvent.id, firstEvent.id);
  assert.ok(steered.eventSeq! > first.eventSeq!);
  assert.equal(service.isRunning(sessionId), true);
  service.deleteQueuedPrompt(sessionId, queued.queueId!);
  await service.cancelTurn(sessionId);
  await waitUntil(() => !service.isRunning(sessionId), 'steered turn cancellation');
  assert.equal(assertConsecutive(eventFrames(payloads), 0), requireView(service, sessionId).eventSeq);
});

test('ACP-FAILURE: failed replay preserves history and cursor, then retry remains writable', { timeout: 20_000 }, async t => {
  const { service, sessionId, failLoadPath } = await serviceFixture(t);
  // No SSE listener: pushEvent must still advance its cursor.
  await service.sendPrompt(sessionId, 'BURST without subscribers');
  await waitUntil(() => !service.isRunning(sessionId), 'unsubscribed turn completion');
  const before = requireView(service, sessionId);
  const oldEvents = structuredClone(service.getSession(sessionId)!.events);
  assert.equal(before.eventSeq, oldEvents.length);
  await writeFile(failLoadPath, 'fail');
  const payloads: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe(sessionId, payload => payloads.push(payload), { skipInitialSnapshot: true });
  t.after(unsubscribe);
  await assert.rejects(service.loadSessionView(sessionId, undefined, { refresh: true }));
  assert.deepEqual(service.getSession(sessionId)!.events, oldEvents);
  assert.equal(requireView(service, sessionId).eventSeq, before.eventSeq);
  assert.deepEqual(eventFrames(payloads), [], 'failed partial replay must not leak into the live stream');
  await rm(failLoadPath);
  const retried = await service.loadSessionView(sessionId, undefined, { refresh: true });
  assert.equal(retried.eventSeq, before.eventSeq);
  assert.ok(service.getSession(sessionId)!.events.length < oldEvents.length);
  const result: PromptResult = await service.sendPrompt(sessionId, 'HOLD after retry');
  assertDelivered(result, 'sent', payloads);
  assert.equal(result.eventSeq, before.eventSeq + 1);
  await service.cancelTurn(sessionId);
  await waitUntil(() => !service.isRunning(sessionId), 'retry turn cancellation');
  assert.equal(assertConsecutive(eventFrames(payloads), before.eventSeq), requireView(service, sessionId).eventSeq);
});
