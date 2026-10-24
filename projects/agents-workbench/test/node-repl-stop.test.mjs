import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { killNodeReplExecutions, stopNodeReplExecutions } from '../lib/node-repl-stop.mjs';

const record = (extra = {}) => ({ version: 1, execId: 'exec', sessionId: 'session', turnId: 'turn',
  nodeReplPid: 100, kernelPid: 200, startedAtMs: 0, ...extra });
async function fixture(t) {
  const codexHome = await mkdtemp(join(tmpdir(), 'agents-repl-stop-')), directory = join(codexHome, 'node_repl', 'active_execs');
  await mkdir(directory, { recursive: true });
  t.after(() => rm(codexHome, { recursive: true, force: true }));
  const add = async (name, value = record()) => {
    const path = join(directory, name);
    await writeFile(path, typeof value === 'string' ? value : JSON.stringify(value));
    return path;
  };
  return { codexHome, directory, add, run: options => killNodeReplExecutions({ codexHome, sessionId: 'session', turnId: 'turn', ...options }) };
}
async function alive(pid) {
  try { return !(await readFile(`/proc/${pid}/stat`, 'utf8')).split(') ')[1].startsWith('Z'); }
  catch (cause) { if (cause.code === 'ENOENT' || cause.code === 'ESRCH') return false; throw cause; }
}
async function waitUntil(check) {
  for (let count = 0; count < 100; count++) { if (await check()) return; await delay(20); }
  assert.fail('disposable process did not reach the expected state');
}

async function processTree(t) {
  const leafSource = `process.on('disconnect', () => process.exit(0)); setInterval(() => {}, 1000); process.send({ pid: process.pid });`;
  const kernelSource = `import { spawn } from 'node:child_process';
    const leaf = spawn(process.execPath, ['--input-type=module', '-e', ${JSON.stringify(leafSource)}], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    leaf.once('message', message => process.send({ pid: process.pid, leaf: message.pid }));
    process.on('disconnect', () => { leaf.kill('SIGKILL'); process.exit(0); });`;
  const hostSource = `import { spawn } from 'node:child_process';
    const kernels = Array.from({ length: 3 }, () => spawn(process.execPath, ['--input-type=module', '-e', ${JSON.stringify(kernelSource)}], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] }));
    const children = await Promise.all(kernels.map(child => new Promise(resolve => child.once('message', resolve))));
    process.send({ pid: process.pid, children });
    process.on('disconnect', () => { kernels.forEach(child => child.kill('SIGKILL')); process.exit(0); });`;
  const host = spawn(process.execPath, ['--input-type=module', '-e', hostSource], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  const exited = once(host, 'exit');
  let tree;
  t.after(async () => {
    if (host.connected) host.disconnect(); await exited;
    if (tree) await waitUntil(async () => (await Promise.all(tree.children.flatMap(child => [child.pid, child.leaf]).map(alive))).every(value => !value));
  });
  [tree] = await once(host, 'message', { signal: AbortSignal.timeout(5000) });
  return tree;
}

test('real ps cleanup kills only the matching kernel and leaf, preserves its host and other sessions/turns, and rejects stale ownership', async t => {
  const h = await fixture(t), tree = await processTree(t);
  const [target, otherTurn, otherSession] = tree.children;
  await h.add('target.json', record({ nodeReplPid: tree.pid, kernelPid: target.pid, extra: 'allowed' }));
  await h.add('other-turn.json', record({ nodeReplPid: tree.pid, kernelPid: otherTurn.pid, turnId: 'another-turn' }));
  await h.add('other-session.json', record({ nodeReplPid: tree.pid, kernelPid: otherSession.pid, sessionId: 'another-session' }));
  // The host itself is outside its descendants; a stale record must not kill it.
  await h.add('wrong-owner.json', record({ nodeReplPid: target.pid, kernelPid: tree.pid }));
  const result = await h.run();
  assert.deepEqual(result, { failedCount: 0, killedCount: 1, scannedCount: 4, staleCount: 1 });
  await waitUntil(async () => !await alive(target.pid) && !await alive(target.leaf));
  for (const pid of [tree.pid, otherTurn.pid, otherTurn.leaf, otherSession.pid, otherSession.leaf]) assert.equal(await alive(pid), true);
  assert.deepEqual((await readdir(h.directory)).sort(), ['other-session.json', 'other-turn.json']);
});

test('missing directories and absent initialize home skip cleanup without reading the service user home', async t => {
  const h = await fixture(t); await rm(h.directory, { recursive: true });
  assert.deepEqual(await h.run(), { failedCount: 0, killedCount: 0, scannedCount: 0, staleCount: 0 });
  for (const codexHome of [undefined, null, '', 'relative']) {
    assert.equal(await stopNodeReplExecutions({ codexHome, sessionId: 'session', turnId: 'turn' }, () => assert.fail('unexpected warning')), undefined);
  }
});

test('invalid records are removed as stale while symlinks, directories and other suffixes are untouched', async t => {
  const h = await fixture(t);
  const invalid = ['{', 'null', '[]', record({ version: 2 }), record({ execId: '' }), record({ sessionId: 1 }),
    record({ turnId: '' }), record({ nodeReplPid: 0 }), record({ kernelPid: 1.5 }), record({ startedAtMs: -1 })];
  for (let i = 0; i < invalid.length; i++) await h.add(`invalid-${i}.json`, invalid[i]);
  await h.add('untouched.txt', 'original'); await mkdir(join(h.directory, 'directory.json'));
  const external = join(h.codexHome, 'external.json'); await writeFile(external, '{');
  await symlink(external, join(h.directory, 'link.json'));
  assert.deepEqual(await h.run({ dependencies: { kill: () => assert.fail('invalid record sent a signal') } }), {
    failedCount: 0, killedCount: 0, scannedCount: 0, staleCount: invalid.length,
  });
  assert.deepEqual((await readdir(h.directory)).sort(), ['directory.json', 'link.json', 'untouched.txt']);
  assert.equal(await readFile(external, 'utf8'), '{');
});

test('kernel descendants are killed deepest first, deduplicated and ESRCH is already gone', async t => {
  const h = await fixture(t); await h.add('record.json'); const kills = [];
  const result = await h.run({ dependencies: {
    listChildProcesses: async pid => pid === 100 ? [{ pid: 200 }] : [{ pid: 300, depth: 1 }, { pid: 400, depth: 2 }, { pid: 400, depth: 2 }],
    kill: (pid, signal) => { kills.push([pid, signal]); if (pid === 300) throw Object.assign(new Error('gone'), { code: 'ESRCH' }); },
  } });
  assert.deepEqual(kills, [[400, 'SIGKILL'], [300, 'SIGKILL'], [200, 'SIGKILL']]);
  assert.equal(result.killedCount, 1); assert.equal(result.failedCount, 0); assert.deepEqual(await readdir(h.directory), []);
});

for (const failedPid of [100, 200]) test(`process enumeration failure at ${failedPid} keeps the record and limits signals to an already confirmed kernel`, async t => {
  const h = await fixture(t); await h.add('record.json'); const kills = [];
  const result = await h.run({ dependencies: {
    listChildProcesses: async pid => { if (pid === failedPid) throw new Error('ps denied'); return [{ pid: 200 }]; },
    kill: pid => kills.push(pid),
  } });
  assert.deepEqual(kills, failedPid === 100 ? [] : [200]); assert.equal(result.failedCount, 1);
  assert.deepEqual(await readdir(h.directory), ['record.json']);
});

test('a failed signal keeps the record and continues with the other descendants and kernel', async t => {
  const h = await fixture(t); await h.add('record.json'); const kills = [];
  const result = await h.run({ dependencies: {
    listChildProcesses: async pid => pid === 100 ? [{ pid: 200 }] : [{ pid: 300, depth: 1 }, { pid: 400, depth: 2 }],
    kill: pid => { kills.push(pid); if (pid === 400) throw Object.assign(new Error('denied'), { code: 'EPERM' }); },
  } });
  assert.deepEqual(kills, [400, 300, 200]); assert.equal(result.failedCount, 1); assert.equal(result.killedCount, 0);
  assert.deepEqual(await readdir(h.directory), ['record.json']);
});

test('record removal failures count separately from a successful kill and a stale record', async t => {
  const h = await fixture(t); await h.add('record.json'); await h.add('invalid.json', '{'); const warnings = [];
  const result = await stopNodeReplExecutions({ codexHome: h.codexHome, sessionId: 'session', turnId: 'turn', dependencies: {
    listChildProcesses: async pid => pid === 100 ? [{ pid: 200 }] : [], kill: () => {},
    removeRecordFile: async () => { throw new Error('remove denied'); },
  } }, cause => warnings.push(cause.message));
  assert.deepEqual(result, { failedCount: 2, killedCount: 1, scannedCount: 1, staleCount: 1 });
  assert.deepEqual(warnings, ['2 个执行记录清理未确认。']); assert.equal((await readdir(h.directory)).length, 2);
});

for (const abortAt of ['before-read', 'after-host', 'between-signals']) test(`cancellation ${abortAt} prevents all later signals and retains the record`, async t => {
  const h = await fixture(t); await h.add('record.json'); const controller = new AbortController(), kills = [];
  if (abortAt === 'before-read') controller.abort();
  await assert.rejects(h.run({ signal: controller.signal, dependencies: {
    listChildProcesses: async pid => {
      if (abortAt === 'after-host') controller.abort();
      return pid === 100 ? [{ pid: 200 }] : [{ pid: 300, depth: 1 }];
    },
    kill: pid => { kills.push(pid); controller.abort(); },
  } }), { name: 'AbortError' });
  assert.deepEqual(kills, abortAt === 'between-signals' ? [300] : []);
  assert.deepEqual(await readdir(h.directory), ['record.json']);
});

test('the ten-second deadline returns while blocked enumeration cancels before any later signal', async t => {
  const h = await fixture(t); await h.add('record.json'); const warnings = [], kills = [];
  let started, release;
  const enumerating = new Promise(resolve => { started = resolve; }), blocked = new Promise(resolve => { release = resolve; });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const task = stopNodeReplExecutions({ codexHome: h.codexHome, sessionId: 'session', turnId: 'turn', dependencies: {
    listChildProcesses: async () => { started(); await blocked; return [{ pid: 200 }]; }, kill: pid => kills.push(pid),
  } }, cause => warnings.push(cause.message));
  await enumerating; t.mock.timers.tick(10_000); await task;
  assert.deepEqual(warnings, ['执行清理超时。']); release(); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(kills, []); assert.deepEqual(await readdir(h.directory), ['record.json']);
});

test('a directory read failure is logged and does not reject the native interruption', async t => {
  const h = await fixture(t); await rm(h.directory, { recursive: true }); await writeFile(h.directory, 'not a directory');
  const warnings = [];
  await stopNodeReplExecutions({ codexHome: h.codexHome, sessionId: 'session', turnId: 'turn' }, cause => warnings.push(cause.code));
  assert.deepEqual(warnings, ['ENOTDIR']);
});
