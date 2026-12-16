import type { CodexConnection } from './codex.ts';

const maxAgeMs = 30_000;

type Entry = { value: unknown; updatedAt: number; refresh?: Promise<unknown> };

/** Process-local account usage cache shared by every Yard browser client. */
export class RateLimitsCache {
  private readonly entries = new Map<string, Entry>();

  apply(hostId: string, value: unknown) {
    if (value == null || typeof value !== 'object') return;
    this.entries.set(hostId, { value, updatedAt: Date.now() });
  }

  invalidate(hostId: string) { this.entries.delete(hostId); }

  async read(hostId: string, connection: CodexConnection) {
    const current = this.entries.get(hostId);
    if (current && Date.now() - current.updatedAt < maxAgeMs) return current.value;
    if (current?.refresh) return current.value === undefined ? current.refresh : current.value;
    const refresh = connection.request('account/rateLimits/read').then(value => {
      this.apply(hostId, value);
      return value;
    });
    this.entries.set(hostId, { ...(current ?? { value: undefined, updatedAt: 0 }), refresh });
    try { return await refresh; }
    finally {
      const entry = this.entries.get(hostId);
      if (entry?.refresh === refresh) delete entry.refresh;
    }
  }
}
