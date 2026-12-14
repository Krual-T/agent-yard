import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PendingMessagesStore, reduceMessage, reduceMessages, type MessageState } from '@agent-yard/agent-core';

const initial: MessageState = { id: 'm1', delivery: 'preparing', turnId: undefined, updatedAt: 1 };

test('message delivery advances from preparing to queued to accepted', () => {
  let current = initial;
  current = reduceMessage(current, { type: 'queue', id: 'm1', at: 2 })!;
  current = reduceMessage(current, { type: 'accepted', id: 'm1', turnId: 't1', at: 3 })!;
  assert.deepEqual(current, { ...initial, delivery: 'accepted', turnId: 't1', updatedAt: 3 });
});

test('cancelled messages cannot be resurrected by a late backend acknowledgement', () => {
  const cancelled = reduceMessage(initial, { type: 'cancel', id: 'm1', at: 2 })!;
  const late = reduceMessage(cancelled, { type: 'accepted', id: 'm1', turnId: 't1', at: 3 });
  assert.deepEqual(late, cancelled);
});

test('rejected messages remain terminal after retry or duplicate events', () => {
  const rejected = reduceMessage(initial, { type: 'reject', id: 'm1', at: 2 })!;
  assert.deepEqual(reduceMessage(rejected, { type: 'queue', id: 'm1', at: 3 }), rejected);
  assert.deepEqual(reduceMessage(rejected, { type: 'unknown', id: 'm1', at: 4 }), rejected);
});

test('multiple messages keep their own delivery state', () => {
  const states = reduceMessages([], { type: 'prepare', message: { id: 'm1', updatedAt: 0 }, at: 1 });
  const both = reduceMessages(states, { type: 'prepare', message: { id: 'm2', updatedAt: 0 }, at: 2 });
  const accepted = reduceMessages(both, { type: 'accepted', id: 'm2', turnId: 't2', at: 3 });
  assert.equal(accepted.find(message => message.id === 'm1')?.delivery, 'preparing');
  assert.equal(accepted.find(message => message.id === 'm2')?.delivery, 'accepted');
});

test('PendingMessagesStore applies reducer-driven delivery transitions and confirmations', () => {
  const store = new PendingMessagesStore();
  const message = { id: 'm1', input: [{ type: 'text', text: 'hello' }], startedAt: 10 };
  store.add('thread', message);
  assert.equal(store.getSnapshot('thread')[0]?.delivery, 'preparing');
  store.queue('thread', 'm1');
  store.accept('thread', 'm1', 'turn-1');
  assert.deepEqual(store.getSnapshot('thread')[0], { ...message, delivery: 'accepted', turnId: 'turn-1', updatedAt: store.getSnapshot('thread')[0]!.updatedAt });
  store.confirm('thread', [{ id: 'turn-1', status: 'completed', items: [{ id: 'item', type: 'userMessage', clientId: 'm1' }] }]);
  assert.equal(store.getSnapshot('thread').length, 0);
});
