import { describe, expect, it } from 'vitest'
import {
  layoutHud,
  type HudCardDescriptor,
  type HudLayoutInput,
  type HudLayoutResult,
  type HudRect,
} from '../src/client/hud-layout.ts'

function card(id: string, overrides: Partial<HudCardDescriptor> = {}): HudCardDescriptor {
  return {
    id,
    kind: 'panel',
    estimatedWidth: 260,
    estimatedHeight: 160,
    preferredSectors: ['n', 'e', 's', 'w'],
    focusPriority: 1,
    retentionPriority: 1,
    createdOrder: Number(id.replace(/\D/g, '')) || 0,
    canOverflow: true,
    ...overrides,
  }
}

function managedInput(rect: HudRect, viewport = false): HudCardDescriptor {
  return card('input', {
    kind: 'input',
    estimatedWidth: rect.width,
    estimatedHeight: rect.height,
    measuredWidth: rect.width,
    measuredHeight: rect.height,
    minScale: 1,
    maxScale: 1,
    preferredSectors: ['s'],
    focusPriority: 99,
    retentionPriority: 1_000,
    canOverflow: false,
    placementPolicy: { kind: 'fixed', rect, ...(viewport ? { coordinateSpace: 'viewport' as const } : {}) },
    layer: 'input',
    collisionPolicy: 'reserve',
  })
}

function managedResponse(width: number, height: number): HudCardDescriptor {
  return card('response', {
    kind: 'response',
    estimatedWidth: width,
    estimatedHeight: height,
    measuredWidth: width,
    measuredHeight: height,
    minScale: 1,
    maxScale: 1,
    preferredSectors: ['n'],
    focusPriority: 99,
    retentionPriority: 1_001,
    canOverflow: false,
    placementPolicy: { kind: 'anchored', anchor: 'center' },
    layer: 'response',
    collisionPolicy: 'reserve',
  })
}

function input(cards: readonly HudCardDescriptor[], overrides: Partial<HudLayoutInput> = {}): HudLayoutInput {
  return {
    stageWidth: 1_200,
    stageHeight: 820,
    obstacles: [{ id: 'j', x: 490, y: 300, width: 220, height: 220 }],
    cards,
    ...overrides,
  }
}

function intersects(left: HudRect, right: HudRect): boolean {
  return left.x < right.x + right.width
    && left.x + left.width > right.x
    && left.y < right.y + right.height
    && left.y + left.height > right.y
}

function expectLegal(result: HudLayoutResult, request: HudLayoutInput): void {
  const placements = Object.values(result.visible)
  for (const placement of placements) {
    expect(placement.x).toBeGreaterThanOrEqual(0)
    expect(placement.y).toBeGreaterThanOrEqual(0)
    expect(placement.x + placement.width).toBeLessThanOrEqual(request.stageWidth)
    expect(placement.y + placement.height).toBeLessThanOrEqual(request.stageHeight)
    expect(placement.scale).toBeGreaterThanOrEqual(0.82)
    expect(placement.scale).toBeLessThanOrEqual(1.08)
    for (const obstacle of request.obstacles) expect(intersects(placement, obstacle)).toBe(false)
  }
  for (let left = 0; left < placements.length; left += 1) {
    for (let right = left + 1; right < placements.length; right += 1) {
      if (placements[left].layer !== 'content' && placements[right].layer !== 'content') continue
      expect(intersects(placements[left], placements[right])).toBe(false)
    }
  }
}

function quadrant(placement: HudRect, width: number, height: number): string {
  const horizontal = placement.x + placement.width / 2 < width / 2 ? 'w' : 'e'
  const vertical = placement.y + placement.height / 2 < height / 2 ? 'n' : 's'
  return `${vertical}${horizontal}`
}

describe('continuous HUD layout engine', () => {
  it('spreads the screenshot card mix through continuous wide-screen space without stacks', () => {
    const request = input([
      card('task', { kind: 'task-board', estimatedWidth: 360, estimatedHeight: 206, preferredSectors: ['e', 'ne', 'se'], retentionPriority: 108 }),
      card('latest', { kind: 'communication', estimatedWidth: 360, estimatedHeight: 126, preferredSectors: ['nw', 'ne', 'n'], retentionPriority: 90 }),
      card('editor-1', { kind: 'operation', estimatedWidth: 520, estimatedHeight: 227, preferredSectors: ['se', 'e', 's', 'sw'], retentionPriority: 68 }),
      card('editor-2', { kind: 'operation', estimatedWidth: 520, estimatedHeight: 227, preferredSectors: ['se', 'e', 's', 'sw'], retentionPriority: 64 }),
      managedInput({ x: 750, y: 1_064, width: 900, height: 116 }),
    ], {
      stageWidth: 2_400,
      stageHeight: 1_200,
      obstacles: [
        { id: 'j', x: 1_090, y: 455, width: 220, height: 220 },
      ],
    })

    const result = layoutHud(request)
    expect(result.overflow).toEqual([])
    expect(Object.keys(result.visible)).toHaveLength(5)
    expect(new Set(Object.values(result.visible).map(value => quadrant(value, request.stageWidth, request.stageHeight))).size).toBeGreaterThanOrEqual(3)
    expect(Object.values(result.visible).some(value => value.y + value.height / 2 > request.stageHeight / 2)).toBe(true)
    expectLegal(result, request)
  })

  it('uses a bottom flank while avoiding only the real command deck rectangle', () => {
    const deck = { id: 'deck', x: 390, y: 530, width: 420, height: 150 }
    const request = input([
      card('south-west', { estimatedWidth: 300, estimatedHeight: 140, preferredSectors: ['sw', 's', 'w'] }),
      managedInput(deck),
    ], {
      stageWidth: 1_200,
      stageHeight: 700,
      obstacles: [{ id: 'j', x: 500, y: 220, width: 200, height: 180 }],
    })

    const result = layoutHud(request)
    const placement = result.visible['south-west']
    expect(placement).toBeDefined()
    expect((placement?.y ?? 0) + (placement?.height ?? 0)).toBeGreaterThan(deck.y)
    expect((placement?.x ?? Number.POSITIVE_INFINITY) + (placement?.width ?? 0)).toBeLessThanOrEqual(deck.x)
    expectLegal(result, request)
  })

  it('keeps the fixed input below the centered response while both reserve content space', () => {
    const request = input([
      card('content', { estimatedWidth: 180, estimatedHeight: 100, preferredSectors: ['nw'] }),
      managedInput({ x: 250, y: 600, width: 700, height: 100 }),
      managedResponse(800, 600),
    ], {
      stageWidth: 1_200,
      stageHeight: 700,
      obstacles: [],
    })

    const result = layoutHud(request)
    expect(result.visible.input).toMatchObject({ x: 250, y: 600, width: 700, height: 100, layer: 'input', zIndex: 400 })
    expect(result.visible.response).toMatchObject({ x: 200, y: 50, width: 800, height: 600, layer: 'response', zIndex: 401 })
    expect(intersects(result.visible.input, result.visible.response)).toBe(true)
    expect(result.visible.content).toBeDefined()
    expect(intersects(result.visible.content, result.visible.input)).toBe(false)
    expect(intersects(result.visible.content, result.visible.response)).toBe(false)
    expect(result.overflow).toEqual([])
    expectLegal(result, request)
  })

  it('converts a fixed viewport input rectangle into stage-local coordinates', () => {
    const request = input([
      managedInput({ x: 500, y: 800, width: 600, height: 120 }, true),
    ], {
      stageWidth: 1_000,
      stageHeight: 700,
      stageViewportX: 200,
      stageViewportY: 180,
      obstacles: [],
    })
    const result = layoutHud(request)
    expect(result.visible.input).toMatchObject({ x: 300, y: 620, width: 600, height: 120, layer: 'input' })
    expect(result.overflow).toEqual([])
  })

  it('drops invalid fixed geometry without overflowing the managed card', () => {
    const request = input([
      managedInput({ x: Number.NaN, y: 10, width: 600, height: 120 }),
    ], { obstacles: [] })
    const result = layoutHud(request)
    expect(result.visible.input).toBeUndefined()
    expect(result.overflow).toEqual([])
  })

  it('treats semantic sectors as soft preferences when the preferred side is blocked', () => {
    const request = input([
      card('task', { preferredSectors: ['e', 'ne', 'se'], retentionPriority: 100 }),
    ], {
      stageWidth: 900,
      stageHeight: 600,
      obstacles: [{ id: 'east-wall', x: 430, y: 0, width: 470, height: 600 }],
    })
    const result = layoutHud(request)
    expect(result.visible.task).toBeDefined()
    expect(result.visible.task?.x).toBeLessThan(430)
    expect(result.overflow).toEqual([])
    expectLegal(result, request)
  })

  it('uses bounded independent scaling to fit a card that is slightly too large at natural size', () => {
    const request = input([
      card('adaptive', { estimatedWidth: 500, estimatedHeight: 280 }),
    ], {
      stageWidth: 480,
      stageHeight: 300,
      obstacles: [],
    })
    const result = layoutHud(request)
    expect(result.visible.adaptive).toBeDefined()
    expect(result.visible.adaptive?.scale).toBeLessThan(1)
    expect(result.visible.adaptive?.scale).toBeGreaterThanOrEqual(0.82)
    expectLegal(result, request)
  })

  it('overflows lower-retention cards before current critical cards when capacity is exhausted', () => {
    const request = input([
      card('complete-old', { estimatedWidth: 320, estimatedHeight: 220, retentionPriority: 10, focusPriority: 20, createdOrder: 1 }),
      card('running', { estimatedWidth: 320, estimatedHeight: 220, retentionPriority: 100, focusPriority: 100, createdOrder: 2 }),
    ], {
      stageWidth: 380,
      stageHeight: 280,
      obstacles: [],
    })
    const result = layoutHud(request)
    expect(result.visible.running).toBeDefined()
    expect(result.visible['complete-old']).toBeUndefined()
    expect(result.overflow).toEqual(['complete-old'])
    expectLegal(result, request)
  })

  it('moves cards away from a newly appeared communication obstacle', () => {
    const cards = [
      card('left', { preferredSectors: ['w', 'nw', 'sw'] }),
      card('right', { preferredSectors: ['e', 'ne', 'se'] }),
      card('south', { preferredSectors: ['s', 'sw', 'se'] }),
    ]
    const firstRequest = input(cards, { obstacles: [] })
    const first = layoutHud(firstRequest)
    const occupied = first.visible.right
    expect(occupied).toBeDefined()
    const secondRequest = input(cards, {
      obstacles: occupied === undefined ? [] : [{ id: 'communication', ...occupied }],
      previous: first,
    })
    const second = layoutHud(secondRequest)
    expect(second.visible.right).toBeDefined()
    expect(second.visible.right).not.toEqual(occupied)
    expectLegal(second, secondRequest)
  })

  it('is deterministic and preserves exact legal positions for identical input', () => {
    const request = input(Array.from({ length: 6 }, (_, index) => card(`same-${index}`)))
    const first = layoutHud(request)
    expect(layoutHud(request)).toEqual(first)
    expect(layoutHud({ ...request, previous: first })).toEqual(first)
  })

  it('keeps narrow layouts bounded, collision-free, and fully accounted for', () => {
    const request = input(Array.from({ length: 10 }, (_, index) => card(`narrow-${index}`, {
      estimatedWidth: 170,
      estimatedHeight: 110,
      retentionPriority: index,
    })), {
      stageWidth: 460,
      stageHeight: 640,
      obstacles: [{ id: 'j', x: 150, y: 210, width: 160, height: 160 }],
    })
    const result = layoutHud(request)
    expect(Object.keys(result.visible).length + result.overflow.length).toBe(10)
    expectLegal(result, request)
  })

  it('bounds initial search work when a long turn contains many completed operations', () => {
    const request = input(Array.from({ length: 64 }, (_, index) => card(`operation-${index}`, {
      estimatedWidth: 400,
      estimatedHeight: 240,
      retentionPriority: index === 63 ? 100 : 20 + index,
      focusPriority: index === 63 ? 100 : 40,
      createdOrder: index,
    })).concat(managedInput({ x: 760, y: 1_093, width: 900, height: 116 })), {
      stageWidth: 2_429,
      stageHeight: 1_239,
      obstacles: [
        { id: 'j', x: 1_102, y: 495, width: 224, height: 224 },
      ],
    })
    const started = performance.now()
    const result = layoutHud(request)
    const elapsed = performance.now() - started
    expect(result.visible['operation-63']).toBeDefined()
    expect(Object.keys(result.visible).length + result.overflow.length).toBe(65)
    expect(elapsed).toBeLessThan(300)
    expectLegal(result, request)
  })
})
