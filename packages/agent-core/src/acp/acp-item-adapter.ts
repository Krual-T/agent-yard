import type { AppServerItem } from '@agent-yard/protocol';
import { displayItemEntries, type DisplayItemEntry } from '../conversation/turn-display-model.ts';
import type { PlanStepStatus, TurnPlan, WorkspaceTurn } from '../conversation/turn-types.ts';
import type { AcpPermissionRequestEvent, AcpToolCallContent, AcpTranscriptEvent } from './acp-types.ts';

export type AcpCommandAction =
  | { type: 'read'; command: string; name: string; path: string }
  | { type: 'listFiles'; command: string; path: string | null }
  | { type: 'search'; command: string; query: string | null; path: string | null }
  | { type: 'unknown'; command: string };

export interface AcpAdaptedTurn {
  turn: WorkspaceTurn;
  errors: Array<{ id: string; message: string }>;
  permissions: AcpPermissionRequestEvent[];
}

export interface AcpAdaptOptions {
  running?: boolean;
  cwd?: string;
}

interface AcpToolCallState {
  toolCallId: string;
  title: string;
  toolKind?: string;
  status?: string;
  rawInput?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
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
  const raw = command.trim();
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

  // Strip Antigravity / runner wrapper header ("Duration: ...\nCommand exited with code N.\n\nCommand output:\n")
  const normalized = text.replace(/\r\n/g, '\n');
  const envelopeMatch = normalized.match(/^(?:Duration:\s*[^\n]+\n)?Command exited with code (-?\d+)\.\n*(?:Command output:\n)?([\s\S]*)$/);
  if (envelopeMatch) {
    if (exitCode === null) exitCode = Number(envelopeMatch[1]);
    text = envelopeMatch[2] ?? '';
  } else {
    const codeMatch = normalized.match(/^Command exited with code (-?\d+)\./m);
    if (codeMatch && exitCode === null) exitCode = Number(codeMatch[1]);
    text = normalized;
  }

  if (exitCode === null && status === 'completed') exitCode = 0;
  if (exitCode === null && status === 'failed') exitCode = 1;
  return { output: text.trimEnd(), exitCode };
}

function isUpdateFocusCall(state: AcpToolCallState): string | null {
  const input = asRecord(state.rawInput);
  if (/^(?:Run\s+)?update_focus$/i.test(state.title.trim()) || (typeof input.focus === 'string' && Object.keys(input).length === 1)) {
    return typeof input.focus === 'string' ? input.focus.trim() : '';
  }
  return null;
}

function extractUpdateStepsPlan(state: AcpToolCallState): TurnPlan | null {
  const input = asRecord(state.rawInput);
  if (!/^(?:Run\s+)?update_steps$/i.test(state.title.trim()) && !Array.isArray(input.steps)) return null;
  if (!Array.isArray(input.steps)) return { explanation: null, steps: [] };
  const steps = input.steps
    .map(entry => asRecord(entry))
    .filter(entry => typeof entry.title === 'string' && entry.title.trim())
    .map(entry => ({
      step: String(entry.title).trim(),
      status: mapPlanStepStatus(typeof entry.status === 'string' ? entry.status : undefined),
    }));
  return { explanation: null, steps };
}

function extractWaitSchedule(state: AcpToolCallState): {
  durationMs: number;
  prompt?: string;
  cronExpression?: string;
  timerCondition?: string;
  isDaemon?: boolean;
  maxIterations?: number;
} | null {
  const input = asRecord(state.rawInput);
  const titleMatch = /^(?:Run\s+)?(?:schedule|sleep|wait|delay)$/i.test(state.title.trim());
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

  const looksLikeSchedule = titleMatch
    || rawDurSec !== undefined
    || cronExpression !== undefined
    || (rawDurMs !== undefined && (prompt !== undefined || timerCondition !== undefined));
  if (!looksLikeSchedule) return null;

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
  const isDaemon = input.IsDaemon === true || input.isDaemon === true;

  return {
    durationMs,
    ...(prompt ? { prompt } : {}),
    ...(cronExpression ? { cronExpression } : {}),
    ...(timerCondition ? { timerCondition } : {}),
    ...(isDaemon ? { isDaemon: true } : {}),
    ...(maxIterations !== undefined ? { maxIterations } : {}),
  };
}

function extractReadPath(state: AcpToolCallState): string | null {
  const loc = state.locations?.[0]?.path;
  if (typeof loc === 'string' && loc.trim()) return loc.trim();
  const input = asRecord(state.rawInput);
  const fromInput = firstString(input, ['Path', 'path', 'file_path', 'filePath', 'filename', 'target']);
  if (fromInput) return fromInput;
  const stripped = state.title.replace(/^(?:File|Read)\s+/i, '').trim();
  return stripped || null;
}

function translateToolCall(state: AcpToolCallState, cwd?: string): {
  item: AppServerItem | null;
  plan?: TurnPlan;
} {
  const status = mapToolStatus(state.status);
  const input = asRecord(state.rawInput);
  const kind = (state.toolKind ?? 'other').toLowerCase();
  const id = `acp-tool-${state.toolCallId}`;

  // 1. UI heartbeat / progress tools (e.g. Antigravity's update_focus & update_steps)
  const focusText = isUpdateFocusCall(state);
  if (focusText !== null) {
    if (!focusText) return { item: null };
    return {
      item: {
        id,
        type: 'reasoning',
        summary: [focusText],
        content: [focusText],
      } as AppServerItem,
    };
  }

  const stepPlan = extractUpdateStepsPlan(state);
  if (stepPlan !== null) {
    return { item: null, ...(stepPlan.steps.length ? { plan: stepPlan } : {}) };
  }

  // 1b. Waiting / timer tools (e.g. Antigravity's `schedule` timer/cron or `sleep`)
  const waitSchedule = extractWaitSchedule(state);
  if (waitSchedule !== null) {
    const outputText = extractToolText(state.content, state.rawOutput);
    return {
      item: {
        id,
        type: 'sleep',
        durationMs: waitSchedule.durationMs,
        status,
        ...(waitSchedule.prompt ? { prompt: waitSchedule.prompt } : {}),
        ...(waitSchedule.cronExpression ? { cronExpression: waitSchedule.cronExpression } : {}),
        ...(waitSchedule.timerCondition ? { timerCondition: waitSchedule.timerCondition } : {}),
        ...(waitSchedule.isDaemon ? { isDaemon: true } : {}),
        ...(waitSchedule.maxIterations !== undefined ? { maxIterations: waitSchedule.maxIterations } : {}),
        ...(state.startedAtMs !== undefined ? { startedAtMs: state.startedAtMs } : {}),
        ...(state.completedAtMs !== undefined ? { completedAtMs: state.completedAtMs } : {}),
        ...(outputText ? { output: outputText } : {}),
        ...(state.rawInput !== undefined ? { arguments: state.rawInput } : {}),
      } as unknown as AppServerItem,
    };
  }

  // 2. Standard ACP `read` -> native `imageView` (for completed image reads) or `commandExecution` with `read` action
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
    const command = firstString(input, ['CommandLine', 'command', 'cmd', 'script']) ?? state.title;
    const { output, exitCode } = parseExecuteOutput(state.content, state.rawOutput, status);
    const effectiveStatus: 'inProgress' | 'completed' | 'failed' =
      status === 'completed' && typeof exitCode === 'number' && exitCode !== 0 ? 'failed' : status;
    return {
      item: {
        id,
        type: 'commandExecution',
        command,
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

    const outputText = extractToolText(state.content, state.rawOutput);
    return {
      item: {
        id,
        type: 'fileChange',
        status,
        changes,
        ...(outputText && outputText !== '{}' ? { activityOutput: outputText } : {}),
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

  // 7. Subagent / MCP / generic tools -> clean `mcpToolCall`
  const outputText = extractToolText(state.content, state.rawOutput);
  let server = 'acp';
  let tool = state.title.replace(/^Run\s+/i, '').trim() || 'Tool call';
  let args: unknown = state.rawInput ?? {};

  if (/^(?:Run\s+)?invoke_subagent$/i.test(state.title.trim()) || (typeof input.TypeName === 'string' && typeof input.Role === 'string')) {
    server = 'subagent';
    const role = firstString(input, ['Role', 'TypeName']) ?? 'subagent';
    tool = typeof input.TypeName === 'string' && typeof input.Role === 'string'
      ? `${input.TypeName}: ${input.Role}`
      : role;
  } else if (typeof input.ServerName === 'string' && typeof input.ToolName === 'string') {
    server = input.ServerName;
    tool = input.ToolName;
    args = input.Arguments ?? {};
  } else {
    const mcpMatch = tool.match(/^(?:mcp__)?([a-z0-9_-]+)__([a-z0-9_.-]+)$/i);
    if (mcpMatch) {
      server = mcpMatch[1]!;
      tool = mcpMatch[2]!;
    }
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
  const result: AcpAdaptedTurn[] = [];
  let seq = 0;

  interface TurnBuilder {
    id: string;
    items: AppServerItem[];
    errors: Array<{ id: string; message: string }>;
    permissions: AcpPermissionRequestEvent[];
    permissionById: Map<string, number>;
    toolStates: Map<string, { state: AcpToolCallState; itemIndex: number }>;
    planIndex: number;
    plan?: TurnPlan;
    activeAgentMsgIndex: number;
    activeThoughtIndex: number;
    startedAtMs?: number;
    firstWorkItemAtMs?: number;
    finalAssistantAtMs?: number;
    completedAtMs?: number;
    stopReason?: string;
    hasTerminalError: boolean;
  }

  const builders: TurnBuilder[] = [];

  const createTurn = (id?: string, ts?: number, replayed?: boolean): TurnBuilder => {
    const turn: TurnBuilder = {
      id: id || `acp-turn-${++seq}`,
      items: [],
      errors: [],
      permissions: [],
      permissionById: new Map(),
      toolStates: new Map(),
      planIndex: -1,
      activeAgentMsgIndex: -1,
      activeThoughtIndex: -1,
      startedAtMs: !replayed && typeof ts === 'number' ? ts : undefined,
      hasTerminalError: false,
    };
    builders.push(turn);
    return turn;
  };

  const ensureTurn = (id?: string, ts?: number, replayed?: boolean): TurnBuilder => {
    const latest = builders.at(-1);
    return latest ?? createTurn(id, ts, replayed);
  };

  const closeActiveStreams = (turn: TurnBuilder, ts?: number, replayed?: boolean) => {
    if (turn.activeAgentMsgIndex >= 0) {
      const msg = turn.items[turn.activeAgentMsgIndex];
      if (msg && msg.type === 'agentMessage' && msg.completedAtMs == null && !replayed && typeof ts === 'number') {
        turn.items[turn.activeAgentMsgIndex] = { ...msg, completedAtMs: ts };
      }
      turn.activeAgentMsgIndex = -1;
    }
    turn.activeThoughtIndex = -1;
  };

  const markWorkStart = (turn: TurnBuilder, ts?: number, replayed?: boolean) => {
    if (!replayed && typeof ts === 'number' && turn.firstWorkItemAtMs === undefined) {
      turn.firstWorkItemAtMs = ts;
    }
  };

  const finalizeTurn = (turn: TurnBuilder, isLast: boolean): AcpAdaptedTurn => {
    const active = isLast && options.running === true;
    const status = active
      ? 'inProgress'
      : turn.stopReason === 'cancelled' || turn.stopReason === 'interrupted'
        ? 'interrupted'
        : turn.hasTerminalError
          ? 'failed'
          : 'completed';
    const lastError = turn.errors.at(-1);
    const startedAt = turn.startedAtMs != null ? Math.floor(turn.startedAtMs / 1000) : undefined;
    const completedAt = turn.completedAtMs != null ? Math.floor(turn.completedAtMs / 1000) : undefined;
    const durationMs = turn.startedAtMs != null && turn.completedAtMs != null && turn.completedAtMs >= turn.startedAtMs
      ? turn.completedAtMs - turn.startedAtMs
      : undefined;

    const workspaceTurn: WorkspaceTurn = {
      id: turn.id,
      status,
      items: turn.items,
      itemsView: 'full',
      error: status === 'failed' && lastError ? { message: lastError.message, codexErrorInfo: null, additionalDetails: null } : null,
      ...(startedAt !== undefined ? { startedAt } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
      ...(turn.firstWorkItemAtMs !== undefined ? { firstTurnWorkItemStartedAtMs: turn.firstWorkItemAtMs } : {}),
      ...(turn.finalAssistantAtMs !== undefined ? { finalAssistantStartedAtMs: turn.finalAssistantAtMs } : {}),
      ...(turn.plan ? { plan: turn.plan } : {}),
    };

    return {
      turn: workspaceTurn,
      errors: turn.errors,
      permissions: turn.permissions,
    };
  };

  for (const event of events) {
    switch (event.kind) {
      case 'user_message': {
        const previous = builders.at(-1);
        if (previous) {
          closeActiveStreams(previous, event.timestampMs, event.replayed);
        }
        const turn = createTurn(event.id || `acp-turn-${++seq}`, event.timestampMs, event.replayed);
        turn.items.push({
          id: event.id || `acp-user-${++seq}`,
          type: 'userMessage',
          content: [{ type: 'text', text: event.text }],
          ...(event.attachments?.length ? { acpAttachments: event.attachments } : {}),
        } as unknown as AppServerItem);
        break;
      }

      case 'agent_thought_chunk': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        markWorkStart(turn, event.timestampMs, event.replayed);
        if (turn.activeAgentMsgIndex >= 0) closeActiveStreams(turn, event.timestampMs, event.replayed);
        if (turn.activeThoughtIndex >= 0) {
          const prev = turn.items[turn.activeThoughtIndex] as AppServerItem & { summary?: string[]; content?: string[] };
          const nextText = (prev.content?.[0] ?? '') + event.text;
          turn.items[turn.activeThoughtIndex] = { ...prev, summary: [nextText], content: [nextText] };
        } else {
          turn.activeThoughtIndex = turn.items.length;
          turn.items.push({
            id: `acp-thought-${++seq}`,
            type: 'reasoning',
            summary: [event.text],
            content: [event.text],
          } as AppServerItem);
        }
        break;
      }

      case 'agent_message_chunk': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        turn.activeThoughtIndex = -1;
        turn.hasTerminalError = false;
        if (turn.activeAgentMsgIndex >= 0) {
          const prev = turn.items[turn.activeAgentMsgIndex] as AppServerItem & { text?: string };
          turn.items[turn.activeAgentMsgIndex] = { ...prev, text: (prev.text ?? '') + event.text };
        } else {
          if (!event.replayed && typeof event.timestampMs === 'number') {
            turn.finalAssistantAtMs = event.timestampMs;
          }
          turn.activeAgentMsgIndex = turn.items.length;
          turn.items.push({
            id: `acp-msg-${++seq}`,
            type: 'agentMessage',
            text: event.text,
          } as AppServerItem);
        }
        break;
      }

      case 'tool_call':
      case 'tool_call_update': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        markWorkStart(turn, event.timestampMs, event.replayed);
        const existing = turn.toolStates.get(event.toolCallId);
        const eventTs = !event.replayed && typeof event.timestampMs === 'number' ? event.timestampMs : undefined;
        if (existing) {
          const nextStatus = event.status ?? existing.state.status;
          const isTerminal = nextStatus === 'completed' || nextStatus === 'failed' || nextStatus === 'error';
          const merged: AcpToolCallState = {
            toolCallId: event.toolCallId,
            title: event.title ?? existing.state.title,
            toolKind: event.toolKind ?? existing.state.toolKind,
            status: nextStatus,
            rawInput: event.rawInput !== undefined ? event.rawInput : existing.state.rawInput,
            rawOutput: event.rawOutput !== undefined ? event.rawOutput : existing.state.rawOutput,
            content: event.content !== undefined ? event.content : existing.state.content,
            locations: event.locations !== undefined ? event.locations : existing.state.locations,
            startedAtMs: existing.state.startedAtMs ?? eventTs,
            completedAtMs: existing.state.completedAtMs ?? (isTerminal ? eventTs : undefined),
          };
          existing.state = merged;
          const translated = translateToolCall(merged, options.cwd);
          if (translated.plan) turn.plan = translated.plan;
          if (translated.item) {
            if (existing.itemIndex >= 0) {
              turn.items[existing.itemIndex] = translated.item;
            } else {
              closeActiveStreams(turn, event.timestampMs, event.replayed);
              turn.finalAssistantAtMs = undefined;
              existing.itemIndex = turn.items.length;
              turn.items.push(translated.item);
            }
          }
        } else {
          const isTerminal = event.status === 'completed' || event.status === 'failed' || event.status === 'error';
          const state: AcpToolCallState = {
            toolCallId: event.toolCallId,
            title: event.title ?? 'Tool call',
            toolKind: event.toolKind,
            status: event.status,
            rawInput: event.rawInput,
            rawOutput: event.rawOutput,
            content: event.content,
            locations: event.locations,
            startedAtMs: eventTs,
            completedAtMs: isTerminal ? eventTs : undefined,
          };
          const translated = translateToolCall(state, options.cwd);
          if (translated.plan) turn.plan = translated.plan;
          let itemIndex = -1;
          if (translated.item) {
            closeActiveStreams(turn, event.timestampMs, event.replayed);
            turn.finalAssistantAtMs = undefined;
            itemIndex = turn.items.length;
            turn.items.push(translated.item);
          }
          turn.toolStates.set(event.toolCallId, { state, itemIndex });
        }
        break;
      }

      case 'plan': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        turn.plan = {
          explanation: null,
          steps: event.entries.map(e => ({ step: e.content, status: mapPlanStepStatus(e.status) })),
        };
        const planItem = {
          id: turn.planIndex >= 0 ? turn.items[turn.planIndex]!.id : `acp-plan-${++seq}`,
          type: 'todo-list',
          plan: event.entries.map(e => ({ step: e.content, status: mapTodoStatus(e.status) })),
        } as AppServerItem;
        if (turn.planIndex >= 0) {
          turn.items[turn.planIndex] = planItem;
        } else {
          turn.planIndex = turn.items.length;
          turn.items.push(planItem);
        }
        break;
      }

      case 'permission_request': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        // Auto-approved permission events remain on the raw event audit log,
        // while the corresponding tool_call already represents the work row.
        if (event.autoApproved) break;
        closeActiveStreams(turn, event.timestampMs, event.replayed);
        const existingPermIdx = turn.permissionById.get(event.requestId);
        if (existingPermIdx !== undefined) {
          turn.permissions[existingPermIdx] = event;
        } else {
          turn.permissionById.set(event.requestId, turn.permissions.length);
          turn.permissions.push(event);
        }
        const existingItemIdx = turn.items.findIndex(item => item.id === `acp-perm-${event.requestId}`);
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
        if (existingItemIdx >= 0) turn.items[existingItemIdx] = permItem;
        else turn.items.push(permItem);
        break;
      }

      case 'error': {
        const turn = ensureTurn(undefined, event.timestampMs, event.replayed);
        if (!builders.includes(turn)) builders.push(turn);
        closeActiveStreams(turn, event.timestampMs, event.replayed);
        const errId = event.id || `acp-error-${++seq}`;
        turn.errors.push({ id: errId, message: event.message });
        turn.hasTerminalError = true;
        turn.items.push({
          id: errId,
          type: 'error',
          message: event.message,
        } as unknown as AppServerItem);
        break;
      }

      case 'turn_complete': {
        const turn = builders.at(-1);
        if (turn) {
          closeActiveStreams(turn, event.timestampMs, event.replayed);
          turn.stopReason = event.stopReason;
          if (!event.replayed && typeof event.timestampMs === 'number') {
            turn.completedAtMs = event.timestampMs;
          }
        }
        break;
      }
    }
  }

  for (let i = 0; i < builders.length; i++) {
    result.push(finalizeTurn(builders[i]!, i === builders.length - 1));
  }
  return result;
}

/**
 * Pure adapter: convert an ordered stream of ACP transcript events into normalized
 * `AppServerItem` rows so Yard's `displayItemEntries` and `yard-mcp` readers share
 * the exact same native tool semantics (`commandExecution`, `fileChange`,
 * `webSearch`, `imageView`, `mcpToolCall`).
 */
export function acpEventsToItems(
  events: readonly AcpTranscriptEvent[],
  options: Pick<AcpAdaptOptions, 'cwd'> = {},
): AppServerItem[] {
  return acpEventsToTurns(events, { cwd: options.cwd }).flatMap(adapted => adapted.turn.items);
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
