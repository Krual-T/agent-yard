/**
 * Pure bounded sliding-window state machine over an ordered list of conversation turns
 * (`0 .. total - 1`, oldest -> newest). Shared by both Codex and ACP transcripts so
 * long conversations keep a bounded DOM node count while preserving scroll anchors.
 */

export interface TurnWindowConfig {
  /** Number of turns mounted initially at the live tail (newest turns). */
  initialSize: number;
  /** Number of turns revealed per earlier/later shift step. */
  stepSize: number;
  /** Hard upper bound on simultaneously mounted turns. Must be >= initialSize and >= 2 * stepSize. */
  maxSize: number;
}

export const DEFAULT_TURN_WINDOW_CONFIG: TurnWindowConfig = {
  initialSize: 12,
  stepSize: 10,
  maxSize: 28,
};

export interface TurnWindowState {
  /** Inclusive start index into the full turns list. */
  start: number;
  /** Exclusive end index into the full turns list. */
  end: number;
  /** When true, new turns appended at the tail keep the window pinned to the live end. */
  pinnedToTail: boolean;
}

export interface TurnWindowShiftResult {
  state: TurnWindowState;
  changed: boolean;
  addedHead: number;
  trimmedTail: number;
  addedTail: number;
  trimmedHead: number;
}

function normalizeConfig(config: Partial<TurnWindowConfig> = {}): TurnWindowConfig {
  const initialSize = Math.max(1, Math.floor(config.initialSize ?? DEFAULT_TURN_WINDOW_CONFIG.initialSize));
  const stepSize = Math.max(1, Math.floor(config.stepSize ?? DEFAULT_TURN_WINDOW_CONFIG.stepSize));
  const maxSize = Math.max(initialSize, stepSize * 2, Math.floor(config.maxSize ?? DEFAULT_TURN_WINDOW_CONFIG.maxSize));
  return { initialSize, stepSize, maxSize };
}

export function initialTurnWindow(total: number, config?: Partial<TurnWindowConfig>): TurnWindowState {
  const cfg = normalizeConfig(config);
  const count = Math.max(0, Math.floor(total));
  const end = count;
  const start = Math.max(0, count - cfg.initialSize);
  return { start, end, pinnedToTail: true };
}

export function turnWindowBounds(state: TurnWindowState, total: number) {
  const count = Math.max(0, Math.floor(total));
  const end = Math.max(0, Math.min(state.end, count));
  const start = Math.max(0, Math.min(state.start, end));
  return {
    start,
    end,
    hasEarlier: start > 0,
    hasLater: end < count,
    isAtLatest: end >= count,
  };
}

/**
 * Reveal up to `stepSize` earlier turns before `state.start`, evicting offscreen turns
 * from the tail whenever the mounted span would exceed `maxSize`.
 */
export function shiftTurnWindowEarlier(
  state: TurnWindowState,
  total: number,
  config?: Partial<TurnWindowConfig>,
): TurnWindowShiftResult {
  const cfg = normalizeConfig(config);
  const { start, end } = turnWindowBounds(state, total);
  if (start === 0) {
    return {
      state: { start, end, pinnedToTail: end >= total },
      changed: false,
      addedHead: 0,
      trimmedTail: 0,
      addedTail: 0,
      trimmedHead: 0,
    };
  }
  const nextStart = Math.max(0, start - cfg.stepSize);
  const nextEnd = Math.min(end, nextStart + cfg.maxSize);
  return {
    state: {
      start: nextStart,
      end: nextEnd,
      pinnedToTail: nextEnd >= total,
    },
    changed: nextStart !== start || nextEnd !== end,
    addedHead: start - nextStart,
    trimmedTail: end - nextEnd,
    addedTail: 0,
    trimmedHead: 0,
  };
}

/**
 * Reveal up to `stepSize` later turns after `state.end`, evicting offscreen older turns
 * from the head whenever the mounted span would exceed `maxSize`.
 */
export function shiftTurnWindowLater(
  state: TurnWindowState,
  total: number,
  config?: Partial<TurnWindowConfig>,
): TurnWindowShiftResult {
  const cfg = normalizeConfig(config);
  const count = Math.max(0, Math.floor(total));
  const { start, end } = turnWindowBounds(state, count);
  if (end >= count) {
    return {
      state: { start, end, pinnedToTail: true },
      changed: false,
      addedHead: 0,
      trimmedTail: 0,
      addedTail: 0,
      trimmedHead: 0,
    };
  }
  const nextEnd = Math.min(count, end + cfg.stepSize);
  const nextStart = Math.max(start, nextEnd - cfg.maxSize);
  return {
    state: {
      start: nextStart,
      end: nextEnd,
      pinnedToTail: nextEnd >= count,
    },
    changed: nextStart !== start || nextEnd !== end,
    addedHead: 0,
    trimmedTail: 0,
    addedTail: nextEnd - end,
    trimmedHead: nextStart - start,
  };
}

/** Center an `initialSize` window around `targetIndex` (used by message navigation jumps). */
export function jumpTurnWindowToIndex(
  targetIndex: number,
  total: number,
  config?: Partial<TurnWindowConfig>,
): TurnWindowState {
  const cfg = normalizeConfig(config);
  const count = Math.max(0, Math.floor(total));
  if (count === 0) return { start: 0, end: 0, pinnedToTail: true };
  const clamped = Math.max(0, Math.min(count - 1, Math.floor(targetIndex)));
  const half = Math.floor(cfg.initialSize / 2);
  const maxStart = Math.max(0, count - cfg.initialSize);
  const start = Math.max(0, Math.min(clamped - half, maxStart));
  const end = Math.min(count, start + cfg.initialSize);
  return {
    start,
    end,
    pinnedToTail: end >= count,
  };
}

export function jumpTurnWindowToLatest(total: number, config?: Partial<TurnWindowConfig>): TurnWindowState {
  return initialTurnWindow(total, config);
}

/**
 * Reconcile an existing window when the backing turn ID list changes:
 * - Initial hydration (`prevIds` empty -> non-empty): open at the live tail (`initialSize`).
 * - Prepended older turns (e.g. Codex remote `loadEarlier` page): preserve the previously
 *   visible anchor, reveal up to `stepSize` of the newly prepended turns, and trim the tail
 *   if the mounted span would exceed `maxSize`.
 * - Appended newer turns at the tail: if `pinnedToTail`, advance `end` to the live tail and
 *   slide `start` forward to keep `end - start <= maxSize`; otherwise freeze `[start, end]`
 *   so reading older history never jumps.
 * - Removals / edits / resets: clamp cleanly and keep at least `min(initialSize, total)` visible.
 */
export function reconcileTurnWindow(
  state: TurnWindowState,
  prevIds: readonly string[],
  nextIds: readonly string[],
  config?: Partial<TurnWindowConfig>,
): TurnWindowState {
  const cfg = normalizeConfig(config);
  const nextTotal = nextIds.length;
  if (nextTotal === 0) return { start: 0, end: 0, pinnedToTail: true };
  if (prevIds.length === 0) return initialTurnWindow(nextTotal, cfg);

  const prevStart = Math.max(0, Math.min(state.start, prevIds.length));
  const prevEnd = Math.max(prevStart, Math.min(state.end, prevIds.length));
  const prevFirstId = prevIds[0];

  // Detect prepended older page at the head (first previous turn moved right).
  const shiftedHead = prevFirstId !== undefined ? nextIds.indexOf(prevFirstId) : -1;
  if (shiftedHead > 0) {
    const mappedStart = prevStart + shiftedHead;
    const mappedEnd = Math.min(nextTotal, prevEnd + shiftedHead);
    // When the user was at the top of the previous list and fetched an older page,
    // reveal up to `stepSize` of the newly prepended turns while keeping DOM <= maxSize.
    const nextStart = prevStart === 0 ? Math.max(0, mappedStart - cfg.stepSize) : mappedStart;
    const nextEnd = Math.min(mappedEnd, nextStart + cfg.maxSize);
    return {
      start: nextStart,
      end: nextEnd,
      pinnedToTail: nextEnd >= nextTotal,
    };
  }

  // Tail append or in-place update when the head stayed aligned.
  if (shiftedHead === 0) {
    if (state.pinnedToTail) {
      const nextEnd = nextTotal;
      let nextStart = Math.min(prevStart, nextEnd);
      if (nextEnd - nextStart > cfg.maxSize) {
        nextStart = nextEnd - cfg.maxSize;
      } else if (nextEnd - nextStart < Math.min(cfg.initialSize, nextTotal)) {
        nextStart = Math.max(0, nextEnd - cfg.initialSize);
      }
      return { start: nextStart, end: nextEnd, pinnedToTail: true };
    }
    const nextEnd = Math.min(prevEnd, nextTotal);
    const nextStart = Math.min(prevStart, nextEnd);
    return { start: nextStart, end: nextEnd, pinnedToTail: nextEnd >= nextTotal };
  }

  // Fallback when list was replaced/reordered: try anchoring on the previous window's first ID.
  const anchorId = prevIds[prevStart];
  if (anchorId !== undefined) {
    const anchorIndex = nextIds.indexOf(anchorId);
    if (anchorIndex >= 0) {
      const span = Math.max(Math.min(cfg.initialSize, nextTotal), Math.min(cfg.maxSize, prevEnd - prevStart));
      const nextEnd = Math.min(nextTotal, anchorIndex + span);
      const nextStart = Math.max(0, Math.min(anchorIndex, nextEnd - Math.min(cfg.initialSize, nextTotal)));
      return { start: nextStart, end: nextEnd, pinnedToTail: nextEnd >= nextTotal };
    }
  }

  return initialTurnWindow(nextTotal, cfg);
}
