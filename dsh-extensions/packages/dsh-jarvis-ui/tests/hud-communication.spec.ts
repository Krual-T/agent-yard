import type {
  AssistantMessageNode,
  ConversationNode,
  PartialAssistant,
} from '@deepseek-ai/dsh-client-runtime/client'
import { describe, expect, it } from 'vitest'
import {
  communicationSceneKey,
  presentCommunicationFlow,
  projectCommunicationFlow,
} from '../src/client/hud-communication.ts'

function user(seq = 1, text = `用户消息 ${seq}`): ConversationNode {
  return { kind: 'user', seq, time: seq, content: [{ type: 'text', text }], source: { kind: 'user' } }
}

function legacyUser(seq: number, text: string): ConversationNode {
  return { kind: 'user', seq, time: seq, content: [{ type: 'text', text }], source: null }
}

function toolResult(seq: number): ConversationNode {
  return {
    kind: 'tool-result', seq, time: seq, callId: `call-${seq}`, call: { name: 'read', argsRaw: '{}' },
    callTime: seq - 0.5, content: [{ type: 'text', text: 'done' }], isError: false,
    callView: null, resultView: null, subCalls: [],
  }
}

function userWithImages(seq: number, imageIds: readonly string[], text = ''): ConversationNode {
  return {
    kind: 'user',
    seq,
    time: seq,
    content: [
      ...imageIds.map(attachmentId => ({
        type: 'image' as const,
        attachment: {
          attachmentId,
          mediaType: 'image/png',
          bytes: 128,
          width: 320,
          height: 180,
          name: `${attachmentId}.png`,
        } as never,
      })),
      ...(text ? [{ type: 'text' as const, text }] : []),
    ],
    source: { kind: 'user' },
  }
}

function injectedUser(seq: number, text: string): ConversationNode {
  return { kind: 'user', seq, time: seq, content: [{ type: 'text', text }], source: { kind: 'system' } }
}

function assistant(
  seq: number,
  step: number,
  blocks: AssistantMessageNode['blocks'],
  extra: Partial<AssistantMessageNode> = {},
): AssistantMessageNode {
  return {
    kind: 'assistant',
    seq,
    time: seq,
    turn: 1,
    step,
    blocks,
    ...extra,
  }
}

function partial(step: number, text: string): PartialAssistant {
  return { turn: 1, step, blocks: [{ kind: 'text', text }] }
}

describe('unified HUD communication flow', () => {
  it('keeps a settled Assistant answer in the center without assigning a final role', () => {
    const result = projectCommunicationFlow([
      user(1, '问题'),
      assistant(2, 1, [{ kind: 'text', text: '统一回复' }], { messageId: 'm-answer' as never }),
    ], null)

    expect(result.foreground).toMatchObject({
      id: 'assistant:m-answer', author: 'assistant', status: 'settled', text: '统一回复',
    })
    expect(result.compact).toBeNull()
    expect(result.timeline.map(entry => [entry.author, entry.text])).toEqual([
      ['user', '问题'],
      ['assistant', '统一回复'],
    ])
  })

  it('preserves real image attachment references without adding placeholder text', () => {
    const result = projectCommunicationFlow([
      userWithImages(1, ['image-a', 'image-b'], '请看这两张图'),
      assistant(2, 1, [{
        kind: 'image',
        attachment: {
          attachmentId: 'assistant-image', mediaType: 'image/png', bytes: 64, width: 160, height: 90,
        } as never,
      }]),
    ], null)

    expect(result.timeline[0]).toMatchObject({
      author: 'user',
      text: '请看这两张图',
      images: [
        { attachmentId: 'image-a', width: 320, height: 180 },
        { attachmentId: 'image-b', width: 320, height: 180 },
      ],
    })
    expect(result.timeline[1]).toMatchObject({
      author: 'assistant', text: '', images: [{ attachmentId: 'assistant-image' }],
    })
    expect(result.timeline.some(entry => entry.text.includes('〔图片〕'))).toBe(false)
  })

  it('compacts the same latest Assistant message when it launches a tool', () => {
    const result = projectCommunicationFlow([
      user(),
      assistant(2, 1, [
        { kind: 'text', text: '我先检查当前实现。' },
        { kind: 'tool-call', callId: 'call-1', name: 'read', argsRaw: '{}' },
      ], { messageId: 'm-progress' as never }),
    ], null)

    expect(result.foreground).toBeNull()
    expect(result.compact).toMatchObject({
      id: 'assistant:m-progress', author: 'assistant', text: '我先检查当前实现。', toolCallIds: ['call-1'],
    })
  })

  it('compacts the latest text when a later pure tool-call step takes the stage', () => {
    const result = projectCommunicationFlow([
      user(),
      assistant(2, 1, [{ kind: 'text', text: '准备调用工具' }]),
      assistant(3, 2, [{ kind: 'tool-call', callId: 'call-2', name: 'grep', argsRaw: '{}' }]),
    ], null)

    expect(result.foreground).toBeNull()
    expect(result.compact?.text).toBe('准备调用工具')
  })

  it('keeps the latest communication compact after its tool result settles', () => {
    const result = projectCommunicationFlow([
      legacyUser(1, '旧会话用户消息'),
      assistant(2, 1, [{ kind: 'text', text: '我来读取文件' }]),
    ], null, [toolResult(3)])

    expect(result.foreground).toBeNull()
    expect(result.compact?.text).toBe('我来读取文件')
    expect(result.timeline[0]).toMatchObject({ author: 'user', text: '旧会话用户消息' })
  })

  it('puts new streaming text in the center and removes the compact foreground card', () => {
    const result = projectCommunicationFlow([
      user(),
      assistant(2, 1, [
        { kind: 'text', text: '上一段说明' },
        { kind: 'tool-call', callId: 'call-1', name: 'read', argsRaw: '{}' },
      ]),
    ], partial(2, '正在形成下一段'))

    expect(result.compact).toBeNull()
    expect(result.foreground).toMatchObject({
      id: 'partial:1:2', author: 'assistant', status: 'streaming', text: '正在形成下一段',
    })
    expect(result.timeline.at(-1)?.status).toBe('streaming')
  })

  it('preserves earlier turns in the Reader while a new human boundary clears the stage', () => {
    const result = projectCommunicationFlow([
      user(1, '第一问'),
      assistant(2, 1, [{ kind: 'text', text: '第一答' }]),
      user(3, '第二问'),
    ], null)

    expect(result.foreground).toBeNull()
    expect(result.compact).toBeNull()
    expect(result.timeline.map(entry => entry.text)).toEqual(['第一问', '第一答', '第二问'])
  })

  it('excludes system injection, pure reasoning, pure tool calls, and interrupted text from the Reader', () => {
    const result = projectCommunicationFlow([
      injectedUser(0, '系统注入'),
      user(1, '真实用户输入'),
      assistant(2, 1, [{ kind: 'reasoning', text: '内部推理' }]),
      assistant(3, 2, [{ kind: 'tool-call', callId: 'c', name: 'read', argsRaw: '{}' }]),
      assistant(3.5, 3, [{ kind: 'text', text: '已停止内容' }], { interrupted: true }),
    ], null)

    expect(result).toEqual({
      foreground: null,
      compact: null,
      timeline: [expect.objectContaining({ author: 'user', text: '真实用户输入' })],
    })
  })

  it('keeps an externally collapsed reply compact across streaming settlement and restores a new step', () => {
    const streaming = projectCommunicationFlow([user()], partial(2, '正在输出'))
    const sceneKey = communicationSceneKey(streaming.foreground!)
    expect(presentCommunicationFlow(streaming, sceneKey)).toMatchObject({
      foreground: null,
      compact: { text: '正在输出', status: 'streaming' },
    })

    const settled = projectCommunicationFlow([
      user(),
      assistant(2, 2, [{ kind: 'text', text: '输出完成' }]),
    ], null)
    expect(presentCommunicationFlow(settled, sceneKey)).toMatchObject({
      foreground: null,
      compact: { text: '输出完成', status: 'settled' },
    })

    const nextStep = projectCommunicationFlow([
      user(),
      assistant(2, 2, [{ kind: 'text', text: '输出完成' }]),
      assistant(3, 3, [{ kind: 'text', text: '下一段回复' }]),
    ], null)
    expect(presentCommunicationFlow(nextStep, sceneKey)).toMatchObject({
      foreground: { text: '下一段回复' },
      compact: null,
    })
  })

  it('uses stable identities when durable message ids are unavailable', () => {
    const nodes = [
      user(1, '消息'),
      assistant(2.5, 1, [{ kind: 'text', text: '回复' }]),
    ]
    const first = projectCommunicationFlow(nodes, null)
    const second = projectCommunicationFlow([...nodes], null)

    expect(first.timeline.map(entry => entry.id)).toEqual(['user:1', 'assistant:1:1:2.5'])
    expect(second.timeline.map(entry => entry.id)).toEqual(first.timeline.map(entry => entry.id))
  })
})
