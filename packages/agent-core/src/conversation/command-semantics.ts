import { parse, type ParseEntry } from 'shell-quote';

export type PythonCommandMode = 'script' | 'module' | 'inline' | 'repl';

export interface PythonCommandSemantics {
  kind: 'python';
  mode: PythonCommandMode;
  script?: string;
  module?: string;
  code?: string;
  environment?: string;
}

export interface ReadCommandSemantics {
  kind: 'read';
  name: string;
  path: string;
}

export interface SearchCommandSemantics {
  kind: 'search';
  query?: string;
  path?: string;
}

export interface ListFilesCommandSemantics {
  kind: 'listFiles';
  path?: string;
}

export interface ExploreCommandSemantics {
  kind: 'explore';
  /** 去重并按出现顺序排列的只读探索动作集合，长度 >= 1。 */
  actions: Array<'read' | 'search' | 'listFiles'>;
}

export interface TestCommandSemantics {
  kind: 'test';
  runner: 'pytest' | 'unittest' | 'node' | 'npm' | 'pnpm' | 'vitest' | 'jest' | 'cargo' | 'go' | 'tsc' | 'ruff' | 'mypy' | 'eslint';
  mode: 'test' | 'typecheck' | 'lint';
  target?: string;
}

export interface GitCommandSemantics {
  kind: 'git';
  operation: string;
  readOnly: boolean;
  target?: string;
}

export interface BuildCommandSemantics {
  kind: 'build';
  tool: string;
  action: 'build' | 'install' | 'sync';
}

export interface OpsCommandSemantics {
  kind: 'ops';
  tool: 'systemctl' | 'docker' | 'nvidia-smi' | 'journalctl' | 'ps' | 'ss';
  action?: string;
  target?: string;
}

export type ParsedCommandAction =
  | PythonCommandSemantics
  | ReadCommandSemantics
  | SearchCommandSemantics
  | ListFilesCommandSemantics
  | ExploreCommandSemantics
  | TestCommandSemantics
  | GitCommandSemantics
  | BuildCommandSemantics
  | OpsCommandSemantics;

export interface SshCommandSemantics {
  kind: 'ssh';
  user?: string;
  host: string;
  cwd?: string;
  inner?: ParsedCommandAction;
  /** 剥壳（去掉 ssh 与前导 cd）后的远端命令体，仅供展开详情使用，绝不用于标题。 */
  innerCommand?: string;
}

export type ParsedCommand = ParsedCommandAction | SshCommandSemantics;

export interface SshCommandDetails {
  host: string;
  user?: string;
  cwd?: string;
  innerCommand?: string;
}

export type SemanticActionCategory = 'read' | 'search' | 'listFiles' | 'explore' | 'command';

export interface CommandSemanticsOptions {
  status?: string;
  locale?: string;
}

const sshNoArgumentOptions = new Set([
  '-4', '-6', '-A', '-a', '-C', '-f', '-G', '-g', '-K', '-k', '-M', '-N', '-n', '-q', '-s', '-T', '-t', '-V', '-v', '-X', '-x', '-Y', '-y',
]);
const sshArgumentOptions = new Set([
  '-B', '-b', '-c', '-D', '-E', '-e', '-F', '-I', '-i', '-J', '-L', '-m', '-O', '-o', '-p', '-Q', '-R', '-S', '-W', '-w',
]);
const pythonNoArgumentOptions = new Set(['-u', '-B', '-E', '-O', '-s', '-S', '-v']);
const pythonArgumentOptions = new Set(['-W', '-X']);
const shellNames = new Set(['sh', 'bash', 'zsh', 'dash', 'ash']);
const envAssignment = /^[A-Za-z_][A-Za-z0-9_]*=/;
const ignoredCommands = new Set(['cd', 'export', 'unset', 'source', '.', 'echo', 'printf', 'true', 'test', '[']);
const safePipelineFilters = new Set(['head', 'tail', 'grep', 'rg', 'sort', 'uniq', 'wc', 'cut', 'tr', 'tee']);
const redirectionOperators = new Set(['>', '>>', '>|', '&>', '&>>', '>&']);
const sequenceOperators = new Set(['&&', '||', ';']);

function operator(entry: ParseEntry): string | undefined {
  if (typeof entry !== 'object' || entry === null || !('op' in entry) || entry.op === 'glob') return undefined;
  return entry.op;
}

function hasOperator(entries: ParseEntry[]) {
  return entries.some(entry => operator(entry) !== undefined);
}

function entryWord(entry: ParseEntry): string | undefined {
  if (typeof entry === 'string') return entry;
  if (typeof entry === 'object' && entry !== null && 'op' in entry && entry.op === 'glob') return entry.pattern;
  return undefined;
}

function shellText(entries: ParseEntry[]) {
  return entries.map(entry => operator(entry) ?? entryWord(entry) ?? '').filter(Boolean).join(' ');
}

function hasBalancedQuotes(command: string) {
  let quote: 'single' | 'double' | undefined;
  let escaped = false;
  for (const character of command) {
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quote === 'single') {
      if (character === "'") quote = undefined;
      continue;
    }
    if (character === '\\') {
      escaped = true;
      continue;
    }
    if (character === '"') {
      quote = quote === 'double' ? undefined : quote ?? 'double';
    } else if (character === "'") {
      quote = quote === 'double' ? quote : 'single';
    }
  }
  return quote === undefined && !escaped;
}

function parseShell(command: string): ParseEntry[] | null {
  if (!hasBalancedQuotes(command)) return null;
  try {
    return parse(command, key => '$' + key);
  } catch {
    return null;
  }
}

function commandName(value: string) {
  return value.split(/[\\/]/).at(-1) ?? value;
}

function basename(value: string) {
  const normalized = value.replace(/[\\/]$/, '');
  return normalized.split(/[\\/]/).at(-1) ?? normalized;
}

function commandWords(entries: ParseEntry[]) {
  const words: string[] = [];
  for (const entry of entries) {
    if (operator(entry) !== undefined) return null;
    const word = entryWord(entry);
    if (word !== undefined) words.push(word);
  }
  return words;
}

function isPythonExecutable(value: string) {
  return /^python(?:3(?:\.[A-Za-z0-9]+)?)?$/.test(commandName(value));
}

function stripLeadingEnv(entries: ParseEntry[]) {
  let index = 0;
  while (index < entries.length) {
    const word = entryWord(entries[index]!);
    if (word && envAssignment.test(word)) {
      index++;
      continue;
    }
    if (word && commandName(word) === 'env') {
      index++;
      while (index < entries.length) {
        const next = entryWord(entries[index]!);
        if (!next) break;
        if (next === '--') {
          index++;
          break;
        }
        if (next === '-u' || next === '--unset') {
          index += 2;
          continue;
        }
        if (next.startsWith('--unset=')) {
          index++;
          continue;
        }
        if (next.startsWith('-') || envAssignment.test(next)) {
          index++;
          continue;
        }
        break;
      }
      continue;
    }
    break;
  }
  return entries.slice(index);
}

function stripLeadingTimeout(entries: ParseEntry[]) {
  if (commandName(entryWord(entries[0]!) ?? '') !== 'timeout') return entries;
  let index = 1;
  while (index < entries.length) {
    const word = entryWord(entries[index]!);
    if (!word) return entries;
    if (word === '--') {
      index++;
      break;
    }
    if (!word.startsWith('-')) {
      index++;
      break;
    }
    if (word === '-k' || word === '--kill-after' || word === '--signal') index += 2;
    else index++;
  }
  return index < entries.length ? entries.slice(index) : entries;
}

const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeUtf8(bytes: Uint8Array): string {
  let result = '';
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index++]!;
    if (first < 0x80) {
      result += String.fromCharCode(first);
    } else if ((first & 0xe0) === 0xc0 && index < bytes.length) {
      const second = bytes[index++]!;
      result += String.fromCharCode(((first & 0x1f) << 6) | (second & 0x3f));
    } else if ((first & 0xf0) === 0xe0 && index + 1 < bytes.length) {
      const second = bytes[index++]!;
      const third = bytes[index++]!;
      result += String.fromCharCode(((first & 0x0f) << 12) | ((second & 0x3f) << 6) | (third & 0x3f));
    } else if ((first & 0xf8) === 0xf0 && index + 2 < bytes.length) {
      const second = bytes[index++]!;
      const third = bytes[index++]!;
      const fourth = bytes[index++]!;
      const codePoint = (((first & 0x07) << 18) | ((second & 0x3f) << 12) | ((third & 0x3f) << 6) | (fourth & 0x3f)) - 0x10000;
      result += String.fromCharCode(0xd800 | (codePoint >> 10), 0xdc00 | (codePoint & 0x3ff));
    } else {
      result += '\ufffd';
    }
  }
  return result;
}

function decodeBase64Utf8(encoded: string): string | null {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/').trim();
  if (!normalized || /[^A-Za-z0-9+/=]/.test(normalized)) return null;
  const unpadded = normalized.replace(/=+$/, '');
  if (unpadded.length % 4 === 1) return null;
  const output: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let index = 0; index < unpadded.length; index++) {
    const value = base64Alphabet.indexOf(unpadded[index]!);
    if (value < 0) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output.push((buffer >> bits) & 0xff);
    }
  }
  return decodeUtf8(new Uint8Array(output));
}

/** Unwrap rspill hook wrappers (`rspill run --b64 <B64>`, `rspill run -c <CMD>`,
 * `rspill run -- <CMD...>`) so semantic parsing, SSH unwrapping, and icon
 * selection see the underlying shell command instead of the hook envelope. */
export function unwrapCommandWrapper(command: string): string {
  const trimmed = command.trim();
  if (!trimmed) return command;
  const entries = parseShell(trimmed);
  if (!entries?.length || hasOperator(entries)) return command;
  const trimmedEntries = stripLeadingEnv(entries);
  if (trimmedEntries.length < 3) return command;
  if (commandName(entryWord(trimmedEntries[0]!) ?? '') !== 'rspill' || entryWord(trimmedEntries[1]!) !== 'run') {
    return command;
  }
  let index = 2;
  let b64Value: string | undefined;
  let cmdValue: string | undefined;
  let passthroughStart = -1;
  while (index < trimmedEntries.length) {
    const token = entryWord(trimmedEntries[index]!);
    if (!token) return command;
    if (token === '--') {
      passthroughStart = index + 1;
      break;
    }
    if (token === '--b64') {
      b64Value = entryWord(trimmedEntries[index + 1]!);
      index += 2;
      continue;
    }
    if (token.startsWith('--b64=')) {
      b64Value = token.slice('--b64='.length);
      index++;
      continue;
    }
    if (token === '-c') {
      cmdValue = entryWord(trimmedEntries[index + 1]!);
      index += 2;
      continue;
    }
    if (token === '--host' || token === '--cwd') {
      index += 2;
      continue;
    }
    if (token.startsWith('--host=') || token.startsWith('--cwd=')) {
      index++;
      continue;
    }
    return command;
  }
  if (b64Value) {
    const decoded = decodeBase64Utf8(b64Value)?.trim();
    return decoded || command;
  }
  if (cmdValue?.trim()) return cmdValue.trim();
  if (passthroughStart >= 0 && passthroughStart < trimmedEntries.length) {
    const joined = shellText(trimmedEntries.slice(passthroughStart)).trim();
    return joined || command;
  }
  return command;
}

/** Unwrap outer shell wrappers like `/bin/bash -lc '...'` or `zsh -c "..."`. */
function unwrapShellEntries(entries: ParseEntry[], depth = 0): ParseEntry[] {
  if (depth >= 3 || !entries.length || hasOperator(entries)) return entries;
  const trimmed = stripLeadingEnv(entries);
  if (!trimmed.length) return entries;
  const first = entryWord(trimmed[0]!);
  if (!first || !shellNames.has(commandName(first))) return trimmed;
  let index = 1;
  let hasCommandFlag = false;
  while (index < trimmed.length) {
    const token = entryWord(trimmed[index]!);
    if (!token || !token.startsWith('-') || token === '-') break;
    if (/^-[a-zA-Z]*c$/.test(token)) {
      hasCommandFlag = true;
      index++;
      break;
    }
    if (/^-[a-zA-Z]+$/.test(token)) {
      index++;
      continue;
    }
    return trimmed;
  }
  if (!hasCommandFlag || index !== trimmed.length - 1) return trimmed;
  const script = entryWord(trimmed[index]!);
  if (!script) return trimmed;
  const inner = parseShell(script);
  return inner?.length ? unwrapShellEntries(inner, depth + 1) : trimmed;
}

function normalizeEntries(entries: ParseEntry[]) {
  let current = entries;
  for (let iteration = 0; iteration < 4; iteration++) {
    const next = stripLeadingTimeout(stripLeadingEnv(unwrapShellEntries(current)));
    if (next.length === current.length && next.every((entry, index) => entry === current[index])) return next;
    current = next;
  }
  return current;
}

function compactCwd(value: string, user?: string) {
  const cwd = value.trim().replace(/^\.\/+/, '').replace(/\/$/, '');
  if (cwd === '~') return '';
  if (cwd.startsWith('~/')) return cwd.slice(2);
  const home = user ? `/home/${user}` : /^\/home\/[^/]+/.exec(cwd)?.[0];
  if (home && cwd === home) return '';
  if (home && cwd.startsWith(home + '/')) return cwd.slice(home.length + 1);
  return cwd;
}

function peelLeadingCd(entries: ParseEntry[], user?: string): { cwd?: string; rest: ParseEntry[] } {
  if (entries.length >= 3 && entryWord(entries[0]!) === 'cd') {
    const dir = entryWord(entries[1]!);
    const op = operator(entries[2]!);
    if (dir && (op === '&&' || op === ';')) {
      return { cwd: compactCwd(dir, user) || undefined, rest: entries.slice(3) };
    }
  }
  if (entries.length === 2 && entryWord(entries[0]!) === 'cd') {
    const dir = entryWord(entries[1]!);
    if (dir) return { cwd: compactCwd(dir, user) || undefined, rest: [] };
   }
   return { rest: entries };
 }

function parseSshTarget(target: string, loginUser?: string) {
  const separator = target.lastIndexOf('@');
  const targetUser = separator > 0 ? target.slice(0, separator) : undefined;
  const host = separator > 0 ? target.slice(separator + 1) : target;
  if (!host) return null;
  const user = targetUser ?? loginUser;
  return { ...(user ? { user } : {}), host };
}

function sshOptionValue(token: string, option: string) {
  return token.startsWith(option) && token.length > option.length ? token.slice(option.length) : undefined;
}

function splitSequence(entries: ParseEntry[]) {
  const clauses: ParseEntry[][] = [];
  let current: ParseEntry[] = [];
  for (const entry of entries) {
    const op = operator(entry);
    if (op && sequenceOperators.has(op)) {
      if (current.length) clauses.push(current);
      current = [];
      continue;
    }
    current.push(entry);
  }
  if (current.length) clauses.push(current);
  return clauses;
}

function stripSafeRedirections(entries: ParseEntry[]): ParseEntry[] | null {
  const result: ParseEntry[] = [];
  let index = 0;
  while (index < entries.length) {
    const entry = entries[index]!;
    const op = operator(entry);
    if (!op || !redirectionOperators.has(op)) {
      result.push(entry);
      index++;
      continue;
    }
    const target = entryWord(entries[index + 1]!);
    if (!target) return null;
    const previous = result.at(-1);
    const fd = entryWord(previous!);
    const hasFd = fd != null && /^\d+$/.test(fd);
    const safeStreamDuplication = op === '>&' && hasFd &&
      ((fd === '2' && target === '1') || (fd === '1' && target === '2'));
    const safeNullRedirect = op !== '>&' && target === '/dev/null';
    if (!safeStreamDuplication && !safeNullRedirect) return null;
    if (hasFd) result.pop();
    index += 2;
  }
  return result;
}

function splitPipeline(entries: ParseEntry[]) {
  const segments: ParseEntry[][] = [];
  let current: ParseEntry[] = [];
  for (const entry of entries) {
    if (operator(entry) === '|') {
      if (!current.length) return null;
      segments.push(current);
      current = [];
      continue;
    }
    current.push(entry);
  }
  if (segments.length === 0) return [entries];
  if (!current.length) return null;
  segments.push(current);
  return segments;
}

function prepareClause(entries: ParseEntry[]) {
  const pipeline = splitPipeline(entries);
  if (!pipeline) return null;
  if (pipeline.length > 1) {
    for (const filter of pipeline.slice(1)) {
      const cleanFilter = stripSafeRedirections(filter);
      const words = cleanFilter && commandWords(cleanFilter);
      const name = words?.[0] ? commandName(words[0]) : '';
      if (!words?.length || !safePipelineFilters.has(name)) return null;
    }
  }
  return stripSafeRedirections(pipeline[0]!);
}

function positionalArguments(words: string[], start = 1, optionsWithArguments = new Set<string>()) {
  const positional: string[] = [];
  for (let index = start; index < words.length; index++) {
    const word = words[index]!;
    if (word === '--') {
      positional.push(...words.slice(index + 1));
      break;
    }
    if (optionsWithArguments.has(word)) {
      index++;
      continue;
    }
    if (word.startsWith('-')) continue;
    positional.push(word);
  }
  return positional;
}

function firstTarget(words: string[], start: number, optionsWithArguments = new Set<string>()) {
  const value = positionalArguments(words, start, optionsWithArguments)[0];
  return value ? basename(value) : undefined;
}

function parseSedRead(words: string[]): ReadCommandSemantics | null {
  const positional: string[] = [];
  let hasExpression = false;
  for (let index = 1; index < words.length; index++) {
    const word = words[index]!;
    if (word === '--') {
      positional.push(...words.slice(index + 1));
      break;
    }
    if (/^-(?:[a-zA-Z]*i|--in-place(?:=|$))/.test(word) || word === '-f' || word === '--file' || word.startsWith('--file=')) {
      return null;
    }
    if (word === '-e' || word === '--expression') {
      hasExpression = true;
      index++;
      continue;
    }
    if (word.startsWith('--expression=')) {
      hasExpression = true;
      continue;
    }
    if (word.startsWith('-')) continue;
    positional.push(word);
  }
  const path = hasExpression ? positional[0] : positional[1];
  if (!path) return null;
  return { kind: 'read', name: basename(path), path };
}

function parseSearchCommand(words: string[], start = 1): SearchCommandSemantics {
  const skipValue = new Set(['-f', '--file', '-g', '--glob', '-m', '--max-count', '-A', '-B', '-C', '-t', '--type', '-T', '--type-not']);
  const positional: string[] = [];
  let explicitQuery: string | undefined;
  for (let index = start; index < words.length; index++) {
    const word = words[index]!;
    if (word === '--') {
      positional.push(...words.slice(index + 1));
      break;
    }
    if (word === '-e' || word === '--regexp') {
      explicitQuery ??= words[index + 1];
      index++;
      continue;
    }
    if (word.startsWith('--regexp=')) {
      explicitQuery ??= word.slice('--regexp='.length);
      continue;
    }
    if (skipValue.has(word)) {
      index++;
      continue;
    }
    if (word.startsWith('-')) continue;
    positional.push(word);
  }
  const query = explicitQuery ?? positional[0];
  const path = explicitQuery ? positional[0] : positional[1];
  return { kind: 'search', ...(query ? { query } : {}), ...(path ? { path } : {}) };
}

function parseBasicCommand(words: string[]): ParsedCommandAction | null {
  const name = commandName(words[0] ?? '');
  if (name === 'sed') return parseSedRead(words);
  if (['cat', 'head', 'tail', 'nl', 'bat', 'stat'].includes(name)) {
    const optionsWithArguments = name === 'cat' || name === 'nl' || name === 'bat' || name === 'stat'
      ? new Set<string>()
      : new Set(['-n', '-c', '--lines', '--bytes']);
    const path = positionalArguments(words, 1, optionsWithArguments)[0];
    if (!path) return null;
    return { kind: 'read', name: basename(path), path };
  }
  if (['rg', 'grep', 'egrep', 'fgrep', 'ag', 'fd'].includes(name)) return parseSearchCommand(words);
  if (['ls', 'tree', 'find'].includes(name)) {
    if (name === 'find' && words.some(word => ['-exec', '-execdir', '-ok', '-delete'].includes(word))) return null;
    const optionsWithArguments = name === 'tree'
      ? new Set(['-L', '-P', '-I', '-o', '--filelimit', '--charset', '-T', '-H', '--sort', '--timefmt'])
      : name === 'find'
        ? new Set(['-maxdepth', '-mindepth', '-name', '-iname', '-path', '-ipath', '-type', '-size', '-mtime', '-mmin', '-user', '-group', '-perm', '-regex', '-iregex', '-printf', '-newer', '-fprint', '-fprintf'])
        : new Set(['-I', '--ignore', '--hide', '--sort', '--time', '--time-style', '--format', '--color', '--block-size', '-T', '--tabsize', '-w', '--width']);
    const path = positionalArguments(words, 1, optionsWithArguments)[0];
    return { kind: 'listFiles', ...(path ? { path } : {}) };
  }
  return null;
}

const testTargetOptions = new Set([
  '-k', '--keyword', '-m', '--markexpr', '--maxfail', '--rootdir', '--confcutdir', '--basetemp',
  '--override-ini', '--log-cli-level', '--log-file', '--log-file-level', '--tb', '--capture', '--color',
  '--cov', '--cov-report', '--cov-config', '--durations', '--junitxml', '-o',
]);

function parseTest(words: string[]): TestCommandSemantics | null {
  const first = commandName(words[0] ?? '');
  const pytestIndex = words.findIndex((word, index) => index > 0 && commandName(word) === 'pytest');
  const pythonIndex = words.findIndex((word, index) => index > 0 && isPythonExecutable(word));
  if (first === 'pytest' || pytestIndex >= 0) {
    const index = first === 'pytest' ? 0 : pytestIndex;
    const target = firstTarget(words, index + 1, testTargetOptions);
    return { kind: 'test', runner: 'pytest', mode: 'test', ...(target ? { target } : {}) };
  }
  const unittestModule = words.findIndex((word, index) => index > 0 && word === 'unittest' &&
    (words[index - 1] === '-m' || words[index - 1] === 'python' || isPythonExecutable(words[index - 1] ?? '')));
  if (unittestModule >= 0 || (pythonIndex >= 0 && words[pythonIndex + 1] === '-m' && words[pythonIndex + 2] === 'unittest')) {
    const moduleIndex = unittestModule >= 0 ? unittestModule : pythonIndex + 2;
    const target = firstTarget(words, moduleIndex + 1, testTargetOptions);
    return { kind: 'test', runner: 'unittest', mode: 'test', ...(target ? { target } : {}) };
  }
  if (first === 'unittest') {
    const target = firstTarget(words, 1, testTargetOptions);
    return { kind: 'test', runner: 'unittest', mode: 'test', ...(target ? { target } : {}) };
  }
  if (first === 'node' && words.includes('--test')) {
    const index = words.indexOf('--test');
    const target = firstTarget(words, index + 1, testTargetOptions);
    return { kind: 'test', runner: 'node', mode: 'test', ...(target ? { target } : {}) };
  }
  if (first === 'npm' || first === 'pnpm') {
    const runner = first;
    const script = words[1] === 'run' ? words[2] : words[1];
    if (script && /^test(?:$|[:_-])/i.test(script)) return { kind: 'test', runner, mode: 'test' };
    if (script && /^(?:typecheck|type-check|check-types?)$/i.test(script)) {
      return { kind: 'test', runner: 'tsc', mode: 'typecheck' };
    }
  }
  if (['vitest', 'jest', 'cargo', 'go'].includes(first)) {
    const isCargoOrGo = first === 'cargo' || first === 'go';
    if (!isCargoOrGo || words[1] === 'test') {
      const target = firstTarget(words, isCargoOrGo ? 2 : 1, testTargetOptions);
      return { kind: 'test', runner: first as TestCommandSemantics['runner'], mode: 'test', ...(target ? { target } : {}) };
    }
  }
  if (first === 'tsc') return { kind: 'test', runner: 'tsc', mode: 'typecheck' };
  if (['ruff', 'eslint'].includes(first)) return { kind: 'test', runner: first as 'ruff' | 'eslint', mode: 'lint' };
  if (first === 'mypy') return { kind: 'test', runner: 'mypy', mode: 'typecheck' };
  return null;
}

function parseGit(words: string[]): GitCommandSemantics | null {
  if (commandName(words[0] ?? '') !== 'git' || !words[1]) return null;
  const operation = words[1]!;
  const readOnlyOperations = new Set(['status', 'diff', 'log', 'show', 'branch', 'rev-parse']);
  const writeOperations = new Set(['commit', 'merge', 'rebase', 'checkout', 'switch', 'cherry-pick', 'push', 'pull', 'fetch', 'stash', 'reset', 'tag', 'worktree', 'add']);
  if (operation === 'branch' && words.some(word => ['-d', '-D', '-m', '-M'].includes(word))) {
    return { kind: 'git', operation, readOnly: false };
  }
  if (!readOnlyOperations.has(operation) && !writeOperations.has(operation)) return null;
  const target = operation === 'commit' ? undefined : firstTarget(words, 2, new Set(['-C', '--output', '--format', '-L']));
  return { kind: 'git', operation, readOnly: readOnlyOperations.has(operation), ...(target ? { target } : {}) };
}

function parseBuild(words: string[]): BuildCommandSemantics | null {
  const first = commandName(words[0] ?? '');
  const script = words[1] === 'run' ? words[2] : words[1];
  if ((first === 'npm' || first === 'pnpm') && script && /^build(?:$|[:_-])/i.test(script)) {
    return { kind: 'build', tool: first, action: 'build' };
  }
  if (first === 'npm' && (words[1] === 'ci' || words[1] === 'install' || words[1] === 'i')) {
    return { kind: 'build', tool: first, action: 'install' };
  }
  if (first === 'pnpm' && (words[1] === 'install' || words[1] === 'i')) {
    return { kind: 'build', tool: first, action: 'install' };
  }
  if (first === 'vite' && words[1] === 'build') return { kind: 'build', tool: first, action: 'build' };
  if (first === 'docker' && words[1] === 'build') return { kind: 'build', tool: first, action: 'build' };
  if (first === 'make') return { kind: 'build', tool: first, action: 'build' };
  if (first === 'pip' && words[1] === 'install') return { kind: 'build', tool: first, action: 'install' };
  if (first === 'uv' && words[1] === 'pip' && words[2] === 'install') return { kind: 'build', tool: first, action: 'install' };
  if (first === 'uv' && words[1] === 'sync') return { kind: 'build', tool: first, action: 'sync' };
  return null;
}

function parseOps(words: string[]): OpsCommandSemantics | null {
  const first = commandName(words[0] ?? '');
  if (first === 'nvidia-smi') return { kind: 'ops', tool: 'nvidia-smi', action: 'status' };
  if (first === 'systemctl') {
    const action = words[1] && !words[1]!.startsWith('-') ? words[1] : undefined;
    const target = action ? firstTarget(words, 2) : undefined;
    return { kind: 'ops', tool: 'systemctl', ...(action ? { action } : {}), ...(target ? { target } : {}) };
  }
  if (first === 'journalctl') return { kind: 'ops', tool: 'journalctl', action: 'logs' };
  if (first === 'docker' && ['ps', 'logs', 'inspect', 'compose', 'restart', 'start', 'stop'].includes(words[1] ?? '')) {
    const action = words[1]!;
    const target = firstTarget(words, 2);
    return { kind: 'ops', tool: 'docker', action, ...(target ? { target } : {}) };
  }
  if (first === 'ps') return { kind: 'ops', tool: 'ps', action: 'processes' };
  if (first === 'ss') return { kind: 'ops', tool: 'ss', action: 'sockets' };
  return null;
}

function parsePython(words: string[]): PythonCommandSemantics | null {
  let index = 0;
  let environment: string | undefined;
  if (isPythonExecutable(words[0] ?? '')) {
    index = 0;
  } else if (words[0] === 'uv' && words[1] === 'run') {
    index = 2;
    while (index < words.length && !isPythonExecutable(words[index]!)) index++;
    if (index === words.length) return null;
  } else if (words[0] === 'conda' && words[1] === 'run') {
    index = 2;
    while (index < words.length && !isPythonExecutable(words[index]!)) {
      if (words[index] === '-n' || words[index] === '--name') environment = words[index + 1];
      index++;
    }
    if (index === words.length) return null;
  } else {
    return null;
  }
  const args = words.slice(index + 1);
  let argumentIndex = 0;
  while (argumentIndex < args.length) {
    const argument = args[argumentIndex]!;
    if (pythonNoArgumentOptions.has(argument)) {
      argumentIndex++;
      continue;
    }
    if (pythonArgumentOptions.has(argument)) {
      argumentIndex += 2;
      continue;
    }
    if (argument === '--') {
      argumentIndex++;
      break;
    }
    if (argument === '-m') {
      const module = args[argumentIndex + 1];
      return module ? { kind: 'python', mode: 'module', module, ...(environment ? { environment } : {}) } : null;
    }
    if (argument === '-c') {
      return { kind: 'python', mode: 'inline', code: args.slice(argumentIndex + 1).join(' '), ...(environment ? { environment } : {}) };
    }
    if (argument.startsWith('-')) {
      argumentIndex++;
      continue;
    }
    return { kind: 'python', mode: 'script', script: argument, ...(environment ? { environment } : {}) };
  }
  return { kind: 'python', mode: 'repl', ...(environment ? { environment } : {}) };
}

function parseActionClause(entries: ParseEntry[]): ParsedCommandAction | 'ignored' | null {
  const prepared = prepareClause(normalizeEntries(entries));
  if (!prepared) return null;
  const words = commandWords(prepared);
  if (!words?.length) return 'ignored';
  const name = commandName(words[0]!);
  if (ignoredCommands.has(name)) return 'ignored';
  if (name === 'git' && words[1] === 'grep') return parseSearchCommand(['grep', ...words.slice(2)]);
  return parseTest(words) ?? parseBuild(words) ?? parseGit(words) ?? parseOps(words) ?? parsePython(words) ?? parseBasicCommand(words);
}

function actionWeight(action: ParsedCommandAction) {
  if (action.kind === 'test') return 6;
  if (action.kind === 'build') return 5;
  if (action.kind === 'git' && !action.readOnly) return 4;
  if (action.kind === 'python') return 3;
  if (action.kind === 'ops') return 2;
  if (action.kind === 'git') return 1;
  return 0;
}

function analyzeCompound(entries: ParseEntry[]): ParsedCommandAction | null {
  const actions: ParsedCommandAction[] = [];
  for (const clause of splitSequence(entries)) {
    const action = parseActionClause(clause);
    if (action === 'ignored') continue;
    if (!action) return null;
    actions.push(action);
  }
  if (!actions.length) return null;
  if (actions.length === 1) return actions[0]!;
  if (actions.every(action => action.kind === 'read' || action.kind === 'search' || action.kind === 'listFiles')) {
    const unique: ExploreCommandSemantics['actions'] = [];
    for (const action of actions) {
      if (!unique.includes(action.kind)) unique.push(action.kind);
    }
    return { kind: 'explore', actions: unique };
  }
  let selected = actions[0]!;
  let selectedWeight = actionWeight(selected);
  for (const action of actions.slice(1)) {
    const weight = actionWeight(action);
    if (weight >= selectedWeight) {
      selected = action;
      selectedWeight = weight;
    }
  }
  return selected;
}

function parseSsh(entries: ParseEntry[]): SshCommandSemantics | null {
  if (hasOperator(entries)) return null;
  let index = 1;
  let loginUser: string | undefined;
  let target: string | undefined;
  while (index < entries.length) {
    const entry = entries[index]!;
    const token = entryWord(entry);
    if (token === undefined || operator(entry) !== undefined) return null;
    if (token === '--') {
      index++;
      target = entryWord(entries[index]);
      break;
    }
    if (!token.startsWith('-') || token === '-') {
      target = token;
      break;
    }
    if (token === '-l') {
      const value = entryWord(entries[index + 1]);
      if (!value) return null;
      loginUser = value;
      index += 2;
      continue;
    }
    const attachedUser = sshOptionValue(token, '-l');
    if (attachedUser) {
      loginUser = attachedUser;
      index++;
      continue;
    }
    if (sshNoArgumentOptions.has(token) || /^-v+$/.test(token)) {
      index++;
      continue;
    }
    if (sshArgumentOptions.has(token)) {
      if (entryWord(entries[index + 1]) === undefined) return null;
      index += 2;
      continue;
    }
    if ([...sshArgumentOptions].some(option => token.startsWith(option) && token.length > option.length)) {
      index++;
      continue;
    }
    return null;
  }
  if (!target) return null;
  const parsedTarget = parseSshTarget(target, loginUser);
  if (!parsedTarget) return null;
  index++;
  const remoteEntries = entries.slice(index);
  if (!remoteEntries.length) return { kind: 'ssh', ...parsedTarget };
  const remoteCommand = shellText(remoteEntries).trim();
  if (!remoteCommand) return { kind: 'ssh', ...parsedTarget };
  const remoteParsed = remoteEntries.length === 1 && typeof remoteEntries[0] === 'string'
    ? parseShell(remoteEntries[0])
    : remoteEntries;
  if (!remoteParsed) return { kind: 'ssh', ...parsedTarget, innerCommand: remoteCommand };
  const unwrappedRemote = normalizeEntries(remoteParsed);
  const { cwd, rest: innerEntries } = peelLeadingCd(unwrappedRemote, parsedTarget.user);
  const innerCommand = shellText(innerEntries).trim();
  const inner = innerEntries.length ? analyzeCompound(innerEntries) : null;
  return {
    kind: 'ssh',
    ...parsedTarget,
    ...(cwd ? { cwd } : {}),
    ...(innerCommand ? { innerCommand } : {}),
    ...(inner ? { inner } : {}),
  };
}

function parseTopLevel(entries: ParseEntry[]): ParsedCommand | null {
  const normalized = normalizeEntries(entries);
  if (!normalized.length) return null;
  const first = commandName(entryWord(normalized[0]!) ?? '');
  if (first === 'ssh') return parseSsh(normalized);
  return analyzeCompound(normalized);
}

export function parseCommandSemantics(command: string): ParsedCommand | null {
  const unwrapped = unwrapCommandWrapper(command);
  if (!unwrapped.trim()) return null;
  const entries = parseShell(unwrapped);
  if (!entries?.length) return null;
  return parseTopLevel(entries);
}

function statusVerb(status: string | undefined, running: string, completed: string, declined: string, interrupted: string) {
  if (status === 'inProgress') return running;
  if (status === 'declined') return declined;
  if (status === 'interrupted') return interrupted;
  return completed;
}

function pythonDescription(command: PythonCommandSemantics, locale: 'en' | 'zh') {
  if (locale === 'zh') {
    if (command.mode === 'script') return `Python 脚本 ${basename(command.script ?? '')}`;
    if (command.mode === 'module') return `Python 模块 ${command.module ?? ''}`;
    if (command.mode === 'inline') return 'Python 内联脚本';
    return 'Python REPL';
  }
  if (command.mode === 'script') return `Python script ${basename(command.script ?? '')}`;
  if (command.mode === 'module') return `Python module ${command.module ?? ''}`;
  if (command.mode === 'inline') return 'Python inline script';
  return 'Python REPL';
}

function formatPython(command: PythonCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const description = pythonDescription(command, locale);
  return locale === 'zh'
    ? `${statusVerb(status, '正在运行', '运行', '已拒绝运行', '已停止运行')} ${description}`
    : `${statusVerb(status, 'Running', 'Ran', 'Declined', 'Stopped')} ${description}`;
}

function formatBasic(command: ReadCommandSemantics | SearchCommandSemantics | ListFilesCommandSemantics, locale: 'en' | 'zh', status?: string) {
  if (command.kind === 'read') {
    return locale === 'zh'
      ? `${statusVerb(status, '正在读取', '读取', '已拒绝读取', '已停止读取')} ${command.name}`
      : `${statusVerb(status, 'Reading', 'Read', 'Declined', 'Stopped')} ${command.name}`;
  }
  if (command.kind === 'search') {
    const query = command.query || 'files';
    return locale === 'zh'
      ? `${statusVerb(status, '正在搜索', '搜索', '已拒绝搜索', '已停止搜索')} ${query}`
      : `${statusVerb(status, 'Searching for', 'Searched for', 'Declined search for', 'Stopped searching for')} ${query}`;
  }
  return locale === 'zh'
    ? `${statusVerb(status, '正在列出文件', '列出文件', '已拒绝列出文件', '已停止列出文件')}${command.path ? ` ${command.path}` : ''}`
    : `${statusVerb(status, 'Listing files', 'Listed files', 'Declined listing files', 'Stopped listing files')}${command.path ? ` in ${command.path}` : ''}`;
}

function formatExplore(command: ExploreCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const actions = command.actions;
  if (actions.length === 1 && actions[0] === 'read') {
    return locale === 'zh'
      ? statusVerb(status, '正在读取文件', '读取文件', '已拒绝读取文件', '已停止读取文件')
      : statusVerb(status, 'Reading files', 'Read files', 'Declined reading files', 'Stopped reading files');
  }
  if (actions.length === 1 && actions[0] === 'search') {
    return locale === 'zh'
      ? statusVerb(status, '正在搜索文件', '搜索文件', '已拒绝搜索文件', '已停止搜索文件')
      : statusVerb(status, 'Searching files', 'Searched files', 'Declined searching files', 'Stopped searching files');
  }
  if (actions.length === 1 && actions[0] === 'listFiles') {
    return locale === 'zh'
      ? statusVerb(status, '正在列出文件', '列出文件', '已拒绝列出文件', '已停止列出文件')
      : statusVerb(status, 'Listing files', 'Listed files', 'Declined listing files', 'Stopped listing files');
  }
  if (actions.length === 2 && actions[0] === 'search' && actions[1] === 'read') {
    return locale === 'zh'
      ? statusVerb(status, '正在搜索并读取文件', '搜索并读取文件', '已拒绝搜索并读取文件', '已停止搜索并读取文件')
      : statusVerb(status, 'Searching and reading files', 'Searched and read files', 'Declined searching and reading files', 'Stopped searching and reading files');
  }
  return locale === 'zh'
    ? statusVerb(status, '正在查看文件', '查看文件', '已拒绝查看文件', '已停止查看文件')
    : statusVerb(status, 'Exploring files', 'Explored files', 'Declined exploring files', 'Stopped exploring files');
}

function formatTest(command: TestCommandSemantics, locale: 'en' | 'zh', status?: string) {
  let description: string;
  if (command.runner === 'pytest') description = `pytest${command.target ? ` (${command.target})` : ''}`;
  else if (command.mode === 'typecheck') description = 'typecheck';
  else if (command.mode === 'lint') description = command.runner;
  else description = 'tests';
  return locale === 'zh'
    ? `${statusVerb(status, '正在运行', '运行', '已拒绝运行', '已停止运行')} ${description}`
    : `${statusVerb(status, 'Running', 'Ran', 'Declined', 'Stopped')} ${description}`;
}

function formatGit(command: GitCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const operation = command.operation;
  const english = operation === 'status' ? ['Checking', 'Checked']
    : operation === 'diff' ? ['Viewing', 'Viewed']
    : operation === 'commit' ? ['Committing', 'Committed']
    : operation === 'merge' ? ['Merging', 'Merged']
    : operation === 'rebase' ? ['Rebasing', 'Rebased']
    : operation === 'checkout' || operation === 'switch' ? ['Switching', 'Switched']
    : ['Viewing', 'Viewed'];
  const chinese = operation === 'status' ? ['查看', '查看']
    : operation === 'diff' ? ['查看', '查看']
    : operation === 'commit' ? ['提交', '提交']
    : operation === 'merge' ? ['合并', '合并']
    : operation === 'rebase' ? ['变基', '变基']
    : operation === 'checkout' || operation === 'switch' ? ['切换', '切换']
    : ['查看', '查看'];
  if (locale === 'zh') {
    const action = status === 'inProgress' ? chinese[0] : status === 'declined' ? '已拒绝' : status === 'interrupted' ? '已停止' : chinese[1];
    const object = operation === 'status' ? 'git 状态' : operation === 'commit' ? 'git 变更' : operation === 'merge' ? 'git 分支' : `git ${operation}`;
    return `${action} ${object}`;
  }
  const action = status === 'inProgress' ? english[0] : status === 'declined' ? 'Declined' : status === 'interrupted' ? 'Stopped' : english[1];
  const object = operation === 'status' ? 'git status' : operation === 'diff' ? 'git diff' : operation === 'commit' ? 'git changes' : operation === 'merge' ? 'git branch' : `git ${operation}`;
  return `${action} ${object}`;
}

function formatBuild(command: BuildCommandSemantics, locale: 'en' | 'zh', status?: string) {
  if (command.action === 'install') {
    return locale === 'zh'
      ? statusVerb(status, '正在安装', '安装', '已拒绝安装', '已停止安装') + '依赖'
      : `${statusVerb(status, 'Installing', 'Installed', 'Declined installing', 'Stopped installing')} dependencies`;
  }
  if (command.action === 'sync') {
    return locale === 'zh'
      ? statusVerb(status, '正在同步', '同步', '已拒绝同步', '已停止同步') + '环境'
      : `${statusVerb(status, 'Syncing', 'Synced', 'Declined syncing', 'Stopped syncing')} environment`;
  }
  return locale === 'zh'
    ? statusVerb(status, '正在构建', '构建', '已拒绝构建', '已停止构建') + '项目'
    : `${statusVerb(status, 'Building', 'Built', 'Declined building', 'Stopped building')} project`;
}

function formatOps(command: OpsCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const action = command.action ?? '';
  const target = command.tool === 'docker'
    ? `docker${action ? ` ${action}` : ''}${command.target ? ` ${command.target}` : ''}`
    : command.target ?? (command.tool === 'nvidia-smi' ? 'GPU status' : command.tool);
  const restart = command.tool === 'systemctl' && ['restart', 'start', 'stop'].includes(action);
  if (locale === 'zh') {
    const verb = restart ? statusVerb(status, `${action === 'restart' ? '正在重启' : action === 'start' ? '正在启动' : '正在停止'}`,
      action === 'restart' ? '重启' : action === 'start' ? '启动' : '停止', '已拒绝操作', '已停止操作')
      : statusVerb(status, '正在检查', '检查', '已拒绝检查', '已停止检查');
    return `${verb} ${target}`;
  }
  const verb = restart ? statusVerb(status, `${action === 'restart' ? 'Restarting' : action === 'start' ? 'Starting' : 'Stopping'}`,
    action === 'restart' ? 'Restarted' : action === 'start' ? 'Started' : 'Stopped', 'Declined', 'Stopped')
    : statusVerb(status, 'Checking', 'Checked', 'Declined', 'Stopped');
  return `${verb} ${target}`;
}

function formatAction(command: ParsedCommandAction, locale: 'en' | 'zh', status?: string) {
  if (command.kind === 'python') return formatPython(command, locale, status);
  if (command.kind === 'read' || command.kind === 'search' || command.kind === 'listFiles') return formatBasic(command, locale, status);
  if (command.kind === 'explore') return formatExplore(command, locale, status);
  if (command.kind === 'test') return formatTest(command, locale, status);
  if (command.kind === 'git') return formatGit(command, locale, status);
  if (command.kind === 'build') return formatBuild(command, locale, status);
  return formatOps(command, locale, status);
}

function formatSsh(command: SshCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const location = command.user ? `${command.user}@${command.host}` : command.host;
  const userPrefix = command.user ? `以 ${command.user} ` : '';
  if (!command.inner && !command.innerCommand) {
    if (locale === 'zh') {
      const prefix = status === 'inProgress' ? '正在' : status === 'declined' ? '已拒绝' : status === 'interrupted' ? '已停止' : '';
      return `${prefix}${userPrefix}连接 ${command.host}`;
    }
    return `${statusVerb(status, 'Connecting to', 'Connected to', 'Declined connection to', 'Stopped connecting to')} ${location}`;
  }
  const cwd = command.cwd ? locale === 'zh' ? ` 的 ${command.cwd}` : ` (${command.cwd})` : '';
  if (!command.inner) {
    if (locale === 'zh') {
      const action = status === 'inProgress' ? '正在执行' : status === 'declined' ? '已拒绝执行' : status === 'interrupted' ? '已停止执行' : '执行';
      return `${userPrefix}在 ${command.host}${cwd} ${action}命令`;
    }
    return `${statusVerb(status, 'Running', 'Ran', 'Declined', 'Stopped')} command on ${location}${cwd}`;
  }
  const description = formatAction(command.inner, locale, status);
  return locale === 'zh'
    ? `${userPrefix}在 ${command.host}${cwd} ${description}`
    : `${description} on ${location}${cwd}`;
}

export function formatCommandSemantics(parsed: ParsedCommand, options: CommandSemanticsOptions = {}) {
  const locale = options.locale?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  if (parsed.kind === 'ssh') return formatSsh(parsed, locale, options.status);
  return formatAction(parsed, locale, options.status);
}

export function sshCommandDetails(command: string): SshCommandDetails | null {
  const parsed = parseCommandSemantics(command);
  if (!parsed || parsed.kind !== 'ssh') return null;
  return {
    host: parsed.host,
    ...(parsed.user ? { user: parsed.user } : {}),
    ...(parsed.cwd ? { cwd: parsed.cwd } : {}),
    ...(parsed.innerCommand ? { innerCommand: parsed.innerCommand } : {}),
  };
}

export function semanticActionCategory(parsed: ParsedCommand | null): SemanticActionCategory {
  const action = parsed?.kind === 'ssh' ? parsed.inner : parsed;
  if (!action) return 'command';
  if (action.kind === 'read' || action.kind === 'search' || action.kind === 'listFiles' || action.kind === 'explore') return action.kind;
  return 'command';
}
