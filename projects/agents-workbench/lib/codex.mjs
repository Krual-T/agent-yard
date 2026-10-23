import { EventEmitter } from 'node:events';
import { createConnection } from 'node:net';
import WebSocket from 'ws';

export class RpcError extends Error {
  constructor(message, { code, status = 502, uncertain = false } = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.uncertain = uncertain;
  }
}

/** One independent client of an existing daemon; never owns its lifecycle. */
export class CodexConnection extends EventEmitter {
  constructor(socketPath, { timeout = 30_000 } = {}) {
    super();
    this.socketPath = socketPath;
    this.timeout = timeout;
    this.pending = new Map();
    this.nextId = 0;
    this.eventCursor = 0;
    this.connected = false;
    this.closed = false;
    this.server = null;
    this.models = [];
    this.lastError = null;
  }

  async connect() {
    if (this.connected) return;
    if (this.connecting) return this.connecting;
    if (this.closed) throw new RpcError('工作台连接已关闭。');
    this.connecting = this.open();
    try { await this.connecting; } finally { this.connecting = null; }
  }

  async open() {
    const socket = new WebSocket('ws://localhost/', {
      createConnection: () => createConnection({ path: this.socketPath }), handshakeTimeout: 8_000,
    });
    this.socket = socket;
    socket.on('message', data => this.receive(data));
    socket.on('error', error => { this.lastError = error.message; });
    socket.on('close', () => {
      if (socket !== this.socket) return;
      this.connected = false;
      this.rejectPending('与现有 Codex 的连接已断开。');
      if (!this.closed) this.emit('status');
    });
    try {
      await new Promise((resolve, reject) => {
        socket.once('open', resolve);
        socket.once('error', reject);
        socket.once('close', () => reject(new Error('连接在初始化前关闭。')));
      });
      const initialized = await this.request('initialize', {
        clientInfo: { name: 'agents_workbench', title: 'AGENTS Workbench', version: '0.1.0' },
        capabilities: { experimentalApi: true },
      });
      this.server = initialized;
      socket.send(JSON.stringify({ method: 'initialized', params: {} }));
      const models = await this.request('model/list', {});
      this.models = (models.data || []).map(({ id, model, displayName, isDefault }) => ({
        id: model || id, displayName: displayName || model || id, isDefault,
      }));
      this.connected = true;
      this.lastError = null;
      this.emit('status');
    } catch (error) {
      this.lastError = `连接已有 Codex 失败：${error.message}`;
      socket.terminate();
      this.rejectPending(this.lastError);
      throw new RpcError(this.lastError);
    }
  }

  receive(data) {
    let message;
    try { message = JSON.parse(String(data)); } catch { return; }
    if (!message.method && message.id != null) {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      clearTimeout(pending.timer);
      if (message.error) {
        pending.reject(new RpcError(message.error.message, { code: message.error.code }));
      } else {
        // Capture at dispatch time, before another message in the same WS buffer.
        pending.resolve({ result: message.result, eventCursor: this.eventCursor });
      }
      return;
    }
    if (message.method) {
      this.eventCursor += 1;
      this.emit('message', { ...message, seq: this.eventCursor });
    }
  }

  request(method, params, options) {
    return this.requestWithCursor(method, params, options).then(reply => reply.result);
  }

  requestWithCursor(method, params, { mutating = false } = {}) {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      return Promise.reject(new RpcError('尚未连接现有 Codex。', { status: 503 }));
    }
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new RpcError(mutating ? '请求结果待确认，请重新读取会话后核对，避免重复发送。' : 'Codex 响应超时，请重试读取。', {
          code: 'TIMEOUT', status: 504, uncertain: mutating,
        }));
      }, this.timeout);
      this.pending.set(id, { resolve, reject, timer, mutating });
      try {
        this.socket.send(JSON.stringify({ id, method, params }), error => {
          if (!error || !this.pending.has(id)) return;
          this.pending.delete(id);
          clearTimeout(timer);
          reject(new RpcError(error.message, { uncertain: mutating }));
        });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(new RpcError(error.message, { uncertain: mutating }));
      }
    });
  }

  respond(id, result) {
    if (!this.connected) throw new RpcError('连接已断开，请重新读取会话。', { status: 503 });
    return new Promise((resolve, reject) => {
      this.socket.send(JSON.stringify({ id, result }), error => error
        ? reject(new RpcError('回答发送结果待确认，请核对请求状态。', { uncertain: true }))
        : resolve());
    });
  }

  rejectPending(message) {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(new RpcError(message, { uncertain: pending.mutating }));
    }
    this.pending.clear();
  }

  close() {
    this.closed = true;
    this.connected = false;
    this.rejectPending('工作台已关闭连接；Codex 进程继续运行。');
    this.socket?.terminate();
  }
}
