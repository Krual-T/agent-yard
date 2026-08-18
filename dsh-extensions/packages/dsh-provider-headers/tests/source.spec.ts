import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')

describe('provider headers plugin boundaries', () => {
  it('contributes its own Plugins tab and binds the official namespace', () => {
    expect(source).toContain("slots.inject('settings.plugins.tab'")
    expect(source).toContain("namespace: SETTINGS_NAMESPACE")
    expect(source).toContain("const SETTINGS_NAMESPACE = 'llm-pi-ai'")
  })

  it('does not import Models UI or Client implementation values', () => {
    expect(source).not.toContain('ui-settings-models')
    expect(source).not.toMatch(
      /import\s+\{[^}]+\}\s+from\s+['"]@deepseek-ai\/dsh-client-ui-settings-plugins\/client['"]/,
    )
  })
})
