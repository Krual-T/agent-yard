import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('equal RPC ids on separate hosts retain separate pending results after the browser connection is lost', async () => {
  const received: any[] = [], sockets: BrowserSocket[] = [];
  class BrowserSocket extends EventTarget {
    static OPEN = 1;
    sent: any[] = [];
    constructor() { super(); sockets.push(this); }
    send(value: string) { this.sent.push(JSON.parse(value)); }
    message(value: unknown) { this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(value) })); }
  }
  const window: any = { postMessage: (message: unknown) => received.push(message), addEventListener() {} };
  runInNewContext(await readFile(new URL('../.local/native-host.js', import.meta.url), 'utf8'), {
    window, WebSocket: BrowserSocket, location: { origin: 'http://workbench.test', href: 'http://workbench.test/' },
    setTimeout() {}, matchMedia: () => ({ matches: false }), performance: { timeOrigin: 0 },
  });
  const socket = sockets[0]!;
  socket.dispatchEvent(new Event('open'));
  const remote = 'remote-ssh-discovered:work';
  await Promise.all(['local', remote].map(hostId => window.electronBridge.sendMessageFromView({
    type: 'mcp-request', hostId, request: { id: 1, method: 'turn/start', params: { threadId: 'shared-id' } },
  })));
  socket.message({ type: 'mcp-response', hostId: 'local', message: { id: 1, result: {} } });
  socket.message({ type: 'codex-app-server-connection-changed', hostId: remote, state: 'connected', transport: 'websocket' });
  socket.dispatchEvent(new Event('close'));
  const failures = received.filter(message => message.type === 'mcp-response' && message.message.error);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].hostId, remote);
  assert.equal(failures[0].message.id, 1);
  assert.equal(failures[0].message.error.data.uncertain, true);
  assert.equal(socket.sent.length, 2);
  assert.ok(received.some(message => message.type === 'codex-app-server-connection-changed' && message.hostId === remote && message.state === 'disconnected'));
});
