import { defer, closeHttp } from '../helpers/teardown.ts';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { getAcpDialect, type AcpDialectToolContext, type AcpTranscriptEvent } from '@agent-yard/agent-core';
import * as adapter from '../../packages/agent-core/src/acp/acp-item-adapter.ts';
import type { AcpQuestionRequest } from '../../packages/agent-core/src/acp/acp-types.ts';
import { createAcpService, type AcpStreamPayload } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { handleAcpHttp } from '../../packages/host-server/src/features/acp/acp-routes.ts';

const harnessId = 'antigravity';
const dialect = getAcpDialect(harnessId);
const toolCallId = 'call_1';
const first = { question: 'Color?', options: ['(Recommended) Blue', 'Red'], is_multi_select: false };
const second = { question: 'Fruit?', options: [{ label: 'Apple', description: 'Fresh' }, { label: 'Cherry' }], isMultiSelect: true };
const context: AcpDialectToolContext = {
  toolCallId, title: 'Run ask_question', toolName: 'ask_question', toolKind: 'other', status: 'pending', rawInput: { questions: [first] },
};
const single: AcpQuestionRequest = {
  toolCallId, status: 'pending', questions: [{ id: 'q1', question: 'Color?', options: first.options.map(label => ({ label })), multiSelect: false, allowCustom: true }],
};
const multi: AcpQuestionRequest = {
  ...single, questions: [...single.questions, { id: 'q2', question: 'Fruit?', options: second.options, multiSelect: true, allowCustom: true }],
};
const fallback = '\nColor?\n- [1] (Recommended) Blue\n- [2] Red\n';
const both = `${fallback}\nFruit？\n- [1] Apple\n- [2] Cherry\n`;
const formatted = 'Q1: Red\nQ2: Apple, Cherry';

test('question requests normalize arrays, JSON, option objects, selection flags and lifecycle status', () => {
  assert.deepEqual(dialect.extractQuestionRequest!(context), single);
  assert.deepEqual(dialect.extractQuestionRequest!({ ...context, rawInput: { Questions: JSON.stringify([first, second]) } }), multi);
  for (const [status, expected] of Object.entries({ pending: 'pending', completed: 'completed', failed: 'failed', error: 'failed', in_progress: 'inProgress' })) {
    const request = dialect.extractQuestionRequest!({ ...context, status, rawInput: { questions: [{ ...first, is_multi_select: true }] } });
    assert.equal(request?.status, expected);
    assert.equal(request?.questions[0]?.multiSelect, true);
  }
});

test('empty, malformed and unrelated tools do not open cards', () => {
  for (const questions of [[], [{ question: '  ' }], 'not JSON', null]) {
    assert.equal(dialect.extractQuestionRequest!({ ...context, rawInput: { questions } }), null);
  }
  assert.equal(dialect.extractQuestionRequest!({ ...context, toolName: 'read', title: 'Read file' }), null);
});

test('unknown harness never interprets a private question', () => {
  assert.equal(getAcpDialect('claude-code').extractQuestionRequest?.(context) ?? null, null);
  assert.equal(adapter.extractPendingAcpQuestion(pending, { harnessId: 'claude-code' }), null);
});

test('fallback requires all stems and only matching numbered options, tolerating punctuation and blank lines', () => {
  assert.equal(dialect.isQuestionFallbackMessage!(fallback, single), true);
  assert.equal(dialect.isQuestionFallbackMessage!(both.replaceAll('\n', '\r\n'), multi), true);
  for (const text of ['I prefer Red.', fallback, both + 'Explanation.', 'Before\n' + both, both.replace('Cherry', 'Pear')]) {
    assert.equal(dialect.isQuestionFallbackMessage!(text, multi), false, text);
  }
  assert.equal(dialect.isQuestionFallbackMessage!(fallback + 'Done.', single), false);
});

test('wire answers trim and omit empty values without renumbering skipped questions', () => {
  const format = dialect.formatQuestionAnswers!;
  assert.equal(format(single, { q1: [' Red ', ' '] }), 'Red');
  assert.equal(format(single, { q1: ['A', ' B'] }), 'A, B');
  assert.equal(format(multi, { q2: ['Apple', '', ' Cherry '], q1: ['Red'] }), formatted);
  assert.equal(format(multi, { q2: ['Apple'] }), 'Q2: Apple');
  for (const request of [single, multi]) assert.equal(format(request, { q1: ['  '], q2: [] }), 'Skip');
});

// Exercise the private parser only through the public translation boundary.
for (const [label, rawOutput, answers] of [
  ['plain', 'Created At: yesterday\nRed\ncontinued', [['Red\ncontinued']]],
  ['legacy', 'A1: Red\nA2: Apple, Cherry', [['Red'], ['Apple, Cherry']]],
  ['live', formatted, [['Red'], ['Apple, Cherry']]],
  ['partial', 'Q2: Apple', [[], ['Apple']]],
  ['broadcast replay', `A1: ${formatted}\nA2: ${formatted}`, [['Red'], ['Apple, Cherry']]],
  ['partial broadcast replay', 'A1: Q2: Apple\nA2: Q2: Apple', [[], ['Apple']]],
  ['distinct slots', `A1: ${formatted}\nA2: Other`, [[formatted], ['Other']]],
] as const) {
  test(`question translation restores ${label} answers`, () => {
    const questions = [first, second].slice(0, answers.length);
    const { item } = dialect.translateToolCall({ ...context, status: 'completed', rawInput: { questions }, rawOutput });
    assert.deepEqual((item as Record<string, unknown>).questionsAndAnswers,
      questions.map(({ question }, i) => ({ id: `q${i + 1}`, question, answers: answers[i] })));
  });
}

const user = { kind: 'user_message', id: 'u1', text: 'Choose', timestampMs: 1000 } as const;
const call = { ...context, kind: 'tool_call', status: 'in_progress', timestampMs: 1200 } as const;
const update = { kind: 'tool_call_update', toolCallId, status: 'pending', timestampMs: 1300 } as const;
const stop = { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 2000 } as const;
const pending: AcpTranscriptEvent[] = [
  user, { kind: 'agent_message_chunk', text: 'Checking' }, call, update,
  { kind: 'agent_message_chunk', text: fallback.slice(0, 12) }, { kind: 'agent_message_chunk', text: fallback.slice(12) }, stop,
];
const answer = { ...update, status: 'in_progress', rawOutput: 'Red', timestampMs: 4000 };
const resumed: AcpTranscriptEvent[] = [...pending, answer, { ...update, status: 'completed', timestampMs: 4500 }];
const done: AcpTranscriptEvent[] = [...resumed, { kind: 'agent_message_chunk', text: 'Done' }, { ...stop, timestampMs: 6100 }];

test('only pending calls in the current tail survive; failure replay never resurrects a card', () => {
  const extract = (events: AcpTranscriptEvent[]) => adapter.extractPendingAcpQuestion(events, { harnessId });
  assert.deepEqual(extract(pending), single);
  assert.deepEqual(extract([call, update]), single);
  assert.equal(extract([{ ...call, replayed: true, status: 'failed' }]), null);
  const terminal: AcpTranscriptEvent[] = [answer, { ...update, status: 'completed' }, { ...update, status: 'failed', replayed: true },
    { ...user, id: 'u2' }, { kind: 'error', id: 'err', message: 'offline' }];
  for (const event of terminal) assert.equal(extract([...pending, event]), null, event.kind);
});

function project(events: AcpTranscriptEvent[], adapt = adapter.adaptAcpTurnFull, running = false) {
  const slices = adapter.splitAcpEventTurns(events);
  assert.equal(slices.length, 1);
  return adapt(slices[0]!, { harnessId, isLast: true, running }).turn;
}

test('pending end_turn leaves the last turn active without promoting commentary', () => {
  const turn = project(pending);
  assert.equal(turn.status, 'inProgress');
  assert.ok(turn.items.some(item => item.type === 'userInputResponse' && item.completed === false));
  assert.ok(!turn.items.some(item => item.type === 'agentMessage' && item.phase === 'final_answer'));
});

test('output-less completion preserves the injected answer, original row and turn identity', () => {
  const before = project(pending);
  const after = project([...pending, { kind: 'agent_thought_chunk', text: 'Working' }, ...done.slice(pending.length)]);
  const index = before.items.findIndex(item => item.type === 'userInputResponse');
  assert.ok(index >= 0);
  assert.equal(after.id, before.id);
  assert.equal(after.status, 'completed');
  assert.equal(after.items.filter(item => item.type === 'userInputResponse').length, 1);
  const item = after.items[index]!;
  assert.equal(item.id, before.items[index]!.id);
  assert.equal(item.completed, true);
  assert.deepEqual(item.questionsAndAnswers, [{ id: 'q1', question: 'Color?', answers: ['Red'] }]);
});

for (const adapt of [adapter.adaptAcpTurnFull, adapter.adaptAcpTurnSummary]) {
  test(`${adapt.name} suppresses split fallback chunks but preserves real prose`, () => {
    for (const events of [pending, done]) {
      const messages = project(events, adapt).items.filter(item => item.type === 'agentMessage');
      assert.ok(messages.every(item => !String(item.text).includes('- [1]')));
      if (events === done) assert.ok(messages.some(item => item.text === 'Done' && item.phase === 'final_answer'));
    }
    const text = fallback + 'More context';
    const normal = project([user, call, { kind: 'agent_message_chunk', text }, stop], adapt);
    assert.ok(normal.items.some(item => item.type === 'agentMessage' && String(item.text).trim() === text.trim()));
  });

  test(`${adapt.name} discards intermediate completion time and stop reason until the final stop`, () => {
    const continuations: AcpTranscriptEvent[] = [answer, { ...call, toolCallId: 'other' },
      { kind: 'agent_thought_chunk', text: 'thinking' }, { kind: 'agent_message_chunk', text: 'working' },
      { kind: 'error', id: 'err', message: 'failed' }];
    for (const event of continuations) {
      const turn = project([user, call, { ...stop, stopReason: 'interrupted' }, event], adapt);
      assert.equal(turn.completedAt, undefined, event.kind);
      assert.equal(turn.durationMs, undefined, event.kind);
      assert.notEqual(turn.status, 'interrupted');
      if (event.kind === 'error') assert.equal(turn.status, 'failed');
    }
    assert.equal(project(resumed, adapt, true).status, 'inProgress');
    assert.equal(project(resumed, adapt).durationMs, undefined);
    assert.equal(project(done, adapt).durationMs, 5100);
    assert.equal(project(done, adapt).completedAt, 6);
  });
}

// Only the external ACP process is synthetic. Echo the actual second prompt so
// a correct optimistic event cannot conceal a wrong dispatch or a worker restart.
const worker = String.raw`
const send = msg => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
let seq = 0;
const asked = new Set();
require('node:readline').createInterface({ input: process.stdin }).on('line', line => {
  const { id, method, params } = JSON.parse(line);
  const sessionId = params?.sessionId;
  const reply = result => send({ id, result });
  const emit = update => send({ method: 'session/update', params: { sessionId, update } });
  const say = text => emit({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } });
  if (method === 'initialize') return reply({ protocolVersion: 1, agentCapabilities: {}, authMethods: [] });
  if (method === 'session/new') return reply({ sessionId: 'sess-' + (++seq) });
  if (method === 'session/list') return reply({ sessions: [] });
  if (method === 'session/close') {
    asked.delete(sessionId);
    require('node:fs').appendFileSync(process.env.CLOSE_LOG, sessionId + '\n');
  }
  if (method !== 'session/prompt') return reply({});
  const toolCallId = ${JSON.stringify(toolCallId)};
  if (!asked.has(sessionId)) {
    asked.add(sessionId);
    emit({ sessionUpdate: 'tool_call', toolCallId, name: 'ask_question', title: 'Run ask_question',
      status: 'in_progress', rawInput: ${JSON.stringify(context.rawInput)} });
    emit({ sessionUpdate: 'tool_call_update', toolCallId, status: 'pending' });
    say(${JSON.stringify(fallback)});
  } else {
    for (const status of ['in_progress', 'completed']) emit({ sessionUpdate: 'tool_call_update', toolCallId, status });
    say('received:' + params.prompt.map(block => block.text ?? block.resource.text).join('|'));
  }
  reply({ stopReason: 'end_turn' });
});`;

async function until(predicate: () => boolean | Promise<boolean>) {
  const deadline = Date.now() + 5000;
  while (!await predicate()) {
    assert.ok(Date.now() < deadline, 'ACP fixture did not reach the expected state');
    await delay(10);
  }
}

async function fixture(t: TestContext, mode: 'normal' | 'queue' | 'evict' = 'normal') {
  const dir = await mkdtemp(join(tmpdir(), 'yard-question-'));
  const cwd = await mkdtemp(join(dir, 'project-'));
  const log = join(dir, 'closed');
  if (mode === 'evict') t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
  const service = createAcpService({
    harnessId, bin: process.execPath, args: ['-e', worker], defaultCwd: dir, dataDir: dir, homeDir: dir,
    geminiDir: join(dir, 'gemini'), env: { HOME: dir, CLOSE_LOG: log },
    idleSessionTtlMs: 0, idleProcessTtlMs: 1, evictionIntervalMs: 60_000,
  });
  defer(t, async () => {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });
  const { sessionId } = await service.createSession({ cwd });
  const stream: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe(sessionId, payload => stream.push(payload));
  const idle = () => until(() => !service.isRunning(sessionId));
  const events = () => service.getSession(sessionId)!.events;
  await service.sendPrompt(sessionId, 'Choose');
  if (mode === 'queue') {
    const queued = await service.sendPrompt(sessionId, 'Unrelated task', [], { mode: 'queue' });
    assert.equal(queued.delivery, 'queued');
  }
  await idle();
  assert.ok(events().some(e => e.kind === 'tool_call_update' && e.status === 'pending'));
  assert.ok(events().some(e => e.kind === 'turn_complete' && e.stopReason === 'end_turn'));
  return { service, sessionId, cwd, log, events, idle, stream, unsubscribe };
}

type Fixture = Awaited<ReturnType<typeof fixture>>;
async function endpoint(t: TestContext, { service, sessionId }: Fixture) {
  const server = createServer((req, res) => {
    const url = new URL(req.url!, 'http://localhost');
    void handleAcpHttp(service, req, res, url, url.pathname);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  defer(t, () => closeHttp(server));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return (body: object, id = sessionId, query = true) => fetch(
    `http://127.0.0.1:${address.port}/api/acp/sessions/${id}/question${query ? `?harnessId=${harnessId}` : ''}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
  );
}

async function checkAnswer(f: Fixture, result: Record<string, unknown>, text: string, wireText = text) {
  assert.equal(result.accepted, true);
  assert.equal(result.delivery, 'answered');
  const event = result.questionEvent as Record<string, unknown>;
  assert.equal(typeof event.timestampMs, 'number');
  assert.deepEqual(event, { kind: 'tool_call_update', toolCallId, status: 'in_progress', rawOutput: text, timestampMs: event.timestampMs });
  assert.ok(Number.isInteger(result.eventSeq));
  await f.idle();
  const events = f.events();
  assert.deepEqual(events[Number(result.eventSeq) - 1], event);
  assert.equal(events.filter(e => e.kind === 'user_message').length, 1);
  assert.ok(events.some(e => e.kind === 'agent_message_chunk' && e.text === `received:${wireText}`));
  const turn = project(events);
  assert.deepEqual(turn.items.find(item => item.type === 'userInputResponse')?.questionsAndAnswers,
    [{ id: 'q1', question: first.question, answers: [text] }]);
  assert.equal(f.service.getSessionMeta(f.sessionId)?.pendingQuestion, null);
  assert.notEqual(f.service.listSidebarThreads([]).threads[0]?.attention, 'approval');
}

for (const nested of [false, true]) {
  test(`POST question answers in place (${nested ? 'wrapped/body' : 'array/query'}) and rejects replay`, async t => {
    const f = await fixture(t);
    const post = await endpoint(t, f);
    const body = { toolCallId, answers: { q1: nested ? { answers: [' Red '] } : [' Red '] }, ...(nested ? { harnessId } : {}) };
    const response = await post(body, f.sessionId, !nested);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.toolCallId, toolCallId);
    assert.equal(result.answerText, 'Red');
    await checkAnswer(f, result, 'Red');
    const before = structuredClone(f.events());
    assert.equal((await post(body)).status, 400);
    assert.deepEqual(f.events(), before);
  });
}

test('missing, mismatched and unknown-session answers fail without writing', async t => {
  const f = await fixture(t);
  const post = await endpoint(t, f);
  const before = structuredClone(f.events());
  const answers = { q1: ['Red'] };
  assert.equal((await post({ answers })).status, 400);
  assert.equal((await post({ toolCallId: 'wrong', answers })).status, 400);
  assert.equal((await post({ toolCallId, answers }, 'missing')).status, 400);
  assert.deepEqual(f.events(), before);
  assert.equal(f.service.isRunning(f.sessionId), false);
});

test('dismiss then sendPrompt delivers free text without adding a user turn', async t => {
  const f = await fixture(t);
  await checkAnswer(f, await f.service.sendPrompt(f.sessionId, '  custom color  '), 'custom color');
});

test('attachment-only answer records names but forwards resource contents', async t => {
  const f = await fixture(t);
  const result = await f.service.sendPrompt(f.sessionId, ' ', [
    { kind: 'text', name: 'a.txt', mimeType: 'text/plain', data: 'alpha' },
    { kind: 'text', name: 'b.txt', mimeType: 'text/plain', data: 'beta' },
  ]);
  await checkAnswer(f, result, 'a.txt, b.txt', 'alpha|beta');
});

test('refresh retains the idle tail exclusively in liveEvents and publishes pending metadata', async t => {
  const { service, sessionId, events, stream } = await fixture(t);
  const view = service.getSessionView(sessionId)!;
  assert.deepEqual(view.liveEvents, events());
  assert.equal(view.turns.length, 0);
  assert.deepEqual(view.pendingQuestion, single);
  assert.deepEqual(service.getSessionMeta(sessionId)?.pendingQuestion, single);
  const meta = stream.slice().reverse().find(e => e.type === 'meta');
  assert.ok(meta?.type === 'meta' && !meta.running);
  assert.deepEqual(meta.pendingQuestion, single);
});

test('pending question marks both session list and sidebar for approval', async t => {
  const { service, sessionId, cwd } = await fixture(t);
  assert.equal(service.listSidebarThreads([]).threads[0]?.attention, 'approval');
  assert.equal((await service.listSessions(cwd)).sessions.find(s => s.sessionId === sessionId)?.awaitingApproval, true);
});

test('end_turn does not consume an unrelated queued prompt as an answer', async t => {
  const { service, sessionId, events } = await fixture(t, 'queue');
  assert.deepEqual(service.getSessionMeta(sessionId)!.queuedPrompts?.map(p => p.text), ['Unrelated task']);
  assert.equal(events().filter(e => e.kind === 'user_message').length, 1);
  assert.equal(events().filter(e => e.kind === 'turn_complete').length, 1);
});

test('TTL sweep closes an idle sibling but preserves the unobserved question and its project worker', async t => {
  const f = await fixture(t, 'evict');
  f.unsubscribe();
  const sibling = await f.service.createSession({ cwd: f.cwd });
  t.mock.timers.tick(60_000);
  const closed = async () => (await readFile(f.log, 'utf8').catch(() => '')).trim().split('\n');
  await until(async () => (await closed()).includes(sibling.sessionId));
  assert.deepEqual(await closed(), [sibling.sessionId]);
  t.mock.timers.tick(60_000);
  await checkAnswer(f, await f.service.sendPrompt(f.sessionId, 'Red'), 'Red');
});

const packages = join(import.meta.dirname, '../../packages');
const web = join(packages, 'web-ui/src');
const uiSource = (name: string) => readFile(join(web, 'features/tools', name), 'utf8');

test('web sources and generic ACP adapter remain harness-neutral', async () => {
  const forbidden = /antigravity|ask_question|manage_task|ArtifactMetadata|conversation:\/\//i;
  const files = (await readdir(web, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
  assert.ok(files.includes(join(web, 'features/tools/turn-input.tsx')));
  files.push(join(packages, 'agent-core/src/acp/acp-item-adapter.ts'));
  for (const file of files) assert.doesNotMatch(await readFile(file, 'utf8'), forbidden, file);
});

test('card strips the recommended badge at either edge, not inside a label', async () => {
  const input = await uiSource('turn-input.tsx');
  const match = /const\s+recommended\s*=\s*\/([^\n]+?)\/([a-z]*)\s*;/.exec(input);
  assert.ok(match);
  const marker = new RegExp(match[1]!, match[2]);
  for (const label of [' (Recommended) Blue', 'Blue (recommended)  ', 'Blue (Recommended) sky']) {
    assert.equal(label.replace(marker, ''), label.endsWith('sky') ? label : 'Blue');
  }
});

test('card supports optional multi-selection with checked boxes alongside single-choice radio controls', async () => {
  const input = await uiSource('turn-input.tsx');
  assert.match(input, /multiSelect\?\s*:\s*boolean/);
  assert.match(input, /customPlaceholder\?\s*:\s*string/);
  for (const role of ['group', 'checkbox', 'radiogroup', 'radio']) {
    assert.match(input, new RegExp(`role=\\s*(?:\\{[^}]*?)?["']${role}["']`));
  }
  assert.match(input, /aria-checked=\{/);
});

test('single-choice primary action supports Submit and Next instead of requiring typed text', async () => {
  const input = await uiSource('turn-input.tsx');
  const primary = input.match(/<button\b[^>]*data-primary=[\s\S]*?<\/button>/)?.[0];
  assert.ok(primary);
  assert.match(primary, /onClick=/);
  assert.doesNotMatch(primary, /typed\.trim\(\)\s*\?\s*['"]Submit['"]\s*:\s*['"]Skip['"]/);
  for (const action of ['Submit', 'Next', 'Skip']) assert.match(input, new RegExp(`\\b${action}\\b`));
  assert.match(input, /onDoubleClick=/);
});

test('waiting activity suppresses duplicate Asking questions for either unfinished response spelling', async () => {
  const activity = await uiSource('turn-activity.tsx');
  const guard = activity.match(/const\s+hasPendingInput\s*=([^;]+);/)?.[1];
  assert.ok(guard);
  assert.match(guard, /yardInputRequest/);
  assert.match(guard, /sourceItems\.some/);
  assert.match(guard, /userInputResponse/);
  assert.match(guard, /user-input-response/);
  assert.match(guard, /\.completed\s*===\s*false/);
  assert.match(activity, /!hasPendingInput\s*&&\s*<p\b[^>]*>Asking questions<\/p>/);
});
