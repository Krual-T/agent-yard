import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('./bin/dsh', import.meta.url), 'utf8')
const installer = readFileSync(new URL('./install-wrapper.sh', import.meta.url), 'utf8')

test('source wrapper resolves the Git checkout and forwards every argument', () => {
  assert.match(source, /DSH_SOURCE_CHECKOUT/)
  assert.match(source, /cd "\$checkout"/)
  assert.match(source, /corepack pnpm dsh "\$@"/)
})

test('installer exposes only the source launcher', () => {
  assert.match(installer, /ln -sfn "\$bin_dir\/dsh"/)
  assert.doesNotMatch(installer, /dsh-official|DSH_OFFICIAL_INSTALL|official_entry/)
})
