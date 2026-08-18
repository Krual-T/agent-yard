export type HudSector = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

export interface HudRect {
  x: number
  y: number
  width: number
  height: number
}

export interface HudObstacle extends HudRect {
  id: string
}

export const HUD_INPUT_CARD_ID = 'surface:input'
export const HUD_RESPONSE_CARD_ID = 'surface:response'

export type HudCardLayer = 'content' | 'input' | 'response'

export type HudPlacementPolicy =
  | { readonly kind: 'dynamic' }
  | {
      readonly kind: 'fixed'
      readonly rect: HudRect
      readonly coordinateSpace?: 'stage' | 'viewport'
    }
  | { readonly kind: 'anchored'; readonly anchor: 'center' }

export type HudCollisionPolicy = 'reserve' | 'overlap'

export interface HudCardDescriptor {
  id: string
  kind: string
  measuredWidth?: number
  measuredHeight?: number
  estimatedWidth: number
  estimatedHeight: number
  minScale?: number
  maxScale?: number
  preferredSectors: readonly HudSector[]
  focusPriority: number
  retentionPriority: number
  createdOrder: number
  canOverflow: boolean
  placementPolicy?: HudPlacementPolicy
  layer?: HudCardLayer
  collisionPolicy?: HudCollisionPolicy
}

export interface HudPlacement extends HudRect {
  scale: number
  sector: HudSector
  layer: HudCardLayer
  zIndex: number
}

export interface HudLayoutResult {
  visible: Readonly<Record<string, HudPlacement>>
  overflow: readonly string[]
}

export interface HudLayoutInput {
  stageWidth: number
  stageHeight: number
  stageViewportX?: number
  stageViewportY?: number
  obstacles: readonly HudObstacle[]
  cards: readonly HudCardDescriptor[]
  previous?: HudLayoutResult
}

interface SizedCard extends HudCardDescriptor {
  width: number
  height: number
  minScale: number
  maxScale: number
  placementPolicy: HudPlacementPolicy
  layer: HudCardLayer
  collisionPolicy: HudCollisionPolicy
}

interface Candidate {
  readonly placement: HudPlacement
  readonly localCost: number
  readonly key: string
}

interface PlacedCard {
  readonly card: SizedCard
  readonly placement: HudPlacement
}

interface SearchState {
  readonly placed: readonly PlacedCard[]
  readonly overflow: readonly SizedCard[]
  readonly retentionLoss: number
  readonly focusLoss: number
  readonly localCost: number
  readonly signature: string
}

const EDGE_PADDING = 12
const CARD_GAP = 12
const OBSTACLE_GAP = 10
const CONTENT_LAYER_BASE = 300
const INPUT_LAYER_Z_INDEX = 400
const RESPONSE_LAYER_Z_INDEX = 401
const DEFAULT_MIN_SCALE = 0.82
const DEFAULT_MAX_SCALE = 1.08
const SCALE_STEPS = [1.08, 1, 0.94, 0.88, 0.82] as const
const SMALL_BEAM_WIDTH = 6
const LARGE_BEAM_WIDTH = 2
const SMALL_CANDIDATE_LIMIT = 8
const LARGE_CANDIDATE_LIMIT = 4
const LARGE_INPUT_THRESHOLD = 12
const SEARCH_CARD_LIMIT = 28
const AXIS_ANCHOR_LIMIT = 18
const EPSILON = 0.001

function finitePositive(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback
}

export function hudLayerZIndex(layer: HudCardLayer, focusPriority = 0): number {
  if (layer === 'input') return INPUT_LAYER_Z_INDEX
  if (layer === 'response') return RESPONSE_LAYER_Z_INDEX
  return CONTENT_LAYER_BASE + clamp(Math.round(focusPriority), 0, 99)
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

function rounded(value: number): number {
  return Math.round(value * 1_000) / 1_000
}

function normalizeCard(card: HudCardDescriptor): SizedCard {
  const minScale = clamp(finitePositive(card.minScale, DEFAULT_MIN_SCALE), 0.5, 1)
  const maxScale = clamp(finitePositive(card.maxScale, DEFAULT_MAX_SCALE), 1, 1.25)
  return {
    ...card,
    width: finitePositive(card.measuredWidth, finitePositive(card.estimatedWidth, 1)),
    height: finitePositive(card.measuredHeight, finitePositive(card.estimatedHeight, 1)),
    minScale,
    maxScale: Math.max(minScale, maxScale),
    placementPolicy: card.placementPolicy ?? { kind: 'dynamic' },
    layer: card.layer ?? 'content',
    collisionPolicy: card.collisionPolicy ?? 'reserve',
  }
}

function intersects(left: HudRect, right: HudRect): boolean {
  return left.x < right.x + right.width - EPSILON
    && left.x + left.width > right.x + EPSILON
    && left.y < right.y + right.height - EPSILON
    && left.y + left.height > right.y + EPSILON
}

function contains(outer: HudRect, inner: HudRect): boolean {
  return inner.x >= outer.x - EPSILON
    && inner.y >= outer.y - EPSILON
    && inner.x + inner.width <= outer.x + outer.width + EPSILON
    && inner.y + inner.height <= outer.y + outer.height + EPSILON
}

function expand(rect: HudRect, gap: number): HudRect {
  return {
    x: rect.x - gap,
    y: rect.y - gap,
    width: rect.width + gap * 2,
    height: rect.height + gap * 2,
  }
}

function hash(text: string): number {
  let value = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

function priorityOrder(left: SizedCard, right: SizedCard): number {
  return Number(left.canOverflow) - Number(right.canOverflow)
    || right.retentionPriority - left.retentionPriority
    || right.focusPriority - left.focusPriority
    || right.createdOrder - left.createdOrder
    || right.width * right.height - left.width * left.height
    || left.id.localeCompare(right.id)
}

function overflowOrder(left: SizedCard, right: SizedCard): number {
  return left.retentionPriority - right.retentionPriority
    || left.focusPriority - right.focusPriority
    || left.createdOrder - right.createdOrder
    || left.id.localeCompare(right.id)
}

function sectorOf(rect: HudRect, stageWidth: number, stageHeight: number): HudSector {
  const dx = (rect.x + rect.width / 2 - stageWidth / 2) / Math.max(1, stageWidth / 2)
  const dy = (rect.y + rect.height / 2 - stageHeight / 2) / Math.max(1, stageHeight / 2)
  const horizontal = dx < 0 ? 'w' : 'e'
  const vertical = dy < 0 ? 'n' : 's'
  if (Math.abs(dx) < 0.24) return vertical
  if (Math.abs(dy) < 0.22) return horizontal
  return `${vertical}${horizontal}` as HudSector
}

function sectorRank(card: SizedCard, sector: HudSector): number {
  const index = card.preferredSectors.indexOf(sector)
  return index < 0 ? card.preferredSectors.length + 2 : index
}

function sectorTarget(sector: HudSector, stage: HudRect): { x: number; y: number } {
  const horizontal = sector.includes('w') ? 0.16 : sector.includes('e') ? 0.84 : 0.5
  const vertical = sector.includes('n') ? 0.16 : sector.includes('s') ? 0.84 : 0.5
  return {
    x: stage.x + stage.width * horizontal,
    y: stage.y + stage.height * vertical,
  }
}

function preferenceDistance(card: SizedCard, placement: HudPlacement, stage: HudRect): number {
  const preferred = card.preferredSectors[0]
  if (preferred === undefined) return 0
  const target = sectorTarget(preferred, stage)
  return Math.hypot(
    (placement.x + placement.width / 2 - target.x) / Math.max(1, stage.width),
    (placement.y + placement.height / 2 - target.y) / Math.max(1, stage.height),
  ) * 90
}

function scaleSteps(card: SizedCard): readonly number[] {
  const values = new Set<number>([card.maxScale, 1, card.minScale])
  for (const step of SCALE_STEPS) {
    if (step >= card.minScale - EPSILON && step <= card.maxScale + EPSILON) values.add(step)
  }
  return [...values]
    .map(value => rounded(clamp(value, card.minScale, card.maxScale)))
    .sort((left, right) => Math.abs(1 - left) - Math.abs(1 - right) || right - left)
}

function stateBlockers(state: SearchState, obstacles: readonly HudRect[]): HudRect[] {
  return [
    ...obstacles,
    ...state.placed.map(value => expand(value.placement, CARD_GAP)),
  ]
}

function isLegal(rect: HudRect, stage: HudRect, blockers: readonly HudRect[]): boolean {
  return contains(stage, rect) && blockers.every(blocker => !intersects(rect, blocker))
}

function placementAt(
  card: SizedCard,
  x: number,
  y: number,
  scale: number,
  stageWidth: number,
  stageHeight: number,
): HudPlacement {
  const rect = {
    x: rounded(x),
    y: rounded(y),
    width: rounded(card.width * scale),
    height: rounded(card.height * scale),
  }
  return {
    ...rect,
    scale,
    sector: sectorOf(rect, stageWidth, stageHeight),
    layer: card.layer,
    zIndex: hudLayerZIndex(card.layer, card.focusPriority),
  }
}

function managedPlacement(
  card: SizedCard,
  stageWidth: number,
  stageHeight: number,
  stageViewportX: number,
  stageViewportY: number,
): HudPlacement | null {
  if (card.placementPolicy.kind === 'dynamic') return null
  if (card.placementPolicy.kind === 'fixed') {
    const source = card.placementPolicy.rect
    if (![source.x, source.y, source.width, source.height].every(Number.isFinite)
      || source.width <= 0 || source.height <= 0) return null
    const viewport = card.placementPolicy.coordinateSpace === 'viewport'
    const rect = {
      x: rounded(source.x - (viewport ? stageViewportX : 0)),
      y: rounded(source.y - (viewport ? stageViewportY : 0)),
      width: rounded(source.width),
      height: rounded(source.height),
    }
    return {
      ...rect,
      scale: 1,
      sector: sectorOf(rect, stageWidth, stageHeight),
      layer: card.layer,
      zIndex: hudLayerZIndex(card.layer, card.focusPriority),
    }
  }
  return placementAt(
    card,
    (stageWidth - card.width) / 2,
    (stageHeight - card.height) / 2,
    1,
    stageWidth,
    stageHeight,
  )
}

function movementCost(previous: HudPlacement | undefined, placement: HudPlacement, stage: HudRect): number {
  if (previous === undefined) return 0
  const distance = Math.hypot(previous.x - placement.x, previous.y - placement.y)
    / Math.max(1, Math.hypot(stage.width, stage.height))
  const scaleDistance = Math.abs(previous.scale - placement.scale)
  const exact = distance < 0.0001 && scaleDistance < 0.0001
  return exact ? -500 : 90 + distance * 360 + scaleDistance * 240
}

function candidateLocalCost(
  card: SizedCard,
  placement: HudPlacement,
  previous: HudPlacement | undefined,
  stage: HudRect,
): number {
  const scaleCost = Math.abs(1 - placement.scale) * 210 * (placement.scale > 1 ? 1.15 : 1)
  const preferenceCost = sectorRank(card, placement.sector) * 42
  const deterministic = (hash(`${card.id}:${placement.x}:${placement.y}:${placement.scale}`) % 997) / 9_970
  return scaleCost + preferenceCost + preferenceDistance(card, placement, stage)
    + movementCost(previous, placement, stage) + deterministic
}

function balanceCost(placed: readonly PlacedCard[], stage: HudRect): number {
  if (placed.length < 2) return 0
  const centers = placed.map(value => ({
    x: value.placement.x + value.placement.width / 2,
    y: value.placement.y + value.placement.height / 2,
  }))
  const centroid = centers.reduce((value, point) => ({ x: value.x + point.x, y: value.y + point.y }), { x: 0, y: 0 })
  centroid.x /= centers.length
  centroid.y /= centers.length
  const centroidOffset = Math.hypot(
    (centroid.x - (stage.x + stage.width / 2)) / Math.max(1, stage.width),
    (centroid.y - (stage.y + stage.height / 2)) / Math.max(1, stage.height),
  )
  const minX = Math.min(...centers.map(point => point.x))
  const maxX = Math.max(...centers.map(point => point.x))
  const minY = Math.min(...centers.map(point => point.y))
  const maxY = Math.max(...centers.map(point => point.y))
  const span = (maxX - minX) / Math.max(1, stage.width) + (maxY - minY) / Math.max(1, stage.height)
  const quadrants = [0, 0, 0, 0]
  for (const point of centers) {
    const horizontal = point.x < stage.x + stage.width / 2 ? 0 : 1
    const vertical = point.y < stage.y + stage.height / 2 ? 0 : 2
    quadrants[horizontal + vertical] += 1
  }
  const ideal = placed.length / 4
  const variance = quadrants.reduce((sum, value) => sum + (value - ideal) ** 2, 0) / Math.max(1, placed.length)
  let nearestDistance = 0
  for (let index = 0; index < centers.length; index += 1) {
    let nearest = Number.POSITIVE_INFINITY
    for (let other = 0; other < centers.length; other += 1) {
      if (index === other) continue
      nearest = Math.min(nearest, Math.hypot(centers[index].x - centers[other].x, centers[index].y - centers[other].y))
    }
    nearestDistance += nearest / Math.max(1, Math.hypot(stage.width, stage.height))
  }
  nearestDistance /= centers.length
  return centroidOffset * 620 + variance * 75 - span * 760 - nearestDistance * 260
}

function boundedAxisAnchors(values: Iterable<number>, minimum: number, maximum: number, target: number): readonly number[] {
  const ordered = [...new Set([...values].map(rounded))]
    .filter(value => value >= minimum - EPSILON && value <= maximum + EPSILON)
    .sort((left, right) => left - right)
  if (ordered.length <= AXIS_ANCHOR_LIMIT) return ordered
  const selected = new Set<number>([ordered[0], ordered[ordered.length - 1]])
  for (const ratio of [0.25, 0.5, 0.75]) selected.add(ordered[Math.round((ordered.length - 1) * ratio)])
  for (const value of [...ordered].sort((left, right) => Math.abs(left - target) - Math.abs(right - target) || left - right)) {
    selected.add(value)
    if (selected.size >= AXIS_ANCHOR_LIMIT) break
  }
  return [...selected].sort((left, right) => left - right)
}

function candidatePositions(
  card: SizedCard,
  state: SearchState,
  stage: HudRect,
  obstacles: readonly HudRect[],
  previous: HudPlacement | undefined,
  stageWidth: number,
  stageHeight: number,
  candidateLimit: number,
): Candidate[] {
  const blockers = stateBlockers(state, obstacles)
  const values = new Map<string, Candidate>()
  const add = (placement: HudPlacement): void => {
    if (!isLegal(placement, stage, blockers)) return
    const key = `${placement.x}:${placement.y}:${placement.width}:${placement.height}:${placement.scale}`
    const localCost = candidateLocalCost(card, placement, previous, stage)
    const candidate = { placement, localCost, key }
    const existing = values.get(key)
    if (existing === undefined || candidate.localCost < existing.localCost) values.set(key, candidate)
  }

  if (previous !== undefined) {
    const scale = clamp(previous.scale, card.minScale, card.maxScale)
    const placement = placementAt(card, previous.x, previous.y, scale, stageWidth, stageHeight)
    if (isLegal(placement, stage, blockers)) {
      const key = `${placement.x}:${placement.y}:${placement.width}:${placement.height}:${placement.scale}`
      return [{
        placement,
        key,
        localCost: candidateLocalCost(card, placement, previous, stage)
          + balanceCost([...state.placed, { card, placement }], stage),
      }]
    }
  }

  for (const scale of scaleSteps(card)) {
    const width = card.width * scale
    const height = card.height * scale
    const preferred = sectorTarget(card.preferredSectors[0] ?? 'n', stage)
    const xs = new Set<number>([
      stage.x,
      stage.x + stage.width - width,
      stage.x + (stage.width - width) / 2,
      preferred.x - width / 2,
    ])
    const ys = new Set<number>([
      stage.y,
      stage.y + stage.height - height,
      stage.y + (stage.height - height) / 2,
      preferred.y - height / 2,
    ])
    for (const blocker of blockers) {
      xs.add(blocker.x - width)
      xs.add(blocker.x + blocker.width)
      xs.add(blocker.x + (blocker.width - width) / 2)
      ys.add(blocker.y - height)
      ys.add(blocker.y + blocker.height)
      ys.add(blocker.y + (blocker.height - height) / 2)
    }
    const xAnchors = boundedAxisAnchors(xs, stage.x, stage.x + stage.width - width, preferred.x - width / 2)
    const yAnchors = boundedAxisAnchors(ys, stage.y, stage.y + stage.height - height, preferred.y - height / 2)
    for (const x of xAnchors) {
      for (const y of yAnchors) add(placementAt(card, x, y, scale, stageWidth, stageHeight))
    }
  }

  return [...values.values()]
    .sort((left, right) => left.localCost - right.localCost || left.key.localeCompare(right.key))
    .slice(0, candidateLimit * 3)
    .map(candidate => ({
      ...candidate,
      localCost: candidate.localCost + balanceCost([...state.placed, { card, placement: candidate.placement }], stage),
    }))
    .sort((left, right) => left.localCost - right.localCost || left.key.localeCompare(right.key))
    .slice(0, candidateLimit)
}

function stateScore(state: SearchState, stage: HudRect): number {
  return state.localCost + balanceCost(state.placed, stage)
}

function compareStates(left: SearchState, right: SearchState, stage: HudRect): number {
  return left.overflow.length - right.overflow.length
    || left.retentionLoss - right.retentionLoss
    || left.focusLoss - right.focusLoss
    || stateScore(left, stage) - stateScore(right, stage)
    || left.signature.localeCompare(right.signature)
}

function pruneStates(states: readonly SearchState[], stage: HudRect, beamWidth: number): SearchState[] {
  const ordered = [...states].sort((left, right) => compareStates(left, right, stage))
  const signatures = new Set<string>()
  const result: SearchState[] = []
  for (const state of ordered) {
    if (signatures.has(state.signature)) continue
    signatures.add(state.signature)
    result.push(state)
    if (result.length >= beamWidth) break
  }
  return result
}

function normalizedObstacles(input: HudLayoutInput): HudRect[] {
  const viewport = { x: 0, y: 0, width: Math.max(0, input.stageWidth), height: Math.max(0, input.stageHeight) }
  return [...input.obstacles]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map(obstacle => expand(obstacle, OBSTACLE_GAP))
    .filter(obstacle => obstacle.width > 0 && obstacle.height > 0 && intersects(viewport, obstacle))
}

export function layoutHud(input: HudLayoutInput): HudLayoutResult {
  const stageWidth = Math.max(0, input.stageWidth)
  const stageHeight = Math.max(0, input.stageHeight)
  const stage: HudRect = {
    x: EDGE_PADDING,
    y: EDGE_PADDING,
    width: Math.max(0, stageWidth - EDGE_PADDING * 2),
    height: Math.max(0, stageHeight - EDGE_PADDING * 2),
  }
  const normalizedCards = input.cards.map(normalizeCard)
  const managedCards = normalizedCards.filter(card => card.placementPolicy.kind !== 'dynamic')
  const orderedCards = normalizedCards.filter(card => card.placementPolicy.kind === 'dynamic').sort(priorityOrder)
  const cards = orderedCards.slice(0, SEARCH_CARD_LIMIT)
  const forcedOverflow = orderedCards.slice(SEARCH_CARD_LIMIT)
  const largeInput = cards.length > LARGE_INPUT_THRESHOLD
  const beamWidth = largeInput ? LARGE_BEAM_WIDTH : SMALL_BEAM_WIDTH
  const candidateLimit = largeInput ? LARGE_CANDIDATE_LIMIT : SMALL_CANDIDATE_LIMIT
  const managedVisible: Record<string, HudPlacement> = {}
  const managedObstacles: HudObstacle[] = []
  for (const card of managedCards) {
    const placement = managedPlacement(
      card,
      stageWidth,
      stageHeight,
      input.stageViewportX ?? 0,
      input.stageViewportY ?? 0,
    )
    if (placement === null) continue
    managedVisible[card.id] = placement
    if (card.collisionPolicy === 'reserve') managedObstacles.push({ id: `card:${card.id}`, ...placement })
  }
  const obstacles = normalizedObstacles({
    ...input,
    obstacles: [...input.obstacles, ...managedObstacles],
  })
  let states: SearchState[] = [{
    placed: [],
    overflow: [],
    retentionLoss: 0,
    focusLoss: 0,
    localCost: 0,
    signature: '',
  }]

  for (const card of cards) {
    const expanded: SearchState[] = []
    for (const state of states) {
      const previous = input.previous?.visible[card.id]
      for (const candidate of candidatePositions(card, state, stage, obstacles, previous, stageWidth, stageHeight, candidateLimit)) {
        expanded.push({
          ...state,
          placed: [...state.placed, { card, placement: candidate.placement }],
          localCost: state.localCost + candidate.localCost,
          signature: `${state.signature}|${card.id}@${candidate.key}`,
        })
      }
      if (card.canOverflow || expanded.length === 0) {
        expanded.push({
          ...state,
          overflow: [...state.overflow, card],
          retentionLoss: state.retentionLoss + Math.max(0, card.retentionPriority),
          focusLoss: state.focusLoss + Math.max(0, card.focusPriority),
          signature: `${state.signature}|${card.id}@overflow`,
        })
      }
    }
    states = pruneStates(expanded, stage, beamWidth)
  }

  const best = states[0]
  if (best === undefined) {
    return {
      visible: managedVisible,
      overflow: orderedCards.slice().sort(overflowOrder).map(card => card.id),
    }
  }
  const visible: Record<string, HudPlacement> = { ...managedVisible }
  for (const value of best.placed) visible[value.card.id] = value.placement
  return {
    visible,
    overflow: [...best.overflow, ...forcedOverflow].sort(overflowOrder).map(card => card.id),
  }
}
