import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asyncQuestions, mergeLiveTurns, questionReplies, questionReplyText, TurnStream } from '@agent-yard/agent-core';
import type { AppServerTurn } from '@agent-yard/protocol';

test('async questions retain the original composite IDs and optional freeform choices', () => {
  assert.deepEqual(asyncQuestions({ id: 'call-one', type: 'agentMessage', delivery: 'async', questions: [
    { title: 'Continue?', options: ['Yes', 'Wait'] }, { title: 'Any constraints?' },
  ] }), [
    { id: '["request_user_input_async","call-one",0]', title: 'Continue?', options: ['Yes', 'Wait'] },
    { id: '["request_user_input_async","call-one",1]', title: 'Any constraints?', options: [] },
  ]);
});

test('the original reply envelope survives history and accepted steering without exposing protocol tags', () => {
  const replies = [{ questionItemId: '["request_user_input_async","call-one",0]', question: 'Continue?', answer: 'Yes' }];
  const text = questionReplyText(replies);
  const content = [{ type: 'text', text }];
  assert.deepEqual(questionReplies({ id: 'reply', type: 'userMessage', content }), replies);
  assert.deepEqual(questionReplies({ id: 'reply', type: 'steeringUserMessage', status: 'accepted', input: content }), replies);
  assert.deepEqual(questionReplies({ id: 'reply', type: 'steeringUserMessage', status: 'pending', input: content }), []);
  assert.deepEqual(questionReplies({ id: 'reply', type: 'userMessage', content: [{ type: 'text', text:
    '<send_user_message_question_reply>' + JSON.stringify(replies[0]) + '</send_user_message_question_reply>' }] }), replies);
  assert.deepEqual(questionReplies({ id: 'reply', type: 'userMessage', content: [{ type: 'text', text: 'Ordinary text' }] }), []);
  assert.deepEqual(questionReplies({ id: 'reply', type: 'userMessage', content: [{ type: 'text', text:
    '<send_user_message_question_reply>invalid</send_user_message_question_reply>' }] }), []);
});

test('multiple Chinese responses retain exact option text and their source IDs across history', () => {
  const source = { id: '原问题-"一"', type: 'agentMessage', questions: [
    { title: '是否继续？', options: ['是', '保持'] }, { title: '补充说明？' },
  ] };
  const questions = asyncQuestions(source);
  const replies = questions.map((question, index) => ({ questionItemId: question.id, question: question.title,
    answer: index ? '中文输入\n保留第二行和 "引号"' : '是' }));
  assert.notEqual(questions[0]?.id, questions[1]?.id);
  assert.deepEqual(JSON.parse(questions[0]!.id), ['request_user_input_async', source.id, 0]);
  assert.deepEqual(questionReplies({ id: 'history', type: 'userMessage',
    content: [{ type: 'text', text: questionReplyText(replies) }] }), replies);
  assert.deepEqual(questionReplies({ id: 'pending', type: 'steeringUserMessage', status: 'rejected',
    input: [{ type: 'text', text: questionReplyText(replies) }] }), []);
});

test('a sparse completion keeps the observed question and its answer together across history refreshes', async context => {
  const prompt = { id: 'prompt', type: 'userMessage', content: [{ type: 'text', text: 'Check' }] };
  const ask = { id: 'ask', type: 'agentMessage', delivery: 'async', questions: [{ title: 'Continue?' }] };
  const answer = { questionItemId: asyncQuestions(ask)[0]!.id, question: 'Continue?', answer: 'Yes' };
  const receipt = { id: 'reply', type: 'userMessage', content: [{ type: 'text', text: questionReplyText([answer]) }] };
  const final = { id: 'final', type: 'agentMessage', phase: 'final_answer', text: 'Done' };
  const live: AppServerTurn = { id: 'turn', status: 'inProgress', itemsView: 'full', items: [
    prompt, ask, { id: 'tool', type: 'commandExecution' }, receipt, final,
  ] };
  const summary: AppServerTurn = { id: live.id, status: 'completed', itemsView: 'summary', items: [prompt, final] };
  const stream = new TurnStream('thread');
  stream.connect();
  context.after(() => stream.disconnect());
  stream.recover([live]);
  await Promise.resolve();
  for (const saved of [summary, summary, { ...summary, items: [prompt, receipt, final] }]) {
    stream.recover([saved]);
    await Promise.resolve();
    const items = mergeLiveTurns([saved], stream.read())[0]!.items;
    assert.deepEqual(items.map(item => item.id), ['prompt', 'ask', 'reply', 'final']);
    assert.deepEqual(items.flatMap(questionReplies), [answer]);
  }
  const full: AppServerTurn = { ...summary, itemsView: 'full', items: [prompt, ask, final] };
  assert.deepEqual(mergeLiveTurns([full], stream.read())[0]!.items, full.items);
});

test('a summary only recovers valid replies, leaving a same-title sibling unanswered', () => {
  const ask = { id: 'ask', type: 'agentMessage', delivery: 'async', questions: [{ title: 'Go?' }, { title: 'Go?' }] };
  const [first, second] = asyncQuestions(ask);
  const reply = { questionItemId: first!.id, question: 'Go?', answer: 'Yes' };
  const text = (id: string, value: string) => ({ id, type: 'userMessage', content: [{ type: 'text', text: value }] });
  const summary: AppServerTurn = { id: 'turn', status: 'completed', itemsView: 'summary', items: [] };
  const [merged] = mergeLiveTurns([summary], [{ ...summary, itemsView: 'full', items: [
    ask, text('ordinary', 'Yes'), text('invalid', '<send_user_message_question_reply>bad</send_user_message_question_reply>'),
    text('reply', questionReplyText([reply])),
  ] }]);
  assert.deepEqual(merged!.items.map(item => item.id), ['ask', 'reply']);
  const answered = new Set(merged!.items.flatMap(questionReplies).map(item => item.questionItemId));
  assert.deepEqual(merged!.items.flatMap(asyncQuestions).filter(q => !answered.has(q.id)), [second]);
});
