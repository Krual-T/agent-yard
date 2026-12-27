import type { WorkspaceTurn } from '../conversation/turn-types.ts';

export interface AcpPlanProposal {
  turnId: string;
  itemId: string;
  text: string;
}

export interface LatestAcpPlanProposalOptions {
  planMode: boolean;
  resolvedTurnId?: string | null;
  resolvedTurnIds?: ReadonlySet<string> | null;
}

export function latestAcpPlanProposal(
  turns: readonly WorkspaceTurn[],
  options: LatestAcpPlanProposalOptions,
): AcpPlanProposal | undefined {
  if (!options.planMode) return undefined;
  const turn = turns.at(-1);
  if (
    !turn
    || turn.status !== 'completed'
    || turn.planResolved
    || turn.id === options.resolvedTurnId
    || options.resolvedTurnIds?.has(turn.id)
  ) return undefined;

  let fallback: AcpPlanProposal | undefined;
  for (let index = turn.items.length - 1; index >= 0; index--) {
    const item = turn.items[index];
    if (!item || typeof item.text !== 'string' || !item.text.trim()) continue;
    if (item.type === 'plan') {
      return { turnId: turn.id, itemId: item.id, text: item.text.trim() };
    }
    if (!fallback && turn.planMode === true && item.type === 'agentMessage') {
      fallback = { turnId: turn.id, itemId: item.id, text: item.text.trim() };
    }
  }
  return fallback;
}
