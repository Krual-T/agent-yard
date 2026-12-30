import { WebSocket, WebSocketServer } from 'ws';
import { CodexConnection } from '../../codex/codex.ts';
import type { HostMessage } from '@agent-yard/protocol';
import { TerminalHost } from '../../features/terminal/terminal.ts';
import { ChromePanelRouter } from '../../tools/browser/panel-router.ts';
import { clientChromePath } from '@agent-yard/protocol';
import type { createHttpServer } from '../http/routes.ts';
import type { createConnections } from '../websocket/connections.ts';
import type { createDispatch } from '../rpc/dispatch.ts';
import type { HostServices } from '../../server.ts';

type Dependencies = Pick<HostServices,
  'chromeClients' | 'clients' | 'send' | 'currentSidebarBootstrap' | 'chromeConnection' |
  'publicOrigin' | 'browsers' | 'workspace' | 'terminals' | 'options'> & {
  server: ReturnType<typeof createHttpServer>['server'];
  allowed: ReturnType<typeof createHttpServer>['allowed'];
  connectedFor: ReturnType<typeof createConnections>['connectedFor'];
  handle: ReturnType<typeof createDispatch>['handle'];
};

export function registerSessions({
  server, allowed, chromeClients, clients, send,
  currentSidebarBootstrap, chromeConnection, publicOrigin, browsers, workspace,
  connectedFor, terminals, handle, options
}: Dependencies) {
  const webSockets = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  const chromeSockets = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  const heartbeatMisses = new Map<WebSocket, number>();
  const heartbeat = setInterval(() => {
    for (const client of webSockets.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      const misses = heartbeatMisses.get(client) ?? 0;
      if (misses >= 3) { client.terminate(); continue; }
      heartbeatMisses.set(client, misses + 1);
      client.ping();
    }
  }, options.socketHeartbeatIntervalMs ?? 30_000);
  heartbeat.unref();
  webSockets.on('close', () => clearInterval(heartbeat));
  server.on('upgrade', (request, socket, head) => {
    if (request.url === clientChromePath && allowed(request, true)) {
      let label: string;
      try { label = decodeURIComponent(String(request.headers['x-workbench-device'] ?? '')); } catch { socket.destroy(); return; }
      if (!label || label.length > 120 || /[\r\n\0]/.test(label)) { socket.destroy(); return; }
      const clientKey = chromeClients.authorize(request);
      if (!clientKey) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
      chromeSockets.handleUpgrade(request, socket, head, client => chromeClients.attach(clientKey, client, label));
      return;
    }
    if (request.url !== '/native-host' || !allowed(request, true)) { socket.destroy(); return; }
    webSockets.handleUpgrade(request, socket, head, client => webSockets.emit('connection', client));
  });
  webSockets.on('connection', client => {
    const connections = new Map<string, CodexConnection>();
    clients.set(client, connections);
    heartbeatMisses.set(client, 0);
    client.on('pong', () => heartbeatMisses.set(client, 0));
    // Seed the pinned renderer's existing query-cache bootstrap before its
    // modules mount, avoiding a separate request/update for each sidebar key.
    send(client, { type: 'yard-sidebar-bootstrap', value: currentSidebarBootstrap() });
    const address = server.address() as import('node:net').AddressInfo | null;
    const browser = new ChromePanelRouter(chromeConnection, chromeClients, message => send(client, message), publicOrigin || `http://127.0.0.1:${address?.port ?? 8765}`);
    browsers.set(client, browser);
    const terminal = new TerminalHost({ workspace, connectionFor: hostId => connectedFor(client, connections, hostId),
      send: event => send(client, { type: 'terminal-event', event }) });
    terminals.set(client, terminal);
    client.on('message', data => {
      let message: HostMessage;
      try { message = JSON.parse(String(data)); } catch { client.close(1007); return; }
      if (message.type === 'yard-ping') {
        send(client, { type: 'yard-pong', nonce: message.nonce });
        return;
      }
      void handle(message, client, connections).catch(error => {
        if (message.type === 'fetch') send(client, { type: 'fetch-response', requestId: message.requestId, responseType: 'error', status: 500, error: error.message });
        else if (message.request) send(client, { type: 'mcp-response', hostId: message.hostId ?? 'local', message: { id: message.request.id,
          error: { code: typeof error.code === 'number' ? error.code : -32000, message: error.message,
            data: error.data === undefined ? { uncertain: error.uncertain === true } : error.data } } });
      });
    });
    client.on('close', () => {
      clients.delete(client);
      heartbeatMisses.delete(client);
      void browser.close().finally(() => browsers.delete(client));
      // Hang up page-owned shells before closing their daemon connection, so
      // an interactive shell can notify its background jobs before exiting.
      void terminal.dispose().catch(() => {}).finally(() => {
        terminals.delete(client);
        for (const connection of connections.values()) connection.close();
      });
    });
    client.on('error', () => { client.terminate(); });
  });
  return { webSockets, chromeSockets };
}
