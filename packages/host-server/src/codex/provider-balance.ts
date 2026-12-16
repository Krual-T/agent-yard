import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'smol-toml';

const timeoutMs = 15000;

export function usageUrl(baseUrl: string) {
  let url: URL;
  try { url = new URL(baseUrl); } catch { return null; }
  if (url.protocol !== 'https:' || url.search || url.hash) return null;
  const base = url.pathname.replace(/\/+$/, '');
  url.pathname = base.endsWith('/v1') ? base + '/usage' : base + '/v1/usage';
  return url;
}

export async function providerBalance(home: string, request: typeof fetch) {
  try {
    const config = parse(await readFile(join(home, 'config.toml'), 'utf8'));
    const providers = config.model_providers;
    if (typeof config.model_provider !== 'string' || !providers || typeof providers !== 'object') return null;
    const provider = Reflect.get(providers, config.model_provider);
    const token = provider?.experimental_bearer_token;
    if (typeof token !== 'string' || !token || typeof provider.base_url !== 'string') return null;
    const url = usageUrl(provider.base_url);
    if (!url) return null;
    const response = await request(url, {
      headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) { await response.body?.cancel(); return null; }
    const { balance, remaining, unit, isValid } = await response.json() as Record<string, unknown>;
    const amount = remaining ?? balance;
    if (isValid === false || !Number.isFinite(amount)) return null;
    return { amount: Number(amount), unit: typeof unit === 'string' && /^[a-z]{1,10}$/i.test(unit) ? unit : '' };
  } catch { return null; }
}
