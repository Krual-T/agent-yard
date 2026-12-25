import { chmod, mkdir, rename, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ThreadLineageRef } from '@agent-yard/protocol';

export interface PersistedLineageRecord {
  child: ThreadLineageRef;
  parent: ThreadLineageRef;
}

export interface PersistedLineageFile {
  version: 1;
  records: PersistedLineageRecord[];
}

function normalizeRef(ref: ThreadLineageRef): ThreadLineageRef {
  return {
    id: ref.id.trim(),
    hostId: (ref.hostId || 'local').trim() || 'local',
    engine: ref.engine,
  };
}

function refKey(ref: ThreadLineageRef): string {
  const value = normalizeRef(ref);
  return `${value.engine}:${value.hostId}:${value.id}`;
}

export class ThreadLineageStore {
  private readonly parents = new Map<string, ThreadLineageRef>();
  private readonly children = new Map<string, ThreadLineageRef>();
  private readonly dataDir?: string;
  private loaded = false;
  private dirty = false;

  constructor(dataDir?: string) {
    this.dataDir = dataDir?.trim() || undefined;
  }

  lineageNodeKey(ref: ThreadLineageRef): string {
    return refKey(ref);
  }

  private filePath(): string | undefined {
    return this.dataDir ? join(this.dataDir, 'thread-lineage.json') : undefined;
  }

  private tempPath(): string | undefined {
    const path = this.filePath();
    return path ? `${path}.${process.pid}.tmp` : undefined;
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    const file = this.filePath();
    if (!file) return;
    try {
      const { readFile } = await import('node:fs/promises');
      const parsed = JSON.parse(await readFile(file, 'utf8')) as Partial<PersistedLineageFile>;
      if (!Array.isArray(parsed.records)) return;
      for (const record of parsed.records) {
        if (!record || !record.child || !record.parent) continue;
        const child = normalizeRef(record.child);
        const parent = normalizeRef(record.parent);
        if (!child.id || !parent.id || refKey(child) === refKey(parent)) continue;
        const childKey = refKey(child);
        this.parents.set(childKey, parent);
        this.children.set(childKey, child);
      }
    } catch {
      // A missing or corrupt lineage file should not prevent the host from starting.
    }
  }

  private ensureLoadedSync(): void {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.dataDir) return;
    try {
      // The store is used synchronously by RPC/UI projections. Loading lazily here
      // keeps those projections deterministic while flush remains asynchronous.
      const parsed = JSON.parse(readFileSync(this.filePath()!, 'utf8')) as Partial<PersistedLineageFile>;
      if (!Array.isArray(parsed.records)) return;
      for (const record of parsed.records) {
        if (!record || !record.child || !record.parent) continue;
        const child = normalizeRef(record.child);
        const parent = normalizeRef(record.parent);
        if (!child.id || !parent.id || refKey(child) === refKey(parent)) continue;
        const childKey = refKey(child);
        this.parents.set(childKey, parent);
        this.children.set(childKey, child);
      }
    } catch {
      // Missing/corrupt data is treated as an empty store.
    }
  }

  link(childRef: ThreadLineageRef, parentRef: ThreadLineageRef): void {
    this.ensureLoadedSync();
    const child = normalizeRef(childRef);
    const parent = normalizeRef(parentRef);
    const childKey = refKey(child);
    const parentKey = refKey(parent);
    if (!child.id || !parent.id || childKey === parentKey) {
      throw new Error('Lineage cycle detected');
    }
    const existing = this.parents.get(childKey);
    if (existing && refKey(existing) === parentKey) return;
    if (this.hasAncestor(parent, child)) throw new Error('Lineage cycle detected');
    this.parents.set(childKey, parent);
    this.children.set(childKey, child);
    this.dirty = true;
  }

  parentOf(childRef: ThreadLineageRef): ThreadLineageRef | undefined {
    this.ensureLoadedSync();
    const parent = this.parents.get(refKey(childRef));
    return parent ? { ...parent } : undefined;
  }

  hasAncestor(childRef: ThreadLineageRef, ancestorRef: ThreadLineageRef): boolean {
    this.ensureLoadedSync();
    const ancestorKey = refKey(ancestorRef);
    const visited = new Set<string>();
    let cursor = this.parents.get(refKey(childRef));
    while (cursor) {
      const key = refKey(cursor);
      if (key === ancestorKey) return true;
      if (visited.has(key)) return false;
      visited.add(key);
      cursor = this.parents.get(key);
    }
    return false;
  }

  unlink(ref: ThreadLineageRef): boolean {
    this.ensureLoadedSync();
    const key = refKey(ref);
    let changed = this.parents.delete(key);
    this.children.delete(key);
    for (const [childKey, parent] of this.parents) {
      if (refKey(parent) === key) {
        this.parents.delete(childKey);
        this.children.delete(childKey);
        changed = true;
      }
    }
    if (changed) this.dirty = true;
    return changed;
  }

  async flush(): Promise<void> {
    await this.ensureLoaded();
    const file = this.filePath();
    if (!file || !this.dirty) return;
    await mkdir(dirname(file), { recursive: true });
    const payload: PersistedLineageFile = {
      version: 1,
      records: [...this.parents.entries()].map(([childKey, parent]) => {
        const child = this.children.get(childKey);
        return {
          child: child ? { ...child } : { engine: 'acp', hostId: 'local', id: childKey },
          parent: { ...parent },
        };
      }),
    };
    const temp = this.tempPath()!;
    await writeFile(temp, JSON.stringify(payload, null, 2) + '\n', { mode: 0o600 });
    await chmod(temp, 0o600);
    await rename(temp, file);
    this.dirty = false;
  }
}
