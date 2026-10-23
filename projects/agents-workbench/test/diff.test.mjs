import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff, splitDiffRows } from '../public/diff.mjs';

const row = (type, text, oldLine = null, newLine = null) => ({ type, text, oldLine, newLine });
const patch = lines => `${lines.join('\n')}\n`;

const settingsPatch = patch([
  'diff --git a/settings.mjs b/settings.mjs',
  'index 2e672f6..0e97d53 100644',
  '--- a/settings.mjs',
  '+++ b/settings.mjs',
  '@@ -8,4 +8,5 @@ export function settings() {',
  '   const theme = readTheme();',
  '-  const size = 12;',
  '+  const size = 14;',
  '+  const wrap = false;',
  '   return { theme, size };',
  ' }',
  '@@ -30 +31 @@ export function reset() {',
  '-  clearTheme();',
  '+  clearPreferences();',
]);

test('unified hunks carry actual old/new source lines across replacements and gaps', () => {
  const result = parseDiff(settingsPatch);
  assert.equal(result.additions, 3);
  assert.equal(result.deletions, 2);
  assert.deepEqual(result.rows, [
    row('meta', 'diff --git a/settings.mjs b/settings.mjs'),
    row('meta', 'index 2e672f6..0e97d53 100644'),
    row('meta', '--- a/settings.mjs'),
    row('meta', '+++ b/settings.mjs'),
    row('hunk', '@@ -8,4 +8,5 @@ export function settings() {'),
    row('context', '   const theme = readTheme();', 8, 8),
    row('delete', '-  const size = 12;', 9),
    row('add', '+  const size = 14;', null, 9),
    row('add', '+  const wrap = false;', null, 10),
    row('context', '   return { theme, size };', 10, 11),
    row('context', ' }', 11, 12),
    row('hunk', '@@ -30 +31 @@ export function reset() {'),
    row('delete', '-  clearTheme();', 30),
    row('add', '+  clearPreferences();', null, 31),
  ]);
});

test('split rows pair replacements in order, leave extra lines on their actual side, and share context', () => {
  const { rows } = parseDiff(settingsPatch);
  const result = splitDiffRows(rows);
  assert.deepEqual(result.slice(4), [
    { type: 'hunk', text: '@@ -8,4 +8,5 @@ export function settings() {' },
    { type: 'context', left: row('context', '   const theme = readTheme();', 8, 8), right: row('context', '   const theme = readTheme();', 8, 8) },
    { type: 'change', left: row('delete', '-  const size = 12;', 9), right: row('add', '+  const size = 14;', null, 9) },
    { type: 'change', left: null, right: row('add', '+  const wrap = false;', null, 10) },
    { type: 'context', left: row('context', '   return { theme, size };', 10, 11), right: row('context', '   return { theme, size };', 10, 11) },
    { type: 'context', left: row('context', ' }', 11, 12), right: row('context', ' }', 11, 12) },
    { type: 'hunk', text: '@@ -30 +31 @@ export function reset() {' },
    { type: 'change', left: row('delete', '-  clearTheme();', 30), right: row('add', '+  clearPreferences();', null, 31) },
  ]);
  assert.equal(result[5].left, result[5].right);
  assert.equal(result[5].left, rows[5]);
  assert.equal(result[6].left, rows[6]);
});

test('a shorter replacement keeps excess deleted lines left of the following context', () => {
  const { rows } = parseDiff(patch([
    '@@ -20,5 +20,4 @@', '-old first', '-old second', '-old third',
    '+new first', '+new second', ' next unchanged', ' final unchanged',
  ]));
  assert.deepEqual(splitDiffRows(rows).slice(1), [
    { type: 'change', left: row('delete', '-old first', 20), right: row('add', '+new first', null, 20) },
    { type: 'change', left: row('delete', '-old second', 21), right: row('add', '+new second', null, 21) },
    { type: 'change', left: row('delete', '-old third', 22), right: null },
    { type: 'context', left: row('context', ' next unchanged', 23, 22), right: row('context', ' next unchanged', 23, 22) },
    { type: 'context', left: row('context', ' final unchanged', 24, 23), right: row('context', ' final unchanged', 24, 23) },
  ]);
});

test('new files, deleted files and zero-context insertions/deletions never invent line zero', () => {
  const input = patch([
    'diff --git a/new.txt b/new.txt', 'new file mode 100644', '--- /dev/null', '+++ b/new.txt',
    '@@ -0,0 +1,2 @@', '+first', '+second',
    'diff --git a/old.txt b/old.txt', 'deleted file mode 100644', '--- a/old.txt', '+++ /dev/null',
    '@@ -1,2 +0,0 @@', '-old first', '-old second',
    'diff --git a/middle.txt b/middle.txt', '--- a/middle.txt', '+++ b/middle.txt',
    '@@ -5,0 +6 @@', '+inserted after line five',
    '@@ -20 +20,0 @@', '-removed line twenty',
  ]);
  const result = parseDiff(input);
  assert.deepEqual(result.rows.filter(item => ['add', 'delete'].includes(item.type)), [
    row('add', '+first', null, 1), row('add', '+second', null, 2),
    row('delete', '-old first', 1), row('delete', '-old second', 2),
    row('add', '+inserted after line five', null, 6), row('delete', '-removed line twenty', 20),
  ]);
  assert.equal(result.additions, 3);
  assert.equal(result.deletions, 3);
  const split = splitDiffRows(result.rows).filter(item => item.type === 'change');
  assert.deepEqual(split.map(item => [item.left?.oldLine ?? null, item.right?.newLine ?? null]), [
    [null, 1], [null, 2], [1, null], [2, null], [null, 6], [20, null],
  ]);
});

test('header-like source text is counted inside a hunk and metadata stays unnumbered', () => {
  const result = parseDiff(patch([
    '--- a/signs.txt', '+++ b/signs.txt', '@@ -1,3 +1,3 @@',
    '--- before', '-+++ before', '+--- after', '++++ after', ' ',
    'diff --git a/renamed.txt b/new-name.txt', 'similarity index 100%',
    'rename from renamed.txt', 'rename to new-name.txt',
    'diff --git a/image.png b/image.png', 'Binary files a/image.png and b/image.png differ',
  ]));
  assert.equal(result.additions, 2);
  assert.equal(result.deletions, 2);
  assert.deepEqual(result.rows.slice(3, 8), [
    row('delete', '--- before', 1), row('delete', '-+++ before', 2),
    row('add', '+--- after', null, 1), row('add', '++++ after', null, 2), row('context', ' ', 3, 3),
  ]);
  assert.ok(result.rows.slice(8).every(item => item.type === 'meta' && item.oldLine === null && item.newLine === null));
});

test('no-newline notes preserve ordering and consume neither old nor new source coordinates', () => {
  const result = parseDiff(patch([
    '@@ -40 +45 @@', '-old ending', '\\ No newline at end of file',
    '+new ending', '\\ No newline at end of file',
  ]));
  assert.deepEqual(result.rows, [
    row('hunk', '@@ -40 +45 @@'), row('delete', '-old ending', 40),
    row('note', '\\ No newline at end of file'), row('add', '+new ending', null, 45),
    row('note', '\\ No newline at end of file'),
  ]);
  assert.deepEqual(splitDiffRows(result.rows), [
    { type: 'hunk', text: '@@ -40 +45 @@' },
    { type: 'change', left: result.rows[1], right: null },
    { type: 'note', text: '\\ No newline at end of file' },
    { type: 'change', left: null, right: result.rows[3] },
    { type: 'note', text: '\\ No newline at end of file' },
  ]);
});

test('truncated and malformed patches preserve visible text and stop untrusted coordinates', () => {
  const lines = [
    '@@ -12,4 +14,4 @@', ' valid context', '-visible deletion', '+visible addition',
    '[preview interrupted]', ' text after interruption', '+not a confirmed addition',
    '@@ -20,2 +30,', '-partial header body', '+also unnumbered',
    '@@@ -1,1 -1,1 +1,1 @@@', ' combined diff text',
    '@@ -0 +1 @@', '-line zero is invalid', '+not anchored',
    '@@ -9007199254740992 +1 @@', '-unsafe coordinate', '+unsafe hunk body',
    '@@ -50 +60 @@', '-recovered old line', '+recovered new line',
    '-hunk is exhausted', '+no fabricated continuation',
    '@@ -70,4 +80,4 @@', ' valid prefix before end', '-cut off',
  ];
  const result = parseDiff(lines.join('\n'));
  assert.deepEqual(result.rows.map(item => item.text), lines);
  assert.deepEqual(result.rows.filter(item => item.oldLine !== null || item.newLine !== null), [
    row('context', ' valid context', 12, 14), row('delete', '-visible deletion', 13), row('add', '+visible addition', null, 15),
    row('delete', '-recovered old line', 50), row('add', '+recovered new line', null, 60),
    row('context', ' valid prefix before end', 70, 80), row('delete', '-cut off', 71),
  ]);
  assert.equal(result.additions, 2);
  assert.equal(result.deletions, 3);
});

test('each side of a malformed hunk stays bounded by its declared range', () => {
  const result = parseDiff(patch(['@@ -2 +3,2 @@', '-allowed', '-excess deletion', '+no longer anchored']));
  assert.deepEqual(result.rows.slice(1), [
    row('delete', '-allowed', 2), row('meta', '-excess deletion'), row('meta', '+no longer anchored'),
  ]);
  assert.equal(result.additions, 0);
  assert.equal(result.deletions, 1);
});

test('empty input, CRLF transport and real blank context do not create a phantom last line', () => {
  assert.deepEqual(parseDiff(''), { rows: [], additions: 0, deletions: 0 });
  assert.deepEqual(splitDiffRows([]), []);
  const result = parseDiff('@@ -1,2 +1,2 @@\r\n \r\n-old\r\n+new\r\n');
  assert.deepEqual(result.rows, [
    row('hunk', '@@ -1,2 +1,2 @@'), row('context', ' ', 1, 1),
    row('delete', '-old', 2), row('add', '+new', null, 2),
  ]);
});

test('a replacement crossing the 1,000-line page boundary is paired before either page is sliced', () => {
  const input = patch([
    'diff --git a/large.txt b/large.txt', 'index 7e14a01..d1a764b 100644', '--- a/large.txt', '+++ b/large.txt',
    '@@ -1,996 +1,997 @@',
    ...Array.from({ length: 994 }, (_, index) => ` unchanged line ${index + 1}`),
    '-original line 995', '+replacement line 995', '+inserted line 996', ' unchanged last line',
  ]);
  const { rows } = parseDiff(input);
  assert.equal(rows[999].text, '-original line 995');
  assert.equal(rows[1000].text, '+replacement line 995');
  const split = splitDiffRows(rows);
  const firstPage = split.slice(0, 1000), secondPage = split.slice(1000, 2000);
  assert.deepEqual(firstPage.at(-1), {
    type: 'change', left: row('delete', '-original line 995', 995), right: row('add', '+replacement line 995', null, 995),
  });
  assert.deepEqual(secondPage, [
    { type: 'change', left: null, right: row('add', '+inserted line 996', null, 996) },
    { type: 'context', left: row('context', ' unchanged last line', 996, 997), right: row('context', ' unchanged last line', 996, 997) },
  ]);
});
