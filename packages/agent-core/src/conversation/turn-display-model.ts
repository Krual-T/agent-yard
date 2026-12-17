import type { MessagePhase, AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { normalizeAssistantMessage, normalizedAssistantText, type NormalizedAssistantMessage } from './message-normalization.ts';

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
  automationKind?: 'cron' | 'heartbeat' | null;
  heartbeatAutomationRequest?: boolean;
  hasBrowserActivity?: boolean;
}

export const appServerRetainedItemTypes = new Set([
  'contextCompaction', 'autoReviewInterruptionWarning', 'automaticApprovalReview',
  'enteredReviewMode', 'error', 'exitedReviewMode', 'forkedFromConversation',
  'hookPrompt', 'imageGeneration', 'mcpServerElicitation', 'modelChanged',
  'modelRerouted', 'permissionRequest', 'personalityChanged', 'plan',
  'planImplementation', 'remoteTaskCreated', 'sleep', 'steered',
  'steeringUserMessage', 'strictReviewNotice', 'todo-list', 'worktreeInit',
]);

const visibleAppTools = new Set(['automation_update', 'send_async_message']);
const keepConnectors = new Set([
  'connector_openai_orbit_user_channel', 'connector_openai_threads',
  'connector_20205bf7d4e99a89d7154bb849718324',
]);
const keepAppTools = new Set(['slackbot.send_message', 'teamsbot.send_message']);

function textOf(item: AppServerItem) {
  return typeof item.text === 'string' ? item.text : '';
}

function steeringText(item: AppServerItem) {
  const input = Array.isArray(item.input) ? item.input : Array.isArray(item.content) ? item.content : [];
  return input.map(part => record(part).type === 'text' ? String(record(part).text ?? '') : '').join('');
}

function hasStructuredOutput(item: AppServerItem) {
  return item.structuredOutput != null;
}

function hasQuestions(item: AppServerItem) {
  return Array.isArray(item.questions) && item.questions.length > 0 || item.questions != null;
}

function persistentAgentMessage(item: AppServerItem) {
  return item.delivery === 'async' || hasQuestions(item);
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

function annotationApprovalDisabled(message: unknown) {
  return message === 'MCP tool call requires approval, but approval policy is never';
}

function keepsMcpItem(item: AppServerItem) {
  const app = record(item.appContext);
  const tool = typeof item.tool === 'string' ? item.tool : '';
  const server = typeof item.server === 'string' ? item.server : '';
  const result = record(item.result);
  const connector = typeof app.connectorId === 'string' ? app.connectorId : '';
  const appUi = item.mcpAppResourceUri != null || item.mcpAppUi != null || result._meta != null;
  if (appUi) return true;
  if (app.resourceUri != null) return true;
  if (server === 'codex_apps' && (connector === 'connector_openai_codex_dream_memory' || tool.startsWith('codex_dream_memory.'))) return true;
  if (keepConnectors.has(connector)) return true;
  if (tool.startsWith('automations.')) return true;
  if (tool === 'create_schedule' || tool === 'sites_create_schedule') return true;
  if (annotationApprovalDisabled(record(item.error).message)) return true;
  if (server === 'codex_apps' && keepAppTools.has(tool)) return true;
  return false;
}

function appToolKept(tool: string) {
  return visibleAppTools.has(tool);
}

export interface NormalizeItemOptions extends DisplayItemEntryOptions {
  streamingTail?: boolean;
}

function hasBrowserToolActivity(items: readonly AppServerItem[]) {
  return items.some(item => {
    if (item.type !== 'mcpToolCall') return false;
    if (item.server === 'browser' || item.server === 'computer-use') return true;
    const meta = record(record(item.result)._meta);
    return record(meta['codex/toolSurface']).kind === 'browserUse' || meta.browser_use != null;
  });
}

function normalizedAgentMessage(item: AppServerItem, options: DisplayItemEntryOptions & { isStreaming?: boolean }): NormalizedAssistantMessage {
  const phase = typeof item.phase === 'string' ? item.phase as MessagePhase : null;
  return normalizeAssistantMessage(textOf(item), {
    phase,
    isStreaming: options.isStreaming === true,
    automationKind: options.automationKind ?? null,
    isHeartbeatAutomationRequest: options.heartbeatAutomationRequest,
    hasBrowserActivity: options.hasBrowserActivity,
  });
}

/** Assign the App's role to a raw protocol item before item-slot projection. */
export function appServerItemRole(item: AppServerItem, options: DisplayItemEntryOptions = {}): TurnDisplayRole {
  if (item.type === 'userMessage') return 'bubble';
  if (item.type === 'steeringUserMessage') return steeringText(item).trim() ? 'bubble' : 'keep';
  if (appServerRetainedItemTypes.has(item.type)) return 'keep';
  switch (item.type) {
    case 'agentMessage': {
      const raw = textOf(item);
      const persistent = persistentAgentMessage(item);
      if (typeof item.phase === 'string' && item.phase === 'commentary' && !raw.trim()) return 'keep';
      const normalized = normalizedAgentMessage(item, options);
      if (normalized.hidden) return item.phase === 'commentary' ? 'keep' : 'work';
      return classifyAgentMessageRole({
        content: normalized.content,
        phase: typeof item.phase === 'string' ? item.phase as MessagePhase : null,
        persistent,
        hasStructuredOutput: normalized.structuredOutput != null || hasStructuredOutput(item),
      });
    }
    case 'commandExecution':
      return item.status === 'inProgress' ? 'keep' : 'work';
    case 'userInputResponse':
      return item.completed === true ? 'work' : 'keep';
    case 'dynamicToolCall': {
      const namespace = typeof item.namespace === 'string' ? item.namespace : '';
      const tool = typeof item.tool === 'string' ? item.tool : '';
      if ((namespace === '' || namespace === 'codex_app') && tool === 'finalize_environment') return 'keep';
      return appToolKept(tool) ? 'keep' : 'work';
    }
    case 'mcpToolCall':
      return keepsMcpItem(item) ? 'keep' : 'work';
    case 'functionCallOutput':
      return 'keep';
    case 'reasoning':
    case 'fileChange':
    case 'webSearch':
    case 'imageView':
    case 'collabAgentToolCall':
    case 'subAgentActivity':
      return 'work';
    default:
      return 'keep';
  }
}

/** Assign the role used by the transcript projection. Steered prompts become
 * a new bubble slice during layout, while the raw App item remains retained. */
export function displayItemRole(item: AppServerItem, options: DisplayItemEntryOptions = {}): TurnDisplayRole {
  return item.type === 'steered' ? 'bubble' : appServerItemRole(item, options);
}

export function isDisplayAnswer(item: AppServerItem) {
  return item.type === 'agentMessage' && (item.phase == null || item.phase === 'final_answer') && item.delivery == null;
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

function itemDisplayText(item: AppServerItem, options: DisplayItemEntryOptions & { isStreaming?: boolean }, _role: TurnDisplayRole) {
  if (item.type !== 'agentMessage') {
    if (item.type === 'steeringUserMessage') return steeringText(item);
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

function completedEmptyCommentary(item: AppServerItem, options: DisplayItemEntryOptions) {
  if (options.turnStatus !== 'completed') return false;
  return item.type === 'agentMessage' && item.phase === 'commentary' && item.delivery == null &&
    item.questions == null && item.moderation == null && item.memoryCitation == null && !textOf(item).trim();
}

/**
 * Project raw protocol items into the App's item-slot model. A user bubble
 * starts a new slice. Within a slice only the latest readable reply remains
 * top-level; earlier replies and work fold into the activity section.
 */
export function displayItemEntries(items: readonly AppServerItem[], options: DisplayItemEntryOptions = {}): DisplayItemEntry[] {
  const entries: DisplayItemEntry[] = [];
  const baseOptions: DisplayItemEntryOptions = options.hasBrowserActivity === undefined
    ? { ...options, hasBrowserActivity: hasBrowserToolActivity(items) }
    : options;
  const tail = baseOptions.streaming ? streamingTailIndex(items) : -1;
  let sliceIndex = -1;
  let readableEntryIndex: number | undefined;
  let sliceHasReadable = false;
  for (const [index, item] of items.entries()) {
    const itemOptions: DisplayItemEntryOptions & { isStreaming?: boolean } = {
      ...baseOptions,
      isStreaming: baseOptions.streaming === true && index === tail && item.type === 'agentMessage' && item.completedAtMs == null,
    };
    const role = displayItemRole(item, itemOptions);
    if (item.type === 'hookPrompt') {
      // Stop-hook feedback starts a new App slice but renders as feedback,
      // not as a user bubble in the transcript.
      sliceIndex++;
      readableEntryIndex = undefined;
      sliceHasReadable = false;
      entries.push({ index, item, role: 'keep', layout: 'keep', sliceIndex, displayText: '', hidden: true });
      continue;
    }
    if (role === 'bubble') {
      sliceIndex++;
      readableEntryIndex = undefined;
      sliceHasReadable = false;
      const displayText = itemDisplayText(item, itemOptions, role);
      entries.push({ index, item, role, layout: 'start-slice', sliceIndex, displayText, hidden: false });
      continue;
    }
    if (sliceIndex < 0) sliceIndex = 0;
    const normalized = item.type === 'agentMessage' ? normalizedAgentMessage(item, itemOptions) : undefined;
    const rawDisplayText = normalized
      ? (normalized.hidden ? '' : normalizedAssistantText(normalized))
      : itemDisplayText(item, itemOptions, role);
    const hidden = completedEmptyCommentary(item, baseOptions) ||
      (item.type === 'agentMessage' && role === 'keep' && !persistentAgentMessage(item)) ||
      (normalized?.isSkippedCompletion === true) ||
      (normalized?.structuredOutput?.decision === 'DONT_NOTIFY' && !rawDisplayText.trim());
    const displayText = hidden ? '' : rawDisplayText;
    let layout: TurnDisplayLayout;
    if (hidden) layout = 'keep';
    else if (role === 'keep') layout = 'keep';
    else if (role === 'work') layout = 'fold';
    else if (role === 'final') {
      if (readableEntryIndex !== undefined) entries[readableEntryIndex]!.layout = 'fold';
      layout = 'readable-reply';
      sliceHasReadable = true;
      // A partial answer is a provisional reply the model may resume from;
      // keep it visible instead of folding it into Work with commentary.
      readableEntryIndex = item.phase === 'partial_answer' ? undefined : entries.length;
    } else if (role === 'commentary') {
      // Z8hx.Z / fceG.k: a later readable reply supersedes the earlier one,
      // so only the newest commentary or final remains top-level in a slice.
      if (readableEntryIndex !== undefined) {
        entries[readableEntryIndex]!.layout = 'fold';
        layout = 'readable-reply';
        readableEntryIndex = entries.length;
      } else if (sliceHasReadable) {
        layout = 'fold';
      } else {
        layout = 'readable-reply';
        sliceHasReadable = true;
        readableEntryIndex = entries.length;
      }
    } else layout = 'fold';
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
  if (entry.layout !== 'readable-reply' || entry.item.type !== 'agentMessage') return false;
  const text = entry.displayText ?? textOf(entry.item);
  return text.trim().length > 0;
}

/** fceG.k: item ids folded into Work for the given ordered roles. */
export function foldedItemIds(entries: readonly Pick<DisplayItemEntry, 'item' | 'role' | 'sliceIndex'>[]) {
  const folded = new Set<string>();
  let slice = -1;
  let readable: string | undefined;
  for (const entry of entries) {
    if (entry.role === 'bubble') { slice++; readable = undefined; continue; }
    if (entry.sliceIndex !== slice && slice >= 0) { slice = entry.sliceIndex; readable = undefined; }
    if (entry.role === 'commentary') {
      if (readable !== undefined) {
        folded.add(readable);
        readable = entry.item.id;
      } else readable = entry.item.id;
    } else if (entry.role === 'final') {
      if (readable !== undefined) folded.add(readable);
      readable = entry.item.phase === 'partial_answer' ? undefined : entry.item.id;
    } else if (entry.role === 'work') folded.add(entry.item.id);
  }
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
