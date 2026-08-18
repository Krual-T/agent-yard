import type { ConversationNode, ToolResultNode } from '@deepseek-ai/dsh-client-runtime/client'

export function latestDirectUserSeq(nodes: readonly ConversationNode[]): number {
  let boundary = -1
  for (const node of nodes) {
    if (node.kind !== 'user' && node.kind !== 'steering') continue
    const source = node.source as { kind?: unknown } | null
    if ((source === null || source.kind === 'user') && node.seq > boundary) boundary = node.seq
  }
  return boundary
}

/**
 * Settled tools that still belong to the current direct-human turn.
 *
 * This is a scene projection, not an archive: advancing the direct user
 * boundary removes every older result without read/unread state.
 */
export function currentTurnToolResults(
  nodes: readonly ConversationNode[],
  humanBoundary: number,
): ToolResultNode[] {
  const byCallId = new Map<string, ToolResultNode>()
  for (const node of nodes) {
    if (node.kind !== 'tool-result' || node.seq <= humanBoundary) continue
    byCallId.delete(node.callId)
    byCallId.set(node.callId, node)
  }
  return [...byCallId.values()].sort((left, right) => left.seq - right.seq)
}
