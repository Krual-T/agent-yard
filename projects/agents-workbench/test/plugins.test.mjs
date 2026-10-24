import assert from 'node:assert/strict';
import fs, { mkdir, mkdtemp, rename, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pluginWritePreflight, pluginWriteReceipt, projectPluginDetail, projectPluginInventory, readPluginIcon, selectInstalledPlugin } from '../lib/plugins.mjs';
import { projectSkillsEntry } from '../lib/skills.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
const marketPath = '/market/.agents/plugins/marketplace.json';
const selector = { id: 'fixture@market', marketplaceName: 'market', marketplacePath: marketPath };

function summary(overrides = {}) {
  return { id: 'fixture@market', name: 'fixture', installed: true, enabled: true,
    source: { type: 'local', path: '/market/plugins/fixture' },
    interface: { displayName: 'Fixture', shortDescription: 'A fixture plugin' }, ...overrides };
}

function listing(plugins = [summary()], overrides = {}) {
  return { marketplaces: [{ name: 'market', path: marketPath, plugins }], marketplaceLoadErrors: [], ...overrides };
}

function detail(plugin = summary(), overrides = {}) {
  return { summary: plugin, marketplaceName: 'market', marketplacePath: marketPath, description: 'Plugin description',
    skills: [], apps: [], mcpServers: [], hooks: [], scheduledTasks: null, ...overrides };
}

function listedSkill(overrides = {}) {
  return { name: 'fixture:report', path: '/codex/plugins/cache/market/fixture/1/skills/report/SKILL.md',
    description: 'Installed report skill', shortDescription: null, scope: 'user', pluginId: selector.id, enabled: true,
    interface: null, icons: [], ...overrides };
}

function skillEntry(skills = [listedSkill()], overrides = {}) {
  return { cwd: '/project', skills, errors: [], ...overrides };
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'agents-plugins-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, 'plugin');
  await mkdir(directory);
  const icon = join(directory, 'logo.png');
  await writeFile(icon, png);
  const plugin = summary({ source: { type: 'local', path: directory }, interface: { displayName: 'Fixture', logo: icon } });
  const selected = selectInstalledPlugin(listing([plugin]), selector);
  return { root, directory, icon, plugin, selected };
}

function mockBuiltin(t, name, replacement) {
  t.mock.method(fs, name, replacement);
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
}

test('installed inventory excludes uninstalled and internal plugins and exposes only page metadata', () => {
  const result = projectPluginInventory({ featuredPluginIds: ['private-canary'], marketplaces: [
    { name: 'market', path: marketPath, interface: { displayName: 'My marketplace', private: 'market-canary' }, plugins: [
      summary({ id: 'older@market', name: 'older', installedAt: 10, enabled: false, keywords: ['searchable'], version: '2', localVersion: '1',
        source: { type: 'git', url: 'https://user:credential-canary@private.example/repo.git' },
        interface: { displayName: 'Older', shortDescription: 'Description', developerName: 'Developer', brandColor: '#123456',
          defaultPrompt: 'prompt-canary', unknown: 'interface-canary' }, authPolicy: 'private-canary' }),
      summary({ id: 'uninstalled@market', name: 'uninstalled', installed: false, interface: { displayName: 'uninstalled-canary' } }),
      summary({ installedAt: 20, interface: { displayName: 'Fixture', shortDescription: 'Short', logo: '/market/logo.PNG', logoDark: '/market/logo.svg',
        composerIcon: 'https://private.example/composer.png', logoUrl: 'https://private.example/token-canary' } }),
    ] },
    { name: 'openai-bundled', path: '/bundled/marketplace.json', plugins: [
      summary({ id: 'codex-app-tools@openai-bundled', name: 'codex-app-tools' }),
      summary({ id: 'unified-computer-use@openai-bundled', name: 'unified-computer-use' }),
    ] },
  ], marketplaceLoadErrors: [{ marketplacePath: '/bad/marketplace.json', message: 'Invalid marketplace', private: 'error-canary' }] });
  assert.deepEqual(result.plugins.map(plugin => plugin.name), ['fixture', 'older']);
  const [newer, older] = result.plugins;
  assert.deepEqual(newer.selector, selector);
  assert.deepEqual(newer.icons, ['logo']);
  assert.equal(older.enabled, false);
  assert.equal(older.sourceType, 'git');
  assert.deepEqual(older.keywords, ['searchable']);
  assert.deepEqual(older.capabilities, { canEnable: true, enableDisabledReason: null });
  assert.deepEqual(result.marketplaces, [{ name: 'market', path: marketPath, displayName: 'My marketplace' },
    { name: 'openai-bundled', path: '/bundled/marketplace.json', displayName: null }]);
  assert.deepEqual(result.marketplaceLoadErrors, [{ marketplacePath: '/bad/marketplace.json', message: 'Invalid marketplace' }]);
  assert.equal('scopeErrors' in result, false);
  assert.equal(/canary|user:|logoUrl|featuredPluginIds|uninstalled/.test(JSON.stringify(result)), false);
});

test('canonical identity deduplicates remote aliases, prefers declared interface, and preserves exact selectors', () => {
  const first = summary({ id: 'first@market', name: 'same', interface: null, installedAt: 5,
    source: { type: 'remote' }, remotePluginId: 'remote-id', shareContext: { remotePluginId: 'ignored-share-id', private: 'secret-canary' } });
  const second = summary({ id: 'second@market', name: 'same', installedAt: 10, source: { type: 'remote' }, shareContext: { remotePluginId: 'remote-id' } });
  const third = summary({ id: 'different@market', name: 'same', installedAt: 10 });
  const native = listing([first, second, third]);
  const result = projectPluginInventory(native);
  assert.deepEqual(result.plugins.map(plugin => [plugin.key, plugin.selector.id]), [['remote-id', 'second@market'], ['different@market', 'different@market']]);
  assert.equal(selectInstalledPlugin(native, { ...selector, id: 'first@market' }).plugin, first);
  const selected = selectInstalledPlugin(native, { ...selector, id: 'second@market' });
  assert.equal(selected.plugin, second);
  assert.equal(selected.marketplace, native.marketplaces[0]);
  assert.deepEqual(selected.row, result.plugins[0]);
  assert.equal(native.marketplaces[0].plugins.length, 3);
  assert.equal(/secret-canary|shareContext/.test(JSON.stringify(result)), false);
});

test('capabilities keep exact bundled host identities, remote service and native restrictions visible', () => {
  const plugins = [
    ...['browser', 'computer-use', 'chrome', 'chrome-dev', 'chrome-internal'].map(name => summary({ id: `${name}@openai-bundled`, name })),
    summary({ id: 'browser@custom', name: 'browser' }),
    summary({ id: 'remote@market', source: { type: 'remote' } }),
    summary({ id: 'managed@market', availability: 'DISABLED_BY_ADMIN', source: { type: 'remote' } }),
    summary({ id: 'blocked@market', disabledReason: 'disabled_by_admin' }),
    summary({ id: 'unavailable@market', disabledReason: 'plan_not_eligible' }),
    summary({ id: 'npm@market', source: { type: 'npm', package: '@scope/plugin', registry: 'https://credential-canary.example' } }),
    ...['dot.name@market', 'bracket[name]@market', 'quote"name@market', "quote'name@market", 'white space@market'].map(id => summary({ id })),
  ];
  const rows = projectPluginInventory(listing(plugins)).plugins;
  for (const row of rows.slice(0, 5)) assert.deepEqual(row.capabilities, { canEnable: false, enableDisabledReason: 'host_sync_required' });
  assert.equal(rows[5].capabilities.canEnable, true);
  assert.equal(rows[6].capabilities.enableDisabledReason, 'remote_service_required');
  assert.equal(rows[7].capabilities.enableDisabledReason, 'admin');
  assert.equal(rows[8].capabilities.enableDisabledReason, 'admin');
  assert.equal(rows[9].capabilities.enableDisabledReason, 'unavailable');
  assert.equal(rows[10].capabilities.canEnable, true);
  for (const row of rows.slice(11)) assert.deepEqual(row.capabilities, { canEnable: false, enableDisabledReason: 'unsupported_identity' });
  assert.equal(JSON.stringify(rows).includes('credential-canary'), false);
  const customInternal = projectPluginInventory(listing([summary({ id: 'codex-app-tools@custom', name: 'codex-app-tools' })]));
  assert.equal(customInternal.plugins.length, 1);
});

test('empty restriction text leaves ordinary plugins writable and preserves actual management restrictions', () => {
  for (const disabledReason of [null, '', '  ']) {
    const ordinary = projectPluginInventory(listing([summary({ disabledReason })])).plugins[0];
    assert.deepEqual(ordinary.capabilities, { canEnable: true, enableDisabledReason: null });
    const managed = projectPluginInventory(listing([summary({ disabledReason, availability: 'DISABLED_BY_ADMIN' })])).plugins[0];
    assert.equal(managed.capabilities.enableDisabledReason, 'admin');
    const remote = projectPluginInventory(listing([summary({ disabledReason, source: { type: 'remote' } })])).plugins[0];
    assert.equal(remote.capabilities.enableDisabledReason, 'remote_service_required');
  }
});

test('item selection uses full fresh identity and distinguishes source errors from missing items', () => {
  const selected = selectInstalledPlugin(listing(undefined, { marketplaceLoadErrors: [{ marketplacePath: '/unrelated/marketplace.json', message: 'Cannot load' }] }), selector);
  assert.equal(selected.row.enabled, true);
  for (const query of [{ ...selector, marketplaceName: 'different' }, { ...selector, marketplacePath: '/different/marketplace.json' },
    { ...selector, id: 'not-installed@market' }]) assert.throws(() => selectInstalledPlugin(listing(), query), { status: 404, code: 'PLUGIN_NOT_FOUND' });
  assert.throws(() => selectInstalledPlugin(listing([summary({ installed: false })]), selector), { status: 404, code: 'PLUGIN_NOT_FOUND' });
  const hiddenSelector = { id: 'codex-app-tools@openai-bundled', marketplaceName: 'openai-bundled', marketplacePath: marketPath };
  assert.throws(() => selectInstalledPlugin(listing([], { marketplaces: [{ name: 'openai-bundled', path: marketPath,
    plugins: [summary({ id: hiddenSelector.id, name: 'codex-app-tools' })] }],
    marketplaceLoadErrors: [{ marketplacePath: marketPath, message: 'Unavailable' }] }), hiddenSelector), { status: 404, code: 'PLUGIN_NOT_FOUND' });
  assert.throws(() => selectInstalledPlugin(listing([], { marketplaceLoadErrors: [{ marketplacePath: marketPath, message: 'private-canary' }] }), selector),
    cause => cause.status === 502 && cause.code === 'PLUGIN_MARKETPLACE_UNAVAILABLE' && !cause.message.includes('private-canary'));
  assert.throws(() => selectInstalledPlugin(listing([summary(), summary()]), selector), { status: 502, code: 'PLUGINS_PROTOCOL_INVALID' });
  for (const query of [null, {}, { id: selector.id, marketplaceName: selector.marketplaceName }, { ...selector, config: 'private-canary' },
    { ...selector, marketplacePath: 'relative' }, { ...selector, id: 'nul\0id' }, { ...selector, marketplacePath: '/nul\0path' }]) {
    assert.throws(() => selectInstalledPlugin(listing(), query), { status: 400, code: 'PLUGIN_INPUT_INVALID' });
  }
  const remoteNative = listing([], { marketplaces: [{ name: 'remote', path: null, plugins: [summary({ source: { type: 'remote' } })] }] });
  assert.equal(selectInstalledPlugin(remoteNative, { ...selector, marketplaceName: 'remote', marketplacePath: null }).row.sourceType, 'remote');
});

test('malformed native metadata fails with a stable protocol error without serializing object contents', () => {
  const malformed = [null, {}, { marketplaces: null }, listing([summary({ installed: 'true' })]), listing([summary({ enabled: 'true' })]),
    listing([summary({ source: { type: 'unknown', private: 'private-canary' } })]), listing([summary({ source: { type: 'local', path: 'relative' } })]),
    listing([summary({ availability: 'UNAVAILABLE' })]), listing([summary({ installedAt: NaN })]), listing([summary({ keywords: [{ token: 'private-canary' }] })]),
    listing([summary({ interface: { displayName: { token: 'private-canary' } } })]), listing([summary({ remotePluginId: { token: 'private-canary' } })]),
    listing([summary({ shareContext: [] })]), listing([], { marketplaceLoadErrors: [{ marketplacePath: marketPath, message: { token: 'private-canary' } }] }),
    listing([], { marketplaces: [{ name: 'market', path: 'relative', plugins: [] }] })];
  for (const native of malformed) assert.throws(() => projectPluginInventory(native),
    cause => cause.status === 502 && cause.code === 'PLUGINS_PROTOCOL_INVALID' && !cause.message.includes('private-canary'));
});

test('detail retains only confirmed included metadata and keeps effective native state separate from inventory', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const native = detail(summary({ enabled: false }), { description: '# Description <script>text</script>',
    skills: [{ name: 'fixture:included', description: 'Skill', shortDescription: 'Short', enabled: false, path: '/private-canary/SKILL.md',
      dependencies: { command: 'command-canary' }, interface: { displayName: 'Included', shortDescription: 'Short', brandColor: '#abc',
        defaultPrompt: 'prompt-canary', iconSmall: '/icon-canary.png', iconSmallUrl: 'https://url-canary.example' } }],
    apps: [{ id: 'app-id', name: 'App', description: 'Application', category: 'productivity', installUrl: 'https://oauth-canary.example', connected: true }],
    appTemplates: [{ prompt: 'template-canary' }], onboardingSkill: { prompt: 'onboarding-canary' }, shareUrl: 'https://share-canary.example',
    mcpServers: ['server-name'], hooks: [{ key: 'after-tool', eventName: 'postToolUse', command: 'command-canary', env: { TOKEN: 'secret-canary' } }],
    scheduledTasks: [
      { key: 'hourly', name: 'Hourly', prompt: 'scheduled-prompt-canary', schedule: { type: 'hourly', intervalHours: 2, days: ['MO', 'FR'], command: 'command-canary' } },
      { key: 'daily', name: 'Daily', prompt: 'scheduled-prompt-canary', schedule: { type: 'daily', time: '09:00' } },
      { key: 'weekdays', name: 'Weekdays', prompt: 'scheduled-prompt-canary', schedule: { type: 'weekdays', time: '10:00' } },
      { key: 'weekly', name: 'Weekly', prompt: 'scheduled-prompt-canary', schedule: { type: 'weekly', time: '11:00', days: ['SU'] } },
    ] });
  const projected = projectPluginDetail(native, selected);
  assert.equal(projected.plugin.enabled, false);
  assert.equal(selected.row.enabled, true);
  assert.equal(projected.description, native.description);
  assert.deepEqual(projected.skills, [{ name: 'fixture:included', description: 'Skill', shortDescription: 'Short', enabled: false,
    interface: { displayName: 'Included', shortDescription: 'Short', brandColor: '#abc' }, installedSkill: null }]);
  assert.deepEqual(projected.skillsErrors, []);
  assert.deepEqual(projected.apps, [{ id: 'app-id', name: 'App', description: 'Application', category: 'productivity' }]);
  assert.deepEqual(projected.hooks, [{ key: 'after-tool', eventName: 'postToolUse' }]);
  assert.deepEqual(projected.mcpServers, ['server-name']);
  assert.deepEqual(projected.scheduledTasks[0], { key: 'hourly', name: 'Hourly', schedule: { type: 'hourly', intervalHours: 2, days: ['MO', 'FR'] } });
  assert.deepEqual(projected.scheduledTasks[3], { key: 'weekly', name: 'Weekly', schedule: { type: 'weekly', time: '11:00', days: ['SU'] } });
  assert.equal(/canary|connected|installUrl|appTemplates|onboardingSkill|shareUrl/.test(JSON.stringify(projected)), false);
  assert.equal(native.skills[0].path, '/private-canary/SKILL.md');
});

test('detail joins source skill paths to installed metadata without losing prompts, effective state, or projected icons', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const native = detail(undefined, { skills: [{ name: 'fixture:report', description: 'Source description', shortDescription: 'Source short',
    path: '/source-canary/skills/report/SKILL.md', enabled: true,
    interface: { displayName: 'Source name', defaultPrompt: 'source-prompt-canary' } }] });
  const entry = projectSkillsEntry({ cwd: '/project', errors: [], skills: [{
    name: 'fixture:report', path: '/codex/plugins/cache/market/fixture/1/skills/report/SKILL.md',
    description: 'Installed description', shortDescription: 'Installed short', scope: 'system', pluginId: selector.id, enabled: false,
    interface: { displayName: 'Installed name', shortDescription: 'Interface short', defaultPrompt: 'Build the report with this skill.\nKeep the current project.',
      brandColor: '#123456', iconSmall: '/cache/icons/small.png', iconLarge: '/cache/icons/large.jpeg' },
  }] });
  const expected = { ...structuredClone(entry.skills[0]), cwd: entry.cwd };
  entry.skills[0].dependencies = { command: 'command-canary' };
  entry.skills[0].interface.iconSmall = '/private-icon-canary.png';
  entry.skills[0].interface.private = 'interface-canary';
  entry.private = 'entry-canary';
  const before = structuredClone(entry);
  const result = projectPluginDetail(native, selected, [entry]);
  assert.deepEqual(result.skills[0].installedSkill, expected);
  assert.equal(result.skills[0].enabled, true);
  assert.equal(result.skills[0].installedSkill.enabled, false);
  assert.deepEqual(result.skills[0].installedSkill.icons, ['small', 'large']);
  assert.equal(Object.hasOwn(result.skills[0], 'path'), false);
  assert.equal(/canary|dependencies|iconSmall/.test(JSON.stringify(result)), false);
  assert.deepEqual(entry, before);
  result.skills[0].installedSkill.icons.push('small');
  result.skills[0].installedSkill.interface.defaultPrompt = 'Changed response';
  assert.deepEqual(entry, before);
});

test('plugin skill matching follows exact path, full name, then one comparable name without guessing basenames', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const cases = [
    {
      declared: { name: 'fixture:report', path: '/cache/exact/SKILL.md' },
      installed: [listedSkill({ name: 'fixture:renamed', path: '/cache/exact/SKILL.md' }), listedSkill()],
      expected: '/cache/exact/SKILL.md',
    },
    {
      declared: { name: 'fixture:Daily-Task', path: '/source/skills/daily/SKILL.md' },
      installed: [listedSkill({ name: 'fixture:daily_task', path: '/cache/comparable/SKILL.md' }),
        listedSkill({ name: 'fixture:Daily-Task', path: '/cache/exact-name/SKILL.md' })],
      expected: '/cache/exact-name/SKILL.md',
    },
    {
      declared: { name: 'report' }, installed: [listedSkill()], expected: listedSkill().path,
    },
    {
      declared: { name: 'report', path: null }, installed: [listedSkill()], expected: listedSkill().path,
    },
    {
      declared: { name: '  Fixture: Report-Builder  ', path: '/source/report/SKILL.md' },
      installed: [listedSkill({ name: 'fixture:report_builder' })], expected: listedSkill().path,
    },
    {
      declared: { name: 'report', path: '/source/report/SKILL.md' }, installed: [listedSkill()], expected: null,
    },
    {
      declared: { name: 'fixture:unrelated', path: '/source/skills/report/SKILL.md' }, installed: [listedSkill()], expected: null,
    },
  ];
  for (const { declared, installed, expected } of cases) {
    const native = detail(undefined, { skills: [{ description: 'Declared skill', enabled: true, ...declared }] });
    const result = projectPluginDetail(native, selected, [skillEntry(installed)]);
    assert.equal(result.skills[0].installedSkill?.path ?? null, expected, JSON.stringify(declared));
  }
});

test('plugin skill joins deduplicate the same installed path across roots and leave distinct-path name conflicts unmatched', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const declared = detail(undefined, { skills: [{ name: 'fixture:report', description: 'Report', enabled: true }] });
  const duplicate = projectPluginDetail(declared, selected, [skillEntry(), skillEntry(undefined, { cwd: '/another-project' })]);
  assert.equal(duplicate.skills[0].installedSkill.cwd, '/project');
  assert.equal(duplicate.skills[0].installedSkill.path, listedSkill().path);
  const exactNameConflict = projectPluginDetail(declared, selected, [skillEntry([
    listedSkill(), listedSkill({ path: '/cache/another-installation/SKILL.md' }),
  ])]);
  assert.equal(exactNameConflict.skills[0].installedSkill, null);
  const comparableNameConflict = projectPluginDetail(detail(undefined, { skills: [
    { name: 'fixture:daily task', description: 'Daily', enabled: true },
  ] }), selected, [skillEntry([
    listedSkill({ name: 'fixture:daily-task', path: '/cache/daily-1/SKILL.md' }),
    listedSkill({ name: 'fixture:daily_task', path: '/cache/daily-2/SKILL.md' }),
  ])]);
  assert.equal(comparableNameConflict.skills[0].installedSkill, null);
});

test('plugin skill joins exclude foreign owners before matching and allow unique historical metadata without an owner', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const native = detail(undefined, { skills: [{ name: 'fixture:report', description: 'Report', path: '/source/report/SKILL.md', enabled: true }] });
  const foreign = listedSkill({ pluginId: 'fixture@another-market', path: '/source/report/SKILL.md' });
  assert.equal(projectPluginDetail(native, selected, [skillEntry([foreign])]).skills[0].installedSkill, null);
  const own = projectPluginDetail(native, selected, [skillEntry([foreign, listedSkill()])]).skills[0].installedSkill;
  assert.equal(own.pluginId, selector.id);
  assert.equal(own.path, listedSkill().path);
  for (const pluginId of [null, '']) {
    const result = projectPluginDetail(native, selected, [skillEntry([listedSkill({ pluginId })])]);
    assert.equal(result.skills[0].installedSkill.pluginId, pluginId);
    assert.equal(result.skills[0].installedSkill.name, 'fixture:report');
  }
  const conflicting = projectPluginDetail(native, selected, [skillEntry([
    listedSkill({ pluginId: null }), listedSkill({ path: '/cache/second/SKILL.md' }),
  ])]);
  assert.equal(conflicting.skills[0].installedSkill, null);
});

test('detail preserves per-root skill scan errors while successful roots remain usable and unknown fields stay private', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  const native = detail(undefined, { skills: [{ name: 'fixture:report', description: 'Report', enabled: true }] });
  const result = projectPluginDetail(native, selected, [
    skillEntry([], { cwd: '/missing-project', errors: [{ path: '/missing-project', message: 'Directory is unavailable', private: 'error-canary' }] }),
    skillEntry(undefined, { errors: [{ path: '/project/.agents/skills/bad/SKILL.md', message: 'Invalid YAML\nTry again', raw: 'raw-canary' }] }),
  ]);
  assert.equal(result.skills[0].installedSkill.cwd, '/project');
  assert.deepEqual(result.skillsErrors, [
    { cwd: '/missing-project', path: '/missing-project', message: 'Directory is unavailable' },
    { cwd: '/project', path: '/project/.agents/skills/bad/SKILL.md', message: 'Invalid YAML\nTry again' },
  ]);
  assert.equal(JSON.stringify(result).includes('canary'), false);
});

test('detail rejects identity changes and malformed included metadata instead of guessing state', () => {
  const selected = selectInstalledPlugin(listing(), selector);
  for (const native of [detail(summary({ id: 'different@market' })), detail(summary({ name: 'different' })), detail(summary({ installed: false })),
    detail(undefined, { marketplaceName: 'different' }), detail(undefined, { marketplacePath: '/different/marketplace.json' })]) {
    assert.throws(() => projectPluginDetail(native, selected), { status: 409, code: 'PLUGINS_STALE' });
  }
  for (const native of [detail(undefined, { skills: null }), detail(undefined, { apps: [{ id: 'app', name: {} }] }),
    detail(undefined, { skills: [{ name: 'skill', description: 'Skill', enabled: 'true' }] }),
    detail(undefined, { hooks: [{ key: 'hook', eventName: 'unknown-event', command: 'private-canary' }] }),
    detail(undefined, { scheduledTasks: [{ key: 'task', name: 'Task', schedule: { type: 'unknown', prompt: 'private-canary' } }] }),
    detail(undefined, { scheduledTasks: [{ key: 'task', name: 'Task', schedule: { type: 'weekly', time: '09:00', days: ['unknown'] } }] })]) {
    assert.throws(() => projectPluginDetail(native, selected), cause => cause.status === 502 && cause.code === 'PLUGINS_PROTOCOL_INVALID'
      && !cause.message.includes('private-canary'));
  }
  const remote = summary({ source: { type: 'remote' }, remotePluginId: 'canonical-remote' });
  const remoteSelected = selectInstalledPlugin(listing([remote]), selector);
  const read = projectPluginDetail(detail(summary({ source: { type: 'remote' } })), remoteSelected);
  assert.equal(read.plugin.key, 'canonical-remote');
  assert.equal(read.plugin.capabilities.enableDisabledReason, 'remote_service_required');
});

test('configuration preflight selects the last native user layer and never invents a file or version', () => {
  const result = pluginWritePreflight({ config: { token: 'config-canary' }, origins: { private: 'origin-canary' }, layers: [
    { name: { type: 'user', file: '/codex/config.toml' }, version: 'old', config: { secret: 'layer-canary' } },
    { name: { type: 'project', dotCodexFolder: '/project/.codex' }, version: 'project-version' },
    { name: { type: 'user', file: '/codex/profiles/profile.toml', profile: 'profile' }, version: 'profile-version', config: { secret: 'layer-canary' } },
  ] });
  assert.deepEqual(result, { filePath: '/codex/profiles/profile.toml', expectedVersion: 'profile-version' });
  assert.equal(JSON.stringify(result).includes('canary'), false);
  for (const native of [null, {}, { layers: [] }, { layers: [{ name: { type: 'project', dotCodexFolder: '/project/.codex' }, version: 'v' }] },
    { layers: [{ name: { type: 'user', file: 'relative' }, version: 'v' }] },
    { layers: [{ name: { type: 'user', file: '/nul\0path' }, version: 'v' }] },
    { layers: [{ name: { type: 'user', file: '/codex/config.toml' }, version: '' }] },
    { layers: [{ name: { type: 'user', file: '/codex/config.toml' }, version: 'v', disabledReason: 'private-canary' }] },
    { layers: [{ name: { type: 'user', file: '/codex/config.toml' }, version: 'v' }, { name: { type: 'user', file: '/last.toml' } }] }]) {
    assert.throws(() => pluginWritePreflight(native), cause => cause.status === 409 && cause.code === 'PLUGIN_CONFIG_UNAVAILABLE'
      && !cause.message.includes('private-canary'));
  }
});

test('write receipt preserves overridden status without exposing config metadata and treats malformed receipts as uncertain', () => {
  for (const status of ['ok', 'okOverridden']) assert.deepEqual(pluginWriteReceipt({ status, filePath: '/codex/config.toml', version: 'new-version',
    overriddenMetadata: { effectiveValue: { token: 'private-canary' }, message: 'private-canary', overridingLayer: { config: 'private-canary' } } }), { status });
  for (const native of [null, {}, { status: 'pending', filePath: '/codex/config.toml', version: 'v' },
    { status: 'ok', filePath: 'relative', version: 'v' }, { status: 'ok', filePath: '/codex/config.toml', version: '' },
    { status: 'okOverridden', filePath: '/codex/config.toml', version: { secret: 'private-canary' } }]) {
    assert.throws(() => pluginWriteReceipt(native), cause => cause.status === 502 && cause.code === 'PLUGIN_RESULT_UNCONFIRMED'
      && cause.uncertain === true && !cause.message.includes('private-canary'));
  }
});

test('plugin icons permit only declared local bitmap variants within their exact package root', async t => {
  const h = await fixture(t);
  assert.deepEqual(await readPluginIcon(h.selected), { mime: 'image/png', content: png });
  for (const [extension, bytes, mime] of [['jpg', Buffer.from('ffd8ffe0', 'hex'), 'image/jpeg'],
    ['gif', Buffer.from('GIF89a'), 'image/gif'], ['webp', Buffer.from('524946460400000057454250', 'hex'), 'image/webp']]) {
    const path = join(h.directory, `dark.${extension}`);
    await writeFile(path, bytes);
    h.plugin.interface.logoDark = path;
    assert.deepEqual(await readPluginIcon(h.selected, 'dark'), { mime, content: bytes });
  }
  h.plugin.interface.composerIcon = h.icon;
  assert.deepEqual(await readPluginIcon(h.selected, 'composer'), { mime: 'image/png', content: png });
  for (const variant of ['', 'unknown', 'toString']) await assert.rejects(readPluginIcon(h.selected, variant), { status: 400, code: 'PLUGIN_INPUT_INVALID' });
  for (const path of [undefined, 'relative.png', 'https://private.example/icon.png', join(h.directory, 'logo.svg')]) {
    await assert.rejects(readPluginIcon({ ...h.selected, plugin: { ...h.plugin, interface: { logo: path } } }), { status: 415, code: 'PLUGIN_ICON_UNSUPPORTED' });
  }
  for (const source of [{ type: 'remote' }, { type: 'git', url: 'https://example.invalid' }, { type: 'npm', package: 'plugin' }]) {
    await assert.rejects(readPluginIcon({ ...h.selected, plugin: { ...h.plugin, source } }), { status: 415, code: 'PLUGIN_ICON_UNSUPPORTED' });
  }
  const alias = join(h.root, 'alias');
  await symlink(h.directory, alias, 'dir');
  assert.deepEqual(await readPluginIcon({ ...h.selected, plugin: { ...h.plugin, source: { type: 'local', path: alias }, interface: { logo: join(alias, 'logo.png') } } }),
    { mime: 'image/png', content: png });
});

test('plugin icon escapes, missing and special files, forged image data, and oversize reads fail safely', async t => {
  const h = await fixture(t);
  const outside = join(h.root, 'private.png');
  await writeFile(outside, png);
  await assert.rejects(readPluginIcon({ ...h.selected, plugin: { ...h.plugin, interface: { logo: outside } } }), { status: 403, code: 'PLUGIN_ICON_FORBIDDEN' });
  await rm(h.icon);
  await symlink(outside, h.icon);
  await assert.rejects(readPluginIcon(h.selected), { status: 403, code: 'PLUGIN_ICON_FORBIDDEN' });
  await rm(h.icon);
  await assert.rejects(readPluginIcon(h.selected), { status: 404, code: 'PLUGIN_ICON_NOT_FOUND' });
  await mkdir(h.icon);
  await assert.rejects(readPluginIcon(h.selected), { status: 415, code: 'PLUGIN_ICON_UNSUPPORTED' });
  await rm(h.icon, { recursive: true });
  await writeFile(h.icon, '<svg>private-canary</svg>');
  await assert.rejects(readPluginIcon(h.selected), { status: 415, code: 'PLUGIN_ICON_UNSUPPORTED' });
  await truncate(h.icon, 10 * 1024 * 1024 + 1);
  await assert.rejects(readPluginIcon(h.selected), { status: 413, code: 'PLUGIN_ICON_TOO_LARGE' });
});

test('plugin icon file and final symlink replacements after authorization never return substituted bytes', async t => {
  for (const replacement of ['regular-file', 'symlink']) await t.test(replacement, async t => {
    const h = await fixture(t);
    const outside = join(h.root, 'private.png');
    await writeFile(outside, png);
    const originalOpen = fs.open;
    let intercepted = false;
    mockBuiltin(t, 'open', async (path, ...args) => {
      if (path === h.icon && !intercepted) {
        intercepted = true;
        await rename(path, join(h.directory, 'previous.png'));
        if (replacement === 'symlink') await symlink(outside, path);
        else await writeFile(path, png);
      }
      return originalOpen(path, ...args);
    });
    await assert.rejects(readPluginIcon(h.selected), { status: replacement === 'symlink' ? 403 : 409 });
    assert.equal(intercepted, true);
  });
});

test('plugin icon fd verification detects a replaced package parent even when stat and open agree', async t => {
  const h = await fixture(t);
  const outside = join(h.root, 'outside');
  await mkdir(outside);
  await writeFile(join(outside, 'logo.png'), png);
  const originalStat = fs.stat;
  let intercepted = false;
  mockBuiltin(t, 'stat', async (path, ...args) => {
    if (path === h.icon && !intercepted) {
      intercepted = true;
      await rename(h.directory, join(h.root, 'previous-plugin'));
      await symlink(outside, h.directory, 'dir');
    }
    return originalStat(path, ...args);
  });
  await assert.rejects(readPluginIcon(h.selected), { status: 409, code: 'PLUGINS_STALE' });
  assert.equal(intercepted, true);
});

test('plugin image growth is bounded and unavailable fd verification never permits unchecked reads', async t => {
  await t.test('growth', async t => {
    const h = await fixture(t);
    const originalOpen = fs.open;
    let intercepted = false;
    mockBuiltin(t, 'open', async (...args) => {
      const handle = await originalOpen(...args);
      const originalRead = handle.read.bind(handle);
      t.mock.method(handle, 'read', async (...readArgs) => {
        if (!intercepted) { intercepted = true; await truncate(h.icon, 10 * 1024 * 1024 + 1); }
        return originalRead(...readArgs);
      });
      return handle;
    });
    await assert.rejects(readPluginIcon(h.selected), { status: 413, code: 'PLUGIN_ICON_TOO_LARGE' });
    assert.equal(intercepted, true);
  });
  await t.test('verification-unavailable', async t => {
    const h = await fixture(t);
    mockBuiltin(t, 'readlink', async () => { throw Object.assign(new Error('private-canary'), { code: 'EACCES' }); });
    await assert.rejects(readPluginIcon(h.selected), cause => cause.status === 501 && cause.code === 'PLUGIN_ICON_VERIFICATION_UNAVAILABLE'
      && !cause.message.includes('private-canary'));
  });
});
