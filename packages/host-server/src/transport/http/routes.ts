import { fontLibrary } from '../../features/fonts.ts';
import { checkUpdates, findRelease, github, manifest, parseProxy, readProxy, saveProxy, source, windowsHost } from '../../infrastructure/updates.ts';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { projectRoot } from '../../infrastructure/app-resources.ts';
import { configurationRequest, httpFailure } from '../../transport/http/http-fetch.ts';
import type { HttpWireRequest } from '../../transport/http/http-fetch.ts';
import { initialRoute } from '@agent-yard/agent-core';
import { webManifest, brandAssets } from '../../visual-feedback.ts';
import { clientChromePackagePath } from '@agent-yard/protocol';
import { visualizationSandboxPolicy } from '../../features/previews/visualizations.ts';
import { mcpAppSandboxHtml, mcpAppSandboxPath, mcpAppSandboxPolicy } from '../../features/previews/mcp-app-sandbox.ts';
import { localHtmlPreview } from '../../features/previews/local-html-preview.ts';
import { feishuDocumentLocalHost, feishuDocumentPath, serveFeishuDocumentFrame } from '../../integrations/feishu/feishu-document-frame.ts';
import { handleAcpHttp } from '../../features/acp/acp-routes.ts';
import type { HostServices } from '../../server.ts';

type Dependencies = Pick<HostServices,
  'dataDir' | 'publicOrigin' | 'embeddingOrigins' | 'port' | 'documentHost' | 'feishuConfiguration' |
  'mime' | 'sandboxHtml' | 'notifications' | 'documentOrigin' | 'feishu' |
  'readBalance' | 'network' | 'codeup' | 'acp' | 'files' | 'httpRequests' | 'options' | 'snapshotBody' |
  'snapshotTag' | 'acceptsGzip' | 'compressedSnapshot' | 'control' | 'workspace' |
  'clients' | 'serverVersion' | 'automations' | 'superagent' | 'catalog' | 'chromeClients' |
  'fileConnections' | 'configurationSnapshot' | 'unsupported' | 'sourceStyle' | 'compressedSourceStyle' |
  'sourceHtml' | 'browserEntry' | 'compressedBrowserEntry' | 'sourceChunkPath' | 'markdownAssetPath' |
  'compress' | 'notificationWorker' | 'bootstrapPlaceholder' | 'encodeBootstrap' | 'currentSidebarBootstrap' |
  'defaultAppLocale' | 'workspaceLocale' | 'settings' | 'encodingQuality'>;

export function createHttpServer({
  dataDir, publicOrigin, embeddingOrigins, port, documentHost, feishuConfiguration,
  mime, sandboxHtml, notifications, documentOrigin, feishu,
  readBalance, network, codeup, acp, files, httpRequests, options, snapshotBody,
  snapshotTag, acceptsGzip, compressedSnapshot, control, workspace,
  clients, serverVersion, automations, superagent, catalog, chromeClients,
  fileConnections, configurationSnapshot, unsupported, sourceStyle, compressedSourceStyle,
  sourceHtml, browserEntry, compressedBrowserEntry, sourceChunkPath, markdownAssetPath,
  compress, notificationWorker, bootstrapPlaceholder, encodeBootstrap, currentSidebarBootstrap,
  defaultAppLocale, workspaceLocale, settings, encodingQuality
}: Dependencies) {
  let updateProgressFile: string | undefined;
  let updateState: { status: 'idle'|'running'|'succeeded'|'failed'; error?: string; received?: number; total?: number; version?: string } = { status: 'idle' };
  function startYardUpdate(command: 'update' | 'download' | 'apply', response: import('node:http').ServerResponse) {
    const progressFile = command === 'apply' ? undefined : join(dataDir, 'update-progress.json');
    updateProgressFile = progressFile;
    if (progressFile) void unlink(progressFile).catch(() => {});
    updateState = { status: 'running' };
    response.writeHead(202, { 'Content-Type': mime['.json'] });
    response.end(JSON.stringify({ status: 'running' }));
    const child = spawn(process.execPath, [join(projectRoot, 'scripts/yard.ts'), command], {
      cwd: projectRoot, detached: true, stdio: 'ignore',
      env: { ...process.env, YARD_CLIENT: '1', ...(updateProgressFile ? { YARD_UPDATE_PROGRESS_FILE: progressFile } : {}) }
    });
    child.once('error', error => { updateState = { status: 'failed', error: error.message }; });
    child.once('exit', async code => {
      if (code === 0) { updateState = { status: 'succeeded' }; return; }
      let detail = '';
      if (progressFile && existsSync(progressFile)) {
        try { detail = JSON.parse(await readFile(progressFile, 'utf8')).error || ''; } catch {}
      }
      updateState = { status: 'failed', error: detail || 'Update exited with code ' + code };
    });
    child.unref();
  }
  const fonts = fontLibrary(join(projectRoot, 'public', 'fonts'), join(dataDir, 'fonts'));
  function sandboxPolicy(request: import('node:http').IncomingMessage) {
    // Use the configured HTTPS parent explicitly for opaque-origin frames.
    // Loopback pages retain their existing same-origin framing policy.
    const policy = publicOrigin && request.headers.host === new URL(publicOrigin).host
      ? visualizationSandboxPolicy.replace("frame-ancestors 'self'", 'frame-ancestors ' + publicOrigin)
      : visualizationSandboxPolicy;
    return policy + (embeddingOrigins.length ? ' ' + embeddingOrigins.join(' ') : '');
  }
  function allowed(request: import('node:http').IncomingMessage, requireOrigin = false, pageRoute = false) {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    const localOrigins = [`http://127.0.0.1:${actualPort}`, `http://localhost:${actualPort}`];
    const allowedOrigins = [...localOrigins, ...(publicOrigin ? [publicOrigin] : [])];
    const hosts = allowedOrigins.map(origin => new URL(origin).host);
    const documentNavigation = pageRoute && !requireOrigin && request.method === 'GET' &&
      request.headers['sec-fetch-mode'] === 'navigate' && request.headers['sec-fetch-dest'] === 'document';
    let embeddedNavigation = false;
    if (pageRoute && !requireOrigin && request.method === 'GET' && request.headers['sec-fetch-mode'] === 'navigate'
      && request.headers['sec-fetch-dest'] === 'iframe' && request.headers.referer) {
      try { embeddedNavigation = embeddingOrigins.includes(new URL(request.headers.referer).origin); } catch {}
    }
    return hosts.includes(request.headers.host || '') &&
      (request.headers['sec-fetch-site'] !== 'cross-site' || documentNavigation || embeddedNavigation) &&
      (!request.headers.origin ? !requireOrigin : allowedOrigins.includes(request.headers.origin)
        || embeddedNavigation && embeddingOrigins.includes(request.headers.origin));
  }
  function localPort() {
    const address = server.address();
    return typeof address === 'object' && address ? address.port : port;
  }
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' blob: http: https:; frame-ancestors 'self'" + (embeddingOrigins.length ? ' ' + embeddingOrigins.join(' ') : ''));
    try {
      const actualPort = localPort();
      const localDocumentHost = feishuDocumentLocalHost(actualPort);
      const isLocalDocument = request.headers.host === localDocumentHost;
      if (isLocalDocument || (documentHost && request.headers.host === documentHost.host)) {
        const parents = isLocalDocument ? ['http://127.0.0.1:' + actualPort, 'http://localhost:' + actualPort] : [publicOrigin].filter(Boolean);
        if (!feishuConfiguration || !parents.length) { response.writeHead(404).end(); return; }
        serveFeishuDocumentFrame(request, response, parents, embeddingOrigins);
        return;
      }
      const url = new URL(request.url!, 'http://local');
      let path = decodeURIComponent(url.pathname);
      const pageRoute = path !== '/api' && !path.startsWith('/api/') && !extname(path);
      if (!allowed(request, false, pageRoute)) { response.writeHead(403); response.end(); return; }
      if (path.startsWith('/api/superagent/')) {
        response.setHeader('Content-Type', mime['.json']);
        const send = (data: unknown) => { response.end(JSON.stringify(data)); };
        const query = url.searchParams, profileId = query.get('profileId');
        const route = path.slice('/api/superagent/'.length);
        try {
          if (request.method === 'GET') {
            switch (route) {
              case 'profiles': return send({ profiles: superagent.listProfiles() });
              case 'triggers': return send({ triggers: superagent.listTriggers(profileId, Number(query.get('limit')) || 50) });
              case 'tickets': return send({ tickets: superagent.listTickets(profileId, query.get('status')) });
              case 'outbox': return send({ items: superagent.listOutbox(profileId, query.get('approvalStatus')) });
            }
          } else if (request.method === 'POST') {
            if (!allowed(request, true)) { response.writeHead(403).end(); return; }
            request.setEncoding('utf8');
            let body = '';
            for await (const chunk of request) {
              body += chunk;
              if (body.length > 4_194_304) throw Error('Request too large');
            }
            const data = JSON.parse(body || '{}');
            if (route === 'profiles') return send({ profile: superagent.upsertProfile(data.profile ?? data) });
            if (route === 'events') return send(superagent.ingestEvent(data.profileId ?? profileId, data.event ?? data));
            const match = /^(tickets|profiles|outbox)\/([^/]+)\/([^/]+)$/.exec(route);
            if (match) {
              const [, resource, id, action] = match;
              switch (resource + '/' + action) {
                case 'tickets/stop': return send({ ticket: await superagent.stopTicket(id) });
                case 'tickets/mode': return send({ ticket: superagent.setTicketMode(id, data.mandateMode ?? data.mode) });
                case 'profiles/rotate-router': return send(superagent.rotateRouter(id));
                case 'outbox/approve': case 'outbox/reject': return send({ item: superagent.decide(id, action === 'approve') });
              }
            }
          }
          response.writeHead(404).end();
        } catch (error) {
          response.statusCode = 400;
          send({ error: error instanceof Error ? error.message : String(error) });
        }
        return;
      }
      if (path === '/api/yard/provider-balance' && request.method === 'GET') {
        response.setHeader('Content-Type', mime['.json']);
        response.end(JSON.stringify(await readBalance()));
        return;
      }
      if (path === '/api/yard/update-proxy' || path === '/api/yard/network') {
        const services = path === '/api/yard/network';
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('Content-Type',mime['.json']);
        if (request.method === 'GET') {
          response.end(JSON.stringify(services ? network.read() : {setting:readProxy(),windowsHost}));
          return;
        }
        if (request.method !== 'POST' || !allowed(request,true) || !request.headers['content-type']?.startsWith('application/json')) {
          response.writeHead(403).end(); return;
        }
        try {
          let body = '';
          for await (const chunk of request) {
            body += chunk;
            if (Buffer.byteLength(body) > 4096) throw Error('Request too large.');
          }
          if (services) {
            try { network.save(JSON.parse(body)); }
            catch { response.writeHead(400).end(JSON.stringify({error:'Cannot save network settings.'})); return; }
            response.end(JSON.stringify(network.read()));
            return;
          }
          const {action,setting} = JSON.parse(body);
          const proxy = parseProxy(setting);
          if (action === 'test') {
            const feed = source();
            const info = await manifest(feed.startsWith('https://') ? feed : github,proxy,network.route('updates'));
            response.end(JSON.stringify({version:info.version}));
          } else if (action === 'save') {
            saveProxy(proxy);
            response.end(JSON.stringify({setting:proxy}));
          } else throw Error('Invalid action.');
        } catch (error) {
          response.writeHead(400).end(JSON.stringify({error:(error as Error).message}));
        }
        return;
      }
      if (path === '/api/yard/version' && request.method === 'GET') {
        const info = await readFile(join(projectRoot, '.local/version.json'));
        response.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' });
        const result = await checkUpdates(url.searchParams.has('refresh'),network.route('updates'));
        if (updateState.status === 'running' && updateProgressFile && existsSync(updateProgressFile)) {
          try { updateState = {...updateState, ...JSON.parse((await readFile(updateProgressFile)).toString())}; } catch {}
        }
        const downloaded = typeof result.latest === 'string' && Boolean(findRelease({version:result.latest, commit:result.commit}));
        response.end(JSON.stringify({...JSON.parse(info.toString()),...result, downloaded, updating: updateState.status === 'running', updateStatus: updateState.status, updateError: updateState.error, updateReceived: updateState.received, updateTotal: updateState.total, updateVersion: updateState.version}));
        return;
      }
      if (path === '/api/yard/update' || path === '/api/yard/update/download' || path === '/api/yard/update/restart') {
        const method = path=== '/api/yard/update' ? 'update' : path.endsWith('/download') ? 'download' : 'apply';
        if (request.method !== 'POST') { response.writeHead(405); response.end(); return; }
        if (!allowed(request, true) || updateState.status === 'running') {
          response.writeHead(updateState.status === 'running' ? 409 : 403).end(JSON.stringify({ error: updateState.status === 'running' ? 'An update is already running.' : 'Forbidden.' }));
          return;
        }
        if (method === 'apply') {
          const result = await checkUpdates(true, network.route('updates'));
          if (!result.latest || !findRelease({version:result.latest, commit:result.commit})) {
            response.writeHead(409, { 'Content-Type': mime['.json'] });
            response.end(JSON.stringify({ error: 'No downloaded release matches the latest version. Download it first.' }));
            return;
          }
        }
        startYardUpdate(method, response);
        return;
      }
      if (path === '/' && url.searchParams.get('app') === 'skybridge') {
        if (request.method !== 'GET') { response.writeHead(405); response.end(); return; }
        response.setHeader('Content-Security-Policy', sandboxPolicy(request));
        response.setHeader('Referrer-Policy', 'no-referrer');
        response.writeHead(200, { 'Content-Type': mime['.html'] }); response.end(sandboxHtml);
        return;
      }
      if (path === mcpAppSandboxPath) {
        if (request.method !== 'GET') { response.writeHead(405); response.end(); return; }
        response.setHeader('Content-Security-Policy', mcpAppSandboxPolicy);
        response.setHeader('Referrer-Policy', 'no-referrer');
        response.writeHead(200, { 'Content-Type': mime['.html'] }); response.end(mcpAppSandboxHtml);
        return;
      }
      if (path === '/api/notifications') {
        if (request.method !== 'POST' || !allowed(request, true) || !request.headers['content-type']?.startsWith('application/json')) {
          response.writeHead(403); response.end(); return;
        }
        try {
          let body = '';
          for await (const chunk of request) {
            body += chunk;
            if (Buffer.byteLength(body) > 16384) throw new Error('通知设置请求过大。');
          }
          const result = await notifications.request(JSON.parse(body));
          response.writeHead(200, { 'Content-Type': mime['.json'] }); response.end(JSON.stringify(result));
        } catch (error) {
          response.writeHead(400, { 'Content-Type': mime['.json'] }); response.end(JSON.stringify({ error: (error as Error).message }));
        }
        return;
      }
      if (path.startsWith('/api/feishu/')) {
        if (request.method !== 'GET' && !allowed(request, true)) {
          response.writeHead(403).end(); return;
        }
        const local = request.headers.host === '127.0.0.1:' + actualPort || request.headers.host === 'localhost:' + actualPort;
        const frameOrigin = local ? 'http://' + localDocumentHost : documentOrigin;
        await feishu.handle(request, response, url, path, frameOrigin ? frameOrigin + feishuDocumentPath : undefined); return;
      }
      if (path.startsWith('/api/codeup/')) {
        if (request.method !== 'GET' && !allowed(request, true)) { response.writeHead(403).end(); return; }
        await codeup(request, response, url, path); return;
      }
      if (path.startsWith('/api/acp/')) {
        if (request.method !== 'GET' && !allowed(request, true)) { response.writeHead(403).end(); return; }
        await handleAcpHttp(acp, request, response, url, path); return;
      }
      if (path === '/api/local-html-preview') {
        await localHtmlPreview(request, response, url.searchParams, sandboxPolicy(request)); return;
      }
      if (path === '/api/fonts' || path.startsWith('/api/fonts/')) {
        if (request.method !== 'GET' && !allowed(request, true)) { response.writeHead(403).end(); return; }
        await fonts(request, response, path); return;
      }
      if (path.startsWith('/api/files/')) {
        if (request.method !== 'GET' && request.method !== 'HEAD' && !allowed(request, true)) { response.writeHead(403); response.end(); return; }
        try {
          if (await files.http(request, response, new URL(request.url!, 'http://local'), sandboxPolicy(request))) return;
        } catch (error) {
          response.writeHead(400, { 'Content-Type': mime['.json'] });
          response.end(JSON.stringify({ error: (error as Error).message })); return;
        }
        response.writeHead(404); response.end(); return;
      }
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
      if (path === clientChromePackagePath) {
        const content = await readFile(join(projectRoot, '.local', 'chrome-client.tgz'));
        response.writeHead(200, { 'Content-Type': 'application/gzip', 'Content-Disposition': 'attachment; filename="chrome-client.tgz"' });
        response.end(request.method === 'HEAD' ? undefined : content);
        return;
      }
      if (path === '/site.webmanifest') {
        response.writeHead(200, { 'Content-Type': 'application/manifest+json' });
        response.end(request.method === 'HEAD' ? undefined : JSON.stringify(webManifest));
        return;
      }
      if (path === '/favicon.ico') {
        response.writeHead(302, { Location: brandAssets.icon192 });
        response.end();
        return;
      }
      if (path === '/api/configuration/bootstrap') {
        if (!snapshotBody) { response.writeHead(404); response.end(); return; }
        response.setHeader('Cache-Control', 'private, no-cache');
        response.setHeader('ETag', snapshotTag!);
        response.setHeader('Vary', 'Accept-Encoding');
        if (request.headers['if-none-match']?.split(',').some(tag =>
          tag.trim() === snapshotTag || tag.trim() === snapshotTag!.slice(2) || tag.trim() === '*')) {
          response.writeHead(304); response.end(); return;
        }
        const useGzip = acceptsGzip(request.headers['accept-encoding']);
        if (useGzip) response.setHeader('Content-Encoding', 'gzip');
        response.writeHead(200, { 'Content-Type': mime['.json'] });
        response.end(request.method === 'HEAD' ? undefined : useGzip ? compressedSnapshot : snapshotBody);
        return;
      }
      if (path === '/api/status') {
        response.writeHead(200, { 'Content-Type': mime['.json'] });
        response.end(JSON.stringify({ connected: control.connected, rendererVersion: 'yard-source', workspace, clients: clients.size,
          appServerVersion: serverVersion(control),
          executionMode: 'shared-daemon',
          scheduler: automations.status(),acpDaemon:await acp.getDaemonStatus(),
          notifications: notifications.status(),
          hosts: [{ hostId: 'local', transport: 'websocket' }, ...catalog.hosts.map(host => ({ hostId: host.hostId, transport: 'ssh-websocket' }))],
          pendingRequests: chromeClients.pendingRequests + httpRequests.size + control.pending.size + [...fileConnections.values(), ...[...clients.values()].flatMap(connections => [...connections.values()])].reduce((sum, connection) => sum + connection.pending.size, 0),
          configurationSnapshot: configurationSnapshot ? { capturedAt: configurationSnapshot.capturedAt, bytes: Buffer.byteLength(configurationSnapshot.data) } : null,
          unsupported: [...unsupported], error: control.lastError })); return;
      }
      if (path === '/source-workspace.css' && sourceStyle) {
        const useGzip = compressedSourceStyle && acceptsGzip(request.headers['accept-encoding']);
        response.setHeader('Vary', 'Accept-Encoding');
        if (useGzip) response.setHeader('Content-Encoding', 'gzip');
        response.writeHead(200, { 'Content-Type': mime['.css'] });
        response.end(request.method === 'HEAD' ? undefined : useGzip ? compressedSourceStyle : sourceStyle);
        return;
      }
      if (path === '/source-workspace.js' && sourceHtml && (request.method === 'GET' || request.method === 'HEAD')) {
        const entry = { content: browserEntry, compressed: compressedBrowserEntry };
        const useGzip = entry.compressed && acceptsGzip(request.headers['accept-encoding']);
        response.setHeader('Vary', 'Accept-Encoding');
        if (useGzip) response.setHeader('Content-Encoding', 'gzip');
        response.writeHead(200, { 'Content-Type': mime['.js'] });
        response.end(request.method === 'HEAD' ? undefined : useGzip ? entry.compressed : entry.content);
        return;
      }
      if ((sourceChunkPath.test(path) || markdownAssetPath.test(path)) &&
          (request.method === 'GET' || request.method === 'HEAD')) {
        if (path.startsWith('/source-chunks/office-reader-') && url.searchParams.get('preview') === '1') {
          const script = await readFile(join(projectRoot, '.local', path.slice(1)), 'utf8');
          const hash = createHash('sha256').update(script).digest('base64');
          response.setHeader('Content-Security-Policy', `sandbox allow-scripts; default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; frame-ancestors 'self'`);
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end(`<!doctype html><meta charset="utf-8"><style>body{margin:0;height:100vh;display:flex;flex-direction:column;background:#eee;font:14px system-ui}
      main{overflow:auto;flex:1;min-height:0}nav:not(:empty){padding:6px;overflow:auto;white-space:nowrap}
      button{background:white;border:1px solid #ddd;border-radius:6px;padding:6px;margin:2px}
      main>table{border-collapse:collapse;background:white}main>table td{padding:5px 10px;border:1px solid #ddd;white-space:pre}
      main>table tr:first-child{position:sticky;top:0;background:#f8f8f8;font-weight:600}
      main>.docx-wrapper{padding:48px 24px 24px;gap:14px;background:#fafafa;min-width:100%;width:max-content;box-sizing:border-box}
      main:has(>.docx-wrapper){border-left:1px solid #0001;background:#fafafa;font:430 16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      main>.docx-wrapper>section.docx{margin:0;border:1px solid transparent;background:white;box-shadow:0 4px 16px #0000000d;overflow:hidden}</style><nav aria-label="Table of contents"></nav><main></main>
      <script>${script}</script>`);
          return;
        }
        const chunk = join(projectRoot, '.local', path.slice(1));
        const content = await readFile(chunk); const cached = { content, compressed: await compress(content, { level: 6 }) };
        const useGzip = cached.compressed && acceptsGzip(request.headers['accept-encoding']);
        response.setHeader('Vary', 'Accept-Encoding');
        if (useGzip) response.setHeader('Content-Encoding', 'gzip');
        response.writeHead(200, { 'Content-Type': mime[extname(path)]!, 'Cache-Control': 'public, max-age=31536000, immutable' });
        response.end(request.method === 'HEAD' ? undefined : useGzip ? cached.compressed : cached.content);
        return;
      }
      if (path === '/notification-worker.js') {
        response.writeHead(200, { 'Content-Type': mime['.js'], 'Service-Worker-Allowed': '/' });
        response.end(request.method === 'HEAD' ? undefined : notificationWorker); return;
      }
      // Native route names are extensionless. Preserve the original asset tree.
      if (!extname(path) && !path.startsWith('/api/')) {
        const route = initialRoute(null, url.searchParams.get('initialRoute'), path);
        const html = sourceHtml
          .replace(bootstrapPlaceholder, encodeBootstrap(currentSidebarBootstrap()))
          .replace('<html lang="' + defaultAppLocale + '">', '<html lang="' + workspaceLocale(settings.localeOverride) + '">');
        if (!html) { response.writeHead(404); response.end(); return; }
        response.writeHead(200, { 'Content-Type': mime['.html'] });
        response.end(path === '/' ? html : html.replace('<head>', '<head><meta name="initial-route" content="' + path.replaceAll('"', '&quot;').replaceAll('<', '&lt;') + '">'));
        return;
      }
      const assetRoot = join(projectRoot, 'public');
      const file = resolve(assetRoot, '.' + path);
      if (!file.startsWith(assetRoot + sep)) { response.writeHead(404); response.end(); return; }
      const immutable = path.startsWith('/assets/') && /-[a-f0-9]{8,}\.[^.]+$/.test(path);
      const compressible = /\.(js|mjs|css|svg|json|wasm)$/.test(path);
      const cached: { content: Buffer; compressed: Buffer } | null = null;
      let content = await readFile(file);
      if (immutable) {
        response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      if (compressible) {
        response.setHeader('Vary', 'Accept-Encoding');
        const accept = request.headers['accept-encoding'];
        const gzipQuality = encodingQuality(accept, 'gzip');
        if (content.length > 1024 && gzipQuality > 0) {
          content = await compress(content, { level: 1 });
          response.setHeader('Content-Encoding', 'gzip');
        }
      }
      response.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch { response.writeHead(404); response.end(); }
  });
  return { server, allowed };
}
