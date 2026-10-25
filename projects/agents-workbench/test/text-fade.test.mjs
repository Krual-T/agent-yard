import test from 'node:test';
import assert from 'node:assert/strict';
import { splitText, assignSegmentKeys, createFadeTimeline, bindFadeSegment } from '../public/text-fade.mjs';

test('word segments retain punctuation, whitespace, emoji and Unicode exactly', () => {
  assert.deepEqual(splitText('Hello, world! 42.'), ['Hello, ', 'world! ', '42.']);
  assert.deepEqual(splitText('(hello)'), ['(', 'hello)']);
  assert.deepEqual(splitText(''), []);
  for (const text of ['  \n\t', '中文 👋 正文。', '👨‍👩‍👧‍👦 family', '👋🏽', 'العربية والنص', 'ภาษาไทย', 'e\u0301 et café', '\u202f中文\u00a0']) {
    for (const segmenter of [null, new Intl.Segmenter(undefined, { granularity: 'word' })]) {
      const parts = splitText(text, segmenter);
      assert.equal(parts.join(''), text);
      assert.ok(parts.every(part => part.length > 0));
    }
  }
  assert.deepEqual(splitText('中文没有空格', null), ['中文没有空格']);
});

test('growing words and moved duplicates retain one stable key each', () => {
  const state = { nextSegmentId: 0, previousSegments: [] };
  const first = assignSegmentKeys(['A', 'same', 'B', 'same'], state);
  const next = assignSegmentKeys(['New', 'A', 'same', 'Better', 'same'], state);
  assert.equal(next[1], first[0]);
  assert.equal(next[2], first[1]); assert.equal(next[4], first[3]);
  assert.equal(new Set(next).size, next.length);
  const grown = assignSegmentKeys(['New text', 'A', 'same', 'Better', 'same'], state);
  assert.equal(grown[0], next[0]);
  const rewritten = assignSegmentKeys(['Entirely new'], state);
  assert.ok(!next.includes(rewritten[0]));
});

test('a remounted segment resumes its timeline rather than replaying from zero', () => {
  const timeline = createFadeTimeline();
  const element = () => ({ style: { values: [], setProperty(...args) { this.values.push(args); } } });
  const first = element(), second = element(), remount = element();
  bindFadeSegment(first, 'a', timeline, { now: 100, delay: 16, maxDelay: 96 });
  bindFadeSegment(second, 'b', timeline, { now: 100, delay: 16, maxDelay: 96 });
  assert.deepEqual(first.style.values, [['--fade-delay', '0ms']]);
  assert.deepEqual(second.style.values, [['--fade-delay', '16ms']]);
  bindFadeSegment(first, 'a', timeline, { now: 200 });
  assert.equal(first.style.values.length, 1);
  bindFadeSegment(remount, 'a', timeline, { now: 350 });
  assert.deepEqual(remount.style.values, [['--fade-delay', '-250ms']]);
  assert.equal(timeline.startAtMsByKey.get('a'), 100);
  assert.equal(timeline.delayMsByKey.get('a'), 0);
});

test('ordinary streaming text has no stagger, and reveal delay stays capped', () => {
  for (const delay of [0, 16]) {
    const timeline = createFadeTimeline(), offsets = [];
    for (let index = 0; index < 12; index++) {
      bindFadeSegment({ style: { setProperty: (_, value) => offsets.push(parseInt(value)) } }, `s${index}`, timeline,
        { now: 100, delay, maxDelay: 96 });
    }
    assert.deepEqual(offsets, delay ? [0, 16, 32, 48, 64, 80, 96, 96, 96, 96, 96, 96] : Array(12).fill(0));
  }
});
