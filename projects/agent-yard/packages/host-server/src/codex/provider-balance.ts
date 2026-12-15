import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'smol-toml';

export async function providerBalance(home: string, request: typeof fetch) {
  try {
    const config = parse(await readFile(join(home, 'config.toml'), 'utf8'));
    const providers = config.model_providers;
    if (typeof config.model_provider !== 'string' || !providers || typeof providers !== 'object') return null;
    const provider = Reflect.get(providers, config.model_provider);
    const token = provider?.experimental_bearer_token;
    if (typeof token !== 'string' || !token || typeof provider.base_url !== 'string') return null;
    const url = new URL(provider.base_url);
    if (url.protocol !== 'https:' || !url.pathname.match(/\/v1\/?$/) || url.search || url.hash) return null;
    url.pathname = url.pathname.replace(/\/?$/, '/usage');
    const response = await request(url, {
      headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) { await response.body?.cancel(); return null; }
    const { balance, remaining, unit, isValid } = await response.json() as Record<string, unknown>;
    const amount = remaining ?? balance;
    if (isValid === false || !Number.isFinite(amount)) return null;
    return { amount: Number(amount), unit: typeof unit === 'string' && /^[a-z]{1,10}$/i.test(unit) ? unit : '' };
  } catch { return null; }
}
