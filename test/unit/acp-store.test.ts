import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AcpStore, matchProjectForCwd } from '../../packages/host-server/src/features/acp/acp-store.ts';

test('matchProjectForCwd chooses the longest normalized local root prefix', () => {
  const projects = [
    { id: 'root-projects', roots: ['/home/u/Projects'] },
    { id: 'yard', roots: ['/home/u/Projects/agent-yard/'] },
    { id: 'life', roots: ['/home/u/Projects/LifeKernel'] },
  ];

  assert.equal(matchProjectForCwd('/home/u/Projects/agent-yard', projects), 'yard');
  assert.equal(matchProjectForCwd('/home/u/Projects/agent-yard/packages/web-ui', projects), 'yard');
  assert.equal(matchProjectForCwd('/home/u/Projects/agent-yard-other', projects), 'root-projects');
  assert.equal(matchProjectForCwd('/home/u/Projects/LifeKernel', projects), 'life');
  assert.equal(matchProjectForCwd('/tmp/scratch', projects), null);
  assert.equal(matchProjectForCwd(undefined, projects), null);
});

test('AcpStore persists session metadata and catalog across reloads', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-store-'));
  try {
    const store = new AcpStore(dir);
    store.upsert('sess-a', { cwd: '/home/u/Projects/agent-yard', title: 'Initial', pinned: true, projectId: 'yard' });
    store.upsert('sess-a', { customTitle: 'Custom Title' });
    store.setCatalog({
      models: [{ modelId: 'neon', name: 'Neon' }],
      modes: [{ id: 'agent', name: 'Agent' }],
      defaultModelId: 'neon',
      defaultModeId: 'agent',
    });
    await store.flush();

    const reloaded = new AcpStore(dir);
    const meta = reloaded.get('sess-a');
    assert.ok(meta);
    assert.equal(meta.customTitle, 'Custom Title');
    assert.equal(meta.pinned, true);
    assert.equal(meta.projectId, 'yard');
    assert.equal(reloaded.getCatalog()?.defaultModelId, 'neon');
    assert.equal(reloaded.getCatalog()?.modes[0]?.id, 'agent');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpStore persists unread tracking, fork lineage, lastSyncedAt, and supports remove', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-store-meta-'));
  try {
    const store = new AcpStore(dir);
    store.setLastSyncedAt('2026-12-21T10:00:00Z', 'antigravity');
    store.upsert('sess-1', {
      harnessId: 'antigravity',
      title: 'Original',
      updatedAt: '2026-12-21T10:05:00Z',
      lastReadAt: '2026-12-21T10:00:00Z',
      manualUnread: true,
      forkedFromSessionId: 'sess-root',
    });
    await store.flush();

    const reloaded = new AcpStore(dir);
    assert.equal(reloaded.getLastSyncedAt('antigravity'), '2026-12-21T10:00:00Z');
    const meta = reloaded.get('sess-1');
    assert.ok(meta);
    assert.equal(meta.lastReadAt, '2026-12-21T10:00:00Z');
    assert.equal(meta.manualUnread, true);
    assert.equal(meta.forkedFromSessionId, 'sess-root');

    assert.equal(reloaded.remove('sess-1'), true);
    assert.equal(reloaded.remove('sess-1'), false);
    await reloaded.flush();

    const afterDelete = new AcpStore(dir);
    assert.equal(afterDelete.get('sess-1'), undefined);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
