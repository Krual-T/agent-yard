import type { AppServerItem } from '@agent-yard/protocol';
import { unwrapCommandWrapper } from '../conversation/command-semantics.ts';
import { displayItemEntries, type DisplayItemEntry } from '../conversation/turn-display-model.ts';
import type { PlanStepStatus, TurnPlan, WorkspaceTurn } from '../conversation/turn-types.ts';
import type { AcpQuestionRequest, AcpPermissionRequestEvent, AcpScheduleInfo, AcpSessionMetaSnapshot, AcpSubagentInfo, AcpToolCallContent, AcpToolCallEvent, AcpToolCallUpdateEvent, AcpTranscriptEvent } from './acp-types.ts';
import { getAcpDialect } from './dialects/index.ts';

export type AcpCommandAction =
  | { type: 'read'; command: string; name: string; path: string }
  | { type: 'listFiles'; command: string; path: string | null }
  | { type: 'search'; command: string; query: string | null; path: string | null }
  | { type: 'unknown'; command: string };

export interface AcpAdaptedTurn {
  turn: WorkspaceTurn;
  errors: Array<{ id: string; message: string }>;
  permissions: AcpPermissionRequestEvent[];
  schedules?: AcpScheduleInfo[];
}

export interface AcpEventTurnSlice {
  id: string;
  startIndex: number;
  endIndex: number;
  events: readonly AcpTranscriptEvent[];
}

export interface AcpSessionViewSnapshot extends AcpSessionMetaSnapshot {
  /** Completed/interrupted turns (summarized with `itemsView: 'summary'` when folded work exists). */
  turns: AcpAdaptedTurn[];
  /** Raw events belonging only to the currently running tail turn (if any), for incremental live adaptation. */
  liveEvents: AcpTranscriptEvent[];
  /** Monotonic server event count corresponding to this snapshot, used to dedupe SSE handoff. */
  eventSeq: number;
}

export interface AcpAdaptOptions {
  running?: boolean;
  cwd?: string;
  harnessId?: string;
  /** Prefix used for synthetic fallback turn IDs when adapting an incremental live slice. */
  idPrefix?: string;
}

interface AcpToolCallState {
  toolCallId: string;
  title: string;
  toolName?: string;
  toolKind?: string;
  status?: string;
  rawInput?: unknown;
  rawArgs?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
  meta?: Record<string, unknown>;
  startedAtMs?: number;
  completedAtMs?: number;
}

const IMAGE_FILE_RE = /\.(?:png|jpe?g|webp|gif|bmp|heic|heif)$/i;
const SAFE_PIPE_STAGES = new Set(['head', 'tail', 'sort', 'uniq', 'wc', 'cut', 'nl']);
const UNSAFE_COMMAND_HEADS = new Set([
  'ssh', 'scp', 'rsync', 'docker', 'podman', 'kubectl', 'sudo', 'su',
  'python', 'python3', 'node', 'npm', 'npx', 'pnpm', 'yarn', 'bun', 'deno',
  'rm', 'mv', 'cp', 'mkdir', 'rmdir', 'touch', 'chmod', 'chown', 'ln', 'tee',
  'curl', 'wget', 'kill', 'pkill', 'systemctl', 'service', 'make', 'cmake', 'cargo', 'go',
]);
const SEARCH_FLAGS_WITH_VALUE = new Set([
  '-g', '--glob', '-t', '--type', '-T', '--type-not', '-m', '--max-count',
  '-A', '-B', '-C', '--after-context', '--before-context', '--context',
  '-f', '--file', '--include', '--exclude', '--exclude-dir', '--max-depth',
]);
const READ_FLAGS_WITH_VALUE = new Set(['-n', '-c', '--lines', '--bytes']);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function mapToolStatus(status?: string): 'inProgress' | 'completed' | 'failed' {
  if (status === 'completed') return 'completed';
  if (status === 'failed' || status === 'error') return 'failed';
  return 'inProgress';
}

function mapTodoStatus(status?: string): 'pending' | 'in_progress' | 'completed' {
  if (status === 'completed' || status === 'done') return 'completed';
  if (status === 'in_progress' || status === 'inProgress') return 'in_progress';
  return 'pending';
}

function mapPlanStepStatus(status?: string): PlanStepStatus {
  if (status === 'completed' || status === 'done') return 'completed';
  if (status === 'in_progress' || status === 'inProgress') return 'inProgress';
  return 'pending';
}

function basenameOf(path: string): string {
  const cleaned = path.replace(/[\\/]+$/, '');
  const idx = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'));
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

function firstString(obj: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return undefined;
}

function stripWrappedShell(command: string): string {
  const trimmed = command.trim();
  const match = trimmed.match(/^(?:\/bin\/)?(?:bash|zsh|sh)\s+-(?:l?c)\s+([\s\S]+)$/);
  if (!match) return trimmed;
  const arg = match[1]!.trim();
  if (arg.startsWith("'") && arg.endsWith("'")) return arg.slice(1, -1).replace(/'\"'\"'/g, "'");
  if (arg.startsWith('"') && arg.endsWith('"')) return arg.slice(1, -1).replace(/\\"/g, '"');
  return arg;
}

function tokenizeShell(input: string): string[] | null {
  const tokens: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;
  let hasToken = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (quote === "'") {
      if (ch === "'") quote = null;
      else current += ch;
      continue;
    }
    if (quote === '"') {
      if (ch === '"') { quote = null; continue; }
      if (ch === '\\' && i + 1 < input.length) {
        current += input[++i]!;
        continue;
      }
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      hasToken = true;
      continue;
    }
    if (ch === '\\' && i + 1 < input.length) {
      current += input[++i]!;
      hasToken = true;
      continue;
    }
    if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = '';
        hasToken = false;
      }
      continue;
    }
    current += ch;
    hasToken = true;
  }
  if (quote !== null) return null;
  if (hasToken) tokens.push(current);
  return tokens;
}

function splitUnquotedPipes(input: string): string[] | null {
  const stages: string[] = [];
  let start = 0;
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (quote === "'") { if (ch === "'") quote = null; continue; }
    if (quote === '"') {
      if (ch === '\\') { i++; continue; }
      if (ch === '"') quote = null;
      continue;
    }
    if (ch === '\\') { i++; continue; }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === '|' && input[i + 1] !== '|' && input[i - 1] !== '|') {
      stages.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (quote !== null) return null;
  stages.push(input.slice(start).trim());
  return stages;
}

function hasUnsafeShellOperators(stage: string): boolean {
  let quote: "'" | '"' | null = null;
  for (let i = 0; i < stage.length; i++) {
    const ch = stage[i]!;
    if (quote === "'") { if (ch === "'") quote = null; continue; }
    if (quote === '"') {
      if (ch === '\\') { i++; continue; }
      if (ch === '"') quote = null;
      else if (ch === '`' || (ch === '$' && stage[i + 1] === '(')) return true;
      continue;
    }
    if (ch === '\\') { i++; continue; }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === ';' || ch === '&' || ch === '>' || ch === '<' || ch === '`' || ch === '\n' || ch === '\r') return true;
    if (ch === '$' && stage[i + 1] === '(') return true;
    if (ch === '|' && stage[i + 1] === '|') return true;
  }
  return false;
}

function stripBenignStderrRedirects(stage: string): string {
  return stage.replace(/(?:^|\s)2>(?:\/dev\/null|&1)(?=\s|$)/g, ' ').trim();
}

function isSafePipeDownstream(stage: string): boolean {
  const cleaned = stripBenignStderrRedirects(stage);
  if (!cleaned || hasUnsafeShellOperators(cleaned)) return false;
  const tokens = tokenizeShell(cleaned);
  if (!tokens?.length) return false;
  const head = basenameOf(tokens[0]!);
  if (SAFE_PIPE_STAGES.has(head)) return true;
  if (head === 'sed') {
    const hasQuiet = tokens.some(t => t === '-n' || t === '--quiet' || t === '--silent');
    const hasInPlace = tokens.some(t => t === '-i' || t.startsWith('-i') || t === '--in-place' || t.startsWith('--in-place='));
    return hasQuiet && !hasInPlace;
  }
  return false;
}

/**
 * Conservative best-effort shell command classifier mirroring Codex App Server's
 * `CommandAction` (`read` / `listFiles` / `search` / `unknown`).
 * Anything compound, mutating, remote (`ssh`), or ambiguous falls back to `unknown`
 * so Yard renders it in the native Shell panel without false positives.
 */
export function classifyShellCommand(command: string): AcpCommandAction[] {
  const raw = unwrapCommandWrapper(command).trim();
  if (!raw || /[\r\n]/.test(raw)) return [{ type: 'unknown', command }];

  const unwrapped = stripWrappedShell(raw);
  if (!unwrapped || /[\r\n]/.test(unwrapped)) return [{ type: 'unknown', command }];

  const stages = splitUnquotedPipes(unwrapped);
  if (!stages?.length || !stages[0]) return [{ type: 'unknown', command }];

  for (let i = 1; i < stages.length; i++) {
    if (!isSafePipeDownstream(stages[i]!)) return [{ type: 'unknown', command }];
  }

  const primary = stripBenignStderrRedirects(stages[0]!);
  if (!primary || hasUnsafeShellOperators(primary)) return [{ type: 'unknown', command }];

  const tokens = tokenizeShell(primary);
  if (!tokens?.length) return [{ type: 'unknown', command }];

  // Skip leading ENV=val assignments only if simple read-only env vars.
  let idx = 0;
  while (idx < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[idx]!)) idx++;
  const headToken = tokens[idx];
  if (!headToken) return [{ type: 'unknown', command }];

  const head = basenameOf(headToken);
  const args = tokens.slice(idx + 1);
  if (UNSAFE_COMMAND_HEADS.has(head)) return [{ type: 'unknown', command }];

  // git grep -> search; other git subcommands -> unknown
  if (head === 'git') {
    if (args[0] !== 'grep') return [{ type: 'unknown', command }];
    return [classifySearchArgs(command, args.slice(1))];
  }

  if (head === 'rg' || head === 'grep' || head === 'egrep' || head === 'fgrep' || head === 'ag' || head === 'ack') {
    return [classifySearchArgs(command, args)];
  }

  if (head === 'ls' || head === 'tree') {
    const paths = args.filter(a => !a.startsWith('-'));
    return [{ type: 'listFiles', command, path: paths.length === 1 ? paths[0]! : null }];
  }

  if (head === 'find') {
    if (args.some(a => a === '-exec' || a === '-execdir' || a === '-ok' || a === '-okdir' || a === '-delete' || a === '-fprint' || a === '-fls')) {
      return [{ type: 'unknown', command }];
    }
    const firstPath = args.find(a => !a.startsWith('-') && a !== '!' && a !== '(' && a !== ')') ?? null;
    return [{ type: 'listFiles', command, path: firstPath }];
  }

  if (head === 'cat' || head === 'head' || head === 'tail' || head === 'nl' || head === 'bat') {
    const files: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]!;
      if (arg === '--') { files.push(...args.slice(i + 1)); break; }
      if (READ_FLAGS_WITH_VALUE.has(arg)) { i++; continue; }
      if (arg.startsWith('-')) continue;
      files.push(arg);
    }
    if (files.length === 1 && files[0]!) {
      return [{ type: 'read', command, name: basenameOf(files[0]!), path: files[0]! }];
    }
    return [{ type: 'unknown', command }];
  }

  if (head === 'sed') {
    let quiet = false;
    let hasScriptFlag = false;
    const positional: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]!;
      if (arg === '-i' || arg.startsWith('-i') || arg === '--in-place' || arg.startsWith('--in-place=')) {
        return [{ type: 'unknown', command }];
      }
      if (arg === '-n' || arg === '--quiet' || arg === '--silent') { quiet = true; continue; }
      if (arg === '-e' || arg === '--expression' || arg === '-f' || arg === '--file') {
        hasScriptFlag = true;
        i++;
        continue;
      }
      if (arg.startsWith('-')) continue;
      positional.push(arg);
    }
    if (!quiet) return [{ type: 'unknown', command }];
    const file = hasScriptFlag ? (positional.length === 1 ? positional[0] : null) : (positional.length === 2 ? positional[1] : null);
    if (file) return [{ type: 'read', command, name: basenameOf(file), path: file }];
    return [{ type: 'unknown', command }];
  }

  return [{ type: 'unknown', command }];
}

function classifySearchArgs(command: string, args: readonly string[]): AcpCommandAction {
  let explicitQuery: string | null = null;
  const positional: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--') { positional.push(...args.slice(i + 1)); break; }
    if (arg === '-e' || arg === '--regexp') {
      if (i + 1 < args.length && !explicitQuery) explicitQuery = args[++i]!;
      else i++;
      continue;
    }
    if (SEARCH_FLAGS_WITH_VALUE.has(arg)) { i++; continue; }
    if (arg.startsWith('-')) continue;
    positional.push(arg);
  }
  const query = explicitQuery ?? positional[0] ?? null;
  const path = explicitQuery ? (positional[0] ?? null) : (positional[1] ?? null);
  return { type: 'search', command, query, path };
}

function splitLines(text: string): string[] {
  if (!text) return [];
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines.length > 1 && lines.at(-1) === '') lines.pop();
  return lines;
}

/**
 * Produce a standard unified diff for ACP `diff` content blocks (`oldText` -> `newText`)
 * so Yard's `fileChange` viewer and `+added / -removed` summaries work natively.
 */
function relativizeUnifiedDiff(diff: string, cwd?: string): string {
  if (!cwd) return diff;
  const root = cwd.replace(/[\\/]+$/, '');
  if (!root) return diff;
  return diff.split('\n').map(line => {
    if (!line.startsWith('--- a/') && !line.startsWith('+++ b/')) return line;
    const path = line.slice(6);
    const relative = path.startsWith(root + '/') ? path.slice(root.length + 1) : path;
    return line.slice(0, 4) + relative;
  }).join('\n');
}

export function buildUnifiedDiff(path: string, oldText: string | undefined, newText: string | undefined): string {
  const oldLines = splitLines(oldText ?? '');
  const newLines = splitLines(newText ?? '');
  if (!oldLines.length && !newLines.length) return '';

  const headerOld = oldText == null || oldText === '' ? '/dev/null' : `a/${path}`;
  const headerNew = newText == null || newText === '' ? '/dev/null' : `b/${path}`;

  if (!oldLines.length) {
    return [
      `--- ${headerOld}`,
      `+++ ${headerNew}`,
      `@@ -0,0 +1,${newLines.length} @@`,
      ...newLines.map(l => `+${l}`),
    ].join('\n');
  }
  if (!newLines.length) {
    return [
      `--- ${headerOld}`,
      `+++ ${headerNew}`,
      `@@ -1,${oldLines.length} +0,0 @@`,
      ...oldLines.map(l => `-${l}`),
    ].join('\n');
  }

  let prefix = 0;
  const minLen = Math.min(oldLines.length, newLines.length);
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++;

  let suffix = 0;
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midOld = oldLines.slice(prefix, oldLines.length - suffix);
  const midNew = newLines.slice(prefix, newLines.length - suffix);
  if (!midOld.length && !midNew.length) return '';

  type EditOp = { kind: 'equal' | 'del' | 'add'; line: string; oldLine: number; newLine: number };
  const ops: EditOp[] = [];

  const contextLines = 3;
  const beforeStart = Math.max(0, prefix - contextLines);
  for (let i = beforeStart; i < prefix; i++) {
    ops.push({ kind: 'equal', line: oldLines[i]!, oldLine: i + 1, newLine: i + 1 });
  }

  if (midOld.length * midNew.length <= 200_000) {
    const m = midOld.length;
    const n = midNew.length;
    const dp = new Int32Array((m + 1) * (n + 1));
    const stride = n + 1;
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midOld[i] === midNew[j]) dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)]! + 1;
        else dp[i * stride + j] = Math.max(dp[(i + 1) * stride + j]!, dp[i * stride + (j + 1)]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && midOld[i] === midNew[j]) {
        ops.push({ kind: 'equal', line: midOld[i]!, oldLine: prefix + i + 1, newLine: prefix + j + 1 });
        i++;
        j++;
      } else if (i < m && (j === n || dp[(i + 1) * stride + j]! >= dp[i * stride + (j + 1)]!)) {
        ops.push({ kind: 'del', line: midOld[i]!, oldLine: prefix + i + 1, newLine: prefix + j + 1 });
        i++;
      } else {
        ops.push({ kind: 'add', line: midNew[j]!, oldLine: prefix + i + 1, newLine: prefix + j + 1 });
        j++;
      }
    }
  } else {
    for (let i = 0; i < midOld.length; i++) {
      ops.push({ kind: 'del', line: midOld[i]!, oldLine: prefix + i + 1, newLine: prefix + 1 });
    }
    for (let j = 0; j < midNew.length; j++) {
      ops.push({ kind: 'add', line: midNew[j]!, oldLine: prefix + midOld.length + 1, newLine: prefix + j + 1 });
    }
  }

  const afterEnd = Math.min(oldLines.length, oldLines.length - suffix + contextLines);
  for (let i = oldLines.length - suffix; i < afterEnd; i++) {
    const newIdx = newLines.length - suffix + (i - (oldLines.length - suffix));
    ops.push({ kind: 'equal', line: oldLines[i]!, oldLine: i + 1, newLine: newIdx + 1 });
  }

  // Group changed ops into unified hunks with up to 3 context lines.
  const hunks: string[] = [`--- ${headerOld}`, `+++ ${headerNew}`];
  let cursor = 0;
  while (cursor < ops.length) {
    while (cursor < ops.length && ops[cursor]!.kind === 'equal') cursor++;
    if (cursor >= ops.length) break;
    const hunkStart = Math.max(0, cursor - contextLines);
    let scan = cursor;
    let lastChange = cursor;
    let equalRun = 0;
    while (scan < ops.length) {
      if (ops[scan]!.kind === 'equal') {
        equalRun++;
        if (equalRun > contextLines * 2) break;
      } else {
        lastChange = scan;
        equalRun = 0;
      }
      scan++;
    }
    const hunkEnd = Math.min(ops.length, lastChange + 1 + contextLines);
    const slice = ops.slice(hunkStart, hunkEnd);
    const oldStart = slice[0]!.oldLine;
    const newStart = slice[0]!.newLine;
    let oldCount = 0;
    let newCount = 0;
    const body: string[] = [];
    for (const op of slice) {
      if (op.kind === 'equal') { oldCount++; newCount++; body.push(` ${op.line}`); }
      else if (op.kind === 'del') { oldCount++; body.push(`-${op.line}`); }
      else { newCount++; body.push(`+${op.line}`); }
    }
    hunks.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`, ...body);
    cursor = Math.max(hunkEnd, lastChange + 1);
  }

  return hunks.length > 2 ? hunks.join('\n') : '';
}

function extractToolText(content?: AcpToolCallContent[], rawOutput?: unknown): string {
  const parts: string[] = [];
  if (Array.isArray(content)) {
    for (const block of content) {
      if (typeof block.text === 'string' && block.text) parts.push(block.text);
      else if (typeof block.content?.text === 'string' && block.content.text) parts.push(block.content.text);
      else if (typeof block.path === 'string' && block.type !== 'diff') parts.push(block.path);
    }
  }
  if (parts.length > 0) return parts.join('\n');
  if (typeof rawOutput === 'string') return rawOutput;
  if (rawOutput != null) {
    try { return JSON.stringify(rawOutput, null, 2); } catch { return String(rawOutput); }
  }
  return '';
}

function parseExecuteOutput(
  content: AcpToolCallContent[] | undefined,
  rawOutput: unknown,
  status: 'inProgress' | 'completed' | 'failed',
  normalize?: (rawText: string, exitCode: number | null) => { output: string; exitCode: number | null },
): { output: string; exitCode: number | null } {
  let exitCode: number | null = null;
  let text = '';

  const inspectObject = (obj: Record<string, unknown>) => {
    const code = obj.exit_code ?? obj.exitCode;
    if (typeof code === 'number' && Number.isFinite(code)) exitCode = code;
    if (typeof obj.output === 'string') text = obj.output;
    else if (typeof obj.stdout === 'string' || typeof obj.stderr === 'string') {
      text = [typeof obj.stdout === 'string' ? obj.stdout : '', typeof obj.stderr === 'string' ? obj.stderr : '']
        .filter(Boolean)
        .join('\n');
    }
  };

  if (rawOutput && typeof rawOutput === 'object' && !Array.isArray(rawOutput)) {
    inspectObject(rawOutput as Record<string, unknown>);
  } else if (typeof rawOutput === 'string') {
    const trimmed = rawOutput.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          inspectObject(parsed as Record<string, unknown>);
        }
      } catch {
        text = rawOutput;
      }
    } else {
      text = rawOutput;
    }
  }

  if (!text) text = extractToolText(content, undefined);

  const normalized = text.replace(/\r\n/g, '\n');
  if (normalize) {
    const result = normalize(normalized, exitCode);
    text = result.output;
    exitCode = result.exitCode;
  } else {
    text = normalized;
  }

  if (exitCode === null && status === 'completed') exitCode = 0;
  if (exitCode === null && status === 'failed') exitCode = 1;
  return { output: text.trimEnd(), exitCode };
}

function resolveToolInput(state: AcpToolCallState): Record<string, unknown> {
  return asRecord(state.rawInput !== undefined ? state.rawInput : state.rawArgs);
}

function extractReadPath(state: AcpToolCallState): string | null {
  const loc = state.locations?.[0]?.path;
  if (typeof loc === 'string' && loc.trim()) return loc.trim();
  const input = resolveToolInput(state);
  const fromInput = firstString(input, ['Path', 'path', 'file_path', 'filePath', 'filename', 'target']);
  if (fromInput) return fromInput;
  const stripped = state.title.replace(/^(?:File|Read)\s+/i, '').trim();
  return stripped || null;
}

export function extractPendingAcpQuestion(
  events: readonly AcpTranscriptEvent[], options?: { harnessId?: string },
): AcpQuestionRequest | null {
  const dialect = getAcpDialect(options?.harnessId);
  if (!dialect.extractQuestionRequest) return null;
  const states = new Map<string, AcpToolCallState>();
  let pending: AcpQuestionRequest | null = null;
  let start = events.length - 1;
  while (start >= 0 && events[start]!.kind !== 'user_message' && events[start]!.kind !== 'error') start--;
  for (let i = start + 1; i < events.length; i++) {
    const event = events[i]!;
    if (event.kind !== 'tool_call' && event.kind !== 'tool_call_update') continue;
    const state = mergeToolEvent(states.get(event.toolCallId), event);
    states.set(event.toolCallId, state);
    const request = dialect.extractQuestionRequest(state);
    if (request || pending?.toolCallId === state.toolCallId) {
      pending = request?.status === 'pending' && request.questions.length ? request : null;
    }
  }
  return pending;
}

// Match the entire adjacent message before projecting any of its chunks into rows.
function questionFallbackEnd(
  events: readonly AcpTranscriptEvent[], start: number, state: AcpToolCallState, dialect: ReturnType<typeof getAcpDialect>,
): number {
  if (events[start]?.kind !== 'agent_message_chunk') return start;
  const request = dialect.extractQuestionRequest?.(state);
  if (!request || !dialect.isQuestionFallbackMessage) return start;
  let end = start;
  let text = '';
  for (let chunk = events[end]; chunk?.kind === 'agent_message_chunk'; chunk = events[++end]) text += chunk.text;
  return dialect.isQuestionFallbackMessage(text, request) ? end : start;
}

function mergeToolEvent(
  prev: AcpToolCallState | undefined,
  event: AcpToolCallEvent | AcpToolCallUpdateEvent,
): AcpToolCallState {
  const eventTs = !event.replayed && typeof event.timestampMs === 'number' ? event.timestampMs : undefined;
  const title = event.title ?? prev?.title ?? 'Tool call';
  const status = event.status ?? prev?.status;
  const isTerminal = status === 'completed' || status === 'failed' || status === 'error';
  return {
    toolCallId: event.toolCallId,
    title,
    toolName: event.toolName ?? prev?.toolName,
    toolKind: event.toolKind ?? prev?.toolKind,
    status,
    rawInput: event.rawInput !== undefined ? event.rawInput : prev?.rawInput,
    rawArgs: event.rawArgs !== undefined ? event.rawArgs : prev?.rawArgs,
    rawOutput: event.rawOutput !== undefined ? event.rawOutput : prev?.rawOutput,
    content: event.content !== undefined ? event.content : prev?.content,
    locations: event.locations !== undefined ? event.locations : prev?.locations,
    meta: event.meta !== undefined ? event.meta : prev?.meta,
    startedAtMs: prev?.startedAtMs ?? eventTs,
    completedAtMs: prev?.completedAtMs ?? (isTerminal ? eventTs : undefined),
  };
}

function buildToolCallActivityIndex(events: readonly AcpTranscriptEvent[]): (toolCallId: string) => boolean {
  const firstToolCallIndex = new Map<string, number>();
  const toolCalls: Array<{ index: number; toolCallId: string }> = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i]!;
    if (event.kind !== 'tool_call') continue;
    if (!firstToolCallIndex.has(event.toolCallId)) firstToolCallIndex.set(event.toolCallId, i);
    toolCalls.push({ index: i, toolCallId: event.toolCallId });
  }
  return (toolCallId: string) => {
    const first = firstToolCallIndex.get(toolCallId);
    if (first === undefined) return false;
    return toolCalls.some(entry => entry.toolCallId !== toolCallId && entry.index > first);
  };
}

function translateToolCall(
  state: AcpToolCallState,
  cwd?: string,
  harnessId?: string,
  hasSubsequentActivity?: boolean,
): {
  item: AppServerItem | null;
  plan?: TurnPlan;
} {
  const dialect = getAcpDialect(harnessId);
  const toolContext = { ...state, cwd, hasSubsequentActivity };
  const dialectTranslation = dialect.translateToolCall(toolContext);
  if (dialectTranslation.handled) {
    return { item: dialectTranslation.item, ...(dialectTranslation.plan ? { plan: dialectTranslation.plan } : {}) };
  }
  const status = mapToolStatus(state.status);
  const input = resolveToolInput(state);
  const kind = (state.toolKind ?? 'other').toLowerCase();
  const id = `acp-tool-${state.toolCallId}`;

  // Standard ACP `read` -> native `imageView` (for completed image reads) or `commandExecution` with `read` action
  if (kind === 'read') {
    const filePath = extractReadPath(state);
    const outputText = extractToolText(state.content, state.rawOutput);
    const isImage = !!filePath && (
      IMAGE_FILE_RE.test(filePath) ||
      input.ImageOptions != null ||
      /^Showing binary file of type image\//i.test(outputText)
    );
    if (isImage && status === 'completed' && filePath) {
      return {
        item: {
          id,
          type: 'imageView',
          path: filePath,
          imagePaths: [filePath],
          imageCount: 1,
        } as unknown as AppServerItem,
      };
    }
    const path = filePath ?? state.title;
    const name = basenameOf(path) || path;
    const startLine = typeof input.StartLine === 'number' ? input.StartLine : typeof input.start_line === 'number' ? input.start_line : undefined;
    const endLine = typeof input.EndLine === 'number' ? input.EndLine : typeof input.end_line === 'number' ? input.end_line : undefined;
    const range = startLine != null && endLine != null ? ` (L${startLine}-L${endLine})` : startLine != null ? ` (L${startLine}+)` : '';
    const command = `${path}${range}`;
    return {
      item: {
        id,
        type: 'commandExecution',
        command,
        ...(cwd ? { cwd } : {}),
        status,
        exitCode: status === 'completed' ? 0 : status === 'failed' ? 1 : null,
        aggregatedOutput: outputText,
        commandActions: [{ type: 'read', command, name, path }],
      } as unknown as AppServerItem,
    };
  }

  // 3. Standard ACP `execute` -> native `commandExecution` with conservative best-effort `commandActions`
  if (kind === 'execute') {
    const display = dialect.extractCommandDisplay?.(toolContext);
    const command = display?.command ?? firstString(input, ['CommandLine', 'command', 'cmd', 'script']) ?? state.title;
    const { output, exitCode } = parseExecuteOutput(state.content, state.rawOutput, status, dialect.normalizeExecuteOutput);
    const effectiveStatus: 'inProgress' | 'completed' | 'failed' =
      status === 'completed' && typeof exitCode === 'number' && exitCode !== 0 ? 'failed' : status;
    return {
      item: {
        id,
        type: 'commandExecution',
        command,
        ...(display?.summary ? { commandSummary: display.summary } : {}),
        ...(cwd ? { cwd } : {}),
        status: effectiveStatus,
        exitCode,
        aggregatedOutput: output,
        commandActions: classifyShellCommand(command),
      } as unknown as AppServerItem,
    };
  }

  // 4. Standard ACP `edit` / `delete` / `move` -> native `fileChange` with unified diff
  if (kind === 'edit' || kind === 'delete' || kind === 'move') {
    const diffBlocks = Array.isArray(state.content)
      ? state.content.filter(b => b.type === 'diff' || (typeof b.path === 'string' && (b.oldText !== undefined || b.newText !== undefined)))
      : [];
    const changes: Array<{ path: string; kind: { type: 'add' | 'update' | 'delete'; move_path?: string }; diff: string }> = [];

    for (const block of diffBlocks) {
      const path = (typeof block.path === 'string' && block.path) || state.locations?.[0]?.path || firstString(input, ['Path', 'path', 'file_path']) || state.title;
      const oldText = typeof block.oldText === 'string' ? block.oldText : undefined;
      const newText = typeof block.newText === 'string' ? block.newText : undefined;
      const changeType: 'add' | 'update' | 'delete' =
        kind === 'delete' || (oldText && !newText) ? 'delete'
        : (!oldText && newText != null) ? 'add'
        : 'update';
      changes.push({
        path,
        kind: { type: changeType },
        diff: buildUnifiedDiff(path, oldText, newText),
      });
    }

    if (changes.length === 0) {
      const fallbackPaths = (state.locations?.map(l => l.path).filter(Boolean) ?? []);
      const inputPath = firstString(input, ['Path', 'path', 'file_path', 'filePath']);
      if (!fallbackPaths.length && inputPath) fallbackPaths.push(inputPath);
      if (!fallbackPaths.length) fallbackPaths.push(state.title.replace(/^File\s+/i, '').trim() || 'file');
      const edits = Array.isArray(input.Edits) ? input.Edits : [];
      if (edits.length > 0) {
        for (const path of fallbackPaths) {
          const mergedLines: string[] = [];
          for (const rawEdit of edits) {
            const edit = asRecord(rawEdit);
            const target = typeof edit.Target === 'string' ? edit.Target
              : typeof edit.target === 'string' ? edit.target
              : undefined;
            const replacement = typeof edit.Replacement === 'string' ? edit.Replacement
              : typeof edit.replacement === 'string' ? edit.replacement
              : undefined;
            if (target === undefined && replacement === undefined) continue;
            if (target !== undefined && replacement !== undefined && target === replacement) continue;
            const diff = buildUnifiedDiff(path, target, replacement);
            if (!diff.trim()) continue;
            const lines = diff.split('\n');
            // Keep the file header once; subsequent edits only contribute their `@@` hunks.
            mergedLines.push(...(mergedLines.length ? lines.slice(2) : lines));
          }
          if (mergedLines.length > 0) {
            changes.push({ path, kind: { type: 'update' }, diff: mergedLines.join('\n') });
          }
        }
      } else {
        const targetStr = typeof input.Target === 'string' ? input.Target : typeof input.old_string === 'string' ? input.old_string : undefined;
        const replacementStr = typeof input.Replacement === 'string' ? input.Replacement : typeof input.new_string === 'string' ? input.new_string : typeof input.Content === 'string' ? input.Content : undefined;
        for (const path of fallbackPaths) {
          const changeType: 'add' | 'update' | 'delete' =
            kind === 'delete' ? 'delete' : (targetStr == null && typeof input.Content === 'string') ? 'add' : 'update';
          const diff = targetStr !== undefined || replacementStr !== undefined
            ? buildUnifiedDiff(path, targetStr, replacementStr)
            : '';
          changes.push({ path, kind: { type: changeType }, diff });
        }
      }
    }

    const outputText = extractToolText(state.content, state.rawOutput);
    const artifact = dialect.extractArtifact?.({
      ...state,
      cwd,
    });
    return {
      item: {
        id,
        type: 'fileChange',
        status,
        changes,
        ...(outputText && outputText !== '{}' ? { activityOutput: outputText } : {}),
        ...(artifact?.userFacing === true ? { artifact } : {}),
      } as unknown as AppServerItem,
    };
  }

  // 5. Standard ACP `search` -> web search vs local code search
  if (kind === 'search') {
    const query = firstString(input, ['query', 'Query', 'pattern', 'Pattern', 'term'])
      ?? state.title.replace(/\s+on Web$/i, '').replace(/^["']|["']$/g, '').trim();
    const localPath = state.locations?.[0]?.path ?? firstString(input, ['path', 'Path', 'SearchPath', 'directory', 'dir', 'cwd']);
    const isWeb = /\bon Web$/i.test(state.title) || typeof input.domain === 'string' || (!localPath && typeof input.glob !== 'string' && typeof input.pattern !== 'string');
    if (isWeb) {
      return {
        item: {
          id,
          type: 'webSearch',
          query,
          status,
          action: { type: 'search', query },
        } as unknown as AppServerItem,
      };
    }
    const command = `${query}${localPath ? ` in ${localPath}` : ''}`;
    return {
      item: {
        id,
        type: 'commandExecution',
        command,
        ...(cwd ? { cwd } : {}),
        status,
        exitCode: status === 'completed' ? 0 : status === 'failed' ? 1 : null,
        aggregatedOutput: extractToolText(state.content, state.rawOutput),
        commandActions: [{ type: 'search', command, query: query || null, path: localPath ?? null }],
      } as unknown as AppServerItem,
    };
  }

  // 6. Standard ACP `fetch` -> native `webSearch` openPage
  if (kind === 'fetch') {
    const url = firstString(input, ['url', 'Url', 'uri', 'Uri']) ?? state.title;
    return {
      item: {
        id,
        type: 'webSearch',
        query: url,
        status,
        action: { type: 'openPage', url },
      } as unknown as AppServerItem,
    };
  }

  // 7. Generic MCP tools -> clean `mcpToolCall` (no harness-specific tool rules here)
  const outputText = extractToolText(state.content, state.rawOutput);
  let server = 'acp';
  let tool = state.title.replace(/^Run\s+/i, '').trim() || 'Tool call';
  const args: unknown = state.rawInput ?? state.rawArgs ?? {};

  const mcpMatch = tool.match(/^(?:mcp__)?([a-z0-9_-]+)__([a-z0-9_.-]+)$/i);
  if (mcpMatch) {
    server = mcpMatch[1]!;
    tool = mcpMatch[2]!;
  }

  const structuredContent = state.rawOutput && typeof state.rawOutput === 'object' && !Array.isArray(state.rawOutput)
    ? state.rawOutput
    : undefined;

  return {
    item: {
      id,
      type: 'mcpToolCall',
      server,
      tool,
      status,
      arguments: args,
      result: outputText || structuredContent
        ? {
            ...(outputText ? { content: [{ type: 'text', text: outputText }] } : { content: [] }),
            ...(structuredContent ? { structuredContent } : {}),
          }
        : null,
      error: status === 'failed' ? { message: outputText || 'Tool failed' } : null,
      acpToolKind: state.toolKind ?? 'other',
      acpLocations: state.locations ?? [],
    } as unknown as AppServerItem,
  };
}

/**
 * Partition a flat ACP event stream into deterministic per-turn slices.
 * Every `user_message` begins a new turn slice; any events preceding the first
 * `user_message` form an initial orphan slice. Slice IDs are stable across full
 * and summary projections so on-demand per-turn activity fetches match 1:1.
 */
export function splitAcpEventTurns(
  events: readonly AcpTranscriptEvent[],
  options: { idPrefix?: string } = {},
): AcpEventTurnSlice[] {
  const prefix = options.idPrefix || 'acp';
  const slices: AcpEventTurnSlice[] = [];
  const seenIds = new Set<string>();
  let turnSeq = 0;

  const uniqueTurnId = (preferred?: string): string => {
    const base = preferred && preferred.trim() ? preferred.trim() : `${prefix}-turn-${++turnSeq}`;
    if (!seenIds.has(base)) {
      seenIds.add(base);
      return base;
    }
    let suffix = 2;
    while (seenIds.has(`${base}:${suffix}`)) suffix++;
    const next = `${base}:${suffix}`;
    seenIds.add(next);
    return next;
  };

  let currentStart = -1;
  let currentId = '';

  const flush = (endIndex: number) => {
    if (currentStart < 0) return;
    slices.push({
      id: currentId,
      startIndex: currentStart,
      endIndex,
      events: events.slice(currentStart, endIndex),
    });
  };

  for (let i = 0; i < events.length; i++) {
    const event = events[i]!;
    if (event.kind === 'user_message') {
      flush(i);
      currentStart = i;
      currentId = uniqueTurnId(event.id);
    } else if (currentStart < 0) {
      currentStart = i;
      currentId = uniqueTurnId();
    }
  }
  flush(events.length);
  return slices;
}

function createManualCompactionItem(turnId: string, completed: boolean, startedAtMs?: number): AppServerItem {
  return {
    id: `${turnId}:compaction`,
    type: 'contextCompaction',
    completed,
    source: 'manual',
    initiallyExpanded: true,
    ...(startedAtMs !== undefined ? { startedAtMs } : {}),
  } as AppServerItem;
}

/**
 * Adapt a single ACP turn slice into a complete Yard `AcpAdaptedTurn` (`itemsView: 'full'`).
 * Item IDs are deterministic within the turn slice so summary and full views share identical
 * prompt and final-answer identities when restoring folded work on demand.
 */
export function adaptAcpTurnFull(
  slice: AcpEventTurnSlice,
  options: { isLast?: boolean; running?: boolean; cwd?: string; harnessId?: string } = {},
): AcpAdaptedTurn {
  const turnId = slice.id;
  const items: AppServerItem[] = [];
  const errors: Array<{ id: string; message: string }> = [];
  const permissions: AcpPermissionRequestEvent[] = [];
  const permissionById = new Map<string, number>();
  const toolStates = new Map<string, { state: AcpToolCallState; itemIndex: number }>();
  let planIndex = -1;
  let plan: TurnPlan | undefined;
  let compactionIndex = -1;
  let activeAgentMsgIndex = -1;
  let finalAgentMsgIndex = -1;
  let activeThoughtIndex = -1;
  let startedAtMs: number | undefined;
  let firstWorkItemAtMs: number | undefined;
  let finalAssistantAtMs: number | undefined;
  let completedAtMs: number | undefined;
  let stopReason: string | undefined;
  let hasTerminalError = false;
  let completedInPlanMode = false;

  const firstEvent = slice.events[0];
  if (firstEvent && !firstEvent.replayed && typeof firstEvent.timestampMs === 'number') {
    startedAtMs = firstEvent.timestampMs;
  }

  const dialect = getAcpDialect(options.harnessId);
  const hasLaterToolCall = buildToolCallActivityIndex(slice.events);
  const hasSubsequentActivity = (toolCallId: string): boolean =>
    options.isLast === false || hasLaterToolCall(toolCallId);
  const schedulesById = new Map<string, AcpScheduleInfo>();

  const closeActiveStreams = (ts?: number, replayed?: boolean) => {
    if (activeAgentMsgIndex >= 0) {
      const msg = items[activeAgentMsgIndex];
      if (msg && msg.type === 'agentMessage' && msg.completedAtMs == null && !replayed && typeof ts === 'number') {
        items[activeAgentMsgIndex] = { ...msg, completedAtMs: ts };
      }
      activeAgentMsgIndex = -1;
    }
    activeThoughtIndex = -1;
  };

  const markWorkStart = (ts?: number, replayed?: boolean) => {
    if (!replayed && typeof ts === 'number' && firstWorkItemAtMs === undefined) {
      firstWorkItemAtMs = ts;
    }
  };

  for (let i = 0; i < slice.events.length; i++) {
    const event = slice.events[i]!;
    if (event.kind === 'tool_call' || event.kind === 'tool_call_update' || event.kind === 'agent_thought_chunk'
      || event.kind === 'agent_message_chunk' || event.kind === 'error') {
      stopReason = undefined;
      completedAtMs = undefined;
    }
    switch (event.kind) {
      case 'user_message': {
        items.push({
          id: event.id || `${turnId}:user-${i}`,
          type: 'userMessage',
          content: [{ type: 'text', text: event.text }],
          ...(event.attachments?.length ? { acpAttachments: event.attachments } : {}),
        } as unknown as AppServerItem);
        if (compactionIndex < 0 && dialect.isManualCompactionPrompt?.(event.text)) {
          markWorkStart(event.timestampMs, event.replayed);
          compactionIndex = items.length;
          items.push(createManualCompactionItem(
            turnId,
            false,
            !event.replayed && typeof event.timestampMs === 'number' ? event.timestampMs : undefined,
          ));
        }
        break;
      }

      case 'agent_thought_chunk': {
        finalAgentMsgIndex = -1;
        markWorkStart(event.timestampMs, event.replayed);
        if (activeAgentMsgIndex >= 0) closeActiveStreams(event.timestampMs, event.replayed);
        if (activeThoughtIndex >= 0) {
          const prev = items[activeThoughtIndex] as AppServerItem & { summary?: string[]; content?: string[] };
          const nextText = (prev.content?.[0] ?? '') + event.text;
          items[activeThoughtIndex] = { ...prev, summary: [nextText], content: [nextText] };
        } else {
          activeThoughtIndex = items.length;
          items.push({
            id: `${turnId}:thought-${i}`,
            type: 'reasoning',
            summary: [event.text],
            content: [event.text],
          } as AppServerItem);
        }
        break;
      }

      case 'agent_message_chunk': {
        activeThoughtIndex = -1;
        hasTerminalError = false;
        if (activeAgentMsgIndex >= 0) {
          const prev = items[activeAgentMsgIndex] as AppServerItem & { text?: string };
          items[activeAgentMsgIndex] = { ...prev, text: (prev.text ?? '') + event.text };
        } else {
          if (!event.replayed && typeof event.timestampMs === 'number') {
            finalAssistantAtMs = event.timestampMs;
          }
          activeAgentMsgIndex = items.length;
          items.push({
            id: `${turnId}:msg-${i}`,
            type: 'agentMessage',
            phase: 'commentary',
            text: event.text,
          } as AppServerItem);
        }
        if (event.text.trim()) finalAgentMsgIndex = activeAgentMsgIndex;
        break;
      }

      case 'tool_call':
      case 'tool_call_update': {
        markWorkStart(event.timestampMs, event.replayed);
        const existing = toolStates.get(event.toolCallId);
        const merged = mergeToolEvent(existing?.state, event);
        i = questionFallbackEnd(slice.events, i + 1, merged, dialect) - 1;
        const subsequentActivity = hasSubsequentActivity(event.toolCallId);
        const schedule = dialect.extractSchedule?.({
          ...merged,
          cwd: options.cwd,
          hasSubsequentActivity: subsequentActivity,
        });
        if (schedule) schedulesById.set(schedule.id, schedule);
        if (existing) {
          existing.state = merged;
          const translated = translateToolCall(merged, options.cwd, options.harnessId, subsequentActivity);
          if (translated.plan) plan = translated.plan;
          if (translated.item) {
            finalAgentMsgIndex = -1;
            if (existing.itemIndex >= 0) {
              items[existing.itemIndex] = translated.item;
            } else {
              closeActiveStreams(event.timestampMs, event.replayed);
              finalAssistantAtMs = undefined;
              existing.itemIndex = items.length;
              items.push(translated.item);
            }
          }
        } else {
          const translated = translateToolCall(merged, options.cwd, options.harnessId, subsequentActivity);
          if (translated.plan) plan = translated.plan;
          let itemIndex = -1;
          if (translated.item) {
            finalAgentMsgIndex = -1;
            closeActiveStreams(event.timestampMs, event.replayed);
            finalAssistantAtMs = undefined;
            itemIndex = items.length;
            items.push(translated.item);
          }
          toolStates.set(event.toolCallId, { state: merged, itemIndex });
        }
        break;
      }

      case 'plan': {
        plan = {
          explanation: null,
          steps: event.entries.map(e => ({ step: e.content, status: mapPlanStepStatus(e.status) })),
        };
        const planItem = {
          id: `${turnId}:plan`,
          type: 'todo-list',
          plan: event.entries.map(e => ({ step: e.content, status: mapTodoStatus(e.status) })),
        } as AppServerItem;
        if (planIndex >= 0) {
          items[planIndex] = planItem;
        } else {
          planIndex = items.length;
          items.push(planItem);
        }
        break;
      }

      case 'permission_request': {
        // Auto-approved permission events remain on the raw event audit log,
        // while the corresponding tool_call already represents the work row.
        if (event.autoApproved) break;
        finalAgentMsgIndex = -1;
        closeActiveStreams(event.timestampMs, event.replayed);
        const existingPermIdx = permissionById.get(event.requestId);
        if (existingPermIdx !== undefined) {
          permissions[existingPermIdx] = event;
        } else {
          permissionById.set(event.requestId, permissions.length);
          permissions.push(event);
        }
        const existingItemIdx = items.findIndex(item => item.id === `acp-perm-${event.requestId}`);
        const permItem = {
          id: `acp-perm-${event.requestId}`,
          type: 'permissionRequest',
          requestId: event.requestId,
          toolCallId: event.toolCallId,
          title: event.title,
          toolKind: event.toolKind,
          rawInput: event.rawInput,
          options: event.options,
          resolvedOptionId: event.resolvedOptionId ?? null,
          resolvedLabel: event.resolvedLabel ?? null,
        } as AppServerItem;
        if (existingItemIdx >= 0) items[existingItemIdx] = permItem;
        else items.push(permItem);
        break;
      }

      case 'error': {
        closeActiveStreams(event.timestampMs, event.replayed);
        const errId = event.id || `${turnId}:error-${i}`;
        errors.push({ id: errId, message: event.message });
        hasTerminalError = true;
        items.push({
          id: errId,
          type: 'error',
          message: event.message,
        } as unknown as AppServerItem);
        break;
      }

      case 'turn_complete': {
        closeActiveStreams(event.timestampMs, event.replayed);
        stopReason = event.stopReason;
        if (event.planMode === true) completedInPlanMode = true;
        if (!event.replayed && typeof event.timestampMs === 'number') {
          completedAtMs = event.timestampMs;
        }
        break;
      }
    }
  }

  const active = options.isLast === true && (options.running === true || Boolean(extractPendingAcpQuestion(slice.events, options)));
  if (!active && finalAgentMsgIndex >= 0) {
    items[finalAgentMsgIndex] = { ...items[finalAgentMsgIndex]!, phase: 'final_answer' };
  }
  const status = active
    ? 'inProgress'
    : stopReason === 'cancelled' || stopReason === 'interrupted'
      ? 'interrupted'
      : hasTerminalError
        ? 'failed'
        : 'completed';
  if (compactionIndex >= 0 && items[compactionIndex]) {
    items[compactionIndex] = { ...items[compactionIndex]!, completed: status === 'completed' };
  }
  const lastError = errors.at(-1);
  const startedAt = startedAtMs != null ? Math.floor(startedAtMs / 1000) : undefined;
  const completedAt = completedAtMs != null ? Math.floor(completedAtMs / 1000) : undefined;
  const durationMs = startedAtMs != null && completedAtMs != null && completedAtMs >= startedAtMs
    ? completedAtMs - startedAtMs
    : undefined;

  const workspaceTurn: WorkspaceTurn = {
    id: turnId,
    status,
    items,
    itemsView: 'full',
    error: status === 'failed' && lastError ? { message: lastError.message, codexErrorInfo: null, additionalDetails: null } : null,
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(completedAt !== undefined ? { completedAt } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(firstWorkItemAtMs !== undefined ? { firstTurnWorkItemStartedAtMs: firstWorkItemAtMs } : {}),
    ...(finalAssistantAtMs !== undefined ? { finalAssistantStartedAtMs: finalAssistantAtMs } : {}),
    ...(plan ? { plan } : {}),
    ...(completedInPlanMode ? { planMode: true } : {}),
  };

  const schedules = [...schedulesById.values()];
  return {
    turn: workspaceTurn,
    errors,
    permissions,
    ...(schedules.length ? { schedules } : {}),
  };
}

/**
 * Fast summary projection for a completed/interrupted ACP turn slice (Codex `itemsView: 'summary'` parity).
 * Skips heavy tool-call translation (diffs, shell classification, stdout/output serialization) for folded
 * work items while retaining user prompts, the final visible assistant answer, visible `imageView` / `todo-list`
 * and scheduled sleep items, unresolved permissions, and exact turn timing metadata.
 * Active or failed turns fall back to full items.
 */
export function adaptAcpTurnSummary(
  slice: AcpEventTurnSlice,
  options: { isLast?: boolean; running?: boolean; cwd?: string; harnessId?: string } = {},
): AcpAdaptedTurn {
  if (options.isLast === true && options.running === true) {
    return adaptAcpTurnFull(slice, options);
  }

  const turnId = slice.id;
  const items: AppServerItem[] = [];
  const errors: Array<{ id: string; message: string }> = [];
  const permissions: AcpPermissionRequestEvent[] = [];
  const permissionById = new Map<string, number>();
  let plan: TurnPlan | undefined;
  let planItem: AppServerItem | null = null;
  let compactionIndex = -1;
  let startedAtMs: number | undefined;
  let firstWorkItemAtMs: number | undefined;
  let finalAssistantAtMs: number | undefined;
  let completedAtMs: number | undefined;
  let stopReason: string | undefined;
  let hasTerminalError = false;
  let completedInPlanMode = false;
  let hasFoldedWork = false;
  let hasWorkAfterLastMessage = false;

  // Retain message boundaries around scheduled tools without retaining folded tool output.
  interface SummaryMessage {
    id: string;
    text: string;
    completedAtMs?: number;
    itemIndex: number;
  }
  let activeMessage: SummaryMessage | null = null;
  let lastVisibleMessage: SummaryMessage | null = null;
  const retainedMessages = new Map<string, SummaryMessage>();

  // Lightweight per-tool classification tracker (avoids translating folded tool outputs/diffs).
  interface SummaryToolTracker extends AcpToolCallState {
    folded: boolean;
    imageViewIndex: number;
    itemIndex: number;
  }
  const tools = new Map<string, SummaryToolTracker>();
  // Keep only the small edit/delete payloads needed to render summary turn diffs.
  // Other folded tool output remains omitted from the summary projection.
  const summaryDiffStates = new Map<string, AcpToolCallState>();

  const firstEvent = slice.events[0];
  if (firstEvent && !firstEvent.replayed && typeof firstEvent.timestampMs === 'number') {
    startedAtMs = firstEvent.timestampMs;
  }

  const dialect = getAcpDialect(options.harnessId);
  const hasLaterToolCall = buildToolCallActivityIndex(slice.events);
  const hasSubsequentActivity = (toolCallId: string): boolean =>
    options.isLast === false || hasLaterToolCall(toolCallId);
  const schedulesById = new Map<string, AcpScheduleInfo>();

  const closeActiveMessage = (ts?: number, replayed?: boolean) => {
    if (!activeMessage) return;
    if (activeMessage.completedAtMs == null && !replayed && typeof ts === 'number') {
      activeMessage.completedAtMs = ts;
    }
    if (activeMessage.text.trim().length > 0) {
      if (lastVisibleMessage && lastVisibleMessage !== activeMessage && lastVisibleMessage.text.trim().length > 0) {
        hasFoldedWork = true;
      }
      lastVisibleMessage = activeMessage;
    }
    activeMessage = null;
  };

  const markWorkStart = (ts?: number, replayed?: boolean) => {
    if (!replayed && typeof ts === 'number' && firstWorkItemAtMs === undefined) {
      firstWorkItemAtMs = ts;
    }
  };

  const isSmallImageHeader = (content?: AcpToolCallContent[], rawOutput?: unknown): boolean => {
    if (typeof rawOutput === 'string' && /^Showing binary file of type image\//i.test(rawOutput.slice(0, 80))) {
      return true;
    }
    if (Array.isArray(content)) {
      for (const block of content) {
        const text = typeof block.text === 'string' ? block.text : typeof block.content?.text === 'string' ? block.content.text : '';
        if (text && /^Showing binary file of type image\//i.test(text.slice(0, 80))) return true;
      }
    }
    return false;
  };

  for (let i = 0; i < slice.events.length; i++) {
    const event = slice.events[i]!;
    if (event.kind === 'tool_call' || event.kind === 'tool_call_update' || event.kind === 'agent_thought_chunk'
      || event.kind === 'agent_message_chunk' || event.kind === 'error') {
      stopReason = undefined;
      completedAtMs = undefined;
    }
    switch (event.kind) {
      case 'user_message': {
        items.push({
          id: event.id || `${turnId}:user-${i}`,
          type: 'userMessage',
          content: [{ type: 'text', text: event.text }],
          ...(event.attachments?.length ? { acpAttachments: event.attachments } : {}),
        } as unknown as AppServerItem);
        if (compactionIndex < 0 && dialect.isManualCompactionPrompt?.(event.text)) {
          markWorkStart(event.timestampMs, event.replayed);
          compactionIndex = items.length;
          items.push(createManualCompactionItem(
            turnId,
            false,
            !event.replayed && typeof event.timestampMs === 'number' ? event.timestampMs : undefined,
          ));
        }
        break;
      }

      case 'agent_thought_chunk': {
        hasWorkAfterLastMessage = true;
        markWorkStart(event.timestampMs, event.replayed);
        closeActiveMessage(event.timestampMs, event.replayed);
        break;
      }

      case 'agent_message_chunk': {
        hasTerminalError = false;
        if (activeMessage) {
          activeMessage.text += event.text;
        } else {
          if (lastVisibleMessage && lastVisibleMessage.text.trim().length > 0) {
            hasFoldedWork = true;
          }
          if (!event.replayed && typeof event.timestampMs === 'number') {
            finalAssistantAtMs = event.timestampMs;
          }
          activeMessage = { id: `${turnId}:msg-${i}`, text: event.text, itemIndex: items.length };
          lastVisibleMessage = activeMessage;
        }
        if (event.text.trim()) hasWorkAfterLastMessage = false;
        break;
      }

      case 'tool_call':
      case 'tool_call_update': {
        markWorkStart(event.timestampMs, event.replayed);
        const previousDiffState = summaryDiffStates.get(event.toolCallId);
        const mergedDiff = mergeToolEvent(previousDiffState, event);
        const effectiveKind = (mergedDiff.toolKind ?? '').toLowerCase();
        const hasDiffContent = event.content?.some(block => block.type === 'diff') === true;
        const shouldTrackDiffState = previousDiffState !== undefined
          || ['edit', 'delete', 'move'].includes(effectiveKind)
          || hasDiffContent;
        if (shouldTrackDiffState) {
          summaryDiffStates.set(event.toolCallId, mergedDiff);
        }
        const existing = tools.get(event.toolCallId);
        const state = mergeToolEvent(existing, event);
        i = questionFallbackEnd(slice.events, i + 1, state, dialect) - 1;
        const tracker: SummaryToolTracker = {
          ...state,
          folded: existing?.folded ?? false,
          imageViewIndex: existing?.imageViewIndex ?? -1,
          itemIndex: existing?.itemIndex ?? -1,
        };
        tools.set(event.toolCallId, tracker);
        const subsequentActivity = hasSubsequentActivity(event.toolCallId);
        const disposition = dialect.classifySummaryTool?.({
          ...state,
          cwd: options.cwd,
          hasSubsequentActivity: subsequentActivity,
        }) ?? null;
        const artifact = dialect.extractArtifact?.({
          ...state,
          cwd: options.cwd,
          hasSubsequentActivity: subsequentActivity,
        });
        if (artifact?.userFacing === true) {
          hasWorkAfterLastMessage = true;
          const translated = translateToolCall(state, options.cwd, options.harnessId, subsequentActivity).item;
          const changes = translated?.type === 'fileChange' && Array.isArray(translated.changes)
            ? translated.changes.map(change => {
              const value = asRecord(change);
              return {
                path: typeof value.path === 'string' ? value.path : artifact.path,
                kind: asRecord(value.kind),
              };
            })
            : [{ path: artifact.path, kind: { type: 'update' } }];
          const artifactItem = {
            id: `acp-tool-${event.toolCallId}`,
            type: 'fileChange',
            status: mapToolStatus(state.status),
            changes,
            artifact,
          } as unknown as AppServerItem;
          closeActiveMessage(event.timestampMs, event.replayed);
          finalAssistantAtMs = undefined;
          if (tracker.itemIndex >= 0) items[tracker.itemIndex] = artifactItem;
          else {
            tracker.itemIndex = items.length;
            items.push(artifactItem);
          }
          tracker.folded = true;
        }
        if (disposition) {
          if (disposition.kind === 'reasoning') {
            if (disposition.hasText) {
              hasWorkAfterLastMessage = true;
              closeActiveMessage(event.timestampMs, event.replayed);
              finalAssistantAtMs = undefined;
            }
            break;
          }
          if (disposition.kind === 'plan') {
            if (disposition.plan.steps.length) plan = disposition.plan;
            break;
          }
          if (disposition.kind === 'schedule') {
            hasWorkAfterLastMessage = true;
            schedulesById.set(disposition.schedule.id, disposition.schedule);
            closeActiveMessage(event.timestampMs, event.replayed);
            finalAssistantAtMs = undefined;
            const translated = translateToolCall(
              { ...state, rawOutput: undefined, content: undefined },
              options.cwd, options.harnessId, subsequentActivity,
            ).item;
            if (translated) {
              const item = { ...translated };
              delete item.output;
              delete item.arguments;
              if (tracker.itemIndex >= 0) items[tracker.itemIndex] = item;
              else {
                if (lastVisibleMessage) retainedMessages.set(lastVisibleMessage.id, lastVisibleMessage);
                tracker.itemIndex = items.length;
                items.push(item);
              }
            }
            tracker.folded = false;
            break;
          }
          if (disposition.kind === 'keep') {
            const translated = translateToolCall(state, options.cwd, options.harnessId, subsequentActivity);
            if (translated.plan) plan = translated.plan;
            if (translated.item) {
              hasWorkAfterLastMessage = true;
              if (tracker.itemIndex >= 0) {
                items[tracker.itemIndex] = translated.item;
              } else {
                closeActiveMessage(event.timestampMs, event.replayed);
                finalAssistantAtMs = undefined;
                tracker.itemIndex = items.length;
                items.push(translated.item);
              }
            }
            break;
          }
        }
        hasWorkAfterLastMessage = true;
        if (existing?.folded) {
          // Already classified as folded work. The lightweight diff state above
          // still accepts later completion payloads.
          break;
        }

        // Completed image reads stay visible as `imageView` (`keep` role)
        const kind = (tracker.toolKind ?? 'other').toLowerCase();
        if (kind === 'read') {
          const input = resolveToolInput(state);
          const filePath = extractReadPath(state);
          const isImage = !!filePath && (
            IMAGE_FILE_RE.test(filePath) ||
            input.ImageOptions != null ||
            isSmallImageHeader(event.content, event.rawOutput)
          );
          if (isImage) {
            if (mapToolStatus(tracker.status) === 'completed' && filePath) {
              closeActiveMessage(event.timestampMs, event.replayed);
              finalAssistantAtMs = undefined;
              const imgItem = {
                id: `acp-tool-${event.toolCallId}`,
                type: 'imageView',
                path: filePath,
                imagePaths: [filePath],
                imageCount: 1,
              } as unknown as AppServerItem;
              if (tracker.imageViewIndex >= 0) {
                items[tracker.imageViewIndex] = imgItem;
              } else {
                tracker.imageViewIndex = items.length;
                items.push(imgItem);
              }
            }
            break;
          }
        }

        // All other tools are folded work items — do not translate inputs/outputs/diffs.
        closeActiveMessage(event.timestampMs, event.replayed);
        finalAssistantAtMs = undefined;
        tracker.folded = true;
        break;
      }

      case 'plan': {
        plan = {
          explanation: null,
          steps: event.entries.map(e => ({ step: e.content, status: mapPlanStepStatus(e.status) })),
        };
        planItem = {
          id: `${turnId}:plan`,
          type: 'todo-list',
          plan: event.entries.map(e => ({ step: e.content, status: mapTodoStatus(e.status) })),
        } as AppServerItem;
        break;
      }

      case 'permission_request': {
        if (event.autoApproved) break;
        hasWorkAfterLastMessage = true;
        closeActiveMessage(event.timestampMs, event.replayed);
        const existingPermIdx = permissionById.get(event.requestId);
        if (existingPermIdx !== undefined) {
          permissions[existingPermIdx] = event;
        } else {
          permissionById.set(event.requestId, permissions.length);
          permissions.push(event);
        }
        hasFoldedWork = true;
        break;
      }

      case 'error': {
        closeActiveMessage(event.timestampMs, event.replayed);
        const errId = event.id || `${turnId}:error-${i}`;
        errors.push({ id: errId, message: event.message });
        hasTerminalError = true;
        break;
      }

      case 'turn_complete': {
        closeActiveMessage(event.timestampMs, event.replayed);
        stopReason = event.stopReason;
        if (event.planMode === true) completedInPlanMode = true;
        if (!event.replayed && typeof event.timestampMs === 'number') {
          completedAtMs = event.timestampMs;
        }
        break;
      }
    }
  }

  closeActiveMessage();

  const status = stopReason === 'cancelled' || stopReason === 'interrupted'
    ? 'interrupted'
    : hasTerminalError
      ? 'failed'
      : 'completed';

  // Failed turns render terminal activity directly; keep full details intact.
  if (status === 'failed') {
    return adaptAcpTurnFull(slice, options);
  }
  if (compactionIndex >= 0 && items[compactionIndex]) {
    items[compactionIndex] = { ...items[compactionIndex]!, completed: status === 'completed' };
  }

  // Only retain unresolved permissions in summary; resolved permission history loads with full activity.
  const unresolvedPermissions = permissions.filter(p => !p.resolvedOptionId);
  for (const perm of unresolvedPermissions) {
    items.push({
      id: `acp-perm-${perm.requestId}`,
      type: 'permissionRequest',
      requestId: perm.requestId,
      toolCallId: perm.toolCallId,
      title: perm.title,
      toolKind: perm.toolKind,
      rawInput: perm.rawInput,
      options: perm.options,
      resolvedOptionId: null,
      resolvedLabel: null,
    } as AppServerItem);
  }

  if (lastVisibleMessage && lastVisibleMessage.text.trim().length > 0) {
    retainedMessages.set(lastVisibleMessage.id, lastVisibleMessage);
  }
  let insertedMessages = 0;
  for (const message of [...retainedMessages.values()].sort((a, b) => a.itemIndex - b.itemIndex)) {
    items.splice(message.itemIndex + insertedMessages++, 0, {
      id: message.id,
      type: 'agentMessage',
      phase: message === lastVisibleMessage && !hasWorkAfterLastMessage ? 'final_answer' : 'commentary',
      text: message.text,
      ...(message.completedAtMs !== undefined ? { completedAtMs: message.completedAtMs } : {}),
    } as AppServerItem);
  }

  if (planItem) {
    items.push(planItem);
  }

  const startedAt = startedAtMs != null ? Math.floor(startedAtMs / 1000) : undefined;
  const completedAt = completedAtMs != null ? Math.floor(completedAtMs / 1000) : undefined;
  const durationMs = startedAtMs != null && completedAtMs != null && completedAtMs >= startedAtMs
    ? completedAtMs - startedAtMs
    : undefined;

  const summaryDiff = [...summaryDiffStates.values()]
    .filter(state => mapToolStatus(state.status) === 'completed' && ['edit', 'delete', 'move'].includes((state.toolKind ?? '').toLowerCase()))
    .flatMap(state => {
      const translated = translateToolCall(state, options.cwd, options.harnessId).item;
      if (!translated || translated.type !== 'fileChange' || !Array.isArray(translated.changes)) return [];
      return translated.changes
        .map(change => {
          const diff = asRecord(change).diff;
          return typeof diff === 'string' && diff.trim() ? relativizeUnifiedDiff(diff, options.cwd) : undefined;
        })
        .filter((diff): diff is string => !!diff);
    })
    .join('\n');

  const workspaceTurn: WorkspaceTurn = {
    id: turnId,
    status,
    items,
    itemsView: hasFoldedWork || [...tools.values()].some(tool => tool.folded) ? 'summary' : 'full',
    error: null,
    ...(summaryDiff ? { diff: summaryDiff } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(completedAt !== undefined ? { completedAt } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(firstWorkItemAtMs !== undefined ? { firstTurnWorkItemStartedAtMs: firstWorkItemAtMs } : {}),
    ...(finalAssistantAtMs !== undefined ? { finalAssistantStartedAtMs: finalAssistantAtMs } : {}),
    ...(plan ? { plan } : {}),
    ...(completedInPlanMode ? { planMode: true } : {}),
  };

  const schedules = [...schedulesById.values()];
  return {
    turn: workspaceTurn,
    errors,
    permissions: unresolvedPermissions,
    ...(schedules.length ? { schedules } : {}),
  };
}

/**
 * Translate a flat ACP transcript event stream into structured Yard `WorkspaceTurn[]`
 * (with `itemsView: 'full'`, native `AppServerItem` rows, optional `plan`, live work
 * timers, and separated non-autoApproved permissions/errors) so ACP conversations
 * directly reuse `turnTranscriptBlocks`, `<TurnActivity />`, `<TodoListCard />`,
 * and `<PlanProgress />`.
 */
export function acpEventsToTurns(
  events: readonly AcpTranscriptEvent[],
  options: AcpAdaptOptions = {},
): AcpAdaptedTurn[] {
  const slices = splitAcpEventTurns(events, { idPrefix: options.idPrefix });
  return slices.map((slice, index) => adaptAcpTurnFull(slice, {
    isLast: index === slices.length - 1,
    running: options.running,
    cwd: options.cwd,
    harnessId: options.harnessId,
  }));
}

/**
 * Pure adapter: convert an ordered stream of ACP transcript events into normalized
 * `AppServerItem` rows so Yard's `displayItemEntries` and `yard-mcp` readers share
 * the exact same native tool semantics (`commandExecution`, `fileChange`,
 * `webSearch`, `imageView`, `mcpToolCall`).
 */
export function acpEventsToItems(
  events: readonly AcpTranscriptEvent[],
  options: Pick<AcpAdaptOptions, 'cwd' | 'harnessId'> = {},
): AppServerItem[] {
  return acpEventsToTurns(events, { cwd: options.cwd, harnessId: options.harnessId }).flatMap(adapted => adapted.turn.items);
}

export interface AcpDisplayRow {
  kind: 'entry' | 'work-section';
  key: string;
  entry?: DisplayItemEntry;
  workEntries?: DisplayItemEntry[];
}

/**
 * Legacy flat display row projection preserved for tests and lightweight consumers.
 * Full ACP conversation rendering uses `acpEventsToTurns` + `turnTranscriptBlocks`.
 */
export function acpDisplayRows(
  events: readonly AcpTranscriptEvent[],
  options: { streaming?: boolean; cwd?: string } = {},
): AcpDisplayRow[] {
  const items = acpEventsToItems(events, { cwd: options.cwd });
  const entries = displayItemEntries(items, { streaming: options.streaming });
  const rows: AcpDisplayRow[] = [];
  let currentWork: DisplayItemEntry[] = [];

  const flushWork = () => {
    if (currentWork.length === 0) return;
    rows.push({
      kind: 'work-section',
      key: `work-${currentWork[0]!.item.id}`,
      workEntries: currentWork,
    });
    currentWork = [];
  };

  for (const entry of entries) {
    if (entry.hidden) continue;
    if (entry.layout === 'fold') {
      currentWork.push(entry);
    } else {
      flushWork();
      rows.push({ kind: 'entry', key: entry.item.id, entry });
    }
  }
  flushWork();
  return rows;
}

const SUBAGENT_UUID_RE = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
const SUBAGENT_CONVID_RE = /conversationId["']?\s*[:=]\s*["']?([a-z0-9_-]{8,})/i;

/** Extract one spawned subagent from a native ACP MCP item. */
export function extractAcpSubagentFromItem(item: AppServerItem): AcpSubagentInfo | null {
  if (item.type !== 'mcpToolCall') return null;
  const raw = item as unknown as Record<string, unknown>;
  if (raw.server !== 'subagent') return null;
  const args = asRecord(raw.arguments);
  const result = asRecord(raw.result);
  const structured = asRecord(result.structuredContent);
  const contentBlocks = Array.isArray(result.content) ? result.content : [];
  const resultText = contentBlocks
    .map(block => {
      const obj = asRecord(block);
      return typeof obj.text === 'string' ? obj.text : '';
    })
    .filter(Boolean)
    .join('\n');

  const id = (typeof structured.conversationId === 'string' && structured.conversationId.trim())
    || SUBAGENT_CONVID_RE.exec(resultText)?.[1]
    || SUBAGENT_UUID_RE.exec(resultText)?.[1]
    || '';
  if (!id) return null;

  const name = firstString(args, ['Role', 'role', 'TypeName'])
    || (typeof raw.tool === 'string' && raw.tool.trim())
    || 'Subagent';
  const rawStatus = typeof raw.status === 'string' ? raw.status : undefined;
  const status: AcpSubagentInfo['status'] =
    rawStatus === 'inProgress' || rawStatus === 'in_progress' ? 'running'
    : rawStatus === 'failed' || rawStatus === 'error' ? 'errored'
    : rawStatus === 'completed' ? 'completed'
    : undefined;
  return { id, name, ...(status ? { status } : {}) };
}

/**
 * Extract spawned subagent sessions from adapted ACP turns whose dialect
 * translated subagent calls into `mcpToolCall` with `server: 'subagent'`.
 */
export function extractAcpSubagents(turns: readonly WorkspaceTurn[]): AcpSubagentInfo[] {
  const byId = new Map<string, AcpSubagentInfo>();
  for (const turn of turns) {
    for (const item of turn.items) {
      const subagent = extractAcpSubagentFromItem(item);
      if (subagent) byId.set(subagent.id, subagent);
    }
  }
  return [...byId.values()];
}

/**
 * Extract spawned subagent sessions directly from raw ACP transcript events so
 * collapsed `itemsView: 'summary'` history turns still surface subagents in
 * the right-side Summary panel without hydrating every turn.
 */
export function extractAcpSubagentsFromEvents(
  events: readonly AcpTranscriptEvent[],
  options: { harnessId?: string } = {},
): AcpSubagentInfo[] {
  const dialect = getAcpDialect(options.harnessId);
  const extractSubagent = dialect.extractSubagent;
  if (!extractSubagent) return [];
  const order: string[] = [];
  const toolStates = new Map<string, AcpToolCallState>();
  for (const event of events) {
    if (event.kind !== 'tool_call' && event.kind !== 'tool_call_update') continue;
    if (!toolStates.has(event.toolCallId)) order.push(event.toolCallId);
    toolStates.set(event.toolCallId, mergeToolEvent(toolStates.get(event.toolCallId), event));
  }

  const byId = new Map<string, AcpSubagentInfo>();
  for (const toolCallId of order) {
    const state = toolStates.get(toolCallId);
    if (!state) continue;
    const subagent = extractSubagent(state);
    if (subagent) byId.set(subagent.id, subagent);
  }
  return [...byId.values()];
}

/**
 * Extract async schedule timers directly from raw ACP transcript events.
 * Tool calls and their updates are merged first, then each slice's dialect
 * classifies the timer and its lifecycle state.
 */
export function extractAcpSchedulesFromEvents(
  events: readonly AcpTranscriptEvent[],
  options: { harnessId?: string } = {},
): AcpScheduleInfo[] {
  const dialect = getAcpDialect(options.harnessId);
  const extractSchedule = dialect.extractSchedule;
  if (!extractSchedule) return [];
  const slices = splitAcpEventTurns(events);
  const schedulesById = new Map<string, AcpScheduleInfo>();
  for (let index = 0; index < slices.length; index++) {
    const slice = slices[index]!;
    const isLastSlice = index === slices.length - 1;
    const hasLaterToolCall = buildToolCallActivityIndex(slice.events);
    const order: string[] = [];
    const toolStates = new Map<string, AcpToolCallState>();
    for (const event of slice.events) {
      if (event.kind !== 'tool_call' && event.kind !== 'tool_call_update') continue;
      if (!toolStates.has(event.toolCallId)) order.push(event.toolCallId);
      toolStates.set(event.toolCallId, mergeToolEvent(toolStates.get(event.toolCallId), event));
    }
    for (const toolCallId of order) {
      const state = toolStates.get(toolCallId);
      if (!state) continue;
      const info = extractSchedule({
        ...state,
        hasSubsequentActivity: !isLastSlice || hasLaterToolCall(toolCallId),
      });
      if (info) schedulesById.set(info.id, info);
    }
  }
  return [...schedulesById.values()];
}
