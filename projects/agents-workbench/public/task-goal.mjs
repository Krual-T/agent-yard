import { nextGoalStatus } from './state.mjs';

const KEY = 'agents:goal-actions';
const labels = { active: '目标进行中', paused: '目标已暂停', blocked: '目标受阻', usageLimited: '使用受限', budgetLimited: '目标预算已用完', complete: '目标已达成' };
const validGoal = (goal, id) => goal && goal.threadId === id && Object.hasOwn(labels, goal.status)
  && typeof goal.objective === 'string' && Boolean(goal.objective.trim()) && Number.isFinite(goal.createdAt);

export function createGoalControl({ $, api, context, apply, onChange, afterMutation, storage = globalThis.sessionStorage }) {
  const entries = new Map(), errors = new Map();
  try {
    const saved = JSON.parse(storage?.getItem(KEY) || '[]');
    if (Array.isArray(saved)) for (const entry of saved) {
      if (typeof entry?.threadId === 'string' && entry.threadId && ['active', 'paused'].includes(entry.status)
        && typeof entry.expectedGoal?.objective === 'string' && Number.isFinite(entry.expectedGoal.createdAt)
        && nextGoalStatus(entry.expectedGoal.status) === entry.status) entries.set(entry.threadId, { ...entry, phase: 'unknown' });
    }
  } catch { /* The current page remains usable without session storage. */ }
  const endpoint = id => `/api/threads/${encodeURIComponent(id)}/goal`;
  function persist() {
    try { storage?.setItem(KEY, JSON.stringify([...entries.values()].map(({ threadId, status, expectedGoal }) => ({ threadId, status, expectedGoal })))); } catch {}
  }
  function render() {
    const c = context(), entry = entries.get(c.threadId), goal = c.state?.goal;
    const readError = c.state?.goalReadError, error = errors.get(c.threadId);
    $('task-goal').hidden = !c.threadId || !goal && !entry && !readError;
    $('goal-status').textContent = labels[goal?.status] || '任务目标';
    $('goal-objective').textContent = goal?.objective || entry?.expectedGoal.objective || '';
    $('goal-objective').title = $('goal-objective').textContent;
    const used = Number.isFinite(goal?.tokensUsed) && goal.tokensUsed >= 0 ? goal.tokensUsed.toLocaleString('zh-CN') : '';
    $('goal-usage').textContent = used ? `${used}${Number.isFinite(goal.tokenBudget) ? ` / ${goal.tokenBudget.toLocaleString('zh-CN')}` : ''} tokens` : '';
    const action = entry?.phase === 'sending' ? entry.status : nextGoalStatus(goal?.status), pausing = action === 'paused';
    const label = pausing ? '暂停目标' : '继续目标';
    $('goal-toggle').hidden = !action;
    $('goal-toggle').disabled = !c.supported || !c.connected || c.loading || c.busy || c.archived || !validGoal(goal, c.threadId) || Boolean(entry) || Boolean(readError);
    $('goal-toggle').setAttribute('aria-label', label);
    $('goal-toggle').setAttribute('aria-busy', String(entry?.phase === 'sending'));
    $('goal-toggle').title = !c.supported ? '更新工作台服务后可操作目标' : pausing ? '暂停目标，当前回合会继续完成' : '继续目标，空闲时持续执行';
    $('goal-pause-icon').hidden = !pausing || entry?.phase === 'sending';
    $('goal-resume-icon').hidden = pausing || entry?.phase === 'sending';
    $('goal-spinner').hidden = entry?.phase !== 'sending';
    $('goal-feedback').hidden = !entry && !error && !readError;
    $('goal-message').textContent = entry?.checking ? '正在核对目标状态…' : entry?.phase === 'sending' ? pausing ? '正在暂停目标…' : '正在继续目标…'
      : entry ? error || '目标操作结果待确认，请核对后再操作。' : error || (readError ? `目标读取失败：${readError}` : '');
    $('check-goal').hidden = !readError && !error && entry?.phase !== 'unknown';
    $('check-goal').disabled = !c.supported || !c.connected || c.loading || c.busy || Boolean(entry?.checking);
  }
  function changed() { persist(); render(); onChange?.(); }
  function receipt(id, result) {
    if (!Object.hasOwn(result || {}, 'goal') || result.goal !== null && !validGoal(result.goal, id)
      || !Number.isFinite(result.goalEventCursor)) throw Object.assign(new Error('目标回执不完整'), { uncertain: true });
    return result;
  }
  async function check() {
    const c = context(), id = c.threadId, entry = entries.get(id);
    if (!id || !c.connected || !c.supported || c.loading || c.busy || entry?.checking || entry?.phase === 'sending') return;
    if (entry) entry.checking = true;
    render();
    try {
      const result = receipt(id, await api(endpoint(id)));
      if (entries.get(id) !== entry) return;
      apply(id, result);
      entries.delete(id); errors.delete(id);
    } catch (error) { if (entries.get(id) === entry) errors.set(id, `目标核对失败：${error.message}`); }
    finally { if (entry) entry.checking = false; changed(); }
  }
  async function change() {
    const c = context(), goal = c.state?.goal, status = nextGoalStatus(goal?.status);
    if (!status || !validGoal(goal, c.threadId) || !c.supported || !c.connected || c.loading || c.busy || c.archived || c.state?.goalReadError || entries.has(c.threadId)) return;
    const entry = { threadId: c.threadId, status, expectedGoal: { objective: goal.objective, createdAt: goal.createdAt, status: goal.status }, phase: 'sending' };
    entries.set(entry.threadId, entry); errors.delete(entry.threadId); changed();
    try {
      const result = receipt(entry.threadId, await api(endpoint(entry.threadId), { body: { status, expectedGoal: entry.expectedGoal } }));
      if (result.goal?.status !== status || result.goal.objective !== entry.expectedGoal.objective || result.goal.createdAt !== entry.expectedGoal.createdAt) {
        throw Object.assign(new Error('目标更新结果待确认'), { uncertain: true });
      }
      apply(entry.threadId, result); entries.delete(entry.threadId);
    } catch (error) {
      if (error.uncertain) entry.phase = 'unknown';
      else { entries.delete(entry.threadId); errors.set(entry.threadId, `目标更新失败：${error.message}`); }
    } finally { changed(); afterMutation?.(entry.threadId); }
  }
  $('goal-toggle').addEventListener('click', change);
  $('check-goal').addEventListener('click', check);
  return { render, change, check, pending: id => entries.get(id) };
}
