import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clearRequestActivity, insertRequestActivity, placeMcpRequest, readRequestActivity, recordMcpRequest, resolveMcpRequest,
} from '../src/workspace/turn-request-activity.ts';

test('an MCP request keeps its original place between tool calls and its first recorded outcome', () => {
  const request = { hostId: 'local', threadId: 'receipt-thread', turnId: 'turn', id: 7 };
  recordMcpRequest(request, 'report-fixture', 'Review the report.');
  placeMcpRequest(request, 'before');
  const pending = readRequestActivity(request);
  placeMcpRequest(request, 'after');
  assert.equal(readRequestActivity(request), pending);
  assert.equal(pending[0]?.afterItemId, 'before');
  assert.equal(pending[0]?.outcome, undefined);
  resolveMcpRequest(request, 'accept');
  resolveMcpRequest(request, 'cancel');
  const done = readRequestActivity(request);
  assert.equal(done[0]?.id, pending[0]?.id);
  assert.equal(done[0]?.outcome, 'accept');
  assert.equal(pending[0]?.outcome, undefined);
  const items = [{ id: 'before', type: 'commandExecution' }, { id: 'after', type: 'commandExecution' }];
  assert.deepEqual(insertRequestActivity(items, done).map(item => item.id), ['before', done[0]!.id, 'after']);
  clearRequestActivity(request.hostId, request.threadId);
});

test('host, thread and turn isolate receipts even when the backend reuses request IDs', () => {
  const local = { hostId: 'local', threadId: 'scope-thread', turnId: 'turn', id: 7 };
  const remote = { ...local, hostId: 'remote' };
  const otherTurn = { ...local, turnId: 'other-turn' };
  recordMcpRequest(local, 'Local', 'A');
  recordMcpRequest(remote, 'Remote', 'B');
  recordMcpRequest(otherTurn, 'Local', 'C');
  resolveMcpRequest(local, 'decline');
  assert.equal(readRequestActivity(remote)[0]?.outcome, undefined);
  assert.equal(readRequestActivity(otherTurn)[0]?.outcome, undefined);
  resolveMcpRequest(remote, 'resolved');
  assert.equal(readRequestActivity(remote)[0]?.outcome, 'resolved');
  clearRequestActivity(local.hostId, local.threadId);
  assert.equal(readRequestActivity(local).length, 0);
  assert.equal(readRequestActivity(otherTurn).length, 0);
  assert.equal(readRequestActivity(remote).length, 1);
  clearRequestActivity(remote.hostId, remote.threadId);
});
