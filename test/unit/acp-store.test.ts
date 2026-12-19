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
