import type {
  AssistantBlock,
  AssistantMessageNode,
  ConversationNode,
  PartialAssistant,
  SteeringMessageNode,
  UserMessageNode,
} from '@deepseek-ai/dsh-client-runtime/client'

export type CommunicationAuthor = 'user' | 'assistant'
export type CommunicationStatus = 'streaming' | 'settled'
export type CommunicationImageAttachment = Extract<
  UserMessageNode['content'][number], { type: 'image' }
>['attachment']

export interface CommunicationEntry {
  readonly id: string
  readonly author: CommunicationAuthor
  readonly status: CommunicationStatus
  readonly seq: number | null
  readonly time: number | null
  readonly turn: number | null
  readonly step: number | null
  readonly text: string
  readonly images: readonly CommunicationImageAttachment[]
  readonly toolCallIds: readonly string[]
}

export interface CommunicationFlowProjection {
  /** The one message occupying the center reading surface. */
  readonly foreground: CommunicationEntry | null
  /** The latest settled message compacted when a tool phase takes the center. */
  readonly compact: CommunicationEntry | null
  /** User and visible Assistant communication in source order for the Reader. */
  readonly timeline: readonly CommunicationEntry[]
}

export function communicationSceneKey(entry: CommunicationEntry): string {
  return `${entry.turn ?? 'session'}:${entry.step ?? entry.id}`
}

export function presentCommunicationFlow(
  projection: CommunicationFlowProjection,
  collapsedSceneKey: string | null,
): CommunicationFlowProjection {
  const foreground = projection.foreground
  if (foreground === null || communicationSceneKey(foreground) !== collapsedSceneKey) return projection
  return {
    foreground: null,
    compact: projection.compact ?? foreground,
    timeline: projection.timeline,
  }
}

type HumanNode = UserMessageNode | SteeringMessageNode

function clipText(value: string, limit: number): string {
  const text = value.trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

function assistantText(blocks: readonly AssistantBlock[], limit = 20_000): string {
  return clipText(blocks.flatMap(block => block.kind === 'text' ? [block.text] : []).join('\n\n'), limit)
}

function assistantImages(blocks: readonly AssistantBlock[]): CommunicationImageAttachment[] {
  return blocks.flatMap(block => block.kind === 'image' ? [block.attachment] : [])
}

function humanText(node: HumanNode, limit = 20_000): string {
  return clipText(node.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n\n'), limit)
}

function humanImages(node: HumanNode): CommunicationImageAttachment[] {
  return node.content.flatMap(block => block.type === 'image' ? [block.attachment] : [])
}

function toolCallIds(blocks: readonly AssistantBlock[]): string[] {
  const ids: string[] = []
  for (const block of blocks) if (block.kind === 'tool-call') ids.push(block.callId)
  return ids
}

function humanSource(node: ConversationNode): node is HumanNode {
  if (node.kind !== 'user' && node.kind !== 'steering') return false
  const source = node.source as { kind?: unknown } | null
  return source === null || source.kind === 'user'
}

function stableHumanId(node: HumanNode): string {
  return node.kind === 'steering' ? `user:${String(node.messageId)}` : `user:${node.seq}`
}

function stableAssistantId(node: AssistantMessageNode): string {
  return node.messageId === undefined
    ? `assistant:${node.turn}:${node.step}:${String(node.seq)}`
    : `assistant:${String(node.messageId)}`
}

function humanEntry(node: HumanNode): CommunicationEntry | null {
  const text = humanText(node)
  const images = humanImages(node)
  if (!text && images.length === 0) return null
  return {
    id: stableHumanId(node),
    author: 'user',
    status: 'settled',
    seq: node.seq,
    time: node.time,
    turn: null,
    step: null,
    text,
    images,
    toolCallIds: [],
  }
}

function assistantEntry(node: AssistantMessageNode): CommunicationEntry | null {
  if (node.interrupted === true) return null
  const text = assistantText(node.blocks)
  const images = assistantImages(node.blocks)
  if (!text && images.length === 0) return null
  return {
    id: stableAssistantId(node),
    author: 'assistant',
    status: 'settled',
    seq: node.seq,
    time: node.time,
    turn: node.turn,
    step: node.step,
    text,
    images,
    toolCallIds: toolCallIds(node.blocks),
  }
}

function latestHumanBoundary(nodes: readonly ConversationNode[]): number {
  let boundary = -1
  for (const node of nodes) if (humanSource(node) && node.seq > boundary) boundary = node.seq
  return boundary
}

function toolTransitionAfter(
  nodes: readonly ConversationNode[],
  latest: CommunicationEntry,
  partial: PartialAssistant | null,
  toolNodes: readonly ConversationNode[],
  runningCallIds: readonly string[],
): boolean {
  if (latest.toolCallIds.length > 0 || runningCallIds.length > 0) return true
  for (const node of toolNodes) {
    if (node.kind === 'tool-result' && node.seq > (latest.seq ?? -1)) return true
  }
  let afterLatest = false
  for (const node of nodes) {
    if (node.kind === 'assistant' && stableAssistantId(node) === latest.id) {
      afterLatest = true
      continue
    }
    if (!afterLatest) continue
    if (node.kind === 'tool-result') return true
    if (node.kind === 'assistant' && node.interrupted !== true && toolCallIds(node.blocks).length > 0) return true
  }
  return partial !== null
    && partial.turn === latest.turn
    && partial.step >= (latest.step ?? 0)
    && toolCallIds(partial.blocks).length > 0
}

/**
 * Project one unified communication flow from the authoritative Conversation.
 *
 * Intermediate and final Assistant text have identical data and rendering. The
 * latest text stays in the center unless a subsequent tool phase compacts it.
 * Reader history is a projection only: no archive or read/unread lifecycle.
 */
export function projectCommunicationFlow(
  nodes: readonly ConversationNode[],
  partial: PartialAssistant | null,
  toolNodes: readonly ConversationNode[] = nodes,
  runningCallIds: readonly string[] = [],
): CommunicationFlowProjection {
  const timeline: CommunicationEntry[] = []
  for (const node of nodes) {
    const entry = humanSource(node)
      ? humanEntry(node)
      : node.kind === 'assistant' ? assistantEntry(node) : null
    if (entry !== null) timeline.push(entry)
  }
  timeline.sort((left, right) => (left.seq ?? Number.MAX_SAFE_INTEGER) - (right.seq ?? Number.MAX_SAFE_INTEGER))

  const boundary = latestHumanBoundary(nodes)
  const currentAssistant = timeline.filter(entry => entry.author === 'assistant' && (entry.seq ?? -1) > boundary)
  const latest = currentAssistant[currentAssistant.length - 1] ?? null
  const partialText = partial === null ? '' : assistantText(partial.blocks, 12_000)
  const partialImages = partial === null ? [] : assistantImages(partial.blocks)
  const streaming: CommunicationEntry | null = partial === null || (!partialText && partialImages.length === 0)
    ? null
    : {
        id: `partial:${partial.turn}:${partial.step}`,
        author: 'assistant',
        status: 'streaming',
        seq: null,
        time: null,
        turn: partial.turn,
        step: partial.step,
        text: partialText,
        images: partialImages,
        toolCallIds: toolCallIds(partial.blocks),
      }

  const completeTimeline = streaming === null ? timeline : [...timeline, streaming]
  if (streaming !== null) return { foreground: streaming, compact: null, timeline: completeTimeline }
  if (latest === null) return { foreground: null, compact: null, timeline: completeTimeline }
  return toolTransitionAfter(nodes, latest, partial, toolNodes, runningCallIds)
    ? { foreground: null, compact: latest, timeline: completeTimeline }
    : { foreground: latest, compact: null, timeline: completeTimeline }
}
