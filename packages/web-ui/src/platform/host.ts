import { appServerNotification, appServerRequest, TurnStreams } from '@agent-yard/agent-core';
import { schedulerFor } from '../features/tools/turn-stream-runtime.ts';
import { record, type HostMessage, type ProjectAppearance, type SidebarProject, type SidebarProjectDetails,
  type StartupHost, type StartupSidebar } from '@agent-yard/protocol';
import { HostRequestError as WorkspaceRequestError } from '@agent-yard/agent-core';
import type { IabPanelRequest, IabPanelState } from '@agent-yard/protocol';
import { sidechatInstructions, BrowserSidechatThreads } from '@agent-yard/agent-core';
import type { ModelSummary, Page, RpcId, SessionConfig, AppServerItem, ThreadResponse, ThreadSettingsResponse, AppServerThread, AppServerTurn } from '@agent-yard/protocol';
type PublicPermission = { id: string; label: string; description: string; allowed: boolean; disabledReason: string; fullAccess: boolean; permissionProfileId?: string; sandboxMode?: string; approvalPolicy?: unknown; approvalsReviewer?: string };
import { modelIdentity, modelSelection, type ProviderSnapshot } from '@agent-yard/agent-core';
import { composerInput, type PromptAttachment } from '../features/composer/composer-input.ts';
import { validPluginId, type PluginMention } from '../features/outputs/output-types.ts';
import { ThreadSubscriptions } from '../features/conversation/thread-subscriptions.ts';
import { conversationScope, pendingMessages } from '../features/composer/pending-messages.ts';
import { browserFiles, hostClient, projectSections } from './host-transport-browser.ts';
export { projectSections } from './host-transport-browser.ts';

type WorkspaceHistory = { thread?: ThreadResponse['thread']; turns: AppServerTurn[]; nextCursor: string | null; readState?: ThreadResponse['readState'] };
export type FollowUpMode = 'queue' | 'steer';
export interface QueuedSubmission { id: string; clientUserMessageId: string; input: unknown[]; responsesapiClientMetadata?: Record<string, string> | null; }
export { WorkspaceRequestError };

const sidechatThreads = new BrowserSidechatThreads();
const startupSidebar = {
  load: (hostId = 'local', searchTerm?: string, cursor?: string) => hostClient.fetch<StartupSidebar>('startup-sidebar', { hostId, ...(searchTerm ? { searchTerm } : {}), ...(cursor !== undefined ? { cursor } : {}) }, hostId),
  hosts: () => hostClient.fetch<StartupHost[]>('source-workspace-hosts', {}, 'local'),
};
const streams = new Map<string, TurnStreams>();
function hostStreams(hostId: string) {
  let pool = streams.get(hostId);
  if (!pool) {
    pool = new TurnStreams(hostId, schedulerFor(window));
    streams.set(hostId, pool);
  }
  return pool;
}
export const conversationStream = (id: string, hostId: string) => hostStreams(hostId).get(id);
export const prepareStream = (id: string, hostId: string) => hostStreams(hostId).attach(id);

const subscriptions = new Map<string, ThreadSubscriptions>();
function threadSubscriptions(hostId: string) {
  let value = subscriptions.get(hostId);
  if (!value) {
    value = new ThreadSubscriptions({
      onEvict: id => streams.get(hostId)?.evict(id),
      onLastView: id => streams.get(hostId)?.get(id).leaveView(),
      read: threadId => hostClient.request('thread/read', { threadId, includeTurns: false }, { hostId }),
      unsubscribe: threadId => hostClient.request('thread/unsubscribe', { threadId }, { hostId }),
      hasUnsentInput: threadId => {
        const scope = conversationScope(threadId, hostId), atoms = browserAtoms();
        const drafts = record(atoms['composer-prompt-drafts-v1']), files = record(atoms['yard-recovered-composer-files-v1'])[scope];
        return !!String(drafts[scope] ?? '').trim() || !!drafts['unknown-delivery:' + scope] || Array.isArray(files) && files.length > 0 || pendingMessages.read(scope).length > 0;
      },
      onError: error => console.warn('Inactive conversation cleanup will retry.', error),
    });
    subscriptions.set(hostId, value);
  }
  return value;
}
export const retainThreadSubscription = (threadId: string, hostId: string) => threadSubscriptions(hostId).retain(threadId);
let reconnectHosts = false;
const eventUnsubscribe = hostClient.subscribe(message => {
  const hostId = typeof message.hostId === 'string' ? message.hostId : 'local';
  if (message.type === 'yard-model-providers-changed') {
    invalidateComposerModels(typeof message.hostId === 'string' ? message.hostId : undefined);
  }
  if (message.type === 'codex-app-server-connection-changed' && message.state === 'disconnected' && !message.hostId) {
    reconnectHosts = true;
    for (const [host, cache] of subscriptions) {
      streams.get(host)?.deliver({ ...message, hostId: host });
      cache.reset();
    }
    return;
  }
  streams.get(hostId)?.deliver(message);
  const value = subscriptions.get(hostId);
  if (message.type === 'codex-app-server-connection-changed' && message.state === 'disconnected') value?.reset();
  if (message.type === 'codex-app-server-connection-changed' && message.state === 'connected') {
    if (hostId === 'local' && reconnectHosts) {
      reconnectHosts = false;
      for (const [host, cache] of subscriptions) {
        if (host !== 'local') cache.reconnect(id => resumeThread(id, host));
      }
    }
    queueMicrotask(() => value?.reconnect(id => resumeThread(id, hostId)));
  }
  const notification = appServerNotification(message);
  if (notification) value?.observe(message);
  const request = appServerRequest(message);
  if (request) value?.observe(record(message.request));
  if (message.type === 'persisted-atom-updated' && ['composer-prompt-drafts-v1', 'yard-recovered-composer-files-v1'].includes(String(message.key))) {
    for (const cache of subscriptions.values()) cache.refresh();
  }
  sidechatThreads.observe(message);
});
void eventUnsubscribe;

export function sidebar(hostId = 'local', searchTerm?: string) {
  return startupSidebar.load(hostId, searchTerm);
}

export const olderSidebar = (hostId: string, cursor: string) => startupSidebar.load(hostId, undefined, cursor);
export const readSidebarThread = (threadId: string, hostId: string) =>
  request<ThreadResponse>('thread/read', { threadId, includeTurns: false }, { hostId });
export const remoteHosts = () => startupSidebar.hosts();
export const selectLocalProject = (projectId?: string) => hostClient.fetch('set-global-state', { key: 'selected-project', value: projectId ? { type: 'local', projectId } : null });
export const readSidebarProject = (hostId: string, id: string) =>
  hostClient.fetch('source-sidebar-project', { hostId, projectId: id, operation: 'read' }) as Promise<SidebarProjectDetails>;
export const readProjectFolders = (hostId: string, id: string) =>
  hostClient.fetch('source-sidebar-project', { hostId, projectId: id, operation: 'folders' }) as Promise<{ roots: string[] }>;
export const archiveProjectTargets = (hostId: string, id: string) =>
  hostClient.fetch('source-sidebar-project', { hostId, projectId: id, operation: 'archive-targets' }) as Promise<string[]>;
export const browseProjectFolders = (hostId: string, path?: string) => hostClient.fetch<{ directoryPath: string; parentPath: string | null; entries: WorkspaceEntry[] }>('remote-workspace-directory-entries', { hostId, directoryPath: path, directoriesOnly: true }, hostId);
export const addSidebarProject = (hostId: string, path: string, key: string) =>
  hostClient.fetch('source-sidebar-project', { hostId, operation: 'create', path, key });
export type ProjectAction = { operation: 'pin'; pinned: boolean } | { operation: 'edit'; name: string; roots?: string[] }
  | { operation: 'appearance'; appearance: ProjectAppearance | null } | { operation: 'remove' };
export const updateSidebarProject = (hostId: string, id: string, action: ProjectAction) =>
  hostClient.fetch('source-sidebar-project', { ...action, hostId, projectId: id });
export const sendHostMessage = (message: HostMessage) => hostClient.send(message);
export const requestIabBrowser = (params: IabPanelRequest) => hostClient.fetch<IabPanelState>('iab-browser', { ...params });

export type WorkspaceEntry = { name: string; path: string; type: 'directory' | 'file'; isSymlink?: boolean };
export const readWorkspaceDirectory = (root: string, directory: string, hostId: string) => hostClient.fetch<{ entries: WorkspaceEntry[] }>('workspace-directory-entries', { workspaceRoot: root, directoryPath: directory, hostId }, hostId);

export function searchWorkspaceFiles(root: string, query: string, cancellationToken: string, hostId: string) {
  return request<{ files: { root: string; path: string; match_type: 'directory' | 'file' }[] }>('fuzzyFileSearch', {
    roots: [root], query, cancellationToken,
  }, { hostId });
}

export const sidechats = sidechatThreads;

export function listSidechats(params: Record<string, unknown>, hostId = 'local') {
  return request<Page<AppServerThread>>('thread/list', params, { hostId });
}

export async function listSubagents(parentId: string, hostId: string) {
  const rows = new Map<string, AppServerThread>();
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const page: Page<AppServerThread> = await request('thread/list', {
      ancestorThreadId: parentId, modelProviders: [], sourceKinds: ['subAgentThreadSpawn'], limit: 50, cursor,
      sortKey: 'created_at', sortDirection: 'asc',
    }, { hostId });
    for (const child of page.data) if (child.parentThreadId === parentId && child.id !== parentId) rows.set(child.id, child);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor)) throw new Error('The host returned a repeated subagent cursor.');
    if (cursor) seen.add(cursor);
  } while (cursor);
  return rows;
}


export function request<T>(method: string, params: Record<string, unknown>, options?: { type?: string; hostId?: string; timeoutMs?: number }) {
  const pending = threadSubscriptions(options?.hostId ?? 'local').request(method, params,
    () => hostClient.request<T>(method, params, options));
  if (method.startsWith('thread/')) return pending.then(result => {
    sidechatThreads.observeResult(options?.hostId ?? 'local', method, params, result);
    return result;
  });
  if (method !== 'fs/writeFile') return pending;
  return pending.then(value => {
    if (typeof params.path === 'string') window.dispatchEvent(new CustomEvent('yard-workspace-file-saved', { detail: { path: params.path, hostId: options?.hostId ?? 'local' } }));
    return value;
  });
}

export type McpAppScope = { hostId: string; threadId: string; server: string };
export const readMcpAppResource = ({ hostId, threadId, server }: McpAppScope, uri: string) =>
  request('mcpServer/resource/read', { threadId, server, uri }, { hostId });
export const readMcpAppTools = ({ hostId, threadId, server }: McpAppScope) =>
  request('mcpServerStatus/list', { threadId, serverName: server, detail: 'toolsAndAuthOnly', limit: 100, cursor: null }, { hostId });
export const callMcpAppTool = ({ hostId, threadId, server }: McpAppScope, tool: string, args: Record<string, unknown>) =>
  request('mcpServer/tool/call', { threadId, server, tool, arguments: args }, { hostId });

export async function listComposerPlugins(cwd: string | undefined, hostId: string) {
  const result = record(await request('plugin/installed', { cwds: cwd ? [cwd] : [] }, { hostId }));
  if (!Array.isArray(result.marketplaces)) throw new Error("Couldn't load plugins");
  const installed = new Map<string, PluginMention>();
  for (const market of result.marketplaces.map(record)) {
    if (!Array.isArray(market.plugins)) continue;
    for (const plugin of market.plugins.map(record)) {
      const { id, name, installed: present, enabled } = plugin;
      if (typeof id !== 'string' || !validPluginId(id) || !present || !enabled) continue;
      const displayName = record(plugin.interface).displayName;
      const label = (typeof displayName === 'string' && displayName || typeof name === 'string' && name || id.split('@')[0]!)
        .replace(/[\]\r\n]/g, ' ').trim();
      if (label) installed.set(id, { plugin: id, label });
    }
  }
  return [...installed.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function history(threadId: string, cursor: string | null = null, hostId = 'local') {
  return Promise.all([cursor ? Promise.resolve(undefined) : hostClient.request<ThreadResponse>('thread/read', { threadId, includeTurns: false }, { hostId }), hostClient.request<Page<AppServerTurn>>('thread/turns/list', { threadId, cursor, limit: 2, sortDirection: 'desc', itemsView: 'summary' }, { hostId })]).then(([thread, page]) => ({ thread: thread?.thread, turns: page.data.slice().reverse(), nextCursor: page.nextCursor, ...(thread?.readState ? { readState: thread.readState } : {}) }));
}

export function markThreadRead(threadId: string, expectedRevision: string, hostId: string) {
  return request('thread/readState/update', { threadId, expectedRevision, operation: { type: 'read' } }, { hostId });
}

export function initialHistory(threadId: string, hostId: string) {
  return history(threadId, null, hostId);
}

export async function readTranscriptTurns(threadId: string, hostId: string) {
  const seen = new Set<string>();
  const turns = new Map<string, AppServerTurn>();
  let cursor: string | null = null;
  do {
    const page: Page<AppServerTurn> = await request('thread/turns/list', {
      threadId, cursor, limit: 50, sortDirection: 'desc', itemsView: 'summary',
    }, { hostId });
    for (const turn of page.data) if (!turns.has(turn.id)) turns.set(turn.id, turn);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor)) throw new Error('The host returned a repeated conversation cursor.');
    if (cursor) seen.add(cursor);
  } while (cursor);
  return [...turns.values()].reverse();
}

export async function readTurnActivity(threadId: string, turnId: string, hostId = 'local') {
  let cursor: string | null = null;
  const seen = new Set<string>();
  const items = new Map<string, AppServerItem>();
  do {
    const page: Page<{ turnId: string; item: AppServerItem }> = await request('thread/items/list', {
      threadId, turnId, cursor, limit: 100, sortDirection: 'asc',
    }, { hostId });
    for (const entry of page.data) if (entry.turnId === turnId) items.set(entry.item.id, entry.item);
    cursor = page.nextCursor;
    if (cursor != null) {
      if (seen.has(cursor)) throw new Error('The host returned a repeated activity cursor.');
      seen.add(cursor);
    }
  } while (cursor != null);
  return [...items.values()];
}

/** Fill the gap back to the last observed turn. Runtime attachment and activity
 * hydration run separately so these summaries can be displayed immediately. */
export async function recoverConversation(threadId: string, hostId: string, anchor?: string) {
  let latest = await history(threadId, null, hostId);
  const cursors = new Set<string>();
  while (anchor && !latest.turns.some(turn => turn.id === anchor) && latest.nextCursor) {
    const cursor = latest.nextCursor;
    if (cursors.has(cursor)) throw new Error('The host returned a repeated conversation cursor.');
    cursors.add(cursor);
    const older = await history(threadId, cursor, hostId);
    latest = { ...latest, turns: [...older.turns, ...latest.turns], nextCursor: older.nextCursor };
  }
  return latest;
}

export type ComposerModel = ModelSummary & {
  model?: string; displayName?: string; defaultReasoningEffort?: string | null;
  inputModalities?: string[];
  supportedReasoningEfforts?: { reasoningEffort: string; description: string }[];
};
export type ComposerPermission = PublicPermission;
type Account = {
  requiresOpenaiAuth?: boolean;
  account?: { type: string; email?: string | null; workspaceName?: string | null } | null;
};

export async function profileLabel() {
  const [identity, gateway] = await Promise.all([
    request<Account>('account/read', { refreshToken: false }).catch(() => null),
    request<{ providerId?: string }>('account/gatewayOAuth/read', {}).catch(() => null),
  ]);
  if (identity?.account?.type === 'chatgpt') {
    return identity.account.workspaceName?.trim() || identity.account.email?.trim() || 'Settings';
  }
  return gateway?.providerId?.trim() || 'Settings';
}

export async function projectRoot(id: string, hostId = 'local') {
  const { project } = await request<{ project: SidebarProject }>('project/read', { projectId: id }, { hostId });
  const cwd = project.roots[0]?.path;
  if (!cwd) throw new Error('This project has no workspace folder.');
  return cwd;
}

export async function readComposerConfig(cwd?: string, hostId = 'local') {
  return (await request<{ config: SessionConfig }>('config/read', { cwd, includeLayers: false }, { hostId })).config;
}

const modelPages = new Map<string, { page: Promise<Page<ComposerModel>>; expiresAt: number }>();
export function invalidateComposerModels(hostId?: string) {
  if (hostId === undefined) modelPages.clear();
  else modelPages.delete(hostId);
}

export function composerModelPage(hostId: string, refresh = false) {
  const previous = modelPages.get(hostId);
  if (previous && (previous.expiresAt === Infinity || !refresh && Date.now() < previous.expiresAt)) return previous.page;
  const next = { page: request<Page<ComposerModel>>('model/list', { limit: 100 }, { hostId }), expiresAt: Infinity };
  modelPages.set(hostId, next);
  void next.page.then(() => { next.expiresAt = Date.now() + 60_000; }, () => {
    if (modelPages.get(hostId) === next) modelPages.delete(hostId);
  });
  return next.page;
}

export async function composerModels(hostId = 'local') {
  const [firstPage, providers] = await Promise.all([
    composerModelPage(hostId, true),
    hostClient.fetch<ProviderSnapshot>('model-providers', { hostId }).catch((): ProviderSnapshot => ({ providers: [] })),
  ]);
  const models = [...firstPage.data];
  const seen = new Set<string>();
  for (let cursor = firstPage.nextCursor; cursor && !seen.has(cursor);) {
    seen.add(cursor);
    const page = await request<Page<ComposerModel>>('model/list', { limit: 100, cursor }, { hostId });
    models.push(...page.data);
    cursor = page.nextCursor;
  }
  return { models, providers: providers.providers };
}

export function composerPermissions(params: { hostId?: string; cwd?: string; model?: string | null; projectless: boolean; automaticReview: boolean }) {
  return hostClient.fetch<ComposerPermission[]>('source-workspace-permissions', params, params.hostId ?? 'local');
}

export async function saveComposerModel(config: SessionConfig, model: string, effort?: string, hostId = 'local') {
  const prefix = config.profile ? 'profiles.' + config.profile + '.' : '';
  const edit = (key: string, value: string) => ({ keyPath: prefix + key, value, mergeStrategy: 'upsert' });
  const result = await request('config/batchWrite', { edits: [edit('model', model), ...(effort ? [edit('model_reasoning_effort', effort)] : [])],
    reloadUserConfig: true }, { hostId });
  invalidateComposerModels(hostId);
  return result;
}

export async function updateComposerThread(threadId: string, settings: { model?: string; effort?: string; yardPermissionChoice?: string }, hostId = 'local') {
  const result = await request('thread/settings/update', { threadId, ...settings }, { hostId });
  invalidateComposerModels(hostId);
  return result;
}

export function onThreadSettings(threadId: string, update: (settings: ThreadSettingsResponse) => void, hostId = 'local') {
  return hostClient.subscribe(message => {
    const event = appServerNotification(message);
    if (event?.hostId === hostId && event.method === 'thread/settings/updated' &&
        event.params.threadId === threadId && event.params.threadSettings) update(event.params.threadSettings as ThreadSettingsResponse);
  });
}

async function ensureSignedIn(hostId = 'local') {
  const account = await request<Account>('account/read', { refreshToken: false }, { hostId });
  if (account.requiresOpenaiAuth && !account.account) throw new Error('Sign in to Codex to send a message.');
}

export async function stageComposerFile(file: File, hostId = 'local'): Promise<PromptAttachment> {
  await browserFiles.stageFiles([file]);
  let path = browserFiles.getPathForFile(file);
  if (!path) throw new Error('Unable to attach file.');
  if (hostId !== 'local') {
    const [uploaded] = await hostClient.fetch<Array<{ fsPath: string }>>('upload-local-file-attachments', { hostId, attachments: [{ fsPath: path }] }, hostId);
    if (!uploaded?.fsPath) throw new Error('Unable to transfer file to the conversation host.');
    path = uploaded.fsPath;
  }
  return { name: file.name, path, image: /^image\/(?:png|jpeg|gif|webp)$/i.test(file.type),
    ...(/^audio\//i.test(file.type) || !file.type && /\.(?:wav|mp3|m4a|ogg|oga|flac|aac|opus|webm)$/i.test(file.name) ? { audio: true } : {}) };
}

export type SubmissionOptions = { turnTrigger?: 'resume_interrupted_task' | 'image_edit' | 'send_user_message_async_question' | 'plan_implementation' | 'plan_feedback';
  collaborationMode?: 'default' | 'plan' };

function collaborationMode(mode: 'default' | 'plan', settings: ThreadSettingsResponse) {
  if (!settings.model?.trim()) throw new Error('Wait for the conversation model settings to load.');
  return { mode, settings: { model: settings.model, reasoning_effort: settings.reasoningEffort ?? settings.effort ?? null,
    developer_instructions: null } };
}

export async function setConversationMode(threadId: string, mode: 'default' | 'plan', hostId = 'local') {
  const current = await resumeThread(threadId, hostId);
  return request('thread/settings/update', { threadId, collaborationMode: collaborationMode(mode, current) }, { hostId });
}

async function requireAudioModel(input: readonly unknown[], threadId: string, hostId: string) {
  if (!input.some(value => ['audio', 'localAudio'].includes(String(record(value).type)))) return;
  const settings = await resumeThread(threadId, hostId);
  const model = settings.model;
  const qualified = model && settings.modelProvider && !modelSelection(model) ? modelIdentity(settings.modelProvider, model) : model;
  let page = await composerModelPage(hostId), found: ComposerModel | undefined;
  const seen = new Set<string>();
  for (;;) {
    found = page.data.find(candidate => [candidate.id, candidate.model].some(id => id === model || id === qualified));
    if (found || !page.nextCursor || seen.has(page.nextCursor)) break;
    seen.add(page.nextCursor);
    page = await request<Page<ComposerModel>>('model/list', { limit: 100, cursor: page.nextCursor }, { hostId });
  }
  if (!found?.inputModalities?.includes('audio')) {
    throw new Error('The selected model does not advertise audio input. Choose an audio-capable model, or use Dictate for speech to text.');
  }
}

async function startTurn(threadId: string, text: string, attachments: readonly PromptAttachment[], hostId = 'local', clientUserMessageId = crypto.randomUUID() as string,
  options?: SubmissionOptions, settings?: ThreadSettingsResponse) {
  const resume = options?.turnTrigger === 'resume_interrupted_task';
  const input = resume ? [] : composerInput(text, attachments);
  await requireAudioModel(input, threadId, hostId);
  return request<{ turn: AppServerTurn }>('turn/start', {
    threadId, clientUserMessageId,
    input,
    ...(options?.turnTrigger ? { turnTrigger: options.turnTrigger } : {}),
    ...(options?.collaborationMode && settings ? { collaborationMode: collaborationMode(options.collaborationMode, settings) } : {}),
  }, { hostId });
}

export class MessageEditStopped extends Error {}

export async function replaceLatestMessage(threadId: string, turnId: string, input: readonly unknown[], hostId: string,
  stillSelected: () => boolean, clientUserMessageId: string, onReverting: () => void, onReverted: () => void) {
  const check = () => { if (!stillSelected()) throw new Error('The conversation changed before the edit was submitted.'); };
  await ensureSignedIn(hostId);
  await requireAudioModel(input, threadId, hostId);
  check();
  const { thread } = await resumeThread(threadId, hostId);
  if (thread.id !== threadId || thread.ephemeral || thread.status.type === 'active') {
    throw new Error('The latest message is no longer available to edit.');
  }
  const { data } = await request<Page<AppServerTurn>>('thread/turns/list', {
    threadId, cursor: null, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded',
  }, { hostId });
  check();
  if (data[0]?.id !== turnId || data[0].status === 'inProgress') {
    throw new Error('The latest message changed. Review the conversation before editing.');
  }
  try {
    onReverting();
    const reverted = await request<ThreadResponse>('thread/revert', { threadId, beforeTurnId: turnId }, { hostId });
    if (reverted.thread?.id !== threadId) throw new MessageEditStopped('The host did not confirm which history was reverted.');
  } catch (error) {
    if (error instanceof WorkspaceRequestError && error.uncertain) {
      throw new MessageEditStopped('The host may have reverted the conversation. Review the history before trying again.');
    }
    throw error;
  }
  onReverted();
  // Finish the explicitly submitted edit on the same resumed thread, even if
  // the page navigates after the revert. The daemon owns model and permissions.
  try {
    return await request<{ turn: AppServerTurn }>('turn/start', {
      threadId, input, clientUserMessageId, turnTrigger: 'edit_user_message',
    }, { hostId });
  } catch (error) {
    throw new MessageEditStopped('The previous turn was removed. ' +
      (error instanceof WorkspaceRequestError && error.uncertain
        ? 'Check the conversation to see if the edit was sent.' : 'The edit was not sent: ' + (error instanceof Error ? error.message : String(error))));
  }
}

export async function sendExistingThread(threadId: string, text: string, stillSelected: () => boolean,
  attachments: readonly PromptAttachment[] = [], hostId = 'local', clientUserMessageId?: string, options?: SubmissionOptions) {
  await ensureSignedIn(hostId);
  if (!stillSelected()) throw new Error('The conversation changed before the message was sent.');
  const resumed = await resumeThread(threadId, hostId);
  if (resumed.thread.id !== threadId || !stillSelected()) throw new Error('The conversation changed before the message was sent.');
  if (options?.turnTrigger === 'resume_interrupted_task' && resumed.thread.status?.type === 'active') throw new Error('This conversation is already running.');
  // Send on the resumed native session, leaving its permissions and model
  // configuration in the daemon. Do not retry a turn whose outcome is unknown.
  return startTurn(threadId, text, attachments, hostId, clientUserMessageId, options, resumed);
}

export function resumeThread(threadId: string, hostId = 'local', timeoutMs?: number) {
  return request<ThreadResponse>('thread/resume', { threadId, excludeTurns: true }, { hostId, timeoutMs });
}

export async function forkConversation(threadId: string, lastTurnId?: string, hostId = 'local') {
  const { thread } = await request<ThreadResponse>('thread/fork', {
    threadId, lastTurnId, ephemeral: false, excludeTurns: true,
  }, { hostId });
  if (!thread?.id || thread.id === threadId || thread.ephemeral || thread.attachedToThreadId) {
    throw new Error('The host did not save an independent branch.');
  }
  return thread;
}

export async function forkSidechat(threadId: string, stillSelected: () => boolean, hostId = 'local') {
  await ensureSignedIn(hostId);
  if (!stillSelected()) throw new Error('The conversation changed before the side chat was created.');
  if (!sidechats.supportsHost(hostId)) throw new Error('Side chats require Codex CLI 0.169.1 or later.');
  const { thread } = await request<ThreadResponse>('thread/fork', {
    threadId, attachToSource: true, ephemeral: false, excludeTurns: true,
    developerInstructions: sidechatInstructions,
  }, { hostId });
  if (thread.attachedToThreadId !== threadId || thread.ephemeral) throw new Error('The host did not save this side chat.');
  return thread;
}

export function interruptTurn(threadId: string, turnId: string, hostId = 'local') {
  return request('turn/interrupt', { threadId, turnId }, { hostId });
}

export const readContinuationTurns = (threadId: string, hostId: string) => request('thread/turns/list', {
  threadId, limit: 5, sortDirection: 'desc', itemsView: 'summary',
}, { hostId });

export const followUpMode = (mode?: FollowUpMode) => hostClient.fetch('set-setting', { key: 'followUpQueueMode', ...(mode ? { value: mode } : {}) });

export async function listQueuedSubmissions(threadId: string, hostId: string) {
  const entries: QueuedSubmission[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const page: Page<QueuedSubmission> = await request('thread/queue/list', { threadId, cursor, limit: 100 }, { hostId });
    entries.push(...page.data);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor)) throw new Error('The host returned a repeated queue cursor.');
    if (cursor) seen.add(cursor);
  } while (cursor);
  return entries;
}

export async function enqueueMessage(threadId: string, text: string, attachments: readonly PromptAttachment[], hostId: string) {
  const input = composerInput(text, attachments);
  await requireAudioModel(input, threadId, hostId);
  return request<{ queuedSubmission: QueuedSubmission }>('thread/queue/add', {
    threadId, input, clientUserMessageId: crypto.randomUUID(),
  }, { hostId });
}

export async function steerTurn(threadId: string, expectedTurnId: string, input: readonly unknown[], hostId: string,
  clientUserMessageId = crypto.randomUUID() as string, responsesapiClientMetadata?: Record<string, string> | null) {
  await requireAudioModel(input, threadId, hostId);
  return request<{ turnId: string }>('turn/steer', {
    threadId, expectedTurnId, input, clientUserMessageId, responsesapiClientMetadata,
  }, { hostId });
}

export function deleteQueuedSubmission(threadId: string, queuedSubmissionId: string, hostId: string) {
  return request<{ deleted: boolean }>('thread/queue/delete', { threadId, queuedSubmissionId }, { hostId });
}

export async function submitTransferredInput(threadId: string, item: QueuedSubmission, hostId: string) {
  await requireAudioModel(item.input, threadId, hostId);
  return request<{ turn: AppServerTurn }>('turn/start', { threadId, input: item.input,
    clientUserMessageId: item.clientUserMessageId, responsesapiClientMetadata: item.responsesapiClientMetadata,
  }, { hostId });
}

export function reorderQueuedSubmissions(threadId: string, queuedSubmissionIds: string[], hostId: string) {
  return request('thread/queue/reorder', { threadId, queuedSubmissionIds }, { hostId });
}

export async function startQueuedSubmission(threadId: string, queuedSubmissionId: string | undefined, hostId: string,
  stillSelected: () => boolean, input: readonly unknown[] = []) {
  await ensureSignedIn(hostId);
  await requireAudioModel(input, threadId, hostId);
  const { thread } = await resumeThread(threadId, hostId);
  if (thread.id !== threadId || !stillSelected()) throw new Error('The conversation changed before the message was sent.');
  return request<{ turn: AppServerTurn }>('thread/queue/start', { threadId, queuedSubmissionId }, { hostId });
}

export function renameThread(threadId: string, name: string, hostId = 'local') {
  return request('thread/name/set', { threadId, name }, { hostId });
}

export async function setThreadPinned(threadId: string, pinned: boolean, hostId = 'local') {
  const result = await hostClient.fetch<{ success: boolean }>('set-thread-pinned', { threadId, pinned, hostId }, hostId);
  if (!result.success) throw new Error('The host did not save the pin.');
}

export function archiveThread(threadId: string, hostId = 'local') {
  return request('thread/archive', { threadId }, { hostId });
}

export async function activeTurnBeforeArchive(threadId: string, hostId: string) {
  const { thread } = await request<ThreadResponse>('thread/read', { threadId, includeTurns: false }, { hostId });
  if (thread.status.type !== 'active') return;
  const { data } = await request<Page<AppServerTurn>>('thread/turns/list', {
    threadId, limit: 1, sortDirection: 'desc', itemsView: 'summary',
  }, { hostId });
  const turn = data[0];
  if (turn?.status !== 'inProgress') throw new Error('Open the chat and stop its active turn before archiving.');
  return turn.id;
}

export function respondToServerRequest(id: RpcId, result: unknown, hostId = 'local') {
  void hostClient.send({ type: 'mcp-response', hostId, response: { id, result } });
}

export function onThreadName(update: (threadId: string, name: string, hostId: string) => void) {
  return hostClient.subscribe(message => {
    const event = appServerNotification(message);
    if (event?.hostId && event.method === 'thread/name/updated' &&
        typeof event.params.threadId === 'string' && typeof event.params.threadName === 'string') {
      update(event.params.threadId, event.params.threadName, event.hostId);
    }
  });
}

export type SidebarChange = { hostId?: string; threadId?: string; removed?: boolean; active?: boolean; reconcile?: boolean; disconnected?: boolean };
export function onSidebarChanged(update: (change: SidebarChange) => void) {
  const methods = new Set(['thread/started', 'thread/name/updated', 'thread/status/changed', 'thread/readState/changed',
    'thread/archived', 'thread/deleted', 'thread/unarchived', 'thread/section/changed', 'thread/project/updated',
    'project/changed', 'turn/started', 'turn/completed', 'serverRequest/resolved', 'thread/closed']);
  const keys = new Set(['local-projects', 'remote-projects', 'project-order', 'project-appearances',
    'sidebar-project-thread-orders', 'pinned-project-ids', 'pinned-thread-ids', 'thread-project-assignments']);
  return hostClient.subscribe(message => {
    const notification = appServerNotification(message);
    if (notification?.hostId && methods.has(notification.method)) {
      const { params } = notification;
      update({ hostId: notification.hostId, threadId: typeof params.threadId === 'string' ? params.threadId : undefined,
        removed: notification.method === 'thread/archived' || notification.method === 'thread/deleted',
        reconcile: ['thread/status/changed', 'thread/readState/changed', 'turn/started', 'turn/completed',
          'serverRequest/resolved', 'thread/closed'].includes(notification.method),
        active: notification.method === 'thread/status/changed' ? record(params.status).type === 'active'
          : notification.method === 'turn/started' ? true : notification.method === 'turn/completed' ? false : undefined });
    } else {
      const request = appServerRequest(message);
      if (request?.hostId && typeof request.params.threadId === 'string' &&
          /(?:requestApproval|requestUserInput|requestPermissions|elicitation\/request)$/.test(request.method)) {
        update({ hostId: request.hostId, threadId: request.params.threadId, reconcile: true });
      }
    }
    if (message.type === 'codex-app-server-connection-changed') {
      update({ hostId: typeof message.hostId === 'string' ? message.hostId : undefined, disconnected: message.state !== 'connected' });
    } else if (message.type === 'yard-acp-sidebar-updated') {
      update({ hostId: 'local' });
    } else if (message.type === 'yard-sidebar-updated' || message.type === 'pinned-threads-updated' || message.type === 'thread-project-memberships-updated' ||
        message.type === 'global-state-updated' && Array.isArray(message.keys) && message.keys.some(key => keys.has(String(key)))) update({});
  });
}

// Remote connection profiles carry a per-host color from global state. The
// host-server broadcasts those global-state writes, so the sidebar can recolor
// every remote globe without waiting for a full reload.
export function onHostListChanged(update: () => void) {
  const keys = new Set(['codex-managed-remote-connections', 'remote-connection-auto-connect-by-host-id',
    'remote-host-globe-color-by-host-id']);
  return hostClient.subscribe(message => {
    if (message.type === 'global-state-updated' && Array.isArray(message.keys) && message.keys.some(key => keys.has(String(key)))) update();
  });
}

export async function sendNewThread(projectId: string | undefined, hostId: string, text: string,
  observe: (id: string) => void, permissionChoice?: string, attachments: readonly PromptAttachment[] = [], clientUserMessageId?: string,
  options?: SubmissionOptions) {
  if (!projectId && hostId !== 'local') throw new Error('Choose a project on the remote host.');
  await ensureSignedIn(hostId);
  const cwd = projectId ? await projectRoot(projectId, hostId) : (await hostClient.fetch<{ cwd: string }>('projectless-thread-cwd', {}, hostId)).cwd;
  // The first send owns the chosen destination even if the user leaves the
  // composer. Keep the new thread private until it has a turn to send.
  const started = await request<ThreadResponse & ThreadSettingsResponse>('thread/start', { cwd, historyMode: 'paginated',
    ...(projectId ? { projectId } : {}), ...(permissionChoice ? { yardPermissionChoice: permissionChoice } : {}) }, { type: 'thread-prewarm-start', hostId });
  const { thread } = started;
  observe(thread.id);
  const { turn } = await startTurn(thread.id, text, attachments, hostId, clientUserMessageId, options, started);
  return { thread, turn };
}

export function onConversationHistoryChanged(threadId: string, refresh: (reverted: boolean, reattach?: boolean) => void, hostId = 'local') {
  return hostClient.subscribe(message => {
    if (message.hostId !== hostId) return;
    if (message.type === 'codex-app-server-connection-changed' && message.state === 'connected') refresh(false, true);
    const event = appServerNotification(message);
    if (event?.params.threadId === threadId && ['turn/started', 'turn/completed', 'thread/reverted'].includes(event.method)) refresh(event.method === 'thread/reverted');
  });
}

export function browserAtoms(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('native-atoms') ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function writeAtom(key: string, value: unknown) {
  return hostClient.send({ type: 'persisted-atom-update', key, value });
}
