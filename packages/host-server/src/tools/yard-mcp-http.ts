import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { resolveYardMcpSocket, sendSocketRpc } from './yard-mcp-stdio.ts';

const PROTOCOL_VERSION = '2025-03-26';
const SERVER_INFO = { name: 'agent-yard', version: '1.0.0' };
const DEFAULT_SCOPE = 'yard:mcp';
const ACCESS_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const AUTH_CODE_TTL_MS = 60 * 1000;
const PENDING_CONSENT_TTL_MS = 5 * 60 * 1000;
const MAX_DYNAMIC_CLIENTS = 32;
const MAX_TOKENS = 64;
const MAX_OAUTH_BODY_BYTES = 64 * 1024;
const MAX_MCP_BODY_BYTES = 4 * 1024 * 1024;
const FAILED_PASSCODE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_PASSCODES = 5;

export interface ScryptHashRecord {
  salt: string;
  hash: string;
}

export interface StoredStaticClient {
  clientId: string;
  clientSecret: ScryptHashRecord;
  clientName: string;
  createdAt: number;
}

export interface StoredDynamicClient {
  clientId: string;
  clientSecret?: ScryptHashRecord;
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: 'none' | 'client_secret_post' | 'client_secret_basic';
  createdAt: number;
}

export interface StoredTokenRecord {
  id: string;
  clientId: string;
  scope: string;
  accessHash: string;
  refreshHash: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  createdAt: number;
}

export interface YardMcpOAuthState {
  version: 1;
  staticClient: StoredStaticClient;
  ownerPasscode: ScryptHashRecord;
  dynamicClients: StoredDynamicClient[];
  tokens: StoredTokenRecord[];
}

export interface InitializedCredentials {
  clientId: string;
  clientSecret?: string;
  ownerPasscode?: string;
  created: boolean;
}

interface PendingConsent {
  id: string;
  clientId: string;
  clientName: string;
  redirectUri: string;
  scope: string;
  state?: string;
  codeChallenge?: string;
  codeChallengeMethod?: 'S256';
  resource?: string;
  expiresAt: number;
}

interface IssuedAuthCode {
  code: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  codeChallenge?: string;
  codeChallengeMethod?: 'S256';
  resource?: string;
  expiresAt: number;
}

export interface StdioMountSpec {
  host?: string;
  path: string;
  command: string;
  args?: string[];
  cwd?: string;
}

export interface StdioMergeSpec {
  command: string;
  args?: string[];
  cwd?: string;
}

export interface YardMcpHttpOptions {
  host?: string;
  port?: number;
  socketPath: string;
  statePath: string;
  publicOrigin?: string;
  mcpPath?: string;
  localPort?: number;
  localPath?: string;
  stdioMounts?: StdioMountSpec[];
  stdioMerges?: StdioMergeSpec[];
  initialPasscode?: string;
}

export interface YardMcpHttpHandle {
  server: Server;
  host: string;
  port: number;
  mcpPath: string;
  localPort?: number;
  localPath?: string;
  mountedPaths: string[];
  statePath: string;
  credentials: InitializedCredentials;
  close(): Promise<void>;
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function sha256Base64Url(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

function hashSecret(secret: string): ScryptHashRecord {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(secret, salt, 32).toString('hex');
  return { salt, hash };
}

function verifySecret(secret: string, record: ScryptHashRecord): boolean {
  try {
    const derived = scryptSync(secret, record.salt, 32);
    const expected = Buffer.from(record.hash, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

function generatePasscode(): string {
  return randomBytes(18).toString('base64url');
}

function generateClientId(prefix = 'yard_'): string {
  return prefix + randomBytes(12).toString('hex');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function normalizeMcpPath(raw?: string): string {
  const trimmed = (raw || '/mcp').trim();
  if (!trimmed || trimmed === '/') return '/mcp';
  const withSlash = trimmed.startsWith('/') ? trimmed : '/' + trimmed;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

function isAllowedRedirectUri(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')) return true;
    return false;
  } catch {
    return false;
  }
}

function saveState(statePath: string, state: YardMcpOAuthState): void {
  const resolved = resolve(statePath);
  mkdirSync(dirname(resolved), { recursive: true, mode: 0o700 });
  const tmpPath = `${resolved}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
  renameSync(tmpPath, resolved);
}

export function loadOrInitOAuthState(
  statePath: string,
  initialPasscode?: string,
): { state: YardMcpOAuthState; credentials: InitializedCredentials } {
  const resolved = resolve(statePath);
  if (existsSync(resolved)) {
    const parsed = JSON.parse(readFileSync(resolved, 'utf8')) as YardMcpOAuthState;
    if (parsed && parsed.version === 1 && parsed.staticClient && parsed.ownerPasscode) {
      return {
        state: {
          version: 1,
          staticClient: parsed.staticClient,
          ownerPasscode: parsed.ownerPasscode,
          dynamicClients: Array.isArray(parsed.dynamicClients) ? parsed.dynamicClients : [],
          tokens: Array.isArray(parsed.tokens) ? parsed.tokens : [],
        },
        credentials: {
          clientId: parsed.staticClient.clientId,
          created: false,
        },
      };
    }
  }

  const clientId = generateClientId('yard_');
  const clientSecret = generateToken(32);
  const ownerPasscode = initialPasscode?.trim() || generatePasscode();
  const state: YardMcpOAuthState = {
    version: 1,
    staticClient: {
      clientId,
      clientSecret: hashSecret(clientSecret),
      clientName: 'Agent Yard Remote Client',
      createdAt: Date.now(),
    },
    ownerPasscode: hashSecret(ownerPasscode),
    dynamicClients: [],
    tokens: [],
  };
  saveState(resolved, state);
  return {
    state,
    credentials: { clientId, clientSecret, ownerPasscode, created: true },
  };
}

export function rotateStaticClient(statePath: string): { clientId: string; clientSecret: string } {
  const { state } = loadOrInitOAuthState(statePath);
  const clientId = generateClientId('yard_');
  const clientSecret = generateToken(32);
  state.staticClient = {
    clientId,
    clientSecret: hashSecret(clientSecret),
    clientName: 'Agent Yard Remote Client',
    createdAt: Date.now(),
  };
  saveState(statePath, state);
  return { clientId, clientSecret };
}

export function rotateOwnerPasscode(statePath: string, explicitPasscode?: string): string {
  const { state } = loadOrInitOAuthState(statePath);
  const passcode = explicitPasscode?.trim() || generatePasscode();
  state.ownerPasscode = hashSecret(passcode);
  saveState(statePath, state);
  return passcode;
}

export function revokeAllTokens(statePath: string): number {
  const { state } = loadOrInitOAuthState(statePath);
  const count = state.tokens.length;
  state.tokens = [];
  saveState(statePath, state);
  return count;
}

async function readBody(request: IncomingMessage, maxBytes: number): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    size += buf.length;
    if (size > maxBytes) {
      throw Object.assign(new Error('Request body too large.'), { statusCode: 413 });
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function setCommonHeaders(response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Pragma', 'no-cache');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version');
  response.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, WWW-Authenticate');
}

function sendJson(response: ServerResponse, statusCode: number, body: unknown, extraHeaders?: Record<string, string>) {
  setCommonHeaders(response);
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      response.setHeader(key, value);
    }
  }
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function sendHtml(response: ServerResponse, statusCode: number, html: string) {
  setCommonHeaders(response);
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
  );
  response.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(html);
}

function renderConsentPage(pending: PendingConsent, errorMessage?: string): string {
  const redirectHost = (() => {
    try { return new URL(pending.redirectUri).origin; } catch { return pending.redirectUri; }
  })();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Authorize Agent Yard MCP</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, sans-serif; margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f1115; color: #eceef2; padding: 20px; }
  .card { width: 100%; max-width: 440px; background: #181c24; border: 1px solid #2b3140; border-radius: 14px; padding: 24px; box-shadow: 0 12px 32px rgba(0,0,0,.35); }
  h1 { margin: 0 0 8px; font-size: 20px; }
  p { margin: 0 0 16px; color: #aeb6c7; font-size: 14px; line-height: 1.5; }
  .meta { background: #11141b; border: 1px solid #262c3a; border-radius: 10px; padding: 12px 14px; margin-bottom: 16px; font-size: 13px; }
  .row { margin: 6px 0; word-break: break-all; }
  .label { color: #8c95a8; display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
  .warn { background: #2c1e16; border: 1px solid #6c3b1e; color: #ffd4b3; border-radius: 10px; padding: 10px 12px; font-size: 13px; margin-bottom: 16px; line-height: 1.45; }
  .err { background: #34181c; border: 1px solid #8a2c38; color: #ffb8c0; border-radius: 10px; padding: 10px 12px; font-size: 13px; margin-bottom: 16px; }
  label.field { display: block; font-size: 13px; margin-bottom: 6px; color: #d5dae5; }
  input[type="password"] { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 8px; border: 1px solid #394256; background: #0f1218; color: #fff; font-size: 14px; margin-bottom: 16px; }
  .actions { display: flex; gap: 10px; }
  button { flex: 1; padding: 10px 14px; border-radius: 8px; border: 0; font-size: 14px; font-weight: 600; cursor: pointer; }
  .approve { background: #3b82f6; color: #fff; }
  .deny { background: #2a3140; color: #d5dae5; }
</style>
</head>
<body>
  <div class="card">
    <h1>Authorize Agent Yard MCP</h1>
    <p>An external client is requesting access to your local Agent Yard MCP server.</p>
    <div class="meta">
      <div class="row"><span class="label">Client</span>${escapeHtml(pending.clientName)} (${escapeHtml(pending.clientId)})</div>
      <div class="row"><span class="label">Redirect Origin</span>${escapeHtml(redirectHost)}</div>
      <div class="row"><span class="label">Redirect URI</span>${escapeHtml(pending.redirectUri)}</div>
      <div class="row"><span class="label">Scope</span>${escapeHtml(pending.scope)}</div>
    </div>
    <div class="warn">Approving allows this client to list projects/threads and start or message local Codex and Antigravity sessions in Agent Yard.</div>
    ${errorMessage ? `<div class="err">${escapeHtml(errorMessage)}</div>` : ''}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="request_id" value="${escapeHtml(pending.id)}">
      <label class="field" for="passcode">Owner Passcode</label>
      <input id="passcode" name="passcode" type="password" autocomplete="current-password" placeholder="Enter your Yard MCP owner passcode" required autofocus>
      <div class="actions">
        <button class="deny" type="submit" name="decision" value="deny" formnovalidate>Deny</button>
        <button class="approve" type="submit" name="decision" value="approve">Approve</button>
      </div>
    </form>
  </div>
</body>
</html>`;
}

function derivePublicOrigin(request: IncomingMessage, configuredOrigin: string | undefined, fallbackPort: number): string {
  if (configuredOrigin?.trim()) {
    return configuredOrigin.trim().replace(/\/+$/, '');
  }
  const forwardedProto = typeof request.headers['x-forwarded-proto'] === 'string'
    ? request.headers['x-forwarded-proto'].split(',')[0]?.trim()
    : undefined;
  const forwardedHost = typeof request.headers['x-forwarded-host'] === 'string'
    ? request.headers['x-forwarded-host'].split(',')[0]?.trim()
    : undefined;
  const host = forwardedHost || request.headers.host || `127.0.0.1:${fallbackPort}`;
  const proto = forwardedProto || (host.endsWith('.ts.net') || host.includes('.ts.net:') ? 'https' : 'http');
  return `${proto}://${host}`;
}

function parseBasicAuth(header: string | undefined): { clientId: string; clientSecret: string } | null {
  if (!header || !header.startsWith('Basic ')) return null;
  try {
    const decoded = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8');
    const colon = decoded.indexOf(':');
    if (colon < 0) return null;
    return {
      clientId: decodeURIComponent(decoded.slice(0, colon)),
      clientSecret: decodeURIComponent(decoded.slice(colon + 1)),
    };
  } catch {
    return null;
  }
}

class StdioMcpBridge {
  private readonly spec: StdioMountSpec;
  private child: ChildProcessWithoutNullStreams | null = null;
  private initPromise: Promise<Record<string, unknown>> | null = null;
  private initResult: Record<string, unknown> | null = null;
  private nextId = 1;
  private pending = new Map<number, { resolve: (msg: Record<string, unknown>) => void; reject: (err: Error) => void; timer: NodeJS.Timeout }>();
  private closed = false;

  constructor(spec: StdioMountSpec) {
    this.spec = spec;
  }

  private rejectAll(err: Error) {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(err);
    }
    this.pending.clear();
  }

  private ensureStarted(): Promise<Record<string, unknown>> {
    if (this.closed) return Promise.reject(new Error(`MCP mount ${this.spec.path} is closed.`));
    if (this.initResult && this.child && !this.child.killed && this.child.exitCode === null) {
      return Promise.resolve(this.initResult);
    }
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const child = spawn(this.spec.command, this.spec.args ?? [], {
        cwd: this.spec.cwd || process.cwd(),
        env: process.env,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      this.child = child;
      this.initResult = null;

      const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
      rl.on('line', line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(trimmed) as Record<string, unknown>;
        } catch {
          return;
        }
        const id = typeof msg.id === 'number' ? msg.id : undefined;
        if (id === undefined) return;
        const waiter = this.pending.get(id);
        if (!waiter) return;
        this.pending.delete(id);
        clearTimeout(waiter.timer);
        waiter.resolve(msg);
      });

      const onDrop = (reason: string) => {
        if (this.child === child) {
          this.child = null;
          this.initResult = null;
          this.initPromise = null;
        }
        rl.close();
        this.rejectAll(new Error(reason));
      };
      child.once('error', err => onDrop(`Stdio MCP ${this.spec.path} error: ${err.message}`));
      child.once('exit', (code, signal) => onDrop(`Stdio MCP ${this.spec.path} exited (code=${code}, signal=${signal}).`));

      const initResponse = await this.sendRaw('initialize', {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'agent-yard-http-gateway', version: '1.0.0' },
      }, 45_000);
      if (initResponse.error) {
        throw new Error(`Stdio MCP ${this.spec.path} initialize failed: ${JSON.stringify(initResponse.error)}`);
      }
      const result = (initResponse.result && typeof initResponse.result === 'object'
        ? initResponse.result
        : { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: { name: this.spec.path.slice(1), version: '1.0.0' } }) as Record<string, unknown>;
      this.initResult = result;
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
      return result;
    })();

    return this.initPromise.catch(err => {
      this.initPromise = null;
      throw err;
    });
  }

  private sendRaw(method: string, params: Record<string, unknown> | undefined, timeoutMs = 120_000): Promise<Record<string, unknown>> {
    return new Promise((resolveReq, rejectReq) => {
      if (!this.child || this.child.killed || this.child.exitCode !== null) {
        rejectReq(new Error(`Stdio MCP ${this.spec.path} is not running.`));
        return;
      }
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        rejectReq(new Error(`Timed out waiting for stdio MCP ${this.spec.path} (${method}).`));
      }, timeoutMs);
      this.pending.set(id, { resolve: resolveReq, reject: rejectReq, timer });
      this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params !== undefined ? { params } : {}) }) + '\n');
    });
  }

  async handleJsonRpc(
    msg: { id?: string | number | null; method?: string; params?: Record<string, unknown> },
    sessionIdRef: { value?: string },
    sessions: Set<string>,
  ): Promise<unknown | null> {
    const hasId = msg.id !== undefined && msg.id !== null;
    const method = msg.method;

    if (method === 'initialize') {
      const initResult = await this.ensureStarted();
      const requested = typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : PROTOCOL_VERSION;
      const newSessionId = generateToken(16);
      sessions.add(newSessionId);
      sessionIdRef.value = newSessionId;
      return {
        jsonrpc: '2.0',
        id: msg.id ?? null,
        result: {
          ...initResult,
          protocolVersion: requested || (typeof initResult.protocolVersion === 'string' ? initResult.protocolVersion : PROTOCOL_VERSION),
        },
      };
    }

    if (method === 'notifications/initialized' || method === 'notifications/cancelled' || !hasId) {
      return null;
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id: msg.id, result: {} };
    }

    if (!method) {
      return { jsonrpc: '2.0', id: msg.id, error: { code: -32600, message: 'Invalid Request' } };
    }

    try {
      await this.ensureStarted();
      const raw = await this.sendRaw(method, msg.params);
      if ('error' in raw && raw.error) {
        return { jsonrpc: '2.0', id: msg.id, error: raw.error };
      }
      return { jsonrpc: '2.0', id: msg.id, result: raw.result };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id: msg.id,
        error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
      };
    }
  }

  close() {
    this.closed = true;
    this.rejectAll(new Error(`MCP mount ${this.spec.path} closed.`));
    if (this.child && !this.child.killed && this.child.exitCode === null) {
      try { this.child.kill('SIGTERM'); } catch {}
    }
    this.child = null;
    this.initResult = null;
    this.initPromise = null;
  }
}

export function parseMountSpecs(rawList: readonly string[]): StdioMountSpec[] {
  const specs: StdioMountSpec[] = [];
  for (const raw of rawList) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) throw new Error(`Invalid mount spec "${raw}". Expected "[host:]/path=/command [args...]".`);
    const lhs = trimmed.slice(0, eq).trim();
    let mountHost: string | undefined;
    let rawPath = lhs;
    const hostSep = lhs.indexOf(':/');
    if (hostSep > 0) {
      mountHost = lhs.slice(0, hostSep).trim().toLowerCase();
      rawPath = lhs.slice(hostSep + 1);
    }
    const mountPath = normalizeMcpPath(rawPath);
    const cmdParts = trimmed.slice(eq + 1).trim().split(/\s+/).filter(Boolean);
    if (cmdParts.length === 0) throw new Error(`Missing command in mount spec "${raw}".`);
    specs.push({ ...(mountHost ? { host: mountHost } : {}), path: mountPath, command: cmdParts[0]!, args: cmdParts.slice(1) });
  }
  return specs;
}

export function parseMergeSpecs(rawList: readonly string[]): StdioMergeSpec[] {
  const specs: StdioMergeSpec[] = [];
  for (const raw of rawList) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const cmdParts = trimmed.split(/\s+/).filter(Boolean);
    if (cmdParts.length === 0) continue;
    specs.push({ command: cmdParts[0]!, args: cmdParts.slice(1) });
  }
  return specs;
}

export async function createYardMcpHttpServer(options: YardMcpHttpOptions): Promise<YardMcpHttpHandle> {
  const host = options.host || '127.0.0.1';
  const requestedPort = options.port ?? 8788;
  const socketPath = resolve(options.socketPath);
  const statePath = resolve(options.statePath);
  const mcpPath = normalizeMcpPath(options.mcpPath);
  const localPath = normalizeMcpPath(options.localPath || '/yard/mcp');
  const requestedLocalPort = options.localPort;
  if (requestedLocalPort !== undefined && requestedLocalPort !== 0 && requestedLocalPort === requestedPort) {
    throw new Error('Yard MCP localPort must differ from the public OAuth port.');
  }
  const { state, credentials } = loadOrInitOAuthState(statePath, options.initialPasscode);

  const mountedBridges = new Map<string, StdioMcpBridge>();
  const hostMountedBridges = new Map<string, StdioMcpBridge>();
  const mountedPathSet = new Set<string>();
  for (const spec of options.stdioMounts ?? []) {
    const normPath = normalizeMcpPath(spec.path);
    const normHost = spec.host?.trim().toLowerCase();
    if (normHost) {
      hostMountedBridges.set(`${normHost}${normPath}`, new StdioMcpBridge({ ...spec, host: normHost, path: normPath }));
      mountedPathSet.add(normPath);
    } else {
      if (normPath === mcpPath) throw new Error(`Mount path ${normPath} conflicts with primary Yard MCP path.`);
      mountedBridges.set(normPath, new StdioMcpBridge({ ...spec, path: normPath }));
      mountedPathSet.add(normPath);
    }
  }
  const mergedBridges: StdioMcpBridge[] = (options.stdioMerges ?? []).map(
    (spec, idx) => new StdioMcpBridge({ ...spec, path: `merge:${idx}` }),
  );
  const mergedToolOwners = new Map<string, StdioMcpBridge>();
  let mergedToolsLoaded = false;

  async function refreshMergedTools(): Promise<Array<Record<string, unknown>>> {
    const aggregated: Array<Record<string, unknown>> = [];
    mergedToolOwners.clear();
    await Promise.all(mergedBridges.map(async bridge => {
      try {
        const res = await bridge.handleJsonRpc({ id: 1, method: 'tools/list', params: {} }, {}, new Set()) as {
          result?: { tools?: Array<Record<string, unknown>> };
        } | null;
        const tools = Array.isArray(res?.result?.tools) ? res.result.tools : [];
        for (const tool of tools) {
          const name = typeof tool.name === 'string' ? tool.name : '';
          if (name && !mergedToolOwners.has(name)) {
            mergedToolOwners.set(name, bridge);
            aggregated.push(tool);
          }
        }
      } catch (err) {
        if (process.env.YARD_MCP_HTTP_QUIET !== '1') {
          console.error(JSON.stringify({ event: 'merge-tools-list-error', error: err instanceof Error ? err.message : String(err) }));
        }
      }
    }));
    mergedToolsLoaded = true;
    return aggregated;
  }

  const allMcpPaths = [...new Set([mcpPath, ...mountedPathSet])];

  const pendingConsents = new Map<string, PendingConsent>();
  const authCodes = new Map<string, IssuedAuthCode>();
  const sessions = new Set<string>();
  const sseStreams = new Set<ServerResponse>();
  let failedPasscodeTimestamps: number[] = [];

  function pruneEphemeral() {
    const now = Date.now();
    for (const [id, item] of pendingConsents) {
      if (item.expiresAt <= now) pendingConsents.delete(id);
    }
    for (const [code, item] of authCodes) {
      if (item.expiresAt <= now) authCodes.delete(code);
    }
    const before = state.tokens.length;
    state.tokens = state.tokens.filter(t => t.refreshExpiresAt > now);
    if (state.tokens.length !== before) saveState(statePath, state);
  }

  function findClient(clientId: string): { kind: 'static'; client: StoredStaticClient } | { kind: 'dynamic'; client: StoredDynamicClient } | null {
    if (state.staticClient.clientId === clientId) {
      return { kind: 'static', client: state.staticClient };
    }
    const dyn = state.dynamicClients.find(c => c.clientId === clientId);
    if (dyn) return { kind: 'dynamic', client: dyn };
    return null;
  }

  function verifyBearerToken(authHeader: string | undefined): StoredTokenRecord | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    const hash = sha256Hex(token);
    const now = Date.now();
    for (const record of state.tokens) {
      if (record.accessExpiresAt > now && constantTimeHexEqual(record.accessHash, hash)) {
        return record;
      }
    }
    return null;
  }

  function issueTokenPair(clientId: string, scope: string): { access_token: string; refresh_token: string; token_type: 'Bearer'; expires_in: number; scope: string } {
    const now = Date.now();
    const accessToken = generateToken(32);
    const refreshToken = generateToken(32);
    const record: StoredTokenRecord = {
      id: randomBytes(8).toString('hex'),
      clientId,
      scope,
      accessHash: sha256Hex(accessToken),
      refreshHash: sha256Hex(refreshToken),
      accessExpiresAt: now + ACCESS_TOKEN_TTL_MS,
      refreshExpiresAt: now + REFRESH_TOKEN_TTL_MS,
      createdAt: now,
    };
    state.tokens.push(record);
    if (state.tokens.length > MAX_TOKENS) {
      state.tokens = state.tokens.slice(-MAX_TOKENS);
    }
    saveState(statePath, state);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
      scope,
    };
  }

  function authenticateClient(
    request: IncomingMessage,
    params: URLSearchParams,
  ): { ok: true; clientId: string; isConfidential: boolean } | { ok: false; error: string; description: string } {
    const basic = parseBasicAuth(request.headers.authorization);
    const clientId = basic?.clientId || params.get('client_id')?.trim() || '';
    const clientSecret = basic?.clientSecret ?? params.get('client_secret') ?? undefined;
    if (!clientId) {
      return { ok: false, error: 'invalid_client', description: 'Missing client_id.' };
    }
    const found = findClient(clientId);
    if (!found) {
      return { ok: false, error: 'invalid_client', description: 'Unknown client_id.' };
    }
    if (found.kind === 'static') {
      if (!clientSecret || !verifySecret(clientSecret, found.client.clientSecret)) {
        return { ok: false, error: 'invalid_client', description: 'Invalid client credentials.' };
      }
      return { ok: true, clientId, isConfidential: true };
    }
    if (found.client.clientSecret) {
      if (!clientSecret || !verifySecret(clientSecret, found.client.clientSecret)) {
        return { ok: false, error: 'invalid_client', description: 'Invalid client credentials.' };
      }
      return { ok: true, clientId, isConfidential: true };
    }
    return { ok: true, clientId, isConfidential: false };
  }

  async function handleJsonRpcMessage(
    msg: { id?: string | number | null; method?: string; params?: Record<string, unknown> },
    sessionIdRef: { value?: string },
    caller?: { engine?: string; threadId?: string; hostId?: string },
  ): Promise<unknown | null> {
    const hasId = msg.id !== undefined && msg.id !== null;
    const method = msg.method;

    if (method === 'initialize') {
      const requested = typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : PROTOCOL_VERSION;
      const newSessionId = generateToken(16);
      sessions.add(newSessionId);
      sessionIdRef.value = newSessionId;
      return {
        jsonrpc: '2.0',
        id: msg.id ?? null,
        result: {
          protocolVersion: requested || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }

    if (method === 'notifications/initialized' || method === 'notifications/cancelled' || !hasId) {
      return null;
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id: msg.id, result: {} };
    }

    if (method === 'tools/list') {
      try {
        const [yardResult, mergedTools] = await Promise.all([
          sendSocketRpc(socketPath, 'tools/list', { caller: caller ?? { engine: 'external' } }, 15_000) as Promise<{ tools?: Array<Record<string, unknown>> }>,
          mergedBridges.length > 0 ? refreshMergedTools() : Promise.resolve([]),
        ]);
        const yardTools = Array.isArray(yardResult?.tools) ? yardResult.tools : [];
        const seen = new Set(yardTools.map(t => (typeof t.name === 'string' ? t.name : '')));
        const combined = [...yardTools, ...mergedTools.filter(t => typeof t.name === 'string' && !seen.has(t.name))];
        return { jsonrpc: '2.0', id: msg.id, result: { ...yardResult, tools: combined } };
      } catch (err) {
        return { jsonrpc: '2.0', id: msg.id, error: { code: -32000, message: err instanceof Error ? err.message : String(err) } };
      }
    }

    if (method === 'tools/call') {
      const params = msg.params ?? {};
      const toolName = typeof params.name === 'string' ? params.name : '';
      if (mergedBridges.length > 0 && toolName) {
        if (!mergedToolsLoaded) await refreshMergedTools();
        const owner = mergedToolOwners.get(toolName);
        if (owner) {
          return owner.handleJsonRpc(msg, sessionIdRef, sessions);
        }
      }
      try {
        const result = await sendSocketRpc(socketPath, 'tools/call', {
          name: params.name,
          arguments: params.arguments ?? {},
          caller: caller ?? { engine: 'external' },
        });
        return { jsonrpc: '2.0', id: msg.id, result };
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
            isError: true,
          },
        };
      }
    }

    return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Method not found: ${method}` } };
  }

  let actualPort = requestedPort;
  const server = createServer(async (request, response) => {
    const reqMethod = request.method || 'GET';
    const reqPath = (() => { try { return new URL(request.url || '/', 'http://local').pathname; } catch { return request.url || '/'; } })();
    response.once('finish', () => {
      if (process.env.YARD_MCP_HTTP_QUIET === '1') return;
      console.log(JSON.stringify({ event: 'http', method: reqMethod, path: reqPath, status: response.statusCode }));
    });
    try {
      pruneEphemeral();
      const method = reqMethod;
      const url = new URL(request.url || '/', 'http://local');
      const path = url.pathname;
      const origin = derivePublicOrigin(request, options.publicOrigin, actualPort);

      if (method === 'OPTIONS') {
        setCommonHeaders(response);
        response.writeHead(204);
        response.end();
        return;
      }

      // 1. Protected Resource Metadata (RFC 9728)
      if (method === 'GET' && path === '/.well-known/oauth-protected-resource') {
        sendJson(response, 200, {
          resource: `${origin}${mcpPath}`,
          authorization_servers: [origin],
          bearer_methods_supported: ['header'],
          scopes_supported: [DEFAULT_SCOPE],
        });
        return;
      }
      if (method === 'GET' && path.startsWith('/.well-known/oauth-protected-resource/')) {
        const suffix = path.slice('/.well-known/oauth-protected-resource'.length);
        if (allMcpPaths.includes(suffix)) {
          sendJson(response, 200, {
            resource: `${origin}${suffix}`,
            authorization_servers: [origin],
            bearer_methods_supported: ['header'],
            scopes_supported: [DEFAULT_SCOPE],
          });
          return;
        }
      }

      // 2. Authorization Server Metadata (RFC 8414 & OIDC discovery fallback)
      if (
        method === 'GET' &&
        (path === '/.well-known/oauth-authorization-server' ||
          path === '/.well-known/openid-configuration' ||
          allMcpPaths.some(p => path === `/.well-known/oauth-authorization-server${p}` || path === `/.well-known/openid-configuration${p}`))
      ) {
        sendJson(response, 200, {
          issuer: origin,
          authorization_endpoint: `${origin}/oauth/authorize`,
          token_endpoint: `${origin}/oauth/token`,
          registration_endpoint: `${origin}/oauth/register`,
          revocation_endpoint: `${origin}/oauth/revoke`,
          response_types_supported: ['code'],
          response_modes_supported: ['query'],
          grant_types_supported: ['authorization_code', 'refresh_token'],
          token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic', 'none'],
          code_challenge_methods_supported: ['S256'],
          scopes_supported: [DEFAULT_SCOPE],
        });
        return;
      }

      // 3. Dynamic Client Registration (RFC 7591)
      if (path === '/oauth/register' && method === 'POST') {
        const raw = await readBody(request, MAX_OAUTH_BODY_BYTES);
        let body: Record<string, unknown>;
        try {
          body = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          sendJson(response, 400, { error: 'invalid_client_metadata', error_description: 'Invalid JSON body.' });
          return;
        }
        const redirectUris = Array.isArray(body.redirect_uris)
          ? body.redirect_uris.filter((u): u is string => typeof u === 'string' && isAllowedRedirectUri(u))
          : [];
        if (redirectUris.length === 0) {
          sendJson(response, 400, { error: 'invalid_redirect_uri', error_description: 'At least one valid https redirect_uri is required.' });
          return;
        }
        const clientName = typeof body.client_name === 'string' && body.client_name.trim()
          ? body.client_name.trim().slice(0, 120)
          : 'Dynamic MCP Client';
        const requestedAuth = body.token_endpoint_auth_method;
        const authMethod: 'none' | 'client_secret_post' | 'client_secret_basic' =
          requestedAuth === 'none' || requestedAuth === 'client_secret_basic' || requestedAuth === 'client_secret_post'
            ? requestedAuth
            : 'none';
        const clientId = generateClientId('dyn_');
        const plainSecret = authMethod === 'none' ? undefined : generateToken(32);
        const record: StoredDynamicClient = {
          clientId,
          ...(plainSecret ? { clientSecret: hashSecret(plainSecret) } : {}),
          clientName,
          redirectUris,
          tokenEndpointAuthMethod: authMethod,
          createdAt: Date.now(),
        };
        state.dynamicClients.push(record);
        if (state.dynamicClients.length > MAX_DYNAMIC_CLIENTS) {
          state.dynamicClients = state.dynamicClients.slice(-MAX_DYNAMIC_CLIENTS);
        }
        saveState(statePath, state);
        sendJson(response, 201, {
          client_id: clientId,
          ...(plainSecret ? { client_secret: plainSecret, client_secret_expires_at: 0 } : {}),
          client_id_issued_at: Math.floor(record.createdAt / 1000),
          client_name: clientName,
          redirect_uris: redirectUris,
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          token_endpoint_auth_method: authMethod,
        });
        return;
      }

      // 4. OAuth Authorization Endpoint (GET consent page)
      if (path === '/oauth/authorize' && method === 'GET') {
        const responseType = url.searchParams.get('response_type');
        const clientId = url.searchParams.get('client_id')?.trim() || '';
        const redirectUri = url.searchParams.get('redirect_uri')?.trim() || '';
        const scope = url.searchParams.get('scope')?.trim() || DEFAULT_SCOPE;
        const oauthState = url.searchParams.get('state') || undefined;
        const codeChallenge = url.searchParams.get('code_challenge')?.trim() || undefined;
        const codeChallengeMethod = url.searchParams.get('code_challenge_method')?.trim() || (codeChallenge ? 'S256' : undefined);
        const resource = url.searchParams.get('resource')?.trim() || undefined;

        if (responseType !== 'code') {
          sendJson(response, 400, { error: 'unsupported_response_type', error_description: 'Only response_type=code is supported.' });
          return;
        }
        const found = findClient(clientId);
        if (!found) {
          sendJson(response, 400, { error: 'invalid_client', error_description: 'Unknown client_id.' });
          return;
        }
        if (!redirectUri || !isAllowedRedirectUri(redirectUri)) {
          sendJson(response, 400, { error: 'invalid_request', error_description: 'Invalid redirect_uri.' });
          return;
        }
        if (found.kind === 'dynamic' && !found.client.redirectUris.includes(redirectUri)) {
          sendJson(response, 400, { error: 'invalid_request', error_description: 'redirect_uri is not registered for this client.' });
          return;
        }
        if (codeChallengeMethod && codeChallengeMethod !== 'S256') {
          sendJson(response, 400, { error: 'invalid_request', error_description: 'Only code_challenge_method=S256 is supported.' });
          return;
        }
        const isPublicClient = found.kind === 'dynamic' && !found.client.clientSecret;
        if (isPublicClient && !codeChallenge) {
          sendJson(response, 400, { error: 'invalid_request', error_description: 'PKCE code_challenge (S256) is required for public clients.' });
          return;
        }

        const pending: PendingConsent = {
          id: generateToken(18),
          clientId,
          clientName: found.client.clientName,
          redirectUri,
          scope,
          ...(oauthState ? { state: oauthState } : {}),
          ...(codeChallenge ? { codeChallenge, codeChallengeMethod: 'S256' } : {}),
          ...(resource ? { resource } : {}),
          expiresAt: Date.now() + PENDING_CONSENT_TTL_MS,
        };
        pendingConsents.set(pending.id, pending);
        sendHtml(response, 200, renderConsentPage(pending));
        return;
      }

      // 5. OAuth Authorization Endpoint (POST consent submission)
      if (path === '/oauth/authorize' && method === 'POST') {
        const raw = await readBody(request, MAX_OAUTH_BODY_BYTES);
        const form = new URLSearchParams(raw);
        const requestId = form.get('request_id') || '';
        const decision = form.get('decision') || '';
        const passcode = form.get('passcode') || '';
        const pending = pendingConsents.get(requestId);
        if (!pending || pending.expiresAt <= Date.now()) {
          pendingConsents.delete(requestId);
          sendHtml(response, 400, '<h1>Authorization request expired</h1><p>Please restart the connection from your MCP client.</p>');
          return;
        }

        if (decision !== 'approve') {
          pendingConsents.delete(requestId);
          const target = new URL(pending.redirectUri);
          target.searchParams.set('error', 'access_denied');
          if (pending.state) target.searchParams.set('state', pending.state);
          response.writeHead(302, { Location: target.toString(), 'Cache-Control': 'no-store' });
          response.end();
          return;
        }

        const now = Date.now();
        failedPasscodeTimestamps = failedPasscodeTimestamps.filter(ts => now - ts < FAILED_PASSCODE_WINDOW_MS);
        if (failedPasscodeTimestamps.length >= MAX_FAILED_PASSCODES) {
          sendHtml(response, 429, renderConsentPage(pending, 'Too many failed passcode attempts. Try again in 15 minutes.'));
          return;
        }

        if (!verifySecret(passcode, state.ownerPasscode)) {
          failedPasscodeTimestamps.push(now);
          sendHtml(response, 401, renderConsentPage(pending, 'Incorrect owner passcode.'));
          return;
        }

        failedPasscodeTimestamps = [];
        pendingConsents.delete(requestId);
        const code = generateToken(24);
        authCodes.set(code, {
          code,
          clientId: pending.clientId,
          redirectUri: pending.redirectUri,
          scope: pending.scope,
          ...(pending.codeChallenge ? { codeChallenge: pending.codeChallenge, codeChallengeMethod: pending.codeChallengeMethod } : {}),
          ...(pending.resource ? { resource: pending.resource } : {}),
          expiresAt: Date.now() + AUTH_CODE_TTL_MS,
        });
        const target = new URL(pending.redirectUri);
        target.searchParams.set('code', code);
        if (pending.state) target.searchParams.set('state', pending.state);
        response.writeHead(302, { Location: target.toString(), 'Cache-Control': 'no-store' });
        response.end();
        return;
      }

      // 6. OAuth Token Endpoint
      if (path === '/oauth/token' && method === 'POST') {
        const raw = await readBody(request, MAX_OAUTH_BODY_BYTES);
        const contentType = request.headers['content-type'] || '';
        let params: URLSearchParams;
        if (contentType.includes('application/json')) {
          try {
            const parsed = JSON.parse(raw) as Record<string, unknown>;
            params = new URLSearchParams();
            for (const [k, v] of Object.entries(parsed)) {
              if (typeof v === 'string') params.set(k, v);
            }
          } catch {
            sendJson(response, 400, { error: 'invalid_request', error_description: 'Invalid JSON body.' });
            return;
          }
        } else {
          params = new URLSearchParams(raw);
        }

        const grantType = params.get('grant_type');
        const auth = authenticateClient(request, params);
        if (!auth.ok) {
          sendJson(response, 401, { error: auth.error, error_description: auth.description });
          return;
        }

        if (grantType === 'authorization_code') {
          const code = params.get('code')?.trim() || '';
          const redirectUri = params.get('redirect_uri')?.trim() || '';
          const codeVerifier = params.get('code_verifier')?.trim() || '';
          const issued = authCodes.get(code);
          authCodes.delete(code);
          if (!issued || issued.expiresAt <= Date.now()) {
            sendJson(response, 400, { error: 'invalid_grant', error_description: 'Authorization code is invalid or expired.' });
            return;
          }
          if (issued.clientId !== auth.clientId || issued.redirectUri !== redirectUri) {
            sendJson(response, 400, { error: 'invalid_grant', error_description: 'Client or redirect_uri mismatch.' });
            return;
          }
          if (issued.codeChallenge) {
            if (!codeVerifier || sha256Base64Url(codeVerifier) !== issued.codeChallenge) {
              sendJson(response, 400, { error: 'invalid_grant', error_description: 'PKCE code_verifier verification failed.' });
              return;
            }
          } else if (!auth.isConfidential) {
            sendJson(response, 400, { error: 'invalid_grant', error_description: 'PKCE is required for public clients.' });
            return;
          }
          sendJson(response, 200, issueTokenPair(auth.clientId, issued.scope));
          return;
        }

        if (grantType === 'refresh_token') {
          const refreshToken = params.get('refresh_token')?.trim() || '';
          if (!refreshToken) {
            sendJson(response, 400, { error: 'invalid_request', error_description: 'Missing refresh_token.' });
            return;
          }
          const refreshHash = sha256Hex(refreshToken);
          const now = Date.now();
          const index = state.tokens.findIndex(
            t => t.clientId === auth.clientId && t.refreshExpiresAt > now && constantTimeHexEqual(t.refreshHash, refreshHash),
          );
          if (index < 0) {
            sendJson(response, 400, { error: 'invalid_grant', error_description: 'Refresh token is invalid or expired.' });
            return;
          }
          const existing = state.tokens[index]!;
          state.tokens.splice(index, 1);
          sendJson(response, 200, issueTokenPair(auth.clientId, existing.scope));
          return;
        }

        sendJson(response, 400, { error: 'unsupported_grant_type', error_description: 'Supported grant types: authorization_code, refresh_token.' });
        return;
      }

      // 7. OAuth Revocation Endpoint (RFC 7009)
      if (path === '/oauth/revoke' && method === 'POST') {
        const raw = await readBody(request, MAX_OAUTH_BODY_BYTES);
        const params = new URLSearchParams(raw);
        const token = params.get('token')?.trim() || '';
        if (token) {
          const hash = sha256Hex(token);
          const before = state.tokens.length;
          state.tokens = state.tokens.filter(
            t => !constantTimeHexEqual(t.accessHash, hash) && !constantTimeHexEqual(t.refreshHash, hash),
          );
          if (state.tokens.length !== before) saveState(statePath, state);
        }
        setCommonHeaders(response);
        response.writeHead(200);
        response.end();
        return;
      }

      // 8. Protected Streamable HTTP MCP Endpoints (primary Yard + mounted stdio MCPs)
      const reqHost = (
        typeof request.headers['x-forwarded-host'] === 'string'
          ? request.headers['x-forwarded-host'].split(',')[0]?.trim()
          : request.headers.host || ''
      )?.split(':')[0]?.toLowerCase() || '';
      const mountedBridge = hostMountedBridges.get(`${reqHost}${path}`) ?? mountedBridges.get(path);
      if (path === mcpPath || mountedBridge) {
        const tokenRecord = verifyBearerToken(request.headers.authorization);
        if (!tokenRecord) {
          sendJson(
            response,
            401,
            { error: 'unauthorized', error_description: 'Valid Bearer access token required.' },
            {
              'WWW-Authenticate': `Bearer realm="agent-yard", resource_metadata="${origin}/.well-known/oauth-protected-resource${path}"`,
            },
          );
          return;
        }

        const dispatchRpc = (
          msg: { id?: string | number | null; method?: string; params?: Record<string, unknown> },
          sessionIdRef: { value?: string },
        ) => mountedBridge
          ? mountedBridge.handleJsonRpc(msg, sessionIdRef, sessions)
          : handleJsonRpcMessage(msg, sessionIdRef);

        if (method === 'POST') {
          const raw = await readBody(request, MAX_MCP_BODY_BYTES);
          let payload: unknown;
          try {
            payload = JSON.parse(raw);
          } catch {
            sendJson(response, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
            return;
          }

          const incomingSessionId = typeof request.headers['mcp-session-id'] === 'string'
            ? request.headers['mcp-session-id']
            : undefined;
          const sessionIdRef: { value?: string } = { value: incomingSessionId };

          if (Array.isArray(payload)) {
            const results = (await Promise.all(
              payload.map(item => dispatchRpc(item as { id?: string | number | null; method?: string; params?: Record<string, unknown> }, sessionIdRef)),
            )).filter(item => item !== null);
            if (results.length === 0) {
              setCommonHeaders(response);
              if (sessionIdRef.value) response.setHeader('Mcp-Session-Id', sessionIdRef.value);
              response.writeHead(202);
              response.end();
              return;
            }
            sendJson(response, 200, results, sessionIdRef.value ? { 'Mcp-Session-Id': sessionIdRef.value } : undefined);
            return;
          }

          const result = await dispatchRpc(
            payload as { id?: string | number | null; method?: string; params?: Record<string, unknown> },
            sessionIdRef,
          );
          if (result === null) {
            setCommonHeaders(response);
            if (sessionIdRef.value) response.setHeader('Mcp-Session-Id', sessionIdRef.value);
            response.writeHead(202);
            response.end();
            return;
          }
          sendJson(response, 200, result, sessionIdRef.value ? { 'Mcp-Session-Id': sessionIdRef.value } : undefined);
          return;
        }

        if (method === 'GET') {
          const accept = request.headers.accept || '';
          if (!accept.includes('text/event-stream')) {
            setCommonHeaders(response);
            response.setHeader('Allow', 'POST, GET, DELETE, OPTIONS');
            response.writeHead(405);
            response.end();
            return;
          }
          setCommonHeaders(response);
          response.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Connection': 'keep-alive',
          });
          response.write(': ok\n\n');
          sseStreams.add(response);
          const keepalive = setInterval(() => {
            if (!response.writableEnded) response.write(': keepalive\n\n');
          }, 25_000);
          keepalive.unref();
          request.once('close', () => {
            clearInterval(keepalive);
            sseStreams.delete(response);
          });
          return;
        }

        if (method === 'DELETE') {
          const incomingSessionId = typeof request.headers['mcp-session-id'] === 'string'
            ? request.headers['mcp-session-id']
            : undefined;
          if (incomingSessionId) sessions.delete(incomingSessionId);
          setCommonHeaders(response);
          response.writeHead(204);
          response.end();
          return;
        }

        setCommonHeaders(response);
        response.setHeader('Allow', 'POST, GET, DELETE, OPTIONS');
        response.writeHead(405);
        response.end();
        return;
      }

      if (path === '/health' && (method === 'GET' || method === 'HEAD')) {
        sendJson(response, 200, { ok: true, mcpPath, mountedPaths: [...mountedBridges.keys(), ...hostMountedBridges.keys()], mergedCount: mergedBridges.length, socketExists: existsSync(socketPath) });
        return;
      }

      sendJson(response, 404, { error: 'not_found' });
    } catch (err) {
      const status = typeof (err as { statusCode?: unknown })?.statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
      if (!response.headersSent) {
        sendJson(response, status, { error: 'server_error', error_description: err instanceof Error ? err.message : String(err) });
      } else {
        response.destroy();
      }
    }
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(requestedPort, host, () => {
      server.off('error', rejectListen);
      resolveListen();
    });
  });

  const addr = server.address();
  actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort;

  let localServer: Server | null = null;
  let actualLocalPort: number | undefined;
  if (requestedLocalPort !== undefined) {
    localServer = createServer(async (request, response) => {
      try {
        const method = request.method || 'GET';
        const url = new URL(request.url || '/', 'http://127.0.0.1');
        const path = url.pathname;
        const proxyHeaders = ['cf-connecting-ip', 'x-forwarded-for', 'forwarded', 'x-real-ip'];
        if (proxyHeaders.some(header => request.headers[header] !== undefined)) {
          sendJson(response, 403, { error: 'forbidden' });
          return;
        }
        if (path === '/health' && (method === 'GET' || method === 'HEAD')) {
          sendJson(response, 200, {
            ok: true,
            mcpPath: localPath,
            mountedPaths: [...mountedBridges.keys(), ...hostMountedBridges.keys()],
            mergedCount: mergedBridges.length,
            socketExists: existsSync(socketPath),
          });
          return;
        }
        if (path !== localPath) {
          sendJson(response, 404, { error: 'not_found' });
          return;
        }

        const callerEngine = request.headers['x-yard-caller-engine'] || url.searchParams.get('yard_caller_engine') || undefined;
        const validEngine = typeof callerEngine === 'string'
          && (callerEngine === 'codex' || callerEngine === 'acp' || callerEngine === 'external')
          ? callerEngine
          : undefined;
        const caller = {
          engine: validEngine ?? 'external',
          ...((request.headers['x-yard-caller-thread-id'] || url.searchParams.get('yard_caller_thread_id'))
            ? { threadId: String(request.headers['x-yard-caller-thread-id'] || url.searchParams.get('yard_caller_thread_id')) } : {}),
          ...((request.headers['x-yard-caller-host-id'] || url.searchParams.get('yard_caller_host_id'))
            ? { hostId: String(request.headers['x-yard-caller-host-id'] || url.searchParams.get('yard_caller_host_id')) } : {}),
        };

        if (method === 'POST') {
          const raw = await readBody(request, MAX_MCP_BODY_BYTES);
          let payload: unknown;
          try {
            payload = JSON.parse(raw);
          } catch {
            sendJson(response, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
            return;
          }
          const incomingSessionId = typeof request.headers['mcp-session-id'] === 'string'
            ? request.headers['mcp-session-id'] : undefined;
          const sessionIdRef: { value?: string } = { value: incomingSessionId };
          const dispatch = (msg: { id?: string | number | null; method?: string; params?: Record<string, unknown> }) =>
            handleJsonRpcMessage(msg, sessionIdRef, caller);
          if (Array.isArray(payload)) {
            const results = (await Promise.all(payload.map(item => dispatch(item as typeof payload[0])))).filter(item => item !== null);
            if (!results.length) {
              setCommonHeaders(response);
              if (sessionIdRef.value) response.setHeader('Mcp-Session-Id', sessionIdRef.value);
              response.writeHead(202);
              response.end();
            } else {
              sendJson(response, 200, results, sessionIdRef.value ? { 'Mcp-Session-Id': sessionIdRef.value } : undefined);
            }
            return;
          }
          const result = await dispatch(payload as { id?: string | number | null; method?: string; params?: Record<string, unknown> });
          if (result === null) {
            setCommonHeaders(response);
            if (sessionIdRef.value) response.setHeader('Mcp-Session-Id', sessionIdRef.value);
            response.writeHead(202);
            response.end();
          } else {
            sendJson(response, 200, result, sessionIdRef.value ? { 'Mcp-Session-Id': sessionIdRef.value } : undefined);
          }
          return;
        }
        if (method === 'OPTIONS') {
          setCommonHeaders(response);
          response.setHeader('Allow', 'POST, GET, DELETE, OPTIONS');
          response.writeHead(204);
          response.end();
          return;
        }
        if (method === 'GET') {
          if (!(request.headers.accept || '').includes('text/event-stream')) {
            setCommonHeaders(response);
            response.setHeader('Allow', 'POST, GET, DELETE, OPTIONS');
            response.writeHead(405);
            response.end();
            return;
          }
          setCommonHeaders(response);
          response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', Connection: 'keep-alive' });
          response.write(': ok\n\n');
          sseStreams.add(response);
          const keepalive = setInterval(() => {
            if (!response.writableEnded) response.write(': keepalive\n\n');
          }, 25_000);
          keepalive.unref();
          request.once('close', () => {
            clearInterval(keepalive);
            sseStreams.delete(response);
          });
          return;
        }
        if (method === 'DELETE') {
          const incomingSessionId = typeof request.headers['mcp-session-id'] === 'string'
            ? request.headers['mcp-session-id'] : undefined;
          if (incomingSessionId) sessions.delete(incomingSessionId);
          setCommonHeaders(response);
          response.writeHead(204);
          response.end();
          return;
        }
        setCommonHeaders(response);
        response.setHeader('Allow', 'POST, GET, DELETE, OPTIONS');
        response.writeHead(405);
        response.end();
      } catch (err) {
        if (!response.headersSent) sendJson(response, 500, { error: 'server_error', error_description: err instanceof Error ? err.message : String(err) });
        else response.destroy();
      }
    });
    await new Promise<void>((resolveListen, rejectListen) => {
      localServer!.once('error', rejectListen);
      localServer!.listen(requestedLocalPort, '127.0.0.1', () => {
        localServer!.off('error', rejectListen);
        resolveListen();
      });
    });
    const localAddr = localServer.address();
    actualLocalPort = typeof localAddr === 'object' && localAddr ? localAddr.port : requestedLocalPort;
  }

  return {
    server,
    host,
    port: actualPort,
    mcpPath,
    ...(actualLocalPort !== undefined ? { localPort: actualLocalPort, localPath } : {}),
    mountedPaths: [...mountedBridges.keys(), ...hostMountedBridges.keys()],
    statePath,
    credentials,
    async close() {
      for (const bridge of mountedBridges.values()) {
        bridge.close();
      }
      for (const bridge of hostMountedBridges.values()) {
        bridge.close();
      }
      for (const bridge of mergedBridges) {
        bridge.close();
      }
      for (const stream of sseStreams) {
        try { stream.end(); } catch {}
      }
      sseStreams.clear();
      for (const srv of [server, localServer]) {
        if (!srv?.listening) continue;
        srv.closeIdleConnections();
        srv.closeAllConnections();
        await new Promise<void>(resolveClose => srv.close(() => resolveClose()));
      }
    },
  };
}

function readArgValue(argv: readonly string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  if (index >= 0 && index + 1 < argv.length) return argv[index + 1];
  const prefix = flag + '=';
  const inline = argv.find(item => item.startsWith(prefix));
  return inline ? inline.slice(prefix.length) : undefined;
}

function readAllArgValues(argv: readonly string[], flag: string): string[] {
  const out: string[] = [];
  const prefix = flag + '=';
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i]!;
    if (item === flag && i + 1 < argv.length) {
      out.push(argv[++i]!);
    } else if (item.startsWith(prefix)) {
      out.push(item.slice(prefix.length));
    }
  }
  return out;
}

async function runCli() {
  const argv = process.argv.slice(2);
  const socketPath = resolveYardMcpSocket(argv, process.env);
  const statePath = resolve(
    readArgValue(argv, '--state') ||
    process.env.YARD_MCP_OAUTH_STATE ||
    join(dirname(socketPath), 'yard-mcp-oauth.json'),
  );

  if (argv.includes('--init')) {
    const { credentials } = loadOrInitOAuthState(statePath, readArgValue(argv, '--passcode') || process.env.YARD_MCP_PASSCODE);
    console.log(JSON.stringify({ statePath, socketPath, ...credentials }, null, 2));
    return;
  }

  if (argv.includes('--rotate-client')) {
    const rotated = rotateStaticClient(statePath);
    console.log(JSON.stringify({ statePath, ...rotated }, null, 2));
    return;
  }

  if (argv.includes('--rotate-passcode')) {
    const ownerPasscode = rotateOwnerPasscode(statePath, readArgValue(argv, '--passcode') || process.env.YARD_MCP_PASSCODE);
    console.log(JSON.stringify({ statePath, ownerPasscode }, null, 2));
    return;
  }

  if (argv.includes('--revoke-all')) {
    const revoked = revokeAllTokens(statePath);
    console.log(JSON.stringify({ statePath, revoked }, null, 2));
    return;
  }

  if (argv.includes('--status')) {
    const { state } = loadOrInitOAuthState(statePath);
    console.log(JSON.stringify({
      statePath,
      socketPath,
      socketExists: existsSync(socketPath),
      clientId: state.staticClient.clientId,
      dynamicClients: state.dynamicClients.length,
      activeTokens: state.tokens.filter(t => t.refreshExpiresAt > Date.now()).length,
    }, null, 2));
    return;
  }

  const host = readArgValue(argv, '--host') || process.env.YARD_MCP_HTTP_HOST || '127.0.0.1';
  const portRaw = readArgValue(argv, '--port') || process.env.YARD_MCP_HTTP_PORT || '8788';
  const port = Number.parseInt(portRaw, 10);
  if (!Number.isFinite(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${portRaw}`);
  }
  const publicOrigin = readArgValue(argv, '--public-origin') || process.env.YARD_MCP_PUBLIC_ORIGIN;
  const mcpPath = normalizeMcpPath(readArgValue(argv, '--path') || process.env.YARD_MCP_HTTP_PATH || '/mcp');
  const localPortValue = readArgValue(argv, '--local-port') ?? process.env.YARD_MCP_LOCAL_PORT;
  const localPortRaw = localPortValue?.trim() || undefined;
  const localPort = localPortRaw === undefined ? undefined : Number.parseInt(localPortRaw, 10);
  if (localPortRaw !== undefined && (!Number.isFinite(localPort) || localPort! < 0 || localPort! > 65535)) {
    throw new Error(`Invalid local port: ${localPortRaw}`);
  }
  const localPath = normalizeMcpPath(readArgValue(argv, '--local-path') || process.env.YARD_MCP_LOCAL_PATH || '/yard/mcp');
  const envMounts = (process.env.YARD_MCP_HTTP_MOUNTS || '')
    .split(';')
    .map(item => item.trim())
    .filter(Boolean);
  const cliMounts = readAllArgValues(argv, '--mount');
  const stdioMounts = parseMountSpecs([...envMounts, ...cliMounts]);
  const envMerges = (process.env.YARD_MCP_HTTP_MERGE || '')
    .split(';')
    .map(item => item.trim())
    .filter(Boolean);
  const cliMerges = readAllArgValues(argv, '--merge');
  const stdioMerges = parseMergeSpecs([...envMerges, ...cliMerges]);

  const handle = await createYardMcpHttpServer({
    host,
    port,
    socketPath,
    statePath,
    publicOrigin,
    mcpPath,
    localPort,
    localPath,
    stdioMounts,
    stdioMerges,
    initialPasscode: readArgValue(argv, '--passcode') || process.env.YARD_MCP_PASSCODE,
  });

  console.log(JSON.stringify({
    event: 'yard-mcp-http-started',
    listen: `http://${handle.host}:${handle.port}${handle.mcpPath}`,
    ...(handle.localPort !== undefined ? { localListen: `http://127.0.0.1:${handle.localPort}${handle.localPath}` } : {}),
    mountedPaths: handle.mountedPaths,
    mergedCount: stdioMerges.length,
    publicOrigin: publicOrigin || null,
    socketPath,
    statePath: handle.statePath,
    clientId: handle.credentials.clientId,
    initialized: handle.credentials.created,
  }));

  if (handle.credentials.created) {
    console.log(JSON.stringify({
      event: 'yard-mcp-oauth-initialized',
      note: 'Save these credentials now; clientSecret and ownerPasscode are stored hashed and will not be printed again.',
      clientId: handle.credentials.clientId,
      clientSecret: handle.credentials.clientSecret,
      ownerPasscode: handle.credentials.ownerPasscode,
    }, null, 2));
  }

  const shutdown = () => {
    void handle.close().finally(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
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
  void runCli().catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
