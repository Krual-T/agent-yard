// Host-consumed projections of the Codex App Server protocol
// (InitializeResponse, v2/{Config,ConfigRequirements,Thread,Turn,...}). Extra
// protocol fields stay opaque, while the names below follow the App Server
// model so transport and renderer code can share the same vocabulary.
import type { RequestId } from './generated/index.ts';
export type RpcId = string | number;
export type ApprovalPolicy = 'untrusted' | 'on-request' | 'never' | {
  granular: { sandbox_approval: boolean; rules: boolean; skill_approval: boolean;
    request_permissions: boolean; mcp_elicitations: boolean };
};
export type ApprovalsReviewer = 'user' | 'auto_review' | 'guardian_subagent';
export type SandboxMode = 'read-only' | 'workspace-write' | 'danger-full-access';
export type SandboxPolicy = { type: 'dangerFullAccess' }
  | { type: 'readOnly'; networkAccess: boolean }
  | { type: 'externalSandbox'; networkAccess: 'restricted' | 'enabled' }
  | { type: 'workspaceWrite'; writableRoots: string[]; networkAccess: boolean;
      excludeTmpdirEnvVar: boolean; excludeSlashTmp: boolean };

export interface SessionConfig {
  profile?: string | null;
  model?: string | null;
  model_provider?: string | null;
  model_reasoning_effort?: string | null;
  approval_policy?: ApprovalPolicy | null;
  approvals_reviewer?: ApprovalsReviewer | null;
  sandbox_mode?: SandboxMode | null;
  service_tier?: string | null;
  default_permissions?: string | null;
  sandbox_workspace_write?: {
    writable_roots?: string[]; network_access?: boolean;
    exclude_tmpdir_env_var?: boolean; exclude_slash_tmp?: boolean;
  } | null;
}
export interface PermissionRequirements {
  allowedPermissionProfiles?: Record<string, boolean | undefined> | null;
  allowedSandboxModes?: SandboxMode[] | null;
  allowedApprovalPolicies?: ApprovalPolicy[] | null;
  allowedApprovalsReviewers?: ApprovalsReviewer[] | null;
  autoReview?: { requiredOnModels?: string[] | null } | null;
}
export interface PermissionProfile { id: string; allowed: boolean; description?: string | null }
export interface ModelSummary { id: string; isDefault: boolean }
export interface SessionSettings {
  model: string | null;
  modelProvider: string | null;
  reasoningEffort: string | null;
  approvalPolicy: ApprovalPolicy | null;
  sandboxMode: SandboxMode | 'external-sandbox' | null;
  serviceTier: string | null;
  approvalsReviewer?: ApprovalsReviewer | null;
  permissionProfileId?: string | null;
  collaborationMode?: 'plan' | 'default';
}
export interface ThreadSettingsResponse {
  model?: string | null;
  modelProvider?: string | null;
  reasoningEffort?: string | null;
  effort?: string | null;
  approvalPolicy?: ApprovalPolicy | null;
  serviceTier?: string | null;
  approvalsReviewer?: ApprovalsReviewer | null;
  sandbox?: SandboxPolicy;
  sandboxPolicy?: SandboxPolicy;
  activePermissionProfile?: { id: string } | null;
  collaborationMode?: string | { mode: string } | null;
}
/** Official App Server names re-exported as types only. */
export type * as CodexProtocol from './generated/index.ts';
export type * as CodexV2 from './generated/v2/index.ts';
export type * from './generated/v2/index.ts';
export type {
  ClientNotification, ClientRequest, MessagePhase, RequestId, ServerNotification, ServerRequest,
} from './generated/index.ts';
/** Canonical item shape used by the Codex App Server conversation model. */
export interface AppServerItem extends Record<string, unknown> { id: string; type: string }
export type AgentMessageItem = Extract<import('./generated/v2/ThreadItem.ts').ThreadItem, { type: 'agentMessage' }> & {
  persistent?: boolean;
  structuredOutput?: unknown;
};
export interface AppServerTurn {
  id: string;
  items: AppServerItem[];
  status: 'completed' | 'interrupted' | 'failed' | 'inProgress';
  itemsView?: string;
  startedAt?: number | null;
  completedAt?: number | null;
  durationMs?: number | null;
  error?: { message: string; codexErrorType?: unknown; codexErrorInfo?: unknown; additionalDetails?: string | null } | null;
}
export interface AppServerThread {
  id: string;
  name: string | null;
  preview?: string;
  modelProvider?: string | null;
  ephemeral?: boolean;
  forkedFromId?: string | null;
  parentThreadId?: string | null;
  agentNickname?: string | null;
  attachedToThreadId?: string | null;
  cwd: string;
  turns: AppServerTurn[];
  status: { type: 'idle' | 'notLoaded' | 'systemError' } | { type: 'active'; activeFlags: string[] };
  createdAt?: number;
  updatedAt?: number;
  recencyAt?: number | null;
  projectId?: string | null;
  section?: { id: string; name: string; appearance?: { icon: string | null; color: string | null } | null } | null;
}

export interface ThreadReadState {
  firstUnread: { type: 'threadStart' } | { type: 'turn'; turnId: string } | null;
  revision: string;
}
export interface ThreadListResponse extends Page<AppServerThread> {
  readStates?: Record<string, ThreadReadState> | null;
  backwardsCursor?: string | null;
}
export interface InitializeResponse { userAgent: string; codexHome?: string; platformFamily?: string; platformOs?: string }
export interface Page<T> { data: T[]; nextCursor: string | null }
export function supportsAttachedThreads(version: string | null | undefined): boolean {
  const match = version?.match(/\b(\d+)\.(\d+)\.(\d+)\b/);
  if (!match) return false;
  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
  return major > 0 || minor > 169 || minor === 169 && patch >= 1;
}
export interface ThreadResponse extends ThreadSettingsResponse { thread: AppServerThread; readState?: ThreadReadState | null }

// Declaration merging may add host-specific methods. Dynamic forwarding remains
// unknown, and callers of newer methods can supply an explicit response type.
export interface RpcResponses {
  initialize: InitializeResponse;
  'config/read': { config: SessionConfig; origins?: unknown; layers?: unknown };
  'configRequirements/read': { requirements: PermissionRequirements | null };
  'permissionProfile/list': Page<PermissionProfile>;
  'model/list': Page<ModelSummary>;
  'thread/read': ThreadResponse;
  'thread/start': ThreadResponse;
  'thread/resume': ThreadResponse;
  'thread/fork': ThreadResponse;
  'thread/list': ThreadListResponse;
  'thread/readState/update': { readState: ThreadReadState };
  'thread/loaded/list': Page<string>;
  'thread/name/set': Record<string, never>;
  'thread/archive': Record<string, never>;
  'turn/start': { turn: AppServerTurn };
  'turn/interrupt': Record<string, never>;
}
/** Canonical wire RPC frame after the host transport envelope is removed. */
export interface AppServerRpcMessage { id?: RpcId; method: string; params: unknown; seq: number }
/** Canonical App Server event after transport-specific envelopes are removed. */
export type AppServerNotification =
  | import('./generated/index.ts').ServerNotification
  | { method: string; params: ObjectValue };
export type AppServerRequest =
  | import('./generated/index.ts').ServerRequest
  | { id: RpcId; method: string; params: ObjectValue };
export type AppServerEvent = AppServerNotification | AppServerRequest;
export interface RpcResult<T> { result: T; eventCursor: number }
export interface RequestOptions { mutating?: boolean; timeoutMs?: number }

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function errorMessage(error: unknown): string {
  return isRecord(error) && typeof error.message === 'string' ? error.message : String(error);
}

export type ObjectValue = Record<string, unknown>;
export interface RpcRequest { id: RequestId; method: string; params?: ObjectValue | null }
export interface RpcReply { id: RequestId; result?: unknown; error?: { code: number; message: string; data?: unknown } }
export interface SidebarBootstrap {
  catalogEntries: unknown[];
  globalStateEntries: { key: string; value?: unknown }[];
  workspaceRootOptions: { roots: string[]; canonicalPathByRoot: Record<string, string> };
  projectlessWorkspaceRoot: { workspaceRoot: string };
}
export interface HostMessage extends ObjectValue {
  type: string;
  hostId?: string;
  requestId?: string;
  url?: string;
  params?: ObjectValue;
  request?: RpcRequest;
  response?: RpcReply & { method?: string }; // Worker replies also match the method.
}
export function record(value: unknown): ObjectValue {
  return value != null && typeof value === 'object' && !Array.isArray(value) ? value as ObjectValue : {};
}

export function updatedAtom(previous: unknown, message: ObjectValue): unknown {
  if (!message.recordUpdate) return message.value;
  const update = record(message.recordUpdate), value = { ...record(previous) };
  const equal = (a: unknown, b: unknown): boolean => {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const left = a as ObjectValue, right = b as ObjectValue;
    return Object.keys(left).length === Object.keys(right).length && Object.keys(left).every(key => Object.hasOwn(right, key) && equal(left[key], right[key]));
  };
  const time = (entry: unknown) => typeof update.timestampField === 'string' ? Number(record(entry)[update.timestampField] || 0) : 0;
  // Native app-initial's jwt record-update contract: entries contain operations,
  // including compare-before-write, create/update-only and retention limits.
  for (const [key, operation] of Object.entries(record(update.entries))) {
    const entry = record(operation);
    if (entry.expectedValue !== undefined && !equal(value[key], entry.expectedValue)) continue;
    if (operation == null || 'delete' in entry) { delete value[key]; continue; }
    if (entry.createOnly && Object.hasOwn(value, key) || time(value[key]) > time(entry.value)) continue;
    if (entry.updateOnly && !Object.hasOwn(value, key)) continue;
    if (!entry.updateOnly) delete value[key];
    Object.defineProperty(value, key, { configurable: true, enumerable: true, writable: true, value: entry.value });
  }
  if (typeof update.maxEntries === 'number') {
    const keys = Object.keys(value);
    if (update.timestampField != null) keys.sort((a, b) => time(value[a]) - time(value[b]));
    for (const key of keys.slice(0, Math.max(0, keys.length - update.maxEntries))) delete value[key];
  }
  if (typeof update.maxBytes === 'number') {
    let bytes = 2;
    for (const [key, entry] of Object.entries(value).reverse()) {
      const serialized = JSON.stringify({ [key]: entry });
      let utf8Bytes = 0;
      for (const character of serialized) {
        const code = character.codePointAt(0)!;
        utf8Bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
      }
      const size = utf8Bytes - 2;
      const total = bytes + size + Number(bytes > 2 && size > 0);
      if (total > update.maxBytes) delete value[key]; else bytes = total;
    }
  }
  if (typeof update.minNumericValue === 'number') {
    for (const [key, entry] of Object.entries(value)) if (typeof entry === 'number' && entry < update.minNumericValue) delete value[key];
  }
  return value;
}

// config/read includes credentials and environment variables. Expose session
// settings and the selected profile name used by the native model selector.
const sessionKeys = ['model', 'model_provider', 'model_reasoning_effort', 'profile', 'approval_policy',
  'sandbox_mode', 'service_tier', 'approvals_reviewer', 'default_permissions'];
export function publicConfig(result: unknown) {
  const config = record(record(result).config);
  // The renderer gates its Connections page on this capability. Yard owns the
  // SSH transport and catalog; advertising it does not edit the CLI's config.
  return { config: { ...Object.fromEntries(sessionKeys.filter(key => key in config).map(key => [key, config[key]])),
    features: { remote_connections: true } }, origins: {}, layers: null };
}

export const readMethods = new Set([
  'config/read', 'configRequirements/read', 'account/read', 'account/gatewayOAuth/read', 'getAuthStatus', 'model/list',
  'thread/list', 'thread/read', 'thread/turns/list', 'thread/items/list', 'thread/loaded/list',
  'thread/search', 'thread/searchOccurrences', 'thread/timeline/list',
  'thread/goal/get', 'thread/queue/list', 'thread/metadata/read', 'thread/attachment/list', 'thread/attachmentOwner/list',
  'project/list', 'project/read', 'threadSection/list',
  'skills/list', 'mcpServerStatus/list', 'collaborationMode/list', 'permissionProfile/list',
  'experimentalFeature/list', 'app/list', 'app/read', 'app/installed', 'plugin/installed', 'plugin/list', 'plugin/read',
  'plugin/search', 'plugin/skill/read', 'plugin/share/list', 'mcpServer/resource/read',
  'account/rateLimits/read', 'fuzzyFileSearch',
  'remoteControl/status/read',
  'hooks/list', 'externalAgentConfig/import/readHistories',
]);

export const writeMethods = new Set([
  'config/batchWrite', 'config/value/write', 'config/mcpServer/reload', 'skills/config/write',
  'marketplace/add', 'marketplace/remove', 'marketplace/upgrade',
  'plugin/install', 'plugin/uninstall', 'plugin/reconcile',
  'plugin/share/save', 'plugin/share/updateTargets', 'plugin/share/checkout', 'plugin/share/delete',
  'mcpServer/oauth/login', 'mcpServer/tool/call', 'mcpServer/event/stream/start', 'mcpServer/event/stream/stop',
  'thread/start', 'thread/fork', 'thread/inject_items', 'thread/resume', 'thread/unsubscribe', 'thread/name/set', 'thread/archive', 'thread/unarchive',
  'thread/rollback', 'thread/revert', 'thread/compact/start', 'thread/readState/update', 'thread/settings/update', 'thread/delete',
  'thread/backgroundTerminals/clean', 'thread/memoryMode/set', 'thread/metadata/update',
  'turn/start', 'turn/steer', 'turn/interrupt', 'turn/settings/update',
  'fuzzyFileSearch/sessionStart', 'fuzzyFileSearch/sessionUpdate', 'fuzzyFileSearch/sessionStop',
  'thread/queue/add', 'thread/queue/delete', 'thread/queue/update', 'thread/queue/reorder', 'thread/queue/start',
  'thread/goal/set', 'thread/goal/clear', 'thread/goal/update',
  'thread/attachment/add', 'thread/attachment/remove',
  'project/create', 'project/import', 'project/update', 'project/move', 'project/delete',
  'threadSection/create', 'threadSection/update', 'threadSection/delete', 'thread/section/move',
]);

// Shared Yard DTOs. Runtime projections remain in their native modules.
export interface ThreadLineageRef {
  id: string;
  hostId: string;
  engine: 'codex' | 'acp';
}
export interface StartupThread {
  id: string; title: string; projectId: string | null; active?: true; unread?: true; recencyAt?: number;
  createdAt?: number; cwd?: string; error?: string; attention?: 'approval' | 'input'; modelProvider?: string;
  engine?: 'codex' | 'acp';
  harnessId?: string;
  parentThread?: ThreadLineageRef;
}
export interface StartupProject { id: string; label: string; pinned?: true; appearance?: ProjectAppearance; threadOrder?: string[] }
export interface SidebarProjectDetails { roots: string[]; count: number; active: number; partial: boolean }
export interface StartupHost { hostId: string; displayName: string; autoConnect: boolean; color?: ProjectColor; projects: StartupProject[] }
export type StartupProjectSelection = { type: 'local'; projectId: string } | { type: 'unavailable' };
export interface StartupSidebar {
  threads: StartupThread[]; projects: StartupProject[]; pinnedIds: string[]; pinnedThreads?: StartupThread[];
  selectedProjectId: string | null; locale: string; selectedProject?: StartupProjectSelection | null; nextCursor?: string | null;
}
export type ProjectIcon = 'folder' | 'currency-dollar' | 'book' | 'graduation-cap' | 'edit' | 'writing' | 'function' | 'terminal' | 'music' | 'popcorn' | 'customize' | 'palette' | 'stethoscope' | 'health' | 'lotus' | 'suitcase' | 'bar-chart' | 'kettlebell' | 'dumbbell' | 'logs' | 'scale' | 'desk-globe' | 'plane' | 'globe' | 'wrench' | 'paw' | 'flask' | 'brain' | 'heart' | 'plant';
export type ProjectColor = 'black' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink';
export interface ProjectAppearance { color: ProjectColor; marker: { kind: 'icon'; icon: ProjectIcon } | { kind: 'emoji'; emoji: string } }
export interface SidebarProject {
  id: string; name: string; roots: { path: string }[]; metadata: Record<string, string>;
  position: number; createdAt: number; updatedAt: number; recencyAt?: number | null;
}
export interface SidebarSection { id: string; name: string; appearance: { icon: string | null; color: string | null } | null }
export interface SidebarSectionInput extends SidebarSection { threadIds: string[] }
export interface SidebarThreadReference { id: string; hostId: string }
export type SidebarSectionItem = { type: 'project'; id: string } | ({ type: 'thread' } & SidebarThreadReference);
export interface ProjectSection { id: string; name: string; projectIds: string[]; threads?: SidebarThreadReference[]; items?: SidebarSectionItem[]; hostSectionIds?: Record<string, string>; collapsed?: boolean }
export type ProjectSectionDestination = { id: string } | { name: string } | null;
export interface SidebarSectionsBridge {
  snapshot(): ProjectSection[]; load(): Promise<ProjectSection[]>;
  move(id: string, destination: ProjectSectionDestination): Promise<ProjectSection[]>;
  create(name: string, hostId?: string): Promise<ProjectSection[]>;
  rename(id: string, name: string): Promise<ProjectSection[]>;
  remove(id: string): Promise<ProjectSection[]>;
  collapse(id: string, collapsed: boolean): Promise<ProjectSection[]>;
  reorder(ids: string[]): Promise<ProjectSection[]>;
  moveThread(threadId: string, hostId: string, destination: ProjectSectionDestination, beforeThreadId?: string): Promise<ProjectSection[]>;
}
export interface ModelSelection { provider: string; model: string }
export interface ProviderSummary { id: string; name: string; enabled: boolean; error?: string }
export interface ProviderSnapshot { providers: ProviderSummary[] }
export interface SidechatBranch {
  children: readonly AppServerThread[]; parentId: string | null; loaded: boolean; loading: boolean;
  nextCursor: string | null; error: string | null;
}
export type ListSidechats = (params: ObjectValue) => Promise<unknown>;
export * from './codeup.ts';
export * from './feishu.ts';
export * from './session-settings.ts';
export * from './browser/client-protocol.ts';
export * from './browser/iab-protocol.ts';
export * from './browser/protocol.ts';
export * from './file-limits.ts';
export * from './http.ts';
export * from './notifications.ts';
export * from './plugins.ts';
export * from './terminal-protocol.ts';
export const mcpAppSandboxPath = '/api/workspace/mcp-app-sandbox';
export * from './app-tools.ts';
export * from './client-items.ts';
export type { ProcessSpawnParams } from './terminal-protocol.ts';
export * from './usage.ts';
export * from './superagent.ts';

export * from './appearance.ts';
export * from './locale.ts';
