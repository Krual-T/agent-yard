import { RpcError } from './codex.mjs';

const lifetime = 60_000;
const conflict = message => Object.assign(new Error(message), { status: 409 });
const same = (a, b) => a?.clientUserMessageId === b?.clientUserMessageId && JSON.stringify(a?.input) === JSON.stringify(b?.input);

// Only the server retains complete native inputs. Receipts contain no message
// content; each confirmed transition gets the App's ordinary 60-second lifetime.
export function createQueueRemovals({ connection, readQueue, enqueue, restorePosition, checkConnection, readSubmission }) {
  const records = new Map();
  const key = (threadId, id) => JSON.stringify([threadId, id]);
  const receipt = record => record ? { id: record.id, status: record.status, operation: record.operation,
    revision: record.revision, expiresAt: record.expiresAt, queuedSubmissionId: record.queuedId,
    ...(record.positionRestored != null ? { positionRestored: record.positionRestored } : {}),
    ...(record.positionError ? { positionError: record.positionError } : {}) } : { status: 'expired' };
  function expire(record) {
    clearTimeout(record.timer); records.delete(key(record.threadId, record.id)); record.original = null; record.status = 'expired';
  }
  function arm(record) {
    clearTimeout(record.timer); record.expiresAt = Date.now() + lifetime;
    record.timer = setTimeout(() => expire(record), lifetime); record.timer.unref?.();
  }
  function get(threadId, id) {
    const record = records.get(key(threadId, id));
    if (record && record.expiresAt <= Date.now()) { expire(record); return null; }
    return record;
  }
  function position(record, items, index) {
    record.index = index; record.previousMessageId = items[index - 1]?.id; record.nextMessageId = items[index + 1]?.id;
    delete record.positionRestored; delete record.positionError;
  }
  function commit(record, status) {
    if (record.status === 'expired') return receipt(record);
    record.status = status; record.revision++; arm(record); return receipt(record);
  }
  function unavailable(record) {
    record.original = null; record.status = 'unavailable'; return receipt(record);
  }
  async function remove(record, items, index) {
    position(record, items, index);
    record.queuedId = items[index].id;
    const result = await connection.request('thread/queue/delete', { threadId: record.threadId, queuedSubmissionId: record.queuedId }, { mutating: true });
    if (result?.deleted === false) return unavailable(record);
    if (result?.deleted !== true) throw new RpcError('删除回执不完整，请先核对队列。', { uncertain: true });
    return commit(record, 'removed');
  }
  async function take(threadId, queuedId, body) {
    const prior = get(threadId, body.actionId);
    if (prior) {
      if (prior.initialQueuedId !== queuedId) throw conflict('操作标识对应另一条消息，请重新核对。');
      return receipt(prior);
    }
    const socket = connection.socket, items = await readQueue(threadId);
    checkConnection(socket);
    const index = items.findIndex(item => item.id === queuedId), original = items[index];
    if (!original || !same(original, body)) throw conflict('待发消息已变化，请刷新队列。');
    const record = { id: body.actionId, threadId, initialQueuedId: queuedId, queuedId, original,
      revision: 0, status: 'removing', operation: 'remove' };
    records.set(key(threadId, record.id), record); arm(record);
    try { return await remove(record, items, index); }
    catch (cause) {
      if (record.status !== 'expired') {
        record.status = cause.uncertain ? 'unknown' : 'rejected';
        if (!cause.uncertain) record.original = null;
      }
      throw cause;
    }
  }
  async function transition(threadId, id, side, revision) {
    const record = get(threadId, id);
    if (!record || record.status === 'unknown' || record.revision !== revision) return receipt(record);
    const expected = side === 'undo' ? 'removed' : 'restored';
    if (record.status !== expected) return receipt(record);
    const socket = connection.socket, original = record.original, items = await readQueue(threadId);
    checkConnection(socket);
    if (get(threadId, id) !== record) return receipt(null);
    const existing = items.find(item => item.clientUserMessageId === original.clientUserMessageId);
    if (existing && !same(existing, original)) throw conflict('另一客户端已更新这条消息，已保留当前队列。');
    if (side === 'redo' && (!existing || existing.id !== record.queuedId)) return unavailable(record);
    record.operation = side; record.status = side === 'undo' ? 'restoring' : 'removing'; arm(record);
    try {
      if (side === 'redo') return await remove(record, items, items.indexOf(existing));
      const result = existing ? { queuedSubmission: existing } : await enqueue(threadId, original.input, original.clientUserMessageId, socket);
      if (record.status === 'expired') return receipt(record);
      record.queuedId = result.queuedSubmission.id;
      await restorePosition(threadId, record, record.queuedId, socket);
      return commit(record, 'restored');
    } catch (cause) {
      if (record.status !== 'expired') record.status = cause.uncertain ? 'unknown' : expected;
      throw cause;
    }
  }
  async function check(threadId, id) {
    const record = get(threadId, id);
    if (record?.status !== 'unknown' || record.operation !== 'undo') return receipt(record);
    const socket = connection.socket, original = record.original, items = await readQueue(threadId);
    checkConnection(socket);
    if (get(threadId, id) !== record) return receipt(null);
    const existing = items.find(item => same(item, original));
    if (existing) {
      record.queuedId = existing.id; record.positionRestored = false;
      record.positionError = '已确认消息已放回队列，请检查队列顺序。';
      return commit(record, 'restored');
    }
    const page = await readSubmission(threadId, original.clientUserMessageId, record.checkCursor);
    checkConnection(socket);
    if (get(threadId, id) !== record) return receipt(null);
    record.checkCursor = page.nextCursor;
    if (page.status === 'accepted') return unavailable(record);
    return receipt(record);
  }
  return { take, transition, check,
    dispose() { for (const record of records.values()) clearTimeout(record.timer); records.clear(); },
  };
}
