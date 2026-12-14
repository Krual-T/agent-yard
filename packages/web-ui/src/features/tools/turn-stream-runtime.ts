import { TurnStream, type FrameScheduler, type StreamMessage } from '@agent-yard/agent-core';
import { hostClient } from '../../platform/host-transport-browser.ts';

type BrowserTarget = Window & { requestAnimationFrame?: typeof requestAnimationFrame; cancelAnimationFrame?: typeof cancelAnimationFrame };
export function schedulerFor(target: BrowserTarget): FrameScheduler {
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
  const subscribeFromWindow = (receive: (message: StreamMessage) => void) => {
    const listener = (event: MessageEvent) => receive({ source: event.source, origin: event.origin, data: event.data });
    target.addEventListener('message', listener);
    return () => target.removeEventListener('message', listener);
  };
  // HostClient already scopes events to its own socket. Only window messages need origin checks.
  const direct = typeof document !== 'undefined' && target === window;
  const subscribe = direct
    ? (receive: (message: StreamMessage) => void) => hostClient.subscribe(message => receive({ data: message }))
    : subscribeFromWindow;
  const origin = typeof location === 'undefined' ? undefined : location.origin;
  stream.connect(subscribe, schedulerFor(target), direct ? undefined : target, direct ? undefined : origin);
}
