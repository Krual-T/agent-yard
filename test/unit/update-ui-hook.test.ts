import test from 'node:test';
import assert from 'node:assert/strict';
import { createBootHealthPoller, updatePhaseLabel } from '../../packages/web-ui/src/features/updates/use-yard-update.ts';

test('health poller ignores stable BootID and reloads exactly once after rotation', async () => {
  let boot = 'boot-a';
  let reloads = 0;
  let calls = 0;
  const poller = createBootHealthPoller({
    previousBootId: 'boot-a',
    fetch: async () => {
      calls += 1;
      return new Response(JSON.stringify({ status: 'ok', bootId: boot }), {
        status: 200,
        headers: { 'X-Yard-Boot-ID': boot },
      });
    },
    onReload: () => {
      reloads += 1;
    },
    intervalMs: 1,
    initialDelayMs: 0,
    deadlineMs: 50,
  });

  await poller.tick();
  await poller.tick();
  assert.equal(reloads, 0);
  boot = 'boot-b';
  await poller.tick();
  await poller.tick(); // Extra tick after reload must be a no-op
  assert.equal(reloads, 1);
  assert.equal(calls, 3);
  poller.stop();
});

test('poller retries transport errors and 502 responses until deadline', async () => {
  let calls = 0;
  const poller = createBootHealthPoller({
    previousBootId: 'boot-a',
    fetch: async () => {
      calls += 1;
      if (calls < 3) throw new Error('offline');
      return new Response('{}', { status: 502 });
    },
    onReload: () => assert.fail('must not reload on 502'),
    intervalMs: 2,
    initialDelayMs: 0,
    deadlineMs: 25,
  });
  await assert.rejects(poller.run(), /did not finish restarting/i);
  assert.ok(calls >= 3, `expected >=3 retries, got ${calls}`);
});

test('phase labels cover every update stage and download percentage', () => {
  for (const phase of ['checking', 'downloading', 'verifying', 'extracting', 'preflight', 'ready', 'restarting', 'succeeded', 'failed'] as const) {
    assert.notEqual(updatePhaseLabel(phase), '');
  }
  assert.match(updatePhaseLabel('downloading', 42), /42%/);
  assert.equal(updatePhaseLabel('idle'), '');
});
