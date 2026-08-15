import React, {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactElement,
} from 'react'
import type {
  AssistantBlock,
  AssistantMessageNode,
  ClientContext,
  ConversationNode,
  ConversationSnapshot,
  RunningToolCall,
  SteeringMessageNode,
  ToolResultNode,
  UserMessageNode,
} from '@deepseek-ai/dsh-client-runtime/client'
import type {
  ComposerChainProps,
  ConvViewProps,
  IConversation,
} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings-general/client'
import type { ThemeRuntime, ThemeSnapshot } from '@deepseek-ai/dsh-client-ui-theme/client'
import type { GoalPhase, GoalProjection } from '@deepseek-ai/dsh-goal/client'
import type { TodoItem } from '@deepseek-ai/dsh-tool-todo/client'
import { JARVIS_STYLES } from './styles.js'

export const inject = ['slots', 'timer']

type CallView = RunningToolCall['callView']
type ResultView = ToolResultNode['resultView']
type OperationType = 'terminal' | 'editor' | 'file' | 'web' | 'finder' | 'agent'
type OperationStatus = 'running' | 'result' | 'error'

interface TimerService {
  timeout(callback: () => void, delay: number): () => void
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

interface ResultState {
  watermark: number
  events: JarvisOperation[]
}

interface AssistantCopy {
  text: string
  reasoning: string
  seq: number
}

interface CockpitProps extends ConvViewProps {
  timerService: TimerService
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

function lastAssistant(nodes: readonly ConversationNode[]): AssistantCopy {
  let lastUserSeq = -1
  let assistant: AssistantMessageNode | undefined
  for (const node of nodes) {
    if ((node.kind === 'user' || node.kind === 'steering') && node.seq > lastUserSeq) lastUserSeq = node.seq
    if (node.kind === 'assistant' && (assistant === undefined || node.seq > assistant.seq)) assistant = node
  }
  if (assistant === undefined || assistant.seq <= lastUserSeq) return { text: '', reasoning: '', seq: -1 }
  return {
    text: assistantText(assistant.blocks, 'text', 8_000),
    reasoning: assistantText(assistant.blocks, 'reasoning', 1_400),
    seq: assistant.seq,
  }
}

function latestDirective(snapshot: ConversationSnapshot): string {
  for (let index = snapshot.nodes.length - 1; index >= 0; index -= 1) {
    const node = snapshot.nodes[index]
    if (node.kind !== 'user' && node.kind !== 'steering') continue
    const text = contentText(node.content, 220)
    if (text) return text
  }
  return '等待新的任务指令'
}

function phaseText(phase: GoalPhase): string {
  if (phase === 'active') return 'ACTIVE'
  if (phase === 'paused') return 'PAUSED'
  if (phase === 'blocked') return 'BLOCKED'
  return 'COMPLETE'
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
  return clip(resultView?.title, 62) || clip(callView?.title, 62) || clip(name || 'Operation', 62)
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

function resultLines(resultView: ResultView, fallback: string): string[] {
  const lines: string[] = []
  if (resultView?.card === 'read') {
    for (const line of resultView.lines) {
      if (lines.length >= 5) break
      lines.push(`${line.number}  ${clip(line.text, 76)}`)
    }
  } else if (resultView?.card === 'search') {
    if (resultView.shape === 'paths') {
      for (const path of resultView.paths) {
        if (lines.length >= 5) break
        lines.push(clip(path, 82))
      }
    } else {
      for (const file of resultView.files) {
        if (lines.length >= 5) break
        const match = file.matches[0]
        if (match !== undefined) lines.push(`${clip(file.path, 34)}:${match.lineNumber}  ${clip(match.line, 40)}`)
      }
    }
  } else if (resultView?.card === 'web') {
    if (resultView.kind === 'search') {
      for (const source of resultView.sources) {
        if (lines.length >= 5) break
        lines.push(clip(source.title ?? source.url, 82))
      }
      if (resultView.truncated) lines.push('SOURCE LIST TRUNCATED')
    } else {
      lines.push(`HTTP ${resultView.statusCode}  ${clip(resultView.url, 62)}`)
      if (resultView.truncated) lines.push('SOURCE CONTENT TRUNCATED')
    }
  } else if (resultView?.card === 'terminal') {
    for (const line of resultView.output?.split('\n') ?? []) {
      if (lines.length >= 4) break
      if (line.trim()) lines.push(clip(line, 82))
    }
    if (resultView.exitCode !== undefined) lines.push(`EXIT ${resultView.exitCode}`)
    else if (resultView.signal !== undefined) lines.push(`SIGNAL ${resultView.signal}`)
  } else if (resultView?.card === 'generic' && resultView.content !== undefined) {
    for (const block of resultView.content) {
      if (lines.length >= 4) break
      if (block.type === 'text') lines.push(clip(block.text, 82))
    }
  }
  if (lines.length === 0 && fallback) lines.push(clip(fallback, 90))
  return lines
}

function writePayload(callView: CallView, resultView: ResultView): string {
  if (resultView?.card === 'diff') return resultView.diffs[0] === undefined ? '' : clip(resultView.diffs[0].newText, 150)
  if (callView?.card === 'diff') return callView.diffs[0] === undefined ? '' : clip(callView.diffs[0].newText, 150)
  return ''
}

function operationFromRunning(call: RunningToolCall): JarvisOperation | null {
  const type = operationType(call.name, call.callView, null)
  if (type === null) return null
  return {
    callId: call.callId,
    key: `run:${call.callId}`,
    type,
    status: 'running',
    title: titleOf(call.name, call.callView, null),
    target: targetOf(call.callView, null),
    command: call.callView?.card === 'terminal' ? clip(call.callView.title, 120) : '',
    payload: type === 'editor' ? writePayload(call.callView, null) : '',
    lines: [],
    error: false,
  }
}

function operationFromResult(node: ToolResultNode): JarvisOperation | null {
  const name = node.call?.name ?? node.callId
  const type = operationType(name, node.callView, node.resultView)
  if (type === null) return null
  return {
    callId: node.callId,
    key: `result:${node.callId}:${node.seq}`,
    type,
    status: node.isError ? 'error' : 'result',
    title: titleOf(name, node.callView, node.resultView),
    target: targetOf(node.callView, node.resultView),
    command: node.callView?.card === 'terminal' ? clip(node.callView.title, 120) : '',
    payload: type === 'editor' ? writePayload(node.callView, node.resultView) : '',
    lines: resultLines(node.resultView, node.isError ? contentText(node.content, 120) : ''),
    error: node.isError,
  }
}

function maxResultSeq(nodes: readonly ConversationNode[]): number {
  let seq = 0
  for (const node of nodes) if (node.kind === 'tool-result' && node.seq > seq) seq = node.seq
  return seq
}

function runningOperations(snapshot: ConversationSnapshot): JarvisOperation[] {
  const values: JarvisOperation[] = []
  for (const call of snapshot.runningCalls) {
    if (values.length >= 3) break
    const value = operationFromRunning(call)
    if (value !== null) values.push(value)
  }
  return values
}

function recentArtifacts(nodes: readonly ConversationNode[]): string[] {
  const values: string[] = []
  for (let index = nodes.length - 1; index >= 0 && values.length < 2; index -= 1) {
    const node = nodes[index]
    if (node.kind !== 'tool-result') continue
    const name = node.call?.name ?? node.callId
    if (operationType(name, node.callView, node.resultView) !== 'editor') continue
    const target = targetOf(node.callView, node.resultView)
    if (target && !values.includes(target)) values.push(target)
  }
  return values
}

function Typewriter({ text, limit = 120 }: { text: string; limit?: number }): ReactElement {
  const chars = clip(text, limit).split('')
  return <div className="jox2-typewriter">
    {chars.map((char, index) => <span key={index} style={{ animationDelay: `${index * 14}ms` }}>{char === ' ' ? '\u00a0' : char}</span>)}
    <i />
  </div>
}

function WindowHeader({ label, state }: { label: string; state: string }): ReactElement {
  return <header><span className="jox2-lights"><i /><i /><i /></span><strong>{label}</strong><b>{state}</b></header>
}

function OperationBody({ op }: { op: JarvisOperation }): ReactElement {
  if (op.type === 'file') return <div className="jox2-window-body">
    <WindowHeader label="FILE VIEWER" state={op.status === 'running' ? 'OPENING' : op.error ? 'FAILED' : 'ACQUIRED'} />
    <div className="jox2-path">{op.target || op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-code">{op.lines.map((line, index) => <div key={index}>{line}</div>)}<i /></div>
      : <div className="jox2-scan"><i /><span>LOCATING · OPENING · READING</span></div>}
  </div>

  if (op.type === 'web') return <div className="jox2-window-body">
    <WindowHeader label="WEB SEARCH" state={op.status === 'running' ? 'SEARCHING' : op.error ? 'FAILED' : 'SOURCES FOUND'} />
    <div className="jox2-search">⌕ {op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-list">{op.lines.map((line, index) => <div key={index}><i /><span>{line}</span></div>)}</div>
      : <div className="jox2-net"><i /><i /><i /><i /><span>DISCOVERING LIVE SOURCES</span></div>}
  </div>

  if (op.type === 'finder') return <div className="jox2-window-body">
    <WindowHeader label="CONTENT SCAN" state={op.status === 'running' ? 'SCANNING' : op.error ? 'FAILED' : 'MATCHES FOUND'} />
    <div className="jox2-path">{op.title}</div>
    {op.lines.length > 0
      ? <div className="jox2-list">{op.lines.map((line, index) => <div key={index}><span>◇</span><b>{line}</b></div>)}</div>
      : <div className="jox2-radar"><i /><span>SCANNING WORKSPACE</span></div>}
  </div>

  if (op.type === 'editor') return <div className="jox2-window-body">
    <WindowHeader label="EDITOR" state={op.status === 'running' ? 'WRITING' : op.error ? 'WRITE FAILED' : 'APPLIED'} />
    <div className="jox2-path">{op.target || op.title}</div>
    <div className="jox2-editor"><span>+</span>{op.payload ? <Typewriter text={op.payload} limit={150} /> : 'Preparing structured change…'}</div>
  </div>

  if (op.type === 'terminal') return <div className="jox2-window-body">
    <WindowHeader label="TERMINAL" state={op.status === 'running' ? 'RUNNING' : op.error ? 'FAILED' : 'COMPLETE'} />
    <div className="jox2-path">{op.target || 'SESSION WORKSPACE'}</div>
    <div className="jox2-terminal"><div><span>$ </span><Typewriter text={op.command || op.title} /></div>{op.lines.map((line, index) => <p key={index}>{line}</p>)}</div>
  </div>

  return <div className="jox2-window-body">
    <WindowHeader label="AGENT NODE" state={op.status === 'running' ? 'DEPLOYED' : op.error ? 'LOST' : 'RETURNED'} />
    <div className="jox2-agent"><i /><strong>{op.title}</strong></div>
  </div>
}

function OperationWindow({ op, slot }: { op: JarvisOperation; slot: number }): ReactElement {
  return <section className={`jox2-operation slot-${slot} status-${op.status}`}>
    <div className="jox2-link" />
    <OperationBody op={op} />
    {op.status !== 'running' ? <div className="jox2-absorb"><i /><i /><i /></div> : null}
  </section>
}

interface AmbientCardProps {
  className: string
  label: string
  badge?: string
  title: string
  lines?: readonly string[]
}

function AmbientCard({ className, label, badge, title, lines = [] }: AmbientCardProps): ReactElement {
  return <section className={`jox2-ambient ${className}`}>
    <header><span>{label}</span>{badge ? <b>{badge}</b> : null}</header>
    <strong>{title}</strong>
    {lines.length > 0 ? <div>{lines.map((line, index) => <p key={index}>{line}</p>)}</div> : null}
  </section>
}

interface CommunicationProps {
  running: boolean
  thinking: string
  comms: string
  finalText: string
}

function CommunicationLayer({ running, thinking, comms, finalText }: CommunicationProps): ReactElement | null {
  const [expanded, setExpanded] = useState(false)
  if (running) return <>
    {thinking ? <section className="jox2-cognitive"><header><span>COGNITIVE STREAM</span><b>LIVE</b></header><p>{thinking}</p><i /></section> : null}
    {comms ? <section className="jox2-comms"><header><span>JARVIS COMMS</span><b>TRANSMITTING</b></header><p>{comms}</p></section> : null}
  </>
  if (!finalText) return null
  return <section className={`jox2-response ${expanded ? 'expanded' : ''}`}>
    <header><span>JARVIS RESPONSE</span><div><b>FINAL</b><button type="button" onClick={() => setExpanded(value => !value)} aria-label={expanded ? '收起最终回复' : '展开最终回复'}>{expanded ? '收起' : '展开'}</button></div></header>
    <div className="jox2-response-text">{finalText}</div>
  </section>
}

interface JarvisInputState {
  draft: string
  phase: 'plain' | 'adjudicating' | 'claimed' | 'submitting'
  queue: readonly unknown[]
}

interface CommandChannelProps {
  input: JarvisInputState
  actions: ConvViewProps['inputActions']
  running: boolean
  removed: boolean
}

function CommandChannel({ input, actions, running, removed }: CommandChannelProps): ReactElement {
  const [expanded, setExpanded] = useState(false)
  const canSend = !removed && input.phase === 'plain' && input.draft.trim().length > 0
  const submit = (): void => {
    if (!canSend) return
    actions.submit()
    setExpanded(false)
  }
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }
  const change = (event: ChangeEvent<HTMLTextAreaElement>): void => actions.setDraft(event.target.value)
  return <div className={`jox2-command-wrap ${expanded || input.draft ? 'expanded' : ''}`}>
    <div className="jox2-command">
      <header><span>COMMAND CHANNEL</span><b>{input.phase.toUpperCase()}</b></header>
      <div className="jox2-command-main">
        <button type="button" className="mark" onClick={() => setExpanded(value => !value)} aria-label="展开或收起指令通道">⌘</button>
        <textarea value={input.draft} rows={expanded ? 4 : 1} placeholder={running ? '补充指令或纠正当前方向…' : '向 Jarvis 下达指令…'} onFocus={() => setExpanded(true)} onChange={change} onKeyDown={keyDown} disabled={removed || input.phase === 'submitting'} />
        <div className="meta">{input.queue.length > 0 ? `${input.queue.length} QUEUED` : ''}</div>
        <button type="button" className="send" disabled={!canSend} onClick={submit} aria-label="发送指令">↑</button>
      </div>
    </div>
  </div>
}

function nextResultState(current: ResultState, nodes: readonly ConversationNode[]): ResultState {
  let watermark = current.watermark
  const fresh: JarvisOperation[] = []
  for (const node of nodes) {
    if (node.kind !== 'tool-result' || node.seq <= current.watermark) continue
    if (node.seq > watermark) watermark = node.seq
    const operation = operationFromResult(node)
    if (operation !== null && fresh.length < 3) fresh.push(operation)
  }
  if (watermark === current.watermark) return current
  return { watermark, events: fresh.length > 0 ? fresh : current.events }
}

function Cockpit(props: CockpitProps): ReactElement {
  const snapshot = props.useSession(value => value)
  const input = props.useInput((value): JarvisInputState => ({
    draft: value.draft,
    phase: value.phase,
    queue: value.queue,
  }))
  const todosProjection = props.useProjection('todos')
  const goalProjection = props.useProjection('goal')
  const todos: readonly TodoItem[] = todosProjection ?? []
  const goal: GoalProjection['goal'] | null = goalProjection?.goal ?? null
  const running = useMemo(() => runningOperations(snapshot), [snapshot])
  const [resultState, setResultState] = useState<ResultState>(() => ({ watermark: maxResultSeq(snapshot.nodes), events: [] }))

  useEffect(() => {
    setResultState({ watermark: maxResultSeq(snapshot.nodes), events: [] })
  }, [props.sessionId])

  useEffect(() => {
    setResultState(current => nextResultState(current, snapshot.nodes))
  }, [snapshot.nodes])

  const resultKey = resultState.events.map(event => event.key).join('|')
  useEffect(() => {
    if (!resultKey) return
    return props.timerService.timeout(() => {
      setResultState(current => ({ watermark: current.watermark, events: [] }))
    }, 2_400)
  }, [props.timerService, resultKey])

  const operations = [...running]
  for (const candidate of resultState.events) {
    if (operations.length >= 3) break
    if (!running.some(entry => entry.callId === candidate.callId)) operations.push(candidate)
  }

  let activeTask: TodoItem | null = null
  const nextTasks: string[] = []
  let completed = 0
  for (const item of todos) {
    if (item.status === 'completed') completed += 1
    else if (item.status === 'in_progress' && activeTask === null) activeTask = item
    else if (item.status === 'pending' && nextTasks.length < 2) nextTasks.push(item.content)
  }

  const settled = useMemo(() => lastAssistant(snapshot.nodes), [snapshot.nodes])
  const partialText = snapshot.partial === null ? '' : assistantText(snapshot.partial.blocks, 'text', 1_800)
  const partialThinking = snapshot.partial === null ? '' : assistantText(snapshot.partial.blocks, 'reasoning', 900)
  const comms = snapshot.running ? partialText || settled.text : ''
  const thinking = snapshot.running ? partialThinking || settled.reasoning : ''
  const finalText = snapshot.running ? '' : settled.text
  const artifacts = useMemo(() => recentArtifacts(snapshot.nodes), [snapshot.nodes])
  const mission = goal !== null && goal.phase !== 'complete' ? goal.objective : latestDirective(snapshot)
  const operating = operations.length > 0
  const gated = snapshot.pending.length > 0

  let coreState = 'STANDBY'
  let coreCopy = finalText ? '回复已就绪' : '等待下一步行动'
  let visualState: OperationType | 'response' | 'idle' | 'gate' | 'thinking' | 'error' = finalText ? 'response' : 'idle'
  if (gated) {
    coreState = 'AWAITING INPUT'
    coreCopy = snapshot.pending[0]?.kind === 'approval' ? '等待审批确认' : '等待你的回答'
    visualState = 'gate'
  } else if (operating) {
    coreState = 'OPERATING'
    coreCopy = operations[0]?.title ?? '执行操作'
    visualState = operations[0]?.type ?? 'thinking'
  } else if (snapshot.running) {
    coreState = snapshot.partial === null ? 'ANALYZING' : 'SYNTHESIZING'
    coreCopy = comms ? '正在与你同步进展' : '正在形成下一步判断'
    visualState = 'thinking'
  } else if (snapshot.lastAgentError !== null) {
    coreState = 'ACTION FAILED'
    coreCopy = clip(snapshot.lastAgentError, 68)
    visualState = 'error'
  }

  return <div className="jox2-root" data-conversation-composer-overlay="">
    <div className={`jox2-shell visual-${visualState}`}>
      <div className="jox2-grid" />
      <div className="jox2-glow" />
      <header className="jox2-top">
        <div className="jox2-brand"><span>LIFEKERNEL // OPERATIONS</span><strong>JARVIS DYNAMIC FIELD</strong></div>
        <div className="jox2-mission"><span>CURRENT MISSION</span><strong>{clip(mission, 190)}</strong></div>
        <div className={`jox2-session ${snapshot.running ? 'live' : ''}`}><i />{snapshot.running ? 'SESSION ACTIVE' : 'SESSION STANDBY'}</div>
      </header>
      <main className={`jox2-stage ${operating ? 'operating' : ''}${gated ? ' gated' : ''}${finalText ? ' has-response' : ''}`}>
        {activeTask !== null ? <AmbientCard className="focus" label="CURRENT FOCUS" badge={`${completed}/${todos.length}`} title={activeTask.content} lines={goal !== null && goalProjection !== undefined && goalProjection !== null ? [`${phaseText(goal.phase)} · ROUND ${goalProjection.roundsStarted}/${goal.maxGoalRounds}`] : []} /> : null}
        {nextTasks.length > 0 ? <AmbientCard className="next" label="NEXT ACTIONS" badge={`${nextTasks.length}`} title={nextTasks[0] ?? ''} lines={nextTasks.length > 1 ? [nextTasks[1] ?? ''] : []} /> : null}
        {goal?.blockedReason !== undefined ? <AmbientCard className="waiting" label="BLOCKING CONDITION" badge="ATTENTION" title={goal.blockedReason.message} /> : null}
        {artifacts.length > 0 ? <AmbientCard className="artifacts" label="ARTIFACTS" badge={`${artifacts.length}`} title={artifacts[0] ?? ''} lines={artifacts.length > 1 ? [artifacts[1] ?? ''] : []} /> : null}
        <section className="jox2-core-zone">
          <div className="jox2-orbit outer" /><div className="jox2-orbit middle" /><div className="jox2-orbit inner" />
          <div className="jox2-core"><div className="jox2-j">J</div><span>{coreState}</span><strong>{coreCopy}</strong></div>
        </section>
        <CommunicationLayer running={snapshot.running} thinking={thinking} comms={comms} finalText={finalText} />
        {operations.map((operation, index) => <OperationWindow key={operation.key} op={operation} slot={index} />)}
        {gated ? <section className="jox2-gate"><span>INTERACTION GATE</span><strong>{snapshot.pending[0]?.kind === 'approval' ? '需要你的审批才能继续' : '需要你的回答才能继续'}</strong><p>请在当前会话的原生交互面板中完成处理。</p></section> : null}
      </main>
      <CommandChannel input={input} actions={props.inputActions} running={snapshot.running} removed={snapshot.removed} />
    </div>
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
  const View = (props: ConvViewProps): ReactElement => <Cockpit {...props} timerService={timerValue} />
  const JarvisComposerTakeover = (): null => null

  ctx.slots.inject('conversation.view', () => ctx.slots.register({
    name: 'conversation.view', id: 'jarvis', order: 5, label: 'JARVIS',
  }, View))
  ctx.slots.inject('conversation.composer', () => ctx.slots.register({
    name: 'conversation.composer',
    priority: 1000,
    select: (owner: ComposerChainProps) => owner.activeView === 'jarvis' ? { activeView: owner.activeView } : null,
  }, JarvisComposerTakeover))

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
