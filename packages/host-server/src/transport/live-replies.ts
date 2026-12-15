import { record } from '@agent-yard/protocol';

// The daemon omits unfinished agent text from thread/items/list. Only cache
// streams seen from item/started. Track each subscriber's position so two
// mirrors of the same output cannot double the text during a handoff.
export class LiveReplies {
  private readonly active = new Map<string, { offsets: Map<symbol, number>; item: Record<string, unknown>; text: string }>();

  // A resumed subscriber may overlap its predecessor before the old
  // socket reports close. Record the common prefix at subscription time.
  resume(source: symbol, host: string, threadId: string) {
    const entry = this.active.get(JSON.stringify([host, threadId]));
    if (entry && !entry.offsets.has(source)) entry.offsets.set(source, entry.text.length);
  }

  detach(source: symbol) {
    for (const entry of this.active.values()) entry.offsets.delete(source);
  }

  observe(source: symbol, host: string, method: string, params: unknown) {
    const p = record(params);
    if (typeof p.threadId !== 'string') return;
    const key = JSON.stringify([host, p.threadId]);
    const item = record(p.item);
    const entry = this.active.get(key);
    if (method === 'item/started' && item.type === 'agentMessage') {
      const text = String(item.text ?? '');
      if (entry && entry.item.id === item.id && entry.item.turnId === p.turnId) {
        if (!entry.offsets.has(source)) entry.offsets.set(source, text.length);
        if (text.startsWith(entry.text)) entry.text = text;
        return;
      }
      this.active.set(key, { offsets: new Map([[source, text.length]]), item: { ...item, turnId: p.turnId }, text });
      if (this.active.size > 64) this.active.delete(this.active.keys().next().value!);
      return;
    }
    if (!entry) return;
    if (method === 'turn/completed' && record(p.turn).id === entry.item.turnId ||
        method === 'item/completed' && p.turnId === entry.item.turnId && item.id === entry.item.id ||
        method === 'thread/deleted' || method === 'thread/reverted') {
      this.active.delete(key);
      return;
    }
    if (method === 'item/agentMessage/delta' && p.itemId === entry.item.id &&
        p.turnId === entry.item.turnId && typeof p.delta === 'string') {
      // A subscription made mid-item gets only future deltas, without a
      // start record. Let it continue after the previous source detaches.
      if (!entry.offsets.has(source) && entry.offsets.size) return;
      const offset = entry.offsets.get(source) ?? entry.text.length;
      const overlap = Math.min(entry.text.length - offset, p.delta.length);
      if (!entry.text.startsWith(p.delta.slice(0, overlap), offset)) return;
      entry.offsets.set(source, offset + p.delta.length);
      entry.text += p.delta.slice(overlap);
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
