import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { providerBalance, usageUrl } from '../../packages/host-server/src/codex/provider-balance.ts';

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
