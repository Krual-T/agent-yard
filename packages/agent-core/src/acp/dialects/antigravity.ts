import type { AppServerItem } from '@agent-yard/protocol';
import type { TurnPlan } from '../../conversation/turn-types.ts';
import type { AcpDialect, AcpDialectToolContext, AcpDialectTranslation } from './types.ts';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function firstString(obj: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function mapStatus(status?: string): 'inProgress' | 'completed' | 'failed' {
  if (status === 'completed') return 'completed';
  if (status === 'failed' || status === 'error') return 'failed';
  return 'inProgress';
}

function extractText(content?: AcpDialectToolContext['content'], rawOutput?: unknown): string {
  const parts: string[] = [];
  for (const block of content ?? []) {
    if (typeof block.text === 'string' && block.text) parts.push(block.text);
    else if (typeof block.content?.text === 'string' && block.content.text) parts.push(block.content.text);
  }
  if (parts.length) return parts.join('\n');
  if (typeof rawOutput === 'string') return rawOutput;
  if (rawOutput != null) {
    try { return JSON.stringify(rawOutput, null, 2); } catch { return String(rawOutput); }
  }
  return '';
}

function focusText(context: AcpDialectToolContext): string | null {
  const input = asRecord(context.rawInput);
  if (/^(?:Run\s+)?update_focus$/i.test(context.title.trim())
    || (typeof input.focus === 'string' && Object.keys(input).length === 1)) {
    return typeof input.focus === 'string' ? input.focus.trim() : '';
  }
  return null;
}

function updateSteps(context: AcpDialectToolContext): TurnPlan | null {
  const input = asRecord(context.rawInput);
  if (!/^(?:Run\s+)?update_steps$/i.test(context.title.trim()) && !Array.isArray(input.steps)) return null;
  const steps = Array.isArray(input.steps)
    ? input.steps
      .map(entry => asRecord(entry))
      .filter(entry => typeof entry.title === 'string' && entry.title.trim())
      .map(entry => ({
        step: String(entry.title).trim(),
        status: entry.status === 'completed' || entry.status === 'done'
          ? 'completed' as const
          : entry.status === 'in_progress' || entry.status === 'inProgress'
            ? 'inProgress' as const
            : 'pending' as const,
      }))
    : [];
  return { explanation: null, steps };
}

function waitSchedule(context: AcpDialectToolContext): {
  durationMs: number;
  prompt?: string;
  cronExpression?: string;
  timerCondition?: string;
  isDaemon?: boolean;
  maxIterations?: number;
} | null {
  const input = asRecord(context.rawInput);
  const titleMatch = /^(?:Run\s+)?(?:schedule|sleep|wait|delay)$/i.test(context.title.trim());
  const rawDurSec = typeof input.DurationSeconds === 'number' ? input.DurationSeconds
    : typeof input.durationSeconds === 'number' ? input.durationSeconds
    : typeof input.seconds === 'number' ? input.seconds
    : undefined;
  const rawDurMs = typeof input.durationMs === 'number' ? input.durationMs
    : typeof input.duration_ms === 'number' ? input.duration_ms
    : undefined;
  const cronExpression = firstString(input, ['CronExpression', 'cronExpression', 'cron']);
  const timerCondition = firstString(input, ['TimerCondition', 'timerCondition']);
  const prompt = firstString(input, ['Prompt', 'prompt', 'reason', 'message']);
  if (!titleMatch && rawDurSec === undefined && cronExpression === undefined
    && !(rawDurMs !== undefined && (prompt !== undefined || timerCondition !== undefined))) {
    return null;
  }
  const durationMs = rawDurMs !== undefined && Number.isFinite(rawDurMs) && rawDurMs >= 0
    ? Math.round(rawDurMs)
    : rawDurSec !== undefined && Number.isFinite(rawDurSec) && rawDurSec >= 0
      ? Math.round(rawDurSec * 1000)
      : 0;
  const maxIterations = typeof input.MaxIterations === 'number' && Number.isFinite(input.MaxIterations)
    ? input.MaxIterations
    : typeof input.maxIterations === 'number' && Number.isFinite(input.maxIterations)
      ? input.maxIterations
      : undefined;
  return {
    durationMs,
    ...(prompt ? { prompt } : {}),
    ...(cronExpression ? { cronExpression } : {}),
    ...(timerCondition ? { timerCondition } : {}),
    ...(input.IsDaemon === true || input.isDaemon === true ? { isDaemon: true } : {}),
    ...(maxIterations !== undefined ? { maxIterations } : {}),
  };
}

export const antigravityDialect: AcpDialect = {
  id: 'antigravity',
  translateToolCall(context): AcpDialectTranslation {
    const id = `acp-tool-${context.toolCallId}`;
    const focus = focusText(context);
    if (focus !== null) {
      return {
        handled: true,
        item: focus
          ? { id, type: 'reasoning', summary: [focus], content: [focus] } as AppServerItem
          : null,
      };
    }
    const plan = updateSteps(context);
    if (plan !== null) return { handled: true, item: null, ...(plan.steps.length ? { plan } : {}) };
    const schedule = waitSchedule(context);
    if (schedule !== null) {
      const status = mapStatus(context.status);
      const output = extractText(context.content, context.rawOutput);
      return {
        handled: true,
        item: {
          id,
          type: 'sleep',
          durationMs: schedule.durationMs,
          status,
          ...(schedule.prompt ? { prompt: schedule.prompt } : {}),
          ...(schedule.cronExpression ? { cronExpression: schedule.cronExpression } : {}),
          ...(schedule.timerCondition ? { timerCondition: schedule.timerCondition } : {}),
          ...(schedule.isDaemon ? { isDaemon: true } : {}),
          ...(schedule.maxIterations !== undefined ? { maxIterations: schedule.maxIterations } : {}),
          ...(context.startedAtMs !== undefined ? { startedAtMs: context.startedAtMs } : {}),
          ...(context.completedAtMs !== undefined ? { completedAtMs: context.completedAtMs } : {}),
          ...(output ? { output } : {}),
          ...(context.rawInput !== undefined ? { arguments: context.rawInput } : {}),
        } as unknown as AppServerItem,
      };
    }
    return { handled: false, item: null };
  },
};
