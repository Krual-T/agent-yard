import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react'
import { MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  AssistantBlock,
  AssistantMessageNode,
  ClientContext,
  ConversationNode,
  ConversationSnapshot,
  RunningToolCall,
  SessionId,
  SessionSummary,
  SteeringMessageNode,
  ToolResultNode,
  UserMessageNode,
} from '@deepseek-ai/dsh-client-runtime/client'
import type {
  ConvViewProps,
  IConversation,
} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings-general/client'
import type { PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import type { ThemeRuntime, ThemeSnapshot } from '@deepseek-ai/dsh-client-ui-theme/client'
import type { GoalPhase, GoalProjection } from '@deepseek-ai/dsh-goal/client'
import type { TodoItem } from '@deepseek-ai/dsh-tool-todo/client'
import { CommandDeck, type CommandDeckInjected } from './command-deck.js'
import {
  JARVIS_USER_INDEX_KEY,
  type JarvisUserIndexItem,
  type JarvisUserIndexProjection,
} from '../user-index.js'
import {
  communicationSceneKey,
  presentCommunicationFlow,
  projectCommunicationFlow,
  type CommunicationEntry,
  type CommunicationImageAttachment,
} from './hud-communication.js'
import {
  HUD_INPUT_CARD_ID,
  HUD_RESPONSE_CARD_ID,
  type HudCardDescriptor,
  type HudPlacement,
  type HudSector,
} from './hud-layout.js'
import { createHudSceneStore, type HudSceneStore } from './hud-scene-store.js'
import { currentTurnSkillContexts, visibleSkillContent, type JarvisSkillContext } from './skill-context.js'
import { JARVIS_STYLES } from './styles.js'
import { centeredTaskScrollTop } from './task-board.js'
import { currentTurnToolResults, latestDirectUserSeq } from './tool-workset.js'
import { useHudLayout } from './use-hud-layout.js'

export const inject = ['slots', 'timer', 'conversation', 'sessions']

type CallView = RunningToolCall['callView']
type ResultView = ToolResultNode['resultView']
type OperationType = 'terminal' | 'editor' | 'file' | 'web' | 'finder' | 'agent'
type OperationStatus = 'running' | 'result' | 'error'

interface TimerService {
  timeout(callback: () => void, delay: number): () => void
}

interface HistoryWindowConversation {
  loadWindow(options: { anchorSeq: number }): Promise<void>
  loadLatest(): Promise<void>
}

function isHistoryWindowConversation(
  conversation: IConversation | undefined,
): conversation is IConversation & HistoryWindowConversation {
  if (conversation === undefined) return false
  const candidate = conversation as IConversation & Partial<HistoryWindowConversation>
  return typeof candidate.loadWindow === 'function' && typeof candidate.loadLatest === 'function'
}

interface JarvisOperation {
  callId: string
  key: string
  type: OperationType
  status: OperationStatus
  title: string
  target: string
  command: string
  payload: string
  lines: string[]
  error: boolean
}

interface AssistantCopy {
  text: string
  reasoning: string
  seq: number
}

interface CockpitProps extends ConvViewProps, PropsStore<HudSceneStore> {
  timerService: TimerService
  loadImage?: (attachment: CommunicationImageAttachment) => Promise<string>
  loadWindow?: (anchorSeq: number) => Promise<void>
  loadLatest?: () => Promise<void>
}

interface JarvisTrajectorySnapshot {
  readonly eventNodes: readonly ConversationNode[]
  readonly runningCalls: readonly RunningToolCall[]
}

const EMPTY_TRAJECTORY: JarvisTrajectorySnapshot = {
  eventNodes: [],
  runningCalls: [],
}

type SubagentStatus = 'running' | 'waiting' | 'returned' | 'inactive'

interface JarvisSubagent {
  readonly id: SessionId
  readonly parentId: SessionId
  readonly depth: number
  readonly label: string
  readonly mode: 'one-shot' | 'continuable' | 'unknown'
  readonly status: SubagentStatus
  readonly result: string
}

interface SubagentIdentityView {
  readonly mode: 'one-shot' | 'continuable'
  readonly label?: string
}

function trajectorySnapshot(snapshot: ConversationSnapshot): JarvisTrajectorySnapshot {
  const views = snapshot.views as unknown as {
    get(target: 'trajectory'): JarvisTrajectorySnapshot | undefined
  }
  return views.get('trajectory') ?? EMPTY_TRAJECTORY
}

function clip(value: string | undefined, limit: number): string {
  if (value === undefined) return ''
  const text = value.trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

function assistantText(blocks: readonly AssistantBlock[], kind: 'text' | 'reasoning', limit: number): string {
  const values: string[] = []
  for (const block of blocks) {
    if (kind === 'text' && block.kind === 'text') values.push(block.text)
    if (kind === 'reasoning' && block.kind === 'reasoning') values.push(block.text)
  }
  return clip(values.join('\n\n'), limit)
}

type ContentBlocks =
  | UserMessageNode['content']
  | SteeringMessageNode['content']
  | ToolResultNode['content']

function contentText(blocks: ContentBlocks, limit: number): string {
  const values: string[] = []
  for (const block of blocks) if (block.type === 'text') values.push(block.text)
  return clip(values.join('\n\n'), limit)
}

function recordOf(value: unknown): Readonly<Record<string, unknown>> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>>
    : null
}

function subagentIdentity(summary: SessionSummary): SubagentIdentityView | null {
  const projections = summary.projectionValues as Readonly<Record<string, unknown>> | undefined
  const value = recordOf(projections?.subagent)
  if (value === null || (value.mode !== 'one-shot' && value.mode !== 'continuable')) return null
  return {
    mode: value.mode,
    ...(typeof value.label === 'string' ? { label: value.label } : {}),
  }
}

function subagentSettlement(nodes: readonly ConversationNode[], id: SessionId): string {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if (node.kind !== 'user' && node.kind !== 'steering') continue
    const source = recordOf(node.source)
    if (source?.kind !== 'subagent-settled' || source.senderSessionId !== id) continue
    return contentText(node.content, 8_000)
  }
  return ''
}

function subagentNodes(
  root: SessionId,
  summaries: Readonly<Record<SessionId, SessionSummary>>,
  trajectoryNodes: readonly ConversationNode[],
): JarvisSubagent[] {
  const byParent = new Map<SessionId, SessionSummary[]>()
  for (const summary of Object.values(summaries)) {
    if (summary.origin !== 'subagent' || summary.parentId === undefined) continue
    const siblings = byParent.get(summary.parentId) ?? []
    siblings.push(summary)
    byParent.set(summary.parentId, siblings)
  }

  const values: JarvisSubagent[] = []
  const visited = new Set<SessionId>()
  const walk = (parent: SessionId, depth: number): void => {
    for (const summary of byParent.get(parent) ?? []) {
      if (visited.has(summary.id)) continue
      visited.add(summary.id)
      const identity = subagentIdentity(summary)
      const result = subagentSettlement(trajectoryNodes, summary.id)
      const status: SubagentStatus = summary.pendingInteraction !== undefined
        ? 'waiting'
        : summary.running
          ? 'running'
          : result || summary.completed
            ? 'returned'
            : 'inactive'
      values.push({
        id: summary.id,
        parentId: summary.parentId ?? parent,
        depth,
        label: (identity?.label ?? summary.displayTitle).trim(),
        mode: identity?.mode ?? 'unknown',
        status,
        result: result || (status === 'running'
          ? '正在执行，等待结构化返回'
          : status === 'waiting'
            ? '等待用户交互后继续'
            : status === 'returned'
              ? '结果已返回，完整内容保留在子会话'
              : '当前未运行；可继续会话可由父会话再次唤醒'),
      })
      walk(summary.id, depth + 1)
    }
  }
  walk(root, 0)
  return values
}

function isLiveSubagent(status: SubagentStatus): boolean {
  return status === 'running' || status === 'waiting'
}

function operationalSubagentIds(
  agents: readonly JarvisSubagent[],
  lingeringIds: ReadonlySet<SessionId>,
): Set<SessionId> {
  const byId = new Map(agents.map(agent => [agent.id, agent]))
  const visible = new Set<SessionId>()
  for (const agent of agents) {
    if (isLiveSubagent(agent.status) || lingeringIds.has(agent.id)) visible.add(agent.id)
  }
  for (const id of [...visible]) {
    let agent = byId.get(id)
    while (agent !== undefined) {
      const parent = byId.get(agent.parentId)
      if (parent === undefined || visible.has(parent.id)) break
      visible.add(parent.id)
      agent = parent
    }
  }
  return visible
}

function useOperationalSubagents(
  agents: readonly JarvisSubagent[],
  timerService: TimerService,
): readonly JarvisSubagent[] {
  const latestAgents = useRef(agents)
  latestAgents.current = agents
  const previousStatuses = useRef(new Map(agents.map(agent => [agent.id, agent.status])))
  const lingeringIds = useRef(new Set<SessionId>())
  const lingerTimers = useRef(new Map<SessionId, () => void>())
  const [visibleIds, setVisibleIds] = useState(
    () => operationalSubagentIds(agents, lingeringIds.current),
  )

  useEffect(() => {
    const presentIds = new Set(agents.map(agent => agent.id))
    for (const [id, dispose] of lingerTimers.current) {
      if (presentIds.has(id)) continue
      dispose()
      lingerTimers.current.delete(id)
      lingeringIds.current.delete(id)
    }

    for (const agent of agents) {
      const previous = previousStatuses.current.get(agent.id)
      if (isLiveSubagent(agent.status)) {
        lingeringIds.current.delete(agent.id)
        lingerTimers.current.get(agent.id)?.()
        lingerTimers.current.delete(agent.id)
        continue
      }
      if (previous === undefined || !isLiveSubagent(previous) || lingeringIds.current.has(agent.id)) continue
      lingeringIds.current.add(agent.id)
      const dispose = timerService.timeout(() => {
        lingerTimers.current.delete(agent.id)
        lingeringIds.current.delete(agent.id)
        setVisibleIds(operationalSubagentIds(latestAgents.current, lingeringIds.current))
      }, 2_400)
      lingerTimers.current.set(agent.id, dispose)
    }

    previousStatuses.current = new Map(agents.map(agent => [agent.id, agent.status]))
    setVisibleIds(operationalSubagentIds(agents, lingeringIds.current))
  }, [agents, timerService])

  useEffect(() => () => {
    for (const dispose of lingerTimers.current.values()) dispose()
    lingerTimers.current.clear()
  }, [])

  return useMemo(
    () => agents.filter(agent => visibleIds.has(agent.id)),
    [agents, visibleIds],
  )
}

function lastAssistant(nodes: readonly ConversationNode[]): AssistantCopy {
  let lastUserSeq = -1
  let assistant: AssistantMessageNode | undefined
  for (const node of nodes) {
    if ((node.kind === 'user' || node.kind === 'steering') && node.seq > lastUserSeq) lastUserSeq = node.seq
    if (node.kind === 'assistant' && (assistant === undefined || node.seq > assistant.seq)) assistant = node
  }
  if (assistant === undefined || assistant.seq <= lastUserSeq) return { text: '', reasoning: '', seq: -1 }
  return {
    text: assistantText(assistant.blocks, 'text', 20_000),
    reasoning: assistantText(assistant.blocks, 'reasoning', 8_000),
    seq: assistant.seq,
  }
}

function phaseText(phase: GoalPhase): string {
  if (phase === 'active') return 'Active'
  if (phase === 'paused') return 'Paused'
  if (phase === 'blocked') return 'Blocked'
  return 'Complete'
}

function internalTool(name: string): boolean {
  const tool = name.toLowerCase()
  return [
    'todo_write', 'get_goal', 'create_goal', 'update_goal', 'skill', 'list_agents',
    'job_list', 'job_output', 'job_kill', 'ask_user_question', 'todo_write',
  ].includes(tool) || tool.startsWith('cordis_')
}

function operationType(name: string, callView: CallView, resultView: ResultView): OperationType | null {
  const tool = name.toLowerCase()
  if (internalTool(tool)) return null
  const card = resultView?.card ?? callView?.card
  if (card === 'terminal') return 'terminal'
  if (card === 'diff') return 'editor'
  if (card === 'read' || tool === 'read' || tool === 'read_image') return 'file'
  if (card === 'web' || tool === 'web_search' || tool === 'web_fetch') return 'web'
  if (card === 'search' || tool === 'glob' || tool === 'grep') return 'finder'
  if (tool.includes('subagent') || tool === 'workflow' || tool === 'ralph') return 'agent'
  return null
}

function titleOf(name: string, callView: CallView, resultView: ResultView): string {
  return resultView?.title?.trim() || callView?.title?.trim() || name.trim() || 'Operation'
}

function targetOf(callView: CallView, resultView: ResultView): string {
  if (resultView?.card === 'read') return clip(resultView.path, 62)
  if (resultView?.card === 'web') {
    if (resultView.kind === 'fetch') return clip(resultView.url, 62)
    return resultView.sources[0] === undefined ? '' : clip(resultView.sources[0].url, 62)
  }
  if (resultView?.card === 'diff') return resultView.diffs[0] === undefined ? '' : clip(resultView.diffs[0].path, 62)
  if (resultView?.card === 'search') {
    if (resultView.shape === 'paths') return resultView.paths[0] === undefined ? '' : clip(resultView.paths[0], 62)
    return resultView.files[0] === undefined ? '' : clip(resultView.files[0].path, 62)
  }
  if (callView?.card === 'terminal') return clip(callView.cwd, 62)
  if (callView?.card === 'diff') return callView.diffs[0] === undefined ? '' : clip(callView.diffs[0].path, 62)
  if (callView?.card === 'generic') return callView.locations?.[0] === undefined ? '' : clip(callView.locations[0].path, 62)
  return ''
}

function writePayload(callView: CallView, resultView: ResultView): string {
  if (resultView?.card === 'diff') return resultView.diffs[0] === undefined ? '' : clip(resultView.diffs[0].newText, 20_000)
  if (callView?.card === 'diff') return callView.diffs[0] === undefined ? '' : clip(callView.diffs[0].newText, 20_000)
  return ''
}

function operationFromRunning(call: RunningToolCall): JarvisOperation | null {
  const type = operationType(call.name, call.callView, null)
  if (type === null) return null
  return {
    callId: call.callId,
    key: `operation:${call.callId}`,
    type,
    status: 'running',
    title: titleOf(call.name, call.callView, null),
    target: targetOf(call.callView, null),
    command: call.callView?.card === 'terminal' ? call.callView.title.trim() : '',
    payload: type === 'editor' ? writePayload(call.callView, null) : '',
    lines: [],
    error: false,
  }
}

function resultLines(node: ToolResultNode): string[] {
  const resultView = node.resultView
  if (resultView?.card === 'terminal') return (resultView.output ?? '').split(/\r?\n/u).filter(Boolean).slice(0, 24)
  if (resultView?.card === 'read') return resultView.lines.map(line => `${line.number}: ${line.text}`).slice(0, 24)
  if (resultView?.card === 'web') {
    if (resultView.kind === 'fetch') return [`${resultView.statusCode} · ${resultView.url}`]
    return resultView.sources.map(source => source.title?.trim() || source.url).slice(0, 12)
  }
  if (resultView?.card === 'search') {
    if (resultView.shape === 'paths') return resultView.paths.slice(0, 24)
    return resultView.files.flatMap(file => file.matches.map(match => `${file.path}:${match.lineNumber} · ${match.line}`)).slice(0, 24)
  }
  if (resultView?.card === 'diff') return resultView.diffs.map(diff => diff.path).slice(0, 12)
  const fallback = contentText(node.content, 8_000)
  return fallback ? fallback.split(/\r?\n/u).filter(Boolean).slice(0, 24) : []
}

function operationFromResult(node: ToolResultNode): JarvisOperation | null {
  const name = node.call?.name ?? node.callId
  const type = operationType(name, node.callView, node.resultView)
  if (type === null) return null
  return {
    callId: node.callId,
    key: `operation:${node.callId}`,
    type,
    status: node.isError ? 'error' : 'result',
    title: titleOf(name, node.callView, node.resultView),
    target: targetOf(node.callView, node.resultView),
    command: node.callView?.card === 'terminal' ? node.callView.title.trim() : '',
    payload: type === 'editor' ? writePayload(node.callView, node.resultView) : '',
    lines: resultLines(node),
    error: node.isError,
  }
}

function turnResultOperations(nodes: readonly ConversationNode[], humanBoundary: number): JarvisOperation[] {
  const values: JarvisOperation[] = []
  for (const node of currentTurnToolResults(nodes, humanBoundary)) {
    const value = operationFromResult(node)
    if (value !== null) values.push(value)
  }
  return values
}

function mergeTurnOperations(results: readonly JarvisOperation[], running: readonly JarvisOperation[]): JarvisOperation[] {
  const byCallId = new Map<string, JarvisOperation>()
  for (const operation of results) byCallId.set(operation.callId, operation)
  for (const operation of running) byCallId.set(operation.callId, operation)
  return [...byCallId.values()]
}

function runningOperations(calls: readonly RunningToolCall[]): JarvisOperation[] {
  const values: JarvisOperation[] = []
  for (const call of calls) {
    const value = operationFromRunning(call)
    if (value !== null) values.push(value)
  }
  return values
}

function recentArtifacts(nodes: readonly ConversationNode[]): string[] {
  const values: string[] = []
  for (let index = nodes.length - 1; index >= 0 && values.length < 6; index -= 1) {
    const node = nodes[index]
    if (node.kind !== 'tool-result') continue
    const name = node.call?.name ?? node.callId
    if (operationType(name, node.callView, node.resultView) !== 'editor') continue
    const target = targetOf(node.callView, node.resultView)
    if (target && !values.includes(target)) values.push(target)
  }
  return values
}

function Typewriter({ text, limit = 120, live = false }: { text: string; limit?: number; live?: boolean }): ReactElement {
  return <div className={`jox2-typewriter${live ? ' is-live' : ''}`}>
    <span>{clip(text, limit)}</span>
    {live ? <i /> : null}
  </div>
}

function CardMarkdown({
  text,
  className = '',
  streaming = false,
}: {
  text: string
  className?: string
  streaming?: boolean
}): ReactElement {
  return <div className={`jox2-md ${className}`}><MarkdownText text={text} streaming={streaming} /></div>
}

function reasoningFrames(text: string): readonly string[] {
  const frames: string[] = []
  for (const line of text.replace(/\r/gu, '').split(/\n+/u)) {
    const matches = line.match(/[^。！？!?；;]+[。！？!?；;]?/gu)
    if (matches === null) continue
    for (const match of matches) {
      const frame = match.trim()
      if (frame) frames.push(frame)
    }
  }
  return frames
}

function RollingReasoning({ text, streaming }: { text: string; streaming: boolean }): ReactElement | null {
  const frames = useMemo(() => reasoningFrames(text), [text])
  const current = frames[frames.length - 1] ?? ''
  const previous = frames[frames.length - 2] ?? ''
  if (!current) return null
  return <div className={`jox2-core-reasoning${previous ? '' : ' single'}`}>
    <div className="jox2-reasoning-track" key={`${frames.length}:${streaming ? 'live' : 'settled'}`}>
      {previous ? <CardMarkdown className="jox2-reasoning-line previous" text={previous} /> : null}
      <CardMarkdown className="jox2-reasoning-line current" text={current} streaming={streaming} />
    </div>
  </div>
}

type CardSize = 'sm' | 'md' | 'lg'

function contentTier(values: readonly string[], itemCount = 1): CardSize {
  let length = 0
  let lineCount = 0
  for (const value of values) {
    length += value.length
    lineCount += value.split('\n').length
  }
  if (length > 360 || lineCount > 6 || itemCount > 4) return 'lg'
  if (length > 120 || lineCount > 2 || itemCount > 1) return 'md'
  return 'sm'
}

function WindowHeader({ label, state }: { label: string; state: string }): ReactElement {
  return <header>
    <span className="jox2-lights"><i /><i /><i /></span>
    <strong>{label}</strong>
    <b>{state}</b>
  </header>
}

function OperationBody({ op }: { op: JarvisOperation }): ReactElement {
  if (op.type === 'file') return <div className="jox2-window-body">
    <WindowHeader label="File viewer" state={op.status === 'running' ? 'Opening' : op.error ? 'Failed' : 'Acquired'} />
    <div className="jox2-path">{op.target || op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-code">{op.lines.map((line, index) => <div key={index}>{line}</div>)}<i /></div>
      : <div className="jox2-scan"><i /><span>Locating · Opening · Reading</span></div>}
  </div>

  if (op.type === 'web') return <div className="jox2-window-body">
    <WindowHeader label="Web search" state={op.status === 'running' ? 'Searching' : op.error ? 'Failed' : 'Sources found'} />
    <div className="jox2-search">⌕ {op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-list">{op.lines.map((line, index) => <div key={index}><i /><span>{line}</span></div>)}</div>
      : <div className="jox2-net"><i /><i /><i /><i /><span>Discovering live sources</span></div>}
  </div>

  if (op.type === 'finder') return <div className="jox2-window-body">
    <WindowHeader label="Content scan" state={op.status === 'running' ? 'Scanning' : op.error ? 'Failed' : op.lines.length > 0 ? 'Matches found' : 'No matches'} />
    <div className="jox2-path">{op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-list">{op.lines.map((line, index) => <div key={index}><span>◇</span><b>{line}</b></div>)}</div>
      : op.status === 'running'
        ? <div className="jox2-content-scan" role="status">
            <div className="jox2-content-field" aria-hidden="true"><i /><span /><span /><span /><span /><span /></div>
            <span>Scanning workspace content</span>
          </div>
        : <div className={`jox2-content-empty${op.error ? ' is-error' : ''}`}>
            <strong>{op.error ? 'Scan interrupted' : 'No content matches'}</strong>
            <span>{op.error ? 'Open Trajectory for tool details' : 'Search completed without matches'}</span>
          </div>}
  </div>

  if (op.type === 'editor') return <div className="jox2-window-body">
    <WindowHeader label="Editor" state={op.status === 'running' ? 'Writing' : op.error ? 'Write failed' : 'Applied'} />
    <div className="jox2-path">{op.target || op.title}</div>
    <div className="jox2-editor"><span>+</span>{op.payload ? <Typewriter text={op.payload} limit={2_000} live={op.status === 'running'} /> : 'Preparing structured change…'}</div>
  </div>

  if (op.type === 'terminal') return <div className="jox2-window-body">
    <WindowHeader label="Terminal" state={op.status === 'running' ? 'Running' : op.error ? 'Failed' : 'Complete'} />
    <div className="jox2-path">{op.target || 'Session workspace'}</div>
    <div className="jox2-terminal"><div><span>$ </span><Typewriter text={op.command || op.title} limit={2_000} live={op.status === 'running'} /></div>{op.lines.map((line, index) => <p key={index}>{line}</p>)}</div>
  </div>

  return <div className="jox2-window-body">
    <WindowHeader label="Agent node" state={op.status === 'running' ? 'Deployed' : op.error ? 'Lost' : 'Returned'} />
    <div className="jox2-agent"><i /><CardMarkdown text={op.title} /></div>
  </div>
}

function OperationWindow({ op }: { op: JarvisOperation }): ReactElement {
  const tier = contentTier([op.title, op.payload ?? '', op.command ?? '', ...op.lines], op.lines.length)
  return <section className={`jox2-operation status-${op.status} size-${tier}`}>
    <OperationBody op={op} />
  </section>
}

function sameOperation(left: JarvisOperation, right: JarvisOperation): boolean {
  return left.callId === right.callId
    && left.key === right.key
    && left.type === right.type
    && left.status === right.status
    && left.title === right.title
    && left.target === right.target
    && left.command === right.command
    && left.payload === right.payload
    && left.error === right.error
    && left.lines.length === right.lines.length
    && left.lines.every((line, index) => line === right.lines[index])
}

const MemoOperationWindow = React.memo(OperationWindow, (left, right) => sameOperation(left.op, right.op))

interface AmbientCardProps {
  className: string
  label: string
  badge?: string
  title: string
  lines?: readonly string[]
}

function AmbientCard({ className, label, badge, title, lines = [] }: AmbientCardProps): ReactElement {
  const tier = contentTier([title, ...lines], lines.length + 1)
  return <section className={`jox2-ambient ${className} size-${tier}`}>
    <header><span>{label}</span>{badge ? <b>{badge}</b> : null}</header>
    <div className="jox2-card-scroll">
      <CardMarkdown className="jox2-card-title" text={title} />
      {lines.length > 0 ? <div className="jox2-card-lines">{lines.map((line, index) => <CardMarkdown key={index} text={line} />)}</div> : null}
    </div>
  </section>
}

function artifactParts(path: string): { name: string; parent: string; type: string } {
  const normalized = path.replace(/\\/gu, '/')
  const parts = normalized.split('/').filter(Boolean)
  const name = parts.pop() ?? normalized
  const parentParts = parts.length > 3 ? ['…', ...parts.slice(-3)] : parts
  const extension = name.includes('.') ? name.split('.').pop() ?? '' : ''
  return {
    name,
    parent: parentParts.join('/') || '.',
    type: extension.length > 0 && extension.length <= 5 ? extension.toUpperCase() : 'FILE',
  }
}

function ArtifactsCard({ paths }: { paths: readonly string[] }): ReactElement | null {
  if (paths.length === 0) return null
  const tier = contentTier(paths, paths.length)
  return <section className={`jox2-ambient artifacts size-${tier}`}>
    <header><span>Artifacts</span><b>{paths.length}</b></header>
    <ul className="jox2-artifact-list">
      {paths.map(path => {
        const artifact = artifactParts(path)
        return <li key={path} title={path}>
          <span>{artifact.type}</span>
          <div><strong>{artifact.name}</strong><small>{artifact.parent}</small></div>
        </li>
      })}
    </ul>
  </section>
}

function SkillContextCard({ skills }: { skills: readonly JarvisSkillContext[] }): ReactElement | null {
  if (skills.length === 0) return null
  return <section className="jox2-skill-context" aria-label="当前轮已加载的 Skill">
    <header><span>Loaded skills</span><b>{skills.length}</b></header>
    <div className="jox2-skill-list">
      {skills.map(skill => <details key={`${skill.seq}:${skill.name}`}>
        <summary><span>/{skill.name}</span><b>查看指令</b></summary>
        <pre>{visibleSkillContent(skill.content)}</pre>
      </details>)}
    </div>
  </section>
}

function TaskBoardCard({
  items,
  goal,
}: {
  items: readonly TodoItem[]
  goal: GoalProjection['goal'] | null
}): ReactElement | null {
  const tier = contentTier(items.map(item => item.content), items.length)
  const listRef = useRef<HTMLOListElement>(null)
  const activeIndex = items.findIndex(item => item.status === 'in_progress')
  const activeContent = activeIndex < 0 ? undefined : items[activeIndex]?.content
  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>('[aria-current="step"]')
    if (list === null || list === undefined || active === null || active === undefined) return
    const listRect = list.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const itemOffsetTop = activeRect.top - listRect.top + list.scrollTop
    list.scrollTo({
      top: centeredTaskScrollTop(list.clientHeight, list.scrollHeight, itemOffsetTop, activeRect.height),
      behavior: 'smooth',
    })
  }, [activeIndex, activeContent, items.length])
  if (items.length === 0) return null
  const completedCount = items.filter(item => item.status === 'completed').length
  return <section className={`jox2-ambient next jox2-next-actions size-${tier}`}>
    <header><span>Task board</span><b>{completedCount}/{items.length} complete</b></header>
    <ol ref={listRef}>
      {items.map((item, index) => {
        const condition = item.status === 'completed'
          ? 'Completed · 已完成'
          : item.status === 'in_progress'
            ? 'In progress · 当前执行中'
            : goal?.blockedReason !== undefined
              ? `Blocked · ${goal.blockedReason.message}`
              : goal?.phase === 'paused'
                ? 'Paused · Goal 当前已暂停'
                : 'Ready · 等待执行'
        return <li
          aria-current={item.status === 'in_progress' ? 'step' : undefined}
          className={`status-${item.status}`}
          key={`${index}:${item.content}`}
        >
          <span>Task {String(index + 1).padStart(2, '0')}</span>
          <CardMarkdown className="jox2-next-title" text={item.content} />
          <CardMarkdown className="jox2-next-condition" text={condition} />
          {item.status === 'completed' ? null : <small>Done when · Todo 在轨迹中变为 completed</small>}
        </li>
      })}
    </ol>
  </section>
}

function subagentStatusLabel(status: SubagentStatus): string {
  if (status === 'running') return 'Running'
  if (status === 'waiting') return 'Waiting'
  if (status === 'returned') return 'Returned'
  return 'Inactive'
}

function SubagentTree({
  parentId,
  byParent,
  nested = false,
}: {
  parentId: SessionId
  byParent: ReadonlyMap<SessionId, readonly JarvisSubagent[]>
  nested?: boolean
}): ReactElement | null {
  const children = byParent.get(parentId) ?? []
  if (children.length === 0) return null
  return <div className={nested ? 'jox2-agent-children' : 'jox2-agent-roots'}>
    {children.map(agent => <div className={`jox2-agent-entry status-${agent.status}`} key={agent.id}>
      <article className={`jox2-agent-node status-${agent.status}`}>
        <header><span>Agent · {String(agent.id).slice(0, 8)}</span><b>{subagentStatusLabel(agent.status)}</b></header>
        <CardMarkdown className="jox2-agent-title" text={agent.label} />
        <CardMarkdown className="jox2-agent-result" text={agent.result} />
        <small>{agent.mode.charAt(0).toUpperCase() + agent.mode.slice(1)} · Depth {agent.depth + 1}</small>
      </article>
      <SubagentTree parentId={agent.id} byParent={byParent} nested />
    </div>)}
  </div>
}

function SubagentGraph({
  root,
  agents,
}: {
  root: SessionId
  agents: readonly JarvisSubagent[]
}): ReactElement | null {
  const tier = contentTier(agents.flatMap(agent => [agent.label, agent.result]), agents.length)
  const byParent = useMemo(() => {
    const groups = new Map<SessionId, JarvisSubagent[]>()
    for (const agent of agents) {
      const siblings = groups.get(agent.parentId) ?? []
      siblings.push(agent)
      groups.set(agent.parentId, siblings)
    }
    return groups
  }, [agents])
  if (agents.length === 0) return null
  const active = agents.filter(agent => isLiveSubagent(agent.status)).length
  return <section className={`jox2-agent-graph size-${tier}`}>
    <header><span>Agent network</span><b>{active}/{agents.length} active</b></header>
    <div className="jox2-agent-tree">
      <SubagentTree parentId={root} byParent={byParent} />
    </div>
  </section>
}

interface CommunicationProps {
  entry: CommunicationEntry | null
  onOpen(id: string): void
}

function activateOnKeyboard(event: React.KeyboardEvent, activate: () => void): void {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  activate()
}

function CommunicationLayer({ entry, onOpen }: CommunicationProps): ReactElement | null {
  if (entry === null || !entry.text) return null
  const tier = contentTier([entry.text])
  const open = (): void => onOpen(entry.id)
  return <section
    className={`jox2-response size-${tier}`}
    aria-label="打开完整会话记录"
    data-communication-status={entry.status}
    role="button"
    tabIndex={0}
    onClick={open}
    onKeyDown={event => activateOnKeyboard(event, open)}
  >
    <CardMarkdown className="jox2-response-text" text={entry.text} streaming={entry.status === 'streaming'} />
    <span className="jox2-response-open">点击完整阅读</span>
  </section>
}

function LatestCommunicationCard({ entry, onOpen }: { entry: CommunicationEntry; onOpen(id: string): void }): ReactElement {
  const open = (): void => onOpen(entry.id)
  return <article
    className="jox2-communication-card jox2-latest-communication"
    role="button"
    tabIndex={0}
    aria-label="打开最新回复与会话记录"
    onClick={open}
    onKeyDown={event => activateOnKeyboard(event, open)}
  >
    <header><span>Jarvis</span><b>Latest</b></header>
    <CardMarkdown className="jox2-communication-preview" text={entry.text} />
    <footer><span>Step {entry.step ?? '—'}</span><b>完整阅读</b></footer>
  </article>
}

type CommunicationImageLoader = (attachment: CommunicationImageAttachment) => Promise<string>

function communicationImageFit(attachment: CommunicationImageAttachment): { width: number; height: number } {
  const natural = attachment.width / attachment.height
  const ratio = Math.min(4, Math.max(.25, natural))
  const box = ratio >= 1 ? { width: 360, height: 360 / ratio } : { width: 320 * ratio, height: 320 }
  const scale = Math.min(1, attachment.width / box.width, attachment.height / box.height)
  return { width: Math.max(1, Math.round(box.width * scale)), height: Math.max(1, Math.round(box.height * scale)) }
}

function CommunicationImage({
  attachment,
  load,
  onPreview,
}: {
  attachment: CommunicationImageAttachment
  load?: CommunicationImageLoader
  onPreview(src: string, alt: string): void
}): ReactElement {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    setSrc(null)
    setFailed(false)
    if (load === undefined) {
      setFailed(true)
      return
    }
    void load(attachment).then((url) => { if (live) setSrc(url) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [attachment, load])
  const alt = attachment.name ?? '消息图片'
  const fit = useMemo(() => communicationImageFit(attachment), [attachment])
  return <button
    type="button"
    className="jox2-communication-image"
    data-image-state={failed ? 'failed' : src === null ? 'loading' : 'ready'}
    aria-label={src === null ? alt : `查看原图：${alt}`}
    style={fit}
    onClick={() => { if (src !== null) onPreview(src, alt) }}
  >
    {src === null ? <span>{failed ? '图片加载失败' : '正在加载图片'}</span> : <img src={src} alt={alt} loading="lazy" />}
  </button>
}

function readerPaint(): Promise<void> {
  return new Promise(resolve => {
    requestAnimationFrame(() => { requestAnimationFrame(() => resolve()) })
  })
}

function CommunicationReader({
  entries,
  userIndex,
  focusId,
  loadImage,
  loadWindow,
  onClose,
}: {
  entries: readonly CommunicationEntry[]
  userIndex?: JarvisUserIndexProjection
  focusId: string | null
  loadImage?: CommunicationImageLoader
  loadWindow?: (anchorSeq: number) => Promise<void>
  onClose(): void
}): ReactElement {
  const listRef = useRef<HTMLDivElement>(null)
  const entryRefs = useRef(new Map<string, HTMLElement>())
  const entrySeqRefs = useRef(new Map<number, HTMLElement>())
  const userEntries = useMemo(() => entries.filter(entry => entry.author === 'user'), [entries])
  const fallbackUserIndex = useMemo<readonly JarvisUserIndexItem[]>(() => userEntries.flatMap(entry => entry.seq === null ? [] : [{
    id: entry.id,
    seq: entry.seq,
    time: entry.time ?? 0,
    preview: clip(entry.text || '图片消息', 96),
    imageCount: entry.images.length,
  }]), [userEntries])
  const userKeys = userIndex?.items ?? fallbackUserIndex
  const [activeUserSeq, setActiveUserSeq] = useState<number | null>(null)
  const [hoveredUserSeq, setHoveredUserSeq] = useState<number | null>(null)
  const [loadingUserSeq, setLoadingUserSeq] = useState<number | null>(null)
  const [unavailableUserSeq, setUnavailableUserSeq] = useState<number | null>(null)
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null)
  const onCloseRef = useRef(onClose)
  const navigationGeneration = useRef(0)
  onCloseRef.current = onClose
  useEffect(() => {
    const closeOutside = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Element && target.closest('.jox2-communication-reader') !== null) return
      onCloseRef.current()
    }
    document.addEventListener('pointerdown', closeOutside, true)
    return () => {
      navigationGeneration.current += 1
      document.removeEventListener('pointerdown', closeOutside, true)
    }
  }, [])
  const updateActiveUser = (): void => {
    const list = listRef.current
    if (list === null || userEntries.length === 0) return
    const threshold = list.scrollTop + Math.min(140, list.clientHeight * .28)
    let active = userEntries[0]?.seq ?? null
    for (const entry of userEntries) {
      if (entry.seq === null) continue
      const element = entryRefs.current.get(entry.id)
      if (element === undefined || element.offsetTop > threshold) break
      active = entry.seq
    }
    setActiveUserSeq(active)
  }
  const scrollToEntry = (id: string, behavior: ScrollBehavior = 'smooth'): void => {
    const list = listRef.current
    const target = entryRefs.current.get(id)
    if (list === null || target === undefined) return
    list.scrollTo({ top: Math.max(0, target.offsetTop - 18), behavior })
    const seq = Number(target.dataset.communicationSeq)
    if (Number.isFinite(seq)) setActiveUserSeq(seq)
  }
  const scrollToUserSeq = (seq: number, behavior: ScrollBehavior = 'smooth'): boolean => {
    const list = listRef.current
    const target = entrySeqRefs.current.get(seq)
    if (list === null || target === undefined) return false
    list.scrollTo({ top: Math.max(0, target.offsetTop - 18), behavior })
    setActiveUserSeq(seq)
    return true
  }
  const navigateToUser = async (seq: number): Promise<void> => {
    const generation = navigationGeneration.current + 1
    navigationGeneration.current = generation
    setUnavailableUserSeq(null)
    if (scrollToUserSeq(seq)) return
    if (loadWindow === undefined) {
      setUnavailableUserSeq(seq)
      return
    }
    setLoadingUserSeq(seq)
    try {
      await loadWindow(seq)
      await readerPaint()
      if (generation !== navigationGeneration.current) return
      if (!scrollToUserSeq(seq, 'auto')) setUnavailableUserSeq(seq)
    } catch {
      if (generation === navigationGeneration.current) setUnavailableUserSeq(seq)
    } finally {
      if (generation === navigationGeneration.current) setLoadingUserSeq(null)
    }
  }
  useEffect(() => {
    const list = listRef.current
    if (list === null) return
    const target = focusId === null ? undefined : entryRefs.current.get(focusId)
    if (target !== undefined) list.scrollTop = Math.max(0, target.offsetTop - Math.round(list.clientHeight * .22))
    else list.scrollTop = list.scrollHeight
    updateActiveUser()
  }, [focusId])
  useEffect(() => {
    if (preview === null) return
    const close = (event: KeyboardEvent): void => { if (event.key === 'Escape') setPreview(null) }
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('keydown', close) }
  }, [preview])
  const pianoDensity = userKeys.length > 96 ? ' is-crowded' : userKeys.length > 48 ? ' is-dense' : ''
  const hoveredUserIndex = hoveredUserSeq === null
    ? -1
    : userKeys.findIndex(candidate => candidate.seq === hoveredUserSeq)
  return <section className="jox2-communication-reader" aria-label="会话记录">
    <header><span>Communication</span><b>{entries.length} loaded · {userKeys.length} user</b><button type="button" onClick={onClose} aria-label="关闭会话记录">×</button></header>
    <div className="jox2-communication-reader-body">
      <nav className={`jox2-communication-piano${pianoDensity}`} aria-label="全部用户消息快速导航">
        {userKeys.map((item, index) => {
          const active = item.seq === activeUserSeq
          const loading = item.seq === loadingUserSeq
          const unavailable = item.seq === unavailableUserSeq
          const hoverDistance = hoveredUserIndex < 0 ? -1 : Math.abs(index - hoveredUserIndex)
          const proximity = hoverDistance < 0 || hoverDistance > 3 ? 'rest' : String(hoverDistance)
          return <button
            key={`${item.seq}:${item.id}`}
            type="button"
            className={`${active ? 'is-active' : ''}${loading ? ' is-loading' : ''}${unavailable ? ' is-unavailable' : ''}`}
            data-hover-distance={proximity}
            data-has-image={item.imageCount > 0 ? 'true' : 'false'}
            aria-label={`跳转到第 ${index + 1} 条用户消息：${item.preview}`}
            aria-current={active ? 'true' : undefined}
            aria-busy={loading ? 'true' : undefined}
            onMouseEnter={() => setHoveredUserSeq(item.seq)}
            onMouseLeave={() => setHoveredUserSeq(current => current === item.seq ? null : current)}
            onFocus={() => setHoveredUserSeq(item.seq)}
            onBlur={() => setHoveredUserSeq(current => current === item.seq ? null : current)}
            onClick={() => { void navigateToUser(item.seq) }}
          >
            <i />
            <span className="jox2-piano-tooltip" role="tooltip">
              <b>User {String(index + 1).padStart(2, '0')}</b>
              <em>{item.preview}</em>
              {loading ? <small>正在加载历史正文…</small> : unavailable ? <small>该消息当前无法载入</small> : item.imageCount > 0 ? <small>{item.imageCount} 张图片</small> : null}
            </span>
          </button>
        })}
      </nav>
      <div ref={listRef} className="jox2-communication-timeline" onScroll={updateActiveUser}>
        {entries.map(entry => <article
          key={entry.id}
          ref={(element) => {
            if (element === null) {
              entryRefs.current.delete(entry.id)
              if (entry.seq !== null) entrySeqRefs.current.delete(entry.seq)
            } else {
              entryRefs.current.set(entry.id, element)
              if (entry.seq !== null) entrySeqRefs.current.set(entry.seq, element)
            }
          }}
          className={`jox2-communication-entry is-${entry.author}`}
          data-communication-entry-id={entry.id}
          data-communication-seq={entry.seq ?? undefined}
          data-communication-status={entry.status}
        >
          <header><strong>{entry.author === 'user' ? 'You' : 'Jarvis'}</strong><span>{entry.status === 'streaming' ? 'Streaming' : entry.step === null ? '' : `Step ${entry.step}`}</span></header>
          {entry.images.length > 0 ? <div className="jox2-communication-images">
            {entry.images.map((attachment, index) => <CommunicationImage
              key={`${String(attachment.attachmentId)}:${index}`}
              attachment={attachment}
              load={loadImage}
              onPreview={(src, alt) => setPreview({ src, alt })}
            />)}
          </div> : null}
          {entry.text ? <CardMarkdown text={entry.text} streaming={entry.status === 'streaming'} /> : null}
        </article>)}
      </div>
    </div>
    {preview !== null ? <div
      className="jox2-communication-lightbox"
      role="button"
      tabIndex={0}
      aria-label="关闭图片预览"
      onClick={event => { if (event.currentTarget === event.target) setPreview(null) }}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setPreview(null) }}
    ><img src={preview.src} alt={preview.alt} /><button type="button" onClick={() => setPreview(null)} aria-label="关闭图片预览">×</button></div> : null}
  </section>
}

type HudCardPhase = 'context' | 'running' | 'result' | 'error' | 'communication'

interface HudRenderCard {
  readonly descriptor: HudCardDescriptor
  readonly phase: HudCardPhase
  readonly summary: string
  readonly content: ReactNode
}

function cardEstimate(kind: string, tier: CardSize): { width: number; height: number } {
  if (kind === 'communication') return tier === 'lg' ? { width: 430, height: 190 } : tier === 'md' ? { width: 360, height: 150 } : { width: 310, height: 118 }
  if (kind === 'operation') return tier === 'lg' ? { width: 400, height: 240 } : tier === 'md' ? { width: 390, height: 220 } : { width: 360, height: 180 }
  if (kind === 'task-board' || kind === 'agents') return tier === 'lg' ? { width: 440, height: 340 } : tier === 'md' ? { width: 390, height: 270 } : { width: 320, height: 210 }
  return tier === 'lg' ? { width: 430, height: 300 } : tier === 'md' ? { width: 360, height: 230 } : { width: 300, height: 165 }
}

function operationSectorPreferences(type: OperationType): readonly HudSector[] {
  if (type === 'terminal') return ['sw', 'w', 's', 'se']
  if (type === 'editor') return ['se', 'e', 's', 'sw']
  if (type === 'file') return ['nw', 'w', 'n', 'sw']
  if (type === 'web') return ['ne', 'e', 'n', 'se']
  if (type === 'finder') return ['e', 'se', 'ne', 's']
  return ['w', 'sw', 'e', 'se']
}

function HudPlacedCard({ card, placement }: {
  card: HudRenderCard
  placement?: HudPlacement
}): ReactElement {
  const style: CSSProperties = placement === undefined
    ? { zIndex: 0, transform: 'translate3d(-10000px,0,0) scale(1)' }
    : {
        zIndex: placement.zIndex,
        transform: `translate3d(${placement.x}px, ${placement.y}px, 0) scale(${placement.scale})`,
      }
  return <div
    className={`jox2-hud-card kind-${card.descriptor.kind} phase-${card.phase}${placement === undefined ? ' is-overflow' : ''}`}
    data-hud-card-id={card.descriptor.id}
    data-hud-card-layer={placement?.layer ?? card.descriptor.layer ?? 'content'}
    data-hud-sector={placement?.sector}
    data-hud-scale={placement?.scale}
    aria-hidden={placement === undefined ? 'true' : undefined}
    style={style}
  >
    {card.content}
  </div>
}

function Cockpit(props: CockpitProps): ReactElement {
  const snapshot = props.useSession(value => value)
  const inputViewportRect = props.useStore(state => state.input?.viewportRect ?? null)
  const sessionSummaries = props.useSessions(state => state.byId)
  const trajectory = trajectorySnapshot(snapshot)
  const todosProjection = props.useProjection('todos')
  const goalProjection = props.useProjection('goal')
  const userIndex = props.useProjection(JARVIS_USER_INDEX_KEY)
  const todos: readonly TodoItem[] = todosProjection ?? []
  const goal: GoalProjection['goal'] | null = goalProjection?.goal ?? null
  const running = useMemo(() => runningOperations(trajectory.runningCalls), [trajectory.runningCalls])
  const allSubagents = useMemo(
    () => subagentNodes(props.sessionId, sessionSummaries, trajectory.eventNodes),
    [props.sessionId, sessionSummaries, trajectory.eventNodes],
  )
  const subagents = useOperationalSubagents(allSubagents, props.timerService)
  const humanBoundary = useMemo(() => latestDirectUserSeq(snapshot.nodes), [snapshot.nodes])
  const sceneBoundary = userIndex?.items.at(-1)?.seq ?? humanBoundary
  const loadedSkills = useMemo(
    () => currentTurnSkillContexts(snapshot.nodes, humanBoundary),
    [snapshot.nodes, humanBoundary],
  )
  const resultOperations = useMemo(
    () => turnResultOperations(snapshot.nodes, humanBoundary),
    [snapshot.nodes, humanBoundary],
  )

  const taskBoardItems = todos

  const visibleGoal = goal !== null && goal.phase !== 'complete' ? goal : null

  const settled = useMemo(() => lastAssistant(snapshot.nodes), [snapshot.nodes])
  const communication = useMemo(
    () => projectCommunicationFlow(
      snapshot.nodes,
      snapshot.partial,
      trajectory.eventNodes,
      trajectory.runningCalls.map(call => call.callId),
    ),
    [snapshot.nodes, snapshot.partial, trajectory.eventNodes, trajectory.runningCalls],
  )
  const [readerOpen, setReaderOpen] = useState(false)
  const [readerFocusId, setReaderFocusId] = useState<string | null>(null)
  const [collapsedCommunicationKey, setCollapsedCommunicationKey] = useState<string | null>(null)
  useEffect(() => {
    setReaderOpen(false)
    setReaderFocusId(null)
    setCollapsedCommunicationKey(null)
  }, [sceneBoundary, props.sessionId])
  const presentedCommunication = useMemo(
    () => presentCommunicationFlow(communication, collapsedCommunicationKey),
    [collapsedCommunicationKey, communication],
  )
  const foregroundCommunication = presentedCommunication.foreground
  const compactCommunication = presentedCommunication.compact
  const messageText = foregroundCommunication?.text ?? ''
  const partialThinking = snapshot.partial === null ? '' : assistantText(snapshot.partial.blocks, 'reasoning', 8_000)
  const coreReasoning = snapshot.running ? partialThinking || settled.reasoning : settled.reasoning
  const artifacts = useMemo(() => recentArtifacts(trajectory.eventNodes), [trajectory.eventNodes])
  const stagedOperations = useMemo(
    () => mergeTurnOperations(resultOperations, running),
    [resultOperations, running],
  )
  const operating = running.length > 0
  const gated = snapshot.pending.length > 0
  const stageRef = useRef<HTMLElement>(null)
  const openCommunication = (id: string | null): void => {
    if (foregroundCommunication !== null) {
      setCollapsedCommunicationKey(communicationSceneKey(foregroundCommunication))
    }
    setReaderFocusId(id)
    setReaderOpen(true)
  }
  const closeCommunication = (): void => {
    setReaderOpen(false)
    if (props.loadLatest !== undefined) void props.loadLatest().catch(() => setReaderOpen(true))
  }
  useEffect(() => {
    if (readerOpen || foregroundCommunication === null) return
    const collapse = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Element && target.closest('.jox2-response,.jox2-communication-reader,.jox2-j') !== null) return
      setCollapsedCommunicationKey(communicationSceneKey(foregroundCommunication))
    }
    document.addEventListener('pointerdown', collapse, true)
    return () => { document.removeEventListener('pointerdown', collapse, true) }
  }, [foregroundCommunication, readerOpen])

  const hudCards: HudRenderCard[] = []
  if (visibleGoal !== null) {
    const tier = contentTier([visibleGoal.objective])
    const estimate = cardEstimate('goal', tier)
    hudCards.push({
      descriptor: {
        id: 'context:goal', kind: 'goal', estimatedWidth: estimate.width, estimatedHeight: estimate.height, minScale: 0.86,
        preferredSectors: ['w', 'nw', 'sw'], focusPriority: 45, retentionPriority: 110,
        createdOrder: 0, canOverflow: true,
      },
      phase: 'context', summary: clip(visibleGoal.objective, 180),
      content: <AmbientCard className="focus" label="Goal" badge={phaseText(visibleGoal.phase)} title={visibleGoal.objective} />,
    })
  }
  if (taskBoardItems.length > 0) {
    const tier = contentTier(taskBoardItems.map(item => item.content), taskBoardItems.length)
    const estimate = cardEstimate('task-board', tier)
    hudCards.push({
      descriptor: {
        id: `context:tasks:${String(props.sessionId)}`, kind: 'task-board', estimatedWidth: Math.min(estimate.width, 280), estimatedHeight: Math.min(estimate.height, 206), minScale: 0.9,
        preferredSectors: ['e', 'ne', 'se'], focusPriority: 50, retentionPriority: 108,
        createdOrder: 1, canOverflow: true,
      },
      phase: 'context', summary: `${taskBoardItems.length} tasks`, content: <TaskBoardCard items={taskBoardItems} goal={goal} />,
    })
  }
  if (goal?.blockedReason !== undefined) {
    const tier = contentTier([goal.blockedReason.message])
    const estimate = cardEstimate('blocking', tier)
    hudCards.push({
      descriptor: {
        id: 'context:blocking', kind: 'blocking', estimatedWidth: estimate.width, estimatedHeight: estimate.height,
        preferredSectors: ['sw', 'w', 's'], focusPriority: 96, retentionPriority: 98,
        createdOrder: 2, canOverflow: true,
      },
      phase: 'error', summary: clip(goal.blockedReason.message, 180),
      content: <AmbientCard className="waiting" label="Blocking condition" badge="Attention" title={goal.blockedReason.message} />,
    })
  }
  if (artifacts.length > 0) {
    const tier = contentTier(artifacts, artifacts.length)
    const estimate = cardEstimate('artifacts', tier)
    hudCards.push({
      descriptor: {
        id: 'context:artifacts', kind: 'artifacts', estimatedWidth: estimate.width, estimatedHeight: estimate.height,
        preferredSectors: ['se', 'e', 's'], focusPriority: 42, retentionPriority: 72,
        createdOrder: 3, canOverflow: true,
      },
      phase: 'context', summary: artifacts.join(' · '), content: <ArtifactsCard paths={artifacts} />,
    })
  }
  if (subagents.length > 0) {
    const tier = contentTier(subagents.flatMap(agent => [agent.label, agent.result]), subagents.length)
    const estimate = cardEstimate('agents', tier)
    hudCards.push({
      descriptor: {
        id: 'context:agents', kind: 'agents', estimatedWidth: estimate.width, estimatedHeight: estimate.height,
        preferredSectors: ['w', 'sw', 'e'], focusPriority: 78, retentionPriority: 84,
        createdOrder: 4, canOverflow: true,
      },
      phase: 'running', summary: `${subagents.length} agent nodes`, content: <SubagentGraph root={props.sessionId} agents={subagents} />,
    })
  }
  if (loadedSkills.length > 0) {
    const estimate = cardEstimate('skills', loadedSkills.length > 1 ? 'md' : 'sm')
    hudCards.push({
      descriptor: {
        id: `context:skills:${humanBoundary}`, kind: 'skills', estimatedWidth: estimate.width, estimatedHeight: estimate.height,
        preferredSectors: ['nw', 'ne', 'w', 'e'], focusPriority: 72, retentionPriority: 106,
        createdOrder: 5, canOverflow: true,
      },
      phase: 'context', summary: loadedSkills.map(skill => skill.name).join(' · '),
      content: <SkillContextCard skills={loadedSkills} />,
    })
  }
  if (compactCommunication !== null) {
    const tier = contentTier([compactCommunication.text])
    const estimate = cardEstimate('communication', tier)
    hudCards.push({
      descriptor: {
        id: 'communication:latest', kind: 'communication', estimatedWidth: Math.min(estimate.width, 360),
        estimatedHeight: 126, preferredSectors: ['nw', 'ne', 'n'], focusPriority: 90,
        retentionPriority: 90, createdOrder: compactCommunication.seq ?? compactCommunication.step ?? 0, canOverflow: true,
      },
      phase: 'communication', summary: clip(compactCommunication.text, 180),
      content: <LatestCommunicationCard entry={compactCommunication} onOpen={openCommunication} />,
    })
  }
  stagedOperations.forEach((operation, index) => {
    const tier = contentTier([operation.title, operation.payload, operation.command, ...operation.lines], operation.lines.length)
    const estimate = cardEstimate('operation', tier)
    const phase: HudCardPhase = operation.status === 'running' ? 'running' : operation.error ? 'error' : 'result'
    const completedRecency = phase === 'result' ? Math.min(index, 24) : 0
    hudCards.push({
      descriptor: {
        id: operation.key, kind: 'operation', estimatedWidth: estimate.width, estimatedHeight: estimate.height,
        preferredSectors: operationSectorPreferences(operation.type), focusPriority: phase === 'running' ? 92 : phase === 'error' ? 96 : 58,
        retentionPriority: phase === 'running' ? 94 : phase === 'error' ? 92 : 64 + completedRecency,
        createdOrder: 100 + index, canOverflow: true,
      },
      phase, summary: clip(`${operation.title}${operation.target ? ` · ${operation.target}` : ''}`, 180),
      content: <MemoOperationWindow op={operation} />,
    })
  })

  const managedDescriptors: HudCardDescriptor[] = []
  if (inputViewportRect !== null) {
    managedDescriptors.push({
      id: HUD_INPUT_CARD_ID,
      kind: 'input',
      measuredWidth: inputViewportRect.width,
      measuredHeight: inputViewportRect.height,
      estimatedWidth: inputViewportRect.width,
      estimatedHeight: inputViewportRect.height,
      minScale: 1,
      maxScale: 1,
      preferredSectors: ['s'],
      focusPriority: 99,
      retentionPriority: 1_000,
      createdOrder: Number.MAX_SAFE_INTEGER - 1,
      canOverflow: false,
      placementPolicy: { kind: 'fixed', rect: inputViewportRect, coordinateSpace: 'viewport' },
      layer: 'input',
      collisionPolicy: 'reserve',
    })
  }
  const responseCard: HudRenderCard | null = readerOpen || foregroundCommunication === null
    ? null
    : (() => {
        const tier = contentTier([foregroundCommunication.text])
        const estimate = tier === 'lg'
          ? { width: 980, height: 720 }
          : tier === 'md' ? { width: 760, height: 520 } : { width: 620, height: 360 }
        return {
          descriptor: {
            id: HUD_RESPONSE_CARD_ID,
            kind: 'response',
            estimatedWidth: estimate.width,
            estimatedHeight: estimate.height,
            minScale: 1,
            maxScale: 1,
            preferredSectors: ['n'],
            focusPriority: 99,
            retentionPriority: 1_001,
            createdOrder: Number.MAX_SAFE_INTEGER,
            canOverflow: false,
            placementPolicy: { kind: 'anchored', anchor: 'center' },
            layer: 'response',
            collisionPolicy: 'reserve',
          },
          phase: 'communication',
          summary: clip(foregroundCommunication.text, 180),
          content: <CommunicationLayer entry={foregroundCommunication} onOpen={openCommunication} />,
        }
      })()
  if (responseCard !== null) managedDescriptors.push(responseCard.descriptor)

  const descriptors = [...hudCards.map(card => card.descriptor), ...managedDescriptors]
  const layout = useHudLayout(String(props.sessionId), stageRef, descriptors)
  const inputZIndex = layout.visible[HUD_INPUT_CARD_ID]?.zIndex
  useLayoutEffect(() => {
    if (inputZIndex !== undefined) props.actions.setInputZIndex(inputZIndex)
  }, [inputZIndex, props.actions])
  const responsePlacement = layout.visible[HUD_RESPONSE_CARD_ID]
  const responseLayerStyle: CSSProperties | undefined = responsePlacement === undefined
    ? undefined
    : { zIndex: responsePlacement.zIndex }
  const localResponsePlacement: HudPlacement | undefined = responsePlacement === undefined
    ? undefined
    : { ...responsePlacement, zIndex: 0 }

  let visualState: OperationType | 'response' | 'idle' | 'gate' | 'thinking' | 'error' = foregroundCommunication !== null ? 'response' : 'idle'
  if (gated) visualState = 'gate'
  else if (operating) visualState = running[0]?.type ?? 'thinking'
  else if (snapshot.running) visualState = 'thinking'
  else if (snapshot.lastAgentError !== null) visualState = 'error'

  return <div className="jox2-root" data-conversation-composer-overlay="" data-jarvis-session={String(props.sessionId)}>
    <div className={`jox2-shell visual-${visualState}`}>
      <div className="jox2-grid" />
      <div className="jox2-glow" />
      <main ref={stageRef} className={`jox2-stage ${operating ? 'operating' : ''}${gated ? ' gated' : ''}${messageText || readerOpen ? ' has-response' : ''}`}>
        <div className="jox2-hud-layer">
          {hudCards.map(card => <HudPlacedCard
            key={card.descriptor.id}
            card={card}
            placement={layout.visible[card.descriptor.id]}
          />)}
        </div>
        <section className="jox2-core-zone">
          <div className="jox2-orbit outer" /><div className="jox2-orbit middle" /><div className="jox2-orbit inner" />
          <div className="jox2-scan-halo orbit-primary halo-back" aria-hidden="true"><i /></div>
          <div className="jox2-scan-halo orbit-secondary halo-back" aria-hidden="true"><i /></div>
          <div className="jox2-core">
            <button
              type="button"
              className="jox2-j"
              aria-label="打开会话记录"
              disabled={communication.timeline.length === 0}
              onClick={() => openCommunication(null)}
            >J</button>
            <RollingReasoning text={coreReasoning} streaming={snapshot.running} />
            <div className="jox2-work-signal" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          </div>
          <div className="jox2-scan-halo orbit-primary halo-front" aria-hidden="true"><i /></div>
          <div className="jox2-scan-halo orbit-secondary halo-front" aria-hidden="true"><i /></div>
          <div className="jox2-scan-halo orbit-primary halo-sweep" aria-hidden="true"><i /><b /></div>
          <div className="jox2-scan-halo orbit-secondary halo-sweep" aria-hidden="true"><i /><b /></div>
        </section>
        {readerOpen
          ? <CommunicationReader
              entries={communication.timeline}
              userIndex={userIndex}
              focusId={readerFocusId}
              loadImage={props.loadImage}
              loadWindow={props.loadWindow}
              onClose={closeCommunication}
            />
          : null}
        {gated ? <section className="jox2-gate"><span>Interaction gate</span><strong>{snapshot.pending[0]?.kind === 'approval' ? '需要你的审批才能继续' : '需要你的回答才能继续'}</strong><p>请在当前会话的原生交互面板中完成处理。</p></section> : null}
      </main>
    </div>
    {responseCard === null ? null : <div className="jox2-foreground-layer" style={responseLayerStyle}>
      <HudPlacedCard card={responseCard} placement={localResponsePlacement} />
    </div>}
  </div>
}

function installStyles(): () => void {
  document.querySelector('style[data-plugin="@lifekernel/dsh-jarvis-ui"]')?.remove()
  const tag = document.createElement('style')
  tag.dataset.plugin = '@lifekernel/dsh-jarvis-ui'
  tag.textContent = JARVIS_STYLES
  document.head.appendChild(tag)
  return () => tag.remove()
}

function isTimerService(value: unknown): value is TimerService {
  return typeof value === 'object' && value !== null && 'timeout' in value && typeof value.timeout === 'function'
}

export function apply(ctx: ClientContext): void {
  ctx.effect(installStyles, 'jarvis-ui: styles')

  const conversation: IConversation | undefined = ctx.get('conversation')
  if (conversation !== undefined) conversation.registerDefaultView('jarvis', { priority: 100 })

  const theme: ThemeRuntime | undefined = ctx.get('theme')
  if (theme !== undefined) ctx.effect(() => theme.register({
    id: 'jarvis',
    colorScheme: 'dark',
    tokens: {
      '--dsw-alias-bg-base': '#01070c',
      '--dsw-alias-bg-layer-1': '#06131c',
      '--dsw-alias-bg-layer-2': '#0a1f2b',
      '--dsw-alias-bg-overlay': '#071a24',
      '--dsw-alias-border-l1': '#173947',
      '--dsw-alias-border-l2': '#23849a',
      '--dsw-alias-brand-primary': '#21e6ea',
      '--dsw-alias-label-primary': '#e8fdff',
      '--dsw-alias-label-secondary': '#9cc8cf',
      '--dsw-alias-state-error-primary': '#ff5f7c',
      '--dsw-alias-state-success-primary': '#51ffc2',
      '--dsw-alias-state-warn-primary': '#ffba5a',
      '--dsw-specific-sidebar-fill': '#020b12',
    },
  }), 'jarvis-ui: theme')

  const timerValue: unknown = ctx.get('timer')
  if (!isTimerService(timerValue)) throw new Error('JARVIS requires the Client timer service')
  const sessions = ctx.get('sessions')
  const hudSceneStore = createHudSceneStore()
  const View = (props: ConvViewProps & PropsStore<HudSceneStore>): ReactElement => {
    const actx = sessions?.scope(props.sessionId)
    const scopedConversation = actx?.get('conversation')
    const historyConversation = isHistoryWindowConversation(scopedConversation) ? scopedConversation : undefined
    const loadImage = scopedConversation === undefined
      ? undefined
      : (attachment: CommunicationImageAttachment) => scopedConversation.loadImage(attachment)
    const loadWindow = historyConversation === undefined
      ? undefined
      : (anchorSeq: number) => historyConversation.loadWindow({ anchorSeq })
    const loadLatest = historyConversation === undefined ? undefined : () => historyConversation.loadLatest()
    return <Cockpit {...props} timerService={timerValue} loadImage={loadImage} loadWindow={loadWindow} loadLatest={loadLatest} />
  }

  ctx.slots.inject('conversation.view', () => ctx.slots.register({
    name: 'conversation.view', id: 'jarvis', order: 5, label: 'JARVIS',
    store: hudSceneStore,
  }, View))

  if (conversation !== undefined && sessions !== undefined) {
    ctx.slots.inject('conversation.queue', () => ctx.slots.register({
      name: 'conversation.queue',
      priority: 0,
      store: hudSceneStore,
      select: owner => owner.activeView === 'jarvis' ? true as const : null,
      inject: (sessionId: SessionId): CommandDeckInjected => {
        const actx = sessions.scope(sessionId)
        if (actx === undefined) throw new Error(`JARVIS Command Deck cannot resolve session "${sessionId}"`)
        const scopedConversation = actx.get('conversation')
        if (scopedConversation === undefined) throw new Error('JARVIS Command Deck requires the Conversation service')
        return {
          updateQueue: (itemId, action) => scopedConversation.updateQueue(itemId, action),
          loadImage: attachment => scopedConversation.loadImage(attachment),
          cancel: () => scopedConversation.cancel(),
          notify: (level, text) => { scopedConversation.input.for(actx).notify(level, text) },
        }
      },
    }, CommandDeck))
  }

  if (theme !== undefined) {
    const ThemeSetting = (): ReactElement => {
      const [activeTheme, setActiveTheme] = useState(theme.getTheme().active.id)
      useEffect(() => {
        const off = ctx.on('theme/change', (snapshot: ThemeSnapshot) => setActiveTheme(snapshot.active.id))
        return () => { off() }
      }, [])
      return <div className="jox2-setting">
        <div>Jarvis 主题</div>
        <button type="button" className="jox2-theme-button" onClick={() => theme.setTheme('jarvis')} aria-pressed={activeTheme === 'jarvis'}>
          <span className="jox2-swatch" /><span>{activeTheme === 'jarvis' ? 'Jarvis HUD · 已启用' : '启用 Jarvis HUD'}</span>
        </button>
      </div>
    }
    ctx.slots.inject('settings.general.item', () => ctx.slots.register({
      name: 'settings.general.item', id: 'jarvis-theme', order: 11, label: 'Jarvis 主题',
    }, ThemeSetting))
  }
}
