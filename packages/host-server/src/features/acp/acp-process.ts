import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { resolveExecutable } from './executable.ts';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcNotification {
  jsonrpc: '2.0';
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout> | null;
}

export interface AcpProcessOptions {
  closeTimeoutMs?: number;
  bin?: string;
  args?: string[];
  cwd?: string;
  env?: NodeJS.ProcessEnv;
}

export interface AcpInitializeResult {
  protocolVersion?: number;
  agentInfo?: { name?: string; version?: string };
  agentCapabilities?: Record<string, unknown>;
  authMethods?: Array<{ id: string; name?: string; description?: string }>;
}

/** Manages a single `agy acp` stdio JSON-RPC 2.0 subprocess. */
export class AcpProcess extends EventEmitter<{
  notification: [JsonRpcNotification];
  serverRequest: [JsonRpcRequest];
  exit: [number | null, NodeJS.Signals | null];
  stderr: [string];
}> {
  readonly bin: string;
  readonly args: string[];
  readonly cwd: string | undefined;
  readonly env: NodeJS.ProcessEnv | undefined;

  private proc: ChildProcessWithoutNullStreams | null = null;
  private buffer = '';
  private nextId = 1;
  private pending = new Map<number | string, PendingRpc>();
  private starting: Promise<AcpInitializeResult> | null = null;
  private initResult: AcpInitializeResult | null = null;
  private closed = false;
  private readonly closeTimeoutMs: number;
  private closing?: Promise<void>;

  constructor(options: AcpProcessOptions = {}) {
    super();
    this.bin = options.bin || process.env.AGENTS_ACP_BIN || 'agy';
    this.args = options.args ?? ['acp'];
    this.cwd = options.cwd;
    this.env = options.env;
    this.closeTimeoutMs = options.closeTimeoutMs ?? 1500;
  }

  get isRunning() {
    return this.proc !== null && this.proc.exitCode === null && !this.proc.killed;
  }

  get initializeResult() {
    return this.initResult;
  }

  async ensureStarted(): Promise<AcpInitializeResult> {
    if (this.closed) throw new Error('ACP service has been closed.');
    if (this.isRunning && this.initResult) return this.initResult;
    if (this.starting) return this.starting;
    this.starting = this.startInternal();
    try {
      return await this.starting;
    } finally {
      this.starting = null;
    }
  }

  private async startInternal(): Promise<AcpInitializeResult> {
    const env = this.env ?? process.env;
    // Resolve like an interactive shell would, so a service PATH without
    // ~/.local/bin still finds user-installed harness CLIs such as agy.
    const executable = resolveExecutable(this.bin, env) ?? this.bin;
    const child = spawn(executable, this.args, {
      // A missing directory cannot be used as a child cwd. ACP still receives
      // the requested session cwd in every RPC, while legacy callers that use
      // placeholder paths keep the host process's normal spawn behavior.
      cwd: this.cwd && existsSync(this.cwd) ? this.cwd : undefined,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.proc = child;
    this.buffer = '';

    const spawnError = new Promise<never>((_, reject) => {
      child.once('error', err => reject(new Error(`Failed to start ${this.bin}: ${err.message}`)));
    });

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => this.handleStdout(chunk));
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      this.emit('stderr', chunk);
    });
    child.on('exit', (code, signal) => {
      if (this.proc === child) {
        this.proc = null;
        this.initResult = null;
      }
      const err = new Error(`ACP process exited (code=${code ?? 'null'}, signal=${signal ?? 'null'})`);
      for (const [id, entry] of this.pending) {
        if (entry.timer) clearTimeout(entry.timer);
        entry.reject(err);
        this.pending.delete(id);
      }
      this.emit('exit', code, signal);
    });

    const result = await Promise.race([
      spawnError,
      this.request<AcpInitializeResult>('initialize', {
        protocolVersion: 1,
        clientCapabilities: { elicitation: { form: {} } },
        clientInfo: { name: 'agent-yard', version: '0.1.0' },
      }, 20_000),
    ]);
    this.initResult = result ?? {};
    return this.initResult;
  }

  private handleStdout(chunk: string) {
    this.buffer += chunk;
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() ?? '';
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }
      const hasId = msg.id !== undefined && msg.id !== null;
      const hasMethod = typeof msg.method === 'string';
      if (hasId && !hasMethod) {
        const id = msg.id as number | string;
        const entry = this.pending.get(id);
        if (!entry) continue;
        this.pending.delete(id);
        if (entry.timer) clearTimeout(entry.timer);
        if (msg.error && typeof msg.error === 'object') {
          const errObj = msg.error as { message?: unknown; code?: unknown };
          entry.reject(new Error(typeof errObj.message === 'string' ? errObj.message : `ACP RPC error (${String(errObj.code ?? '')})`));
        } else {
          entry.resolve(msg.result);
        }
      } else if (hasId && hasMethod) {
        this.emit('serverRequest', msg as unknown as JsonRpcRequest);
      } else if (hasMethod) {
        this.emit('notification', msg as unknown as JsonRpcNotification);
      }
    }
  }

  private writeLine(payload: unknown) {
    if (!this.proc || !this.proc.stdin.writable) {
      throw new Error('ACP process is not running.');
    }
    this.proc.stdin.write(JSON.stringify(payload) + '\n');
  }

  request<T = unknown>(method: string, params: Record<string, unknown> = {}, timeoutMs: number | null = 60_000): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      const hasTimeout = typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0;
      const timer = hasTimeout
        ? setTimeout(() => {
            this.pending.delete(id);
            reject(new Error(`ACP request timed out: ${method}`));
          }, timeoutMs)
        : null;
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      });
      try {
        this.writeLine({ jsonrpc: '2.0', id, method, params });
      } catch (error) {
        if (timer) clearTimeout(timer);
        this.pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  notify(method: string, params: Record<string, unknown> = {}) {
    this.writeLine({ jsonrpc: '2.0', method, params });
  }

  respond(id: number | string, result: unknown) {
    this.writeLine({ jsonrpc: '2.0', id, result });
  }

  respondError(id: number | string, code: number, message: string) {
    this.writeLine({ jsonrpc: '2.0', id, error: { code, message } });
  }

  async close(): Promise<void> {
    if (this.closing) return this.closing;
    this.closed = true;
    const child = this.proc;
    this.proc = null;
    this.initResult = null;
    for (const [id, entry] of this.pending) {
      if (entry.timer) clearTimeout(entry.timer);
      entry.reject(new Error('ACP service closed.'));
      this.pending.delete(id);
    }
    if (child) this.closing = this.stopChild(child);
    return this.closing;
  }

  private async stopChild(child: ChildProcessWithoutNullStreams) {
    const signalAndWait = (signal: NodeJS.Signals, timeout: number) => {
      if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
      return new Promise<void>(resolve => {
        const done = () => {
          clearTimeout(timer);
          child.off('exit', done);
          resolve();
        };
        const timer = setTimeout(done, timeout).unref();
        child.once('exit', done);
        child.kill(signal);
      });
    };
    try {
      try { child.stdin.end(); } catch {}
      await signalAndWait('SIGTERM', this.closeTimeoutMs);
      await signalAndWait('SIGKILL', 500);
    } finally {
      for (const stream of [child.stdin, child.stdout, child.stderr]) {
        try { stream.destroy(); } catch {}
      }
    }
  }
}
