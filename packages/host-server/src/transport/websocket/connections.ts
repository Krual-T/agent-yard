import { WebSocket } from 'ws';
import { CodexConnection } from '../../codex/codex.ts';
import { record } from '@agent-yard/protocol';
import { createSshProxyStream } from '../../hosts/ssh.ts';
import type { HostServices } from '../../server.ts';

type Dependencies = Pick<HostServices,
  'send' | 'serverVersion' | 'sidebar' | 'validHost' | 'sshHosts' |
  'socketPath' | 'options' | 'hostPaths' | 'workspace' | 'observeBackend' | 'liveReplies' |
  'legacyTitleCalls' | 'callHostTool' | 'providerRouting'> & {
  rateLimitsCache: import('../../codex/rate-limits-cache.ts').RateLimitsCache;
};

export function createConnections({
  send, serverVersion, sidebar, validHost, sshHosts,
  socketPath, options, hostPaths, workspace, observeBackend, liveReplies,
  legacyTitleCalls, callHostTool, providerRouting, rateLimitsCache
}: Dependencies) {
  function notifyConnection(client: WebSocket, hostId: string, connection: CodexConnection, isSnapshot = false) {
    send(client, { type: 'codex-app-server-connection-changed', hostId, transport: 'websocket', isSnapshot,
      state: connection.connected ? 'connected' : 'disconnected', error: connection.lastError });
    if (connection.connected) {
      const version = serverVersion(connection);
      send(client, { type: 'codex-app-server-initialized', hostId, transport: 'websocket', isSnapshot, appServerVersion: version,
        installedCodexVersion: version, yardSidebarStateAvailable: sidebar.supportsHost(hostId) });
    }
  }

  function connectionFor(client: WebSocket, connections: Map<string, CodexConnection>, hostId: string) {
    validHost(hostId);
    let connection = connections.get(hostId);
    if (connection) return connection;
    const ssh = sshHosts.get(hostId);
    connection = new CodexConnection(ssh ? '' : socketPath, ssh ? {
      createConnection: () => (options.sshStream ?? createSshProxyStream)(ssh, paths => hostPaths.set(hostId, paths)), connectTimeout: 20_000,
    } : { cwd: workspace });
    connections.set(hostId, connection);
    const current = connection;
    const source = current.eventSource;
    current.on('disconnected', () => { liveReplies.detach(source); rateLimitsCache.invalidate(hostId); });
    current.on('message', message => liveReplies.observe(source, hostId, message.method, message.params));
    current.on('message', (message: { id?: string | number; method: string; params: unknown }) => observeBackend(hostId, message, () => {
      if (message.method === 'thread/readState/changed' || message.method === 'thread/status/changed') return;
      const params = record(message.params);
      if (hostId === 'local' && message.method === 'turn/completed') {
        legacyTitleCalls.delete(JSON.stringify([params.threadId, record(params.turn).id]));
      }
      // Resumed desktop threads retain their dynamic title tool. The pinned
      // renderer rejects that transport before it reaches a host. Reuse the
      // same current-thread handler as MCP without replacing a loaded session.
      if (hostId === 'local' && message.id != null && message.method === 'item/tool/call' &&
          params.namespace === 'codex_app' && params.tool === 'set_thread_title' &&
          typeof params.threadId === 'string' && typeof params.turnId === 'string' && typeof params.callId === 'string') {
        const turnKey = JSON.stringify([params.threadId, params.turnId]);
        let calls = legacyTitleCalls.get(turnKey);
        if (!calls) { calls = new Map(); legacyTitleCalls.set(turnKey, calls); }
        let result = calls.get(params.callId);
        if (!result) {
          result = callHostTool({ callerSource: 'codex', hostId: 'local', namespace: 'codex_app', tool: 'set_thread_title',
            threadId: params.threadId, turnId: params.turnId, callId: params.callId, arguments: params.arguments });
          calls.set(params.callId, result);
        }
        const socket = current.socket;
        void result.then(reply => {
          if (current.socket === socket && current.connected) return current.respond(message.id!, reply);
        })
          // A lost reply is uncertain; never retry a title write on reconnect.
          .catch(() => {});
        return;
      }
      send(client, message.id != null ? { type: 'mcp-request', hostId, request: message }
        : { type: 'mcp-notification', hostId, method: message.method,
          params: message.method === 'thread/settings/updated' ? providerRouting.present(hostId, message.params, String(params.threadId)) : message.params });
    }));
    current.on('status', () => {
      // The daemon survives a client disconnect. Keep other hosts connected;
      // the renderer restores subscriptions when this host reconnects.
      notifyConnection(client, hostId, current);
    });
    return current;
  }

  async function connectedFor(client: WebSocket, connections: Map<string, CodexConnection>, hostId: string) {
    const connection = connectionFor(client, connections, hostId);
    try { await connection.connect(); }
    catch (error) {
      send(client, { type: 'codex-app-server-connection-changed', hostId, transport: 'websocket', state: 'disconnected', error: (error as Error).message });
      throw error;
    }
    await sidebar.ensureHost(hostId);
    return connection;
  }
  return { notifyConnection, connectionFor, connectedFor };
}
