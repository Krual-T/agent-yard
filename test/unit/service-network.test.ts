import { createServer } from 'node:http';
import { once } from 'node:events';
import { manifest } from '../../packages/host-server/src/infrastructure/updates.ts';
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

test('only opted-in services and system updates contact the environment proxy', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-routes-'));
  const proxy = createServer();
  const tunnels: string[] = [];
  proxy.on('connect', (req, socket) => {
    tunnels.push(req.url!);
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  });
  proxy.listen(0, '127.0.0.1');
  await once(proxy, 'listening');
  const address = proxy.address();
  assert.ok(address && typeof address !== 'string');
  const original = process.env;
  process.env = { ...original, https_proxy: 'http://127.0.0.1:' + address.port, no_proxy: '', NO_PROXY: '' };
  const network = createNetwork(dir);
  t.after(async () => {
    process.env = original;
    await network.close();
    proxy.close();
    rmSync(dir, { recursive: true, force: true });
  });
  // Every connection fails locally. Only proxy-routed ones leave a CONNECT entry.
  const url = 'https://127.0.0.1:' + address.port;
  for (const route of [fetch, network.route('feishu'), network.route('codeup')]) {
    await assert.rejects(route(url));
  }
  assert.deepEqual(tunnels, []);
  const push = network.route('push');
  await assert.rejects(push(url));
  assert.deepEqual(tunnels, [address.address + ':' + address.port]);
  await assert.rejects(manifest(url, { mode: 'system' }, network.route('updates')));
  assert.equal(tunnels.length, 2);
  network.save({ feishu: true, codeup: false, push: false });
  await assert.rejects(push(url));
  assert.equal(tunnels.length, 2);
  await assert.rejects(network.route('feishu')(url));
  assert.equal(tunnels.length, 3);
});
