import { parseAcpSessionLink } from '@agent-yard/agent-core';
import { messageLinkTarget } from '../composer/composer-references.ts';

export type SessionLinkTarget =
  | { engine: 'codex'; id: string; hostId?: string }
  | { engine: 'acp'; id: string; harnessId: string };

export function resolveSessionLinkTarget(
  href: string,
  context: { engine?: 'codex' | 'acp'; harnessId?: string; hostId?: string } = {},
): SessionLinkTarget | null {
  const codex = messageLinkTarget(href);
  if (codex?.kind === 'thread') {
    return {
      engine: 'codex',
      id: codex.id,
      ...(codex.hostId ? { hostId: codex.hostId } : context.hostId ? { hostId: context.hostId } : {}),
    };
  }
  if (context.engine === 'codex') return null;
  const acp = parseAcpSessionLink(href, context.engine === 'acp' ? context.harnessId : undefined);
  return acp ? { engine: 'acp', id: acp.id, harnessId: acp.harnessId } : null;
}
