import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { loadReactModule } from './load-react.mjs';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperties(globalThis, { window: { configurable: true, value: dom.window }, document: { configurable: true, value: dom.window.document } });
const { createRequestsView } = await loadReactModule(new URL('../src/Requests.tsx', import.meta.url));
const { flushSync } = await import('react-dom');
const app = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
const answerCode = app.slice(app.indexOf('async function answerRequest('), app.indexOf('async function implementPlan('));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const tick = () => new Promise(resolve => setImmediate(resolve));
const question = { id: 'question', method: 'item/tool/requestUserInput', params: { questions: [
  { id: 'device', question: '选择设备', options: [{ label: 'iPhone 17', description: '主要设备' }, { label: 'iPhone 15' }], isOther: true },
  { id: 'notes', question: '补充说明' }, { id: 'secret', question: '临时口令', isSecret: true },
] } };

function fire(element, type, options = {}) {
  const Event = type === 'keydown' ? dom.window.KeyboardEvent : type.startsWith('composition') ? dom.window.CompositionEvent : dom.window.Event;
  return flushSync(() => element.dispatchEvent(new Event(type, { bubbles: true, cancelable: true, ...options })));
}
function type(input, text) {
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, text); fire(input, 'input');
}
function harness(t, requests = [question]) {
  const element = document.createElement('div'); document.body.append(element);
  const calls = [], reads = [];
  let pending, respond = async () => ({}), snapshot = { scope: 'A', requests, waiting: true, files: {}, synced: true };
  const context = { busy: false, loading: false, selectedId: 'A', state: { id: 'A', requests: new Map(requests.map(request => [String(request.id), request])) },
    interruptions: new Map(), goalControl: null, status: { connected: true }, streamConnected: true, encodeURIComponent,
    api: async (path, options) => { calls.push({ path, ...options }); return respond(path, options); },
    refreshStatus: async () => { reads.push('status'); }, readCurrent: async () => { reads.push(context.selectedId); },
    updateControls: () => view.setAvailable(!context.busy && !context.loading && context.status.connected && context.streamConnected),
    scheduleRender: () => update({ requests: [...context.state.requests.values()] }),
  };
  vm.createContext(context); vm.runInContext(answerCode, context);
  const view = createRequestsView(element, { onAnswer: (...args) => { pending = context.answerRequest(...args); } });
  const update = patch => { snapshot = { ...snapshot, ...patch }; view.update(snapshot); };
  update({}); context.updateControls();
  t.after(() => { view.dispose(); element.remove(); });
  return { element, view, context, calls, reads, update, respond: run => { respond = run; },
    form: id => element.querySelector(`form[data-request-id="${id || 'question'}"]`),
    submit(id) { fire(this.form(id), 'submit'); return pending; },
    click(button) { flushSync(() => button.click()); return pending; },
    fill() { this.form().querySelector('input[value="0"]').click(); type(this.form().querySelector('[name="answer_1"]'), '  中文说明  '); type(this.form().querySelector('[name="answer_2"]'), '临时值'); },
  };
}

test('React request drafts, focus, selection and other choice survive independent updates and IME confirmation', async t => {
  const h = harness(t), form = h.form(), other = form.querySelector('[name="answer_0"]');
  h.fill(); type(other, '中文设备'); other.focus(); other.setSelectionRange(1, 3);
  assert.equal(form.querySelector('input[value="other"]').checked, true);
  h.view.setAvailable(false); h.update({ requests: [structuredClone(question)], waiting: true }); h.view.setAvailable(true);
  assert.equal(h.form(), form); assert.equal(h.form().querySelector('[name="answer_0"]'), other);
  assert.equal(document.activeElement, other); assert.equal(other.value, '中文设备'); assert.equal(other.selectionStart, 1); assert.equal(other.selectionEnd, 3);
  fire(other, 'compositionstart'); assert.equal(fire(other, 'keydown', { key: 'Enter' }), false);
  await h.submit(); assert.equal(h.calls.length, 0);
  fire(other, 'compositionend'); await h.submit();
  assert.equal(h.calls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0].body.result)), { answers: { device: { answers: ['中文设备'] }, notes: { answers: ['中文说明'] }, secret: { answers: ['临时值'] } } });
  assert.equal(h.element.children.length, 1); assert.equal(h.element.querySelector('#requests-unavailable') !== null, true);
});

test('missing answers show a local error, then the selected option label is sent with trimmed free text', async t => {
  const h = harness(t); await h.submit(); assert.equal(h.calls.length, 0); assert.match(h.form().textContent, /请回答每一个问题/);
  h.fill(); assert.equal(h.form().querySelector('[name="answer_2"]').type, 'password');
  const reply = deferred(); h.respond(() => reply.promise);
  const pending = h.submit(); h.submit();
  assert.equal(h.calls.length, 1); assert.equal(h.form().getAttribute('aria-busy'), 'true');
  assert.equal(h.form().querySelector('button').disabled, true);
  assert.equal(h.calls[0].body.result.answers.device.answers[0], 'iPhone 17');
  reply.resolve({}); await pending;
  assert.equal(h.context.state.requests.size, 0);
});

test('an explicit failure preserves answers for retry, while an unknown reply locks only that request', async t => {
  const second = { id: 'command', method: 'item/commandExecution/requestApproval', params: { reason: '检查状态', command: 'git status', cwd: '/fixture' } };
  const h = harness(t, [question, second]); h.fill();
  h.respond(async () => { throw new Error('临时拒绝'); }); await h.submit();
  assert.match(h.form().textContent, /临时拒绝/); assert.equal(h.form().querySelector('[name="answer_1"]').value, '  中文说明  ');
  assert.equal(h.form().querySelector('button').disabled, false);
  h.respond(async () => { throw Object.assign(new Error('回执丢失'), { uncertain: true }); }); await h.submit();
  assert.equal(h.calls.length, 2); assert.match(h.form().textContent, /回答结果待确认/);
  h.update({ requests: [structuredClone(question), second] });
  assert.equal(h.form().querySelector('button').disabled, true); await h.submit(); assert.equal(h.calls.length, 2);
  assert.equal(h.form('command').querySelector('button').disabled, false);
  assert.deepEqual(h.reads, ['status', 'A']);
});

test('permission and file cards preserve details and send the exact decision and scope', async t => {
  const permission = { id: 'permission', method: 'item/permissions/requestApproval', params: { reason: '读取产物', permissions: {
    network: { enabled: true }, fileSystem: { entries: [{ access: 'read', path: { type: 'special', value: { kind: 'project_roots', subpath: 'docs' } } }] },
  } } };
  const file = { id: 'file', method: 'item/fileChange/requestApproval', params: { reason: '保存产物', grantRoot: '/fixture' } };
  const h = harness(t, [permission, file]);
  const details = h.form('permission').querySelector('details'); details.open = true;
  h.update({ files: { file: '/fixture/report.md' } });
  assert.equal(h.form('permission').querySelector('details'), details); assert.equal(details.open, true);
  assert.match(h.form('permission').textContent, /项目目录\/docs/); assert.match(h.form('file').textContent, /\/fixture\/report.md/);
  await h.click([...h.form('permission').querySelectorAll('button')].find(button => button.textContent === '允许本对话'));
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0].body.result)), { decision: 'accept', scope: 'session' });
  await h.click(h.form('file').querySelector('button'));
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[1].body.result)), { decision: 'decline' });
});

test('late replies cannot replace another chat draft, including a reused request id after clearing', async t => {
  const h = harness(t), reply = deferred(); h.fill(); h.respond(() => reply.promise);
  const pending = h.submit(), source = h.context.state;
  h.view.clear(); h.context.selectedId = 'B'; h.context.state = { id: 'B', requests: new Map([['question', question]]) };
  h.update({ scope: 'B', requests: [question] }); h.fill(); type(h.form().querySelector('[name="answer_1"]'), 'B 独立草稿');
  reply.reject(Object.assign(new Error('A 的迟到错误'), { uncertain: true })); await pending;
  assert.equal(source.requests.size, 1); assert.equal(h.form().querySelector('[name="answer_1"]').value, 'B 独立草稿');
  assert.equal(h.form().querySelector('button').disabled, false); assert.doesNotMatch(h.form().textContent, /A 的迟到错误/);
  assert.deepEqual(h.reads, ['status']);
  h.view.clear(); h.context.selectedId = 'A'; h.context.state = source;
  h.update({ scope: 'A', requests: [], synced: false });
  h.update({ requests: [structuredClone(question)], synced: true });
  assert.equal(h.form().querySelector('[name="answer_1"]').value, '  中文说明  ');
  assert.match(h.form().textContent, /A 的迟到错误/);
  assert.equal(h.form().querySelector('button').disabled, true);
  await h.submit(); assert.equal(h.calls.length, 1);
  h.update({ requests: [], waiting: true }); assert.equal(h.element.querySelectorAll('#requests-unavailable').length, 1);
  h.update({ waiting: false }); assert.equal(h.element.children.length, 0);
  h.update({ requests: [question] });
  assert.equal(h.form().querySelector('[name="answer_1"]').value, '');
  assert.equal(h.form().querySelector('button').disabled, false);
});
