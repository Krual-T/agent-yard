import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')

describe('imagegen client source boundaries', () => {
  it('registers both tool preview and generic plugin settings card surfaces', () => {
    expect(source).toContain("slots.inject('tool.call.toolview'")
    expect(source).toContain("key: 'image_gen'")
    expect(source).toContain("slots.inject('settings.plugin.item'")
    expect(source).toContain('key: SETTINGS_NS')
    expect(source).not.toMatch(/name: 'settings\.plugin\.item',[\s\S]{0,100}\bid: SETTINGS_NS\b/)
  })

  it('owns its settings form and resolves previews through the session-scoped conversation', () => {
    expect(source).toContain('useSyncExternalStore')
    expect(source).toContain('conversation.loadImage(attachment)')
    expect(source).not.toMatch(/import\s+\{[^}]+\}\s+from\s+['"]@deepseek-ai\/dsh-client-ui-settings-plugins\/client['"]/)
    expect(source).not.toContain('.resolveImage(')
  })
})
