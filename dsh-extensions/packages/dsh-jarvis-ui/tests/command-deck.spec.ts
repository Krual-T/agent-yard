import { describe, expect, it } from 'vitest'
import type {
  ConversationNode,
  SteeringMessageNode,
  UserMessageNode,
} from '@deepseek-ai/dsh-client-runtime/client'
import {
  advanceComposerTransition,
  commandImages,
  commandText,
  currentCommand,
  type ComposerTransitionState,
} from '../src/client/command-deck.tsx'

const text = (value: string) => ({ type: 'text' as const, text: value })
const image = (id: string) => ({
  type: 'image' as const,
  attachment: {
    attachmentId: id,
    mediaType: 'image/png' as const,
    bytes: 12,
    width: 2,
    height: 2,
  },
})

function user(seq: number, value: string): UserMessageNode {
  return { kind: 'user', seq, time: seq, content: [text(value)], source: { kind: 'user' } }
}

function steering(seq: number, value: string): SteeringMessageNode {
  return { kind: 'steering', seq, time: seq, content: [text(value)], source: { kind: 'user' } }
}

describe('JARVIS Command Deck derivation', () => {
  it('preserves authored text while selecting image attachments for thumbnails', () => {
    const content = [image('a'), text('第一段'), image('b'), text('第二段')]
    expect(commandText(content)).toBe('第一段\n\n第二段')
    expect(commandImages(content).map(block => block.attachment.attachmentId)).toEqual(['a', 'b'])
    expect(commandText([image('only-image')])).toBe('')
  })

  it('shows no current card while idle and only input newer than the idle boundary while running', () => {
    const nodes: ConversationNode[] = [
      user(1, '初始任务'),
      { kind: 'assistant', seq: 2, time: 2, blocks: [], provenance: null } as never,
      steering(3, '当前插话'),
    ]
    expect(currentCommand(nodes, false)).toBeNull()
    expect(currentCommand(nodes, true)).toBe(nodes[2])
    expect(currentCommand(nodes, true, 3)).toBeNull()
    expect(currentCommand(nodes, true, 2)).toBe(nodes[2])
    const withInternalContinuation: ConversationNode[] = [
      user(1, '人类任务'),
      { ...user(4, 'Goal round'), source: { kind: 'goal', goalId: 'g', revision: 1, round: 1 } } as never,
    ]
    expect(currentCommand(withInternalContinuation, true)).toBe(withInternalContinuation[0])
    expect(currentCommand(withInternalContinuation, true, 1)).toBeNull()
  })

  it('closes after an accepted default sink but reopens when a failed send restores content', () => {
    const initial: ComposerTransitionState = {
      contentWasPresent: true,
      pendingDefaultSignal: null,
      submissionSeen: false,
    }
    const optimisticClear = advanceComposerTransition(initial, {
      hasContent: false,
      phase: 'plain',
      runtimeSignal: 'idle:1:',
    })
    expect(optimisticClear.action).toBeNull()
    expect(optimisticClear.state.pendingDefaultSignal).toBe('idle:1:')

    const accepted = advanceComposerTransition(optimisticClear.state, {
      hasContent: false,
      phase: 'plain',
      runtimeSignal: 'running:2:',
    })
    expect(accepted.action).toBe('close')

    const restored = advanceComposerTransition(optimisticClear.state, {
      hasContent: true,
      phase: 'plain',
      runtimeSignal: 'idle:1:',
    })
    expect(restored.action).toBe('open')
    expect(restored.state.pendingDefaultSignal).toBeNull()
  })

  it('closes a command submission on its plain settled frame', () => {
    const initial: ComposerTransitionState = {
      contentWasPresent: true,
      pendingDefaultSignal: null,
      submissionSeen: false,
    }
    const submitting = advanceComposerTransition(initial, {
      hasContent: true,
      phase: 'submitting',
      runtimeSignal: 'idle:1:',
    })
    expect(submitting.action).toBeNull()
    const settled = advanceComposerTransition(submitting.state, {
      hasContent: false,
      phase: 'plain',
      runtimeSignal: 'idle:1:',
    })
    expect(settled.action).toBe('close')
  })
})
