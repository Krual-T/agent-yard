import type { AppServerItem } from '@agent-yard/protocol';
import { displayItemEntries, isDisplayReadableReply, type DisplayItemEntry, type DisplayItemEntryOptions } from './turn-display-model.ts';

export type TurnBlock = { kind: 'prompt' | 'question' | 'plan'; key: string; item: AppServerItem } |
  { kind: 'answer'; key: string; item: AppServerItem; displayText: string } |
  { kind: 'images'; key: string; items: AppServerItem[] } |
  { kind: 'activity'; key: string; after?: string; before?: string; itemIds?: string[] };

function timelineEntry(entry: DisplayItemEntry) {
  if (entry.hidden) return undefined;
  const { item } = entry;
  if (item.type === 'modelRerouted' || item.type === 'automaticApprovalReview' && item.status === 'approved') return undefined;
  if (item.type === 'agentMessage' && entry.role === 'work' && !entry.displayText.trim() && item.structuredOutput == null) return undefined;
  return entry;
}

/** Pinned transcript N/F: messages end the preceding activity group. Keep
 * those boundaries even when paginated summaries omit the saved tool items.
 * Folded entries in one App slice collapse into a single Work section placed
 * at the first folded entry, matching Z8hx.Z. */
export function turnTimeline(items: readonly AppServerItem[], active: boolean, summary = false, options: DisplayItemEntryOptions = {},
  projected?: readonly DisplayItemEntry[]): TurnBlock[] {
  const entries = (projected ?? displayItemEntries(items, { streaming: active, ...options }))
    .map(entry => timelineEntry(entry))
    .filter((entry): entry is DisplayItemEntry => entry !== undefined);
  type BlockInfo = { block: TurnBlock; sliceIndex: number };
  const infos: BlockInfo[] = [];
  let after: string | undefined;
  let sliceAnchor: string | undefined;
  let pending: DisplayItemEntry[] = [];
  let pendingSlice: number | undefined;
  let currentSlice = 0;
  let afterPrompt = false;

  function flush(before: string | undefined, force = false) {
    const shouldEmit = pending.length > 0 || force || afterPrompt && (summary || active && before === undefined);
    const slice = pendingSlice ?? currentSlice;
    if (shouldEmit) {
      infos.push({
        block: {
          kind: 'activity', key: 'work:' + (sliceAnchor ?? 'start'), after, before,
          ...(pending.length && !summary ? { itemIds: pending.map(entry => entry.item.id) } : {}),
        },
        sliceIndex: slice,
      });
    }
    pending = [];
    pendingSlice = undefined;
    afterPrompt = false;
  }

  for (const entry of entries) {
    currentSlice = entry.sliceIndex;
    const { item } = entry;
    const kind = entry.layout === 'start-slice' ? 'prompt' :
      item.type === 'plan' && typeof item.text === 'string' && item.text.trim() ? 'plan' :
      item.type === 'agentMessage' && item.delivery === 'async' && Array.isArray(item.questions) && item.questions.length ? 'question' :
      isDisplayReadableReply(entry) ? 'answer' : undefined;
    if (kind) {
      flush(item.id);
      infos.push({
        block: kind === 'answer'
          ? { kind, key: item.id, item, displayText: entry.displayText }
          : { kind, key: item.id, item },
        sliceIndex: entry.sliceIndex,
      });
      after = item.id;
      // Only permanent boundaries advance the React key; a tentative reply may
      // later fold into this same Work section without remounting disclosures.
      if (kind !== 'answer' || item.phase === 'partial_answer') sliceAnchor = item.id;
      afterPrompt = kind === 'prompt';
    } else if (item.type === 'imageGeneration') {
      flush(item.id);
      const previous = infos.at(-1)?.block;
      if (previous?.kind === 'images') previous.items.push(item);
      else infos.push({ block: { kind: 'images', key: item.id, items: [item] }, sliceIndex: entry.sliceIndex });
      after = item.id;
      sliceAnchor = item.id;
    } else {
      pending.push(entry);
      pendingSlice ??= entry.sliceIndex;
    }
  }
  if (active && (!infos.length || infos.at(-1)?.block.kind === 'question')) flush(undefined, true);
  else flush(undefined);

  // Folded rows after the readable reply join the Work section immediately
  // before it when one exists (Z8hx.Z), instead of creating a second section
  // below the reply. Without a preceding section they stay in place.
  const consolidated: BlockInfo[] = [];
  for (let start = 0; start < infos.length;) {
    let end = start + 1;
    while (end < infos.length && infos[end]!.sliceIndex === infos[start]!.sliceIndex) end += 1;
    const group = infos.slice(start, end);
    start = end;
    const answerIndex = group.reduce((last, info, index) => info.block.kind === 'answer' ? index : last, -1);
    const previous = answerIndex > 0 ? group[answerIndex - 1]!.block : undefined;
    if (answerIndex < 0 || !previous || previous.kind !== 'activity') { consolidated.push(...group); continue; }
    const trailing = group.slice(answerIndex + 1).filter(info => info.block.kind === 'activity');
    if (!trailing.length) { consolidated.push(...group); continue; }
    const foldedIds = trailing.flatMap(info => info.block.kind === 'activity' ? info.block.itemIds ?? [] : []);
    if (foldedIds.length && !summary) previous.itemIds = [...new Set([...(previous.itemIds ?? []), ...foldedIds])];
    previous.before = group[answerIndex]!.block.key;
    consolidated.push(...group.filter((info, index) => index <= answerIndex || info.block.kind !== 'activity'));
  }
  infos.length = 0;
  infos.push(...consolidated);
  return infos.map(info => info.block);
}

// Keep the original range boundaries so expanding restores each item in place.
export function foldTurnPrompts(blocks: TurnBlock[]) {
  const final = blocks.reduce((last, block, index) =>
    block.kind === 'answer' && block.item.phase !== 'partial_answer' ? index : last, -1);
  if (final < 0) return blocks;
  const first = blocks.find(block => block.kind === 'prompt');
  return blocks.filter((block, index) => {
    if (block.kind !== 'prompt' || block === first || index >= final) return true;
    const { preparing, steeringStatus, deliveryStatus, hookFeedback } = block.item;
    return preparing === true || steeringStatus === 'pending' || deliveryStatus === 'not-sent' || hookFeedback === true;
  });
}

/** Resolve a range against the full read, rather than filtering its tool IDs:
 * a saved summary deliberately contains none of those IDs yet. */
export function activityRange(items: readonly AppServerItem[], after?: string, before?: string) {
  const start = after === undefined ? 0 : items.findIndex(item => item.id === after) + 1;
  const end = before === undefined ? items.length : items.findIndex(item => item.id === before);
  return items.slice(start, end < 0 ? undefined : end);
}
