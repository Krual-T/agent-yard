import assert from 'node:assert/strict';
import test from 'node:test';
import { connectDocuments, documentNetworkLayout, networkDocument, networkNeighborhood, networkScopeDirectory, networkScopeKey, scanDocumentNetwork } from '../src/workspace/document-network-model.ts';

test('Document relationships use Markdown, reference links, aliases, double links and optional nested properties without a wiki directory', () => {
  const root = '/project/notes';
  const start = networkDocument(root + '/start.md', '---\ntitle: Start\ntags: [project, shared]\nsources:\n  - resource: sub/target.md\n---\n'
    + '# Start\n[Target](sub/target.md#part) [Again][ref]\n\n[ref]: sub/target.md\n\n[[别名|Display]] #body-tag\n'
    + '\n`[[Ignore inline]]`\n\n```md\n[Ignore](missing-code.md)\n[[Ignore fence]]\n```\n'
    + '\n[External](https://example.com/missing.md) [Outside](../external.md) [Image](picture.svg) [Local](#part)');
  const target = networkDocument(root + '/sub/target.md', '---\naliases: [别名]\n---\n# Target\n[Back](../start.md)');
  const data = connectDocuments(root, [start, target, networkDocument(root + '/orphan.markdown', 'Plain document')]);
  assert.deepEqual(start.tags, ['body-tag', 'project', 'shared']);
  assert.deepEqual(data.edges, [{ source: start.path, target: target.path }, { source: target.path, target: start.path }]);
  assert.deepEqual(data.unresolved, []);
  assert.equal(data.documents.length, 3);
});

test('Missing and ambiguous document destinations stay unresolved, while relative paths disambiguate duplicate names', () => {
  const root = '/project';
  const data = connectDocuments(root, [networkDocument(root + '/index.md', '[[Same]] [[Missing]] [Encoded](<./空 格.md#header>)'),
    networkDocument(root + '/a/same.md', '# Same\n[[same]]'), networkDocument(root + '/b/same.md', '# Same'), networkDocument(root + '/空 格.md', '# 中文')]);
  assert.deepEqual(data.unresolved, [{ source: root + '/index.md', href: 'Same' }, { source: root + '/index.md', href: 'Missing' }]);
  assert.deepEqual(data.edges, [{ source: root + '/index.md', target: root + '/空 格.md' }]);
  const positions = documentNetworkLayout(data.documents.map(document => document.path), data.edges);
  assert.ok(positions.every(node => Number.isFinite(node.x) && Number.isFinite(node.y)));
});

test('Folder scanning skips hidden files, dependencies and symlinks and reports limits and partial reads', async () => {
  const read: string[] = [], listed: string[] = [];
  const data = await scanDocumentNetwork('/project', {
    list: async directory => {
      listed.push(directory);
      return { entries: directory ? [{ name: 'child.md', path: 'docs/child.md', type: 'file' }] : [
        { name: 'start.md', path: 'start.md', type: 'file' }, { name: '.secret.md', path: '.secret.md', type: 'file' },
        { name: 'docs', path: 'docs', type: 'directory' }, { name: 'node_modules', path: 'node_modules', type: 'directory' },
        { name: 'linked', path: 'linked', type: 'directory', isSymlink: true }, { name: 'bad.md', path: '../bad.md', type: 'file' },
      ] };
    },
    read: async path => { read.push(path); if (path.endsWith('child.md')) throw new Error('Denied'); return '# Start'; },
  }, new AbortController().signal);
  assert.deepEqual(listed, ['', 'docs']);
  assert.deepEqual(read, ['/project/start.md', '/project/docs/child.md']);
  assert.equal(data.documents.length, 1);
  assert.match(data.notes.join('\n'), /docs\/child.md/);
  const limited = await scanDocumentNetwork('/project', {
    list: async () => ({ entries: ['a.md', 'b.md'].map(name => ({ name, path: name, type: 'file' as const })) }),
    read: async () => '# Document',
  }, new AbortController().signal, undefined, { documents: 1, directories: 1, characters: 100 });
  assert.equal(limited.documents.length, 1);
  assert.match(limited.notes.join('\n'), /上限/);
});

test('Cancellation stops indexing and cyclic YAML properties remain bounded', async () => {
  const controller = new AbortController();
  await assert.rejects(scanDocumentNetwork('/project', {
    list: async () => { controller.abort(); return { entries: [{ name: 'a.md', path: 'a.md', type: 'file' }] }; },
    read: async () => { assert.fail('A cancelled scan must not read documents'); },
  }, controller.signal), { name: 'AbortError' });
  const document = networkDocument('/project/self.md', '---\nself: &self\n  next: *self\n---\n# Cyclic');
  assert.deepEqual(document.references, []);
});

test('Remembered directories distinguish hosts and project roots and cannot escape their project', () => {
  assert.notEqual(networkScopeKey('local', '/same'), networkScopeKey('ssh', '/same'));
  assert.notEqual(networkScopeKey('local', '/same'), networkScopeKey('local', '/other'));
  assert.equal(networkScopeKey('local', '/same/'), networkScopeKey('local', '/same'));
  assert.equal(networkScopeDirectory(''), '');
  assert.equal(networkScopeDirectory('文档/子目录'), '文档/子目录');
  for (const value of [null, {}, '/etc', '../other', 'docs/../other', 'docs//child', 'docs\\child', './docs', 'docs\0child']) {
    assert.equal(networkScopeDirectory(value), undefined);
  }
});

test('Local graph depth follows incoming and outgoing links without repeating cycles', () => {
  const edges = [{ source: 'a', target: 'b' }, { source: 'c', target: 'b' }, { source: 'c', target: 'd' }, { source: 'd', target: 'a' }];
  assert.deepEqual([...networkNeighborhood('a', edges, 1)].sort(), ['a', 'b', 'd']);
  assert.deepEqual([...networkNeighborhood('a', edges, 2)].sort(), ['a', 'b', 'c', 'd']);
  assert.deepEqual([...networkNeighborhood('orphan', edges, 4)], ['orphan']);
  const positions = documentNetworkLayout(['a', 'b', 'c', 'd'], edges, { width: 300, height: 500 });
  assert.ok(positions.every(node => node.x > 0 && node.x < 300 && node.y > 0 && node.y < 500));
});
