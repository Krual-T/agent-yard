import { homedir } from 'node:os';
import { join } from 'node:path';
import type { ThreadLineageRef } from '@agent-yard/protocol';
import { normalizeHarnessInput } from '../../tools/yard-mcp-host.ts';
import { getAcpHostAdapter } from '../acp/adapters/index.ts';
import type { AcpHostAdapter, AcpHostAdapterContext } from '../acp/adapters/types.ts';
import type { ThreadLineageStore } from './thread-lineage-store.ts';

const DEFAULT_RECENT_DELAYS_MS = [700, 2_500] as const;
const DEFAULT_RECENT_WINDOW_MS = 120_000;

interface FileCursor {
  mtimeMs: number;
  size: number;
}

export interface TranscriptLineageReconcilerOptions {
  geminiDir?: string;
  harnessId?: string;
  adapter?: AcpHostAdapter;
  adapterContext?: AcpHostAdapterContext;
  lineageStore: ThreadLineageStore;
  onChanged?: () => void | Promise<void>;
}

export interface ReconcileTranscriptOptions {
  /** Only inspect external transcript files whose mtimeMs >= now - recentWindowMs. */
  recentWindowMs?: number;
  nowMs?: number;
}

export class TranscriptLineageReconciler {
  private readonly adapter: AcpHostAdapter;
  private readonly adapterContext: AcpHostAdapterContext;
  private readonly lineageStore: ThreadLineageStore;
  private readonly onChanged?: () => void | Promise<void>;
  private readonly cache = new Map<string, FileCursor>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private inFlight: Promise<number> | undefined;

  constructor(options: TranscriptLineageReconcilerOptions) {
    const harnessId = options.harnessId ?? 'antigravity';
    this.adapter = options.adapter ?? getAcpHostAdapter(harnessId);
    this.adapterContext = options.adapterContext ?? {
      harnessId,
      bin: '',
      geminiDir: options.geminiDir?.trim() || join(homedir(), '.gemini'),
    };
    this.lineageStore = options.lineageStore;
    this.onChanged = options.onChanged;
  }

  hasBrainConversation(conversationId: string): boolean {
    return this.adapter.hasExternalSession?.(conversationId, this.adapterContext) ?? false;
  }

  async reconcile(options: ReconcileTranscriptOptions = {}): Promise<number> {
    if (this.inFlight) return this.inFlight;
    const task = this.reconcileOnce(options).finally(() => {
      if (this.inFlight === task) this.inFlight = undefined;
    });
    this.inFlight = task;
    return task;
  }

  scheduleRecentProbe(
    delaysMs: readonly number[] = DEFAULT_RECENT_DELAYS_MS,
    recentWindowMs = DEFAULT_RECENT_WINDOW_MS,
  ): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const delay of delaysMs) {
      if (!Number.isFinite(delay) || delay < 0) continue;
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        void this.reconcile({ recentWindowMs }).catch(() => {});
      }, delay);
      timer.unref?.();
      this.timers.add(timer);
    }
  }

  close(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  private async reconcileOnce(options: ReconcileTranscriptOptions): Promise<number> {
    if (!this.adapter.listExternalLineageCandidates || !this.adapter.scanExternalLineageTranscript) return 0;

    let candidates;
    try {
      candidates = await this.adapter.listExternalLineageCandidates(this.adapterContext);
    } catch {
      return 0;
    }

    const nowMs = options.nowMs ?? Date.now();
    const recentWindowMs = options.recentWindowMs;
    let linked = 0;
    for (const candidate of candidates) {
      if (recentWindowMs !== undefined && candidate.mtimeMs < nowMs - recentWindowMs) continue;
      const previous = this.cache.get(candidate.transcriptPath);
      if (previous && previous.mtimeMs === candidate.mtimeMs && previous.size === candidate.size) continue;

      let scan;
      try {
        scan = await this.adapter.scanExternalLineageTranscript(candidate.transcriptPath);
      } catch {
        continue;
      }
      if (!scan) continue;

      for (const child of scan.children) {
        const resolved = normalizeHarnessInput(child.harness);
        if (!resolved || !child.threadId) continue;
        const childRef: ThreadLineageRef = {
          engine: resolved.engine,
          hostId: resolved.engine === 'acp' ? 'local' : child.hostId || 'local',
          id: child.threadId,
        };
        if (resolved.engine === 'acp' && childRef.hostId === 'local' && childRef.id === candidate.parentSessionId) continue;
        if (this.lineageStore.parentOf(childRef)) continue;
        try {
          this.lineageStore.link(childRef, { engine: 'acp', hostId: 'local', id: candidate.parentSessionId });
          linked++;
        } catch {
          // A malformed or cyclic historical edge must not block other candidates.
        }
      }
      if (!scan.incompleteTail) {
        this.cache.set(candidate.transcriptPath, { mtimeMs: candidate.mtimeMs, size: candidate.size });
      }
    }

    if (linked > 0) {
      await this.lineageStore.flush();
      await this.onChanged?.();
    }
    return linked;
  }
}
