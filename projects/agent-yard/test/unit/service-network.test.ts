import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createNetwork } from '../../packages/host-server/src/infrastructure/network.ts';

test('browser push defaults to system routing and saved routes override defaults after restart', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-network-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const network = createNetwork(dir);
  assert.deepEqual(network.read(), { feishu: false, codeup: false, push: true });
  const custom = { feishu: true, codeup: true, push: false };
  network.save(custom);
  assert.deepEqual(network.read(), custom);
  await network.close();
  const restored = createNetwork(dir);
  assert.deepEqual(restored.read(), custom);
  await restored.close();
});
