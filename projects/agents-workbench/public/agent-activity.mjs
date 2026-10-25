import { isRunning } from './state.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Native t0n: an agent path describes its display name, not its whole ancestry.
export function agentDisplayName(path) {
  const leaf = path?.split('/').map(part => part.trim()).filter(part => part && part !== 'root').at(-1);
  if (!leaf) return null;
  const text = leaf.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : null;
}

export function agentNames(items) {
  const names = new Map();
  for (const item of items) {
    if (item.type === 'subAgentActivity') {
      const name = agentDisplayName(item.agentPath);
      if (name) names.set(item.agentThreadId, { name });
    }
  }
  // Hydrated native identity takes precedence over activity-path fallbacks.
  for (const item of items) {
    for (const receiver of item.receiverThreads || []) {
      const thread = receiver.thread;
      const source = thread?.source?.subAgent?.thread_spawn;
      const name = thread?.agentNickname?.trim() || source?.agent_nickname?.trim();
      const role = thread?.agentRole?.trim() || source?.agent_role?.trim();
      if (name) names.set(receiver.threadId, { name, role: role && role !== 'default' ? role : null });
    }
  }
  return names;
}

const verbs = {
  spawnAgent: ['正在创建', '已创建', '创建失败'],
  sendInput: ['正在发送消息给', '已发送消息给', '发送消息失败'],
  sendMessage: ['正在发送消息给', '已发送消息给', '发送消息失败'],
  followupTask: ['正在发送消息给', '已发送消息给', '发送消息失败'],
  wait: ['正在等待', '已等待', '等待失败'],
  resumeAgent: ['正在恢复', '已恢复', '恢复失败'],
  closeAgent: ['正在关闭', '已关闭', '关闭失败'],
  interruptAgent: ['正在中断', '已中断', '中断失败'],
  listAgents: ['正在列出', '已列出', '列出失败'],
};
const states = { pendingInit: '等待启动', running: '进行中', completed: '已完成', interrupted: '已停止', shutdown: '已关闭', errored: '出错', notFound: '未找到' };

// aT/lT: count each receiver once, including ids first seen in the result map.
export function agentActionIds(item) {
  return [...new Set([...(item.receiverThreadIds || []), ...(item.receiverThreads || []).map(receiver => receiver.threadId),
    ...Object.keys(item.agentsStates || {})])].sort();
}

export function agentActionPresentation(item, turnStatus, names = new Map()) {
  const status = item.status === 'inProgress' && turnStatus === 'interrupted' ? 'interrupted' : item.status;
  const [active, completed, failed] = verbs[item.tool] || ['正在操作', '已操作', '操作失败'];
  const verb = status === 'interrupted' ? '已中断' : status === 'failed' ? failed : status === 'completed' ? completed : active;
  const ids = agentActionIds(item), prompt = item.prompt?.trim() ? item.prompt : '';
  const rows = ids.filter(id => names.has(id)).map(id => {
    const { name, role } = names.get(id), agent = `${name}${role ? ` (${role})` : ''}`;
    const inlinePrompt = Boolean(prompt && (item.tool === 'spawnAgent' && status === 'completed'
      || ['sendInput', 'sendMessage', 'followupTask'].includes(item.tool)));
    const state = item.agentsStates?.[id];
    const suffix = state && !['closeAgent', 'resumeAgent'].includes(item.tool)
      ? `（${states[state.status] || state.status}${state.message?.trim() ? `：${state.message}` : ''}）` : '';
    return { key: id, text: inlinePrompt ? `${verb} ${agent}${item.tool === 'spawnAgent' ? '，指令：' : '：'}` : `${verb} ${agent}${suffix}`,
      prompt: inlinePrompt ? prompt : '' };
  });
  if (!rows.length) rows.push({ key: 'generic', text: `${verb} Agent`, prompt: '' });
  if (prompt && !rows.some(row => row.prompt)) rows.push({ key: 'input', text: `输入：${prompt}`, prompt: '' });
  return { label: `${verb} ${ids.length || 1} 个 Agent`, rows, running: status === 'inProgress' && isRunning(turnStatus) };
}

export function createAgentActivity(type, { holdViewport = () => {} } = {}) {
  const element = node(type === 'subAgentActivity' ? 'div' : 'details', type === 'subAgentActivity' ? 'subagent-activity' : 'agent-action');
  const icon = node('span', 'agent-activity-icon'); icon.setAttribute('aria-hidden', 'true');
  if (type === 'subAgentActivity') {
    const label = node('span', 'subagent-activity-label'); element.append(icon, label);
    return { element, update(item) {
      const name = agentDisplayName(item.agentPath);
      label.textContent = item.kind === 'interacted' ? name ? `已向 ${name} 发送消息` : '已向父 Agent 发送消息'
        : `${name || 'Agent'}${{ started: ' 开始工作', completed: ' 已完成', interrupted: ' 已停止' }[item.kind] || ' 已更新'}`;
      element.title = label.textContent;
      element.dataset.kind = item.kind;
    } };
  }
  const summary = node('summary', 'agent-action-summary'), body = node('div', 'agent-action-body');
  const status = node('span', 'reasoning-label agent-action-label'), label = node('span', ''), shimmer = node('span', 'reasoning-shimmer'), highlight = node('span', 'reasoning-highlight');
  shimmer.setAttribute('aria-hidden', 'true'); shimmer.append(highlight); status.append(label, shimmer); summary.append(icon, status);
  summary.addEventListener('click', holdViewport); element.append(summary, body);
  let rows = new Map();
  function makeRow(model) {
    const row = node('div', 'agent-action-row'), text = node('span', 'agent-action-text'); row.append(text);
    const prompt = node('button', 'agent-action-prompt'); prompt.type = 'button';
    prompt.setAttribute('aria-expanded', 'false'); prompt.setAttribute('aria-label', '展开 Agent 指令');
    prompt.addEventListener('click', () => {
      holdViewport();
      const expanded = prompt.getAttribute('aria-expanded') !== 'true';
      prompt.setAttribute('aria-expanded', String(expanded));
      prompt.setAttribute('aria-label', expanded ? '收起 Agent 指令' : '展开 Agent 指令');
      row.classList.toggle('is-expanded', expanded);
    });
    return { element: row, text, prompt, model };
  }
  return { element, update(item, turnStatus, names, blocked = false) {
    const model = agentActionPresentation(item, turnStatus, names);
    label.textContent = model.label; highlight.textContent = model.label; summary.title = model.label;
    summary.setAttribute('aria-label', model.label); element.classList.toggle('is-running', model.running && !blocked);
    const next = new Map();
    for (const [index, row] of model.rows.entries()) {
      const view = rows.get(row.key) || makeRow(row);
      if (view.model.prompt !== row.prompt) {
        view.prompt.setAttribute('aria-expanded', 'false'); view.prompt.setAttribute('aria-label', '展开 Agent 指令');
        view.element.classList.toggle('is-expanded', false);
      }
      view.text.textContent = row.text;
      view.prompt.textContent = row.prompt; view.prompt.title = row.prompt;
      if (row.prompt && view.prompt.parentElement !== view.element) view.element.append(view.prompt);
      if (!row.prompt) view.prompt.remove();
      view.model = row;
      if (body.children[index] !== view.element) body.insertBefore(view.element, body.children[index] || null);
      next.set(row.key, view);
    }
    for (const [key, row] of rows) if (!next.has(key)) row.element.remove();
    rows = next;
  } };
}
