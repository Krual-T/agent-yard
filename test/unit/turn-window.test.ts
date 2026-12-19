import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TURN_WINDOW_CONFIG,
  initialTurnWindow,
  jumpTurnWindowToIndex,
  jumpTurnWindowToLatest,
  reconcileTurnWindow,
  shiftTurnWindowEarlier,
  shiftTurnWindowLater,
  turnWindowBounds,
} from '@agent-yard/agent-core';

const ids = (count: number, prefix = 't') => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

test('initialTurnWindow mounts only the latest initialSize (3) turns for long conversations', () => {
  assert.deepEqual(DEFAULT_TURN_WINDOW_CONFIG, { initialSize: 3, stepSize: 2, maxSize: 8 });

  const shortWin = initialTurnWindow(2);
  assert.deepEqual(shortWin, { start: 0, end: 2, pinnedToTail: true });
  assert.deepEqual(turnWindowBounds(shortWin, 2), {
    start: 0, end: 2, hasEarlier: false, hasLater: false, isAtLatest: true,
  });

  const fiveWin = initialTurnWindow(5);
  assert.deepEqual(fiveWin, { start: 2, end: 5, pinnedToTail: true });
  assert.deepEqual(turnWindowBounds(fiveWin, 5), {
    start: 2, end: 5, hasEarlier: true, hasLater: false, isAtLatest: true,
  });

  const longWin = initialTurnWindow(36);
  assert.deepEqual(longWin, { start: 33, end: 36, pinnedToTail: true });
  assert.deepEqual(turnWindowBounds(longWin, 36), {
    start: 33, end: 36, hasEarlier: true, hasLater: false, isAtLatest: true,
  });
});

test('shiftTurnWindowEarlier and shiftTurnWindowLater step by +2 and maintain a hard maxSize (8) DOM bound in both directions', () => {
  const cfg = DEFAULT_TURN_WINDOW_CONFIG; // initial=3, step=2, max=8
  const total = 30;
  let win = initialTurnWindow(total, cfg); // [27, 30) -> 3 turns

  // First few earlier shifts grow 3 -> 5 -> 7 -> 8 (tail trims by 1), then slide by 2 at cap 8
  const observedSpans: number[] = [win.end - win.start];
  for (let i = 0; i < 4; i++) {
    const res = shiftTurnWindowEarlier(win, total, cfg);
    win = res.state;
    observedSpans.push(win.end - win.start);
  }
  assert.deepEqual(observedSpans, [3, 5, 7, 8, 8]);
  assert.deepEqual(win, { start: 19, end: 27, pinnedToTail: false });

  // Shift earlier repeatedly all the way to index 0; mounted span must NEVER exceed maxSize (8)
  for (let i = 0; i < total; i++) {
    const res = shiftTurnWindowEarlier(win, total, cfg);
    win = res.state;
    assert.ok(win.end - win.start <= cfg.maxSize, `span ${win.end - win.start} exceeded maxSize`);
    if (win.start === 0) break;
  }
  assert.equal(win.start, 0);
  assert.equal(win.end, cfg.maxSize);
  assert.equal(win.pinnedToTail, false);

  // Shift later repeatedly back to live tail; mounted span must NEVER exceed maxSize (8)
  for (let i = 0; i < total; i++) {
    const res = shiftTurnWindowLater(win, total, cfg);
    win = res.state;
    assert.ok(win.end - win.start <= cfg.maxSize, `span ${win.end - win.start} exceeded maxSize`);
    if (win.end === total) break;
  }
  assert.equal(win.end, total);
  assert.equal(win.start, total - cfg.maxSize);
  assert.equal(win.pinnedToTail, true);
});

test('reconcileTurnWindow handles remote prepended Codex pages and trims tail to stay <= maxSize', () => {
  const cfg = DEFAULT_TURN_WINDOW_CONFIG; // initial=3, step=2, max=8
  // Suppose we initially loaded turns t11..t18 (8 turns), scrolled up to start=0 ([0, 8))
  const prev = ids(8).map((_, i) => `t${i + 11}`);
  let win = { start: 0, end: 8, pinnedToTail: true };

  // Remote loadEarlier prepends t1..t10 -> total 18 turns
  const next = ids(18).map((_, i) => `t${i + 1}`);
  win = reconcileTurnWindow(win, prev, next, cfg);

  // Should reveal 2 of the newly prepended turns (start = 10 - 2 = 8) and trim end to 8 + 8 = 16!
  assert.equal(win.start, 8);
  assert.equal(win.end, 16);
  assert.equal(win.end - win.start, 8);
  assert.equal(win.pinnedToTail, false);
});

test('reconcileTurnWindow keeps pinned tail advancing with bounded head trim, and freezes unpinned history reads', () => {
  const cfg = DEFAULT_TURN_WINDOW_CONFIG; // initial=3, step=2, max=8
  const base = ids(8);
  const pinned = { start: 0, end: 8, pinnedToTail: true };
  const grown = ids(11);

  const afterPinned = reconcileTurnWindow(pinned, base, grown, cfg);
  assert.deepEqual(afterPinned, { start: 3, end: 11, pinnedToTail: true });

  // Unpinned user reading turns [1, 5) must not jump when new live turns arrive at the tail
  const unpinned = { start: 1, end: 5, pinnedToTail: false };
  const afterUnpinned = reconcileTurnWindow(unpinned, base, grown, cfg);
  assert.deepEqual(afterUnpinned, { start: 1, end: 5, pinnedToTail: false });
});

test('jumpTurnWindowToIndex centers around target and jumpTurnWindowToLatest returns to live tail', () => {
  const cfg = DEFAULT_TURN_WINDOW_CONFIG; // initial=3, step=2, max=8

  // Jump near beginning
  assert.deepEqual(jumpTurnWindowToIndex(0, 20, cfg), { start: 0, end: 3, pinnedToTail: false });
  // Jump to middle (half = 1 -> [9, 12))
  assert.deepEqual(jumpTurnWindowToIndex(10, 20, cfg), { start: 9, end: 12, pinnedToTail: false });
  // Jump near end
  assert.deepEqual(jumpTurnWindowToIndex(19, 20, cfg), { start: 17, end: 20, pinnedToTail: true });
  // Jump to latest
  assert.deepEqual(jumpTurnWindowToLatest(20, cfg), { start: 17, end: 20, pinnedToTail: true });
});
