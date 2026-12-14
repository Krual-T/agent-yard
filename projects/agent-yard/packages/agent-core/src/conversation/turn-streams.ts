import { record } from '@agent-yard/protocol';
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

  deliver(message: Record<string, unknown>) {
    if (message.hostId !== this.hostId) return;
    if (message.type === 'codex-app-server-connection-changed') {
      for (const stream of this.resident.values()) stream.receive({ data: message });
      return;
    }
    const params = record(message.type === 'mcp-request' ? record(message.request).params : message.params);
    if (typeof params.threadId === 'string') this.resident.get(params.threadId)?.receive({ data: message });
  }
}
