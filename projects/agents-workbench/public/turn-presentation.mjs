import { isRunning, itemText } from './state.mjs';
import { fileChanges, fileChangeStatus } from './file-changes.mjs';
import { contextCompactionStatus } from './context-compaction.mjs';

const toolTypes = new Set(['commandExecution', 'fileChange', 'mcpToolCall', 'dynamicToolCall', 'functionCallOutput', 'webSearch']);
const terminalStatuses = new Set(['completed', 'interrupted', 'failed']);
const independentMessage = item => item.delivery === 'async' || item.requestUserInputAsync != null;
const complete = item => ['commandExecution', 'collabAgentToolCall'].includes(item.type) && isRunning(item.status) ? false
  : item.type === 'webSearch' && typeof item.completed === 'boolean' ? item.completed
  : item._complete || item.completedAtMs != null || ['completed', 'succeeded', 'failed', 'declined', 'interrupted'].includes(item.status);

// Match the ordinary Codex transcript: opening user messages, work activity,
// a separate assistant response, and messages delivered after that response.
// A completed message fragment does not finish its containing turn.
export function turnPresentation(turn, blocked = false) {
  const sourceItems = turn.order.map(id => turn.items.get(id)).filter(Boolean);
  const running = isRunning(turn.status);
  const last = sourceItems.findLast(item => !['userMessage', 'hookPrompt', 'steeringUserMessage', 'steered'].includes(item.type));
  // Native web searches have no per-item running status. Their position in the
  // turn decides completion, including when a later reasoning item arrives.
  const searchRunningId = running && last?.type === 'webSearch' ? last.id : null;
  const items = sourceItems.filter(item => (item.type !== 'webSearch' || item.query?.trim())
    && (item.type !== 'fileChange' || item.changes?.length))
    .map(item => item.type === 'webSearch' ? { ...item, completed: item.id !== searchRunningId } : item);
  let opening = 0;
  while (items[opening]?.type === 'userMessage') opening++;
  const candidates = items.slice(opening).filter(item => item.type !== 'plan');
  let index = candidates.length - 1;
  let assistant = candidates[index];
  const normalMessage = item => item?.type === 'agentMessage' && !independentMessage(item);
  if (!normalMessage(assistant)) {
    while (index >= 0) {
      const item = candidates[index];
      if (!(item.type === 'reasoning' && (!running || complete(item))
        || item.type === 'subAgentActivity'
        || turn.status === 'completed' && ['commandExecution', 'dynamicToolCall'].includes(item.type) && complete(item))) break;
      index--;
    }
    assistant = candidates[index];
    if (!normalMessage(assistant) || assistant.phase !== 'final_answer') assistant = null;
  }
  const assistantIndex = assistant ? items.indexOf(assistant) : -1;
  const users = items.slice(0, opening);
  const planItems = items.slice(opening).filter(item => item.type === 'plan');
  const plans = planItems.length ? [planItems.at(-1)] : [];
  const post = assistant ? items.slice(assistantIndex + 1).filter(item => item.type === 'userMessage') : [];
  const separate = new Set([...users, ...planItems, ...post, assistant]);
  const reasoning = items.filter(item => item.type === 'reasoning');
  const activity = items.filter(item => !separate.has(item) && item.type !== 'reasoning');
  const pendingTools = running && activity.some(item => item.type === 'contextCompaction'
    ? contextCompactionStatus(item, turn.status) === 'inProgress'
    : (toolTypes.has(item.type) || item.type === 'collabAgentToolCall') && !complete(item));
  const finalStarted = assistant != null && (assistant.phase === 'final_answer'
    || terminalStatuses.has(turn.status) && assistant.phase !== 'commentary') && Boolean(itemText(assistant).trim() || complete(assistant));
  const copyIds = new Set(items.filter(item => item.type === 'agentMessage' && independentMessage(item) && complete(item)).map(item => item.id));
  if (assistant && terminalStatuses.has(turn.status)) copyIds.add(assistant.id);

  const units = [];
  for (const item of activity) {
    const previous = units.at(-1);
    if (toolTypes.has(item.type)) {
      if (previous?.kind === 'tools') previous.items.push(item);
      else units.push({ kind: 'tools', key: item.id, items: [item] });
    } else units.push({ kind: 'item', key: item.id, items: [item] });
  }
  let latest = units.at(-1);
  // A trailing assistant message is displayed after the activity section.
  if (assistant && itemText(assistant).trim() && assistantIndex > items.indexOf(latest?.items.at(-1))) latest = null;
  const headerRunning = running && !blocked && !finalStarted
    && !(normalMessage(last) && !complete(last) && itemText(last).trim());
  for (const unit of units) {
    if (unit.kind !== 'tools') continue;
    unit.state = { kind: 'summary' };
    if (unit !== latest || !headerRunning) continue;
    // Exploration keeps its current read/search/list label between calls.
    // Ordinary completed tools hand the same header over to thinking.
    let active = null;
    for (let index = unit.items.length - 1; index >= 0; index--) {
      const item = unit.items[index];
      if (item.type !== 'commandExecution' || !['read', 'search', 'listFiles'].includes(commandActions(item).at(-1).type)) break;
      active ??= item;
      if (!complete(item)) { active = item; break; }
    }
    active ??= unit.items.findLast(item => !complete(item) && !['interrupted', 'declined'].includes(item.status));
    unit.state = active ? { kind: 'active', item: active } : { kind: 'thinking' };
  }
  for (const unit of units) {
    if (unit.kind !== 'tools') continue;
    const item = unit.items[0];
    // Native Ye/Q: a single finished tool has its own activity row.
    unit.standalone = unit.state.kind === 'summary' && unit.items.length === 1
      && (complete(item) || item.status === 'interrupted' || item.type === 'commandExecution' && turn.status === 'interrupted')
      && (item.type !== 'fileChange' || fileChanges(item).length === 1)
      && (item.type !== 'commandExecution' || commandActions(item).length === 1);
  }
  return { users, plans, activity, units, assistant, post, copyIds, reasoning, searchRunningId,
    collapseActivity: finalStarted && turn.status !== 'interrupted' && !pendingTools
      && !(activity.length === 1 && activity[0].type === 'contextCompaction'),
    showThinking: headerRunning && !pendingTools && latest?.kind !== 'tools',
  };
}

export function toolGroupLabel(items, activeItem = null, turnStatus) {
  const failed = items.some(item => item.status === 'failed' || item.success === false || item.exitCode > 0);
  if (activeItem) {
    const label = activeItem.type === 'commandExecution' ? commandLabel(activeItem, '正在')
      : activeItem.type === 'webSearch' ? webSearchLabel(activeItem, true)
      : activeItem.type === 'fileChange' ? '正在修改文件'
      : `正在调用 ${activeItem.tool || activeItem.name || activeItem.server || '工具'}`;
    return `${label}${failed ? ' · 有失败' : ''}`;
  }
  const counts = new Map();
  const readPaths = new Set();
  const changedPaths = new Set();
  const stoppedCreations = new Set();
  const add = type => counts.set(type, (counts.get(type) || 0) + 1);
  for (const item of items) {
    if (item.type === 'fileChange') {
      for (const change of fileChanges(item)) {
        const key = JSON.stringify([change.kind?.type || 'update', change.path]);
        if (!changedPaths.has(key)) { changedPaths.add(key); add('fileChange'); }
        if (change.kind?.type === 'add' && fileChangeStatus(item, turnStatus) === 'stopped') stoppedCreations.add(change.path);
      }
      continue;
    }
    if (item.type !== 'commandExecution') { add(['mcpToolCall', 'dynamicToolCall'].includes(item.type) ? 'toolCall' : item.type); continue; }
    for (const action of commandActions(item)) {
      if (action.type === 'read') {
        const path = readPath(action, item.cwd);
        if (readPaths.has(path)) continue;
        readPaths.add(path);
      }
      add(action.type);
    }
  }
  if (stoppedCreations.size) {
    counts.set('fileChange', counts.get('fileChange') - stoppedCreations.size);
    counts.set('stoppedFileCreation', stoppedCreations.size);
  }
  const names = { read: ['读取', '个文件'], search: ['搜索', '次'], listFiles: ['列出', '个目录'], unknown: ['执行', '个命令'],
    fileChange: ['修改', '个文件'], toolCall: ['调用', '次工具'],
    stoppedFileCreation: ['停止创建', '个文件'],
    functionCallOutput: ['接收', '条工具结果'], webSearch: ['搜索网页', '次'] };
  const parts = [...counts].filter(([, count]) => count > 0).map(([type, count]) => {
    if (type === 'webSearch') return '搜索网页';
    const [verb, unit] = names[type];
    return `${verb} ${count} ${unit}`;
  });
  return `${items.every(complete) ? '已' : ''}${parts.join('、')}${failed ? ' · 有失败' : ''}`;
}

// Keep search, open-page and find-in-page descriptions aligned with native
// tO/nO/rO/iO. URLs and patterns are plain transcript text, not fetched here.
export function webSearchLabel(item, running) {
  const action = item.action;
  let detail = '';
  if (action?.type === 'search') {
    const query = action.query?.trim() || action.queries?.map(query => query.trim()).find(Boolean) || '';
    const domains = [];
    const text = query.replace(/\bsite:([^\s]+)/giu, (token, site) => {
      try {
        const domain = new URL(`https://${site}`).hostname.replace(/^www\./u, '');
        if (!domains.includes(domain)) domains.push(domain);
        return '';
      } catch { return token; }
    });
    const plain = text.replace(/\bOR\b/gu, ' ').replace(/\s+/gu, ' ').trim();
    detail = domains.length && plain ? `${plain} | ${domains.join(' · ')}` : query;
    if (!action.query?.trim() && action.queries?.length > 1 && query) detail += ' ...';
  } else if (action?.type === 'openPage') detail = action.url ?? '';
  else if (action?.type === 'findInPage') detail = action.pattern && action.url ? `'${action.pattern}' in ${action.url}`
    : action.pattern ? `'${action.pattern}'` : action.url ?? '';
  detail = (detail.trim() || item.query || '').trim();
  return `${running ? '正在' : '已'}搜索网页${detail ? `：${detail}` : ''}`;
}

// The app-server supplies the parsed actions, including compound commands.
// Keep unknown commands intact instead of guessing their meaning from shell text.
export function commandActions(item) {
  if (item.status === 'declined' || !item.commandActions?.length) return [{ type: 'unknown', command: item.command || '' }];
  return item.commandActions.map(action => ['read', 'search', 'listFiles', 'unknown'].includes(action.type)
    ? action : { type: 'unknown', command: action.command || item.command || '' });
}

function readPath(action, cwd) {
  const path = action.path || action.name || action.command;
  const parts = `${path.startsWith('/') ? '' : `${cwd || ''}/`}${path}`.split('/');
  const normalized = [];
  for (const part of parts) {
    if (part === '..' && normalized.length && normalized.at(-1) !== '..') normalized.pop();
    else if (part && part !== '.') normalized.push(part);
  }
  return normalized.join('/');
}

export function commandActivityLabel(item, running) {
  const pending = running && !complete(item) && item.status !== 'interrupted' && item.status !== 'declined';
  const stopped = item.status === 'interrupted' || !running && !complete(item);
  const prefix = item.status === 'declined' ? '已拒绝' : stopped ? '已停止' : pending ? '正在' : '已';
  return commandLabel(item, prefix);
}

function commandLabel(item, prefix) {
  return commandActions(item).map(action => {
    const path = action.path || '';
    if (action.type === 'read') return `${prefix}读取 ${action.name || path.split('/').at(-1) || '文件'}`;
    if (action.type === 'listFiles') return `${prefix}列出${path ? ` ${path}` : '目录文件'}`;
    if (action.type === 'search') return `${prefix}搜索${action.query ? ` ${action.query}` : '文件'}${path ? `（${path}）` : ''}`;
    const command = (action.command || '').split('\n')[0].trim();
    return `${prefix}执行${command ? ` ${command}` : '命令'}`;
  }).join('、');
}
