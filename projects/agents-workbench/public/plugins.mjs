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
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const marketplaceKey = selector => JSON.stringify([selector.marketplaceName ?? selector.name, selector.marketplacePath ?? selector.path ?? null]);
const sameSelector = (left, right) => left?.id === right?.id && left?.marketplaceName === right?.marketplaceName && left?.marketplacePath === right?.marketplacePath;
const pluginSkillSelector = skill => skill.name.includes(':') ? { name: skill.name } : { path: skill.path };
const pluginSkillKey = (plugin, skill) => `${plugin.key}\0${skill.name.includes(':') ? `name:${skill.name}` : `path:${skill.path}`}`;
const sameSkill = (left, right) => left?.name === right?.name && left?.path === right?.path && left?.cwd === right?.cwd;

export function visiblePlugins(plugins, query = '', marketplace = '') {
  const search = normalizePluginSearch(query);
  return plugins.filter(plugin => (!marketplace || marketplaceKey(plugin.selector) === marketplace) && (!search || normalizePluginSearch([plugin.name, plugin.displayName || '', ...(plugin.keywords || [])].join(' ')).includes(search)))
    .map((plugin, index) => ({ plugin, index }))
    .sort((left, right) => (right.plugin.installedAt || 0) - (left.plugin.installedAt || 0) || left.index - right.index)
    .map(item => item.plugin);
}

export function pluginDisabledReason(plugin) {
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
  let loaded = false, dirty = true, loading = false, listError = '', listVersion = 0, listInvalidation = 0, listController, listPromise;
  let searchText = '', selectedMarketplace = '', selected = null, selectedMissing = false, listScroll = 0;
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
  titles.append(title, node('p', 'plugins-subtitle', '管理已安装的插件及其能力'));
  const refresh = button('button plugins-refresh', '刷新', () => refreshPlugins()); refresh.id = 'plugins-refresh'; refresh.setAttribute('aria-label', '刷新已安装插件');
  heading.append(titles, refresh);
  const filters = node('div', 'plugins-filters'), searchLabel = node('label', 'plugins-search');
  searchLabel.append(node('span', 'sr-only', '搜索插件'));
  const searchIcon = node('span', 'plugins-search-icon', '⌕'); searchIcon.setAttribute('aria-hidden', 'true');
  const search = node('input'); search.id = 'plugins-search'; search.type = 'search'; search.placeholder = '搜索插件'; search.autocomplete = 'off'; search.setAttribute('aria-controls', 'plugins-results');
  searchLabel.append(searchIcon, search);
  const marketplaceLabel = node('label', 'plugins-marketplace'); marketplaceLabel.append(node('span', 'sr-only', '按市场筛选'));
  const marketplace = node('select'); marketplace.id = 'plugins-marketplace'; marketplace.setAttribute('aria-controls', 'plugins-results'); marketplaceLabel.append(marketplace);
  filters.append(searchLabel, marketplaceLabel);
  const partialErrors = node('details', 'plugins-scan-errors'); partialErrors.id = 'plugins-scan-errors';
  const results = node('div', 'plugins-results'); results.id = 'plugins-results';
  overview.append(heading, filters, partialErrors, results);

  const detail = node('section', 'plugins-detail'); detail.id = 'plugins-detail'; detail.hidden = true; detail.inert = true;
  const detailBack = button('plugins-back plugins-detail-back', '‹ 返回已安装插件', () => closeDetail()); detailBack.id = 'plugins-detail-back';
  const detailHero = node('div', 'plugins-detail-hero'), identity = node('div', 'plugins-detail-identity');
  const detailTitle = node('h2'); detailTitle.id = 'plugins-detail-title'; detailTitle.tabIndex = -1;
  const detailSource = node('p', 'plugins-detail-source'); detailSource.id = 'plugins-detail-source'; identity.append(detailTitle, detailSource);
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
      epoch++; scopeKey = nextKey; cancelList(); cancelDetail(); dirty = true; markWritesChanged();
      if (changed) {
        skillDetail.close({ focus: false });
        inventory = { plugins: [], marketplaces: [], marketplaceLoadErrors: [], scopeErrors: [] }; loaded = false; listError = '';
        selected = null; selectedMissing = false; detailData = null; detailError = ''; detailDirty = false;
      } else invalidateDetail();
      renderCapabilities();
    }
    if (entry) {
      entry.disabled = !readable();
      entry.title = !snapshot.connected ? '连接后管理插件' : snapshot.supported === false ? '当前 Codex 连接不支持插件管理' : '管理已安装的插件';
    }
    if (changed || connectionChanged) render();
    else updateSkillDetail();
    if (visible && dirty && readable()) return load();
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
    const variants = plugin.icons || [], variant = (dark ? ['dark', 'logo', 'composer'] : ['logo', 'composer', 'dark']).find(value => variants.includes(value));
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
    return !readable() || loading || selectedMissing && selected?.key === plugin.key || plugin.capabilities?.canEnable !== true || plugin.capabilities?.enableDisabledReason != null || Boolean(state?.pending || state?.locked);
  }
  function updateSwitch(element, plugin) {
    const state = writes.get(plugin.key);
    element.setAttribute('aria-label', `启用 ${pluginDisplayName(plugin)}`); element.setAttribute('aria-checked', String(plugin.enabled));
    element.disabled = blocked(plugin); element.classList.toggle('plugins-toggle-pending', Boolean(state?.pending));
    element.title = state?.pending ? '正在更新插件状态' : state?.locked ? '请先刷新状态' : pluginDisabledReason(plugin);
  }

  function renderList() {
    const previous = document.activeElement;
    const restoreKey = previous?.dataset?.pluginKey, restoreToggle = previous?.classList?.contains('plugins-toggle');
    const options = [node('option', '', '所有市场')]; options[0].value = '';
    for (const item of inventory.marketplaces) { const option = node('option', '', item.displayName || item.name); option.value = marketplaceKey(item); options.push(option); }
    if (selectedMarketplace && !options.some(option => option.value === selectedMarketplace)) selectedMarketplace = '';
    marketplace.replaceChildren(...options); marketplace.value = selectedMarketplace;
    marketplace.disabled = !loaded || !inventory.marketplaces.length;
    const plugins = visiblePlugins(inventory.plugins, searchText, selectedMarketplace); rows = [];
    const children = [];
    if (!plugins.length) {
      if (loaded) children.push(node('p', 'plugins-empty', inventory.plugins.length ? '没有找到匹配的插件，试试其他关键词或市场。' : '暂无已安装的插件。'));
    } else {
      const count = node('p', 'plugins-count', `${plugins.length} 个已安装插件`); children.push(count);
      for (const plugin of plugins) {
        const row = node('div', 'plugins-row'); row.dataset.pluginKey = plugin.key;
        row.classList.toggle('plugins-row-disabled', !plugin.enabled || plugin.capabilities?.canEnable !== true);
        const open = button('plugins-row-open', '', () => openDetail(plugin)); open.dataset.pluginKey = plugin.key; open.setAttribute('aria-label', `查看 ${pluginDisplayName(plugin)} 详情`);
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
      (row?.querySelector(restoreToggle ? '.plugins-toggle' : '.plugins-row-open') || title).focus();
    }
    const errors = [...inventory.scopeErrors.map(error => ({ source: error.cwd, message: error.message })), ...inventory.marketplaceLoadErrors.map(error => ({ source: error.marketplacePath, message: error.message }))];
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
  function skillFresh() { return readable() && !loading && !detailLoading && !detailDirty && Boolean(detailData) && !selectedMissing; }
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
        const installed = skill.installedSkill;
        if (!installed) {
          const line = node('div', 'plugins-capability-line'); line.append(node('span', 'plugins-capability-name', skillDisplayName(skill)), node('span', 'plugins-capability-state', skill.enabled ? '已启用' : '已停用')); row.append(line);
          const text = skillDescription(skill); if (text) row.append(node('p', 'plugins-capability-description', text));
          row.append(node('p', 'plugins-capability-meta', '正文未加载，刷新插件状态后重试。')); return;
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
    if (detailData.skillsErrors?.length) {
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
    if (!selected) return;
    detailTitle.textContent = pluginDisplayName(selected);
    detailSource.textContent = [selected.marketplaceDisplayName || selected.selector.marketplaceName, selected.developerName, selected.localVersion || selected.version].filter(Boolean).join(' · ');
    detailHero.replaceChildren(icon(selected, true), identity);
    updateSwitch(toggle, selected); detailReason.textContent = pluginDisabledReason(selected); detailReason.hidden = !detailReason.textContent;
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
    let message = '';
    if (!snapshot.connected) message = '连接已断开，重新连接后可刷新插件状态。';
    else if (snapshot.supported === false) message = '当前 Codex 连接不支持插件管理。';
    else if (listError) message = `插件加载失败：${listError}`;
    else if (loading) message = loaded ? '正在刷新已安装插件…' : '正在加载已安装插件…';
    status.textContent = message; status.hidden = !message; status.classList.toggle('plugins-error', Boolean(listError || !readable()));
    refresh.disabled = loading || !readable();
    renderList(); renderWrites(); renderDetail();
  }

  async function load() {
    if (!visible || !readable()) return;
    if (listPromise) return listPromise;
    dirty = false; loading = true; listError = '';
    const controller = new AbortController(), requestEpoch = epoch, invalidation = listInvalidation, version = ++listVersion;
    listController = controller; render();
    const operation = (async () => {
      try {
        const result = await api(`/api/plugins?${query()}`, { signal: controller.signal });
        if (listController !== controller || requestEpoch !== epoch || invalidation !== listInvalidation || controller.signal.aborted) return;
        if (!Array.isArray(result?.plugins) || !Array.isArray(result.marketplaces) || !Array.isArray(result.scopeErrors) || !Array.isArray(result.marketplaceLoadErrors)) throw new Error('插件列表返回格式无效。');
        inventory = result; loaded = true;
        for (const [key, state] of writes) {
          if (!state.pending && !state.locked && version > state.reconciledAt) { writes.delete(key); continue; }
          if (state.pending || !state.locked || version < state.readAfter) continue;
          const confirmed = inventory.plugins.find(plugin => plugin.key === state.key && sameSelector(plugin.selector, state.selector));
          if (!confirmed) continue;
          state.locked = false; state.effectiveEnabled = confirmed.enabled; state.reconciledAt = version;
        }
        if (selected) {
          const replacement = inventory.plugins.find(plugin => plugin.key === selected.key);
          selectedMissing = !replacement;
          if (replacement) {
            if (!sameSelector(replacement.selector, selected.selector)) { cancelDetail(); invalidateDetail(); }
            selected = replacement;
          } else { cancelDetail(); skillDetail.invalidate(); detailData = null; detailDirty = false; renderCapabilities(); updateSkillDetail(); }
        }
      } catch (error) {
        if (listController !== controller || requestEpoch !== epoch || invalidation !== listInvalidation || controller.signal.aborted) return;
        listError = error.message;
      } finally {
        if (listController === controller && requestEpoch === epoch) {
          listController = null; listPromise = null; loading = false;
          if (dirty && visible && readable()) return load();
          render();
          if (selected && !selectedMissing && detailDirty && visible && readable()) return readDetail();
        }
      }
    })();
    listPromise = operation;
    return operation;
  }

  function refreshPlugins() {
    listInvalidation++; dirty = true; invalidateDetail(); renderCapabilities(); render();
    if (visible && readable()) return load();
  }
  function openDetail(plugin) {
    if (!visible) return;
    if (selected?.key === plugin.key) { detailTitle.focus(); return; }
    skillDetail.close({ focus: false }); listScroll = root.scrollTop || 0; cancelDetail(); selected = plugin; selectedMissing = false; detailData = null; detailError = ''; detailDirty = true;
    renderCapabilities(); renderDetail(); root.scrollTop = 0; detailTitle.focus();
    if (!loading) return readDetail();
  }
  function closeDetail({ focus = true } = {}) {
    if (!selected) return;
    const key = selected.key;
    skillDetail.close({ focus: false });
    cancelDetail(); selected = null; selectedMissing = false; detailData = null; detailError = ''; detailDirty = false;
    renderCapabilities(); renderDetail(); root.scrollTop = listScroll;
    if (focus && visible) (rows.find(row => row.dataset.pluginKey === key)?.querySelector('.plugins-row-open') || title).focus();
  }
  async function readDetail() {
    if (!visible || !selected || selectedMissing || !readable() || loading) return;
    if (detailPromise) return detailPromise;
    detailDirty = false; detailLoading = true; detailError = '';
    const plugin = selected, controller = new AbortController(), requestEpoch = epoch, invalidation = detailInvalidation, version = ++detailVersion;
    const reconciliation = [...skillWrites.values()].filter(state => state.pluginKey === plugin.key && sameSelector(state.selector, plugin.selector) && !state.pending && state.locked && state.readAfter <= version);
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
        const result = await api(`/api/plugins/detail?${query(plugin)}`, { signal: controller.signal });
        if (detailController !== controller || requestEpoch !== epoch || invalidation !== detailInvalidation || controller.signal.aborted || !selected || selected.key !== plugin.key || !sameSelector(selected.selector, plugin.selector)) return;
        if (!result?.plugin || result.plugin.key !== plugin.key || !sameSelector(result.plugin.selector, plugin.selector)) throw new Error('插件详情返回格式无效。');
        selected = result.plugin;
        inventory.plugins = inventory.plugins.map(item => item.key === plugin.key && sameSelector(item.selector, plugin.selector) ? result.plugin : item);
        detailData = result;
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

  function open() {
    if (visible) { const operation = syncContext(); (selected ? detailTitle : title).focus(); return operation; }
    syncContext(); visible = true; root.hidden = false; root.inert = false; entry?.setAttribute('aria-current', 'page'); onVisibilityChange?.(true);
    render(); (selected ? detailTitle : title).focus();
    if (dirty || !loaded) return load();
  }
  function close({ focus = true } = {}) {
    if (!visible) return;
    visible = false; root.hidden = true; root.inert = true; closeDetail({ focus: false });
    if (loading) { cancelList(); dirty = true; }
    entry?.removeAttribute('aria-current'); onVisibilityChange?.(false);
    if (focus) $('prompt')?.focus();
  }
  function handleEvent(message) {
    if (!['workbench/plugins/changed', 'skills/changed', 'workbench/resync'].includes(message.method)) return false;
    if (message.method === 'workbench/resync') { epoch++; cancelList(); cancelDetail(); markWritesChanged(); }
    refreshPlugins(); return true;
  }

  search.addEventListener('input', () => { searchText = search.value; renderList(); });
  search.addEventListener('keydown', event => {
    if (!rows.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault(); const target = rows[event.key === 'ArrowUp' ? rows.length - 1 : 0].querySelector('.plugins-row-open');
    if (event.key === 'Enter') target.click(); else target.focus();
  });
  marketplace.addEventListener('change', () => { selectedMarketplace = marketplace.value; renderList(); });
  document.addEventListener('keydown', event => {
    if (!visible || event.defaultPrevented) return;
    if (skillDetail.isOpen()) return;
    if (event.key === 'Escape' && selected) { event.preventDefault(); closeDetail(); return; }
    if (selected || !(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'f' || event.target?.closest('input,textarea,[contenteditable="true"]')) return;
    event.preventDefault(); search.focus(); search.select();
  });
  if (typeof MutationObserver === 'function' && document.documentElement) new MutationObserver(updateIcons).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  themeMedia?.addEventListener('change', updateIcons);
  syncContext();
  return { open, close, isOpen: () => visible, syncContext, handleEvent };
}
