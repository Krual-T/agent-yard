import { describe, expect, it } from 'vitest'
import {
  centeredCardScrollLeft,
  composerCloseRestoresLauncherFocus,
  queueDepthStep,
  queueEditorKeyAction,
  surfaceUnion,
} from '../src/client/command-deck.tsx'

describe('Command Deck depth calibration', () => {
  it('compresses distant cards exponentially and clamps the readable edge', () => {
    expect(Array.from({ length: 7 }, (_, index) => queueDepthStep(index))).toEqual([132, 108, 89, 73, 68, 68, 68])
  })

  it('centers the selected card while clamping both scroll boundaries', () => {
    expect(centeredCardScrollLeft(697, 470, 900, 1800)).toBe(482)
    expect(centeredCardScrollLeft(80, 470, 900, 1800)).toBe(0)
    expect(centeredCardScrollLeft(1700, 470, 900, 1800)).toBe(900)
  })
})

describe('Command Deck managed input geometry', () => {
  it('publishes one viewport rectangle for the deck, transformed track, and official composer', () => {
    expect(surfaceUnion([
      { left: 300, top: 700, right: 1_200, bottom: 816 },
      { left: 360, top: 628, right: 1_140, bottom: 744 },
      { left: 360, top: 810, right: 1_140, bottom: 940 },
    ])).toEqual({ x: 300, y: 628, width: 900, height: 312 })
  })

  it('rejects missing or invalid physical surfaces', () => {
    expect(surfaceUnion([])).toBeNull()
    expect(surfaceUnion([{ left: Number.NaN, top: 0, right: 10, bottom: 10 }])).toBeNull()
  })
})

describe('Command Deck Composer focus restoration', () => {
  it('restores launcher focus only for an explicit keyboard escape', () => {
    expect(composerCloseRestoresLauncherFocus('submission')).toBe(false)
    expect(composerCloseRestoresLauncherFocus('pointer')).toBe(false)
    expect(composerCloseRestoresLauncherFocus('escape')).toBe(true)
  })
})

describe('Command Deck queue editor keyboard contract', () => {
  it('uses Enter to save while preserving Shift+Enter for a newline', () => {
    expect(queueEditorKeyAction('Enter', false, false)).toBe('save')
    expect(queueEditorKeyAction('Enter', true, false)).toBeNull()
  })

  it('cancels on Escape and ignores unrelated keys', () => {
    expect(queueEditorKeyAction('Escape', false, false)).toBe('cancel')
    expect(queueEditorKeyAction('Tab', false, false)).toBeNull()
  })

  it('never submits or cancels while an IME composition is active', () => {
    expect(queueEditorKeyAction('Enter', false, true)).toBeNull()
    expect(queueEditorKeyAction('Escape', false, true)).toBeNull()
  })
})
