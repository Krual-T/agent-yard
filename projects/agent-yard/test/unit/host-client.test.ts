import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { HostMessage } from '@agent-yard/protocol';
import { HostClient, type HostTransport } from '@agent-yard/agent-core';

class MockTransport implements HostTransport {
  sent: HostMessage[] = [];
  listeners = new Set<(message: HostMessage) => void>();
  send(message: HostMessage) { this.sent.push(message); return Promise.resolve(); }
  subscribe(listener: (message: HostMessage) => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  setTimeout(callback: () => void, ms: number) { return setTimeout(callback, ms); }
  clearTimeout(handle: unknown) { clearTimeout(handle as NodeJS.Timeout); }
  receive(message: HostMessage) { for (const listener of this.listeners) listener(message); }
}

test('HostClient correlates RPC replies and dispatches events', async () => {
  const transport = new MockTransport(), client = new HostClient(transport, { id: () => 'rpc-1' });
  const events: HostMessage[] = [];
  client.subscribe(message => events.push(message));
  const pending = client.request<{ ok: boolean }>('thread/read', { threadId: 't' }, { hostId: 'local' });
  assert.equal(transport.sent[0]?.request?.id, 'rpc-1');
  transport.receive({ type: 'mcp-response', hostId: 'local', message: { id: 'rpc-1', result: { ok: true } } });
  assert.deepEqual(await pending, { ok: true });
  transport.receive({ type: 'mcp-notification', hostId: 'local', method: 'turn/completed', params: { threadId: 't' } });
  assert.equal(events.at(-1)?.type, 'mcp-notification');
});

test('HostClient rejects uncertain writes on timeout and resolves fetch replies', async () => {
  const transport = new MockTransport(), ids = ['write-1', 'fetch-1'];
  const client = new HostClient(transport, { id: () => ids.shift()!, timeoutMs: 10 });
  await assert.rejects(client.request('turn/start', { threadId: 't' }), error => error instanceof Error && 'uncertain' in error && error.uncertain === true);
  const pending = client.fetch<{ value: number }>('get-setting', { key: 'x' });
  assert.equal(transport.sent.at(-1)?.requestId, 'fetch-1');
  transport.receive({ type: 'fetch-response', requestId: 'fetch-1', responseType: 'success', body: { value: 7 } });
  assert.deepEqual(await pending, { value: 7 });
});

test('HostClient keeps shared object snapshots and closes pending requests', async () => {
  const transport = new MockTransport(), client = new HostClient(transport, { id: () => 'rpc-1' });
  transport.receive({ type: 'shared-object-updated', key: 'host_config', value: { id: 'local' } });
  assert.deepEqual(client.getSharedObjectSnapshotValue('host_config'), { id: 'local' });
  const pending = client.request('thread/read', { threadId: 't' });
  client.close();
  await assert.rejects(pending, /connection closed/i);
});

test('sidebar project fetch routes the envelope and body to the project owner', async () => {
  const transport = new MockTransport(), client = new HostClient(transport);
  for (const pinned of [true, false]) {
    const params = { hostId: 'fayu-dev-tsk', projectId: 'datgs', operation: 'pin', pinned };
    const pending = client.fetch('source-sidebar-project', params);
    const sent = transport.sent.at(-1)!;
    transport.receive({ type: 'fetch-response', requestId: sent.requestId, responseType: 'success', body: {} });
    await pending;
    assert.deepEqual(JSON.parse(String(sent.body)), params);
    assert.equal(sent.hostId, params.hostId);
  }
});

test('disconnect invalidates only the affected host and ignores stale replies', async () => {
  const transport = new MockTransport(), ids = ['old','other','new'];
  const client = new HostClient(transport, { id: () => ids.shift()! });
  const old = client.request('thread/resume', {}, {hostId:'ssh'});
  const local = client.request('thread/read', {});
  transport.receive({type:'codex-app-server-connection-changed',hostId:'ssh',state:'disconnected'});
  await assert.rejects(old, /closed/);
  const next = client.request('thread/resume', {}, {hostId:'ssh'});
  for (const id of ['old','other','new']) {
    transport.receive({type:'mcp-response',hostId:id === 'other' ? 'local' : 'ssh', message:{id,result:id}});
  }
  assert.deepEqual(await Promise.all([local,next]), ['other','new']);
  client.close();
});
