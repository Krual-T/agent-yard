import type { AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { planStatusFromTodo, todoStatusFromPlan, type HookEntry, type HookRun, type ObservedHookRun, type PlanStep, type TurnPlan, type WorkspaceTurn } from './turn-types.ts';
import { appServerRetainedItemTypes } from './turn-display-model.ts';

export function lastMatching<T>(values: Iterable<T>, match: (value: T) => boolean): T | undefined {
  let latest: T | undefined;
  for (const value of values) if (match(value)) latest = value;
  return latest;
}

export function latestPlanProposal(turns: readonly WorkspaceTurn[]) {
  const turn = turns.at(-1);
  if (!turn || turn.status !== 'completed' || turn.planResolved) return;
  const item = lastMatching(turn.items, item => item.type === 'plan' && typeof item.text === 'string' && !!item.text.trim());
  if (item && typeof item.text === 'string') return { turnId: turn.id, itemId: item.id, text: item.text.trim() };
}

export function readTurnPlan(params: Record<string, unknown>): TurnPlan | undefined {
  if (!Array.isArray(params.plan)) return;
  const steps: PlanStep[] = [];
  for (const value of params.plan) {
    const { step, status } = record(value);
    const normalized = planStatusFromTodo(status);
    if (typeof step !== 'string' || !step.trim() || normalized == null) return;
    steps.push({ step, status: normalized });
  }
  return { explanation: typeof params.explanation === 'string' ? params.explanation : null, steps };
}

/** Host turn/plan/updated pushes one todo-list item into the turn. The latest
 * update replaces the earlier item for that turn instead of accumulating. */
export function todoListItemFromPlan(turnId: string, plan: TurnPlan) {
  return {
    id: `todo-list:${turnId}`,
    type: 'todo-list' as const,
    explanation: plan.explanation,
    plan: plan.steps.map(step => ({ step: step.step, status: todoStatusFromPlan(step.status) })),
  };
}

/** Read the latest non-empty todo-list item in a turn. */
export function latestTodoListItem(items: readonly AppServerItem[]): AppServerItem | undefined {
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index]!;
    if (item.type !== 'todo-list' && item.type !== 'todoList') continue;
    if (Array.isArray(item.plan) && item.plan.length > 0) return item;
  }
  return undefined;
}

/** Convert a todo-list item back to the yard plan state. */
export function turnPlanFromTodoItem(item: AppServerItem): TurnPlan | undefined {
  if (!Array.isArray(item.plan)) return;
  const steps: PlanStep[] = [];
  for (const value of item.plan) {
    const { step, status } = record(value);
    const normalized = planStatusFromTodo(status);
    if (typeof step !== 'string' || !step.trim() || normalized == null) return;
    steps.push({ step, status: normalized });
  }
  return { explanation: typeof item.explanation === 'string' ? item.explanation : null, steps };
}

export function readHookRun(value: unknown): HookRun | undefined {
  const run = record(value);
  if (typeof run.id !== 'string' || !run.id || typeof run.eventName !== 'string' || typeof run.source !== 'string' ||
      !['running', 'completed', 'failed', 'blocked', 'stopped'].includes(String(run.status))) return;
  const entries: HookEntry[] = Array.isArray(run.entries) ? run.entries.flatMap(value => {
    const entry = record(value);
    // Context entries are instructions for the model, rather than user feedback.
    return typeof entry.text === 'string' && ['error', 'warning', 'stop', 'feedback'].includes(String(entry.kind))
      ? [{ kind: entry.kind as HookEntry['kind'], text: entry.text }] : [];
  }) : [];
  return { id: run.id, eventName: run.eventName, source: run.source, status: run.status as HookRun['status'],
    statusMessage: typeof run.statusMessage === 'string' ? run.statusMessage : null,
    completedAt: typeof run.completedAt === 'number' ? run.completedAt : null, entries };
}

/** Match the pinned client's completed-turn statistics, including stopped runs. */
export function finishedHookRuns(turn: WorkspaceTurn): readonly ObservedHookRun[] | undefined {
  if (turn.status === 'inProgress') return;
  const runs = turn.hookRuns?.filter(({ run }) => run.status !== 'running');
  return runs?.length ? runs : undefined;
}

/** Reused hook IDs represent new executions after a completed run. */
export function upsertHookRun(previous: readonly ObservedHookRun[] = [], run: HookRun): readonly ObservedHookRun[] {
  let at = -1;
  for (let index = previous.length - 1; index >= 0; index--) if (previous[index]!.run.id === run.id &&
      (previous[index]!.run.status === 'running' || run.completedAt !== null && previous[index]!.run.completedAt === run.completedAt)) { at = index; break; }
  if (at >= 0) return previous.map((entry, index) => index === at ? { id: entry.id, run } : entry);
  const count = previous.filter(entry => entry.run.id === run.id).length;
  return [...previous, { id: count ? run.id + ':' + count : run.id, run }];
}

/** CLI 0.169 renamed autoApprovalReview to guardianApprovalReview. Both
 * notifications carry the same review payload; receiving one proves that the
 * backend's configured reviewer actually ran. No review is inferred from tools. */
export function reviewEvent(method: string, params: Record<string, unknown>, previous?: AppServerItem): AppServerItem | undefined {
  if (!/^item\/(?:autoApprovalReview|guardianApprovalReview)\/(?:started|completed)$/.test(method)) return;
  const review = record(params.review);
  if (typeof params.reviewId !== 'string' || !params.reviewId ||
      !['inProgress', 'approved', 'denied', 'timedOut', 'aborted'].includes(String(review.status))) return;
  if (previous && previous.status !== 'inProgress' && review.status === 'inProgress') return;
  return { ...previous, id: 'automatic-approval-review:' + params.reviewId, type: 'automaticApprovalReview',
    targetItemId: params.targetItemId, action: params.action, ...review,
    startedAtMs: previous?.startedAtMs ?? params.startedAtMs,
    ...(typeof params.completedAtMs === 'number' ? { completedAtMs: params.completedAtMs } : {}),
  };
}

export function retainedStateItem(item: AppServerItem) {
  return appServerRetainedItemTypes.has(item.type);
}

export function notificationStateItem(item: AppServerItem) {
  return notificationStateTypes.has(item.type);
}

const notificationStateTypes = new Set([
  'automaticApprovalReview', 'forkedFromConversation', 'modelChanged',
  'modelRerouted', 'personalityChanged', 'remoteTaskCreated',
  'steeringUserMessage', 'worktreeInit', 'contextCompaction',
]);
