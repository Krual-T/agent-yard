import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildHookEnabledEdits, buildHookTrustEdits, canToggleHook, hookSummary, hookTrustStatusLabel,
  needsHookTrust, pendingReviewHooks, type HookEntry,
} from '../../packages/web-ui/src/features/settings/hook-trust.ts';

const baseHook = (overrides: Partial<HookEntry> = {}): HookEntry => ({
  key: '/home/user/LifeKernel/.codex/config.toml:pre_tool_use:0:0',
  eventName: 'preToolUse',
  matcher: '^Bash$',
  sourcePath: '/home/user/LifeKernel/.codex/config.toml',
  source: 'project',
  enabled: true,
  isManaged: false,
  currentHash: 'sha256:abc123',
  trustStatus: 'untrusted',
  command: 'scripts/codex-require-ssh-pty.py',
  ...overrides,
});

test('identifies hooks requiring trust and filters managed or disabled entries', () => {
  const untrusted = baseHook();
  const modified = baseHook({ key: 'k2', trustStatus: 'modified', currentHash: 'sha256:def456' });
  const trusted = baseHook({ key: 'k3', trustStatus: 'trusted' });
  const managed = baseHook({ key: 'k4', isManaged: true, trustStatus: 'managed' });
  const disabled = baseHook({ key: 'k5', enabled: false, trustStatus: 'untrusted' });
  const noHash = baseHook({ key: 'k6', currentHash: '' });

  assert.equal(needsHookTrust(untrusted), true);
  assert.equal(needsHookTrust(modified), true);
  assert.equal(needsHookTrust(trusted), false);
  assert.equal(needsHookTrust(managed), false);
  assert.equal(needsHookTrust(noHash), false);

  assert.equal(canToggleHook(trusted), true);
  assert.equal(canToggleHook(untrusted), false);
  assert.equal(canToggleHook(managed), false);

  const pending = pendingReviewHooks([
    { cwd: '/a', hooks: [untrusted, modified, trusted, managed, disabled, noHash], warnings: [], errors: [] },
    { cwd: '/b', hooks: [untrusted], warnings: [], errors: [] },
  ]);
  assert.deepEqual(pending.map(h => h.key), [untrusted.key, modified.key]);
});

test('builds config/batchWrite edits for trusting and toggling hooks without leaking trust into toggles', () => {
  const hook = baseHook();
  const trustParams = buildHookTrustEdits([hook, hook, baseHook({ key: 'managed', isManaged: true, trustStatus: 'managed' })]);
  assert.deepEqual(trustParams, {
    edits: [
      {
        keyPath: 'hooks.state."/home/user/LifeKernel/.codex/config.toml:pre_tool_use:0:0".trusted_hash',
        value: 'sha256:abc123',
        mergeStrategy: 'upsert',
      },
      {
        keyPath: 'hooks.state."/home/user/LifeKernel/.codex/config.toml:pre_tool_use:0:0".enabled',
        value: true,
        mergeStrategy: 'upsert',
      },
    ],
    filePath: null,
    expectedVersion: null,
    reloadUserConfig: true,
  });

  const disableParams = buildHookEnabledEdits(baseHook({ trustStatus: 'trusted' }), false);
  assert.deepEqual(disableParams, {
    edits: [
      {
        keyPath: 'hooks.state."/home/user/LifeKernel/.codex/config.toml:pre_tool_use:0:0".enabled',
        value: false,
        mergeStrategy: 'upsert',
      },
    ],
    filePath: null,
    expectedVersion: null,
    reloadUserConfig: true,
  });

  assert.deepEqual(buildHookEnabledEdits(baseHook({ isManaged: true, trustStatus: 'managed' }), false).edits, []);
});

test('formats hook status labels and descriptions cleanly', () => {
  assert.equal(hookTrustStatusLabel(baseHook({ trustStatus: 'untrusted' })), 'Untrusted');
  assert.equal(hookTrustStatusLabel(baseHook({ trustStatus: 'modified' })), 'Modified');
  assert.equal(hookTrustStatusLabel(baseHook({ trustStatus: 'trusted' })), 'Trusted');
  assert.equal(hookTrustStatusLabel(baseHook({ trustStatus: 'trusted', enabled: false })), 'Disabled');
  assert.equal(hookTrustStatusLabel(baseHook({ isManaged: true, trustStatus: 'managed', enabled: false })), 'Managed');

  assert.equal(hookSummary(baseHook()), 'matcher: ^Bash$ · scripts/codex-require-ssh-pty.py');
  assert.equal(hookSummary(baseHook({ matcher: null, command: undefined, server: 'mcp', tool: 'audit' })), 'mcp / audit');
});
