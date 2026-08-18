import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  layoutHud,
  type HudCardDescriptor,
  type HudLayoutResult,
  type HudObstacle,
} from './hud-layout.js'

interface HudMeasurements {
  readonly stageViewportX: number
  readonly stageViewportY: number
  readonly stageWidth: number
  readonly stageHeight: number
  readonly obstacles: readonly HudObstacle[]
  readonly cards: Readonly<Record<string, { width: number; height: number }>>
}

const FALLBACK_MEASUREMENTS: HudMeasurements = {
  stageViewportX: 0,
  stageViewportY: 0,
  stageWidth: 1_200,
  stageHeight: 820,
  obstacles: [{ id: 'j:fallback', x: 490, y: 300, width: 220, height: 220 }],
  cards: {},
}

function rounded(value: number): number {
  return Math.max(0, Math.round(value))
}

function sameMeasurements(left: HudMeasurements, right: HudMeasurements): boolean {
  if (left.stageViewportX !== right.stageViewportX || left.stageViewportY !== right.stageViewportY
    || left.stageWidth !== right.stageWidth || left.stageHeight !== right.stageHeight) return false
  if (left.obstacles.length !== right.obstacles.length) return false
  for (let index = 0; index < left.obstacles.length; index += 1) {
    const a = left.obstacles[index]
    const b = right.obstacles[index]
    if (a.id !== b.id || a.x !== b.x || a.y !== b.y || a.width !== b.width || a.height !== b.height) return false
  }
  const leftIds = Object.keys(left.cards)
  const rightIds = Object.keys(right.cards)
  if (leftIds.length !== rightIds.length) return false
  return leftIds.every(id => left.cards[id]?.width === right.cards[id]?.width && left.cards[id]?.height === right.cards[id]?.height)
}

function obstacleElements(stage: HTMLElement): readonly { id: string; element: HTMLElement }[] {
  const core = stage.querySelector('.jox2-core')
  return core instanceof HTMLElement ? [{ id: 'j', element: core }] : []
}

function localObstacle(
  id: string,
  element: HTMLElement,
  stageRect: DOMRect,
  stageWidth: number,
  stageHeight: number,
): HudObstacle | null {
  if (!element.isConnected) return null
  const style = getComputedStyle(element)
  if (style.display === 'none' || style.visibility === 'hidden') return null
  const rect = element.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  const left = Math.max(0, rect.left - stageRect.left)
  const top = Math.max(0, rect.top - stageRect.top)
  const right = Math.min(stageWidth, rect.right - stageRect.left)
  const bottom = Math.min(stageHeight, rect.bottom - stageRect.top)
  if (right <= left || bottom <= top) return null
  return {
    id,
    x: rounded(left),
    y: rounded(top),
    width: rounded(right - left),
    height: rounded(bottom - top),
  }
}

function measure(stage: HTMLElement): HudMeasurements {
  const stageRect = stage.getBoundingClientRect()
  const stageWidth = rounded(stage.clientWidth)
  const stageHeight = rounded(stage.clientHeight)
  const measurementRoot = stage.closest<HTMLElement>('.jox2-root') ?? stage
  const cards: Record<string, { width: number; height: number }> = {}
  for (const element of measurementRoot.querySelectorAll<HTMLElement>('[data-hud-card-id]')) {
    const id = element.dataset.hudCardId
    if (id === undefined || element.offsetWidth <= 0 || element.offsetHeight <= 0) continue
    cards[id] = { width: rounded(element.offsetWidth), height: rounded(element.offsetHeight) }
  }
  const obstacles = obstacleElements(stage)
    .map(value => localObstacle(value.id, value.element, stageRect, stageWidth, stageHeight))
    .filter((value): value is HudObstacle => value !== null)
    .sort((left, right) => left.id.localeCompare(right.id))
  return {
    stageViewportX: rounded(stageRect.left),
    stageViewportY: rounded(stageRect.top),
    stageWidth,
    stageHeight,
    obstacles,
    cards,
  }
}

function relevantTree(root: ParentNode): boolean {
  if (root instanceof Element && root.matches('[data-hud-card-id],.jox2-core')) return true
  return root.querySelector('[data-hud-card-id],.jox2-core') !== null
}

/** Measure the full HUD stage and its real dynamic obstacles in one observer/RAF queue. */
export function useHudLayout(
  epoch: string,
  stageRef: RefObject<HTMLElement>,
  descriptors: readonly HudCardDescriptor[],
): HudLayoutResult {
  const [measurements, setMeasurements] = useState(FALLBACK_MEASUREMENTS)
  const descriptorIds = descriptors.map(card => card.id).join('|')
  const descriptorSignature = JSON.stringify(descriptors.map(card => [
    card.id,
    card.kind,
    card.measuredWidth,
    card.measuredHeight,
    card.estimatedWidth,
    card.estimatedHeight,
    card.minScale,
    card.maxScale,
    card.preferredSectors,
    card.focusPriority,
    card.retentionPriority,
    card.createdOrder,
    card.canOverflow,
    card.placementPolicy,
    card.layer,
    card.collisionPolicy,
  ]))
  const stableDescriptors = useMemo(() => descriptors, [descriptorSignature])
  const previous = useRef<{
    epoch: string
    stageWidth: number
    stageHeight: number
    layout: HudLayoutResult
  } | null>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (stage === null) return
    let frame = 0
    let schedule = (): void => {}
    const measurementRoot = stage.closest<HTMLElement>('.jox2-root') ?? stage
    const observer = new ResizeObserver(() => { schedule() })
    const observed = new WeakSet<Element>()
    const observe = (element: Element): void => {
      if (!(element instanceof HTMLElement) || observed.has(element)) return
      observed.add(element)
      observer.observe(element)
    }
    const discover = (): void => {
      observe(stage)
      for (const element of measurementRoot.querySelectorAll<HTMLElement>('[data-hud-card-id],.jox2-core')) observe(element)
      for (const value of obstacleElements(stage)) observe(value.element)
    }
    const update = (): void => {
      frame = 0
      discover()
      const next = measure(stage)
      setMeasurements(current => sameMeasurements(current, next) ? current : next)
    }
    schedule = (): void => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(update)
    }
    discover()
    const mutations = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && relevantTree(node)) {
            schedule()
            return
          }
        }
        for (const node of record.removedNodes) {
          if (node instanceof Element && relevantTree(node)) {
            schedule()
            return
          }
        }
      }
    })
    mutations.observe(measurementRoot, { childList: true, subtree: true })
    schedule()
    return () => {
      mutations.disconnect()
      observer.disconnect()
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [descriptorIds, epoch, stageRef])

  const cards = useMemo(() => stableDescriptors.map(card => {
    const measured = measurements.cards[card.id]
    return measured === undefined ? card : {
      ...card,
      measuredWidth: measured.width,
      measuredHeight: measured.height,
    }
  }), [stableDescriptors, measurements.cards])

  const layout = useMemo(() => layoutHud({
    stageWidth: measurements.stageWidth,
    stageHeight: measurements.stageHeight,
    stageViewportX: measurements.stageViewportX,
    stageViewportY: measurements.stageViewportY,
    obstacles: measurements.obstacles,
    cards,
    ...(previous.current?.epoch === epoch
      && previous.current.stageWidth === measurements.stageWidth
      && previous.current.stageHeight === measurements.stageHeight
      ? { previous: previous.current.layout }
      : {}),
  }), [
    cards,
    epoch,
    measurements.obstacles,
    measurements.stageHeight,
    measurements.stageViewportX,
    measurements.stageViewportY,
    measurements.stageWidth,
  ])

  useLayoutEffect(() => {
    previous.current = {
      epoch,
      stageWidth: measurements.stageWidth,
      stageHeight: measurements.stageHeight,
      layout,
    }
  }, [epoch, layout, measurements.stageHeight, measurements.stageWidth])
  return layout
}
