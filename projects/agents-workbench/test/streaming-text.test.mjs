import test from 'node:test';
import assert from 'node:assert/strict';
import { StreamingText } from '../public/streaming-text.mjs';
import { streamingClock } from './streaming-clock.mjs';

test('restored text is visible immediately and later bursts progressively reveal a source prefix', () => {
  const clock = streamingClock(), stream = new StreamingText('Already visible. ', 'a', true, clock.runtime);
  const source = 'Already visible. ' + 'A new sentence arrives in a burst. '.repeat(4), seen = [];
  stream.subscribe(() => seen.push(stream.getSnapshot().text));
  stream.update(source, 'a', true);
  assert.equal(stream.getSnapshot().text, 'Already visible. ');
  clock.advance(50); assert.equal(stream.getSnapshot().text, 'Already visible. ');
  clock.advance(16); assert.ok(stream.getSnapshot().text.length > 'Already visible. '.length);
  assert.ok(stream.getSnapshot().text.length < source.length);
  clock.advance(10_000);
  assert.equal(stream.getSnapshot().text, source);
  assert.equal(stream.getSnapshot().isComplete, false);
  assert.equal(clock.pending, 0);
  for (let index = 0; index < seen.length; index++) {
    assert.ok(source.startsWith(seen[index]));
    if (index) assert.ok(seen[index].length > seen[index - 1].length);
  }
  stream.dispose();
});

test('irregular arrivals retain every character and completion flushes Unicode and pending Markdown together', () => {
  const clock = streamingClock(), stream = new StreamingText('', 'a', true, clock.runtime);
  let source = '';
  for (const [delay, delta] of [[0, '中文 👋 '], [31, '**正文**'], [123, '\n\n```js\n'], [2, 'const n = 1;'], [78, '\n```\n']]) {
    clock.advance(delay); source += delta; stream.update(source, 'a', true);
    assert.ok(source.startsWith(stream.getSnapshot().text));
  }
  stream.update(source, 'a', false);
  assert.deepEqual(stream.getSnapshot(), { source, streamId: 'a', text: source, isComplete: true });
  assert.equal(clock.pending, 0);
  clock.advance(10_000); assert.equal(stream.getSnapshot().text, source);
});

test('stopping or disabling motion flushes text even while animation frames are suspended', () => {
  const clock = streamingClock(), stream = new StreamingText('Start', 'a', true, clock.runtime);
  clock.pauseFrames(true);
  const source = 'Start ' + 'still generating '.repeat(30);
  stream.update(source, 'a', true); clock.advance(1000);
  assert.equal(stream.getSnapshot().text, 'Start');
  stream.update(source, 'a', false);
  assert.equal(stream.getSnapshot().text, source);
  assert.equal(clock.pending, 0);
  clock.pauseFrames(false); clock.advance(1000);
  assert.equal(stream.getSnapshot().isComplete, true);
});

test('switching streams, rewrites and resuming reset the buffer without replaying an older frame', () => {
  const clock = streamingClock(), stream = new StreamingText('One', 'a', true, clock.runtime);
  stream.update('One ' + 'old text '.repeat(20), 'a', true); clock.advance(50);
  stream.update('Rewritten 🧑‍💻', 'a', true);
  assert.equal(stream.getSnapshot().text, 'Rewritten 🧑‍💻'); assert.equal(clock.pending, 0);
  stream.update('Rewritten 🧑‍💻, more', 'a', true);
  stream.update('A different conversation', 'b', true);
  assert.equal(stream.getSnapshot().streamId, 'b'); assert.equal(clock.pending, 0);
  stream.update('Stopped', 'b', false);
  stream.update('Stopped then resumed', 'b', true);
  assert.equal(stream.getSnapshot().text, 'Stopped then resumed'); assert.equal(clock.pending, 0);
  stream.dispose();
});

test('unsubscribe and disposal release frame and timer callbacks', () => {
  const clock = streamingClock(), stream = new StreamingText('', 'a', true, clock.runtime);
  let updates = 0;
  const unsubscribe = stream.subscribe(() => updates++);
  stream.update('pending text '.repeat(10), 'a', true); clock.advance(66);
  assert.equal(updates, 1);
  unsubscribe(); stream.update('rewritten', 'a', true); assert.equal(updates, 1);
  stream.update('rewritten, pending again', 'a', true); clock.advance(50);
  const latest = stream.getSnapshot(); stream.dispose();
  assert.equal(clock.pending, 0); clock.advance(1000);
  assert.equal(stream.getSnapshot(), latest); assert.equal(updates, 1);
});
