import { homedir } from 'node:os';
import { join } from 'node:path';
import { createConnection } from 'node:net';
import WebSocket from 'ws';

// A fresh client connection reuses the running daemon and its login.
const socketPath = process.env.AGENTS_CODEX_SOCKET || join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'app-server-control', 'app-server-control.sock');
const socket = new WebSocket('ws://localhost/', {
  createConnection: () => createConnection({ path: socketPath }), handshakeTimeout: 8_000,
});
const timeout = setTimeout(() => finish(new Error('现有 Codex 实例在 20 秒内未响应初始化。')), 20_000);
let done = false;
function send(value) { socket.send(JSON.stringify(value)); }
function finish(error) {
  if (done) return;
  done = true;
  clearTimeout(timeout);
  socket.close();
  if (error) { console.error(error.message); process.exitCode = 1; }
}
socket.on('error', finish);
socket.on('open', () => send({
  method: 'initialize', id: 1,
  params: { clientInfo: { name: 'agents_workbench', title: 'AGENTS Workbench', version: '0.1.0' } },
}));
socket.on('message', data => {
  const message = JSON.parse(String(data));
  if (message.id === 1) {
    if (message.error) return finish(new Error(message.error.message));
    console.log(JSON.stringify({ initialized: true, server: message.result }));
    send({ method: 'initialized', params: {} });
    send({ method: 'model/list', id: 2, params: {} });
  }
  if (message.id === 2) {
    if (message.error) return finish(new Error(message.error.message));
    console.log(JSON.stringify({ models: message.result.data.map(({ id, isDefault }) => ({ id, isDefault })) }));
    finish();
  }
});
