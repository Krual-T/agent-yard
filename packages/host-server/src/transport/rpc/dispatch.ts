import { WebSocket } from 'ws';
import { CodexConnection, RpcError } from '../../codex/codex.ts';
import { permissionStart } from '../../codex/permissions.ts';
import { record, readMethods, writeMethods } from '@agent-yard/protocol';
import type { HostMessage, ObjectValue } from '@agent-yard/protocol';
import { sidechatBoundary, sidechatInstructions } from '@agent-yard/agent-core';
import { fileMethods } from '../../features/files/files.ts';
import { supportsAttachedThreads } from '@agent-yard/protocol';
import { modelSelection } from '@agent-yard/agent-core';
import type { createConnections } from '../websocket/connections.ts';
import type { createEndpoints } from '../rpc/endpoints.ts';
import type { HostServices } from '../../server.ts';
import type { ThreadLineageStore } from '../../features/sidebar/thread-lineage-store.ts';

type Dependencies = Pick<HostServices,
  'petOverlay' | 'send' | 'validHost' | 'automations' | 'sharedObject' |
  'files' | 'hostPaths' | 'unsupported' | 'serverVersion' | 'guardPrewarmDelete' |
  'workspace' | 'sessionToolsConfig' | 'prewarmedThreads' | 'plugins' | 'providerRouting' |
  'sidebar' | 'liveReplies' | 'notifications'> & {
  rateLimitsCache: import('../../codex/rate-limits-cache.ts').RateLimitsCache;
  connectedFor: ReturnType<typeof createConnections>['connectedFor'];
  notifyConnection: ReturnType<typeof createConnections>['notifyConnection'];
  fetchHost: ReturnType<typeof createEndpoints>['fetchHost'];
  lineageStore: ThreadLineageStore;
};

export function createDispatch({
  petOverlay, send, validHost, automations, sharedObject,
  connectedFor, notifyConnection, files, hostPaths, unsupported,
  serverVersion, guardPrewarmDelete, workspace, sessionToolsConfig, prewarmedThreads,
  plugins, providerRouting, sidebar, liveReplies, notifications, fetchHost, rateLimitsCache, lineageStore
}: Dependencies) {
  async function handle(message: HostMessage, client: WebSocket, connections: Map<string, CodexConnection>) {
    if (await petOverlay.handle(message, value => send(client, value))) return;
    const hostId = message.hostId ?? 'local';
    validHost(hostId);
    if (message.type === 'inbox-item-set-read-state' || message.type === 'inbox-automation-runs-mark-all-read') {
      await automations.fetch(message.type, message); return;
    }
    if (message.type === 'ready') {
      for (const key of ['host_config', 'remote_ssh_connections', 'remote_wsl_connections', 'remote_control_connections']) {
        send(client, { type: 'shared-object-updated', key, value: sharedObject(key) });
      }
      await connectedFor(client, connections, 'local');
      // Initialization RPCs can connect before React subscribes to host events.
      // Replay the state at ready so version-dependent onboarding can finish.
      for (const [id, connection] of connections) notifyConnection(client, id, connection, true);
      return;
    }
    if (message.type === 'shared-object-subscribe') {
      send(client, { type: 'shared-object-updated', key: message.key, value: sharedObject(String(message.key)) });
      return;
    }
    if (message.type === 'mcp-response' && message.response) {
      // Replies belong to an existing connection. Reconnecting here would send
      // an approval to a daemon connection that never received the request.
      const connection = connections.get(hostId);
      if (!connection?.connected) throw new Error('连接已断开，请核对请求状态');
      if (message.response.error) {
        if (!connection.socket || connection.socket.readyState !== WebSocket.OPEN) throw new Error('连接已断开，请核对请求状态');
        connection.socket.send(JSON.stringify(message.response));
      }
      else await connection.respond(message.response.id, message.response.result);
      return;
    }
    if ((message.type === 'mcp-request' || message.type === 'thread-prewarm-start' || message.type === 'thread-permanent-delete') && message.request) {
      const { method, id } = message.request;
      const isPrewarm = message.type === 'thread-prewarm-start';
      const isPermanentDelete = message.type === 'thread-permanent-delete';
      if (isPrewarm && method !== 'thread/start') throw new Error('预热通道只接受 thread/start');
      if (isPermanentDelete && method !== 'thread/delete') throw new Error('永久删除通道只接受 thread/delete');
      const params = { ...message.request.params };
      let requestParams = message.request.params == null ? message.request.params : params;
      if (fileMethods.has(method)) {
        if (method === 'fs/createDirectory' || method === 'fs/writeFile') await connectedFor(client, connections, hostId);
        const result = await files.rpc(method, params, hostId, hostPaths.get(hostId)?.codexHome);
        send(client, { type: 'mcp-response', hostId, message: { id, result } }); return;
      }
      const connection = await connectedFor(client, connections, hostId);
      if (method === 'account/rateLimits/read') {
        const result = await rateLimitsCache.read(hostId, connection);
        send(client, { type: 'mcp-response', hostId, message: { id, result } }); return;
      }
      if (!readMethods.has(method) && !writeMethods.has(method)) { unsupported.add(method); throw new Error('Web 宿主尚未接入：' + method); }
      if (method === 'thread/fork' && params.attachToSource === true && !supportsAttachedThreads(serverVersion(connection))) {
        throw new Error('保存侧边对话需要该主机运行 Codex CLI 0.169.1 或更新版本；请先更新后端进程。');
      }
      if (method === 'thread/delete') {
        if (isPermanentDelete) {
          if (typeof params.threadId !== 'string' || params.confirmedThreadId !== params.threadId) throw new Error('请确认要永久删除的对话');
          const { thread } = await connection.request('thread/read', { threadId: params.threadId, includeTurns: false });
          if (thread.id !== params.threadId || !['idle', 'notLoaded', 'systemError'].includes(thread.status.type)) {
            throw new Error('请先停止运行中的对话，再永久删除');
          }
          delete params.confirmedThreadId;
          requestParams = params;
        } else await guardPrewarmDelete(hostId, String(params.threadId), connection);
      }
      if ((method === 'thread/start' || method === 'thread/settings/update') &&
          typeof params.yardPermissionChoice === 'string') {
        const starting = method === 'thread/start';
        const current = starting ? null : await connection.request('thread/resume', { threadId: params.threadId, excludeTurns: true });
        const cwd = current?.thread.cwd ?? params.cwd;
        if (typeof cwd !== 'string') throw new Error('No workspace is selected.');
        const model = current?.model ?? (typeof params.model === 'string' ? params.model : undefined);
        const choices = await connection.permissionCatalog(cwd, {
          model: modelSelection(model)?.model ?? model ?? undefined,
          projectless: starting && !params.projectId,
          current: { approvalsReviewer: current?.approvalsReviewer },
        });
        const selected = choices.find(choice => choice.id === params.yardPermissionChoice && choice.allowed);
        if (!selected) throw new Error('This permission is no longer available. Reopen the menu to refresh it.');
        Object.assign(params, starting ? permissionStart(selected) : selected.native);
        delete params.yardPermissionChoice;
      }
      if (hostId === 'local' && (method === 'thread/start' || method === 'thread/fork')) {
        const cwd = typeof params.cwd === 'string' ? params.cwd : method === 'thread/fork'
          ? (await connection.request('thread/read', { threadId: params.threadId, includeTurns: false })).thread.cwd : workspace;
        params.config = await sessionToolsConfig(hostId, cwd, record(params.config));
        requestParams = params;
      }
      if (hostId === 'local' && method === 'thread/resume') {
        const loaded = await connection.request('thread/loaded/list', {});
        if (!loaded.data.some(id => id === params.threadId)) {
          const cwd = typeof params.cwd === 'string' ? params.cwd : (await connection.request('thread/read', { threadId: params.threadId, includeTurns: false })).thread.cwd;
          params.config = await sessionToolsConfig(hostId, cwd, record(params.config));
          requestParams = params;
        }
      }
      // Parameterless RPCs such as config/mcpServer/reload accept null or an
      // omitted params field. Preserve that wire contract instead of sending {}.
      // Installing packages and interactive MCP calls can outlast the normal
      // metadata deadline. Keep the selected connection and never replay writes.
      const pluginRequest = method.startsWith('plugin/') || method.startsWith('marketplace/') || method.startsWith('mcpServer/');
      if (method === 'turn/start' && typeof params.threadId === 'string') prewarmedThreads.publish(hostId, params.threadId);
      if (method === 'thread/resume' && typeof params.threadId === 'string') {
        liveReplies.resume(connection.eventSource, hostId, params.threadId);
      }
      const execute = () => method.startsWith('plugin/') || method === 'skills/list'
        ? plugins.request(hostId, method, params, () => providerRouting.request(hostId, connection, method, requestParams,
          { mutating: writeMethods.has(method), ...(pluginRequest ? { timeoutMs: 300_000 } : {}) }))
        : method.startsWith('project/') || method.startsWith('threadSection/') || method === 'thread/section/move'
        ? sidebar.request(hostId, method, params)
        : providerRouting.request(hostId, connection, method, requestParams, { mutating: writeMethods.has(method),
          ...(pluginRequest ? { timeoutMs: 300_000 } : {}) });
      let result = isPrewarm ? await prewarmedThreads.start(hostId, execute) : await execute();
      if (method === 'thread/fork' && params.attachToSource === true) {
        const thread = record(record(result).thread);
        try {
          if (typeof thread.id !== 'string' || thread.attachedToThreadId !== params.threadId || thread.ephemeral) {
            throw new Error('The host did not return the attached side chat.');
          }
          // Fork/resume replays the parent's developer messages on CLI 0.169–0.172.
          // Append the native boundary to model-visible history before any send.
          await connection.request('thread/inject_items', { threadId: thread.id, items: [
            { type: 'message', role: 'developer', content: [{ type: 'input_text', text: sidechatInstructions }] },
            { type: 'message', role: 'user', content: [{ type: 'input_text', text: sidechatBoundary }] },
          ] }, { mutating: true });
        } catch {
          // The fork already happened. The existing unknown-creation flow keeps
          // the draft and asks the user to check Side chats before another fork.
          throw new RpcError('The side chat was created, but its context could not be prepared. Check Side chats before creating another.', { uncertain: true });
        }
      }
      if (method === 'thread/items/list') liveReplies.append(hostId, params, result);
      if (method === 'thread/list') result = prewarmedThreads.filterList(hostId, result);
      const responseThreadId = record(record(result).thread).id;
      if (typeof responseThreadId !== 'string' || !prewarmedThreads.isHidden(hostId, responseThreadId)) await sidebar.observeResponse(hostId, method, result);
      if (method === 'thread/metadata/update' && Object.hasOwn(params, 'projectId')) await sidebar.getAssignment(String(params.threadId), hostId);
      if (method === 'turn/start') {
        const turn = record(record(result).turn);
        if (typeof turn.id === 'string') notifications.watch(hostId, String(params.threadId), turn.id);
      }
      if (method === 'thread/resume' || method.startsWith('thread/queue/')) {
        void notifications.trackThread(hostId, String(params.threadId)).catch(() => {});
      }
      if (method === 'thread/archive' || method === 'thread/unarchive') automations.threadArchived(hostId, String(params.threadId), method === 'thread/archive');
      if (method === 'thread/delete') {
        const threadId = String(params.threadId);
        prewarmedThreads.forget(hostId, threadId);
        if (isPermanentDelete) {
          lineageStore.unlink({ engine: 'codex', hostId, id: threadId });
          await lineageStore.flush();
        }
      }
      // The renderer's browser.in-app capability reads experimentalFeature/list.
      // Manual Chrome transport includes pairing an access computer, even when
      // the optional service-machine Chrome is not configured.
      if (method === 'experimentalFeature/list') {
        const features = Array.isArray(record(result).data) ? record(result).data as ObjectValue[] : [];
        result = { ...record(result), data: features.map(feature => feature.name === 'in_app_browser' || feature.name === 'in_app_local_automation' ? { ...feature, enabled: true } : feature) };
      }
      if (method === 'getAuthStatus') result = { ...record(result), authToken: null };
      send(client, { type: 'mcp-response', hostId, message: { id, result } });
      return;
    }
    if (message.type === 'fetch') {
      const params = typeof message.body === 'string' ? record(JSON.parse(message.body)) : record(message.params);
      const endpoint = message.url?.split('/').at(-1) || '';
      const body = await fetchHost(endpoint, params, client, connections);
      send(client, { type: 'fetch-response', requestId: message.requestId, responseType: 'success', status: 200, headers: {}, body });
      return;
    }
    if (message.type === 'worker-request' && message.request) {
      // The official text preview checks Git for deleted content after an fs
      // error. Every unsupported worker lookup must settle in the same envelope.
      const method = String(message.workerId) + '/' + message.request.method;
      unsupported.add(method);
      send(client, { type: 'worker-response', workerId: message.workerId, response: {
        id: message.request.id, method: message.request.method,
        result: { type: 'error', error: { message: method === 'git/stable-metadata' ? 'Web 宿主尚未接入 Git 仓库比较' : 'Web 宿主尚未接入：' + method } },
      } });
      return;
    }
    // Window controls and telemetry have no browser-side action.
    if (message.type === 'open-url' && typeof message.url === 'string') send(client, { type: 'open-url', url: message.url });
  }
  return { handle };
}
