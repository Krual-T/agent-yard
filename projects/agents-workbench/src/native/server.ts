import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { readFile, writeFile, mkdir, mkdtemp, rename, realpath, stat, chmod } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { CodexConnection } from '../../lib/codex.mjs';
import { createAppTools } from '../../lib/app-tools.mjs';
import { appToolCatalog, createHostToolHandler } from '../../lib/host-tools.mjs';
import { projectRoot, rendererRoot, rendererVersion } from '../../scripts/copy-renderer.ts';
import { record, publicConfig, readMethods, writeMethods } from './protocol.ts';
import type { HostMessage, ObjectValue } from './protocol.ts';
import { createThreadProjects } from './thread-projects.ts';
import type { ThreadProjectOperation } from './thread-projects.ts';
import { configurationRequest, httpFailure } from './http-fetch.ts';
import type { HttpWireRequest } from './http-fetch.ts';
import { rendererAssets as assets } from './renderer-assets.ts';
import { loadConfigurationSnapshot } from './configuration-snapshot.ts';

interface Options { port?: number; socketPath?: string; dataDir?: string; workspace?: string; renderer?: string; publicOrigin?: string; httpFetch?: typeof fetch }
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.wasm': 'application/wasm', '.json': 'application/json', '.mp3': 'audio/mpeg',
};
const compress = promisify(gzip);
function acceptsGzip(value = '') {
  return value.split(',').some(encoding => {
    const [name, ...parameters] = encoding.trim().split(';');
    const quality = parameters.find(parameter => parameter.trim().startsWith('q='));
    return name === 'gzip' && (quality === undefined || Number(quality.trim().slice(2)) > 0);
  });
}

export async function createNativeWorkbench(options: Options = {}) {
  const port = options.port ?? Number(process.env.PORT || 8765);
  const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex');
  const workspace = await realpath(options.workspace || process.env.AGENTS_WORKSPACE || homedir());
  const socketPath = options.socketPath || process.env.AGENTS_CODEX_SOCKET || join(codexHome, 'app-server-control', 'app-server-control.sock');
  const dataDir = options.dataDir || process.env.AGENTS_DATA_DIR || join(projectRoot, '.local');
  const renderer = options.renderer || rendererRoot;
  const publicOrigin = options.publicOrigin ?? process.env.AGENTS_PUBLIC_ORIGIN ?? '';
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
  if (publicOrigin) {
    const url = new URL(publicOrigin);
    if (url.protocol !== 'https:' || url.origin !== publicOrigin || url.username || url.password || url.hostname.includes('*')) {
      throw new Error('AGENTS_PUBLIC_ORIGIN 必须是精确 HTTPS 来源');
    }
  }
  const metadata = JSON.parse(await readFile(join(renderer, 'renderer.json'), 'utf8'));
  if (metadata.version !== rendererVersion) throw new Error('原版资源版本不匹配，请运行 npm run copy:renderer');
  const browserHost = await readFile(join(projectRoot, '.local', 'native-host.js'));
  const browserEntry = await readFile(join(projectRoot, '.local', 'workbench-entry.js'));
  const configurationSnapshot = await loadConfigurationSnapshot(join(dataDir, 'configuration-snapshot'), rendererVersion);
  const snapshotBody = configurationSnapshot ? Buffer.from(JSON.stringify(configurationSnapshot)) : null;
  const compressedSnapshot = snapshotBody ? await compress(snapshotBody, { level: 1 }) : null;
  const html = (await readFile(join(renderer, 'index.html'), 'utf8'))
    .replace('./assets/index-acf264e41d60.js', '/workbench-entry.js')
    .replace('</head>', [assets.application, assets.rpc, assets.primary, assets.locale]
      .map(path => `<link rel="modulepreload" crossorigin href="${path}">`).join('') +
      `<link rel="stylesheet" crossorigin href="${assets.applicationStyle}"></head>`)
    .replace('<script type="module"', '<script src="/native-host.js"></script><script type="module"');
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  await chmod(dataDir, 0o700);
  async function load(name: string, fallback: unknown) {
    try { return JSON.parse(await readFile(join(dataDir, name), 'utf8')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback; throw error; }
  }
  const state = record(await load('native-state.json', {}));
  const globals = record(state.globals), settings = record(state.settings);
  const projects = await load('projects.json', []) as { path: string; name: string }[];
  if (!globals['local-projects']) globals['local-projects'] = Object.fromEntries(projects.map(project => [project.path, {
    id: project.path, name: project.name, rootPaths: [project.path], createdAt: Date.now(), updatedAt: Date.now(),
  }]));
  const clients = new Map<WebSocket, CodexConnection>();
  const createdThreads = new Set<string>();
  const unsupported = new Set<string>();
  const httpRequests = new Set<AbortController>();
  const control = new CodexConnection(socketPath, { cwd: workspace });
  let persistQueue = Promise.resolve();
  function persist() {
    const snapshot = JSON.stringify({ globals, settings }, null, 2) + '\n';
    persistQueue = persistQueue.catch(() => {}).then(async () => {
      await writeFile(join(dataDir, 'native-state.json.tmp'), snapshot, { mode: 0o600 });
      await rename(join(dataDir, 'native-state.json.tmp'), join(dataDir, 'native-state.json'));
    });
    return persistQueue;
  }
  function send(client: WebSocket, message: unknown) {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(message));
  }
  function broadcast(message: unknown) { for (const client of clients.keys()) send(client, message); }
  const threadProjects = createThreadProjects(globals, persist, broadcast);
  const hostTools = await createAppTools({ socketPath: join(dataDir, 'app-tools.sock'), tools: appToolCatalog, callTool: createHostToolHandler({
    connection: control,
    knownThread: async (id: string) => control.request('thread/read', { threadId: id, includeTurns: false }),
    listProjects: async () => ({ projects, workspace }),
    listThreads: async (params: ObjectValue) => control.request('thread/list', { ...params, archived: false }),
    readThread: async (params: ObjectValue) => control.request('thread/read', { threadId: params.threadId, includeTurns: true }),
  }) });
  const reconnectControl = setInterval(() => {
    if (!control.connected) void control.connect().catch(() => {});
  }, 2000);
  reconnectControl.unref();

  function allowed(request: import('node:http').IncomingMessage, requireOrigin = false) {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    const localOrigins = [`http://127.0.0.1:${actualPort}`, `http://localhost:${actualPort}`];
    const allowedOrigins = [...localOrigins, ...(publicOrigin ? [publicOrigin] : [])];
    const hosts = allowedOrigins.map(origin => new URL(origin).host);
    return hosts.includes(request.headers.host || '') &&
      request.headers['sec-fetch-site'] !== 'cross-site' &&
      (!request.headers.origin ? !requireOrigin : allowedOrigins.includes(request.headers.origin));
  }
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self' blob:; frame-ancestors 'self'");
    if (!allowed(request)) { response.writeHead(403); response.end(); return; }
    try {
      const path = decodeURIComponent(new URL(request.url!, 'http://local').pathname);
      if (path === '/api/http-fetch') {
        if (request.method !== 'POST' || !allowed(request, true)) { response.writeHead(403); response.end(); return; }
        const controller = new AbortController();
        httpRequests.add(controller);
        request.once('aborted', () => controller.abort());
        response.once('close', () => { if (!response.writableEnded) controller.abort(); });
        try {
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of request) {
            size += chunk.length;
            if (size > 16 * 1024 * 1024) throw new Error('HTTP 请求正文过大');
            chunks.push(chunk);
          }
          const { url, init } = configurationRequest(JSON.parse(Buffer.concat(chunks).toString()) as HttpWireRequest);
          const upstream = await (options.httpFetch ?? fetch)(url, { ...init, signal: controller.signal });
          for (const name of ['content-type', 'retry-after', 'x-request-id']) {
            const value = upstream.headers.get(name);
            if (value) response.setHeader(name, value);
          }
          response.writeHead(upstream.status, upstream.statusText);
          if (upstream.body) await pipeline(Readable.fromWeb(upstream.body as import('node:stream/web').ReadableStream), response, { signal: controller.signal });
          else response.end();
        } catch (error) {
          if (!response.headersSent && !controller.signal.aborted) {
            response.writeHead(502, { 'Content-Type': mime['.json'], 'X-Workbench-Fetch-Error': '1' });
            response.end(JSON.stringify(httpFailure(error)));
          } else response.destroy();
        } finally { httpRequests.delete(controller); }
        return;
      }
      if (!['GET', 'HEAD'].includes(request.method || '')) { response.writeHead(403); response.end(); return; }
      if (path === '/api/configuration/bootstrap') {
        if (!snapshotBody) { response.writeHead(404); response.end(); return; }
        const useGzip = acceptsGzip(request.headers['accept-encoding']);
        response.setHeader('Vary', 'Accept-Encoding');
        if (useGzip) response.setHeader('Content-Encoding', 'gzip');
        response.writeHead(200, { 'Content-Type': mime['.json'] });
        response.end(request.method === 'HEAD' ? undefined : useGzip ? compressedSnapshot : snapshotBody);
        return;
      }
      if (path === '/api/status') {
        response.writeHead(200, { 'Content-Type': mime['.json'] });
        response.end(JSON.stringify({ connected: control.connected, rendererVersion, workspace, clients: clients.size,
          pendingRequests: httpRequests.size + control.pending.size + [...clients.values()].reduce((sum, connection) => sum + connection.pending.size, 0),
          configurationSnapshot: configurationSnapshot ? { capturedAt: configurationSnapshot.capturedAt, bytes: Buffer.byteLength(configurationSnapshot.data) } : null,
          unsupported: [...unsupported], error: control.lastError })); return;
      }
      if (path === '/native-host.js') { response.writeHead(200, { 'Content-Type': mime['.js'] }); response.end(browserHost); return; }
      if (path === '/workbench-entry.js') { response.writeHead(200, { 'Content-Type': mime['.js'] }); response.end(browserEntry); return; }
      // Native route names are extensionless. Preserve the original asset tree.
      if (!extname(path) && !path.startsWith('/api/')) {
        response.writeHead(200, { 'Content-Type': mime['.html'] });
        response.end(path === '/' ? html : html.replace('<head>', '<head><meta name="initial-route" content="' + path.replaceAll('"', '&quot;').replaceAll('<', '&lt;') + '">'));
        return;
      }
      const file = resolve(renderer, '.' + path);
      if (!file.startsWith(renderer + sep)) { response.writeHead(404); response.end(); return; }
      let content = await readFile(file);
      if (path.startsWith('/assets/') && /-[a-f0-9]{8,}\.[^.]+$/.test(path)) {
        response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      if (/\.(js|mjs|css|svg|json|wasm)$/.test(path)) {
        response.setHeader('Vary', 'Accept-Encoding');
        if (content.length > 1024 && acceptsGzip(request.headers['accept-encoding'])) {
          content = await compress(content, { level: 1 });
          response.setHeader('Content-Encoding', 'gzip');
        }
      }
      response.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch { response.writeHead(404); response.end(); }
  });
  const webSockets = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/native-host' || !allowed(request, true)) { socket.destroy(); return; }
    webSockets.handleUpgrade(request, socket, head, client => webSockets.emit('connection', client));
  });
  webSockets.on('connection', client => {
    const connection = new CodexConnection(socketPath, { cwd: workspace });
    clients.set(client, connection);
    const connected = connection.connect();
    connected.catch(() => { client.close(1013); });
    connection.on('message', (message: { id?: string | number; method: string; params: unknown }) => {
      send(client, message.id != null ? { type: 'mcp-request', hostId: 'local', request: message }
        : { type: 'mcp-notification', hostId: 'local', method: message.method, params: message.params });
    });
    connection.on('status', () => {
      if (!connection.connected) setImmediate(() => client.close(1012));
    });
    client.on('message', data => {
      let message: HostMessage;
      try { message = JSON.parse(String(data)); } catch { client.close(1007); return; }
      void handle(message, client, connection, connected).catch(error => {
        if (message.type === 'fetch') send(client, { type: 'fetch-response', requestId: message.requestId, responseType: 'error', status: 500, error: error.message });
        else if (message.request) send(client, { type: 'mcp-response', hostId: 'local', message: { id: message.request.id,
          error: { code: typeof error.code === 'number' ? error.code : -32000, message: error.message, data: { uncertain: error.uncertain === true } } } });
      });
    });
    client.on('close', () => { clients.delete(client); connection.close(); });
    client.on('error', () => { client.terminate(); });
  });

  async function handle(message: HostMessage, client: WebSocket, connection: CodexConnection, connected: Promise<void>) {
    if (message.hostId && message.hostId !== 'local') throw new Error('当前仅支持本机');
    if (message.type === 'ready') {
      await connected;
      const version = connection.server?.userAgent?.match(/codex-tui\/([^ ]+)/)?.[1];
      send(client, { type: 'codex-app-server-connection-changed', hostId: 'local', state: 'connected' });
      send(client, { type: 'codex-app-server-initialized', hostId: 'local', appServerVersion: version, installedCodexVersion: version });
      return;
    }
    if (message.type === 'mcp-response' && message.response) {
      await connected;
      if (message.response.error) {
        if (!connection.socket || connection.socket.readyState !== WebSocket.OPEN) throw new Error('连接已断开，请核对请求状态');
        connection.socket.send(JSON.stringify(message.response));
      }
      else await connection.respond(message.response.id, message.response.result);
      return;
    }
    if ((message.type === 'mcp-request' || message.type === 'thread-prewarm-start') && message.request) {
      await connected;
      const { method, id } = message.request;
      const params = { ...message.request.params };
      if (!readMethods.has(method) && !writeMethods.has(method)) { unsupported.add(method); throw new Error('Web 宿主尚未接入：' + method); }
      if (method === 'thread/delete') {
        if (!createdThreads.has(String(params.threadId))) throw new Error('仅清理本次宿主创建的空预热对话');
        const { thread } = await connection.request('thread/read', { threadId: params.threadId, includeTurns: true });
        if (thread.turns?.length || thread.status?.type !== 'idle') throw new Error('对话已有内容，保留当前数据');
      }
      if (method === 'thread/start' || method === 'thread/resume') {
        params.config = { ...record(params.config), ...hostTools.config };
      }
      let result = await connection.request(method, params, { mutating: writeMethods.has(method) });
      if (method === 'thread/start' && record(record(result).thread).id) createdThreads.add(String(record(record(result).thread).id));
      if (method === 'thread/delete') createdThreads.delete(String(params.threadId));
      if (method === 'config/read') result = publicConfig(result);
      if (method === 'getAuthStatus') result = { ...record(result), authToken: null };
      send(client, { type: 'mcp-response', hostId: 'local', message: { id, result } });
      return;
    }
    if (message.type === 'fetch') {
      const params = typeof message.body === 'string' ? record(JSON.parse(message.body)) : record(message.params);
      const endpoint = message.url?.split('/').at(-1) || '';
      const body = await fetchHost(endpoint, params);
      send(client, { type: 'fetch-response', requestId: message.requestId, responseType: 'success', status: 200, headers: {}, body });
      return;
    }
    // Window controls and telemetry have no browser-side action.
    if (message.type === 'open-url' && typeof message.url === 'string') send(client, { type: 'open-url', url: message.url });
  }

  async function fetchHost(endpoint: string, params: ObjectValue): Promise<unknown> {
    if (params.hostId && params.hostId !== 'local') throw new Error('当前仅支持本机');
    switch (endpoint) {
      case 'thread-projects': return threadProjects(params.operation as ThreadProjectOperation, params.value);
      case 'get-settings': return { values: settings, configuredValues: settings };
      case 'get-setting': return { value: settings[String(params.key)] };
      case 'set-setting': settings[String(params.key)] = params.value; await persist(); return { success: true };
      case 'get-global-state': return { value: globals[String(params.key)] };
      case 'set-global-state': globals[String(params.key)] = params.value; await persist(); broadcast({ type: 'global-state-updated', keys: [params.key] }); return { success: true };
      case 'os-info': return { platform: 'linux', osVersion: 'Web', osRelease: 'Web', isSystemBackdropSupported: false, isVsCodeRunningInsideWsl: false, isCodexRunningInsideWsl: false };
      case 'locale-info': return { ideLocale: 'zh-CN', systemLocale: 'zh-CN' };
      case 'codex-home': return { codexHome };
      case 'home-directory': return { homeDirectory: homedir() };
      case 'projectless-workspace-root': return { workspaceRoot: join(dataDir, 'workspaces') };
      case 'projectless-thread-cwd': {
        const workspaceRoot = join(dataDir, 'workspaces');
        await mkdir(workspaceRoot, { recursive: true });
        const cwd = await mkdtemp(join(workspaceRoot, 'chat-'));
        return { cwd, outputDirectory: cwd, workspaceRoot };
      }
      case 'ensure-directory': {
        if (typeof params.path !== 'string' || !params.path.startsWith('/')) throw new Error('需要绝对目录');
        await mkdir(params.path, { recursive: true });
        return { success: true };
      }
      case 'read-file-binary': {
        if (typeof params.path !== 'string' || !/\.(png|jpe?g|gif|webp|svg|avif|ico)$/i.test(params.path)) throw new Error('当前支持本机图片预览');
        const file = await realpath(params.path);
        const info = await stat(file);
        if (!info.isFile() || info.size > 20 * 1024 * 1024) throw new Error('图片大小超出预览范围');
        return { contentsBase64: (await readFile(file)).toString('base64') };
      }
      case 'workspace-root-options': return { roots: projects.map(project => project.path), canonicalPathByRoot: Object.fromEntries(projects.map(project => [project.path, project.path])) };
      case 'mcp-codex-config': return { config: {} }; // Private session adapter is merged on the server.
      case 'developer-instructions': return { instructions: '' };
      case 'is-copilot-api-available': return { available: false };
      case 'get-copilot-api-proxy-info': return null;
      case 'codex-command-keymap-state': return { bindings: [], keymapPath: null, supported: false };
      default: unsupported.add(endpoint); throw new Error('Web 宿主尚未接入：' + endpoint);
    }
  }
  try {
    await control.connect();
    await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  } catch (error) { clearInterval(reconnectControl); control.close(); await hostTools.close(); throw error; }
  return {
    server, control,
    url: 'http://127.0.0.1:' + (server.address() as import('node:net').AddressInfo).port,
    async close() {
      clearInterval(reconnectControl);
      for (const controller of httpRequests) controller.abort();
      for (const [client, connection] of clients) { client.terminate(); connection.close(); }
      control.close(); webSockets.close();
      await new Promise<void>(resolve => server.close(() => resolve()));
      await hostTools.close(); await threadProjects('flush', undefined); await persistQueue;
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = await createNativeWorkbench();
  console.log(JSON.stringify({ url: app.url, rendererVersion, mode: 'native renderer; real local Codex backend' }));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close().then(() => process.exit(0)); });
}
