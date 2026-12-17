import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appServerItemRole, displayItemEntries, displayItemRole, isActivity, isDisplayAnswer, isDisplayReadableReply, turnTimeline, turnTranscriptBlocks } from '@agent-yard/agent-core';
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

test('steered is only a marker; pending steering stays keep and accepted steering is a bubble', () => {
  const steered = item('steer', 'steered', { input: 'continue' });
  assert.equal(appServerItemRole(steered), 'keep');
  assert.equal(displayItemRole(steered), 'keep');
  assert.equal(appServerItemRole(item('pending', 'steeringUserMessage', { status: 'pending', input: [{ type: 'text', text: 'later' }] })), 'keep');
  assert.equal(appServerItemRole(item('accepted', 'steeringUserMessage', { status: 'received', input: [{ type: 'text', text: 'now' }] })), 'bubble');
  assert.equal(appServerItemRole(item('empty-steer', 'steeringUserMessage', { status: 'received', input: [] })), 'keep');
});

test('hook feedback is a visible bubble and empty hook fragments produce no row', () => {
  const hook = item('hook', 'hookPrompt', { fragments: [{ text: 'hook says' }, { text: 'fix lint' }] });
  assert.equal(appServerItemRole(hook), 'bubble');
  assert.equal(appServerItemRole(item('empty-hook', 'hookPrompt', { fragments: [] })), 'keep');
  const entries = displayItemEntries([item('prompt', 'userMessage'), hook, item('empty-hook', 'hookPrompt', { fragments: [] })]);
  assert.deepEqual(entries.map(entry => [entry.item.id, entry.role, entry.layout, entry.displayText, entry.hidden]), [
    ['prompt', 'bubble', 'start-slice', '', false],
    ['hook', 'bubble', 'start-slice', 'hook says\nfix lint', false],
    ['empty-hook', 'keep', 'keep', '', true],
  ]);
});

test('the first user message ignores tool/delegation keep flags while later ones do not', () => {
  assert.equal(appServerItemRole(item('first', 'userMessage', { isToolOutput: true }), { firstUser: true }), 'bubble');
  assert.equal(appServerItemRole(item('later', 'userMessage', { isToolOutput: true }), { firstUser: false }), 'keep');
  assert.equal(appServerItemRole(item('delegated', 'userMessage', { codexDelegation: 'sub' }), { firstUser: false }), 'keep');
  const entries = displayItemEntries([
    item('first', 'userMessage', { isToolOutput: true }),
    item('command', 'commandExecution', { status: 'completed' }),
    item('second', 'userMessage', { isToolOutput: true }),
  ]);
  assert.deepEqual(entries.map(entry => [entry.item.id, entry.role, entry.layout]), [
    ['first', 'bubble', 'start-slice'],
    ['command', 'work', 'fold'],
    ['second', 'keep', 'keep'],
  ]);
});

test('display roles preserve tools and app-owned items as Work or keep entries', () => {
  assert.equal(displayItemRole(item('command', 'commandExecution', { status: 'completed' })), 'work');
  assert.equal(displayItemRole(item('running-command', 'commandExecution', { status: 'inProgress' })), 'work');
  assert.equal(displayItemRole(item('reasoning', 'reasoning', { summary: ['Thinking'] })), 'work');
  assert.equal(displayItemRole(item('app', 'mcpToolCall', { mcpAppResourceUri: 'ui://fixture/app' })), 'keep');
  assert.equal(displayItemRole(item('tool', 'mcpToolCall', { server: 'fixture', tool: 'read' })), 'work');
  // Host retention alone does not make an MCP call keep in the webview transcript.
  assert.equal(displayItemRole(item('host-only', 'mcpToolCall', {
    server: 'codex_apps', tool: 'slackbot.send_message', appContext: { connectorId: 'connector_openai_threads' },
  })), 'work');
  assert.equal(displayItemRole(item('approval-disabled', 'mcpToolCall', {
    result: { type: 'error', error: 'MCP tool call requires approval, but approval policy is never' },
  })), 'keep');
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
    ['commentary-2', 'fold', 0], ['final', 'readable-reply', 0], ['steer', 'keep', 0],
    ['commentary-3', 'fold', 0],
  ]);
  assert.equal(isDisplayReadableReply(entries[1]!), false);
  assert.equal(isDisplayReadableReply(entries[4]!), true);
});

test('a commentary stream keeps its first readable update and folds later updates with work into one section', () => {
  const blocks = turnTimeline([
    item('prompt', 'userMessage'),
    item('update-1', 'agentMessage', { phase: 'commentary', text: '正在检查文件' }),
    item('command', 'commandExecution', { status: 'completed' }),
    item('update-2', 'agentMessage', { phase: 'commentary', text: '继续执行命令' }),
    item('update-3', 'agentMessage', { phase: 'commentary', text: '准备提交' }),
  ], false);
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'prompt'],
    ['answer', 'update-1'],
    ['activity', 'section:recap:initial'],
    ['activity', 'work:update-1'],
    ['answer', 'update-2'],
    ['answer', 'update-3'],
  ]);
  const header = blocks[2];
  assert.equal(header?.kind === 'activity' && header.headerOnly, true);
  assert.equal(header?.kind === 'activity' && header.sectionHeader, true);
  assert.equal(header?.kind === 'activity' && header.sectionKey, 'recap:initial');
  const work = blocks[3];
  assert.equal(work?.kind === 'activity' && work.sectionKey, 'recap:initial');
  assert.deepEqual(work?.kind === 'activity' && work.itemIds, ['command']);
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
  assert.equal(live.find(entry => entry.item.id === 'c1')?.layout, 'readable-reply');
  assert.equal(live.find(entry => entry.item.id === 'c2')?.layout, 'fold');
  const blocks = turnTimeline(streamingItems, true, false, { streaming: true });
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'prompt'],
    ['answer', 'c1'],
    ['activity', 'work:c1'],
    ['answer', 'c2'],
    ['activity', 'work:c2'],
  ]);
  assert.deepEqual(turnTimeline(streamingItems, true, true, { streaming: true }).map(block => block.kind === 'activity' && block.headerOnly ? 'header' : block.kind),
    ['prompt', 'answer', 'activity', 'answer', 'activity']);

  const completed = [...streamingItems.map(entry => entry.id === 'cmd1' ? { ...entry, status: 'completed' } : entry),
    item('c3', 'agentMessage', { phase: 'commentary', text: '再检查一次。' }),
    item('c4', 'agentMessage', { phase: 'commentary', text: '准备提交。' }),
    item('final', 'agentMessage', { phase: 'final_answer', text: '已经修复并通过测试。' })];
  const done = displayItemEntries(completed, { streaming: false, turnStatus: 'completed' });
  assert.deepEqual(done.filter(entry => entry.layout === 'readable-reply').map(entry => entry.item.id), ['final']);
  assert.deepEqual(done.filter(entry => entry.layout === 'fold').map(entry => entry.item.id), ['c1', 'cmd1', 'c2', 'cmd2', 'c3', 'c4']);
  const finalBlocks = turnTimeline(completed, false, false, { turnStatus: 'completed' });
  assert.deepEqual(finalBlocks.map(block => [block.kind, block.key]), [
    ['prompt', 'prompt'],
    ['activity', 'section:recap:initial'],
    ['answer', 'c1'],
    ['activity', 'work:c1'],
    ['answer', 'c2'],
    ['activity', 'work:c2'],
    ['answer', 'c3'],
    ['answer', 'c4'],
    ['answer', 'final'],
  ]);
  const finalHeader = finalBlocks[1];
  assert.equal(finalHeader?.kind === 'activity' && finalHeader.headerOnly, true);
  const finalAnswer = finalBlocks.at(-1);
  assert.equal(finalAnswer?.kind === 'answer' && finalAnswer.displayText, '已经修复并通过测试。');
  assert.equal(finalAnswer?.kind === 'answer' && finalAnswer.sectionKey, undefined);
});

test('empty or control-only messages classify as work and keep entries are never activity', () => {
  const empty = item('empty', 'agentMessage', { phase: null, text: '<oai-mem-citation>hidden</oai-mem-citation>' });
  assert.equal(displayItemRole(empty), 'work');
  assert.equal(isActivity(empty), true);
  assert.equal(isActivity(item('compaction', 'contextCompaction')), true);
  assert.equal(isActivity(item('reroute', 'modelRerouted')), false);
  assert.equal(isActivity(item('async', 'agentMessage', { phase: 'final_answer', delivery: 'async', text: 'Later' })), false);
  assert.equal(isActivity(item('running', 'commandExecution', { status: 'inProgress' })), true);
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
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'prompt'],
    ['activity', 'section:recap:initial'],
    ['answer', 'm1'],
    ['activity', 'work:m1'],
    ['answer', 'm2'],
    ['activity', 'work:m2'],
    ['answer', 'm3'],
  ]);
  const header = blocks[1];
  assert.equal(header?.kind === 'activity' && header.headerOnly, true);
  assert.equal(header?.kind === 'activity' && header.sectionKey, 'recap:initial');
  const last = blocks.at(-1);
  assert.equal(last?.kind === 'answer' && last.displayText, '问题已修复并验证完成。');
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

  // A Host-hidden silent final must not become a readable reply that folds
  // the preceding commentary into Work.
  const withCommentary: AppServerItem[] = [
    item('prompt', 'userMessage', { content: [{ type: 'text', text: '巡检' }] }),
    item('progress', 'agentMessage', { phase: 'commentary',
      text: '<heartbeat><decision>NOTIFY</decision><message>正在检查磁盘。</message></heartbeat>' }),
    item('quiet', 'agentMessage', { phase: 'final_answer', text: 'DONT_NOTIFY' }),
  ];
  const blocks = turnTranscriptBlocks(withCommentary, false, false, {
    turnStatus: 'completed', automationKind: 'heartbeat',
  }).blocks;
  assert.deepEqual(blocks.map(block => [block.kind, block.key]), [
    ['prompt', 'prompt'],
    ['answer', 'progress'],
  ]);
});
