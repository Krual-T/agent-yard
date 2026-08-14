import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

for (const [id, path] of [
  ['@lifekernel/dsh-imagegen', 'packages/dsh-imagegen/lib/client.js'],
  ['@lifekernel/dsh-jarvis-ui', 'packages/dsh-jarvis-ui/lib/client.js'],
]) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8')
  assert.match(source, /window\.__ModuleLoader__\.load\(\{ id:/)
  assert.match(source, new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
}

const imageClient = await readFile(new URL('packages/dsh-imagegen/lib/client.js', import.meta.url), 'utf8')
assert.match(imageClient, /require\(["']@deepseek-ai\/dsh-client-ui-settings-plugins["']\)/)
assert.doesNotMatch(imageClient, /dsh-client-ui-settings-plugins\/client/)

await import('./packages/dsh-imagegen/lib/index.js')
await import('./packages/dsh-imagegen/lib/tool.js')
await import('./packages/dsh-jarvis-ui/lib/index.js')
console.log('built Host and Client entry smoke checks passed')
