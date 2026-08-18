import type { PluginInventorySnapshot } from '@deepseek-ai/dsh-api-remotes/client'

/** One inventory row returned by the official Host Remote. */
export type PluginInventoryEntry = PluginInventorySnapshot['entries'][number]

/** Package provenance presented by the external Settings tabs. */
export type PluginOrigin = 'user' | 'thirdParty' | 'official'

/** Loader entries grouped under one package identity. */
export interface PluginPackageGroup {
  packageName: string
  origin: PluginOrigin
  entries: PluginInventoryEntry[]
}

/** Whether a module specifier addresses user-owned local source directly. */
export function isLocalModule(moduleName: string): boolean {
  return moduleName.startsWith('file:')
    || moduleName.startsWith('/')
    || moduleName.startsWith('./')
    || moduleName.startsWith('../')
    || moduleName.startsWith('~/')
}

/** Classify package authorship without treating profile authorship as package authorship. */
export function pluginOrigin(moduleName: string): PluginOrigin {
  if (moduleName.startsWith('@deepseek-ai/') || moduleName.startsWith('cordis:')) return 'official'
  if (moduleName.startsWith('@lifekernel/') || isLocalModule(moduleName)) return 'user'
  return 'thirdParty'
}

/** Resolve an entry point to its owning npm package or exact local identity. */
export function pluginPackageName(moduleName: string): string {
  if (isLocalModule(moduleName) || moduleName.startsWith('cordis:')) return moduleName
  if (moduleName.startsWith('@')) {
    const segments = moduleName.split('/')
    return segments.length >= 2 ? segments.slice(0, 2).join('/') : moduleName
  }
  const subpath = moduleName.indexOf('/')
  return subpath === -1 ? moduleName : moduleName.slice(0, subpath)
}

/** Group Loader entry points into package-level records in first-entry order. */
export function groupPluginEntries(entries: readonly PluginInventoryEntry[]): PluginPackageGroup[] {
  const groups = new Map<string, PluginPackageGroup>()
  for (const entry of entries) {
    const packageName = pluginPackageName(entry.moduleName)
    const current = groups.get(packageName)
    if (current === undefined) {
      groups.set(packageName, {
        packageName,
        origin: pluginOrigin(entry.moduleName),
        entries: [entry],
      })
    } else {
      current.entries.push(entry)
    }
  }
  return [...groups.values()]
}
