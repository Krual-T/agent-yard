import { realpath } from 'node:fs/promises';
import { BITMAP_LIMIT, bitmapMime, inside, localPath, readLocalResource } from './local-resources.mjs';

const sourceTypes = new Set(['local', 'git', 'npm', 'remote']);
const hiddenBundledNames = new Set(['codex-app-tools', 'unified-computer-use']);
const hostPluginIds = new Set(['browser', 'computer-use', 'unified-computer-use', 'chrome', 'chrome-dev', 'chrome-internal']
  .map(name => `${name}@openai-bundled`));
const iconFields = { logo: 'logo', dark: 'logoDark', composer: 'composerIcon' };
const hookEvents = new Set(['preToolUse', 'permissionRequest', 'postToolUse', 'preCompact', 'postCompact',
  'sessionStart', 'sessionEnd', 'userPromptSubmit', 'subagentStart', 'subagentStop', 'stop', 'interrupt']);
const weekdays = new Set(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);

export function pluginError(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

function protocolError() {
  return pluginError('Codex 插件数据返回格式无效。', 502, 'PLUGINS_PROTOCOL_INVALID');
}

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value) {
  if (typeof value !== 'string') throw protocolError();
  return value;
}

function identifier(value) {
  if (typeof value !== 'string' || !value || value.includes('\0')) throw protocolError();
  return value;
}

function nullableText(value) {
  return value == null ? null : text(value);
}

function strings(value) {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) throw protocolError();
  return [...value];
}

function face(value) {
  if (value != null && !record(value)) throw protocolError();
  return value ?? null;
}

function marketplacePath(value) {
  if (value == null) return null;
  if (!localPath(value)) throw protocolError();
  return value;
}

function hidden(plugin, marketplace) {
  return hiddenBundledNames.has(plugin.name)
    && (marketplace.name === 'openai-bundled' || plugin.id === `${plugin.name}@openai-bundled`);
}

function pluginRow(plugin, marketplace) {
  if (!record(plugin) || typeof plugin.installed !== 'boolean' || typeof plugin.enabled !== 'boolean'
    || !record(plugin.source) || !sourceTypes.has(plugin.source.type)) throw protocolError();
  const id = identifier(plugin.id);
  const name = identifier(plugin.name);
  const sourceType = plugin.source.type;
  if (sourceType === 'local' && !localPath(plugin.source.path)) throw protocolError();
  if (sourceType === 'git') identifier(plugin.source.url);
  if (sourceType === 'npm') identifier(plugin.source.package);
  const display = face(plugin.interface);
  const availability = plugin.availability ?? 'AVAILABLE';
  if (!['AVAILABLE', 'DISABLED_BY_ADMIN'].includes(availability)) throw protocolError();
  const disabledReason = nullableText(plugin.disabledReason);
  const installedAt = plugin.installedAt ?? null;
  if (installedAt !== null && !Number.isSafeInteger(installedAt)) throw protocolError();
  if (plugin.shareContext != null && !record(plugin.shareContext)) throw protocolError();
  const remoteId = plugin.remotePluginId == null ? null : identifier(plugin.remotePluginId);
  const sharedId = plugin.shareContext?.remotePluginId == null ? null : identifier(plugin.shareContext.remotePluginId);
  let enableDisabledReason = null;
  if (availability === 'DISABLED_BY_ADMIN' || disabledReason === 'disabled_by_admin') enableDisabledReason = 'admin';
  else if (disabledReason?.trim()) enableDisabledReason = 'unavailable';
  else if (sourceType === 'remote') enableDisabledReason = 'remote_service_required';
  else if (hostPluginIds.has(id)) enableDisabledReason = 'host_sync_required';
  else if (/[.\[\]"'\s]/u.test(id)) enableDisabledReason = 'unsupported_identity';
  return {
    key: remoteId ?? sharedId ?? id,
    selector: { id, marketplaceName: marketplace.name, marketplacePath: marketplace.path ?? null },
    name, displayName: nullableText(display?.displayName), description: nullableText(display?.shortDescription),
    keywords: strings(plugin.keywords ?? []), enabled: plugin.enabled, installedAt,
    version: nullableText(plugin.version), localVersion: nullableText(plugin.localVersion),
    sourceType, availability, disabledReason,
    marketplaceDisplayName: nullableText(marketplace.interface?.displayName),
    developerName: nullableText(display?.developerName), brandColor: nullableText(display?.brandColor),
    icons: sourceType === 'local' ? Object.keys(iconFields).filter(variant => bitmapMime(display?.[iconFields[variant]]) !== undefined) : [],
    capabilities: { canEnable: enableDisabledReason === null, enableDisabledReason },
  };
}

function catalogRow(plugin, marketplace) {
  const row = pluginRow(plugin, marketplace);
  if (!['NOT_AVAILABLE', 'AVAILABLE', 'INSTALLED_BY_DEFAULT'].includes(plugin.installPolicy)
    || !['ON_INSTALL', 'ON_USE'].includes(plugin.authPolicy)) throw protocolError();
  return { ...row, installed: plugin.installed, installPolicy: plugin.installPolicy, authPolicy: plugin.authPolicy,
    category: nullableText(plugin.interface?.category),
    ...(!plugin.installed ? { icons: [], capabilities: { canEnable: false, enableDisabledReason: 'not_installed' } } : {}),
  };
}

function inventory(nativeResult, catalog = false) {
  if (!record(nativeResult) || !Array.isArray(nativeResult.marketplaces)) throw protocolError();
  const errors = nativeResult.marketplaceLoadErrors ?? [];
  if (!Array.isArray(errors)) throw protocolError();
  const marketplaceLoadErrors = errors.map(error => {
    if (!record(error) || !localPath(error.marketplacePath)) throw protocolError();
    return { marketplacePath: error.marketplacePath, message: text(error.message) };
  });
  const marketplaces = [];
  const entries = [];
  const seenMarkets = new Set();
  for (const marketplace of nativeResult.marketplaces) {
    if (!record(marketplace) || !Array.isArray(marketplace.plugins)) throw protocolError();
    const name = identifier(marketplace.name);
    const path = marketplacePath(marketplace.path);
    const display = face(marketplace.interface);
    const projected = { name, path, displayName: nullableText(display?.displayName) };
    const marketKey = `${name}\0${path ?? ''}`;
    if (!seenMarkets.has(marketKey)) { seenMarkets.add(marketKey); marketplaces.push(projected); }
    for (const plugin of marketplace.plugins) {
      const row = catalog ? catalogRow(plugin, marketplace) : pluginRow(plugin, marketplace);
      if (catalog || plugin.installed) entries.push({ marketplace, plugin, row });
    }
  }
  return { marketplaces, entries, marketplaceLoadErrors };
}

function uniquePlugins(snapshot) {
  const entries = new Map();
  for (const entry of snapshot.entries) {
    if (hidden(entry.plugin, entry.marketplace)) continue;
    const previous = entries.get(entry.row.key);
    if (!previous || !previous.plugin.installed && entry.plugin.installed
      || previous.plugin.installed === entry.plugin.installed && previous.plugin.interface == null && entry.plugin.interface != null) {
      entries.set(entry.row.key, entry);
    }
  }
  return [...entries.values()].map(entry => entry.row);
}

export function projectPluginInventory(nativeResult) {
  const snapshot = inventory(nativeResult);
  const plugins = uniquePlugins(snapshot).sort((left, right) => (right.installedAt ?? 0) - (left.installedAt ?? 0));
  return { plugins, marketplaces: snapshot.marketplaces, marketplaceLoadErrors: snapshot.marketplaceLoadErrors };
}

export function projectPluginCatalog(nativeResult) {
  const snapshot = inventory(nativeResult, true);
  return { plugins: uniquePlugins(snapshot), marketplaces: snapshot.marketplaces, marketplaceLoadErrors: snapshot.marketplaceLoadErrors,
    featuredPluginIds: nativeResult.featuredPluginIds === undefined ? [] : strings(nativeResult.featuredPluginIds) };
}

function selectPlugin(nativeResult, selector, catalog) {
  if (!record(selector) || Object.keys(selector).length !== 3 || !['id', 'marketplaceName', 'marketplacePath'].every(key => Object.hasOwn(selector, key))
    || typeof selector.id !== 'string' || !selector.id || selector.id.includes('\0')
    || typeof selector.marketplaceName !== 'string' || !selector.marketplaceName || selector.marketplaceName.includes('\0')
    || selector.marketplacePath !== null && !localPath(selector.marketplacePath)) {
    throw pluginError('插件操作参数无效。', 400, 'PLUGIN_INPUT_INVALID');
  }
  const snapshot = inventory(nativeResult, catalog);
  const missing = catalog ? '没有找到这个插件，请刷新插件目录。' : '没有找到这个已安装插件，请刷新插件列表。';
  const matches = snapshot.entries.filter(entry => entry.plugin.id === selector.id
    && entry.marketplace.name === selector.marketplaceName && (entry.marketplace.path ?? null) === selector.marketplacePath);
  if (matches.some(entry => hidden(entry.plugin, entry.marketplace))) {
    throw pluginError(missing, 404, 'PLUGIN_NOT_FOUND');
  }
  if (matches.length > 1) throw protocolError();
  if (matches.length === 1) return matches[0];
  if (snapshot.marketplaceLoadErrors.some(error => error.marketplacePath === selector.marketplacePath)) {
    throw pluginError('这个插件来源暂时无法读取，请刷新后重试。', 502, 'PLUGIN_MARKETPLACE_UNAVAILABLE');
  }
  throw pluginError(missing, 404, 'PLUGIN_NOT_FOUND');
}

export function selectInstalledPlugin(nativeResult, selector) {
  return selectPlugin(nativeResult, selector, false);
}

export function selectCatalogPlugin(nativeResult, selector) {
  return selectPlugin(nativeResult, selector, true);
}

function skillMetadata(skill) {
  if (!record(skill) || typeof skill.enabled !== 'boolean') throw protocolError();
  const display = face(skill.interface);
  return { name: identifier(skill.name), description: text(skill.description), shortDescription: nullableText(skill.shortDescription), enabled: skill.enabled,
    interface: display === null ? null : { displayName: nullableText(display.displayName), shortDescription: nullableText(display.shortDescription), brandColor: nullableText(display.brandColor) } };
}

function installedSkillMetadata(skill, cwd) {
  const metadata = skillMetadata(skill);
  const icons = strings(skill.icons);
  if (!['user', 'repo', 'system', 'admin'].includes(skill.scope)
    || icons.some(icon => !['small', 'large'].includes(icon))) throw protocolError();
  return { ...metadata, cwd, path: text(skill.path), scope: skill.scope, pluginId: nullableText(skill.pluginId),
    interface: metadata.interface === null ? null : { ...metadata.interface, defaultPrompt: nullableText(skill.interface.defaultPrompt) }, icons };
}

function installedSkillData(data, pluginId) {
  if (!Array.isArray(data)) throw protocolError();
  const byPath = new Map(), errors = [];
  for (const entry of data) {
    if (!record(entry) || !Array.isArray(entry.skills) || !Array.isArray(entry.errors)) throw protocolError();
    const cwd = text(entry.cwd);
    for (const error of entry.errors) {
      if (!record(error)) throw protocolError();
      errors.push({ cwd, path: text(error.path), message: text(error.message) });
    }
    for (const skill of entry.skills) {
      const projected = installedSkillMetadata(skill, cwd);
      if (projected.pluginId && projected.pluginId !== pluginId) continue;
      if (!byPath.has(projected.path)) byPath.set(projected.path, projected);
    }
  }
  return { skills: [...byPath.values()], errors };
}

function comparableSkillName(name) {
  return name.trim().toLowerCase().split(':').map(part => part.replace(/[\s_-]+/g, '')).join(':');
}

function matchingInstalledSkill(skill, pluginName, installed) {
  const path = nullableText(skill.path);
  const exactPath = path ? installed.find(candidate => candidate.path === path) : undefined;
  if (exactPath) return exactPath;
  let name = skill.name;
  if (!path && !name.includes(':')) {
    if (!pluginName.trim()) return null;
    name = `${pluginName.trim()}:${name}`;
  }
  const exactNames = installed.filter(candidate => candidate.name === name);
  if (exactNames.length) return exactNames.length === 1 ? exactNames[0] : null;
  const comparable = comparableSkillName(name);
  const matches = installed.filter(candidate => comparableSkillName(candidate.name) === comparable);
  return matches.length === 1 ? matches[0] : null;
}

function scheduleMetadata(schedule) {
  if (!record(schedule)) throw protocolError();
  const days = value => {
    const result = strings(value);
    if (result.some(day => !weekdays.has(day))) throw protocolError();
    return result;
  };
  if (schedule.type === 'hourly') {
    if (!Number.isInteger(schedule.intervalHours) || schedule.intervalHours < 0 || schedule.intervalHours > 0xffffffff) throw protocolError();
    return { type: 'hourly', intervalHours: schedule.intervalHours, days: schedule.days == null ? null : days(schedule.days) };
  }
  if (schedule.type === 'daily' || schedule.type === 'weekdays') return { type: schedule.type, time: text(schedule.time) };
  if (schedule.type === 'weekly') return { type: 'weekly', days: days(schedule.days), time: text(schedule.time) };
  throw protocolError();
}

function detailRow(nativePlugin, selected, catalog = false) {
  if (!record(nativePlugin) || !record(nativePlugin.summary)) throw protocolError();
  const name = identifier(nativePlugin.marketplaceName);
  const path = marketplacePath(nativePlugin.marketplacePath);
  const row = catalog ? catalogRow(nativePlugin.summary, selected.marketplace) : pluginRow(nativePlugin.summary, selected.marketplace);
  if (row.selector.id !== selected.plugin.id || row.name !== selected.plugin.name
    || (catalog ? row.key !== selected.row.key || nativePlugin.summary.installed !== selected.plugin.installed : !nativePlugin.summary.installed)
    || name !== selected.marketplace.name || path !== (selected.marketplace.path ?? null)) {
    throw pluginError('插件身份已变化，请刷新后重试。', 409, 'PLUGINS_STALE');
  }
  return { ...row, key: selected.row.key };
}

function detailMetadata(nativePlugin, row, installed = null) {
  for (const field of ['skills', 'apps', 'mcpServers', 'hooks']) if (!Array.isArray(nativePlugin[field])) throw protocolError();
  if (nativePlugin.scheduledTasks != null && !Array.isArray(nativePlugin.scheduledTasks)) throw protocolError();
  return {
    plugin: row, description: nullableText(nativePlugin.description),
    skills: nativePlugin.skills.map(skill => ({ ...skillMetadata(skill),
      installedSkill: installed === null ? null : matchingInstalledSkill(skill, row.name, installed.skills) })),
    skillsErrors: installed?.errors ?? [],
    apps: nativePlugin.apps.map(app => {
      if (!record(app)) throw protocolError();
      return { id: identifier(app.id), name: text(app.name), description: nullableText(app.description), category: nullableText(app.category) };
    }),
    mcpServers: strings(nativePlugin.mcpServers),
    hooks: nativePlugin.hooks.map(hook => {
      if (!record(hook) || !hookEvents.has(hook.eventName)) throw protocolError();
      return { key: identifier(hook.key), eventName: hook.eventName };
    }),
    scheduledTasks: nativePlugin.scheduledTasks == null ? null : nativePlugin.scheduledTasks.map(task => {
      if (!record(task)) throw protocolError();
      return { key: identifier(task.key), name: text(task.name), schedule: scheduleMetadata(task.schedule) };
    }),
  };
}

export function projectPluginDetail(nativePlugin, selected, skillsData = []) {
  const row = detailRow(nativePlugin, selected);
  return detailMetadata(nativePlugin, row, installedSkillData(skillsData, selected.plugin.id));
}

export function projectPluginCatalogDetail(nativePlugin, selected) {
  return detailMetadata(nativePlugin, detailRow(nativePlugin, selected, true));
}

export function pluginWritePreflight(configReadResult) {
  const layer = record(configReadResult) && Array.isArray(configReadResult.layers)
    ? configReadResult.layers.filter(layer => record(layer) && layer.name?.type === 'user').at(-1) : null;
  if (!layer || !localPath(layer.name.file) || typeof layer.version !== 'string' || !layer.version || layer.disabledReason != null) {
    throw pluginError('无法核对用户配置版本，请刷新后重试。', 409, 'PLUGIN_CONFIG_UNAVAILABLE');
  }
  return { filePath: layer.name.file, expectedVersion: layer.version };
}

export function pluginWriteReceipt(configWriteResult) {
  if (!record(configWriteResult) || !['ok', 'okOverridden'].includes(configWriteResult.status)
    || !localPath(configWriteResult.filePath) || typeof configWriteResult.version !== 'string' || !configWriteResult.version) {
    throw Object.assign(pluginError('插件设置结果待确认，请刷新插件列表核对。', 502, 'PLUGIN_RESULT_UNCONFIRMED'), { uncertain: true });
  }
  return { status: configWriteResult.status };
}

function iconError(cause) {
  if (cause.resourceCode === 'unsupported' || cause.resourceCode === 'invalid-image') return pluginError('这个插件图标格式暂不支持预览。', 415, 'PLUGIN_ICON_UNSUPPORTED');
  if (cause.resourceCode === 'verification-unavailable') return pluginError('当前环境无法核对插件图标的实际读取目标。', 501, 'PLUGIN_ICON_VERIFICATION_UNAVAILABLE');
  if (cause.resourceCode === 'stale') return pluginError('插件图标已变化，请刷新后重试。', 409, 'PLUGINS_STALE');
  if (cause.resourceCode === 'too-large') return pluginError('插件图标过大，无法预览。', 413, 'PLUGIN_ICON_TOO_LARGE');
  if (cause.status) return cause;
  if (['ENOENT', 'ENOTDIR'].includes(cause.code)) return pluginError('插件图标不存在，请刷新插件列表。', 404, 'PLUGIN_ICON_NOT_FOUND');
  if (['EACCES', 'EPERM', 'ELOOP'].includes(cause.code)) return pluginError('无法访问这个插件图标。', 403, 'PLUGIN_ICON_FORBIDDEN');
  return pluginError('插件图标读取失败。', 500, 'PLUGIN_ICON_READ_FAILED');
}

export async function readPluginIcon(selected, variant = 'logo') {
  try {
    if (!Object.hasOwn(iconFields, variant)) throw pluginError('插件图标参数无效。', 400, 'PLUGIN_INPUT_INVALID');
    const source = selected.plugin.source;
    const path = selected.plugin.interface?.[iconFields[variant]];
    const mime = bitmapMime(path);
    if (source.type !== 'local' || !localPath(source.path) || !mime) throw pluginError('这个插件没有可预览的本地图标。', 415, 'PLUGIN_ICON_UNSUPPORTED');
    const root = await realpath(source.path);
    const canonical = await realpath(path);
    if (!inside(root, canonical)) throw pluginError('图标指向了插件目录外的文件。', 403, 'PLUGIN_ICON_FORBIDDEN');
    return { mime, content: await readLocalResource({ canonical, limit: BITMAP_LIMIT, mime }) };
  } catch (cause) { throw iconError(cause); }
}
