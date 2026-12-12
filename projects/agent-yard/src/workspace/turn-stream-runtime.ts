import { TurnStream, type FrameScheduler, type StreamMessage } from '@agent-yard/agent-core';

type BrowserTarget = Window & { requestAnimationFrame?: typeof requestAnimationFrame; cancelAnimationFrame?: typeof cancelAnimationFrame };
function schedulerFor(target: BrowserTarget): FrameScheduler {
  return {
  schedule(callback) {
    if (typeof target.requestAnimationFrame === 'function') {
      const frame = target.requestAnimationFrame(callback);
      return () => target.cancelAnimationFrame?.(frame);
    }
    let active = true;
    Promise.resolve().then(() => { if (active) callback(); });
    return () => { active = false; };
  },
  };
}

export function connectTurnStream(stream: TurnStream, target: BrowserTarget = window) {
  const subscribe = (receive: (message: StreamMessage) => void) => {
    const listener = (event: MessageEvent) => receive({ source: event.source, origin: event.origin, data: event.data });
    target.addEventListener('message', listener);
    return () => target.removeEventListener('message', listener);
  };
  const origin = typeof location === 'undefined' ? undefined : location.origin;
  stream.connect(subscribe, schedulerFor(target), target, origin);
}
