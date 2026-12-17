import { record, type AppServerTurn } from '@agent-yard/protocol';
import type { AppServerEventEnvelope } from './app-server-event-model.ts';

type Delivery = AppServerEventEnvelope;
const agent = 'item/agentMessage/delta';
const command = 'item/commandExecution/outputDelta';
const key = (turn: unknown, id: unknown) => JSON.stringify([turn, id]);

/** A single thread's resume window. Keep wire order even when several tools
 * and messages interleave. Only compare text against the newly read snapshot. */
export class ResumeBuffer {
  private readonly events: Delivery[] = [];

  push(event: Delivery) { this.events.push(event); }

  replay(history: readonly AppServerTurn[], deliver: (event: Delivery) => void) {
    const saved = new Map<string, string>();
    for (const turn of history) for (const item of turn.items) {
      const text = item.type === 'agentMessage' ? item.text :
        item.type === 'commandExecution' ? item.aggregatedOutput : undefined;
      if (typeof text === 'string') saved.set(key(turn.id, item.id), text);
    }
    const completed = new Set<string>();
    const chunks = new Map<string, string[]>();
    const resolved = new Set<unknown>();
    for (const event of this.events) {
      const p = record(event.params), item = record(p.item);
      if (event.method === 'serverRequest/resolved') resolved.add(p.requestId);
      if (event.method === 'item/completed' && item.type === 'agentMessage') completed.add(key(p.turnId, item.id));
      if ((event.method === agent || event.method === command) && typeof p.delta === 'string') {
        const id = key(p.turnId, p.itemId);
        const parts = chunks.get(id) ?? [];
        parts.push(p.delta);
        chunks.set(id, parts);
      }
    }
    const covered = new Set<string>();
    for (const [id, parts] of chunks) {
      if (saved.get(id)?.endsWith(parts.join(''))) covered.add(id);
    }
    for (const event of this.events) {
      if (event.source === 'request' && resolved.has(event.id)) continue;
      const p = record(event.params);
      if (event.method === agent || event.method === command) {
        const id = key(p.turnId, p.itemId);
        if (covered.has(id) || (event.method === agent && completed.has(id))) continue;
      }
      deliver(event);
    }
  }
}
