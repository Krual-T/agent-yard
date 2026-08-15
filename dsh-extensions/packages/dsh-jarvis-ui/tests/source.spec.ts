import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { apply } from '../src/index.ts'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')
const styles = await readFile(new URL('../src/client/styles.ts', import.meta.url), 'utf8')

describe('JARVIS UI source contracts', () => {
  it('keeps the Host entry intentionally inert', () => {
    expect(apply()).toBeUndefined()
  })

  it('registers the JARVIS view, default, composer route, theme, and settings row', () => {
    expect(source).toContain("registerDefaultView('jarvis'")
    expect(source).toContain("name: 'conversation.view', id: 'jarvis'")
    expect(source).toContain("name: 'conversation.composer'")
    expect(source).toContain("owner.activeView === 'jarvis'")
    expect(source).toContain("name: 'settings.general.item', id: 'jarvis-theme'")
    expect(source).toContain("id: 'jarvis'")
  })

  it('reads current session, input, Goal, and Todo contracts without migration-era shims', () => {
    expect(source).toContain('props.useSession(value => value)')
    expect(source).toContain("props.useProjection('todos')")
    expect(source).toContain("props.useProjection('goal')")
    expect(source).toContain('actions.setDraft(event.target.value)')
    expect(source).toContain('actions.submit()')
    expect(source).toContain('event.nativeEvent.isComposing')
    expect(source).not.toContain('.useConversation(')
    expect(source).not.toContain('setText(')
    expect(source).not.toContain('snapshot.phase')
    expect(source).not.toContain('LooseRecord')
  })

  it('preserves the full dynamic operation and communication field', () => {
    for (const marker of [
      'JARVIS DYNAMIC FIELD',
      'CURRENT MISSION',
      'CURRENT FOCUS',
      'NEXT ACTIONS',
      'BLOCKING CONDITION',
      'ARTIFACTS',
      'COGNITIVE STREAM',
      'JARVIS COMMS',
      'JARVIS RESPONSE',
      'INTERACTION GATE',
      'COMMAND CHANNEL',
      'FILE VIEWER',
      'WEB SEARCH',
      'CONTENT SCAN',
      'EDITOR',
      'TERMINAL',
      'AGENT NODE',
    ]) expect(source).toContain(marker)
    expect(source).toContain("key: `result:${node.callId}:${node.seq}`")
    expect(source).toContain('node.callView, node.resultView')
    expect(source).not.toContain('<h2>OPERATIONS</h2>')
    expect(source).not.toContain('jox2-primary')
  })

  it('owns result absorption, current view geometry, and responsive animation styles', () => {
    expect(source).toContain("export const inject = ['slots', 'timer']")
    expect(source).toContain('2_400')
    expect(source).toContain('data-conversation-composer-overlay=""')
    expect(styles).toContain('@keyframes jox2-absorb')
    expect(styles).toContain('.jox2-operation.slot-0')
    expect(styles).toContain('.jox2-operation.slot-1')
    expect(styles).toContain('.jox2-operation.slot-2')
    expect(styles).toContain('@container(max-width:1050px)')
    expect(styles).toContain('@container(max-height:700px)')
    expect(styles).toContain('animation:jox2-spin 12s linear infinite')
    expect(styles).toContain('animation:jox2-pulse 3.2s ease-in-out infinite')
    expect(styles).not.toContain('prefers-reduced-motion')
  })

  it('restores the complete JARVIS theme token layer', () => {
    for (const token of [
      '--dsw-alias-bg-base',
      '--dsw-alias-bg-layer-1',
      '--dsw-alias-bg-layer-2',
      '--dsw-alias-bg-overlay',
      '--dsw-alias-border-l1',
      '--dsw-alias-border-l2',
      '--dsw-alias-brand-primary',
      '--dsw-alias-label-primary',
      '--dsw-alias-label-secondary',
      '--dsw-alias-state-error-primary',
      '--dsw-alias-state-success-primary',
      '--dsw-alias-state-warn-primary',
      '--dsw-specific-sidebar-fill',
    ]) expect(source).toContain(token)
  })

  it('does not depend on core hardcoding or retired patch paths', () => {
    expect(source).not.toContain('ui-conversation-jarvis-active-view')
    expect(source).not.toContain('@lifekernel/dsh-jarvis-ui is the default')
  })
})
