import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { transform } from 'esbuild';
import { rendererRoot } from '../lib/app-resources.ts';
import { adaptSidebarLayout } from '../src/native/sidebar-layout-renderer.ts';

test('sidebar layout adapter parses the pinned resource and rejects an incompatible snapshot', async () => {
  const path = '/assets/app-initial-a68277f60b93.js';
  const source = await readFile(join(rendererRoot, path.slice(1)));
  await transform(adaptSidebarLayout(path, source).toString(), { loader: 'js' });
  assert.throws(() => adaptSidebarLayout(path, Buffer.from('changed renderer')), /固定界面版本不匹配/);
  assert.equal(adaptSidebarLayout('/unrelated.js', source), source);
});
