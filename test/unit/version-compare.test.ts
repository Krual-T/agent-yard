import test from 'node:test';
import assert from 'node:assert/strict';
import { newerVersion } from '../../packages/web-ui/src/platform/version.ts';

test('newerVersion compares the numeric release prefix', () => {
  assert.equal(newerVersion('0.22.3', '0.22.1'), true);
  assert.equal(newerVersion('0.22.3', '0.22.3'), false);
  assert.equal(newerVersion('0.22.3', '0.22.4'), false);
  assert.equal(newerVersion('0.22.3', '0.22.3-dev.2+abc'), false);
  assert.equal(newerVersion('0.22.3', '0.22.4-dev.2+abc'), false);
  assert.equal(newerVersion(undefined, '0.22.1'), false);
});
