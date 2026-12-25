import { existsSync, statSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { ThreadLineageRef } from '@agent-yard/protocol';
import { normalizeHarnessInput } from '../../tools/yard-mcp-host.ts';
import type { ThreadLineageStore } from './thread-lineage-store.ts';

const DEFAULT_RECENT_DELAYS_MS = [700, 2_500] as const;
const DEFAULT_RECENT_WINDOW_MS = 120_000;

interface FileCursor {
  mtimeMs: number;
  size: number;
}

interface TranscriptStep {
  type: string;
  tool_calls?: unknown;
  content?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseTranscriptLine(line: string): TranscriptStep | null {
  try {
    const parsed = JSON.parse(line) as unknown;
    if (!isRecord(parsed) || typeof parsed.type !== 'string') return null;
    return parsed as unknown as TranscriptStep;
  } catch {
    return null;
  }
}

function isYardCreateThreadCall(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (name === 'yard_create_thread' || name === 'mcp_yard_yard_create_thread') return true;
  if (name !== 'call_mcp_tool' || !isRecord(value.args)) return false;
  const rawTool = typeof value.args.ToolName === 'string'
    ? value.args.ToolName.trim().replace(/^"+|"+$/g, '')
    : '';
  return rawTool === 'yard_create_thread';
}

function genericChildRef(content: unknown): { harness: string; hostId: string; threadId: string } | null {
  if (typeof content !== 'string') return null;
  const newlineObject = content.search(/\r?\n\{/);
  const body = content.startsWith('{')
    ? content
    : newlineObject >= 0 ? content.slice(newlineObject + (content[newlineObject] === '\r' ? 2 : 1)) : '';
  if (!body) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    parsed = undefined;
  }
  if (isRecord(parsed)
    && typeof parsed.harness === 'string'
    && typeof parsed.threadId === 'string') {
    return {
      harness: parsed.harness.trim(),
      hostId: typeof parsed.hostId === 'string' ? parsed.hostId.trim() : '',
      threadId: parsed.threadId.trim(),
    };
  }

  const prefix = body.slice(0, 2_048);
  const value = (key: string) => {
    const match = new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`).exec(prefix);
    return match?.[1]?.trim() ?? '';
  };
  const harness = value('harness');
  const hostId = value('hostId');
  const threadId = value('threadId');
  return harness && threadId ? { harness, hostId, threadId } : null;
}

function safeConversationId(conversationId: string): string | null {
  const value = conversationId.trim();
  if (!value || value === '.' || value === '..' || value.includes('/') || value.includes('\\')) return null;
  return value;
}

export interface TranscriptLineageReconcilerOptions {
  geminiDir?: string;
  lineageStore: ThreadLineageStore;
  onChanged?: () => void | Promise<void>;
}

export interface ReconcileTranscriptOptions {
  /** Only inspect transcript.jsonl files whose mtimeMs >= now - recentWindowMs. */
  recentWindowMs?: number;
  nowMs?: number;
}

export class TranscriptLineageReconciler {
  private readonly geminiDir: string;
  private readonly lineageStore: ThreadLineageStore;
  private readonly onChanged?: () => void | Promise<void>;
  private readonly cache = new Map<string, FileCursor>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private inFlight: Promise<number> | undefined;

  constructor(options: TranscriptLineageReconcilerOptions) {
    this.geminiDir = options.geminiDir?.trim() || join(homedir(), '.gemini');
    this.lineageStore = options.lineageStore;
    this.onChanged = options.onChanged;
  }

  hasBrainConversation(conversationId: string): boolean {
    const segment = safeConversationId(conversationId);
    if (!segment) return false;
    const path = join(this.geminiDir, 'antigravity-cli', 'brain', segment);
    try {
      return existsSync(path) && statSync(path).isDirectory();
    } catch {
      return false;
    }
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
    const brainDir = join(this.geminiDir, 'antigravity-cli', 'brain');
    let entries;
    try {
      entries = await readdir(brainDir, { withFileTypes: true });
    } catch {
      return 0;
    }

    const nowMs = options.nowMs ?? Date.now();
    const recentWindowMs = options.recentWindowMs;
    let linked = 0;
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const parentConvId = safeConversationId(entry.name);
      if (!parentConvId) continue;
      const transcriptPath = join(brainDir, parentConvId, '.system_generated', 'logs', 'transcript.jsonl');
      let fileStat;
      try {
        fileStat = await stat(transcriptPath);
      } catch {
        continue;
      }
      if (!fileStat.isFile()) continue;
      if (recentWindowMs !== undefined && fileStat.mtimeMs < nowMs - recentWindowMs) continue;
      const previous = this.cache.get(transcriptPath);
      if (previous && previous.mtimeMs === fileStat.mtimeMs && previous.size === fileStat.size) continue;

      let content: string;
      try {
        content = await readFile(transcriptPath, 'utf8');
      } catch {
        continue;
      }
      const steps = content.split(/\r?\n/).map(parseTranscriptLine);
      let lastStep = -1;
      for (let index = steps.length - 1; index >= 0; index--) {
        if (steps[index]) {
          lastStep = index;
          break;
        }
      }
      let incompleteTail = false;
      for (let index = 0; index < steps.length; index++) {
        const step = steps[index];
        if (!step || step.type !== 'PLANNER_RESPONSE' || !Array.isArray(step.tool_calls)) continue;
        const calls = step.tool_calls;
        const createIndexes = calls.flatMap((call, callIndex) => isYardCreateThreadCall(call) ? [callIndex] : []);
        if (!createIndexes.length) continue;

        const generic: TranscriptStep[] = [];
        for (let next = index + 1; next < steps.length; next++) {
          const following = steps[next];
          if (!following) continue;
          if (following.type !== 'GENERIC') break;
          generic.push(following);
        }
        if (index === lastStep && generic.length < calls.length) incompleteTail = true;

        for (const callIndex of createIndexes) {
          const child = genericChildRef(generic[callIndex]?.content);
          if (!child) continue;
          const resolved = normalizeHarnessInput(child.harness);
          if (!resolved || !child.threadId) continue;
          const childRef: ThreadLineageRef = {
            engine: resolved.engine,
            hostId: resolved.engine === 'acp' ? 'local' : child.hostId || 'local',
            id: child.threadId,
          };
          if (resolved.engine === 'acp' && childRef.hostId === 'local' && childRef.id === parentConvId) continue;
          if (this.lineageStore.parentOf(childRef)) continue;
          try {
            this.lineageStore.link(childRef, { engine: 'acp', hostId: 'local', id: parentConvId });
            linked++;
          } catch {
            // A malformed or cyclic historical edge must not block other files.
          }
        }
      }
      if (!incompleteTail) this.cache.set(transcriptPath, { mtimeMs: fileStat.mtimeMs, size: fileStat.size });
    }

    if (linked > 0) {
      await this.lineageStore.flush();
      await this.onChanged?.();
    }
    return linked;
  }
}
