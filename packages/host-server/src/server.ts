import { RemoteAcpRuntime } from './features/acp/acp-remote-runtime.ts';
import { createSuperAgentService } from './features/superagent/index.ts';
import { ProviderBalanceCache, providerBalance } from './codex/provider-balance.ts';
import { LiveReplies } from './transport/live-replies.ts';
import { createNetwork } from './infrastructure/network.ts';
import { bootId } from './infrastructure/boot-id.ts';
import type { Socket } from 'node:net';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile, mkdir, rename, realpath, chmod } from 'node:fs/promises';
import { homedir, hostname } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { CodexConnection, RpcError } from './codex/codex.ts';
import type { AppServerRpcMessage } from './codex/codex.ts';
import { createAppTools } from './tools/app-tools.ts';
import { installedPluginIds, nodeReplConfig, nodeReplOverrides, standalonePluginConfig } from './tools/standalone-tools.ts';
import { startIabHost } from './tools/browser/browser-iab.ts';
import { startWindowsChromeBridge } from './tools/browser/browser-windows-pipe.ts';
import { createHostToolHandler } from './tools/host-tools.ts';
import { createNativeAppToolHost } from './tools/codex-app-tools.ts';
import type { NativeProject } from './tools/codex-app-tools.ts';
import { createYardMcpHost } from './tools/yard-mcp-host.ts';
import { sidebarProjectRoots } from '@agent-yard/agent-core';
import { projectRoot } from './infrastructure/app-resources.ts';
import { isRecord, record, writeMethods } from '@agent-yard/protocol';
import type { ObjectValue } from '@agent-yard/protocol';
import { createThreadProjects } from './features/sidebar/thread-projects.ts';
import { createThreadPins } from './features/sidebar/thread-pins.ts';
import { createBackendSidebarState } from './features/sidebar/backend-sidebar-state.ts';
import { createProjectStore } from './features/projects/project-store.ts';
import { PrewarmedThreads } from './codex/prewarmed-threads.ts';
import { loadConfigurationSnapshot } from './infrastructure/configuration-snapshot.ts';
import { connectionColorOf, loadHostCatalog, publicHost, savedSshHosts } from './hosts/hosts.ts';
import type { HostCatalog } from './hosts/hosts.ts';
import { createSshProxyStream } from './hosts/ssh.ts';
import type { HostPaths } from './hosts/ssh.ts';
import { createQueuedSendLocks } from './features/threads/queued-send-locks.ts';
import { createWordPdfService, type WordPdfServiceOptions } from './features/files/word-pdf.ts';
import { createFiles } from './features/files/files.ts';
import type { RemoteFileCommand } from './features/files/files.ts';
import { createPetOverlay } from './features/mini/pet-overlay.ts';
import { createPetAssets } from './features/mini/pet-assets.ts';
import { withVisualFeedback } from './visual-feedback.ts';
import { TerminalHost } from './features/terminal/terminal.ts';
import { chromeConnectionFromEnv } from './tools/browser/panel-host.ts';
import { ChromePanelRouter } from './tools/browser/panel-router.ts';
import { ClientChromeBroker } from './tools/browser/client-broker.ts';
import type { ChromeConnection } from './tools/browser/chrome-mcp.ts';
import { createAutomations } from './features/automations/automations.ts';
import { createFeishuCalendarTriggers } from './features/automations/feishu-calendar-triggers.ts';
import { createUsage } from './features/usage/usage.ts';
import { PortForwarding } from './hosts/port-forwarding.ts';
import { DevelopmentPreviews } from './features/previews/development-previews.ts';
import { createBrowserNotifications, notificationRoute } from './features/notifications/notifications.ts';
import { createFeishu, feishuFromEnvironment, type FeishuConfiguration } from './integrations/feishu/feishu.ts';
import { createCodeup } from './integrations/codeup/codeup.ts';
import { createAcpHarnessRegistry } from './features/acp/acp-registry.ts';
import { ThreadLineageStore } from './features/sidebar/thread-lineage-store.ts';
import { TranscriptLineageReconciler } from './features/sidebar/transcript-lineage-reconciler.ts';
import { ModelProviders } from './features/providers/model-providers.ts';
import { ProviderRouting } from './features/providers/provider-routing.ts';
import { createPlugins } from './features/plugins/plugins.ts';
import { deepseekCatalog, isDeepseekProvider } from './features/providers/deepseek-models.ts';
import { CodeModeCatalog, sessionCodeModeCatalogRequest, shouldUseCodeModeCatalog } from './features/providers/code-mode-catalog.ts';
import { createHttpServer } from './transport/http/routes.ts';
import { createConnections } from './transport/websocket/connections.ts';
import { createEndpoints } from './transport/rpc/endpoints.ts';
import { createDispatch } from './transport/rpc/dispatch.ts';
import { RateLimitsCache } from './codex/rate-limits-cache.ts';
import { registerSessions } from './transport/websocket/sessions.ts';

import { createServer as createInstanceLock } from 'node:net';
interface Options { wordPdf?: Partial<WordPdfServiceOptions> | false; supervised?: boolean; preloadedAssets?: { browserEntry: Buffer; sourceStyle: Buffer; compressedBrowserEntry: Buffer; compressedSourceStyle: Buffer; notificationWorker: Buffer; sandboxHtml: string }; acpSocketPath?:string; renderer?: string; sourceWorkspace?: boolean; port?: number; socketPath?: string; codexHome?: string; dataDir?: string; geminiDir?: string; workspace?: string; adapterPath?: string; publicOrigin?: string; embeddingOrigins?: string[]; httpFetch?: typeof fetch; notificationFetch?: typeof fetch; notificationIntervalMs?: number; socketHeartbeatIntervalMs?: number; hostCatalog?: HostCatalog; sshConfigPath?: string; sshStream?: typeof createSshProxyStream; remoteFileCommand?: RemoteFileCommand; chromeConnection?: ChromeConnection; feishu?: FeishuConfiguration | false; feishuFetch?: typeof fetch; codeupFetch?: typeof fetch; yardMcp?: boolean; codexAppMcp?: boolean; acpAutoSync?: boolean; acpSyncIntervalMs?: number }
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.otf': 'font/otf',
  '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.wasm': 'application/wasm', '.json': 'application/json', '.mp3': 'audio/mpeg',
};
const compress = promisify(gzip);
const sourceChunkPath = /^\/source-chunks\/(?:(?:office-reader|pdf-reader|pdf-worker|output-files|document-network-worker|markdown-file-worker|file-tree|feishu-week)-[a-z0-9]+\.js|terminal-runtime-[a-z0-9]+\.(?:js|css)|project-emojis-[a-f0-9]{12}\.json)$/i;
export const pdfAssetPath = /^\/source-pdf\/(?:cmaps\/[\w.-]+\.bcmap|standard_fonts\/[\w.-]+\.(?:pfb|ttf|otf|bcmap))$/i;
const markdownAssetPath = /^\/source-markdown\/(?:(?:code-highlight|mermaid|katex|chunk)-[a-z0-9]+\.js|katex-style-[a-z0-9]+\.css|fonts\/KaTeX_[\w-]+-[a-z0-9]+\.(?:woff2?|ttf))$/i;
const defaultAppLocale = 'zh-CN';
function workspaceLocale(override: unknown) {
  if (typeof override === 'string') {
    try { return Intl.getCanonicalLocales(override.trim().replaceAll('_', '-'))[0] ?? defaultAppLocale; }
    catch { /* Use the same default as locale-info. */ }
  }
  return defaultAppLocale;
}
function serverVersion(connection: CodexConnection) {
  return connection.server?.userAgent.match(/^[^/]+\/(\S+)/)?.[1] ?? null;
}
function encodingQuality(value: string | undefined, coding: 'gzip' | 'br') {
  for (const encoding of value?.split(',') ?? []) {
    const [name, ...parameters] = encoding.split(';');
    if (name?.trim().toLowerCase() !== coding) continue;
    const quality = parameters.find(parameter => /^\s*q\s*=/i.test(parameter));
    const q = quality === undefined ? 1 : Number(quality.split('=')[1]?.trim());
    return q > 0 && q <= 1 ? q : 0;
  }
  return 0;
}
const acceptsGzip = (value?: string) => encodingQuality(value, 'gzip') > 0;
export type HostServices = Awaited<ReturnType<typeof createServices>>['services'];
async function createServices(options: Options, getServer: () => import('node:http').Server) {
  const port = options.port ?? Number(process.env.PORT || 8765);
  const codexHome = options.codexHome || process.env.CODEX_HOME || join(homedir(), '.codex');
  const workspace = await realpath(options.workspace || process.env.AGENTS_WORKSPACE || homedir());
  const socketPath = options.socketPath || process.env.AGENTS_CODEX_SOCKET || join(codexHome, 'app-server-control', 'app-server-control.sock');
  const dataDir = options.dataDir || process.env.AGENTS_DATA_DIR || join(projectRoot, '.local');
  const publicOrigin = options.publicOrigin ?? process.env.AGENTS_PUBLIC_ORIGIN ?? '';
  const developmentPreviews = new DevelopmentPreviews({ publicOrigin, localOrigin: () => {
    const address = getServer().address() as import('node:net').AddressInfo | null;
    return 'http://127.0.0.1:' + (address?.port ?? port);
  } });
  const embeddingOrigins = options.embeddingOrigins ?? (process.env.AGENTS_EMBEDDING_ORIGINS ?? '').split(/\s+/).filter(Boolean);
  for (const origin of embeddingOrigins) {
    let url: URL;
    try { url = new URL(origin); } catch { throw new Error('AGENTS_EMBEDDING_ORIGINS 必须是精确 HTTP 或 HTTPS 来源，以空格分隔'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin || url.username || url.password || url.hostname.includes('*')) {
      throw new Error('AGENTS_EMBEDDING_ORIGINS 必须是精确 HTTP 或 HTTPS 来源，以空格分隔');
    }
  }
  const chromeConnection = options.chromeConnection ?? chromeConnectionFromEnv();
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
  if (publicOrigin) {
    const url = new URL(publicOrigin);
    if (url.protocol !== 'https:' || url.origin !== publicOrigin || url.username || url.password || url.hostname.includes('*')) {
      throw new Error('AGENTS_PUBLIC_ORIGIN 必须是精确 HTTPS 来源');
    }
  }
  const documentOrigin = process.env.AGENTS_FEISHU_DOCUMENT_ORIGIN?.trim() || '';
  const documentHost = documentOrigin ? new URL(documentOrigin) : null;
  if (documentHost && (documentHost.protocol !== 'https:' || documentOrigin !== documentHost.origin ||
    documentHost.hostname.includes('*') || documentHost.hostname === '127.0.0.1' ||
    documentHost.hostname === 'localhost' || documentHost.hostname.endsWith('.localhost') ||
    (publicOrigin && new URL(publicOrigin).host === documentHost.host))) {
    throw new Error('AGENTS_FEISHU_DOCUMENT_ORIGIN must be a separate HTTPS origin');
  }
  const browserEntry = options.preloadedAssets?.browserEntry ?? await readFile(join(projectRoot, '.local', 'source-workspace.js'));
  const sourceStyle = options.preloadedAssets?.sourceStyle ?? await readFile(join(projectRoot, '.local', 'source-workspace.css'));
  const [compressedBrowserEntry, compressedSourceStyle] = options.preloadedAssets
    ? [options.preloadedAssets.compressedBrowserEntry, options.preloadedAssets.compressedSourceStyle]
    : await Promise.all([compress(browserEntry, { level: 6 }), compress(sourceStyle, { level: 6 })]);
  const notificationWorker = options.preloadedAssets?.notificationWorker ?? await readFile(join(projectRoot, '.local', 'notification-worker.js'));
  const sandboxHtml = options.preloadedAssets?.sandboxHtml ?? (() => {
    return '';
  })();
  const resolvedSandboxHtml = sandboxHtml || ('<!doctype html><html><head><meta charset="utf-8"><title>Visualization</title></head><body><script>' +
    (await readFile(join(projectRoot, '.local', 'visualization-sandbox.js'), 'utf8')).replaceAll('</script', '<\\/script') + '</script></body></html>');
  const configurationSnapshot = await loadConfigurationSnapshot(join(dataDir, 'configuration-snapshot'));
  const snapshotBody = configurationSnapshot ? Buffer.from(JSON.stringify(configurationSnapshot)) : null;
  // The snapshot is fixed for this process. Revalidation avoids transferring
  // megabytes on each reload while a changed capture gets a different tag.
  const snapshotTag = snapshotBody ? 'W/"' + createHash('sha256').update(snapshotBody).digest('base64url') + '"' : null;
  const compressedSnapshot = snapshotBody ? await compress(snapshotBody, { level: 1 }) : null;
  let sourceHtml: string;
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  await chmod(dataDir, 0o700);
  const lineageStore = new ThreadLineageStore(dataDir);
  const explicitGeminiDir = options.geminiDir?.trim() || process.env.GEMINI_DIR?.trim() || undefined;
  const geminiDir = explicitGeminiDir || join(homedir(), '.gemini');
  const initCleanups: Array<() => unknown> = [];
  const registerInitCleanup = (cleanup: () => unknown) => { initCleanups.push(cleanup); };
  const rollbackInit = async () => {
    for (const cleanup of initCleanups.splice(0).reverse()) {
      await Promise.resolve().then(cleanup).catch(() => {});
    }
  };
  try {
  const network = createNetwork(dataDir);
  registerInitCleanup(() => network.close());
  const feishuConfiguration = options.feishu === false ? undefined : options.feishu ?? feishuFromEnvironment();
  const feishu = await createFeishu({ dataDir, configuration: feishuConfiguration,
    fetch: options.feishuFetch ?? network.route('feishu') });
  registerInitCleanup(() => feishu.close());
  const codeup = await createCodeup({ dataDir, fetch: options.codeupFetch ?? network.route('codeup') });
  const acpSocketPath = options.acpSocketPath !== undefined
    ? (options.acpSocketPath || undefined)
    : (process.env.AGENTS_ACP_EMBEDDED === '1' ? undefined : process.env.AGENTS_ACP_SOCKET);
  const acp = createAcpHarnessRegistry({
    runtime:acpSocketPath?new RemoteAcpRuntime({socketPath:acpSocketPath}):undefined,
    defaultCwd: workspace,
    dataDir,
    getProjectRoots: () => projectRoots('local'),
    lineageStore,
    geminiDir,
  });
  registerInitCleanup(() => acp.disconnect());
  // Browser processes belong to Yard, independently of a page or REPL kernel.
  // Opening Chromium remains lazy and requires an explicit independent binary.
  const iabOptions = process.env.YARD_BROWSER_EXECUTABLE ? {
    socketPath: join(dataDir, 'browser.sock'), dataDirectory: join(dataDir, 'browser'),
    executablePath: process.env.YARD_BROWSER_EXECUTABLE, headless: process.env.YARD_BROWSER_HEADLESS !== 'false',
  } : undefined;
  const windowsChromePath = process.platform === 'linux' && process.env.YARD_CHROME_WINDOWS === 'true' ? join(dataDir, 'chrome-windows.sock') : undefined;
  let iab: Awaited<ReturnType<typeof startIabHost>> | undefined;
  let windowsChrome: Awaited<ReturnType<typeof startWindowsChromeBridge>> | undefined;
  const browserPaths = [iabOptions?.socketPath, windowsChromePath, process.env.YARD_BROWSER_BACKEND_PATHS].filter(Boolean).join(process.platform === 'win32' ? ';' : ':');
  const sessionEnvironment = { ...process.env, CODEX_HOME: codexHome, ...(iabOptions ? { YARD_IAB_SOCKET: iabOptions.socketPath } : {}),
    ...(browserPaths ? { YARD_BROWSER_BACKEND_PATHS: browserPaths } : {}) };
  async function load(name: string, fallback: unknown) {
    try { return JSON.parse(await readFile(join(dataDir, name), 'utf8')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback; throw error; }
  }
  const current = await load('yard-state.json', undefined);
  const legacy = current === undefined ? await load('native-state.json', undefined) : undefined;
  if (legacy !== undefined) {
    await writeFile(join(dataDir, 'yard-state.json.tmp'), JSON.stringify(legacy, null, 2) + '\n', { mode: 0o600 });
    await rename(join(dataDir, 'yard-state.json.tmp'), join(dataDir, 'yard-state.json'));
  }
  const state = record(current ?? legacy ?? {});
  const globals = record(state.globals), settings = record(state.settings);
  globals.disableCodeModeOverride ??= false;
  // Full workspace view presents the official chat/content tab strip.
  settings['default-workspace-full-view'] ??= true;
  const catalog = options.hostCatalog ?? await loadHostCatalog(codexHome);
  const sshHosts = new Map(catalog.hosts.map(host => [host.hostId, host]));
  if (Object.hasOwn(globals, 'codex-managed-remote-connections')) {
    catalog.hosts = savedSshHosts(globals['codex-managed-remote-connections'], sshHosts);
    sshHosts.clear();
    for (const host of catalog.hosts) sshHosts.set(host.hostId, host);
  }
  const hostPaths = new Map<string, HostPaths>([['local', { homeDirectory: homedir(), codexHome }]]);
  const codeModeCatalog = new CodeModeCatalog({ dataDir, localCodexHome: codexHome,
    remoteCodexHome: hostId => hostPaths.get(hostId)?.codexHome });
  const fileConnections = new Map<string, CodexConnection>();
  const wordPdf = options.wordPdf === false ? undefined : createWordPdfService({
    cacheDir: join(dataDir, 'word-pdf-cache'), ...options.wordPdf,
  });
  const files = createFiles({ wordPdf, dataDir, workspace, hosts: sshHosts, remoteCommand: options.remoteFileCommand,
    async request(hostId, method, params, mutating = false) {
      validHost(hostId);
      let connection = hostId === 'local' ? control : fileConnections.get(hostId);
      if (!connection) {
        connection = new CodexConnection('', { createConnection: () => (options.sshStream ?? createSshProxyStream)(sshHosts.get(hostId)!, paths => hostPaths.set(hostId, paths)), connectTimeout: 20_000 });
        connection.on('message', message => observeBackend(hostId, message));
        fileConnections.set(hostId, connection);
      }
      await connection.connect();
      return connection.request(method, params, { mutating });
    },
  });
  registerInitCleanup(() => files.close());
  function validHost(hostId: string) { if (hostId !== 'local' && !sshHosts.has(hostId)) throw new Error('未登记的执行主机：' + hostId); }
  // The desktop catalog and old projects file are migration input once. A
  // later backend deletion must survive a restart of Yard.
  if (globals['yard-legacy-catalog-imported'] !== true) {
    globals['remote-projects'] ??= catalog.projects;
    globals['thread-project-assignments'] = { ...catalog.assignments, ...record(globals['thread-project-assignments']) };
    const projects = await load('projects.json', []) as { path: string; name: string }[];
    globals['local-projects'] ??= Object.fromEntries(projects.map(project => [project.path, {
      id: project.path, name: project.name, rootPaths: [project.path], createdAt: Date.now(), updatedAt: Date.now(),
    }]));
    globals['yard-legacy-catalog-imported'] = true;
  }
  const projectStore = await createProjectStore({ dataDir, initialGlobals: globals, publish: message => broadcast(message) });
  Object.assign(globals, projectStore.toGlobalsProjection());
  const bootstrapRoots = projectStore.rootsForHost('local');
  const bootstrap = {
    catalogEntries: catalog.projects.map(project => ({ path: project.remotePath, name: project.label })),
    globalStateEntries: ['local-projects', 'remote-projects', 'selected-project', 'selected-remote-host-id',
      'sidebar-project-thread-orders', 'thread-project-assignments', 'projectless-thread-ids',
      'thread-projectless-output-directories', 'thread-workspace-root-hints', 'pinned-thread-ids',
      'remote-connection-auto-connect-by-host-id', 'codex-managed-remote-connections']
      .map(key => ({ key, value: globals[key] })),
    workspaceRootOptions: { roots: bootstrapRoots, canonicalPathByRoot: Object.fromEntries(bootstrapRoots.map(path => [path, path])) },
    projectlessWorkspaceRoot: { workspaceRoot: join(dataDir, 'workspaces') },
  };
  const bootstrapPlaceholder = '__YARD_SIDEBAR_BOOTSTRAP__';
  const encodeBootstrap = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
  function currentSidebarBootstrap() {
    const pins = sidebar.cachedSectionSnapshot('local').pinnedThreadIds;
    return { ...bootstrap, globalStateEntries: bootstrap.globalStateEntries.map(entry => entry.key === 'pinned-thread-ids' ? { ...entry, value: pins } : entry) };
  }
  sourceHtml = withVisualFeedback([
    '<!doctype html><html lang="' + defaultAppLocale + '"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"><title>Agent Yard</title>',
    '<meta name="yard-source-workspace" content="true">',
    '<script type="application/json" data-yard-sidebar-bootstrap>' + bootstrapPlaceholder + '</script>',
    // Start the independent host connection while the browser fetches CSS.
    '<style>@layer theme, base, components, utilities;</style>',
    '<link rel="stylesheet" href="/source-workspace.css">',
    '<script type="module" src="/source-workspace.js"></script>',
    '</head><body><div id="root"></div></body></html>',
  ].join(''));
  const clients = new Map<WebSocket, Map<string, CodexConnection>>();
  const rateLimitsCache = new RateLimitsCache();
  const terminals = new Map<WebSocket, TerminalHost>();
  const browsers = new Map<WebSocket, ChromePanelRouter>();
  const chromeClients = new ClientChromeBroker({ configured: !!chromeConnection, label:
    chromeConnection && 'autoConnect' in chromeConnection && chromeConnection.windowsSsh
      ? chromeConnection.windowsSsh.host : hostname() });
  registerInitCleanup(() => chromeClients.close());
  const queuedSendLocks = createQueuedSendLocks();
  const prewarmedThreads = new PrewarmedThreads({
    publish(hostId, thread) {
      const message = { method: 'thread/started', params: { thread } };
      observeVisibleBackend(hostId, message);
      for (const [client, connections] of clients) if (connections.has(hostId)) {
        send(client, { type: 'mcp-notification', hostId, ...message });
      }
    },
    async expire(hostId, threadId) {
      const connection = await toolConnection(hostId);
      await guardPrewarmDelete(hostId, threadId, connection);
      await connection.request('thread/delete', { threadId }, { mutating: true });
      prewarmedThreads.forget(hostId, threadId);
    },
    onError: error => console.error('Prewarm cleanup:', error instanceof Error ? error.message : error),
  });
  registerInitCleanup(() => prewarmedThreads.close());
  const unsupported = new Set<string>();
  const httpRequests = new Set<AbortController>();
  const control = new CodexConnection(socketPath, { cwd: workspace });
  let persistQueue = Promise.resolve();
  function persist() {
    const snapshot = JSON.stringify({ globals: sidebar.persistenceGlobals(), settings }, null, 2) + '\n';
    persistQueue = persistQueue.catch(() => {}).then(async () => {
      await writeFile(join(dataDir, 'yard-state.json.tmp'), snapshot, { mode: 0o600 });
      await rename(join(dataDir, 'yard-state.json.tmp'), join(dataDir, 'yard-state.json'));
    });
    return persistQueue;
  }
  function send(client: WebSocket, message: unknown) {
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(message));
  }
  function broadcast(message: unknown) { for (const client of clients.keys()) send(client, message); }
  const enableTranscriptLineage = Boolean(options.acpAutoSync || explicitGeminiDir);
  const lineageReconciler = new TranscriptLineageReconciler({
    geminiDir: enableTranscriptLineage ? geminiDir : join(dataDir, 'disabled-gemini-brain'),
    lineageStore,
    onChanged: () => broadcast({ type: 'yard-sidebar-updated' }),
  });
  registerInitCleanup(() => lineageReconciler.close());
  if (enableTranscriptLineage) {
    await lineageReconciler.reconcile().catch(() => {});
  }
  function observeBackend(hostId: string, message: Pick<AppServerRpcMessage, 'method' | 'params' | 'id'>, forward?: () => void) {
    const params = record(message.params);
    if (message.method === 'account/rateLimits/updated') rateLimitsCache.apply(hostId, params.rateLimits);
    const deliver = () => { observeVisibleBackend(hostId, message); forward?.(); };
    if (message.method === 'thread/started') { prewarmedThreads.started(hostId, params.thread, deliver); return; }
    if (message.method === 'turn/started' && typeof params.threadId === 'string') prewarmedThreads.publish(hostId, params.threadId);
    if (message.method === 'thread/deleted' && typeof params.threadId === 'string') prewarmedThreads.forget(hostId, params.threadId);
    deliver();
  }
  function observeVisibleBackend(hostId: string, message: Pick<AppServerRpcMessage, 'method' | 'params' | 'id'>) {
    notifications.observe(hostId, message);
    automations.observe(hostId, message);
    superagent.observe(hostId, message);
    calendarTriggers.observe(hostId, message);
    yardMcp?.observe(hostId, message);
    void sidebar.observeBackend(hostId, message).catch(error => console.error('Sidebar refresh:', error.message));
    if (message.method === 'thread/readState/changed' || message.method === 'thread/status/changed') {
      for (const [client, connections] of clients) if (connections.has(hostId)) {
        send(client, { type: 'mcp-notification', hostId, method: message.method, params: message.params });
      }
    }
  }
  const modelProviders = new ModelProviders({ globals, persist });
  const writtenCatalogs = new Set<string>();
  const providerRouting = new ProviderRouting({
    providers: modelProviders,
    connections: hostId => [...(hostId === 'local' ? [control] : fileConnections.has(hostId) ? [fileConnections.get(hostId)!] : []), ...[...clients.values()].flatMap(connections => {
      const connection = connections.get(hostId); return connection ? [connection] : [];
    })],
    async sessionConfig(hostId, provider, connection, cwd) {
      const config = await sessionToolsConfig(hostId, cwd || workspace, {}, connection, provider);
      const catalog = await modelProviders.catalogPath(hostId, connection, provider);
      if (catalog !== undefined) return { ...config, model_catalog_json: catalog };
      const definition = await modelProviders.definition(hostId, connection, provider);
      if (shouldUseCodeModeCatalog(globals.disableCodeModeOverride === true, catalog, isDeepseekProvider(definition))) {
        const derived = await codeModeCatalog.generate(hostId, connection);
        if (derived) return { ...config, model_catalog_json: derived.path };
      }
      if (!isDeepseekProvider(definition)) return config;
      const path = hostId === 'local' ? join(dataDir, 'deepseek-models.json') : join(hostPaths.get(hostId)!.codexHome, 'yard-deepseek-models.json');
      if (!writtenCatalogs.has(hostId)) {
        if (hostId === 'local') await writeFile(path, deepseekCatalog, { mode: 0o600 });
        else await connection.request('fs/writeFile', { path, dataBase64: Buffer.from(deepseekCatalog).toString('base64') }, { mutating: true });
        writtenCatalogs.add(hostId);
      }
      return { ...config, model_catalog_json: path };
    },
  });
  const portForwarding = new PortForwarding({ hosts: sshHosts, rules: globals['port-forwarding-rules'], async save(rules) {
    const previous = globals['port-forwarding-rules'];
    globals['port-forwarding-rules'] = rules;
    try { await persist(); }
    catch (error) { globals['port-forwarding-rules'] = previous; throw error; }
  } });
  registerInitCleanup(() => portForwarding.close());
  const sidebar = createBackendSidebarState({ globals, persist, publish: broadcast, validHost, projectStore,
    isThreadVisible: (hostId, threadId) => !prewarmedThreads.isHidden(hostId, threadId),
    supportsHost(hostId) {
      const connection = hostId === 'local' ? control : [...clients.values()].map(connections => connections.get(hostId))
        .find(connection => connection?.connected) ?? fileConnections.get(hostId) ?? [...clients.values()].map(connections => connections.get(hostId))
        .find(connection => connection?.server);
      const [major, minor] = (connection ? serverVersion(connection) ?? '' : '').split('.').map(Number);
      return major! > 0 || major === 0 && minor! >= 156;
    },
    knownHostIds: () => ['local', ...sshHosts.keys()],
    hostIds: () => [...new Set(['local', ...[...fileConnections].filter(([, connection]) => connection.connected).map(([id]) => id),
      ...[...clients.values()].flatMap(connections => [...connections].filter(([, connection]) => connection.connected).map(([id]) => id))])],
    async request(hostId, method, params, mutating) {
      const page = [...clients.values()].map(connections => connections.get(hostId)).find(connection => connection?.connected);
      const result = await (page ?? await toolConnection(hostId)).request(method, params, { mutating });
      return method === 'thread/list' ? prewarmedThreads.filterList(hostId, result) : result;
    } });
  const threadProjects = createThreadProjects(globals, persist, broadcast, validHost, sidebar);
  const threadPins = createThreadPins(globals, persist, broadcast, sidebar);
  const petOverlay = createPetOverlay(globals, settings, persist, broadcast);
  const petAssets = createPetAssets(codexHome);
  function remoteProfiles() {
    const preferences = record(globals['remote-connection-auto-connect-by-host-id']);
    return catalog.hosts.map(host => ({ ...publicHost(host), autoConnect: preferences[host.hostId] === true,
      color: connectionColorOf(globals, host.hostId) }));
  }
  function projectRoots(hostId = 'local') {
    return projectStore.rootsForHost(hostId);
  }
  function sharedObject(key: string) {
    if (key === 'host_config') return { id: 'local', kind: 'local' };
    if (key === 'remote_ssh_connections') return remoteProfiles();
    if (key === 'remote_wsl_connections' || key === 'remote_control_connections') return [];
    return undefined;
  }
  const callHostTool = createHostToolHandler({
    connection: control,
    knownThread: async (id: string) => control.request('thread/read', { threadId: id, includeTurns: false }),
    listProjects: async () => ({ projects: (await listNativeProjects()).map(project => ({ path: project.path, name: project.label })), workspace }),
    listThreads: async params => control.request('thread/list', { ...params, archived: false }),
    readThread: async params => control.request('thread/read', { threadId: params.threadId, includeTurns: true }),
  });
  async function toolConnection(hostId: string) {
    validHost(hostId);
    let connection = hostId === 'local' ? control : fileConnections.get(hostId);
    if (!connection) {
      connection = new CodexConnection('', { createConnection: () => (options.sshStream ?? createSshProxyStream)(sshHosts.get(hostId)!, paths => hostPaths.set(hostId, paths)), connectTimeout: 20_000 });
      connection.on('message', message => observeBackend(hostId, message));
      fileConnections.set(hostId, connection);
    }
    await connection.connect();
    return connection;
  }
  async function guardPrewarmDelete(hostId: string, threadId: string, connection: CodexConnection) {
    const assertUnused = () => {
      if (!prewarmedThreads.isHidden(hostId, threadId)) throw new Error('仅清理本次宿主创建且未使用的空预热对话');
    };
    assertUnused();
    const { thread } = await connection.request('thread/read', { threadId, includeTurns: false });
    let hasTurns: boolean;
    if (record(thread).historyMode === 'paginated') {
      try {
        const history = record(await connection.request('thread/turns/list', { threadId, limit: 1, itemsView: 'notLoaded' }));
        if (!Array.isArray(history.data)) throw new Error('无法核对预热对话历史，保留当前数据');
        hasTurns = history.data.length > 0;
      } catch (error) {
        // The CLI keeps unused prewarms in memory and explicitly reports that
        // history is unavailable until the first user message materializes it.
        if (!(error instanceof RpcError && error.code === -32600 && error.message ===
            `thread ${threadId} is not materialized yet; thread/turns/list is unavailable before first user message`)) throw error;
        hasTurns = false;
      }
    } else hasTurns = (await connection.request('thread/read', { threadId, includeTurns: true })).thread.turns.length > 0;
    if (hasTurns || thread.status.type !== 'idle') {
      prewarmedThreads.publish(hostId, threadId);
      throw new Error('对话已有内容或正在运行，保留当前数据');
    }
    assertUnused();
    await automations.beforeThreadDelete(hostId, threadId);
    assertUnused();
  }
  async function listNativeProjects() {
      await sidebar.ensureHost('local').catch(() => {});
      const all = projectStore.listAll();
      const result: NativeProject[] = all.flatMap((project): NativeProject[] => {
        const path = project.rootPaths[0] ?? project.id;
        if (project.hostId === 'local') {
          return [{ projectId: project.id, projectKind: 'local', label: project.name || basename(path),
            path, hostId: 'local', hostDisplayName: null, isGitRepository: false }];
        }
        const host = sshHosts.get(project.hostId);
        if (!host) return [];
        return [{ projectId: project.id, projectKind: 'remote', label: project.name || basename(path),
          path, hostId: host.hostId, hostDisplayName: host.displayName, isGitRepository: false }];
      });
      await Promise.all(result.filter(p => p.projectKind === 'local').map(async project => {
        try { await promisify(execFile)('git', ['-C', project.path, 'rev-parse', '--is-inside-work-tree'], { timeout: 5000 }); project.isGitRepository = true; }
        catch { /* A saved folder may be unavailable or outside Git. */ }
      }));
      return result;
  }
  async function setNativeMembership(threadId: string, hostId: string, project: NativeProject | null, cwd: string, startedThread?: import('@agent-yard/protocol').AppServerThread) {
    if (startedThread) await sidebar.observeResponse(hostId, 'thread/start', { thread: startedThread });
    await threadProjects('setMembership', { threadId, hostId, projectless: project === null, assignment: project === null ? null :
      project.projectKind === 'remote' ? { projectKind: 'remote', projectId: project.projectId, hostId } : { projectKind: 'local', projectId: project.projectId } });
    if (!project) await threadProjects('updateProjectlessThread', { threadId, hostId, outputDirectory: cwd, workspaceRoot: join(dataDir, 'workspaces') });
  }
  function deferUnload(hostId: string, threadId: string, unload: () => Promise<unknown>): boolean {
    return yardMcp?.deferUnload(hostId, threadId, unload) ?? false;
  }
  const taskHost = { deferUnload, connectionFor: toolConnection, listProjects: listNativeProjects,
    supportsSidebarState: sidebar.supportsHost,
    projectIdForStart: async (project: NativeProject, hostId: string) => await threadProjects('getThreadStartProjectId', {
      projectKind: project.projectKind, projectId: project.projectId, ...(project.projectKind === 'remote' ? { hostId } : {}) }) as string | null,
    projectlessRoot: join(dataDir, 'workspaces'), configFor: sessionToolsConfig,
    setMembership: setNativeMembership };
  // Acquire scheduler ownership before opening the shared tools socket.
  const automations = createAutomations({ ...taskHost, dataDir, changed: () => broadcast({ type: 'automation-runs-updated' }),
    acp,
    request: providerRouting.request.bind(providerRouting),
    async resolveProjectId(hostId, projectId) {
      await sidebar.ensureHost(hostId);
      return sidebar.supportsHost(hostId) ? sidebar.resolveProjectId(hostId, projectId) : projectId;
    },
    runChanged(run) {
      if (run.threadId && run.turnId) notifications.watch(run.hostId, run.threadId, run.turnId);
      else if (run.status === 'failed') void notifications.publish({ id: 'automation-failed:' + run.id, kind: 'failed',
        title: 'Yard · 定时任务启动失败', body: run.automationName.slice(0, 160),
        url: run.threadId ? notificationRoute(run.hostId, run.threadId) : '/?initialRoute=%2Fautomations' }).catch(() => {});
    },
  });
  registerInitCleanup(() => automations.close());
  const routedRequest = providerRouting.request.bind(providerRouting);
  const request = (hostId: string, connection: CodexConnection, method: string,
    params: Record<string, unknown> | null | undefined, options: { mutating?: boolean } = {}) =>
    routedRequest(hostId, connection, method, params, options);
  const calendarTriggers = createFeishuCalendarTriggers({
    request, deferUnload,
    dataDir, feishu, acp, connectionFor: taskHost.connectionFor, listProjects: taskHost.listProjects,
    projectIdForStart: taskHost.projectIdForStart, configFor: taskHost.configFor,
    setMembership: taskHost.setMembership, projectlessRoot: taskHost.projectlessRoot,
    changed: () => broadcast({ type: 'feishu-calendar-triggers-updated' }),
  });
  registerInitCleanup(() => calendarTriggers.close());
  const usage = createUsage({
    codexHome,
    resolveProjectLabel(cwd) {
      const normalized = cwd.replace(/[\\/]+$/, '');
      let best: { name: string; length: number } | undefined;
      for (const item of projectStore.listAll()) {
        if (item.hostId !== 'local') continue;
        for (const root of item.rootPaths) {
          const candidate = root.replace(/[\\/]+$/, '');
          if (normalized === candidate || normalized.startsWith(candidate + '/')) {
            if (!best || candidate.length > best.length) best = { name: item.name, length: candidate.length };
          }
        }
      }
      return best?.name;
    },
  });
  const nativeTools = createNativeAppToolHost({ ...taskHost, hostIds: () => ['local', ...sshHosts.keys()], globals, pins: sidebar.pins });
  registerInitCleanup(() => nativeTools.close());
  const hostTools = await createAppTools({ adapterPath: options.adapterPath, socketPath: join(dataDir, 'app-tools.sock'),
    tools: nativeTools.tools, callTool: nativeTools.callTool,
  });
  registerInitCleanup(() => hostTools.close());
  const builtYardMcp = join(projectRoot, '.local', 'yard-mcp.mjs');
  const yardMcpEntryPath = existsSync(builtYardMcp) ? builtYardMcp : join(projectRoot, 'packages/host-server/src/tools/yard-mcp-stdio.ts');
  const superagent = createSuperAgentService({ ...taskHost, dataDir, workspace, lineageStore, broadcast,
    request,
    publish: payload => notifications.publish(payload) });
  registerInitCleanup(() => superagent.close());
  const yardMcp = options.yardMcp === false ? null : await createYardMcpHost({
    superagent, socketPath: join(dataDir, 'yard-mcp.sock'),
    stdioEntryPath: yardMcpEntryPath,
    defaultWorkspace: workspace,
    acp,
    listProjects: listNativeProjects,
    localProjectRoots: () => projectStore.localProjectRoots(),
    hostIds: () => ['local', ...sshHosts.keys()],
    connectionFor: toolConnection,
    projectIdForStart: taskHost.projectIdForStart,
    configFor: sessionToolsConfig,
    localHttpUrl: process.env.YARD_MCP_LOCAL_URL,
    setMembership: (threadId, hostId, project, cwd, startedThread) =>
      setNativeMembership(threadId, hostId, project ? { ...project, isGitRepository: false } : null, cwd, startedThread),
    setCodexPinned: async (threadId, hostId, pinned) => {
      await sidebar.pins.set({ threadId, hostId, pinned });
    },
    lineageStore,
    onLineageChanged: () => broadcast({ type: 'yard-sidebar-updated' }),
    isKnownAcpThread: id => lineageReconciler.hasBrainConversation(id),
    onUnattributedCreate: () => lineageReconciler.scheduleRecentProbe(),
  });
  if (yardMcp) registerInitCleanup(() => yardMcp.close());
  if (yardMcp) {
    acp.setMcpServersProvider(sessionId => yardMcp.acpMcpServers(sessionId));
  }
  const plugins = createPlugins({ globals, persist, codexHome,
    home: hostId => hostPaths.get(hostId)!.codexHome,
    async request(hostId, method, params) {
      return (await toolConnection(hostId)).request(method, params, { mutating: writeMethods.has(method), timeoutMs: 30_000 });
    },
    async file(hostId, path) {
      if (hostId === 'local') return readFile(path, 'utf8');
      const result = record(await files.rpc('fs/readFile', { path }, hostId, hostPaths.get(hostId)?.codexHome));
      return Buffer.from(String(result.dataBase64), 'base64').toString('utf8');
    },
    async directory(hostId, path) {
      if (hostId === 'local') return (await readdir(path, { withFileTypes: true })).map(entry => ({ fileName: entry.name, isDirectory: entry.isDirectory() }));
      const result = record(await files.rpc('fs/readDirectory', { path }, hostId, hostPaths.get(hostId)?.codexHome));
      return result.entries as { fileName: string; isDirectory: boolean }[];
    },
  });
  registerInitCleanup(() => plugins.close());
  const useCodexAppMcp = options.codexAppMcp === true || process.env.AGENTS_ENABLE_CODEX_APP_MCP === '1' || !yardMcp;
  async function sessionToolsConfig(hostId: string, cwd: string, overrides: Record<string, unknown> = {},
    suppliedConnection?: CodexConnection, providerOverride?: string) {
    if (hostId !== 'local' && globals.disableCodeModeOverride !== true) return overrides;
    const connection = suppliedConnection ?? await toolConnection(hostId);
    const { config } = await connection.request('config/read', { includeLayers: false, cwd });
    const rawConfig = record(config);
    const profile = typeof rawConfig.profile === 'string' ? record(record(rawConfig.profiles)[rawConfig.profile]) : {};
    const effectiveConfig: ObjectValue = { ...rawConfig, ...profile,
      model_providers: { ...record(rawConfig.model_providers), ...record(profile.model_providers) } };
    const derivedCatalog = sessionCodeModeCatalogRequest(globals.disableCodeModeOverride === true, rawConfig, overrides, providerOverride)
      ? await codeModeCatalog.generate(hostId, connection) : null;
    if (hostId !== 'local') return { ...overrides, ...(derivedCatalog ? { model_catalog_json: derivedCatalog.path } : {}) };
    const pluginsEnabled = record(effectiveConfig.features).plugins !== false;
    const installed = pluginsEnabled ? installedPluginIds(await plugins.installedForSession(hostId, cwd, effectiveConfig)) : [];
    const folded = nodeReplOverrides(effectiveConfig, overrides);
    const configuredCodexApp = record(effectiveConfig.mcp_servers).codex_app;
    const hasConfiguredCodexApp = isRecord(configuredCodexApp) &&
      (typeof configuredCodexApp.command === 'string' || typeof configuredCodexApp.url === 'string');
    const configuredYard = record(effectiveConfig.mcp_servers).yard;
    const yardCodexConfig = yardMcp ? yardMcp.codexConfigFor(configuredYard) : {};
    const mcpBridgeConfig = useCodexAppMcp
      ? { ...hostTools.config, ...yardCodexConfig }
      : { ...(hasConfiguredCodexApp ? { 'mcp_servers.codex_app': { enabled: false } } : {}), ...yardCodexConfig };
    const disableCodexAppPlugin = !useCodexAppMcp && pluginsEnabled && (
      installed.includes('codex-app-tools@openai-bundled') ||
      isRecord(record(effectiveConfig.plugins)['codex-app-tools@openai-bundled'])
    );
    return { ...mcpBridgeConfig, ...standalonePluginConfig(installed, folded.remaining, { disableCodexAppPlugin }),
      ...nodeReplConfig(folded.effective, sessionEnvironment, installed),
      ...(derivedCatalog ? { model_catalog_json: derivedCatalog.path } : {}) };
  }
  const notifications = await createBrowserNotifications({ dataDir, connectionFor: toolConnection,
    hostIds: () => ['local', ...remoteProfiles().filter(host => host.autoConnect).map(host => host.hostId)],
    fetch: options.notificationFetch ?? network.route('push'), intervalMs: options.notificationIntervalMs, subject: process.env.YARD_WEB_PUSH_SUBJECT });
  registerInitCleanup(() => notifications.close());
  acp.onChange(event => {
    if (event.kind === 'sidebar') {
      broadcast({ type: 'yard-acp-sidebar-updated', sessionId: event.sessionId, harnessId: event.harnessId });
      return;
    }
    const label = event.harnessLabel || 'Antigravity';
    const route = '/?initialRoute=' + encodeURIComponent('/acp/' + encodeURIComponent(event.sessionId));
    if (event.kind === 'turn_complete') {
      void notifications.publish({ id: 'acp-done:' + event.sessionId + ':' + (event.timestampMs??Date.now()), kind: 'completed',
        title: `${label} · ${event.title}`, body: '回合已完成', url: route });
    } else if (event.kind === 'turn_error') {
      void notifications.publish({ id: 'acp-err:' + event.sessionId + ':' + (event.timestampMs??Date.now()), kind: 'failed',
        title: `${label} · ${event.title}`, body: event.message.slice(0, 140), url: route });
    } else if (event.kind === 'permission_request') {
      void notifications.publish({ id: 'acp-perm:' + event.sessionId + ':' + event.requestId, kind: 'waiting',
        title: `${label} · 等待审批`, body: `${event.title}: ${event.toolTitle}`, url: route });
    }
  });
  const liveReplies = new LiveReplies();
  const controlSource = control.eventSource;
  control.on('disconnected', () => liveReplies.detach(controlSource));
  control.on('message', message => {
    liveReplies.observe(controlSource, 'local', message.method ?? '', message.params);
    observeBackend('local', message);
  });
  // A daemon request is broadcast to every page subscribed to its thread.
  // Retain each result through the turn so another page or a replay only replies.
  const legacyTitleCalls = new Map<string, Map<string, ReturnType<typeof callHostTool>>>();
  const reconnectControl = setInterval(() => {
    if (!control.connected) void control.connect().catch(() => {});
  }, 2000);
  reconnectControl.unref();
  registerInitCleanup(() => clearInterval(reconnectControl));

  const balanceCache = new ProviderBalanceCache(join(dataDir, 'provider-balance.json'),
    () => providerBalance(codexHome, network.route('usage')));
  const services = {
    readBalance: () => balanceCache.read(),
    usage,
    publicOrigin, embeddingOrigins, port, documentHost, feishuConfiguration,
    mime, sandboxHtml: resolvedSandboxHtml, notifications, documentOrigin, feishu,
    network, codeup, acp, lineageStore, files, httpRequests, options, snapshotBody,
    snapshotTag, acceptsGzip, compressedSnapshot, control, workspace,
    clients, serverVersion, automations, superagent, catalog, chromeClients, lineageReconciler,
    fileConnections, configurationSnapshot, unsupported, sourceStyle, compressedSourceStyle,
    sourceHtml, browserEntry, compressedBrowserEntry, sourceChunkPath, markdownAssetPath, pdfAssetPath,
    compress, notificationWorker, bootstrapPlaceholder, encodeBootstrap, currentSidebarBootstrap,
    defaultAppLocale, workspaceLocale, settings, encodingQuality, send,
    sidebar, validHost, sshHosts, socketPath, hostPaths, calendarTriggers,
    observeBackend, liveReplies, legacyTitleCalls, callHostTool, providerRouting, plugins,
    broadcast, developmentPreviews, modelProviders, codeModeCatalog, prewarmedThreads, globals, rateLimitsCache,
    remoteProfiles, persist, toolConnection, portForwarding, browsers,
    terminals, threadProjects, threadPins, petAssets, getBrowser: () => iab,
    queuedSendLocks, petOverlay, dataDir, projectRoots, sharedObject,
    guardPrewarmDelete, sessionToolsConfig, chromeConnection
  };
  let acpSyncTimer: ReturnType<typeof setInterval> | undefined;
  async function start(server: import('node:http').Server) {
    try {
      if (iabOptions) iab = await startIabHost(iabOptions);
      if (windowsChromePath) windowsChrome = await startWindowsChromeBridge(windowsChromePath);
      await control.connect();
      await sidebar.ensureHost('local');
      if (!options.supervised) {
        await new Promise<void>((resolveListen, rejectListen) => { server.once('error', rejectListen); server.listen(port, '127.0.0.1', resolveListen); });
      }
      automations.start();
      calendarTriggers.start();
      notifications.start();
      await superagent.start();
      if (options.acpAutoSync) {
        const intervalMs = Math.max(5_000, options.acpSyncIntervalMs ?? 15_000);
        void acp.syncAvailableInBackground(0);
        acpSyncTimer = setInterval(() => {
          void acp.syncAvailableInBackground(Math.floor(intervalMs * 0.75));
        }, intervalMs);
        acpSyncTimer.unref();
      }
    } catch (error) {
      if (acpSyncTimer) { clearInterval(acpSyncTimer); acpSyncTimer = undefined; }
      await iab?.close().catch(() => {});
      await windowsChrome?.close().catch(() => {});
      await developmentPreviews.close().catch(() => {});
      control.close();
      await rollbackInit();
      throw error;
    }
  }
  return { services, start, control, automations, superagent, notifications,
    async quiesce() {
      if (acpSyncTimer) { clearInterval(acpSyncTimer); acpSyncTimer = undefined; }
      await Promise.all([calendarTriggers.close(), superagent.close(), automations.close(), notifications.close()]);
      await iab?.close();
      await windowsChrome?.close();
      await yardMcp?.close();
      await hostTools.close();
      await nativeTools.close();
      await threadProjects('flush', undefined);
      await projectStore.flush();
      await persistQueue;
    },
    async close() {
      if (acpSyncTimer) { clearInterval(acpSyncTimer); acpSyncTimer = undefined; }
      prewarmedThreads.close();
      await plugins.close();
      clearInterval(reconnectControl);
      lineageReconciler.close();
      await Promise.all([portForwarding.close(), developmentPreviews.close(), feishu.close(), acp.disconnect(), calendarTriggers.close()]);
      await superagent.close();
      await automations.close();
      await notifications.close();
      await network.close();
      await iab?.close(); await windowsChrome?.close();
      chromeClients.close();
      files.close();
      await Promise.all([...browsers.values()].map(browser => browser.close()));
      await Promise.all([...terminals.values()].map(terminal => terminal.dispose()));
      for (const connection of fileConnections.values()) connection.close();
      for (const controller of httpRequests) controller.abort();
      for (const [client, connections] of clients) { client.terminate(); for (const connection of connections.values()) connection.close(); }
      control.close();
    },
    async flush() {
      await yardMcp?.close(); await hostTools.close(); await nativeTools.close(); await threadProjects('flush', undefined); await projectStore.flush(); await persistQueue;
    },
  };
  } catch (error) {
    await rollbackInit();
    throw error;
  }
}

export async function createYardServer(options: Options = {}) {
  const host = await createServices(options, () => server);
  const { services, control, automations, superagent, notifications } = host;
  const { server, allowed, setDraining, notifyReloadFailed } = createHttpServer(services);
  const { notifyConnection, connectionFor, connectedFor } = createConnections(services);
  const { fetchHost } = createEndpoints({ ...services, connectedFor, connectionFor, notifyConnection });
  const { handle } = createDispatch({ ...services, connectedFor, notifyConnection, fetchHost });
  const { webSockets, chromeSockets } = registerSessions({ ...services, server, allowed, connectedFor, handle });
  await host.start(server);
  let closePromise: Promise<void> | undefined;
  return {
    server, control, automations, superagent, notifications, bootId,
    url: 'http://127.0.0.1:' + ((server.address() as import('node:net').AddressInfo | null)?.port ?? services.port),
    acceptSocket(socket: Socket) {
      socket.resume();
      server.emit('connection', socket);
    },
    notifyReloadFailed,
    async quiesce() {
      setDraining(true);
      server.closeIdleConnections();
      await host.quiesce();
    },
    async drain(timeoutMs = 30_000) {
      setDraining(true);
      for (const client of webSockets.clients) {
        try { client.close(1012, 'Service Restart'); } catch {}
      }
      for (const client of chromeSockets.clients) {
        try { client.close(1012, 'Service Restart'); } catch {}
      }
      server.closeIdleConnections();
      await new Promise<void>(resolveWait => {
        const timer = setTimeout(resolveWait, Math.min(250, timeoutMs));
        timer.unref();
      });
      await this.close();
    },
    close() {
      closePromise ??= (async () => {
        await host.close();
        webSockets.close(); chromeSockets.close();
        if (server.listening) {
          await new Promise<void>(resolveClose => {
            server.close(() => resolveClose());
            server.closeIdleConnections();
            server.closeAllConnections();
          });
        }
        await host.flush();
      })();
      return closePromise;
    },
  };
}

async function preloadStaticAssets() {
  const browserEntry = await readFile(join(projectRoot, '.local', 'source-workspace.js'));
  const sourceStyle = await readFile(join(projectRoot, '.local', 'source-workspace.css'));
  const [compressedBrowserEntry, compressedSourceStyle] = await Promise.all([
    compress(browserEntry, { level: 6 }),
    compress(sourceStyle, { level: 6 }),
  ]);
  const notificationWorker = await readFile(join(projectRoot, '.local', 'notification-worker.js'));
  const sandboxScript = await readFile(join(projectRoot, '.local', 'visualization-sandbox.js'), 'utf8');
  const sandboxHtml = '<!doctype html><html><head><meta charset="utf-8"><title>Visualization</title></head><body><script>' +
    sandboxScript.replaceAll('</script', '<\\/script') + '</script></body></html>';
  return { browserEntry, sourceStyle, compressedBrowserEntry, compressedSourceStyle, notificationWorker, sandboxHtml };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const required = [
      '.local/version.json',
      '.local/source-workspace.js',
      '.local/source-workspace.css',
      '.local/automation-recurrence-worker.mjs',
    ];
    const base = projectRoot;
    for (const file of required) if (!existsSync(join(base, file))) throw new Error('Missing release asset: ' + file);
    const version = JSON.parse(await readFile(join(base, '.local/version.json'), 'utf8')).version;
    process.stdout.write(JSON.stringify({ ok: true, protocol: 'yard-graceful-v1', version }) + '\n');
    process.exit(0);
  }
  const supervised = process.env.YARD_WORKER === '1';
  const standby = supervised && process.env.YARD_STANDBY === '1';
  // Linux abstract sockets disappear on process exit, including after a crash.
  // When supervised, the Master Supervisor owns the data-directory instance lock.
  if (process.platform === 'linux' && !supervised) {
    const directory = process.env.AGENTS_DATA_DIR || join(projectRoot, '.local');
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const key = createHash('sha256').update(await realpath(directory)).digest('hex');
    const lock = createInstanceLock(socket => socket.destroy());
    await new Promise<void>((ready, fail) => {
      lock.once('error', err => fail(new Error('Cannot claim Yard data directory ' + directory, { cause: err })));
      lock.listen('\0yard-' + key, ready);
    });
    lock.unref();
  }
  const feishu = feishuFromEnvironment() ?? false;
  // Keep the application secret out of the Codex daemon and other child processes.
  delete process.env.AGENTS_FEISHU_APP_SECRET;
  let socketPath = process.env.AGENTS_CODEX_SOCKET;
  if (!socketPath) {
    console.error('Starting or reusing the Codex CLI daemon…');
    const { stdout } = await promisify(execFile)(process.env.AGENTS_CODEX_BIN || 'codex', ['app-server', 'daemon', 'start'],
      { timeout: 60_000, maxBuffer: 2 * 1024 * 1024 });
    const daemon = JSON.parse(stdout) as { socketPath?: string };
    if (!daemon.socketPath) throw new Error('Codex CLI did not return a daemon socket. Check the supported CLI versions in README.md.');
    socketPath = daemon.socketPath;
  }
  let currentVersion = 'unknown';
  try { currentVersion = JSON.parse(await readFile(join(projectRoot, '.local/version.json'), 'utf8')).version; } catch {}

  if (supervised) {
    const preloadedAssets = await preloadStaticAssets();
    let app: Awaited<ReturnType<typeof createYardServer>> | undefined;
    const activate = async () => {
      if (app) return;
      app = await createYardServer({
        socketPath,
        feishu,
        supervised: true,
        preloadedAssets,
        acpAutoSync: process.env.AGENTS_ACP_AUTO_SYNC !== 'false',
      });
      console.log(JSON.stringify({ url: app.url, rendererVersion: 'yard-source', mode: 'Codex CLI daemon', supervised: true, bootId }));
      process.send?.({ type: 'ready', bootId, version: currentVersion });
    };
    process.on('message', (msg: Record<string, unknown>, handle?: Socket) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'conn' && handle) {
        if (app) app.acceptSocket(handle);
        else handle.destroy();
      } else if (msg.type === 'activate') {
        void activate().catch(err => {
          console.error('[Worker] Activation failed:', err instanceof Error ? err.message : err);
          process.exit(1);
        });
      } else if (msg.type === 'quiesce') {
        void (app ? app.quiesce() : Promise.resolve()).finally(() => {
          process.send?.({ type: 'quiesced' });
        });
      } else if (msg.type === 'drain') {
        const timeoutMs = typeof msg.timeoutMs === 'number' ? msg.timeoutMs : 30_000;
        void (app ? app.drain(timeoutMs) : Promise.resolve()).finally(() => process.exit(0));
      } else if (msg.type === 'reload-failed' && typeof msg.error === 'string') {
        app?.notifyReloadFailed(msg.error);
      } else if (msg.type === 'shutdown' || msg.type === 'force-shutdown') {
        void (app ? app.close() : Promise.resolve()).finally(() => process.exit(0));
      }
    });
    if (standby) {
      process.send?.({ type: 'warmed', bootId, version: currentVersion });
    } else {
      await activate();
    }
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      process.once(signal, () => { void (app ? app.close() : Promise.resolve()).finally(() => process.exit(0)); });
    }
  } else {
    const app = await createYardServer({ socketPath, feishu, acpAutoSync: process.env.AGENTS_ACP_AUTO_SYNC !== 'false' });
    console.log(JSON.stringify({ url: app.url, rendererVersion: 'yard-source', mode: 'Codex CLI daemon' }));
    for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close().then(() => process.exit(0)); });
  }
}
