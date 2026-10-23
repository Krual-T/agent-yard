import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localFileReference } from '../public/files.mjs';

test('message file references preserve local paths and requested source lines', () => {
  for (const [href, path, line] of [
    ['README.md:12', 'README.md', 12], ['src/app.mjs:1003:7', 'src/app.mjs', 1003],
    ['/project/My%20File.md#L42', '/project/My File.md', 42],
    ['file:///project/code.js:2002', '/project/code.js', 2002],
    ['file://localhost/project/code.js#L9C3', '/project/code.js', 9],
    ['../docs/guide.md', '../docs/guide.md', null],
  ]) assert.deepEqual(localFileReference(href), { path, line }, href);
});

test('message file references leave web links and nonlocal schemes outside file browsing', () => {
  for (const href of ['#L12', 'https://example.test/a.md:12', 'mailto:a@example.test', 'tel:123',
    'javascript:alert(1)', 'data:image/png;base64,AA', 'codex://review', 'app://plugin',
    'ssh://host/project/code.js', '//remote/project/code.js', 'file://remote/project/code.js', 'bad%00path']) {
    assert.equal(localFileReference(href), null, href);
  }
});
