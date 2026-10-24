import { execFile } from 'node:child_process';
import { readdir, readFile, rm } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { promisify } from 'node:util';

const runFile = promisify(execFile);
const counts = () => ({ failedCount: 0, killedCount: 0, scannedCount: 0, staleCount: 0 });
const nonempty = value => typeof value === 'string' && value.length > 0;
const positiveInteger = value => Number.isInteger(value) && value > 0;

async function listChildProcesses(pid, signal) {
  const { stdout } = await runFile('/bin/ps', ['-ax', '-o', 'pid=,ppid='], { encoding: 'utf8', signal });
  const children = new Map();
  for (const line of stdout.split('\n')) {
    const match = line.trim().match(/^(\d+)\s+(\d+)$/);
    if (!match) continue;
    const [, child, parent] = match.map(Number);
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(child);
  }
  const result = [], pending = [{ pid, depth: 0 }], seen = new Set([pid]);
  for (let index = 0; index < pending.length; index++) {
    const parent = pending[index];
    for (const child of children.get(parent.pid) || []) {
      if (seen.has(child)) continue;
      seen.add(child);
      const entry = { pid: child, depth: parent.depth + 1 };
      result.push(entry); pending.push(entry);
    }
  }
  return result;
}

async function readRecord(path, signal) {
  try {
    const record = JSON.parse(await readFile(path, { encoding: 'utf8', signal }));
    return record?.version === 1 && nonempty(record.execId) && nonempty(record.sessionId) && nonempty(record.turnId)
      && positiveInteger(record.nodeReplPid) && positiveInteger(record.kernelPid)
      && Number.isInteger(record.startedAtMs) && record.startedAtMs >= 0 ? record : null;
  } catch { return null; }
}

function killProcess(pid, kill = process.kill) {
  try { kill(pid, 'SIGKILL'); return true; }
  catch (cause) { return cause.code === 'ESRCH'; }
}

async function killRecord(record, signal, dependencies) {
  const list = dependencies.listChildProcesses || listChildProcesses;
  let hostChildren;
  try { hostChildren = await list(record.nodeReplPid, signal); }
  catch { signal?.throwIfAborted(); return 'failed'; }
  signal?.throwIfAborted();
  if (!hostChildren.some(child => child.pid === record.kernelPid)) return 'stale';
  let kernelChildren;
  try { kernelChildren = await list(record.kernelPid, signal); }
  catch {
    signal?.throwIfAborted();
    killProcess(record.kernelPid, dependencies.kill);
    return 'failed';
  }
  let failed = false;
  const pids = [...kernelChildren.sort((a, b) => b.depth - a.depth).map(child => child.pid), record.kernelPid];
  for (const pid of new Set(pids)) {
    signal?.throwIfAborted();
    if (!killProcess(pid, dependencies.kill)) failed = true;
  }
  return failed ? 'failed' : 'killed';
}

// Codex App's kQ/jQ/NQ protocol in src-DsLVGakC.js. Records count executions,
// not processes; the REPL host stays alive while its matching kernel is killed.
export async function killNodeReplExecutions({ codexHome, sessionId, turnId, signal, dependencies = {} }) {
  signal?.throwIfAborted();
  const directory = join(codexHome, 'node_repl', 'active_execs');
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (cause) { if (cause.code === 'ENOENT') return counts(); throw cause; }
  const results = await Promise.all(entries.filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(async entry => {
    signal?.throwIfAborted();
    const path = join(directory, entry.name), record = await readRecord(path, signal), result = counts();
    signal?.throwIfAborted();
    if (record && (record.sessionId !== sessionId || record.turnId !== turnId)) return { ...result, scannedCount: 1 };
    if (record) result.scannedCount = 1;
    const outcome = record ? await killRecord(record, signal, dependencies) : 'stale';
    if (outcome === 'failed') return { ...result, failedCount: 1 };
    result[outcome === 'killed' ? 'killedCount' : 'staleCount'] = 1;
    try { await (dependencies.removeRecordFile || rm)(path, { force: true }); }
    catch { result.failedCount = 1; }
    return result;
  }));
  return results.reduce((total, result) => {
    for (const key of Object.keys(total)) total[key] += result[key];
    return total;
  }, counts());
}

// The App's F9t helper bounds this host-side cleanup to ten seconds. Missing
// initialize metadata must never fall back to the service user's global home.
export async function stopNodeReplExecutions(options, warn = cause => console.warn('Node REPL 执行清理未确认', {
  threadId: options.sessionId, turnId: options.turnId, error: cause.message,
})) {
  if (typeof options.codexHome !== 'string' || !isAbsolute(options.codexHome)) return;
  const controller = new AbortController();
  let timer, timedOut = false;
  try {
    const result = await Promise.race([
      killNodeReplExecutions({ ...options, signal: controller.signal }),
      new Promise(resolve => {
        timer = setTimeout(() => { timedOut = true; controller.abort(); resolve(null); }, 10_000);
        timer.unref();
      }),
    ]);
    if (timedOut) warn(new Error('执行清理超时。'));
    else if (result.failedCount) warn(new Error(`${result.failedCount} 个执行记录清理未确认。`));
    return result;
  } catch (cause) { warn(timedOut ? new Error('执行清理超时。') : cause); }
  finally { clearTimeout(timer); }
}
