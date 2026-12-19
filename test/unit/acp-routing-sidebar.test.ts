import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isWorkspacePageRoute,
  parseWorkspaceAcpRoute,
  parseWorkspaceThreadRoute,
  workspaceAcpRoute,
  workspaceChatRoute,
  workspaceThreadRoute,
} from '../../packages/web-ui/src/app/routing.ts';

test('ACP routes stay inside main shell and never collide with Codex thread routes', () => {
  const acpRoute = workspaceAcpRoute('sess/123');
  assert.equal(acpRoute, '/acp/sess%2F123');
  assert.equal(isWorkspacePageRoute(acpRoute), false);
  assert.deepEqual(parseWorkspaceAcpRoute(acpRoute), { sessionId: 'sess/123' });
  assert.equal(parseWorkspaceThreadRoute(acpRoute), undefined);

  const codexRoute = workspaceThreadRoute('local', 'thread-1');
  assert.equal(codexRoute, '/local/thread-1');
  assert.equal(parseWorkspaceAcpRoute(codexRoute), undefined);
  assert.deepEqual(parseWorkspaceThreadRoute(codexRoute), { hostId: 'local', threadId: 'thread-1' });

  assert.equal(workspaceChatRoute('local', 's1', 'acp'), '/acp/s1');
  assert.equal(workspaceChatRoute('local', 't1', 'codex'), '/local/t1');
  assert.equal(workspaceChatRoute('ssh:dev', 't2'), '/ssh%3Adev/t2');
});
