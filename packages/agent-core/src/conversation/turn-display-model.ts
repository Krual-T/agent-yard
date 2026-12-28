import type { MessagePhase, AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { normalizeAssistantMessage, normalizedAssistantText, type NormalizedAssistantMessage } from './message-normalization.ts';
import { projectHostItems } from './host-item-projection.ts';

/** The transcript roles used by the Codex App before layout is applied. */
export type TurnDisplayRole = 'bubble' | 'commentary' | 'final' | 'work' | 'keep';
export type TurnDisplayLayout = 'start-slice' | 'readable-reply' | 'fold' | 'keep';
export type TranscriptSpacing = 'item' | 'activity' | 'compact';

export interface DisplayItemEntry {
  index: number;
  item: AppServerItem;
  role: TurnDisplayRole;
  layout: TurnDisplayLayout;
  sliceIndex: number;
  /** Normalized text consumed by rendering, copy and navigation. */
  displayText: string;
  /** Empty messages that must not render a visible row. */
  hidden: boolean;
}

export interface DisplaySlice {
  index: number;
  entries: DisplayItemEntry[];
}

export interface DisplayItemEntryOptions {
  streaming?: boolean;
  turnStatus?: string;
  nowMs?: number;
  locale?: string;
  automationKind?: 'cron' | 'heartbeat' | null;
  heartbeatAutomationRequest?: boolean;
  hasBrowserActivity?: boolean;
  /** The App passes `0 === index` for the first user message (Usao.K). */
  firstUser?: boolean;
}

export const appServerRetainedItemTypes = new Set([
  'contextCompaction', 'autoReviewInterruptionWarning', 'automaticApprovalReview',
  'enteredReviewMode', 'error', 'exitedReviewMode', 'forkedFromConversation',
  'hookPrompt', 'imageGeneration', 'mcpServerElicitation', 'modelChanged',
  'modelRerouted', 'permissionRequest', 'personalityChanged', 'plan',
  'planImplementation', 'remoteTaskCreated', 'sleep', 'steered',
  'steeringUserMessage', 'strictReviewNotice', 'todo-list', 'worktreeInit',
]);

const keepConnectors = new Set([
  'connector_openai_orbit_user_channel', 'connector_openai_threads',
  'connector_20205bf7d4e99a89d7154bb849718324',
]);
const keepAppTools = new Set(['slackbot.send_message', 'teamsbot.send_message']);

export function textOf(item: AppServerItem) {
  if (typeof item.text === 'string') return item.text;
  if (item.type === 'assistant-message' && typeof item.content === 'string') return item.content;
  return '';
}

export function steeringText(item: AppServerItem) {
  const input = Array.isArray(item.input) ? item.input : Array.isArray(item.content) ? item.content : [];
  return input.map(part => record(part).type === 'text' ? String(record(part).text ?? '') : '').join('');
}

/** Host conversion turns hookPrompt fragments into one user-message body. */
export function hookPromptText(item: AppServerItem) {
  if (!Array.isArray(item.fragments)) return '';
  return item.fragments
    .map(fragment => typeof record(fragment).text === 'string' ? record(fragment).text : '')
    .join('\n');
}

export function hasStructuredOutput(item: AppServerItem) {
  return item.structuredOutput != null;
}

function hasQuestions(item: AppServerItem) {
  return Array.isArray(item.questions) && item.questions.length > 0 || item.questions != null;
}

export function persistentAgentMessage(item: AppServerItem) {
  return item.delivery === 'async' || item.requestUserInputAsync != null || hasQuestions(item);
}

/** fceG.J: classify an already-normalized assistant message. */
export function classifyAgentMessageRole(args: {
  content: string;
  phase: MessagePhase | null;
  persistent: boolean;
  hasStructuredOutput: boolean;
}): TurnDisplayRole {
  if (args.persistent) return 'keep';
  if (args.content.trim().length > 0 || args.hasStructuredOutput) {
    return args.phase === 'commentary' ? 'commentary' : 'final';
  }
  return 'work';
}

/** fceG.O: layout for a role, given whether the current slice already has a readable reply. */
export function displayLayoutForRole(role: TurnDisplayRole, sliceHasReadable: boolean): TurnDisplayLayout {
  switch (role) {
    case 'bubble': return 'start-slice';
    case 'final': return 'readable-reply';
    case 'commentary': return sliceHasReadable ? 'fold' : 'readable-reply';
    case 'work': return 'fold';
    case 'keep': return 'keep';
  }
}

function annotationApprovalDisabled(message: unknown) {
  return message === 'MCP tool call requires approval, but approval policy is never';
}

/** Host-side retention table for MCP calls. This belongs to the App Server ->
 * webview adapter; it must not be folded into the webview transcript role. */
export function isHostRetainedMcpItem(item: AppServerItem) {
  const app = record(item.appContext);
  const tool = typeof item.tool === 'string' ? item.tool : '';
  const server = typeof item.server === 'string' ? item.server : '';
  const result = record(item.result);
  const connector = typeof app.connectorId === 'string' ? app.connectorId : '';
  if (item.mcpAppUi != null || result._meta != null) return true;
  if (app.resourceUri != null) return true;
  if (server === 'codex_apps' && (connector === 'connector_openai_codex_dream_memory' || tool.startsWith('codex_dream_memory.'))) return true;
  if (keepConnectors.has(connector)) return true;
  if (tool.startsWith('automations.')) return true;
  if (tool === 'create_schedule' || tool === 'sites_create_schedule') return true;
  if (server === 'codex_apps' && keepAppTools.has(tool)) return true;
  return false;
}

/** E1qr.O: the webview keeps only MCP app UI, automatic approval reviews,
 * and approval-never errors. Everything else is work. */
export function keepsMcpItem(item: AppServerItem) {
  if (item.mcpAppResourceUri != null) return true;
  if (Array.isArray(item.automaticApprovalReviews) && item.automaticApprovalReviews.length > 0) return true;
  const result = record(item.result);
  return result.type === 'error' && annotationApprovalDisabled(result.error);
}

/** leb5.s + fceG.a: the environment finalizer is the persistent dynamic tool
 * the App keeps as its own row. */
const PERSISTENT_DYNAMIC_TOOL = 'finalize_environment';

function isCodexAppDynamicTool(item: AppServerItem, tool: string) {
  const namespace = item.namespace;
  return (namespace == null || namespace === 'codex_app') && item.tool === tool;
}

export function isPersistentDynamicTool(item: AppServerItem) {
  return isCodexAppDynamicTool(item, PERSISTENT_DYNAMIC_TOOL);
}

/** sw5F.r: dynamic tool renderers can opt out of the transcript. In the App
 * `update_up_next` is the only tool registered with `hiddenInConversation`. */
const HIDDEN_DYNAMIC_TOOLS = new Set(['update_up_next']);

/** sw5F.r: tools rendered as their own row rather than inside a tool group. */
const STANDALONE_DYNAMIC_TOOLS = new Set(['finalize_environment', 'handoff_thread']);

export function isHiddenDynamicTool(item: AppServerItem) {
  if (item.type !== 'dynamicToolCall' && item.type !== 'dynamic-tool-call') return false;
  return typeof item.tool === 'string' && HIDDEN_DYNAMIC_TOOLS.has(item.tool) &&
    isCodexAppDynamicTool(item, item.tool);
}

export function isStandaloneDynamicTool(item: AppServerItem) {
  if (item.type !== 'dynamicToolCall' && item.type !== 'dynamic-tool-call') return false;
  return typeof item.tool === 'string' && STANDALONE_DYNAMIC_TOOLS.has(item.tool) &&
    isCodexAppDynamicTool(item, item.tool);
}

/** Usao.h's MCP branch: unlike E1qr.O, the second role pass does not keep an
 * MCP row merely because it carries automatic approval reviews; only app UI,
 * approval-never errors and persistent app entries survive it. */
function keepsMcpActivityItem(item: AppServerItem) {
  if (item.mcpAppResourceUri != null) return true;
  const result = record(item.result);
  return result.type === 'error' && annotationApprovalDisabled(result.error);
}

/** Usao.h: standalone activity items that stay `keep` after the second role
 * pass (user-input requests, persistent dynamic tools, retained MCP apps,
 * realtime/browser/dot items). */
export function transcriptKeepException(item: AppServerItem, completed: boolean) {
  switch (item.type) {
    case 'userInputResponse':
    case 'user-input-response':
      return !completed;
    case 'dynamicToolCall':
    case 'dynamic-tool-call':
      return isPersistentDynamicTool(item);
    case 'mcpToolCall':
    case 'mcp-tool-call':
      return keepsMcpActivityItem(item);
    case 'realtime-transcript':
    case 'realtimeTranscript':
    case 'browser-card':
    case 'browserCard':
    case 'dot-forward':
    case 'dotForward':
      return true;
    default:
      return false;
  }
}

/** Scheduled waits outlive their tool calls; only a reliable deadline or cron
 * keeps the timer visible outside folded Work. */
export function isActiveScheduledSleep(item: AppServerItem, nowMs = Date.now()): boolean {
  if (item.type !== 'sleep' || item.mode !== 'scheduled' || item.scheduleState !== 'scheduled'
      || item.status === 'failed' || item.status === 'error') return false;
  if (typeof item.cronExpression === 'string' && item.cronExpression.trim()) return true;
  return typeof item.fireAtMs === 'number' && Number.isFinite(item.fireAtMs) && item.fireAtMs > nowMs;
}

/** Item types that the App turns into activity units (NQNw.c): the standalone
 * list `dz1I.L` plus the switch cases that emit a groupable or standalone
 * unit. Retained markers (`dz1I.Q`), reasoning, messages and unknown items
 * keep their first-layer role instead. */
const transcriptActivityItemTypes = new Set([
  // dz1I.L standalone units.
  'autoReviewInterruptionWarning', 'auto-review-interruption-warning',
  'browserCard', 'browser-card',
  'contextCompaction', 'context-compaction',
  'dilReasoning', 'dil-reasoning',
  'dotForward', 'dot-forward',
  'historyGap', 'history-gap',
  'imageView', 'image-view',
  'collabAgentToolCall', 'multi-agent-action',
  'realtimeTranscript', 'realtime-transcript',
  'sleep',
  'streamError', 'stream-error',
  'strictReviewNotice', 'strict-review-notice',
  'subAgentActivity', 'subagent-activity',
  'systemError', 'system-error',
  'userInputResponse', 'user-input-response',
  'worktreeInit', 'worktree-init',
  // NQNw.c switch units.
  'externalEvent', 'external-event',
  'commandExecution', 'exec',
  'fileChange', 'patch',
  'mcpToolCall', 'mcp-tool-call',
  'webSearch', 'web-search',
  'dynamicToolCall', 'dynamic-tool-call',
  'mcpServerElicitation', 'mcp-server-elicitation',
  'automaticApprovalReview', 'automatic-approval-review',
]);

function webSearchQuery(item: AppServerItem) {
  if (typeof item.query === 'string') return item.query;
  const action = record(item.action);
  return typeof action.query === 'string' ? action.query : '';
}

/** NQNw.c: whether an item actually becomes an activity unit. Some switch
 * branches return null (not even a unit), which leaves the first-layer role
 * in place; the second role pass only sees units. */
export function isTranscriptActivityItem(item: AppServerItem, completed = true) {
  if (!transcriptActivityItemTypes.has(item.type)) return false;
  switch (item.type) {
    case 'webSearch':
    case 'web-search':
      return webSearchQuery(item).trim().length > 0;
    case 'mcpServerElicitation':
    case 'mcp-server-elicitation': {
      const elicitation = record(item.elicitation);
      return completed && elicitation.kind !== 'unsupportedOpenAIForm' && elicitation.kind != null;
    }
    case 'automaticApprovalReview':
    case 'automatic-approval-review':
      return item.status !== 'approved';
    case 'dynamicToolCall':
    case 'dynamic-tool-call':
      return !isHiddenDynamicTool(item);
    default:
      return true;
  }
}

/** NQNw.c returns null for some candidate activity types (empty search,
 * hidden dynamic tool, incomplete elicitation, approved review). Those items
 * never become units and must not leave an empty Work row behind. */
export function isDroppedTranscriptActivityItem(item: AppServerItem, completed = true) {
  return transcriptActivityItemTypes.has(item.type) && !isTranscriptActivityItem(item, completed);
}

function isMessageItem(item: AppServerItem) {
  return item.type === 'agentMessage' || item.type === 'assistant-message' ||
    item.type === 'userMessage' || item.type === 'user-message' ||
    item.type === 'steeringUserMessage' || item.type === 'steering-user-message' ||
    item.type === 'hookPrompt' || item.type === 'hook-prompt';
}

/** Usao.k: the second role pass over activity units. Assistant and user
 * messages keep their first-layer role; every other activity unit becomes
 * `keep` only for a keep exception or for live work after an already
 * completed final answer, and folds into `work` otherwise. */
export function transcriptItemRole(item: AppServerItem, options: {
  baseRole: TurnDisplayRole;
  completed: boolean;
  isTurnInProgress: boolean;
  afterFinishedFinal: boolean;
  nowMs?: number;
}): TurnDisplayRole {
  const { baseRole, completed, isTurnInProgress, afterFinishedFinal } = options;
  if (isMessageItem(item)) return baseRole;
  if (!isTranscriptActivityItem(item, completed)) return baseRole;
  if (isActiveScheduledSleep(item, options.nowMs)) return 'keep';
  if (transcriptKeepException(item, completed)) return 'keep';
  return isTurnInProgress && afterFinishedFinal ? 'keep' : 'work';
}

export interface NormalizeItemOptions extends DisplayItemEntryOptions {
  streamingTail?: boolean;
}

export function hasBrowserToolActivity(items: readonly AppServerItem[]) {
  return items.some(item => {
    if (item.type !== 'mcpToolCall') return false;
    if (item.server === 'browser' || item.server === 'computer-use') return true;
    const meta = record(record(item.result)._meta);
    return record(meta['codex/toolSurface']).kind === 'browserUse' || meta.browser_use != null;
  });
}

export function normalizedAgentMessage(item: AppServerItem, options: DisplayItemEntryOptions & { isStreaming?: boolean }): NormalizedAssistantMessage {
  const phase = typeof item.phase === 'string' ? item.phase as MessagePhase : null;
  return normalizeAssistantMessage(textOf(item), {
    phase,
    isStreaming: options.isStreaming === true,
    automationKind: options.automationKind ?? null,
    isHeartbeatAutomationRequest: options.heartbeatAutomationRequest,
    hasBrowserActivity: options.hasBrowserActivity,
  });
}

/** Usao.K: a user prompt becomes a bubble unless it is still pending,
 * not sent, a tool output, a delegated message, or a question reply. The App
 * passes `firstUser = true` for the first user item, which lets tool output
 * and delegated messages show as a bubble. */
export function userMessageRole(item: AppServerItem, firstUser = false): TurnDisplayRole {
  const steeringStatus = item.type === 'steeringUserMessage' || item.type === 'steering-user-message'
    ? item.status : item.steeringStatus;
  if (item.deliveryStatus === 'not-sent' || steeringStatus === 'pending' ||
      (!firstUser && (item.isToolOutput === true || item.codexDelegation != null)) ||
      item.questionReplies != null) {
    return 'keep';
  }
  return 'bubble';
}

/** Usao.$: whether a user prompt renders as a user bubble. Independent of
 * role: pending or retained prompts can still carry bubble metadata. Host
 * conversion also turns hook feedback and steering prompts into user-message. */
export function isUserBubbleItem(item: AppServerItem) {
  if (item.type !== 'userMessage' && item.type !== 'user-message' &&
      item.type !== 'steeringUserMessage' && item.type !== 'steering-user-message' &&
      item.type !== 'hookPrompt' && item.type !== 'hook-prompt') return false;
  return item.isToolOutput !== true && item.questionReplies == null;
}

/** Reasoning summary text; raw App Server reasoning stores lines in `summary`
 * and the host conversion joins them into the webview `content` field. */
export function reasoningText(item: AppServerItem) {
  if (Array.isArray(item.summary)) {
    const lines = item.summary.filter((line): line is string => typeof line === 'string' && line.length > 0);
    if (lines.length) return lines.join('\n');
  }
  if (typeof item.summary === 'string' && item.summary.trim()) return item.summary;
  if (typeof item.content === 'string' && item.content.trim()) return item.content;
  if (Array.isArray(item.content)) {
    return item.content.filter((part): part is string => typeof part === 'string').join('\n');
  }
  return textOf(item);
}

/** E1qr: reasoning rows only become readable commentary for settled preambles. */
function reasoningRole(item: AppServerItem): TurnDisplayRole {
  return item.presentation === 'preamble' && item.isTransient !== true && reasoningText(item).trim().length > 0
    ? 'commentary' : 'work';
}

function blockedClientMetadata(item: AppServerItem) {
  return Array.isArray(item.clientMetadata) && item.clientMetadata.some(part => record(part).blocked === true);
}

/** Assign the App's role to a raw protocol item before item-slot projection. */
export function appServerItemRole(item: AppServerItem, options: DisplayItemEntryOptions = {}): TurnDisplayRole {
  if (item.type === 'userMessage' || item.type === 'user-message') return userMessageRole(item, options.firstUser);
  if (item.type === 'hookPrompt' || item.type === 'hook-prompt') {
    // Host conversion maps non-empty hook feedback onto a user-message, so it
    // is a visible prompt bubble. Empty fragments never produce a row.
    return hookPromptText(item).trim() ? 'bubble' : 'keep';
  }
  if (item.type === 'steeringUserMessage' || item.type === 'steering-user-message') {
    // Host conversion maps steeringUserMessage onto user-message with
    // steeringStatus = item.status. Empty input never produces a visible row.
    if (!steeringText(item).trim()) return 'keep';
    return userMessageRole(item, options.firstUser);
  }
  if (item.type === 'contextCompaction' || item.type === 'context-compaction') {
    // E1qr.O maps context-compaction to work. It stays in the retained item
    // set for state reconciliation, but its transcript row is activity.
    return 'work';
  }
  if (item.type === 'sleep') {
    return isActiveScheduledSleep(item, options.nowMs) ? 'keep' : 'work';
  }
  if (item.type === 'reasoning' || item.type === 'dilReasoning' || item.type === 'dil-reasoning') {
    if (item.hasPersistentSkip === true) return 'keep';
    return item.type === 'reasoning' ? reasoningRole(item) : 'work';
  }
  if (appServerRetainedItemTypes.has(item.type)) return 'keep';
  switch (item.type) {
    case 'agentMessage':
    case 'assistant-message': {
      const raw = textOf(item);
      if (item.renderAsSpokenReplyBubble === true) return 'keep';
      const persistent = persistentAgentMessage(item);
      // Host eI keeps an empty commentary message so it never becomes a
      // pending-answer placeholder; Webview fceG.J alone would call it work.
      if (!persistent && item.phase === 'commentary' && !raw.trim() && !hasStructuredOutput(item)) return 'keep';
      const role = classifyAgentMessageRole({
        content: raw,
        phase: typeof item.phase === 'string' ? item.phase as MessagePhase : null,
        persistent,
        hasStructuredOutput: hasStructuredOutput(item),
      });
      if (role === 'work' && blockedClientMetadata(item)) return 'keep';
      // Normalization only decides display/hidden, except when the raw text
      // consists solely of transport markup or a silent automation marker:
      // that must not invent a readable final reply.
      if (role !== 'work') {
        const normalized = normalizedAgentMessage(item, options);
        if (normalized.hidden) return 'work';
        if (!normalizedAssistantText(normalized).trim() && !hasStructuredOutput(item)) return 'work';
      }
      return role;
    }
    case 'commandExecution':
    case 'exec':
      // E1qr.O: protocol commandExecution maps to exec and is always work;
      // running state is carried by the WSJu runningWork flag, not the role.
      return 'work';
    case 'userInputResponse':
    case 'user-input-response':
      // E1qr.O has no special case: user-input-response defaults to keep and
      // transcriptItemRole (Usao.k) folds completed responses into work.
      return 'keep';
    case 'dynamicToolCall':
    case 'dynamic-tool-call':
      // E1qr.O has no dynamic-tool-call branch; transcriptItemRole keeps only
      // persistent tools and folds the rest into work.
      return 'keep';
    case 'mcpToolCall':
    case 'mcp-tool-call':
      return keepsMcpItem(item) ? 'keep' : 'work';
    case 'functionCallOutput':
    case 'function-call-output':
      return 'keep';
    case 'fileChange':
    case 'patch':
    case 'webSearch':
    case 'web-search':
      return 'work';
    case 'chatgpt-python-execution':
    case 'pythonExecution':
    case 'python-execution':
      // E1qr.O: python executions are work until they carry image output.
      return Array.isArray(item.images) && item.images.length > 0 ? 'keep' : 'work';
    case 'imageView':
    case 'image-view':
    case 'collabAgentToolCall':
    case 'multi-agent-action':
    case 'subAgentActivity':
    case 'subagent-activity':
      // E1qr.O defaults these webview items to keep; transcriptItemRole
      // (Usao.k) folds completed rows into work.
      return 'keep';
    default:
      return 'keep';
  }
}

/** Assign the role used by the transcript projection. This is the same
 * E1qr.O role classification as the App: retained markers such as `steered`
 * stay `keep` and are not user bubbles. */
export function displayItemRole(item: AppServerItem, options: DisplayItemEntryOptions = {}): TurnDisplayRole {
  return appServerItemRole(item, options);
}

export function isDisplayAnswer(item: AppServerItem) {
  return (item.type === 'agentMessage' || item.type === 'assistant-message') &&
    (item.phase == null || item.phase === 'final_answer') && item.delivery == null;
}

export function isDisplayBubble(item: AppServerItem) {
  return displayItemRole(item) === 'bubble';
}

/** fceG fold rule: only work and folded replies are activity; retained
 * (`keep`) entries never fold into Work. */
export function isDisplayActivity(item: AppServerItem, options: DisplayItemEntryOptions = {}) {
  const role = displayItemRole(item, options);
  return role === 'work' || role === 'commentary';
}

export function isDisplayCommentary(item: AppServerItem) {
  return item.type === 'agentMessage' && displayItemRole(item) === 'commentary';
}

export function hasDisplayContent(item: AppServerItem) {
  return textOf(item).trim().length > 0 || hasStructuredOutput(item);
}

/** KCMt.K: index of the last item that can still be streaming. */
export function streamingTailIndex(items: readonly AppServerItem[], includeAsync = true) {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (!item) continue;
    if (!includeAsync && item.type === 'agentMessage' && item.delivery === 'async') continue;
    if (item.type === 'userMessage' || item.type === 'hookPrompt' || item.type === 'steeringUserMessage' || item.type === 'steered') continue;
    return index;
  }
  return -1;
}

export function itemDisplayText(item: AppServerItem, options: DisplayItemEntryOptions & { isStreaming?: boolean }, _role: TurnDisplayRole) {
  if (item.type !== 'agentMessage' && item.type !== 'assistant-message') {
    if (item.type === 'steeringUserMessage') return steeringText(item);
    if (item.type === 'hookPrompt') return hookPromptText(item);
    if (item.type === 'userMessage') {
      const content = item.content;
      if (typeof item.text === 'string') return item.text;
      if (typeof item.prompt === 'string') return item.prompt;
      if (Array.isArray(content)) {
        return content.map(part => record(part).type === 'text' ? String(record(part).text ?? '') : '').join('');
      }
      return '';
    }
    return textOf(item);
  }
  const normalized = normalizedAgentMessage(item, options);
  if (normalized.hidden) return '';
  return normalizedAssistantText(normalized);
}

/** Host conversion maps process MCP calls into command rows. */
export function isProcessMcpTool(item: AppServerItem) {
  if (item.type !== 'mcpToolCall') return false;
  const tool = typeof item.tool === 'string' ? item.tool : '';
  const action = record(item.appContext).actionName;
  const name = (typeof action === 'string' && action ? action : tool).split('.').at(-1);
  return name === 'process_start' || name === 'process_read';
}

export function completedEmptyCommentary(item: AppServerItem, options: DisplayItemEntryOptions) {
  if (options.turnStatus !== 'completed') return false;
  return item.type === 'agentMessage' && item.phase === 'commentary' && item.delivery == null &&
    item.questions == null && item.moderation == null && item.memoryCitation == null && !textOf(item).trim();
}

/**
 * Project raw protocol items into the App's item-slot model. A user bubble
 * starts a new slice. Within a slice only the latest readable reply remains
 * top-level; earlier replies and work fold into the activity section.
 */
export function displayItemEntries(rawItems: readonly AppServerItem[], options: DisplayItemEntryOptions = {}): DisplayItemEntry[] {
  const items = projectHostItems(rawItems);
  const entries: DisplayItemEntry[] = [];
  const baseOptions: DisplayItemEntryOptions = options.hasBrowserActivity === undefined
    ? { ...options, hasBrowserActivity: hasBrowserToolActivity(items) }
    : options;
  const tail = baseOptions.streaming ? streamingTailIndex(items) : -1;
  let sliceIndex = -1;
  let readableEntryIndex: number | undefined;
  let sliceHasReadable = false;
  let userIndex = -1;
  for (const [index, item] of items.entries()) {
    if (item.type === 'userMessage' || item.type === 'steeringUserMessage') userIndex++;
    const itemOptions: DisplayItemEntryOptions & { isStreaming?: boolean } = {
      ...baseOptions,
      firstUser: userIndex === 0,
      isStreaming: baseOptions.streaming === true && index === tail && item.type === 'agentMessage' && item.completedAtMs == null,
    };
    const role = displayItemRole(item, itemOptions);
    if (role === 'bubble') {
      sliceIndex++;
      readableEntryIndex = undefined;
      sliceHasReadable = false;
      const displayText = itemDisplayText(item, itemOptions, role);
      entries.push({ index, item, role, layout: 'start-slice', sliceIndex, displayText, hidden: false });
      continue;
    }
    if (sliceIndex < 0) sliceIndex = 0;
    const normalized = item.type === 'agentMessage' || item.type === 'assistant-message'
      ? normalizedAgentMessage(item, itemOptions) : undefined;
    const rawDisplayText = normalized
      ? (normalized.hidden ? '' : normalizedAssistantText(normalized))
      : itemDisplayText(item, itemOptions, role);
    const hidden = completedEmptyCommentary(item, baseOptions) ||
      (item.type === 'agentMessage' && role === 'keep' && !persistentAgentMessage(item)) ||
      (item.type === 'hookPrompt' && !hookPromptText(item).trim()) ||
      (normalized?.isSkippedCompletion === true) ||
      (normalized?.structuredOutput?.decision === 'DONT_NOTIFY' && !rawDisplayText.trim());
    const displayText = hidden ? '' : rawDisplayText;
    // fceG.O / fceG.k: only the newest readable reply of a slice stays
    // top-level; earlier replies and work fold into the Work section.
    const layout: TurnDisplayLayout = hidden || role === 'keep'
      ? 'keep'
      : displayLayoutForRole(role, sliceHasReadable);
    if (layout === 'start-slice') {
      readableEntryIndex = undefined;
      sliceHasReadable = false;
    } else if (layout === 'readable-reply') {
      if (readableEntryIndex !== undefined) entries[readableEntryIndex]!.layout = 'fold';
      readableEntryIndex = entries.length;
      sliceHasReadable = true;
    }
    entries.push({ index, item, role, layout, sliceIndex, displayText, hidden });
  }
  return entries;
}

export function displaySlices(items: readonly AppServerItem[], options: DisplayItemEntryOptions = {}): DisplaySlice[] {
  const slices: DisplaySlice[] = [];
  for (const entry of displayItemEntries(items, options)) {
    let slice = slices[entry.sliceIndex];
    if (!slice) { slice = { index: entry.sliceIndex, entries: [] }; slices[entry.sliceIndex] = slice; }
    slice.entries.push(entry);
  }
  return slices.filter((slice): slice is DisplaySlice => !!slice);
}

export function isDisplayReadableReply(entry: Pick<DisplayItemEntry, 'layout' | 'item' | 'displayText'> & { displayText?: string }) {
  if (entry.layout !== 'readable-reply' || (entry.item.type !== 'agentMessage' && entry.item.type !== 'assistant-message')) return false;
  const text = entry.displayText ?? textOf(entry.item);
  return text.trim().length > 0;
}

/** fceG.k: item ids folded into Work for the given ordered roles. A row with
 * `startsSlice` behaves like a bubble boundary even when its role is retained
 * (for example hook feedback, which the App converts to a user message). */
export function foldedItemIds(rows: readonly { key: string; role: TurnDisplayRole; startsSlice?: boolean }[]) {
  const folded = new Set<string>();
  const lastReadableBySlice = new Map<number, string>();
  let slice = 0;
  for (const row of rows) {
    if (row.role === 'bubble' || row.startsSlice) { slice++; continue; }
    const layout = displayLayoutForRole(row.role, lastReadableBySlice.has(slice));
    if (layout === 'start-slice') slice++;
    else if (layout === 'readable-reply') {
      lastReadableBySlice.set(slice, row.key);
      folded.add(row.key);
    } else if (layout === 'fold') folded.add(row.key);
  }
  for (const key of lastReadableBySlice.values()) folded.delete(key);
  return folded;
}

/** Semantic spacing tokens matching 628973's b()/W(): hidden regions contribute nothing. */
export function transcriptSpacing(previous: DisplayItemEntry | undefined, current: DisplayItemEntry): TranscriptSpacing | undefined {
  if (current.hidden) return;
  if (current.layout === 'fold') return 'activity';
  if (!previous || previous.hidden) return;
  if (previous.role === 'bubble' && current.role === 'bubble') return 'compact';
  if (previous.role === 'bubble' && (current.role === 'work' || current.role === 'commentary')) return 'activity';
  return 'item';
}
