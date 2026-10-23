import { constants } from 'node:fs';
import { access, chmod, lstat, mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { createConnection, createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';

const DEFAULT_ADAPTER = '/usr/lib/chatgpt/resources/plugins/openai-bundled/plugins/codex-app-tools/server.mjs';
const MAX_FRAME_BYTES = 8 * 1024 * 1024;
const MAX_PENDING_CALLS = 128;

/** Hosts the native pipe consumed by the installed official Codex App Tools MCP adapter. */
export async function createAppTools({ tools, callTool, adapterPath = DEFAULT_ADAPTER, socketPath }) {
  adapterPath = resolve(adapterPath);
  try {
    await access(adapterPath, constants.R_OK);
    if (!(await stat(adapterPath)).isFile()) throw new Error('不是文件');
  } catch (cause) {
    throw new Error(`无法读取官方 Codex App Tools 适配器：${adapterPath}。`, { cause });
  }
  if (!Array.isArray(tools) || typeof callTool !== 'function') throw new TypeError('需要工具目录和 callTool 处理函数。');

  const temporary = socketPath == null;
  const directory = temporary ? await mkdtemp('/tmp/aw-') : dirname(resolve(socketPath));
  socketPath = temporary ? join(directory, 'tools.sock') : resolve(socketPath);
  if (Buffer.byteLength(socketPath) > 107) throw new Error(`App Tools Unix socket 路径超过 107 字节，请缩短数据目录：${socketPath}`);
  if (!temporary) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const parent = await lstat(directory);
    if (!parent.isDirectory() || parent.uid !== process.getuid() || (parent.mode & 0o077)) {
      throw new Error(`App Tools socket 需要当前用户拥有的私有目录（0700）：${directory}`);
    }
    const existing = await lstat(socketPath).catch(cause => { if (cause.code !== 'ENOENT') throw cause; return null; });
    if (existing) {
      if (!existing.isSocket() || existing.uid !== process.getuid() || (existing.mode & 0o077)) {
        throw new Error(`App Tools socket 路径已被其他内容占用：${socketPath}`);
      }
      const active = await new Promise((resolve, reject) => {
        const probe = createConnection({ path: socketPath });
        const finish = value => { probe.destroy(); resolve(value); };
        probe.setTimeout(300, () => finish(true));
        probe.once('connect', () => finish(true));
        probe.once('error', cause => {
          probe.destroy();
          if (['ECONNREFUSED', 'ENOENT'].includes(cause.code)) resolve(false);
          else reject(cause);
        });
      });
      if (active) throw new Error(`App Tools socket 已由运行中的实例使用：${socketPath}`);
      const current = await lstat(socketPath).catch(cause => { if (cause.code !== 'ENOENT') throw cause; return null; });
      if (current && (current.ino !== existing.ino || current.dev !== existing.dev)) throw new Error('App Tools socket 在启动时发生变化，请重试。');
      if (current) await rm(socketPath);
    }
  }
  const clients = new Set();
  let closing;
  const server = createServer(socket => {
    if (closing) { socket.destroy(); return; }
    const pending = new Map();
    const header = Buffer.alloc(4);
    let headerBytes = 0;
    let payload = null;
    let payloadBytes = 0;
    let disconnected = false;
    const stop = () => {
      if (disconnected) return;
      disconnected = true;
      for (const controller of pending.values()) controller.abort();
      pending.clear();
      payload = null;
      clients.delete(socket);
    };
    clients.add(socket);
    socket.once('close', stop);
    socket.on('error', () => { stop(); socket.destroy(); });

    function respond(id, value) {
      if (disconnected || socket.destroyed) return;
      let body;
      try { body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id, ...value })); }
      catch { body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32603, message: '无法编码工具结果。' } })); }
      if (body.length > MAX_FRAME_BYTES || socket.writableLength + body.length + 4 > MAX_FRAME_BYTES + 4) {
        stop(); socket.destroy(); return;
      }
      const frame = Buffer.allocUnsafe(body.length + 4);
      frame.writeUInt32LE(body.length, 0);
      body.copy(frame, 4);
      socket.write(frame);
    }

    function receive(body) {
      let message;
      try { message = JSON.parse(body.toString('utf8')); }
      catch { respond(null, { error: { code: -32700, message: 'JSON 格式无效。' } }); return; }
      const id = message?.id;
      if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' ||
          !(typeof id === 'string' || (typeof id === 'number' && Number.isFinite(id))) || typeof message.method !== 'string') {
        respond(null, { error: { code: -32600, message: '工具请求格式无效。' } }); return;
      }
      if (message.method === 'tools/cancel') {
        const controller = pending.get(id);
        pending.delete(id);
        controller?.abort();
        return;
      }
      if (message.method === 'tools/list') { respond(id, { result: { tools } }); return; }
      if (message.method !== 'tools/call') {
        respond(id, { error: { code: -32601, message: '不支持的工具宿主方法。' } }); return;
      }
      const params = message.params;
      if (!params || typeof params !== 'object' || Array.isArray(params) ||
          !['codex', 'chatgpt'].includes(params.callerSource) || (params.hostId != null && params.hostId !== 'local') ||
          !['threadId', 'turnId', 'callId', 'namespace', 'tool'].every(key => typeof params[key] === 'string' && params[key].trim()) ||
          !Object.hasOwn(params, 'arguments') || !tools.some(tool => tool.namespace === params.namespace && tool.name === params.tool)) {
        respond(id, { error: { code: -32602, message: '工具或调用上下文无效。' } }); return;
      }
      if (pending.has(id) || pending.size >= MAX_PENDING_CALLS) {
        respond(id, { error: { code: -32000, message: '工具请求重复或在途调用过多。' } }); return;
      }
      const controller = new AbortController();
      pending.set(id, controller);
      Promise.resolve().then(() => {
        controller.signal.throwIfAborted();
        return callTool(params, { signal: controller.signal });
      }).then(result => {
        if (pending.get(id) === controller && !controller.signal.aborted) respond(id, { result });
      }, cause => {
        if (pending.get(id) === controller && !controller.signal.aborted) respond(id, { error: {
          code: typeof cause?.code === 'number' ? cause.code : -32000,
          message: cause?.message || '工具调用失败。',
        } });
      }).finally(() => { if (pending.get(id) === controller) pending.delete(id); })
        .catch(() => { stop(); socket.destroy(); });
    }

    // Keep one bounded frame, even when a client fragments headers or combines many frames.
    socket.on('data', chunk => {
      let offset = 0;
      while (offset < chunk.length && !disconnected) {
        if (payload === null) {
          const count = Math.min(4 - headerBytes, chunk.length - offset);
          chunk.copy(header, headerBytes, offset, offset + count);
          headerBytes += count;
          offset += count;
          if (headerBytes !== 4) continue;
          const length = header.readUInt32LE(0);
          headerBytes = 0;
          if (length > MAX_FRAME_BYTES) { stop(); socket.destroy(); return; }
          payload = Buffer.allocUnsafe(length);
          payloadBytes = 0;
        }
        const count = Math.min(payload.length - payloadBytes, chunk.length - offset);
        chunk.copy(payload, payloadBytes, offset, offset + count);
        payloadBytes += count;
        offset += count;
        if (payloadBytes === payload.length) {
          const complete = payload;
          payload = null;
          receive(complete);
        }
      }
    });
  });
  // Listening errors reject startup; later server errors close its current clients safely.
  server.on('error', () => { for (const socket of clients) socket.destroy(); });
  try {
    if (temporary) await chmod(directory, 0o700);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(socketPath, () => { server.off('error', reject); resolve(); });
    });
    await chmod(socketPath, 0o600);
  } catch (cause) {
    for (const socket of clients) socket.destroy();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    if (temporary) await rm(directory, { recursive: true, force: true });
    throw cause;
  }

  return {
    socketPath, adapterPath,
    config: { 'mcp_servers.codex_app': {
      command: process.execPath, args: [adapterPath], cwd: dirname(adapterPath),
      env: { CODEX_APP_TOOLS_PIPE_PATH: socketPath, CODEX_APP_TOOLS_CALLER_HOST_ID: 'local' },
      enabled: true, required: true, default_tools_approval_mode: 'approve',
    } },
    close() {
      closing ??= (async () => {
        for (const socket of clients) socket.destroy();
        await new Promise(resolve => server.close(resolve));
        if (temporary) await rm(directory, { recursive: true, force: true });
      })();
      return closing;
    },
  };
}
