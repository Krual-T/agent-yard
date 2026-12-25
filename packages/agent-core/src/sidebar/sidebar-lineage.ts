import type { StartupThread, ThreadLineageRef } from '@agent-yard/protocol';

export interface LineageStats {
  total: number;
  running: number;
  approval: number;
  error: number;
  completed: number;
}

export type SidebarLineageStats = LineageStats;

export interface SidebarLineageGroup<T extends StartupThread & { hostId: string } = StartupThread & { hostId: string }> {
  root: T;
  children: T[];
  breakoutChildren: T[];
  stats: SidebarLineageStats;
  effectiveRecencyAt: number;
}

export type LineageGroup<T extends StartupThread & { hostId: string } = StartupThread & { hostId: string }> = SidebarLineageGroup<T>;

function key(ref: ThreadLineageRef): string {
  return `${ref.engine}:${ref.hostId}:${ref.id}`;
}

function threadKey(thread: StartupThread & { hostId: string }): string {
  return key({
    engine: thread.engine ?? 'codex',
    hostId: thread.hostId || 'local',
    id: thread.id,
  });
}

function parentKey(thread: StartupThread & { hostId: string }): string | undefined {
  return thread.parentThread ? key(thread.parentThread) : undefined;
}

function isAttention(thread: StartupThread): boolean {
  return thread.attention === 'approval' || thread.attention === 'input';
}

function isError(thread: StartupThread): boolean {
  return !thread.active && !isAttention(thread) && !!thread.error;
}

function recency(thread: StartupThread): number {
  return typeof thread.recencyAt === 'number' && Number.isFinite(thread.recencyAt) ? thread.recencyAt : 0;
}

function childOrder<T extends StartupThread>(a: T, b: T): number {
  const rank = (thread: StartupThread) => isError(thread) || isAttention(thread) ? 0 : thread.active ? 1 : 2;
  const rankDelta = rank(a) - rank(b);
  if (rankDelta) return rankDelta;
  const recencyDelta = recency(b) - recency(a);
  if (recencyDelta) return recencyDelta;
  return a.id.localeCompare(b.id);
}

/**
 * Collapse a visible thread list into B1 lineage groups. Every descendant is
 * attached to its highest visible ancestor, while preserving its original
 * `parentThread` reference for indentation and cross-engine navigation.
 */
export function groupSidebarLineage<T extends StartupThread & { hostId: string }>(
  threads: readonly T[],
): SidebarLineageGroup<T>[] {
  const byKey = new Map(threads.map(thread => [threadKey(thread), thread]));
  const rootByKey = new Map<string, T>();
  const descendantsByRoot = new Map<string, T[]>();

  const findVisibleRoot = (thread: T): T => {
    const cached = rootByKey.get(threadKey(thread));
    if (cached) return cached;
    const seen = new Set<string>();
    let cursor = thread;
    while (cursor.parentThread) {
      const currentKey = threadKey(cursor);
      if (seen.has(currentKey)) break;
      seen.add(currentKey);
      const parent = byKey.get(parentKey(cursor)!);
      if (!parent) break;
      cursor = parent;
    }
    rootByKey.set(threadKey(thread), cursor);
    return cursor;
  };

  for (const thread of threads) {
    if (!thread.parentThread) {
      rootByKey.set(threadKey(thread), thread);
      continue;
    }
    const root = findVisibleRoot(thread);
    if (root !== thread) {
      const rootKey = threadKey(root);
      const descendants = descendantsByRoot.get(rootKey) ?? [];
      descendants.push(thread);
      descendantsByRoot.set(rootKey, descendants);
    }
  }

  const roots = threads.filter(thread => findVisibleRoot(thread) === thread);
  return roots
    .map(root => {
      const children = (descendantsByRoot.get(threadKey(root)) ?? []).slice().sort(childOrder);
      const stats = children.reduce<SidebarLineageStats>((result, child) => {
        result.total++;
        if (child.active) result.running++;
        if (isAttention(child)) result.approval++;
        if (isError(child)) result.error++;
        return result;
      }, { total: 0, running: 0, approval: 0, error: 0, completed: 0 });
      stats.completed = stats.total - stats.running - stats.approval - stats.error;
      const effectiveRecencyAt = children.reduce((latest, child) => {
        return child.active || isAttention(child) || isError(child) ? Math.max(latest, recency(child)) : latest;
      }, recency(root));
      return {
        root,
        children,
        breakoutChildren: children.filter(child => isAttention(child) || isError(child)),
        stats,
        effectiveRecencyAt,
      };
    })
    .sort((a, b) => b.effectiveRecencyAt - a.effectiveRecencyAt || a.root.id.localeCompare(b.root.id));
}
