import { antigravityDialect } from './antigravity.ts';
import type { AcpDialect } from './types.ts';

export type { AcpDialect, AcpDialectToolContext, AcpDialectTranslation } from './types.ts';

const standardDialect: AcpDialect = {
  id: 'standard',
  translateToolCall: () => ({ handled: false, item: null }),
};

export function getAcpDialect(harnessId = 'antigravity'): AcpDialect {
  return harnessId.trim().toLowerCase() === 'antigravity' ? antigravityDialect : standardDialect;
}
