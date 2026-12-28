import { createHash } from 'node:crypto';
import { chmodSync, lstatSync, mkdirSync, readFileSync, unlinkSync } from 'node:fs';
import { createServer, type Socket, type Server } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import type { AcpHarnessConfig, AcpPermissionPolicy } from '@agent-yard/agent-core';
import { LocalAcpRuntime } from './acp-local-runtime.ts';
import {
  ACP_DAEMON_PROTOCOL_VERSION,
  ACP_DAEMON_ERRORS as errors,
  type AcpDaemonInfo,
  type AcpRuntime,
} from './acp-runtime-types.ts';
import { listen, lockInstance, readFrames, write, type Frame } from './acp-daemon-protocol.ts';
export interface AcpDaemonOptions {
  socketPath: string;
  dataDir?: string;
  defaultCwd?: string;
  env?: NodeJS.ProcessEnv;
  harnesses?: readonly AcpHarnessConfig[];
  bundleSha256?: string | null;
  /** 仅单测隔离用；生产 CLI 入口默认启用抽象 socket 锁 */
  instanceLock?: boolean;
  idleSessionLimit?: number;
  idleSessionTtlMs?: number;
  idleProcessTtlMs?: number;
  evictionIntervalMs?: number;
  promptTimeoutMs?: number | null;
}

export interface RunningAcpDaemon {
  readonly socketPath: string;
  readonly info: () => AcpDaemonInfo;
  close(): Promise<void>;
}

function log(event: string, detail?: unknown) {
  console.error(JSON.stringify({ event, detail }));
}
function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}
function invalid(): never {
  throw Error('INVALID_PARAMS');
}
function seq(v: unknown) {
  if (v === undefined) return;
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) invalid();
  return v;
}
function peer(socket: Socket, r: LocalAcpRuntime) {
  const subscriptions = new Map<string, () => void>();
  let changes: (() => void) | undefined;
  socket.on('error', (e) => log('connection_error', e.message));
  socket.once('close', () => {
    changes?.();
    for (const off of subscriptions.values()) off();
    log('disconnect');
  });
  function dispatch(method: string, params: unknown = {}) {
    if (!object(params)) invalid();
    const p = params;
    const input = 'input' in p ? p.input : p;
    if (!object(input)) invalid();
    const str = (v: unknown) => (typeof v === 'string' && v ? v : invalid());
    if (method === 'daemon/hello') {
      const version = p.protocolVersion ?? p.clientVersion;
      if (version !== undefined && Number(version) !== ACP_DAEMON_PROTOCOL_VERSION)
        throw Error('PROTOCOL_VERSION_MISMATCH');
      const hello = r.hello(seq(p.afterChangeSeq));
      changes ??= r.onChange((params) => write(socket, { method: 'acp/change', params }));
      return hello;
    }
    if (method === 'daemon/info') return r.info;
    if (!method.startsWith('session/') && method !== 'harness/status') throw Error('METHOD_NOT_FOUND');
    const h = str(p.harnessId);
    r.harness(h);
    if (method === 'harness/status') return r.getHarnessStatus(h);
    for (const field of ['cwd', 'prompt', 'title', 'modelId', 'modeId', 'thoughtLevel', 'updatedAt']) {
      if (input[field] !== undefined && typeof input[field] !== 'string') invalid();
    }
    for (const field of ['refresh', 'skipInitialSnapshot', 'planMode']) {
      if (input[field] !== undefined && typeof input[field] !== 'boolean') invalid();
    }
    for (const field of ['mcpServers', 'attachments']) {
      if (input[field] !== undefined && !Array.isArray(input[field])) invalid();
    }
    for (const field of ['permissionPolicy', 'defaultPermissionPolicy']) {
      if (input[field] !== undefined && !['ask', 'accept-edits', 'full-access'].includes(str(input[field]))) invalid();
    }
    if (method === 'session/list') return r.listRemoteSessions(h, input.cwd as string | undefined);
    if (method === 'session/create') return r.createSession(h, input);
    const id = str(p.sessionId);
    const key = h + '\0' + id;
    if (method === 'session/load') return r.loadSession(h, id, input);
    if (method === 'session/fork') return r.forkSession(h, id, input);
    if (method === 'session/unsubscribe') {
      subscriptions.get(key)?.();
      subscriptions.delete(key);
      return { subscribed: false };
    }
    const record = r.harness(h).sessions.get(id);
    if (!record) throw Error('SESSION_NOT_FOUND');
    switch (method) {
      case 'session/get':
        return r.getCachedSession(h, id);
      case 'session/close':
        return r.closeSession(h, id);
      case 'session/subscribe': {
        const afterSeq = seq(p.afterSeq);
        subscriptions.get(key)?.();
        subscriptions.set(
          key,
          r.subscribeSession(h, id, (params) => write(socket, { method: 'acp/stream', params }), {
            afterSeq,
            skipInitialSnapshot: p.skipInitialSnapshot === true,
          }),
        );
        return { subscribed: true, eventSeq: record.eventSeq };
      }
      case 'session/prompt': {
        const text = input.text ?? input.prompt ?? '';
        if (
          typeof text !== 'string' ||
          (!text.trim() && (!Array.isArray(input.attachments) || !input.attachments.length))
        )
          invalid();
        return r.sendPrompt(h, id, { ...input, text });
      }
      case 'session/cancel':
        return r.cancelTurn(h, id);
      case 'session/respond_permission':
        return r.respondPermission(h, id, str(p.requestId), p.optionId === null ? null : str(p.optionId));
      case 'session/respond_elicitation': {
        if (!object(p.response) || !['accept', 'decline', 'cancel'].includes(str(p.response.action))) invalid();
        return r.respondElicitation(
          h,
          id,
          str(p.requestId),
          p.response as Parameters<AcpRuntime['respondElicitation']>[3],
          p.syntheticAnswer as Parameters<AcpRuntime['respondElicitation']>[4],
        );
      }
      case 'session/set_model':
        return r.setModel(h, id, str(p.modelId));
      case 'session/set_mode':
        return r.setMode(h, id, str(p.modeId));
      case 'session/set_config_option':
        return r.setConfigOption(h, id, str(p.configId), str(p.value));
      case 'session/set_permission_policy': {
        const policy = str(p.policy ?? p.permissionPolicy);
        if (!['ask', 'full-access', 'accept-edits'].includes(policy)) invalid();
        return r.setPermissionPolicy(h, id, policy as AcpPermissionPolicy);
      }
      case 'session/set_plan_mode':
        return r.setPlanMode(h, id, typeof p.enabled === 'boolean' ? p.enabled : invalid());
      case 'session/queue_delete':
        return r.deleteQueuedPrompt(h, id, str(p.itemId));
      case 'session/queue_send':
        return r.sendQueuedPrompt(h, id, str(p.itemId));
      case 'session/queue_reorder':
        if (!Array.isArray(p.ids)) invalid();
        return r.reorderQueuedPrompts(h, id, p.ids.map(str));
      default:
        throw Error('METHOD_NOT_FOUND');
    }
  }
  async function handle({ id, method, params }: Frame) {
    try {
      if (typeof method !== 'string' || (typeof id !== 'string' && typeof id !== 'number')) invalid();
      const reply = dispatch(method, params);
      const result = reply instanceof Promise ? await reply : reply;
      write(socket, { id, result: result ?? null });
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e);
      const message = /permission request not found/i.test(text)
        ? 'PERMISSION_NOT_FOUND'
        : /elicitation not found/i.test(text)
          ? 'ELICITATION_NOT_FOUND'
          : /session not found/i.test(text)
            ? 'SESSION_NOT_FOUND'
            : text;
      const code = Object.hasOwn(errors, message)
        ? errors[message as keyof typeof errors]
        : message === 'METHOD_NOT_FOUND'
          ? -32601
          : -32000;
      log('rpc_error', code);
      write(socket, { id: id ?? null, error: { code, message } });
    }
  }
  readFrames(
    socket,
    (frame) => void handle(frame),
    () => {
      log('invalid_frame');
      write(socket, { id: null, error: { code: -32600, message: 'Invalid Request' } });
      socket.end();
      socket.destroySoon();
    },
  );
}
export async function startAcpDaemon(options: AcpDaemonOptions): Promise<RunningAcpDaemon> {
  const socketPath = resolve(options.socketPath);
  const dataDir = options.dataDir ?? dirname(socketPath);
  for (const dir of [dataDir, dirname(socketPath)]) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lock = options.instanceLock === false ? undefined : await lockInstance(dataDir);
  const clients = new Set<Socket>();
  const r = new LocalAcpRuntime({ ...options, dataDir, socketPath });
  const server = createServer((socket) => {
    clients.add(socket);
    socket.once('close', () => clients.delete(socket));
    log('connect');
    peer(socket, r);
  });
  async function stop(s?: Server) {
    if (s?.listening) await new Promise<void>((resolve) => s.close(() => resolve()));
  }
  async function close() {
    for (const c of clients) c.destroy();
    await stop(server);
    await r.disconnect();
    await stop(lock);
  }
  try {
    const old = lstatSync(socketPath, { throwIfNoEntry: false });
    if (old) {
      if (!old.isSocket()) throw Error('Not a socket');
      unlinkSync(socketPath);
    }
    await listen(server, socketPath);
    chmodSync(socketPath, 0o600);
    log('start', socketPath);
    return { socketPath, info: () => r.info, close };
  } catch (e) {
    await close();
    throw e;
  }
}
if (import.meta.main) {
  const dataDir = resolve(process.env.AGENTS_DATA_DIR || '.local');
  const i = process.argv.indexOf('--socket');
  const socketPath = (i >= 0 ? process.argv[i + 1] : process.env.AGENTS_ACP_SOCKET) || join(dataDir, 'acp-daemon.sock');
  try {
    const daemon = await startAcpDaemon({
      dataDir,
      socketPath,
      bundleSha256: createHash('sha256')
        .update(readFileSync(import.meta.filename))
        .digest('hex'),
    });
    const shutdown = () => void daemon.close();
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (e) {
    log('fatal', String(e));
    process.exitCode = 1;
  }
}
