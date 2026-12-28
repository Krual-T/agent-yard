import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { isDisplayBubble, type WorkspaceTurn } from '@agent-yard/agent-core';

export function isImageView(item: AppServerItem) {
  return item.type === 'imageView' || item.type === 'image-view';
}

function stringPaths(value: unknown) {
  return Array.isArray(value) ? value.filter((path): path is string => typeof path === 'string') : [];
}

/** Raw App Server imageView rows carry `path`; Host-converted webview rows
 * carry `imagePaths` (and an authoritative `imageCount`). */
export function imageViewPaths(item: AppServerItem) {
  const paths = stringPaths(item.imagePaths);
  if (paths.length > 0 || item.path == null) return paths;
  return typeof item.path === 'string' ? [item.path] : [];
}

export function imageViewCount(item: AppServerItem) {
  if (!isImageView(item)) return 0;
  if (typeof item.imageCount === 'number' && Number.isFinite(item.imageCount) && item.imageCount > 0) {
    return item.imageCount;
  }
  return imageViewPaths(item).length;
}

/** udV3: all image views in the current user slice share one gallery row.
 * Groupable tool rows do not reset the gallery; the next user bubble does. */
export function groupImageViews(items: readonly AppServerItem[]) {
  const grouped: AppServerItem[] = [];
  let galleryIndex = -1;
  for (const item of items) {
    if (isDisplayBubble(item)) galleryIndex = -1;
    if (!isImageView(item)) {
      grouped.push(item);
      continue;
    }
    if (galleryIndex >= 0) {
      const previous = grouped[galleryIndex]!;
      grouped[galleryIndex] = {
        ...previous,
        imageCount: imageViewCount(previous) + imageViewCount(item),
        imagePaths: [...imageViewPaths(previous), ...imageViewPaths(item)],
        isLive: item.isLive,
      };
      continue;
    }
    galleryIndex = grouped.length;
    grouped.push({
      ...item,
      imageCount: imageViewCount(item),
      imagePaths: imageViewPaths(item),
    });
  }
  return grouped;
}

/** F9dY.C with `underOneSecond: 'zero'` and `trimZeroUnits: true`. */
export function formatActivityDuration(elapsedMs: number) {
  let seconds = Math.floor(Math.max(elapsedMs, 0) / 1000);
  if (!Number.isFinite(seconds) || seconds < 1) return '0s';
  const parts: string[] = [];
  for (const [unit, scale] of [['d', 86400], ['h', 3600], ['m', 60], ['s', 1]] as const) {
    const count = Math.floor(seconds / scale);
    if (!count) continue;
    seconds %= scale;
    parts.push(count + unit);
  }
  return parts.join(' ') || '0s';
}

/** XSEO: working turns tick from the turn start; completed turns use the
 * server duration, then fall back to startedAt/completedAt (both seconds). */
export function activityElapsedMs(turn: AppServerTurn, nowMs?: number) {
  if (typeof turn.durationMs === 'number' && Number.isFinite(turn.durationMs)) {
    return Math.max(turn.durationMs, 0);
  }
  const started = turn.startedAt;
  if (typeof started !== 'number' || !Number.isFinite(started)) return null;
  if (typeof turn.completedAt === 'number' && Number.isFinite(turn.completedAt)) {
    return Math.max((turn.completedAt - started) * 1000, 0);
  }
  if (nowMs != null) return Math.max(nowMs - started * 1000, 0);
  return null;
}

/** 785732 worked-for: start at the turn start, else the first work item. */
export function turnWorkStartedAtMs(turn: Pick<WorkspaceTurn, 'startedAt' | 'firstTurnWorkItemStartedAtMs'>) {
  if (typeof turn.startedAt === 'number' && Number.isFinite(turn.startedAt)) return turn.startedAt * 1000;
  const first = turn.firstTurnWorkItemStartedAtMs;
  return typeof first === 'number' && Number.isFinite(first) ? first : null;
}

/** Live completed turns end Work at the terminal assistant start, like the
 * App's synthesized worked-for item. Saved history falls back to durationMs. */
export function workedForElapsedMs(turn: Pick<WorkspaceTurn, 'startedAt' | 'completedAt' | 'durationMs' |
  'firstTurnWorkItemStartedAtMs' | 'finalAssistantStartedAtMs'>) {
  const start = turnWorkStartedAtMs(turn);
  const finalStarted = turn.finalAssistantStartedAtMs;
  if (start != null && typeof finalStarted === 'number' && Number.isFinite(finalStarted) && finalStarted >= start) {
    return finalStarted - start;
  }
  if (typeof turn.durationMs === 'number' && Number.isFinite(turn.durationMs)) {
    return Math.max(turn.durationMs, 0);
  }
  if (start != null && typeof turn.completedAt === 'number' && Number.isFinite(turn.completedAt)) {
    return Math.max(turn.completedAt * 1000 - start, 0);
  }
  return null;
}

/** XSEO status labels. Only a stop initiated in this client shows You stopped;
 * other interrupted turns keep the App's unknown -> Activity label. */
export function activityLabel(turn: WorkspaceTurn) {
  const status: string = turn.status;
  if (status === 'interrupted' || status === 'cancelled') {
    if (!turn.interruptedByThisClient) return 'Activity';
    const elapsed = workedForElapsedMs(turn);
    return elapsed == null ? 'You stopped' : 'You stopped after ' + formatActivityDuration(elapsed);
  }
  const elapsed = workedForElapsedMs(turn);
  return elapsed == null ? 'Worked' : 'Worked for ' + formatActivityDuration(elapsed);
}

export function workingElapsedMs(turn: WorkspaceTurn, nowMs: number) {
  const started = turnWorkStartedAtMs(turn);
  return started == null ? null : Math.max(nowMs - started, 0);
}

export function workingActivityLabel(elapsedMs: number | null) {
  return elapsedMs != null && elapsedMs >= 1_000 ? 'Working for ' + formatActivityDuration(elapsedMs) : 'Working';
}

export function isPythonExecution(item: AppServerItem) {
  return item.type === 'chatgpt-python-execution' || item.type === 'pythonExecution' || item.type === 'python-execution';
}

export function pythonExecutionLabel(item: AppServerItem, running = false) {
  const status = typeof item.status === 'string' ? item.status : running ? 'running' : '';
  if (status === 'running' || status === 'inProgress' || status === 'in_progress') return 'Analyzing';
  if (status === 'completed') return 'Analyzed';
  if (status === 'error' || status === 'failed') return 'Analysis errored';
  return 'Analysis paused';
}

export function pythonExecutionOutput(item: AppServerItem) {
  const output = item.output;
  if (typeof output === 'string') return output;
  const parts = Array.isArray(output) ? output : output == null ? [] : [output];
  return parts.map(part => {
    const text = record(part).text;
    return typeof text === 'string' ? text : '';
  }).join('');
}

export interface UserInputQuestionAnswer {
  id: string;
  question: string;
  answers: string[];
}

function answerList(value: unknown) {
  if (Array.isArray(value)) return value.filter((answer): answer is string => typeof answer === 'string');
  if (typeof value === 'string') return value ? [value] : [];
  const entry = record(value);
  const nested = entry.answers ?? entry.answer;
  if (typeof nested === 'string') return nested ? [nested] : [];
  return Array.isArray(nested) ? nested.filter((answer): answer is string => typeof answer === 'string') : [];
}

/** Host conversion builds `questionsAndAnswers`; raw protocol items carry
 * `questions` plus an `answers` map keyed by question id. */
export function userInputQuestions(item: AppServerItem): UserInputQuestionAnswer[] {
  if (Array.isArray(item.questionsAndAnswers)) {
    return item.questionsAndAnswers.map(record).flatMap((entry, index) => {
      if (typeof entry.question !== 'string') return [];
      return [{
        id: typeof entry.id === 'string' && entry.id ? entry.id : String(index),
        question: entry.question,
        answers: answerList(entry.answers),
      }];
    });
  }
  const answers = record(item.answers);
  return (Array.isArray(item.questions) ? item.questions : []).map(record).flatMap((entry, index) => {
    if (typeof entry.question !== 'string') return [];
    const id = typeof entry.id === 'string' ? entry.id : '';
    return [{
      id: id || String(index),
      question: entry.question,
      answers: answerList(answers[id]),
    }];
  });
}

function patchChangeCount(item: AppServerItem) {
  if (Array.isArray(item.changes)) return item.changes.length;
  if (item.changes && typeof item.changes === 'object') return Object.keys(item.changes).length;
  return 0;
}

function patchVisualizationCount(item: AppServerItem) {
  return Array.isArray(item.visualizationActivities) ? item.visualizationActivities.length : 0;
}

export type ActivityGroupPhase = 'active' | 'thinking' | 'summary';
export type ActivityGroupOpenBucket = 'live' | 'summary';
export type ActivityGroupOpenOverride = { bucket: ActivityGroupOpenBucket; open: boolean };

export function isRunningToolItem(item: AppServerItem) {
  return item.status === 'inProgress' || item.status === 'running' || item.status === 'in_progress';
}

export function isFailedToolItem(item: AppServerItem) {
  if (item.status === 'failed' || item.status === 'error') return true;
  if ((item.type === 'commandExecution' || item.type === 'exec') && item.status === 'completed'
    && typeof item.exitCode === 'number' && item.exitCode !== 0) {
    return true;
  }
  if (item.type === 'mcpToolCall' || item.type === 'mcp-tool-call') {
    const result = record(item.result);
    if (item.error != null || result.isError === true) return true;
  }
  return false;
}

export function itemElapsedMs(item: AppServerItem, nowMs: number): number | null {
  if (isRunningToolItem(item)) {
    const started = item.startedAtMs;
    return typeof started === 'number' && Number.isFinite(started) ? Math.max(nowMs - started, 0) : null;
  }
  const duration = item.durationMs;
  return typeof duration === 'number' && Number.isFinite(duration) && duration >= 0 ? duration : null;
}

export function formatStepDuration(elapsedMs: number | null, minMs = 3_000): string | null {
  if (elapsedMs == null || !Number.isFinite(elapsedMs) || elapsedMs < minMs) return null;
  return formatActivityDuration(elapsedMs);
}

/** I3PO.P: in summary state, a single finished tool degrades to a standalone
 * row instead of wrapping inside a redundant ActivityGroup disclosure, except
 * multi-file or visualization patches. Web searches are always standalone. */
export function isStandaloneSummaryTool(
  items: readonly AppServerItem[],
  phase: ActivityGroupPhase,
): boolean {
  if (items.length !== 1) return false;
  const first = items[0]!;
  if (first.type === 'webSearch' || first.type === 'web-search') return true;
  if (phase !== 'summary') return false;
  if (isRunningToolItem(first)) return false;
  if (first.type === 'fileChange' || first.type === 'patch') {
    return patchChangeCount(first) === 1 && patchVisualizationCount(first) === 0;
  }
  return true;
}

/** bF3z.eY (`expandedContentOnly`): when a single tool stays wrapped in an
 * ActivityGroup (e.g. a live running command/MCP call or multi-file patch),
 * opening the group renders its content directly instead of nesting a second
 * identical collapsible row inside it. */
export function shouldExpandToolContentOnly(
  items: readonly AppServerItem[],
  phase: ActivityGroupPhase,
): boolean {
  if (items.length !== 1) return false;
  if (isStandaloneSummaryTool(items, phase)) return false;
  const first = items[0]!;
  return first.type !== 'webSearch' && first.type !== 'web-search';
}

export function activityGroupOpenBucket(phase: ActivityGroupPhase): ActivityGroupOpenBucket {
  return phase === 'summary' ? 'summary' : 'live';
}

/** Yard live-activity rolling window: auto-expand multi-tool groups while live
 * (both active and between-tool thinking) and auto-collapse once the group
 * settles into summary. Single-tool content-only groups remain collapsed so raw
 * command/JSON outputs do not pop open unrequested. */
export function shouldAutoExpandActivityGroup(
  items: readonly AppServerItem[],
  phase: ActivityGroupPhase,
): boolean {
  if (phase === 'summary' || items.length < 2) return false;
  return !shouldExpandToolContentOnly(items, phase);
}

export function resolveActivityGroupOpen({
  items,
  phase,
  override,
  childInspected = false,
}: {
  items: readonly AppServerItem[];
  phase: ActivityGroupPhase;
  override?: ActivityGroupOpenOverride;
  childInspected?: boolean;
}): boolean {
  const bucket = activityGroupOpenBucket(phase);
  if (override?.bucket === bucket) return override.open;
  if (bucket === 'summary' && childInspected) return true;
  return shouldAutoExpandActivityGroup(items, phase);
}
