export function streamingClock() {
  let now = 0, nextId = 0, framesPaused = false;
  const pending = new Map();
  const schedule = (callback, delay, frame = false) => {
    const id = ++nextId; pending.set(id, { callback, at: now + delay, frame }); return id;
  };
  return {
    runtime: {
      performance: { now: () => now },
      setTimeout: (callback, delay) => schedule(callback, delay),
      clearTimeout: id => pending.delete(id),
      requestAnimationFrame: callback => schedule(callback, 16, true),
      cancelAnimationFrame: id => pending.delete(id),
    },
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const next = [...pending].filter(([, task]) => task.at <= end && (!task.frame || !framesPaused)).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        const [id, task] = next;
        now = Math.max(now, task.at); pending.delete(id); task.callback(now);
      }
      now = end;
    },
    pauseFrames: value => { framesPaused = value; },
    get pending() { return pending.size; },
  };
}
