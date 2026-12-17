import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { activitySprites, searchLensFrames } from '../../packages/web-ui/src/ui/activity-sprites.ts';

function webpSize(path: string) {
  const bytes = readFileSync(path);
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
  assert.equal(bytes.subarray(12, 16).toString(), 'VP8X');
  return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
}

test('activity sprites match the official 26.1212.32238 strips and timings', () => {
  const expected: Record<string, [string, number, number, string, string]> = {
    'code-searching': ['/activity/code-searching.fade018155.webp', 120, 1, '1.2s', '1.2s'],
    'code-thinking': ['/activity/code-thinking.7b4edd406a.webp', 100, 1, '1.66667s', '1.66667s'],
    computer: ['/activity/computer.a9bac71475.webp', 90, 2, '1.5s', '3s'],
    'deep-research': ['/activity/deep-research.9983e01080.webp', 100, 1, '1s', '1s'],
    history: ['/activity/history.5597dcd753.webp', 90, 1, '1.5s', '1.5s'],
    'image-generation': ['/activity/image-generation.cd27d84510.webp', 100, 4, '1s', '4s'],
    'image-scanning': ['/activity/image-scanning.a22d32ccff.webp', 100, 1, '1.66667s', '1.66667s'],
    'internal-knowledge': ['/activity/internal-knowledge.c7b7053610.webp', 120, 1, '1.2s', '1.2s'],
    memory: ['/activity/memory.e803e1f77a.webp', 90, 1, '1.5s', '1.5s'],
    navigate: ['/activity/navigate.7cdafb310a.webp', 90, 1, '1.5s', '1.5s'],
    reading: ['/activity/memory.e803e1f77a.webp', 90, 1, '.6s', '.6s'],
    'web-search': ['/activity/web-search.4a0a14a1ff.webp', 100, 1, '1.66667s', '1.66667s'],
  };
  assert.deepEqual(Object.keys(activitySprites).sort(), Object.keys(expected).sort());
  for (const [icon, spec] of Object.entries(activitySprites)) {
    const [url, columns, rows, rowDuration, loopDuration] = expected[icon]!;
    assert.deepEqual({ url: spec.url, columns: spec.columns, rows: spec.rows, rowDuration: spec.rowDuration, loopDuration: spec.loopDuration },
      { url, columns, rows, rowDuration, loopDuration }, icon);
    const size = webpSize('public' + spec.url);
    assert.deepEqual(size, { width: columns * 64, height: rows * 64 }, icon);
  }
  assert.deepEqual(searchLensFrames, [3.91, 3.83, 3.71, 3.56, 3.37, 3.11, 2.77, 2.32, 1.65, .04]);
});

test('activity glyph CSS carries the official per-icon keyframes', () => {
  const css = readFileSync('packages/web-ui/src/ui/activity-glyph.css', 'utf8');
  for (const name of ['across', 'hold-code-thinking', 'hold-computer', 'hold-image-generation', 'hold-image-scanning', 'hold-memory', 'hold-navigate', 'reading-turn', 'lens-turn']) {
    assert.ok(css.includes(`@keyframes yard-activity-${name}`), name);
  }
  assert.ok(css.includes('animation-delay: -243ms'));
  assert.ok(css.includes('animation: yard-activity-lens-turn .4s steps(10, end) infinite'));
});
