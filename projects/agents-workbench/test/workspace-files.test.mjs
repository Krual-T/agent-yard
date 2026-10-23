import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, rename, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { listWorkspaceChanges, listWorkspaceDirectory, readWorkspaceDiff, readWorkspaceFile } from '../lib/workspace-files.mjs';

const exec = promisify(execFile);

async function fixture(t, { git = false } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'agents-workspace-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const run = (...args) => exec('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { cwd: root });
  if (git) await run('init', '--quiet');
  return { root, run, write: (path, content) => writeFile(join(root, path), content) };
}

test('directories are sorted and scoped, and symlinks cannot escape the selected workspace', async t => {
  const { root, write } = await fixture(t);
  const project = join(root, 'project');
  await mkdir(join(project, 'src'), { recursive: true });
  await mkdir(join(project, '.git'));
  await write('outside.txt', 'private');
  await write('project/a.txt', 'inside');
  await symlink(join(root, 'outside.txt'), join(project, 'outside-link'));
  await symlink(join(project, 'a.txt'), join(project, 'inside-link'));
  await symlink(root, join(project, 'outside-directory'));
  await symlink(join(root, 'missing-outside'), join(project, 'outside-dangling'));
  await symlink(join(project, 'missing-inside'), join(project, 'inside-dangling'));
  assert.deepEqual((await listWorkspaceDirectory(project)).entries, [
    { name: 'src', path: 'src', type: 'directory' },
    { name: 'a.txt', path: 'a.txt', type: 'file' },
    { name: 'inside-link', path: 'inside-link', type: 'file' },
  ]);
  assert.equal((await readWorkspaceFile(project, join(project, 'inside-link'))).text, 'inside');
  for (const path of ['../outside.txt', join(root, 'outside.txt'), 'outside-link']) {
    await assert.rejects(readWorkspaceFile(project, path), { status: 403 });
  }
  await assert.rejects(listWorkspaceDirectory(project, '../'), { status: 403 });
  await assert.rejects(readWorkspaceFile(project, 'outside-directory/missing'), { status: 403 });
  await assert.rejects(readWorkspaceFile(project, 'outside-dangling'), { status: 403 });
  await assert.rejects(readWorkspaceFile(project, 'inside-dangling'), { status: 404 });
  await assert.rejects(readWorkspaceFile(project, 'missing'), { status: 404 });
  await assert.rejects(readWorkspaceFile(project, 'src'), { status: 400 });
});

test('directory listings stop at the preview limit', async t => {
  const { root } = await fixture(t);
  await Promise.all(Array.from({ length: 2_001 }, (_, index) => writeFile(join(root, `file-${index}`), '')));
  const result = await listWorkspaceDirectory(root);
  assert.equal(result.entries.length, 2_000);
  assert.equal(result.truncated, true);
});

test('file previews bound reads, preserve UTF-8 boundaries, and identify binary and image content', async t => {
  const { root, write } = await fixture(t);
  const text = `${'a'.repeat(512 * 1024 - 1)}你好`;
  await write('large.md', text);
  const result = await readWorkspaceFile(root, 'large.md');
  assert.equal(result.kind, 'text');
  assert.equal(result.language, 'markdown');
  assert.equal(result.truncated, true);
  assert.equal(result.text, 'a'.repeat(512 * 1024 - 1));
  assert.equal(result.size, Buffer.byteLength(text));
  await write('binary.dat', Buffer.from([65, 0, 66]));
  assert.equal((await readWorkspaceFile(root, 'binary.dat')).kind, 'binary');
  await write('invalid.txt', Buffer.from([0xff, 0xfe]));
  assert.equal((await readWorkspaceFile(root, 'invalid.txt')).kind, 'binary');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  await write('pixel.png', png);
  assert.equal((await readWorkspaceFile(root, 'pixel.png')).dataUrl, `data:image/png;base64,${png.toString('base64')}`);
  await write('vector.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  assert.equal((await readWorkspaceFile(root, 'vector.svg')).kind, 'text');
  await write('huge.png', '');
  await truncate(join(root, 'huge.png'), 11 * 1024 * 1024);
  assert.deepEqual(await readWorkspaceFile(root, 'huge.png'), {
    cwd: root, path: 'huge.png', size: 11 * 1024 * 1024, truncated: true, kind: 'binary',
  });
});

test('Git changes and diffs cover staged, unstaged, untracked, renamed and deleted files', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('mixed.txt', 'base\n');
  await write('old name 中文.txt', 'rename content\n');
  await write('deleted.txt', 'delete content\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await write('mixed.txt', 'staged\n');
  await run('add', 'mixed.txt');
  await write('mixed.txt', 'working\n');
  await rename(join(root, 'old name 中文.txt'), join(root, 'new name 中文.txt'));
  await run('add', '--all');
  await write('mixed.txt', 'working after stage\n');
  await rm(join(root, 'deleted.txt'));
  await write('literal[1] 中文.txt', 'new line\n');
  await write('literal1 中文.txt', 'other line\n');
  const changes = await listWorkspaceChanges(root);
  assert.equal(changes.git, true);
  assert.deepEqual(changes.entries.find(entry => entry.path === 'mixed.txt'), {
    path: 'mixed.txt', status: 'MM', staged: true, unstaged: true,
  });
  assert.deepEqual(changes.entries.find(entry => entry.path === 'new name 中文.txt'), {
    path: 'new name 中文.txt', previousPath: 'old name 中文.txt', status: 'R ', staged: true, unstaged: false,
  });
  assert.equal(changes.entries.find(entry => entry.path === 'deleted.txt').status, ' D');
  assert.equal(changes.entries.find(entry => entry.path === 'literal[1] 中文.txt').status, '??');
  const mixed = await readWorkspaceDiff(root, 'mixed.txt');
  assert.match(mixed.text, /-base\n\+working after stage/);
  assert.doesNotMatch(mixed.text, /^\+staged$/m);
  assert.equal(mixed.additions, 1);
  assert.equal(mixed.deletions, 1);
  assert.equal(mixed.sourceAvailable, true);
  const renamed = await readWorkspaceDiff(root, 'new name 中文.txt');
  assert.match(renamed.text, /rename from old name 中文.txt/);
  assert.match(renamed.text, /rename to new name 中文.txt/);
  assert.equal(renamed.sourceAvailable, true);
  const deleted = await readWorkspaceDiff(root, 'deleted.txt');
  assert.match(deleted.text, /-delete content/);
  assert.equal(deleted.sourceAvailable, false);
  const untracked = await readWorkspaceDiff(root, 'literal[1] 中文.txt');
  assert.match(untracked.text, /\+new line/);
  assert.doesNotMatch(untracked.text, /other line/);
  assert.doesNotMatch(untracked.text, new RegExp(root));
  assert.equal(untracked.sourceAvailable, true);
});

test('Git reads are limited to a project inside a parent repository', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await mkdir(join(root, 'project'));
  await mkdir(join(root, 'other'));
  await write('project/file[1].txt', 'project base\n');
  await write('project/file1.txt', 'neighbor base\n');
  await write('other/secret.txt', 'other base\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await write('project/file[1].txt', 'project current\n');
  await write('project/file1.txt', 'neighbor current\n');
  await write('other/secret.txt', 'other current\n');
  const project = join(root, 'project');
  assert.deepEqual((await listWorkspaceChanges(project)).entries.map(entry => entry.path), ['file[1].txt', 'file1.txt']);
  const diff = await readWorkspaceDiff(project, 'file[1].txt');
  assert.match(diff.text, /project current/);
  assert.doesNotMatch(diff.text, /neighbor current|other current/);
  await assert.rejects(readWorkspaceDiff(project, '../other/secret.txt'), { status: 403 });
  await symlink(join(root, 'other'), join(project, 'escape'));
  await assert.rejects(readWorkspaceDiff(project, 'escape/deleted.txt'), { status: 403 });
});

test('new repositories without HEAD include staged and untracked content', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('staged.txt', 'staged\n');
  await run('add', 'staged.txt');
  await write('staged.txt', 'working\n');
  await write('untracked.txt', 'untracked\n');
  assert.equal((await listWorkspaceChanges(root)).entries.length, 2);
  const staged = await readWorkspaceDiff(root, 'staged.txt');
  assert.match(staged.text, /\+working/);
  assert.equal(staged.sourceAvailable, true);
  const untracked = await readWorkspaceDiff(root, 'untracked.txt');
  assert.match(untracked.text, /\+untracked/);
  assert.equal(untracked.sourceAvailable, true);
  await write('removed.txt', 'temporary\n');
  await run('add', 'removed.txt');
  await rm(join(root, 'removed.txt'));
  assert.deepEqual(await readWorkspaceDiff(root, 'removed.txt'), {
    path: 'removed.txt', text: '', additions: 0, deletions: 0, truncated: false, binary: false, sourceAvailable: false, ignoreWhitespace: false,
  });
  assert.equal((await readWorkspaceDiff(root, 'removed.txt', { ignoreWhitespace: true })).ignoreWhitespace, true);
});

test('renames across the project boundary expose only the selected project changes', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await mkdir(join(root, 'project'));
  await mkdir(join(root, 'other'));
  await write('project/out.txt', 'leaving the project\n');
  await write('other/in.txt', 'arriving in the project\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await rename(join(root, 'project/out.txt'), join(root, 'other/out.txt'));
  await rename(join(root, 'other/in.txt'), join(root, 'project/in.txt'));
  await run('add', '--all');
  const project = join(root, 'project');
  const entries = (await listWorkspaceChanges(project)).entries;
  assert.deepEqual(entries.map(entry => entry.path), ['in.txt', 'out.txt']);
  assert.ok(entries.every(entry => !entry.previousPath?.startsWith('..')));
  assert.match((await readWorkspaceDiff(project, 'in.txt')).text, /\+arriving in the project/);
  assert.match((await readWorkspaceDiff(project, 'out.txt')).text, /-leaving the project/);
});

test('line counts include changes that begin with diff header characters', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('signs.txt', '-- before\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await write('signs.txt', '++ after\n');
  const result = await readWorkspaceDiff(root, 'signs.txt');
  assert.equal(result.additions, 1);
  assert.equal(result.deletions, 1);
});

test('whitespace filtering ignores spaces, tabs, CRLF and final newlines in HEAD and unindexed diffs', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  const baseline = 'alpha beta\nreturn value;\nend\n';
  for (const path of ['tracked.txt', 'unindexed.txt']) await write(path, baseline);
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('rm', '--cached', 'unindexed.txt');
  const variants = [
    ['spaces', ' alpha  beta \nreturn value ;\nend  \n'],
    ['tabs', 'alpha\tbeta\n\treturn\tvalue;\nend\t\n'],
    ['CRLF', 'alpha beta\r\nreturn value;\r\nend\r\n'],
    ['final newline', 'alpha beta\nreturn value;\nend'],
  ];
  for (const path of ['tracked.txt', 'unindexed.txt']) {
    for (const [name, content] of variants) {
      await write(path, content);
      const complete = await readWorkspaceDiff(root, path);
      assert.equal(complete.ignoreWhitespace, false);
      assert.notEqual(complete.text, '', `${path}: ${name}`);
      assert.deepEqual(await readWorkspaceDiff(root, path, { ignoreWhitespace: true }), {
        path, text: '', binary: false, truncated: false, sourceAvailable: true, ignoreWhitespace: true, additions: 0, deletions: 0,
      }, `${path}: ${name}`);
    }
  }
});

test('whitespace filtering retains blank lines, NBSP, content changes and Git source coordinates', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  const baseline = 'alpha beta\nreturn value;\nend\n';
  await write('meaningful.txt', baseline);
  const lines = ['alpha beta', ...Array.from({ length: 8 }, (_, index) => `keep ${index + 2}`), 'before 10', 'keep 11', 'keep 12'];
  await write('mixed.txt', lines.join('\n') + '\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  for (const [name, content, additions, deletions] of [
    ['blank line', 'alpha beta\n\nreturn value;\nend\n', 1, 0],
    ['NBSP', 'alpha\u00a0beta\nreturn value;\nend\n', 1, 1],
    ['content', 'alpha beta\nreturn changed;\nend\n', 1, 1],
  ]) {
    await write('meaningful.txt', content);
    const result = await readWorkspaceDiff(root, 'meaningful.txt', { ignoreWhitespace: true });
    assert.notEqual(result.text, '', name);
    assert.equal(result.additions, additions, name);
    assert.equal(result.deletions, deletions, name);
  }
  await write('mixed.txt', ['inserted', 'alpha\tbeta', ...lines.slice(1, 9), 'after 10', ...lines.slice(10)].join('\n') + '\n');
  const complete = await readWorkspaceDiff(root, 'mixed.txt');
  assert.equal(complete.additions, 3);
  assert.equal(complete.deletions, 2);
  const result = await readWorkspaceDiff(root, 'mixed.txt', { ignoreWhitespace: true });
  assert.match(result.text, /^@@ -1,3 \+1,4 @@/m);
  assert.match(result.text, /^@@ -7,6 \+8,6 @@/m);
  assert.match(result.text, /-before 10\n\+after 10/);
  assert.doesNotMatch(result.text, /^[-+]alpha/m);
  assert.equal(result.additions, 2);
  assert.equal(result.deletions, 1);
});

test('whitespace filtering preserves additions without a baseline and a recreated rename source uses HEAD', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('staged.txt', ' \t\nnew content\n\n');
  await run('add', 'staged.txt');
  await write('untracked.txt', ' \t\nnew content\n\n');
  for (const path of ['staged.txt', 'untracked.txt']) {
    const result = await readWorkspaceDiff(root, path, { ignoreWhitespace: true });
    assert.equal(result.ignoreWhitespace, true);
    assert.equal(result.additions, 3);
    assert.equal(result.deletions, 0);
    assert.equal(result.sourceAvailable, true);
  }
  await write('old.txt', 'original value\n');
  await run('add', 'old.txt');
  await run('commit', '--quiet', '-m', 'base');
  await run('mv', 'old.txt', 'new.txt');
  await write('old.txt', 'original\tvalue');
  const recreated = await readWorkspaceDiff(root, 'old.txt', { ignoreWhitespace: true });
  assert.equal(recreated.text, '');
  assert.equal(recreated.ignoreWhitespace, true);
  assert.equal(recreated.sourceAvailable, true);
  const untracked = await readWorkspaceDiff(root, 'untracked.txt', { ignoreWhitespace: true });
  assert.equal(untracked.additions, 3);
  assert.equal(untracked.deletions, 0);
});

test('total diffs compare a file removed from the index with its HEAD content', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('retained.txt', 'original\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('rm', '--cached', 'retained.txt');
  assert.equal((await readWorkspaceDiff(root, 'retained.txt')).text, '');
  await write('retained.txt', 'current\n');
  const result = await readWorkspaceDiff(root, 'retained.txt');
  assert.match(result.text, /--- a\/retained.txt/);
  assert.match(result.text, /-original\n\+current/);
  assert.equal(result.additions, 1);
  assert.equal(result.deletions, 1);
  await write('-', 'literal dash filename\n');
  assert.match((await readWorkspaceDiff(root, '-')).text, /\+literal dash filename/);
});

test('a recreated rename source is compared with the file at that path in HEAD', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('old.txt', 'original\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('mv', 'old.txt', 'new.txt');
  await write('old.txt', 'replacement\n');
  const result = await readWorkspaceDiff(root, 'old.txt');
  assert.match(result.text, /-original\n\+replacement/);
  assert.doesNotMatch(result.text, /new file mode/);
  assert.equal(result.additions, 1);
  assert.equal(result.deletions, 1);
});

test('an ignored file removed from the index is still compared with its HEAD content', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('retained.txt', 'original\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('rm', '--cached', 'retained.txt');
  await write('.gitignore', 'retained.txt\n');
  assert.equal((await readWorkspaceDiff(root, 'retained.txt')).text, '');
  await write('retained.txt', 'current\n');
  const result = await readWorkspaceDiff(root, 'retained.txt');
  assert.match(result.text, /-original\n\+current/);
  assert.doesNotMatch(result.text, /deleted file mode/);
  assert.equal(result.additions, 1);
  assert.equal(result.deletions, 1);
});

test('an absolute path through the selected cwd symlink keeps the same project scope', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  const project = join(root, 'project');
  const alias = join(root, 'alias');
  await mkdir(project);
  await symlink(project, alias);
  await write('project/file.txt', 'before\n');
  await run('add', 'project');
  await run('commit', '--quiet', '-m', 'base');
  await write('project/file.txt', 'after\n');
  const path = join(alias, 'file.txt');
  assert.equal((await readWorkspaceFile(alias, path)).path, 'file.txt');
  assert.equal((await listWorkspaceDirectory(alias)).cwd, project);
  assert.deepEqual((await listWorkspaceChanges(alias)).entries.map(entry => entry.path), ['file.txt']);
  const diff = await readWorkspaceDiff(alias, path);
  assert.match(diff.text, /\+after/);
  assert.equal(diff.sourceAvailable, true);
});

test('source navigation excludes symlink payloads and binary patches while allowing ordinary files inside a directory alias', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('before.txt', 'original target\n');
  await write('after.txt', 'different target\nsecond line\n');
  await write('binary.dat', Buffer.from([0, 1, 2]));
  await symlink('before.txt', join(root, 'link'));
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await rm(join(root, 'link'));
  await symlink('after.txt', join(root, 'link'));
  const link = await readWorkspaceDiff(root, 'link');
  assert.match(link.text, /\+after.txt/);
  assert.equal(link.binary, false);
  assert.equal(link.sourceAvailable, false);
  assert.equal((await readWorkspaceFile(root, 'link')).text, 'different target\nsecond line\n');
  await write('binary.dat', Buffer.from([0, 3, 4]));
  const binary = await readWorkspaceDiff(root, 'binary.dat');
  assert.equal(binary.binary, true);
  assert.equal(binary.sourceAvailable, false);
  await symlink(root, join(root, 'alias'));
  assert.equal((await readWorkspaceDiff(root, 'alias/after.txt')).sourceAvailable, true);
});

test('a deleted file replaced by a directory returns only its own deletion, including its original mode', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('docs', 'previous documentation\n');
  await chmod(join(root, 'docs'), 0o755);
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await rm(join(root, 'docs'));
  await mkdir(join(root, 'docs'));
  await write('docs/index.md', 'new child documentation\n');
  await run('add', '--all');
  const result = await readWorkspaceDiff(root, 'docs');
  assert.equal(result.path, 'docs');
  assert.equal(result.sourceAvailable, false);
  assert.match(result.text, /^diff --git a\/docs b\/docs$/m);
  assert.match(result.text, /deleted file mode 100755/);
  assert.match(result.text, /-previous documentation/);
  assert.doesNotMatch(result.text, /index.md|new child documentation/);
  assert.equal(result.text.match(/^diff --git /gm).length, 1);
  assert.equal(result.additions, 0);
  assert.equal(result.deletions, 1);
  const filtered = await readWorkspaceDiff(root, 'docs', { ignoreWhitespace: true });
  assert.equal(filtered.text, result.text);
  assert.equal(filtered.ignoreWhitespace, true);
  assert.equal(filtered.sourceAvailable, false);
  const child = await readWorkspaceDiff(root, 'docs/index.md');
  assert.equal(child.sourceAvailable, true);
  assert.match(child.text, /\+new child documentation/);
});

test('a reused rename source cannot add another file patch to the destination', async t => {
  for (const kind of ['untracked file', 'staged file', 'staged directory']) {
    await t.test(kind, async t => {
      const { root, write, run } = await fixture(t, { git: true });
      await write('old', 'original destination content\n');
      await run('add', '.');
      await run('commit', '--quiet', '-m', 'base');
      await run('mv', 'old', 'new');
      if (kind === 'staged directory') {
        await mkdir(join(root, 'old'));
        await write('old/index.md', 'unrelated child content\n');
        await run('add', 'old/index.md');
      } else {
        await write('old', 'unrelated recreated content\n');
        if (kind === 'staged file') await run('add', 'old');
      }
      const result = await readWorkspaceDiff(root, 'new');
      assert.equal(result.path, 'new');
      assert.equal(result.sourceAvailable, true);
      assert.equal(result.text.match(/^diff --git /gm).length, 1);
      assert.match(result.text, /\+original destination content/);
      assert.doesNotMatch(result.text, /unrelated|old\/index.md/);
      assert.equal(result.additions, 1);
      assert.equal(result.deletions, 0);
    });
  }
});

test('tracked and unindexed diffs keep blank context prefixes regardless of repository configuration', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  for (const path of ['tracked.txt', 'unindexed.txt']) await write(path, 'first\n\nthird\nfourth\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('config', 'diff.suppressBlankEmpty', 'true');
  await run('rm', '--cached', 'unindexed.txt');
  for (const path of ['tracked.txt', 'unindexed.txt']) {
    await write(path, 'changed first\n\nthird\nchanged fourth\n');
    const result = await readWorkspaceDiff(root, path);
    assert.equal(result.text.split('\n').includes(' '), true, path);
    assert.equal(result.additions, 2);
    assert.equal(result.deletions, 2);
    assert.equal(result.sourceAvailable, true);
  }
  assert.equal((await run('config', '--get', 'diff.suppressBlankEmpty')).stdout.trim(), 'true');
});

test('a bounded baseline still reports source availability when no patch text fits', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await write('large.txt', 'baseline\n'.repeat(70_000));
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await run('rm', '--cached', 'large.txt');
  await write('large.txt', 'small current source\n');
  assert.deepEqual(await readWorkspaceDiff(root, 'large.txt'), {
    path: 'large.txt', text: '', truncated: true, sourceAvailable: true, ignoreWhitespace: false,
  });
  assert.deepEqual(await readWorkspaceDiff(root, 'large.txt', { ignoreWhitespace: true }), {
    path: 'large.txt', text: '', truncated: true, sourceAvailable: true, ignoreWhitespace: true,
  });
});

test('deleted file diffs remain readable when a parent directory becomes a regular file', async t => {
  const { root, write, run } = await fixture(t, { git: true });
  await mkdir(join(root, 'directory'));
  await write('directory/deleted.txt', 'removed content\n');
  await run('add', '.');
  await run('commit', '--quiet', '-m', 'base');
  await rm(join(root, 'directory'), { recursive: true });
  await write('directory', 'replacement file\n');
  await assert.rejects(readWorkspaceFile(root, 'directory/deleted.txt'), { status: 404 });
  assert.match((await readWorkspaceDiff(root, 'directory/deleted.txt')).text, /-removed content/);
});

test('non-repositories are readable, and large or binary Git diffs remain bounded', async t => {
  const { root, write, run } = await fixture(t);
  assert.deepEqual(await listWorkspaceChanges(root), { cwd: root, git: false, entries: [] });
  await run('init', '--quiet');
  await write('binary.dat', Buffer.from([0, 1, 2]));
  const binary = await readWorkspaceDiff(root, 'binary.dat');
  assert.equal(binary.binary, true);
  assert.equal(binary.sourceAvailable, false);
  await write('large.txt', 'line\n'.repeat(200_000));
  const result = await readWorkspaceDiff(root, 'large.txt');
  assert.equal(result.truncated, true);
  assert.ok(Buffer.byteLength(result.text) <= 512 * 1024);
  assert.equal(result.additions, undefined);
  assert.equal(result.sourceAvailable, true);
  for (const path of ['binary.dat', 'large.txt']) {
    const filtered = await readWorkspaceDiff(root, path, { ignoreWhitespace: true });
    assert.equal(filtered.ignoreWhitespace, true);
    assert.equal(filtered.binary, path === 'binary.dat');
    assert.equal(filtered.truncated, path === 'large.txt');
    assert.equal(filtered.sourceAvailable, path === 'large.txt');
    assert.equal(filtered.additions, undefined);
    assert.ok(Buffer.byteLength(filtered.text) <= 512 * 1024);
  }
});
