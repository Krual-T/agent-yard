import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createWorkbench } from '../server.mjs';

// Runs only new, disposable conversations. Requires an already-running Codex.
const directory = await mkdtemp(join(tmpdir(), 'agents-chat-smoke-'));
const workspace = join(directory, 'workspace');
await mkdir(workspace);
let app = await createWorkbench({ dataDir: directory, workspace });
let base = await app.listen(0);
const methods = new Set();
app.connection.on('message', message => methods.add(message.method));
async function api(path, body) {
  const response = await fetch(base + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : {});
  const result = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(result));
  return result;
}

function completion(threadId) {
  let listener;
  let timeout;
  const promise = new Promise((resolve, reject) => {
    listener = message => {
      if (message.method === 'turn/completed' && message.params.threadId === threadId) {
        clearTimeout(timeout);
        app.connection.off('message', listener);
        resolve(message.params.turn);
      }
    };
    timeout = setTimeout(() => {
      app.connection.off('message', listener);
      reject(new Error('真实回合在 120 秒内未结束。'));
    }, 120_000);
    app.connection.on('message', listener);
  });
  return promise;
}

try {
  await app.connection.connect();
  console.log(JSON.stringify({ stage: 'connected', server: app.connection.server.userAgent }));
  const { thread } = await api('/api/threads', {});
  console.log(JSON.stringify({ stage: 'created', id: thread.id }));
  const empty = await api(`/api/threads/${thread.id}`);
  assert.equal(empty.turns.length, 0);
  const finished = completion(thread.id);
  const submitted = await api(`/api/threads/${thread.id}/turns`, {
    text: '请调用一次 shell 工具运行 pwd，然后只回复“AGENTS 已连接”。不修改文件，不联网。',
    clientUserMessageId: randomUUID(),
  });
  console.log(JSON.stringify({ stage: 'accepted', turnId: submitted.turn.id }));
  const turn = await finished;
  assert.equal(turn.status, 'completed', JSON.stringify(turn.error));
  const history = await api(`/api/threads/${thread.id}`);
  assert.equal(history.turns.length, 1);
  assert.ok(history.turns[0].items.some(item => item.type === 'userMessage'));
  assert.ok(history.turns[0].items.some(item => item.type === 'agentMessage' && item.text.includes('AGENTS')));
  console.log(JSON.stringify({ stage: 'completed', turns: history.turns.length,
    itemTypes: history.turns[0].items.map(item => item.type), methods: [...methods] }));
  let commandListener;
  let commandTimeout;
  const commandStarted = new Promise((resolve, reject) => {
    commandListener = message => {
      if (message.method === 'item/started' && message.params.threadId === thread.id && message.params.item.type === 'commandExecution') {
        clearTimeout(commandTimeout);
        app.connection.off('message', commandListener);
        resolve();
      }
    };
    commandTimeout = setTimeout(() => {
      app.connection.off('message', commandListener);
      reject(new Error('未在 45 秒内进入 shell 工具。'));
    }, 45_000);
    app.connection.on('message', commandListener);
  });
  const interrupted = completion(thread.id);
  const slow = await api(`/api/threads/${thread.id}/turns`, {
    text: '请运行 shell 命令 sleep 20，再回复“等待结束”。现在先调用工具，不修改文件，不联网。',
    clientUserMessageId: randomUUID(),
  });
  await commandStarted;
  await api(`/api/threads/${thread.id}/interrupt`, { turnId: slow.turn.id });
  assert.equal((await interrupted).status, 'interrupted');
  console.log(JSON.stringify({ stage: 'interrupted' }));
  const continued = completion(thread.id);
  await api(`/api/threads/${thread.id}/turns`, {
    text: '只回复：继续成功。不调用工具。', clientUserMessageId: randomUUID(),
  });
  assert.equal((await continued).status, 'completed');
  await app.close();
  app = await createWorkbench({ dataDir: directory, workspace });
  base = await app.listen(0);
  await app.connection.connect();
  const recovered = await api(`/api/threads/${thread.id}`);
  assert.equal(recovered.turns.length, 3);
  assert.ok(recovered.turns.at(-1).items.some(item => item.type === 'agentMessage' && item.text.includes('继续成功')));
  console.log(JSON.stringify({ stage: 'continued-and-recovered', turns: recovered.turns.length }));
} finally {
  await app.close();
  await rm(directory, { recursive: true });
}
