import { RpcError } from './codex.mjs';
import { goalReceipt, readTaskGoal } from './task-goal.mjs';
import { stopNodeReplExecutions } from './node-repl-stop.mjs';

const validId = value => typeof value === 'string' && Boolean(value.trim()) && value.length <= 128 && !/[\x00-\x1f\x7f]/.test(value);

export function activeTurnMismatch(cause, expected) {
  if (!(cause instanceof RpcError) || cause.uncertain || cause.code !== -32600) return null;
  const actual = cause.message.match(/expected active turn id `?[^`\s]+`? but found `?([^`\s]+)`?/)?.[1]
    ?? cause.message.match(/ExpectedTurnMismatch\s*\{[^}]*actual:\s*"([^"]+)"/)?.[1];
  return validId(actual) && actual !== expected ? actual : null;
}

function sameConnection(connection, socket) {
  if (!connection.connected || connection.socket !== socket) throw new RpcError('连接已变化，请核对停止结果。', { uncertain: true });
}

async function latestTurn(connection, id) {
  const page = await connection.request('thread/turns/list', { threadId: id, limit: 1, sortDirection: 'desc', itemsView: 'notLoaded' });
  if (!Array.isArray(page?.data) || page.data[0] && (!validId(page.data[0].id) || typeof page.data[0].status !== 'string')) {
    throw new RpcError('任务状态读取不完整，请重新核对。');
  }
  return page.data[0];
}

async function interruptTurn(connection, id, turnId, socket) {
  sameConnection(connection, socket);
  const result = await connection.request('turn/interrupt', { threadId: id, turnId }, { mutating: true });
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new RpcError('停止回执不完整，请核对任务状态。', { uncertain: true });
  return result;
}

export async function interruptTaskTurn(connection, id, turnId) {
  const socket = connection.socket, codexHome = connection.server?.codexHome;
  sameConnection(connection, socket);
  let clean = true;
  try { return await interruptTurn(connection, id, turnId, socket); }
  catch (cause) {
    if (activeTurnMismatch(cause, turnId) || !cause.uncertain && cause.code === -32600 && cause.message === 'no active turn to interrupt') clean = false;
    throw cause;
  } finally {
    if (clean) await stopNodeReplExecutions({ codexHome, sessionId: id, turnId });
  }
}

// User Stop follows App's unqualified M9t path. The existing /interrupt API
// remains the precise expected-turn operation used by older clients.
export async function stopTask(connection, id, requestedTurnId) {
  const socket = connection.socket, warnings = [];
  const codexHome = connection.server?.codexHome;
  const interrupt = turnId => {
    sameConnection(connection, socket);
    void stopNodeReplExecutions({ codexHome, sessionId: id, turnId });
    return interruptTurn(connection, id, turnId, socket);
  };
  let goalState = {};
  try {
    goalState = await readTaskGoal(connection, id);
    if (goalState.goal?.status === 'active') {
      sameConnection(connection, socket);
      const reply = await connection.requestWithCursor('thread/goal/set', { threadId: id, status: 'paused', origin: 'user' }, { mutating: true, timeoutMs: 500 });
      goalState = goalReceipt(id, reply, true);
      if (goalState.goal?.status !== 'paused') throw new RpcError('任务目标尚未确认暂停。', { uncertain: true });
    }
  } catch (cause) { warnings.push(`任务目标暂停未确认：${cause.message}`); }
  sameConnection(connection, socket);
  const observedTurn = await latestTurn(connection, id);
  const turnId = observedTurn?.status === 'inProgress' ? requestedTurnId || observedTurn.id : null;
  const interruptedTurnIds = [];
  if (turnId) {
    try { await interrupt(turnId); }
    catch (cause) {
      const actual = activeTurnMismatch(cause, turnId);
      if (actual) {
        try { await interrupt(actual); }
        catch (next) { if (next.uncertain || next.code !== -32600 || next.message !== 'no active turn to interrupt') throw next; }
        interruptedTurnIds.push(actual);
      } else if (cause.uncertain || cause.code !== -32600 || cause.message !== 'no active turn to interrupt') throw cause;
    }
    interruptedTurnIds.push(turnId);
  } else {
    try {
      sameConnection(connection, socket);
      await connection.request('thread/backgroundTerminals/clean', { threadId: id }, { mutating: true });
    } catch (cause) { warnings.push(`后台终端清理未确认：${cause.message}`); }
  }
  return { taskStop: true, interruptedTurnIds, observedTurn: observedTurn ? { id: observedTurn.id, status: observedTurn.status } : null, ...goalState, warnings };
}

export async function stopTaskDescendants(connection, id, known = [], warn = () => {}) {
  const socket = connection.socket, attempted = new Set();
  const stop = async (child, loaded = false) => {
    if (!validId(child?.id) || child.id === id || child.status?.type !== 'active' || attempted.has(child.id)) return;
    try {
      sameConnection(connection, socket);
      const turn = await latestTurn(connection, child.id);
      if (turn?.status !== 'inProgress' && !loaded) return;
      attempted.add(child.id);
      if (turn?.status === 'inProgress') {
        sameConnection(connection, socket);
        await interruptTaskTurn(connection, child.id, turn.id);
      }
      else {
        sameConnection(connection, socket);
        await connection.request('thread/backgroundTerminals/clean', { threadId: child.id }, { mutating: true });
      }
      // App pauses loaded descendants' goals after their interruption. Newly
      // discovered descendants only receive the precise current-turn interrupt.
      if (loaded) {
        sameConnection(connection, socket);
        const current = await readTaskGoal(connection, child.id);
        if (current.goal?.status === 'active') {
          sameConnection(connection, socket);
          const reply = await connection.requestWithCursor('thread/goal/set', { threadId: child.id, status: 'paused', origin: 'user' }, { mutating: true });
          if (goalReceipt(child.id, reply, true).goal?.status !== 'paused') throw new RpcError('子任务目标尚未确认暂停。', { uncertain: true });
        }
      }
    } catch (cause) { warn(child.id, cause); }
  };
  await Promise.all(known.map(child => stop(child, true)));
  for (const archived of [false, true]) {
    const cursors = new Set();
    let cursor;
    do {
      sameConnection(connection, socket);
      const page = await connection.request('thread/list', { ancestorThreadId: id, sourceKinds: ['subAgentThreadSpawn'],
        useStateDbOnly: true, archived, limit: 100, sortKey: 'updated_at', sortDirection: 'desc', ...(cursor ? { cursor } : {}) });
      if (!Array.isArray(page?.data) || !Object.hasOwn(page, 'nextCursor') || page.nextCursor !== null &&
        (typeof page.nextCursor !== 'string' || !page.nextCursor || cursors.has(page.nextCursor))) throw new RpcError('子任务列表不完整，未能完成停止检查。');
      await Promise.all(page.data.map(child => child?.parentThreadId || child?.source?.subAgent?.thread_spawn?.parent_thread_id ? stop(child) : undefined));
      cursor = page.nextCursor;
      if (cursor) cursors.add(cursor);
    } while (cursor);
  }
}
