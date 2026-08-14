import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import { artifactPathFor } from '../src/tool.ts'
import { generationBody, generationEndpoint, normalizeConfig } from '../src/index.ts'

describe('imagegen source contracts', () => {
  it('builds the Codex-compatible endpoint and request body', () => {
    expect(generationEndpoint('https://example.test/api/codex').href)
      .toBe('https://example.test/api/codex/images/generations')
    expect(generationBody('paint a whale', 'gpt-image-2')).toEqual({
      prompt: 'paint a whale', background: 'auto', model: 'gpt-image-2', quality: 'auto', size: 'auto',
    })
  })

  it('normalizes controlled request settings and safe artifact paths', () => {
    expect(normalizeConfig({ artifactRoot: '/tmp/images', timeoutMs: 1234, maxResponseBytes: 4096 }))
      .toMatchObject({ artifactRoot: '/tmp/images', timeoutMs: 1234, maxResponseBytes: 4096 })
    const path = artifactPathFor('/safe/root', '../../session', '../call')
    expect(path.startsWith('/safe/root/')).toBe(true)
    expect(path).not.toContain('/../')
  })

  it('opts the owned settings namespace into the generic Web settings boundary', async () => {
    const source = await readFile(new URL('../src/index.ts', import.meta.url), 'utf8')
    expect(source).toContain('exposeToWeb: true')
    expect(source).not.toContain('settings allowlist')
  })
})
