import { describe, expect, it } from 'vitest'
import { groupPluginEntries, pluginOrigin, pluginPackageName } from '../src/client/inventory.ts'

describe('plugin inventory package projection', () => {
  it('classifies official, LifeKernel, local, and third-party modules', () => {
    expect(pluginOrigin('@deepseek-ai/dsh-client-runtime')).toBe('official')
    expect(pluginOrigin('cordis:loader')).toBe('official')
    expect(pluginOrigin('@lifekernel/dsh-imagegen/tool')).toBe('user')
    expect(pluginOrigin('file:/tmp/local-plugin')).toBe('user')
    expect(pluginOrigin('@vendor/dsh-plugin')).toBe('thirdParty')
  })

  it('collapses package subpaths while preserving local identities', () => {
    expect(pluginPackageName('@lifekernel/dsh-imagegen/tool')).toBe('@lifekernel/dsh-imagegen')
    expect(pluginPackageName('plain-package/client')).toBe('plain-package')
    expect(pluginPackageName('file:/tmp/local-plugin/client')).toBe('file:/tmp/local-plugin/client')
  })

  it('groups Host rows without changing their order or state', () => {
    const groups = groupPluginEntries([
      { entryId: 'a' as never, moduleName: '@lifekernel/dsh-imagegen', enabled: true, fiberPhase: 'active' },
      { entryId: 'b' as never, moduleName: '@lifekernel/dsh-imagegen/tool', enabled: false, fiberPhase: null },
      { entryId: 'c' as never, moduleName: '@deepseek-ai/dsh-goal', enabled: true, fiberPhase: 'loading' },
    ])
    expect(groups).toHaveLength(2)
    expect(groups[0]).toMatchObject({ packageName: '@lifekernel/dsh-imagegen', origin: 'user' })
    expect(groups[0]?.entries.map(entry => entry.entryId)).toEqual(['a', 'b'])
    expect(groups[1]).toMatchObject({ packageName: '@deepseek-ai/dsh-goal', origin: 'official' })
  })
})
