import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-runtime/client'
import { hudLayerZIndex, type HudRect } from './hud-layout.js'

export interface HudInputPublication {
  publisherId: string
  viewportRect: HudRect
}

export interface HudSceneState {
  input: HudInputPublication | null
  inputZIndex: number
}

type HudSceneActions = {
  publishInputRect: (draft: HudSceneState, publisherId: string, viewportRect: HudRect) => void
  clearInputRect: (draft: HudSceneState, publisherId: string) => void
  setInputZIndex: (draft: HudSceneState, zIndex: number) => void
}

function sameRect(left: HudRect, right: HudRect): boolean {
  return left.x === right.x && left.y === right.y
    && left.width === right.width && left.height === right.height
}

export function createHudSceneStore(): EngineStoreHandle<HudSceneState, HudSceneActions> {
  return defineStore({
    init: (): HudSceneState => ({
      input: null,
      inputZIndex: hudLayerZIndex('input'),
    }),
    actions: {
      publishInputRect: (draft, publisherId: string, viewportRect: HudRect) => {
        if (draft.input?.publisherId === publisherId && sameRect(draft.input.viewportRect, viewportRect)) return
        draft.input = { publisherId, viewportRect: { ...viewportRect } }
      },
      clearInputRect: (draft, publisherId: string) => {
        if (draft.input?.publisherId === publisherId) draft.input = null
      },
      setInputZIndex: (draft, zIndex: number) => {
        if (draft.inputZIndex === zIndex) return
        draft.inputZIndex = zIndex
      },
    },
  })
}

export type HudSceneStore = ReturnType<typeof createHudSceneStore>
