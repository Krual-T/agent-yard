import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type WheelEvent,
} from 'react'
import {
  IconCheckOutline16,
  IconCloseOutline16,
  IconEditOutline16,
  IconPlusOutline16,
  IconSendOutline14,
  IconTrashOutline16,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  ConversationNode,
  QueuedMessage,
  SteeringMessageNode,
  UserMessageNode,
} from '@deepseek-ai/dsh-client-runtime/client'
import type { IConversation } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import type { HudSceneStore } from './hud-scene-store.js'
import { HUD_INPUT_CARD_ID, type HudRect } from './hud-layout.js'

type QueueItemId = Parameters<IConversation['updateQueue']>[0]
type QueueAction = Parameters<IConversation['updateQueue']>[1]
type ImageAttachment = Parameters<IConversation['loadImage']>[0]
type MessageNode = UserMessageNode | SteeringMessageNode
type MessageContent = QueuedMessage['content'] | MessageNode['content']
type ImageBlock = Extract<MessageContent[number], { type: 'image' }>

export interface CommandDeckInjected {
  updateQueue: (itemId: QueueItemId, action: QueueAction) => Promise<void>
  loadImage: (attachment: ImageAttachment) => Promise<string>
  cancel: () => Promise<void>
  notify: (level: 'info' | 'error', text: string) => void
}

export type CommandDeckProps = PropsRuntime<'conversation.queue'> & PropsStore<HudSceneStore> & CommandDeckInjected & { matched: true }

export function commandText(content: MessageContent): string {
  return content
    .filter((block): block is Extract<MessageContent[number], { type: 'text' }> => block.type === 'text')
    .map(block => block.text)
    .join('\n\n')
}

export function commandImages(content: MessageContent): readonly ImageBlock[] {
  return content.filter((block): block is ImageBlock => block.type === 'image')
}

export function queueDepthStep(index: number): number {
  return Math.max(68, Math.round(132 * 0.82 ** index))
}

export function centeredCardScrollLeft(
  cardOffset: number,
  cardWidth: number,
  viewportWidth: number,
  contentWidth: number,
): number {
  const target = cardOffset - (viewportWidth - cardWidth) / 2
  return Math.max(0, Math.min(target, Math.max(0, contentWidth - viewportWidth)))
}

interface RectLike {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

export function surfaceUnion(surfaces: readonly RectLike[]): HudRect | null {
  if (surfaces.length === 0) return null
  const left = Math.min(...surfaces.map(rect => rect.left))
  const top = Math.min(...surfaces.map(rect => rect.top))
  const right = Math.max(...surfaces.map(rect => rect.right))
  const bottom = Math.max(...surfaces.map(rect => rect.bottom))
  if (![left, top, right, bottom].every(Number.isFinite) || right <= left || bottom <= top) return null
  return {
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(right - left),
    height: Math.round(bottom - top),
  }
}

export function composerCloseRestoresLauncherFocus(
  reason: 'submission' | 'pointer' | 'escape',
): boolean {
  return reason === 'escape'
}

export function queueEditorKeyAction(
  key: string,
  shiftKey: boolean,
  isComposing: boolean,
): 'save' | 'cancel' | null {
  if (isComposing) return null
  if (key === 'Escape') return 'cancel'
  if (key === 'Enter' && !shiftKey) return 'save'
  return null
}

function commandNodes(snapshot: PropsRuntime<'conversation.queue'>['session']): readonly ConversationNode[] {
  return snapshot.nodes
}

function currentTurnBoundary(snapshot: PropsRuntime<'conversation.queue'>['session']): number {
  const timeline = snapshot.chat.timeline
  for (let index = timeline.turnOrder.length - 1; index >= 0; index -= 1) {
    const turn = timeline.turns.get(timeline.turnOrder[index])
    if (turn?.status === 'open' && turn.start !== undefined) return turn.start.seq
  }
  let boundary = 0
  for (const seq of snapshot.turnEnds.values()) if (seq > boundary) boundary = seq
  return boundary
}

function hasHumanSource(node: MessageNode): boolean {
  const source = node.source as { kind?: unknown } | null
  return source?.kind === 'user'
}

function latestCommand(nodes: readonly ConversationNode[]): MessageNode | null {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index]
    if ((node.kind === 'user' || node.kind === 'steering') && hasHumanSource(node)) return node
  }
  return null
}

export function currentCommand(
  nodes: readonly ConversationNode[],
  running: boolean,
  afterSeq = 0,
): MessageNode | null {
  const latest = running ? latestCommand(nodes) : null
  return latest !== null && latest.seq > afterSeq ? latest : null
}

export interface ComposerTransitionState {
  contentWasPresent: boolean
  pendingDefaultSignal: string | null
  submissionSeen: boolean
}

export interface ComposerTransitionFrame {
  hasContent: boolean
  phase: 'plain' | 'adjudicating' | 'claimed' | 'submitting'
  runtimeSignal: string
}

export function advanceComposerTransition(
  state: ComposerTransitionState,
  frame: ComposerTransitionFrame,
): { state: ComposerTransitionState; action: 'open' | 'close' | null } {
  const submissionSeen = state.submissionSeen || frame.phase !== 'plain'
  if (frame.hasContent) {
    return {
      state: { contentWasPresent: true, pendingDefaultSignal: null, submissionSeen },
      action: state.contentWasPresent ? null : 'open',
    }
  }
  if (submissionSeen && frame.phase === 'plain') {
    return {
      state: { contentWasPresent: false, pendingDefaultSignal: null, submissionSeen: false },
      action: 'close',
    }
  }
  if (state.contentWasPresent) {
    return {
      state: { contentWasPresent: false, pendingDefaultSignal: frame.runtimeSignal, submissionSeen },
      action: null,
    }
  }
  if (state.pendingDefaultSignal !== null && state.pendingDefaultSignal !== frame.runtimeSignal) {
    return {
      state: { contentWasPresent: false, pendingDefaultSignal: null, submissionSeen },
      action: 'close',
    }
  }
  return { state: { ...state, submissionSeen }, action: null }
}

function commandPreview(content: MessageContent): string {
  const text = commandText(content).trim()
  if (text) return text
  const count = commandImages(content).length
  if (count > 0) return `${count} 张图片`
  return '消息内容暂不可见'
}

function ImageThumbnail({
  block,
  loadImage,
}: {
  block: ImageBlock
  loadImage: CommandDeckInjected['loadImage']
}): ReactElement {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    setSrc(null)
    setFailed(false)
    void loadImage(block.attachment).then(
      value => { if (live) setSrc(value) },
      () => { if (live) setFailed(true) },
    )
    return () => { live = false }
  }, [block.attachment, loadImage])

  return <span className={`jox2-deck-thumb${failed ? ' failed' : ''}`}>
    {src === null
      ? <span aria-label={failed ? '图片加载失败' : '图片加载中'}>{failed ? '!' : '···'}</span>
      : <img src={src} alt={block.attachment.name || '消息图片'} loading="lazy" />}
  </span>
}

function ImageStrip({
  content,
  loadImage,
}: {
  content: MessageContent
  loadImage: CommandDeckInjected['loadImage']
}): ReactElement | null {
  const images = commandImages(content)
  if (images.length === 0) return null
  return <div className="jox2-deck-images" aria-label={`${images.length} 张图片`}>
    {images.slice(0, 3).map((block, index) => (
      <ImageThumbnail
        key={`${String(block.attachment.attachmentId)}:${index}`}
        block={block}
        loadImage={loadImage}
      />
    ))}
    {images.length > 3 ? <span className="jox2-deck-image-count">+{images.length - 3}</span> : null}
  </div>
}

function CurrentCommandCard({
  content,
  loadImage,
  stopping,
  canStop,
  onStop,
}: {
  content: MessageContent | null
  loadImage: CommandDeckInjected['loadImage']
  stopping: boolean
  canStop: boolean
  onStop: () => void
}): ReactElement {
  const visibleContent: MessageContent = content ?? []
  return <article className="jox2-deck-card current" data-command-card="current" aria-label="当前正在执行的消息" aria-busy={stopping}>
    <header>
      <span className="jox2-deck-state"><i />正在执行</span>
      <Tooltip label="停止当前执行" side="top" delayMs={450}>
        <button type="button" className="jox2-deck-stop" aria-label="停止当前执行" disabled={stopping || !canStop} onClick={onStop}><span /></button>
      </Tooltip>
    </header>
    <div className="jox2-deck-content">
      <ImageStrip content={visibleContent} loadImage={loadImage} />
      <p title={content === null ? undefined : commandText(visibleContent)}>{content === null ? '当前回合正在执行，等待输入投影' : commandPreview(visibleContent)}</p>
    </div>
  </article>
}

interface QueueCardProps {
  row: QueuedMessage
  index: number
  selected: boolean
  editing: boolean
  editText: string
  busy: boolean
  queueMutable: boolean
  running: boolean
  loadImage: CommandDeckInjected['loadImage']
  onSelect: () => void
  onBeginEdit: () => void
  onEditText: (text: string) => void
  onCancelEdit: () => void
  onSaveEdit: () => void
  onRemove: () => void
  onSteer: () => void
}

function QueueCommandCard({
  row,
  index,
  selected,
  editing,
  editText,
  busy,
  queueMutable,
  running,
  loadImage,
  onSelect,
  onBeginEdit,
  onEditText,
  onCancelEdit,
  onSaveEdit,
  onRemove,
  onSteer,
}: QueueCardProps): ReactElement {
  const images = commandImages(row.content)
  const hasImages = images.length > 0
  const preview = commandPreview(row.content)
  const saveDisabled = busy || (!hasImages && editText.trim() === '')
  return <article
    className={`jox2-deck-card queued${selected ? ' selected' : ''}${editing ? ' editing' : ''}`}
    data-command-card="queued"
    data-queue-index={index}
    aria-label={`队列消息 ${index + 1}`}
    aria-busy={busy}
    style={{
      '--jox2-deck-index': index,
      '--jox2-deck-step-wide': `${queueDepthStep(index)}px`,
    } as CSSProperties}
  >
    <header>
      <button type="button" className="jox2-deck-select" onClick={onSelect} aria-pressed={selected}>
        <span>{hasImages ? '图片消息' : '文本消息'}</span>
        <b>{String(index + 1).padStart(2, '0')}</b>
      </button>
      <div className="jox2-deck-actions">
        {editing ? <>
          <Tooltip label="保存编辑" side="top" delayMs={450}>
            <button type="button" aria-label="保存编辑" disabled={saveDisabled} onClick={onSaveEdit}><IconCheckOutline16 /></button>
          </Tooltip>
          <Tooltip label="取消编辑" side="top" delayMs={450}>
            <button type="button" aria-label="取消编辑" disabled={busy} onClick={onCancelEdit}><IconCloseOutline16 /></button>
          </Tooltip>
        </> : <>
          <Tooltip label="编辑队列消息" side="top" delayMs={450}>
            <button type="button" aria-label="编辑队列消息" disabled={!queueMutable || busy} onClick={onBeginEdit}><IconEditOutline16 /></button>
          </Tooltip>
          <Tooltip label="删除队列消息" side="top" delayMs={450}>
            <button type="button" aria-label="删除队列消息" disabled={!queueMutable || busy} onClick={onRemove}><IconTrashOutline16 /></button>
          </Tooltip>
          {running ? <Tooltip label="立即插话发送" side="top" delayMs={450}>
            <button type="button" aria-label="立即插话发送" disabled={!queueMutable || busy} onClick={onSteer}><IconSendOutline14 /></button>
          </Tooltip> : null}
        </>}
      </div>
    </header>
    <div className="jox2-deck-content">
      <ImageStrip content={row.content} loadImage={loadImage} />
      {editing
        ? <textarea
          autoFocus
          value={editText}
          aria-label={`编辑队列消息 ${index + 1}`}
          onChange={event => { onEditText(event.target.value) }}
          onKeyDown={event => {
            const action = queueEditorKeyAction(event.key, event.shiftKey, event.nativeEvent.isComposing)
            if (action === null) return
            event.preventDefault()
            if (action === 'cancel') onCancelEdit()
            else onSaveEdit()
          }}
        />
        : <button type="button" className="jox2-deck-preview" title={commandText(row.content)} onClick={onSelect}>{preview}</button>}
    </div>
    <div className="jox2-deck-peek" aria-hidden="true">
      {images[0] === undefined
        ? <span className="jox2-deck-peek-kind">TXT</span>
        : <ImageThumbnail block={images[0]} loadImage={loadImage} />}
      <span className="jox2-deck-peek-text">{preview}</span>
    </div>
  </article>
}

export function CommandDeck(props: CommandDeckProps): ReactElement {
  const snapshot = props.useSession(value => value)
  const input = props.useInput(value => value)
  const queue = useMemo(
    () => snapshot.queue.filter(row => row.placement === 'queued'),
    [snapshot.queue],
  )
  const currentRow = useMemo(
    () => snapshot.queue.find(row => row.placement === 'current') ?? null,
    [snapshot.queue],
  )
  const nodes = useMemo(() => commandNodes(snapshot), [snapshot])
  const latestInput = useMemo(() => latestCommand(nodes), [nodes])
  const turnBoundary = useMemo(() => currentTurnBoundary(snapshot), [snapshot])
  const current = latestInput === null
    ? null
    : currentCommand(nodes, snapshot.running, turnBoundary)
  const currentContent = snapshot.running ? currentRow?.content ?? current?.content ?? null : null
  const runtimeSignal = useMemo(() => {
    const inputSeq = latestInput?.seq ?? 0
    return `${snapshot.running ? 'running' : 'idle'}:${inputSeq}:${queue.map(row => row.id).join(',')}`
  }, [latestInput?.seq, queue, snapshot.running])
  const deckRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const centerAnimationRef = useRef<number | null>(null)
  const dragRef = useRef<{ pointerId: number; startX: number; startScroll: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const restoreLauncherFocus = useRef(false)
  const composerWasOpen = useRef(input.draft !== '' || input.imageIds.length > 0)
  const composerTransition = useRef<ComposerTransitionState>({
    contentWasPresent: input.draft !== '' || input.imageIds.length > 0,
    pendingDefaultSignal: null,
    submissionSeen: false,
  })
  const [expanded, setExpanded] = useState(false)
  const [centering, setCentering] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [composerOpen, setComposerOpen] = useState(() => input.draft !== '' || input.imageIds.length > 0)
  const [selected, setSelected] = useState<QueueItemId | null>(null)
  const [editing, setEditing] = useState<{ id: QueueItemId; text: string } | null>(null)
  const [busy, setBusy] = useState<QueueItemId | null>(null)
  const [stopping, setStopping] = useState(false)
  const queueMutable = snapshot.subagent === null
  const sessionId = String(props.sessionId)
  const inputPublisherId = useId()
  const inputZIndex = props.useStore(state => state.inputZIndex)

  useLayoutEffect(() => {
    const deck = deckRef.current
    if (deck === null) return
    const track = trackRef.current
    const seat = deck.closest<HTMLElement>('[data-composer-seat]')
    const composer = seat?.querySelector<HTMLElement>('[data-composer-card]') ?? null
    if (seat === null) return

    const previousZIndex = seat.style.zIndex
    const previousCardId = seat.dataset.hudManagedCardId
    const previousLayer = seat.dataset.hudCardLayer
    seat.style.zIndex = String(inputZIndex)
    seat.dataset.hudManagedCardId = HUD_INPUT_CARD_ID
    seat.dataset.hudCardLayer = 'input'

    const report = (): void => {
      const surfaces = [deck, track, composer]
        .filter((element): element is HTMLElement => element !== null)
        .map(element => element.getBoundingClientRect())
        .filter(rect => rect.width > 0 && rect.height > 0)
      const viewportRect = surfaceUnion(surfaces)
      if (viewportRect === null) props.actions.clearInputRect(inputPublisherId)
      else props.actions.publishInputRect(inputPublisherId, viewportRect)
    }
    const observer = new ResizeObserver(report)
    observer.observe(deck)
    if (track !== null) observer.observe(track)
    if (composer !== null) observer.observe(composer)
    const mutations = new MutationObserver(report)
    mutations.observe(seat, { attributes: true, childList: true, subtree: true })
    deck.addEventListener('transitionend', report)
    track?.addEventListener('transitionend', report)
    composer?.addEventListener('transitionend', report)
    window.addEventListener('resize', report)
    report()
    return () => {
      observer.disconnect()
      mutations.disconnect()
      deck.removeEventListener('transitionend', report)
      track?.removeEventListener('transitionend', report)
      composer?.removeEventListener('transitionend', report)
      window.removeEventListener('resize', report)
      props.actions.clearInputRect(inputPublisherId)
      seat.style.zIndex = previousZIndex
      if (previousCardId === undefined) delete seat.dataset.hudManagedCardId
      else seat.dataset.hudManagedCardId = previousCardId
      if (previousLayer === undefined) delete seat.dataset.hudCardLayer
      else seat.dataset.hudCardLayer = previousLayer
    }
  }, [inputPublisherId, inputZIndex, props.actions])

  const cancelCentering = (): void => {
    if (centerAnimationRef.current !== null) cancelAnimationFrame(centerAnimationRef.current)
    centerAnimationRef.current = null
    setCentering(false)
  }

  useEffect(() => {
    const transition = advanceComposerTransition(composerTransition.current, {
      hasContent: input.draft !== '' || input.imageIds.length > 0,
      phase: input.phase,
      runtimeSignal,
    })
    composerTransition.current = transition.state
    if (transition.action === 'open') setComposerOpen(true)
    if (transition.action === 'close') {
      restoreLauncherFocus.current = composerCloseRestoresLauncherFocus('submission')
      setComposerOpen(false)
      setExpanded(false)
    }
  }, [input.draft, input.imageIds.length, input.phase, runtimeSignal])

  useEffect(() => {
    if (selected !== null && !queue.some(row => row.id === selected)) {
      setSelected(null)
      setExpanded(false)
    }
    if (editing !== null && (!queueMutable || !queue.some(row => row.id === editing.id))) setEditing(null)
  }, [editing, queue, queueMutable, selected])

  useEffect(() => {
    if (!expanded && selected === null && editing === null) trackRef.current?.scrollTo({ left: 0 })
  }, [composerOpen, editing, expanded, runtimeSignal, selected])

  useEffect(() => {
    if (!expanded || selected === null || composerOpen || dragging) {
      if (centerAnimationRef.current !== null) cancelAnimationFrame(centerAnimationRef.current)
      centerAnimationRef.current = null
      setCentering(false)
      return
    }
    const index = queue.findIndex(row => row.id === selected)
    const track = trackRef.current
    const card = track?.querySelector<HTMLElement>(`.jox2-deck-card.queued[data-queue-index="${index}"]`)
    if (track === null || track === undefined || card === null || card === undefined) return
    let live = true
    const started = performance.now()
    setCentering(true)
    const followSelectedCard = (now: number): void => {
      if (!live) return
      const centered = centeredCardScrollLeft(
        card.offsetLeft,
        card.offsetWidth,
        track.clientWidth,
        track.scrollWidth,
      )
      const elapsed = now - started
      const remaining = centered - track.scrollLeft
      track.scrollLeft += remaining * (elapsed < 320 ? 0.34 : 0.56)
      if (elapsed < 420 && Math.abs(remaining) > 0.5) {
        centerAnimationRef.current = requestAnimationFrame(followSelectedCard)
        return
      }
      track.scrollLeft = centered
      centerAnimationRef.current = null
      setCentering(false)
    }
    centerAnimationRef.current = requestAnimationFrame(followSelectedCard)
    return () => {
      live = false
      if (centerAnimationRef.current !== null) cancelAnimationFrame(centerAnimationRef.current)
      centerAnimationRef.current = null
    }
  }, [composerOpen, dragging, expanded, queue, selected])

  useEffect(() => {
    const wasOpen = composerWasOpen.current
    composerWasOpen.current = composerOpen
    if (!composerOpen) {
      if (!wasOpen) return
      const shouldRestoreFocus = restoreLauncherFocus.current
      restoreLauncherFocus.current = false
      if (!shouldRestoreFocus) return
      const frame = requestAnimationFrame(() => { launcherRef.current?.focus() })
      return () => { cancelAnimationFrame(frame) }
    }
    const frame = requestAnimationFrame(() => {
      const seat = deckRef.current?.closest<HTMLElement>('[data-composer-seat]')
      seat?.querySelector<HTMLTextAreaElement>('[data-composer-card] textarea')?.focus()
    })
    return () => { cancelAnimationFrame(frame) }
  }, [composerOpen])

  useEffect(() => {
    trackRef.current?.toggleAttribute('inert', composerOpen)
  }, [composerOpen])

  useEffect(() => {
    if (!composerOpen) return
    const seat = deckRef.current?.closest<HTMLElement>('[data-composer-seat]')
    const composer = seat?.querySelector<HTMLElement>('[data-composer-card]')
    const dismiss = (reason: 'pointer' | 'escape'): void => {
      restoreLauncherFocus.current = composerCloseRestoresLauncherFocus(reason)
      setComposerOpen(false)
      setExpanded(false)
    }
    const handlePointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (!(target instanceof Element) || composer?.contains(target)) return
      if (target.closest('[data-slot="conversation.input.overlay"],[role="dialog"],[role="listbox"],[role="menu"]') !== null) return
      dismiss('pointer')
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      dismiss('escape')
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [composerOpen])

  const applyAction = async (itemId: QueueItemId, action: QueueAction, failure: string): Promise<boolean> => {
    setBusy(itemId)
    try {
      await props.updateQueue(itemId, action)
      return true
    } catch {
      props.notify('error', failure)
      return false
    } finally {
      setBusy(value => value === itemId ? null : value)
    }
  }

  const saveEdit = async (): Promise<void> => {
    if (editing === null) return
    const row = queue.find(candidate => candidate.id === editing.id)
    if (row === undefined) return
    if (editing.text.trim() === '' && commandImages(row.content).length === 0) return
    if (await applyAction(
      editing.id,
      { kind: 'edit-text', text: editing.text },
      '编辑失败：这条消息可能已经开始发送。',
    )) {
      setEditing(null)
      setSelected(null)
      setExpanded(false)
    }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const track = trackRef.current
    const target = event.target
    if (track === null || composerOpen || editing !== null || event.button !== 0) return
    if (target instanceof Element && target.closest('textarea,.jox2-deck-actions,.jox2-deck-stop,.composer-launcher') !== null) return
    cancelCentering()
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      moved: false,
    }
    setExpanded(true)
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    const track = trackRef.current
    if (drag === null || track === null || drag.pointerId !== event.pointerId) return
    const delta = drag.startX - event.clientX
    if (!drag.moved && Math.abs(delta) < 4) return
    drag.moved = true
    event.preventDefault()
    track.scrollLeft = drag.startScroll + delta
  }

  const finishPointerDrag = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    suppressClick.current = drag.moved
    dragRef.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (suppressClick.current) requestAnimationFrame(() => { suppressClick.current = false })
  }

  const handleWheel = (event: WheelEvent<HTMLDivElement>): void => {
    const track = trackRef.current
    if (track === null || composerOpen || event.ctrlKey || event.metaKey) return
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
    if (delta === 0) return
    cancelCentering()
    if (expanded) {
      const maxScroll = track.scrollWidth - track.clientWidth
      const canMove = delta < 0 ? track.scrollLeft > 0 : track.scrollLeft < maxScroll
      if (!canMove) return
      event.preventDefault()
      track.scrollLeft += delta
      return
    }
    if (!snapshot.running && queue.length === 0) return
    event.preventDefault()
    setExpanded(true)
    requestAnimationFrame(() => { track.scrollLeft += delta })
  }

  const openComposer = (): void => {
    cancelCentering()
    restoreLauncherFocus.current = false
    setComposerOpen(true)
    setExpanded(false)
    setSelected(null)
    setEditing(null)
  }

  return <div
    ref={deckRef}
    className="jox2-command-deck"
    data-command-deck=""
    data-jarvis-session={sessionId}
    data-expanded={expanded || selected !== null || editing !== null ? 'true' : 'false'}
    data-composer-open={composerOpen ? 'true' : 'false'}
    data-dense={queue.length > 5 ? 'true' : 'false'}
    data-has-messages={currentContent !== null || queue.length > 0 ? 'true' : 'false'}
    data-has-current={currentContent !== null ? 'true' : 'false'}
    data-editing={editing !== null ? 'true' : 'false'}
    data-centering={centering ? 'true' : 'false'}
    data-dragging={dragging ? 'true' : 'false'}
    onMouseLeave={() => {
      if (selected === null && editing === null && !composerOpen && !dragging) setExpanded(false)
    }}
    onKeyDownCapture={event => {
      if (event.key !== 'Escape' || composerOpen) return
      setEditing(null)
      setSelected(null)
      setExpanded(false)
    }}
    onWheel={handleWheel}
  >
    <div
      ref={trackRef}
      className="jox2-deck-track"
      role="group"
      aria-label="消息指令卡组"
      aria-hidden={composerOpen ? true : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      onClickCapture={event => {
        if (!suppressClick.current) return
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      {currentContent !== null ? <CurrentCommandCard
        content={currentContent}
        loadImage={props.loadImage}
        stopping={stopping}
        canStop={queueMutable}
        onStop={() => {
          setStopping(true)
          void props.cancel().catch(() => {
            props.notify('error', '停止失败：当前执行状态可能已经变化。')
          }).finally(() => { setStopping(false) })
        }}
      /> : null}
      {queue.map((row, index) => {
        const rowEdit = editing?.id === row.id ? editing : null
        return <QueueCommandCard
          key={row.id}
          row={row}
          index={index}
          selected={selected === row.id}
          editing={rowEdit !== null}
          editText={rowEdit?.text ?? ''}
          busy={busy === row.id}
          queueMutable={queueMutable}
          running={snapshot.running}
          loadImage={props.loadImage}
          onSelect={() => {
            if (selected === row.id) {
              setSelected(null)
              setExpanded(false)
            } else {
              setSelected(row.id)
              setExpanded(true)
            }
          }}
          onBeginEdit={() => {
            setSelected(row.id)
            setEditing({ id: row.id, text: commandText(row.content) })
            setExpanded(true)
          }}
          onEditText={text => { setEditing({ id: row.id, text }) }}
          onCancelEdit={() => {
            setEditing(null)
            setSelected(null)
            setExpanded(false)
          }}
          onSaveEdit={() => { void saveEdit() }}
          onRemove={() => {
            void applyAction(row.id, { kind: 'remove' }, '删除失败：这条消息可能已经开始发送。')
          }}
          onSteer={() => {
            void applyAction(row.id, { kind: 'steer' }, '直接发送失败：当前回合可能已经结束。')
          }}
        />
      })}
      <button ref={launcherRef} type="button" className="jox2-deck-card composer-launcher" onClick={openComposer} aria-label="创建新消息">
        <IconPlusOutline16 />
        <span>{input.draft !== '' || input.imageIds.length > 0 ? '继续编辑' : '新消息'}</span>
        <small>沿用当前 Enter / Ctrl·Cmd+Enter 设置</small>
      </button>
    </div>
  </div>
}
