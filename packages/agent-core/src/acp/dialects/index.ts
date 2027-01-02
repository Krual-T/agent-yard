import { antigravityDialect } from './antigravity.ts';
import type { AcpDialect, AcpSessionLinkTarget } from './types.ts';

export type {
  AcpArtifactInfo,
  AcpDialect,
  AcpDialectCommandDisplay,
  AcpDialectIcon,
  AcpDialectToolContext,
  AcpDialectTranslation,
  AcpSessionLinkTarget,
  AcpSummaryToolDisposition,
} from './types.ts';
export { antigravityDialect } from './antigravity.ts';

export const standardDialect: AcpDialect = {
  id: 'standard',
  builtinSlashCommands: [],
  translateToolCall: () => ({ handled: false, item: null }),
};

const dialects: readonly AcpDialect[] = [antigravityDialect];

// Literal standard harness IDs keep the original prompt-delivery contract.
// Dynamic IDs and registered question dialects can also answer in place.
type QuestionId = typeof antigravityDialect.id | typeof antigravityDialect.aliases[number];
type Whitespace = ' ' | '\t' | '\r' | '\n';
export type AcpQuestionDelivery<Id extends string> = Id extends '' | `${Whitespace}${string}` | `${string}${Whitespace}`
  ? 'answered' : Extract<QuestionId, Lowercase<Id>> extends never ? never : 'answered';

export function parseAcpSessionLink(href: string, harnessId?: string): AcpSessionLinkTarget | null {
  if (typeof href !== 'string' || !href) return null;
  if (harnessId !== undefined) {
    const dialect = getAcpDialect(harnessId);
    // `standardDialect` is the explicit fallback for unknown harnesses. It
    // must never inherit a registered dialect's private URL grammar.
    return dialect.parseSessionLink?.(href) ?? null;
  }
  for (const dialect of dialects) {
    const target = dialect.parseSessionLink?.(href);
    if (target) return target;
  }
  return null;
}

export function getAcpDialect(harnessId = 'antigravity'): AcpDialect {
  const normalized = harnessId.trim().toLowerCase();
  if (!normalized) return standardDialect;
  for (const dialect of dialects) {
    if (dialect.id.trim().toLowerCase() === normalized) return dialect;
    if (dialect.aliases?.some(alias => alias.trim().toLowerCase() === normalized)) return dialect;
  }
  return standardDialect;
}
