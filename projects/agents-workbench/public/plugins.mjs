import { skillDisplayName, skillDescription, createSkillDetail, createSkillIcon } from './skills.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(className, text, action) {
  const element = node('button', className, text);
  element.type = 'button';
  if (action) element.addEventListener('click', action);
  return element;
}

export function pluginDisplayName(plugin) {
  return plugin.displayName?.trim() || skillDisplayName(plugin);
}

export function normalizePluginSearch(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const marketplaceKey = selector => JSON.stringify([selector.marketplaceName ?? selector.name, selector.marketplacePath ?? selector.path ?? null]);
const sameSelector = (left, right) => left?.id === right?.id && left?.marketplaceName === right?.marketplaceName && left?.marketplacePath === right?.marketplacePath;
const pluginSkillSelector = skill => skill.name.includes(':') ? { name: skill.name } : { path: skill.path };
const pluginSkillKey = (plugin, skill) => `${plugin.key}\0${skill.name.includes(':') ? `name:${skill.name}` : `path:${skill.path}`}`;
const sameSkill = (left, right) => left?.name === right?.name && left?.path === right?.path && left?.cwd === right?.cwd;

export function visiblePlugins(plugins, query = '', marketplace = '', installedOrder = true) {
  const search = normalizePluginSearch(query);
  const filtered = plugins.filter(plugin => (!marketplace || marketplaceKey(plugin.selector) === marketplace) && (!search || normalizePluginSearch([plugin.name, plugin.displayName || '', ...(plugin.keywords || [])].join(' ')).includes(search)));
  if (!installedOrder) return filtered;
  return filtered
    .map((plugin, index) => ({ plugin, index }))
    .sort((left, right) => (right.plugin.installedAt || 0) - (left.plugin.installedAt || 0) || left.index - right.index)
    .map(item => item.plugin);
}

export function pluginDisabledReason(plugin) {
  if (plugin.installed === false) return [plugin.availability && plugin.availability !== 'AVAILABLE' ? '此插件当前不可用。' : '', plugin.installPolicy === 'NOT_AVAILABLE' ? '此插件当前不支持安装。' : '', plugin.disabledReason?.trim()].filter(Boolean).join(' ');
  const reason = {
    admin: '此插件已被管理员停用。',
    unavailable: '此插件当前不可用。',
    host_sync_required: '此插件需要桌面宿主同步，请在 Codex App 中管理。',
    remote_service_required: '此插件由远端服务管理，请在 Codex App 中管理。',
    unsupported_source: '此来源暂不支持在工作台启停。',
    unsupported_identity: '此插件暂需在 Codex App 中管理启停。',
  }[plugin.capabilities?.enableDisabledReason] || (plugin.capabilities?.canEnable === false || plugin.capabilities?.enableDisabledReason != null ? '此插件暂需在 Codex App 中管理启停。' : '');
  return [reason, plugin.disabledReason?.trim()].filter(Boolean).join(' ');
}

const WEEKDAYS = { MO: '周一', TU: '周二', WE: '周三', TH: '周四', FR: '周五', SA: '周六', SU: '周日' };
export function pluginSchedule(schedule) {
  if (!schedule) return '';
  const days = (schedule.days || []).map(day => WEEKDAYS[day] || day).join('、');
  if (schedule.type === 'hourly') return `${days ? `${days}，` : ''}每 ${schedule.intervalHours} 小时`;
  if (schedule.type === 'daily') return `每天 ${schedule.time}`;
  if (schedule.type === 'weekdays') return `工作日 ${schedule.time}`;
  if (schedule.type === 'weekly') return `${days} ${schedule.time}`;
  return '';
}

export function createPluginsPage({ $, api, context, renderMarkdown, onVisibilityChange, onTry, showNotice }) {
  const root = $('plugins-page'), entry = $('open-plugins');
  let visible = false, snapshot, scopeKey = '', epoch = 0;
  let inventory = { plugins: [], marketplaces: [], marketplaceLoadErrors: [], scopeErrors: [] };
  let catalog = { ...inventory, featuredPluginIds: [] }, mode = 'installed';
  const views = Object.fromEntries(['installed', 'browse'].map(key => [key, { search: '', marketplace: '', scroll: 0, loaded: false, dirty: true, error: '' }]));
  let loading = false, listVersion = 0, listInvalidation = 0, listController, listPromise;
  let selected = null, selectedMissing = false, installedDetailRequired = false, detailTrigger = null, detailOrigin = 'list', stripButtons = [], stripSlots = 0;
  let detailData = null, detailError = '', detailDirty = false, detailLoading = false, detailInvalidation = 0, detailVersion = 0, detailController, detailPromise;
  let activeSkill = null, skillTrigger = null, skillScroll = 0, skillRows = [];
  const writes = new Map(), skillWrites = new Map();
  const iconPlugins = new WeakMap();
  const themeMedia = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  let rows = [];

  const topbar = node('div', 'plugins-topbar');
  const menu = button('icon-button plugins-menu', '☰', () => $('open-menu')?.click()); menu.setAttribute('aria-label', '打开导航');
  const back = button('plugins-back', '‹ 返回对话', () => close()); back.id = 'plugins-back';
  topbar.append(menu, back);
  const content = node('div', 'plugins-content');
  const status = node('p', 'plugins-status'); status.id = 'plugins-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const writeNotices = node('div', 'plugins-write-notices'); writeNotices.id = 'plugins-write-notices'; writeNotices.setAttribute('aria-live', 'polite');
  const overview = node('section', 'plugins-overview'); overview.id = 'plugins-overview';
  const heading = node('div', 'plugins-heading'), titles = node('div');
  const title = node('h1', '', '插件'); title.id = 'plugins-title'; title.tabIndex = -1;
  const subtitle = node('p', 'plugins-subtitle', '管理已安装的插件及其能力'); titles.append(title, subtitle);
  const headingActions = node('div', 'plugins-heading-actions');
  const browse = button('button plugins-browse', '浏览目录', () => open({ mode: 'browse' })); browse.id = 'plugins-browse';
  const refresh = button('button plugins-refresh', '刷新', () => refreshPlugins()); refresh.id = 'plugins-refresh'; refresh.setAttribute('aria-label', '刷新已安装插件');
  headingActions.append(browse, refresh); heading.append(titles, headingActions);
  const filters = node('div', 'plugins-filters'), searchLabel = node('label', 'plugins-search');
  searchLabel.append(node('span', 'sr-only', '搜索插件'));
  const searchIcon = node('span', 'plugins-search-icon', '⌕'); searchIcon.setAttribute('aria-hidden', 'true');
  const search = node('input'); search.id = 'plugins-search'; search.type = 'search'; search.placeholder = '搜索插件'; search.autocomplete = 'off'; search.setAttribute('aria-controls', 'plugins-results');
  searchLabel.append(searchIcon, search);
  const marketplaceLabel = node('label', 'plugins-marketplace'); marketplaceLabel.append(node('span', 'sr-only', '按市场筛选'));
  const marketplace = node('select'); marketplace.id = 'plugins-marketplace'; marketplace.setAttribute('aria-controls', 'plugins-results'); marketplaceLabel.append(marketplace);
  filters.append(searchLabel, marketplaceLabel);
  const partialErrors = node('details', 'plugins-scan-errors'); partialErrors.id = 'plugins-scan-errors';
  const installedStrip = node('section', 'plugins-installed-strip'); installedStrip.id = 'plugins-installed-strip'; installedStrip.hidden = true;
  const stripHeading = node('div', 'plugins-section-heading'), stripTitle = node('h2', '', '已安装');
  const manage = button('plugins-text-button', '管理', () => open({ mode: 'installed' })); manage.id = 'plugins-manage';
  stripHeading.append(stripTitle, manage);
  const installedIcons = node('div', 'plugins-installed-icons'); installedIcons.id = 'plugins-installed-icons'; installedStrip.append(stripHeading, installedIcons);
  const results = node('div', 'plugins-results'); results.id = 'plugins-results';
  overview.append(heading, filters, installedStrip, partialErrors, results);

  const detail = node('section', 'plugins-detail'); detail.id = 'plugins-detail'; detail.hidden = true; detail.inert = true;
  const detailBack = button('plugins-back plugins-detail-back', '‹ 返回已安装插件', () => closeDetail()); detailBack.id = 'plugins-detail-back';
  const detailHero = node('div', 'plugins-detail-hero'), identity = node('div', 'plugins-detail-identity');
  const detailTitle = node('h2'); detailTitle.id = 'plugins-detail-title'; detailTitle.tabIndex = -1;
  const detailSource = node('p', 'plugins-detail-source'); detailSource.id = 'plugins-detail-source'; identity.append(detailTitle, detailSource);
  const detailMetadata = node('p', 'plugins-detail-meta'); detailMetadata.id = 'plugins-detail-meta'; identity.append(detailMetadata);
  const detailActions = node('div', 'plugins-detail-actions'), enabledLabel = node('div', 'plugins-enable-label'); enabledLabel.append(node('span', '', '启用插件'));
  const toggle = button('plugins-toggle', '', () => changeEnabled(selected)); toggle.id = 'plugins-enabled'; toggle.setAttribute('role', 'switch'); enabledLabel.append(toggle);
  const detailReason = node('p', 'plugins-disabled-reason'); detailActions.append(enabledLabel, detailReason);
  const detailStatus = node('div', 'plugins-detail-status'); detailStatus.id = 'plugins-detail-status'; detailStatus.setAttribute('role', 'status');
  const description = node('div', 'message-content plugins-description'); description.id = 'plugins-description';
  const capabilities = node('div', 'plugins-capabilities'); capabilities.id = 'plugins-capabilities';
  detail.append(detailBack, detailHero, detailActions, detailStatus, description, capabilities);
  content.append(status, writeNotices, overview, detail);
  root.replaceChildren(topbar, content); root.setAttribute('aria-labelledby', 'plugins-title'); root.hidden = true; root.inert = true;
  const skillDetail = createSkillDetail({ mount: root, prefix: 'plugin-skill', api, renderMarkdown, onToggle: changeSkillEnabled,
    onTry: (skill, prompt) => { close({ focus: false }); onTry?.(skill, prompt); }, onRefresh: refreshSkillState,
    onClose: (skill, { focus }) => {
      activeSkill = null;
      if (focus && visible && selected) {
        const target = skillTrigger?.isConnected ? skillTrigger : skillRows.find(item => sameSkill(item.skill, skill))?.open;
        (target || detailTitle).focus({ preventScroll: true }); root.scrollTop = skillScroll;
      }
      skillTrigger = null;
    } });

  function readContext() {
    const current = context();
    return { ...current, cwds: [...new Set((current.cwds || []).filter(value => typeof value === 'string' && value))] };
  }
  function readable() { return snapshot?.connected && snapshot?.supported !== false; }
  function view() { return views[mode]; }
  function data() { return mode === 'browse' ? catalog : inventory; }
  function rowOpen(row) { return row?.querySelector('.plugins-row-open') || row?.querySelector('.plugins-card-open'); }
  function writeLocation() {
    if (!visible || typeof location === 'undefined' || typeof history === 'undefined') return;
    const params = new URLSearchParams(location.search);
    if (mode === 'browse') params.set('pluginView', 'browse'); else params.delete('pluginView');
    if (view().search) params.set('pluginSearch', view().search); else params.delete('pluginSearch');
    if (view().marketplace) params.set('pluginMarketplace', view().marketplace); else params.delete('pluginMarketplace');
    const query = params.toString(); history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash || ''}`);
  }
  function query(plugin, extra = {}) {
    const params = new URLSearchParams();
    for (const cwd of snapshot.cwds) params.append('cwd', cwd);
    if (plugin) {
      params.set('id', plugin.selector.id); params.set('marketplaceName', plugin.selector.marketplaceName); params.set('marketplacePath', plugin.selector.marketplacePath ?? '');
    }
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
    return params;
  }
  function cancelList() { listInvalidation++; listController?.abort(); listController = null; listPromise = null; loading = false; }
  function cancelDetail() { detailInvalidation++; detailController?.abort(); detailController = null; detailPromise = null; detailLoading = false; }
  function invalidateDetail() { detailInvalidation++; detailDirty = Boolean(selected); detailData = null; detailError = ''; skillDetail.invalidate(); updateSkillDetail(); }
  function markWritesChanged() { for (const state of [...writes.values(), ...skillWrites.values()]) if (state.pending || state.locked) { state.contextChanged = true; state.locked = true; } }

  function syncContext() {
    const current = readContext(), nextKey = JSON.stringify([current.generation, current.cwds]);
    const changed = scopeKey !== nextKey, connectionChanged = snapshot && (snapshot.connected !== current.connected || snapshot.supported !== current.supported);
    snapshot = current;
    if (changed || connectionChanged) {
      epoch++; scopeKey = nextKey; cancelList(); cancelDetail(); for (const state of Object.values(views)) state.dirty = true; markWritesChanged();
      if (changed) {
        skillDetail.close({ focus: false });
        inventory = { plugins: [], marketplaces: [], marketplaceLoadErrors: [], scopeErrors: [] }; catalog = { ...inventory, featuredPluginIds: [] };
        for (const state of Object.values(views)) { state.loaded = false; state.error = ''; }
        selected = null; selectedMissing = false; installedDetailRequired = false; detailData = null; detailError = ''; detailDirty = false;
      } else invalidateDetail();
      renderCapabilities();
    }
    if (entry) {
      entry.disabled = !readable();
      entry.title = !snapshot.connected ? '连接后浏览和管理插件' : snapshot.supported === false ? '当前 Codex 连接不支持插件管理' : '浏览和管理插件';
    }
    if (changed || connectionChanged) render();
    else updateSkillDetail();
    if (visible && view().dirty && readable()) return load();
  }

  function icon(plugin, large = false) {
    const container = node('span', `plugins-icon${large ? ' plugins-icon-large' : ''}`);
    container.setAttribute('aria-hidden', 'true');
    container.append(node('span', 'plugins-icon-fallback', pluginDisplayName(plugin).slice(0, 1).toUpperCase()));
    iconPlugins.set(container, plugin); updateIcon(container, plugin);
    return container;
  }
  function updateIcon(container, plugin) {
    const theme = document.documentElement?.dataset.theme;
    const dark = theme === 'dark' || theme !== 'light' && themeMedia?.matches;
    const variants = plugin.installed === false ? [] : plugin.icons || [], variant = (dark ? ['dark', 'logo', 'composer'] : ['logo', 'composer', 'dark']).find(value => variants.includes(value));
    if (container.dataset.iconVariant === (variant || '')) return;
    container.dataset.iconVariant = variant || '';
    container.querySelector('img')?.remove();
    const fallback = container.querySelector('.plugins-icon-fallback'); fallback.hidden = false;
    if (variant) {
      const image = node('img'); image.alt = ''; image.loading = 'lazy'; image.src = `/api/plugins/icon?${query(plugin, { variant })}`;
      image.addEventListener('load', () => { if (image.parentElement === container) fallback.hidden = true; });
      image.addEventListener('error', () => { if (image.parentElement === container) { image.remove(); fallback.hidden = false; } });
      container.append(image);
    }
  }
  function updateIcons() {
    for (const container of root.querySelectorAll('.plugins-icon')) {
      const plugin = iconPlugins.get(container); if (plugin) updateIcon(container, plugin);
    }
  }

  function blocked(plugin) {
    const state = writes.get(plugin.key);
    return !readable() || loading || plugin.installed === false || selected?.key === plugin.key && (selectedMissing || installedDetailRequired) || plugin.capabilities?.canEnable !== true || plugin.capabilities?.enableDisabledReason != null || Boolean(state?.pending || state?.locked);
  }
  function updateSwitch(element, plugin) {
    const state = writes.get(plugin.key);
    element.setAttribute('aria-label', `启用 ${pluginDisplayName(plugin)}`); element.setAttribute('aria-checked', String(plugin.enabled));
    element.disabled = blocked(plugin); element.classList.toggle('plugins-toggle-pending', Boolean(state?.pending));
    element.title = state?.pending ? '正在更新插件状态' : state?.locked ? '请先刷新状态' : pluginDisabledReason(plugin);
  }

  function renderInstalledStrip() {
    installedStrip.hidden = mode !== 'browse'; stripButtons = [];
    if (mode !== 'browse') return;
    const previous = document.activeElement, restoreFocus = previous?.classList?.contains('plugins-installed-icon') || previous?.classList?.contains('plugins-installed-more');
    const plugins = visiblePlugins(inventory.plugins), rect = installedIcons.getBoundingClientRect(), width = rect.width || rect.right - rect.left;
    if (width > 0) stripSlots = Math.max(1, Math.floor((width + 12) / 52)); else if (!stripSlots) stripSlots = 1;
    const shown = plugins.length > stripSlots ? Math.max(0, stripSlots - 1) : plugins.length, children = [];
    for (const plugin of plugins.slice(0, shown)) {
      const open = button('plugins-installed-icon', '', () => openDetail(plugin, open)); open.dataset.pluginKey = plugin.key; open.dataset.pluginOrigin = 'strip';
      open.setAttribute('aria-label', `查看 ${pluginDisplayName(plugin)} 详情`); open.title = pluginDisplayName(plugin); open.disabled = !readable();
      open.append(icon(plugin)); children.push(open); stripButtons.push(open);
    }
    if (shown < plugins.length) {
      const more = button('plugins-installed-more', `${plugins.length - shown} 更多`, () => open({ mode: 'installed' }));
      more.setAttribute('aria-label', `管理其余 ${plugins.length - shown} 个已安装插件`); children.push(more);
    }
    if (!plugins.length) children.push(node('p', 'plugins-installed-empty', views.installed.loaded ? '尚未安装插件' : '读取目录后显示已安装插件'));
    installedIcons.replaceChildren(...children);
    if (restoreFocus && !previous.isConnected && visible && !selected) (stripButtons.find(item => item.dataset.pluginKey === previous.dataset.pluginKey) || installedIcons.querySelector('.plugins-installed-more') || manage).focus({ preventScroll: true });
  }
  function catalogCard(plugin) {
    const card = node('div', 'plugins-card'); card.dataset.pluginKey = plugin.key;
    const open = button('plugins-card-open', '', () => openDetail(plugin, open)); open.dataset.pluginKey = plugin.key; open.setAttribute('aria-label', `查看 ${pluginDisplayName(plugin)} 详情`); open.disabled = !readable();
    const text = node('span', 'plugins-card-text'); text.append(node('span', 'plugins-card-name', pluginDisplayName(plugin)));
    if (plugin.description) text.append(node('span', 'plugins-card-description', plugin.description));
    const meta = node('span', 'plugins-card-meta');
    const source = plugin.developerName || plugin.marketplaceDisplayName || plugin.selector.marketplaceName;
    if (source) meta.append(node('span', 'plugins-card-source', source));
    meta.append(node('span', 'plugins-card-state', plugin.installed ? plugin.enabled ? '已安装' : '已停用' : '未安装'));
    text.append(meta); open.append(icon(plugin), text); card.append(open); rows.push(card); return card;
  }
  function renderCatalog(plugins) {
    const children = [node('p', 'plugins-count', `${plugins.length} 个插件`)];
    const featured = [], used = new Set();
    if (!view().search.trim() && !view().marketplace) for (const id of catalog.featuredPluginIds || []) {
      const plugin = plugins.find(item => item.key === id || item.selector.id === id);
      if (plugin && !used.has(plugin.key)) { featured.push(plugin); used.add(plugin.key); }
      if (featured.length === 6) break;
    }
    if (featured.length) {
      const section = node('section', 'plugins-catalog-section'); section.dataset.pluginGroup = 'featured'; section.append(node('h2', '', '推荐'));
      const grid = node('div', 'plugins-catalog-grid'); grid.append(...featured.map(catalogCard)); section.append(grid); children.push(section);
    }
    const remaining = plugins.filter(plugin => !used.has(plugin.key));
    if (remaining.length) {
      const section = node('section', 'plugins-catalog-section'); section.dataset.pluginGroup = 'directory';
      if (featured.length) section.append(node('h2', '', '目录'));
      const grid = node('div', 'plugins-catalog-grid'); grid.append(...remaining.map(catalogCard)); section.append(grid); children.push(section);
    }
    return children;
  }
  function renderList() {
    const current = view(), source = data(), previous = document.activeElement;
    const restoreKey = previous?.dataset?.pluginKey, restoreOrigin = previous?.dataset?.pluginOrigin, restoreToggle = previous?.classList?.contains('plugins-toggle');
    subtitle.textContent = mode === 'browse' ? '连接插件，让 Codex 使用你的工具' : '管理已安装的插件及其能力';
    browse.hidden = mode === 'browse'; refresh.setAttribute('aria-label', mode === 'browse' ? '刷新插件目录' : '刷新已安装插件');
    search.placeholder = mode === 'browse' ? '在当前目录中查找插件' : '搜索插件'; search.value = current.search;
    const options = [node('option', '', '所有市场')]; options[0].value = '';
    for (const item of source.marketplaces) { const option = node('option', '', item.displayName || item.name); option.value = marketplaceKey(item); options.push(option); }
    if (current.marketplace && !options.some(option => option.value === current.marketplace)) {
      const option = node('option', '', '所选市场（暂未读取）'); option.value = current.marketplace; options.push(option);
    }
    marketplace.replaceChildren(...options); marketplace.value = current.marketplace;
    marketplace.disabled = !current.loaded || !source.marketplaces.length && !current.marketplace;
    const plugins = visiblePlugins(source.plugins, current.search, current.marketplace, mode === 'installed'); rows = [];
    renderInstalledStrip();
    const children = [];
    if (!plugins.length) {
      if (current.loaded) children.push(node('p', 'plugins-empty', current.search || current.marketplace ? '没有找到匹配的插件，试试其他关键词或市场。' : mode === 'browse' ? '当前目录暂无插件。' : '暂无已安装的插件。'));
    } else if (mode === 'browse') {
      children.push(...renderCatalog(plugins));
    } else {
      const count = node('p', 'plugins-count', `${plugins.length} 个已安装插件`); children.push(count);
      for (const plugin of plugins) {
        const row = node('div', 'plugins-row'); row.dataset.pluginKey = plugin.key;
        row.classList.toggle('plugins-row-disabled', !plugin.enabled || plugin.capabilities?.canEnable !== true);
        const open = button('plugins-row-open', '', () => openDetail(plugin, open)); open.dataset.pluginKey = plugin.key; open.setAttribute('aria-label', `查看 ${pluginDisplayName(plugin)} 详情`);
        const text = node('span', 'plugins-row-text'); text.append(node('span', 'plugins-row-name', pluginDisplayName(plugin)));
        if (plugin.description) text.append(node('span', 'plugins-row-description', plugin.description));
        const reason = pluginDisabledReason(plugin); if (reason) text.append(node('span', 'plugins-row-reason', reason));
        open.append(icon(plugin), text);
        const rowToggle = button('plugins-toggle', '', () => changeEnabled(plugin)); rowToggle.dataset.pluginKey = plugin.key; rowToggle.setAttribute('role', 'switch'); updateSwitch(rowToggle, plugin);
        row.append(open, rowToggle); children.push(row); rows.push(row);
      }
    }
    results.replaceChildren(...children);
    if (restoreKey && previous && !previous.isConnected && visible && !selected) {
      const row = rows.find(item => item.dataset.pluginKey === restoreKey);
      const target = restoreOrigin === 'strip' ? stripButtons.find(item => item.dataset.pluginKey === restoreKey) : restoreToggle ? row?.querySelector('.plugins-toggle') : rowOpen(row);
      (target || title).focus({ preventScroll: true });
    }
    const errors = [...source.scopeErrors.map(error => ({ source: error.cwd, message: error.message })), ...source.marketplaceLoadErrors.map(error => ({ source: error.marketplacePath || error.marketplaceName, message: error.message }))];
    partialErrors.replaceChildren(); partialErrors.hidden = !errors.length;
    if (errors.length) {
      partialErrors.append(node('summary', '', `${errors.length} 处目录或市场未能加载`));
      const list = node('ul');
      for (const error of errors) { const item = node('li'); item.append(node('span', 'plugins-error-path', error.source), node('span', '', error.message)); list.append(item); }
      partialErrors.append(list);
    }
  }

  function writeMessage(state) {
    if (state.pending) return `正在更新 ${state.name} 的状态…`;
    if (state.locked) {
      const messages = [state.uncertain ? '更新结果尚未确认，请刷新状态后继续。' : `${state.errorMessage ? `${state.errorMessage} ` : ''}正在核对插件状态…`];
      if (state.receipt) messages.push(`回执显示 ${state.name} 当前${state.receipt.effectiveEnabled ? '已启用' : '已停用'}。`);
      if (state.receipt?.status === 'okOverridden') messages.push('启停设置受到其他配置覆盖。');
      if (state.receipt?.skillsReloaded === false) messages.push('技能刷新失败。');
      return messages.join(' ');
    }
    const value = `当前${state.effectiveEnabled ? '已启用' : '已停用'}`;
    const messages = [];
    if (state.errorMessage && !state.uncertain) messages.push(`${state.errorMessage} 状态已刷新，${state.name}${value}。`);
    else if (state.receipt?.status === 'okOverridden') messages.push(`启停设置受到其他配置覆盖，${state.name}${value}。`);
    else if (state.effectiveEnabled !== state.desired) messages.push(`启停设置未生效，${state.name}${value}。`);
    else if (state.uncertain) messages.push(`状态已刷新，${state.name}${value}。`);
    else messages.push(`${state.name}${value}。`);
    if (state.receipt?.skillsReloaded === false) messages.push('插件状态已核对，技能刷新失败。');
    return messages.join(' ');
  }
  function renderWrites() {
    const children = [];
    for (const state of writes.values()) {
      const notice = node('div', `plugins-write-status${state.errorMessage || state.locked && !state.pending || state.receipt?.status === 'okOverridden' || state.receipt?.skillsReloaded === false || !state.pending && !state.locked && state.effectiveEnabled !== state.desired ? ' plugins-error' : ''}`);
      notice.dataset.pluginKey = state.key; notice.append(node('p', '', writeMessage(state)));
      if (state.locked && !state.pending) { const reconcile = button('button plugins-reconcile', '刷新状态', () => refreshPlugins()); reconcile.disabled = loading || !readable(); notice.append(reconcile); }
      children.push(notice);
    }
    for (const state of skillWrites.values()) {
      const notice = node('div', `plugins-write-status${state.locked || state.errorMessage || state.effectiveEnabled !== state.desired ? ' plugins-error' : ''}`);
      notice.dataset.skillWriteKey = state.key; notice.append(node('p', '', skillWriteMessage(state)));
      if (state.locked && !state.pending) { const reconcile = button('button plugins-skill-reconcile', '刷新状态', () => refreshSkillState()); reconcile.disabled = loading || detailLoading || !readable() || selected?.key !== state.pluginKey; notice.append(reconcile); }
      children.push(notice);
    }
    writeNotices.replaceChildren(...children); writeNotices.hidden = !children.length;
  }

  function skillWriteMessage(state) {
    if (state.pending) return `正在更新 ${state.name} 的技能状态…`;
    if (state.locked) return state.uncertain ? '更新结果尚未确认，请刷新技能状态后继续。' : `${state.errorMessage ? `${state.errorMessage} ` : ''}正在核对技能状态…`;
    const current = `${state.name} 当前${state.effectiveEnabled ? '已启用' : '已停用'}。`;
    if (state.errorMessage && !state.uncertain) return `${state.errorMessage} 状态已刷新，${current}`;
    if (state.uncertain) return `状态已刷新，${current}`;
    if (state.effectiveEnabled !== state.desired) return `技能启停设置未生效，${current}`;
    return current;
  }
  function skillFresh() { return selected?.installed !== false && readable() && !loading && !detailLoading && !detailDirty && Boolean(detailData) && !selectedMissing; }
  function skillUnavailable(skill) {
    return selected?.availability != null && selected.availability !== 'AVAILABLE' || ['admin', 'unavailable'].includes(selected?.capabilities?.enableDisabledReason);
  }
  function skillView(skill) {
    const state = selected && skillWrites.get(pluginSkillKey(selected, skill)), pluginState = selected && writes.get(selected.key);
    const available = skillFresh() && !skillUnavailable(skill), blocked = Boolean(state?.pending || state?.locked || pluginState?.pending || pluginState?.locked);
    return { source: selected ? `${pluginDisplayName(selected)} · 插件技能` : '插件技能', readable: available,
      canToggle: available && !blocked, canTry: available && !blocked && selected.enabled && skill.enabled && snapshot.canTry !== false,
      pending: state?.pending, message: state ? skillWriteMessage(state) : detailError ? `插件技能状态读取失败：${detailError}` : '', reconciled: state && !state.pending && !state.locked,
      disabledReason: skillUnavailable(skill) ? '此技能由管理员限制或当前不可用。' : '',
      ...(state?.locked && !state.pending || !state && detailError ? { canRefresh: readable() && !loading && !detailLoading } : {}) };
  }
  function updateSkillDetail() {
    for (const item of skillRows) {
      const view = skillView(item.skill);
      item.open.disabled = !skillFresh() || skillUnavailable(item.skill);
      item.toggle.disabled = !view.canToggle; item.toggle.setAttribute('aria-checked', String(item.skill.enabled)); item.toggle.classList.toggle('skills-toggle-pending', Boolean(view.pending));
    }
    if (activeSkill) skillDetail.update(activeSkill, skillView(activeSkill));
  }
  function openSkill(skill, trigger) {
    if (!skillFresh() || skillUnavailable(skill)) return;
    skillDetail.close({ focus: false }); activeSkill = skill; skillTrigger = trigger; skillScroll = root.scrollTop || 0;
    skillDetail.open(skill, skillView(skill));
  }
  function refreshSkillState() {
    invalidateDetail(); renderCapabilities(); renderDetail(); renderWrites();
    if (visible && readable() && !loading) return readDetail();
  }

  function capabilitySection(name, kind, items, renderItem) {
    if (!Array.isArray(items) || !items.length) return null;
    const section = node('section', 'plugins-capability-section'); section.dataset.pluginCapability = kind;
    const heading = node('h3', '', name); section.append(heading);
    const list = node('ul', 'plugins-capability-list'); for (const item of items) { const row = node('li', 'plugins-capability-item'); renderItem(row, item); list.append(row); } section.append(list);
    return section;
  }
  function renderCapabilities() {
    description.replaceChildren(); capabilities.replaceChildren(); skillRows = [];
    if (!detailData) return;
    if (detailData.description?.trim()) {
      if (renderMarkdown) renderMarkdown(description, detailData.description); else description.textContent = detailData.description;
    }
    const sections = [
      capabilitySection('技能', 'skills', detailData.skills, (row, skill) => {
        const installed = selected?.installed === false ? null : skill.installedSkill;
        if (!installed) {
          const line = node('div', 'plugins-capability-line'); line.append(node('span', 'plugins-capability-name', skillDisplayName(skill)), node('span', 'plugins-capability-state', selected?.installed === false ? '安装后可用' : skill.enabled ? '已启用' : '已停用')); row.append(line);
          const text = skillDescription(skill); if (text) row.append(node('p', 'plugins-capability-description', text));
          if (selected?.installed !== false) row.append(node('p', 'plugins-capability-meta', '正文未加载，刷新插件状态后重试。')); return;
        }
        row.classList.toggle('plugins-skill-row', true); row.dataset.skillName = installed.name; row.dataset.skillPath = installed.path;
        const open = button('plugins-skill-open', '', () => openSkill(installed, open)); open.setAttribute('aria-label', `预览 ${skillDisplayName(installed)}`);
        const text = node('span', 'plugins-skill-text'); text.append(node('span', 'plugins-capability-name', skillDisplayName(installed)));
        const summary = skillDescription(installed); if (summary) text.append(node('span', 'plugins-capability-description', summary));
        open.append(createSkillIcon(installed), text);
        const skillToggle = button('skills-toggle plugins-skill-toggle', '', () => changeSkillEnabled(installed)); skillToggle.setAttribute('role', 'switch'); skillToggle.setAttribute('aria-label', `启用 ${skillDisplayName(installed)}`);
        row.append(open, skillToggle); skillRows.push({ row, open, toggle: skillToggle, skill: installed });
      }),
      capabilitySection('应用', 'apps', detailData.apps, (row, app) => { row.append(node('span', 'plugins-capability-name', app.name)); if (app.description) row.append(node('p', 'plugins-capability-description', app.description)); if (app.category) row.append(node('p', 'plugins-capability-meta', app.category)); }),
      capabilitySection('MCP 服务器', 'mcpServers', detailData.mcpServers, (row, name) => row.append(node('span', 'plugins-capability-name', name))),
      capabilitySection('Hooks', 'hooks', detailData.hooks, (row, hook) => { row.append(node('span', 'plugins-capability-name', hook.eventName)); if (hook.key && hook.key !== hook.eventName) row.append(node('p', 'plugins-capability-meta', hook.key)); }),
      capabilitySection('定时任务', 'scheduledTasks', detailData.scheduledTasks, (row, task) => { row.append(node('span', 'plugins-capability-name', task.name)); const schedule = pluginSchedule(task.schedule); if (schedule) row.append(node('p', 'plugins-capability-description', schedule)); }),
    ].filter(Boolean);
    capabilities.append(...sections);
    if (selected?.installed !== false && detailData.skillsErrors?.length) {
      const errors = node('details', 'plugins-scan-errors plugins-skill-errors'); errors.append(node('summary', '', `${detailData.skillsErrors.length} 项技能未能读取`));
      const list = node('ul');
      for (const error of detailData.skillsErrors) { const item = node('li'); item.append(node('span', 'plugins-error-path', error.path || error.cwd), node('span', '', error.message)); list.append(item); }
      errors.append(list); capabilities.append(errors);
    }
    updateSkillDetail();
  }
  function renderDetail() {
    overview.hidden = Boolean(selected); overview.inert = Boolean(selected); detail.hidden = !selected; detail.inert = !selected;
    root.setAttribute('aria-labelledby', selected ? 'plugins-detail-title' : 'plugins-title');
    for (const row of rows) {
      const control = row.querySelector('.plugins-toggle'), plugin = inventory.plugins.find(item => item.key === row.dataset.pluginKey);
      if (control && plugin) updateSwitch(control, plugin);
    }
    if (!selected) return;
    detailBack.textContent = mode === 'browse' ? '‹ 返回插件目录' : '‹ 返回已安装插件';
    detailTitle.textContent = pluginDisplayName(selected);
    detailSource.textContent = [selected.marketplaceDisplayName || selected.selector.marketplaceName, selected.developerName, selected.localVersion || selected.version].filter(Boolean).join(' · ');
    detailMetadata.textContent = [selected.installed === false ? '未安装' : '已安装', selected.category, selected.installed === false ? { ON_INSTALL: '安装时授权', ON_USE: '使用时授权' }[selected.authPolicy] : ''].filter(Boolean).join(' · ');
    detailHero.replaceChildren(icon(selected, true), identity);
    enabledLabel.hidden = selected.installed === false;
    updateSwitch(toggle, selected); detailReason.textContent = pluginDisabledReason(selected); detailReason.hidden = !detailReason.textContent;
    detailActions.hidden = selected.installed === false && !detailReason.textContent;
    detailStatus.replaceChildren();
    if (selectedMissing) detailStatus.append(node('p', 'plugins-error', '该插件当前不可用，请返回列表查看。'));
    else if (detailError) {
      const retry = button('button plugins-detail-retry', '重试读取', () => { detailInvalidation++; detailDirty = true; detailError = ''; return readDetail(); }); retry.disabled = !readable() || loading || detailLoading;
      detailStatus.append(node('p', 'plugins-error', `插件详情加载失败：${detailError}`), retry);
    } else if (detailLoading || detailDirty) detailStatus.append(node('p', '', '正在读取插件详情…'));
    detailStatus.hidden = !detailStatus.children.length;
    updateSkillDetail();
  }
  function render() {
    if (!snapshot) return;
    const current = view();
    let message = '';
    if (!snapshot.connected) message = '连接已断开，重新连接后可刷新插件状态。';
    else if (snapshot.supported === false) message = '当前 Codex 连接不支持插件管理。';
    else if (current.error) message = `${mode === 'browse' && current.loaded ? '目录刷新失败，当前显示上次目录' : '插件加载失败'}：${current.error}`;
    else if (loading) message = `${current.loaded ? '正在刷新' : '正在加载'}${mode === 'browse' ? '插件目录' : '已安装插件'}…`;
    status.textContent = message; status.hidden = !message; status.classList.toggle('plugins-error', Boolean(current.error || !readable()));
    refresh.disabled = loading || !readable();
    renderList(); renderWrites(); renderDetail();
  }

  async function load() {
    if (!visible || !readable()) return;
    if (listPromise) return listPromise;
    const current = view(), requestMode = mode;
    current.dirty = false; loading = true; current.error = '';
    const controller = new AbortController(), requestEpoch = epoch, invalidation = listInvalidation, version = ++listVersion;
    listController = controller; render();
    const operation = (async () => {
      try {
        const result = await api(`/api/plugins${requestMode === 'browse' ? '/catalog' : ''}?${query()}`, { signal: controller.signal });
        if (listController !== controller || requestEpoch !== epoch || invalidation !== listInvalidation || controller.signal.aborted) return;
        if (!Array.isArray(result?.plugins) || !Array.isArray(result.marketplaces) || !Array.isArray(result.scopeErrors) || !Array.isArray(result.marketplaceLoadErrors)) throw new Error('插件列表返回格式无效。');
        if (requestMode === 'browse') {
          if (!Array.isArray(result.featuredPluginIds) || result.plugins.some(plugin => typeof plugin.installed !== 'boolean')) throw new Error('插件目录返回格式无效。');
          catalog = result; inventory = { ...result, plugins: result.plugins.filter(plugin => plugin.installed) };
          views.installed.loaded = true; views.installed.dirty = false; views.installed.error = '';
        } else inventory = { ...result, plugins: result.plugins.map(plugin => ({ ...catalog.plugins.find(item => item.key === plugin.key && sameSelector(item.selector, plugin.selector)), ...plugin, installed: true })) };
        current.loaded = true;
        if (!result.scopeErrors.length && !result.marketplaceLoadErrors.length) for (const state of requestMode === 'browse' ? [current, views.installed] : [current]) {
          if (state.marketplace && !result.marketplaces.some(item => marketplaceKey(item) === state.marketplace)) {
            state.marketplace = '';
            if (state === current) { writeLocation(); showNotice?.('所选市场已移除，已显示所有市场。'); }
          }
        }
        for (const [key, state] of writes) {
          if (!state.pending && !state.locked && version > state.reconciledAt) { writes.delete(key); continue; }
          if (state.pending || !state.locked || version < state.readAfter) continue;
          const confirmed = inventory.plugins.find(plugin => plugin.key === state.key && sameSelector(plugin.selector, state.selector));
          if (!confirmed) continue;
          state.locked = false; state.effectiveEnabled = confirmed.enabled; state.reconciledAt = version;
        }
        if (selected) {
          const replacement = data().plugins.find(plugin => plugin.key === selected.key);
          selectedMissing = !replacement;
          if (replacement) {
            if (selected.installed === false && replacement.installed) installedDetailRequired = true;
            if (!sameSelector(replacement.selector, selected.selector) || replacement.installed !== selected.installed) { cancelDetail(); invalidateDetail(); renderCapabilities(); }
            selected = replacement;
          } else { cancelDetail(); skillDetail.invalidate(); detailData = null; detailDirty = false; renderCapabilities(); updateSkillDetail(); }
        }
      } catch (error) {
        if (listController !== controller || requestEpoch !== epoch || invalidation !== listInvalidation || controller.signal.aborted) return;
        current.error = error.message;
      } finally {
        if (listController === controller && requestEpoch === epoch) {
          listController = null; listPromise = null; loading = false;
          if (current.dirty && visible && readable()) return load();
          render();
          if (selected && !selectedMissing && detailDirty && visible && readable()) return readDetail();
        }
      }
    })();
    listPromise = operation;
    return operation;
  }

  function refreshPlugins() {
    listInvalidation++; for (const state of Object.values(views)) state.dirty = true; invalidateDetail(); renderCapabilities(); render();
    if (visible && readable()) return load();
  }
  function openDetail(plugin, trigger) {
    if (!visible) return;
    if (selected?.key === plugin.key) { detailTitle.focus(); return; }
    skillDetail.close({ focus: false }); view().scroll = root.scrollTop || 0; detailTrigger = trigger; detailOrigin = trigger?.dataset.pluginOrigin || 'list'; cancelDetail(); selected = plugin; selectedMissing = false; installedDetailRequired = false; detailData = null; detailError = ''; detailDirty = true;
    renderCapabilities(); renderDetail(); root.scrollTop = 0; detailTitle.focus();
    if (!loading) return readDetail();
  }
  function closeDetail({ focus = true } = {}) {
    if (!selected) return;
    const key = selected.key;
    skillDetail.close({ focus: false });
    cancelDetail(); selected = null; selectedMissing = false; installedDetailRequired = false; detailData = null; detailError = ''; detailDirty = false;
    renderCapabilities(); renderDetail(); if (mode === 'browse') renderInstalledStrip();
    if (focus && visible) {
      const target = detailTrigger?.isConnected ? detailTrigger : detailOrigin === 'strip' ? stripButtons.find(item => item.dataset.pluginKey === key) : rowOpen(rows.find(row => row.dataset.pluginKey === key));
      (target || title).focus({ preventScroll: true });
    }
    root.scrollTop = view().scroll; detailTrigger = null;
  }
  async function readDetail() {
    if (!visible || !selected || selectedMissing || !readable() || loading) return;
    if (detailPromise) return detailPromise;
    detailDirty = false; detailLoading = true; detailError = '';
    const plugin = selected, metadataOnly = plugin.installed === false, controller = new AbortController(), requestEpoch = epoch, invalidation = detailInvalidation, version = ++detailVersion;
    const reconciliation = metadataOnly ? [] : [...skillWrites.values()].filter(state => state.pluginKey === plugin.key && sameSelector(state.selector, plugin.selector) && !state.pending && state.locked && state.readAfter <= version);
    detailController = controller; renderDetail();
    const operation = (async () => {
      try {
        const forceConfirmed = new Set();
        if (reconciliation.length) {
          const result = await api(`/api/skills?${query(null, { forceReload: '1' })}`, { signal: controller.signal });
          if (detailController !== controller || requestEpoch !== epoch || invalidation !== detailInvalidation || controller.signal.aborted) return;
          if (!Array.isArray(result?.data)) throw new Error('技能刷新返回格式无效。');
          for (const state of reconciliation) {
            const entry = result.data.find(item => item.cwd === state.skill.cwd);
            if (entry?.skills?.some(skill => pluginSkillKey(plugin, skill) === state.key && typeof skill.enabled === 'boolean')) forceConfirmed.add(state.key);
          }
        }
        const result = await api(`/api/plugins/${metadataOnly ? 'catalog/' : ''}detail?${query(plugin)}`, { signal: controller.signal });
        if (detailController !== controller || requestEpoch !== epoch || invalidation !== detailInvalidation || controller.signal.aborted || !selected || selected.key !== plugin.key || !sameSelector(selected.selector, plugin.selector)) return;
        if (!result?.plugin || result.plugin.key !== plugin.key || !sameSelector(result.plugin.selector, plugin.selector)) throw new Error('插件详情返回格式无效。');
        if (metadataOnly && typeof result.plugin.installed !== 'boolean') throw new Error('插件详情返回格式无效。');
        selected = metadataOnly ? result.plugin : { ...plugin, ...result.plugin, installed: true };
        if (metadataOnly && selected.installed) {
          installedDetailRequired = true; detailDirty = true; views.browse.dirty = true; renderList(); return;
        }
        installedDetailRequired = false;
        inventory.plugins = inventory.plugins.map(item => item.key === plugin.key && sameSelector(item.selector, plugin.selector) ? selected : item);
        catalog.plugins = catalog.plugins.map(item => item.key === plugin.key && sameSelector(item.selector, plugin.selector) ? selected : item);
        detailData = { ...result, plugin: selected };
        for (const [key, state] of skillWrites) if (state.pluginKey === plugin.key && !state.pending && !state.locked && version > state.reconciledAt) skillWrites.delete(key);
        for (const state of reconciliation) {
          const confirmed = result.skills?.map(item => item.installedSkill).find(skill => skill && pluginSkillKey(plugin, skill) === state.key && skill.cwd === state.skill.cwd);
          if (!state.pending && state.locked && forceConfirmed.has(state.key) && typeof confirmed?.enabled === 'boolean') { state.locked = false; state.effectiveEnabled = confirmed.enabled; state.reconciledAt = version; }
        }
        if (activeSkill) {
          const replacement = result.skills?.map(item => item.installedSkill).find(skill => sameSkill(skill, activeSkill));
          if (replacement) activeSkill = replacement; else skillDetail.close();
        }
        renderList(); renderCapabilities(); renderWrites();
      } catch (error) {
        if (detailController !== controller || requestEpoch !== epoch || invalidation !== detailInvalidation || controller.signal.aborted) return;
        detailError = error.message;
      } finally {
        if (detailController === controller && requestEpoch === epoch) {
          detailController = null; detailPromise = null; detailLoading = false; renderDetail(); renderWrites();
          if (detailDirty && visible && readable() && !loading) return readDetail();
          if (!detailError && view().dirty && visible && readable() && !loading) return load();
        }
      }
    })();
    detailPromise = operation;
    return operation;
  }

  async function changeSkillEnabled(skill) {
    if (!selected || !skillView(skill).canToggle) return;
    const plugin = selected, requestEpoch = epoch, key = pluginSkillKey(plugin, skill);
    const state = { key, pluginKey: plugin.key, selector: { ...plugin.selector }, skill: { ...skill }, name: skillDisplayName(skill), desired: !skill.enabled,
      pending: true, locked: true, readAfter: Infinity, uncertain: false, errorMessage: '' };
    skillWrites.set(key, state); updateSkillDetail(); renderWrites();
    try {
      const result = await api('/api/skills/enabled', { body: { cwd: skill.cwd, ...pluginSkillSelector(skill), enabled: state.desired } });
      if (typeof result?.effectiveEnabled !== 'boolean') throw Object.assign(new Error('技能状态回执无效。'), { uncertain: true });
      state.receipt = result;
      if (requestEpoch !== epoch || state.contextChanged) { state.uncertain = true; state.errorMessage = '连接或项目范围已变化。'; }
    } catch (error) {
      state.uncertain = error.uncertain === true || requestEpoch !== epoch || state.contextChanged || error.code === 'SKILLS_STALE';
      state.errorMessage = state.uncertain ? '更新结果尚未确认。' : `技能状态更新失败：${error.message}`;
    } finally {
      state.pending = false; state.readAfter = detailVersion + 1;
      if (!visible) showNotice?.(skillWriteMessage(state));
      if (selected?.key === plugin.key && sameSelector(selected.selector, plugin.selector)) await refreshSkillState();
      if (visible) { updateSkillDetail(); renderWrites(); }
    }
  }

  async function changeEnabled(plugin) {
    if (!plugin || blocked(plugin)) return;
    const requestEpoch = epoch, state = { key: plugin.key, selector: { ...plugin.selector }, name: pluginDisplayName(plugin), desired: !plugin.enabled, pending: true, locked: true, readAfter: Infinity, errorMessage: '', receipt: null };
    writes.set(plugin.key, state); render();
    try {
      const result = await api('/api/plugins/enabled', { body: { cwds: [...snapshot.cwds], selector: state.selector, enabled: state.desired } });
      if (!result || !['ok', 'okOverridden'].includes(result.status) || typeof result.effectiveEnabled !== 'boolean' || typeof result.skillsReloaded !== 'boolean') throw Object.assign(new Error('插件状态回执无效。'), { uncertain: true });
      state.receipt = result; state.effectiveEnabled = result.effectiveEnabled;
      if (requestEpoch !== epoch || state.contextChanged) { state.errorMessage = '连接或项目范围已变化。'; state.uncertain = true; }
    } catch (error) {
      state.uncertain = error.uncertain === true || requestEpoch !== epoch || state.contextChanged;
      state.errorMessage = state.uncertain ? '更新结果尚未确认。' : `插件状态更新失败：${error.message}`;
    } finally {
      state.pending = false; state.readAfter = listVersion + 1;
      if (!visible) showNotice?.(writeMessage(state));
      await refreshPlugins();
      if (visible) render();
    }
  }

  function open({ mode: requestedMode, search: requestedSearch, marketplace: requestedMarketplace } = {}) {
    const nextMode = ['browse', 'installed'].includes(requestedMode) ? requestedMode : mode;
    const modeChanged = nextMode !== mode; let filtersChanged = false;
    if (modeChanged) {
      if (!selected) view().scroll = root.scrollTop || 0;
      closeDetail({ focus: false });
      if (loading) { view().dirty = true; cancelList(); }
      mode = nextMode;
    }
    if (typeof requestedSearch === 'string' && requestedSearch !== view().search) { view().search = requestedSearch; view().scroll = 0; filtersChanged = true; }
    if (typeof requestedMarketplace === 'string') {
      let value = '';
      try { const parsed = JSON.parse(requestedMarketplace); if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === 'string' && (parsed[1] === null || typeof parsed[1] === 'string')) value = JSON.stringify(parsed); } catch {}
      if (value !== view().marketplace) { view().marketplace = value; view().scroll = 0; filtersChanged = true; }
    }
    const operation = syncContext();
    if (visible && !modeChanged && !filtersChanged) { writeLocation(); (selected ? detailTitle : title).focus({ preventScroll: true }); return operation; }
    if (!visible) { visible = true; root.hidden = false; root.inert = false; entry?.setAttribute('aria-current', 'page'); onVisibilityChange?.(true); }
    render(); writeLocation(); (selected ? detailTitle : title).focus({ preventScroll: true }); if (!selected) root.scrollTop = view().scroll;
    if (operation) return operation;
    if (view().dirty || !view().loaded) return load();
  }
  function close({ focus = true } = {}) {
    if (!visible) return;
    if (!selected) view().scroll = root.scrollTop || 0;
    visible = false; root.hidden = true; root.inert = true; closeDetail({ focus: false });
    if (loading) { cancelList(); view().dirty = true; }
    entry?.removeAttribute('aria-current'); onVisibilityChange?.(false);
    if (focus) $('prompt')?.focus();
  }
  function handleEvent(message) {
    if (!['workbench/plugins/changed', 'skills/changed', 'workbench/resync'].includes(message.method)) return false;
    if (message.method === 'workbench/resync') { epoch++; cancelList(); cancelDetail(); markWritesChanged(); }
    refreshPlugins(); return true;
  }

  search.addEventListener('input', () => { view().search = search.value; view().scroll = 0; renderList(); root.scrollTop = 0; writeLocation(); });
  search.addEventListener('keydown', event => {
    if (!rows.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault(); const target = rowOpen(rows[event.key === 'ArrowUp' ? rows.length - 1 : 0]);
    if (event.key === 'Enter') target.click(); else target.focus();
  });
  marketplace.addEventListener('change', () => { view().marketplace = marketplace.value; view().scroll = 0; renderList(); root.scrollTop = 0; writeLocation(); });
  document.addEventListener('keydown', event => {
    if (!visible || event.defaultPrevented) return;
    if (skillDetail.isOpen()) return;
    if (event.key === 'Escape' && selected) { event.preventDefault(); closeDetail(); return; }
    if (selected || !(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'f' || event.target?.closest('input,textarea,[contenteditable="true"]')) return;
    event.preventDefault(); search.focus(); search.select();
  });
  if (typeof MutationObserver === 'function' && document.documentElement) new MutationObserver(updateIcons).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => {
    if (mode !== 'browse') return;
    const rect = installedIcons.getBoundingClientRect(), width = rect.width || rect.right - rect.left;
    if (width <= 0) return;
    const slots = Math.max(1, Math.floor((width + 12) / 52));
    if (slots !== stripSlots) renderInstalledStrip();
  }).observe(installedIcons);
  themeMedia?.addEventListener('change', updateIcons);
  syncContext();
  return { open, close, isOpen: () => visible, syncContext, handleEvent };
}
