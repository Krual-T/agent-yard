import { randomUUID } from 'node:crypto';
import { userInfo } from 'node:os';
import { isAbsolute } from 'node:path';
import { RpcError } from './codex.mjs';

const OUTPUT_BYTES = 2 * 1024 * 1024;
const CHUNK_BYTES = 64 * 1024;

function fail(message, status = 400, code) { return new RpcError(message, { status, code }); }

export function terminalSize({ cols, rows } = {}) {
  if (![cols, rows].every(value => Number.isInteger(value) && value >= 1 && value <= 65535)) {
    throw fail('终端行列数必须是 1 到 65535 的整数。');
  }
  return { cols, rows };
}

function defaultShell() {
  const shell = process.env.SHELL || userInfo().shell;
  return typeof shell === 'string' && isAbsolute(shell) ? shell : '/bin/sh';
}

/** Owns only process handles created by this workbench connection. */
export class TerminalManager {
  constructor(connection, { onUpdate = () => {}, shell = defaultShell(), outputBytes = OUTPUT_BYTES } = {}) {
    this.connection = connection;
    this.onUpdate = onUpdate;
    this.shell = shell;
    this.outputBytes = outputBytes;
    this.chunkBytes = Math.min(CHUNK_BYTES, outputBytes);
    this.terminals = new Map();
    this.handles = new Map();
    this.onMessage = message => this.receive(message);
    this.onStatus = () => { if (!connection.connected) this.disconnected(); };
    connection.on('message', this.onMessage);
    connection.on('status', this.onStatus);
  }

  metadata(terminal) {
    const { id, threadId, cwd, shell, status, exitCode, error, cols, rows, lastSeq } = terminal;
    return { id, threadId, cwd, shell, status, cols, rows, lastSeq,
      ...(exitCode != null ? { exitCode } : {}), ...(error ? { error } : {}) };
  }

  get(id) {
    const terminal = this.terminals.get(id);
    if (!terminal) throw fail('未找到该工作台终端，可能已经关闭。', 404, 'TERMINAL_NOT_FOUND');
    return terminal;
  }

  list({ threadId = null, cwd }) {
    return [...this.terminals.values()].filter(terminal => terminal.threadId === threadId && terminal.cwd === cwd)
      .map(terminal => this.metadata(terminal));
  }

  bind(id, { threadId, cwd }) {
    const terminal = this.get(id);
    if (terminal.cwd !== cwd || (terminal.threadId != null && terminal.threadId !== threadId)) {
      throw fail('终端只能关联到同一目录中新建的会话。', 409);
    }
    if (terminal.threadId !== threadId) {
      terminal.threadId = threadId;
      this.notify(terminal);
    }
    return this.metadata(terminal);
  }

  snapshot(id, after = 0) {
    if (!Number.isSafeInteger(after) || after < 0) throw fail('终端输出游标无效。');
    const terminal = this.get(id);
    const oldestSeq = terminal.chunks[0]?.seq ?? terminal.lastSeq + 1;
    const truncated = after < oldestSeq - 1;
    return { terminal: this.metadata(terminal),
      chunks: terminal.chunks.filter(chunk => truncated || chunk.seq > after)
        .map(({ seq, bytes }) => ({ seq, dataBase64: bytes.toString('base64') })),
      oldestSeq, lastSeq: terminal.lastSeq, truncated };
  }

  notify(terminal, immediate = true) {
    if (!immediate) {
      if (!terminal.notification) {
        terminal.notification = setTimeout(() => {
          terminal.notification = null;
          this.notify(terminal);
        }, 25);
        terminal.notification.unref();
      }
      return;
    }
    clearTimeout(terminal.notification);
    terminal.notification = null;
    const { id, threadId, cwd, lastSeq, status } = terminal;
    this.onUpdate({ id, threadId, cwd, lastSeq, status });
  }

  async create({ threadId = null, cwd, cols, rows }) {
    terminalSize({ cols, rows });
    if (!this.connection.connected) throw fail('尚未连接 Codex，无法创建终端。', 503);
    const id = randomUUID();
    const terminal = { id, processHandle: 'agents-workbench:' + id, threadId, cwd, shell: this.shell,
      cols, rows, status: 'starting', chunks: [], bytes: 0, lastSeq: 0, notification: null };
    // Register before dispatch so output/exit can arrive before the spawn reply.
    this.terminals.set(id, terminal);
    this.handles.set(terminal.processHandle, terminal);
    terminal.spawnPromise = Promise.resolve().then(() => this.connection.request('process/spawn', {
      processHandle: terminal.processHandle, command: [terminal.shell, '-l'], cwd,
      tty: true, size: { cols, rows }, streamStdin: true, streamStdoutStderr: true,
      timeoutMs: null, outputBytesCap: null,
      env: { TERM: 'xterm-256color', TERMINFO: null, TERMINFO_DIRS: null },
    }, { mutating: true })).then(() => {
      if (terminal.status === 'starting') { terminal.status = 'running'; this.notify(terminal); }
    }).catch(cause => {
      terminal.spawnFailed = !cause.uncertain;
      if (terminal.spawnFailed) this.handles.delete(terminal.processHandle);
      if (!['exited', 'disconnected', 'closed'].includes(terminal.status)) {
        terminal.status = cause.uncertain ? 'uncertain' : 'failed';
        terminal.error = cause.message;
        this.notify(terminal);
      }
      throw this.operationError(cause, terminal);
    });
    this.notify(terminal);
    await terminal.spawnPromise;
    return this.metadata(terminal);
  }

  receive({ method, params = {} }) {
    if (method !== 'process/outputDelta' && method !== 'process/exited') return;
    const terminal = this.handles.get(params.processHandle);
    if (!terminal) return;
    if (method === 'process/outputDelta') {
      const bytes = Buffer.from(params.deltaBase64 || '', 'base64');
      for (let offset = 0; offset < bytes.length; offset += this.chunkBytes) {
        const chunk = Buffer.from(bytes.subarray(offset, offset + this.chunkBytes));
        terminal.chunks.push({ seq: ++terminal.lastSeq, bytes: chunk });
        terminal.bytes += chunk.length;
        while (terminal.bytes > this.outputBytes) terminal.bytes -= terminal.chunks.shift().bytes.length;
      }
      if (bytes.length) this.notify(terminal, false);
      return;
    }
    terminal.status = 'exited';
    terminal.exitCode = params.exitCode;
    terminal.error = null;
    this.handles.delete(terminal.processHandle);
    this.notify(terminal);
  }

  disconnected() {
    for (const terminal of this.handles.values()) {
      terminal.status = 'disconnected';
      terminal.error = '与 Codex 的连接已断开；此终端的输出已保留。';
      this.notify(terminal);
    }
    this.handles.clear();
  }

  writable(terminal) {
    if (!this.connection.connected || terminal.status === 'disconnected') throw fail('终端连接已断开，请新建终端。', 409);
    if (terminal.status !== 'running') throw fail('此终端当前无法接收输入或调整大小。', 409);
  }

  operationError(cause, terminal) {
    const error = new RpcError(cause.message, { code: cause.code, status: cause.status, uncertain: cause.uncertain });
    error.terminalId = terminal.id;
    return error;
  }

  sequence(terminal, action) {
    const operation = (terminal.operation || Promise.resolve()).catch(() => {}).then(action);
    terminal.operation = operation;
    return operation;
  }

  async write(id, data) {
    const terminal = this.get(id);
    if (typeof data !== 'string' || !data.length) throw fail('终端输入不能为空。');
    return this.sequence(terminal, async () => {
      this.writable(terminal);
      try {
        await this.connection.request('process/writeStdin', { processHandle: terminal.processHandle,
          deltaBase64: Buffer.from(data, 'utf8').toString('base64') }, { mutating: true });
      } catch (cause) { throw this.operationError(cause, terminal); }
    });
  }

  async resize(id, size) {
    const terminal = this.get(id);
    terminalSize(size);
    return this.sequence(terminal, async () => {
      this.writable(terminal);
      if (terminal.cols === size.cols && terminal.rows === size.rows) return;
      try {
        await this.connection.request('process/resizePty', { processHandle: terminal.processHandle, size }, { mutating: true });
        terminal.cols = size.cols;
        terminal.rows = size.rows;
        this.notify(terminal);
      } catch (cause) { throw this.operationError(cause, terminal); }
    });
  }

  async close(id) {
    const terminal = this.get(id);
    if (terminal.closePromise) return terminal.closePromise;
    const previousStatus = terminal.status;
    let failureStatus = previousStatus;
    const wasStarting = previousStatus === 'starting';
    // Closing cancels queued, undispatched input instead of waiting behind it.
    terminal.status = 'closing';
    this.notify(terminal);
    terminal.closePromise = (async () => {
      if (wasStarting) {
        await terminal.spawnPromise.catch(() => {});
        failureStatus = terminal.status === 'closing' ? 'running' : terminal.status;
      }
      if (this.connection.connected && this.handles.has(terminal.processHandle) && !terminal.spawnFailed) {
        terminal.status = 'closing';
        await this.connection.request('process/kill', { processHandle: terminal.processHandle }, { mutating: true });
      }
      this.terminals.delete(id);
      this.handles.delete(terminal.processHandle);
      terminal.status = 'closed';
      this.notify(terminal);
      return { closed: true };
    })().catch(cause => {
      // A native exit that raced a rejected kill already confirms cleanup.
      if (terminal.status === 'exited' || terminal.status === 'disconnected') {
        this.terminals.delete(id);
        this.handles.delete(terminal.processHandle);
        terminal.status = 'closed';
        this.notify(terminal);
        return { closed: true };
      }
      terminal.status = cause.uncertain ? 'uncertain' : failureStatus;
      terminal.error = cause.message;
      terminal.closePromise = null;
      this.notify(terminal);
      throw this.operationError(cause, terminal);
    });
    return terminal.closePromise;
  }

  dispose() {
    this.connection.off('message', this.onMessage);
    this.connection.off('status', this.onStatus);
    for (const terminal of this.terminals.values()) clearTimeout(terminal.notification);
  }
}
