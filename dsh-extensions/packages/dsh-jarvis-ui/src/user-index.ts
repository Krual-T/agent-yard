import type { SessionProjectionMap } from '@deepseek-ai/dsh-session-projection/types'

export const JARVIS_USER_INDEX_KEY = 'lifekernel/jarvis-user-index' as const

/** One lightweight navigation target for a direct-human message on the readable session surface. */
export interface JarvisUserIndexItem {
  readonly id: string
  readonly seq: number
  readonly time: number
  readonly preview: string
  readonly imageCount: number
}

/** Whole-session direct-human navigation directory carried independently from paged message bodies. */
export interface JarvisUserIndexProjection {
  readonly items: readonly JarvisUserIndexItem[]
}

declare module '@deepseek-ai/dsh-session-projection/types' {
  interface SessionProjectionMap {
    [JARVIS_USER_INDEX_KEY]: JarvisUserIndexProjection
  }
}

// Keep the merge visible to declaration emit while otherwise treating the upstream map as type-only.
export type JarvisSessionProjectionMap = SessionProjectionMap
