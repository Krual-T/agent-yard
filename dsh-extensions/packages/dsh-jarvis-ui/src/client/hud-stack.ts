import type { HudPlacement } from './hud-layout.ts'

/**
 * Continuous HUD placements are already collision-free and independently readable.
 * This projection keeps a small presentation seam for callers without recreating
 * the retired slot/depth deck model.
 */
export interface HudStackPresentation {
  readonly isFront: true
  readonly promoted: false
  readonly stackIndex: 0
  readonly stackSize: 1
  readonly backIds: readonly []
  readonly zIndex: number
}

export function arrangeHudStacks(
  visible: Readonly<Record<string, HudPlacement>>,
): Readonly<Record<string, HudStackPresentation>> {
  const presentation: Record<string, HudStackPresentation> = {}
  for (const id of Object.keys(visible).sort()) {
    const placement = visible[id]
    if (placement === undefined) continue
    presentation[id] = {
      isFront: true,
      promoted: false,
      stackIndex: 0,
      stackSize: 1,
      backIds: [],
      zIndex: placement.zIndex,
    }
  }
  return presentation
}
