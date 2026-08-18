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

  it('relies on rc7 automatic exposure for every registered settings namespace', async () => {
    const source = await readFile(new URL('../src/index.ts', import.meta.url), 'utf8')
    expect(source).not.toContain('exposeToWeb')
    expect(source).toContain('installSettingsSection(ctx, IMAGEGEN_SETTINGS_NAMESPACE')
  })

  it('keeps DSH attribution and ImageGen authentication authoritative over custom headers', async () => {
    const source = await readFile(new URL('../src/index.ts', import.meta.url), 'utf8')
    expect(source.indexOf('...profile.headers')).toBeLessThan(source.indexOf('...attributionHeaders()'))
    expect(source.indexOf('...attributionHeaders()')).toBeLessThan(source.indexOf('authorization: `Bearer ${apiKey}`'))
    expect(source.indexOf('authorization: `Bearer ${apiKey}`')).toBeLessThan(source.indexOf("'content-type': 'application/json'"))
  })
})
