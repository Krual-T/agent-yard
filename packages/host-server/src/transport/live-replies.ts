import { record } from '@agent-yard/protocol';

// The daemon omits unfinished agent text from thread/items/list. Only cache
// streams seen from item/started, and never concatenate different subscribers.
export class LiveReplies {
  private readonly active = new Map<string, { source: symbol; item: Record<string, unknown>; text: string }>();

  observe(source: symbol, host: string, method: string, params: unknown) {
    const p = record(params);
    if (typeof p.threadId !== 'string') return;
    const key = JSON.stringify([host, p.threadId]);
    const item = record(p.item);
    if (method === 'item/started' && item.type === 'agentMessage') {
      if (this.active.get(key)?.item.id === item.id) return;
      this.active.set(key, { source, item: { ...item, turnId: p.turnId }, text: String(item.text ?? '') });
      if (this.active.size > 64) this.active.delete(this.active.keys().next().value!);
      return;
    }
    const entry = this.active.get(key);
    if (!entry) return;
    if (method === 'turn/completed' && record(p.turn).id === entry.item.turnId ||
        method === 'item/completed' && item.id === entry.item.id || method === 'thread/deleted') this.active.delete(key);
    if (source === entry.source && method === 'item/agentMessage/delta' && p.itemId === entry.item.id &&
        p.turnId === entry.item.turnId && typeof p.delta === 'string') {
      entry.text += p.delta;
      if (entry.text.length > 1024 * 1024) this.active.delete(key);
    }
  }

  append(host: string, params: Record<string, unknown>, result: unknown) {
    const page = record(result);
    const entry = this.active.get(JSON.stringify([host, params.threadId]));
    if (!entry || entry.item.turnId !== params.turnId || page.nextCursor || params.sortDirection !== 'asc' || !Array.isArray(page.data)) return;
    const { turnId, ...item } = entry.item;
    if (!page.data.some(row => record(record(row).item).id === item.id)) page.data.push({ turnId, item: { ...item, text: entry.text } });
  }
}
