import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { transform } from 'esbuild';
import { rendererRoot } from '../lib/app-resources.ts';
import { readConversationPage } from '../src/native/conversation-history.ts';
import { adaptConversationHistory } from '../src/native/conversation-history-renderer.ts';
import { HistoryStartup } from '../src/native/history-startup.ts';

test('bounded history retains full native turn data and the older-turn cursor', async () => {
  const requests: unknown[] = [];
  const page = { data: [{ id: 'latest', items: [{ id: 'user' }, { id: 'command' }, { id: 'answer' }], itemsView: 'full' }], nextCursor: 'older-turns' };
  const result = await readConversationPage(async (...args) => {
    requests.push(args);
    return page;
  }, 'chat', { cursor: 'turn-page', limit: 5, requestOptions: { priority: 'critical' } });
  assert.deepEqual(requests, [['thread/turns/list', {
    threadId: 'chat', cursor: 'turn-page', limit: 5, sortDirection: 'desc', itemsView: 'full',
  }, { priority: 'critical' }]]);
  assert.equal(result.response.nextCursor, 'older-turns');
  assert.equal(result.response, page);
});

test('history adaptation compiles with the pinned renderer and fails on an incompatible snapshot', async () => {
  for (const name of ['app-initial-a68277f60b93.js', 'local-conversation-thread-a5549d2fbc3c.js']) {
    const path = '/assets/' + name;
    const source = await readFile(join(rendererRoot, 'assets', name));
    await transform(adaptConversationHistory(path, source).toString(), { loader: 'js' });
    assert.throws(() => adaptConversationHistory(path, Buffer.from('changed snapshot')), /固定界面版本不匹配/);
  }
  const nativeTurnPath = '/assets/local-conversation-turn-981410324fed.js';
  const nativeTurn = await readFile(join(rendererRoot, nativeTurnPath));
  assert.equal(adaptConversationHistory(nativeTurnPath, nativeTurn), nativeTurn);
});

test('startup defers background sidebar reads while active history and writes proceed', async () => {
  const startup = new HistoryStartup('/remote-ssh%3Atest/chat');
  const request = (method: string, hostId = 'remote-ssh:test', params = {}) => ({ type: 'mcp-request', hostId, request: { id: 1, method, params } });
  assert.equal(startup.wait(request('thread/turns/list')), undefined);
  assert.equal(startup.wait(request('thread/resume', 'other')), undefined);
  assert.equal(startup.wait(request('turn/start', 'other')), undefined);
  assert.equal(startup.wait(request('thread/list', 'remote-ssh:test', { limit: 50 })), undefined);
  const waiting = startup.wait(request('thread/list', 'other', { limit: 50 }));
  assert.ok(waiting instanceof Promise);
  assert.equal(startup.wait(request('thread/list', 'remote-ssh:test', { cursor: 'older' })), waiting);
  startup.release(); await waiting;
  assert.equal(startup.wait(request('thread/list', 'other')), undefined);
});

test('a failed history read cannot indefinitely hold the sidebar', async () => {
  const startup = new HistoryStartup('/local/chat', 10);
  await startup.wait({ type: 'mcp-request', hostId: 'ssh', request: { id: 1, method: 'thread/list' } });
  assert.equal(startup.wait({ type: 'mcp-request', hostId: 'ssh', request: { id: 2, method: 'thread/list' } }), undefined);
});
