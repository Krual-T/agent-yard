import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityRange, foldTurnPrompts, turnTimeline } from '@agent-yard/agent-core';
import { connectTurnStream } from '../../packages/web-ui/src/features/tools/turn-stream-runtime.ts';
import { mergeLiveTurns, TurnStream } from '@agent-yard/agent-core';
import { isActivity } from '@agent-yard/agent-core';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';

const prompt = (id: string): AppServerItem => ({ id, type: 'userMessage' });
const progress = (id: string): AppServerItem => ({ id, type: 'agentMessage', phase: 'commentary', text: id });
const command = (id: string): AppServerItem => ({ id, type: 'commandExecution' });
const answer = { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Done.' };

test('only commentary is grouped as Work; partial answers keep independent assistant blocks', () => {
  const partial = { id: 'partial', type: 'agentMessage', phase: 'partial_answer', text: 'An answer before the tool resumes.' };
  assert.equal(isActivity(partial), false);
  const blocks = turnTimeline([prompt('first'), partial, progress('checking'), answer], true);
  assert.deepEqual(blocks.map(block => [block.kind, block.key]),
    [['prompt', 'first'], ['answer', 'partial'], ['activity', 'work:partial'], ['answer', 'answer']]);
});

test('follow-ups split activity at their actual position and retain independent Work ranges', () => {
  const items = [prompt('first'), progress('before'), command('command-before'), prompt('follow-up'),
    progress('after'), command('command-after'), answer];
  const blocks = turnTimeline(items, false);
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'answer', 'activity', 'prompt', 'activity', 'answer']);
  const work = blocks.filter(block => block.kind === 'activity');
  assert.deepEqual(work.map(block => activityRange(items, block.after, block.before).map(item => item.id)),
    [['command-before'], ['after', 'command-after']]);
  const extended = turnTimeline([...items.slice(0, -1), prompt('second-follow-up')], true);
  assert.equal(extended[1]?.key, blocks[1]?.key, 'Streaming appends preserve the existing disclosure identity.');
  const beforeFold = turnTimeline([prompt('first'), progress('intro'), command('cmd')], true);
  const afterFold = turnTimeline([prompt('first'), progress('intro'), command('cmd'), progress('delegate')], true);
  assert.equal(beforeFold.find(b => b.kind === 'activity')?.key, afterFold.find(b => b.kind === 'activity')?.key,
    'Folding the opening commentary preserves the Work component key.');
});

test('folding Work hides only follow-up prompts and keeps ranges intact for reopening', () => {
  const items = [prompt('first'), progress('before'), prompt('second'), command('after'), prompt('third')];
  for (const timeline of [turnTimeline([...items, answer], false),
    turnTimeline([items[0]!, items[2]!, items[4]!, answer], false, true)]) {
    const folded = foldTurnPrompts(timeline);
    assert.deepEqual(folded.filter(b => b.kind === 'prompt').map(b => b.key), ['first']);
    assert.deepEqual(folded.filter(b => b.kind !== 'prompt'), timeline.filter(b => b.kind !== 'prompt'));
    assert.equal(timeline.filter(b => b.kind === 'prompt').length, 3);
  }
  const consecutive = turnTimeline([prompt('first'), prompt('second'), answer], false);
  assert.deepEqual(foldTurnPrompts(consecutive).map(b => b.key), ['first', 'answer']);
});

test('Work keeps unacknowledged prompts, hook feedback and prompts without a later final answer', () => {
  const items = [prompt('first'), progress('checking'), prompt('second')];
  for (const active of [true, false]) {
    const timeline = turnTimeline([...items, { ...answer, phase: 'partial_answer' }], active);
    assert.deepEqual(foldTurnPrompts(timeline), timeline);
  }
  const timeline = turnTimeline([...items, { ...prompt('local'), preparing: true },
    { ...prompt('pending'), steeringStatus: 'pending' }, { ...prompt('failed'), deliveryStatus: 'not-sent' },
    { ...prompt('feedback'), hookFeedback: true }, answer, prompt('later')], false);
  assert.deepEqual(foldTurnPrompts(timeline).filter(b => b.kind === 'prompt').map(b => b.key),
    ['first', 'local', 'pending', 'failed', 'feedback', 'later']);
});

test('saved summaries keep range boundaries for later full Work reads', () => {
  const summary = [prompt('first'), prompt('follow-up'), answer];
  const full = [summary[0]!, command('before'), summary[1]!, command('after'), answer];
  const blocks = turnTimeline(summary, false, true).filter(block => block.kind === 'activity');
  assert.deepEqual(blocks.map(block => activityRange(full, block.after, block.before).map(item => item.id)), [['before'], ['after']]);
});

test('a live full turn inserts missing activity between the user messages in a saved summary', () => {
  const first = prompt('first'), followUp = prompt('follow-up');
  const saved: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'summary', items: [first, followUp] };
  const live: AppServerTurn = { ...saved, itemsView: 'full', items: [first, progress('before'), followUp, progress('after')] };
  assert.deepEqual(mergeLiveTurns([saved], [live])[0]?.items.map(item => item.id), ['first', 'before', 'follow-up', 'after']);
  const partial: AppServerTurn = { ...live, items: [followUp, progress('later')] };
  assert.deepEqual(mergeLiveTurns([live], [partial])[0]?.items.map(item => item.id),
    ['first', 'before', 'follow-up', 'after', 'later']);
});

test('async questions and image generations keep their positions among progress and replies', () => {
  const question = { id: 'question', type: 'agentMessage', phase: 'final_answer', delivery: 'async',
    questions: [{ title: 'Continue?', options: ['Yes', 'Wait'] }], text: 'Continue?' };
  const images = [{ id: 'image-one', type: 'imageGeneration' }, { id: 'image-two', type: 'imageGeneration' }];
  assert.deepEqual(turnTimeline([prompt('first'), progress('before'), question, command('after'), ...images, answer], true)
    .map(block => block.kind), ['prompt', 'activity', 'question', 'activity', 'images', 'answer']);
});

test('settled summaries preserve app frames on both sides of a follow-up until the full saved read', () => {
  const first = prompt('first'), followUp = prompt('follow-up');
  const app = (id: string): AppServerItem => ({ id, type: 'mcpToolCall', server: 'fixture', status: 'completed',
    mcpAppResourceUri: 'ui://fixture/app', result: { content: [] } });
  const saved: AppServerTurn = { id: 'turn', status: 'completed', itemsView: 'summary', items: [first, followUp, answer] };
  const live: AppServerTurn = { ...saved, itemsView: 'full', items: [first, app('app-before'), followUp, app('app-after'), answer] };
  const merged = mergeLiveTurns([saved], [live])[0]!;
  const ranges = turnTimeline(merged.items, false, true).filter(block => block.kind === 'activity');
  assert.deepEqual(ranges.map(range => activityRange(merged.items, range.after, range.before).map(item => item.id)),
    [['app-before'], ['app-after']]);
  assert.deepEqual(mergeLiveTurns([{ ...saved, itemsView: 'full', items: live.items }], [live])[0]?.items, live.items);
});

test('Work ranges share an in-flight full read and a later explicit read can refresh it', async () => {
  const stream = new TurnStream('thread', 'remote');
  let reads = 0;
  let finish!: (items: AppServerItem[]) => void;
  const load = (threadId: string, turnId: string, hostId: string) => {
    assert.deepEqual([threadId, turnId, hostId], ['thread', 'turn', 'remote']);
    reads++;
    return new Promise<AppServerItem[]>(resolve => { finish = resolve; });
  };
  const first = stream.readActivity('turn', load), second = stream.readActivity('turn', load);
  assert.equal(reads, 1);
  finish([command('command')]);
  assert.deepEqual(await first, await second);
  const refresh = stream.readActivity('turn', load);
  assert.equal(reads, 2);
  finish([command('new-command')]);
  assert.equal((await refresh)[0]?.id, 'new-command');
});

test('a summary ahead of the live stream keeps final after the current Work range', () => {
  const first = prompt('first'), next = prompt('next');
  const saved: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'summary', items: [first, next, answer] };
  const live: AppServerTurn = { ...saved, itemsView: 'full',
    items: [first, progress('before'), next, progress('checking'), command('check')] };
  for (const status of ['inProgress', 'completed'] as const) {
    const merged = mergeLiveTurns([{ ...saved, status }], [live], 'turn')[0]!;
    assert.deepEqual(merged.items.map(item => item.id), ['first', 'before', 'next', 'checking', 'check', 'answer']);
    assert.deepEqual(turnTimeline(merged.items, status === 'inProgress', true).map(block => block.key),
      ['first', 'work:first', 'before', 'next', 'work:next', 'answer']);
  }
  const later = prompt('later');
  const continued = { ...live, items: [...live.items, answer, later, progress('later-work')] };
  assert.deepEqual(mergeLiveTurns([saved], [continued])[0]?.items, continued.items);
});

test('a delayed activity read cannot move Work below an already streaming final', async () => {
  const stream = new TurnStream('thread');
  stream.connect();
  const first = prompt('first');
  const active: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'summary', items: [first, answer] };
  stream.recover([active]);
  stream.recover([{ ...active, itemsView: 'full', items: [first, progress('opening'), command('tool')] }]);
  await Promise.resolve();
  const merged = mergeLiveTurns([active], stream.read())[0]!;
  assert.deepEqual(merged.items.map(item => item.id), ['first', 'opening', 'tool', 'answer']);
  assert.deepEqual(turnTimeline(merged.items, true).map(block => block.kind), ['prompt', 'activity', 'answer']);
});

test('resuming mid-answer puts delayed history before the first delta even without item/started', async () => {
  for (const summaryFirst of [true, false]) {
    const stream = new TurnStream('thread');
    let delta!: (text: string) => void;
    stream.connect(receive => {
      delta = text => receive({ data: { type: 'mcp-notification', hostId: 'local', method: 'item/agentMessage/delta',
        params: { threadId: 'thread', turnId: 'turn', itemId: answer.id, delta: text } } });
      return () => {};
    });
    const first = prompt('first');
    const active: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'summary', items: [first] };
    if (summaryFirst) stream.recover([active]);
    delta('mid-table');
    if (!summaryFirst) stream.recover([active]);
    stream.recover([{ ...active, itemsView: 'full', items: [first, progress('opening'), command('tool')] }]);
    delta(' continued');
    await Promise.resolve();
    const items = mergeLiveTurns([active], stream.read())[0]!.items;
    assert.deepEqual(items.map(item => item.id), ['first', 'opening', 'tool', 'answer']);
    assert.equal(items.at(-1)?.text, 'mid-table continued');
    stream.disconnect();
  }
});

test('an ordinary phase-less reply stays before subsequent history', async () => {
  const stream = new TurnStream('thread');
  stream.connect();
  const first = prompt('first');
  const active: AppServerTurn = { id: 'turn', status: 'inProgress', items: [first, { ...answer, phase: null }] };
  stream.recover([active]);
  stream.recover([{ ...active, items: [first, prompt('next'), progress('later')] }]);
  await Promise.resolve();
  assert.deepEqual(stream.read()[0]?.items.map(item => item.id), ['first', 'answer', 'next', 'later']);
  stream.disconnect();
});

test('resume replays interleaved events after history once, including command and assistant suffixes', async () => {
  const stream = new TurnStream('thread');
  let send!: (method: string, params: Record<string, unknown>) => void;
  stream.connect(receive => {
    send = (method, params) => receive({ data: { type: 'mcp-notification', hostId: 'local', method,
      params: { threadId: 'thread', turnId: 'turn', ...params } } });
    return () => {};
  });
  stream.beginRecovery();
  send('item/agentMessage/delta', { itemId: 'answer', delta: 'Do' });
  stream.beginRecovery();
  send('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'out' });
  send('item/agentMessage/delta', { itemId: 'answer', delta: 'ne.' });
  send('item/agentMessage/delta', { itemId: 'next', delta: 'after' });
  await Promise.resolve();
  assert.equal(stream.read().length, 0);
  const history: AppServerTurn[] = [{ id: 'turn', status: 'inProgress', items: [
    prompt('user'), progress('work'), { ...command('cmd'), aggregatedOutput: 'log: out' }, answer] }];
  stream.recover(history);
  stream.finishRecovery(history);
  stream.finishRecovery(history);
  await Promise.resolve();
  const items = stream.read()[0]!.items;
  assert.deepEqual(items.map(item => item.id), ['user', 'work', 'cmd', 'answer', 'next']);
  assert.equal(items[2]?.aggregatedOutput, 'log: out');
  assert.equal(items[3]?.text, 'Done.');
  assert.equal(items[4]?.text, 'after');
  stream.beginRecovery();
  send('item/agentMessage/delta', { itemId: 'next', delta: ' failure' });
  stream.finishRecovery();
  await Promise.resolve();
  assert.equal(stream.read()[0]?.items.at(-1)?.text, 'after failure');
  stream.disconnect();
});

test('background streams isolate hosts, drain abandoned reads, and stop on eviction', async () => {
  const { TurnStreams } = await import('@agent-yard/agent-core');
  const pool = new TurnStreams('remote', { schedule(run) { void Promise.resolve().then(run); return () => {}; } });
  const stream = pool.attach('chat');
  const send = (delta: string, hostId = 'remote', threadId = 'chat') => pool.deliver({
    type: 'mcp-notification', hostId, method: 'item/agentMessage/delta',
    params: { threadId, turnId: 'one', itemId: 'answer', delta },
  });
  const first = {}, second = {};
  stream.beginRecovery(first);
  send('prefix ');
  stream.beginRecovery(second);
  stream.releaseRecovery(second);
  await Promise.resolve();
  assert.equal(stream.read().length, 0);
  stream.releaseRecovery(first);
  stream.leaveView();
  send('wrong host', 'local');
  send('wrong id', 'remote', 'other');
  send('middle');
  await Promise.resolve();
  assert.equal(pool.attach('chat'), stream);
  assert.equal(stream.read()[0]?.items[0]?.text, 'prefix middle');
  pool.evict('chat');
  send('unsubscribed');
  await Promise.resolve();
  assert.equal(stream.read()[0]?.items[0]?.text, 'prefix middle');
});
