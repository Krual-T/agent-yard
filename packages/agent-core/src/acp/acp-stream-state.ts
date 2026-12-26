import type { AcpTranscriptEvent } from './acp-types.ts';

export interface AcpStreamCursorState {
  initialized: boolean;
  appliedSeq: number;
  running: boolean;
  liveEvents: readonly AcpTranscriptEvent[];
}

export function shouldAcceptAcpViewSnapshot(
  state: AcpStreamCursorState,
  incoming: { eventSeq: number; running: boolean; liveEvents: readonly AcpTranscriptEvent[] },
  options?: { isReconnect?: boolean; forceReplace?: boolean },
): boolean {
  if (options?.forceReplace === true && !incoming.running) return true;
  if (!state.initialized) return true;
  if (incoming.eventSeq < state.appliedSeq) return false;
  if (incoming.eventSeq === state.appliedSeq && state.running && !incoming.running &&
      state.liveEvents.length > 0 && incoming.liveEvents.length === 0) return false;
  return true;
}

export function mergeAcpLiveEvent(
  liveEvents: readonly AcpTranscriptEvent[],
  event: AcpTranscriptEvent,
): AcpTranscriptEvent[] {
  if ((event.kind === 'user_message' || event.kind === 'error') && typeof event.id === 'string' && event.id.length > 0 &&
      liveEvents.some(existing => existing.kind === event.kind && 'id' in existing && existing.id === event.id)) {
    // This function never mutates its input; preserve identity for duplicate deliveries.
    return liveEvents as AcpTranscriptEvent[];
  }
  return [...liveEvents, event];
}
