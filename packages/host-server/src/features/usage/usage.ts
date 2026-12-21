import { createReadStream } from 'node:fs';
import { open, readdir, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import type {
  UsageCallRow, UsageCommandRow, UsageContextPoint, UsageDailyRow, UsageFlagRow, UsageGroupRow,
  UsageModelRow, UsageProjectRow, UsageQueryResult, UsageReport, UsageSessionDetail, UsageSessionSummary,
  UsageSummary, UsageTable, UsageTokenSource,
} from '@agent-yard/protocol';
import { isRecord } from '@agent-yard/protocol';

export const usageEndpoints = new Set(['usage-report', 'usage-query', 'usage-session']);

const SHELL_TOOLS = new Set(['exec_command', 'local_shell_call', 'shell']);
const SHELL_BUILTINS = new Set([
  'cd', 'export', 'set', 'unset', 'source', '.', 'ulimit', 'umask',
  'true', 'false', ':', 'eval', 'pushd', 'popd',
]);
const WRAPPER_WORDS = new Set(['sudo', 'env', 'command', 'builtin', 'nohup', 'time', 'nice']);
const CONTROL_WORDS = new Set([
  'for', 'if', 'while', 'until', 'case', 'do', 'then', 'else', 'elif',
  'fi', 'done', 'esac', 'function',
]);
const PRIMARY_SKIP = new Set([...SHELL_BUILTINS, 'echo', 'printf', 'pwd']);

const TABLE_FIELDS: Record<UsageTable, string[]> = {
  calls: ['sessionId', 'date', 'hour', 'timestamp', 'callId', 'tool', 'nestedTools', 'workdir', 'cmd', 'argsSummary',
    'primaryCommand', 'primarySignature', 'nCommands', 'origTokens', 'actualTokens', 'savedTokens', 'contextDeltaTokens',
    'truncated', 'tokenSource', 'outputChars', 'outputLines', 'images', 'imageTokens'],
  commands: ['sessionId', 'date', 'hour', 'timestamp', 'callId', 'tool', 'workdir', 'command', 'subcommand',
    'signature', 'flags', 'isPrimary', 'origTokens', 'actualTokens', 'savedTokens', 'truncated'],
  flags: ['sessionId', 'date', 'hour', 'timestamp', 'callId', 'tool', 'workdir', 'command', 'subcommand', 'flag',
    'commandFlag', 'isPrimary', 'origTokens', 'actualTokens', 'savedTokens', 'truncated'],
};

interface ParsedOutput {
  chars: number;
  lines: number;
  origTokens: number | null;
  truncated: boolean;
  images: number;
  imageTokens: number;
  estimatedTokens: number;
  text: string;
}

interface NestedCall {
  name: string;
  args: Record<string, unknown>;
}

interface RawCall {
  callId: string;
  name: string;
  args: Record<string, unknown>;
  timestamp: string;
  nested: NestedCall[];
  inputText: string;
}

interface ShellCommand {
  command: string;
  subcommand: string;
  signature: string;
  flags: string[];
}

type TimelineEvent =
  | { kind: 'output'; callId: string; timestamp: string }
  | { kind: 'token'; timestamp: string; ordinal: number | null; inputTokens: number;
      cachedInputTokens: number; outputTokens: number; reasoningOutputTokens: number; model: string }
  | { kind: 'compaction'; timestamp: string };

interface SessionMeta {
  id: string;
  timestamp: string;
  cwd: string;
  path: string;
  archived: boolean;
  mtimeMs: number;
  size: number;
}

interface ParsedSession {
  session: UsageSessionSummary;
  calls: UsageCallRow[];
  commands: UsageCommandRow[];
  flags: UsageFlagRow[];
  context: UsageContextPoint[];
  modelUsages: Array<{
    model: string;
    timestamp: string;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
  }>;
}

interface DiscoverResult {
  metas: SessionMeta[];
  matchedSessions: number;
}

interface Scope {
  since: string;
  until: string;
  project: string;
  includeArchived: boolean;
  limit: number;
  sessionId: string;
}

const emptyOutput = (): ParsedOutput => ({
  chars: 0, lines: 0, origTokens: null, truncated: false,
  images: 0, imageTokens: 0, estimatedTokens: 0, text: '',
});

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function integer(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null;
}

function intParam(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

function stringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(item => stringList(item));
  if (typeof value !== 'string') return [];
  return value.split(',').map(part => part.trim()).filter(Boolean);
}

function shorten(value: string, limit = 200): string {
  const flat = value.replace(/\s+/g, ' ').trim();
  return flat.length <= limit ? flat : flat.slice(0, limit - 1) + '…';
}

function modelName(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (!isRecord(value)) return '';
  for (const key of ['model', 'model_name', 'model_id', 'name']) {
    const candidate = modelName(value[key]);
    if (candidate) return candidate;
  }
  for (const key of ['turn_context', 'session_meta', 'info', 'metadata']) {
    const candidate = modelName(value[key]);
    if (candidate) return candidate;
  }
  return '';
}

function cleanUserMessage(value: string): string {
  return value
    .replace(/<(?:system-reminder|environment_context|instructions|skills_instructions|permissions\s+instructions|skill|user_instructions|collaboration_mode|turn_aborted)[^>]*>[\s\S]*?<\/(?:system-reminder|environment_context|instructions|skills_instructions|permissions\s+instructions|skill|user_instructions|collaboration_mode|turn_aborted)>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isInjectedUserWrapper(raw: string): boolean {
  const trimmed = raw.trimStart();
  return /^(?:#\s*AGENTS\.md instructions\b|<(?:INSTRUCTIONS|permissions\s+instructions|environment_context|skills_instructions|skill|system-reminder|user_instructions|collaboration_mode|TURN_ABORTED)\b)/i.test(trimmed);
}

function userMessageText(type: string, payload: Record<string, unknown>): string {
  let raw = '';
  if (type === 'response_item' && text(payload.type) === 'message' && text(payload.role) === 'user') {
    const content = payload.content;
    if (typeof content === 'string') raw = content;
    else if (Array.isArray(content)) {
      raw = content.map(item => {
        if (typeof item === 'string') return item;
        if (isRecord(item) && (text(item.type) === 'input_text' || text(item.type) === 'text' || !text(item.type))) {
          return text(item.text) || text(item.content);
        }
        return '';
      }).filter(Boolean).join('\n');
    }
  } else if (type === 'event_msg' && text(payload.type) === 'user_message') {
    raw = text(payload.message) || text(payload.text);
  }
  if (!raw || isInjectedUserWrapper(raw)) return '';
  return cleanUserMessage(raw);
}

function estimateTextTokens(input: string): number {
  if (!input) return 0;
  let ascii = 0, nonAscii = 0;
  for (const ch of input) {
    if (ch.codePointAt(0)! < 128) ascii++;
    else nonAscii++;
  }
  return Math.max(1, Math.ceil(ascii / 4 + nonAscii));
}

function visionTokens(width: number, height: number, detail: string): number {
  if (detail === 'low' || width <= 0 || height <= 0) return 85;
  let w = width, h = height;
  const maxSide = Math.max(w, h);
  if (maxSide > 2048) { const scale = 2048 / maxSide; w *= scale; h *= scale; }
  const shortSide = Math.min(w, h);
  if (shortSide > 768) { const scale = 768 / shortSide; w *= scale; h *= scale; }
  const tiles = Math.ceil(w / 512) * Math.ceil(h / 512);
  return 85 + 170 * Math.max(1, tiles);
}

function imageDimensions(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset++; continue; }
      let marker = bytes[offset + 1];
      while (marker === 0xff && offset + 2 < bytes.length) { offset++; marker = bytes[offset + 1]; }
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
      }
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        offset += 2; continue;
      }
      const length = bytes.readUInt16BE(offset + 2);
      if (length < 2) break;
      offset += 2 + length;
    }
  }
  return null;
}

function imagePayloadTokens(item: Record<string, unknown>): number {
  const detail = text(item.detail) || 'high';
  let url: unknown = item.image_url;
  if (isRecord(url)) url = url.url;
  if (typeof url === 'string' && url.startsWith('data:')) {
    try {
      const payload = url.slice(url.indexOf(',') + 1);
      const bytes = Buffer.from(payload.slice(0, 16384), 'base64');
      const size = imageDimensions(bytes);
      if (size) return visionTokens(size.width, size.height, detail);
    } catch { /* fall through to default dimensions */ }
  }
  return visionTokens(768, 768, detail);
}

function parseOutput(raw: unknown): ParsedOutput {
  if (typeof raw === 'string') {
    const marker = 'Output:\n';
    const at = raw.indexOf(marker);
    const body = at >= 0 ? raw.slice(at + marker.length) : raw;
    const match = /Original token count: (\d+)/.exec(raw);
    return {
      chars: body.length,
      lines: body ? body.split(/\r?\n/).length : 0,
      origTokens: match ? Number(match[1]) : null,
      truncated: raw.includes('Warning: truncated output'),
      images: 0,
      imageTokens: 0,
      estimatedTokens: estimateTextTokens(body),
      text: '',
    };
  }
  const items = Array.isArray(raw) ? raw : [raw];
  const parts: string[] = [];
  let images = 0, imageTokens = 0;
  for (const item of items) {
    if (!isRecord(item)) { if (item != null) parts.push(String(item)); continue; }
    const kind = text(item.type);
    if (kind === 'input_image' || 'image_url' in item) {
      images++;
      imageTokens += imagePayloadTokens(item);
    } else if (kind === 'input_text' || kind === 'output_text' || kind === 'text') {
      parts.push(text(item.text));
    } else {
      parts.push(JSON.stringify(item));
    }
  }
  const joined = parts.join('\n');
  const marker = 'Output:\n';
  const at = joined.indexOf(marker);
  const body = at >= 0 ? joined.slice(at + marker.length) : joined;
  const match = /Original token count: (\d+)/.exec(joined);
  return {
    chars: body.length,
    lines: body ? body.split(/\r?\n/).length : 0,
    origTokens: match ? Number(match[1]) : null,
    truncated: joined.includes('Warning: truncated output'),
    images,
    imageTokens,
    estimatedTokens: estimateTextTokens(body),
    text: '',
  };
}

function stripHeredocs(cmd: string): string {
  const lines = cmd.split(/\r?\n/);
  const kept: string[] = [];
  const pending: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    kept.push(line);
    const pattern = /<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(line))) pending.push(match[2]);
    i++;
    while (pending.length) {
      const delimiter = pending.shift()!;
      while (i < lines.length && lines[i].trim() !== delimiter) i++;
      if (i < lines.length) i++;
    }
  }
  return kept.join('\n');
}

function tokenizeShell(cmd: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote = '';
  const flush = () => { if (current) { tokens.push(current); current = ''; } };
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (quote) {
      current += ch;
      if (ch === '\\' && quote !== "'" && i + 1 < cmd.length) { current += cmd[++i]; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '\\' && i + 1 < cmd.length) { current += ch + cmd[++i]; continue; }
    if (ch === '"' || ch === "'") { quote = ch; current += ch; continue; }
    if (ch === '\n' || ch === '\r') { flush(); tokens.push(';'); continue; }
    if (ch === ' ' || ch === '\t') { flush(); continue; }
    if (';|&()'.includes(ch)) {
      flush();
      if ((ch === '&' || ch === '|') && cmd[i + 1] === ch) { tokens.push(ch + ch); i++; }
      else tokens.push(ch);
      continue;
    }
    if (ch === '<' || ch === '>') {
      flush();
      if (ch === '<' && cmd[i + 1] === '<') {
        i++;
        if (cmd[i + 1] === '-') { i++; tokens.push('<<-'); }
        else tokens.push('<<');
      } else if (ch === '>' && cmd[i + 1] === '>') { i++; tokens.push('>>'); }
      else tokens.push(ch);
      continue;
    }
    current += ch;
  }
  flush();
  return tokens;
}

function splitSimpleCommands(input: string): string[][] {
  const tokens = tokenizeShell(stripHeredocs(input));
  const commands: string[][] = [];
  let current: string[] = [];
  const push = () => { if (current.length) { commands.push(current); current = []; } };
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^[();|&]+$/.test(tok)) { push(); continue; }
    if (/^\d+$/.test(tok) && /^(?:<<-?|>>|<|>)$/.test(tokens[i + 1] ?? '')) continue;
    if (/^(?:<<-?|>>|<|>)$/.test(tok)) {
      if (tokens[i + 1] === '&') i += 2;
      else i += 1;
      continue;
    }
    const redirect = /^\d*(?:<<-?|>>|<|>).+/.exec(tok);
    if (redirect) {
      if (/(?:<<-?|>>|<|>)$/.test(tok) && i + 1 < tokens.length) i++;
      continue;
    }
    current.push(tok);
  }
  push();
  return commands;
}

function normalizeCommand(tokens: string[]): { base: string; flags: string[] } | null {
  if (!tokens.length) return null;
  let index = 0;
  while (index < tokens.length) {
    const tok = tokens[index];
    if (/^[A-Za-z_][A-Za-z0-9_]*=.*/.test(tok)) { index++; continue; }
    if (WRAPPER_WORDS.has(tok)) {
      index++;
      if (['sudo', 'env', 'nice', 'time', 'timeout'].includes(tok)) {
        while (index < tokens.length && tokens[index].startsWith('-')) index++;
        if (['nice', 'timeout'].includes(tok) && index < tokens.length) index++;
      }
      continue;
    }
    break;
  }
  if (index >= tokens.length) return null;
  const base = basename(tokens[index]);
  const flags: string[] = [];
  for (const tok of tokens.slice(index + 1)) {
    if (tok.startsWith('-') && tok !== '-' && tok !== '--') {
      const flag = tok.split('=', 1)[0];
      if (!flags.includes(flag)) flags.push(flag);
    }
  }
  return { base, flags };
}

function gitSubcommand(tokens: string[]): string {
  for (const tok of tokens.slice(1)) if (!tok.startsWith('-')) return tok;
  return '';
}

function commandSignature(base: string, tokens: string[], flags: string[]): string {
  if (base === 'git') {
    const sub = gitSubcommand(tokens);
    return ['git', ...(sub ? [sub] : []), ...flags].join(' ');
  }
  return [base, ...flags].join(' ');
}

function extractShellCommands(cmd: string): ShellCommand[] {
  if (!cmd.trim()) return [];
  const parsed: ShellCommand[] = [];
  for (const part of splitSimpleCommands(cmd)) {
    const normalized = normalizeCommand(part);
    if (!normalized) continue;
    const { base, flags } = normalized;
    if (SHELL_BUILTINS.has(base) || CONTROL_WORDS.has(base)) continue;
    const subcommand = base === 'git' ? gitSubcommand(part) : '';
    parsed.push({ command: base, subcommand, signature: commandSignature(base, part, flags), flags });
  }
  return parsed;
}

function primaryShell(commands: ShellCommand[]): ShellCommand | undefined {
  return commands.find(item => !PRIMARY_SKIP.has(item.command)) ?? commands[0];
}

function findMatching(input: string, start: number, open: string, close: string): number {
  let depth = 0, quote = '';
  for (let i = start; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === open) depth++;
    else if (ch === close) { depth--; if (depth === 0) return i; }
  }
  return -1;
}

function readStringLiteral(input: string, start: number): { value: string; end: number } | null {
  const quote = input[start];
  if (quote !== '"' && quote !== "'" && quote !== '`') return null;
  let value = '';
  for (let i = start + 1; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\' && i + 1 < input.length) {
      const next = input[++i];
      value += next === 'n' ? '\n' : next === 't' ? '\t' : next === 'r' ? '\r' : next;
      continue;
    }
    if (ch === quote) return { value, end: i + 1 };
    value += ch;
  }
  return null;
}

function parseLiteralValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (trimmed[0] === '"' || trimmed[0] === "'" || trimmed[0] === '`') {
    return readStringLiteral(trimmed, 0)?.value ?? trimmed;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed.length <= 200 ? trimmed : trimmed.slice(0, 200);
}

function parseObjectLiteral(body: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /[\s,]/.test(body[i])) i++;
    if (i >= body.length) break;
    let key = '';
    if (body[i] === '"' || body[i] === "'" || body[i] === '`') {
      const literal = readStringLiteral(body, i);
      if (!literal) break;
      key = literal.value;
      i = literal.end;
    } else {
      const match = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(body.slice(i));
      if (!match) { i++; continue; }
      key = match[0];
      i += key.length;
    }
    while (i < body.length && /\s/.test(body[i])) i++;
    if (body[i] !== ':') {
      let depth = 0, quote = '';
      for (; i < body.length; i++) {
        const ch = body[i];
        if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = ''; continue; }
        if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
        if ('{[('.includes(ch)) depth++;
        else if ('}])'.includes(ch)) depth--;
        else if (ch === ',' && depth === 0) break;
      }
      continue;
    }
    i++;
    while (i < body.length && /\s/.test(body[i])) i++;
    const start = i;
    let depth = 0, quote = '';
    for (; i < body.length; i++) {
      const ch = body[i];
      if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if ('{[('.includes(ch)) depth++;
      else if ('}])'.includes(ch)) depth--;
      else if (ch === ',' && depth === 0) break;
    }
    result[key] = parseLiteralValue(body.slice(start, i));
  }
  return result;
}

function extractNestedCalls(input: string): NestedCall[] {
  const nested: NestedCall[] = [];
  const pattern = /tools\.([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(input))) {
    let index = match.index + match[0].length;
    while (index < input.length && /\s/.test(input[index])) index++;
    let args: Record<string, unknown> = {};
    if (input[index] === '{') {
      const end = findMatching(input, index, '{', '}');
      if (end > index) {
        args = parseObjectLiteral(input.slice(index + 1, end));
        pattern.lastIndex = end + 1;
      }
    } else if (input[index] === '"' || input[index] === "'" || input[index] === '`') {
      const literal = readStringLiteral(input, index);
      if (literal) {
        args = { value: literal.value };
        pattern.lastIndex = literal.end;
      }
    }
    nested.push({ name: match[1], args });
  }
  return nested;
}

function nestedNames(call: RawCall): string[] {
  return call.nested.map(item => item.name);
}

function shellCommandsForCall(call: RawCall): ShellCommand[] {
  const result: ShellCommand[] = [];
  const collect = (name: string, args: Record<string, unknown>) => {
    if (!SHELL_TOOLS.has(name)) return;
    const cmd = text(args.cmd) || text(args.command);
    if (cmd.trim()) result.push(...extractShellCommands(cmd));
  };
  if (call.nested.length) {
    for (const nested of call.nested) collect(nested.name, nested.args);
  } else {
    collect(call.name, call.args);
  }
  return result;
}

function commandForCall(call: RawCall): string {
  if (SHELL_TOOLS.has(call.name)) return text(call.args.cmd) || text(call.args.command);
  for (const nested of call.nested) {
    if (!SHELL_TOOLS.has(nested.name)) continue;
    const cmd = text(nested.args.cmd) || text(nested.args.command);
    if (cmd) return cmd;
  }
  const literal = call.nested.find(item => typeof item.args.value === 'string');
  return literal ? text(literal.args.value) : call.inputText;
}

function workdirForCall(call: RawCall): string {
  if (typeof call.args.workdir === 'string' && call.args.workdir) return call.args.workdir;
  for (const nested of call.nested) {
    if (typeof nested.args.workdir === 'string' && nested.args.workdir) return nested.args.workdir;
  }
  return '';
}

function argumentSummary(call: RawCall, commands: ShellCommand[]): string {
  if (commands.length) return commands.map(item => item.signature).join(' ; ');
  if (call.nested.length) return nestedNames(call).join(', ');
  const args = call.args;
  const keys = Object.keys(args).filter(key => key !== '_raw' && key !== '_value').sort();
  if (!keys.length) return '(no args)';
  return keys.map(key => {
    const value = args[key];
    if (value === null || typeof value === 'boolean' || typeof value === 'number') return `${key}=${String(value)}`;
    if (typeof value === 'string' && value.length <= 40) return `${key}=${value}`;
    return `${key}=…`;
  }).join(', ');
}

async function peekSessionMeta(path: string, archived: boolean, mtimeMs: number, size: number): Promise<SessionMeta> {
  const fallbackId = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/.exec(basename(path))?.[1]
    ?? basename(path).replace(/\.jsonl$/, '');
  const fallbackDate = /rollout-(\d{4}-\d{2}-\d{2})/.exec(basename(path))?.[1] ?? '';
  const meta: SessionMeta = { id: fallbackId, timestamp: fallbackDate, cwd: '', path, archived, mtimeMs, size };
  try {
    const handle = await open(path, 'r');
    try {
      const buffer = Buffer.alloc(64 * 1024);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      const line = buffer.subarray(0, bytesRead).toString('utf8').split('\n', 1)[0];
      const obj: unknown = JSON.parse(line);
      if (isRecord(obj) && obj.type === 'session_meta' && isRecord(obj.payload)) {
        const payload = obj.payload;
        meta.id = text(payload.id) || text(payload.session_id) || meta.id;
        meta.timestamp = text(payload.timestamp) || text(obj.timestamp) || meta.timestamp;
        meta.cwd = text(payload.cwd);
      }
    } finally { await handle.close(); }
  } catch { /* keep filename fallback */ }
  return meta;
}

async function collectRollouts(root: string, out: string[]): Promise<void> {
  let entries;
  try { entries = await readdir(root, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const full = join(root, entry.name);
    if (entry.isDirectory()) await collectRollouts(full, out);
    else if (entry.isFile() && entry.name.startsWith('rollout-') && entry.name.endsWith('.jsonl')) out.push(full);
  }
}

async function mapLimit<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

function readScope(params: Record<string, unknown>): Scope {
  return {
    since: text(params.since).trim(),
    until: text(params.until).trim(),
    project: text(params.project).trim(),
    includeArchived: params.includeArchived === true,
    limit: Math.min(500, Math.max(1, intParam(params.limit, 200))),
    sessionId: text(params.sessionId).trim(),
  };
}

function sessionDate(meta: SessionMeta): string {
  return meta.timestamp.slice(0, 10);
}

export function createUsage(options: {
  codexHome: string;
  resolveTitle?: (sessionId: string) => string | undefined;
  resolveProjectLabel?: (cwd: string) => string | undefined;
}) {
  const metaCache = new Map<string, { mtimeMs: number; size: number; meta: SessionMeta }>();
  const sessionCache = new Map<string, { mtimeMs: number; size: number; parsed: ParsedSession }>();
  let sessionIndexCache: { mtimeMs: number; size: number; titles: Map<string, string> } | null = null;

  async function readSessionIndex(): Promise<Map<string, string>> {
    const indexPath = join(options.codexHome, 'session_index.jsonl');
    let info;
    try { info = await stat(indexPath); } catch { return new Map(); }
    if (sessionIndexCache && sessionIndexCache.mtimeMs === info.mtimeMs && sessionIndexCache.size === info.size) {
      return sessionIndexCache.titles;
    }
    const titles = new Map<string, string>();
    const reader = createInterface({
      input: createReadStream(indexPath, { encoding: 'utf8', highWaterMark: 1 << 18 }),
      crlfDelay: Infinity,
    });
    try {
      for await (const line of reader) {
        if (!line.trim()) continue;
        let obj: unknown;
        try { obj = JSON.parse(line); } catch { continue; }
        if (!isRecord(obj)) continue;
        const id = text(obj.id).trim();
        const title = text(obj.thread_name).trim();
        if (id && title) titles.set(id, title);
      }
    } finally {
      reader.close();
    }
    sessionIndexCache = { mtimeMs: info.mtimeMs, size: info.size, titles };
    return titles;
  }

  async function discover(scope: Scope): Promise<DiscoverResult> {
    const roots = [join(options.codexHome, 'sessions')];
    if (scope.includeArchived) roots.push(join(options.codexHome, 'archived_sessions'));
    const paths: string[] = [];
    for (const root of roots) await collectRollouts(root, paths);
    const archivedRoot = join(options.codexHome, 'archived_sessions');
    const stats = await Promise.all(paths.map(async path => {
      try {
        const info = await stat(path);
        return { path, mtimeMs: info.mtimeMs, size: info.size, archived: path.startsWith(archivedRoot) };
      } catch { return null; }
    }));
    const files = stats.filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    const selected: SessionMeta[] = [];
    let matchedSessions = 0;
    for (const file of files) {
      const filenameDate = /rollout-(\d{4}-\d{2}-\d{2})/.exec(basename(file.path))?.[1] ?? '';
      if (filenameDate && scope.since && filenameDate < scope.since) continue;
      if (filenameDate && scope.until && filenameDate > scope.until) continue;
      if (scope.sessionId && !basename(file.path).includes(scope.sessionId)) continue;
      const cached = metaCache.get(file.path);
      const meta = cached && cached.mtimeMs === file.mtimeMs && cached.size === file.size
        ? cached.meta
        : await peekSessionMeta(file.path, file.archived, file.mtimeMs, file.size);
      metaCache.set(file.path, { mtimeMs: file.mtimeMs, size: file.size, meta });
      const date = sessionDate(meta);
      if (date && scope.since && date < scope.since) continue;
      if (date && scope.until && date > scope.until) continue;
      if (scope.sessionId && !meta.id.startsWith(scope.sessionId)) continue;
      if (scope.project && !meta.cwd.toLowerCase().includes(scope.project.toLowerCase())) continue;
      matchedSessions++;
      if (selected.length < scope.limit) selected.push(meta);
    }
    return { metas: selected, matchedSessions };
  }

  async function parseSession(meta: SessionMeta): Promise<ParsedSession> {
    const rawCalls: RawCall[] = [];
    const outputs = new Map<string, ParsedOutput>();
    const timeline: TimelineEvent[] = [];
    const windows: { timestamp: string; window: number }[] = [];
    const seenResponses = new Set<string>();
    const modelUsages: ParsedSession['modelUsages'] = [];
    let fallbackTitle = '';
    let compactions = 0;
    let sessionId = meta.id, cwd = meta.cwd, sessionTimestamp = meta.timestamp;

    const reader = createInterface({
      input: createReadStream(meta.path, { encoding: 'utf8', highWaterMark: 1 << 20 }),
      crlfDelay: Infinity,
    });
    try {
      for await (const line of reader) {
        if (!line.trim()) continue;
        let object: unknown;
        try { object = JSON.parse(line); } catch { continue; }
        if (!isRecord(object)) continue;
        const payload = isRecord(object.payload) ? object.payload : {};
        const type = text(object.type);
        const ptype = text(payload.type);
        const timestamp = text(object.timestamp);

        if (!fallbackTitle) {
          fallbackTitle = userMessageText(type, payload);
        }

        if (type === 'session_meta') {
          sessionId = text(payload.id) || text(payload.session_id) || sessionId;
          sessionTimestamp = text(payload.timestamp) || timestamp || sessionTimestamp;
          cwd = text(payload.cwd) || cwd;
          continue;
        }
        if (type === 'compacted') {
          compactions++;
          timeline.push({ kind: 'compaction', timestamp });
          continue;
        }
        if (type === 'event_msg' && ptype === 'token_count') {
          const window = isRecord(payload.info) ? integer(payload.info.model_context_window) : null;
          if (window !== null) windows.push({ timestamp, window });
          continue;
        }
        if (type === 'event_msg' && ptype === 'task_started') {
          const window = integer(payload.model_context_window);
          if (window !== null) windows.push({ timestamp, window });
          continue;
        }
        if (type === 'token_usage_record') {
          const responseId = text(payload.response_id);
          if (responseId && seenResponses.has(responseId)) continue;
          if (responseId) seenResponses.add(responseId);
          const usage = isRecord(payload.usage) ? payload.usage : {};
          timeline.push({
            kind: 'token',
            timestamp,
            ordinal: integer(object.ordinal),
            inputTokens: integer(usage.input_tokens) ?? 0,
            cachedInputTokens: integer(usage.cached_input_tokens) ?? 0,
            outputTokens: integer(usage.output_tokens) ?? 0,
            reasoningOutputTokens: integer(usage.reasoning_output_tokens) ?? 0,
            model: modelName(payload) || 'unknown',
          });
          const token = timeline[timeline.length - 1];
          if (token.kind === 'token') {
            modelUsages.push({
              model: token.model,
              timestamp,
              inputTokens: token.inputTokens,
              cachedInputTokens: token.cachedInputTokens,
              outputTokens: token.outputTokens,
              reasoningTokens: token.reasoningOutputTokens,
            });
          }
          continue;
        }
        if (type !== 'response_item') continue;

        if (ptype === 'function_call' || ptype === 'custom_tool_call') {
          const callId = text(payload.call_id) || text(payload.id);
          if (!callId) continue;
          const name = text(payload.name) || (ptype === 'custom_tool_call' ? 'exec' : 'unknown');
          let args: Record<string, unknown> = {};
          let nested: NestedCall[] = [];
          const rawArgs = payload.arguments;
          if (ptype === 'custom_tool_call') {
            const input = text(payload.input);
            nested = extractNestedCalls(input);
            rawCalls.push({ callId, name, args, timestamp, nested, inputText: input });
          } else {
            if (typeof rawArgs === 'string') {
              try {
                const parsed: unknown = JSON.parse(rawArgs);
                args = isRecord(parsed) ? parsed : { _value: parsed };
              } catch { args = { _raw: rawArgs }; }
            } else if (isRecord(rawArgs)) {
              args = rawArgs;
            }
            rawCalls.push({ callId, name, args, timestamp, nested, inputText: '' });
          }
          continue;
        }
        if (ptype === 'function_call_output' || ptype === 'custom_tool_call_output') {
          const callId = text(payload.call_id);
          if (!callId) continue;
          outputs.set(callId, parseOutput(payload.output));
          timeline.push({ kind: 'output', callId, timestamp });
        }
      }
    } finally {
      reader.close();
    }

    windows.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const windowAt = (timestamp: string): number | null => {
      if (!windows.length) return null;
      let chosen = windows[0].window;
      for (const item of windows) {
        if (item.timestamp <= timestamp) chosen = item.window;
        else break;
      }
      return chosen;
    };

    const context: UsageContextPoint[] = [];
    let pendingCompaction = false;
    let previousToken: Extract<TimelineEvent, { kind: 'token' }> | null = null;
    for (const event of timeline) {
      if (event.kind === 'compaction') { pendingCompaction = true; continue; }
      if (event.kind !== 'token') continue;
      context.push({
        timestamp: event.timestamp,
        ordinal: event.ordinal,
        inputTokens: event.inputTokens,
        cachedInputTokens: event.cachedInputTokens,
        outputTokens: event.outputTokens,
        reasoningOutputTokens: event.reasoningOutputTokens,
        contextWindow: windowAt(event.timestamp),
        cachedRatio: event.inputTokens > 0 ? event.cachedInputTokens / event.inputTokens : null,
        inputDeltaTokens: previousToken ? event.inputTokens - previousToken.inputTokens - previousToken.outputTokens : null,
        compaction: pendingCompaction,
      });
      pendingCompaction = false;
      previousToken = event;
    }

    const deltaByCall = new Map<string, number>();
    let lastToken: Extract<TimelineEvent, { kind: 'token' }> | null = null;
    const outputsSinceToken: string[] = [];
    let compactedSinceToken = false;
    for (const event of timeline) {
      if (event.kind === 'compaction') { compactedSinceToken = true; continue; }
      if (event.kind === 'output') { outputsSinceToken.push(event.callId); continue; }
      if (lastToken && !compactedSinceToken && outputsSinceToken.length === 1) {
        const delta = event.inputTokens - lastToken.inputTokens - lastToken.outputTokens;
        if (delta > 0) deltaByCall.set(outputsSinceToken[0], delta);
      }
      outputsSinceToken.length = 0;
      compactedSinceToken = false;
      lastToken = event;
    }

    const calls: UsageCallRow[] = [];
    const commands: UsageCommandRow[] = [];
    const flags: UsageFlagRow[] = [];

    for (const call of rawCalls) {
      const stats = outputs.get(call.callId) ?? emptyOutput();
      const shellCommands = shellCommandsForCall(call);
      const primary = primaryShell(shellCommands);
      const contextDelta = deltaByCall.get(call.callId) ?? null;
      let actual = 0, orig = 0;
      let source: UsageTokenSource;
      if (stats.images > 0) {
        actual = stats.imageTokens; orig = stats.imageTokens; source = 'image';
      } else if (stats.origTokens !== null && !stats.truncated) {
        actual = stats.origTokens; orig = stats.origTokens; source = 'logged';
      } else if (stats.origTokens !== null) {
        orig = stats.origTokens;
        if (contextDelta !== null) { actual = contextDelta; source = 'context_delta'; }
        else { actual = stats.estimatedTokens; source = 'estimated'; }
      } else if (contextDelta !== null) {
        actual = contextDelta; orig = contextDelta; source = 'context_delta';
      } else {
        actual = stats.estimatedTokens; orig = actual; source = 'estimated';
      }
      const timestamp = call.timestamp || sessionTimestamp;
      const date = timestamp.slice(0, 10);
      const hour = timestamp.length >= 13 ? timestamp.slice(11, 13) : '';
      const workdir = workdirForCall(call);
      const rawCmd = commandForCall(call);
      const row: UsageCallRow = {
        sessionId,
        date,
        hour,
        timestamp,
        callId: call.callId,
        tool: call.name,
        nestedTools: nestedNames(call).join(', '),
        workdir,
        cmd: shorten(rawCmd, 400),
        argsSummary: shorten(argumentSummary(call, shellCommands), 240),
        primaryCommand: primary?.command ?? '',
        primarySignature: primary?.signature ?? '',
        nCommands: shellCommands.length,
        origTokens: orig,
        actualTokens: actual,
        savedTokens: Math.max(0, orig - actual),
        contextDeltaTokens: contextDelta,
        truncated: stats.truncated,
        tokenSource: source,
        outputChars: stats.chars,
        outputLines: stats.lines,
        images: stats.images,
        imageTokens: stats.imageTokens,
      };
      calls.push(row);

      for (const item of shellCommands) {
        const isPrimary = item === primary;
        const commandActual = isPrimary ? actual : 0;
        const commandOrig = isPrimary ? orig : 0;
        commands.push({
          sessionId, date, hour, timestamp, callId: call.callId, tool: call.name, workdir,
          command: item.command, subcommand: item.subcommand, signature: item.signature,
          flags: item.flags.join(' '), isPrimary,
          origTokens: commandOrig, actualTokens: commandActual, savedTokens: Math.max(0, commandOrig - commandActual),
          truncated: isPrimary && stats.truncated,
        });
        const prefix = item.command === 'git' && item.subcommand ? `git ${item.subcommand}` : item.command;
        for (const flag of item.flags) {
          flags.push({
            sessionId, date, hour, timestamp, callId: call.callId, tool: call.name, workdir,
            command: item.command, subcommand: item.subcommand, flag, commandFlag: `${prefix} ${flag}`,
            isPrimary,
            origTokens: commandOrig, actualTokens: commandActual, savedTokens: Math.max(0, commandOrig - commandActual),
            truncated: isPrimary && stats.truncated,
          });
        }
      }
    }

    const tokenSources: Partial<Record<UsageTokenSource, number>> = {};
    for (const row of calls) tokenSources[row.tokenSource] = (tokenSources[row.tokenSource] ?? 0) + 1;
    const actualTokens = calls.reduce((sum, row) => sum + row.actualTokens, 0);
    const origTokens = calls.reduce((sum, row) => sum + row.origTokens, 0);
    const savedTokens = calls.reduce((sum, row) => sum + row.savedTokens, 0);
    const lastWindow = [...context].reverse().find(point => point.contextWindow !== null)?.contextWindow ?? null;
    const inputTokens = modelUsages.reduce((sum, item) => sum + item.inputTokens, 0);
    const cachedInputTokens = modelUsages.reduce((sum, item) => sum + item.cachedInputTokens, 0);
    const outputTokens = modelUsages.reduce((sum, item) => sum + item.outputTokens, 0);
    const reasoningTokens = modelUsages.reduce((sum, item) => sum + item.reasoningTokens, 0);
    const resolvedTitle = options.resolveTitle?.(sessionId)?.trim() || fallbackTitle || basename(cwd) || sessionId.slice(0, 12);
    const projectLabel = options.resolveProjectLabel?.(cwd)?.trim() || basename(cwd) || '(unknown)';
    const session: UsageSessionSummary = {
      id: sessionId,
      title: shorten(resolvedTitle, 80),
      projectLabel,
      path: meta.path,
      archived: meta.archived,
      timestamp: sessionTimestamp,
      cwd,
      calls: calls.length,
      origTokens,
      actualTokens,
      savedTokens,
      truncated: calls.filter(row => row.truncated).length,
      compactions,
      contextWindow: lastWindow,
      peakInputTokens: context.reduce((max, point) => Math.max(max, point.inputTokens), 0),
      tokenSources,
      models: [...new Set(modelUsages.map(item => item.model))],
      inputTokens,
      cachedInputTokens,
      outputTokens,
      reasoningTokens,
      cacheHitRatio: inputTokens > 0 ? cachedInputTokens / inputTokens : 0,
    };
    return { session, calls, commands, flags, context, modelUsages };
  }

  async function loadParsed(scope: Scope): Promise<{ sessions: ParsedSession[]; matchedSessions: number }> {
    const [discovered, indexTitles] = await Promise.all([discover(scope), readSessionIndex()]);
    const sessions = await mapLimit(discovered.metas, 4, async meta => {
      const cached = sessionCache.get(meta.path);
      let parsed: ParsedSession;
      if (cached && cached.mtimeMs === meta.mtimeMs && cached.size === meta.size) {
        parsed = cached.parsed;
      } else {
        parsed = await parseSession(meta);
        sessionCache.set(meta.path, { mtimeMs: meta.mtimeMs, size: meta.size, parsed });
        while (sessionCache.size > 80) {
          const oldest = sessionCache.keys().next().value;
          if (oldest === undefined) break;
          sessionCache.delete(oldest);
        }
      }
      const liveTitle = options.resolveTitle?.(parsed.session.id)?.trim() || indexTitles.get(parsed.session.id)?.trim();
      const liveProject = options.resolveProjectLabel?.(parsed.session.cwd)?.trim();
      if ((liveTitle && shorten(liveTitle, 80) !== parsed.session.title) || (liveProject && liveProject !== parsed.session.projectLabel)) {
        return {
          ...parsed,
          session: {
            ...parsed.session,
            title: liveTitle ? shorten(liveTitle, 80) : parsed.session.title,
            projectLabel: liveProject || parsed.session.projectLabel,
          },
        };
      }
      return parsed;
    });
    return { sessions, matchedSessions: discovered.matchedSessions };
  }

  function summaryFor(sessions: ParsedSession[], matchedSessions: number): UsageSummary {
    const calls = sessions.flatMap(session => session.calls);
    const tokenSources: Record<string, number> = { logged: 0, context_delta: 0, estimated: 0, image: 0 };
    const tokenSourceTokens: Record<string, number> = { logged: 0, context_delta: 0, estimated: 0, image: 0 };
    for (const row of calls) {
      tokenSources[row.tokenSource] = (tokenSources[row.tokenSource] ?? 0) + 1;
      tokenSourceTokens[row.tokenSource] = (tokenSourceTokens[row.tokenSource] ?? 0) + row.actualTokens;
    }
    const origTokens = calls.reduce((sum, row) => sum + row.origTokens, 0);
    const actualTokens = calls.reduce((sum, row) => sum + row.actualTokens, 0);
    const savedTokens = calls.reduce((sum, row) => sum + row.savedTokens, 0);
    const totalInputTokens = sessions.reduce((sum, session) => sum + session.session.inputTokens, 0);
    const totalCachedInputTokens = sessions.reduce((sum, session) => sum + session.session.cachedInputTokens, 0);
    const totalOutputTokens = sessions.reduce((sum, session) => sum + session.session.outputTokens, 0);
    const totalReasoningTokens = sessions.reduce((sum, session) => sum + session.session.reasoningTokens, 0);
    return {
      sessions: sessions.length,
      matchedSessions,
      calls: calls.length,
      origTokens,
      actualTokens,
      savedTokens,
      savedRatio: origTokens > 0 ? savedTokens / origTokens : 0,
      truncated: calls.filter(row => row.truncated).length,
      compactions: sessions.reduce((sum, session) => sum + session.session.compactions, 0),
      tokenSources,
      tokenSourceTokens,
      totalInputTokens,
      totalCachedInputTokens,
      totalOutputTokens,
      totalReasoningTokens,
      cacheHitRatio: totalInputTokens > 0 ? totalCachedInputTokens / totalInputTokens : 0,
    };
  }

  async function report(params: Record<string, unknown>): Promise<UsageReport> {
    const scope = readScope(params);
    const top = Math.max(1, Math.min(100, intParam(params.top, 15)));
    const loaded = await loadParsed(scope);
    const sessions = loaded.sessions;
    const calls = sessions.flatMap(session => session.calls);
    const commands = sessions.flatMap(session => session.commands);
    const flags = sessions.flatMap(session => session.flags);
    const totalActual = calls.reduce((sum, row) => sum + row.actualTokens, 0);

    const tools = sortGroups(summarizeGroups(calls as unknown as Record<string, unknown>[], ['tool']), 'actualTokens');
    const shellCommands = sortGroups(summarizeGroups(commands as unknown as Record<string, unknown>[], ['command'],
      totalActual, commands.length), 'actualTokens');
    const primaryCommands = commands.filter(row => row.isPrimary);
    const parameterGroups = sortGroups(summarizeGroups(primaryCommands as unknown as Record<string, unknown>[], ['signature'],
      totalActual, primaryCommands.length), 'actualTokens');
    const primaryFlags = flags.filter(row => row.isPrimary);
    const flagGroups = sortGroups(summarizeGroups(primaryFlags as unknown as Record<string, unknown>[], ['commandFlag'],
      totalActual, primaryFlags.length), 'actualTokens');
    const workdirCalls = calls.filter(row => row.workdir);
    const workdirs = sortGroups(summarizeGroups(workdirCalls as unknown as Record<string, unknown>[], ['workdir'],
      totalActual, workdirCalls.length), 'actualTokens');
    const nonShellCalls = calls.filter(row => !SHELL_TOOLS.has(row.tool));
    const nonShellGroups = sortGroups(summarizeGroups(nonShellCalls as unknown as Record<string, unknown>[],
      ['tool', 'argsSummary'], totalActual, nonShellCalls.length), 'actualTokens');
    const topCalls = [...calls].sort((a, b) => b.actualTokens - a.actualTokens).slice(0, top);

    const projectMap = new Map<string, UsageProjectRow>();
    for (const session of sessions) {
      const path = session.session.cwd || '(unknown)';
      const current = projectMap.get(path) ?? {
        path,
        label: session.session.projectLabel,
        sessions: 0,
        calls: 0,
        actualTokens: 0,
        inputTokens: 0,
        cachedInputTokens: 0,
        outputTokens: 0,
        reasoningTokens: 0,
        cacheHitRatio: 0,
        compactions: 0,
      };
      current.sessions++;
      current.calls += session.session.calls;
      current.actualTokens += session.session.actualTokens;
      current.inputTokens += session.session.inputTokens;
      current.cachedInputTokens += session.session.cachedInputTokens;
      current.outputTokens += session.session.outputTokens;
      current.reasoningTokens += session.session.reasoningTokens;
      current.compactions += session.session.compactions;
      current.cacheHitRatio = current.inputTokens > 0 ? current.cachedInputTokens / current.inputTokens : 0;
      projectMap.set(path, current);
    }
    const projects = [...projectMap.values()].sort((a, b) =>
      (b.inputTokens + b.outputTokens) - (a.inputTokens + a.outputTokens) || b.actualTokens - a.actualTokens);

    const dailyMap = new Map<string, UsageDailyRow>();
    const dailySessions = new Map<string, Set<string>>();
    const ensureDaily = (date: string) => {
      let current = dailyMap.get(date);
      if (!current) {
        current = {
          date, sessions: 0, calls: 0, actualTokens: 0, origTokens: 0, savedTokens: 0, truncated: 0,
          inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, reasoningTokens: 0,
        };
        dailyMap.set(date, current);
      }
      return current;
    };
    const trackDailySession = (date: string, id: string) => {
      const ids = dailySessions.get(date) ?? new Set<string>();
      ids.add(id);
      dailySessions.set(date, ids);
    };
    for (const parsed of sessions) {
      const fallbackDate = parsed.session.timestamp.slice(0, 10) || '(unknown)';
      if (parsed.modelUsages.length) {
        for (const usage of parsed.modelUsages) {
          const date = usage.timestamp.slice(0, 10) || fallbackDate;
          const current = ensureDaily(date);
          current.inputTokens += usage.inputTokens;
          current.cachedInputTokens += usage.cachedInputTokens;
          current.outputTokens += usage.outputTokens;
          current.reasoningTokens += usage.reasoningTokens;
          trackDailySession(date, parsed.session.id);
        }
      } else {
        ensureDaily(fallbackDate);
        trackDailySession(fallbackDate, parsed.session.id);
      }
    }
    for (const row of calls) {
      const date = row.date || '(unknown)';
      const current = ensureDaily(date);
      current.calls++;
      current.actualTokens += row.actualTokens;
      current.origTokens += row.origTokens;
      current.savedTokens += row.savedTokens;
      if (row.truncated) current.truncated++;
      trackDailySession(date, row.sessionId);
    }
    for (const [date, ids] of dailySessions) {
      const row = dailyMap.get(date);
      if (row) row.sessions = ids.size;
    }
    const daily = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

    const modelMap = new Map<string, {
      requests: number;
      sessions: Set<string>;
      inputTokens: number;
      cachedInputTokens: number;
      outputTokens: number;
      reasoningTokens: number;
    }>();
    for (const parsed of sessions) {
      for (const usage of parsed.modelUsages) {
        const current = modelMap.get(usage.model) ?? {
          requests: 0,
          sessions: new Set<string>(),
          inputTokens: 0,
          cachedInputTokens: 0,
          outputTokens: 0,
          reasoningTokens: 0,
        };
        current.requests++;
        current.sessions.add(parsed.session.id);
        current.inputTokens += usage.inputTokens;
        current.cachedInputTokens += usage.cachedInputTokens;
        current.outputTokens += usage.outputTokens;
        current.reasoningTokens += usage.reasoningTokens;
        modelMap.set(usage.model, current);
      }
    }
    const totalModelTokens = [...modelMap.values()].reduce((sum, row) =>
      sum + row.inputTokens + row.outputTokens, 0);
    const models: UsageModelRow[] = [...modelMap.entries()].map(([model, row]) => ({
      model,
      requests: row.requests,
      sessions: row.sessions.size,
      inputTokens: row.inputTokens,
      cachedInputTokens: row.cachedInputTokens,
      outputTokens: row.outputTokens,
      reasoningTokens: row.reasoningTokens,
      cacheHitRatio: row.inputTokens > 0 ? row.cachedInputTokens / row.inputTokens : 0,
      tokenShare: totalModelTokens > 0 ? (row.inputTokens + row.outputTokens) / totalModelTokens : 0,
    })).sort((a, b) => b.tokenShare - a.tokenShare);

    const contextSession = sessions.find(session => session.session.id === text(params.sessionId)) ?? sessions[0];
    const slice = (rows: UsageGroupRow[]) => rows.slice(0, top);

    return {
      summary: summaryFor(sessions, loaded.matchedSessions),
      tools: slice(tools),
      shellCommands: slice(shellCommands),
      parameterGroups: slice(parameterGroups),
      flags: slice(flagGroups),
      workdirs: slice(workdirs),
      nonShellGroups: slice(nonShellGroups),
      sessions: sessions.map(session => session.session).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
      topCalls,
      context: contextSession?.context ?? [],
      contextSessionId: contextSession?.session.id ?? null,
      projects,
      daily,
      models,
    };
  }

  async function query(params: Record<string, unknown>): Promise<UsageQueryResult> {
    const rawTable = text(params.table);
    if (!['calls', 'commands', 'flags'].includes(rawTable)) throw new Error('未知的 usage 表：' + rawTable);
    const table = rawTable as UsageTable;
    const groupBy = stringList(params.groupBy);
    if (!groupBy.length) throw new Error('请指定至少一个分组字段。');
    const filters = stringList(params.filter ?? params.filters);
    const sort = text(params.sort) || 'actualTokens';
    const top = Math.max(0, Math.min(1000, intParam(params.top, 25)));
    const scope = readScope(params);
    const sessions = (await loadParsed(scope)).sessions;
    const rows = (table === 'calls' ? sessions.flatMap(s => s.calls)
      : table === 'commands' ? sessions.flatMap(s => s.commands)
      : sessions.flatMap(s => s.flags)) as unknown as Record<string, unknown>[];
    const available = new Set(rows.length ? Object.keys(rows[0]) : TABLE_FIELDS[table]);
    const missing = groupBy.filter(field => !available.has(field));
    if (missing.length) throw new Error(`表 ${table} 没有字段：${missing.join(', ')}`);
    const filtered = filterRows(rows, filters);
    const groups = sortGroups(summarizeGroups(filtered, groupBy, undefined, filtered.length), sort);
    return { table, groupBy, rows: top > 0 ? groups.slice(0, top) : groups, totalRows: filtered.length };
  }

  async function session(params: Record<string, unknown>): Promise<UsageSessionDetail> {
    const sessionId = text(params.sessionId).trim();
    if (!sessionId) throw new Error('需要会话 ID。');
    const scope = readScope({ ...params, sessionId, limit: 20 });
    const sessions = (await loadParsed(scope)).sessions;
    const found = sessions.find(item => item.session.id === sessionId)
      ?? sessions.find(item => item.session.id.startsWith(sessionId));
    if (!found) throw new Error('找不到本机会话：' + sessionId);
    return {
      session: found.session,
      calls: found.calls,
      commands: found.commands,
      context: found.context,
    };
  }

  return {
    fetch(endpoint: string, params: Record<string, unknown>): Promise<unknown> {
      if (endpoint === 'usage-report') return report(params);
      if (endpoint === 'usage-query') return query(params);
      if (endpoint === 'usage-session') return session(params);
      throw new Error('未知的 usage 端点：' + endpoint);
    },
  };
}

function percentile(values: number[], ratio: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * ratio)));
  return sorted[index];
}

const ALIASES: Record<string, string> = {
  actual_tokens: 'actualTokens', orig_tokens: 'origTokens', saved_tokens: 'savedTokens',
  context_delta_tokens: 'contextDeltaTokens', token_source: 'tokenSource', output_chars: 'outputChars',
  output_lines: 'outputLines', image_tokens: 'imageTokens', session_id: 'sessionId', call_id: 'callId',
  args_summary: 'argsSummary', primary_command: 'primaryCommand', primary_signature: 'primarySignature',
  n_commands: 'nCommands', command_flag: 'commandFlag', is_primary: 'isPrimary', nested_tools: 'nestedTools',
  token_share: 'tokenShare', call_share: 'callShare', avg_tokens: 'avgTokens', p50_tokens: 'p50Tokens',
  p90_tokens: 'p90Tokens', max_tokens: 'maxTokens',
};

const canonicalField = (field: string) => ALIASES[field] ?? field;

function summarizeGroups(
  rows: Record<string, unknown>[],
  groupBy: string[],
  tokenDenominator?: number,
  callDenominator?: number,
): UsageGroupRow[] {
  const groups = new Map<string, { keys: string[]; items: Record<string, unknown>[] }>();
  for (const row of rows) {
    const keys = groupBy.map(field => String(row[field] ?? ''));
    const composite = JSON.stringify(keys);
    const bucket = groups.get(composite);
    if (bucket) bucket.items.push(row);
    else groups.set(composite, { keys, items: [row] });
  }
  const totalTokens = tokenDenominator ?? rows.reduce((sum, row) => sum + Number(row.actualTokens ?? 0), 0);
  const totalCalls = callDenominator ?? rows.length;
  const result: UsageGroupRow[] = [];
  for (const { keys, items } of groups.values()) {
    const tokens = items.map(row => Number(row.actualTokens ?? 0));
    const actual = tokens.reduce((sum, value) => sum + value, 0);
    const orig = items.reduce((sum, row) => sum + Number(row.origTokens ?? 0), 0);
    const saved = items.reduce((sum, row) => sum + Number(row.savedTokens ?? 0), 0);
    const record: UsageGroupRow = {
      calls: items.length,
      callShare: totalCalls ? items.length / totalCalls : 0,
      actualTokens: actual,
      tokenShare: totalTokens ? actual / totalTokens : 0,
      origTokens: orig,
      savedTokens: saved,
      avgTokens: items.length ? actual / items.length : 0,
      p50Tokens: percentile(tokens, 0.5),
      p90Tokens: percentile(tokens, 0.9),
      maxTokens: tokens.length ? Math.max(...tokens) : 0,
      truncated: items.filter(row => row.truncated === true).length,
    };
    groupBy.forEach((field, index) => { record[field] = keys[index]; });
    result.push(record);
  }
  return result;
}

function sortGroups(rows: UsageGroupRow[], sortBy: string): UsageGroupRow[] {
  const descendingByDefault = new Set(['calls', 'callShare', 'actualTokens', 'tokenShare', 'origTokens', 'savedTokens',
    'avgTokens', 'p50Tokens', 'p90Tokens', 'maxTokens', 'truncated']);
  let field = canonicalField(sortBy.replace(/^-/, ''));
  let reverse = descendingByDefault.has(field);
  if (sortBy.startsWith('-')) reverse = !reverse;
  return [...rows].sort((a, b) => {
    const left = a[field] ?? 0, right = b[field] ?? 0;
    if (typeof left === 'number' && typeof right === 'number') return reverse ? right - left : left - right;
    return reverse ? String(right).localeCompare(String(left)) : String(left).localeCompare(String(right));
  });
}

function parseFilter(expr: string): { field: string; op: string; raw: string } {
  const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*(>=|<=|!=|=|>|<|\sin\s|\scontains\s)\s*(.*?)\s*$/i.exec(expr);
  if (!match) throw new Error('无法解析过滤表达式：' + expr);
  return { field: canonicalField(match[1]), op: match[2].trim().toLowerCase(), raw: match[3].trim().replace(/^['"]|['"]$/g, '') };
}

function applyFilter(row: Record<string, unknown>, expr: string): boolean {
  const { field, op, raw } = parseFilter(expr);
  const value = row[field];
  const asBool = (input: string): boolean | null => {
    const low = input.toLowerCase();
    if (['true', '1', 'yes'].includes(low)) return true;
    if (['false', '0', 'no'].includes(low)) return false;
    return null;
  };
  if (op === 'in') {
    const options = new Set(raw.split(',').map(part => part.trim().replace(/^['"]|['"]$/g, '')));
    return options.has(String(value ?? ''));
  }
  if (op === 'contains') return String(value ?? '').toLowerCase().includes(raw.toLowerCase());
  if (typeof value === 'boolean') {
    const target = asBool(raw) ?? raw;
    return op === '=' ? value === target : value !== target;
  }
  const leftNumber = Number(value), rightNumber = Number(raw);
  const numeric = value !== null && value !== undefined && value !== '' && Number.isFinite(leftNumber) && Number.isFinite(rightNumber);
  if (op === '=') return numeric ? leftNumber === rightNumber : String(value ?? '') === raw;
  if (op === '!=') return numeric ? leftNumber !== rightNumber : String(value ?? '') !== raw;
  if (!numeric) throw new Error(`字段 ${field} 不是数值，无法使用 ${op}`);
  if (op === '>') return leftNumber > rightNumber;
  if (op === '>=') return leftNumber >= rightNumber;
  if (op === '<') return leftNumber < rightNumber;
  if (op === '<=') return leftNumber <= rightNumber;
  return false;
}

function filterRows(rows: Record<string, unknown>[], filters: string[]): Record<string, unknown>[] {
  let current = rows;
  for (const expr of filters) current = current.filter(row => applyFilter(row, expr));
  return current;
}
