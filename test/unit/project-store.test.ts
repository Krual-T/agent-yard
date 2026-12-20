import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createProjectStore } from '../../packages/host-server/src/features/projects/project-store.ts';
import { createBackendSidebarState } from '../../packages/host-server/src/features/sidebar/backend-sidebar-state.ts';

test('ProjectStore persists unified local and remote projects independently of Codex', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-project-store-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const store = await createProjectStore({
    dataDir: dir,
    initialGlobals: {
      'remote-projects': [{ id: 'rem-1', hostId: 'ssh:lab', label: 'Lab', remotePath: '/srv/lab' }],
    },
  });

  // One-time read-only seed from Codex backend
  const seeded = await store.seedFromBackend('local', [
    {
      id: 'codex-proj-1',
      name: 'LifeKernel',
      roots: [{ path: '/workspace/LifeKernel' }],
      metadata: { 'yard.projectPinned': 'true' },
      position: 0,
      createdAt: 1700000000,
      updatedAt: 1700000000,
    },
  ]);
  assert.equal(seeded, true);
  assert.equal(store.hasSeededHost('local'), true);

  // Second seed on same host is a no-op (even if Codex later changes)
  const secondSeed = await store.seedFromBackend('local', [
    { id: 'codex-proj-2', name: 'Ignored', roots: [{ path: '/workspace/Ignored' }], metadata: {}, position: 1, createdAt: 1, updatedAt: 1 },
  ]);
  assert.equal(secondSeed, false);

  // Add a pure Yard project (never written to Codex)
  const created = await store.addProject('local', 'Agent Yard', '/workspace/agent-yard', '00000000-0000-0000-0000-000000000001');
  assert.equal(created.id, 'yard-sidebar-project:00000000-0000-0000-0000-000000000001');

  // Edit, pin, reorder
  await store.editProject('local', created.id, { name: 'Yard', roots: ['/workspace/agent-yard', '/workspace/mneme'] });
  await store.setPinned('local', created.id, true);
  await store.setProjectOrder([created.id, 'rem-1', 'codex-proj-1']);

  // Reload from disk and verify file permissions + persistence
  const info = await stat(join(dir, 'yard-projects.json'));
  assert.equal(info.mode & 0o777, 0o600);
  const reloaded = await createProjectStore({ dataDir: dir });
  assert.deepEqual(reloaded.listAll().map(p => p.id), [created.id, 'rem-1', 'codex-proj-1']);
  assert.deepEqual(reloaded.get(created.id)?.rootPaths, ['/workspace/agent-yard', '/workspace/mneme']);
  assert.equal(reloaded.get(created.id)?.pinned, true);
  assert.equal(reloaded.get('codex-proj-1')?.pinned, true);
  assert.deepEqual(reloaded.localProjectRoots(), [
    { id: created.id, roots: ['/workspace/agent-yard', '/workspace/mneme'] },
    { id: 'codex-proj-1', roots: ['/workspace/LifeKernel'] },
  ]);

  // Delete project
  await reloaded.editProject('local', 'codex-proj-1', null);
  assert.equal(reloaded.get('codex-proj-1'), undefined);
  const raw = JSON.parse(await readFile(join(dir, 'yard-projects.json'), 'utf8'));
  assert.equal(raw.projects.length, 2);
});

test('BackendSidebarState with ProjectStore never writes Codex project mutations and strips project keys from yard-state persistence', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-sidebar-store-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const rpcCalls: string[] = [];
  const globals: Record<string, unknown> = {};
  const store = await createProjectStore({ dataDir: dir });
  const sidebar = createBackendSidebarState({
    globals,
    projectStore: store,
    persist: async () => {},
    publish() {},
    request: async (_hostId, method) => {
      rpcCalls.push(method);
      if (method === 'project/list') {
        return { data: [{ id: 'codex-p1', name: 'Seeded', roots: [{ path: '/repo/seeded' }], metadata: {}, createdAt: 1, updatedAt: 1 }], nextCursor: null };
      }
      if (method === 'threadSection/list') {
        return { data: [{ id: '01984de2-8f74-7c91-a3b2-5c5e937cf318', name: 'Pinned', appearance: null }], nextCursor: null };
      }
      if (method === 'thread/list') return { data: [], nextCursor: null };
      throw new Error('Unexpected mutating RPC: ' + method);
    },
  });

  await sidebar.ensureHost('local');
  assert.equal(store.listForHost('local').length, 1);

  // Add, edit, pin, reorder, delete projects — zero Codex project/* write RPCs!
  await sidebar.addProject('local', 'Pure Yard', '/repo/pure', '11111111-1111-1111-1111-111111111111');
  const pureId = 'yard-sidebar-project:11111111-1111-1111-1111-111111111111';
  await sidebar.setProjectPinned('local', pureId, true);
  await sidebar.editProject('local', pureId, { name: 'Pure Yard Renamed' });
  await sidebar.setProjectOrder('local', [pureId, 'codex-p1']);

  assert.equal(rpcCalls.some(m => /^project\/(create|update|delete|move)$/.test(m)), false);
  assert.equal(sidebar.resolveProjectId('local', pureId), pureId);
  assert.equal(sidebar.resolveBackendProjectId('local', pureId), undefined);
  assert.equal(sidebar.resolveBackendProjectId('local', 'codex-p1'), 'codex-p1');

  // persistenceGlobals does not duplicate ProjectStore keys into yard-state.json
  const persisted = sidebar.persistenceGlobals();
  assert.equal('local-projects' in persisted, false);
  assert.equal('remote-projects' in persisted, false);
  assert.equal('project-order' in persisted, false);
});
