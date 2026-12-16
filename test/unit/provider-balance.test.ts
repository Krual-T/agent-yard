import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ProviderBalanceCache, providerBalance, usageUrl } from '../../packages/host-server/src/codex/provider-balance.ts';

function home(t: { after(fn: () => void): void }, baseUrl: string) {
  const dir = mkdtempSync(join(tmpdir(), 'yard-balance-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'config.toml'), `model_provider = "fayu"\n\n[model_providers.fayu]\nbase_url = "${baseUrl}"\nexperimental_bearer_token = "secret"\n`);
  return dir;
}

test('provider balance accepts a base_url without /v1 and reads the gateway usage endpoint', async t => {
  const calls: { url: string; auth: unknown }[] = [];
  const request = (async (input: URL, init: RequestInit) => {
    calls.push({ url: String(input), auth: (init.headers as Record<string, string>).Authorization });
    return new Response(JSON.stringify({ remaining: 12.5, unit: 'USD', isValid: true }), { status: 200 });
  }) as unknown as typeof fetch;
  const result = await providerBalance(home(t, 'https://codex-sub.example'), request);
  assert.deepEqual(result, { amount: 12.5, unit: 'USD' });
  assert.deepEqual(calls, [{ url: 'https://codex-sub.example/v1/usage', auth: 'Bearer secret' }]);
});

test('provider balance keeps the existing /v1 base_url behaviour and rejects unusable endpoints', async t => {
  const request = (async (input: URL) => new Response(JSON.stringify({ balance: 7, unit: 'USD' }), { status: 200 })) as unknown as typeof fetch;
  assert.deepEqual(await providerBalance(home(t, 'https://codex-sub.example/v1'), request), { amount: 7, unit: 'USD' });
  assert.deepEqual(await providerBalance(home(t, 'https://codex-sub.example/v1/'), request), { amount: 7, unit: 'USD' });
  assert.equal(await providerBalance(home(t, 'http://codex-sub.example'), request), null);
  assert.equal(await providerBalance(home(t, 'https://codex-sub.example?x=1'), request), null);
  assert.equal(usageUrl('https://codex-sub.example')?.href, 'https://codex-sub.example/v1/usage');
  assert.equal(usageUrl('https://codex-sub.example/v1')?.href, 'https://codex-sub.example/v1/usage');
});

test('provider balance ignores invalid or failed usage responses', async t => {
  const invalid = (async () => new Response(JSON.stringify({ remaining: 1, isValid: false }), { status: 200 })) as unknown as typeof fetch;
  assert.equal(await providerBalance(home(t, 'https://codex-sub.example'), invalid), null);
  const failed = (async () => new Response('no', { status: 404 })) as unknown as typeof fetch;
  assert.equal(await providerBalance(home(t, 'https://codex-sub.example'), failed), null);
  const malformed = (async () => new Response('not json', { status: 200 })) as unknown as typeof fetch;
  assert.equal(await providerBalance(home(t, 'https://codex-sub.example'), malformed), null);
});

test('provider balance cache persists successful reads and reuses them across instances', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-balance-cache-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'provider-balance.json');
  let calls = 0;
  const load = async () => { calls++; return { amount: 12, unit: 'USD' }; };
  const cache = new ProviderBalanceCache(file, load);
  const first = await cache.read();
  assert.equal(first?.amount, 12);
  assert.equal(first?.stale, false);
  assert.equal((await cache.read())?.amount, 12);
  assert.equal(calls, 1);
  const restored = new ProviderBalanceCache(file, load);
  const persisted = await restored.read();
  assert.equal(persisted?.amount, 12);
  assert.equal(persisted?.stale, false);
  assert.equal(calls, 1);
});

test('provider balance cache returns stale values immediately and refreshes in the background', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-balance-cache-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'provider-balance.json');
  let calls = 0;
  let release: (() => void) | undefined;
  const load = () => {
    const call = ++calls;
    return new Promise<{ amount: number; unit: string }>(resolve => { release = () => resolve({ amount: call, unit: 'USD' }); });
  };
  const cache = new ProviderBalanceCache(file, load, 50);
  const initial = cache.read();
  assert.equal(calls, 1);
  release!();
  const first = await initial;
  assert.equal(first?.amount, 1);
  assert.equal(first?.stale, false);
  await new Promise(resolve => setTimeout(resolve, 60));
  const stale = await cache.read();
  assert.equal(stale?.amount, 1);
  assert.equal(stale?.stale, true);
  assert.equal(calls, 2);
  release!();
  await new Promise(resolve => setTimeout(resolve, 5));
  const fresh = await cache.read();
  assert.equal(fresh?.amount, 2);
  assert.equal(fresh?.stale, false);
  const failed = new ProviderBalanceCache(join(dir, 'missing.json'), async () => null, 1);
  assert.equal(await failed.read(), null);
});
