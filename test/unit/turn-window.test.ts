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

test('initialTurnWindow mounts only the latest initialSize turns for long conversations', () => {
  const shortWin = initialTurnWindow(5);
  assert.deepEqual(shortWin, { start: 0, end: 5, pinnedToTail: true });
  assert.deepEqual(turnWindowBounds(shortWin, 5), {
    start: 0, end: 5, hasEarlier: false, hasLater: false, isAtLatest: true,
  });

  const longWin = initialTurnWindow(36);
  assert.deepEqual(longWin, { start: 24, end: 36, pinnedToTail: true });
  assert.deepEqual(turnWindowBounds(longWin, 36), {
    start: 24, end: 36, hasEarlier: true, hasLater: false, isAtLatest: true,
  });
});

test('shiftTurnWindowEarlier and shiftTurnWindowLater maintain a hard maxSize DOM bound in both directions', () => {
  const cfg = DEFAULT_TURN_WINDOW_CONFIG; // initial=12, step=10, max=28
  const total = 100;
  let win = initialTurnWindow(total, cfg); // [88, 100)

  // Shift earlier repeatedly all the way to index 0; mounted span must NEVER exceed maxSize (28)
  for (let i = 0; i < 15; i++) {
    const res = shiftTurnWindowEarlier(win, total, cfg);
    win = res.state;
    assert.ok(win.end - win.start <= cfg.maxSize, `span ${win.end - win.start} exceeded maxSize`);
    if (win.start === 0) break;
  }
  assert.equal(win.start, 0);
  assert.equal(win.end, cfg.maxSize);
  assert.equal(win.pinnedToTail, false);

  // Shift later repeatedly back to live tail; mounted span must NEVER exceed maxSize (28)
  for (let i = 0; i < 15; i++) {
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
  const cfg = { initialSize: 12, stepSize: 10, maxSize: 28 };
  // Suppose we initially loaded turns t21..t40 (20 turns), scrolled up to start=0 ([0, 20))
  const prev = ids(20).map((_, i) => `t${i + 21}`);
  let win = { start: 0, end: 20, pinnedToTail: true };

  // Remote loadEarlier prepends t1..t20 -> total 40 turns
  const next = ids(40).map((_, i) => `t${i + 1}`);
  win = reconcileTurnWindow(win, prev, next, cfg);

  // Should reveal 10 of the newly prepended turns (start = 20 - 10 = 10) and trim end to 10 + 28 = 38!
  assert.equal(win.start, 10);
  assert.equal(win.end, 38);
  assert.equal(win.end - win.start, 28);
  assert.equal(win.pinnedToTail, false);
});

test('reconcileTurnWindow keeps pinned tail advancing with bounded head trim, and freezes unpinned history reads', () => {
  const cfg = { initialSize: 12, stepSize: 10, maxSize: 28 };
  const base = ids(28);
  const pinned = { start: 0, end: 28, pinnedToTail: true };
  const grown = ids(31);

  const afterPinned = reconcileTurnWindow(pinned, base, grown, cfg);
  assert.deepEqual(afterPinned, { start: 3, end: 31, pinnedToTail: true });

  // Unpinned user reading turns [2, 14) must not jump when new live turns arrive at the tail
  const unpinned = { start: 2, end: 14, pinnedToTail: false };
  const afterUnpinned = reconcileTurnWindow(unpinned, base, grown, cfg);
  assert.deepEqual(afterUnpinned, { start: 2, end: 14, pinnedToTail: false });
});

test('jumpTurnWindowToIndex centers around target and jumpTurnWindowToLatest returns to live tail', () => {
  const cfg = { initialSize: 12, stepSize: 10, maxSize: 28 };

  // Jump near beginning
  assert.deepEqual(jumpTurnWindowToIndex(1, 50, cfg), { start: 0, end: 12, pinnedToTail: false });
  // Jump to middle
  assert.deepEqual(jumpTurnWindowToIndex(25, 50, cfg), { start: 19, end: 31, pinnedToTail: false });
  // Jump near end
  assert.deepEqual(jumpTurnWindowToIndex(48, 50, cfg), { start: 38, end: 50, pinnedToTail: true });
  // Jump to latest
  assert.deepEqual(jumpTurnWindowToLatest(50, cfg), { start: 38, end: 50, pinnedToTail: true });
});
