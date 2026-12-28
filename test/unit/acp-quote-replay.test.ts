import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { createAcpService } from '../../packages/host-server/src/features/acp/acp-service.ts';

// An ACP peer with no native message IDs. Log each load so cached snapshots
// cannot pass the identical-history case without a real replay.
const peer = String.raw`
const fs = require('node:fs');
const send = frame => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...frame }) + '\n');
require('node:readline').createInterface({ input: process.stdin }).on('line', line => {
  const { id, method, params } = JSON.parse(line);
  if (method === 'session/load') {
    const { sessionId } = params;
    fs.appendFileSync(process.argv[1], sessionId + '\n');
    for (const [prompt, answer] of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
      for (const [sessionUpdate, text] of [['user_message_chunk', prompt], ['agent_message_chunk', answer]]) {
        send({ method: 'session/update', params: { sessionId, update: { sessionUpdate, content: { type: 'text', text } } } });
      }
    }
  }
  if (id !== undefined) send({ id, result: method === 'initialize' ? { protocolVersion: 1 } : {} });
});
`;

test('ACP refresh preserves distinct quote targets only for unchanged replayed history', { timeout: 15_000 }, async t => {
  const root = await mkdtemp('/tmp/yard-acp-quotes-');
  const log = join(root, 'loads'), history = join(root, 'history.json');
  const service = createAcpService({
    bin: process.execPath, args: ['-e', peer, log, history], harnessId: 'quote-fixture',
    defaultCwd: root, dataDir: join(root, 'data'), env: { HOME: root },
  });
  t.after(async () => {
    try { await service.close(); } finally { await rm(root, { recursive: true, force: true }); }
  });
  const sessionId = 'quote-replay';
  const reload = async (rows: [string, string][]) => {
    await writeFile(history, JSON.stringify(rows));
    const { turns } = await service.loadSessionView(sessionId, root, { refresh: true });
    assert.equal(turns.length, rows.length);
    return turns.map(({ turn }, index) => {
      const prompt = turn.items.find(item => item.type === 'userMessage')?.content;
      const reply = turn.items.find(item => item.type === 'agentMessage');
      assert.ok(Array.isArray(prompt) && reply?.id && turn.id);
      assert.deepEqual([prompt[0]?.text, reply.text], rows[index]);
      return { turnId: turn.id, messageId: reply.id };
    });
  };

  const prefix: [string, string][] = [['再问一次', '刷新'], ['再问一次', '刷新']];
  const first = await reload(prefix);
  const same = await reload(prefix);
  const added = await reload([...prefix, ['下一步', '刷新']]);
  const edited = await reload([...prefix, ['下一步', '确认刷新']]);
  const reprompted = await reload([...prefix, ['另一个问题', '确认刷新']]);
  assert.equal(await readFile(log, 'utf8'), (sessionId + '\n').repeat(5));

  assert.deepEqual(same, first);
  for (const view of [added, edited, reprompted]) {
    assert.deepEqual(view.slice(0, first.length), first);
    for (const key of ['turnId', 'messageId'] as const) {
      assert.equal(new Set(view.map(target => target[key])).size, view.length, `duplicate text needs distinct ${key}s`);
    }
  }
  for (const key of ['turnId', 'messageId'] as const) {
    assert.notEqual(edited[2]![key], added[2]![key], `changed answer must not inherit an old ${key}`);
    assert.notEqual(reprompted[2]![key], edited[2]![key], `same answer to a different prompt needs a new ${key}`);
  }
});
