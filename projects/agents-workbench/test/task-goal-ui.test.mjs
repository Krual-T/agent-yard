import assert from 'node:assert/strict';
import test from 'node:test';
import { createGoalControl } from '../public/task-goal.mjs';
import { createThreadState, mergeSnapshot, applyEvent } from '../public/state.mjs';

const goal = (status = 'paused', id = 'root') => ({ threadId: id, objective: 'Continue the saved task.', status, createdAt: 1, updatedAt: 2, tokensUsed: 1200, tokenBudget: 5000 });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
function harness(storage = new Map()) {
  const elements = new Map(), calls = [], applied = [], states = new Map();
  const $ = id => {
    if (!elements.has(id)) elements.set(id, { textContent: '', hidden: false, disabled: false, attributes: {}, listeners: {},
      setAttribute(key, value) { this.attributes[key] = value; }, addEventListener(key, fn) { this.listeners[key] = fn; } });
    return elements.get(id);
  };
  const state = createThreadState('root'); states.set('root', state);
  mergeSnapshot(state, { goal: goal(), goalEventCursor: 1 });
  const context = { threadId: 'root', state, connected: true, supported: true, loading: false, busy: false, archived: false };
  let respond = async () => ({ goal: goal('active'), goalEventCursor: 2 });
  const control = createGoalControl({ $, context: () => context,
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    api: async (path, options) => { calls.push({ path, options }); return respond(path, options); },
    apply: (id, receipt) => {
      applied.push({ id, receipt });
      if (states.has(id)) applyEvent(states.get(id), { method: 'thread/goal/updated', seq: receipt.goalEventCursor, params: { threadId: id, goal: receipt.goal } });
    } });
  control.render();
  return { $, control, context, calls, applied, storage, states, respond: fn => { respond = fn; } };
}

test('the composer goal row follows native pause/resume eligibility, including limited and completed goals', () => {
  const h = harness();
  for (const [status, label] of [['active', '暂停目标'], ['paused', '继续目标'], ['blocked', '继续目标'], ['usageLimited', '继续目标']]) {
    h.context.state.goal = goal(status); h.control.render();
    assert.equal(h.$('task-goal').hidden, false); assert.equal(h.$('goal-toggle').attributes['aria-label'], label);
    assert.equal(h.$('goal-toggle').hidden, false); assert.equal(h.$('goal-toggle').disabled, false);
  }
  for (const status of ['complete', 'budgetLimited']) {
    h.context.state.goal = goal(status); h.control.render(); assert.equal(h.$('goal-toggle').hidden, true);
  }
  h.context.state.goal = null; h.control.render(); assert.equal(h.$('task-goal').hidden, true);
});

test('double activation keeps one write, validates its receipt, and reflects a newer native goal event', async () => {
  const h = harness(), response = deferred(); h.respond(() => response.promise);
  const sending = h.control.change(); await h.control.change();
  assert.equal(h.calls.length, 1); assert.equal(h.control.pending('root').phase, 'sending');
  assert.equal(h.$('goal-toggle').disabled, true);
  applyEvent(h.context.state, { method: 'thread/goal/updated', seq: 8, params: { threadId: 'root', goal: goal('blocked') } });
  response.resolve({ goal: goal('active'), goalEventCursor: 3 }); await sending;
  assert.equal(h.context.state.goal.status, 'blocked'); assert.equal(h.control.pending('root'), undefined);
  assert.equal(h.calls[0].options.body.status, 'active');
});

test('a goal notification preceding its write receipt keeps the pending action label stable', async () => {
  for (const [before, after, label, message] of [['active', 'paused', '暂停目标', '正在暂停目标…'], ['paused', 'active', '继续目标', '正在继续目标…']]) {
    const h = harness(), response = deferred(); h.respond(() => response.promise);
    h.context.state.goal = goal(before);
    const sending = h.control.change();
    applyEvent(h.context.state, { method: 'thread/goal/updated', seq: 2, params: { threadId: 'root', goal: goal(after) } });
    h.control.render();
    assert.equal(h.$('goal-toggle').attributes['aria-label'], label);
    assert.equal(h.$('goal-message').textContent, message);
    assert.equal(h.$('goal-spinner').hidden, false);
    response.resolve({ goal: goal(after), goalEventCursor: 2 }); await sending;
    assert.equal(h.control.pending('root'), undefined);
  }
});

test('an unknown activation survives refresh and read failures, then checking clears the gate without another write', async () => {
  const h = harness(); h.respond(async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); });
  await h.control.change(); assert.equal(h.control.pending('root').phase, 'unknown');
  const restored = harness(h.storage); restored.respond(async () => { throw new Error('read unavailable'); });
  await restored.control.check();
  assert.equal(restored.control.pending('root').phase, 'unknown'); assert.match(restored.$('goal-message').textContent, /read unavailable/);
  restored.respond(async () => ({ goal: goal('active'), goalEventCursor: 5 }));
  await restored.control.check();
  assert.equal(restored.control.pending('root'), undefined); assert.equal(restored.context.state.goal.status, 'active');
  assert.equal(restored.calls.every(call => call.options === undefined), true);
});

test('an in-flight activation restored by refresh becomes unknown and is checked rather than resubmitted', async () => {
  const h = harness(), response = deferred(); h.respond(() => response.promise);
  const sending = h.control.change();
  const restored = harness(h.storage); assert.equal(restored.control.pending('root').phase, 'unknown');
  restored.respond(async () => ({ goal: goal(), goalEventCursor: 4 })); await restored.control.check();
  assert.equal(restored.control.pending('root'), undefined); assert.equal(restored.calls[0].options, undefined);
  response.resolve({ goal: goal('active'), goalEventCursor: 5 }); await sending;
});

test('malformed and wrongly associated goal receipts remain unknown instead of projecting an activation', async () => {
  for (const receipt of [{}, { goal: goal('active', 'other'), goalEventCursor: 2 }, { goal: goal('active') }]) {
    const h = harness(); h.respond(async () => receipt); await h.control.change();
    assert.equal(h.control.pending('root').phase, 'unknown'); assert.equal(h.applied.length, 0);
    assert.equal(h.context.state.goal.status, 'paused');
  }
});

test('switching conversations keeps a late failure and its recovery on the original goal', async () => {
  const h = harness(), response = deferred(); h.respond(() => response.promise);
  const sending = h.control.change();
  const other = createThreadState('other'); h.states.set('other', other);
  mergeSnapshot(other, { goal: goal('active', 'other'), goalEventCursor: 2 });
  h.context.threadId = 'other'; h.context.state = other;
  response.resolve({ goal: goal('active', 'wrong'), goalEventCursor: 3 }); await sending;
  assert.equal(h.control.pending('other'), undefined); assert.equal(h.$('goal-feedback').hidden, true);
  assert.equal(h.$('goal-toggle').disabled, false); assert.equal(h.control.pending('root').phase, 'unknown');
});

test('a late read started after rejection cannot clear or overwrite a newer goal mutation', async () => {
  for (const readFails of [false, true]) {
    const h = harness(), read = deferred(), write = deferred();
    h.respond(async () => { throw new Error('rejected'); }); await h.control.change();
    h.respond((path, options) => options ? write.promise : read.promise.then(result => {
      if (readFails) throw new Error('late read failure');
      return result;
    }));
    const checking = h.control.check(), sending = h.control.change(), pending = h.control.pending('root');
    read.resolve({ goal: goal(), goalEventCursor: 2 }); await checking;
    assert.equal(h.control.pending('root'), pending);
    assert.equal(h.applied.length, 0);
    write.resolve({ goal: goal('active'), goalEventCursor: 3 }); await sending;
    assert.equal(h.context.state.goal.status, 'active');
    assert.equal(h.$('goal-feedback').hidden, true);
  }
});

test('unsupported services, archived goals and stale reads cannot change status; a read can remove an externally cleared goal', async () => {
  const h = harness();
  for (const patch of [{ supported: false }, { archived: true }, { loading: true }, { busy: true }, { connected: false }]) {
    Object.assign(h.context, { supported: true, archived: false, loading: false, busy: false, connected: true }, patch);
    h.control.render(); await h.control.change(); assert.equal(h.$('goal-toggle').disabled, true);
  }
  assert.equal(h.calls.length, 0);
  Object.assign(h.context, { connected: true }); h.context.state.goalReadError = 'stale'; h.control.render();
  assert.equal(h.$('check-goal').hidden, false); h.respond(async () => ({ goal: null, goalEventCursor: 5 }));
  await h.control.check(); assert.equal(h.$('task-goal').hidden, true);
});
