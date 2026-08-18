import { describe, expect, it } from 'vitest'
import type { ConversationNode, ToolResultNode } from '@deepseek-ai/dsh-client-runtime/client'
import { currentTurnToolResults, latestDirectUserSeq } from '../src/client/tool-workset.ts'

function result(callId: string, seq: number, text = callId): ToolResultNode {
  return {
    kind: 'tool-result',
    seq,
    time: seq * 1_000,
    callId,
    call: { name: 'bash', argsRaw: '{}' },
    callTime: seq * 1_000 - 500,
    content: [{ type: 'text', text }],
    isError: false,
    callView: { card: 'terminal', title: callId, description: callId },
    resultView: { card: 'terminal', output: text, exitCode: 0 },
    subCalls: [],
  }
}

describe('current-turn tool workset', () => {
  it('derives the boundary only from direct human messages, including steering', () => {
    const nodes: ConversationNode[] = [
      { kind: 'user', seq: 2, time: 2, content: [], source: { kind: 'system' } },
      { kind: 'user', seq: 4, time: 4, content: [], source: { kind: 'user' } },
      { kind: 'steering', messageId: 'steer-1' as never, seq: 6, time: 6, content: [], source: { kind: 'user' } },
      { kind: 'user', seq: 8, time: 8, content: [], source: { kind: 'context' } },
      { kind: 'user', seq: 10, time: 10, content: [], source: null },
    ]
    expect(latestDirectUserSeq(nodes)).toBe(10)
  })

  it('retains settled tools after the current direct-human boundary', () => {
    const nodes: ConversationNode[] = [result('old', 2), result('file', 5), result('terminal', 7)]
    expect(currentTurnToolResults(nodes, 3).map(node => node.callId)).toEqual(['file', 'terminal'])
  })

  it('clears every previous result when the next direct-human message advances the boundary', () => {
    const nodes: ConversationNode[] = [result('file', 5), result('terminal', 7)]
    expect(currentTurnToolResults(nodes, 8)).toEqual([])
  })

  it('keeps only the latest durable result for one call identity', () => {
    const nodes: ConversationNode[] = [result('same', 5, 'first'), result('same', 6, 'latest')]
    const retained = currentTurnToolResults(nodes, 3)
    expect(retained).toHaveLength(1)
    expect(retained[0]?.seq).toBe(6)
  })
})
