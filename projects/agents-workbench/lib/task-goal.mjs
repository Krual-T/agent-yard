import { RpcError } from './codex.mjs';
import { nextGoalStatus } from '../public/state.mjs';
import { mkdir, writeFile, realpath, rm } from 'node:fs/promises';
import { join, dirname, basename } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readLocalResource } from './local-resources.mjs';

const statuses = new Set(['active', 'paused', 'blocked', 'usageLimited', 'budgetLimited', 'complete']);
const prefix = 'Read the Codex goal objective file at ', suffix = ' before continuing.';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sameGoal = (goal, expected) => goal === null && expected === null || Boolean(goal && expected
  && goal.objective === expected.objective && goal.createdAt === expected.createdAt && goal.status === expected.status);
const validExpected = expected => expected && typeof expected === 'object' && !Array.isArray(expected)
  && Object.keys(expected).every(key => ['objective', 'status', 'createdAt'].includes(key))
  && typeof expected.objective === 'string' && Boolean(expected.objective.trim()) && Number.isFinite(expected.createdAt) && statuses.has(expected.status);

export async function readGoalObjective(goal, codexHome) {
  const objective = goal?.objective;
  if (typeof objective !== 'string' || !objective.startsWith(prefix) || !objective.endsWith(suffix)) return objective ?? '';
  const path = objective.slice(prefix.length, -suffix.length), id = basename(dirname(path));
  if (!uuid.test(id) || path !== join(codexHome, 'attachments', id, 'goal-objective.md')) return objective;
  const root = await realpath(join(codexHome, 'attachments'));
  if (await realpath(dirname(path)) !== join(root, id)) throw new RpcError('目标正文目录已变化，请在 Codex 中核对。', { status: 409 });
  try {
    return (await readLocalResource({ canonical: join(root, id, 'goal-objective.md'), limit: 1024 * 1024 })).toString('utf8');
  } catch (cause) {
    if (cause.resourceCode) throw new RpcError('目标正文无法读取，请在 Codex 中核对。', { status: cause.resourceCode === 'too-large' ? 413 : 409 });
    throw cause;
  }
}

async function materializeObjective(objective, codexHome) {
  if (Array.from(objective).length <= 4000) return { objective };
  const directory = join(codexHome, 'attachments', randomUUID()), path = join(directory, 'goal-objective.md');
  const reference = prefix + path + suffix;
  if (Array.from(reference).length > 4000) throw new RpcError('目标附件路径过长。', { status: 400 });
  await mkdir(directory, { recursive: true, mode: 0o700 });
  try { await writeFile(path, objective, { flag: 'wx', mode: 0o600 }); }
  catch (cause) { await rm(directory, { recursive: true, force: true }); throw cause; }
  return { objective: reference, directory };
}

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
  const valid = body?.action === 'set' ? (expected === null || validExpected(expected))
    && typeof body.objective === 'string' && Boolean(body.objective.trim()) && body.objective.length <= 64000 && body.status === undefined && (body.mode === undefined || body.mode === 'default')
    : body?.action === 'clear' ? validExpected(expected) && body.objective === undefined && body.status === undefined && body.mode === undefined
      : body?.action === undefined && body?.objective === undefined && body?.mode === undefined && ['active', 'paused'].includes(body?.status)
        && validExpected(expected) && nextGoalStatus(expected.status) === body.status;
  if (!valid) throw new RpcError('目标操作参数无效。', { status: 400 });
}

export async function mutateTaskGoal(connection, id, body, { prepare = async () => {}, codexHome } = {}) {
  validateGoalAction(body);
  if (!body.action) return setTaskGoalStatus(connection, id, body, prepare);
  const socket = connection.socket, objective = body.objective?.trim();
  const connected = () => {
    if (!connection.connected || connection.socket !== socket) throw new RpcError('连接已变化，请重新核对目标状态。', { status: 409 });
  };
  const current = async () => {
    connected();
    const result = await readTaskGoal(connection, id);
    if (body.action === 'clear' && result.goal === null) return { ...result, applied: true };
    if (body.action === 'set' && result.goal?.status === 'active' && await readGoalObjective(result.goal, codexHome) === objective) {
      return { ...result, objectiveText: objective, applied: true };
    }
    if (!sameGoal(result.goal, body.expectedGoal)) throw new RpcError('任务目标已变化，请核对后再操作。', { status: 409 });
    return result;
  };
  let result = await current();
  if (result.applied) return result;
  // Clearing only removes the goal. It must not resume or interrupt the thread.
  if (body.action === 'set') {
    await prepare();
    result = await current();
    if (result.applied) return result;
  }
  connected();
  if (body.action === 'clear') {
    const reply = await connection.requestWithCursor('thread/goal/clear', { threadId: id }, { mutating: true });
    if (typeof reply.result?.cleared !== 'boolean') throw new RpcError('清除目标结果待确认，请核对目标状态。', { uncertain: true });
    return { goal: null, goalEventCursor: reply.eventCursor };
  }
  const materialized = await materializeObjective(objective, codexHome);
  let attempted = false;
  try {
    if (materialized.directory) {
      result = await current();
      if (result.applied) { await rm(materialized.directory, { recursive: true, force: true }); return result; }
    }
    connected(); attempted = true;
    result = goalReceipt(id, await connection.requestWithCursor('thread/goal/set', {
      threadId: id, objective: materialized.objective, status: 'active', origin: 'user',
    }, { mutating: true }), true);
    if (result.goal?.status !== 'active' || result.goal.objective !== materialized.objective) throw new RpcError('保存目标结果待确认，请核对目标状态。', { uncertain: true });
    return { ...result, objectiveText: objective };
  } catch (cause) {
    // A lost receipt may already have started native work that needs this file.
    if (materialized.directory && (!attempted || !cause.uncertain)) await rm(materialized.directory, { recursive: true, force: true });
    throw cause;
  }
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
