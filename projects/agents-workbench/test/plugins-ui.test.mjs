import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { pluginDisplayName, normalizePluginSearch, visiblePlugins, pluginDisabledReason, pluginSchedule } from '../public/plugins.mjs';

const source = (await readFile(new URL('../public/plugins.mjs', import.meta.url), 'utf8')).replace(/^import .+;\n/, '').replaceAll('export function ', 'function ');
const skillsSource = (await readFile(new URL('../public/skills.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((done, fail) => { resolve = done; reject = fail; }); return { promise, resolve, reject }; }
const plugin = (name = 'imagegen', fields = {}) => ({ key: `remote-${name}`, selector: { id: `${name}@local`, marketplaceName: 'local', marketplacePath: '/plugins/local' }, name, displayName: null, description: `Description of ${name}`, keywords: [], enabled: true, installedAt: null, version: '1.0.0', localVersion: null, sourceType: 'local', availability: 'AVAILABLE', disabledReason: null, marketplaceDisplayName: 'Local plugins', developerName: null, brandColor: null, icons: [], capabilities: { canEnable: true, enableDisabledReason: null }, ...fields });
const inventory = (plugins = [plugin()], fields = {}) => ({ plugins, marketplaces: [{ name: 'local', path: '/plugins/local', displayName: 'Local plugins' }], marketplaceLoadErrors: [], scopeErrors: [], ...fields });
const directory = (plugins = [plugin('imagegen', { installed: true })], fields = {}) => inventory(plugins, { featuredPluginIds: [], ...fields });
const details = (item, fields = {}) => ({ plugin: item, description: `# ${item.name}\n\nPlugin introduction.`, skills: [], skillsErrors: [], apps: [], mcpServers: [], hooks: [], scheduledTasks: null, ...fields });
const installedSkill = (name = 'imagegen:create', fields = {}) => ({ cwd: '/projects/A', name, path: `/cache/plugins/imagegen/skills/${name.split(':').at(-1)}/SKILL.md`, pluginId: 'imagegen@local', scope: 'user', enabled: true, description: `Installed ${name}`, shortDescription: null, interface: null, icons: ['small', 'large'], ...fields });
const includedSkill = (skill = installedSkill(), fields = {}) => ({ name: skill.name, description: 'Source description', enabled: true, path: `/source/runtime/${skill.name}/SKILL.md`, installedSkill: skill, ...fields });

function harness({ data = inventory(), catalogData = null, initial = {}, detailFields = {}, initialLocation = '?thread=thread-a&view=plugins', markdown = '---\nname: create\n---\n# Create\n\nSkill instructions.\n' } = {}) {
  const calls = [], visibility = [], notices = [], rendered = [], copies = [], tries = [], documentListeners = new Map(), themeObservers = [], themeListeners = [], resizeObservers = [], locations = [];
  const current = { cwds: ['/default', '/projects/A', '/projects/B'], connected: true, supported: true, generation: 1, canTry: true, currentCwd: '/projects/B', ...initial };
  const matches = (element, selector) => {
    if (selector.startsWith('.')) return element.className.split(' ').includes(selector.slice(1));
    if (selector.startsWith('#')) return element.id === selector.slice(1);
    const attribute = selector.match(/^\[([^=\]^]+)(\^?=)?(?:"([^"]*)")?\]$/);
    if (attribute) {
      const name = attribute[1], value = name.startsWith('data-') ? element.dataset[name.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] : element.getAttribute(name);
      return attribute[2] === '^=' ? value?.startsWith(attribute[3]) : attribute[2] ? value === attribute[3] : value !== undefined && value !== null;
    }
    return element.tagName.toLowerCase() === selector;
  };
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.listeners = new Map(); this.attributes = new Map(); this.dataset = {}; this.className = ''; this._text = ''; this.hidden = false; this.disabled = false; this.value = ''; this.inert = false; this.scrollTop = 0;
      this.classList = { contains: name => this.className.split(' ').includes(name), toggle: (name, force) => { const names = new Set(this.className.split(' ').filter(Boolean)), enabled = force ?? !names.has(name); if (enabled) names.add(name); else names.delete(name); this.className = [...names].join(' '); return enabled; } };
    }
    get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
    set textContent(value) { this._text = String(value ?? ''); this.children.forEach(child => { child.parentElement = null; }); this.children = []; }
    get isConnected() { return this === document.body || Boolean(this.parentElement?.isConnected); }
    append(...children) { for (const child of children) { child.remove(); child.parentElement = this; this.children.push(child); } }
    replaceChildren(...children) { this.children.forEach(child => { child.parentElement = null; }); this.children = []; this._text = ''; this.append(...children); }
    remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(child => child !== this); this.parentElement = null; } }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    removeAttribute(name) { this.attributes.delete(name); }
    addEventListener(name, listener) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(listener); }
    emit(name, props = {}) {
      const event = { target: this, key: '', preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, ...props };
      let target = this;
      while (target) { for (const listener of target.listeners.get(name) || []) listener(event); if (event.stopped) break; target = target.parentElement; }
      return event;
    }
    click() { if (!this.disabled) this.emit('click'); }
    querySelectorAll(selector) { return this.children.flatMap(child => [...(matches(child, selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    closest(selector) { return selector.split(',').some(part => matches(this, part)) ? this : this.parentElement?.closest(selector); }
    focus() { document.activeElement = this; }
    select() { this.selectionStart = 0; this.selectionEnd = this.value.length; }
    showModal() { this.open = true; this.querySelector('button')?.focus(); }
    close() { this.open = false; this.emit('close'); }
    getBoundingClientRect() {
      let hidden = false; for (let parent = this; parent; parent = parent.parentElement) if (parent.hidden) hidden = true;
      const width = hidden ? 0 : this.layoutWidth ?? 730;
      return { left: 20, right: 20 + width, width, top: 20, bottom: 700 };
    }
  }
  const document = { body: new Element('body'), documentElement: new Element('html'), activeElement: null, createElement: tag => new Element(tag), addEventListener: (name, listener) => { if (!documentListeners.has(name)) documentListeners.set(name, []); documentListeners.get(name).push(listener); } };
  document.documentElement.dataset.theme = 'light';
  const themeMedia = { matches: false, addEventListener: (name, listener) => themeListeners.push(listener) };
  const elements = new Map(['plugins-page', 'open-plugins', 'open-menu', 'prompt', 'other-control'].map(id => { const element = new Element(id === 'plugins-page' ? 'main' : id === 'prompt' ? 'textarea' : 'button'); element.id = id; document.body.append(element); return [id, element]; }));
  const $ = id => elements.get(id) || document.body.querySelector(`#${id}`);
  let server = structuredClone(data), serverCatalog = structuredClone(catalogData), currentDetailFields = structuredClone(detailFields), respond, clipboardResponse = async text => { copies.push(text); };
  const catalogResult = () => serverCatalog || { ...server, plugins: server.plugins.map(item => ({ ...item, installed: item.installed ?? true })), featuredPluginIds: [] };
  const normal = async (path, options = {}) => {
    const url = new URL(path, 'http://workbench.test');
    if (url.pathname === '/api/skills/detail') return { cwd: url.searchParams.get('cwd'), path: url.searchParams.get('path'), markdown };
    if (url.pathname === '/api/skills/enabled') {
      const item = currentDetailFields.skills?.map(item => item.installedSkill).find(skill => skill && skill.cwd === options.body.cwd && (options.body.name ? skill.name === options.body.name : skill.path === options.body.path));
      if (!item) throw new Error('Skill not found');
      item.enabled = options.body.enabled; return { effectiveEnabled: item.enabled };
    }
    if (url.pathname === '/api/skills') return { data: current.cwds.map(cwd => ({ cwd, skills: (currentDetailFields.skills || []).map(item => item.installedSkill).filter(skill => skill?.cwd === cwd), errors: [] })) };
    if (url.pathname === '/api/plugins/enabled') {
      const item = server.plugins.find(item => JSON.stringify(item.selector) === JSON.stringify(options.body.selector));
      if (!item) throw Object.assign(new Error('Plugin not found'), { code: 'PLUGIN_NOT_FOUND' });
      item.enabled = options.body.enabled;
      return { status: 'ok', effectiveEnabled: item.enabled, skillsReloaded: true };
    }
    if (url.pathname === '/api/plugins/detail' || url.pathname === '/api/plugins/catalog/detail') {
      const metadataOnly = url.pathname === '/api/plugins/catalog/detail';
      const item = (metadataOnly ? catalogResult() : server).plugins.find(item => item.selector.id === url.searchParams.get('id') && item.selector.marketplaceName === url.searchParams.get('marketplaceName') && (item.selector.marketplacePath ?? '') === url.searchParams.get('marketplacePath'));
      if (!item) throw new Error('Plugin not found');
      if (metadataOnly) return structuredClone(details(item, { ...currentDetailFields, skills: (currentDetailFields.skills || []).map(skill => ({ ...skill, installedSkill: null })), skillsErrors: [] }));
      const { installed, installPolicy, authPolicy, category, ...installedPlugin } = item;
      return structuredClone(details(installedPlugin, currentDetailFields));
    }
    if (url.pathname === '/api/plugins/catalog') return structuredClone(catalogResult());
    if (url.pathname === '/api/plugins') return structuredClone(server);
    throw new Error(`Unexpected request: ${path}`);
  };
  respond = normal;
  const location = { pathname: '/', search: initialLocation, hash: '' }, history = { state: { host: 'existing' }, replaceState(state, unused, target) { const url = new URL(target, 'http://workbench.test'); Object.assign(location, { pathname: url.pathname, search: url.search, hash: url.hash }); this.state = state; locations.push(target); } };
  const sandbox = { document, URLSearchParams, AbortController, location, history, navigator: { clipboard: { writeText: text => clipboardResponse(text) } }, matchMedia: () => themeMedia, MutationObserver: class { constructor(callback) { themeObservers.push(callback); } observe() {} }, ResizeObserver: class { constructor(callback) { resizeObservers.push(callback); } observe() {} }, $, api: (path, options) => { calls.push({ path, ...options }); return respond(path, options); }, context: () => current, renderMarkdown: (element, raw) => { rendered.push(raw); element.textContent = `rendered:${raw}`; }, onVisibilityChange: value => visibility.push(value), onTry: (skill, prompt) => tries.push({ skill, prompt, cwd: current.currentCwd }), showNotice: message => notices.push(message) };
  vm.createContext(sandbox); vm.runInContext(skillsSource, sandbox); vm.runInContext(source, sandbox);
  const page = vm.runInContext('createPluginsPage({ $, api, context, renderMarkdown, onVisibilityChange, onTry, showNotice })', sandbox);
  const flush = async () => { for (let i = 0; i < 6; i++) await tick(); };
  const rows = () => $('plugins-results').querySelectorAll('.plugins-row');
  const row = (key = 'remote-imagegen') => rows().find(row => row.dataset.pluginKey === key);
  const openPlugin = async (key = 'remote-imagegen') => { assert.ok(row(key), `row ${key}`); row(key).querySelector('.plugins-row-open').click(); await flush(); };
  const cards = () => $('plugins-results').querySelectorAll('.plugins-card');
  const card = key => cards().find(item => item.dataset.pluginKey === key);
  const openCard = async key => { assert.ok(card(key), `card ${key}`); card(key).querySelector('.plugins-card-open').click(); await flush(); };
  const skillRow = (name = 'imagegen:create') => $('plugins-capabilities').querySelectorAll('.plugins-skill-row').find(item => item.dataset.skillName === name);
  const openSkill = async (name = 'imagegen:create') => { assert.ok(skillRow(name), `skill ${name}`); skillRow(name).querySelector('.plugins-skill-open').click(); await flush(); };
  const url = call => new URL(call.path, 'http://test');
  return { page, current, $, document, calls, visibility, notices, rendered, copies, tries, normal, flush, rows, row, openPlugin, cards, card, openCard, location, history, locations, skillRow, openSkill, respond: callback => { respond = callback; }, setData: value => { server = structuredClone(value); }, getData: () => server, setCatalog: value => { serverCatalog = structuredClone(value); }, getCatalog: catalogResult, setDetailFields: fields => { currentDetailFields = structuredClone(fields); }, clipboardRespond: callback => { clipboardResponse = callback; },
    readCalls: () => calls.filter(call => url(call).pathname === '/api/plugins'), detailCalls: () => calls.filter(call => url(call).pathname === '/api/plugins/detail'), writeCalls: () => calls.filter(call => call.path === '/api/plugins/enabled'),
    catalogCalls: () => calls.filter(call => url(call).pathname === '/api/plugins/catalog'), catalogDetails: () => calls.filter(call => url(call).pathname === '/api/plugins/catalog/detail'), resizeIcons: width => { $('plugins-installed-icons').layoutWidth = width; for (const callback of resizeObservers) callback(); },
    skillReads: () => calls.filter(call => url(call).pathname === '/api/skills'), skillDetails: () => calls.filter(call => url(call).pathname === '/api/skills/detail'), skillWrites: () => calls.filter(call => url(call).pathname === '/api/skills/enabled'),
    documentEvent: (name, event) => { for (const listener of documentListeners.get(name) || []) listener(event); },
    theme: value => { document.documentElement.dataset.theme = value; for (const observer of themeObservers) observer(); }, systemTheme: dark => { themeMedia.matches = dark; for (const listener of themeListeners) listener(); },
  };
}

test('installed ordering, native search normalization and exact marketplace filtering use row identity', () => {
  const first = plugin('first', { installedAt: 9, description: 'unsearchable magic', keywords: ['image-tools'] });
  const sameName = plugin('first', { key: 'other-id', installedAt: 9, selector: { id: 'other', marketplaceName: 'remote', marketplacePath: null }, displayName: 'Another Name' });
  const zero = plugin('zero'), recent = plugin('recent', { installedAt: 20 });
  assert.deepEqual(visiblePlugins([zero, first, sameName, recent]).map(item => item.key), ['remote-recent', 'remote-first', 'other-id', 'remote-zero']);
  assert.deepEqual(visiblePlugins([first, sameName], 'IMAGE__TOOLS').map(item => item.key), [first.key]);
  assert.equal(visiblePlugins([first], 'unsearchable magic').length, 0);
  assert.deepEqual(visiblePlugins([first, sameName], 'first', JSON.stringify(['remote', null])).map(item => item.key), ['other-id']);
  assert.equal(normalizePluginSearch('  Héllo / WORLD__42  '), 'héllo world 42');
  assert.equal(pluginDisplayName(plugin('openai-api')), 'OpenAI API');
  const chinese = plugin('calendar', { displayName: '工作日历', keywords: ['会议记录'], description: '不应搜索的描述' });
  assert.deepEqual(visiblePlugins([first, chinese], '日历').map(item => item.key), [chinese.key]);
  assert.deepEqual(visiblePlugins([first, chinese], '会议记录').map(item => item.key), [chinese.key]);
  assert.equal(visiblePlugins([chinese], '不应搜索').length, 0);
});

test('unchanged context keeps plugin rows and detail icons in place during background updates', async () => {
  const h = harness({ data: inventory([plugin('imagegen', { icons: ['logo'] })]) }); await h.page.open();
  const row = h.row(), image = row.querySelector('img');
  for (let index = 0; index < 5; index++) await h.page.syncContext();
  assert.equal(h.row(), row); assert.equal(h.row().querySelector('img'), image); assert.equal(h.readCalls().length, 1);
  await h.openPlugin();
  const heroIcon = h.$('plugins-detail').querySelector('.plugins-icon'), heroImage = heroIcon.querySelector('img');
  h.current.canTry = false; await h.page.syncContext(); h.current.canTry = true; await h.page.syncContext();
  assert.equal(h.$('plugins-detail').querySelector('.plugins-icon'), heroIcon); assert.equal(heroIcon.querySelector('img'), heroImage);
  assert.equal(h.detailCalls().length, 1);
});

test('page is lazy, supports offline routing, passes every root and preserves navigation focus', async () => {
  const h = harness({ initial: { connected: false, supported: false, cwds: ['/default', '/projects/A', '/default', '/projects/B'] } });
  assert.equal(h.calls.length, 0); assert.equal(h.$('plugins-page').hidden, true); assert.equal(h.$('plugins-page').inert, true);
  await h.page.open(); assert.equal(h.$('plugins-page').hidden, false); assert.equal(h.$('plugins-page').inert, false); assert.match(h.$('plugins-status').textContent, /连接已断开/); assert.equal(h.calls.length, 0);
  assert.equal(h.$('open-plugins').disabled, true); assert.equal(h.$('open-plugins').getAttribute('aria-current'), 'page');
  h.current.connected = true; await h.page.syncContext(); assert.match(h.$('plugins-status').textContent, /不支持插件管理/); assert.equal(h.calls.length, 0);
  h.current.supported = true; await h.page.syncContext(); assert.equal(h.readCalls().length, 1);
  assert.deepEqual(new URL(h.readCalls()[0].path, 'http://test').searchParams.getAll('cwd'), ['/default', '/projects/A', '/projects/B']);
  assert.equal(new URL(h.readCalls()[0].path, 'http://test').searchParams.has('forceRefetch'), false);
  await h.page.open(); assert.equal(h.readCalls().length, 1);
  h.$('other-control').focus(); h.page.close({ focus: false }); assert.equal(h.document.activeElement, h.$('other-control'));
  assert.equal(h.$('open-plugins').getAttribute('aria-current'), null); assert.equal(h.$('plugins-page').inert, true);
  await h.page.open(); h.$('plugins-back').click(); assert.equal(h.document.activeElement, h.$('prompt')); assert.deepEqual(h.visibility, [true, false, true, false]);
});

test('search and marketplace intersect and detail back retains filters, scroll and focus', async () => {
  const other = plugin('image-other', { key: 'other', selector: { id: 'other', marketplaceName: 'remote', marketplacePath: null } });
  const h = harness({ data: inventory([plugin(), other], { marketplaces: [{ name: 'local', path: '/plugins/local', displayName: 'Same label' }, { name: 'remote', path: null, displayName: 'Same label' }] }) });
  await h.page.open(); h.$('plugins-search').value = 'image'; h.$('plugins-search').emit('input'); h.$('plugins-marketplace').value = JSON.stringify(['remote', null]); h.$('plugins-marketplace').emit('change');
  assert.deepEqual(h.rows().map(row => row.dataset.pluginKey), ['other']);
  h.$('plugins-page').scrollTop = 237; await h.openPlugin('other');
  assert.equal(h.$('plugins-overview').inert, true); assert.equal(h.$('plugins-detail').hidden, false); assert.equal(h.$('plugins-page').getAttribute('aria-labelledby'), 'plugins-detail-title');
  const url = new URL(h.detailCalls()[0].path, 'http://test'); assert.equal(url.searchParams.get('marketplacePath'), ''); assert.equal(url.searchParams.get('id'), 'other'); assert.equal(url.searchParams.get('marketplaceName'), 'remote');
  assert.deepEqual(url.searchParams.getAll('cwd'), ['/default', '/projects/A', '/projects/B']);
  h.$('plugins-detail-back').click(); assert.equal(h.$('plugins-page').scrollTop, 237); assert.equal(h.$('plugins-search').value, 'image'); assert.equal(h.$('plugins-marketplace').value, JSON.stringify(['remote', null])); assert.equal(h.document.activeElement, h.row('other').querySelector('.plugins-row-open'));
  h.$('plugins-search').value = 'no-match'; h.$('plugins-search').emit('input'); assert.match(h.$('plugins-results').textContent, /没有找到匹配/);
});

test('detail shows only real nonempty capabilities, safe description and scheduled metadata without prompt', async () => {
  const h = harness({ detailFields: { description: '<script>bad()</script>\n\n**Description**', skills: [{ name: 'openai-api', description: 'fallback', enabled: false, interface: { displayName: 'API Skill', shortDescription: 'API work' } }], apps: [{ id: 'app', name: 'Calendar', description: 'Events', category: 'productivity' }], mcpServers: ['calendar'], hooks: [{ key: 'hook-1', eventName: 'SessionStart', command: 'secret command' }], scheduledTasks: [{ key: 'daily', name: 'Review', prompt: 'secret prompt', schedule: { type: 'weekly', days: ['MO', 'FR'], time: '09:00' } }] } });
  await h.page.open(); await h.openPlugin();
  assert.deepEqual(h.rendered, ['<script>bad()</script>\n\n**Description**']);
  assert.deepEqual(h.$('plugins-capabilities').children.map(section => section.dataset.pluginCapability), ['skills', 'apps', 'mcpServers', 'hooks', 'scheduledTasks']);
  const text = h.$('plugins-capabilities').textContent; assert.match(text, /API Skill/); assert.match(text, /API work/); assert.match(text, /已停用/); assert.match(text, /Calendar/); assert.match(text, /周一、周五 09:00/); assert.doesNotMatch(text, /secret|已连接|已认证|试用|复制/);
  assert.equal(h.$('plugins-capabilities').querySelectorAll('button').length, 0);
  const empty = harness(); await empty.page.open(); await empty.openPlugin(); assert.equal(empty.$('plugins-capabilities').children.length, 0);
  assert.equal(pluginSchedule({ type: 'hourly', intervalHours: 3, days: ['TU'] }), '周二，每 3 小时'); assert.equal(pluginSchedule({ type: 'daily', time: '08:00' }), '每天 08:00'); assert.equal(pluginSchedule({ type: 'weekdays', time: '10:00' }), '工作日 10:00');
});

test('server capability reasons disable actions while every plugin detail remains readable', async () => {
  const reasons = ['admin', 'unavailable', 'host_sync_required', 'remote_service_required', 'unsupported_source', 'unsupported_identity', 'future_reason'];
  const h = harness({ data: inventory(reasons.map(reason => plugin(reason, { disabledReason: reason === 'admin' ? 'Managed by policy' : null, capabilities: { canEnable: false, enableDisabledReason: reason } }))) });
  await h.page.open();
  for (const reason of reasons) { const item = h.row(`remote-${reason}`); assert.equal(item.querySelector('.plugins-toggle').disabled, true); await h.openPlugin(`remote-${reason}`); assert.equal(h.$('plugins-enabled').disabled, true); assert.notEqual(h.$('plugins-detail-source').textContent, undefined); h.$('plugins-detail-back').click(); }
  assert.equal(h.writeCalls().length, 0); assert.equal(h.detailCalls().length, reasons.length);
  assert.match(pluginDisabledReason(h.getData().plugins[0]), /Managed by policy/); assert.match(pluginDisabledReason(h.getData().plugins[2]), /桌面宿主同步/); assert.match(pluginDisabledReason(h.getData().plugins.at(-1)), /Codex App/);
});

test('row switches are siblings of detail buttons and use canonical keys with complete native selectors', async () => {
  const item = plugin('name', { key: 'canonical', selector: { id: 'native-id', marketplaceName: 'market', marketplacePath: null }, sourceType: 'npm' });
  const h = harness({ data: inventory([item]) }); await h.page.open();
  const row = h.row('canonical'), open = row.querySelector('.plugins-row-open'), toggle = row.querySelector('.plugins-toggle'); assert.equal(open.parentElement, toggle.parentElement); assert.equal(open.querySelector('button'), null);
  toggle.focus(); toggle.click(); await h.flush();
  assert.equal(h.$('plugins-detail').hidden, true); assert.equal(h.detailCalls().length, 0); assert.equal(h.writeCalls().length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(h.writeCalls()[0].body)), { cwds: ['/default', '/projects/A', '/projects/B'], selector: item.selector, enabled: false });
  assert.equal(h.row('canonical').querySelector('.plugins-toggle').getAttribute('aria-checked'), 'false'); assert.equal(h.document.activeElement, h.row('canonical').querySelector('.plugins-toggle'));
  assert.equal(h.readCalls().length, 2); assert.match(h.$('plugins-write-notices').textContent, /当前已停用/);
});

test('opening a detail adopts its freshly read effective state and capability without completing write reconciliation', async () => {
  const h = harness(); await h.page.open();
  h.getData().plugins[0].enabled = false;
  h.getData().plugins[0].capabilities = { canEnable: false, enableDisabledReason: 'host_sync_required' };
  await h.openPlugin();
  assert.equal(h.$('plugins-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.$('plugins-enabled').disabled, true); assert.match(h.$('plugins-detail').textContent, /桌面宿主同步/);
  h.$('plugins-detail-back').click(); assert.equal(h.row().querySelector('.plugins-toggle').getAttribute('aria-checked'), 'false'); assert.equal(h.row().querySelector('.plugins-toggle').disabled, true);
  const locked = harness(); await locked.page.open(); await locked.openPlugin();
  locked.respond((path, options) => path === '/api/plugins/enabled' ? Promise.reject(Object.assign(new Error('unknown result'), { uncertain: true })) : path.startsWith('/api/plugins?') ? Promise.reject(new Error('read unavailable')) : locked.normal(path, options));
  locked.$('plugins-enabled').click(); await locked.flush(); assert.equal(locked.$('plugins-enabled').disabled, true);
  locked.getData().plugins[0].enabled = false; locked.$('plugins-detail-back').click(); await locked.openPlugin();
  assert.equal(locked.$('plugins-enabled').getAttribute('aria-checked'), 'false'); assert.equal(locked.$('plugins-enabled').disabled, true); assert.match(locked.$('plugins-write-notices').textContent, /尚未确认/);
});

test('success, overridden values, ineffective writes and failed skill reload show actual post-receipt state', async () => {
  for (const receipt of [{ status: 'ok', effectiveEnabled: false, skillsReloaded: true }, { status: 'okOverridden', effectiveEnabled: false, skillsReloaded: true }, { status: 'ok', effectiveEnabled: true, skillsReloaded: true }, { status: 'okOverridden', effectiveEnabled: true, skillsReloaded: false }]) {
    const h = harness(); await h.page.open(); await h.openPlugin();
    h.respond((path, options) => { if (path === '/api/plugins/enabled') { h.getData().plugins[0].enabled = receipt.effectiveEnabled; return Promise.resolve(receipt); } return h.normal(path, options); });
    h.$('plugins-enabled').click(); await h.flush();
    assert.equal(h.writeCalls().length, 1); assert.equal(h.readCalls().length, 2); assert.equal(h.$('plugins-enabled').getAttribute('aria-checked'), String(receipt.effectiveEnabled)); assert.equal(h.$('plugins-enabled').disabled, false);
    const text = h.$('plugins-write-notices').textContent;
    if (receipt.status === 'okOverridden') assert.match(text, /受到其他配置覆盖/);
    else if (receipt.effectiveEnabled) assert.match(text, /未生效/);
    if (!receipt.skillsReloaded) assert.match(text, /插件状态已核对，技能刷新失败/);
  }
});

test('a later external state refresh clears an old completed-write notice instead of reporting a stale current value', async () => {
  const h = harness(); await h.page.open(); h.row().querySelector('.plugins-toggle').click(); await h.flush();
  assert.match(h.$('plugins-write-notices').textContent, /当前已停用/);
  h.getData().plugins[0].enabled = true; h.page.handleEvent({ method: 'workbench/plugins/changed' }); await h.flush();
  assert.equal(h.row().querySelector('.plugins-toggle').getAttribute('aria-checked'), 'true'); assert.equal(h.$('plugins-write-notices').hidden, true);
});

test('every failed or invalid write only reconciles by reading, stays locked on read failure, and can be refreshed', async () => {
  for (const failure of [Object.assign(new Error('timeout'), { uncertain: true }), Object.assign(new Error('stale'), { code: 'PLUGINS_STALE', uncertain: true }), Object.assign(new Error('configuration rejected'), { code: 'PLUGIN_CONFIG_WRITE_REJECTED', uncertain: false }), null]) {
    const h = harness(); await h.page.open(); await h.openPlugin();
    h.respond((path, options) => path === '/api/plugins/enabled' ? failure ? Promise.reject(failure) : Promise.resolve({ status: 'unknown', effectiveEnabled: false }) : path.startsWith('/api/plugins?') ? Promise.reject(new Error('read unavailable')) : h.normal(path, options));
    h.$('plugins-enabled').click(); await h.flush();
    assert.equal(h.writeCalls().length, 1); assert.equal(h.readCalls().length, 2); assert.equal(h.$('plugins-enabled').disabled, true); assert.match(h.$('plugins-write-notices').textContent, /刷新状态/); assert.match(h.$('plugins-status').textContent, /read unavailable/);
    h.respond(h.normal); h.$('plugins-write-notices').querySelector('.plugins-reconcile').click(); await h.flush();
    assert.equal(h.writeCalls().length, 1); assert.equal(h.readCalls().length, 3); assert.equal(h.$('plugins-enabled').disabled, false); assert.equal(h.$('plugins-write-notices').querySelector('.plugins-reconcile'), null);
    if (failure?.uncertain === false) assert.match(h.$('plugins-write-notices').textContent, /configuration rejected/);
  }
});

test('a list triggered by early SSE cannot clear uncertainty from a later HTTP receipt', async () => {
  const h = harness(); await h.page.open(); await h.openPlugin();
  const writing = deferred(), reading = deferred(), reconciliation = deferred(); let reads = 0;
  h.respond((path, options) => path === '/api/plugins/enabled' ? writing.promise : path.startsWith('/api/plugins?') ? ++reads === 1 ? reading.promise : reconciliation.promise : h.normal(path, options));
  h.$('plugins-enabled').click(); assert.equal(h.page.handleEvent({ method: 'workbench/plugins/changed', params: {} }), true);
  writing.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await h.flush();
  reading.resolve(structuredClone(h.getData())); await h.flush();
  assert.equal(h.readCalls().length, 3); assert.equal(h.$('plugins-enabled').disabled, true); assert.match(h.$('plugins-write-notices').textContent, /尚未确认/); assert.equal(h.writeCalls().length, 1);
  reconciliation.resolve(structuredClone(h.getData())); await h.flush(); assert.equal(h.$('plugins-enabled').disabled, false); assert.match(h.$('plugins-write-notices').textContent, /状态已刷新|未生效/);
});

test('notification bursts share one in-flight list and one trailing read without committing invalidated results', async () => {
  const h = harness(), first = deferred(), trailing = deferred(); let reads = 0;
  h.respond((path, options) => path.startsWith('/api/plugins?') ? ++reads === 1 ? first.promise : trailing.promise : h.normal(path, options));
  const opening = h.page.open();
  for (let index = 0; index < 12; index++) h.page.handleEvent({ method: index % 2 ? 'skills/changed' : 'workbench/plugins/changed', params: {} });
  assert.equal(h.readCalls().length, 1); assert.equal(h.readCalls()[0].signal.aborted, false); assert.equal(h.page.handleEvent({ method: 'workbench/plugins-changed' }), false);
  first.resolve(inventory([plugin('old')])); await h.flush(); assert.equal(h.readCalls().length, 2); assert.equal(h.rows().length, 0);
  trailing.resolve(inventory([plugin('new')])); await opening; await h.flush(); assert.deepEqual(h.rows().map(row => row.dataset.pluginKey), ['remote-new']); assert.equal(h.readCalls().length, 2);
});

test('closing and reopening preserves a pending write, and late closed-page receipts only request fresh reads', async () => {
  const h = harness(); await h.page.open(); await h.openPlugin(); const pending = deferred();
  h.respond((path, options) => path === '/api/plugins/enabled' ? pending.promise : h.normal(path, options));
  h.$('plugins-enabled').click(); h.$('plugins-enabled').click(); h.page.close({ focus: false }); await h.page.open(); await h.openPlugin();
  assert.equal(h.$('plugins-enabled').disabled, true); assert.equal(h.writeCalls().length, 1); assert.equal(h.writeCalls()[0].signal, undefined);
  h.page.close({ focus: false }); pending.resolve({ status: 'ok', effectiveEnabled: false, skillsReloaded: true }); await h.flush();
  assert.equal(h.writeCalls().length, 1); assert.equal(h.notices.length, 1);
  h.getData().plugins[0].enabled = false; await h.page.open(); await h.openPlugin(); assert.equal(h.$('plugins-enabled').disabled, false); assert.equal(h.$('plugins-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.writeCalls().length, 1);
});

test('generation and root changes cancel reads, isolate old results and keep writes single-shot', async () => {
  const h = harness(), old = deferred(), fresh = deferred(); let reads = 0;
  h.respond((path, options) => path.startsWith('/api/plugins?') ? ++reads === 1 ? old.promise : fresh.promise : h.normal(path, options));
  const opening = h.page.open(); h.current.generation = 2; h.current.cwds = ['/new-root']; const syncing = h.page.syncContext();
  assert.equal(h.readCalls()[0].signal.aborted, true); assert.deepEqual(new URL(h.readCalls()[1].path, 'http://test').searchParams.getAll('cwd'), ['/new-root']);
  old.resolve(inventory([plugin('old')])); await opening; await h.flush(); assert.equal(h.rows().length, 0);
  fresh.resolve(inventory([plugin('fresh')])); await syncing; assert.deepEqual(h.rows().map(row => row.dataset.pluginKey), ['remote-fresh']);
  h.setData(inventory([plugin('fresh')])); h.respond(h.normal); await h.openPlugin('remote-fresh'); const writing = deferred(); h.respond((path, options) => path === '/api/plugins/enabled' ? writing.promise : h.normal(path, options));
  h.$('plugins-enabled').click(); h.current.generation = 3; await h.page.syncContext(); await h.openPlugin('remote-fresh'); assert.equal(h.$('plugins-enabled').disabled, true);
  writing.resolve({ status: 'ok', effectiveEnabled: false, skillsReloaded: true }); await h.flush(); assert.equal(h.writeCalls().length, 1); assert.equal(h.$('plugins-enabled').disabled, false);
});

test('detail requests coalesce invalidations and stale responses cannot populate a new selection', async () => {
  const h = harness({ data: inventory([plugin(), plugin('other')]) }); await h.page.open();
  const first = deferred(), trailing = deferred(); let reads = 0;
  h.respond((path, options) => path.startsWith('/api/plugins/detail?') ? ++reads === 1 ? first.promise : trailing.promise : h.normal(path, options));
  h.row().querySelector('.plugins-row-open').click();
  for (let index = 0; index < 6; index++) h.page.handleEvent({ method: 'skills/changed' });
  await h.flush(); assert.equal(h.detailCalls().length, 1); assert.equal(h.detailCalls()[0].signal.aborted, false);
  first.resolve(details(plugin(), { description: 'stale description' })); await h.flush(); assert.equal(h.detailCalls().length, 2); assert.equal(h.$('plugins-description').textContent, '');
  trailing.resolve(details(plugin(), { description: 'fresh description' })); await h.flush(); assert.equal(h.$('plugins-description').textContent, 'rendered:fresh description');
  const delayed = deferred(); h.respond((path, options) => path.startsWith('/api/plugins/detail?') ? delayed.promise : h.normal(path, options)); h.$('plugins-detail-back').click(); h.row('remote-other').querySelector('.plugins-row-open').click(); h.$('plugins-detail-back').click();
  h.respond(h.normal); await h.openPlugin(); delayed.resolve(details(plugin('other'), { description: 'wrong selection' })); await h.flush(); assert.equal(h.$('plugins-detail-title').textContent, 'Imagegen'); assert.doesNotMatch(h.$('plugins-description').textContent, /wrong selection/);
});

test('partial inventory errors, detail failures and empty inventory remain separate and recoverable', async () => {
  const h = harness({ data: inventory([plugin()], { scopeErrors: [{ cwd: '/missing', message: 'Directory unavailable' }], marketplaceLoadErrors: [{ marketplacePath: '/broken', message: 'Marketplace unavailable' }] }) });
  h.respond((path, options) => path.startsWith('/api/plugins/detail?') ? Promise.reject(new Error('detail unavailable')) : h.normal(path, options));
  await h.page.open(); assert.equal(h.rows().length, 1); assert.match(h.$('plugins-scan-errors').textContent, /Directory unavailable/); assert.match(h.$('plugins-scan-errors').textContent, /Marketplace unavailable/); assert.equal(h.$('plugins-status').textContent, '');
  await h.openPlugin(); assert.match(h.$('plugins-detail-status').textContent, /detail unavailable/); assert.equal(h.$('plugins-enabled').disabled, false);
  h.respond(h.normal); h.$('plugins-detail-status').querySelector('.plugins-detail-retry').click(); await h.flush(); assert.equal(h.$('plugins-detail-status').textContent, ''); assert.notEqual(h.$('plugins-description').textContent, '');
  h.setData(inventory([])); h.$('plugins-detail-back').click(); h.$('plugins-refresh').click(); await h.flush(); assert.match(h.$('plugins-results').textContent, /暂无已安装/);
});

test('icons only use local plugin endpoints and image errors restore a letter fallback', async () => {
  const h = harness({ data: inventory([plugin('imagegen', { icons: ['dark'] })]) }); await h.page.open(); await h.openPlugin();
  const images = h.$('plugins-page').querySelectorAll('img'); assert.ok(images.length >= 2);
  for (const image of images) { const url = new URL(image.src, 'http://test'); assert.equal(url.pathname, '/api/plugins/icon'); assert.equal(url.searchParams.get('variant'), 'dark'); assert.equal(url.searchParams.get('id'), 'imagegen@local'); assert.deepEqual(url.searchParams.getAll('cwd'), ['/default', '/projects/A', '/projects/B']); }
  const image = images[0], fallback = image.parentElement.querySelector('.plugins-icon-fallback'); image.emit('load'); assert.equal(fallback.hidden, true); image.emit('error'); assert.equal(fallback.hidden, false); assert.equal(image.parentElement, null);
});

test('theme changes update only local icon variants, retaining focus and stale-image fallback isolation', async () => {
  const h = harness({ data: inventory([plugin('imagegen', { icons: ['logo', 'dark'] })]) }); await h.page.open();
  const open = h.row().querySelector('.plugins-row-open'); open.focus(); const original = h.row().querySelector('img'); assert.match(original.src, /variant=logo/);
  h.theme('dark'); const dark = h.row().querySelector('img'); assert.match(dark.src, /variant=dark/); assert.equal(h.document.activeElement, open); assert.equal(open.isConnected, true); assert.equal(original.parentElement, null);
  const fallback = dark.parentElement.querySelector('.plugins-icon-fallback'); original.emit('load'); assert.equal(fallback.hidden, false); dark.emit('load'); assert.equal(fallback.hidden, true);
  h.theme('light'); assert.match(h.row().querySelector('img').src, /variant=logo/); h.systemTheme(true); assert.match(h.row().querySelector('img').src, /variant=logo/);
  h.theme('system'); assert.match(h.row().querySelector('img').src, /variant=dark/); h.systemTheme(false); assert.match(h.row().querySelector('img').src, /variant=logo/); assert.equal(h.document.activeElement, open);
});

test('keyboard search, detail escape and collapsed navigation retain their focus targets', async () => {
  const h = harness(); await h.page.open(); let menuClicks = 0; h.$('open-menu').addEventListener('click', () => menuClicks++); h.$('plugins-page').querySelector('.plugins-menu').click(); assert.equal(menuClicks, 1);
  const find = { target: h.$('plugins-title'), key: 'f', ctrlKey: true, preventDefault() { this.defaultPrevented = true; } }; h.documentEvent('keydown', find); assert.equal(find.defaultPrevented, true); assert.equal(h.document.activeElement, h.$('plugins-search'));
  h.$('plugins-search').emit('keydown', { key: 'ArrowDown' }); assert.equal(h.document.activeElement, h.row().querySelector('.plugins-row-open'));
  h.$('plugins-search').emit('keydown', { key: 'Enter' }); await h.flush(); assert.equal(h.$('plugins-detail').hidden, false);
  const escape = { key: 'Escape', preventDefault() { this.defaultPrevented = true; } }; h.documentEvent('keydown', escape); assert.equal(h.$('plugins-detail').hidden, true); assert.equal(h.document.activeElement, h.row().querySelector('.plugins-row-open'));
});

test('included skills preview, icons, raw Copy and Try use the matched installed path and current project', async () => {
  const raw = '---\r\nname: create\r\n---\r\n\r\n# Create\r\n\r\nCreate **something**.\r\n';
  const skill = installedSkill('imagegen:create', { interface: { displayName: 'Create Art', defaultPrompt: 'Make this image' } });
  const h = harness({ detailFields: { skills: [includedSkill(skill)] }, markdown: raw }); await h.page.open(); await h.openPlugin();
  assert.equal(h.skillRow().querySelector('.plugins-skill-open').parentElement, h.skillRow().querySelector('.plugins-skill-toggle').parentElement);
  const image = h.skillRow().querySelector('img'), imageQuery = new URL(image.src, 'http://test').searchParams;
  assert.equal(imageQuery.get('path'), skill.path); assert.equal(imageQuery.get('cwd'), skill.cwd);
  await h.openSkill();
  const request = new URL(h.skillDetails()[0].path, 'http://test'); assert.equal(request.searchParams.get('path'), skill.path); assert.equal(request.searchParams.get('cwd'), skill.cwd);
  assert.equal(h.$('plugin-skill-detail-title').textContent, 'Create Art'); assert.equal(h.rendered.at(-1), 'Create **something**.\n');
  h.$('plugin-skill-copy').click(); await h.flush(); assert.deepEqual(h.copies, [raw]);
  h.current.currentCwd = '/other-project'; h.$('plugin-skill-try').click();
  assert.equal(h.page.isOpen(), false); assert.equal(h.$('plugin-skill-detail').open, false); assert.equal(h.tries.length, 1); assert.equal(h.tries[0].cwd, '/other-project');
  assert.equal(h.tries[0].prompt, `Make this image [$imagegen:create](${skill.path}) `); assert.equal(h.skillWrites().length, 0); assert.equal(h.writeCalls().length, 0);
});

test('unmatched skill metadata and scan errors remain readable without inventing installed interactions', async () => {
  const h = harness({ detailFields: { skills: [includedSkill(installedSkill(), { installedSkill: null })], skillsErrors: [{ cwd: '/projects/A', path: '/broken/SKILL.md', message: 'Invalid metadata' }] } });
  await h.page.open(); await h.openPlugin();
  assert.match(h.$('plugins-capabilities').textContent, /Source description/); assert.match(h.$('plugins-capabilities').textContent, /正文未加载/); assert.match(h.$('plugins-capabilities').textContent, /Invalid metadata/);
  assert.equal(h.skillRow(), undefined); assert.equal(h.$('plugins-capabilities').querySelector('.plugins-skill-open'), null); assert.equal(h.skillDetails().length, 0);
});

test('host-managed plugins keep matched skill actions while administrator and unavailable skills remain disabled', async () => {
  for (const reason of ['host_sync_required', 'remote_service_required', 'admin', 'unavailable']) {
    const item = plugin('imagegen', { capabilities: { canEnable: false, enableDisabledReason: reason } });
    const h = harness({ data: inventory([item]), detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin();
    const blocked = ['admin', 'unavailable'].includes(reason);
    assert.equal(h.skillRow().querySelector('.plugins-skill-open').disabled, blocked); assert.equal(h.skillRow().querySelector('.plugins-skill-toggle').disabled, blocked);
    await h.openSkill(); assert.equal(Boolean(h.$('plugin-skill-detail').open), !blocked);
    if (!blocked) { assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.$('plugin-skill-try').disabled, false); }
  }
  const unavailable = harness({ data: inventory([plugin('imagegen', { availability: 'UNAVAILABLE' })]), detailFields: { skills: [includedSkill()] } });
  await unavailable.page.open(); await unavailable.openPlugin(); assert.equal(unavailable.skillRow().querySelector('.plugins-skill-open').disabled, true);
  const adminScope = harness({ detailFields: { skills: [includedSkill(installedSkill('imagegen:create', { scope: 'admin' }))] } });
  await adminScope.page.open(); await adminScope.openPlugin(); await adminScope.openSkill();
  assert.equal(adminScope.$('plugin-skill-detail').open, true); assert.equal(adminScope.$('plugin-skill-enabled').disabled, false); assert.equal(adminScope.$('plugin-skill-try').disabled, false);
});

test('the skill modal closes one level with Escape and restores both plugin scroll positions and refreshed trigger focus', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open();
  h.$('plugins-search').value = 'image'; h.$('plugins-search').emit('input'); h.$('plugins-page').scrollTop = 210; await h.openPlugin();
  h.$('plugins-page').scrollTop = 96; await h.openSkill();
  h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  const freshTrigger = h.skillRow().querySelector('.plugins-skill-open');
  h.documentEvent('keydown', { key: 'Escape', preventDefault() { this.defaultPrevented = true; } });
  assert.equal(h.$('plugin-skill-detail').open, false); assert.equal(h.$('plugins-detail').hidden, false); assert.equal(h.document.activeElement, freshTrigger); assert.equal(h.$('plugins-page').scrollTop, 96);
  h.documentEvent('keydown', { key: 'Escape', preventDefault() { this.defaultPrevented = true; } });
  assert.equal(h.$('plugins-detail').hidden, true); assert.equal(h.$('plugins-search').value, 'image'); assert.equal(h.$('plugins-page').scrollTop, 210);
  assert.equal(h.document.activeElement, h.row().querySelector('.plugins-row-open'));
});

test('included skill toggles stay single-shot across modal reopen and reconcile in forceReload then fresh plugin-detail order', async () => {
  for (const name of ['imagegen:create', 'plain']) {
    const skill = installedSkill(name), h = harness({ detailFields: { skills: [includedSkill(skill)] } }); await h.page.open(); await h.openPlugin();
    const writing = deferred(); h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : h.normal(path, options));
    h.skillRow(name).querySelector('.plugins-skill-toggle').click(); h.skillRow(name).querySelector('.plugins-skill-toggle').click();
    assert.equal(Boolean(h.$('plugin-skill-detail').open), false); assert.equal(h.skillWrites().length, 1);
    const expected = name.includes(':') ? { cwd: skill.cwd, name, enabled: false } : { cwd: skill.cwd, path: skill.path, enabled: false };
    assert.deepEqual(JSON.parse(JSON.stringify(h.skillWrites()[0].body)), expected);
    await h.openSkill(name); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.$('plugin-skill-try').disabled, true);
    h.$('plugin-skill-detail').querySelector('.skills-detail-close').click(); await h.openSkill(name); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.skillWrites().length, 1);
    h.setDetailFields({ skills: [includedSkill({ ...skill, enabled: false })] });
    writing.resolve({ effectiveEnabled: true }); await h.flush();
    assert.equal(h.skillReads().length, 1); assert.match(h.skillReads()[0].path, /forceReload=1/); assert.equal(h.detailCalls().length, 2);
    assert.ok(h.calls.indexOf(h.skillReads()[0]) < h.calls.indexOf(h.detailCalls()[1]));
    assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.$('plugin-skill-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.$('plugin-skill-try').disabled, true);
    assert.equal(h.skillWrites().length, 1); assert.equal(h.writeCalls().length, 0);
  }
});

test('early skill notifications cannot confirm a later unknown write, including invalidations during forceReload', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  const writing = deferred(), earlyDetail = deferred(), firstForce = deferred(), finalForce = deferred(); let details = 0, forces = 0;
  h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : path.startsWith('/api/plugins/detail?') && ++details === 1 ? earlyDetail.promise : path.startsWith('/api/skills?') ? ++forces === 1 ? firstForce.promise : finalForce.promise : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  writing.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await h.flush();
  assert.equal(h.skillReads().length, 0); assert.equal(h.$('plugin-skill-enabled').disabled, true);
  earlyDetail.resolve(await h.normal(h.detailCalls().at(-1).path)); await h.flush();
  assert.equal(h.skillReads().length, 1); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.match(h.$('plugin-skill-detail').textContent, /尚未确认/);
  for (let index = 0; index < 8; index++) h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(h.skillReads().length, 1); firstForce.resolve(await h.normal(h.skillReads()[0].path)); await h.flush();
  assert.equal(h.skillReads().length, 2); assert.equal(h.$('plugin-skill-enabled').disabled, true);
  finalForce.resolve(await h.normal(h.skillReads()[1].path)); await h.flush();
  assert.equal(h.skillWrites().length, 1); assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.match(h.$('plugin-skill-detail').textContent, /状态已刷新/);
});

test('failed skill writes and invalid receipts stay locked after force or detail failure until an explicit read refresh', async () => {
  for (const failure of ['unknown', 'rejected', 'invalid', 'detail']) {
    const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
    h.respond((path, options) => {
      if (path === '/api/skills/enabled') return failure === 'invalid' ? Promise.resolve({}) : Promise.reject(Object.assign(new Error('write refused'), failure === 'unknown' ? { uncertain: true } : {}));
      if (failure === 'detail' && path.startsWith('/api/plugins/detail?') || failure !== 'detail' && path.startsWith('/api/skills?')) return Promise.reject(new Error('read unavailable'));
      return h.normal(path, options);
    });
    h.$('plugin-skill-enabled').click(); await h.flush();
    assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.$('plugin-skill-try').disabled, true); assert.equal(h.skillWrites().length, 1);
    const forceCount = h.skillReads().length; h.page.syncContext(); h.page.syncContext(); await h.flush(); assert.equal(h.skillReads().length, forceCount);
    h.respond(h.normal); h.$('plugin-skill-detail').querySelector('.skills-reconcile').click(); await h.flush();
    assert.equal(h.skillWrites().length, 1); assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.$('plugin-skill-try').disabled, false);
    assert.match(h.$('plugin-skill-detail').textContent, failure === 'rejected' || failure === 'detail' ? /write refused/ : /状态已刷新/);
  }
});

test('an unknown-write refresh keeps its DOM and keyboard focus during unchanged context updates', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  h.respond((path, options) => path === '/api/skills/enabled' ? Promise.reject(Object.assign(new Error('lost receipt'), { uncertain: true })) : path.startsWith('/api/skills?') ? Promise.reject(new Error('read unavailable')) : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); await h.flush();
  const refresh = h.$('plugin-skill-detail').querySelector('.skills-reconcile'); assert.ok(refresh); refresh.focus();
  await h.page.syncContext();
  assert.ok(h.$('plugin-skill-detail').querySelector('.skills-reconcile') === refresh, 'unchanged write status must retain its focused refresh button');
  assert.equal(refresh.isConnected, true); assert.equal(h.document.activeElement, refresh);
  h.current.canTry = false; await h.page.syncContext(); h.current.canTry = true; await h.page.syncContext();
  assert.equal(h.$('plugin-skill-detail').querySelector('.skills-reconcile'), refresh); assert.equal(h.document.activeElement, refresh);
});

test('missing force targets and unmatched fresh plugin skills do not complete write reconciliation', async () => {
  for (const missing of ['force', 'detail']) {
    const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
    h.respond((path, options) => {
      if (path === '/api/skills/enabled') return Promise.reject(Object.assign(new Error('lost'), { uncertain: true }));
      if (missing === 'force' && path.startsWith('/api/skills?')) return Promise.resolve({ data: [{ cwd: '/projects/A', skills: [], errors: [{ message: 'scan failed' }] }] });
      if (missing === 'detail' && path.startsWith('/api/plugins/detail?')) return Promise.resolve(details(plugin(), { skills: [includedSkill(installedSkill(), { installedSkill: null })] }));
      return h.normal(path, options);
    });
    h.$('plugin-skill-enabled').click(); await h.flush();
    assert.equal(h.skillWrites().length, 1); assert.match(h.$('plugins-write-notices').textContent, /尚未确认/);
    if (missing === 'force') assert.equal(h.$('plugin-skill-enabled').disabled, true); else assert.equal(h.$('plugin-skill-detail').open, false);
    h.respond(h.normal); h.$('plugins-write-notices').querySelector('.plugins-skill-reconcile').click(); await h.flush(); await h.openSkill();
    assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.skillWrites().length, 1);
  }
});

test('canTry-only context updates retain the included skill body, row and icon DOM', async () => {
  const h = harness({ data: inventory([plugin('imagegen', { icons: ['logo'] })]), detailFields: { skills: [includedSkill()] } });
  await h.page.open(); await h.openPlugin(); await h.openSkill();
  const row = h.skillRow(), rowImage = row.querySelector('img'), hero = h.$('plugin-skill-detail').querySelector('.skills-icon'), heroImage = hero.querySelector('img'), body = h.$('plugin-skill-markdown').textContent, reads = h.calls.length;
  h.current.canTry = false; await h.page.syncContext(); assert.equal(h.$('plugin-skill-try').disabled, true);
  h.current.canTry = true; for (let index = 0; index < 5; index++) await h.page.syncContext();
  assert.equal(h.$('plugin-skill-try').disabled, false); assert.equal(h.calls.length, reads); assert.equal(h.skillRow(), row); assert.equal(row.querySelector('img'), rowImage);
  assert.equal(h.$('plugin-skill-detail').querySelector('.skills-icon'), hero); assert.equal(hero.querySelector('img'), heroImage); assert.equal(h.$('plugin-skill-markdown').textContent, body);
});

test('plugin metadata errors are visible and refreshable inside an open skill modal without automatic retry', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  h.respond((path, options) => path.startsWith('/api/plugins/detail?') ? Promise.reject(new Error('metadata unavailable')) : h.normal(path, options));
  h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(h.$('plugin-skill-copy').disabled, true); assert.equal(h.$('plugin-skill-try').disabled, true); assert.match(h.$('plugin-skill-detail').textContent, /metadata unavailable/);
  const reads = h.detailCalls().length; await h.page.syncContext(); await h.page.syncContext(); assert.equal(h.detailCalls().length, reads);
  h.respond(h.normal); h.$('plugin-skill-detail').querySelector('.skills-reconcile').click(); await h.flush();
  assert.equal(h.$('plugin-skill-copy').disabled, false); assert.equal(h.$('plugin-skill-try').disabled, false); assert.equal(h.skillWrites().length, 0);
});

test('plugin and skill invalidations clear old instructions and Try until their fresh effective metadata is known', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  const detailRead = deferred(); h.respond((path, options) => path.startsWith('/api/plugins/detail?') ? detailRead.promise : h.normal(path, options));
  h.page.handleEvent({ method: 'workbench/plugins/changed', params: {} }); await h.flush();
  assert.equal(h.$('plugin-skill-copy').disabled, true); assert.equal(h.$('plugin-skill-markdown').textContent, ''); assert.equal(h.$('plugin-skill-try').disabled, true);
  h.setData(inventory([plugin('imagegen', { enabled: false })])); detailRead.resolve(await h.normal(h.detailCalls().at(-1).path)); await h.flush();
  assert.equal(h.$('plugin-skill-try').disabled, true); assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.$('plugin-skill-copy').disabled, false);
  h.respond(h.normal); h.setData(inventory([plugin()])); h.page.handleEvent({ method: 'workbench/plugins/changed', params: {} }); await h.flush();
  assert.equal(h.$('plugin-skill-try').disabled, false);
  h.setDetailFields({ skills: [includedSkill(installedSkill('imagegen:create', { enabled: false }))] }); h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(h.$('plugin-skill-try').disabled, true); assert.equal(h.$('plugin-skill-enabled').getAttribute('aria-checked'), 'false');
});

test('late body and clipboard responses cannot affect another included skill or a changed generation', async () => {
  const firstSkill = installedSkill(), secondSkill = installedSkill('imagegen:other');
  const h = harness({ detailFields: { skills: [includedSkill(firstSkill), includedSkill(secondSkill)] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  const copying = deferred(); let copies = 0; h.clipboardRespond(() => { copies++; return copying.promise; }); h.$('plugin-skill-copy').click(); h.$('plugin-skill-copy').click();
  h.$('plugin-skill-detail').querySelector('.skills-detail-close').click(); await h.openSkill(secondSkill.name); copying.resolve(); await h.flush();
  assert.equal(copies, 1); assert.equal(h.$('plugin-skill-copy').textContent, '复制 Markdown'); assert.equal(h.$('plugin-skill-detail-title').textContent, 'Imagegen: Other');
  h.$('plugin-skill-detail').querySelector('.skills-detail-close').click();
  const body = deferred(); h.respond((path, options) => path.startsWith('/api/skills/detail?') ? body.promise : h.normal(path, options)); await h.openSkill();
  h.current.generation = 2; h.respond(h.normal); await h.page.syncContext();
  body.resolve({ markdown: '# Stale\n\nDo not render this.' }); await h.flush();
  assert.equal(h.$('plugin-skill-detail').open, false); assert.ok(!h.rendered.includes('Do not render this.'));
});

test('closing the page retains one pending skill write and a later plugin reopen performs its required reconciliation', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  const writing = deferred(); h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); h.page.close({ focus: false });
  await h.page.open(); await h.openPlugin(); await h.openSkill(); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.skillWrites().length, 1);
  h.page.close({ focus: false }); writing.reject(Object.assign(new Error('lost'), { uncertain: true })); await h.flush();
  assert.equal(h.skillReads().length, 0); assert.match(h.notices.at(-1), /尚未确认/);
  h.respond(h.normal); await h.page.open(); await h.openPlugin(); await h.openSkill();
  assert.equal(h.skillReads().length, 1); assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.skillWrites().length, 1);
});

test('scope changes isolate a pending skill write until the target scan cwd is available again', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  const writing = deferred(); h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); h.current.cwds = ['/replacement']; h.current.generation = 2; await h.page.syncContext(); await h.openPlugin(); await h.openSkill();
  assert.equal(h.$('plugin-skill-enabled').disabled, true); writing.resolve({ effectiveEnabled: false }); await h.flush();
  assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.match(h.$('plugin-skill-detail').textContent, /尚未确认/);
  const params = new URL(h.skillReads().at(-1).path, 'http://test').searchParams; assert.deepEqual(params.getAll('cwd'), ['/replacement']);
  h.current.cwds = ['/projects/A']; h.current.generation = 3; await h.page.syncContext(); await h.openPlugin(); await h.openSkill();
  assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.skillWrites().length, 1);
});

test('fresh installed state overrides the skill receipt and a later external refresh removes the old current-state notice', async () => {
  const h = harness({ detailFields: { skills: [includedSkill()] } }); await h.page.open(); await h.openPlugin(); await h.openSkill();
  h.respond((path, options) => path === '/api/skills/enabled' ? Promise.resolve({ effectiveEnabled: false }) : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); await h.flush();
  assert.equal(h.$('plugin-skill-enabled').getAttribute('aria-checked'), 'true'); assert.match(h.$('plugin-skill-detail').textContent, /未生效/);
  h.respond(h.normal); h.setDetailFields({ skills: [includedSkill(installedSkill('imagegen:create', { enabled: false }))], skillsErrors: [{ cwd: '/other', path: '/broken/SKILL.md', message: 'Other skill invalid' }] });
  h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(h.$('plugin-skill-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.$('plugin-skill-detail').querySelector('.skills-write-status').hidden, true);
  assert.ok(!h.$('plugins-write-notices').textContent.includes('当前已启用')); assert.match(h.$('plugins-capabilities').textContent, /Other skill invalid/); assert.equal(h.$('plugin-skill-copy').disabled, false);
});

test('browse uses native catalog order and real featured IDs while local search never requests remote search', async () => {
  const first = plugin('first', { installed: false, installedAt: 90, keywords: ['image-tools'], capabilities: { canEnable: false, enableDisabledReason: 'not_installed' } });
  const installed = plugin('imagegen', { installed: true, installedAt: 100 });
  const last = plugin('last', { installed: false });
  const h = harness({ data: inventory([installed]), catalogData: directory([first, installed, last], { featuredPluginIds: [last.key, 'missing', last.key, first.selector.id] }) });
  await h.page.open({ mode: 'browse' });
  assert.equal(h.catalogCalls().length, 1); assert.equal(h.readCalls().length, 0);
  assert.deepEqual(visiblePlugins([first, installed, last], '', '', false).map(item => item.key), [first.key, installed.key, last.key]);
  assert.deepEqual(h.cards().map(item => item.dataset.pluginKey), [last.key, first.key, installed.key]);
  assert.equal(h.$('plugins-results').querySelectorAll('[data-plugin-group="featured"]').length, 1);
  const params = new URL(h.catalogCalls()[0].path, 'http://test').searchParams;
  assert.deepEqual(params.getAll('cwd'), ['/default', '/projects/A', '/projects/B']); assert.equal(params.has('forceRefetch'), false);
  h.$('plugins-search').value = 'IMAGE__TOOLS'; h.$('plugins-search').emit('input');
  assert.deepEqual(h.cards().map(item => item.dataset.pluginKey), [first.key]); assert.equal(h.$('plugins-results').querySelectorAll('[data-plugin-group="featured"]').length, 0);
  h.$('plugins-search').value = 'no-match'; h.$('plugins-search').emit('input'); assert.match(h.$('plugins-results').textContent, /没有找到匹配/);
  assert.equal(h.calls.length, 1);
  h.$('plugins-manage').click(); await h.flush(); assert.deepEqual(h.rows().map(row => row.dataset.pluginKey), [installed.key]); assert.equal(h.readCalls().length, 0);
  h.$('plugins-browse').click(); await h.flush(); assert.equal(h.$('plugins-search').value, 'no-match'); assert.equal(h.catalogCalls().length, 1);
});

test('mode-specific filters, scroll and URL survive catalog details and reciprocal navigation', async () => {
  const local = plugin('imagegen', { installed: true, category: 'Creative', installPolicy: 'AVAILABLE', authPolicy: 'ON_USE' });
  const remote = plugin('calendar', { installed: false, selector: { id: 'calendar@remote', marketplaceName: 'remote', marketplacePath: null } });
  const markets = [{ name: 'local', path: '/plugins/local', displayName: 'Same label' }, { name: 'remote', path: null, displayName: 'Same label' }];
  const h = harness({ data: inventory([local], { marketplaces: markets }), catalogData: directory([local, remote], { marketplaces: markets }) });
  await h.page.open({ search: 'image', marketplace: JSON.stringify(['local', '/plugins/local']) }); h.$('plugins-page').scrollTop = 121;
  h.$('plugins-browse').click(); await h.flush();
  h.$('plugins-search').value = 'calendar'; h.$('plugins-search').emit('input'); h.$('plugins-marketplace').value = JSON.stringify(['remote', null]); h.$('plugins-marketplace').emit('change'); h.$('plugins-page').scrollTop = 333;
  const params = new URLSearchParams(h.location.search); assert.equal(params.get('thread'), 'thread-a'); assert.equal(params.get('view'), 'plugins'); assert.equal(params.get('pluginView'), 'browse'); assert.equal(params.get('pluginSearch'), 'calendar'); assert.equal(params.get('pluginMarketplace'), JSON.stringify(['remote', null])); assert.deepEqual(h.history.state, { host: 'existing' });
  await h.openCard(remote.key); assert.match(h.$('plugins-detail-back').textContent, /返回插件目录/); h.$('plugins-detail-back').click();
  assert.equal(h.$('plugins-page').scrollTop, 333); assert.equal(h.document.activeElement, h.card(remote.key).querySelector('.plugins-card-open'));
  h.$('plugins-manage').click(); await h.flush(); assert.equal(h.$('plugins-search').value, 'image'); assert.equal(h.$('plugins-page').scrollTop, 121); assert.equal(new URLSearchParams(h.location.search).has('pluginView'), false);
  h.$('plugins-browse').click(); await h.flush(); assert.equal(h.$('plugins-search').value, 'calendar'); assert.equal(h.$('plugins-marketplace').value, JSON.stringify(['remote', null])); assert.equal(h.$('plugins-page').scrollTop, 333);
  const card = h.card(remote.key); for (let index = 0; index < 3; index++) await h.page.syncContext(); assert.equal(h.card(remote.key), card);
});

test('installed strip adapts overflow, keeps accessible names and returns focus after installed detail', async () => {
  const plugins = Array.from({ length: 5 }, (_, index) => plugin(`installed-${index}`, { installed: true, installedAt: 5 - index, icons: ['logo'], category: 'Tools', installPolicy: 'AVAILABLE', authPolicy: 'ON_USE' }));
  const h = harness({ data: inventory(plugins), catalogData: directory(plugins) }); await h.page.open({ mode: 'browse' }); h.resizeIcons(156);
  assert.equal(h.$('plugins-installed-icons').querySelectorAll('.plugins-installed-icon').length, 2);
  assert.match(h.$('plugins-installed-icons').querySelector('.plugins-installed-more').getAttribute('aria-label'), /其余 3/);
  const trigger = h.$('plugins-installed-icons').querySelector('.plugins-installed-icon'); assert.match(trigger.getAttribute('aria-label'), /Installed 0/); trigger.focus(); h.$('plugins-page').scrollTop = 210; trigger.click(); await h.flush();
  assert.equal(h.detailCalls().length, 1); assert.equal(h.catalogDetails().length, 0); assert.match(h.$('plugins-detail-meta').textContent, /已安装.*Tools/); assert.equal(h.$('plugins-enabled').disabled, false);
  assert.equal(h.$('plugins-installed-icons').getBoundingClientRect().width, 0); h.resizeIcons(156); assert.equal(h.$('plugins-installed-icons').querySelectorAll('.plugins-installed-icon').length, 2);
  h.$('plugins-detail-back').click(); assert.equal(h.$('plugins-page').scrollTop, 210); assert.equal(h.document.activeElement.dataset.pluginOrigin, 'strip'); assert.equal(h.document.activeElement.dataset.pluginKey, plugins[0].key);
  h.resizeIcons(40); assert.equal(h.$('plugins-installed-icons').querySelectorAll('.plugins-installed-icon').length, 0); assert.equal(h.document.activeElement, h.$('plugins-installed-icons').querySelector('.plugins-installed-more')); h.$('plugins-installed-icons').querySelector('.plugins-installed-more').click(); await h.flush(); assert.equal(h.rows().length, 5); assert.equal(h.readCalls().length, 0);
});

test('uninstalled catalog detail exposes metadata without installed skill, icon or write operations', async () => {
  const item = plugin('calendar', { installed: false, icons: [], category: 'Productivity', authPolicy: 'ON_USE', installPolicy: 'NOT_AVAILABLE', capabilities: { canEnable: false, enableDisabledReason: 'not_installed' } });
  const h = harness({ data: inventory([]), catalogData: directory([item]), detailFields: { skills: [includedSkill()], apps: [{ name: 'Calendar', description: 'Events' }], mcpServers: ['calendar'], scheduledTasks: [{ name: 'Review', schedule: { type: 'daily', time: '09:00' } }] } });
  await h.page.open({ mode: 'browse' }); await h.openCard(item.key);
  assert.equal(h.catalogDetails().length, 1); assert.equal(h.detailCalls().length, 0); assert.equal(h.$('plugins-enabled').parentElement.hidden, true); assert.equal(h.$('plugins-enabled').disabled, true);
  assert.match(h.$('plugins-detail-meta').textContent, /未安装.*Productivity.*使用时授权/); assert.match(h.$('plugins-detail').textContent, /当前不支持安装/); assert.match(h.$('plugins-capabilities').textContent, /安装后可用/); assert.doesNotMatch(h.$('plugins-capabilities').textContent, /正文未加载|已连接|已认证/);
  assert.equal(h.$('plugins-capabilities').querySelectorAll('button').length, 0); assert.equal(h.$('plugins-page').querySelectorAll('img').length, 0);
  assert.equal(h.skillReads().length + h.skillDetails().length + h.skillWrites().length + h.writeCalls().length, 0);
});

test('metadata that became installed waits for successful installed detail before actions and retains catalog fields', async () => {
  const available = plugin('calendar', { installed: false, category: 'Productivity', installPolicy: 'AVAILABLE', authPolicy: 'ON_USE', capabilities: { canEnable: false, enableDisabledReason: 'not_installed' } });
  const installed = { ...available, installed: true, capabilities: { canEnable: true, enableDisabledReason: null } };
  const h = harness({ data: inventory([installed]), catalogData: directory([available]), detailFields: { skills: [includedSkill()] } }), pending = deferred();
  h.respond((path, options) => path.startsWith('/api/plugins/catalog/detail?') ? Promise.resolve(details(installed)) : path.startsWith('/api/plugins/detail?') ? pending.promise : h.normal(path, options));
  await h.page.open({ mode: 'browse' }); await h.openCard(available.key);
  assert.equal(h.catalogDetails().length, 1); assert.equal(h.detailCalls().length, 1); assert.equal(h.$('plugins-enabled').disabled, true); assert.equal(h.$('plugins-capabilities').querySelectorAll('button').length, 0);
  pending.reject(new Error('installed read unavailable')); await h.flush(); assert.match(h.$('plugins-detail-status').textContent, /installed read unavailable/); assert.equal(h.$('plugins-enabled').disabled, true);
  h.setCatalog(directory([installed])); h.respond(h.normal); h.$('plugins-detail-status').querySelector('.plugins-detail-retry').click(); await h.flush();
  assert.equal(h.catalogDetails().length, 1); assert.equal(h.detailCalls().length, 2); assert.equal(h.$('plugins-enabled').disabled, false); assert.match(h.$('plugins-detail-meta').textContent, /已安装.*Productivity/); assert.ok(h.skillRow()); assert.equal(h.catalogCalls().length, 2);
  assert.equal(h.skillReads().length + h.skillDetails().length + h.skillWrites().length + h.writeCalls().length, 0);
});

test('restored marketplace survives disconnected initialization and partial failures until a complete result removes it', async () => {
  const selectedMarket = JSON.stringify(['remote', null]);
  const h = harness({ initial: { connected: false, cwds: [], generation: 0 }, catalogData: directory([plugin('imagegen', { installed: true })], { marketplaceLoadErrors: [{ marketplaceName: 'remote', marketplacePath: null, message: 'Remote unavailable' }] }) });
  await h.page.open({ mode: 'browse', search: 'image', marketplace: selectedMarket }); assert.equal(h.$('plugins-marketplace').value, selectedMarket); assert.equal(new URLSearchParams(h.location.search).get('pluginMarketplace'), selectedMarket);
  h.current.generation = 1; h.current.cwds = ['/projects/ready']; await h.page.syncContext(); assert.equal(h.$('plugins-marketplace').value, selectedMarket); assert.equal(h.catalogCalls().length, 0);
  h.current.connected = true; await h.page.syncContext(); assert.equal(h.$('plugins-marketplace').value, selectedMarket); assert.equal(h.cards().length, 0); assert.match(h.$('plugins-scan-errors').textContent, /Remote unavailable/);
  h.setCatalog(directory([plugin('imagegen', { installed: true })])); h.$('plugins-refresh').click(); await h.flush(); assert.equal(h.$('plugins-marketplace').value, ''); assert.equal(h.cards().length, 1); assert.match(h.notices.at(-1), /市场已移除/); assert.equal(new URLSearchParams(h.location.search).has('pluginMarketplace'), false);
});

test('a complete browse refresh also clears a removed marketplace from the hidden installed view', async () => {
  const remote = plugin('imagegen', { selector: { id: 'imagegen@remote', marketplaceName: 'remote', marketplacePath: null }, installed: true });
  const markets = [{ name: 'remote', path: null, displayName: 'Remote' }], selectedMarket = JSON.stringify(['remote', null]);
  const h = harness({ data: inventory([remote], { marketplaces: markets }), catalogData: directory([], { marketplaceLoadErrors: [{ marketplaceName: 'remote', message: 'Unavailable' }] }) });
  await h.page.open({ marketplace: selectedMarket }); await h.page.open({ mode: 'browse' }); await h.page.open({ mode: 'installed' }); assert.equal(h.$('plugins-marketplace').value, selectedMarket);
  await h.page.open({ mode: 'browse' }); h.setCatalog(directory([])); h.$('plugins-refresh').click(); await h.flush(); await h.page.open({ mode: 'installed' });
  assert.equal(h.$('plugins-marketplace').value, ''); assert.equal(h.readCalls().length, 1); assert.equal(new URLSearchParams(h.location.search).has('pluginMarketplace'), false);
});

test('mode changes abort old list responses and catalog refresh failures preserve the current directory', async () => {
  const old = deferred(), available = plugin('available', { installed: false });
  const h = harness({ catalogData: directory([available]) }); h.respond((path, options) => path.startsWith('/api/plugins?') ? old.promise : h.normal(path, options));
  const opening = h.page.open(); await h.page.open({ mode: 'browse' }); assert.equal(h.readCalls()[0].signal.aborted, true);
  old.resolve(inventory([plugin('stale')])); await opening; await h.flush(); assert.deepEqual(h.cards().map(item => item.dataset.pluginKey), [available.key]);
  h.respond((path, options) => path.startsWith('/api/plugins/catalog?') ? Promise.reject(new Error('catalog offline')) : h.normal(path, options)); h.$('plugins-refresh').click(); await h.flush();
  assert.deepEqual(h.cards().map(item => item.dataset.pluginKey), [available.key]); assert.match(h.$('plugins-status').textContent, /刷新失败，当前显示上次目录.*catalog offline/);
  h.respond((path, options) => path.startsWith('/api/plugins/catalog/detail?') ? Promise.reject(Object.assign(new Error('identity changed'), { code: 'PLUGINS_STALE' })) : h.normal(path, options)); await h.openCard(available.key);
  assert.match(h.$('plugins-detail-status').textContent, /identity changed/); assert.equal(h.detailCalls().length, 0); h.$('plugins-detail-back').click(); assert.ok(h.card(available.key));
});

test('a catalog read started before a late plugin receipt cannot reconcile the write', async () => {
  const item = plugin('imagegen', { installed: true }), h = harness({ data: inventory([item]) }), writing = deferred(), early = deferred(), trailing = deferred(); let reads = 0;
  await h.page.open(); h.respond((path, options) => path === '/api/plugins/enabled' ? writing.promise : path.startsWith('/api/plugins/catalog?') ? ++reads === 1 ? early.promise : trailing.promise : h.normal(path, options));
  h.row().querySelector('.plugins-toggle').click(); const browsing = h.page.open({ mode: 'browse' }); writing.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await h.flush();
  early.resolve(directory([{ ...item, enabled: false }])); await h.flush(); assert.equal(h.catalogCalls().length, 2); assert.equal(h.cards().length, 0); assert.match(h.$('plugins-write-notices').textContent, /尚未确认/);
  h.getData().plugins[0].enabled = false; trailing.resolve(directory([{ ...item, enabled: false }])); await browsing; await h.flush(); await h.openCard(item.key);
  assert.equal(h.$('plugins-enabled').disabled, false); assert.equal(h.$('plugins-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.writeCalls().length, 1); assert.match(h.$('plugins-write-notices').textContent, /状态已刷新/);
});

test('pending included skill writes stay locked across browse and only reconcile through force skills then installed detail', async () => {
  const item = plugin('imagegen', { installed: true }), h = harness({ data: inventory([item]), detailFields: { skills: [includedSkill()] } }), writing = deferred(), forcing = deferred();
  await h.page.open(); await h.openPlugin(); await h.openSkill();
  h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : path.startsWith('/api/skills?') ? forcing.promise : h.normal(path, options));
  h.$('plugin-skill-enabled').click(); await h.page.open({ mode: 'browse' }); await h.openCard(item.key); await h.openSkill();
  assert.equal(h.catalogCalls().length, 1); assert.equal(h.skillReads().length, 0); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.$('plugin-skill-try').disabled, true);
  h.setDetailFields({ skills: [includedSkill(installedSkill('imagegen:create', { enabled: false }))] }); writing.reject(Object.assign(new Error('lost skill receipt'), { uncertain: true })); await h.flush();
  assert.equal(h.skillReads().length, 1); assert.equal(h.$('plugin-skill-enabled').disabled, true); assert.equal(h.skillWrites().length, 1); assert.equal(h.detailCalls().length, 2);
  forcing.resolve({ data: [{ cwd: '/projects/A', skills: [installedSkill('imagegen:create', { enabled: false })], errors: [] }] }); await h.flush();
  assert.equal(h.detailCalls().length, 3); assert.equal(h.$('plugin-skill-enabled').disabled, false); assert.equal(h.$('plugin-skill-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.skillWrites().length, 1);
  const endpoints = h.calls.map(call => new URL(call.path, 'http://test').pathname); assert.ok(endpoints.lastIndexOf('/api/skills') < endpoints.lastIndexOf('/api/plugins/detail'));
});
