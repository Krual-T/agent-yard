import { createConnection } from 'node:net';
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { RpcError } from './codex.mjs';

const versions = { initialize: 0, 'thread-owner-discovery': 1,
  'thread-follower-read-model-settings': 1, 'thread-follower-start-turn': 2,
  'thread-follower-steer-turn': 1, 'thread-follower-interrupt-turn': 4 };
const MAX_FRAME = 32 * 1024 * 1024;

// Use the App's existing follower commands. Never acquire or remove its writer lock.
export class DesktopThreads extends EventEmitter {
  constructor(socketPath, codexHome, { timeout = 5000 } = {}) {
    super();
    this.socketPath = socketPath;
    this.historyPath = join(codexHome, 'thread_history_1.sqlite');
    this.timeout = timeout;
    this.pending = new Map();
    this.threads = new Map();
    this.clientId = 'initializing-client';
  }

  async connect() {
    if (this.clientId !== 'initializing-client') return;
    if (this.connecting) return this.connecting;
    if (!this.socketPath || this.closed) throw new RpcError('桌面会话连接不可用。');
    this.connecting = (async () => {
      const socket = createConnection(this.socketPath);
      this.socket = socket;
      let buffer = Buffer.alloc(0);
      socket.on('data', chunk => {
        try {
          buffer = Buffer.concat([buffer, chunk]);
          while (buffer.length >= 4) {
            const length = buffer.readUInt32LE(0);
            if (!length || length > MAX_FRAME) throw new Error('桌面消息长度无效。');
            if (buffer.length < length + 4) break;
            const message = JSON.parse(buffer.subarray(4, length + 4));
            buffer = buffer.subarray(length + 4);
            this.receive(message);
          }
        } catch { socket.destroy(); }
      });
      socket.on('error', () => {});
      socket.once('close', () => {
        if (this.socket !== socket) return;
        this.clientId = 'initializing-client';
        this.threads.clear();
        for (const entry of this.pending.values()) {
          clearTimeout(entry.timer);
          entry.reject(new RpcError('桌面连接已断开，请核对发送结果。', { uncertain: entry.mutating }));
        }
        this.pending.clear();
      });
      await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('error', reject); });
      const result = await this.request('initialize', { clientType: 'agents_workbench' });
      if (typeof result.result?.clientId !== 'string') throw new RpcError('桌面连接初始化回执无效。');
      this.clientId = result.result.clientId;
    })();
    try { await this.connecting; }
    catch (cause) { this.socket?.destroy(); throw cause; }
    finally { this.connecting = null; }
  }

  send(message) {
    const body = Buffer.from(JSON.stringify(message));
    if (body.length > MAX_FRAME) throw new RpcError('消息超过桌面连接的传输上限。');
    const header = Buffer.alloc(4);
    header.writeUInt32LE(body.length);
    this.socket.write(Buffer.concat([header, body]));
  }

  receive(message) {
    if (message.type === 'broadcast' && message.method === 'thread-queued-followups-changed') {
      const { hostId, conversationId } = message.params || {};
      // Treat the broadcast as an invalidation; read the authoritative queue
      // rather than exposing the desktop's serialized composer state.
      if (message.version === 2 && hostId === 'local' && typeof conversationId === 'string' && conversationId) {
        this.emit('queueChanged', conversationId);
      }
    } else if (message.type === 'client-discovery-request') {
      this.send({ type: 'client-discovery-response', requestId: message.requestId, response: { canHandle: false } });
    } else if (message.type === 'response') {
      const entry = this.pending.get(message.requestId);
      if (!entry) return;
      this.pending.delete(message.requestId);
      clearTimeout(entry.timer);
      if (message.resultType !== 'success') {
        // Owner errors are serialized as text, including delivery errors whose
        // outcome is unknown. Only a routing rejection proves nothing was sent.
        const uncertain = entry.mutating && !['no-client-found', 'request-version-mismatch'].includes(message.error);
        entry.reject(new RpcError(message.error || '桌面请求失败。', { uncertain }));
      } else if (message.method !== entry.method || entry.owner && message.handledByClientId !== entry.owner) {
        entry.reject(new RpcError('桌面回执与请求不匹配，请核对结果。', { uncertain: entry.mutating }));
      } else entry.resolve(message);
    }
  }

  request(method, params, owner, mutating = false) {
    if (!this.socket?.writable || !Object.hasOwn(versions, method)) return Promise.reject(new RpcError('桌面会话连接不可用。'));
    const requestId = randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new RpcError('桌面响应超时，请核对操作结果。', { uncertain: mutating }));
      }, this.timeout);
      this.pending.set(requestId, { resolve, reject, timer, mutating, method, owner });
      try { this.send({ type: 'request', requestId, sourceClientId: this.clientId, version: versions[method],
        method, params, targetClientId: owner, timeoutMs: this.timeout }); }
      catch (cause) { clearTimeout(timer); this.pending.delete(requestId); reject(cause); }
    });
  }

  latestTurn(id) {
    const db = new DatabaseSync(this.historyPath, { readOnly: true });
    try {
      // An unloaded app-server projects unfinished turns as interrupted. Only
      // consult the persisted status after the live App confirms ownership.
      const row = db.prepare('SELECT turn_id, status, error_json FROM thread_turns WHERE thread_id = ? ORDER BY rollout_ordinal DESC LIMIT 1').get(id);
      return row ? { id: row.turn_id, status: row.status, error: row.error_json ? JSON.parse(row.error_json) : null } : null;
    } finally { db.close(); }
  }

  async read(id) {
    if (!this.socketPath || this.closed) return null;
    let owner;
    try {
      await this.connect();
      owner = (await this.request('thread-owner-discovery', { hostId: 'local', conversationId: id })).handledByClientId;
    } catch (cause) {
      this.threads.delete(id);
      if (['ENOENT', 'ECONNREFUSED'].includes(cause.code) || cause.message === 'no-client-found') return null;
      throw cause;
    }
    if (typeof owner !== 'string' || !owner) throw new RpcError('桌面会话执行端回执不完整。');
    const reply = await this.request('thread-follower-read-model-settings', { conversationId: id }, owner);
    if (reply.result?.settings?.resumeState !== 'resumed') throw new RpcError('桌面正在恢复会话，请稍后重试。', { status: 409 });
    const turn = this.latestTurn(id), native = reply.result.settings;
    const state = { owner, turn, status: { type: turn?.status === 'inProgress' ? 'active' : 'idle',
      ...(turn?.status === 'inProgress' ? { activeFlags: [] } : {}) },
      settings: { model: native.model, modelProvider: native.modelProvider, reasoningEffort: native.reasoningEffort,
        ...(['default', 'plan'].includes(native.mode) ? { collaborationMode: native.mode } : {}) } };
    this.threads.set(id, state);
    return state;
  }

  get(id) { return this.threads.get(id); }

  async command(id, method, params, validate) {
    const current = await this.read(id);
    if (!current) throw new RpcError('原执行端连接已变化，请刷新会话后重试。', { status: 409 });
    validate?.(current);
    return (await this.request(method, { conversationId: id, ...params }, current.owner, true)).result;
  }

  async start(id, request) {
    const result = await this.command(id, 'thread-follower-start-turn', { turnStart: { request, context: { inheritThreadSettings: true } } });
    return result?.result;
  }

  async steer(id, input, clientUserMessageId, expectedTurnId, cwd) {
    // The owner uses this composer snapshot before dispatching turn/steer and
    // retains it on the optimistic message for recovery. Native input stays intact.
    const messageId = clientUserMessageId ?? randomUUID();
    const text = input.filter(item => item.type === 'text').map(item => item.text).join('\n');
    const restoreMessage = { id: messageId, text, cwd, createdAt: Date.now(), context: {
      prompt: text, workspaceRoots: cwd ? [cwd] : undefined,
      imageAttachments: input.flatMap((item, index) => item.type === 'image' || item.type === 'localImage'
        ? [{ id: `${messageId}-image-${index}`, src: item.type === 'image' ? item.url : item.path,
          ...(item.type === 'localImage' ? { localPath: item.path } : {}) }] : []),
      addedFiles: [], fileAttachments: [], pastedTextAttachments: [], commentAttachments: [],
    } };
    const result = await this.command(id, 'thread-follower-steer-turn', { input, clientUserMessageId: messageId, restoreMessage }, current => {
      if (current.turn?.status !== 'inProgress') throw new RpcError('no active turn to steer', { code: -32600 });
      if (current.turn.id !== expectedTurnId) throw new RpcError(`expected active turn id ${expectedTurnId} but found ${current.turn.id}`, { code: -32600 });
    });
    return result?.result;
  }

  async stop(id) {
    // App's unqualified user stop pauses the goal and cleans up descendants.
    const result = await this.command(id, 'thread-follower-interrupt-turn', { mode: 'user-stop' });
    if (result?.ok !== true) throw new RpcError('桌面停止回执不完整，请核对任务状态。', { uncertain: true });
    return { taskStop: true, interruptedTurnIds: result.interruptedTurnId ? [result.interruptedTurnId] : [],
      warnings: result.goalPauseError ? [result.goalPauseError] : [] };
  }

  async interrupt(id, expectedTurnId) {
    // With an expected turn, descendant-cleanup leaves the goal and other
    // conversations alone. The owner enforces the turn identity atomically.
    const result = await this.command(id, 'thread-follower-interrupt-turn', { expectedTurnId, mode: 'descendant-cleanup' });
    if (result?.ok !== true) throw new RpcError('桌面中断回执不完整，请核对任务状态。', { uncertain: true });
    return {};
  }

  close() { this.closed = true; this.socket?.destroy(); }
}
