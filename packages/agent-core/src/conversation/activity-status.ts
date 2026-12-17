import type { AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';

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
  | 'memory';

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

function commandActivity(item: AppServerItem, state: ActivityItemState): TranscriptActivityStatus {
  const action = commandAction(item);
  const running = state.running;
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
  const label = status === 'running' ? 'Running Python' : status === 'failed' ? 'Python failed' :
    status === 'cancelled' || status === 'interrupted' ? 'Stopped Python' :
    status === 'completed' ? 'Completed Python' : 'Starting Python';
  return { kind: 'tool-status', labelKey: `python:${status}`, action: state.running ? 'python' : undefined,
    labelPriority: state.running ? undefined : 'immediate', label, active: state.running };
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
      if (item.status === 'interrupted') return { original: 'stopCommand', alternate: null };
      const action = commandAction(item);
      if (action.type === 'read') return { original: 'readFile', alternate: 'reading' };
      if (action.type === 'listFiles') return { original: 'listFiles', alternate: 'code-searching' };
      if (action.type === 'search') return { original: 'searchFiles', alternate: 'search' };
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

function toolActivity(item: AppServerItem, state: ActivityItemState): TranscriptActivityStatus | undefined {
  const running = state.running;
  switch (item.type) {
    case 'commandExecution':
    case 'exec':
      return commandActivity(item, state);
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
export function activityForItem(item: AppServerItem, state: ActivityItemState): TranscriptActivityStatus | undefined {
  const status = toolActivity(item, state);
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
    if (state === 'running') return 'Running Python';
    if (state === 'completed') return 'Completed Python';
    if (state === 'failed') return 'Python failed';
    if (state === 'cancelled' || state === 'interrupted') return 'Stopped Python';
    return 'Starting Python';
  }
  if (value.action === 'webSearchActivity') return 'Searching the web';
  if (value.action === 'compaction') return 'Compacting conversation';
  if (value.action === 'command') return 'Running command';
  if (value.action === 'fileChange') return 'Editing files';
  if (value.kind === 'tool-status') return 'Using a tool';
  if (value.kind === 'live') return 'Working';
  return undefined;
}
