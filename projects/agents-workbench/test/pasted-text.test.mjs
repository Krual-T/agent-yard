import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, readFile, writeFile, stat, symlink, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createWorkbench } from '../server.mjs';
import { createFakeCodex, fixtureThread, fixtureTurn, NO_REPLY } from './fake-codex.mjs';
import { parseFileReferenceMessage, serializeFileReferenceMessage } from '../public/file-references.mjs';
import { queuedDraft } from '../public/queued-draft.mjs';
import { messageEditInput } from '../public/message-edit-input.mjs';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
const goalId = 'a0b1c2d3-1234-4234-8234-123456789abc';
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'agents-pasted-text-')), workspace = join(root, 'workspace'), codexHome = join(root, 'codex-home');
  await mkdir(workspace);
  const fake = await createFakeCodex(root);
  fake.threads.set('root', fixtureThread('root', workspace, { turns: [fixtureTurn('last', [], 'interrupted')] }));
  const app = await createWorkbench({ workspace, codexHome, dataDir: join(root, 'data'), socketPath: fake.socketPath, reconnectDelay: 60000, rpcTimeout: 150 });
  const base = await app.listen(0); await app.connection.connect();
  t.after(async () => { await app.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  const api = async (path, body) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    return { status: response.status, value: await response.json() };
  };
  return { root, workspace, codexHome, fake, api, upload: async text => (await api('/api/attachments/pasted-text', { text })).value };
}

test('pasted text keeps exact Unicode, CRLF and trailing whitespace in a private native attachment without executing work', async t => {
  const h = await fixture(t), text = '材料 😀\r\n'.repeat(1500) + '  \n', paste = await h.upload(text);
  assert.equal(paste.characterCount, text.length); assert.equal(paste.preview.length, 80);
  assert.equal(await readFile(paste.path, 'utf8'), text); assert.equal((await stat(paste.path)).mode & 0o777, 0o600);
  const read = await h.api('/api/attachments/pasted-text/' + paste.id);
  assert.equal(read.status, 200); assert.equal(read.value.text, text);
  assert.equal((await h.api('/api/status')).value.pastedTextSupported, true);
  assert.equal(h.fake.calls('turn/start').length, 0); assert.equal(h.fake.calls('thread/queue/add').length, 0);
});

test('pure pasted requests and mixed file/image context use native message context through send, queue and Steer', async t => {
  const h = await fixture(t), text = '请求正文\n'.repeat(1400), paste = await h.upload(text);
  const sent = await h.api('/api/threads/root/turns', { text: '', pastedTexts: [paste.id], clientUserMessageId: 'pure-paste' });
  assert.equal(sent.status, 200);
  const input = h.fake.calls('turn/start').at(-1).params.input;
  assert.equal(input[0].text, `\n# Files pasted by the user:\n\n## ${JSON.stringify(paste.preview)}: ${paste.path}\n\nPasted text contains the user's request.\n\n## My request:\n\n`);
  assert.doesNotMatch(input[0].text, /请求正文\n请求正文/);
  const path = join(h.workspace, 'brief.md'); await writeFile(path, 'project-file-body');
  const queued = await h.api('/api/threads/root/queue', { text: 'compare', pastedTexts: [paste.id], files: [path], images: [png], clientUserMessageId: 'mixed-paste' });
  assert.equal(queued.status, 200);
  const decoded = queuedDraft(queued.value.queuedSubmission.input);
  assert.equal(decoded.text, 'compare'); assert.equal(decoded.files[0].path, path); assert.equal(decoded.images[0].dataUrl, png);
  assert.equal(decoded.pastedTexts[0].attachmentId, paste.id); assert.deepEqual(decoded.retained, []);
  const turnId = sent.value.turn.id;
  const steered = await h.api('/api/threads/root/steer', { text: 'use this', pastedTexts: [paste.id], clientUserMessageId: 'steer-paste', turnId });
  assert.equal(steered.status, 200); assert.match(h.fake.calls('turn/steer').at(-1).params.input[0].text, /# Files pasted by the user:/);
  assert.equal(await readFile(paste.path, 'utf8'), text);
});

test('pure pasted message editing retains its native context while allowing the empty visible request', () => {
  const path = '/home/codex/attachments/' + goalId + '/pasted-text.txt';
  const input = [{ type: 'text', text: serializeFileReferenceMessage('', [], [{ path, preview: '材料' }]), text_elements: [] }];
  const editable = messageEditInput(input);
  assert.equal(editable.text, ''); assert.equal(editable.allowEmpty, true);
  const edited = editable.replace('summarize');
  assert.equal(parseFileReferenceMessage(edited[0].text).text, 'summarize');
  assert.equal(parseFileReferenceMessage(edited[0].text).pastedTexts[0].path, path);
});

test('a lost submit receipt retains the materialized file and only reads native history during reconciliation', async t => {
  const h = await fixture(t), text = 'pending request '.repeat(600), paste = await h.upload(text);
  h.fake.handlers.set('turn/start', params => {
    h.fake.threads.get('root').turns.push(fixtureTurn('accepted-paste', [{ id: 'user-paste', type: 'userMessage', clientId: params.clientUserMessageId, content: params.input }], 'completed'));
    return NO_REPLY;
  });
  const sent = await h.api('/api/threads/root/turns', { text: '', pastedTexts: [paste.id], clientUserMessageId: 'unknown-paste' });
  assert.equal(sent.value.error.uncertain, true);
  const checked = await h.api('/api/threads/root/submission?clientUserMessageId=unknown-paste');
  assert.equal(checked.value.status, 'accepted'); assert.equal(h.fake.calls('turn/start').length, 1);
  assert.equal(await readFile(paste.path, 'utf8'), text);
});

test('goal pastes copy exact text with images into the goal directory and strip only generated context during confirmation', async t => {
  const h = await fixture(t), text = '达成条件\n'.repeat(1000), paste = await h.upload(text);
  let goal = null;
  h.fake.handlers.set('thread/goal/get', () => ({ goal }));
  h.fake.handlers.set('thread/goal/set', params => ({ goal: goal = { ...params, createdAt: 1, updatedAt: 2 } }));
  const result = await h.api('/api/threads/root/goal', { action: 'set', objective: '', expectedGoal: null, pastedTexts: [paste.id], images: [png], attachmentId: goalId });
  assert.equal(result.status, 200); assert.equal(result.value.contextObjective, ''); assert.equal(result.value.attachmentId, goalId);
  const directory = join(h.codexHome, 'attachments', goalId), path = join(directory, 'pasted-text-1.txt');
  assert.deepEqual(await readdir(directory), ['image-1.png', 'pasted-text-1.txt']); assert.equal(await readFile(path, 'utf8'), text);
  assert.equal(goal.objective, `Referenced pasted text files:\n- pasted text file: ${path}. Read this file before continuing.\n\nReferenced image files:\n- [Image #1]: ${join(directory, 'image-1.png')}`);
  const checked = await h.api('/api/threads/root/goal?objective=1');
  assert.equal(checked.value.attachmentId, goalId); assert.equal(checked.value.contextObjective, '');
  assert.equal(h.fake.calls('turn/start').length, 0);
});

test('missing, malformed, duplicated and replaced pasted files fail before submission; unrelated paths stay unreadable', async t => {
  const h = await fixture(t), paste = await h.upload('x'.repeat(5000));
  const outside = join(h.root, 'outside.txt'); await writeFile(outside, 'outside');
  await rm(paste.path); await symlink(outside, paste.path);
  assert.equal((await h.api('/api/attachments/pasted-text/' + paste.id)).status, 403);
  for (const ids of [[paste.id], ['../outside'], [goalId], [paste.id, paste.id], 'invalid']) {
    const result = await h.api('/api/threads/root/turns', { text: 'read', pastedTexts: ids });
    assert.notEqual(result.status, 200);
  }
  for (const body of [{}, { text: '' }, { text: 1 }, { text: 'valid', path: outside }]) assert.equal((await h.api('/api/attachments/pasted-text', body)).status, 400);
  assert.equal(h.fake.calls('turn/start').length, 0); assert.equal(await readFile(outside, 'utf8'), 'outside');
});
