import { isRunning, itemText } from './state.mjs';

const toolTypes = new Set(['commandExecution', 'fileChange', 'mcpToolCall', 'dynamicToolCall', 'functionCallOutput', 'webSearch']);
const terminalStatuses = new Set(['completed', 'interrupted', 'failed']);
const independentMessage = item => item.delivery === 'async' || item.requestUserInputAsync != null;
const complete = item => item._complete || item.completedAtMs != null || ['completed', 'succeeded', 'failed', 'declined'].includes(item.status);

// Match the ordinary Codex transcript: opening user messages, work activity,
// a separate assistant response, and messages delivered after that response.
// A completed message fragment does not finish its containing turn.
export function turnPresentation(turn, blocked = false) {
  const items = turn.order.map(id => turn.items.get(id)).filter(Boolean);
  const running = isRunning(turn.status);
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
  const plans = items.slice(opening).filter(item => item.type === 'plan');
  const post = assistant ? items.slice(assistantIndex + 1).filter(item => item.type === 'userMessage') : [];
  const separate = new Set([...users, ...plans, ...post, assistant]);
  const activity = items.filter(item => !separate.has(item));
  const pendingTools = running && activity.some(item => toolTypes.has(item.type) && !complete(item));
  const last = items.findLast(item => !['userMessage', 'hookPrompt', 'steeringUserMessage', 'steered'].includes(item.type));
  const reasoningId = running && last?.type === 'reasoning' && !complete(last) ? last.id : null;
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
  return { users, plans, activity, units, assistant, post, copyIds, reasoningId,
    collapseActivity: finalStarted && turn.status !== 'interrupted' && !pendingTools,
    showThinking: running && !blocked && !pendingTools && !reasoningId && !finalStarted
      && !(normalMessage(last) && !complete(last) && itemText(last).trim()),
  };
}

export function toolGroupLabel(items, running) {
  if (items.length === 1) return null;
  const counts = new Map();
  const names = { commandExecution: '个命令', fileChange: '次文件修改', mcpToolCall: '次工具调用',
    dynamicToolCall: '次工具调用', functionCallOutput: '条工具结果', webSearch: '次搜索' };
  for (const item of items) {
    const name = names[item.type];
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const pending = running && items.some(item => !complete(item));
  const failed = items.some(item => item.status === 'failed' || item.success === false || item.exitCode > 0);
  return `${pending ? '正在执行' : '已执行'} ${[...counts].map(([name, count]) => `${count} ${name}`).join('、')}${failed ? ' · 有失败' : ''}`;
}
