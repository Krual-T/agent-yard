import type { SessionEvent } from '@deepseek-ai/dsh-session/types'
import { describe, expect, it } from 'vitest'
import { applyJarvisUserIndex } from '../src/index.ts'
import type { JarvisUserIndexProjection } from '../src/user-index.ts'

const EMPTY: JarvisUserIndexProjection = { items: [] }

function userEvent(seq: number, text: string, source: unknown = { kind: 'user' }, images = 0): SessionEvent {
  return {
    type: 'user/message',
    seq,
    time: 1_000 + seq,
    surfaceOp: 'append',
    data: {
      id: `message-${seq}`,
      role: 'user',
      content: [
        { type: 'text', text },
        ...Array.from({ length: images }, (_, index) => ({
          type: 'image' as const,
          attachment: {
            attachmentId: `image-${seq}-${index}`,
            mediaType: 'image/png' as const,
            width: 10,
            height: 10,
          },
        })),
      ],
      source,
    },
  } as unknown as SessionEvent
}

describe('JARVIS whole-session User navigation projection', () => {
  it('indexes only direct-human messages as light preview records', () => {
    const ignored = applyJarvisUserIndex(EMPTY, userEvent(2, 'injected context', { kind: 'skill' }))
    expect(ignored).toBe(EMPTY)

    const indexed = applyJarvisUserIndex(ignored, userEvent(7, '  a direct\n\nhuman prompt  ', { kind: 'user' }, 2))
    expect(indexed).toEqual({
      items: [{
        id: 'message-7',
        seq: 7,
        time: 1_007,
        preview: 'a direct human prompt',
        imageCount: 2,
      }],
    })
  })

  it('clips previews and labels image-only prompts without carrying message bodies', () => {
    const long = applyJarvisUserIndex(EMPTY, userEvent(4, 'x'.repeat(140)))
    expect(long.items[0]?.preview).toHaveLength(96)
    expect(long.items[0]?.preview.endsWith('…')).toBe(true)

    const image = applyJarvisUserIndex(EMPTY, userEvent(5, '', { kind: 'user' }, 1))
    expect(image.items[0]?.preview).toBe('图片消息')
  })

  it('keeps every direct-human key even when later surface events replace rendered ranges', () => {
    const first = applyJarvisUserIndex(EMPTY, userEvent(3, 'first'))
    const second = applyJarvisUserIndex(first, userEvent(8, 'second'))
    const replaced = applyJarvisUserIndex(second, {
      type: 'assistant/message',
      seq: 12,
      time: 1_012,
      surfaceOp: { op: 'replace', start: 2, end: 6 },
      data: {},
    } as unknown as SessionEvent)

    expect(replaced).toBe(second)
    expect(replaced.items.map(item => item.seq)).toEqual([3, 8])
  })
})
