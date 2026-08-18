import { describe, expect, it } from 'vitest'
import { centeredTaskScrollTop } from '../src/client/task-board.ts'

describe('Task Board viewport focus', () => {
  it('centers an in-progress task in a scrollable list', () => {
    expect(centeredTaskScrollTop(200, 1_000, 500, 60)).toBe(430)
  })

  it('clamps focus at the beginning and end of the list', () => {
    expect(centeredTaskScrollTop(200, 1_000, 20, 60)).toBe(0)
    expect(centeredTaskScrollTop(200, 1_000, 960, 60)).toBe(800)
  })

  it('does not scroll a list whose content already fits', () => {
    expect(centeredTaskScrollTop(300, 240, 120, 60)).toBe(0)
  })
})