import { RpcError } from './codex.mjs';
import { nextGoalStatus } from '../public/state.mjs';

const statuses = new Set(['active', 'paused', 'blocked', 'usageLimited', 'budgetLimited', 'complete']);

export function goalReceipt(id, reply, mutating = false) {
  const goal = reply.result?.goal;
  if (!Object.hasOwn(reply.result || {}, 'goal') || goal !== null && (!goal || goal.threadId !== id || !statuses.has(goal.status))) {
    throw new RpcError('任务目标回执不完整，请重新核对。', { uncertain: mutating });
  }
  return { goal, goalEventCursor: reply.eventCursor };
}

export async function readTaskGoal(connection, id) {
  try { return goalReceipt(id, await connection.requestWithCursor('thread/goal/get', { threadId: id })); }
  catch (cause) {
    if (cause instanceof RpcError && cause.code === -32601) return { goal: null, goalEventCursor: connection.eventCursor };
    throw cause;
  }
}

export function validateGoalAction(body) {
  const expected = body?.expectedGoal;
  if (!['active', 'paused'].includes(body?.status) || !expected || typeof expected !== 'object' || Array.isArray(expected)
    || Object.keys(expected).some(key => !['objective', 'status', 'createdAt'].includes(key))
    || typeof expected.objective !== 'string' || !expected.objective.trim() || !Number.isFinite(expected.createdAt)
    || nextGoalStatus(expected.status) !== body.status) throw new RpcError('目标操作参数无效。', { status: 400 });
}

export async function setTaskGoalStatus(connection, id, body, prepare = async () => {}) {
  validateGoalAction(body);
  const socket = connection.socket;
  const connected = () => {
    if (!connection.connected || connection.socket !== socket) throw new RpcError('连接已变化，请重新核对目标状态。', { status: 409 });
  };
  const current = async () => {
    connected();
    const result = await readTaskGoal(connection, id), goal = result.goal;
    if (!goal || goal.objective !== body.expectedGoal.objective || goal.createdAt !== body.expectedGoal.createdAt
      || goal.status !== body.status && goal.status !== body.expectedGoal.status) {
      throw new RpcError('任务目标已变化，请刷新后再操作。', { status: 409 });
    }
    return result;
  };
  const before = await current();
  if (before.goal.status === body.status) return before;
  await prepare();
  const after = await current();
  if (after.goal.status === body.status) return after;
  connected();
  const result = goalReceipt(id, await connection.requestWithCursor('thread/goal/set', { threadId: id, status: body.status, origin: 'user' }, { mutating: true }), true);
  if (result.goal?.status !== body.status || result.goal.objective !== body.expectedGoal.objective
    || result.goal.createdAt !== body.expectedGoal.createdAt) throw new RpcError('目标更新结果待确认，请核对目标状态。', { uncertain: true });
  return result;
}
