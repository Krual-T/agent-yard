/** Host-side lightweight direct-user navigation projection for the JARVIS Reader. */
import type { SessionEvent } from '@deepseek-ai/dsh-session/types'
import type { ThemeBootstrapDefinition } from '@deepseek-ai/dsh-client-ui-theme'
import { z } from 'zod'
import {
  JARVIS_USER_INDEX_KEY,
  type JarvisUserIndexItem,
  type JarvisUserIndexProjection,
} from './user-index.js'

const PREVIEW_LIMIT = 96
const JARVIS_THEME_BOOTSTRAP: ThemeBootstrapDefinition = {
  id: 'jarvis',
  colorScheme: 'dark',
}

const userIndexSchema: z.ZodType<JarvisUserIndexProjection> = z.object({
  items: z.array(z.object({
    id: z.string().min(1),
    seq: z.number().int().nonnegative(),
    time: z.number(),
    preview: z.string(),
    imageCount: z.number().int().nonnegative(),
  })),
})

function directHuman(event: SessionEvent): event is Extract<SessionEvent, { type: 'user/message' }> {
  if (event.type !== 'user/message') return false
  const source = event.data.source as { kind?: unknown } | null
  return source === null || source.kind === 'user'
}

function previewOf(event: Extract<SessionEvent, { type: 'user/message' }>): string {
  const text = event.data.content
    .flatMap(block => block.type === 'text' ? [block.text] : [])
    .join(' ')
    .replace(/\s+/gu, ' ')
    .trim()
  if (text.length === 0) return event.data.content.some(block => block.type === 'image') ? '图片消息' : '空消息'
  return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT - 1)}…` : text
}

function indexItem(event: Extract<SessionEvent, { type: 'user/message' }>): JarvisUserIndexItem {
  return {
    id: String(event.data.id),
    seq: event.seq,
    time: event.time,
    preview: previewOf(event),
    imageCount: event.data.content.filter(block => block.type === 'image').length,
  }
}

/** Fold one session event into the readable direct-human navigation directory. */
export function applyJarvisUserIndex(
  state: JarvisUserIndexProjection,
  event: SessionEvent,
): JarvisUserIndexProjection {
  if (!directHuman(event)) return state
  if (state.items.some(item => item.seq === event.seq)) return state
  return { items: [...state.items, indexItem(event)] }
}

interface ProjectionRegistryFace {
  register<S>(definition: {
    key: typeof JARVIS_USER_INDEX_KEY
    schema: z.ZodType<JarvisUserIndexProjection>
    init(): S
    apply(state: S, event: SessionEvent): S
    view(state: S): JarvisUserIndexProjection
    stateVersion: number
  }): () => void
}

interface ThemeBootstrapRegistryFace {
  register(definition: ThemeBootstrapDefinition): () => void
}

interface JarvisHostContext {
  inject(
    dependencies: readonly string[],
    callback: (ctx: {
      effect(effect: () => () => void, label: string): void
      sessionProjections: ProjectionRegistryFace
      themeBootstrap: ThemeBootstrapRegistryFace
    }) => void,
  ): void
}

export function apply(ctx: JarvisHostContext): void {
  ctx.inject(['themeBootstrap'], (themeCtx) => {
    themeCtx.effect(
      () => themeCtx.themeBootstrap.register(JARVIS_THEME_BOOTSTRAP),
      'jarvis-ui: bootstrap theme',
    )
  })
  ctx.inject(['sessionProjections'], (projectionCtx) => {
    projectionCtx.sessionProjections.register<JarvisUserIndexProjection>({
      key: JARVIS_USER_INDEX_KEY,
      schema: userIndexSchema,
      init: () => ({ items: [] }),
      apply: applyJarvisUserIndex,
      view: state => state,
      stateVersion: 2,
    })
  })
}
