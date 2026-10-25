import test from 'node:test';
import assert from 'node:assert/strict';
import { createContextCompaction, contextCompactionStatus } from '../public/context-compaction.mjs';
import { createThreadState, applyEvent, mergeSnapshot } from '../public/state.mjs';
import { turnPresentation } from '../public/turn-presentation.mjs';

test('compaction follows explicit live completion and native historical defaults across turn endings', () => {
  for (const status of ['inProgress', 'completed', 'interrupted', 'failed']) {
    assert.equal(contextCompactionStatus({}, status), 'completed', 'unmarked history is complete');
    assert.equal(contextCompactionStatus({ completed: true }, status), 'completed');
    assert.equal(contextCompactionStatus({ completed: false, completedAtMs: 100 }, status), 'completed');
    assert.equal(contextCompactionStatus({ completed: false, _complete: true }, status),
      status === 'completed' ? 'completed' : status === 'inProgress' ? 'inProgress' : 'interrupted');
  }
});

test('live compaction retains its original start through snapshots and completion without changing incoming records', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000 });
  const state = createThreadState('thread'), item = { id: 'compact', type: 'contextCompaction' };
  const event = method => ({ method, params: { threadId: 'thread', turnId: 'turn', item } });
  applyEvent(state, event('item/started'));
  const current = () => state.turns.get('turn').items.get('compact');
  assert.equal(current().completed, false); assert.equal(current().startedAtMs, 1_000);
  t.mock.timers.tick(4_000); applyEvent(state, event('item/started'));
  assert.equal(current().startedAtMs, 1_000, 'duplicate start keeps elapsed time');
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'inProgress', items: [item] }] });
  assert.equal(current().completed, false); assert.equal(current().startedAtMs, 1_000);
  applyEvent(state, event('item/completed'));
  assert.equal(current().completed, true); assert.equal(current().startedAtMs, 1_000);
  applyEvent(state, event('item/started'));
  assert.equal(current().completed, true, 'late start does not revive a finished row');
  assert.deepEqual(item, { id: 'compact', type: 'contextCompaction' });
  const recovered = createThreadState('thread');
  mergeSnapshot(recovered, { turns: [{ id: 'turn', status: 'inProgress', items: [item] }] });
  applyEvent(recovered, event('item/started'));
  assert.equal(contextCompactionStatus(recovered.turns.get('turn').items.get('compact'), 'inProgress'), 'completed',
    'replayed start does not revive unmarked historical compaction');
});

test('running compaction owns the status and a single compaction stays visible beside the final answer', () => {
  const compact = { id: 'compact', type: 'contextCompaction', completed: false, _complete: true };
  const answer = { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Answer', _complete: true };
  const state = { status: 'inProgress', order: ['compact'], items: new Map([['compact', compact]]) };
  assert.equal(turnPresentation(state).showThinking, false);
  state.items.set('answer', answer); state.order.push('answer');
  assert.equal(turnPresentation(state).collapseActivity, false, 'pending compaction remains visible');
  compact.completed = true;
  assert.equal(turnPresentation(state).collapseActivity, false, 'native single-compaction exception');
  state.status = 'completed';
  assert.equal(turnPresentation(state).collapseActivity, false);
  assert.deepEqual([...turnPresentation(state).copyIds], ['answer']);
  const command = { id: 'command', type: 'commandExecution', command: 'pwd', status: 'completed' };
  state.items.set('command', command); state.order.splice(1, 0, 'command');
  assert.equal(turnPresentation(state).collapseActivity, true, 'other work still follows normal folding');
});

class Element {
  constructor() { this.children = []; this.attributes = new Map(); this.dataset = {}; this.className = ''; }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  classList = { toggle: (name, on) => {
    const names = new Set(this.className.split(' ').filter(Boolean));
    on ? names.add(name) : names.delete(name); this.className = [...names].join(' ');
  } };
}

test('compaction delay appears at ten seconds and completed, stopped or disposed rows cancel pending updates', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { value: { createElement: () => new Element() }, configurable: true });
  t.after(() => previous ? Object.defineProperty(globalThis, 'document', previous) : delete globalThis.document);
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1_000 });
  const view = createContextCompaction(), item = { completed: false, startedAtMs: 1_000 };
  const label = () => view.element.children[1].children[0].textContent;
  let updates = 0;
  const refresh = () => { updates++; view.update(item, 'inProgress', refresh); };
  view.update(item, 'inProgress', refresh);
  assert.equal(label(), '正在压缩上下文'); assert.match(view.element.className, /is-running/);
  t.mock.timers.tick(9_999); assert.equal(updates, 0);
  t.mock.timers.tick(1); assert.equal(updates, 1); assert.equal(label(), '正在压缩上下文 · 可能需要几分钟');
  view.update({ ...item, completed: true }, 'inProgress', refresh);
  assert.equal(label(), '上下文已自动压缩'); assert.doesNotMatch(view.element.className, /is-running/);
  view.update({ completed: true, source: 'manual' }, 'completed', refresh);
  assert.equal(label(), '上下文已压缩');
  for (const stop of ['complete', 'interrupt', 'dispose']) {
    view.update({ ...item, startedAtMs: Date.now() }, 'inProgress', refresh);
    if (stop === 'dispose') view.dispose();
    else view.update(stop === 'complete' ? { completed: true } : item, stop === 'complete' ? 'inProgress' : 'interrupted', refresh);
    if (stop === 'interrupt') assert.equal(label(), '压缩已中断');
    t.mock.timers.tick(10_000); assert.equal(updates, 1, `${stop} cancels stale callbacks`);
  }
  view.update({ completed: false }, 'inProgress', refresh);
  t.mock.timers.tick(60_000); assert.equal(updates, 1, 'missing start does not invent a wait duration');
  assert.equal(label(), '正在压缩上下文');
});
