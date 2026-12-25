import type { AppServerItem } from '@agent-yard/protocol';
import type { PlanStepStatus, TurnPlan } from '../../conversation/turn-types.ts';
import type { AcpScheduleInfo, AcpSubagentInfo } from '../acp-types.ts';
import type {
  AcpDialect,
  AcpDialectCommandDisplay,
  AcpDialectToolContext,
  AcpDialectTranslation,
  AcpSummaryToolDisposition,
} from './types.ts';

const SUBAGENT_UUID_RE = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
const SUBAGENT_CONVID_RE = /conversationId["']?\s*[:=]\s*["']?([a-z0-9_-]{8,})/i;
const BUILTIN_SLASH_COMMANDS = [
  'goal', 'compact', 'schedule', 'browser', 'plan', 'grill-me', 'teamwork', 'learn', 'boost', 'swarm', 'usage',
] as const;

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

function mapPlanStepStatus(status?: string): PlanStepStatus {
  if (status === 'completed' || status === 'done') return 'completed';
  if (status === 'in_progress' || status === 'inProgress') return 'inProgress';
  return 'pending';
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

function resolveInput(context: AcpDialectToolContext): Record<string, unknown> {
  return asRecord(context.rawInput !== undefined ? context.rawInput : context.rawArgs);
}

function isUpdateFocus(context: AcpDialectToolContext, input: Record<string, unknown>): boolean {
  return context.toolName === 'update_focus'
    || /^(?:Run\s+)?update_focus$/i.test(context.title.trim())
    || (typeof input.focus === 'string' && Object.keys(input).length === 1);
}

function extractFocus(context: AcpDialectToolContext, input: Record<string, unknown>): string | null {
  if (!isUpdateFocus(context, input)) return null;
  return typeof input.focus === 'string' ? input.focus.trim() : '';
}

function isUpdateSteps(context: AcpDialectToolContext, input: Record<string, unknown>): boolean {
  return context.toolName === 'update_steps'
    || /^(?:Run\s+)?update_steps$/i.test(context.title.trim())
    || Array.isArray(input.steps);
}

function extractStepsPlan(context: AcpDialectToolContext, input: Record<string, unknown>): TurnPlan | null {
  if (!isUpdateSteps(context, input)) return null;
  const steps = Array.isArray(input.steps)
    ? input.steps
      .map(entry => asRecord(entry))
      .filter(entry => typeof entry.title === 'string' && entry.title.trim())
      .map(entry => ({
        step: String(entry.title).trim(),
        status: mapPlanStepStatus(typeof entry.status === 'string' ? entry.status : undefined),
      }))
    : [];
  return { explanation: null, steps };
}

interface ResolvedScheduleInput {
  durationMs: number;
  prompt?: string;
  cronExpression?: string;
  timerCondition?: string;
  isDaemon?: boolean;
  maxIterations?: number;
}

function resolveScheduleInput(context: AcpDialectToolContext, input: Record<string, unknown>): ResolvedScheduleInput | null {
  const prompt = firstString(input, ['Prompt', 'prompt', 'reason', 'message']);
  const cronExpression = firstString(input, ['CronExpression', 'cronExpression', 'cron']);
  const timerCondition = firstString(input, ['TimerCondition', 'timerCondition']);
  const hasDurationKey = input.DurationSeconds !== undefined
    || input.durationSeconds !== undefined
    || input.seconds !== undefined;
  const hasCronKey = input.CronExpression !== undefined
    || input.cronExpression !== undefined
    || input.cron !== undefined;
  const hasDurationMs = typeof input.durationMs === 'number' || typeof input.duration_ms === 'number';
  const matches = context.toolName === 'schedule'
    || /^(?:Run\s+)?(?:schedule|sleep|wait|delay)$/i.test(context.title.trim())
    || hasDurationKey
    || hasCronKey
    || (hasDurationMs && (prompt !== undefined || timerCondition !== undefined));
  if (!matches) return null;

  const rawDurMs = typeof input.durationMs === 'number' ? input.durationMs
    : typeof input.duration_ms === 'number' ? input.duration_ms
    : undefined;
  const rawDurSec = typeof input.DurationSeconds === 'number' ? input.DurationSeconds
    : typeof input.durationSeconds === 'number' ? input.durationSeconds
    : typeof input.seconds === 'number' ? input.seconds
    : undefined;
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

function extractSchedule(context: AcpDialectToolContext): AcpScheduleInfo | null {
  const input = resolveInput(context);
  const resolved = resolveScheduleInput(context, input);
  if (!resolved) return null;
  const startedAtMs = context.startedAtMs;
  const cronExpression = resolved.cronExpression;
  const fireAtMs = !cronExpression && startedAtMs !== undefined && resolved.durationMs > 0
    ? startedAtMs + resolved.durationMs
    : undefined;
  const state: AcpScheduleInfo['state'] =
    context.status === 'failed' || context.status === 'error'
      ? 'cancelled'
      : cronExpression
        ? 'scheduled'
        : context.hasSubsequentActivity === true
          ? 'fired'
          : startedAtMs === undefined
            ? 'fired'
            : 'scheduled';
  return {
    id: context.toolCallId,
    mode: 'scheduled',
    state,
    durationMs: resolved.durationMs,
    ...(startedAtMs !== undefined ? { startedAtMs } : {}),
    ...(fireAtMs !== undefined ? { fireAtMs } : {}),
    ...(resolved.prompt ? { prompt: resolved.prompt } : {}),
    ...(cronExpression ? { cronExpression } : {}),
    ...(resolved.timerCondition ? { timerCondition: resolved.timerCondition } : {}),
    ...(resolved.isDaemon ? { isDaemon: true } : {}),
    ...(resolved.maxIterations !== undefined ? { maxIterations: resolved.maxIterations } : {}),
  };
}

function isCallMcpTool(context: AcpDialectToolContext, input: Record<string, unknown>): boolean {
  return context.toolName === 'call_mcp_tool'
    || (typeof input.ServerName === 'string' && typeof input.ToolName === 'string');
}

function isInvokeSubagent(context: AcpDialectToolContext, input: Record<string, unknown>): boolean {
  return context.toolName === 'invoke_subagent'
    || /^(?:Run\s+)?invoke_subagent$/i.test(context.title.trim())
    || (typeof input.TypeName === 'string' && typeof input.Role === 'string');
}

function toolResult(context: AcpDialectToolContext, outputText: string): {
  result: Record<string, unknown> | null;
  error: { message: string } | null;
} {
  const structuredContent = context.rawOutput && typeof context.rawOutput === 'object' && !Array.isArray(context.rawOutput)
    ? context.rawOutput as Record<string, unknown>
    : undefined;
  const result = outputText || structuredContent
    ? {
        ...(outputText ? { content: [{ type: 'text', text: outputText }] } : { content: [] }),
        ...(structuredContent ? { structuredContent } : {}),
      }
    : null;
  return {
    result,
    error: mapStatus(context.status) === 'failed' ? { message: outputText || 'Tool failed' } : null,
  };
}

function extractSubagent(context: AcpDialectToolContext): AcpSubagentInfo | null {
  const input = resolveInput(context);
  if (!isInvokeSubagent(context, input)) return null;
  const outputRecord = asRecord(context.rawOutput);
  const outputText = extractText(context.content, context.rawOutput);
  const id = (typeof outputRecord.conversationId === 'string' && outputRecord.conversationId.trim())
    || SUBAGENT_CONVID_RE.exec(outputText)?.[1]
    || SUBAGENT_UUID_RE.exec(outputText)?.[1]
    || '';
  if (!id) return null;
  const name = firstString(input, ['Role', 'role', 'TypeName'])
    || context.title.replace(/^Run\s+/i, '').trim()
    || 'Subagent';
  const rawStatus = context.status;
  const status: AcpSubagentInfo['status'] =
    rawStatus === 'in_progress' || rawStatus === 'inProgress' || rawStatus === 'pending' ? 'running'
      : rawStatus === 'failed' || rawStatus === 'error' ? 'errored'
        : rawStatus === 'completed' ? 'completed'
          : undefined;
  return { id, name, ...(status ? { status } : {}) };
}

function extractCommandDisplay(context: AcpDialectToolContext): AcpDialectCommandDisplay | null {
  const isExecute = context.toolName === 'run_command' || (context.toolKind ?? '').toLowerCase() === 'execute';
  if (!isExecute) return null;
  const input = resolveInput(context);
  const command = firstString(input, ['CommandLine', 'command', 'cmd', 'script']) ?? context.title;
  let summary = firstString(input, ['toolSummary']);
  if (!summary && /^\s*rspill\s+run\s+--b64\b/.test(command)) summary = 'Run shell command';
  return { command, ...(summary ? { summary } : {}) };
}

function normalizeExecuteOutput(rawText: string, exitCode: number | null): { output: string; exitCode: number | null } {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const envelopeMatch = normalized.match(/^(?:Duration:\s*[^\n]+\n)?Command exited with code (-?\d+)\.\n*(?:Command output:\n)?([\s\S]*)$/);
  if (envelopeMatch) {
    return {
      output: envelopeMatch[2] ?? '',
      exitCode: exitCode ?? Number(envelopeMatch[1]),
    };
  }
  const codeMatch = normalized.match(/^Command exited with code (-?\d+)\./m);
  return {
    output: normalized,
    exitCode: exitCode ?? (codeMatch ? Number(codeMatch[1]) : null),
  };
}

export const antigravityDialect: AcpDialect = {
  id: 'antigravity',
  aliases: ['agy'],
  builtinSlashCommands: BUILTIN_SLASH_COMMANDS,
  translateToolCall(context): AcpDialectTranslation {
    const id = `acp-tool-${context.toolCallId}`;
    const input = resolveInput(context);

    const focus = extractFocus(context, input);
    if (focus !== null) {
      return {
        handled: true,
        item: focus
          ? { id, type: 'reasoning', summary: [focus], content: [focus] } as AppServerItem
          : null,
      };
    }

    const plan = extractStepsPlan(context, input);
    if (plan !== null) {
      return { handled: true, item: null, ...(plan.steps.length ? { plan } : {}) };
    }

    const scheduleInput = resolveScheduleInput(context, input);
    if (scheduleInput !== null) {
      const schedule = extractSchedule(context)!;
      const status = mapStatus(context.status);
      const output = extractText(context.content, context.rawOutput);
      const rawArguments = context.rawInput !== undefined ? context.rawInput : context.rawArgs;
      return {
        handled: true,
        item: {
          id,
          type: 'sleep',
          durationMs: schedule.durationMs,
          status,
          mode: 'scheduled',
          scheduleState: schedule.state,
          ...(schedule.fireAtMs !== undefined ? { fireAtMs: schedule.fireAtMs } : {}),
          ...(schedule.prompt ? { prompt: schedule.prompt } : {}),
          ...(schedule.cronExpression ? { cronExpression: schedule.cronExpression } : {}),
          ...(schedule.timerCondition ? { timerCondition: schedule.timerCondition } : {}),
          ...(schedule.isDaemon ? { isDaemon: true } : {}),
          ...(schedule.maxIterations !== undefined ? { maxIterations: schedule.maxIterations } : {}),
          ...(context.startedAtMs !== undefined ? { startedAtMs: context.startedAtMs } : {}),
          ...(context.completedAtMs !== undefined ? { completedAtMs: context.completedAtMs } : {}),
          ...(output ? { output } : {}),
          ...(rawArguments !== undefined ? { arguments: rawArguments } : {}),
        } as unknown as AppServerItem,
      };
    }

    if (isCallMcpTool(context, input)) {
      const outputText = extractText(context.content, context.rawOutput);
      const { result, error } = toolResult(context, outputText);
      const server = typeof input.ServerName === 'string' && input.ServerName.trim() ? input.ServerName.trim() : 'acp';
      const strippedTitle = context.title.replace(/^Run\s+/i, '').trim() || 'Tool call';
      const tool = typeof input.ToolName === 'string' && input.ToolName.trim() ? input.ToolName.trim() : strippedTitle;
      return {
        handled: true,
        item: {
          id,
          type: 'mcpToolCall',
          server,
          tool,
          status: mapStatus(context.status),
          arguments: input.Arguments ?? {},
          result,
          error,
          acpToolKind: context.toolKind ?? 'other',
          acpLocations: context.locations ?? [],
        } as unknown as AppServerItem,
      };
    }

    if (isInvokeSubagent(context, input)) {
      const outputText = extractText(context.content, context.rawOutput);
      const { result, error } = toolResult(context, outputText);
      const typeName = typeof input.TypeName === 'string' ? input.TypeName : undefined;
      const role = typeof input.Role === 'string' ? input.Role : undefined;
      const tool = typeName && role ? `${typeName}: ${role}` : (role || typeName || 'subagent');
      return {
        handled: true,
        item: {
          id,
          type: 'mcpToolCall',
          server: 'subagent',
          tool,
          status: mapStatus(context.status),
          arguments: input,
          result,
          error,
          acpToolKind: context.toolKind ?? 'other',
          acpLocations: context.locations ?? [],
        } as unknown as AppServerItem,
      };
    }

    return { handled: false, item: null };
  },
  classifySummaryTool(context): AcpSummaryToolDisposition | null {
    const input = resolveInput(context);
    const focus = extractFocus(context, input);
    if (focus !== null) return { kind: 'reasoning', hasText: focus.length > 0 };
    const plan = extractStepsPlan(context, input);
    if (plan !== null) return { kind: 'plan', plan };
    if (resolveScheduleInput(context, input) !== null) {
      const schedule = extractSchedule(context);
      if (schedule) return { kind: 'schedule', schedule };
    }
    return null;
  },
  normalizeExecuteOutput,
  extractCommandDisplay,
  extractSubagent,
  extractSchedule,
  mapPlanStepStatus,
};
