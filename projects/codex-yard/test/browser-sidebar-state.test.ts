import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CodexConnection } from '../lib/codex.ts';
import { createBackendSidebarState } from '../src/native/backend-sidebar-state.ts';
import { BrowserSidebarSections, sectionAtom } from '../src/native/browser-sidebar-sections.ts';
import { BrowserSidebarOrders } from '../src/native/browser-sidebar-orders.ts';
import { adaptSidebarState } from '../src/native/sidebar-state-renderer.ts';
import { createFakeCodex, fixtureThread } from './fake-codex.ts';
import { record } from '../src/native/protocol.ts';

function storage(initial: Record<string, unknown>) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); }, values };
}
test('custom sections migrate once, keep only independent preferences and refresh external native edits', async t => {
  const root = await mkdtemp('/tmp/yard-sidebar-browser-');
  const fake = await createFakeCodex(root), connection = new CodexConnection(fake.socketPath);
  await connection.connect();
  t.after(async () => { connection.close(); await fake.close(); await rm(root, { recursive: true, force: true }); });
  fake.threads.set('one', fixtureThread('one', root)); fake.threads.set('two', fixtureThread('two', root));
  const backend = createBackendSidebarState({ globals: {}, persist: async () => {}, publish() {},
    request: async (_host, method, params, mutating) => connection.request(method, params, { mutating }) });
  const old = { account: { sections: [{ id: 'old', name: 'Legacy group', itemKeys: ['codex:thread:local:one', 'codex:thread:local:two', 'space:page:nav:one'] }],
    collapsedSectionIds: ['old'], sectionOrder: ['pinned', 'custom:old', 'threads'] } };
  const local = storage({ 'native-atoms': { [sectionAtom]: old, 'prompt-drafts': { draft: 'keep' } } });
  const request = async (params: Record<string, unknown>) => params.operation === 'snapshot' ? backend.sectionSnapshot(String(params.hostId)) :
    backend.setSections(String(params.hostId), params.sections as Parameters<typeof backend.setSections>[1], { mode: 'merge' });
  const page = new BrowserSidebarSections(local, request, () => ['local']);
  const migrated = await page.load(), section = migrated.account!.sections[0]!;
  const nativeId = section.hostSectionIds!.local!;
  assert.equal(fake.sections.get(nativeId)?.name, 'Legacy group');
  assert.deepEqual(fake.sectionMembers.get(nativeId), ['one', 'two']);
  assert.deepEqual(migrated.account!.collapsedSectionIds, ['old']);
  assert.deepEqual(migrated.account!.sectionOrder, ['pinned', 'custom:old', 'threads']);
  const persisted = JSON.parse(local.getItem('native-atoms')!);
  assert.equal(persisted[sectionAtom], undefined); assert.deepEqual(persisted['prompt-drafts'], { draft: 'keep' });
  const preferences = JSON.parse(local.getItem('yard-sidebar-section-preferences-v1')!);
  assert.equal(JSON.stringify(preferences).includes('Legacy group'), false);
  assert.equal(JSON.stringify(preferences).includes('codex:thread:'), false);
  assert.deepEqual(preferences.account.links[0].mixedItemKeys, ['space:page:nav:one']);
  await connection.request('threadSection/update', { sectionId: nativeId, name: 'External rename' }, { mutating: true });
  await connection.request('thread/section/move', { threadId: 'two', sectionId: nativeId, beforeThreadId: 'one' }, { mutating: true });
  const reloaded = await new BrowserSidebarSections(local, request, () => ['local']).load();
  assert.equal(reloaded.account!.sections[0]!.name, 'External rename');
  assert.deepEqual(reloaded.account!.sections[0]!.itemKeys, ['space:page:nav:one', 'codex:thread:local:two', 'codex:thread:local:one']);
  assert.equal(fake.calls('threadSection/create').length, 1);
  // Optimistic UI persistence must leave the native command as the sole writer.
  const writes = fake.calls('threadSection/update').length;
  reloaded.account!.sections[0]!.name = 'Pending UI rename';
  await page.replace(reloaded);
  assert.equal(fake.calls('threadSection/update').length, writes);
  assert.equal(JSON.stringify(local.getItem('yard-sidebar-section-preferences-v1')).includes('Pending UI rename'), false);
});

test('sidebar ordering respects native host order and persists only mixed navigation slots', async () => {
  const local = storage({ 'native-atoms': { 'unified-sidebar-project-order-v1': ['codex:project:old-b', 'codex:project:old-a'],
    'app-server-pinned-thread-order-v1': ['two', 'one'] } });
  const state = { projects: [{ id: 'a', hostId: 'local' }, { id: 'b', hostId: 'local' }],
    pins: [{ id: 'one', hostId: 'local' }, { id: 'two', hostId: 'local' }], aliases: { local: { 'old-a': 'a', 'old-b': 'b' } } };
  const writes: unknown[] = [];
  const orders = new BrowserSidebarOrders(local, async params => {
    if (params.operation === 'project-order') { writes.push(params.ids); state.projects.reverse(); return {}; }
    return state;
  });
  const first = await orders.load();
  assert.deepEqual(first['unified-sidebar-project-order-v1'], ['codex:project:a', 'codex:project:b']);
  assert.deepEqual(first['app-server-pinned-thread-order-v1'], ['one', 'two']);
  assert.deepEqual(JSON.parse(local.getItem('native-atoms')!), {});
  await orders.update('unified-sidebar-project-order-v1', ['codex:project:b', 'space:page:nav', 'codex:project:a']);
  assert.deepEqual(writes, [['b', 'a']]);
  assert.deepEqual(JSON.parse(local.getItem('native-atoms')!)['unified-sidebar-project-order-v1'], ['codex:project:b', 'space:page:nav', 'codex:project:a']);
  const mixed = await orders.update('unified-sidebar-pinned-order-v1', ['codex:thread:local:two', 'site:nav', 'codex:thread:local:one']);
  assert.deepEqual(mixed, ['codex:thread:local:one', 'site:nav', 'codex:thread:local:two']);
});

test('the fixed renderer uses the supplied native section command service', async () => {
  const path = '/assets/app-initial-a68277f60b93.js';
  const input = await readFile(join('vendor/codex-app/26.1013.40934/webview', path));
  const output = adaptSidebarState(path, input).toString();
  assert.ok(output.includes('xT=Z(q,()=>!0)'));
  assert.ok(output.includes('o.listSections()')); assert.ok(output.includes('e.service.setThreadSection('));
  assert.throws(() => adaptSidebarState(path, Buffer.from('changed upstream')), /版本不匹配/);
  assert.deepEqual(record(null), {});
});
