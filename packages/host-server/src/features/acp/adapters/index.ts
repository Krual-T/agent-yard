import { antigravityHostAdapter } from './antigravity.ts';
import type { AcpHostAdapter } from './types.ts';

export type {
  AcpHostAdapter,
  AcpHostAdapterContext,
  AcpExternalLineageCandidate,
  AcpExternalLineageScanResult,
  AcpSessionMetaBuildOptions,
  HarnessPermissionPolicyOptions,
} from './types.ts';
export { antigravityHostAdapter } from './antigravity.ts';

export const noopHostAdapter: AcpHostAdapter = { id: 'standard' };

const hostAdapters: readonly AcpHostAdapter[] = [antigravityHostAdapter];

export function getAcpHostAdapter(harnessId?: string): AcpHostAdapter {
  const normalized = (harnessId ?? '').trim().toLowerCase();
  if (!normalized) return noopHostAdapter;
  for (const adapter of hostAdapters) {
    if (adapter.id.trim().toLowerCase() === normalized) return adapter;
    if (adapter.aliases?.some(alias => alias.trim().toLowerCase() === normalized)) return adapter;
  }
  return noopHostAdapter;
}
