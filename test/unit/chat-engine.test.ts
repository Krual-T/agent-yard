import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAcpReferenceText,
  harnessCapabilities,
  resolveActiveChatTarget,
} from '../../packages/web-ui/src/features/conversation/chat-engine.ts';

test('resolveActiveChatTarget normalizes Codex local, remote, ACP harness, and non-chat routes', () => {
  assert.deepEqual(resolveActiveChatTarget('/local/thread-1'), {
    id: 'thread-1', hostId: 'local', engine: 'codex', harnessId: 'codex', harnessLabel: 'Codex', route: '/local/thread-1',
  });
  assert.deepEqual(resolveActiveChatTarget('/fayu-dev/thread-2'), {
    id: 'thread-2', hostId: 'fayu-dev', engine: 'codex', harnessId: 'codex', harnessLabel: 'Codex', route: '/fayu-dev/thread-2',
  });
  assert.deepEqual(resolveActiveChatTarget('/acp/session-3', { harnessId: 'antigravity', harnessLabel: 'Antigravity' }), {
    id: 'session-3', hostId: 'local', engine: 'acp', harnessId: 'antigravity', harnessLabel: 'Antigravity', route: '/acp/session-3',
  });
  assert.equal(resolveActiveChatTarget('/acp/session-4', { harnessId: 'claude-code' })?.harnessLabel, 'Claude Code');
  assert.equal(resolveActiveChatTarget('/settings/general-settings'), undefined);
  assert.equal(resolveActiveChatTarget('/'), undefined);
});

test('harnessCapabilities returns engine-specific capability flags', () => {
  const codex = resolveActiveChatTarget('/local/thread-1')!;
  const acp = resolveActiveChatTarget('/acp/session-1', { harnessId: 'claude-code' })!;
  assert.deepEqual(harnessCapabilities(codex, { supportsCodexSidechat: true }), {
    fork: true, forkFromTurn: true, sidechat: true, editMessage: true, plugins: true,
    goals: true, imageEditor: true, mcpApps: true, queuedSidechat: true,
  });
  assert.deepEqual(harnessCapabilities(acp), {
    fork: true, forkFromTurn: false, sidechat: true, editMessage: false, plugins: false,
    goals: false, imageEditor: false, mcpApps: false, queuedSidechat: false,
  });
});

test('formatAcpReferenceText keeps ACP file mentions and readable non-file references', () => {
  assert.equal(formatAcpReferenceText({ kind: 'file', label: 'app.ts', path: '/repo/app.ts' }), '@/repo/app.ts');
  assert.equal(formatAcpReferenceText({ kind: 'directory', label: 'src', path: '/repo/src' }), '@/repo/src/');
  assert.equal(formatAcpReferenceText({ kind: 'thread', label: 'Earlier chat', path: 'thread://abc' }), 'Earlier chat (thread://abc)');
});
