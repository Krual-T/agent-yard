import { record } from './protocol.ts';
import type { ObjectValue } from './protocol.ts';

export const sectionAtom = 'sidebar-custom-sections-v3';
const preferencesKey = 'yard-sidebar-section-preferences-v1';
const legacyKey = 'codex:persisted-atom:' + sectionAtom;
interface Section { id: string; name: string; itemKeys: string[]; hostSectionIds?: Record<string, string> }
interface Shape { sections: Section[]; collapsedSectionIds: string[]; sectionOrder: string[]; threadHostIds?: Record<string, string>;
  appServerMigratedHostIds?: string[]; appServerLegacySectionIds?: string[] }
interface Link { id: string; hostSectionIds: Record<string, string>; mixedItemKeys: string[] }
interface Preferences { links: Link[]; collapsedSectionIds: string[]; sectionOrder: string[] }
interface NativeSection { id: string; name: string; appearance: unknown; threadIds: string[] }
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
const threadId = (key: string) => key.startsWith('codex:thread:local:') ? key.slice('codex:thread:local:'.length) : null;
function shape(value: unknown): Shape {
  const item = record(value);
  return { sections: (Array.isArray(item.sections) ? item.sections : []).flatMap(value => {
    const section = record(value);
    return typeof section.id === 'string' && typeof section.name === 'string' ? [{ id: section.id, name: section.name,
      itemKeys: strings(section.itemKeys), hostSectionIds: record(section.hostSectionIds) as Record<string, string> }] : [];
  }), collapsedSectionIds: strings(item.collapsedSectionIds), sectionOrder: strings(item.sectionOrder),
  threadHostIds: record(item.threadHostIds) as Record<string, string> };
}

/** Thread groups live on each app-server. Only grouping across hosts, mixed
 * navigation items and display preferences need a browser storage contract. */
export class BrowserSidebarSections {
  private current: Record<string, Shape> = {};
  private preferences: Record<string, Preferences>;
  private legacy: Record<string, unknown>;
  private snapshots = new Map<string, NativeSection[]>();
  private pending: Promise<unknown> = Promise.resolve();
  private storage: StorageLike;
  private request: (params: ObjectValue) => Promise<unknown>;
  private hosts: () => string[];
  constructor(storage: StorageLike, request: (params: ObjectValue) => Promise<unknown>, hosts: () => string[]) {
    this.storage = storage; this.request = request; this.hosts = hosts;
    this.preferences = record(this.read(preferencesKey)) as Record<string, Preferences>;
    this.legacy = { ...record(this.read(legacyKey)), ...record(record(this.read('native-atoms'))[sectionAtom]) };
    this.current = Object.fromEntries(Object.entries(this.legacy).map(([account, value]) => [account, shape(value)]));
  }
  private read(key: string): unknown { try { return JSON.parse(this.storage.getItem(key) || '{}'); } catch { return {}; } }
  value() { return structuredClone(this.current); }
  private enqueue<T>(action: () => Promise<T>): Promise<T> {
    const task = this.pending.catch(() => {}).then(action); this.pending = task; return task;
  }
  load(): Promise<Record<string, Shape>> { return this.enqueue(() => this.hydrate()); }
  private async hydrate() {
    const accounts = new Set([...Object.keys(this.preferences), ...Object.keys(this.legacy), ...Object.keys(this.current)]);
    // Shared initial projection; the renderer selects account preferences once
    // its account identity is available.
    if (!accounts.size) accounts.add('');
    const hosts = [...new Set(this.hosts())];
    for (const hostId of hosts) {
      const desired = [...accounts].flatMap(account => {
        const old = shape(this.legacy[account]);
        if (strings(record(this.legacy[account]).appServerMigratedHostIds).includes(hostId)) return [];
        return old.sections.flatMap(section => {
          const owners = section.itemKeys.flatMap(key => { const id = threadId(key); return id ? [old.threadHostIds?.[id] ?? 'local'] : []; });
          const owns = owners.includes(hostId) || Object.hasOwn(section.hostSectionIds ?? {}, hostId) || !owners.length && hostId === 'local';
          return owns ? [{ id: section.hostSectionIds?.[hostId] ?? section.id, name: section.name, appearance: null,
            threadIds: section.itemKeys.flatMap(key => { const id = threadId(key); return id && (old.threadHostIds?.[id] ?? 'local') === hostId ? [id] : []; }) }] : [];
        });
      });
      // Backend snapshots always override an imported name/member projection.
      if (desired.length) {
        const result = record(await this.request({ hostId, operation: 'merge', sections: [...new Map(desired.map(s => [s.id, s])).values()] }));
        const mappings = record(result.sectionIds);
        for (const account of accounts) {
          const old = shape(this.legacy[account]);
          if (!Object.hasOwn(this.legacy, account)) continue;
          for (const section of old.sections) {
            const id = section.hostSectionIds?.[hostId] ?? section.id;
            if (typeof mappings[id] === 'string') section.hostSectionIds = { ...section.hostSectionIds, [hostId]: mappings[id] };
          }
          this.legacy[account] = { ...old, appServerMigratedHostIds: [...new Set([
            ...strings(record(this.legacy[account]).appServerMigratedHostIds), hostId])] };
        }
      }
      const snapshot = record(await this.request({ hostId, operation: 'snapshot' }));
      this.snapshots.set(hostId, snapshot.sections as NativeSection[]);
    }
    for (const account of accounts) {
      const old = shape(this.legacy[account]), prefs = this.preferences[account];
      const links: Link[] = structuredClone(prefs?.links ?? old.sections.map(section => ({ id: section.id,
        hostSectionIds: section.hostSectionIds ?? {}, mixedItemKeys: section.itemKeys.filter(key => threadId(key) === null) })));
      // Import can finish independently on each connected host.
      for (const section of old.sections) {
        let link = links.find(link => link.id === section.id);
        if (!link) { link = { id: section.id, hostSectionIds: {}, mixedItemKeys: section.itemKeys.filter(key => threadId(key) === null) }; links.push(link); }
        Object.assign(link.hostSectionIds, section.hostSectionIds);
      }
      const sections: Section[] = [];
      const threadHosts: Record<string, string> = {};
      for (const [hostId, native] of this.snapshots) for (const section of native) {
        let link = links.find(link => link.hostSectionIds[hostId] === section.id);
        if (!link) { link = { id: section.id, hostSectionIds: { [hostId]: section.id }, mixedItemKeys: [] }; links.push(link); }
        let projected = sections.find(value => value.id === link!.id);
        if (!projected) { projected = { id: link.id, name: section.name, hostSectionIds: { ...link.hostSectionIds }, itemKeys: [...link.mixedItemKeys] }; sections.push(projected); }
        projected.itemKeys.push(...section.threadIds.map(id => { threadHosts[id] = hostId; return 'codex:thread:local:' + id; }));
      }
      for (const section of old.sections) {
        const pendingItems = section.itemKeys.filter(key => { const id = threadId(key); return id && !this.snapshots.has(old.threadHostIds?.[id] ?? 'local'); });
        if (!pendingItems.length) continue;
        let projected = sections.find(value => value.id === section.id);
        if (!projected) { projected = { ...section, itemKeys: section.itemKeys.filter(key => threadId(key) === null) }; sections.push(projected); }
        projected.itemKeys.push(...pendingItems);
        for (const key of pendingItems) { const id = threadId(key)!; threadHosts[id] = old.threadHostIds?.[id] ?? 'local'; }
      }
      const visible = new Set(sections.map(section => section.id));
      const order = prefs?.sectionOrder ?? old.sectionOrder;
      const collapsed = prefs?.collapsedSectionIds ?? old.collapsedSectionIds;
      this.current[account] = { sections, collapsedSectionIds: collapsed.filter(id => visible.has(id)),
        sectionOrder: [...order.filter(key => !key.startsWith('custom:') || visible.has(key.slice(7))),
          ...sections.map(s => 'custom:' + s.id).filter(key => !order.includes(key))], threadHostIds: threadHosts,
        appServerMigratedHostIds: [...this.snapshots.keys()], appServerLegacySectionIds: [] };
      this.preferences[account] = { links: links.filter(link => visible.has(link.id)),
        collapsedSectionIds: this.current[account].collapsedSectionIds, sectionOrder: this.current[account].sectionOrder };
      // Leave unreachable hosts as migration input. Reconnect retries them.
      if (old.sections.every(section => section.itemKeys.every(key => { const id = threadId(key); return !id || this.snapshots.has(old.threadHostIds?.[id] ?? 'local'); }) &&
        Object.keys(section.hostSectionIds ?? {}).every(host => this.snapshots.has(host)))) delete this.legacy[account];
    }
    this.save();
    return this.value();
  }
  replace(value: unknown): Promise<Record<string, Shape>> {
    return this.enqueue(async () => {
      const next = Object.fromEntries(Object.entries(record(value)).map(([account, value]) => [account, shape(value)]));
      for (const [account, wanted] of Object.entries(next)) {
        this.preferences[account] = { links: wanted.sections.map(section => ({ id: section.id,
          hostSectionIds: section.hostSectionIds ?? {}, mixedItemKeys: section.itemKeys.filter(key => threadId(key) === null) })),
          collapsedSectionIds: wanted.collapsedSectionIds, sectionOrder: wanted.sectionOrder };
        // The renderer owns native create/move/rename commands. Retain only a
        // new group's unacknowledged intent until its backend ID arrives.
        const unconfirmed = wanted.sections.filter(section => !Object.keys(section.hostSectionIds ?? {}).length);
        if (unconfirmed.length) this.legacy[account] = { ...wanted, sections: unconfirmed };
        else delete this.legacy[account];
        this.current[account] = wanted;
      }
      this.save();
      return this.value();
    });
  }
  private save() {
    this.storage.setItem(preferencesKey, JSON.stringify(this.preferences));
    const atoms = record(this.read('native-atoms'));
    if (Object.keys(this.legacy).length) atoms[sectionAtom] = this.legacy; else delete atoms[sectionAtom];
    this.storage.setItem('native-atoms', JSON.stringify(atoms));
    this.storage.removeItem(legacyKey);
  }
}
