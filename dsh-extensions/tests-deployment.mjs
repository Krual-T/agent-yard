import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { artifactFilename, fileSpecifier, pathWithin, sha256 } from './scripts/install-web-profile.mjs'

test('fileSpecifier records a portable profile-relative local package', () => {
  assert.equal(
    fileSpecifier('/home/example/.dsh/profiles/web', '/home/example/Projects/LifeKernel/dsh-extensions/packages/plugin'),
    'file:../../../Projects/LifeKernel/dsh-extensions/packages/plugin',
  )
  assert.equal(fileSpecifier('/workspace/profile', '/workspace/profile/plugin'), 'file:./plugin')
})

test('artifactFilename gives changed bytes a new install identity', () => {
  assert.equal(
    artifactFilename('@lifekernel/dsh-jarvis-ui', '0.2.0', '0123456789abcdef9999'),
    'lifekernel-dsh-jarvis-ui-0.2.0-0123456789abcdef.tgz',
  )
})

test('pathWithin distinguishes one selected runtime tree', () => {
  assert.equal(pathWithin('/runtime/packages/settings/lib/index.js', '/runtime'), true)
  assert.equal(pathWithin('/runtime-copy/packages/settings/lib/index.js', '/runtime'), false)
})

test('sha256 hashes exact deployed bytes', () => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-extension-deploy-test-'))
  const first = join(directory, 'first.js')
  const second = join(directory, 'second.js')
  writeFileSync(first, 'same\n')
  writeFileSync(second, 'same\n')
  assert.equal(sha256(first), sha256(second))
  writeFileSync(second, 'different\n')
  assert.notEqual(sha256(first), sha256(second))
})
