import type { AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { formatCommandSemantics, parseCommandSemantics, sshCommandDetails, unwrapCommandWrapper } from './command-semantics.ts';

/** WSJu row activity. `label` is the user-facing string already resolved by
 * the webview; `labelPriority` controls whether an activity can be replaced by
 * a steering direction. */
export type ActivityIconKey =
  | 'runCommand'
  | 'stopCommand'
  | 'searchFiles'
  | 'listFiles'
  | 'readFile'
  | 'readSkill'
  | 'readInternalKnowledge'
  | 'editFiles'
  | 'webSearchActivity'
  | 'searchWeb'
  | 'useComputer'
  | 'useBrowser'
  | 'memory'
  | 'visualize'
  | 'contextCompaction';

export type ActivityAlternateIcon =
  | 'code-thinking'
  | 'search'
  | 'code-searching'
  | 'reading'
  | 'internal-knowledge'
  | 'web-search'
  | 'computer'
  | 'deep-research'
  | 'history'
  | 'image-generation'
  | 'image-scanning'
  | 'memory'
  | 'navigate';

/** Original tool glyph plus the loop it swaps to while the tool is active.
 * Mirrors the webview's `{ original, alternate }` icon table; the UI renders
 * the animation without depending on an installed App asset. */
export interface ActivityIconPair {
  original: ActivityIconKey;
  alternate: ActivityAlternateIcon | null;
}

export interface TranscriptActivityStatus {
  kind: 'starting' | 'thinking' | 'wait' | 'live' | 'tool-status' | (string & {});
  label?: string;
  labelKey?: string;
  labelPriority?: 'immediate' | 'activity' | 'direction' | (string & {});
  action?: string;
  active?: boolean;
  animateIcon?: boolean;
  icons?: ActivityIconPair;
  [key: string]: unknown;
}

export interface ActivityItemState {
  running: boolean;
  completed: boolean;
  commandRow?: boolean;
}

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function sentence(value: string) {
  if (!value) return value;
  return value[0]!.toUpperCase() + value.slice(1).replace(/[_-]+/g, ' ');
}

function humanizeTool(value: unknown) {
  return sentence(text(value).split('.').at(-1)!.replace(/[_-]+/g, ' '));
}

function commandAction(item: AppServerItem) {
  return Array.isArray(item.commandActions) && item.commandActions.length === 1 ? record(item.commandActions[0]) : {};
}

const webSearchHttpMethod = /(?:^|\s)(?:-X\s*|--request(?:=|\s+))(?:POST|PUT|PATCH|DELETE)\b/i;
const webSearchBody = /(?:^|\s)(?:--data(?:-[^\s=]+)?|--json|--form|--upload-file)(?:=|\s|$)/;
const webSearchShortBody = /(?:^|\s)-(?:d|F|T)(?:=|\s|$)/;

/** V._ from the webview: a plain curl GET to a non-loopback URL counts as a
 * web search command, while mutation/upload requests stay ordinary commands. */
function isWebSearchCommand(command: string) {
  if (!/^\s*curl(?:\s|$)/.test(command) || webSearchHttpMethod.test(command) ||
      webSearchBody.test(command) || webSearchShortBody.test(command)) return false;
  const urls = command.match(/\bhttps?:\/\/[^\s'"<>]+/gi);
  return urls != null && urls.some(value => {
    const host = /^https?:\/\/(?:[^/?#@]*@)?(\[[^\]]+\]|[^:/?#]+)/i.exec(value)?.[1]?.toLowerCase() ?? '';
    return host !== '' && host !== 'localhost' && !host.startsWith('127.');
  });
}

function normalizePath(value: string) {
  return value.trim().replace(/^\.\/+/, '').replace(/\\/g, '/');
}

function resolveReadPath(cwd: unknown, value: unknown) {
  if (typeof value !== 'string') return null;
  const normalized = normalizePath(value);
  if (!normalized) return null;
  const absoluteValue = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
  const joined = absoluteValue || typeof cwd !== 'string' || !cwd.trim()
    ? normalized : `${normalizePath(cwd)}/${normalized}`;
  const drive = /^([A-Za-z]):\//.exec(joined)?.[1] ?? '';
  const absolute = drive !== '' || joined.startsWith('/');
  const rest = drive ? joined.slice(3) : joined;
  const segments: string[] = [];
  for (const segment of rest.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (segments.length && segments.at(-1) !== '..') segments.pop();
      else if (!absolute) segments.push('..');
      continue;
    }
    segments.push(segment);
  }
  const prefix = drive ? `${drive}:/` : absolute ? '/' : '';
  return prefix + segments.join('/');
}

interface SkillPathInfo {
  skillId: string;
  pluginId: string | null;
  isSystem: boolean;
  isSkillDefinitionFile: boolean;
}

/** pNUK.F: recognise SKILL.md paths under `.codex/skills`, `.agents/skills`
 * and plugin caches. Only skill definition files trigger the skill glyphs. */
function skillPathInfo(path: string | null): SkillPathInfo | null {
  if (!path) return null;
  const segments = path.split('/').filter(Boolean);
  if (!segments.length) return null;
  const lower = segments.map(segment => segment.toLowerCase());
  const isDefinition = (relative: string[]) =>
    relative.length === 1 && relative[0]!.toLowerCase() === 'skill.md';
  for (let index = 0; index < segments.length; index++) {
    if ((lower[index] !== '.codex' && lower[index] !== '.agents') || lower[index + 1] !== 'skills') continue;
    const skillSegment = segments[index + 2];
    if (!skillSegment) return null;
    const skillLower = skillSegment.toLowerCase();
    const afterSkill = index + (skillLower === '_import' || skillLower === '.system' ? 3 : 2);
    const skillIndex = lower.at(-1) === 'skill.md' && segments.length - 2 >= afterSkill
      ? segments.length - 2 : afterSkill;
    const skillId = segments[skillIndex];
    if (!skillId) return null;
    const relative = segments.slice(skillIndex + 1);
    return {
      skillId,
      pluginId: null,
      isSystem: skillLower === '.system' && skillIndex === afterSkill,
      isSkillDefinitionFile: isDefinition(relative),
    };
  }
  for (let index = 0; index < segments.length; index++) {
    if (lower[index] !== 'plugins') continue;
    const cache = lower[index + 1] === 'cache';
    const pluginIndex = index + (cache ? 3 : 1);
    const pluginId = segments[pluginIndex];
    if (!pluginId) continue;
    const afterPlugin = pluginIndex + (cache ? 1 : 0);
    const skillsIndex = lower.findIndex((segment, position) => position > afterPlugin && segment === 'skills');
    const noSkills = skillsIndex < 0;
    const skillIndex = noSkills ? afterPlugin : skillsIndex + 1;
    const skillId = noSkills ? pluginId : segments[skillIndex] ?? null;
    const relative = segments.slice(skillIndex + 1);
    if (skillId && (!noSkills || isDefinition(relative))) {
      return { skillId, pluginId, isSystem: false, isSkillDefinitionFile: isDefinition(relative) };
    }
  }
  return null;
}

function isInternalKnowledge(info: SkillPathInfo | null) {
  return info?.isSkillDefinitionFile === true && info.isSystem && info.pluginId == null &&
    info.skillId === 'internal-knowledge';
}

function canParseCommandSemantics(item: AppServerItem) {
  if (!Array.isArray(item.commandActions) || item.commandActions.length === 0) return true;
  return item.commandActions.every(action => record(action).type === 'unknown');
}

function readIconForPath(cwd: unknown, targetPath: unknown): ActivityIconPair {
  const path = resolveReadPath(cwd, targetPath);
  const skill = skillPathInfo(path);
  if (skill?.isSkillDefinitionFile) {
    return isInternalKnowledge(skill)
      ? { original: 'readInternalKnowledge', alternate: 'internal-knowledge' }
      : { original: 'readSkill', alternate: 'reading' };
  }
  return { original: 'readFile', alternate: 'reading' };
}

function explorationIconForActions(actions: readonly Record<string, unknown>[], cwd: unknown): ActivityIconPair | undefined {
  if (actions.length === 0) return undefined;
  const types = actions.map(action => String(action.type ?? ''));
  if (!types.every(type => type === 'read' || type === 'search' || type === 'listFiles')) return undefined;
  if (actions.length === 1) {
    const only = actions[0]!;
    if (only.type === 'read') return readIconForPath(cwd, only.path ?? only.name);
    if (only.type === 'search') return { original: 'searchFiles', alternate: 'search' };
    return { original: 'listFiles', alternate: 'code-searching' };
  }
  if (types.includes('search')) return { original: 'searchFiles', alternate: 'search' };
  if (types.includes('read')) return { original: 'readFile', alternate: 'reading' };
  return { original: 'listFiles', alternate: 'code-searching' };
}

function commandActivity(item: AppServerItem, state: ActivityItemState, locale = 'en'): TranscriptActivityStatus {
  const action = commandAction(item);
  const running = state.running;
  const summary = typeof item.commandSummary === 'string' ? item.commandSummary.trim() : '';
  if (summary) {
    const ssh = typeof item.command === 'string' ? sshCommandDetails(item.command) : null;
    const label = ssh && !summary.toLowerCase().includes(ssh.host.toLowerCase()) ? `${summary} · ${ssh.host}` : summary;
    return { kind: 'tool-status', action: 'command', label, labelPriority: 'immediate', active: running };
  }
  if (action.type === 'read' && typeof action.name === 'string' && action.name) {
    return { kind: 'tool-status', action: 'command', label: (running ? 'Reading ' : 'Read ') + action.name,
      labelPriority: 'immediate', active: running };
  }
  if (action.type === 'listFiles') {
    const path = typeof action.path === 'string' && action.path ? ' in ' + action.path : '';
    return { kind: 'tool-status', action: 'command', label: (running ? 'Listing files' : 'Listed files') + path,
      labelPriority: 'immediate', active: running };
  }
  if (action.type === 'search') {
    const query = typeof action.query === 'string' && action.query ? action.query : 'files';
    const path = typeof action.path === 'string' && action.path ? ' in ' + action.path : '';
    return { kind: 'tool-status', action: 'command', label: (running ? 'Searching for ' : 'Searched for ') + query + path,
      labelPriority: 'immediate', active: running };
  }
  if (typeof item.command === 'string' && canParseCommandSemantics(item)) {
    const parsed = parseCommandSemantics(item.command);
    if (parsed) {
      const status = item.status === 'declined' || item.status === 'interrupted'
        ? item.status
        : running ? 'inProgress' : 'completed';
      return {
        kind: 'tool-status', action: 'command', label: formatCommandSemantics(parsed, { status, locale }),
        labelPriority: 'immediate', active: running,
      };
    }
  }
  return { kind: 'tool-status', action: 'command', label: running ? 'Running command' : 'Ran command',
    labelPriority: 'immediate', active: running };
}

function webSearchActivity(item: AppServerItem, state: ActivityItemState): TranscriptActivityStatus {
  const action = record(item.action);
  const running = state.running;
  const query = text(item.query) || text(action.query);
  let label: string;
  if (action.type === 'openPage') label = running ? 'Opening page' : 'Opened page';
  else if (action.type === 'findInPage') label = running ? 'Finding in page' : 'Searched within page';
  else label = (running ? 'Searching the web' : 'Searched the web') + (query ? ' for ' + query : '');
  return { kind: 'tool-status', action: 'webSearchActivity', label, labelKey: label,
    labelPriority: 'immediate', active: running };
}

function pythonActivity(item: AppServerItem, state: ActivityItemState): TranscriptActivityStatus {
  if (state.completed) return { kind: 'thinking' };
  const status = text(item.status) || (state.running ? 'running' : 'pending');
  const label = status === 'running' ? 'Analyzing' : status === 'failed' || status === 'error' ? 'Analysis errored' :
    status === 'completed' ? 'Analyzed' : 'Analysis paused';
  return { kind: 'tool-status', labelKey: `python:${status}`, action: state.running ? 'python' : undefined,
    labelPriority: state.running ? undefined : 'immediate', label, active: state.running };
}

/** Webview tool-icon strings (reasoning `metadata.tool_icons`) mapped to the
 * same `{ original, alternate }` pairs as the App's icon table. Entries the
 * App renders as plugin/app logos rather than activity glyphs stay unresolved.
 * At most two leading icons are shown, matching the webview's `slice(0, 2)`. */
const toolIconPairs = new Map<string, ActivityIconPair>([
  ['book-open', { original: 'memory', alternate: 'memory' }],
  ['/images/ecosystem/apps/personal_context/icon.png', { original: 'memory', alternate: 'memory' }],
  ['brush-stroke', { original: 'visualize', alternate: null }],
  ['code', { original: 'runCommand', alternate: 'code-thinking' }],
  ['run-command', { original: 'runCommand', alternate: 'code-thinking' }],
  ['code-searching', { original: 'searchFiles', alternate: 'search' }],
  ['computer', { original: 'useComputer', alternate: 'computer' }],
  ['edit-files', { original: 'editFiles', alternate: null }],
  ['globe', { original: 'searchWeb', alternate: 'web-search' }],
  ['list-files', { original: 'listFiles', alternate: 'code-searching' }],
  ['stop', { original: 'stopCommand', alternate: null }],
]);

export function activityIconsForToolIcons(toolIcons: unknown): ActivityIconPair[] {
  if (!Array.isArray(toolIcons)) return [];
  const pairs: ActivityIconPair[] = [];
  for (const value of toolIcons) {
    if (typeof value !== 'string') continue;
    const pair = toolIconPairs.get(value.trim());
    if (pair) pairs.push(pair);
    if (pairs.length === 2) break;
  }
  return pairs;
}

function mcpIcons(item: AppServerItem): ActivityIconPair | undefined {
  const source = record(record(item).source);
  const result = record(record(item).result);
  const meta = record(result._meta);
  const server = text(item.server);
  if (source.kind === 'browserUse' || server === 'browser' ||
      record(meta['codex/toolSurface']).kind === 'browserUse' || meta.browser_use != null) {
    return { original: 'useBrowser', alternate: 'computer' };
  }
  if (source.kind === 'computerUse' || server === 'computer-use') {
    return { original: 'useComputer', alternate: 'computer' };
  }
  if (server === 'codex') return { original: 'runCommand', alternate: 'code-thinking' };
  return undefined;
}

/** Derive the animated tool glyph pair from one raw item. The mapping follows
 * the webview icon table: commands inspect their parsed action, patches use the
 * edit glyph, web search and MCP sources pick their own static glyph and loop. */
export function activityIconsForItem(item: AppServerItem): ActivityIconPair | undefined {
  switch (item.type) {
    case 'commandExecution':
    case 'exec': {
      const actions = Array.isArray(item.commandActions) ? item.commandActions.map(record) : [];
      const actionIcon = explorationIconForActions(actions, item.cwd);
      if (actionIcon) return actionIcon;
      if (item.status === 'interrupted') return { original: 'stopCommand', alternate: null };
      if (typeof item.command === 'string') {
        const parsed = parseCommandSemantics(item.command);
        const semantic = parsed?.kind === 'ssh' ? parsed.inner : parsed;
        if (semantic?.kind === 'read') return readIconForPath(item.cwd, semantic.path);
        if (semantic?.kind === 'search') return { original: 'searchFiles', alternate: 'search' };
        if (semantic?.kind === 'listFiles') return { original: 'listFiles', alternate: 'code-searching' };
        if (semantic?.kind === 'explore') {
          if (semantic.actions.includes('search')) return { original: 'searchFiles', alternate: 'search' };
          if (semantic.actions.includes('read')) return { original: 'readFile', alternate: 'reading' };
          return { original: 'listFiles', alternate: 'code-searching' };
        }
        if (parsed?.kind === 'ssh' && parsed.innerCommand && isWebSearchCommand(parsed.innerCommand)) {
          return { original: 'searchWeb', alternate: 'web-search' };
        }
      }
      if (typeof item.command === 'string' && isWebSearchCommand(unwrapCommandWrapper(item.command))) {
        return { original: 'searchWeb', alternate: 'web-search' };
      }
      return { original: 'runCommand', alternate: 'code-thinking' };
    }
    case 'fileChange':
    case 'patch': {
      const visualization = item.visualizationActivities;
      const changes = Array.isArray(item.changes) ? item.changes : [];
      if (Array.isArray(visualization) && visualization.length > 0 && changes.length === 0) {
        return { original: 'visualize', alternate: null };
      }
      return { original: 'editFiles', alternate: null };
    }
    case 'webSearch':
    case 'web-search':
      return { original: 'webSearchActivity', alternate: 'search' };
    case 'mcpToolCall':
    case 'mcp-tool-call':
      return mcpIcons(item);
    case 'contextCompaction':
    case 'context-compaction':
      return { original: 'contextCompaction', alternate: null };
    default:
      return undefined;
  }
}

function toolActivity(item: AppServerItem, state: ActivityItemState, locale: string): TranscriptActivityStatus | undefined {
  const running = state.running;
  switch (item.type) {
    case 'commandExecution':
    case 'exec':
      return commandActivity(item, state, locale);
    case 'fileChange':
    case 'patch':
      return {
        kind: 'tool-status', action: 'fileChange',
        label: item.status === 'declined' ? 'Rejected file changes' : item.status === 'failed' ? 'File changes failed' :
          running ? 'Editing files' : 'Changed files',
        labelPriority: 'immediate', active: running,
      };
    case 'webSearch':
    case 'web-search':
      return webSearchActivity(item, state);
    case 'mcpToolCall':
    case 'mcp-tool-call': {
      if (state.commandRow) {
        return { kind: 'tool-status', action: 'command', label: running ? 'Running command' : 'Ran command',
          labelPriority: 'immediate', active: running };
      }
      const name = humanizeTool(item.tool || record(item.appContext).actionName || item.server);
      return { kind: 'tool-status', action: 'mcp', label: running ? 'Using ' + (name || 'a tool') : 'Used ' + (name || 'a tool'),
        active: running };
    }
    case 'dynamicToolCall':
    case 'dynamic-tool-call': {
      const name = humanizeTool(item.tool);
      return { kind: 'tool-status', action: 'dynamic', label: running ? 'Using ' + (name || 'a tool') : 'Used ' + (name || 'a tool'),
        active: running };
    }
    case 'collabAgentToolCall':
    case 'multi-agent-action':
    case 'subAgentActivity':
    case 'subagent-activity':
      return { kind: 'tool-status', action: 'subagent', label: running ? 'Working with subagent' : 'Subagent finished',
        active: running };
    case 'sleep': {
      const durationMs = typeof item.durationMs === 'number' && Number.isFinite(item.durationMs) ? item.durationMs : 0;
      const secs = Math.round(durationMs / 1000);
      const cron = typeof item.cronExpression === 'string' && item.cronExpression.trim() ? item.cronExpression.trim() : '';
      return {
        kind: 'tool-status',
        action: 'sleep',
        label: cron
          ? (running ? `Scheduling (${cron})` : `Scheduled (${cron})`)
          : secs > 0
            ? (running ? `Waiting ${secs}s` : `Waited ${secs}s`)
            : (running ? 'Waiting' : 'Waited'),
        labelPriority: 'immediate',
        active: running,
      };
    }
    case 'contextCompaction':
    case 'context-compaction':
      return running || !state.completed
        ? { kind: 'tool-status', action: 'compaction', label: 'Compacting conversation', labelPriority: 'immediate', active: true }
        : { kind: 'thinking' };
    case 'chatgpt-python-execution':
    case 'pythonExecution':
    case 'python-execution':
      return pythonActivity(item, state);
    default:
      return undefined;
  }
}

/** Derive the WSJu row activity for one raw tool item. */
export function activityForItem(item: AppServerItem, state: ActivityItemState, locale = 'en'): TranscriptActivityStatus | undefined {
  const status = toolActivity(item, state, locale);
  if (!status) return undefined;
  const icons = activityIconsForItem(item);
  return icons ? { ...status, icons } : status;
}

/** Consistent status wording for the transcript header and live row. Keeping
 * this in one place prevents the UI from flattening every tool state into
 * "Working". */
export function transcriptActivityLabel(status: unknown): string | undefined {
  const value = record(status);
  const label = text(value.label);
  if (label.trim()) return label;
  if (value.labelKey === 'starting' || value.kind === 'starting') return 'Starting';
  if (value.kind === 'thinking') return 'Thinking';
  if (value.kind === 'wait') return 'Working';
  const key = text(value.labelKey);
  if (key.startsWith('python:')) {
    const state = key.slice('python:'.length);
    if (state === 'running') return 'Analyzing';
    if (state === 'completed') return 'Analyzed';
    if (state === 'failed' || state === 'error') return 'Analysis errored';
    return 'Analysis paused';
  }
  if (value.action === 'webSearchActivity') return 'Searching the web';
  if (value.action === 'compaction') return 'Compacting conversation';
  if (value.action === 'command') return 'Running command';
  if (value.action === 'fileChange') return 'Editing files';
  if (value.kind === 'tool-status') return 'Using a tool';
  if (value.kind === 'live') return 'Working';
  return undefined;
}
