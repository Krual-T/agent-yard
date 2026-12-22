import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_ACP_HARNESS_ID } from '@agent-yard/agent-core';
import {
  clearWorkspaceFileSearchCache,
  searchWorkspaceFiles,
} from '../../packages/host-server/src/features/acp/acp-file-search.ts';
import {
  createAcpHarnessRegistry,
  loadAcpHarnessConfigs,
} from '../../packages/host-server/src/features/acp/acp-registry.ts';
import { handleAcpHttp } from '../../packages/host-server/src/features/acp/acp-routes.ts';
import { AcpStore } from '../../packages/host-server/src/features/acp/acp-store.ts';

const mockHarnessScript = (tag: string) => `
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\\n'); }
let seq = 0;
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: '${tag}', version: '1.0.0' }, agentCapabilities: {}, authMethods: [] } });
  } else if (msg.method === 'session/new') {
    const id = '${tag}-sess-' + (++seq);
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: id,
      models: { currentModelId: '${tag}-model', availableModels: [{ modelId: '${tag}-model', name: '${tag} Model' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/list') {
    send({ jsonrpc: '2.0', id: msg.id, result: { sessions: [] } });
  } else if (msg.method === 'session/load') {
    send({ jsonrpc: '2.0', id: msg.id, result: {
      models: { currentModelId: '${tag}-model', availableModels: [{ modelId: '${tag}-model', name: '${tag} Model' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/fork') {
    const id = '${tag}-fork-' + (++seq);
    send({ jsonrpc: '2.0', id: msg.id, result: {
      sessionId: id,
      models: { currentModelId: '${tag}-model', availableModels: [{ modelId: '${tag}-model', name: '${tag} Model' }] },
      modes: { currentModeId: 'default', availableModes: [{ id: 'default', name: 'Default' }] },
    } });
  } else if (msg.method === 'session/close') {
    send({ jsonrpc: '2.0', id: msg.id, result: {} });
  }
});
`;

test('loadAcpHarnessConfigs loads built-in default, acp-harnesses.json, and env overrides while rejecting reserved IDs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-harnesses-cfg-'));
  try {
    await writeFile(join(dir, 'acp-harnesses.json'), JSON.stringify({
      harnesses: [
        { id: 'claude-code', label: 'Claude Code', bin: 'claude-agent-acp', args: [] },
        { id: 'codex', label: 'Invalid Reserved', bin: 'codex', args: [] },
        { id: 'all', label: 'Invalid Reserved 2', bin: 'foo', args: [] },
        { id: 'bad id!', label: 'Invalid Chars', bin: 'bar', args: [] },
        { id: 'disabled-one', label: 'Disabled', bin: 'baz', args: [], enabled: false },
      ],
    }));

    const configs = loadAcpHarnessConfigs(dir, {
      AGENTS_ACP_HARNESSES: JSON.stringify([
        { id: 'gemini-cli', label: 'Gemini CLI', bin: 'gemini', args: ['--experimental-acp'] },
      ]),
    });

    assert.deepEqual(configs.map(c => c.id), [DEFAULT_ACP_HARNESS_ID, 'claude-code', 'gemini-cli']);
    assert.equal(configs[0]!.label, 'Antigravity');
    assert.deepEqual(configs[0]!.args, ['acp', '--process-per-session']);
    assert.equal(configs[1]!.label, 'Claude Code');
    assert.deepEqual(configs[2]!.args, ['--experimental-acp']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpHarnessRegistry and HTTP routes normalize agy to antigravity unless a custom agy harness exists', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-harness-alias-'));
  const registry = createAcpHarnessRegistry({
    defaultCwd: '/workspace',
    dataDir: dir,
    harnesses: [{ id: 'antigravity', label: 'Antigravity', bin: process.execPath, args: ['-e', mockHarnessScript('agy')] }],
  });
  try {
    assert.equal(registry.has('AGY'), true);
    assert.strictEqual(registry.get('agy'), registry.get('antigravity'));

    const customRegistry = createAcpHarnessRegistry({
      defaultCwd: '/workspace',
      dataDir: join(dir, 'custom'),
      harnesses: [
        { id: 'antigravity', label: 'Antigravity', bin: process.execPath, args: ['-e', mockHarnessScript('agy')] },
        { id: 'agy', label: 'Custom AGY', bin: process.execPath, args: ['-e', mockHarnessScript('custom')] },
      ],
    });
    try {
      assert.notStrictEqual(customRegistry.get('agy'), customRegistry.get('antigravity'));
    } finally {
      await customRegistry.close();
    }

    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      void handleAcpHttp(registry, req, res, url, url.pathname);
    });
    await new Promise<void>(resolveListen => server.listen(0, '127.0.0.1', () => resolveListen()));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}`;
    try {
      const status = await (await fetch(`${base}/api/acp/status?harnessId=AGY`)).json() as { harnessId: string };
      assert.equal(status.harnessId, 'antigravity');

      const listed = await (await fetch(`${base}/api/acp/sessions?harnessId=agy`)).json() as { sessions: unknown[] };
      assert.deepEqual(listed.sessions, []);

      const created = await (await fetch(`${base}/api/acp/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ harnessId: 'agy', cwd: '/workspace' }),
      })).json() as { session: { sessionId: string; harnessId: string } };
      assert.equal(created.session.harnessId, 'antigravity');

      const loaded = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(created.session.sessionId)}/load?harnessId=AGY`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })).json() as { session: { sessionId: string } };
      assert.equal(loaded.session.sessionId, created.session.sessionId);

      const forked = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(created.session.sessionId)}/fork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ harnessId: 'agy' }),
      })).json() as { session: { harnessId: string; forkedFromSessionId?: string } };
      assert.equal(forked.session.harnessId, 'antigravity');
      assert.equal(forked.session.forkedFromSessionId, created.session.sessionId);
    } finally {
      await new Promise<void>(done => server.close(() => done()));
    }
  } finally {
    await registry.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpHarnessRegistry routes sessions by harnessId, isolates per-harness catalogs, and stays lazy until used', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-harnesses-reg-'));
  const registry = createAcpHarnessRegistry({
    defaultCwd: '/workspace',
    dataDir: dir,
    harnesses: [
      { id: 'antigravity', label: 'Antigravity', bin: process.execPath, args: ['-e', mockHarnessScript('agy')], builtIn: true },
      { id: 'claude-code', label: 'Claude Code', bin: process.execPath, args: ['-e', mockHarnessScript('claude')] },
    ],
  });

  try {
    // Non-spawning discovery lists both harnesses without spawning processes
    const listed = registry.listHarnesses();
    assert.deepEqual(listed.map(h => h.id), ['antigravity', 'claude-code']);
    assert.equal(listed.every(h => h.running === false), true);
    assert.equal(listed.every(h => h.available === true), true);

    const agySession = await registry.get('antigravity').createSession({ cwd: '/workspace', title: 'AGY task' });
    const claudeSession = await registry.get('claude-code').createSession({ cwd: '/workspace', title: 'Claude task' });

    assert.equal(agySession.harnessId, 'antigravity');
    assert.equal(claudeSession.harnessId, 'claude-code');
    assert.equal(claudeSession.harnessLabel, 'Claude Code');

    assert.equal(registry.resolveHarnessIdForSession(agySession.sessionId), 'antigravity');
    assert.equal(registry.resolveHarnessIdForSession(claudeSession.sessionId), 'claude-code');

    const sidebar = registry.listSidebarThreads([{ id: 'proj-1', roots: ['/workspace'] }]);
    assert.equal(sidebar.threads.length, 2);
    const byId = new Map(sidebar.threads.map(t => [t.id, t]));
    assert.equal(byId.get(agySession.sessionId)?.harnessId, 'antigravity');
    assert.equal(byId.get(claudeSession.sessionId)?.harnessId, 'claude-code');

    // Catalogs are isolated per harnessId inside the shared AcpStore
    await registry.store.flush();
    assert.equal(registry.store.getCatalog('antigravity')?.defaultModelId, 'agy-model');
    assert.equal(registry.store.getCatalog('claude-code')?.defaultModelId, 'claude-model');

    // HTTP endpoints: /api/acp/harnesses, /api/acp/files, and harness-routed /api/acp/sessions/:id
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      void handleAcpHttp(registry, req, res, url, url.pathname);
    });
    await new Promise<void>(resolveListen => server.listen(0, '127.0.0.1', () => resolveListen()));
    const addr = server.address() as { port: number };
    const base = `http://127.0.0.1:${addr.port}`;
    try {
      const harnessesRes = await (await fetch(`${base}/api/acp/harnesses`)).json() as {
        defaultHarnessId: string;
        harnesses: Array<{ id: string; defaultModelId: string | null }>;
      };
      assert.equal(harnessesRes.defaultHarnessId, 'antigravity');
      assert.deepEqual(harnessesRes.harnesses.map(h => [h.id, h.defaultModelId]), [
        ['antigravity', 'agy-model'],
        ['claude-code', 'claude-model'],
      ]);

      const fetchedClaude = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(claudeSession.sessionId)}`)).json() as {
        session: { sessionId: string; harnessId: string };
      };
      assert.equal(fetchedClaude.session.sessionId, claudeSession.sessionId);
      assert.equal(fetchedClaude.session.harnessId, 'claude-code');

      const forkedRes = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(claudeSession.sessionId)}/fork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })).json() as { session: { sessionId: string; harnessId: string; forkedFromSessionId?: string } };
      assert.equal(forkedRes.session.harnessId, 'claude-code');
      assert.equal(forkedRes.session.forkedFromSessionId, claudeSession.sessionId);

      const unreadRes = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(forkedRes.session.sessionId)}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unread: true }),
      })).json() as { session: { unread?: boolean } };
      assert.equal(unreadRes.session.unread, true);

      const deleteRes = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(forkedRes.session.sessionId)}`, {
        method: 'DELETE',
      })).json() as { deleted: boolean; sessionId: string };
      assert.equal(deleteRes.deleted, true);
      assert.equal(deleteRes.sessionId, forkedRes.session.sessionId);

      // Sidechat fork + GET /api/acp/sessions/:id/sidechats
      const sideRes = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(claudeSession.sessionId)}/fork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sidechat: true, title: 'Side exploration' }),
      })).json() as { session: { sessionId: string; sidechat?: boolean; parentSessionId?: string } };
      assert.equal(sideRes.session.sidechat, true);
      assert.equal(sideRes.session.parentSessionId, claudeSession.sessionId);

      const sideListRes = await (await fetch(`${base}/api/acp/sessions/${encodeURIComponent(claudeSession.sessionId)}/sidechats`)).json() as {
        sessions: Array<{ sessionId: string; title: string }>;
      };
      assert.equal(sideListRes.sessions.length, 1);
      assert.equal(sideListRes.sessions[0]?.sessionId, sideRes.session.sessionId);
      assert.equal(sideListRes.sessions[0]?.title, 'Side exploration');
    } finally {
      await new Promise<void>(done => server.close(() => done()));
    }
  } finally {
    await registry.close();
  }

  // Fresh registry instance resolves harnessId from persisted acp-state.json without live sessions
  const reloaded = createAcpHarnessRegistry({
    defaultCwd: '/workspace',
    dataDir: dir,
    harnesses: [
      { id: 'antigravity', label: 'Antigravity', bin: process.execPath, args: ['-e', mockHarnessScript('agy')], builtIn: true },
      { id: 'claude-code', label: 'Claude Code', bin: process.execPath, args: ['-e', mockHarnessScript('claude')] },
    ],
  });
  try {
    assert.equal(reloaded.resolveHarnessIdForSession('claude-sess-1'), 'claude-code');
    assert.equal(reloaded.resolveHarnessIdForSession('agy-sess-1'), 'antigravity');
  } finally {
    await reloaded.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('AcpStore remains backward compatible with legacy v1 acp-state.json without harnessId', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-legacy-store-'));
  try {
    await writeFile(join(dir, 'acp-state.json'), JSON.stringify({
      version: 1,
      catalog: {
        models: [{ modelId: 'legacy-m', name: 'Legacy Model' }],
        modes: [{ id: 'default', name: 'Default' }],
        defaultModelId: 'legacy-m',
        defaultModeId: 'default',
      },
      sessions: {
        'old-sess': { sessionId: 'old-sess', cwd: '/repo', title: 'Old Session' },
      },
    }));
    const store = new AcpStore(dir);
    assert.equal(store.getCatalog('antigravity')?.defaultModelId, 'legacy-m');
    assert.deepEqual(store.listByHarness('antigravity').map(s => s.sessionId), ['old-sess']);
    assert.deepEqual(store.listByHarness('claude-code'), []);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('searchWorkspaceFiles ranks exact/prefix/fuzzy matches and skips ignored directories', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-acp-files-'));
  try {
    await mkdir(join(dir, 'packages/web-ui/src/features/acp'), { recursive: true });
    await mkdir(join(dir, 'node_modules/fake-pkg'), { recursive: true });
    await mkdir(join(dir, '.git/objects'), { recursive: true });
    await mkdir(join(dir, '.bun/install/cache'), { recursive: true });
    await mkdir(join(dir, '.agents/skills/demo'), { recursive: true });
    await mkdir(join(dir, 'worktrees/tmp-branch'), { recursive: true });
    await writeFile(join(dir, 'README.md'), '# hello\n');
    await writeFile(join(dir, 'packages/web-ui/src/features/acp/acp-composer.tsx'), '');
    await writeFile(join(dir, 'packages/web-ui/src/features/acp/acp-conversation.tsx'), '');
    await writeFile(join(dir, 'node_modules/fake-pkg/acp-composer.tsx'), '');
    await writeFile(join(dir, '.git/objects/acp-composer.tsx'), '');
    await writeFile(join(dir, '.bun/install/cache/acp-composer.tsx'), '');
    await writeFile(join(dir, '.agents/skills/demo/SKILL.md'), '');
    await writeFile(join(dir, 'worktrees/tmp-branch/acp-composer.tsx'), '');

    clearWorkspaceFileSearchCache(dir);

    const top = await searchWorkspaceFiles(dir, '', 10);
    assert.ok(top.some(f => f.path === 'README.md' && f.kind === 'file'));
    assert.equal(top.some(f => f.path.includes('node_modules') || f.path.includes('.git') || f.path.includes('.bun') || f.path.includes('worktrees')), false);

    const skill = await searchWorkspaceFiles(dir, 'SKILL.md', 10);
    assert.equal(skill[0]?.path, '.agents/skills/demo/SKILL.md');

    const exact = await searchWorkspaceFiles(dir, 'acp-composer', 10);
    assert.equal(exact[0]?.path, 'packages/web-ui/src/features/acp/acp-composer.tsx');
    assert.equal(exact.length, 1);

    const fuzzy = await searchWorkspaceFiles(dir, 'acpcmp', 10);
    assert.equal(fuzzy[0]?.path, 'packages/web-ui/src/features/acp/acp-composer.tsx');
  } finally {
    clearWorkspaceFileSearchCache(dir);
    await rm(dir, { recursive: true, force: true });
  }
});
