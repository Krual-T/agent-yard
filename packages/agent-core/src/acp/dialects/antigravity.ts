import type { AppServerItem } from '@agent-yard/protocol';
import type { PlanStepStatus, TurnPlan } from '../../conversation/turn-types.ts';
import type { AcpQuestionItem, AcpQuestionRequest, AcpScheduleInfo, AcpSubagentInfo } from '../acp-types.ts';
import type {
  AcpArtifactInfo,
  AcpDialect,
  AcpDialectCommandDisplay,
  AcpDialectToolContext,
  AcpDialectTranslation,
  AcpSessionLinkTarget,
  AcpSummaryToolDisposition,
} from './types.ts';

const SUBAGENT_UUID_RE = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
const SUBAGENT_CONVID_RE = /conversationId["']?\s*[:=]\s*["']?([a-z0-9_-]{8,})/i;
const BUILTIN_SLASH_COMMANDS = [
  'goal', 'compact', 'schedule', 'browser', 'plan', 'grill-me', 'teamwork', 'learn', 'boost', 'swarm', 'usage', 'artifact',
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  if (!text) return value;
  try { return JSON.parse(text) as unknown; } catch { return value; }
}

function parsedRecord(value: unknown): Record<string, unknown> {
  return asRecord(parseJsonValue(value));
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
  return parsedRecord(context.rawInput !== undefined ? context.rawInput : context.rawArgs);
}

function truncateLabel(text: string, maxLength: number): string {
  const value = text.trim();
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

function isNamedTool(context: AcpDialectToolContext, name: string): boolean {
  return context.toolName === name || new RegExp(`^(?:Run\\s+)?${name}$`, 'i').test(context.title.trim());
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
  const taskStatus = typeof context.meta?.taskStatus === 'string' ? context.meta.taskStatus.trim().toUpperCase() : '';
  const state: AcpScheduleInfo['state'] =
    context.status === 'failed' || context.status === 'error' || ['CANCELLED', 'FAILED', 'ERROR'].includes(taskStatus)
      ? 'cancelled'
      : cronExpression
        ? 'scheduled'
        : taskStatus === 'DONE'
          ? 'fired'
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

function isAskQuestion(context: AcpDialectToolContext): boolean {
  return context.toolName === 'ask_question' || /^(?:Run\s+)?ask_question$/i.test(context.title.trim());
}

function isManageTask(context: AcpDialectToolContext): boolean {
  return context.toolName === 'manage_task' || /^(?:Run\s+)?manage_task$/i.test(context.title.trim());
}

function parseQuestions(value: unknown): AcpQuestionItem[] {
  const parsed = parseJsonValue(value);
  if (!Array.isArray(parsed)) return [];
  const questions: AcpQuestionItem[] = [];
  for (const entry of parsed) {
    const item = parsedRecord(entry);
    const question = firstString(item, ['question', 'Question', 'text', 'Text']);
    if (!question) continue;
    const options = parseJsonValue(item.options ?? item.Options);
    questions.push({
      id: `q${questions.length + 1}`, question,
      options: Array.isArray(options) ? options.flatMap(option => {
        const obj = asRecord(option);
        const label = typeof option === 'string' ? option.trim() : firstString(obj, ['label']);
        const description = firstString(obj, ['description']);
        return label ? [{ label, ...(description ? { description } : {}) }] : [];
      }) : [],
      multiSelect: Boolean(item.is_multi_select ?? item.isMultiSelect),
      allowCustom: true,
    });
  }
  return questions;
}

function extractQuestionRequest(context: AcpDialectToolContext): AcpQuestionRequest | null {
  if (!isAskQuestion(context)) return null;
  const input = resolveInput(context);
  const questions = parseQuestions(input.questions ?? input.Questions);
  if (!questions.length) return null;
  return { toolCallId: context.toolCallId, questions, status: context.status === 'pending' ? 'pending' : mapStatus(context.status) };
}

function isQuestionFallbackMessage(text: string, request: AcpQuestionRequest): boolean {
  const normalize = (line: string) => line.trim().replace(/[?？]$/, '').trimEnd();
  const remaining = [...request.questions];
  let current: AcpQuestionItem | undefined;
  let option = 0;
  for (const line of text.split(/\r?\n/).map(value => value.trim()).filter(Boolean)) {
    const index = remaining.findIndex(item => normalize(item.question) === normalize(line));
    if (index >= 0) {
      [current] = remaining.splice(index, 1);
      option = 0;
      continue;
    }
    const match = /^-\s+\[(\d+)\]\s+(.+)$/.exec(line);
    if (!match || Number(match[1]) !== option + 1 || current?.options[option]?.label !== match[2]) return false;
    option++;
  }
  return request.questions.length > 0 && !remaining.length;
}

function parseQuestionAnswers(text: string, count: number): Map<number, string[]> {
  const cleaned = text.split(/\r?\n/).filter(line => !/^\s*(?:Created At|Completed At|Duration):/i.test(line)).join('\n').trim();
  function split(source: string, pattern: RegExp) {
    const result = new Map<number, string[]>();
    const matches = [...source.matchAll(pattern)];
    matches.forEach((match, i) => {
      const body = source.slice(match.index + match[0].length, matches[i + 1]?.index).trim();
      const number = Number(match[1]);
      if (number > 0 && number <= count && body) result.set(number, [body]);
    });
    return result;
  }
  const answers = split(cleaned, /(?:^|\n)\s*A(\d+)\s*:[ \t]*/gi);
  if (count === 1 && !answers.size && cleaned) answers.set(1, [cleaned]);
  if (count > 1) {
    const shared = answers.get(1)?.[0];
    const broadcast = answers.size === count && [...answers.values()].every(([value]) => value === shared);
    if (!answers.size || broadcast) {
      const numbered = split(shared ?? cleaned, /(?:^|\n)\s*Q(\d+)\s*:[ \t]*/gi);
      if (!answers.size || numbered.size > 0) return numbered;
    }
  }
  return answers;
}

function translateAskQuestion(context: AcpDialectToolContext, id: string, input: Record<string, unknown>): AcpDialectTranslation {
  const questions = parseQuestions(input.questions ?? input.Questions);
  const answers = parseQuestionAnswers(extractText(context.content, context.rawOutput), questions.length);
  return {
    handled: true,
    item: {
      id,
      type: 'userInputResponse',
      completed: mapStatus(context.status) !== 'inProgress',
      questionsAndAnswers: questions.map((question, index) => ({
        id: `q${index + 1}`,
        question: question.question,
        answers: answers.get(index + 1) ?? [],
      })),
    },
  };
}

function translateManageTask(context: AcpDialectToolContext, id: string, input: Record<string, unknown>): AcpDialectTranslation {
  const action = firstString(input, ['Action', 'action'])?.toLowerCase() ?? 'status';
  const semanticTool = action === 'list' ? 'list_tasks'
    : action === 'kill' ? 'kill_task'
      : action === 'send_input' ? 'send_task_input' : 'task_status';
  const present = mapStatus(context.status) === 'inProgress';
  const activityLabel = present
    ? ({ list: 'Listing background tasks', status: 'Checking background task', kill: 'Stopping background task', send_input: 'Sending input to background task' } as Record<string, string>)[action] ?? 'Checking background task'
    : ({ list: 'Listed background tasks', status: 'Checked background task', kill: 'Stopped background task', send_input: 'Sent input to background task' } as Record<string, string>)[action] ?? 'Checked background task';
  const outputText = extractText(context.content, context.rawOutput);
  const { result, error } = toolResult(context, outputText);
  return {
    handled: true,
    item: {
      id,
      type: 'mcpToolCall',
      server: 'background-task',
      tool: semanticTool,
      status: mapStatus(context.status),
      arguments: input,
      result,
      error,
      acpToolKind: 'other',
      acpLocations: context.locations ?? [],
      activityLabel,
    } as unknown as AppServerItem,
  };
}

function translateAntigravityNativeTool(
  context: AcpDialectToolContext,
  id: string,
  input: Record<string, unknown>,
): AcpDialectTranslation | null {
  const present = mapStatus(context.status) === 'inProgress';
  const outputText = extractText(context.content, context.rawOutput);
  const { result, error } = toolResult(context, outputText);
  let server: string | undefined;
  let tool: string | undefined;
  let activityLabel: string | undefined;

  if (isNamedTool(context, 'list_resources')) {
    server = firstString(input, ['ServerName', 'serverName', 'server']) ?? 'mcp';
    activityLabel = server === 'mcp'
      ? (present ? 'Listing MCP resources' : 'Listed MCP resources')
      : (present ? `Listing resources on ${server}` : `Listed resources on ${server}`);
    tool = 'list_resources';
  } else if (isNamedTool(context, 'read_resource')) {
    server = firstString(input, ['ServerName', 'serverName', 'server']) ?? 'mcp';
    const uri = firstString(input, ['Uri', 'uri']);
    activityLabel = uri
      ? (present ? `Reading resource ${truncateLabel(uri, 80)}` : `Read resource ${truncateLabel(uri, 80)}`)
      : (present ? 'Reading MCP resource' : 'Read MCP resource');
    tool = 'read_resource';
  } else if (isNamedTool(context, 'send_message')) {
    server = 'subagent';
    tool = 'send_message';
    activityLabel = present ? 'Sending message to agent' : 'Sent message to agent';
  } else if (isNamedTool(context, 'manage_subagents')) {
    const action = firstString(input, ['Action', 'action'])?.toLowerCase() ?? 'list';
    server = 'subagent';
    tool = action === 'kill_all' ? 'kill_all_subagents' : action === 'kill' ? 'kill_subagent' : 'list_subagents';
    activityLabel = present
      ? action === 'list' ? 'Listing subagents'
        : action === 'kill' ? 'Stopping subagent'
          : action === 'kill_all' ? 'Stopping all subagents' : 'Managing subagents'
      : action === 'list' ? 'Listed subagents'
        : action === 'kill' ? 'Stopped subagent'
          : action === 'kill_all' ? 'Stopped all subagents' : 'Managed subagents';
  } else if (isNamedTool(context, 'define_subagent')) {
    const name = firstString(input, ['Name', 'name']);
    server = 'subagent';
    tool = name ? `define: ${name}` : 'define_subagent';
    activityLabel = name
      ? (present ? `Defining subagent ${name}` : `Defined subagent ${name}`)
      : (present ? 'Defining subagent' : 'Defined subagent');
  } else if (isNamedTool(context, 'run_workflow')) {
    const description = firstString(input, ['Description', 'description']);
    server = 'workflow';
    tool = 'run_workflow';
    activityLabel = description
      ? (present ? `Running workflow: ${truncateLabel(description, 80)}` : `Ran workflow: ${truncateLabel(description, 80)}`)
      : (present ? 'Running workflow' : 'Ran workflow');
  } else if (isNamedTool(context, 'swarm')) {
    const action = firstString(input, ['action', 'Action'])?.toLowerCase() ?? 'status';
    const name = firstString(input, ['name', 'Name']);
    server = 'swarm';
    tool = `swarm_${action}`;
    activityLabel = present
      ? action === 'status' ? 'Checking swarm status'
        : action === 'models' ? 'Listing swarm models'
          : action === 'add' ? (name ? `Spawning swarm worker ${name}` : 'Spawning swarm worker')
            : action === 'model' ? (name ? `Switching model for ${name}` : 'Switching swarm model')
              : action === 'kill' ? (name ? `Stopping swarm worker ${name}` : 'Stopping swarm worker')
                : action === 'title' ? 'Updating swarm title' : 'Managing swarm'
      : action === 'status' ? 'Checked swarm status'
        : action === 'models' ? 'Listed swarm models'
          : action === 'add' ? (name ? `Spawned swarm worker ${name}` : 'Spawned swarm worker')
            : action === 'model' ? (name ? `Switched model for ${name}` : 'Switched swarm model')
              : action === 'kill' ? (name ? `Stopped swarm worker ${name}` : 'Stopped swarm worker')
                : action === 'title' ? 'Updated swarm title' : 'Managed swarm';
  }

  if (!server || !tool || !activityLabel) return null;
  return {
    handled: true,
    item: {
      id,
      type: 'mcpToolCall',
      server,
      tool,
      status: mapStatus(context.status),
      arguments: input,
      result,
      error,
      acpToolKind: context.toolKind ?? 'other',
      acpLocations: context.locations ?? [],
      activityLabel,
    } as unknown as AppServerItem,
  };
}

function extractArtifact(context: AcpDialectToolContext): AcpArtifactInfo | null {
  const input = resolveInput(context);
  const rawMetadata = input.ArtifactMetadata ?? input.artifactMetadata ?? input.artifact ?? input.Artifact;
  const metadata = parsedRecord(rawMetadata);
  const userFacing = metadata.UserFacing === true || metadata.userFacing === true;
  if (!userFacing) return null;
  const location = Array.isArray(input.locations) ? parsedRecord(input.locations[0]) : {};
  const path = firstString(location, ['path', 'Path'])
    ?? context.locations?.[0]?.path
    ?? firstString(input, ['Path', 'path', 'file_path', 'filePath']);
  if (!path || /[\x00-\x1f\\]/.test(path)) return null;
  const summaryValue = metadata.Summary ?? metadata.summary;
  const summary = typeof summaryValue === 'string' && summaryValue.trim() ? summaryValue.trim() : undefined;
  const feedbackValue = metadata.RequestFeedback ?? metadata.requestFeedback;
  return {
    path,
    name: path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1) || path,
    ...(summary ? { summary } : {}),
    ...(feedbackValue !== undefined ? { requestFeedback: Boolean(feedbackValue) } : {}),
    userFacing: true,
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

const questionHarness = { id: 'antigravity', aliases: ['agy'] } as const;

const ANTIGRAVITY_RIBBON_OUTLINE_PATH =
  'M20.025 20.696C21.132 21.526 22.792 20.973 21.270 19.451C16.704 15.023 17.673 2.848 12.000 2.848' +
  'C6.327 2.848 7.296 15.023 2.730 19.451C1.070 21.111 2.868 21.526 3.975 20.696' +
  'C8.264 17.790 7.988 12.671 12.000 12.671C16.012 12.671 15.736 17.790 20.025 20.696Z';

export const antigravityDialect: AcpDialect & typeof questionHarness = {
  extractQuestionRequest,
  isQuestionFallbackMessage,
  formatQuestionAnswers(request, answers) {
    return request.questions.flatMap(({ id }, index) => {
      const text = (answers[id] ?? []).map(value => value.trim()).filter(Boolean).join(', ');
      return text ? [request.questions.length === 1 ? text : `Q${index + 1}: ${text}`] : [];
    }).join('\n') || 'Skip';
  },
  ...questionHarness,
  icon: {
    id: questionHarness.id,
    viewBox: '0 0 24 24',
    paths: [ANTIGRAVITY_RIBBON_OUTLINE_PATH],
  },
  builtinSlashCommands: BUILTIN_SLASH_COMMANDS,
  translateToolCall(context): AcpDialectTranslation {
    const id = `acp-tool-${context.toolCallId}`;
    const input = resolveInput(context);

    if (isAskQuestion(context)) return translateAskQuestion(context, id, input);
    if (isManageTask(context)) return translateManageTask(context, id, input);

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

    const antigravityNativeTool = translateAntigravityNativeTool(context, id, input);
    if (antigravityNativeTool) return antigravityNativeTool;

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
    if (isAskQuestion(context)) return { kind: 'fold' };
    if (isManageTask(context)) return { kind: 'keep' };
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
  parseSessionLink(href: string): AcpSessionLinkTarget | null {
    const match = /^conversation:\/\/([A-Za-z0-9][A-Za-z0-9_-]{0,127})$/.exec(href);
    return match ? { engine: 'acp', id: match[1]!, harnessId: 'antigravity' } : null;
  },
  extractArtifact,
  isManualCompactionPrompt(text: string): boolean {
    return /^\/compact(?:\s|$)/.test(text.trim());
  },
  mapPlanStepStatus,
};
