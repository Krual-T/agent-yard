import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTerminalAnswerItem, mergeLiveTurns, sectionCollapsed, turnTranscriptBlocks } from '@agent-yard/agent-core';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';

const prompt: AppServerItem = { id: 'prompt', type: 'userMessage' };
const update: AppServerItem = { id: 'notice', type: 'agentMessage', phase: 'final_answer', delivery: 'async', text: 'Still checking.' };
const command: AppServerItem = { id: 'command', type: 'commandExecution', status: 'completed' };
const final: AppServerItem = { id: 'final', type: 'agentMessage', phase: 'final_answer', text: 'Finished.' };

test('a plain async reply stays visible once as a running summary fills in with tool history', () => {
  const summary: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'summary', items: [prompt, update] };
  const full: AppServerTurn = { ...summary, itemsView: 'full', items: [prompt, command, update] };
  for (const turn of [summary, ...mergeLiveTurns([summary], [full]), full]) {
    const { blocks, transcript } = turnTranscriptBlocks(turn.items, true, turn.itemsView === 'summary');
    const visible = blocks.filter(block => !sectionCollapsed(transcript.sections, block.sectionKey));
    assert.deepEqual(visible.flatMap(block => block.kind === 'answer' ? [[block.key, block.displayText]] : []),
      [['notice', 'Still checking.']]);
    assert.equal(transcript.phase, 'working');
    assert.equal(isTerminalAnswerItem(update), false);
    assert.deepEqual(visible.flatMap(block => block.kind === 'activity' && block.live ? [block.after] : []), ['notice']);
    // The summary header and the restored command must stop at the same message.
    const workEnds = blocks.flatMap(block => block.kind === 'activity' && !block.live ? [block.before] : []);
    assert.deepEqual(workEnds, ['notice']);
  }
});

test('async replies separate tool ranges and stay outside collapsed Work without duplicating question cards', () => {
  const question = { ...update, id: 'question', text: 'Proceed?', questions: [{ title: 'Proceed?' }] };
  const followUp = { ...update, id: 'follow-up', text: 'Continuing.', questions: [] };
  const progress = { id: 'progress', type: 'agentMessage', phase: 'commentary', text: 'Reading.' };
  const items = [prompt, question, update, command, followUp, { ...command, id: 'next' }, progress];
  for (const active of [true, false]) {
    const { blocks, transcript } = turnTranscriptBlocks(active ? items : [...items, final], active);
    const visible = blocks.filter(block => !sectionCollapsed(transcript.sections, block.sectionKey));
    const messages = visible.flatMap(block => block.kind === 'answer' || block.kind === 'question'
      ? [`${block.kind}:${block.key}`] : []);
    assert.deepEqual(messages, ['question:question', 'answer:notice', 'answer:follow-up', active ? 'answer:progress' : 'answer:final']);
    const ranges = blocks.flatMap(block => block.kind === 'activity' && block.itemIds
      ? [[block.after, block.itemIds, block.before]] : []);
    assert.deepEqual(ranges, [['notice', ['command'], 'follow-up'], ['follow-up', ['next'], 'progress']]);
  }
});

test('empty async notifications do not create an answer or split tool activity', () => {
  const { blocks } = turnTranscriptBlocks([prompt, command, { ...update, text: '  ' }, { ...command, id: 'next' }], true);
  assert.deepEqual(blocks.flatMap(block => block.kind === 'activity' && block.itemIds ? [block.itemIds] : []),
    [['command', 'next']]);
  assert.ok(!blocks.some(block => block.kind === 'answer' || block.kind === 'question'));
});
