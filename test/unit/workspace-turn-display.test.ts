import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appServerItemRole, displayItemEntries, displayItemRole, isActivity, isDisplayAnswer, isDisplayReadableReply, turnTimeline } from '@agent-yard/agent-core';
import { notificationStateItem, retainedStateItem } from '../../packages/agent-core/src/conversation/turn-state-events.ts';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });

test('display roles follow the App distinction between commentary, final and persistent replies', () => {
  assert.equal(displayItemRole(item('commentary', 'agentMessage', { phase: 'commentary', text: 'Checking files' })), 'commentary');
  assert.equal(displayItemRole(item('final', 'agentMessage', { phase: 'final_answer', text: 'Done' })), 'final');
  assert.equal(displayItemRole(item('partial', 'agentMessage', { phase: 'partial_answer', text: 'Partial answer' })), 'final');
  assert.equal(displayItemRole(item('legacy', 'agentMessage', { phase: null, text: 'Legacy answer' })), 'final');
  assert.equal(displayItemRole(item('empty-commentary', 'agentMessage', { phase: 'commentary', text: '' })), 'keep');
  assert.equal(displayItemRole(item('async', 'agentMessage', { phase: 'final_answer', delivery: 'async', text: 'Notify me' })), 'keep');
  assert.equal(isDisplayAnswer(item('final', 'agentMessage', { phase: 'final_answer', text: 'Done' })), true);
  assert.equal(isDisplayAnswer(item('partial', 'agentMessage', { phase: 'partial_answer', text: 'Partial answer' })), false);
  assert.equal(isDisplayAnswer(item('async', 'agentMessage', { phase: 'final_answer', delivery: 'async', text: 'Notify me' })), false);
  assert.equal(isActivity(item('async', 'agentMessage', { phase: 'final_answer', delivery: 'async', text: 'Notify me' })), false);
});

test('keeps the App raw steered role until item-slot projection', () => {
  const steered = item('steer', 'steered', { input: 'continue' });
  assert.equal(appServerItemRole(steered), 'keep');
  assert.equal(displayItemRole(steered), 'bubble');
});

test('display roles preserve tools and app-owned items as Work or keep entries', () => {
  assert.equal(displayItemRole(item('command', 'commandExecution', { status: 'completed' })), 'work');
  assert.equal(displayItemRole(item('running-command', 'commandExecution', { status: 'inProgress' })), 'keep');
  assert.equal(displayItemRole(item('reasoning', 'reasoning', { summary: ['Thinking'] })), 'work');
  assert.equal(displayItemRole(item('app', 'mcpToolCall', { mcpAppResourceUri: 'ui://fixture/app' })), 'keep');
  assert.equal(displayItemRole(item('tool', 'mcpToolCall', { server: 'fixture', tool: 'read' })), 'work');
  assert.equal(displayItemRole(item('unknown', 'futureItem')), 'keep');
});

test('retains the App state item set during summary/live reconciliation', () => {
  assert.equal(retainedStateItem(item('error', 'error')),
    true);
  assert.equal(retainedStateItem(item('review-mode', 'enteredReviewMode')),
    true);
  assert.equal(notificationStateItem(item('reroute', 'modelRerouted')),
    true);
  assert.equal(notificationStateItem(item('command', 'commandExecution')),
    false);
});

test('display entries preserve App item-slot slices and readable replies', () => {
  const entries = displayItemEntries([
    item('prompt', 'userMessage'),
    item('commentary-1', 'agentMessage', { phase: 'commentary', text: 'First update' }),
    item('command', 'commandExecution', { status: 'completed' }),
    item('commentary-2', 'agentMessage', { phase: 'commentary', text: 'Second update' }),
    item('final', 'agentMessage', { phase: 'final_answer', text: 'Done' }),
    item('steer', 'steered'),
    item('commentary-3', 'agentMessage', { phase: 'commentary', text: 'Follow-up' }),
  ]);
  assert.deepEqual(entries.map(entry => [entry.item.id, entry.layout, entry.sliceIndex]), [
    ['prompt', 'start-slice', 0], ['commentary-1', 'fold', 0], ['command', 'fold', 0],
    ['commentary-2', 'fold', 0], ['final', 'readable-reply', 0], ['steer', 'start-slice', 1],
    ['commentary-3', 'readable-reply', 1],
  ]);
  assert.equal(isDisplayReadableReply(entries[1]!), false);
  assert.equal(isDisplayReadableReply(entries[4]!), true);
});

test('a commentary stream creates one readable reply and one folded Work range per prompt slice', () => {
  const blocks = turnTimeline([
    item('prompt', 'userMessage'),
    item('update-1', 'agentMessage', { phase: 'commentary', text: '正在检查文件' }),
    item('command', 'commandExecution', { status: 'completed' }),
    item('update-2', 'agentMessage', { phase: 'commentary', text: '继续执行命令' }),
    item('update-3', 'agentMessage', { phase: 'commentary', text: '准备提交' }),
  ], false);
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'activity', 'answer']);
  assert.equal(blocks.at(-1)?.kind, 'answer');
});

test('DeepSeek commentary stream folds into a single Work section and keeps only the final answer', () => {
  const streamingItems: AppServerItem[] = [
    item('prompt', 'userMessage', { content: [{ type: 'text', text: '修复这个 bug' }] }),
    item('c1', 'agentMessage', { phase: 'commentary', text: '先查看相关文件。' }),
    item('cmd1', 'commandExecution', { status: 'inProgress', command: 'rg foo' }),
    item('c2', 'agentMessage', { phase: 'commentary', text: '正在运行测试。' }),
    item('cmd2', 'commandExecution', { status: 'completed', command: 'npm test' }),
  ];
  const live = displayItemEntries(streamingItems, { streaming: true });
  assert.equal(live.find(entry => entry.item.id === 'c1')?.layout, 'fold');
  assert.equal(live.find(entry => entry.item.id === 'c2')?.layout, 'readable-reply');
  const blocks = turnTimeline(streamingItems, true, false, { streaming: true });
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'activity', 'answer']);

  const completed = [...streamingItems.map(entry => entry.id === 'cmd1' ? { ...entry, status: 'completed' } : entry),
    item('c3', 'agentMessage', { phase: 'commentary', text: '再检查一次。' }),
    item('c4', 'agentMessage', { phase: 'commentary', text: '准备提交。' }),
    item('final', 'agentMessage', { phase: 'final_answer', text: '已经修复并通过测试。' })];
  const done = displayItemEntries(completed, { streaming: false, turnStatus: 'completed' });
  assert.deepEqual(done.filter(entry => entry.layout === 'readable-reply').map(entry => entry.item.id), ['final']);
  assert.deepEqual(done.filter(entry => entry.layout === 'fold').map(entry => entry.item.id), ['c1', 'cmd1', 'c2', 'cmd2', 'c3', 'c4']);
  const finalBlocks = turnTimeline(completed, false, false, { turnStatus: 'completed' });
  assert.deepEqual(finalBlocks.map(block => block.kind), ['prompt', 'activity', 'answer']);
  const finalAnswer = finalBlocks.at(-1);
  assert.equal(finalAnswer?.kind === 'answer' && finalAnswer.displayText, '已经修复并通过测试。');
});

test('empty or control-only messages classify as work and keep entries are never activity', () => {
  const empty = item('empty', 'agentMessage', { phase: null, text: '<oai-mem-citation>hidden</oai-mem-citation>' });
  assert.equal(displayItemRole(empty), 'work');
  assert.equal(isActivity(empty), true);
  assert.equal(isActivity(item('compaction', 'contextCompaction')), false);
  assert.equal(isActivity(item('reroute', 'modelRerouted')), false);
  assert.equal(isActivity(item('async', 'agentMessage', { phase: 'final_answer', delivery: 'async', text: 'Later' })), false);
  assert.equal(isActivity(item('running', 'commandExecution', { status: 'inProgress' })), false);
  const entries = displayItemEntries([item('prompt', 'userMessage'),
    item('empty', 'agentMessage', { phase: null, text: '<oai-mem-citation>hidden</oai-mem-citation>' }), empty].slice(0, 2));
  assert.deepEqual(entries.map(entry => entry.layout), ['start-slice', 'fold']);
});

test('copy and navigation consume normalized text', async () => {
  const { formatThreadMarkdown } = await import('../../packages/web-ui/src/features/sidebar/thread-copy.ts');
  const { turnMessageMarkers } = await import('../../packages/web-ui/src/features/messages/message-navigation-history.ts');
  const fixture: AppServerTurn = {
    id: 'turn-1', status: 'completed', items: [
      item('prompt', 'userMessage', { content: [{ type: 'text', text: '问题' }] }),
      item('reply', 'agentMessage', { phase: 'final_answer',
        text: '<oai-mem-citation>internal</oai-mem-citation>\n真正的回答' }),
    ],
  };
  const markdown = formatThreadMarkdown('标题', [fixture]);
  const markers = turnMessageMarkers(fixture);
  assert.equal(markdown.includes('oai-mem-citation'), false);
  assert.equal(markers[0]?.response, '真正的回答');
});

test('real DeepSeek phase-null intermediate updates fold like commentary and keep only the latest reply', () => {
  const sequence: AppServerItem[] = [
    item('prompt', 'userMessage', { content: [{ type: 'text', text: '排查线上报错' }] }),
    item('m1', 'agentMessage', { phase: null, text: '我先查下日志。' }),
    item('cmd1', 'commandExecution', { status: 'completed', command: 'rg error' }),
    item('m2', 'agentMessage', { phase: null, text: '看到异常堆栈了，正在检查调用链。' }),
    item('cmd2', 'commandExecution', { status: 'completed', command: 'git log -n 5' }),
    item('m3', 'agentMessage', { phase: null, text: '问题已修复并验证完成。' }),
  ];
  const entries = displayItemEntries(sequence, { streaming: false, turnStatus: 'completed' });
  assert.deepEqual(entries.map(entry => [entry.item.id, entry.layout]), [
    ['prompt', 'start-slice'],
    ['m1', 'fold'],
    ['cmd1', 'fold'],
    ['m2', 'fold'],
    ['cmd2', 'fold'],
    ['m3', 'readable-reply'],
  ]);
  const blocks = turnTimeline(sequence, false, false, { turnStatus: 'completed' }, entries);
  assert.deepEqual(blocks.map(block => block.kind), ['prompt', 'activity', 'answer']);
  assert.equal(blocks[2]?.kind === 'answer' && blocks[2].displayText, '问题已修复并验证完成。');
});

test('heartbeat NOTIFY surfaces notificationMessage while empty DONT_NOTIFY stays hidden', () => {
  const items: AppServerItem[] = [
    item('prompt', 'userMessage', { content: [{ type: 'text', text: '巡检' }] }),
    item('notify', 'agentMessage', {
      phase: 'final_answer',
      text: '<heartbeat><decision>NOTIFY</decision><message>磁盘使用率超过 90%</message></heartbeat>',
    }),
  ];
  const notifyEntries = displayItemEntries(items, { turnStatus: 'completed', automationKind: 'heartbeat' });
  assert.equal(notifyEntries[1]?.hidden, false);
  assert.equal(notifyEntries[1]?.displayText, '磁盘使用率超过 90%');
  assert.equal(isDisplayReadableReply(notifyEntries[1]!), true);
  assert.deepEqual(turnTimeline(items, false, false, { turnStatus: 'completed', automationKind: 'heartbeat' }, notifyEntries).map(b => b.kind),
    ['prompt', 'answer']);

  const quietItems: AppServerItem[] = [
    item('prompt', 'userMessage', { content: [{ type: 'text', text: '巡检' }] }),
    item('quiet', 'agentMessage', { phase: 'final_answer', text: 'DONT_NOTIFY' }),
  ];
  const quietEntries = displayItemEntries(quietItems, { turnStatus: 'completed', automationKind: 'heartbeat' });
  assert.equal(quietEntries[1]?.hidden, true);
  assert.equal(isDisplayReadableReply(quietEntries[1]!), false);
});
