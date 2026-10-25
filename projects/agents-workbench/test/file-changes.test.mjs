import test from 'node:test';
import assert from 'node:assert/strict';
import { fileChanges, savedFileDiff, fileChangeStatus } from '../public/file-changes.mjs';
import { parseDiff } from '../public/diff.mjs';
import { createThreadState, mergeSnapshot, applyEvent } from '../public/state.mjs';

test('new and deleted files use contents, including plus/minus prefixes, CRLF, blank lines and empty files', () => {
  const source = '+literal\r\n---literal\r\n\r\n中文\r\n';
  for (const type of ['add', 'delete']) {
    const diff = savedFileDiff({ path: '目录/new.txt', kind: { type }, diff: source });
    const parsed = parseDiff(diff);
    assert.equal(parsed.additions, type === 'add' ? 4 : 0);
    assert.equal(parsed.deletions, type === 'delete' ? 4 : 0);
    assert.deepEqual(parsed.rows.filter(row => row.type === (type === 'add' ? 'add' : 'delete')).map(row => row.text.slice(1)), ['+literal', '---literal', '', '中文']);
    const empty = parseDiff(savedFileDiff({ path: 'empty', kind: { type }, diff: '' }));
    assert.equal(empty.additions + empty.deletions, 0);
  }
});

test('historical updates preserve hunks and construct missing headers for renames without changing the source', () => {
  const change = Object.freeze({ path: 'old.js', kind: Object.freeze({ type: 'update', move_path: 'new.js' }), diff: '@@ -4,2 +4,2 @@\n keep\n-old\n+new\n' });
  const diff = savedFileDiff(change), parsed = parseDiff(diff);
  assert.ok(diff.startsWith('diff --git a/old.js b/new.js\n--- a/old.js\n+++ b/new.js\n'));
  assert.equal(parsed.rows.find(row => row.type === 'add').newLine, 5);
  assert.equal(parsed.rows.find(row => row.type === 'delete').oldLine, 5);
  assert.equal(savedFileDiff({ ...change, diff }), diff, 'a complete unified diff is not wrapped twice');
  assert.equal(change.diff.startsWith('@@'), true);
});

test('preview limits account for headers and added line prefixes while preserving the stored source', () => {
  const contents = 'x\n'.repeat(400000);
  const change = { path: 'large', kind: { type: 'add' }, diff: contents };
  assert.equal(savedFileDiff(change), null, 'generated prefixes can cross the native 1 MiB boundary');
  assert.equal(change.diff, contents);
  assert.equal(savedFileDiff({ path: 'p', kind: { type: 'update' }, diff: 'x'.repeat(1048576) }), null);
  assert.ok(savedFileDiff({ path: 'p', kind: { type: 'add' }, diff: 'x'.repeat(900000) }));
});

test('repeated paths keep the last change in the original slot', () => {
  const first = { path: 'one', kind: { type: 'add' }, diff: 'first' };
  const second = { path: 'two', kind: { type: 'delete' }, diff: 'second' };
  const last = { path: 'one', kind: { type: 'update' }, diff: 'last' };
  const changes = [first, second, last];
  assert.deepEqual(fileChanges({ changes }), [last, second]);
  assert.deepEqual(changes, [first, second, last]);
});

test('status follows application results before approval and cancellation, and unknown terminal output stays neutral', () => {
  assert.equal(fileChangeStatus({ status: 'completed' }, 'inProgress', true), 'applied');
  for (const status of ['failed', 'declined']) assert.equal(fileChangeStatus({ status }, 'interrupted', true), 'rejected');
  assert.equal(fileChangeStatus({ status: 'inProgress' }, 'inProgress', true), 'pending');
  assert.equal(fileChangeStatus({}, 'interrupted'), 'stopped');
  assert.equal(fileChangeStatus({ status: 'interrupted' }, 'inProgress'), 'stopped');
  assert.equal(fileChangeStatus({ _complete: true }, 'completed'), 'ended');
  assert.equal(fileChangeStatus({}, 'failed'), 'ended');
  assert.equal(fileChangeStatus({}, 'inProgress'), 'streaming');
});

test('completed snapshots and output deltas retain complete saved changes for rendering', () => {
  const state = createThreadState('thread');
  const diff = '@@ -1 +1 @@\n-old\n+new\n' + ' '.repeat(30000);
  mergeSnapshot(state, { turns: [{ id: 'turn', status: 'inProgress', items: [{ id: 'patch', type: 'fileChange', status: 'completed', changes: [{ path: 'file', kind: { type: 'update' }, diff }] }] }] });
  applyEvent(state, { method: 'item/fileChange/outputDelta', params: { threadId: 'thread', turnId: 'turn', itemId: 'patch', delta: 'tool output' } });
  const item = state.turns.get('turn').items.get('patch');
  assert.equal(item.changes[0].diff, diff);
  assert.equal(fileChangeStatus(item, 'inProgress'), 'applied');
});
