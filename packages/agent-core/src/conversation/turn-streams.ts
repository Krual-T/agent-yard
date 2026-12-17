import { record } from '@agent-yard/protocol';
import { readAppServerEvent } from './app-server-event-model.ts';
import { TurnStream, type FrameScheduler } from './turn-stream.ts';

/** One per host. A hidden tab can keep its handle after subscription eviction,
 * but only resident streams receive events. Never retain a view or its DOM. */
export class TurnStreams {
  private readonly handles = new Map<string, WeakRef<TurnStream>>();
  private readonly resident = new Map<string, TurnStream>();
  private readonly hostId: string;
  private readonly scheduler: FrameScheduler;

  constructor(hostId: string, scheduler: FrameScheduler) {
    this.hostId = hostId;
    this.scheduler = scheduler;
  }

  get(id: string) {
    const existing = this.handles.get(id)?.deref();
    if (existing) return existing;
    for (const [key, ref] of this.handles) if (!ref.deref()) this.handles.delete(key);
    const stream = new TurnStream(id, this.hostId);
    this.handles.set(id, new WeakRef(stream));
    return stream;
  }

  attach(id: string) {
    const stream = this.get(id);
    this.resident.set(id, stream);
    stream.connect(undefined, this.scheduler);
    return stream;
  }

  evict(id: string) {
    this.resident.get(id)?.disconnect();
    this.resident.delete(id);
  }

  deliver(message: unknown) {
    const raw = record(message);
    if (raw.hostId !== this.hostId) return;
    if (raw.type === 'codex-app-server-connection-changed') {
      for (const stream of this.resident.values()) stream.receive({ data: raw });
      return;
    }
    const event = readAppServerEvent(raw);
    const threadId = event?.params.threadId;
    if (typeof threadId === 'string') this.resident.get(threadId)?.receive({ data: raw });
  }
}
