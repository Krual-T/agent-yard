import type { AppServerItem } from '@agent-yard/protocol';
import { isHiddenDynamicTool, type DisplayItemEntryOptions } from './turn-display-model.ts';
import {
  turnTranscript, type TurnTranscript, type TurnTranscriptOptions, type TurnTranscriptRow,
} from './turn-transcript.ts';

export type TurnBlock =
  | { kind: 'prompt' | 'question' | 'plan' | 'todo-list'; key: string; item: AppServerItem; sectionKey?: string }
  | { kind: 'answer'; key: string; item: AppServerItem; displayText: string; sectionKey?: string }
  | { kind: 'images'; key: string; items: AppServerItem[]; sectionKey?: string }
  | { kind: 'status'; key: string; status: unknown; sectionKey?: string }
  | {
      kind: 'activity'; key: string; after?: string; before?: string; itemIds?: string[];
      sectionKey?: string;
      /** The block is the header/control for its section, not a body row. */
      sectionHeader?: boolean;
      /** No body: only render the header or a summary anchor. */
      headerOnly?: boolean;
      /** Synthetic container for live status/pending requests. */
      live?: boolean;
      /** This body block owns the turn's inline Work header (active turns
       * without a disclosure section header). */
      ownsWorkHeader?: boolean;
      /** `disclosure` renders the shared Work toggle; `inline-recap` renders
       * the recap description/action row without a toggle. */
      headerKind?: 'disclosure' | 'inline-recap';
      sectionReserved?: boolean;
      sectionCollapsed?: boolean;
      recapKey?: string;
      recapLabel?: string;
      recapDescription?: string;
      recapHeaderAction?: unknown;
      responseStatus?: unknown;
    };

export interface TurnTranscriptProjection {
  transcript: TurnTranscript;
  blocks: TurnBlock[];
}

function isPromptRow(row: TurnTranscriptRow) {
  return row.role === 'bubble' || row.userBubble;
}

// Async messages are retained (`keep`), not terminal answers. Give their text
// the same boundary in summary ranges and in the fully loaded transcript.
function messageBlockKind({ item, role, displayText }: TurnTranscriptRow) {
  const asyncMessage = item.type === 'agentMessage' && item.delivery === 'async';
  if (asyncMessage && Array.isArray(item.questions) && item.questions.length) return 'question';
  if ((asyncMessage || role === 'final' || role === 'commentary') && displayText.trim()) return 'answer';
}

function imageViewCount(item: AppServerItem) {
  if (typeof item.imageCount === 'number' && Number.isFinite(item.imageCount) && item.imageCount > 0) {
    return item.imageCount;
  }
  const paths = Array.isArray(item.imagePaths) ? item.imagePaths.filter(path => typeof path === 'string') : [];
  return paths.length + (typeof item.path === 'string' && item.path ? 1 : 0);
}

/** Keep rows that the App renders as their own visual node. Retained markers
 * (steered, modelRerouted, ...) have no node and must not create empty blocks.
 * A second-layer keep (Usao.k) can land on any activity unit, so every
 * renderable activity type stays here. */
function isRenderableKeepItem(item: AppServerItem) {
  switch (item.type) {
    case 'commandExecution':
    case 'exec':
    case 'fileChange':
    case 'patch':
    case 'webSearch':
    case 'web-search':
    case 'contextCompaction':
    case 'context-compaction':
    case 'collabAgentToolCall':
    case 'multi-agent-action':
    case 'subAgentActivity':
    case 'subagent-activity':
    case 'userInputResponse':
    case 'user-input-response':
    case 'chatgpt-python-execution':
    case 'pythonExecution':
    case 'python-execution':
    case 'mcpToolCall':
    case 'mcp-tool-call':
      return true;
    case 'sleep':
      return item.mode === 'scheduled';
    case 'dynamicToolCall':
    case 'dynamic-tool-call':
      return !isHiddenDynamicTool(item);
    case 'imageView':
    case 'image-view':
      return imageViewCount(item) > 0;
    case 'automaticApprovalReview':
    case 'automatic-approval-review':
      return item.status !== 'approved';
    default:
      return false;
  }
}

/**
 * Project one turn's App transcript entries into Yard's block renderer while
 * preserving App row order:
 *
 * - Rows stay in their original positions. A disclosure section contributes a
 *   header-only activity block at the section's first position and body blocks
 *   carrying the same `sectionKey`; collapsing a section hides the body blocks
 *   and keeps the header, and every section shares one expanded state.
 * - Working turns keep inline sections, so readable commentary stays a
 *   top-level answer and tools stay between the messages that surrounded them.
 * - The response tail (the final answer selected by WSJu.T) is appended as an
 *   answer block because it is not part of `transcript.entries`.
 * - Paginated summaries keep the App's disclosure section header; opening it
 *   starts the turn's full history read.
 * - Yard extension: local pending prompts (`preparing`) are visible even though
 *   the App transcript hides them until admission.
 */
export function turnTranscriptBlocks(
  items: readonly AppServerItem[],
  active: boolean,
  summary = false,
  options: DisplayItemEntryOptions & Partial<TurnTranscriptOptions> = {},
): TurnTranscriptProjection {
  const transcript = turnTranscript(items, {
    ...options,
    streaming: active,
    summarized: summary ? true : options.summarized,
    turnStatus: options.turnStatus ?? (active ? 'inProgress' : 'completed'),
  });
  const blocks: TurnBlock[] = [];
  const sections = transcript.sections;

  type PendingActivity = {
    itemIds: string[];
    firstKey: string;
    after?: string;
    sectionKey?: string;
  };

  let pending: PendingActivity | undefined;
  let lastBoundary: AppServerItem | undefined;
  const headerEmitted = new Set<string>();
  const blockKeys = new Set<string>();
  const workGroupBlocks = new Set<Extract<TurnBlock, { kind: 'activity' }>>();
  // udV3: image views in the current user slice share one gallery row at the
  // position of the first image view, even when other rows sit between them.
  const keepImageBlocks = new Map<string, Extract<TurnBlock, { kind: 'activity' }>>();

  function uniqueKey(base: string, discriminator: string) {
    if (!blockKeys.has(base)) { blockKeys.add(base); return base; }
    let key = base + ':' + discriminator;
    let suffix = 2;
    while (blockKeys.has(key)) key = base + ':' + discriminator + ':' + suffix++;
    blockKeys.add(key);
    return key;
  }

  function recapFor(sectionKey: string) {
    const section = sections.get(sectionKey);
    if (section?.recapSourceIndex == null) return undefined;
    return transcript.rows[section.recapSourceIndex]?.recap;
  }

  function responseStatusFor(sectionKey: string) {
    return transcript.tail?.sectionKey === sectionKey && transcript.response.kind === 'label'
      ? transcript.response.status
      : undefined;
  }

  function nextRowItem(fromIndex: number) {
    for (let index = fromIndex + 1; index < transcript.entries.length; index++) {
      const entry = transcript.entries[index]!;
      if (entry.kind === 'row' && !entry.hidden) return entry.row.item;
    }
    return undefined;
  }

  function nextBoundaryItem(fromIndex: number) {
    for (let index = fromIndex; index < transcript.entries.length; index++) {
      const entry = transcript.entries[index]!;
      if (entry.kind !== 'row') continue;
      const { row } = entry;
      if (row.pendingAnswer) continue;
      // Yard renders pending local prompts even though the App transcript hides
      // them until admission, so they still bound the activity before them.
      if (row.preparing && isPromptRow(row)) return row.item;
      if (entry.hidden) continue;
      if (isPromptRow(row) || row.item.type === 'plan' || messageBlockKind(row)) return row.item;
    }
    const tail = transcript.tail;
    if (tail && !tail.hidden && tail.row.item.id !== 'response-placeholder' && tail.row.sourceIndex >= 0) {
      return tail.row.item;
    }
    return undefined;
  }

  function flushPending(before?: AppServerItem) {
    if (!pending) return;
    const key = uniqueKey('work:' + (pending.after ?? 'start'), pending.firstKey);
    const block: Extract<TurnBlock, { kind: 'activity' }> = {
      kind: 'activity',
      key,
      ...(pending.after ? { after: pending.after } : {}),
      ...(before ? { before: before.id } : {}),
      ...(pending.itemIds.length ? { itemIds: pending.itemIds } : {}),
      ...(pending.sectionKey ? { sectionKey: pending.sectionKey } : {}),
    };
    blocks.push(block);
    workGroupBlocks.add(block);
    pending = undefined;
  }

  function pushBoundary(block: Exclude<TurnBlock, { kind: 'activity' | 'status' }>, item: AppServerItem) {
    if (block.kind === 'prompt') keepImageBlocks.clear();
    flushPending(item);
    blocks.push(block);
    lastBoundary = item;
  }

  function addActivity(id: string, sectionKey: string | undefined, item: AppServerItem) {
    if (pending && pending.sectionKey !== sectionKey) flushPending(item);
    if (!pending) {
      pending = {
        itemIds: [id],
        firstKey: id,
        after: lastBoundary?.id,
        sectionKey,
      };
    } else {
      pending.itemIds.push(id);
    }
  }

  function pushDisclosureHeader(sectionKey: string, nextItem?: AppServerItem, beforeItem?: AppServerItem) {
    const section = sections.get(sectionKey);
    if (!section || headerEmitted.has(sectionKey)) return;
    const recap = recapFor(sectionKey);
    const after = lastBoundary?.id;
    const before = beforeItem?.id;
    if (section.kind === 'inline') {
      // fQEu.$: an inline section only renders a row when its recap carries
      // a description or header action.
      if (!recap || (!recap.description && !recap.headerAction)) return;
      flushPending(nextItem);
      headerEmitted.add(sectionKey);
      blocks.push({
        kind: 'activity',
        key: 'section:' + sectionKey,
        sectionKey,
        sectionHeader: true,
        headerOnly: true,
        headerKind: 'inline-recap',
        ...(after ? { after } : {}),
        ...(before ? { before } : {}),
        ...(recap.description ? { recapDescription: recap.description } : {}),
        ...(recap.headerAction ? { recapHeaderAction: recap.headerAction } : {}),
      });
      return;
    }
    flushPending(nextItem);
    headerEmitted.add(sectionKey);
    const responseStatus = responseStatusFor(sectionKey);
    blocks.push({
      kind: 'activity',
      key: 'section:' + sectionKey,
      sectionKey,
      sectionHeader: true,
      headerOnly: true,
      headerKind: 'disclosure',
      sectionReserved: section.reserved === true,
      sectionCollapsed: section.state === 'collapsed',
      ...(recap?.kind === 'collapse' ? { recapKey: recap.key } : {}),
      ...(recap?.label ? { recapLabel: recap.label } : {}),
      ...(recap?.description ? { recapDescription: recap.description } : {}),
      ...(recap?.headerAction ? { recapHeaderAction: recap.headerAction } : {}),
      ...(responseStatus != null ? { responseStatus } : {}),
      ...(after ? { after } : {}),
      ...(before ? { before } : {}),
    });
  }

  function pushRow(entry: Extract<TurnTranscript['entries'][number], { kind: 'row' }>, sectionKey: string | undefined, beforeItem?: AppServerItem, footer = false) {
    const { row } = entry;
    const item = row.item;
    if (row.preparing && isPromptRow(row)) {
      // Yard shows pending local prompts while the App hides them until admission.
      pushBoundary({ kind: 'prompt', key: item.id, item }, item);
      return;
    }
    if (entry.hidden) return;
    if (isHiddenDynamicTool(item)) return;
    if (item.type === 'plan' && typeof item.text === 'string' && item.text.trim()) {
      pushBoundary({ kind: 'plan', key: item.id, item, ...(sectionKey ? { sectionKey } : {}) }, item);
      return;
    }
    if (footer && (item.type === 'todo-list' || item.type === 'todoList')) {
      pushBoundary({ kind: 'todo-list', key: item.id, item, ...(sectionKey ? { sectionKey } : {}) }, item);
      return;
    }
    const message = messageBlockKind(row);
    if (message === 'question') {
      pushBoundary({ kind: 'question', key: item.id, item, ...(sectionKey ? { sectionKey } : {}) }, item);
      return;
    }
    if (isPromptRow(row)) {
      pushBoundary({ kind: 'prompt', key: item.id, item }, item);
      return;
    }
    if (item.type === 'imageGeneration') {
      flushPending(item);
      const previous = blocks.at(-1);
      if (previous?.kind === 'images' && previous.sectionKey === sectionKey) {
        previous.items.push(item);
        previous.key = previous.items[0]!.id;
      } else {
        blocks.push({ kind: 'images', key: item.id, items: [item], ...(sectionKey ? { sectionKey } : {}) });
      }
      lastBoundary = item;
      return;
    }
    if (message === 'answer') {
      pushBoundary({ kind: 'answer', key: item.id, item, displayText: row.displayText, ...(sectionKey ? { sectionKey } : {}) }, item);
      return;
    }
    if (row.role === 'keep') {
      if (!isRenderableKeepItem(item)) return;
      if (item.type === 'imageView' || item.type === 'image-view') {
        // udV3: image views in the same user slice share one gallery row.
        const sectionId = sectionKey ?? '';
        const existing = keepImageBlocks.get(sectionId);
        if (existing) {
          existing.itemIds = [...(existing.itemIds ?? []), item.id];
        } else {
          flushPending(item);
          const block: Extract<TurnBlock, { kind: 'activity' }> = {
            kind: 'activity',
            key: item.id,
            itemIds: [item.id],
            ...(lastBoundary ? { after: lastBoundary.id } : {}),
            ...(beforeItem ? { before: beforeItem.id } : {}),
            ...(sectionKey ? { sectionKey } : {}),
          };
          blocks.push(block);
          keepImageBlocks.set(sectionId, block);
        }
        lastBoundary = item;
        return;
      }
      flushPending(item);
      blocks.push({
        kind: 'activity',
        key: item.id,
        itemIds: [item.id],
        ...(lastBoundary ? { after: lastBoundary.id } : {}),
        ...(beforeItem ? { before: beforeItem.id } : {}),
        ...(sectionKey ? { sectionKey } : {}),
      });
      lastBoundary = item;
      return;
    }
    if (item.type === 'agentMessage' && row.role === 'work' && !row.displayText.trim()) return;
    addActivity(item.id, sectionKey, item);
  }

  for (let index = 0; index < transcript.entries.length; index++) {
    const entry = transcript.entries[index]!;
    if (entry.kind === 'header') {
      pushDisclosureHeader(entry.sectionKey, nextRowItem(index), nextBoundaryItem(index + 1));
      continue;
    }
    pushRow(entry, entry.sectionKey, nextBoundaryItem(index + 1));
  }

  // WSJu.T moves the answer row out of `entries` into `tail`; render it in
  // transcript order at the end of the turn unless it is the live placeholder.
  const tail = transcript.tail;
  if (tail && !tail.hidden && tail.row.item.id !== 'response-placeholder' && tail.row.sourceIndex >= 0) {
    if (tail.sectionKey) pushDisclosureHeader(tail.sectionKey, tail.row.item);
    pushRow(tail, tail.sectionKey);
  } else if (tail && !tail.hidden && tail.row.item.id === 'response-placeholder') {
    // Z8hx.x creates a visible placeholder tail when WSJu.T returns a label
    // (thinking/tool status). Render that status at the turn's tail.
    if (tail.response?.kind === 'label' && tail.response.status != null) {
      blocks.push({ kind: 'status', key: 'response-placeholder', status: tail.response.status });
    }
  }

  // Footer rows are independent of the transcript (for example a todo list)
  // and render after the response tail.
  for (const entry of transcript.footer) {
    pushRow(entry, entry.sectionKey, undefined, true);
  }

  flushPending();

  // fQEu.D: only an explicit section header, inline recap row or live
  // container owns the Work heading. Active turns whose work group sits in an
  // inline section (no disclosure header) mark the first group block instead,
  // so standalone keep rows never invent a second "Worked for ..." header.
  let workHeaderOwned = false;
  for (const block of blocks) {
    if (block.kind !== 'activity' || !workGroupBlocks.has(block)) continue;
    const section = block.sectionKey ? sections.get(block.sectionKey) : undefined;
    if (section?.kind === 'disclosure') continue;
    if (!workHeaderOwned) {
      block.ownsWorkHeader = true;
      workHeaderOwned = true;
    }
  }

  // Active turns ending in a prompt, question or independent async reply
  // still need a live container for pending requests and the working
  // status indicator. A streaming reply or an existing activity block already
  // carries that state, so do not add an empty one beside it.
  const contentBlocks = blocks.filter(block => !(block.kind === 'activity' && block.headerOnly === true));
  const last = contentBlocks.at(-1);
  if (active && !contentBlocks.some(block => block.kind === 'status') &&
      (!last || last.kind === 'prompt' || last.kind === 'question' || (last.kind === 'answer' && last.item.delivery === 'async'))) {
    blocks.push({
      kind: 'activity',
      key: uniqueKey('work:live', 'live'),
      live: true,
      ...(lastBoundary ? { after: lastBoundary.id } : {}),
    });
  }
  return { transcript, blocks };
}

export function turnTimeline(
  items: readonly AppServerItem[],
  active: boolean,
  summary = false,
  options: DisplayItemEntryOptions & Partial<TurnTranscriptOptions> = {},
  _projected?: unknown,
): TurnBlock[] {
  return turnTranscriptBlocks(items, active, summary, options).blocks;
}

// Compatibility helper for callers that still filter follow-up prompts out of
// a finished timeline. The transcript pipeline no longer folds user prompts;
// keep it for external consumers and historical tests.
export function foldTurnPrompts(blocks: TurnBlock[]) {
  const final = blocks.reduce((last, block, index) =>
    block.kind === 'answer' && block.item.phase !== 'partial_answer' ? index : last, -1);
  if (final < 0) return blocks;
  const first = blocks.find(block => block.kind === 'prompt');
  return blocks.filter((block, index) => {
    if (block.kind !== 'prompt' || block === first || index >= final) return true;
    const { preparing, steeringStatus, deliveryStatus, hookFeedback } = block.item;
    return preparing === true || steeringStatus === 'pending' || deliveryStatus === 'not-sent' ||
      hookFeedback === true || block.item.type === 'hookPrompt';
  });
}

/** Resolve a range against the full read, rather than filtering its tool IDs:
 * a saved summary deliberately contains none of those IDs yet. */
export function activityRange(items: readonly AppServerItem[], after?: string, before?: string) {
  const start = after === undefined ? 0 : items.findIndex(item => item.id === after) + 1;
  const end = before === undefined ? items.length : items.findIndex(item => item.id === before);
  return items.slice(start, end < 0 ? undefined : end);
}
