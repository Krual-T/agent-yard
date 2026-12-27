import { execFile } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import type { AcpContextUsage, AcpPermissionPolicy, AcpTranscriptEvent } from '@agent-yard/agent-core';
import type {
  AcpExternalLineageCandidate,
  AcpExternalLineageScanResult,
  AcpHostAdapter,
  AcpHostAdapterContext,
  HarnessPermissionPolicyOptions,
} from './types.ts';

const execFileAsync = promisify(execFile);

const AGY_ACTIVE_CONVERSATION_RE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\s+.*?\s+(active|running)(?:\s+|$)/i;
const TRANSIENT_MODEL_KEY_RE = /unknown model key MODEL_PLACEHOLDER_\w+|failed to construct executor:\s*unknown model key/i;
export const MAX_TRANSCRIPT_BYTES = 32 * 1024 * 1024;
const SAFE_SESSION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

type TranscriptRow = Record<string, unknown> & { type: string };
type ReplayRecord = {
  name: string;
  args: Record<string, unknown>;
  outputText?: string;
  startedAtMs?: number;
  completedAtMs?: number;
  taskStatus?: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  if (!text) return value;
  try { return JSON.parse(text) as unknown; } catch { return value; }
}

function parseRecord(value: unknown): Record<string, unknown> {
  return asRecord(parseJsonValue(value));
}

function parseTimestamp(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value > 10_000_000_000 ? value : value * 1000;
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

function contentTimestamp(content: string, label: 'Created At' | 'Completed At'): number | undefined {
  const match = new RegExp(`^\\s*${label}:\\s*(.+?)\\s*$`, 'im').exec(content);
  return parseTimestamp(match?.[1]);
}

function rowText(row: Record<string, unknown>): string | undefined {
  const content = row.content;
  if (typeof content === 'string') return content;
  const parsed = parseRecord(content);
  const text = parsed.text ?? parsed.output ?? parsed.result ?? parsed.Log ?? parsed.log;
  return typeof text === 'string' ? text : undefined;
}

function toolName(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function safeArgs(value: unknown): Record<string, unknown> {
  const raw = parseRecord(value);
  const unwrapped: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(raw)) {
    unwrapped[key] = parseJsonValue(entry);
  }
  return unwrapped;
}

function safeSessionId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const sessionId = value.trim();
  return SAFE_SESSION_ID_RE.test(sessionId) ? sessionId : null;
}

export function resolveAntigravityBrainDir(ctx: AcpHostAdapterContext): string | null {
  const geminiDir = ctx.geminiDir?.trim()
    || ctx.env?.GEMINI_DIR?.trim()
    || (ctx.homeDir?.trim() ? join(ctx.homeDir.trim(), '.gemini') : '');
  return geminiDir ? join(geminiDir, 'antigravity-cli', 'brain') : null;
}

function sameArgumentHint(event: AcpTranscriptEvent, record: ReplayRecord): boolean {
  if (event.kind !== 'tool_call') return false;
  const eventArgs = parseRecord(event.rawArgs !== undefined ? event.rawArgs : event.rawInput);
  const keys = ['TaskId', 'taskId', 'DurationSeconds', 'durationSeconds', 'Prompt', 'prompt', 'Role', 'role', 'Path', 'path'];
  const present = keys.filter(key => eventArgs[key] !== undefined);
  if (!present.length) return false;
  return present.some(key => {
    const left = JSON.stringify(eventArgs[key]);
    const right = JSON.stringify(record.args[key]);
    return left !== undefined && left === right;
  });
}

function makeReplayRecords(rows: readonly TranscriptRow[]): ReplayRecord[] {
  const records: ReplayRecord[] = [];
  for (let index = 0; index < rows.length; index++) {
    const planner = rows[index]!;
    if (planner.type !== 'PLANNER_RESPONSE' || !Array.isArray(planner.tool_calls)) continue;
    const calls = planner.tool_calls.map(parseRecord);
    const generic: TranscriptRow[] = [];
    for (let next = index + 1; next < rows.length; next++) {
      const following = rows[next]!;
      if (following.type === 'GENERIC') {
        generic.push(following);
        continue;
      }
      if (following.type === 'SYSTEM_MESSAGE' || following.type === 'CHECKPOINT' || following.type === 'ERROR_MESSAGE') continue;
      break;
    }
    for (let callIndex = 0; callIndex < calls.length; callIndex++) {
      const call = calls[callIndex]!;
      const result = generic[callIndex];
      const outputText = result ? rowText(result) : undefined;
      const created = outputText ? contentTimestamp(outputText, 'Created At') : undefined;
      const completed = outputText ? contentTimestamp(outputText, 'Completed At') : undefined;
      const resultMeta = parseRecord(result?.meta);
      const status = result?.taskStatus ?? result?.status ?? resultMeta.taskStatus;
      const startedAtMs = created ?? parseTimestamp(result?.created_at) ?? parseTimestamp(planner.created_at);
      records.push({
        name: toolName(call.name ?? call.toolName ?? call.tool ?? call.tool_name).replace(/^Run\s+/i, ''),
        args: safeArgs(call.args ?? call.arguments ?? call.input ?? call.rawInput),
        ...(outputText ? { outputText } : {}),
        ...(startedAtMs !== undefined ? { startedAtMs } : {}),
        ...(completed !== undefined ? { completedAtMs: completed } : {}),
        ...(typeof status === 'string' && status.trim() ? { taskStatus: status.trim().toUpperCase() } : {}),
      });
    }
  }
  return records.filter(record => record.name);
}

async function readTranscriptRows(sessionId: string, ctx: AcpHostAdapterContext): Promise<TranscriptRow[] | null> {
  const path = resolveAntigravityTranscriptPath(sessionId, ctx);
  if (!path) return null;
  try {
    const fileStat = await stat(path);
    if (!fileStat.isFile() || fileStat.size > MAX_TRANSCRIPT_BYTES) return null;
    const content = await readFile(path, 'utf8');
    const rows: TranscriptRow[] = [];
    for (const line of content.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line) as unknown;
        const row = asRecord(parsed);
        if (typeof row.type === 'string') rows.push(row as TranscriptRow);
      } catch {
        // A truncated or corrupt transcript row must not block replay.
      }
    }
    return rows;
  } catch {
    return null;
  }
}

function isYardCreateThreadCall(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (name === 'yard_create_thread' || name === 'mcp_yard_yard_create_thread') return true;
  if (name !== 'call_mcp_tool') return false;
  const args = parseRecord(value.args);
  const rawTool = typeof args.ToolName === 'string'
    ? args.ToolName.trim().replace(/^"+|"+$/g, '')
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

export async function scanAntigravityLineageTranscript(
  transcriptPath: string,
): Promise<AcpExternalLineageScanResult | null> {
  let content: string;
  try {
    const fileStat = await stat(transcriptPath);
    if (!fileStat.isFile() || fileStat.size > MAX_TRANSCRIPT_BYTES) return null;
    content = await readFile(transcriptPath, 'utf8');
  } catch {
    return null;
  }

  const rows: TranscriptRow[] = [];
  for (const line of content.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const parsed = asRecord(JSON.parse(line) as unknown);
      if (typeof parsed.type === 'string') rows.push(parsed as TranscriptRow);
    } catch {
      // A truncated or corrupt transcript row must not block lineage discovery.
    }
  }

  let lastStep = -1;
  for (let index = rows.length - 1; index >= 0; index--) {
    if (rows[index]) {
      lastStep = index;
      break;
    }
  }

  const children: Array<{ harness: string; hostId: string; threadId: string }> = [];
  let incompleteTail = false;
  for (let index = 0; index < rows.length; index++) {
    const planner = rows[index]!;
    if (planner.type !== 'PLANNER_RESPONSE' || !Array.isArray(planner.tool_calls)) continue;
    const calls = planner.tool_calls;
    const generic: TranscriptRow[] = [];
    for (let next = index + 1; next < rows.length; next++) {
      const following = rows[next]!;
      if (following.type === 'GENERIC') {
        generic.push(following);
        continue;
      }
      break;
    }
    if (index === lastStep && generic.length < calls.length) incompleteTail = true;

    for (let callIndex = 0; callIndex < calls.length; callIndex++) {
      if (!isYardCreateThreadCall(calls[callIndex])) continue;
      const genericRow = generic[callIndex];
      const child = genericRow ? genericChildRef(rowText(genericRow)) : null;
      if (child) children.push(child);
    }
  }

  return { children, incompleteTail };
}

export function resolveAntigravityTranscriptPath(sessionId: string, ctx: AcpHostAdapterContext): string | null {
  const safeId = safeSessionId(sessionId);
  const brainDir = resolveAntigravityBrainDir(ctx);
  if (!safeId || !brainDir) return null;
  return join(brainDir, safeId, '.system_generated', 'logs', 'transcript.jsonl');
}

export function resolveAntigravityContextWindow(model: unknown): number {
  const value = typeof model === 'string' ? model.toLowerCase() : '';
  return value.includes('claude') ? 200_000 : 1_000_000;
}

export function hasAntigravityExternalSession(sessionId: string, ctx: AcpHostAdapterContext): boolean {
  const safeId = safeSessionId(sessionId);
  const brainDir = resolveAntigravityBrainDir(ctx);
  if (!safeId || !brainDir) return false;
  const path = join(brainDir, safeId);
  try {
    return existsSync(path) && statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export async function listAntigravityExternalLineageCandidates(
  ctx: AcpHostAdapterContext,
): Promise<AcpExternalLineageCandidate[]> {
  const brainDir = resolveAntigravityBrainDir(ctx);
  if (!brainDir) return [];

  let entries;
  try {
    entries = await readdir(brainDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const candidates: AcpExternalLineageCandidate[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const parentSessionId = safeSessionId(entry.name);
    if (!parentSessionId) continue;
    const transcriptPath = resolveAntigravityTranscriptPath(parentSessionId, ctx);
    if (!transcriptPath) continue;
    try {
      const fileStat = await stat(transcriptPath);
      if (!fileStat.isFile()) continue;
      candidates.push({
        parentSessionId,
        transcriptPath,
        mtimeMs: fileStat.mtimeMs,
        size: fileStat.size,
      });
    } catch {
      // A missing or unreadable transcript is simply not a candidate.
    }
  }
  return candidates;
}

export async function enrichReplayedEvents(
  sessionId: string,
  events: AcpTranscriptEvent[],
  ctx: AcpHostAdapterContext,
): Promise<AcpTranscriptEvent[]> {
  const rows = await readTranscriptRows(sessionId, ctx);
  if (!rows) return events;
  const records = makeReplayRecords(rows);
  if (!records.length) return events;
  let cursor = 0;
  return events.map(event => {
    if (event.kind !== 'tool_call') return event;
    const eventName = (toolName(event.toolName).replace(/^Run\s+/i, '') || toolName(event.title.replace(/^Run\s+/i, '')));
    const hasRawOutput = typeof event.rawOutput === 'string' ? event.rawOutput.trim().length > 0 : event.rawOutput != null;
    const needsText = !hasRawOutput && !(Array.isArray(event.content) && event.content.some(block => typeof block.text === 'string' && block.text.trim()));
    const needsMetadata = !event.timestampMs || ['schedule', 'ask_question', 'manage_task', 'invoke_subagent'].includes(eventName);
    if (!needsText && !needsMetadata) return event;
    let selected = -1;
    for (let index = cursor; index < Math.min(records.length, cursor + 8); index++) {
      const record = records[index]!;
      if (record.name !== eventName) continue;
      if (sameArgumentHint(event, record)) { selected = index; break; }
      if (selected < 0) selected = index;
    }
    if (selected < 0) return event;
    cursor = selected + 1;
    const record = records[selected]!;
    const nextMeta = {
      ...(event.meta ?? {}),
      ...(record.completedAtMs !== undefined ? { completedAtMs: record.completedAtMs } : {}),
      ...(record.taskStatus ? { taskStatus: record.taskStatus } : {}),
    };
    const output = needsText && record.outputText ? {
      rawOutput: record.outputText,
      content: event.content?.length ? event.content : [{ type: 'text', text: record.outputText }],
    } : {};
    return {
      ...event,
      ...output,
      ...(event.timestampMs === undefined && record.startedAtMs !== undefined ? { timestampMs: record.startedAtMs } : {}),
      ...(Object.keys(nextMeta).length ? { meta: nextMeta } : {}),
    };
  });
}

export async function readReplayedUsage(sessionId: string, ctx: AcpHostAdapterContext): Promise<AcpContextUsage | null> {
  const rows = await readTranscriptRows(sessionId, ctx);
  if (!rows) return null;
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index]!;
    if (row.type !== 'PLANNER_RESPONSE') continue;
    const usage = { ...row, ...parseRecord(row.token_usage), ...parseRecord(row.usage) };
    const input = Number(usage.input_tokens ?? usage.prompt_tokens);
    const cached = Number(usage.cache_read_tokens ?? usage.cached_input_tokens ?? usage.cache_read_input_tokens ?? usage.cached_tokens);
    const output = Number(usage.output_tokens ?? usage.completion_tokens);
    const total = Number(usage.total_tokens);
    if (![input, cached, output, total].some(value => Number.isFinite(value))) continue;
    const used = Math.max(0, [input, cached, output].some(value => Number.isFinite(value))
      ? (Number.isFinite(input) ? input : 0)
        + (Number.isFinite(cached) ? cached : 0)
        + (Number.isFinite(output) ? output : 0)
      : total);
    return { used, size: resolveAntigravityContextWindow(row.model ?? usage.model) };
  }
  return null;
}

/** Parse `agy conversations list` tabular stdout and return session IDs currently marked `active`. */
export function parseAgyActiveConversationIds(stdout: string): Set<string> {
  const active = new Set<string>();
  for (const rawLine of stdout.split(/\r?\n/)) {
    const match = AGY_ACTIVE_CONVERSATION_RE.exec(rawLine.trim());
    if (match?.[1]) active.add(match[1]);
  }
  return active;
}

export function isAntigravityTransientModelError(message: string): boolean {
  return TRANSIENT_MODEL_KEY_RE.test(message);
}

export function formatAntigravityPromptError(message: string): string {
  if (!isAntigravityTransientModelError(message)) return message;
  return `${message}（Antigravity 暂未能拉取可用模型列表，通常是代理连接抖动导致 loadCodeAssist EOF；请确认代理正常后重试）`;
}

export function resolveAntigravityPermissionPolicy(options: HarnessPermissionPolicyOptions = {}): AcpPermissionPolicy {
  const env = options.env ?? {};
  const geminiDir = options.geminiDir?.trim()
    || (typeof env.GEMINI_DIR === 'string' ? env.GEMINI_DIR.trim() : '')
    || (options.homeDir?.trim() ? join(options.homeDir.trim(), '.gemini') : '');
  if (!geminiDir) return 'ask';
  try {
    const settings = JSON.parse(readFileSync(join(geminiDir, 'antigravity-cli', 'settings.json'), 'utf8')) as Record<string, unknown>;
    if (settings.toolPermission === 'always-proceed') return 'full-access';
    if (settings.toolPermission === 'accept-edits') return 'accept-edits';
  } catch {
    // Settings are optional and may be unreadable during first launch.
  }
  return 'ask';
}

function isAgyBin(ctx: AcpHostAdapterContext): boolean {
  return ctx.bin.trim() !== '' && basename(ctx.bin) === 'agy';
}

export const antigravityHostAdapter: AcpHostAdapter = {
  id: 'antigravity',
  aliases: ['agy'],
  buildSessionMeta(options) {
    if (typeof options.systemPromptAppend !== 'string'
      || options.systemPromptAppend.trim().length === 0) return undefined;
    const capabilities = asRecord(options.agentCapabilities);
    const antigravity = asRecord(asRecord(capabilities._meta).antigravity);
    const systemPrompt = asRecord(antigravity.systemPrompt);
    if (systemPrompt.append !== true) return undefined;
    return {
      antigravity: {
        systemPrompt: {
          append: options.systemPromptAppend,
        },
      },
    };
  },
  resolveDefaultPermissionPolicy(ctx) {
    return resolveAntigravityPermissionPolicy({
      ...(ctx.geminiDir !== undefined ? { geminiDir: ctx.geminiDir } : {}),
      ...(ctx.env !== undefined ? { env: ctx.env } : {}),
      ...(ctx.homeDir !== undefined ? { homeDir: ctx.homeDir } : {}),
    });
  },
  isTransientModelResolutionError: isAntigravityTransientModelError,
  formatPromptError(message) {
    return formatAntigravityPromptError(message);
  },
  async probeExternalActiveSessions(ctx) {
    if (!isAgyBin(ctx)) return null;
    try {
      const { stdout } = await execFileAsync(ctx.bin, ['conversations', 'list', '--limit', '0', '--sort', 'age'], {
        env: ctx.env ?? process.env,
        timeout: 5_000,
        maxBuffer: 2 * 1024 * 1024,
      });
      return parseAgyActiveConversationIds(stdout);
    } catch {
      return null;
    }
  },
  async deleteExternalSession(sessionId, ctx) {
    if (!isAgyBin(ctx)) return;
    try {
      await execFileAsync(ctx.bin, ['conversations', 'clean', '--yes', sessionId], {
        env: ctx.env ?? process.env,
        timeout: 15_000,
      });
    } catch (error) {
      const err = error as { stderr?: string; stdout?: string; message?: string };
      const combined = `${err.stderr ?? ''}\n${err.stdout ?? ''}\n${err.message ?? ''}`;
      if (!/no (?:saved )?conversations? (?:matched|found)|not found/i.test(combined)) {
        throw new Error(`Failed to permanently delete Antigravity conversation: ${combined.trim()}`);
      }
    }
  },
  enrichReplayedEvents,
  readReplayedUsage,
  hasExternalSession: hasAntigravityExternalSession,
  listExternalLineageCandidates: listAntigravityExternalLineageCandidates,
  scanExternalLineageTranscript: scanAntigravityLineageTranscript,
};
