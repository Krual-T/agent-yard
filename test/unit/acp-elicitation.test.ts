import { defer, closeHttp } from '../helpers/teardown.ts';
import assert from 'node:assert/strict';
import { appendFile, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import * as core from '@agent-yard/agent-core';
import { createAcpService, type AcpStreamPayload } from '../../packages/host-server/src/features/acp/acp-service.ts';
import { handleAcpHttp } from '../../packages/host-server/src/features/acp/acp-routes.ts';

// Namespace import keeps the wire tests runnable before the core exports land.
const { parseAcpElicitationForm: parse, encodeAcpElicitationContent: encode,
  formatAcpElicitationAnswerSummary: summary } = core;
const toolCallId = 'call_1';
const minimal = '(Recommended) Minimal';
const single = {
  q1: { type: 'string', title: 'Layout?', oneOf: [
    { const: 'opt_a', title: minimal }, { const: 'opt_b', title: ' Compact ' },
    { const: 1 }, { const: ' ' },
  ] },
  q1_other: { type: 'string', title: 'Other' },
};
const mixed = {
  q3_other: { type: 'string', title: 'Extra note?' },
  q2_other: { description: 'Optional free-form answer to: Features?' },
  q2: { type: 'array', items: { anyOf: [{ const: 'f1', title: 'Toggle' }, { const: 'f2', title: 'Shortcuts' }] } },
  ...single,
};
const form = (properties: object) => ({ mode: 'form', requestedSchema: { type: 'object', properties } });
const layout = [{ value: 'opt_a', label: minimal }, { value: 'opt_b', label: 'Compact' }];
const features = [{ value: 'f1', label: 'Toggle' }, { value: 'f2', label: 'Shortcuts' }];
const questions = [
  { id: 'q1', question: 'Layout?', multiSelect: false, allowCustom: true, options: layout },
  { id: 'q2', question: 'Features?', multiSelect: true, allowCustom: true, options: features },
  { id: 'q3', question: 'Extra note?', multiSelect: false, allowCustom: true, options: [] },
];

test('group reordered companions, preserve option IDs and bind a standalone _other', () => {
  const parsed = parse({ ...form(mixed), toolCallId: ' call_1 ' }, 'fallback');
  assert.ok(parsed?.hasToolCall);
  assert.deepEqual(parsed.request, { toolCallId, status: 'pending', questions });
  assert.deepEqual(parsed.bindings, [
    { questionId: 'q1', selectKey: 'q1', otherKey: 'q1_other', multiSelect: false, options: layout },
    { questionId: 'q2', selectKey: 'q2', otherKey: 'q2_other', multiSelect: true, options: features },
    { questionId: 'q3', otherKey: 'q3_other', multiSelect: false, options: [] },
  ]);
  assert.deepEqual(encode(parsed, {
    q1: [' opt_a ', 'Compact', ' custom '], q2: [' Shortcuts ', 'f1', 'f2', 'x', ' y '], q3: [' free '],
  }), { q1: 'opt_a', q1_other: 'custom', q2: ['f2', 'f1'], q2_other: 'x, y', q3_other: 'free' });
  assert.deepEqual(encode(parsed, { q1: [minimal], q2: ['Toggle'] }), { q1: 'opt_a', q2: ['f1'] });
  assert.deepEqual(encode(parsed, { q1: ['  '], q2: [], unknown: ['oops'] }), {});
  assert.deepEqual(encode(parsed, {}), {});
});

test('numeric groups precede stable named fields; enums without companions reject custom values', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `q${i + 1}`);
  const parsed = parse(form({
    zone: { enum: ['east', '', 4, 'west'], description: 'Region?' },
    ...Object.fromEntries([...ids].reverse().map(id => [id, { type: 'string' }])),
    apps: { type: 'array', items: { enum: ['a', 'b'] } }, note: {},
    ignored: null, bad_other: { type: 'number' },
  }), 'fallback');
  assert.ok(parsed);
  assert.equal(parsed.hasToolCall, false);
  assert.equal(parsed.request.toolCallId, 'fallback');
  const order = [...ids, 'zone', 'apps', 'note'];
  assert.deepEqual(parsed.request.questions.map(({ id }: { id: string }) => id), order);
  assert.deepEqual(parsed.bindings.map(({ questionId }: { questionId: string }) => questionId), order);
  assert.deepEqual(parsed.request.questions.slice(-3), [
    { id: 'zone', question: 'Region?', allowCustom: false, multiSelect: false,
      options: [{ label: 'east', value: 'east' }, { label: 'west', value: 'west' }] },
    { id: 'apps', question: 'apps', allowCustom: false, multiSelect: true,
      options: [{ label: 'a', value: 'a' }, { label: 'b', value: 'b' }] },
    { id: 'note', question: 'note', allowCustom: true, multiSelect: false, options: [] },
  ]);
  assert.deepEqual(encode(parsed, { zone: ['bad', 'west'], apps: ['b', 'bad', 'a'], note: ['hello'] }),
    { zone: 'west', apps: ['b', 'a'], note: 'hello' });
  assert.deepEqual(encode(parsed, { zone: ['bad'], apps: ['bad'] }), {});
});

test('invalid modes, schema shapes and groups with no usable questions are unsupported', () => {
  for (const input of [null, 1, {}, { ...form(single), mode: 'url' }, { mode: 'form' },
    { mode: 'form', requestedSchema: { type: 'array', properties: single } }, form({}),
    form({ x: null, y: 2, z: { type: 'boolean' }, a: { type: 'array' }, b_other: { type: 'number' } })]) {
    assert.equal(parse(input, 'fallback'), null, JSON.stringify(input));
  }
});

test('summary trims, skips without renumbering and omits numbering for a single question', () => {
  const parsed = parse({ ...form(mixed), toolCallId: ' ' }, 'fallback');
  assert.ok(parsed);
  assert.equal(parsed.hasToolCall, false);
  assert.equal(parsed.request.toolCallId, 'fallback');
  assert.equal(summary(parsed.request, { q1: [' yes '], q2: [' '], q3: ['a', '', ' b '] }), 'Q1: yes\nQ3: a, b');
  assert.equal(summary(parsed.request, { q3: [' '] }), 'Skip');
  const one = parse(form(single), 'fallback');
  assert.ok(one);
  assert.equal(summary(one.request, { q1: [' a ', ' b'] }), 'a, b');
  assert.equal(summary(one.request, {}), 'Skip');
});

// Only the external worker is synthetic. It records stdin verbatim and holds the
// first prompt open until the test explicitly releases it, even after an answer.
const worker = String.raw`
const fs = require('node:fs');
const send = msg => console.log(JSON.stringify({ jsonrpc: '2.0', ...msg }));
let seq = 0, promptId, cursor = 0;
const lines = require('node:readline').createInterface({ input: process.stdin });
lines.on('line', line => {
  fs.appendFileSync(process.env.WIRE, line + '\n');
  const { id, method } = JSON.parse(line);
  if (!method || id == null) return;
  if (method === 'initialize') return send({ id, result: { protocolVersion: 1, agentCapabilities: {}, authMethods: [] } });
  if (method === 'session/new') return send({ id, result: { sessionId: 'sess-' + (++seq) } });
  if (method === 'session/list') return send({ id, result: { sessions: [] } });
  if (method === 'session/prompt') { promptId ??= id; return; }
  send({ id, result: {} });
});
const poll = setInterval(() => {
  const commands = fs.readFileSync(process.env.COMMANDS, 'utf8').split('\n');
  while (cursor < commands.length - 1) {
    const cmd = JSON.parse(commands[cursor++]);
    if (cmd === 'exit') process.exit(3);
    else if (cmd === 'finish') send({ id: promptId, result: { stopReason: 'end_turn' } });
    else if (cmd === 'fail') send({ id: promptId, error: { code: -32000, message: 'fixture' } });
    else send(cmd);
  }
}, 10);
lines.on('close', () => clearInterval(poll));`;

interface Wire {
  id?: number | string;
  method?: string;
  params?: { clientCapabilities?: { elicitation?: { form?: unknown } }; sessionId?: string;
    prompt?: { text?: string; resource?: { text?: string } }[] };
  result?: unknown;
  error?: { code: number };
}

async function until(predicate: () => boolean | Promise<boolean>) {
  const deadline = performance.now() + 5000;
  while (!await predicate()) {
    assert.ok(performance.now() < deadline, 'ACP fixture did not reach expected state');
    await delay(10);
  }
}

async function fixture(t: TestContext, harnessId = 'antigravity', ttl = false) {
  const dir = await mkdtemp(join(tmpdir(), 'yard-elicitation-'));
  const cwd = await mkdtemp(join(dir, 'project-'));
  const WIRE = join(dir, 'wire'), COMMANDS = join(dir, 'commands');
  await appendFile(COMMANDS, '');
  if (ttl) t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.now() });
  const service = createAcpService({
    harnessId, bin: process.execPath, args: ['-e', worker], defaultCwd: dir, dataDir: dir, homeDir: dir,
    geminiDir: join(dir, 'gemini'), env: { HOME: dir, WIRE, COMMANDS },
    idleSessionTtlMs: 0, idleProcessTtlMs: 1, evictionIntervalMs: 60_000,
  });
  defer(t, async () => {
    await service.close();
    await rm(dir, { recursive: true, force: true });
  });
  const { sessionId } = await service.createSession({ cwd });
  const stream: AcpStreamPayload[] = [];
  const unsubscribe = service.subscribe(sessionId, payload => stream.push(payload));
  const meta = () => service.getSessionMeta(sessionId)!;
  const events = () => service.getSession(sessionId)!.events;
  const wire = async (): Promise<Wire[]> => (await readFile(WIRE, 'utf8')).split('\n').slice(0, -1).map(line => JSON.parse(line));
  const send = (cmd: object | string) => appendFile(COMMANDS, JSON.stringify(cmd) + '\n');
  const update = (status: string, id = toolCallId) => send({ method: 'session/update', params: { sessionId,
    update: { sessionUpdate: 'tool_call_update', toolCallId: id, status } } });
  const ask = (params: object = form(mixed), id: number | string = 700) => send({
    id, method: 'elicitation/create', params: { sessionId, toolCallId, ...params },
  });
  const reply = async (id: number | string = 700) => {
    const find = async () => (await wire()).find(m => !m.method && m.id === id);
    await until(async () => !!await find());
    return (await find())!;
  };
  const open = async (properties: object = mixed, call: string | null = toolCallId) => {
    await ask({ ...form(properties), toolCallId: call ?? undefined });
    await until(async () => !!meta().pendingQuestion || (await wire()).some(m => !m.method && m.id === 700));
    const pending = meta().pendingQuestion;
    assert.ok(pending, 'elicitation/create must stay pending, not receive an immediate response');
    return pending;
  };
  await service.sendPrompt(sessionId, 'Choose');
  await until(async () => (await wire()).some(m => m.method === 'session/prompt'));
  return { service, sessionId, cwd, meta, stream, unsubscribe, events, send, update, wire, ask, open, reply };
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
  return (body: object) => fetch(
    `http://127.0.0.1:${address.port}/api/acp/sessions/${sessionId}/question?harnessId=${service.harnessId}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
  );
}

function assertCleared(f: Fixture) {
  assert.equal(f.meta().pendingQuestion, null);
  const last = f.stream.slice().reverse().find(e => e.type === 'meta');
  assert.ok(last?.type === 'meta');
  assert.equal(last.pendingQuestion, null);
  assert.notEqual(f.service.listSidebarThreads([]).threads[0]?.attention, 'approval');
}

test('initialize advertises form support to the actual ACP process', async t => {
  const f = await fixture(t);
  const init = (await f.wire()).find(m => m.method === 'initialize');
  assert.deepEqual(init?.params?.clientCapabilities?.elicitation?.form, {});
});

for (const harness of ['antigravity', 'claude-code']) {
  test(`${harness}: POST answers the original RPC while running, without a second prompt or replay`, async t => {
    const f = await fixture(t, harness);
    const { service, sessionId } = f;
    const post = await endpoint(t, f);
    await f.send({ method: 'session/update', params: { sessionId, update: {
      sessionUpdate: 'tool_call', toolCallId, title: 'Preferences', kind: 'other', status: 'in_progress',
    } } });
    const pending = await f.open();
    assert.deepEqual(pending, { toolCallId, status: 'pending', questions });
    const meta = f.stream.slice().reverse().find(e => e.type === 'meta');
    assert.ok(meta?.type === 'meta' && meta.running);
    assert.deepEqual(meta.pendingQuestion, pending);
    assert.deepEqual(service.getSessionView(sessionId)?.pendingQuestion, pending);
    assert.equal(service.listSidebarThreads([]).threads[0]?.attention, 'approval');
    assert.equal((await service.listSessions(f.cwd)).sessions.find(s => s.sessionId === sessionId)?.awaitingApproval, true);

    const before = structuredClone(f.events());
    assert.equal((await post({ toolCallId: 'wrong', answers: {} })).status, 400);
    assert.equal((await post({ toolCallId, answers: { q1: [42] } })).status, 400);
    assert.deepEqual(f.meta().pendingQuestion, pending);
    assert.deepEqual(f.events(), before);
    const body = { toolCallId, answers: {
      q1: { answers: [minimal] }, q2: { answers: ['Toggle', 'Shortcuts', 'note'] }, q3: { answers: ['free'] },
    } };
    const response = await post(body);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.accepted, true);
    assert.equal(result.delivery, 'answered');
    assert.equal(result.toolCallId, toolCallId);
    assert.equal(result.answerText, `Q1: ${minimal}\nQ2: Toggle, Shortcuts, note\nQ3: free`);
    assert.equal(typeof result.questionEvent.timestampMs, 'number');
    assert.deepEqual(result.questionEvent, { kind: 'tool_call_update', toolCallId, status: 'in_progress',
      rawOutput: result.answerText, timestampMs: result.questionEvent.timestampMs });
    assert.deepEqual(f.events()[result.eventSeq - 1], result.questionEvent);
    assert.deepEqual((await f.reply()).result, { action: 'accept', content: {
      q1: 'opt_a', q2: ['f1', 'f2'], q2_other: 'note', q3_other: 'free',
    } });
    assertCleared(f);
    assert.equal(service.isRunning(sessionId), true);
    await f.update('completed');
    await f.send('finish');
    await until(() => !service.isRunning(sessionId));
    assert.ok(f.events().some(e => e.kind === 'tool_call_update' && e.toolCallId === toolCallId && e.status === 'completed'));
    assert.ok(f.events().some(e => e.kind === 'turn_complete' && e.stopReason === 'end_turn'));
    assert.equal(f.events().filter(e => e.kind === 'user_message').length, 1);
    const completed = structuredClone(f.events());
    assert.equal((await post(body)).status, 400);
    assert.deepEqual(f.events(), completed);
    const wire = await f.wire();
    assert.equal(wire.filter(m => !m.method && m.id === 700).length, 1);
    assert.equal(wire.filter(m => m.method === 'session/prompt').length, 1);
  });
}

test('skip accepts empty content without manufacturing a tool update for a synthetic ID', async t => {
  const f = await fixture(t);
  const pending = await f.open(mixed, null);
  assert.match(pending.toolCallId, /^elicit-\d+$/);
  const post = await endpoint(t, f);
  const response = await post({ toolCallId: pending.toolCallId, answers: {} });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.answerText, 'Skip');
  assert.equal(result.questionEvent, undefined);
  assert.equal(result.eventSeq, undefined);
  assert.deepEqual((await f.reply()).result, { action: 'accept', content: {} });
  assert.ok(!f.events().some(e => e.kind === 'tool_call_update'));
  assertCleared(f);
});

test('cancelTurn cancels the outstanding RPC before session/cancel', async t => {
  const f = await fixture(t);
  await f.open();
  await f.service.cancelTurn(f.sessionId);
  await until(async () => (await f.wire()).some(m => m.method === 'session/cancel'));
  assert.deepEqual((await f.reply()).result, { action: 'cancel' });
  const wire = await f.wire();
  assert.ok(wire.findIndex(m => m.id === 700) < wire.findIndex(m => m.method === 'session/cancel'));
  assertCleared(f);
});

test('queue leaves the form intact; dismissed single question consumes plain text in place', async t => {
  const f = await fixture(t);
  const pending = await f.open(single);
  const queued = await f.service.sendPrompt(f.sessionId, 'Later', [], { mode: 'queue' });
  assert.equal(queued.delivery, 'queued');
  assert.deepEqual(f.meta().pendingQuestion, pending);
  await f.service.sendPrompt(f.sessionId, ' Use sqlite ');
  assert.deepEqual((await f.reply()).result, { action: 'accept', content: { q1_other: 'Use sqlite' } });
  assert.equal(f.events().filter(e => e.kind === 'user_message').length, 1);
  assert.equal((await f.wire()).filter(m => m.method === 'session/prompt').length, 1);
  assertCleared(f);
});

for (const mode of ['multiple', 'attachment', 'choice only']) {
  test(`dismissed form (${mode}) declines before steering with the original message`, async t => {
    const f = await fixture(t);
    await f.open(mode === 'multiple' ? mixed : mode === 'attachment' ? single : { q1: single.q1 });
    const delivered = await f.service.sendPrompt(f.sessionId, 'Change task', mode === 'attachment'
      ? [{ kind: 'text', name: 'a.txt', mimeType: 'text/plain', data: 'alpha' }] : []);
    assert.equal(delivered.delivery, 'steered');
    await until(async () => (await f.wire()).filter(m => m.method === 'session/prompt').length >= 2);
    const wire = (await f.wire()).filter(m => m.method === 'session/prompt' || m.id === 700);
    assert.equal(wire.length, 3);
    assert.deepEqual(wire[1].result, { action: 'decline' });
    assert.equal(wire[2].method, 'session/prompt');
    assert.ok(wire[2].params?.prompt?.some(block => block.text === 'Change task'));
    if (mode === 'attachment') assert.ok(wire[2].params?.prompt?.some(block => block.resource?.text === 'alpha'));
    assert.equal(f.events().filter(e => e.kind === 'user_message').length, 2);
    assertCleared(f);
  });
}

test('a replacement cancels only the old RPC; late submission cannot consume the new form', async t => {
  const f = await fixture(t);
  await f.open();
  await f.ask({ ...form(single), toolCallId: 'next' }, 'replacement');
  assert.deepEqual((await f.reply()).result, { action: 'cancel' });
  assert.equal(f.meta().pendingQuestion?.toolCallId, 'next');
  await assert.rejects(f.service.answerQuestion(f.sessionId, toolCallId, {}));
  await f.service.answerQuestion(f.sessionId, 'next', { q1: ['Compact'] });
  assert.deepEqual((await f.reply('replacement')).result, { action: 'accept', content: { q1: 'opt_b' } });
  assertCleared(f);
});

test('unsupported forms permit fallback; unknown sessions cancel without opening cards', async t => {
  const f = await fixture(t);
  await f.ask({ ...form(single), mode: 'url' });
  assert.equal((await f.reply()).error?.code, -32601);
  await f.ask(form({}), 701);
  assert.equal((await f.reply(701)).error?.code, -32601);
  assert.equal(f.meta().pendingQuestion, null);
  await f.ask({ ...form(single), sessionId: 'unknown' }, 702);
  assert.deepEqual((await f.reply(702)).result, { action: 'cancel' });
  assert.ok(!f.stream.some(e => e.type === 'meta' && e.pendingQuestion));
});

for (const status of ['completed', 'failed', 'error']) {
  test(`external ${status} clears only the matching tool while the prompt is active`, async t => {
    const f = await fixture(t);
    const pending = await f.open();
    await f.update(status, 'unrelated');
    await f.update('in_progress');
    await until(() => f.events().some(e => e.kind === 'tool_call_update' && e.toolCallId === toolCallId));
    assert.deepEqual(f.meta().pendingQuestion, pending);
    await f.update(status);
    await until(() => !f.meta().pendingQuestion);
    assert.equal(f.service.isRunning(f.sessionId), true);
    assertCleared(f);
  });
}

for (const command of ['finish', 'fail', 'exit']) {
  test(`worker ${command} clears an unanswered form`, async t => {
    const f = await fixture(t);
    await f.open();
    await f.send(command);
    await until(() => !f.service.isRunning(f.sessionId));
    assertCleared(f);
    assert.ok(f.events().some(e => e.kind === (command === 'finish' ? 'turn_complete' : 'error')));
  });
}

test('TTL closes an idle sibling but preserves an unobserved idle server request', async t => {
  const f = await fixture(t, 'antigravity', true);
  // Ask after end_turn so neither running nor a listener can mask a missing TTL guard.
  await f.send('finish');
  await until(() => !f.service.isRunning(f.sessionId));
  await f.open(single);
  f.unsubscribe();
  const sibling = await f.service.createSession({ cwd: f.cwd });
  t.mock.timers.tick(60_000);
  const closed = async () => (await f.wire()).filter(m => m.method === 'session/close').map(m => m.params?.sessionId);
  await until(async () => (await closed()).includes(sibling.sessionId));
  assert.deepEqual(await closed(), [sibling.sessionId]);
  t.mock.timers.tick(60_000);
  await f.service.answerQuestion(f.sessionId, toolCallId, { q1: ['opt_b'] });
  assert.deepEqual((await f.reply()).result, { action: 'accept', content: { q1: 'opt_b' } });
  assert.deepEqual(await closed(), [sibling.sessionId]);
});

test('generic ACP sources and all web sources remain harness-neutral', async () => {
  const packages = join(import.meta.dirname, '../../packages');
  const web = join(packages, 'web-ui/src');
  const files = (await readdir(web, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
  assert.ok(files.includes(join(web, 'features/tools/turn-input.tsx')));
  const acp = join(packages, 'agent-core/src/acp');
  files.push(join(acp, 'acp-item-adapter.ts'));
  assert.ok((await readdir(acp)).includes('acp-elicitation.ts'), 'acp-elicitation.ts missing (expected on pre-feature baseline)');
  files.push(join(acp, 'acp-elicitation.ts'));
  const forbidden = /antigravity|ask_question|manage_task|ArtifactMetadata|conversation:\/\//i;
  for (const file of files) assert.doesNotMatch(await readFile(file, 'utf8'), forbidden, file);
});
