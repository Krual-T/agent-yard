import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createThreadState, mergeSnapshot, mergeItemsPage, replayAfterSnapshot, applyEvent, activeTurn, itemText, itemOutput, outputTruncated, visibleTurnIds, OUTPUT_LIMIT } from '../public/state.mjs';

const event = (method, params = {}, seq) => ({ method, params: { threadId: 'thread', turnId: 'turn', ...params }, ...(seq === undefined ? {} : { seq }) });
const item = state => state.turns.get('turn').items.get('answer');

test('a final delta is present even when completion has no replacement text', () => {
  const state = createThreadState('thread');
  applyEvent(state, event('turn/started', { turn: { id: 'turn', status: 'inProgress', items: [] } }));
  applyEvent(state, event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '' } }));
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '已经完成' }));
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '。' }));
  applyEvent(state, event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }));
  assert.equal(itemText(item(state)), '已经完成。');
  assert.equal(activeTurn(state), null);
});

test('stable item IDs merge final text and ignore late deltas and start receipts', () => {
  const state = createThreadState('thread');
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '部分' }));
  applyEvent(state, event('item/completed', { item: { id: 'answer', type: 'agentMessage', text: '完整答案' } }));
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '重复' }));
  applyEvent(state, event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '' } }));
  applyEvent(state, event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }));
  applyEvent(state, event('turn/started', { turn: { id: 'turn', status: 'inProgress', items: [] } }));
  assert.equal(itemText(item(state)), '完整答案');
  assert.equal(state.turns.get('turn').order.length, 1);
  assert.equal(activeTurn(state), null);
});

test('an active snapshot freezes overlapping item deltas while new items still stream', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { thread: { id: 'thread' }, turns: [{ id: 'turn', status: 'inProgress', items: [{ id: 'answer', type: 'agentMessage', text: '已恢复' }] }] });
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '已恢复' }));
  applyEvent(state, event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '' } }));
  assert.equal(itemText(item(state)), '已恢复');
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'new', delta: '新消息' }));
  assert.equal(itemText(state.turns.get('turn').items.get('new')), '新消息');
  applyEvent(state, event('item/completed', { item: { id: 'answer', type: 'agentMessage', text: '已恢复，最终完成。' } }));
  assert.equal(itemText(item(state)), '已恢复，最终完成。');
});

test('snapshot replay uses the response cursor and keeps terminal turn state', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'completed', items: [{ id: 'answer', type: 'agentMessage', text: '完成' }] }] });
  replayAfterSnapshot(state, [
    event('item/agentMessage/delta', { itemId: 'stale', delta: '过期' }, 10),
    event('turn/started', { turn: { id: 'next', status: 'inProgress', items: [] } }, 12),
    event('item/agentMessage/delta', { turnId: 'next', itemId: 'fresh', delta: '继续' }, 13),
  ], 11);
  assert.equal(state.turns.get('turn').items.has('stale'), false);
  assert.equal(activeTurn(state).id, 'next');
  assert.equal(itemText(state.turns.get('next').items.get('fresh')), '继续');
});

test('terminal events at or before the cursor finish an older in-progress snapshot', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'inProgress', items: [{ id: 'answer', type: 'agentMessage', text: '较早快照' }] }] });
  replayAfterSnapshot(state, [
    event('item/agentMessage/delta', { itemId: 'answer', delta: '重叠内容' }, 20),
    event('item/completed', { item: { id: 'answer', type: 'agentMessage', text: '完整结果' } }, 21),
    event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }, 22),
  ], 25);
  assert.equal(itemText(item(state)), '完整结果');
  assert.equal(activeTurn(state), null);
});

test('older turn pages do not overwrite live items, requests, or their order', () => {
  const state = createThreadState('thread');
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '正在执行' }));
  applyEvent(state, { method: 'workbench/request', params: { id: 'approval', method: 'item/commandExecution/requestApproval', params: { threadId: 'thread' } } });
  mergeSnapshot(state, {
    turns: [
      { id: 'old', status: 'completed', items: [] },
      { id: 'turn', status: 'inProgress', items: [{ id: 'answer', type: 'agentMessage', text: '过期内容' }] },
    ], requests: [], nextCursor: 'older',
  }, { prepend: true });
  assert.deepEqual(state.order, ['old', 'turn']);
  assert.equal(itemText(item(state)), '正在执行');
  assert.equal(state.requests.size, 1);
  assert.equal(state.nextCursor, 'older');
});

test('tool output stays bounded in state and completed output retains its full-output affordance', () => {
  const state = createThreadState('thread');
  const large = 'x'.repeat(OUTPUT_LIMIT * 3) + '末尾';
  applyEvent(state, event('item/commandExecution/outputDelta', { itemId: 'command', delta: large }));
  const command = state.turns.get('turn').items.get('command');
  assert.equal(itemOutput(command), large.slice(-OUTPUT_LIMIT));
  assert.equal(outputTruncated(command), true);
  applyEvent(state, event('item/completed', { item: { id: 'command', type: 'commandExecution', aggregatedOutput: large, status: 'completed' } }));
  assert.equal(command.aggregatedOutput, undefined);
  assert.equal(itemOutput(command).length, OUTPUT_LIMIT);
  applyEvent(state, event('item/completed', { item: { id: 'command', type: 'commandExecution', aggregatedOutput: '服务器截尾', outputTruncated: true } }));
  assert.equal(outputTruncated(command), true);
});

test('structured function output keeps text and avoids retaining embedded media data', () => {
  const state = createThreadState('thread');
  applyEvent(state, event('item/completed', { item: { id: 'tool', type: 'functionCallOutput', name: 'inspect', output: [{ type: 'input_text', text: '结果' }, { type: 'input_image', image_url: 'data:long-private-payload' }] } }));
  const result = state.turns.get('turn').items.get('tool');
  assert.equal(itemOutput(result), '结果\n[图片结果]');
  assert.equal(result.output, undefined);
});

test('server requests restore and resolve by request ID without accepting another thread', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [], requests: [{ id: 42, method: 'item/tool/requestUserInput', params: { threadId: 'thread' } }] });
  assert.equal(state.requests.size, 1);
  applyEvent(state, event('serverRequest/resolved', { requestId: 42 }));
  assert.equal(state.requests.size, 0);
  const changed = applyEvent(state, event('item/agentMessage/delta', { threadId: 'other', itemId: 'foreign', delta: '其他会话' }));
  assert.equal(changed, false);
  assert.equal(state.turns.size, 0);
});

test('a paged item list filters adjacent turns and preserves live item text', () => {
  const state = createThreadState('thread');
  applyEvent(state, event('item/agentMessage/delta', { itemId: 'answer', delta: '实时内容' }));
  mergeItemsPage(state, 'turn', { items: [
    { turnId: 'previous', item: { id: 'foreign', type: 'agentMessage', text: '另一轮' } },
    { turnId: 'turn', item: { id: 'old', type: 'commandExecution', aggregatedOutput: '历史', status: 'completed' }, completedAtMs: 10 },
    { turnId: 'turn', item: { id: 'answer', type: 'agentMessage', text: '旧快照' } },
  ], nextCursor: 'more-items' }, { prepend: true });
  assert.equal(state.turns.get('turn').items.has('foreign'), false);
  assert.equal(itemText(item(state)), '实时内容');
  assert.deepEqual(state.turns.get('turn').order, ['old', 'answer']);
  assert.equal(state.turns.get('turn').itemNextCursor, 'more-items');
});

test('initial server item cursors are available for paging a large single turn', () => {
  const state = createThreadState('thread');
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'completed', itemsView: 'summary', itemsNextCursor: 'before-last-60', items: [{ id: 'answer', type: 'agentMessage', text: '最新结果' }] }] });
  assert.equal(state.turns.get('turn').itemNextCursor, 'before-last-60');
  assert.equal(state.turns.get('turn').itemPagesLoaded, true);
});

test('large event fixtures keep the render window and tool output bounded', context => {
  const state = createThreadState('thread');
  const started = performance.now();
  for (let index = 0; index < 2_000; index++) {
    applyEvent(state, event('turn/completed', { turn: { id: `history-${index}`, status: 'completed', items: [] } }));
  }
  for (let index = 0; index < 50_000; index++) {
    applyEvent(state, event('item/commandExecution/outputDelta', { itemId: 'command', delta: `输出 ${index}\n` }));
  }
  const tail = itemOutput(state.turns.get('turn').items.get('command'));
  assert.equal(tail.length, OUTPUT_LIMIT);
  assert.ok(tail.endsWith('输出 49999\n'));
  assert.equal(visibleTurnIds(state, state.order.length - 24).length, 24);
  assert.equal(new Set(state.order).size, state.order.length);
  context.diagnostic(`2,000 turns + 50,000 output events: ${(performance.now() - started).toFixed(1)} ms`);
});
