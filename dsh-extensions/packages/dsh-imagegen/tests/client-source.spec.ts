import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../src/client/index.tsx', import.meta.url), 'utf8')

describe('imagegen client source boundaries', () => {
  it('registers both tool preview and generic plugin settings card surfaces', () => {
    expect(source).toContain("slots.inject('tool.call.toolview'")
    expect(source).toContain("key: 'image_gen'")
    expect(source).toContain("slots.inject('settings.plugin.item'")
    expect(source).toContain("id: 'image-generation'")
  })

  it('uses the shared settings card runtime exports', () => {
    expect(source).toContain('CardForm, PluginCard, ValueField, textField')
    expect(source).toContain("from '@deepseek-ai/dsh-client-ui-settings-plugins/client'")
  })
})
