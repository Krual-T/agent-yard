import { describe, expect, it } from 'vitest'
import type { HudPlacement } from '../src/client/hud-layout.ts'
import { arrangeHudStacks } from '../src/client/hud-stack.ts'

function placement(x: number, zIndex: number): HudPlacement {
  return {
    x,
    y: 100,
    width: 320,
    height: 180,
    scale: 1,
    sector: x < 400 ? 'w' : 'e',
    layer: 'content',
    zIndex,
  }
}

describe('continuous HUD presentation', () => {
  it('keeps every collision-free placement independently readable', () => {
    const result = arrangeHudStacks({
      goal: placement(20, 345),
      operation: placement(620, 392),
    })
    expect(result.goal).toEqual({
      isFront: true,
      promoted: false,
      stackIndex: 0,
      stackSize: 1,
      backIds: [],
      zIndex: 345,
    })
    expect(result.operation).toEqual({
      isFront: true,
      promoted: false,
      stackIndex: 0,
      stackSize: 1,
      backIds: [],
      zIndex: 392,
    })
  })

  it('is deterministic across placement insertion orders', () => {
    const forward = arrangeHudStacks({
      goal: placement(20, 345),
      operation: placement(620, 392),
    })
    const reverse = arrangeHudStacks({
      operation: placement(620, 392),
      goal: placement(20, 345),
    })
    expect(reverse).toEqual(forward)
  })
})
