import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HistoryStartup } from '../src/native/history-startup.ts';
import type { HostMessage } from '../src/native/protocol.ts';

const list = (cursor: string | null): HostMessage => ({ type: 'mcp-request', hostId: 'local', request: {
  id: 'pagination', method: 'thread/list', params: { cursor, limit: 50 },
} });

test('home page loads the first page immediately and resumes pagination after workspace paint or user interaction', async () => {
  const startup = new HistoryStartup(null, 1000, true);
  assert.equal(startup.wait(list(null)), undefined);
  assert.equal(startup.wait({ ...list('next'), request: { id: 'write', method: 'turn/start', params: {} } }), undefined);
  let resumed = false;
  const waiting = startup.wait(list('next'))!.then(() => { resumed = true; });
  await Promise.resolve();
  assert.equal(resumed, false);
  startup.release();
  await waiting;
  assert.equal(resumed, true);
  assert.equal(startup.wait(list('later')), undefined);
});

test('workspace fallback releases background pages and mini windows keep the original path', async () => {
  const startup = new HistoryStartup('/', 5, true);
  await startup.wait(list('next'));
  assert.equal(startup.wait(list('later')), undefined);
  assert.equal(new HistoryStartup(null).wait(list('next')), undefined);
});
