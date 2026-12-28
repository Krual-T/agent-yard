import type { AppServerItem, MessagePhase } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import {
  classifyAgentMessageRole, completedEmptyCommentary, displayItemRole, displayLayoutForRole, foldedItemIds,
  hasBrowserToolActivity, hasStructuredOutput, hookPromptText, isDroppedTranscriptActivityItem, isProcessMcpTool,
  isUserBubbleItem, itemDisplayText, normalizedAgentMessage, persistentAgentMessage, streamingTailIndex, textOf,
  transcriptItemRole,
  type DisplayItemEntryOptions, type TurnDisplayLayout, type TurnDisplayRole,
} from './turn-display-model.ts';
import { normalizedAssistantText } from './message-normalization.ts';
import { latestTodoListItem, turnPlanFromTodoItem } from './turn-state-events.ts';
import { projectHostItems } from './host-item-projection.ts';
import { activityForItem, type TranscriptActivityStatus } from './activity-status.ts';
export { transcriptActivityLabel, type TranscriptActivityStatus } from './activity-status.ts';

/**
 * Port of the pinned Codex App transcript pipeline (26.1212.32238):
 *
 *   raw items ──▶ rows (role + flags)      [eI / eE / E1qr / Usao]
 *            ──▶ layout + folded ids        [fceG.O / fceG.k]
 *            ──▶ response / activity        [WSJu.T / W4He.U / W4He.v]
 *            ──▶ collapsed rows (recap)     [Z8hx.Z]
 *            ──▶ entries + sections         [Z8hx.x / Usao.b / Usao.W]
 *
 * The App keeps rows in their original order and only tags rows that belong to
 * a disclosure section. Working turns collapse only `work` rows; finished and
 * answering turns also collapse superseded readable replies. Only a finished
 * segment whose last folded row follows a final merges the folded rows to the
 * first folded position.
 */

export type TurnPhase = 'working' | 'answering' | 'finished' | 'interrupted';

function findLastRow<T>(items: readonly T[], predicate: (item: T) => boolean): T | undefined {
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index]!;
    if (predicate(item)) return item;
  }
  return undefined;
}

function findLastRowIndex<T>(items: readonly T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index--) {
    if (predicate(items[index]!)) return index;
  }
  return -1;
}

function findLastRowEntry<T extends { kind: string }>(
  entries: readonly T[], predicate: (entry: T) => boolean,
): (T & { kind: 'row' }) | undefined {
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    if (entry.kind === 'row' && predicate(entry)) return entry as T & { kind: 'row' };
  }
  return undefined;
}

export interface TranscriptRecap {
  kind: 'collapse' | 'inline';
  key: string;
  persistedCollapsed?: boolean;
  label?: string;
  description?: string;
  headerAction?: unknown;
}

export type TurnRegionStatus = 'inline' | {
  kind: 'delegate' | 'message' | 'awaiting-fallback' | (string & {});
  text?: string;
  content?: unknown;
};

export interface TurnTranscriptRow {
  key: string;
  role: TurnDisplayRole;
  item: AppServerItem;
  displayText: string;
  /** Item-level hidden state (empty input, skipped completion, DONT_NOTIFY). */
  hidden: boolean;
  /** User prompt that has not been admitted yet. */
  preparing: boolean;
  /** Empty assistant placeholder while a turn is running. */
  pendingAnswer: boolean;
  /** Empty row that only marks a position, without visible content. */
  boundaryOnly: boolean;
  /** Persistent tool output that may anchor a collapsed segment. */
  completedToolOutput: boolean;
  canOwnLatestTurnFollowContent: boolean;
  /** Row rendered as a user bubble, including retained steered prompts. */
  userBubble: boolean;
  /** Slice boundary even when the row itself is not visible (hook feedback). */
  startsSlice: boolean;
  /** Original position among the turn items. */
  sourceIndex: number;
  /** WSJu.T flags derived from the raw item. */
  streamingCommentary: boolean;
  commandRow: boolean;
  runningWork: boolean;
  compacting: boolean;
  acceptsDirection: boolean;
  ownsActivityGroup: boolean;
  regionStatus?: TurnRegionStatus;
  recap?: TranscriptRecap;
  activity?: TranscriptActivityStatus;
  initiallyExpanded?: boolean;
  preserveIdentity?: boolean;
}

/** Usao.L: map backend turn status to the App's finished/interrupted state. */
export function turnPhase(status: string | undefined, answering: boolean): TurnPhase {
  if (status === 'interrupted' || status === 'cancelled') return 'interrupted';
  if (status === 'completed' || status === 'complete' || status === 'failed') return 'finished';
  return answering ? 'answering' : 'working';
}

/** Usao.S: while a turn is working, deferred recap sections render inline
 * whenever there is live activity in the turn. */
export function turnDefersRecaps(phase: TurnPhase, rows: readonly TurnTranscriptRow[]): boolean {
  if (phase !== 'working') return false;
  let beforeActivity = true;
  let activity = false;
  for (const row of rows) {
    if (row.hidden || row.pendingAnswer || row.preparing) continue;
    if (!row.boundaryOnly && row.role === 'final') return false;
    if (!(beforeActivity && row.role === 'bubble')) {
      beforeActivity = false;
      if (row.role !== 'work' || row.ownsActivityGroup || row.regionStatus != null || row.recap?.kind === 'inline') {
        activity = true;
      }
    }
  }
  return activity;
}

/** fceG.k: keys folded into Work for the ordered roles of one turn. */
export function foldedRowKeys(rows: readonly { key: string; role: TurnDisplayRole; startsSlice?: boolean }[]) {
  return foldedItemIds(rows);
}

function isVisibleRow(row: TurnTranscriptRow) {
  return !row.hidden && !row.preparing && !row.pendingAnswer && !row.boundaryOnly;
}

function isJoinableRow(row: TurnTranscriptRow) {
  return isVisibleRow(row) && (row.role === 'final' || row.completedToolOutput);
}

function isBubbleRow(row: TurnTranscriptRow) {
  return row.role === 'bubble' || row.userBubble;
}

function isRunningStatus(item: AppServerItem) {
  return item.status === 'inProgress' || item.status === 'running';
}

/** Host conversion marks every webview item with a `completed` flag. Yard
 * keeps raw App Server items, so derive the same flag: explicit values win,
 * tool statuses win when present, and the last non-user item of a live turn
 * is the only index-based incomplete item. */
export function itemCompleted(item: AppServerItem, sourceIndex: number, liveTailIndex: number, streaming: boolean) {
  if (item.completed === true) return true;
  if (item.completed === false) return false;
  if (item.completedAtMs != null) return true;
  if (!streaming) return true;
  if (isRunningStatus(item)) return false;
  if (item.status != null && item.status !== 'inProgress' && item.status !== 'running') return true;
  if (item.type === 'contextCompaction' || item.type === 'context-compaction') return true;
  return sourceIndex !== liveTailIndex;
}

const runningWorkExcluded = new Set([
  'autoReviewInterruptionWarning', 'auto-review-interruption-warning',
  'automationUpdate', 'automation-update', 'browserCard', 'browser-card',
  'externalEvent', 'external-event', 'forkedFromConversation', 'forked-from-conversation',
  'generated-image', 'imageGeneration', 'dotForward', 'dot-forward', 'historyGap', 'history-gap',
  'imageView', 'image-view', 'modelChanged', 'model-changed', 'modelRerouted', 'model-rerouted',
  'personalityChanged', 'personality-changed', 'planImplementation', 'plan-implementation',
  'realtimeTranscript', 'realtime-transcript', 'remoteTaskCreated', 'remote-task-created',
  'steered', 'streamError', 'stream-error', 'strictReviewNotice', 'strict-review-notice',
  'systemError', 'system-error', 'turnDiff', 'turn-diff', 'userMessage', 'user-message',
  'steeringUserMessage', 'steering-user-message', 'hookPrompt', 'hook-prompt',
  'functionCallOutput', 'function-call-output', 'workedFor', 'worked-for',
  'worktreeInit', 'worktree-init',
]);

const runningWorkCompleted = new Set([
  'agentMessage', 'assistant-message', 'chatgpt-python-execution', 'pythonExecution', 'python-execution',
  'dilReasoning', 'dil-reasoning',
  'dynamicToolCall', 'dynamic-tool-call', 'mcpServerElicitation', 'mcp-server-elicitation',
  'mcpToolCall', 'mcp-tool-call', 'permissionRequest', 'permission-request',
  'plan', 'proposed-plan', 'reasoning', 'userInputResponse', 'user-input-response',
  'userInput', 'webSearch', 'web-search',
]);

/** bRxs.X: a subagent row is active while its attached group (or itself)
 * contains an in-progress multi-agent action. */
function isSubagentRunning(item: AppServerItem) {
  const group = Array.isArray(item.subagentGroup) ? item.subagentGroup : [item];
  return group.some(member => {
    const type = record(member).type;
    return (type === 'multi-agent-action' || type === 'collabAgentToolCall') &&
      record(member).status === 'inProgress';
  });
}

/** eCUJ.X: whether an item is still running work. */
export function isRunningWorkItem(item: AppServerItem, sourceIndex: number, liveTailIndex: number, streaming: boolean) {
  if (runningWorkExcluded.has(item.type)) return false;
  if (runningWorkCompleted.has(item.type)) return !itemCompleted(item, sourceIndex, liveTailIndex, streaming);
  switch (item.type) {
    case 'commandExecution':
    case 'exec':
      // eCUJ.X + I3PO.r: an interrupted command never counts as running work.
      if (item.status === 'interrupted') return false;
      return isRunningStatus(item) || (item.status == null && !itemCompleted(item, sourceIndex, liveTailIndex, streaming));
    case 'fileChange':
      return item.status == null || item.status === 'inProgress';
    case 'patch':
      return item.success == null;
    case 'contextCompaction':
    case 'context-compaction':
      return item.status === 'inProgress' || (item.status == null && !itemCompleted(item, sourceIndex, liveTailIndex, streaming));
    case 'sleep':
      return isRunningStatus(item);
    case 'automaticApprovalReview':
    case 'automatic-approval-review':
      return item.status === 'inProgress';
    case 'collabAgentToolCall':
    case 'multi-agent-action':
    case 'subAgentActivity':
    case 'subagent-activity':
      return isSubagentRunning(item);
    case 'todo-list':
    case 'todoList':
      return Array.isArray(item.plan) && item.plan.some(step => record(step).status !== 'completed');
    default:
      return false;
  }
}

/** Translate raw items into the App's transcript rows without applying any
 * collapse, so layout and phase decisions see the original positions. */
export function buildTurnTranscriptRows(items: readonly AppServerItem[], options: DisplayItemEntryOptions = {}): TurnTranscriptRow[] {
  const nowMs = options.nowMs ?? Date.now();
  const baseOptions: DisplayItemEntryOptions = options.hasBrowserActivity === undefined
    ? { ...options, nowMs, hasBrowserActivity: hasBrowserToolActivity(items) }
    : { ...options, nowMs };
  const streaming = baseOptions.streaming === true;
  const liveTailIndex = streaming ? streamingTailIndex(items) : -1;
  const agentTailIndex = streaming ? streamingTailIndex(items, false) : -1;
  const turnStatus = baseOptions.turnStatus ?? (streaming ? 'inProgress' : 'completed');
  const isTurnInProgress = !['completed', 'complete', 'failed', 'interrupted', 'cancelled'].includes(turnStatus);
  // Usao.k: the second role pass needs the turn's following answer and the
  // last completed final answer so live work after it stays in place.
  const followingAnswer = currentAssistantMessage(items);
  const followingRole = followingAnswer && (followingAnswer.type === 'agentMessage' || followingAnswer.type === 'assistant-message')
    ? classifyAgentMessageRole({
        content: textOf(followingAnswer),
        phase: typeof followingAnswer.phase === 'string' ? followingAnswer.phase as MessagePhase : null,
        persistent: followingAnswer.delivery === 'async' || followingAnswer.requestUserInputAsync != null,
        hasStructuredOutput: hasStructuredOutput(followingAnswer),
      })
    : undefined;
  let lastCompletedFinalIndex = -1;
  if (followingRole === 'final') {
    lastCompletedFinalIndex = items.length;
  } else {
    for (let index = items.length - 1; index >= 0; index--) {
      const candidate = items[index]!;
      if ((candidate.type === 'agentMessage' || candidate.type === 'assistant-message') &&
          isCompletedFinalAnswer(candidate, itemCompleted(candidate, index, liveTailIndex, streaming))) {
        lastCompletedFinalIndex = index;
        break;
      }
    }
  }
  const rows: TurnTranscriptRow[] = [];
  let userIndex = -1;
  for (const [sourceIndex, item] of items.entries()) {
    if (item.type === 'userMessage' || item.type === 'steeringUserMessage' ||
        item.type === 'user-message' || item.type === 'steering-user-message') userIndex++;
    const itemOptions: DisplayItemEntryOptions & { isStreaming?: boolean } = {
      ...baseOptions,
      firstUser: userIndex === 0,
      isStreaming: streaming && sourceIndex === agentTailIndex && item.type === 'agentMessage' && item.completedAtMs == null,
    };
    const baseRow = {
      key: item.id,
      item,
      sourceIndex,
      hidden: false,
      preparing: item.preparing === true,
      pendingAnswer: false,
      boundaryOnly: item.boundaryOnly === true,
      completedToolOutput: item.completedToolOutput === true,
      canOwnLatestTurnFollowContent: item.canOwnLatestTurnFollowContent !== false,
      userBubble: false,
      startsSlice: false,
      streamingCommentary: false,
      commandRow: false,
      runningWork: false,
      compacting: false,
      acceptsDirection: item.acceptsDirection === true,
      ownsActivityGroup: item.ownsActivityGroup === true,
      regionStatus: item.regionStatus as TurnRegionStatus | undefined,
      initiallyExpanded: item.initiallyExpanded === true ? true : undefined,
      preserveIdentity: item.preserveIdentity === true ? true : undefined,
    };
    if (item.type === 'hookPrompt') {
      // Host conversion turns non-empty hook feedback into a user-message.
      const hookText = hookPromptText(item);
      if (!hookText.trim()) continue;
      rows.push({
        ...baseRow, role: 'bubble', displayText: hookText, hidden: false,
        userBubble: true, startsSlice: true,
      });
      continue;
    }
    const completed = itemCompleted(item, sourceIndex, liveTailIndex, streaming);
    const baseRole = displayItemRole(item, itemOptions);
    const role = transcriptItemRole(item, {
      baseRole,
      completed,
      isTurnInProgress,
      afterFinishedFinal: lastCompletedFinalIndex >= 0 && sourceIndex > lastCompletedFinalIndex,
      nowMs,
    });
    const normalized = item.type === 'agentMessage' || item.type === 'assistant-message'
      ? normalizedAgentMessage(item, itemOptions) : undefined;
    const rawDisplayText = normalized
      ? (normalized.hidden ? '' : normalizedAssistantText(normalized))
      : itemDisplayText(item, itemOptions, role);
    const hidden = completedEmptyCommentary(item, baseOptions) ||
      (item.type === 'agentMessage' && role === 'keep' && !persistentAgentMessage(item)) ||
      isDroppedTranscriptActivityItem(item, completed) ||
      (normalized?.isSkippedCompletion === true) ||
      (normalized?.structuredOutput?.decision === 'DONT_NOTIFY' && !rawDisplayText.trim());
    const displayText = hidden ? '' : rawDisplayText;
    const preparing = item.preparing === true;
    // WSJu.T row contract: any assistant message classified as work is the
    // pending-answer placeholder, except the preparing user placeholder.
    const pendingAnswer = (item.type === 'agentMessage' || item.type === 'assistant-message') && role === 'work' && !preparing;
    const compacting = (item.type === 'contextCompaction' || item.type === 'context-compaction') &&
      (item.completed === false || item.status === 'inProgress');
    const commandRow = role === 'work' && (item.type === 'commandExecution' || item.type === 'exec' || isProcessMcpTool(item));
    const runningWork = isRunningWorkItem(item, sourceIndex, liveTailIndex, streaming);
    // Yard projects raw work items without the App's I3PO live-group wrapper
    // that tags `ownsActivityGroup`, so any visible non-placeholder work row
    // owns a live activity group for Usao.S recap deferral.
    const ownsActivityGroup = baseRow.ownsActivityGroup || (!hidden && !pendingAnswer && !baseRow.boundaryOnly && role === 'work');
    const activity = activityForItem(item, { running: runningWork, completed, commandRow }, baseOptions.locale);
    rows.push({
      ...baseRow,
      role,
      displayText,
      hidden,
      pendingAnswer,
      userBubble: isUserBubbleItem(item) || item.userBubble === true,
      startsSlice: role === 'bubble',
      streamingCommentary: role === 'commentary' && (item.type === 'agentMessage' || item.type === 'assistant-message') && !completed,
      // I3PO.T: a work command row contains exec or a process MCP tool.
      commandRow,
      runningWork,
      compacting,
      acceptsDirection: baseRow.acceptsDirection || (runningWork && role === 'work'),
      ownsActivityGroup,
      ...(activity ? { activity } : {}),
    });
  }
  return rows;
}

/** MJjm's `r` table: item types whose presence clears the current assistant
 * response (`!0 !== r[type]` in the App). Types not listed keep the current
 * response, including todo-list, subagent-activity and user-input-response. */
const clearsCurrentAssistant = new Set([
  'automationUpdate', 'automation-update', 'automation_update',
  'contextCompaction', 'context-compaction',
  'dilReasoning', 'dil-reasoning',
  'dynamicToolCall', 'dynamic-tool-call',
  'commandExecution', 'exec',
  'imageView', 'image-view',
  'mcpToolCall', 'mcp-tool-call',
  'collabAgentToolCall', 'multi-agent-action',
  'fileChange', 'patch',
  'plan', 'proposed-plan',
  'reasoning',
  'webSearch', 'web-search',
]);

/** MJjm.s: the item occupies the assistant final-answer slot. */
function isFinalAnswerPhase(item: AppServerItem) {
  return (item.type === 'agentMessage' || item.type === 'assistant-message') && item.phase === 'final_answer' &&
    item.delivery !== 'async' && item.requestUserInputAsync == null;
}

/** MJjm.r: a completed final answer with visible content or structured output. */
function isCompletedFinalAnswer(item: AppServerItem, completed: boolean) {
  return completed && isFinalAnswerPhase(item) &&
    (textOf(item).trim().length > 0 || hasStructuredOutput(item));
}

/** Host h2n: only delegation and automation tool outputs become user-visible
 * user-messages; the rest of the functionCallOutput rows are filtered out
 * before the webview transcript runs. */
function isUserVisibleFunctionCallOutput(item: AppServerItem) {
  if (typeof item.output !== 'string') return false;
  const output = item.output;
  const name = typeof item.name === 'string' ? item.name : '';
  const namespace = typeof item.namespace === 'string' ? item.namespace : '';
  if ((namespace === 'codex_app' && ['create_thread', 'send_message_to_thread', 'handoff_thread'].includes(name)) ||
      (namespace === 'cloud_threads' && name === 'send_message')) {
    const trimmed = output.trim();
    return trimmed.startsWith('<codex_delegation>') && trimmed.endsWith('</codex_delegation>') &&
      /<source_thread_id>[\s\S]*?<\/source_thread_id>/i.test(trimmed) && /<input>[\s\S]*?<\/input>/i.test(trimmed);
  }
  if (namespace === 'codex_app' && name === 'automation_update') {
    return output.startsWith('Automation: ') && output.includes('\nAutomation ID: ');
  }
  return false;
}

type UserMessageState = 'ignored' | 'pending' | 'received';

function userMessageState(item: AppServerItem, pendingSteering: Set<string>): UserMessageState {
  const steering = item.type === 'steeringUserMessage' || item.type === 'steering-user-message';
  const deliveryStatus = item.deliveryStatus;
  const steeringStatus = steering ? item.status : item.steeringStatus;
  const searchItemId = steering ? (item.serverUserMessageId ?? item.id) : item.searchItemId;
  // MJjm.d registers the pending steering id before deciding the state, so a
  // later `steered` acknowledgement can consume it even after `not-sent`.
  if (steeringStatus != null && searchItemId != null) pendingSteering.add(String(searchItemId));
  if (deliveryStatus === 'not-sent') return 'ignored';
  if (item.codexDelegation != null) return 'ignored';
  if (steeringStatus != null) {
    const hasBookmark = steering ? true : 'bookmarkItemId' in item;
    const bookmarkItemId = steering ? (item.serverUserMessageId ?? null) : item.bookmarkItemId;
    if (steeringStatus === 'pending' || (hasBookmark && bookmarkItemId == null)) return 'pending';
  }
  return 'received';
}

/** MJjm.d: the App's current assistant response. It only stays current while
 * it is a final answer and no later user/persistent item supersedes it. */
export function currentAssistantMessage(items: readonly AppServerItem[]): AppServerItem | undefined {
  let current: AppServerItem | undefined;
  const pendingSteering = new Set<string>();
  for (const item of items) {
    if (item.type === 'agentMessage' || item.type === 'assistant-message') {
      current = isFinalAnswerPhase(item) ? item : undefined;
    } else if (item.type === 'userMessage' || item.type === 'user-message' ||
               item.type === 'steeringUserMessage' || item.type === 'steering-user-message') {
      const state = userMessageState(item, pendingSteering);
      if (state === 'pending') return undefined;
      if (state === 'received') current = undefined;
    } else if (item.type === 'hookPrompt' || item.type === 'hook-prompt') {
      // Host conversion only emits a user-message for non-empty hook feedback.
      if (hookPromptText(item).trim()) current = undefined;
    } else if (item.type === 'functionCallOutput' || item.type === 'function-call-output') {
      if (isUserVisibleFunctionCallOutput(item)) current = undefined;
    } else if (item.type === 'steered') {
      if (!pendingSteering.delete(item.id)) current = undefined;
    } else if (item.type === 'realtime-transcript' || item.type === 'realtimeTranscript') {
      const entries = Array.isArray(item.entries) ? item.entries : [];
      if (entries.some(entry => record(entry).role === 'user')) current = undefined;
    } else if (item.type === 'generated-image' || item.type === 'imageGeneration') {
      const failure = record(item.failure);
      if (!(failure.type === 'usageLimitExceeded' && failure.limitId === 'image_gen')) current = undefined;
    } else if (clearsCurrentAssistant.has(item.type)) current = undefined;
  }
  return current;
}

/** E1qr.s + MJjm.Y: a final answer is still streaming in this turn. */
export function hasAnsweringReply(items: readonly AppServerItem[], status: string | undefined): boolean {
  if (status === 'completed' || status === 'complete' || status === 'failed' ||
      status === 'interrupted' || status === 'cancelled') return false;
  const liveTailIndex = streamingTailIndex(items);
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index]!;
    if ((item.type === 'userMessage' || item.type === 'steeringUserMessage' || item.type === 'hookPrompt') &&
        displayItemRole(item) === 'bubble') return false;
    if (item.type === 'agentMessage' || item.type === 'assistant-message') {
      if (item.delivery === 'async' || item.requestUserInputAsync != null) continue;
      return classifyAgentMessageRole({
        content: itemDisplayText(item, { streaming: false }, 'final'),
        phase: typeof item.phase === 'string' ? item.phase as MessagePhase : null,
        persistent: false,
        hasStructuredOutput: hasStructuredOutput(item),
      }) === 'final';
    }
    if (item.type !== 'todo-list' && item.type !== 'todoList' &&
        isRunningWorkItem(item, index, liveTailIndex, true)) return false;
  }
  return false;
}

/** fceG.k readable reply keys: the last readable reply of each slice. */
function readableReplyKeys(rows: readonly TurnTranscriptRow[]) {
  const lastReadableBySlice = new Map<number, string>();
  let slice = 0;
  for (const row of rows) {
    if (row.hidden) continue;
    if (row.role === 'bubble' || row.startsSlice) { slice++; continue; }
    if (row.role === 'keep') continue;
    const hasReadable = lastReadableBySlice.has(slice);
    if (displayLayoutForRole(row.role, hasReadable) === 'readable-reply') lastReadableBySlice.set(slice, row.key);
  }
  return new Set(lastReadableBySlice.values());
}

export interface CollapseTranscriptOptions {
  phase: TurnPhase;
  canPresent?: boolean;
  onDisclosure?: (key: string, joinedKeys: readonly string[]) => { persistedCollapsed?: boolean } | undefined;
}

/** Z8hx.Z: assign recaps and decide whether collapsed rows move to the first
 * collapsed position. Rows that stay readable keep their original position. */
export function collapseTranscriptRows(rows: readonly TurnTranscriptRow[], options: CollapseTranscriptOptions): TurnTranscriptRow[] {
  const { phase } = options;
  const isWorking = phase === 'working';
  const canPresent = options.canPresent === true;
  const visibleRows = rows.filter(isVisibleRow);
  const folded = foldedRowKeys(visibleRows.filter(row => row.recap == null));
  const lastJoinable = isWorking ? findLastRow(visibleRows, isJoinableRow) : undefined;

  const joinedKeys = new Set<string>();
  const savedRecaps = new Map<string, TranscriptRecap>();
  const recapSlices = new Set<string>();
  let sliceKey = 'initial';
  for (const row of visibleRows) {
    if (row.role === 'bubble') { sliceKey = row.key; joinedKeys.add(sliceKey); }
    else if (row.completedToolOutput) joinedKeys.add(row.key);
    if (row.recap?.kind === 'collapse') {
      savedRecaps.set(row.recap.key, row.recap);
      recapSlices.add(sliceKey);
    }
  }
  const hasSavedRecap = savedRecaps.size > 0;

  if (phase === 'interrupted' && !hasSavedRecap) return rows as TurnTranscriptRow[];

  const savedRecapList = [...savedRecaps.values()];
  const descriptions = savedRecapList.flatMap(recap => recap.description == null ? [] : [recap.description]);
  const metadata: Partial<TranscriptRecap> = savedRecapList.length > 1
    ? {
        description: descriptions.length ? descriptions.join(' ') : undefined,
        headerAction: savedRecapList.map(recap => recap.headerAction),
      }
    : {};
  if (recapSlices.size > 1) metadata.label = undefined;

  let sharedRecap: TranscriptRecap | undefined;

  function collapseSegment(segment: readonly TurnTranscriptRow[], workingSegment: boolean): TurnTranscriptRow[] {
    const existingRecap = findLastRow(segment, row => row.recap?.kind === 'collapse')?.recap;
    const toCollapse = segment.filter(row => isVisibleRow(row) && (
      row.recap?.kind === 'collapse' ||
      (phase !== 'interrupted' && folded.has(row.key) && (!workingSegment || row.role === 'work' || existingRecap != null))
    ));
    if (!toCollapse.length) return segment as TurnTranscriptRow[];

    const collapsedKeys = new Set(toCollapse.map(row => row.key));
    const lastCollapsed = findLastRowIndex(segment, row => collapsedKeys.has(row.key));
    const joined = segment.slice(0, lastCollapsed).filter(isJoinableRow).map(row => row.key);

    if (workingSegment && !existingRecap && toCollapse.length === 1) {
      const [only] = toCollapse;
      const persisted = options.onDisclosure?.(lastJoinable?.key ?? 'initial', lastJoinable ? joined : [...joinedKeys]);
      return segment.map(row => row === only ? {
        ...row,
        initiallyExpanded: persisted?.persistedCollapsed == null ? row.initiallyExpanded : !persisted.persistedCollapsed,
      } : row);
    }
    for (const key of joined) joinedKeys.add(key);
    if (workingSegment && lastJoinable) joinedKeys.add(lastJoinable.key);

    const attachRecap = !workingSegment || canPresent;
    if (attachRecap && !sharedRecap) {
      sharedRecap = {
        ...existingRecap,
        kind: 'collapse',
        key: 'initial',
        ...metadata,
        ...(toCollapse.some(row => row.initiallyExpanded) ? { persistedCollapsed: false } : {}),
      };
    }

    const lastVisible = findLastRow(segment, isVisibleRow);
    const firstFinal = segment.findIndex(row => row.role === 'final' && isVisibleRow(row));
    const reordered = !workingSegment && firstFinal >= 0 && lastCollapsed > firstFinal
      ? segment.flatMap(row => row === toCollapse[0] ? toCollapse : collapsedKeys.has(row.key) ? [] : [row])
      : segment;

    return reordered.map(row => {
      if (!collapsedKeys.has(row.key)) return row;
      const thinking = workingSegment && canPresent && row === lastVisible;
      return {
        ...row,
        recap: attachRecap ? sharedRecap : undefined,
        activity: row.activity ?? (thinking ? { kind: 'thinking' as const } : undefined),
      };
    });
  }

  const result: TurnTranscriptRow[] = [];
  let segment: TurnTranscriptRow[] = [];
  for (const row of rows) {
    if (row.preparing || row.pendingAnswer || (row.role !== 'bubble' && row !== lastJoinable)) {
      segment.push(row);
    } else {
      result.push(...collapseSegment(segment, false), row);
      segment = [];
    }
  }
  result.push(...collapseSegment(segment, isWorking));

  if (sharedRecap) {
    const persisted = options.onDisclosure?.('initial', [...joinedKeys]);
    if (persisted) sharedRecap.persistedCollapsed = persisted.persistedCollapsed ?? sharedRecap.persistedCollapsed;
  }
  return result;
}

export type TurnDisclosureState = { kind: 'inline' } | { kind: 'disclosure'; state: 'collapsed' | 'expanded' };

export type TurnTranscriptSection = TurnDisclosureState & {
  reserved?: boolean;
  recapSourceIndex?: number;
};

export interface TurnTranscriptHeaderEntry {
  kind: 'header';
  sectionKey: string;
  sourceIndex?: number;
}

export interface TurnTranscriptRowEntry {
  kind: 'row';
  row: TurnTranscriptRow;
  itemKey: string;
  role: TurnDisplayRole;
  sourceIndex?: number;
  sectionKey?: string;
  renderKey: string;
  hidden: boolean;
  parked: boolean;
  response?: TurnTranscriptResponse;
  inlineUserActions: boolean;
  spacing: 'item' | 'compact';
  ownsFollow?: boolean;
}

export type TurnTranscriptEntry = TurnTranscriptHeaderEntry | TurnTranscriptRowEntry;

export type TurnTranscriptResponse =
  | { kind: 'quiet'; inlineSource?: string }
  | { kind: 'answer'; source: string }
  | { kind: 'label'; source?: string; status?: unknown }
  | { kind: 'delegated'; source: string; content?: unknown };

export type TurnSectionPolicy = 'automatic' | 'prefer-open' | 'force-open';

export interface TurnTranscriptResponseOptions {
  compacting?: boolean;
  fallback?: unknown;
  direction?: unknown;
  opening?: unknown;
  previous?: { slice: string; source?: string; status?: unknown; after?: string } | undefined;
  elapsedWaitKey?: string;
}

export interface TranscriptResponseResult {
  slice: string;
  response: TurnTranscriptResponse;
  nextActivity?: { slice: string; source?: string; status?: unknown; after?: string };
  timer?: { key: string; delayMs: number };
}

function addDirection(status: TranscriptActivityStatus, direction: unknown): TranscriptActivityStatus {
  const label = typeof direction === 'string' ? direction : undefined;
  if (status.kind === 'tool-status') return { ...status, label, action: undefined, labelKey: `direction:${label ?? ''}`, labelPriority: 'direction', active: true };
  return { ...status, label, action: undefined, labelKey: `direction:${label ?? ''}`, labelPriority: 'direction' };
}

function waitResponse({ key, elapsedWaitKey, midTurn, role, previous, source, opening }: {
  key: string;
  elapsedWaitKey?: string;
  midTurn: boolean;
  role?: TurnDisplayRole;
  previous?: unknown;
  source?: string;
  opening?: unknown;
}): { response: TurnTranscriptResponse; timer: { key: string; delayMs: number } } {
  const timer = { key, delayMs: midTurn && role !== 'commentary' && role !== 'final' ? 5000 : 1000 };
  if (elapsedWaitKey === key) {
    return {
      timer,
      response: { kind: 'label', source, status: { kind: 'thinking', labelKey: midTurn ? 'mid-turn-thinking' : undefined } },
    };
  }
  if (previous != null) {
    const status = record(previous);
    return {
      timer,
      response: { kind: 'label', source, status: status.kind === 'live' ? { ...status, animateIcon: false } : previous },
    };
  }
  return {
    timer,
    response: opening != null ? { kind: 'label', status: opening } : { kind: 'quiet' },
  };
}

/** WSJu.T: compute the active tail response from rows and phase. This is the
 * single source of truth for whether a final answer becomes the tail and what
 * label the working state shows. */
export function transcriptResponse(
  rows: readonly TurnTranscriptRow[],
  phase: TurnPhase,
  options: TurnTranscriptResponseOptions = {},
): TranscriptResponseResult {
  const lastBubbleIndex = findLastRowIndex(rows, row => row.role === 'bubble' && !row.hidden);
  const slice = rows[lastBubbleIndex]?.key ?? 'initial';
  const { compacting, fallback, direction, opening, previous, elapsedWaitKey } = options;
  if (phase === 'working' && compacting) {
    return { slice, response: { kind: 'quiet', inlineSource: findLastRow(rows, row => row.compacting)?.key } };
  }

  const o = (row: TurnTranscriptRow) => !row.hidden && !row.pendingAnswer && !row.preparing;
  const a = (row: TurnTranscriptRow) => o(row) && (row.activity != null || row.role !== 'keep');
  const runningWork = (from: number) => rows.slice(from).some(row => row.runningWork);
  const lastIndex = findLastRowIndex(rows, o);
  const last = rows[lastIndex];
  const afterBubble = lastIndex > lastBubbleIndex ? last : undefined;

  let remembered: typeof previous;
  let previousAtTail: typeof previous;
  let standalone: typeof previous;
  if (previous?.slice !== slice) {
    remembered = undefined; previousAtTail = undefined; standalone = undefined;
  } else if ('after' in previous) {
    remembered = undefined; previousAtTail = undefined;
    standalone = previous.after === afterBubble?.key ? previous : undefined;
  } else {
    remembered = previous; standalone = undefined;
    previousAtTail = (!afterBubble?.commandRow || afterBubble.runningWork || afterBubble.activity || afterBubble.acceptsDirection) &&
      previous.source === last?.key ? previous : undefined;
  }

  const lastActive = findLastRow(rows, a);
  const scanRunningActivity = (from: number) => {
    for (let index = rows.length - 1; index >= from; index--) {
      const row = rows[index]!;
      if (row.role === 'commentary') break;
      if (row.commandRow && row.runningWork && row.activity) return row.activity;
    }
    return undefined;
  };

  type Decision =
    | TurnTranscriptResponse
    | { kind: 'background'; after: string; status: unknown }
    | { kind: 'wait' };

  let decision: Decision;
  if (phase !== 'working') {
    let found: TurnTranscriptResponse = { kind: 'quiet' };
    for (let index = rows.length - 1; index >= lastBubbleIndex + 1; index--) {
      const row = rows[index]!;
      if (row.role === 'final' && !row.hidden && !row.pendingAnswer && !row.preparing) {
        found = { kind: 'answer', source: row.key };
        break;
      }
    }
    decision = found;
  } else if (afterBubble?.regionStatus) {
    const status = afterBubble.regionStatus;
    if (status === 'inline') decision = { kind: 'quiet' };
    else if (status.kind === 'delegate') decision = { kind: 'delegated', source: afterBubble.key, content: status.content };
    else if (status.kind === 'message') decision = { kind: 'label', status: { kind: 'thinking', label: status.text } };
    else if (status.kind === 'awaiting-fallback') decision = { kind: 'wait' };
    else decision = { kind: 'quiet' };
  } else if (afterBubble?.activity) {
    const activity = afterBubble.activity as TranscriptActivityStatus;
    const immediate = activity.kind === 'live' && activity.labelPriority !== 'activity' ||
      activity.kind === 'tool-status' && activity.labelPriority === 'immediate';
    decision = {
      kind: 'label',
      source: afterBubble.key,
      status: afterBubble.acceptsDirection && direction != null && !immediate
        ? addDirection(activity, direction)
        : activity,
    };
  } else if (lastActive?.streamingCommentary || (
    afterBubble?.role === 'commentary' && (
      afterBubble.streamingCommentary === true ||
      (fallback !== 'delayed-thinking' && !runningWork(lastBubbleIndex + 1))))) {
    decision = { kind: 'quiet' };
  } else if (direction != null && (afterBubble?.acceptsDirection || fallback != null || rows.some(row => row.commandRow))) {
    const source = afterBubble?.acceptsDirection ? afterBubble.key : undefined;
    const prev = record(previousAtTail?.status);
    const status = source && prev.kind === 'live' ? { ...prev, animateIcon: false } : { kind: 'thinking' };
    decision = { kind: 'label', source, status: addDirection(status as TranscriptActivityStatus, direction) };
  } else {
    const activity = scanRunningActivity(afterBubble?.commandRow ? lastBubbleIndex + 1 : 0);
    if (activity && fallback != null && afterBubble != null) {
      const previousStatus = previousAtTail?.status;
      decision = afterBubble.commandRow && previousStatus != null
        ? {
            kind: 'label',
            source: afterBubble.key,
            status: record(previousStatus).kind === 'live'
              ? { ...record(previousStatus), animateIcon: false }
              : previousStatus,
          }
        : { kind: 'background', after: afterBubble.key, status: activity };
    } else if (fallback === 'delayed-thinking' && lastActive !== afterBubble && lastActive?.runningWork) {
      decision = { kind: 'quiet' };
    } else if (typeof fallback === 'string') {
      decision = { kind: 'wait' };
    } else if (fallback) {
      decision = { kind: 'label', status: fallback };
    } else {
      decision = { kind: 'quiet' };
    }
  }

  if (decision.kind === 'background') {
    return {
      slice,
      response: { kind: 'label', status: decision.status },
      nextActivity: standalone ?? { slice, after: decision.after },
    };
  }
  if (decision.kind === 'wait' && standalone) {
    return {
      slice,
      response: { kind: 'label', status: { kind: 'thinking', labelKey: 'mid-turn-thinking' } },
      nextActivity: standalone,
    };
  }
  const responseMatchesLast = decision.kind === 'label' && decision.source != null && decision.source === last?.key;
  const keepPrevious = remembered != null && (previousAtTail != null || last == null || last.role === 'bubble');
  let nextActivity = previous;
  if (responseMatchesLast && last?.activity && previousAtTail?.status !== last.activity) {
    nextActivity = { slice, source: last.key, status: last.activity };
  } else if (!(responseMatchesLast || (decision.kind === 'wait' && keepPrevious))) {
    nextActivity = undefined;
  }
  if (decision.kind !== 'wait') {
    return { slice, response: decision, nextActivity, timer: undefined };
  }

  const midTurn = remembered != null || (lastActive != null && lastActive.role !== 'bubble');
  const key = JSON.stringify([slice, lastActive?.key]);
  const waited = waitResponse({
    key,
    elapsedWaitKey,
    midTurn,
    role: lastActive?.role,
    previous: keepPrevious ? remembered?.status : undefined,
    source: previousAtTail?.source,
    opening: fallback === 'starting' ? opening : undefined,
  });
  return { slice, nextActivity, response: waited.response, timer: waited.timer };
}

export interface TurnTranscriptEntryOptions extends TurnTranscriptResponseOptions {
  phase: TurnPhase;
  continuationSection?: boolean | 'member';
  collapsed?: boolean;
  policy?: TurnSectionPolicy;
  preferences?: ReadonlyMap<string, boolean>;
  activityDetailsDeferred?: boolean;
  deferRecaps?: boolean;
  reserveBefore?: string;
  summarized?: boolean;
  response?: TurnTranscriptResponse;
  footer?: readonly TurnTranscriptRow[];
  neighbors?: { before?: string; after?: string };
  slice?: string;
}

export interface TurnTranscriptEntries {
  entries: TurnTranscriptEntry[];
  tail?: TurnTranscriptRowEntry;
  footer: TurnTranscriptRowEntry[];
  sections: Map<string, TurnTranscriptSection>;
}

const DISCLOSURE = 'disclosure';

function disclosureState(collapsed: boolean): TurnDisclosureState {
  return { kind: 'disclosure', state: collapsed ? 'collapsed' : 'expanded' };
}

/** Usao.W: saved recap disclosure state. */
function recapDisclosure(persistedCollapsed: boolean | undefined, preference: boolean | undefined, deferRecaps: boolean | undefined): TurnDisclosureState {
  if (deferRecaps) return { kind: 'inline' };
  return disclosureState(persistedCollapsed ?? preference ?? true);
}

/** Usao.b: the turn-level disclosure collapses only non-working turns with a fold. */
export function turnSectionDisclosure(
  phase: TurnPhase,
  hasFold: boolean,
  collapsed: boolean | undefined,
  policy: TurnSectionPolicy | undefined,
): TurnDisclosureState {
  if (hasFold && policy !== 'force-open' && phase !== 'working' && phase !== 'interrupted') {
    return disclosureState(collapsed ?? policy === 'automatic');
  }
  return { kind: 'inline' };
}

/** Usao._: a section hides its rows only when it is a collapsed disclosure. */
export function sectionCollapsed(sections: ReadonlyMap<string, TurnTranscriptSection>, sectionKey: string | undefined) {
  if (sectionKey == null) return false;
  const section = sections.get(sectionKey);
  return section?.kind === 'disclosure' && section.state === 'collapsed';
}

/** WSJu.K: a row that may own the current turn's tail. */
function canOwnTail(row: TurnTranscriptRow) {
  return !row.hidden && !row.pendingAnswer && !row.preparing && (row.activity != null || row.role !== 'keep');
}

function sliceOf(rows: readonly TurnTranscriptRow[]) {
  const bubble = findLastRow(rows, row => row.role === 'bubble');
  return bubble?.key ?? 'initial';
}

/** Z8hx.x: place headers and assign each row a section key without moving
 * rows. Rows with a disclosure section key render in place and are hidden
 * when that section is collapsed. */
export function buildTurnTranscriptEntries(rows: readonly TurnTranscriptRow[], options: TurnTranscriptEntryOptions): TurnTranscriptEntries {
  type RawRowEntry = { kind: 'row'; row: TurnTranscriptRow; sourceIndex: number; sectionKey?: string };
  type RawEntry = TurnTranscriptHeaderEntry | RawRowEntry;

  const rawEntries: RawEntry[] = [];
  const sections = new Map<string, TurnTranscriptSection>();
  const slice = options.slice ?? sliceOf(rows);

  let leadingBubble: TurnTranscriptRow | undefined;
  let hasOther = false;
  for (const row of rows) {
    if (!row.hidden && !row.pendingAnswer && !row.preparing) {
      if (isBubbleRow(row)) leadingBubble = row;
      else if (leadingBubble != null || row.role !== 'keep') { hasOther = true; break; }
    }
  }
  if (!leadingBubble && options.continuationSection !== 'member') {
    rawEntries.push({ kind: 'header', sectionKey: DISCLOSURE });
  }

  let readableEntry: RawRowEntry | undefined;
  let folded = false;
  let hasRecap = false;
  for (let sourceIndex = 0; sourceIndex < rows.length; sourceIndex++) {
    const row = rows[sourceIndex]!;
    if (row.pendingAnswer) continue;
    if (row.key === options.reserveBefore) {
      const sectionKey = 'opening:' + row.key;
      sections.set(sectionKey, { kind: 'inline', reserved: true });
      rawEntries.push({ kind: 'header', sectionKey, sourceIndex });
    }
    const entry: RawRowEntry = { kind: 'row', row, sourceIndex };
    if (row.recap?.kind === 'collapse') {
      const sectionKey = 'recap:' + row.recap.key;
      if (!sections.has(sectionKey)) {
        sections.set(sectionKey, {
          ...recapDisclosure(row.recap.persistedCollapsed, options.preferences?.get(sectionKey), options.deferRecaps),
          recapSourceIndex: sourceIndex,
        });
        rawEntries.push({ kind: 'header', sectionKey, sourceIndex });
      }
      hasRecap = true;
      entry.sectionKey = sectionKey;
    } else if (!row.recap) {
      const layout: TurnDisplayLayout = displayLayoutForRole(row.role, readableEntry != null);
      if (layout === 'start-slice') readableEntry = undefined;
      else if (layout === 'readable-reply') {
        if (readableEntry) { readableEntry.sectionKey = DISCLOSURE; folded = true; }
        readableEntry = entry;
      } else if (layout === 'fold') {
        entry.sectionKey = DISCLOSURE;
        folded = true;
      }
    }
    rawEntries.push(entry);
    if (row === leadingBubble) rawEntries.push({ kind: 'header', sectionKey: DISCLOSURE });
  }
  if (readableEntry && options.continuationSection && options.phase === 'interrupted') {
    readableEntry.sectionKey = DISCLOSURE;
  }

  const response: TurnTranscriptResponse = options.response ?? { kind: 'quiet' };
  const labelOrDelegated = response.kind === 'label' || response.kind === 'delegated';
  // A paginated metadata-only summary needs the turn-level restore disclosure
  // only when no recap/fold section already owns the Work header. Forcing it
  // beside a recap section is what produced two Work headers in the App.
  const hasFold = options.continuationSection != null || folded;
  const deferred = (options.activityDetailsDeferred === true || options.summarized === true) && !hasFold && !hasRecap;
  const sectionState = deferred
    ? { kind: 'disclosure' as const, state: 'collapsed' as const }
    : turnSectionDisclosure(
        options.continuationSection ? 'finished' : options.phase,
        hasFold,
        options.collapsed ?? options.preferences?.get(DISCLOSURE),
        options.continuationSection && options.policy === 'prefer-open' ? 'automatic' : options.policy,
      );
  const workingReserved = options.phase === 'working' && !hasOther && !labelOrDelegated;
  sections.set(DISCLOSURE, {
    ...sectionState,
    reserved: options.policy !== 'force-open' && leadingBubble != null &&
      (sectionState.kind === 'disclosure' || workingReserved),
  });

  const responseSource = response.kind === 'quiet' ? undefined : response.source;
  type RowEntry = Extract<RawEntry, { kind: 'row' }>;
  const lastRow = findLastRowEntry(rawEntries, (entry) => {
    const row = (entry as RowEntry).row;
    return !row.hidden && !row.preparing;
  }) as RowEntry | undefined;
  const responseEntry = responseSource != null && lastRow?.row.key === responseSource ? lastRow : undefined;
  const tailCandidate = responseSource == null
    ? findLastRowEntry(rawEntries, entry => canOwnTail((entry as RowEntry).row)) as RowEntry | undefined
    : undefined;
  const responseFinal = tailCandidate && tailCandidate.row.role === 'final' && !tailCandidate.row.boundaryOnly &&
    tailCandidate.sectionKey == null ? tailCandidate.row : undefined;
  const footerRows = options.footer ?? [];
  const followingRow = findLastRow(footerRows, row => row.canOwnLatestTurnFollowContent && !row.preparing && !row.hidden)
    ?? findLastRowEntry(rawEntries, entry => {
      const row = (entry as RowEntry).row;
      return row.canOwnLatestTurnFollowContent && !row.preparing && !row.hidden && !sectionCollapsed(sections, entry.sectionKey);
    })?.row;
  const ownsFollowByDefault = labelOrDelegated && responseSource == null;

  let lastBubbleEntry: TurnTranscriptRowEntry | undefined;
  let currentSlice = 'initial';
  let adjacent = options.neighbors?.before === 'adjacent-user-prompts';

  function mapRow(row: TurnTranscriptRow, sourceIndex: number | undefined, sectionKey: string | undefined, rowResponse?: TurnTranscriptResponse): TurnTranscriptRowEntry {
    if (row.role === 'bubble') currentSlice = row.key;
    const quiet = rowResponse?.kind === 'quiet';
    const hasResponse = rowResponse != null || row === responseFinal;
    const keyPrefix = rowResponse != null && responseFinal != null ? 'response-status' : 'response';
    const responseFinalKey = currentSlice !== slice && row.role === 'final' && sectionKey !== DISCLOSURE;
    const bubble = isBubbleRow(row);
    const compact = adjacent && bubble;
    const entry: TurnTranscriptRowEntry = {
      kind: 'row',
      row,
      itemKey: row.key,
      role: row.role,
      sourceIndex,
      ownsFollow: ownsFollowByDefault ? sourceIndex == null : row === followingRow,
      sectionKey,
      renderKey: row.preserveIdentity || !(hasResponse || responseFinalKey)
        ? row.key
        : `${keyPrefix}:${currentSlice}`,
      hidden: quiet || (row.boundaryOnly && rowResponse?.kind !== 'delegated') || row.preparing || row.hidden,
      parked: quiet,
      response: rowResponse,
      inlineUserActions: false,
      spacing: compact ? 'compact' : 'item',
    };
    if (!entry.hidden && !sectionCollapsed(sections, sectionKey)) {
      if (compact) {
        if (lastBubbleEntry != null) lastBubbleEntry.inlineUserActions = true;
        entry.inlineUserActions = true;
      }
      adjacent = bubble;
      lastBubbleEntry = bubble ? entry : undefined;
    }
    return entry;
  }

  const transcript: TurnTranscriptEntry[] = [];
  for (const entry of rawEntries) {
    if (entry.kind === 'header') {
      const section = sections.get(entry.sectionKey);
      if (section?.reserved || section?.kind === 'disclosure') {
        adjacent = false;
        lastBubbleEntry = undefined;
      }
      transcript.push(entry);
    } else if (entry !== responseEntry) {
      const rowEntry = entry as RawEntry & { kind: 'row' };
      const isAnswer = response.kind === 'answer' && rowEntry.row.key === responseSource;
      transcript.push(mapRow(rowEntry.row, rowEntry.sourceIndex, rowEntry.sectionKey, isAnswer ? response : undefined));
    }
  }
  let tail: TurnTranscriptRowEntry | undefined;
  if (responseEntry) tail = mapRow(responseEntry.row, responseEntry.sourceIndex, responseEntry.sectionKey, response);
  else if (responseSource == null) {
    const placeholder: TurnTranscriptRow = {
      key: 'response-placeholder', role: 'work', item: { id: 'response-placeholder', type: 'work' },
      displayText: '', hidden: false, preparing: false, pendingAnswer: false, boundaryOnly: false,
      completedToolOutput: false, canOwnLatestTurnFollowContent: true, userBubble: false,
      startsSlice: false, sourceIndex: -1, streamingCommentary: false, commandRow: false,
      runningWork: false, compacting: false, acceptsDirection: false, ownsActivityGroup: false,
    };
    tail = mapRow(placeholder, undefined, undefined, response);
  }
  const footer = footerRows.map((row, index) => mapRow(row, index, undefined));
  if (lastBubbleEntry && options.neighbors?.after === 'adjacent-user-prompts') lastBubbleEntry.inlineUserActions = true;

  return { entries: transcript, tail, footer, sections };
}

/** The App appends a stopped plan to the footer only when the turn is
 * interrupted and the latest todo still has an in_progress step. */
export function stoppedPlanFooterRow(items: readonly AppServerItem[]): TurnTranscriptRow | undefined {
  const todo = latestTodoListItem(items);
  if (!todo) return;
  const plan = turnPlanFromTodoItem(todo);
  if (!plan?.steps.some(step => step.status === 'inProgress')) return;
  return {
    key: `stopped-plan:${todo.id}`, role: 'keep', item: todo, displayText: '',
    hidden: false, preparing: false, pendingAnswer: false, boundaryOnly: false,
    completedToolOutput: false, canOwnLatestTurnFollowContent: false, userBubble: false,
    startsSlice: false, sourceIndex: -1, streamingCommentary: false, commandRow: false,
    runningWork: false, compacting: false, acceptsDirection: false, ownsActivityGroup: false,
  };
}

export interface TurnTranscriptOptions extends DisplayItemEntryOptions, TurnTranscriptResponseOptions {
  phase?: TurnPhase;
  canPresent?: boolean;
  onDisclosure?: CollapseTranscriptOptions['onDisclosure'];
  continuationSection?: boolean | 'member';
  collapsed?: boolean;
  policy?: TurnSectionPolicy;
  preferences?: ReadonlyMap<string, boolean>;
  activityDetailsDeferred?: boolean;
  deferRecaps?: boolean;
  reserveBefore?: string;
  summarized?: boolean;
  response?: TurnTranscriptResponse;
  footer?: readonly TurnTranscriptRow[];
  neighbors?: { before?: string; after?: string };
  slice?: string;
}

export interface TurnTranscript {
  phase: TurnPhase;
  rows: TurnTranscriptRow[];
  entries: TurnTranscriptEntry[];
  tail?: TurnTranscriptRowEntry;
  footer: TurnTranscriptRowEntry[];
  sections: Map<string, TurnTranscriptSection>;
  readableKeys: ReadonlySet<string>;
  response: TurnTranscriptResponse;
  slice: string;
  nextActivity?: TranscriptResponseResult['nextActivity'];
  timer?: TranscriptResponseResult['timer'];
}

/** Complete App transcript projection for one turn. */
export function turnTranscript(items: readonly AppServerItem[], options: TurnTranscriptOptions = {}): TurnTranscript {
  const projected = projectHostItems(items);
  const rows = buildTurnTranscriptRows(projected, options);
  const status = options.turnStatus ?? (options.streaming ? 'inProgress' : 'completed');
  const phase = options.phase ?? turnPhase(status, hasAnsweringReply(projected, status));
  const readableKeys = readableReplyKeys(rows);
  const canPresent = options.canPresent ?? (phase === 'working' && options.streaming === true);
  const collapsedRows = collapseTranscriptRows(rows, {
    phase,
    canPresent,
    onDisclosure: options.onDisclosure,
  });
  const computed = options.response
    ? { slice: options.slice ?? sliceOf(collapsedRows), response: options.response }
    : transcriptResponse(collapsedRows, phase, options);
  const stoppedFooter = phase === 'interrupted' ? stoppedPlanFooterRow(projected) : undefined;
  const footer = stoppedFooter ? [...(options.footer ?? []), stoppedFooter] : options.footer;
  const { entries, tail, footer: footerEntries, sections } = buildTurnTranscriptEntries(collapsedRows, {
    phase,
    continuationSection: options.continuationSection,
    collapsed: options.collapsed,
    policy: options.policy ?? 'automatic',
    preferences: options.preferences,
    activityDetailsDeferred: options.activityDetailsDeferred,
    deferRecaps: options.deferRecaps ?? turnDefersRecaps(phase, collapsedRows),
    reserveBefore: options.reserveBefore,
    summarized: options.summarized,
    response: computed.response,
    footer,
    neighbors: options.neighbors,
    slice: computed.slice,
  });
  return {
    phase, rows: collapsedRows, entries, tail, footer: footerEntries, sections, readableKeys,
    response: computed.response, slice: computed.slice,
    nextActivity: 'nextActivity' in computed ? computed.nextActivity : undefined,
    timer: 'timer' in computed ? computed.timer : undefined,
  };
}

function isPromptEntry(entry: TurnTranscriptEntry): entry is TurnTranscriptRowEntry {
  return entry.kind === 'row' && entry.row.role === 'bubble';
}

/** Prompt rows hidden while Work is collapsed: only the first prompt and
 * prompts that were not acknowledged stay visible. */
export function foldedPromptKeys(
  entries: readonly TurnTranscriptEntry[],
  readableKeys?: ReadonlySet<string>,
): Set<string> {
  let finalIndex = -1;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]!;
    if (entry.kind !== 'row' || entry.hidden) continue;
    if ((entry.role === 'final' || entry.role === 'commentary') && entry.row.item.phase !== 'partial_answer') {
      const readable = readableKeys ? readableKeys.has(entry.row.key) : entry.sectionKey == null;
      if (readable && entry.row.displayText.trim()) finalIndex = index;
    }
  }
  if (finalIndex < 0) return new Set();
  const firstPrompt = entries.find(isPromptEntry);
  const hidden = new Set<string>();
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]!;
    if (!isPromptEntry(entry) || entry === firstPrompt || index >= finalIndex) continue;
    const item = entry.row.item;
    const steeringStatus = item.steeringStatus ?? (item.type === 'steeringUserMessage' || item.type === 'steering-user-message' ? item.status : undefined);
    if (!(item.preparing === true || steeringStatus === 'pending' || item.deliveryStatus === 'not-sent' ||
          item.hookFeedback === true || item.type === 'hookPrompt')) {
      hidden.add(entry.row.key);
    }
  }
  return hidden;
}
