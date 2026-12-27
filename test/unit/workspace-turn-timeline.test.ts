import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityRange, buildTurnTranscriptRows, foldTurnPrompts, sectionCollapsed, turnTimeline, turnTranscriptBlocks } from '@agent-yard/agent-core';
import { connectTurnStream } from '../../packages/web-ui/src/features/tools/turn-stream-runtime.ts';
import { mergeLiveTurns, TurnStream } from '@agent-yard/agent-core';
import { isActivity } from '@agent-yard/agent-core';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';

const prompt = (id: string): AppServerItem => ({ id, type: 'userMessage' });
const progress = (id: string): AppServerItem => ({ id, type: 'agentMessage', phase: 'commentary', text: id });
const command = (id: string): AppServerItem => ({ id, type: 'commandExecution' });
const answer = { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Done.' };

test('partial answers and commentary fold into one recap section while the final answer stays top-level', () => {
  const partial = { id: 'partial', type: 'agentMessage', phase: 'partial_answer', text: 'An answer before the tool resumes.' };
  assert.equal(isActivity(partial), false);
  const blocks = turnTimeline([prompt('first'), partial, progress('checking'), answer], true);
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'first'],
    ['activity', 'section:recap:initial'],
    ['answer', 'partial'],
    ['answer', 'checking'],
    ['answer', 'answer'],
  ]);
  const header = blocks[1];
  assert.equal(header?.kind === 'activity' && header.headerOnly, true);
  assert.equal(header?.kind === 'activity' && header.sectionKey, 'recap:initial');
  for (const block of blocks.slice(2, 4)) {
    assert.equal(block.kind === 'answer' && block.sectionKey, 'recap:initial');
  }
  assert.equal(blocks.at(-1)?.kind === 'answer' && blocks.at(-1)!.sectionKey, undefined);
  assert.equal(blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true).length, 0,
    'a streaming final answer carries the live state; no empty Work container is appended');
});

test('follow-ups keep activity at its actual position and share one recap section', () => {
  const items = [prompt('first'), progress('before'), command('command-before'), prompt('follow-up'),
    progress('after'), command('command-after'), answer];
  const blocks = turnTimeline(items, false);
  const body = blocks.filter(block => !(block.kind === 'activity' && block.headerOnly));
  assert.deepEqual(body.map(block => block.kind), ['prompt', 'answer', 'activity', 'prompt', 'answer', 'activity', 'answer']);
  const work = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(work.map(block => block.kind === 'activity'
    ? activityRange(items, block.after, block.before).map(item => item.id) : []),
    [['command-before'], ['command-after']]);
  assert.deepEqual(work.map(block => block.kind === 'activity' && block.itemIds),
    [['command-before'], ['command-after']]);
  const headers = blocks.filter(block => block.kind === 'activity' && block.headerOnly === true);
  assert.deepEqual(headers.map(block => block.kind === 'activity' && block.sectionKey), ['recap:initial']);
  assert.ok(blocks.indexOf(headers[0]!) < blocks.indexOf(work[0]!), 'the section header precedes its first body row');

  const extended = turnTimeline([...items.slice(0, -1), prompt('second-follow-up')], true);
  const findWork = (timeline: typeof blocks) => timeline.find(
    block => block.kind === 'activity' && block.headerOnly !== true && block.sectionKey === 'recap:initial');
  assert.equal(findWork(extended)?.key, findWork(blocks)?.key, 'Streaming appends preserve the existing Work identity.');
  assert.equal(extended.find(block => block.kind === 'activity' && block.live)?.key, 'work:live');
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

test('saved summaries expose a Work disclosure header and the full read restores ordered ranges', () => {
  const summary = [prompt('first'), prompt('follow-up'), answer];
  const full = [summary[0]!, command('before'), summary[1]!, command('after'), answer];
  const compact = turnTimeline(summary, false, true);
  assert.deepEqual(compact.map(block => [block.kind, block.key]), [
    ['prompt', 'first'],
    ['prompt', 'follow-up'],
    ['activity', 'section:disclosure'],
    ['answer', 'answer'],
  ]);
  const header = compact[2];
  assert.equal(header?.kind === 'activity' && header.headerOnly, true);
  assert.equal(header?.kind === 'activity' && header.sectionHeader, true);
  assert.equal(header?.kind === 'activity' && header.sectionReserved, true);

  const restored = turnTimeline(full, false);
  assert.deepEqual(restored.map(block => block.kind === 'activity' && block.headerOnly ? 'header' : block.kind),
    ['prompt', 'header', 'activity', 'prompt', 'activity', 'answer']);
  const work = restored.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(work.map(block => block.kind === 'activity'
    ? [block.itemIds, activityRange(full, block.after, block.before).map(item => item.id)] : []), [
    [['before'], ['before']],
    [['after'], ['after']],
  ]);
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
  const blocks = turnTimeline([prompt('first'), progress('before'), question, command('after'), ...images, answer], true);
  assert.deepEqual(blocks.map(block => block.kind === 'activity' && block.headerOnly ? 'header' : block.kind),
    ['prompt', 'header', 'answer', 'question', 'activity', 'images', 'answer']);
  assert.deepEqual(blocks.flatMap(block => block.kind === 'images' ? block.items.map(item => item.id) : []),
    ['image-one', 'image-two']);
  const questionIndex = blocks.findIndex(block => block.kind === 'question');
  const workIndex = blocks.findIndex(block => block.kind === 'activity' && block.headerOnly !== true);
  const imagesIndex = blocks.findIndex(block => block.kind === 'images');
  assert.ok(questionIndex < workIndex && workIndex < imagesIndex, 'rows stay in original item order');
});

test('settled summaries preserve app frames on both sides of a follow-up until the full saved read', () => {
  const first = prompt('first'), followUp = prompt('follow-up');
  const app = (id: string): AppServerItem => ({ id, type: 'mcpToolCall', server: 'fixture', status: 'completed',
    mcpAppResourceUri: 'ui://fixture/app', result: { content: [] } });
  const saved: AppServerTurn = { id: 'turn', status: 'completed', itemsView: 'summary', items: [first, followUp, answer] };
  const live: AppServerTurn = { ...saved, itemsView: 'full', items: [first, app('app-before'), followUp, app('app-after'), answer] };
  const merged = mergeLiveTurns([saved], [live])[0]!;
  const blocks = turnTimeline(merged.items, false, true);
  assert.deepEqual(blocks.map(block => block.kind === 'activity' && block.headerOnly ? 'header' : block.kind === 'activity' ? 'activity' : block.kind),
    ['prompt', 'header', 'activity', 'prompt', 'activity', 'answer']);
  const ranges = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(ranges.map(range => range.kind === 'activity'
    ? activityRange(merged.items, range.after, range.before).map(item => item.id) : []),
    [['app-before'], ['app-after']]);
  assert.deepEqual(ranges.map(range => range.kind === 'activity' && range.itemIds), [['app-before'], ['app-after']]);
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
    const blocks = turnTimeline(merged.items, status === 'inProgress', true);
    assert.deepEqual(blocks.map(block => block.kind === 'activity' && block.headerOnly
      ? ['header', block.sectionKey]
      : [block.kind, block.key]), [
      ['prompt', 'first'],
      ['answer', 'before'],
      ['prompt', 'next'],
      ['header', 'recap:initial'],
      ['answer', 'checking'],
      ['activity', 'work:checking'],
      ['answer', 'answer'],
    ]);
    assert.equal(blocks.some(block => block.key === 'work:first' || block.key === 'work:next'), false,
      'summaries use section headers instead of duplicate prompt placeholders');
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
  const blocks = turnTimeline(merged.items, true);
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'first'],
    ['activity', 'section:recap:initial'],
    ['answer', 'opening'],
    ['activity', 'work:opening'],
    ['answer', 'answer'],
  ]);
  const work = blocks.find(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(work?.kind === 'activity' && work.itemIds, ['tool']);
  assert.ok(blocks.indexOf(work!) < blocks.findIndex(block => block.kind === 'answer' && block.item.id === 'answer'),
    'a delayed activity read cannot move Work below an already streaming final');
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

test('keep rows with a visual node stay in place and approved reviews disappear', () => {
  const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
  const items: AppServerItem[] = [
    prompt('first'),
    item('app', 'mcpToolCall', { server: 'fixture', status: 'completed', mcpAppResourceUri: 'ui://fixture/app', result: { content: [] } }),
    command('cmd'),
    item('dyn', 'dynamicToolCall', { tool: 'fixture_tool', status: 'completed', success: true }),
    item('img', 'imageView', { path: '/tmp/shot.png' }),
    item('sub', 'subAgentActivity', { agentThreadId: 'agent-1', agentPath: 'a/b', kind: 'started' }),
    item('collab', 'collabAgentToolCall', { senderThreadId: 'thread', tool: 'spawnAgent', status: 'inProgress', receiverThreads: [{ threadId: 'agent-2' }] }),
    item('approved', 'automaticApprovalReview', { status: 'approved' }),
    item('review', 'automaticApprovalReview', { status: 'inProgress' }),
    answer,
  ];
  const blocks = turnTranscriptBlocks(items, false, false, { turnStatus: 'completed' }).blocks;
  const body = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  // Usao.h keeps only the MCP app row; the second role pass folds every other
  // activity unit into Work in a completed turn.
  assert.deepEqual(body.map(block => block.key), ['app', 'work:app']);
  const work = body.find(block => block.key === 'work:app');
  assert.deepEqual(work?.kind === 'activity' ? work.itemIds : [], ['cmd', 'dyn', 'img', 'sub', 'collab', 'review']);
  const appIndex = blocks.findIndex(block => block.key === 'app');
  const headerIndex = blocks.findIndex(block => block.key === 'section:recap:initial');
  const workIndex = blocks.findIndex(block => block.key === 'work:app');
  const answerIndex = blocks.findIndex(block => block.key === 'answer');
  assert.ok(appIndex < headerIndex && headerIndex < workIndex && workIndex < answerIndex,
    'keep rows keep their original positions around the disclosure header and the final answer');
  const app = blocks.find(block => block.key === 'app');
  assert.deepEqual(app?.kind === 'activity' && app.itemIds, ['app']);
  assert.equal(blocks.some(block => block.key === 'approved'), false);
});

test('an active status tail is rendered as a status row instead of an empty live container', () => {
  const blocks = turnTimeline([prompt('first')], true, false, {
    turnStatus: 'inProgress', response: { kind: 'label', status: { kind: 'thinking' } },
  });
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [['prompt', 'first'], ['status', 'response-placeholder']]);
  const status = blocks[1];
  assert.deepEqual(status?.kind === 'status' && status.status, { kind: 'thinking' });
});

test('footer rows render after the response tail', () => {
  const footer = buildTurnTranscriptRows([{
    id: 'footer-app', type: 'mcpToolCall', server: 'fixture', tool: 'app', status: 'completed',
    mcpAppResourceUri: 'ui://fixture/footer', result: { content: [] },
  } as AppServerItem]);
  const blocks = turnTimeline([prompt('first'), command('cmd'), answer], false, false, { turnStatus: 'completed', footer });
  assert.equal(blocks.at(-1)?.kind, 'activity');
  assert.equal(blocks.at(-1)?.key, 'footer-app');
  assert.ok(blocks.findIndex(block => block.key === 'answer') < blocks.length - 1);
});

test('one disclosure section controls all of its body rows and reports its collapsed state', () => {
  const items = [prompt('first'), progress('update'), command('cmd'), answer];
  const projection = turnTranscriptBlocks(items, false, false, { turnStatus: 'completed' });
  const blocks = projection.blocks;
  const header = blocks.find(block => block.kind === 'activity' && block.headerOnly === true);
  assert.equal(header?.kind === 'activity' && header.sectionKey, 'recap:initial');
  assert.equal(header?.kind === 'activity' && header.headerKind, 'disclosure');
  assert.equal(header?.kind === 'activity' && header.sectionCollapsed, true);
  assert.equal(sectionCollapsed(projection.transcript.sections, 'recap:initial'), true);
  const body = blocks.filter(block => block.kind === 'answer' || block.kind === 'activity')
    .filter(block => !(block.kind === 'activity' && block.headerOnly === true))
    .filter(block => block.key !== 'answer');
  assert.ok(body.length > 0);
  assert.ok(body.every(block => block.sectionKey === 'recap:initial'));
});

test('work folded on both sides of a commentary keeps the commentary in place', () => {
  const items = [prompt('first'), command('cmd1'), progress('reply'), command('cmd2')];
  const projection = turnTranscriptBlocks(items, false, false, { turnStatus: 'completed' });
  assert.deepEqual(projection.blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'first'],
    ['activity', 'section:recap:initial'],
    ['activity', 'work:first'],
    ['answer', 'reply'],
    ['activity', 'work:reply'],
  ]);
  const header = projection.blocks[1];
  assert.equal(header?.kind === 'activity' && header.sectionKey, 'recap:initial');
  assert.equal(header?.kind === 'activity' && header.headerOnly, true);
  const work = projection.blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(work.map(block => block.kind === 'activity' && block.sectionKey), ['recap:initial', 'recap:initial']);
  assert.equal(work.map(block => block.key).join(','), 'work:first,work:reply');
  const reply = projection.blocks[3];
  assert.equal(reply?.kind === 'answer' && reply.sectionKey, undefined,
    'the readable commentary is not dragged into the surrounding fold');
});

test('the screenshot turn has one disclosure Work header and folds its image views', () => {
  const images = [1, 2, 3, 4].map(index => ({ id: 'img-' + index, type: 'imageView', path: '/tmp/shot-' + index + '.png' }));
  const blocks = turnTranscriptBlocks([
    prompt('first'), command('cmd'), ...images, answer,
  ], false, false, { turnStatus: 'completed' }).blocks;
  const headers = blocks.filter(block => block.kind === 'activity');
  assert.equal(headers.filter(block => block.kind === 'activity' && block.sectionHeader === true).length, 1);
  assert.equal(headers.filter(block => block.kind === 'activity' && block.ownsWorkHeader === true).length, 0,
    'body rows inside a disclosure section never invent a second Work header');
  const body = blocks.find(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(body?.kind === 'activity' && body.itemIds, ['cmd', 'img-1', 'img-2', 'img-3', 'img-4']);
  assert.equal(body?.kind === 'activity' && body.sectionKey, 'recap:initial');
});

test('hidden dynamic tools and empty searches leave no work block behind', () => {
  const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
  const blocks = turnTranscriptBlocks([
    prompt('first'),
    item('hidden', 'dynamicToolCall', { namespace: 'codex_app', tool: 'update_up_next', status: 'completed' }),
    item('empty-search', 'webSearch', { status: 'completed', query: '   ' }),
    item('thread', 'dynamicToolCall', { namespace: 'codex_app', tool: 'handoff_thread', status: 'completed' }),
  ], false, false, { turnStatus: 'completed' }).blocks;
  const body = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.deepEqual(body.map(block => block.kind === 'activity' && block.itemIds), [['thread']]);
});

test('an active inline work group owns the Work header independently of keep rows', () => {
  const app: AppServerItem = {
    id: 'app', type: 'mcpToolCall', server: 'fixture', tool: 'app', status: 'completed',
    mcpAppResourceUri: 'ui://fixture/app', result: { content: [] },
  };
  const blocks = turnTranscriptBlocks([
    prompt('first'), app, { ...command('cmd'), status: 'inProgress' },
  ], true, false, { turnStatus: 'inProgress' }).blocks;
  const work = blocks.find(block => block.kind === 'activity' && block.ownsWorkHeader === true);
  assert.deepEqual(work?.kind === 'activity' && work.itemIds, ['cmd']);
  assert.ok(work?.kind === 'activity' && work.key.startsWith('work:'));
  const appBlock = blocks.find(block => block.kind === 'activity' && block.key === 'app');
  assert.equal(appBlock?.kind === 'activity' && appBlock.ownsWorkHeader, undefined,
    'a keep row must not take the Work header away from the active work group');
});

test('a live working turn with multiple work items stays inline instead of collapsing behind a disclosure header', () => {
  const projection = turnTranscriptBlocks([
    prompt('first'),
    { id: 'reason-1', type: 'reasoning', summary: ['Inspecting files'] },
    { ...command('cmd-1'), status: 'completed' },
    { ...command('cmd-2'), status: 'inProgress' },
  ], true, false, { turnStatus: 'inProgress' });
  assert.equal(projection.transcript.sections.get('recap:initial')?.kind, 'inline');
  assert.equal(sectionCollapsed(projection.transcript.sections, 'recap:initial'), false);
  assert.equal(
    projection.blocks.some(block => block.kind === 'activity' && block.headerOnly === true && block.headerKind === 'disclosure'),
    false,
    'live working turns must not emit a collapsed disclosure header that hides in-flight work',
  );
  const work = projection.blocks.find(block => block.kind === 'activity' && block.headerOnly !== true);
  assert.equal(work?.kind === 'activity' && work.ownsWorkHeader, true);
  assert.deepEqual(work?.kind === 'activity' && work.itemIds, ['reason-1', 'cmd-1', 'cmd-2']);
});
