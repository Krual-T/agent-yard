import assert from 'node:assert/strict';
import test from 'node:test';
import { createGoalControl } from '../public/task-goal.mjs';
import { createThreadState, mergeSnapshot, applyEvent } from '../public/state.mjs';

const goal = (status = 'paused', id = 'root') => ({ threadId: id, objective: 'Continue the saved task.', status, createdAt: 1, updatedAt: 2, tokensUsed: 1200, tokenBudget: 5000 });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
function harness(storage = new Map()) {
  const elements = new Map(), calls = [], applied = [], states = new Map(), accepted = [], panes = [];
  const $ = id => {
    if (!elements.has(id)) elements.set(id, { value: '', textContent: '', hidden: false, disabled: false, attributes: {}, listeners: {},
      showModal() { this.open = true; }, close() { this.open = false; }, focus() {},
      setAttribute(key, value) { this.attributes[key] = value; }, addEventListener(key, fn) { this.listeners[key] = fn; } });
    return elements.get(id);
  };
  const state = createThreadState('root'); states.set('root', state);
  mergeSnapshot(state, { goal: goal(), goalEventCursor: 1 });
  const context = { threadId: 'root', state, connected: true, supported: true, managementSupported: true, loading: false, busy: false, archived: false };
  let respond = async () => ({ goal: goal('active'), goalEventCursor: 2 });
  const control = createGoalControl({ $, context: () => context,
    pane: { openGoal: () => panes.push('open'), closeGoal: () => panes.push('close') }, onAccepted: (id, composer) => accepted.push({ id, composer }),
    storage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    api: async (path, options) => { calls.push({ path, options }); return respond(path, options); },
    apply: (id, receipt) => {
      applied.push({ id, receipt });
      if (states.has(id)) applyEvent(states.get(id), { method: 'thread/goal/updated', seq: receipt.goalEventCursor, params: { threadId: id, goal: receipt.goal } });
    } });
  control.render();
  return { $, control, context, calls, applied, storage, states, accepted, panes, respond: fn => { respond = fn; } };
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

test('goal mode and /goal parse the composer while keeping ordinary sends and per-project drafts separate', () => {
  const h = harness();
  assert.equal(h.control.submission('ordinary input'), null);
  assert.deepEqual(h.control.submission('/goal  complete the task'), { objective: 'complete the task' });
  assert.deepEqual(h.control.submission('/goal'), { objective: '' });
  h.control.setMode(true); assert.deepEqual(h.control.submission('new objective'), { objective: 'new objective' });
  h.context.promptText = 'new objective'; h.$('send').disabled = false; h.control.render();
  assert.equal(h.$('send').attributes['aria-label'], '设置目标'); assert.equal(h.$('collaboration-mode').hidden, true);
  h.context.hasAttachments = true; h.control.render(); assert.equal(h.$('send').disabled, true);
  h.context.draftKey = 'project:other'; h.control.render(); assert.equal(h.control.submission('ordinary input'), null);
  h.context.draftKey = undefined; h.control.setMode(false); assert.equal(h.control.submission('ordinary input'), null);
});

test('attachment-only goal mode is sendable with the new service and replacing identical text with attachments still asks', async () => {
  const h = harness(); h.control.setMode(true);
  Object.assign(h.context, { promptText: '', hasAttachments: true, contextSupported: true });
  h.$('send').disabled = false; h.control.render(); assert.equal(h.$('send').disabled, false);
  const confirmation = h.control.confirmReplacement(goal().objective, true);
  assert.equal(h.$('goal-replace-dialog').open, true); h.$('goal-replace-confirm').listeners.click(); assert.equal(await confirmation, true);
  h.context.contextSupported = false; h.control.render(); assert.equal(h.$('send').disabled, true);
});

test('paste-only unknown goals retain their attachment identity and composer item IDs across refresh without resubmitting text', async () => {
  const h = harness(), composer = { key: 'root', storageKey: 'draft:root', text: '', pastedTexts: { scope: 'root', items: [{ id: 'sent-paste' }] } };
  h.respond(async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); });
  await h.control.setObjective('root', '', goal(), composer, { objective: '', pastedTexts: ['native-file'] });
  const entry = h.control.pending('root'); assert.ok(entry.attachmentId);
  const restored = harness(h.storage);
  assert.equal(restored.control.pending('root').attachmentId, entry.attachmentId);
  restored.respond(async () => ({ goal: { ...goal('active'), objective: 'Referenced pasted text files: native path' },
    objectiveText: 'full', contextObjective: '', attachmentId: entry.attachmentId, goalEventCursor: 3 }));
  await restored.control.check();
  assert.deepEqual(restored.accepted, [{ id: 'root', composer }]);
  assert.equal(restored.calls.every(call => call.options === undefined), true);
});

test('unknown image goals persist only identity and text; read-only recovery matches the attachment directory and creates one local message', async () => {
  const h = harness(), composer = { key: 'root', storageKey: 'draft:root', text: '/goal', afterTurnId: 'real-turn', images: { scope: 'root', items: [{ id: 'sent-image' }] } };
  const input = { objective: '', images: ['data:image/png;base64,DO-NOT-PERSIST'] };
  h.respond(async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); });
  await h.control.setObjective('root', '', goal(), composer, input);
  assert.equal([...h.storage.values()].some(value => value.includes('DO-NOT-PERSIST')), false);
  const entry = h.control.pending('root'), restored = harness(h.storage);
  assert.equal(restored.control.pending('root').attachmentId, entry.attachmentId);
  restored.respond(async () => ({ goal: { ...goal(), objective: 'Referenced image files: native image path' }, objectiveText: 'full', contextObjective: '', attachmentId: entry.attachmentId, goalEventCursor: 3 }));
  await restored.control.check();
  assert.deepEqual(restored.accepted, [{ id: 'root', composer }]);
  assert.deepEqual(restored.control.messages('root').map(({ text, afterTurnId }) => ({ text, afterTurnId })), [{ text: '/goal Referenced image files: native image path', afterTurnId: 'real-turn' }]);
  assert.equal(restored.calls.every(call => !call.options), true);
  await restored.control.check(); assert.equal(restored.control.messages('root').length, 1);
  assert.equal(harness(h.storage).control.messages('root').length, 0);
});

test('a different image directory cannot acknowledge a pending goal with the same words and editing adds no transcript message', async () => {
  const h = harness();
  h.respond(async () => { throw Object.assign(new Error('lost receipt'), { uncertain: true }); });
  await h.control.setObjective('root', 'same words', goal(), { key: 'root', text: 'same words' }, { objective: 'same words', images: ['data:image/png;base64,only in memory'] });
  h.respond(async () => ({ goal: goal('active'), objectiveText: 'same words', contextObjective: 'same words', attachmentId: 'different', goalEventCursor: 3 }));
  await h.control.check(); assert.equal(h.accepted.length, 0); assert.equal(h.control.messages('root').length, 0);
  await h.control.openEditor(); h.$('goal-editor-text').value = 'edited'; h.$('goal-editor-text').listeners.input();
  h.respond(async () => ({ goal: { ...goal('active'), objective: 'edited' }, objectiveText: 'edited', goalEventCursor: 4 }));
  await h.control.saveEditor(); assert.equal(h.control.messages('root').length, 0);
});

test('goal editor keeps drafts across navigation and refresh, supports revert, and saves trimmed text as an active goal', async () => {
  const h = harness(); await h.control.openEditor();
  assert.deepEqual(h.panes, ['open']); assert.equal(h.$('goal-editor-text').value, goal().objective);
  h.$('goal-editor-text').value = '  Revised objective  '; h.$('goal-editor-text').listeners.input();
  h.context.threadId = 'other'; h.control.render(); h.context.threadId = 'root'; h.control.render();
  assert.equal(h.$('goal-editor-text').value, '  Revised objective  ');
  const restored = harness(h.storage); await restored.control.openEditor(); assert.equal(restored.$('goal-editor-text').value, '  Revised objective  ');
  restored.respond(async () => ({ goal: { ...goal('active'), objective: 'Revised objective' }, objectiveText: 'Revised objective', goalEventCursor: 4 }));
  await restored.control.saveEditor();
  assert.equal(restored.calls[0].options.body.action, 'set'); assert.equal(restored.calls[0].options.body.objective, 'Revised objective');
  assert.equal(restored.context.state.goal.status, 'active'); assert.equal(restored.$('goal-editor-text').value, 'Revised objective');
  restored.$('goal-editor-text').value = 'discard this'; restored.$('goal-editor-text').listeners.input();
  restored.$('goal-editor-revert').listeners.click(); assert.equal(restored.$('goal-editor-text').value, 'Revised objective');
});

test('an unknown goal creation survives refresh and only reads to confirm, preserving the submitted composer identity', async () => {
  const h = harness(), composer = { key: 'root', storageKey: 'draft:root', text: '/goal New goal' };
  h.context.state.goal = null;
  h.respond(async () => { throw Object.assign(new Error('lost'), { uncertain: true }); });
  await h.control.setObjective('root', 'New goal', null, composer);
  assert.equal(h.control.pending('root').phase, 'unknown');
  const restored = harness(h.storage);
  restored.respond(async () => ({ goal: { ...goal('paused'), objective: 'New goal' }, objectiveText: 'New goal', goalEventCursor: 5 }));
  await restored.control.check();
  assert.equal(restored.control.pending('root'), undefined); assert.deepEqual(restored.accepted, [{ id: 'root', composer }]);
  assert.equal(restored.calls.every(call => call.options === undefined), true);
});

test('file-backed goals read full text on editor open and recover from a read error without overwriting a draft', async () => {
  const h = harness(), raw = 'Read the Codex goal objective file at /fixture/goal-objective.md before continuing.';
  h.context.state.goal.objective = raw;
  h.respond(async () => { throw new Error('missing file'); }); await h.control.openEditor();
  assert.match(h.$('goal-editor-state').textContent, /missing file/); assert.equal(h.$('goal-editor-reload').hidden, false);
  assert.equal(h.$('goal-editor-text').disabled, true);
  h.respond(async () => ({ goal: { ...goal(), objective: raw }, objectiveText: 'Long full goal', goalEventCursor: 3 }));
  await h.$('goal-editor-reload').listeners.click(); assert.equal(h.$('goal-editor-text').value, 'Long full goal');
  h.$('goal-editor-text').value = 'local edit'; h.$('goal-editor-text').listeners.input();
  await h.control.openEditor(); assert.equal(h.$('goal-editor-text').value, 'local edit'); assert.equal(h.calls.length, 2);
});

test('an external replacement blocks stale editor saves and explicitly reloading opens the new objective', async () => {
  const h = harness(); await h.control.openEditor();
  h.$('goal-editor-text').value = 'local edit'; h.$('goal-editor-text').listeners.input();
  h.context.state.goal = { ...goal(), objective: 'External replacement' }; h.control.render();
  assert.equal(h.$('goal-editor-save').disabled, true); assert.equal(h.$('goal-editor-reload').hidden, false);
  await h.control.saveEditor(); assert.equal(h.calls.length, 0);
  await h.control.openEditor(); assert.equal(h.$('goal-editor-text').value, 'local edit');
  await h.$('goal-editor-reload').listeners.click(); assert.equal(h.$('goal-editor-text').value, 'External replacement');
});

test('completed goals close their editor and cannot reopen it until a new goal is set', async () => {
  const h = harness(); await h.control.openEditor();
  h.context.state.goal = goal('complete'); h.control.render();
  assert.equal(h.$('goal-open').disabled, true); assert.equal(h.panes.at(-1), 'close');
  const count = h.panes.length; await h.control.openEditor(); assert.equal(h.panes.length, count);
});

test('saving a goal keeps the local draft through an early native update and a failed or late receipt', async () => {
  const h = harness(), response = deferred(); await h.control.openEditor();
  h.$('goal-editor-text').value = 'new goal'; h.$('goal-editor-text').listeners.input(); h.respond(() => response.promise);
  const saving = h.control.saveEditor();
  h.context.state.goal = { ...goal('active'), objective: 'new goal' }; h.control.render();
  assert.equal(h.$('goal-editor-text').value, 'new goal'); assert.equal(h.$('goal-editor-reload').hidden, true);
  h.context.threadId = 'other'; response.resolve({ goal: { ...goal('active'), objective: 'new goal' }, objectiveText: 'new goal', goalEventCursor: 4 }); await saving;
  assert.equal(h.control.pending('other'), undefined);
  h.context.threadId = 'root'; h.control.render(); assert.equal(h.$('goal-editor-text').value, 'new goal');
  assert.equal(h.$('goal-editor-save').disabled, true);
});

test('replacing a goal requires the original compact confirmation and switching conversation cancels it', async () => {
  const h = harness();
  const pending = h.control.confirmReplacement('replacement'); assert.equal(h.$('goal-replace-dialog').open, true);
  h.$('goal-replace-cancel').listeners.click(); assert.equal(await pending, false);
  const confirmed = h.control.confirmReplacement('replacement'); h.$('goal-replace-confirm').listeners.click(); assert.equal(await confirmed, true);
  const changed = h.control.confirmReplacement('replacement'); h.context.threadId = 'other'; h.control.render(); assert.equal(await changed, false);
  assert.equal(h.calls.length, 0);
});

test('clearing a goal without interrupting uses the shared pending gate and a read removes an unknown clear', async () => {
  const h = harness(); h.respond(async () => { throw Object.assign(new Error('lost'), { uncertain: true }); });
  await h.$('goal-clear').listeners.click();
  // Event handlers start the async mutation; wait for its rejection microtask.
  await Promise.resolve();
  assert.equal(h.control.pending('root').action, 'clear'); assert.equal(h.control.pending('root').phase, 'unknown');
  h.respond(async () => ({ goal: null, goalEventCursor: 5 })); await h.control.check();
  assert.equal(h.context.state.goal, null); assert.equal(h.control.pending('root'), undefined);
  assert.equal(h.calls.filter(call => call.options).length, 1); assert.equal(h.calls[0].options.body.action, 'clear');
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
