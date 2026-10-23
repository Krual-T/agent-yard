import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { hostToolsContext } from '../lib/host-tools.mjs';
import { createFakeCodex, fixtureThread, NO_REPLY } from './fake-codex.mjs';

const run = promisify(execFile);
const helper = fileURLToPath(new URL('../scripts/set-thread-title.mjs', import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "agents-host' tools-"));
  const fake = await createFakeCodex(root);
  t.after(async () => { await fake.close(); await rm(root, { recursive: true, force: true }); });
  const thread = fixtureThread('existing-thread', root, { source: 'cli', name: 'Original title' });
  fake.threads.set(thread.id, thread);
  return { root, fake, thread,
    run(...extra) { return run(process.execPath, [helper, '--socket', fake.socketPath, '--thread-id', thread.id, ...extra],
      { cwd: root, timeout: 5_000 }); },
  };
}

function assertNoExecution(fake) {
  for (const method of ['thread/start', 'thread/resume', 'turn/start', 'turn/steer', 'turn/interrupt']) {
    assert.equal(fake.calls(method).length, 0, method);
  }
}

test('the historical-thread context command works with spaces and apostrophes in local paths', async t => {
  const h = await fixture(t);
  const commandPath = join(h.root, "title helper's.mjs");
  await symlink(helper, commandPath);
  const context = hostToolsContext(h.thread.id, h.fake.socketPath, commandPath);
  const entry = context['agents-workbench-host'];
  assert.equal(entry.kind, 'application');
  const command = entry.value.split('\n').find(line => line.startsWith("'node' "));
  assert.ok(command, 'the application context exposes an executable command');
  const { stdout, stderr } = await run('/bin/sh', ['-c', command], { cwd: h.root, timeout: 5_000 });
  assert.equal(stderr, '');
  assert.deepEqual(JSON.parse(stdout), { success: true, threadId: h.thread.id, title: '新的标题' });
  assert.equal(h.fake.threads.get(h.thread.id).name, '新的标题');
  assert.deepEqual(h.fake.calls('thread/name/set').map(call => call.params), [{ threadId: h.thread.id, name: '新的标题' }]);
  assert.equal(h.fake.calls('initialize').length, 1);
  assert.equal(h.fake.calls('model/list').length, 1);
  assertNoExecution(h.fake);
});

test('the title helper trims a literal title and changes only the requested Codex thread', async t => {
  const h = await fixture(t);
  const other = fixtureThread('another-existing-thread', h.root, { name: 'Keep this title' });
  h.fake.threads.set(other.id, other);
  const title = "🛠️ AGENTS · 保留 '引号' 与 $(literal)";
  const { stdout, stderr } = await h.run('--title', `  ${title}  `);
  assert.equal(stderr, '');
  assert.deepEqual(JSON.parse(stdout), { success: true, threadId: h.thread.id, title });
  assert.equal(h.fake.threads.get(h.thread.id).name, title);
  assert.equal(h.fake.threads.get(other.id).name, 'Keep this title');
  assert.equal(h.fake.calls('thread/name/set').length, 1);
  assertNoExecution(h.fake);
});

for (const failure of ['rejection', 'disconnect']) {
  test(`the title helper exits unsuccessfully after RPC ${failure} and never prints success`, async t => {
    const h = await fixture(t);
    h.fake.handlers.set('thread/name/set', (params, { socket }) => {
      if (failure === 'disconnect') {
        h.fake.defaultResult('thread/name/set', params);
        socket.terminate();
        return NO_REPLY;
      }
      const error = new Error('Fixture title write rejected');
      error.code = -32010;
      throw error;
    });
    await assert.rejects(h.run('--title', 'Attempted title'), cause => {
      assert.equal(cause.code, 1);
      assert.equal(cause.stdout, '');
      const result = JSON.parse(cause.stderr);
      assert.equal(result.success, false);
      assert.equal(result.uncertain, failure === 'disconnect');
      if (failure === 'rejection') assert.equal(result.message, 'Fixture title write rejected');
      else assert.match(result.message, /断开/);
      return true;
    });
    assert.equal(h.fake.threads.get(h.thread.id).name, failure === 'disconnect' ? 'Attempted title' : 'Original title');
    assert.equal(h.fake.calls('thread/name/set').length, 1);
    assert.equal(h.fake.calls('initialize').length, 1, 'the helper never reconnects or retries a write');
    assertNoExecution(h.fake);
  });
}

test('the title helper rejects a missing or multiline title without renaming the existing thread', async t => {
  const h = await fixture(t);
  for (const args of [[], ['--title', 'first line\nsecond line']]) {
    await assert.rejects(h.run(...args), cause => {
      assert.equal(cause.code, 1);
      assert.equal(cause.stdout, '');
      const result = JSON.parse(cause.stderr);
      assert.equal(result.success, false);
      assert.equal(result.uncertain, false);
      assert.match(result.message, args.length ? /标题/ : /--title/);
      return true;
    });
  }
  assert.equal(h.fake.threads.get(h.thread.id).name, 'Original title');
  assert.equal(h.fake.calls('thread/name/set').length, 0);
  assertNoExecution(h.fake);
});
