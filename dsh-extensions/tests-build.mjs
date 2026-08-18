import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

for (const [id, path] of [
  ['@lifekernel/dsh-imagegen', 'packages/dsh-imagegen/lib/client.js'],
  ['@lifekernel/dsh-jarvis-ui', 'packages/dsh-jarvis-ui/lib/client.js'],
  ['@lifekernel/dsh-plugin-inventory', 'packages/dsh-plugin-inventory/lib/client.js'],
  ['@lifekernel/dsh-provider-headers', 'packages/dsh-provider-headers/lib/client.js'],
]) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8')
  assert.match(source, /window\.__ModuleLoader__\.load\(\{ id:/)
  assert.match(source, new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
}

const imageClient = await readFile(new URL('packages/dsh-imagegen/lib/client.js', import.meta.url), 'utf8')
assert.doesNotMatch(imageClient, /require\(["']@deepseek-ai\/dsh-client-ui-settings-plugins(?:\/client)?["']\)/)
assert.match(imageClient, /conversation\.loadImage/)

await import('./packages/dsh-imagegen/lib/index.js')
await import('./packages/dsh-imagegen/lib/tool.js')
await import('./packages/dsh-jarvis-ui/lib/index.js')
await import('./packages/dsh-plugin-inventory/lib/index.js')
await import('./packages/dsh-provider-headers/lib/index.js')
console.log('built Host and Client entry smoke checks passed')
