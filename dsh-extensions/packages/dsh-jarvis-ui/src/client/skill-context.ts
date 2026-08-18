import type { ConversationNode } from '@deepseek-ai/dsh-client-runtime/client'

/** One user-invoked Skill body projected from durable context metadata. */
export interface JarvisSkillContext {
  readonly seq: number
  readonly name: string
  readonly content: string
}

function sourceRecord(value: unknown): Readonly<Record<string, unknown>> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>>
    : null
}

/**
 * Return user-invoked Skill contexts belonging to the current direct-human turn.
 * The durable source identifies Skills; model-facing text is never reparsed.
 */
export function currentTurnSkillContexts(
  nodes: readonly ConversationNode[],
  humanBoundary: number,
): JarvisSkillContext[] {
  const skills: JarvisSkillContext[] = []
  for (const node of nodes) {
    if (node.kind !== 'context' || node.seq <= humanBoundary) continue
    const source = sourceRecord(node.source)
    if (source?.kind !== 'skill-invocation' || typeof source.name !== 'string' || source.name === '') continue
    const content = node.content
      .flatMap(block => block.type === 'text' ? [block.text] : [])
      .join('')
    skills.push({ seq: node.seq, name: source.name, content })
  }
  return skills
}

/** Bound one expanded Skill body without hiding that display truncation occurred. */
export function visibleSkillContent(content: string, limit = 20_000): string {
  return content.length <= limit
    ? content
    : `${content.slice(0, limit)}\n\n[界面已截断；完整内容仍保留在“对话”页的上下文注入记录中]`
}
