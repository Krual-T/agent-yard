import assert from 'node:assert/strict';
import test from 'node:test';
import { treePaths } from '../../packages/web-ui/src/features/files/native-file-tree-runtime.ts';

test('nested listings stay under their parent regardless of response order', () => {
  const root = ['b/', 'a/', 'z.md'];
  const a = ['a/sub/', 'a/one.txt'];
  const sub = ['a/sub/report.md'];
  const b = ['b/two.md'];
  for (const paths of [[...root, ...a, ...b, ...sub], [...sub, ...a, ...b, ...root]]) {
    assert.deepEqual(treePaths(paths), ['b/', ...b, 'a/', 'a/sub/', ...sub, 'a/one.txt', 'z.md']);
  }
});

test('search reconstructs missing folders once and preserves sibling order', () => {
  assert.deepEqual(treePaths(['x/y/b', 'x/y/a', 'x/y/b']), ['x/', 'x/y/', 'x/y/b', 'x/y/a']);
});
