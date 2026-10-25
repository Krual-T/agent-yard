// Adaptive source buffer used by Codex App's StreamingMarkdown (vdd/Jdd).
// The clock is injected so the shipped and Web controllers can be compared.
export class StreamingText {
  listeners = new Set();
  arrivalIntervalFloor = 10;
  rate = 1;
  lastArrival = null;
  lastDrain = null;
  drainCarry = 0;
  frame;
  timeout;
  constructor(source, streamId, active, runtime = globalThis) {
    this.runtime = runtime;
    this.source = source;
    this.streamId = streamId;
    this.isActivelyStreaming = active;
    this.bufferedLength = this.lastTargetLength = source.length;
    this.snapshot = { source, streamId, text: source, isComplete: !active };
  }
  getSnapshot = () => this.snapshot;
  subscribe = listener => { this.listeners.add(listener); return () => this.listeners.delete(listener); };
  update(source, streamId, active, arrivalIntervalFloor = 10) {
    const reset = streamId !== this.streamId || !source.startsWith(this.source) || !this.isActivelyStreaming && active;
    this.source = source; this.streamId = streamId; this.isActivelyStreaming = active;
    this.arrivalIntervalFloor = arrivalIntervalFloor;
    if (reset) {
      this.destroy();
      this.bufferedLength = this.lastTargetLength = source.length;
      this.rate = 1; this.lastArrival = this.lastDrain = null; this.drainCarry = 0;
      this.publish();
    } else if (active) {
      if (this.shouldUpdate()) this.updateBufferedState();
    } else {
      this.destroy(); this.bufferedLength = source.length; this.publish();
    }
  }
  destroy() {
    this.runtime.clearTimeout(this.timeout); this.timeout = undefined;
    if (this.frame != null) this.runtime.cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }
  dispose() { this.destroy(); this.listeners.clear(); }
  shouldUpdate() { return this.bufferedLength < this.source.length || this.snapshot.isComplete !== this.isComplete(); }
  isComplete() { return !this.isActivelyStreaming && this.bufferedLength === this.source.length; }
  updateBufferedState() {
    const now = this.runtime.performance.now() / 1000, added = this.source.length - this.lastTargetLength;
    this.lastTargetLength = this.source.length;
    if (added > 0) {
      if (this.lastArrival != null) {
        const rate = added / Math.max(now - this.lastArrival, this.arrivalIntervalFloor);
        this.rate = Math.max(1, .1 * rate + .9 * this.rate);
      } else this.rate = added;
      this.lastArrival = now;
    }
    const elapsed = this.lastDrain == null ? 0 : now - this.lastDrain;
    this.lastDrain = now;
    const remaining = this.source.length - this.bufferedLength;
    for (let step = 0; step < (elapsed + this.drainCarry) / .05; step++) {
      if (remaining && remaining < this.rate * 1.5) this.rate = (remaining + this.rate * 1.5) / 2;
      if (remaining > this.rate / 1.2) this.rate = (remaining + this.rate / 1.2) / 2;
    }
    this.rate = Math.max(1, this.rate);
    const amount = elapsed * this.rate + this.drainCarry, count = Math.floor(amount);
    this.drainCarry = amount - count;
    if (count >= 1) this.bufferedLength = Math.min(this.bufferedLength + count, this.source.length);
    if (this.bufferedLength === this.source.length) { this.lastDrain = null; this.drainCarry = 0; }
    if (this.snapshot.text.length !== this.bufferedLength || this.snapshot.isComplete !== this.isComplete()) {
      this.frame ??= this.runtime.requestAnimationFrame(() => { this.frame = undefined; this.publish(); });
    }
    this.timeout ??= this.runtime.setTimeout(() => {
      this.timeout = undefined;
      if (this.shouldUpdate()) this.updateBufferedState();
    }, 50);
  }
  publish() {
    const text = this.source.slice(0, this.bufferedLength), isComplete = this.isComplete();
    if (text === this.snapshot.text && this.source === this.snapshot.source && this.streamId === this.snapshot.streamId && isComplete === this.snapshot.isComplete) return;
    this.snapshot = { source: this.source, streamId: this.streamId, text, isComplete };
    for (const listener of this.listeners) listener();
  }
}
