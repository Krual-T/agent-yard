import { describe, expect, it } from 'vitest'
import type { ConversationNode } from '@deepseek-ai/dsh-client-runtime/client'
import { currentTurnSkillContexts, visibleSkillContent } from '../src/client/skill-context.ts'

function contextNode(
  seq: number,
  source: unknown,
  content: readonly { type: 'text'; text: string }[],
): ConversationNode {
  return {
    kind: 'context',
    seq,
    time: 0,
    source,
    content,
    provenance: { role: 'injection', label: null },
    form: 'instructions',
  } as ConversationNode
}

describe('JARVIS Skill context projection', () => {
  it('selects only durable user-invoked Skill contexts after the current human boundary', () => {
    const nodes: ConversationNode[] = [
      contextNode(8, { kind: 'skill-invocation', name: 'older', form: 'instructions' }, [{ type: 'text', text: 'old' }]),
      contextNode(11, { kind: 'skill-catalog', form: 'catalog' }, [{ type: 'text', text: 'catalog' }]),
      contextNode(12, { kind: 'skill-invocation', name: 'j-space', form: 'instructions' }, [
        { type: 'text', text: '<skill_content>' },
        { type: 'text', text: 'body</skill_content>' },
      ]),
      contextNode(13, { kind: 'skill-invocation', name: '' }, [{ type: 'text', text: 'invalid' }]),
    ]

    expect(currentTurnSkillContexts(nodes, 10)).toEqual([{
      seq: 12,
      name: 'j-space',
      content: '<skill_content>body</skill_content>',
    }])
  })

  it('bounds expanded display and states where the complete content remains', () => {
    expect(visibleSkillContent('short', 8)).toBe('short')
    expect(visibleSkillContent('123456789', 8)).toBe(
      '12345678\n\n[界面已截断；完整内容仍保留在“对话”页的上下文注入记录中]',
    )
  })
})
