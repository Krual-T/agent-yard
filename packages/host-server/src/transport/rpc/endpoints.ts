import { mkdir, mkdtemp } from 'node:fs/promises';
import { basename, isAbsolute, join, resolve } from 'node:path';
import { WebSocket } from 'ws';
import { CodexConnection } from '../../codex/codex.ts';
import { publicPermissions } from '../../codex/permissions.ts';
import type { IabPanelRequest } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import type { ObjectValue } from '@agent-yard/protocol';
import { PINNED_SECTION_ID } from '../../features/sidebar/backend-sidebar-state.ts';
import type { ThreadProjectOperation } from '../../features/sidebar/thread-projects.ts';
import { discoverSshAliases, savedSshHosts } from '../../hosts/hosts.ts';
import { fileEndpoints } from '../../features/files/files.ts';
import type { TerminalOperation } from '@agent-yard/protocol';
import type { ConnectionRequest } from '@agent-yard/protocol';
import type { ChromeRequest } from '@agent-yard/protocol';
import { automationEndpoints } from '../../features/automations/automations.ts';
import { calendarTriggerEndpoints } from '../../features/automations/feishu-calendar-triggers.ts';
import { usageEndpoints } from '../../features/usage/usage.ts';
import { compareStartupThreads, sidebarProjectRoots, sidebarThreadProject, startupProjectSelection, startupSidebar, startupSidebarProjects } from '@agent-yard/agent-core';
import type { SidebarProjectDetails } from '@agent-yard/agent-core';
import { readProjectAppearance } from '@agent-yard/agent-core';
import type { ThreadListResponse } from '@agent-yard/protocol';
import { modelSelection } from '@agent-yard/agent-core';
import type { createConnections } from '../websocket/connections.ts';
import type { HostServices } from '../../server.ts';
import type { ThreadLineageStore } from '../../features/sidebar/thread-lineage-store.ts';
import type { TranscriptLineageReconciler } from '../../features/sidebar/transcript-lineage-reconciler.ts';

type Dependencies = Pick<HostServices,
  'validHost' | 'sidebar' | 'files' | 'automations' | 'calendarTriggers' | 'usage' | 'plugins' | 'acp' |
  'broadcast' | 'hostPaths' | 'developmentPreviews' | 'workspace' | 'modelProviders' |
  'control' | 'prewarmedThreads' | 'workspaceLocale' | 'settings' | 'globals' |
  'remoteProfiles' | 'persist' | 'toolConnection' | 'portForwarding' | 'notifications' |
  'browsers' | 'chromeClients' | 'options' | 'sshHosts' | 'catalog' |
  'clients' | 'terminals' | 'send' | 'fileConnections' | 'threadProjects' |
  'threadPins' | 'petAssets' | 'getBrowser' | 'queuedSendLocks' | 'petOverlay' |
  'defaultAppLocale' | 'dataDir' | 'projectRoots' | 'unsupported' | 'codeModeCatalog'> & {
  connectedFor: ReturnType<typeof createConnections>['connectedFor'];
  connectionFor: ReturnType<typeof createConnections>['connectionFor'];
  notifyConnection: ReturnType<typeof createConnections>['notifyConnection'];
  lineageStore: ThreadLineageStore;
  lineageReconciler: TranscriptLineageReconciler;
};

export function createEndpoints({
  validHost, sidebar, files, automations, calendarTriggers, usage, plugins, acp,
  broadcast, connectedFor, hostPaths, developmentPreviews, workspace,
  modelProviders, control, prewarmedThreads, workspaceLocale, settings,
  globals, remoteProfiles, persist, toolConnection, connectionFor,
  portForwarding, notifications, browsers, chromeClients, options,
  sshHosts, catalog, clients, terminals, send,
  fileConnections, notifyConnection, threadProjects, threadPins, petAssets,
  getBrowser, queuedSendLocks, petOverlay, defaultAppLocale, dataDir, codeModeCatalog,
  projectRoots, unsupported, lineageStore, lineageReconciler
}: Dependencies) {
  async function fetchHost(endpoint: string, params: ObjectValue, client: WebSocket, connections: Map<string, CodexConnection>): Promise<unknown> {
    const hostId = typeof params.hostId === 'string' ? params.hostId : 'local';
    validHost(hostId);
    const sidebarHostIds = () => [...new Set(['local', ...[...connections].filter(([, connection]) => connection.connected).map(([id]) => id)])]
      .filter(id => sidebar.supportsHost(id));
    if (fileEndpoints.has(endpoint)) return files.fetch(endpoint, params);
    if (automationEndpoints.has(endpoint)) return automations.fetch(endpoint, params);
    if (calendarTriggerEndpoints.has(endpoint)) {
      if (hostId !== 'local') throw new Error('飞书日历触发器仅支持本机。');
      return calendarTriggers.fetch(endpoint, params);
    }
    if (usageEndpoints.has(endpoint)) {
      if (hostId !== 'local') throw new Error('Usage 分析仅支持本机会话。');
      return usage.fetch(endpoint, params);
    }
    switch (endpoint) {
      case 'plugin-network': {
        if (params.operation !== 'save') return plugins.settings();
        const value = await plugins.update(params);
        broadcast({ type: 'yard-plugin-network-changed' });
        return value;
      }
      case 'thread-goal-objective': {
        await connectedFor(client, connections, hostId);
        return files.goalObjective(params, hostId, hostPaths.get(hostId)!.codexHome);
      }
      case 'development-preview': {
        if (typeof params.url !== 'string') throw new Error('需要开发预览网址');
        return developmentPreviews.open(params.url, hostId);
      }
      case 'source-workspace-permissions': {

        const connection = await connectedFor(client, connections, hostId);
        const model = typeof params.model === 'string' ? modelSelection(params.model)?.model ?? params.model : undefined;
        return publicPermissions(await connection.permissionCatalog(typeof params.cwd === 'string' ? params.cwd : workspace, {
          model, projectless: params.projectless === true,
          current: params.automaticReview === true ? { approvalsReviewer: 'auto_review' } : undefined,
        }));
      }
      case 'model-providers': {
        const connection = await connectedFor(client, connections, hostId);
        if (params.operation === 'set-enabled') {
          if (typeof params.id !== 'string' || typeof params.enabled !== 'boolean') throw new Error('供应商启停参数无效');
          const result = await modelProviders.update(hostId, connection, params.id, params.enabled);
          broadcast({ type: 'yard-model-providers-changed', hostId });
          return result;
        }
        return modelProviders.snapshot(hostId, connection);
      }
      case 'code-mode-catalog-status': {
        const connection = hostId === 'local' ? control : await connectedFor(client, connections, hostId);
        return codeModeCatalog.status(hostId, connection);
      }
      case 'startup-sidebar': {
        const searchTerm = typeof params.searchTerm === 'string' ? params.searchTerm.trim().slice(0, 240) : '';
        const cursor = !searchTerm && typeof params.cursor === 'string' ? params.cursor : undefined;
        const connection = hostId === 'local' ? control : await connectedFor(client, connections, hostId);
        const result = prewarmedThreads.filterList(hostId, await connection.request('thread/list', { limit: 50, sortKey: 'recency_at',
          archived: false, modelProviders: [], sourceKinds: [], useStateDbOnly: true,
          ...(searchTerm ? { searchTerm } : {}), ...(cursor === undefined ? {} : { cursor }) }));
        if (!searchTerm) await sidebar.observeThreadList(hostId, result);
        // The local snapshot is ready before listening; do not refresh the whole catalog here.
        const nativePins = sidebar.supportsHost(hostId);
        const pins = hostId === 'local' && nativePins
          ? sidebar.cachedSectionSnapshot(hostId).pinnedThreadIds : (await sidebar.pins.list({ hostId })).threadIds;
        const locale = workspaceLocale(settings.localeOverride);
        const snapshot = startupSidebar(result.data as unknown as ObjectValue[], globals, result.readStates ?? {}, hostId, pins, locale);
        if (nativePins && !searchTerm && cursor === undefined && pins.length) {
          const recent = new Set(snapshot.threads.map(thread => thread.id));
          const missing = new Set(pins.filter(id => !recent.has(id)));
          // Pinned membership is independent of the history cursor. Only read
          // the native Pinned section if the recent page cannot render it.
          if (missing.size) {
            const pinnedThreads: NonNullable<typeof snapshot.pinnedThreads> = [];
            const seen = new Set<string>();
            let pinCursor: string | undefined;
            try {
              do {
                const page = prewarmedThreads.filterList(hostId, await connection.request('thread/list', {
                  sectionId: PINNED_SECTION_ID, limit: 50, archived: false, modelProviders: [], sourceKinds: [], useStateDbOnly: true,
                  sortKey: 'section_position', sortDirection: 'asc', ...(pinCursor ? { cursor: pinCursor } : {}),
                }));
                pinnedThreads.push(...startupSidebar(page.data as unknown as ObjectValue[], globals, page.readStates ?? {}, hostId, pins, locale)
                  .threads.filter(thread => missing.delete(thread.id)));
                pinCursor = page.nextCursor || undefined;
                if (!pinCursor || seen.has(pinCursor)) break;
                seen.add(pinCursor);
              } while (missing.size);
            } catch (error) { console.error('Pinned sidebar rows:', error instanceof Error ? error.message : error); }
            snapshot.pinnedThreads = pinnedThreads;
          }
        }
        if (hostId === 'local' && cursor === undefined) {
          if (!searchTerm && options.acpAutoSync) {
            void acp.syncAvailableInBackground(8_000);
          }
          void lineageReconciler.reconcile({ recentWindowMs: 300_000 }).catch(() => {});
          const localProjects = sidebar.supportsHost('local')
            ? sidebar.projects('local').map(project => ({ id: project.id, roots: project.roots.map(root => root.path) }))
            : sidebarProjectRoots(globals, 'local').map(project => ({ id: project.id, roots: project.paths }));
          const acpSidebar = acp.listSidebarThreads(localProjects, searchTerm);
          if (acpSidebar.threads.length) {
            const existingIds = new Set(snapshot.threads.map(thread => thread.id));
            const merged = [...snapshot.threads, ...acpSidebar.threads.filter(thread => !existingIds.has(thread.id))];
            snapshot.threads = merged.sort(compareStartupThreads);
          }
          if (acpSidebar.pinnedIds.length) {
            snapshot.pinnedIds = [...new Set([...snapshot.pinnedIds, ...acpSidebar.pinnedIds])];
          }
        }
        if (!searchTerm) {
          snapshot.nextCursor = result.nextCursor;
          if (hostId === 'local' && cursor === undefined) snapshot.selectedProject = startupProjectSelection(globals['selected-project']);
        }
        const attachLineage = (thread: typeof snapshot.threads[number]) => {
          const parent = lineageStore.parentOf({
            engine: thread.engine ?? 'codex',
            hostId: thread.engine === 'acp' ? 'local' : hostId,
            id: thread.id,
          });
          return parent ? { ...thread, parentThread: parent } : thread;
        };
        snapshot.threads = snapshot.threads.map(attachLineage);
        if (snapshot.pinnedThreads) snapshot.pinnedThreads = snapshot.pinnedThreads.map(attachLineage);
        return snapshot;
      }
      case 'source-workspace-hosts': {

        return remoteProfiles().map(({ hostId, displayName, autoConnect, color }) => ({
          hostId, displayName, autoConnect, color, projects: startupSidebarProjects(globals, hostId),
        }));
      }
      case 'source-sidebar-project': {

        if (params.operation === 'create') {
          const { path, key } = params;
          if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0') ||
              typeof key !== 'string' || !/^[a-f\d-]{36}$/.test(key)) throw new Error('Select a valid project folder.');
          if (hostId !== 'local') await connectedFor(client, connections, hostId);
          const root = resolve(path);
          const metadata = record(await files.fetch('workspace-files', { hostId, path: root, operation: 'getMetadata' }));
          if (metadata.kind !== 'directory') throw new Error('The selected folder is unavailable.');
          await sidebar.addProject(hostId, basename(root) || root, root, key);
          return { success: true };
        }
        if (typeof params.projectId !== 'string') throw new Error('Invalid workspace project.');
        const connection = hostId === 'local' ? control : await connectedFor(client, connections, hostId);
        await sidebar.ensureHost(hostId);
        const project = sidebarProjectRoots(globals, hostId).find(project => project.id === params.projectId);
        if (!project) throw new Error('The project is no longer available.');
        if (params.operation === 'pin' && typeof params.pinned === 'boolean') {
          await sidebar.setProjectPinned(hostId, project.id, params.pinned);
          return { success: true };
        }
        if (params.operation === 'appearance') {
          const appearance = readProjectAppearance(params.appearance);
          if (params.appearance !== null && !appearance) throw new Error('Invalid project marker.');
          await sidebar.setProjectAppearance(hostId, project.id, appearance);
          return { success: true };
        }
        if (params.operation === 'folders') return { roots: project.paths };
        if (params.operation === 'edit') {
          const name = typeof params.name === 'string' ? params.name.trim() : '';
          if (!name || name.length > 240) throw new Error('Enter a valid project name.');
          let roots: string[] | undefined;
          if (params.roots !== undefined) {
            if (!Array.isArray(params.roots) || !params.roots.length || params.roots.length > 16 ||
                !params.roots.every((root): root is string => typeof root === 'string' && !root.includes('\0') && isAbsolute(root))) {
              throw new Error('Select one or more project folders.');
            }
            roots = [...new Set(params.roots)];
            await Promise.all(roots.filter(path => !project.paths.includes(path)).map(async path => {
              const metadata = record(await files.fetch('workspace-files', { hostId, path, operation: 'getMetadata' }));
              if (metadata.kind !== 'directory') throw new Error('A source folder is unavailable: ' + path);
            }));
          }
          await sidebar.editProject(hostId, project.id, { name, roots });
          return { success: true };
        }
        if (params.operation === 'remove') {
          await sidebar.editProject(hostId, project.id, null);
          const selection = startupProjectSelection(globals['selected-project']);
          if (hostId === 'local' && selection?.type === 'local' && selection.projectId === project.id) {
            globals['selected-project'] = null;
            await persist();
            broadcast({ type: 'global-state-updated', keys: ['selected-project'] });
          }
          return { success: true };
        }
        if (params.operation !== 'read' && params.operation !== 'archive-targets') throw new Error('Invalid project operation.');
        const canonical = sidebar.resolveBackendProjectId(hostId, project.id);
        const projectFor = sidebarThreadProject(globals, hostId);
        const visible = new Map<string, boolean>();
        // A project can display both explicitly assigned conversations and
        // older unassigned conversations that were opened in its folder.
        const scopes = [...(canonical ? [{ projectId: canonical }] : []), ...(project.paths.length ? [{ cwd: project.paths }] : [])];
        const more = await Promise.all(scopes.map(async filter => {
          const cursors = new Set<string>();
          let cursor: string | null = null;
          do {
            const page: ThreadListResponse = prewarmedThreads.filterList(hostId, await connection.request('thread/list', {
              limit: 100, cursor, useStateDbOnly: true, archived: false, modelProviders: [], sourceKinds: [], ...filter,
            }));
            for (const thread of page.data) {
              const row = record(thread);
              if (!thread.id || thread.ephemeral || row.threadSource === 'ambient_suggestions' || projectFor(row) !== project.id) continue;
              visible.set(thread.id, thread.status?.type === 'active');
            }
            cursor = page.nextCursor;
            if (cursor == null || cursors.has(cursor)) break;
            cursors.add(cursor);
          } while (cursors.size < 5);
          return cursor != null;
        }));
        const partial = (!canonical && !project.paths.length) || more.some(Boolean);
        if (params.operation === 'archive-targets') {
          if (partial) throw new Error('The complete project chat list is unavailable. Archive individual chats instead.');
          return [...visible.keys()].sort();
        }
        return { roots: project.paths, count: visible.size, active: [...visible.values()].filter(Boolean).length, partial } satisfies SidebarProjectDetails;
      }
      case 'sidebar-refresh': {
        const ids = sidebarHostIds();
        const results = await Promise.allSettled(ids.map(id => sidebar.refreshHost(id)));
        const failedHostIds = ids.filter((_, index) => results[index]?.status === 'rejected');
        return { success: failedHostIds.length === 0, failedHostIds };
      }
      case 'sidebar-orders': {
        if (params.operation === 'project-order') { await sidebar.setGlobal('project-order', params.ids); return { success: true }; }
        const hostIds = sidebarHostIds();
        const pins = await Promise.all(hostIds.map(async id => ({ id, pins: await sidebar.pins.list({ hostId: id })
          .catch(() => ({ threadIds: sidebar.cachedSectionSnapshot(id).pinnedThreadIds })) })));
        return { projects: hostIds.flatMap(id => sidebar.projects(id).map(project => ({ id: project.id, hostId: id }))),
          pins: pins.flatMap(({ id, pins }) => pins.threadIds.map(threadId => ({ id: threadId, hostId: id }))),
          aliases: globals['app-server-project-id-by-legacy-project-id-by-host'] ?? {} };
      }
      case 'sidebar-sections': {
        await connectedFor(client, connections, hostId);
        if (params.operation === 'snapshot') return sidebar.sectionSnapshot(hostId);
        if (params.operation === 'merge' || params.operation === 'replace') {
          return sidebar.setSections(hostId, params.sections as Parameters<typeof sidebar.setSections>[1], { mode: params.operation,
            ...(Array.isArray(params.deleteSectionIds) ? { deleteSectionIds: params.deleteSectionIds as string[] } : {}) });
        }
        throw new Error('无效的分组操作');
      }
      case 'pinned-thread-sections': {
        const operation = String(params.operation);
        if (operation === 'list') {
          const hostIds = typeof params.hostId === 'string' ? sidebar.supportsHost(hostId) ? [hostId] : [] : sidebarHostIds();
          const groups = await Promise.all(hostIds.map(async id => ({ id, snapshot: await sidebar.sectionSnapshot(id)
            .catch(error => { if (id === 'local' || typeof params.hostId === 'string') throw error; return sidebar.cachedSectionSnapshot(id); }) })));
          return { hostIds, sections: groups.flatMap(({ id, snapshot }) => snapshot.sections.map(section => ({ ...section, hostId: id }))) };
        }
        await connectedFor(client, connections, hostId);
        if (operation === 'members') {
          const snapshot = await sidebar.sectionSnapshot(hostId);
          return snapshot.sections.find(section => section.id === params.sectionId)?.threadIds ?? [];
        }
        if (operation === 'create') {
          if (typeof params.logicalSectionId !== 'string' || typeof params.name !== 'string') throw new Error('无效的分组参数');
          const section = record(record(await sidebar.request(hostId, 'threadSection/create', { name: params.name, appearance: null })).section);
          const id = String(section.id);
          if (typeof params.threadIdToMove === 'string') {
            const connection = await toolConnection(hostId);
            const current = await connection.request('thread/read', { threadId: params.threadIdToMove, includeTurns: false });
            if (params.previousSectionId !== undefined && current.thread.section?.id !== (params.previousSectionId ?? undefined)) throw new Error('会话分组已变化，请刷新后重试');
            await sidebar.request(hostId, 'thread/section/move', { threadId: params.threadIdToMove, sectionId: id });
          }
          return section;
        }
        if (operation === 'update') return record(await sidebar.request(hostId, 'threadSection/update', {
          sectionId: params.sectionId, name: params.name })).section;
        if (operation === 'delete') { await sidebar.request(hostId, 'threadSection/delete', { sectionId: params.sectionId }); return { success: true }; }
        if (operation === 'move') {
          const connection = connectionFor(client, connections, hostId);
          const current = await connection.request('thread/read', { threadId: params.threadId, includeTurns: false });
          if (params.previousSectionId !== undefined && (current.thread.section?.id ?? null) !== params.previousSectionId) return { success: false };
          await sidebar.request(hostId, 'thread/section/move', { threadId: params.threadId, sectionId: params.sectionId ?? null,
            ...(params.beforeThreadId !== undefined ? { beforeThreadId: params.beforeThreadId } : {}) });
          return { success: true };
        }
        throw new Error('无效的分组操作');
      }
      case 'thread-read-state': {
        if (typeof params.threadId !== 'string' || !params.threadId) throw new Error('无效的会话ID');
        const connection = await connectedFor(client, connections, hostId);
        if (params.unread === undefined) return connection.request('thread/read', { threadId: params.threadId, includeTurns: false });
        if (typeof params.unread !== 'boolean' || typeof params.expectedRevision !== 'string') throw new Error('无效的未读状态参数');
        return connection.request('thread/readState/update', { threadId: params.threadId,
          operation: { type: params.unread ? 'unread' : 'read' }, expectedRevision: params.expectedRevision }, { mutating: true });
      }
      case 'upload-local-file-attachments': {
        await toolConnection(hostId);
        const paths = hostPaths.get(hostId);
        if (!paths) throw new Error('附件主机尚未连接');
        return files.uploadLocalFileAttachments(params, hostId, paths.codexHome);
      }
      case 'port-forwarding': return portForwarding.request(params);
      case 'notifications': return notifications.request(params);
      case 'chrome-browser': return browsers.get(client)!.request(params as unknown as ChromeRequest);
      case 'chrome-connections': return chromeClients.connections(params as unknown as ConnectionRequest);
      case 'refresh-remote-connections': return { remoteConnections: remoteProfiles() };
      case 'discover-remote-ssh-connections': return { sshAliases: await discoverSshAliases(options.sshConfigPath) };
      case 'save-codex-managed-remote-ssh-connections': {
        const hosts = savedSshHosts(params.remoteConnections, sshHosts);
        const key = 'codex-managed-remote-connections', previous = globals[key];
        globals[key] = hosts;
        try { await persist(); }
        catch (error) { if (globals[key] === hosts) { if (previous === undefined) delete globals[key]; else globals[key] = previous; } throw error; }
        const next = new Map(hosts.map(host => [host.hostId, host]));
        const changed = [...sshHosts].filter(([id, old]) => {
          const host = next.get(id);
          return !host || old.sshAlias !== host.sshAlias || old.sshHost !== host.sshHost || old.sshPort !== host.sshPort || old.identity !== host.identity;
        });
        catalog.hosts = hosts;
        sshHosts.clear();
        for (const host of hosts) sshHosts.set(host.hostId, host);
        await portForwarding.hostsChanged(changed.map(([id]) => id));
        const closing: Promise<unknown>[] = [];
        for (const [id] of changed) {
          for (const [page, connections] of clients) {
            const connection = connections.get(id);
            connections.delete(id);
            closing.push((terminals.get(page)?.closeHost(id) ?? Promise.resolve()).finally(() => connection?.close()));
            send(page, { type: 'codex-app-server-connection-changed', hostId: id, transport: 'websocket', state: 'disconnected' });
          }
          fileConnections.get(id)?.close(); fileConnections.delete(id); hostPaths.delete(id);
          await sidebar.forgetHost(id);
        }
        broadcast({ type: 'shared-object-updated', key: 'remote_ssh_connections', value: remoteProfiles() });
        await Promise.all(closing);
        return { remoteConnections: remoteProfiles() };
      }
      case 'set-remote-connection-auto-connect': {
        if (!sshHosts.has(hostId) || typeof params.autoConnect !== 'boolean') throw new Error('需要 SSH 主机和连接状态');
        globals['remote-connection-auto-connect-by-host-id'] = {
          ...record(globals['remote-connection-auto-connect-by-host-id']), [hostId]: params.autoConnect,
        };
        await persist();
        broadcast({ type: 'shared-object-updated', key: 'remote_ssh_connections', value: remoteProfiles() });
        if (params.autoConnect) await connectedFor(client, connections, hostId);
        else {
          const connection = connections.get(hostId);
          try { await terminals.get(client)?.closeHost(hostId); }
          finally {
            connections.delete(hostId);
            connection?.close();
            send(client, { type: 'codex-app-server-connection-changed', hostId, transport: 'websocket', state: 'disconnected' });
          }
        }
        return { remoteConnections: remoteProfiles(), state: params.autoConnect ? 'connected' : 'disconnected', error: null };
      }
      case 'set-remote-wsl-connections-enabled': return { remoteWslConnections: [] };
      case 'set-remote-control-connections-enabled': return { remoteControlConnections: [] };
      case 'app-server-connection-state': {
        const connection = connections.get(hostId);
        if (connection) notifyConnection(client, hostId, connection, true);
        return { state: connection?.connected ? 'connected' : connection?.connecting ? 'connecting' : 'disconnected', error: connection?.lastError ?? null };
      }
      case 'thread-projects': {
        if (params.operation === 'getThreadStartProjectId') {
          const assignment = record(params.value);
          if (assignment.projectKind === 'remote') {
            const id = typeof assignment.hostId === 'string' ? assignment.hostId :
              (Array.isArray(globals['remote-projects']) ? globals['remote-projects'] as ObjectValue[] : [])
                .find(project => project.id === assignment.projectId)?.hostId;
            if (typeof id === 'string') await connectedFor(client, connections, id);
          }
        }
        return threadProjects(params.operation as ThreadProjectOperation, params.value);
      }
      case 'list-pinned-threads': return threadPins.list();
      case 'set-thread-pinned': return threadPins.set(params);
      case 'set-pinned-threads-order': return threadPins.setOrder(params);
      case 'custom-avatars': return typeof params.avatarId === 'string' ? petAssets.loadAvatar(params.avatarId) : petAssets.load();
      case 'iab-browser': {
        if (hostId !== 'local') throw new Error('Browser belongs to this Yard execution host.');
        const iab = getBrowser();
        if (!iab) throw new Error('Set YARD_BROWSER_EXECUTABLE to an independent Chromium executable and restart Yard.');
        if (typeof params.sessionId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(params.sessionId)) throw new Error('A conversation ID is required.');
        return iab.panel(params as unknown as IabPanelRequest);
      }
      case 'terminal': return terminals.get(client)!.request(params.operation as TerminalOperation, params.args as unknown[]);
      case 'queued-follow-up-send-lock-acquire':
      case 'queued-follow-up-send-lock-release': {
        const { conversationId, messageId, lockId } = params;
        if (typeof conversationId !== 'string' || !conversationId || typeof messageId !== 'string' || !messageId || typeof lockId !== 'string' || !lockId) {
          throw new Error('发送协调需要 conversationId、messageId 和 lockId');
        }
        const request = { conversationId, messageId, lockId };
        if (endpoint === 'queued-follow-up-send-lock-acquire') return { acquired: queuedSendLocks.acquire(request) };
        queuedSendLocks.release({ ...request, sent: params.sent === true });
        return null;
      }
      case 'get-settings': return { values: settings, configuredValues: settings };
      case 'codex-command-keymap-state': return { bindings: [], keymapPath: null, supported: false,
        primaryNumberShortcutTarget: settings['primary-number-shortcut-target'] ?? 'tabs' };
      case 'get-setting': return { value: settings[String(params.key)] };
      case 'set-setting': {
        const key = String(params.key), previous = settings[key];
        settings[key] = params.value;
        try { await persist(); }
        catch (error) {
          // A reload after a failed save must not pick up the rejected preference.
          if (settings[key] === params.value) {
            if (previous === undefined) delete settings[key]; else settings[key] = previous;
          }
          throw error;
        }
        petOverlay.settingChanged(key);
        broadcast({ type: 'settings-updated', key }); return { success: true };
      }
      case 'get-global-state': await sidebar.ensureHost('local'); return { value: globals[String(params.key)] };
      case 'set-global-state': {
        const key = String(params.key);
        if (sidebar.ownsGlobal(key)) await sidebar.setGlobal(key, params.value);
        else { globals[key] = params.value; await persist(); broadcast({ type: 'global-state-updated', keys: [key] }); }
        return { success: true };
      }
      case 'os-info': return { platform: 'linux', osVersion: 'Web', osRelease: 'Web', isSystemBackdropSupported: false, isVsCodeRunningInsideWsl: false, isCodexRunningInsideWsl: false };
      case 'locale-info': return { ideLocale: defaultAppLocale, systemLocale: defaultAppLocale };
      case 'codex-home':
      case 'home-directory': {
        if (hostId !== 'local') await connectedFor(client, connections, hostId);
        const paths = hostPaths.get(hostId)!;
        return endpoint === 'codex-home' ? { codexHome: paths.codexHome } : { homeDirectory: paths.homeDirectory };
      }
      case 'projectless-workspace-root': {
        if (hostId !== 'local') throw new Error('请选择已登记的 SSH 项目目录');
        return { workspaceRoot: join(dataDir, 'workspaces') };
      }
      case 'projectless-thread-cwd': {
        if (hostId !== 'local') throw new Error('请选择已登记的 SSH 项目目录');
        const workspaceRoot = join(dataDir, 'workspaces');
        await mkdir(workspaceRoot, { recursive: true });
        const cwd = await mkdtemp(join(workspaceRoot, 'chat-'));
        return { cwd, outputDirectory: cwd, workspaceRoot };
      }
      case 'workspace-root-options': {
        await sidebar.ensureHost(hostId);
        const roots = projectRoots(hostId);
        return { roots, canonicalPathByRoot: Object.fromEntries(roots.map(path => [path, path])) };
      }
      case 'mcp-codex-config': return { config: {} }; // Private session adapter is merged on the server.
      case 'developer-instructions': return { instructions: '' };
      case 'is-copilot-api-available': return { available: false };
      case 'get-copilot-api-proxy-info': return null;
      case 'codex-command-keymap-state': return { bindings: [], keymapPath: null, supported: false };
      default: unsupported.add(endpoint); throw new Error('Web 宿主尚未接入：' + endpoint);
    }
  }
  return { fetchHost };
}
