import type {
  AcpCommandInfo,
  AcpConfigOption,
  AcpContextUsage,
  AcpModeOption,
  AcpModelOption,
  AcpPermissionPolicy,
  AcpQueuedPrompt,
  AcpPromptAttachment,
  AcpFollowUpMode,
} from '@agent-yard/agent-core';
import type { AcpMcpServerSpec, CreateAcpSessionInput, ForkAcpSessionInput, PromptDelivery } from './acp-service.ts';
import type { AcpCatalogCache } from './acp-store.ts';
export const ACP_DAEMON_PROTOCOL_VERSION = 1 as const;

export interface AcpRuntimeAttachmentMeta {
  kind: 'image' | 'text';
  name: string;
  mimeType: string;
  dataUrl?: string;
}

export interface AcpRuntimePermissionOption {
  optionId: string;
  name: string;
  kind?: string;
}

export interface AcpRuntimePermissionRecord {
  requestId: string;
  toolCallId?: string;
  title: string;
  toolKind?: string;
  rawInput?: unknown;
  options: AcpRuntimePermissionOption[];
  resolvedOptionId: string | null;
  resolvedLabel: string | null;
  autoApproved?: boolean;
  timestampMs: number;
}

export interface AcpRuntimeElicitationRecord {
  requestId: string;
  params: Record<string, unknown>;
  toolCallId?: string;
  createdAtMs: number;
}

/** daemon 侧保存的原始事件（不依赖 agent-core 视图适配层） */
export type AcpRuntimeRawEvent =
  | { seq: number; timestampMs?: number; replayed?: boolean; kind: 'session_update'; update: Record<string, unknown> }
  | {
      seq: number;
      timestampMs: number;
      kind: 'user_message';
      id: string;
      text: string;
      attachments?: AcpRuntimeAttachmentMeta[];
    }
  | {
      seq: number;
      timestampMs: number;
      kind: 'tool_call_update_synthetic';
      toolCallId: string;
      status: 'in_progress';
      rawOutput: string;
    }
  | { seq: number; timestampMs: number; kind: 'permission_request'; permission: AcpRuntimePermissionRecord }
  | { seq: number; timestampMs: number; kind: 'turn_complete'; stopReason: string; planMode?: boolean }
  | { seq: number; timestampMs: number; kind: 'error'; id: string; message: string };

export interface AcpRuntimeSessionMeta {
  harnessId: string;
  sessionId: string;
  cwd: string;
  title: string;
  updatedAt: string;
  running: boolean;
  cancelling: boolean;
  workerLoaded: boolean;
  permissionPolicy: AcpPermissionPolicy;
  planMode: boolean;
  models: AcpModelOption[];
  currentModelId: string | null;
  modes: AcpModeOption[];
  currentModeId: string | null;
  configOptions: AcpConfigOption[];
  commands: AcpCommandInfo[];
  usage: AcpContextUsage | null;
  pendingPermissions: AcpRuntimePermissionRecord[];
  pendingElicitation: AcpRuntimeElicitationRecord | null;
  queuedPrompts: AcpQueuedPrompt[];
  queuePaused: boolean;
  lastError?: string;
  eventSeq: number;
}

export interface AcpRuntimeSessionSnapshot extends AcpRuntimeSessionMeta {
  rawEvents: AcpRuntimeRawEvent[];
}

export interface AcpRuntimeSessionSummary {
  harnessId: string;
  sessionId: string;
  cwd: string;
  title: string;
  updatedAt: string;
  running: boolean;
  awaitingApproval: boolean;
  lastError?: string;
  eventSeq: number;
}

export type AcpRuntimeStreamPayload =
  | { type: 'snapshot'; harnessId: string; session: AcpRuntimeSessionSnapshot }
  | { type: 'event'; harnessId: string; sessionId: string; event: AcpRuntimeRawEvent }
  | { type: 'meta'; harnessId: string; meta: AcpRuntimeSessionMeta };

export type AcpRuntimeChangeEvent = {
  changeSeq: number;
  harnessId: string;
  sessionId?: string;
  timestampMs: number;
} & (
  | { kind: 'session_meta'; summary: AcpRuntimeSessionSummary }
  | { kind: 'session_removed' }
  | { kind: 'turn_complete'; title: string; stopReason: string }
  | { kind: 'turn_error'; title: string; message: string }
  | { kind: 'permission_request'; title: string; requestId: string; toolTitle: string }
  | { kind: 'elicitation_request'; title: string; requestId: string }
);

export interface AcpDaemonInfo {
  protocolVersion: number;
  pid: number;
  startedAt: string;
  bundleSha256: string | null;
  socketPath: string;
  activeTurns: number;
  pendingApprovals: number;
  loadedSessions: number;
  changeSeq: number;
  harnesses: Array<{
    id: string;
    label: string;
    bin: string;
    args: string[];
    running: boolean;
    agentInfo: { name?: string; version?: string } | null;
  }>;
}

export type AcpRuntimeHarnessState = AcpDaemonInfo['harnesses'][number];
export type MaybePromise<T> = T | Promise<T>;
export type RuntimePromptDelivery = PromptDelivery;
type Context = {
  cwd?: string;
  mcpServers?: AcpMcpServerSpec[];
  sessionMeta?: Record<string, unknown>;
  defaultPermissionPolicy?: AcpPermissionPolicy;
  catalog?: AcpCatalogCache | null;
};
export type RuntimeCreateSessionInput = Context & CreateAcpSessionInput;
export type RuntimeForkSessionInput = Context & ForkAcpSessionInput;
export type RuntimeLoadSessionInput = Context & {
  refresh?: boolean;
  title?: string;
  updatedAt?: string;
  permissionPolicy?: AcpPermissionPolicy;
  apply?: ForkAcpSessionInput;
};
export type RuntimeSendPromptInput = {
  text: string;
  attachments?: AcpPromptAttachment[];
  mode?: AcpFollowUpMode;
  answerToolCallId?: string;
  customTitle?: boolean;
};
export type SubscriptionOptions = { afterSeq?: number; skipInitialSnapshot?: boolean };
export type StreamListener = (payload: AcpRuntimeStreamPayload) => void;
export type ChangeListener = (event: AcpRuntimeChangeEvent) => void;
export type Hello = {
  info: AcpDaemonInfo;
  summaries: AcpRuntimeSessionSummary[];
  missedChanges: AcpRuntimeChangeEvent[];
  truncated: boolean;
};
export interface AcpRuntime {
  readonly mode: 'local' | 'remote';
  readonly connected: boolean;
  readonly info?: AcpDaemonInfo;
  getInfo(): Promise<AcpDaemonInfo>;
  getHarnessStatus(
    harnessId: string,
  ): Promise<{
    available: boolean;
    running: boolean;
    bin: string;
    agentInfo: AcpRuntimeHarnessState['agentInfo'];
    capabilities: Record<string, unknown> | null;
    error?: string;
  }>;
  listHarnessStatuses(): AcpRuntimeHarnessState[];
  listSessionSummaries(harnessId: string): AcpRuntimeSessionSummary[];
  getCachedSession(harnessId: string, sessionId: string): AcpRuntimeSessionSnapshot | null;
  listRemoteSessions(
    harnessId: string,
    cwd?: string,
  ): Promise<Array<{ sessionId: string; cwd?: string; title: string | null; updatedAt: string | null }>>;
  createSession(harnessId: string, input: RuntimeCreateSessionInput): Promise<AcpRuntimeSessionSnapshot>;
  loadSession(harnessId: string, sessionId: string, input: RuntimeLoadSessionInput): Promise<AcpRuntimeSessionSnapshot>;
  forkSession(
    harnessId: string,
    sessionId: string,
    input: RuntimeForkSessionInput,
  ): Promise<{
    sessionId: string;
    cwd: string;
    models: AcpModelOption[];
    modes: AcpModeOption[];
    configOptions: AcpConfigOption[];
    currentModelId: string | null;
    currentModeId: string | null;
  }>;
  closeSession(harnessId: string, sessionId: string): Promise<void>;
  sendPrompt(harnessId: string, sessionId: string, input: RuntimeSendPromptInput): Promise<RuntimePromptDelivery>;
  cancelTurn(harnessId: string, sessionId: string): Promise<{ cancelled: true }>;
  respondPermission(
    harnessId: string,
    sessionId: string,
    requestId: string,
    optionId: string | null,
  ): MaybePromise<{ resolved: true }>;
  respondElicitation(
    harnessId: string,
    sessionId: string,
    requestId: string,
    response: { action: 'accept' | 'decline' | 'cancel'; content?: Record<string, unknown> },
    syntheticAnswer?: { toolCallId: string; answerText: string },
  ): Promise<{ resolved: true; eventSeq?: number }>;
  deleteQueuedPrompt(
    harnessId: string,
    sessionId: string,
    itemId: string,
  ): MaybePromise<{ deleted: boolean; item?: AcpQueuedPrompt }>;
  reorderQueuedPrompts(
    harnessId: string,
    sessionId: string,
    ids: readonly string[],
  ): MaybePromise<{ queuedPrompts: AcpQueuedPrompt[] }>;
  sendQueuedPrompt(harnessId: string, sessionId: string, itemId: string): Promise<RuntimePromptDelivery>;
  subscribeSession(
    harnessId: string,
    sessionId: string,
    listener: (payload: AcpRuntimeStreamPayload) => void,
    options?: { afterSeq?: number; skipInitialSnapshot?: boolean },
  ): () => void;
  onChange(listener: (event: AcpRuntimeChangeEvent) => void): () => void;
  onConnectionChange?(listener: (connected: boolean) => void): () => void;
  disconnect(): Promise<void>;
  setModel(harnessId: string, sessionId: string, modelId: string): Promise<AcpRuntimeSessionSnapshot>;
  setMode(harnessId: string, sessionId: string, modeId: string): Promise<AcpRuntimeSessionSnapshot>;
  setConfigOption(
    harnessId: string,
    sessionId: string,
    configId: string,
    value: string,
  ): Promise<AcpRuntimeSessionSnapshot>;
  setPermissionPolicy(
    harnessId: string,
    sessionId: string,
    policy: AcpPermissionPolicy,
  ): Promise<AcpRuntimeSessionSnapshot>;
  setPlanMode(harnessId: string, sessionId: string, enabled: boolean): Promise<AcpRuntimeSessionSnapshot>;
}
export const ACP_DAEMON_ERRORS = {
  SESSION_NOT_FOUND: -32001,
  HARNESS_UNKNOWN: -32002,
  PERMISSION_NOT_FOUND: -32003,
  ELICITATION_NOT_FOUND: -32004,
  PROTOCOL_VERSION_MISMATCH: -32005,
  INVALID_PARAMS: -32602,
} as const;
