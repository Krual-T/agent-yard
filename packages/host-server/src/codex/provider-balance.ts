import { readFile } from 'node:fs/promises';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'smol-toml';

const timeoutMs = 15000;

export type ProviderBalance = { amount: number; unit: string };
export type BalanceSnapshot = ProviderBalance & { updatedAt: number; stale: boolean };

export function usageUrl(baseUrl: string) {
  let url: URL;
  try { url = new URL(baseUrl); } catch { return null; }
  if (url.protocol !== 'https:' || url.search || url.hash) return null;
  const base = url.pathname.replace(/\/+$/, '');
  url.pathname = base.endsWith('/v1') ? base + '/usage' : base + '/v1/usage';
  return url;
}

export async function providerBalance(home: string, request: typeof fetch): Promise<ProviderBalance | null> {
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

/**
 * The upstream usage endpoint takes several seconds. Serve the last known
 * balance immediately and revalidate in the background once it is old.
 */
export class ProviderBalanceCache {
  private snapshot: Omit<BalanceSnapshot, 'stale'> | undefined;
  private refreshing: Promise<BalanceSnapshot | null> | undefined;
  private lastAttempt = 0;
  private readonly file: string;
  private readonly load: () => Promise<ProviderBalance | null>;
  private readonly maxAgeMs: number;

  constructor(file: string, load: () => Promise<ProviderBalance | null>, maxAgeMs = 60_000) {
    this.file = file;
    this.load = load;
    this.maxAgeMs = maxAgeMs;
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      if (Number.isFinite(saved?.amount) && typeof saved.unit === 'string' && Number.isFinite(saved.updatedAt)) {
        this.snapshot = { amount: saved.amount, unit: saved.unit, updatedAt: saved.updatedAt };
      }
    } catch { /* No cached balance yet. */ }
  }

  read(): Promise<BalanceSnapshot | null> {
    if (this.snapshot && Date.now() - this.snapshot.updatedAt < this.maxAgeMs) {
      return Promise.resolve({ ...this.snapshot, stale: false });
    }
    if (this.snapshot) {
      if (!this.refreshing && Date.now() - this.lastAttempt >= Math.min(10_000, this.maxAgeMs)) void this.refresh();
      return Promise.resolve({ ...this.snapshot, stale: true });
    }
    return this.refresh();
  }

  private refresh(): Promise<BalanceSnapshot | null> {
    if (this.refreshing) return this.refreshing;
    this.lastAttempt = Date.now();
    this.refreshing = this.load()
      .then(value => {
        if (!value) return null;
        this.snapshot = { ...value, updatedAt: Date.now() };
        try {
          writeFileSync(this.file + '.tmp', JSON.stringify(this.snapshot), { mode: 0o600 });
          renameSync(this.file + '.tmp', this.file);
        } catch { /* The in-memory snapshot still works if the file cannot be written. */ }
        return { ...this.snapshot, stale: false };
      })
      .catch(() => null)
      .finally(() => { this.refreshing = undefined; });
    return this.refreshing;
  }
}
