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

export interface SshCommandSemantics {
  kind: 'ssh';
  user?: string;
  host: string;
  cwd?: string;
  inner?: ParsedCommand;
  rawInner?: string;
}

export type ParsedCommand =
  | PythonCommandSemantics
  | ReadCommandSemantics
  | SearchCommandSemantics
  | ListFilesCommandSemantics
  | SshCommandSemantics;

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

function operator(entry: ParseEntry) {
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

function commandWords(entries: ParseEntry[]) {
  const words: string[] = [];
  for (const entry of entries) {
    if (operator(entry) !== undefined) return null;
    const word = entryWord(entry);
    if (word !== undefined) words.push(word);
  }
  return words;
}

function commandName(value: string) {
  return value.split(/[\\/]/).at(-1) ?? value;
}

function basename(value: string) {
  const normalized = value.replace(/[\\/]$/, '');
  return normalized.split(/[\\/]/).at(-1) ?? normalized;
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
        if (next === '-u' && index + 1 < entries.length) { index += 2; continue; }
        if (next.startsWith('-') || envAssignment.test(next)) { index++; continue; }
        break;
      }
      continue;
    }
    break;
  }
  return entries.slice(index);
}

/** Unwrap outer shell wrappers like `/bin/bash -lc '...'` or `zsh -c "..."`. */
function unwrapShellEntries(entries: ParseEntry[], depth = 0): ParseEntry[] {
  if (depth >= 2 || !entries.length || hasOperator(entries)) return entries;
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
  if (entries.length >= 4 && entryWord(entries[0]!) === 'cd') {
    const dir = entryWord(entries[1]!);
    const op = operator(entries[2]!);
    if (dir && (op === '&&' || op === ';')) {
      return { cwd: compactCwd(dir, user) || undefined, rest: entries.slice(3) };
    }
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

function parseSsh(entries: ParseEntry[]): SshCommandSemantics | null {
  if (hasOperator(entries)) return null;
  let index = 1;
  let loginUser: string | undefined;
  let target: string | undefined;
  while (index < entries.length) {
    const entry = entries[index];
    const token = entry && entryWord(entry);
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
  if (!remoteParsed) return { kind: 'ssh', ...parsedTarget, rawInner: remoteCommand };
  const unwrappedRemote = unwrapShellEntries(remoteParsed);
  const { cwd, rest: innerEntries } = peelLeadingCd(unwrappedRemote, parsedTarget.user);
  const innerCommand = shellText(innerEntries).trim();
  const inner = innerCommand ? parseEntries(innerEntries, true) : null;
  return {
    kind: 'ssh',
    ...parsedTarget,
    ...(cwd ? { cwd } : {}),
    ...(inner ? { inner } : innerCommand ? { rawInner: innerCommand } : {}),
  };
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

function positionalArguments(words: string[], optionsWithArguments = new Set<string>()) {
  const positional: string[] = [];
  for (let index = 1; index < words.length; index++) {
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

function parseSearchCommand(words: string[]): SearchCommandSemantics {
  const skipValue = new Set(['-f', '--file', '-g', '--glob', '-m', '--max-count', '-A', '-B', '-C', '-t', '--type', '-T', '--type-not']);
  const positional: string[] = [];
  let explicitQuery: string | undefined;
  for (let index = 1; index < words.length; index++) {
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

function parseBasicCommand(words: string[]): ParsedCommand | null {
  const name = commandName(words[0] ?? '');
  if (name === 'sed') return parseSedRead(words);
  if (name === 'cat' || name === 'head' || name === 'tail') {
    const optionsWithArguments = name === 'cat' ? new Set<string>() : new Set(['-n', '-c', '--lines', '--bytes']);
    const path = positionalArguments(words, optionsWithArguments)[0];
    if (!path) return null;
    return { kind: 'read', name: basename(path), path };
  }
  if (name === 'rg' || name === 'grep') return parseSearchCommand(words);
  if (name === 'ls' || name === 'find') {
    const path = positionalArguments(words)[0];
    return { kind: 'listFiles', ...(path ? { path } : {}) };
  }
  return null;
}

function parseEntries(entries: ParseEntry[], allowBasic: boolean): ParsedCommand | null {
  const unwrapped = stripLeadingEnv(unwrapShellEntries(entries));
  if (!unwrapped.length) return null;
  const { rest } = peelLeadingCd(unwrapped);
  const candidate = rest !== unwrapped ? stripLeadingEnv(rest) : unwrapped;
  if (!candidate.length) return null;
  const first = commandName(entryWord(candidate[0]!) ?? '');
  if (first === 'ssh') return parseSsh(candidate);
  const words = commandWords(candidate);
  if (!words?.length) return null;
  return parsePython(words) ?? (allowBasic ? parseBasicCommand(words) : null);
}

export function parseCommandSemantics(command: string): ParsedCommand | null {
  if (!command.trim()) return null;
  const entries = parseShell(command);
  if (!entries?.length) return null;
  return parseEntries(entries, true);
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

function formatSsh(command: SshCommandSemantics, locale: 'en' | 'zh', status?: string) {
  const location = command.user ? `${command.user}@${command.host}` : command.host;
  const userPrefix = command.user ? `以 ${command.user} ` : '';
  if (!command.inner && !command.rawInner) {
    if (locale === 'zh') {
      const prefix = status === 'inProgress' ? '正在' : status === 'declined' ? '已拒绝' : status === 'interrupted' ? '已停止' : '';
      return `${prefix}${userPrefix}连接 ${command.host}`;
    }
    return `${statusVerb(status, 'Connecting to', 'Connected to', 'Declined connection to', 'Stopped connecting to')} ${location}`;
  }
  const cwd = command.cwd ? locale === 'zh' ? ` 的 ${command.cwd}` : ` (${command.cwd})` : '';
  if (command.inner?.kind === 'python') {
    const description = pythonDescription(command.inner, locale);
    return locale === 'zh'
      ? `${userPrefix}在 ${command.host}${cwd} ${statusVerb(status, '正在运行', '运行', '已拒绝运行', '已停止运行')} ${description}`
      : `${statusVerb(status, 'Running', 'Ran', 'Declined', 'Stopped')} ${description} on ${location}${cwd}`;
  }
  if (command.inner?.kind === 'search') {
    const query = command.inner.query || 'files';
    return locale === 'zh'
      ? `${userPrefix}在 ${command.host}${cwd} ${statusVerb(status, '正在搜索', '搜索', '已拒绝搜索', '已停止搜索')} ${query}`
      : `${statusVerb(status, 'Searching for', 'Searched for', 'Declined search for', 'Stopped searching for')} ${query} on ${location}${cwd}`;
  }
  if (command.inner?.kind === 'read' || command.inner?.kind === 'listFiles') {
    const description = formatBasic(command.inner, locale, status);
    return locale === 'zh' ? `${userPrefix}在 ${command.host}${cwd} ${description}` : `${description} on ${location}${cwd}`;
  }
  if (command.rawInner) {
    if (locale === 'zh') {
      const action = status === 'inProgress' ? '正在执行' : status === 'declined' ? '已拒绝执行' : status === 'interrupted' ? '已停止执行' : '执行';
      return `${userPrefix}在 ${command.host}${cwd} ${action} ${command.rawInner}`;
    }
    return `${statusVerb(status, 'Running', 'Ran', 'Declined', 'Stopped')} ${command.rawInner} on ${location}${cwd}`;
  }
  return locale === 'zh' ? `${userPrefix}连接 ${command.host}` : `Connecting to ${location}`;
}

export function formatCommandSemantics(parsed: ParsedCommand, options: CommandSemanticsOptions = {}) {
  const locale = options.locale?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  if (parsed.kind === 'ssh') return formatSsh(parsed, locale, options.status);
  if (parsed.kind === 'python') return formatPython(parsed, locale, options.status);
  return formatBasic(parsed, locale, options.status);
}
