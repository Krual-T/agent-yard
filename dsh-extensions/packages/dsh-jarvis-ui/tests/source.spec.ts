import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import { apply } from '../src/index.ts'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')

describe('JARVIS UI source contracts', () => {
  it('keeps the Host entry intentionally inert', () => {
    expect(apply()).toBeUndefined()
  })

  it('registers the JARVIS view and generic default-view declaration', () => {
    expect(source).toContain("registerDefaultView('jarvis'")
    expect(source).toContain("typeof registerDefaultView === 'function'")
    expect(source).toContain("'jarvis-ui: default view'")
    expect(source).toContain("name: 'conversation.view', id: 'jarvis'")
  })

  it('reads the conversation snapshot directly from the standard useSession hook', () => {
    expect(source).toContain('props.useSession((value: JarvisConversationSnapshot) => value)')
    expect(source).not.toContain('.useConversation(')
  })

  it('routes the composer takeover using the active-view currency', () => {
    expect(source).toContain("name: 'conversation.composer'")
    expect(source).toContain("owner.activeView === 'jarvis'")
  })

  it('does not depend on core hardcoding or the retired patch path', () => {
    expect(source).not.toContain('ui-conversation-jarvis-active-view')
    expect(source).not.toContain('@lifekernel/dsh-jarvis-ui is the default')
  })
})
