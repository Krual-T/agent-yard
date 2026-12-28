/** Minimal Agent Client Protocol (ACP v1) wire types used by Yard's isolated ACP adapter. */

export const DEFAULT_ACP_HARNESS_ID = 'antigravity';
export const DEFAULT_ACP_BIN = 'agy';

export interface AcpHarnessConfig {
  id: string;
  label: string;
  bin: string;
  args: string[];
  env?: Record<string, string>;
  enabled?: boolean;
  builtIn?: boolean;
}

export interface AcpHarnessSummary {
  id: string;
  label: string;
  bin: string;
  args: string[];
  available: boolean;
  running: boolean;
  builtIn?: boolean;
  agentInfo: { name?: string; version?: string } | null;
  models: AcpModelOption[];
  defaultModelId: string | null;
  modes: AcpModeOption[];
  defaultModeId: string | null;
  configOptions: AcpConfigOption[];
  commands: AcpCommandInfo[];
  error?: string;
}

export interface AcpFileSearchItem {
  path: string;
  fullPath: string;
  kind: 'file' | 'directory';
}

export interface AcpTextContent {
  type: 'text';
  text: string;
}

export interface AcpContentChunk {
  content?: AcpTextContent | { type: string; text?: string; [key: string]: unknown };
}

export interface AcpToolCallContent {
  type?: string;
  text?: string;
  content?: { type?: string; text?: string };
  path?: string;
  oldText?: string;
  newText?: string;
  [key: string]: unknown;
}

export interface AcpPlanEntry {
  content: string;
  priority?: 'high' | 'medium' | 'low' | string;
  status: 'pending' | 'in_progress' | 'completed' | string;
}

export interface AcpPermissionOption {
  optionId: string;
  name: string;
  kind?: 'allow_once' | 'allow_always' | 'reject_once' | 'reject_always' | string;
}

export interface AcpSessionInfo {
  sessionId: string;
  harnessId?: string;
  harnessLabel?: string;
  cwd?: string;
  title?: string | null;
  updatedAt?: string | null;
  pinned?: boolean;
  archived?: boolean;
  unread?: boolean;
  forkedFromSessionId?: string | null;
  parentSessionId?: string | null;
  sidechat?: boolean;
  projectId?: string | null;
  running?: boolean;
  externalRunning?: boolean;
  awaitingApproval?: boolean;
}

export interface AcpSubagentInfo {
  id: string;
  name: string;
  status?: 'running' | 'completed' | 'errored';
}

export type AcpScheduleMode = 'blocking' | 'scheduled';
export type AcpScheduleState = 'scheduled' | 'fired' | 'cancelled';

export interface AcpScheduleInfo {
  id: string;
  mode: AcpScheduleMode;
  state: AcpScheduleState;
  durationMs: number;
  startedAtMs?: number;
  fireAtMs?: number;
  prompt?: string;
  cronExpression?: string;
  timerCondition?: string;
  isDaemon?: boolean;
  maxIterations?: number;
}

export interface AcpModelOption {
  modelId: string;
  name: string;
  description?: string | null;
}

export interface AcpModeOption {
  id: string;
  name: string;
  description?: string | null;
}

export type AcpPermissionPolicy = 'ask' | 'accept-edits' | 'full-access';

export type AcpFollowUpMode = 'steer' | 'queue';

export interface AcpQueuedPrompt {
  id: string;
  text: string;
  attachments?: AcpPromptAttachment[];
  createdAtMs: number;
}

export interface AcpConfigOptionValue {
  value: string;
  name: string;
  description?: string | null;
}

export interface AcpConfigOption {
  id: string;
  name: string;
  category?: string | null;
  type?: string;
  currentValue: string;
  options: AcpConfigOptionValue[];
}

export interface AcpCommandInfo {
  name: string;
  description?: string | null;
}

export interface AcpContextUsage {
  used: number;
  size: number;
}

export interface AcpPromptAttachment {
  kind: 'image' | 'text';
  name: string;
  mimeType: string;
  /** Base64 payload for images; UTF-8 text content for text files. */
  data: string;
}

export type AcpSessionMetaSnapshot = Omit<AcpSessionStateSnapshot, 'events'>;

export interface AcpQuestionOption {
  label: string;
  value?: string;
  description?: string;
}

export interface AcpQuestionItem {
  id: string;
  question: string;
  options: AcpQuestionOption[];
  multiSelect?: boolean;
  allowCustom?: boolean;
  secret?: boolean;
}

export interface AcpQuestionRequest {
  toolCallId: string;
  questions: AcpQuestionItem[];
  status: 'pending' | 'inProgress' | 'completed' | 'failed';
}

export interface AcpSessionStateSnapshot {
  pendingQuestion?: AcpQuestionRequest | null;
  sessionId: string;
  harnessId?: string;
  harnessLabel?: string;
  updatedAt?: string | null;
  cwd: string;
  title: string;
  running: boolean;
  externalRunning?: boolean;
  pinned?: boolean;
  archived?: boolean;
  unread?: boolean;
  forkedFromSessionId?: string | null;
  parentSessionId?: string | null;
  sidechat?: boolean;
  projectId?: string | null;
  permissionPolicy: AcpPermissionPolicy;
  planMode: boolean;
  models: AcpModelOption[];
  currentModelId: string | null;
  modes: AcpModeOption[];
  currentModeId: string | null;
  configOptions: AcpConfigOption[];
  commands: AcpCommandInfo[];
  usage: AcpContextUsage | null;
  events: AcpTranscriptEvent[];
  pendingPermissions: AcpPermissionRequestEvent[];
  queuedPrompts?: AcpQueuedPrompt[];
  queuePaused?: boolean;
  subagents?: AcpSubagentInfo[];
  schedules?: AcpScheduleInfo[];
}

export interface AcpUserMessageEvent {
  kind: 'user_message';
  id: string;
  text: string;
  attachments?: Array<{ kind: 'image' | 'text'; name: string; mimeType: string; dataUrl?: string }>;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpAgentMessageChunkEvent {
  kind: 'agent_message_chunk';
  text: string;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpAgentThoughtChunkEvent {
  kind: 'agent_thought_chunk';
  text: string;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpToolCallEvent {
  kind: 'tool_call';
  toolCallId: string;
  title: string;
  toolName?: string;
  rawArgs?: unknown;
  meta?: Record<string, unknown>;
  toolKind?: string;
  status?: 'pending' | 'in_progress' | 'completed' | 'failed' | string;
  rawInput?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpToolCallUpdateEvent {
  kind: 'tool_call_update';
  toolCallId: string;
  title?: string;
  toolName?: string;
  rawArgs?: unknown;
  meta?: Record<string, unknown>;
  toolKind?: string;
  status?: 'pending' | 'in_progress' | 'completed' | 'failed' | string;
  rawInput?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpPlanEvent {
  kind: 'plan';
  entries: AcpPlanEntry[];
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpPermissionRequestEvent {
  kind: 'permission_request';
  requestId: string;
  toolCallId?: string;
  title: string;
  toolKind?: string;
  rawInput?: unknown;
  options: AcpPermissionOption[];
  resolvedOptionId?: string | null;
  resolvedLabel?: string | null;
  autoApproved?: boolean;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpErrorEvent {
  kind: 'error';
  id: string;
  message: string;
  timestampMs?: number;
  replayed?: boolean;
}

export interface AcpTurnCompleteEvent {
  kind: 'turn_complete';
  stopReason?: string;
  planMode?: boolean;
  timestampMs?: number;
  replayed?: boolean;
}

export type AcpTranscriptEvent =
  | AcpUserMessageEvent
  | AcpAgentMessageChunkEvent
  | AcpAgentThoughtChunkEvent
  | AcpToolCallEvent
  | AcpToolCallUpdateEvent
  | AcpPlanEvent
  | AcpPermissionRequestEvent
  | AcpErrorEvent
  | AcpTurnCompleteEvent;

let acpFallbackSeq = 0;

/** Parse a raw ACP `session/update` notification payload into a normalized transcript event. */
export function parseAcpSessionUpdate(
  update: Record<string, unknown>,
  timestampMs?: number,
  options?: { replayed?: boolean },
): AcpTranscriptEvent | null {
  const replayed = options?.replayed === true;
  const ts = replayed ? timestampMs : (timestampMs ?? Date.now());
  const meta = {
    ...(ts !== undefined ? { timestampMs: ts } : {}),
    ...(replayed ? { replayed: true as const } : {}),
  };
  const kind = typeof update.sessionUpdate === 'string' ? update.sessionUpdate : '';
  if (kind === 'agent_message_chunk' || kind === 'agent_thought_chunk') {
    const content = update.content as { type?: unknown; text?: unknown } | undefined;
    const text = typeof content?.text === 'string' ? content.text : '';
    if (!text) return null;
    return { kind, text, ...meta };
  }
  if (kind === 'user_message_chunk') {
    const content = update.content as { type?: unknown; text?: unknown } | undefined;
    const text = typeof content?.text === 'string' ? content.text : '';
    if (!text) return null;
    return { kind: 'user_message', id: `acp-user-replay-${++acpFallbackSeq}`, text, ...meta };
  }
  if (kind === 'tool_call' || kind === 'tool_call_update') {
    const isToolCall = kind === 'tool_call';
    const toolCallId = typeof update.toolCallId === 'string' ? update.toolCallId : (isToolCall ? `tool-${++acpFallbackSeq}` : '');
    if (!toolCallId) return null;
    const toolName = typeof update.name === 'string' && update.name.trim() ? update.name.trim() : undefined;
    const title = typeof update.title === 'string' && update.title.trim()
      ? update.title
      : toolName ?? (typeof update.kind === 'string' && update.kind.trim() ? update.kind : (isToolCall ? 'Tool call' : undefined));
    const metaValue = update._meta && typeof update._meta === 'object' && !Array.isArray(update._meta)
      ? update._meta as Record<string, unknown>
      : undefined;
    const shared = {
      toolCallId,
      ...(toolName !== undefined ? { toolName } : {}),
      ...(update.args !== undefined ? { rawArgs: update.args } : {}),
      ...(metaValue !== undefined ? { meta: metaValue } : {}),
      toolKind: typeof update.kind === 'string' ? update.kind : undefined,
      status: isToolCall
        ? (typeof update.status === 'string' ? update.status : 'in_progress')
        : (typeof update.status === 'string' ? update.status : undefined),
      rawInput: update.rawInput,
      rawOutput: update.rawOutput,
      content: Array.isArray(update.content) ? update.content as AcpToolCallContent[] : undefined,
      locations: Array.isArray(update.locations) ? update.locations as Array<{ path: string; line?: number }> : undefined,
      ...meta,
    };
    if (isToolCall) {
      return { kind: 'tool_call', title: title ?? 'Tool call', ...shared };
    }
    return { kind: 'tool_call_update', title, ...shared };
  }
  if (kind === 'plan' && Array.isArray(update.entries)) {
    const entries = (update.entries as Array<Record<string, unknown>>)
      .filter(e => typeof e?.content === 'string')
      .map(e => ({
        content: String(e.content),
        priority: typeof e.priority === 'string' ? e.priority : undefined,
        status: typeof e.status === 'string' ? e.status : 'pending',
      }));
    return { kind: 'plan', entries, ...meta };
  }
  return null;
}
