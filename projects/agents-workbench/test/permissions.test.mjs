import test from 'node:test';
import assert from 'node:assert/strict';
import { permissionCatalog, publicPermissions, permissionStart, nonFullAccessChoice } from '../lib/permissions.mjs';
import { permissionSelection, permissionLabel } from '../public/permission-picker.mjs';
import { threadSettings, sessionSettings } from '../lib/codex.mjs';
const profiles = [':workspace', ':read-only', ':danger-full-access', 'custom'].map(id => ({ id, allowed: true, description: id === 'custom' ? '团队配置' : null }));
const build = options => permissionCatalog({ cwd: '/work', profiles, config: { sandbox_mode: 'danger-full-access', approval_policy: 'never' }, ...options });

test('Ultra fallback uses an available built-in restricted mode without guessing custom profile permissions', () => {
  assert.equal(nonFullAccessChoice(build()).id, 'ask');
  assert.equal(nonFullAccessChoice(build({ current: { approvalsReviewer: 'auto_review' } })).id, 'guardian');
  const choices = build({ requirements: { allowedPermissionProfiles: { custom: true } } });
  assert.equal(choices.find(choice => choice.id === 'profile:custom').allowed, true);
  assert.equal(nonFullAccessChoice(choices), null);
});

test('permission menu groups built-in profiles and exposes view fields without native configuration', () => {
  const catalog = build({ projectless: true });
  assert.deepEqual(catalog.map(choice => choice.id), ['ask', 'guardian', 'full-access', 'profile:custom']);
  assert.equal(catalog[0].native.permissions, ':workspace');
  assert.equal(catalog[0].native.approvalPolicy.granular.sandbox_approval, false);
  assert.equal(catalog[1].allowed, false);
  assert.equal(catalog[2].allowed, true);
  assert.equal(catalog[2].fullAccess, true);
  const view = publicPermissions(catalog);
  assert.equal(JSON.stringify(view).includes('native'), false);
  assert.equal(view[3].description, '团队配置');
});

test('permissions satisfy profile, sandbox, approval and reviewer requirements together', () => {
  const choices = build({ requirements: { allowedPermissionProfiles: { ':read-only': true },
    allowedApprovalPolicies: ['on-request'], allowedSandboxModes: ['read-only'], allowedApprovalsReviewers: ['user'] } });
  assert.equal(choices[0].allowed, true);
  assert.equal(choices[0].native.permissions, ':read-only');
  assert.equal(choices.find(choice => choice.id === 'full-access').allowed, false);
  assert.equal(choices.find(choice => choice.id === 'profile:custom').allowed, false);
  assert.equal(build({ requirements: { allowedApprovalPolicies: [] } }).every(choice => choice.id.startsWith('profile:') || !choice.allowed), true);
});

test('automatic review requirements restrict user approval, full access and custom profiles for the selected model', () => {
  const required = { autoReview: { requiredOnModels: ['restricted-model'] }, allowedApprovalsReviewers: ['auto_review'] };
  const choices = build({ requirements: required, model: 'restricted-model' });
  assert.deepEqual(choices.filter(choice => choice.allowed).map(choice => choice.id), ['guardian']);
  assert.equal(choices.find(choice => choice.id === 'guardian').native.approvalsReviewer, 'auto_review');
  assert.equal(build({ requirements: required, model: 'other' }).find(choice => choice.id === 'full-access').allowed, false);
  const legacy = build({ config: { sandbox_mode: 'workspace-write', approval_policy: 'on-request', approvals_reviewer: 'guardian_subagent' } });
  assert.equal(legacy.find(choice => choice.id === 'guardian').allowed, true);
  assert.equal(legacy.find(choice => choice.id === 'guardian').native.approvalsReviewer, 'guardian_subagent');
});

test('custom config retains writable roots, network and temporary-directory exclusions', () => {
  const choices = build({ config: { sandbox_mode: 'workspace-write', approval_policy: 'untrusted', approvals_reviewer: 'user',
    sandbox_workspace_write: { writable_roots: ['/additional'], network_access: true, exclude_tmpdir_env_var: true, exclude_slash_tmp: true },
    mcp_servers: { secret: 'PRIVATE' }, model_providers: { token: 'PRIVATE' } } });
  const custom = choices.find(choice => choice.id === 'config');
  assert.deepEqual(custom.native, { sandboxPolicy: { type: 'workspaceWrite', writableRoots: ['/work', '/additional'],
    networkAccess: true, excludeTmpdirEnvVar: true, excludeSlashTmp: true }, approvalPolicy: 'untrusted', approvalsReviewer: 'user' });
  assert.deepEqual(permissionStart(custom), { sandbox: 'workspace-write', approvalPolicy: 'untrusted', approvalsReviewer: 'user' });
  assert.equal(JSON.stringify(publicPermissions(choices)).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(publicPermissions(choices)).includes('/additional'), false);
});

test('public settings retain only the profile id and reviewer from native receipts', () => {
  assert.deepEqual(threadSettings({ approvalPolicy: 'on-request', approvalsReviewer: 'auto_review',
    activePermissionProfile: { id: 'team', extends: 'private-parent', token: 'PRIVATE' }, sandbox: { type: 'workspaceWrite', secret: 'PRIVATE' } }),
  { approvalPolicy: 'on-request', approvalsReviewer: 'auto_review', permissionProfileId: 'team', sandboxMode: 'workspace-write' });
  assert.equal(sessionSettings({ default_permissions: 'team', approvals_reviewer: 'auto_review', mcp_servers: 'PRIVATE' }).permissionProfileId, 'team');
  assert.equal(threadSettings({ activePermissionProfile: null }).permissionProfileId, null);
});

test('labels distinguish custom profiles, legacy reviewers and unknown history settings', () => {
  assert.equal(permissionLabel(null), '权限');
  assert.equal(permissionLabel({ permissionProfileId: 'team' }), 'team');
  for (const approvalsReviewer of ['auto_review', 'guardian_subagent']) assert.equal(permissionSelection({ approvalsReviewer }), 'guardian');
  assert.equal(permissionLabel({ sandboxMode: 'read-only', approvalPolicy: 'on-request' }), '请求审批 · 只读');
  assert.equal(permissionSelection({ sandboxMode: 'danger-full-access', approvalPolicy: 'never' }), 'full-access');
  assert.equal(permissionSelection({ sandboxMode: 'workspace-write', approvalPolicy: 'untrusted' }), 'config');
});
