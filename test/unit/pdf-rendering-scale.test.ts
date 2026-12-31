import assert from 'node:assert/strict';
import test from 'node:test';
import { pdfAssetPath } from '../../packages/host-server/src/server.ts';
import { pdfOutputScale } from '../../packages/web-ui/src/features/documents/pdf-interactions.ts';

test('PDF rasterization preserves fractional DPR until the scale or pixel budget is exhausted', () => {
  for (const [dpr, expected] of [[1, 1], [2.5, 2.5], [5, 4], [NaN, 1], [Infinity, 1], [0, 1], [-2, 1]])
    assert.equal(pdfOutputScale(800, 1000, dpr), expected, `DPR ${dpr}`);
  assert.equal(pdfOutputScale(3200, 3200, 3), 1.25);
  assert.equal(pdfOutputScale(8000, 8000, 3), 0.5);
});

test('PDF assets accept only single filenames with a supported extension under their own directory', () => {
  for (const path of ['cmaps/Adobe-GB1-UCS2.bcmap', 'standard_fonts/FoxitSerif.pfb', 'standard_fonts/LiberationSans-Bold.ttf',
    'standard_fonts/Font_2.0.OTF', 'standard_fonts/Test.bcmap']) assert.ok(pdfAssetPath.test('/source-pdf/' + path), path);
  for (const path of ['cmaps/../private.bcmap', 'cmaps/%2e%2e%2fprivate.bcmap', 'standard_fonts/..\\private.ttf',
    'cmaps/font.ttf', 'cmaps/a.bcmap.js', 'standard_fonts/a.woff', 'other/a.pfb', 'standard_fonts/sub/a.pfb'])
    assert.equal(pdfAssetPath.test('/source-pdf/' + path), false, path);
  assert.equal(pdfAssetPath.test('/other/source-pdf/cmaps/a.bcmap'), false);
});
