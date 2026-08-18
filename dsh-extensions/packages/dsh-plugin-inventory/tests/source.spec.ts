import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')

describe('plugin inventory boundaries', () => {
  it('consumes the official read-only Remote and contributes three independent tabs', () => {
    expect(source).toContain('ctx.remote.pluginInventory.list()')
    expect(source).toContain("PropsRuntime<'settings.plugins.tab'>")
    expect(source).toContain('& InjectFace<InventoryTabInjected>')
    expect(source).toContain('function InventoryTab({ list, origin, t }: InventoryTabProps)')
    expect(source).not.toContain('inject: { list, origin, t }')
    expect(source).toContain("user: { id: 'user'")
    expect(source).toContain("thirdParty: { id: 'third-party'")
    expect(source).toContain("official: { id: 'official'")
  })

  it('does not import the official inventory UI implementation or replace its Host service', () => {
    expect(source).not.toContain('dsh-client-ui-settings-plugin-inventory')
    expect(source).not.toContain('dsh-host-plugin-inventory')
    expect(source).not.toContain('TypertRemoteService')
  })
})
