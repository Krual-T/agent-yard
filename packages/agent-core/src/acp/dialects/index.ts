import { antigravityDialect } from './antigravity.ts';
import type { AcpDialect } from './types.ts';

export type {
  AcpDialect,
  AcpDialectCommandDisplay,
  AcpDialectToolContext,
  AcpDialectTranslation,
  AcpSummaryToolDisposition,
} from './types.ts';
export { antigravityDialect } from './antigravity.ts';

export const standardDialect: AcpDialect = {
  id: 'standard',
  builtinSlashCommands: [],
  translateToolCall: () => ({ handled: false, item: null }),
};

const dialects: readonly AcpDialect[] = [antigravityDialect];

export function getAcpDialect(harnessId = 'antigravity'): AcpDialect {
  const normalized = harnessId.trim().toLowerCase();
  if (!normalized) return standardDialect;
  for (const dialect of dialects) {
    if (dialect.id.trim().toLowerCase() === normalized) return dialect;
    if (dialect.aliases?.some(alias => alias.trim().toLowerCase() === normalized)) return dialect;
  }
  return standardDialect;
}
