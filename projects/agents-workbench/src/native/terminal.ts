import { spawn } from 'node-pty';
import type { IPty } from 'node-pty';
import { realpath, stat } from 'node:fs/promises';
import { basename, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
import { sshArguments } from './ssh.ts';
import type { SshHost } from './ssh.ts';
import type { TerminalCreate, TerminalEvent, TerminalOperation, TerminalSnapshot } from './terminal-protocol.ts';

const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
function dimension(value: unknown, fallback: number) {
  if (value == null) return fallback;
  if (!Number.isInteger(value) || Number(value) < 1 || Number(value) > 1000) throw new Error('无效的终端尺寸');
  return Number(value);
}
interface Session extends TerminalSnapshot {
  id: string;
  hostId: string;
  conversationId?: string;
  process?: IPty;
  opening: Promise<void>;
  closed: boolean;
  attached: boolean;
  cancel?: () => void;
  exited: Promise<void>;
  didExit: () => void;
}
interface Options {
  workspace: string;
  hosts: ReadonlyMap<string, SshHost>;
  send(event: TerminalEvent): void;
}

/** Each WebSocket owns its shells. Disconnect never leaves a detached process. */
export class TerminalHost {
  private readonly sessions = new Map<string, Session>();
  private readonly closing = new Set<Promise<void>>();
  private disposed = false;
  private readonly options: Options;
  constructor(options: Options) { this.options = options; }

  async request(operation: TerminalOperation, args: unknown[]) {
    if (!Array.isArray(args)) throw new Error('需要终端参数');
    switch (operation) {
      case 'create': return this.create(args[0] as TerminalCreate);
      case 'attach': return this.attach(args[0] as TerminalCreate);
      case 'attachExisting': return this.attach(args[0] as TerminalCreate, true);
      case 'close': return this.close(String(args[0]));
      case 'write': {
        const session = this.session(args[0]);
        if (typeof args[1] !== 'string' || args[1].length > 1024 * 1024) throw new Error('无效的终端输入');
        await session.opening;
        if (session.closed) throw new Error('终端已关闭，请重新打开');
        session.process!.write(args[1]);
        return;
      }
      case 'resize': {
        const session = this.session(args[0]);
        const cols = dimension(args[1], 80), rows = dimension(args[2], 24);
        await session.opening;
        if (!session.closed) {
          // The original renderer requests a forced redraw even at the same size.
          if (args[3] === true && session.process!.cols === cols && session.process!.rows === rows) session.process!.resize(cols === 1 ? 2 : cols - 1, rows);
          session.process!.resize(cols, rows);
        }
        return;
      }
      // App's getShellCwd converts a selected target path for shell syntax;
      // it does not query the process cwd. POSIX shells use that path unchanged.
      case 'getShellCwd': this.session(args[0]); return typeof args[1] === 'string' ? args[1] : null;
      case 'getThreadSnapshot': {
        const session = [...this.sessions.values()].reverse().find(session => session.conversationId === args[0]);
        return session ? { cwd: session.cwd, shell: session.shell, buffer: session.buffer, truncated: session.truncated } : null;
      }
      default: throw new Error('未接入的终端操作：' + String(operation));
    }
  }

  private session(id: unknown) {
    const session = this.sessions.get(String(id));
    if (!session || session.closed) throw new Error('终端已关闭，请重新打开');
    return session;
  }

  private async create(request: TerminalCreate) {
    if (this.disposed) throw new Error('终端连接已关闭');
    if (!request || typeof request.sessionId !== 'string' || !request.sessionId || request.sessionId.length > 256) throw new Error('需要终端 sessionId');
    if (request.environmentId != null) throw new Error('当前终端支持本机与已登记 SSH 项目');
    const hostId = request.hostId ?? 'local';
    if (hostId !== 'local' && !this.options.hosts.has(hostId)) throw new Error('未登记的执行主机：' + hostId);
    const cwd = request.cwd ?? (hostId === 'local' ? this.options.workspace : null);
    if (typeof cwd !== 'string' || !isAbsolute(cwd) || cwd.includes('\0')) throw new Error('终端需要所选主机上的绝对目录');
    const cols = dimension(request.cols, 80), rows = dimension(request.rows, 24);
    const existing = this.sessions.get(request.sessionId);
    if (existing) {
      if (existing.hostId !== hostId || existing.cwd !== cwd || existing.conversationId !== request.conversationId) throw new Error('终端目标已变化，请新建终端');
      await existing.opening;
      this.replay(existing);
      return;
    }
    let didExit!: () => void;
    const exited = new Promise<void>(resolve => { didExit = resolve; });
    const session: Session = { id: request.sessionId, hostId, cwd, conversationId: request.conversationId, shell: '', buffer: '', truncated: false,
      closed: false, attached: false, opening: Promise.resolve(), exited, didExit };
    this.sessions.set(session.id, session);
    session.opening = this.start(session, cols, rows).catch(async error => { await this.close(session.id); throw error; });
    await session.opening;
  }

  private async start(session: Session, cols: number, rows: number) {
    const host = this.options.hosts.get(session.hostId);
    if (!host) {
      const cwd = await realpath(session.cwd);
      if (!(await stat(cwd)).isDirectory()) throw new Error('终端工作目录不存在');
      if (session.closed) return;
    }
    if (session.closed) return;
    const marker = 'AGENTS_TERMINAL_' + randomUUID();
    // cwd is interpreted exclusively on the selected remote host, before shell startup.
    const payload = `cd -- ${quote(session.cwd)} || exit; printf '\\036%s\\037%s\\037' ${quote(marker)} "\${SHELL:-/bin/sh}"; exec "\${SHELL:-/bin/sh}" -i`;
    const shell = process.env.SHELL || '/bin/bash';
    const command = host ? 'ssh' : shell;
    const args = host ? [...sshArguments(host, true), 'exec /bin/sh -c ' + quote(payload)] : ['-i'];
    const terminal = spawn(command, args, { cwd: host ? this.options.workspace : session.cwd, cols, rows,
      name: 'xterm-256color', env: { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' } });
    session.process = terminal;
    let prefix = '';
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('SSH 终端连接超时')), 20_000);
      timer.unref();
      const ready = (shell: string) => {
        clearTimeout(timer);
        session.shell = basename(shell);
        session.attached = true;
        this.replay(session);
        resolve();
      };
      session.cancel = () => { clearTimeout(timer); reject(new Error('终端已关闭')); };
      terminal.onData(data => {
        if (session.closed) return;
        if (host && !session.attached) {
          prefix += data;
          const begin = prefix.indexOf('\x1e' + marker + '\x1f');
          const end = begin < 0 ? -1 : prefix.indexOf('\x1f', begin + marker.length + 2);
          if (end >= 0) {
            const shell = prefix.slice(begin + marker.length + 2, end);
            this.output(session, prefix.slice(0, begin));
            const rest = prefix.slice(end + 1);
            prefix = '';
            ready(shell);
            this.output(session, rest);
          } else if (prefix.length > 256 * 1024) reject(new Error('SSH 登录输出过大，终端尚未就绪'));
        } else this.output(session, data);
      });
      terminal.onExit(({ exitCode, signal }) => {
        clearTimeout(timer);
        session.didExit();
        if (!session.attached) reject(new Error('终端启动失败：' + prefix.slice(-2000).trim()));
        if (this.sessions.get(session.id) === session) this.sessions.delete(session.id);
        session.closed = true;
        if (!this.sessions.has(session.id)) this.options.send({ type: 'exit', sessionId: session.id, code: exitCode, signal: signal ? String(signal) : null });
      });
      if (!host) ready(shell);
    });
  }

  private output(session: Session, data: string) {
    if (!data) return;
    session.truncated ||= session.buffer.length + data.length > 16000;
    session.buffer = (session.buffer + data).slice(-16000);
    if (session.attached) this.options.send({ type: 'data', sessionId: session.id, data });
  }

  private replay(session: Session) {
    this.options.send({ type: 'init-log', sessionId: session.id, log: session.buffer });
    this.options.send({ type: 'attached', sessionId: session.id, cwd: session.cwd, shell: session.shell });
  }

  private async attach(request: TerminalCreate, existingOnly = false) {
    const session = this.sessions.get(request.sessionId);
    if (!session) { if (existingOnly) return false; await this.create(request); return; }
    if (session.hostId !== (request.hostId ?? 'local') || session.conversationId !== request.conversationId || request.cwd != null && session.cwd !== request.cwd) {
      if (existingOnly) return false;
      throw new Error('终端目标已变化，请新建终端');
    }
    await session.opening;
    this.replay(session);
    return existingOnly ? true : undefined;
  }

  async close(id: string) {
    const session = this.sessions.get(id);
    if (!session) return;
    this.sessions.delete(id);
    session.closed = true;
    session.cancel?.();
    if (!session.process) { session.didExit(); return; }
    const terminal = session.process;
    const cleanup = (async () => {
      terminal.kill();
      const timer = setTimeout(() => terminal.kill('SIGKILL'), 1000);
      try { await session.exited; } finally { clearTimeout(timer); }
    })();
    this.closing.add(cleanup);
    try { await cleanup; } finally { this.closing.delete(cleanup); }
  }

  async closeHost(hostId: string) { await Promise.all([...this.sessions.values()].filter(session => session.hostId === hostId).map(session => this.close(session.id))); }
  async dispose() {
    this.disposed = true;
    await Promise.all([...this.sessions.keys()].map(id => this.close(id)));
    await Promise.all(this.closing);
  }
}
