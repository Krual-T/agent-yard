import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import type { YardMcpCaller } from './yard-mcp-host.ts';

const PROTOCOL_VERSION = '2025-03-26';
const SERVER_INFO = { name: 'agent-yard', version: '1.0.0' };

function readArgValue(argv: readonly string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  if (index >= 0 && index + 1 < argv.length) return argv[index + 1];
  const prefix = flag + '=';
  const inline = argv.find(item => item.startsWith(prefix));
  return inline ? inline.slice(prefix.length) : undefined;
}

function systemdDataDir(): string | undefined {
  if (process.platform !== 'linux') return undefined;
  const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
  const unitPath = join(configHome, 'systemd/user/agent-yard.service');
  if (!existsSync(unitPath)) return undefined;
  try {
    const content = readFileSync(unitPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const match = /^Environment=(?:"AGENTS_DATA_DIR=([^"]+)"|AGENTS_DATA_DIR=(.+))$/.exec(line.trim());
      const value = (match?.[1] || match?.[2])?.trim();
      if (value) return value.replaceAll('%%', '%');
    }
  } catch {
    // Ignore unreadable unit file.
  }
  return undefined;
}

/** Resolve Yard's private yard-mcp.sock without any hardcoded user paths. */
export function resolveYardMcpSocket(argv: readonly string[] = process.argv.slice(2), env: NodeJS.ProcessEnv = process.env): string {
  const explicit = readArgValue(argv, '--socket') || env.YARD_MCP_SOCKET;
  if (explicit?.trim()) return resolve(explicit.trim());

  const envDataDir = env.AGENTS_DATA_DIR || env.YARD_DATA_DIR;
  if (envDataDir?.trim()) return join(resolve(envDataDir.trim()), 'yard-mcp.sock');

  const candidates: string[] = [];
  const unitDir = systemdDataDir();
  if (unitDir) {
    candidates.push(join(unitDir, 'yard-mcp.sock'));
    candidates.push(join(unitDir, 'data', 'yard-mcp.sock'));
  }

  const here = dirname(fileURLToPath(import.meta.url));
  candidates.push(resolve(here, 'yard-mcp.sock'));
  candidates.push(resolve(here, 'data/yard-mcp.sock'));
  candidates.push(resolve(here, '../.local/data/yard-mcp.sock'));
  candidates.push(resolve(here, '../.local/yard-mcp.sock'));
  candidates.push(resolve(here, '../../../../.local/data/yard-mcp.sock'));
  candidates.push(resolve(here, '../../../../.local/yard-mcp.sock'));

  const dataHome = env.XDG_DATA_HOME || join(homedir(), '.local/share');
  candidates.push(join(dataHome, 'agent-yard', 'yard-mcp.sock'));

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0] ?? join(dataHome, 'agent-yard', 'yard-mcp.sock');
}

export interface SocketRpcOptions {
  timeoutMs?: number;
  retryWindowMs?: number;
}
export function sendSocketRpc(
  socketPath: string,
  method: string,
  params: Record<string, unknown>,
  timeoutOrOptions?: number | SocketRpcOptions,
): Promise<unknown> {
  const { timeoutMs = 630_000, retryWindowMs = 5000 } =
    typeof timeoutOrOptions === 'number' ? { timeoutMs: timeoutOrOptions } : (timeoutOrOptions ?? {});
  const start = Date.now();
  let delay = 100;
  function attempt(): Promise<unknown> {
    return new Promise((resolveRpc, rejectRpc) => {
      const socket = createConnection({ path: socketPath });
      let buffer = '';
      let settled = false;
      let connected = false;

      const finish = (err: Error | null, value?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        if (err) rejectRpc(err);
        else resolveRpc(value);
      };

      const timer = setTimeout(
        () => {
          finish(new Error(`Timed out waiting for Agent Yard host (${socketPath}).`));
        },
        Math.max(0, timeoutMs - (Date.now() - start)),
      );

      socket.once('error', (err) => {
        const code = (err as NodeJS.ErrnoException).code;
        if (!connected && !settled && (code === 'ENOENT' || code === 'ECONNREFUSED')) {
          const remaining = Math.min(timeoutMs, retryWindowMs) - (Date.now() - start);
          if (remaining > 0) {
            settled = true;
            clearTimeout(timer);
            socket.destroy();
            setTimeout(() => resolveRpc(attempt()), Math.min(delay, remaining));
            delay = Math.min(1000, delay * 2);
            return;
          }
          finish(
            new Error(
              `Agent Yard daemon is not running or yard-mcp.sock is unavailable at ${socketPath}. Start agent-yard.service or pass --socket.`,
            ),
          );
        } else {
          finish(err);
        }
      });

      socket.once('connect', () => {
        connected = true;
        socket.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) + '\n');
      });

      socket.setEncoding('utf8');
      socket.on('data', (chunk: string) => {
        buffer += chunk;
        const idx = buffer.indexOf('\n');
        if (idx < 0) return;
        const line = buffer.slice(0, idx).trim();
        if (!line) return;
        try {
          const msg = JSON.parse(line) as { result?: unknown; error?: { code?: number; message?: string } };
          if (msg.error) finish(new Error(msg.error.message || 'Yard MCP host returned an error.'));
          else finish(null, msg.result);
        } catch (err) {
          finish(err instanceof Error ? err : new Error(String(err)));
        }
      });

      socket.once('close', () => {
        if (!settled) finish(new Error('Connection to Agent Yard closed before returning a response.'));
      });
    });
  }
  return attempt();
}

export function resolveStdioCaller(env: NodeJS.ProcessEnv = process.env): YardMcpCaller {
  const explicitEngine = env.YARD_CALLER_ENGINE?.trim().toLowerCase();
  const antigravityThread = env.ANTIGRAVITY_CONVERSATION_ID?.trim();
  const codexThread = env.CODEX_THREAD_ID?.trim();
  const threadId = env.YARD_CALLER_THREAD_ID?.trim()
    || (explicitEngine === 'codex' ? codexThread || antigravityThread : antigravityThread || codexThread)
    || undefined;
  const engine = explicitEngine === 'codex' || explicitEngine === 'acp'
    ? explicitEngine
    : antigravityThread
      ? 'acp'
      : codexThread
        ? 'codex'
        : 'external';
  const superagentToken = env.YARD_SUPERAGENT_TOKEN?.trim();
  return {
    engine,
    ...(threadId ? { threadId } : {}),
    hostId: env.YARD_CALLER_HOST_ID?.trim() || 'local',
    ...(superagentToken ? { superagentToken } : {}),
  };
}

function writeOut(message: unknown) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

function runStdioBridge() {
  const socketPath = resolveYardMcpSocket();
  const caller = resolveStdioCaller();

  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg: { id?: string | number | null; method?: string; params?: Record<string, unknown> };
    try {
      msg = JSON.parse(trimmed);
    } catch {
      writeOut({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }

    const hasId = msg.id !== undefined && msg.id !== null;
    const method = msg.method;

    if (method === 'initialize') {
      const requested = typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : PROTOCOL_VERSION;
      writeOut({
        jsonrpc: '2.0',
        id: msg.id ?? null,
        result: {
          protocolVersion: requested || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === 'notifications/initialized' || method === 'notifications/cancelled' || !hasId) {
      return;
    }

    if (method === 'ping') {
      writeOut({ jsonrpc: '2.0', id: msg.id, result: {} });
      return;
    }

    if (method === 'tools/list') {
      void sendSocketRpc(socketPath, 'tools/list', {}, 15_000).then(
        result => writeOut({ jsonrpc: '2.0', id: msg.id, result }),
        err => writeOut({ jsonrpc: '2.0', id: msg.id, error: { code: -32000, message: err instanceof Error ? err.message : String(err) } }),
      );
      return;
    }

    if (method === 'tools/call') {
      const params = msg.params ?? {};
      void sendSocketRpc(socketPath, 'tools/call', {
        name: params.name,
        arguments: params.arguments ?? {},
        caller,
      }).then(
        result => writeOut({
          jsonrpc: '2.0',
          id: msg.id,
          ...(isRecordResult(result) ? result : {}),
          result,
        }),
        err => writeOut({
          jsonrpc: '2.0',
          id: msg.id,
          ...(isRecordResult(err) ? err : {}),
          result: {
            content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
            isError: true,
          },
        }),
      );
      return;
    }

    writeOut({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Method not found: ${method}` } });
  });
}

function isRecordResult(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isDirectEntrypoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
  }
}

if (isDirectEntrypoint()) {
  runStdioBridge();
}
