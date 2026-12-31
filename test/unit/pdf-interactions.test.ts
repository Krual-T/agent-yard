import assert from 'node:assert/strict';
import test from 'node:test';
import { walkTokens } from 'marked';
import { extractSelectionDraft, findPdfMatches, nextMatchIndex, normalizeRotation } from '../../packages/web-ui/src/features/documents/pdf-interactions.ts';
import { documentCommentPrompt } from '../../packages/web-ui/src/features/conversation/document-comment.ts';
import { citationFile, type MessageDirective } from '../../packages/web-ui/src/features/messages/message-directives.ts';
import { lexMessage } from '../../packages/web-ui/src/features/outputs/output-files.ts';

test('PDF rotation snaps to the nearest quarter turn and wraps in both directions', () => {
  for (const [degrees, expected] of [[-90, 270], [360, 0], [450, 90], [44, 0], [46, 90], [179, 180], [NaN, 0], [Infinity, 0]])
    assert.equal(normalizeRotation(degrees), expected, String(degrees));
});

test('PDF search returns non-overlapping literal matches in reading order, not extraction order', () => {
  const pages = [{ pageNumber: 7, text: 'axb000 A.B[0]+' }, { pageNumber: 2, text: 'a.b[0]+a.B[0]+' }];
  assert.deepEqual(findPdfMatches(pages, 'a.b[0]+'), [
    { pageNumber: 2, index: 0, length: 7 }, { pageNumber: 2, index: 7, length: 7 }, { pageNumber: 7, index: 7, length: 7 },
  ]);
  assert.deepEqual(findPdfMatches([{ pageNumber: 1, text: 'aaa' }], 'aa'), [{ pageNumber: 1, index: 0, length: 2 }]);
  for (const query of ['', ' \t\n', 'absent']) assert.deepEqual(findPdfMatches(pages, query), []);
});

test('PDF navigation enters at either end, wraps and handles empty results', () => {
  for (const delta of [1, -1] as const) {
    assert.equal(nextMatchIndex(0, -1, delta), -1);
    assert.equal(nextMatchIndex(1, 0, delta), 0);
    assert.equal(nextMatchIndex(3, -1, delta), delta === 1 ? 0 : 2);
    assert.equal(nextMatchIndex(3, 1, delta), 1 + delta);
  }
  assert.equal(nextMatchIndex(3, 2, 1), 0);
  assert.equal(nextMatchIndex(3, 0, -1), 2);
});

test('Selection drafts validate page and text, normalize line endings and truncate after trimming', () => {
  for (const text of ['', ' \r\n\t']) assert.equal(extractSelectionDraft(text, 1), null);
  for (const page of [0, -1, NaN]) assert.equal(extractSelectionDraft('text', page), null);
  const quote = '字'.repeat(2000);
  assert.deepEqual(extractSelectionDraft(` ${quote}尾`, 1), { page: 1, quote });
  assert.deepEqual(extractSelectionDraft(' abc ', 2, 2), { page: 2, quote: 'ab' });
});

test('Selection comments round-trip through the chat citation parser with the original path and page', () => {
  const draft = extractSelectionDraft(' 甲\r\n乙  ', 4);
  assert.deepEqual(draft, { page: 4, quote: '甲\n乙' });
  for (const path of ['/project/方案 "A" #1.docx', '/project/原文.pdf']) {
    const prompt = documentCommentPrompt({ ...draft, path, comment: '核对' });
    const citations: MessageDirective[] = [];
    walkTokens(lexMessage(prompt), token => { if (token.type === 'message-directive') citations.push(token as MessageDirective); });
    assert.equal(citations.length, 1);
    assert.equal(citations[0].name, 'codex-file-citation');
    const file = citationFile(citations[0].attributes, '/project');
    assert.equal(file?.path, path);
    assert.deepEqual(file?.artifact?.target, { artifactKind: 'document', pageNumber: 4 });
  }
});
