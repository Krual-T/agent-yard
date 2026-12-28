import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AcpHarnessConfig } from '@agent-yard/agent-core';
const DEFAULT_ACP_HARNESS_ID = 'antigravity';
const HARNESS_ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const RESERVED_HARNESS_IDS = new Set(['codex', 'all']);

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function normalizeHarnessEntry(raw: unknown): AcpHarnessConfig | null {
  const obj = asRecord(raw);
  const id = typeof obj.id === 'string' ? obj.id.trim().toLowerCase() : '';
  if (!id || !HARNESS_ID_RE.test(id) || RESERVED_HARNESS_IDS.has(id)) return null;
  const bin = typeof obj.bin === 'string' ? obj.bin.trim() : '';
  if (!bin) return null;
  const label = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : id;
  const args = Array.isArray(obj.args)
    ? obj.args.filter((a): a is string => typeof a === 'string')
    : [];
  let env: Record<string, string> | undefined;
  if (obj.env && typeof obj.env === 'object' && !Array.isArray(obj.env)) {
    env = {};
    for (const [k, v] of Object.entries(obj.env as Record<string, unknown>)) {
      if (typeof v === 'string') env[k] = v;
    }
  }
  const enabled = obj.enabled !== false;
  return { id, label, bin, args, ...(env ? { env } : {}), enabled };
}

function parseRawHarnessList(parsed: unknown): AcpHarnessConfig[] {
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(asRecord(parsed).harnesses)
      ? asRecord(parsed).harnesses as unknown[]
      : [];
  const out: AcpHarnessConfig[] = [];
  for (const entry of list) {
    const normalized = normalizeHarnessEntry(entry);
    if (normalized) out.push(normalized);
  }
  return out;
}

/**
 * Load configured ACP harnesses in deterministic precedence order:
 * 1. Built-in default `antigravity` (`AGENTS_ACP_BIN` or `agy acp`)
 * 2. Optional `${dataDir}/acp-harnesses.json` (may add new harnesses or override `antigravity`)
 * 3. Optional `AGENTS_ACP_HARNESSES` JSON env var (highest precedence, handy for CI/tests)
 */
export function loadAcpHarnessConfigs(
  dataDir?: string,
  env: NodeJS.ProcessEnv = process.env,
  explicit?: readonly AcpHarnessConfig[],
): AcpHarnessConfig[] {
  const byId = new Map<string, AcpHarnessConfig>();
  byId.set(DEFAULT_ACP_HARNESS_ID, {
    id: DEFAULT_ACP_HARNESS_ID,
    label: 'Antigravity',
    bin: env.AGENTS_ACP_BIN?.trim() || 'agy',
    args: ['acp'],
    enabled: true,
    builtIn: true,
  });

  if (dataDir) {
    const filePath = join(dataDir, 'acp-harnesses.json');
    if (existsSync(filePath)) {
      try {
        const raw = JSON.parse(readFileSync(filePath, 'utf8'));
        for (const item of parseRawHarnessList(raw)) {
          const prev = byId.get(item.id);
          byId.set(item.id, { ...prev, ...item, builtIn: prev?.builtIn });
        }
      } catch {
        // Ignore malformed optional config file rather than blocking host startup.
      }
    }
  }

  if (env.AGENTS_ACP_HARNESSES?.trim()) {
    try {
      const raw = JSON.parse(env.AGENTS_ACP_HARNESSES);
      for (const item of parseRawHarnessList(raw)) {
        const prev = byId.get(item.id);
        byId.set(item.id, { ...prev, ...item, builtIn: prev?.builtIn });
      }
    } catch {
      // Ignore malformed env JSON.
    }
  }

  if (explicit?.length) {
    for (const item of explicit) {
      const normalized = normalizeHarnessEntry(item);
      if (!normalized) continue;
      const prev = byId.get(normalized.id);
      byId.set(normalized.id, { ...prev, ...normalized, builtIn: prev?.builtIn ?? item.builtIn });
    }
  }

  return [...byId.values()].filter(h => h.enabled !== false);
}
