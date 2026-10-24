const SCOPE_ORDER = { repo: 0, user: 1, system: 2, admin: 3 };
const ACRONYMS = new Set(['GH', 'IA', 'MCP', 'API', 'CI', 'CLI', 'LLM', 'PDF', 'PR', 'RCS', 'UI', 'URL', 'SQL', 'TW', 'GPU', 'CPU']);
const BRANDS = new Map(Object.entries({ openai: 'OpenAI', openaideveloperdocs: 'OpenAI Developer Docs', openapi: 'OpenAPI', github: 'GitHub', imessage: 'iMessage', pagerduty: 'PagerDuty', datadog: 'DataDog', sharepoint: 'SharePoint', sqlite: 'SQLite', fastapi: 'FastAPI' }));
const LOWER_WORDS = new Set(['and', 'or', 'to', 'up', 'with']);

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

export function skillDisplayName(skill) {
  if (skill.interface?.displayName?.trim()) return skill.interface.displayName.trim();
  return skill.name.split(':').map(part => part.replace(/[_-]+/g, ' ').split(/\s+/).filter(Boolean).map((word, index) => {
    const upper = word.toUpperCase(), lower = word.toLowerCase();
    if (ACRONYMS.has(upper)) return upper;
    if (lower.endsWith('s') && ACRONYMS.has(upper.slice(0, -1))) return `${upper.slice(0, -1)}s`;
    return BRANDS.get(lower) || (index > 0 && LOWER_WORDS.has(lower) ? lower : lower[0].toUpperCase() + lower.slice(1));
  }).join(' ')).join(': ');
}

export function skillDescription(skill) {
  return skill.interface?.shortDescription?.trim() || (skill.short_description ?? skill.shortDescription ?? skill.description ?? '');
}

export function isPluginSkill(skill) {
  if (skill.pluginId != null) return true;
  const parts = (skill.path || '').replaceAll('\\', '/').split('/').filter(Boolean);
  // Native skill-root parsing gives .agents/skills and .codex/skills precedence.
  for (let i = 0; i < parts.length; i++) {
    if (!['.agents', '.codex'].includes(parts[i].toLowerCase()) || parts[i + 1]?.toLowerCase() !== 'skills') continue;
    const offset = ['_import', '.system'].includes(parts[i + 2]?.toLowerCase()) ? 3 : 2;
    if (parts[i + offset]) return false;
  }
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].toLowerCase() !== 'plugins') continue;
    const cached = parts[i + 1]?.toLowerCase() === 'cache';
    const pluginIndex = i + (cached ? 3 : 1);
    if (!parts[pluginIndex]) continue;
    const afterPlugin = pluginIndex + Number(cached);
    const skillsIndex = parts.findIndex((part, index) => index > afterPlugin && part.toLowerCase() === 'skills');
    const skillIndex = skillsIndex < 0 ? afterPlugin : skillsIndex + 1;
    if (!parts[skillIndex]) continue;
    const rest = parts.slice(skillIndex + 1);
    if (skillsIndex >= 0 || rest.length === 1 && rest[0].toLowerCase() === 'skill.md') return true;
  }
  return false;
}

export function standaloneSkills(data) {
  const paths = new Map(), names = new Map();
  for (const entry of data || []) for (const skill of entry.skills || []) {
    if (!paths.has(skill.path)) paths.set(skill.path, { ...skill, cwd: entry.cwd });
  }
  for (const skill of paths.values()) {
    if (isPluginSkill(skill)) continue;
    const previous = names.get(skill.name);
    const priority = SCOPE_ORDER[skill.scope] ?? Infinity;
    const previousPriority = SCOPE_ORDER[previous?.scope] ?? Infinity;
    if (!previous || priority < previousPriority || priority === previousPriority && skill.path.localeCompare(previous.path) < 0) names.set(skill.name, skill);
  }
  return [...names.values()].sort((a, b) => skillDisplayName(a).localeCompare(skillDisplayName(b)) || a.name.localeCompare(b.name));
}

export function skillSource(skill, roots = []) {
  if (skill.scope === 'user') return '个人';
  if (skill.scope === 'system') return '系统';
  if (skill.scope === 'admin') return '管理员安装';
  if (skill.scope !== 'repo') return skill.scope;
  const path = skill.path.replaceAll('\\', '/');
  const root = roots.map(value => value.replaceAll('\\', '/').replace(/\/+$/, '')).filter(value => path === value || path.startsWith(`${value}/`)).sort((a, b) => b.length - a.length)[0];
  return root?.split('/').filter(Boolean).at(-1) || '团队';
}

export function groupSkills(skills, roots) {
  const groups = new Map();
  for (const skill of skills) {
    const label = skillSource(skill, roots);
    if (!groups.has(label)) groups.set(label, { label, skills: [] });
    groups.get(label).skills.push(skill);
  }
  return [...groups.values()];
}

export function visibleSkills(skills, expanded = false) {
  return !expanded && skills.length >= 9 ? skills.slice(0, 6) : skills;
}

export function skillTryPrompt(skill) {
  const prompt = skill.interface?.defaultPrompt?.trim() || '';
  const label = `$${skill.name}`.replaceAll('\\', '\\\\').replaceAll('[', '\\[').replaceAll('](', ']\\(').replaceAll(']', '\\]');
  const path = skill.path?.replaceAll('\\', '\\\\').replaceAll(')', '\\)');
  const reference = path ? `[${label}](${path})` : `$${skill.name}`;
  const lower = prompt.toLowerCase(), name = skill.name.toLowerCase();
  const text = !prompt ? reference : lower.includes(`[$${name}](`) || !path && lower.includes(`$${name}`) ? prompt : `${prompt} ${reference}`;
  return text.endsWith(' ') ? text : `${text} `;
}

export function skillPreviewMarkdown(raw) {
  let text = raw.replace(/\r\n/g, '\n');
  if (text.startsWith('---\n')) {
    const closing = text.indexOf('\n---', 4);
    if (closing !== -1) {
      text = text.slice(closing + 4);
      if (text.startsWith('\n')) text = text.slice(1);
    }
  }
  // The detail header already provides a title, as in the native preview.
  const lines = text.split('\n');
  let first = 0;
  while (first < lines.length && !lines[first].trim()) first++;
  if (first < lines.length && /^#\s+/.test(lines[first].trim())) {
    first++;
    while (first < lines.length && !lines[first].trim()) first++;
    text = lines.slice(first).join('\n');
  }
  return text.trimStart();
}

const writeKey = skill => skill.name.includes(':') ? `name:${skill.name}` : `path:${skill.path}`;
const skillKey = skill => `${skill.name}\0${skill.path}`;

export function createSkillsPage({ $, api, context, renderMarkdown, onVisibilityChange, onTry, showNotice }) {
  const root = $('skills-page'), entry = $('open-skills');
  let visible = false, snapshot, scopeKey = '', epoch = 0;
  let data = [], skills = [], loaded = false, dirty = true, loading = false, listError = '', pageMessage = '';
  let listVersion = 0, listInvalidation = 0, listController, listPromise, forceNextRead = false, detailVersion = 0, detailController;
  let searchText = '', selectedSource = null, expanded = new Set(), cards = [];
  let selected = null, detailTrigger = null, detailMarkdown = null, copying = false;
  const writes = new Map();

  const topbar = node('div', 'skills-topbar');
  const menu = button('icon-button skills-menu', '☰', () => $('open-menu')?.click());
  menu.setAttribute('aria-label', '打开导航');
  const back = button('skills-back', '‹ 返回对话', () => close());
  back.id = 'skills-back'; topbar.append(menu, back);
  const content = node('div', 'skills-content');
  const heading = node('div', 'skills-heading');
  const titles = node('div');
  const title = node('h1', '', '技能'); title.id = 'skills-title'; title.tabIndex = -1;
  titles.append(title, node('p', 'skills-subtitle', '用专门的技能扩展 Codex 的能力'));
  const refresh = button('button skills-refresh', '刷新', () => refreshSkills(true)); refresh.id = 'skills-refresh';
  heading.append(titles, refresh);
  const searchLabel = node('label', 'skills-search');
  searchLabel.append(node('span', 'sr-only', '搜索技能'));
  const searchIcon = node('span', 'skills-search-icon', '⌕'); searchIcon.setAttribute('aria-hidden', 'true');
  const search = node('input'); search.type = 'search'; search.id = 'skills-search'; search.placeholder = '搜索技能'; search.autocomplete = 'off'; search.setAttribute('aria-controls', 'skills-results');
  searchLabel.append(searchIcon, search);
  const status = node('p', 'skills-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const scanErrors = node('details', 'skills-scan-errors'); scanErrors.id = 'skills-scan-errors';
  const sections = node('div', 'skills-sections'); sections.id = 'skills-results';
  content.append(heading, searchLabel, status, scanErrors, sections);

  const dialog = node('dialog', 'skills-detail'); dialog.id = 'skills-detail'; dialog.setAttribute('aria-labelledby', 'skills-detail-title');
  const detailClose = button('icon-button skills-detail-close', '×', () => closeDetail()); detailClose.setAttribute('aria-label', '关闭技能详情');
  const hero = node('div', 'skills-detail-hero'), heroText = node('div', 'skills-detail-identity');
  const detailTitle = node('h2'); detailTitle.id = 'skills-detail-title';
  const detailSource = node('p', 'skills-detail-source'); heroText.append(detailTitle, detailSource);
  const detailDescription = node('p', 'skills-detail-description');
  const detailActions = node('div', 'skills-detail-actions');
  const tryButton = button('button dark skills-try', '立即试用', () => {
    if (!selected || tryButton.disabled) return;
    const skill = selected, prompt = skillTryPrompt(skill);
    close({ focus: false }); onTry(skill, prompt);
  }); tryButton.id = 'skills-try';
  const toggleLabel = node('div', 'skills-enable-label'); toggleLabel.append(node('span', '', '启用技能'));
  const toggle = button('skills-toggle', '', () => changeEnabled()); toggle.id = 'skills-enabled'; toggle.setAttribute('role', 'switch'); toggleLabel.append(toggle);
  detailActions.append(tryButton, toggleLabel);
  const writeError = node('div', 'skills-write-status'); writeError.setAttribute('role', 'status'); writeError.setAttribute('aria-live', 'polite');
  const documentHeading = node('div', 'skills-document-heading'); documentHeading.append(node('h3', '', '使用说明'));
  const copy = button('button skills-copy', '复制 Markdown', () => copyMarkdown()); copy.id = 'skills-copy'; documentHeading.append(copy);
  const readStatus = node('div', 'skills-read-status'); readStatus.setAttribute('role', 'status');
  const markdown = node('div', 'message-content skills-document'); markdown.id = 'skills-markdown';
  dialog.append(detailClose, hero, detailDescription, detailActions, writeError, documentHeading, readStatus, markdown);
  root.replaceChildren(topbar, content, dialog); root.setAttribute('aria-labelledby', 'skills-title'); root.hidden = true; root.inert = true;

  function readContext() {
    const current = context();
    return { ...current, cwds: [...new Set((current.cwds || []).filter(value => typeof value === 'string' && value))] };
  }
  function readable() { return snapshot?.connected && snapshot?.supported !== false; }
  function cancelList() { listInvalidation++; listController?.abort(); listController = null; listPromise = null; loading = false; }
  function cancelDetail() { detailVersion++; detailController?.abort(); detailController = null; }
  function invalidateDetail() {
    cancelDetail(); detailMarkdown = null; copying = false; copy.disabled = true; copy.textContent = '复制 Markdown'; markdown.replaceChildren();
    if (selected) readStatus.replaceChildren(node('p', '', '正在更新技能说明…'));
  }
  function refreshSkills(force = false) {
    listInvalidation++; dirty = true; forceNextRead ||= force; invalidateDetail();
    return load();
  }

  function syncContext() {
    const previous = snapshot;
    snapshot = readContext();
    const nextKey = JSON.stringify([snapshot.generation ?? null, snapshot.cwds]);
    const changed = nextKey !== scopeKey || previous?.connected !== snapshot.connected || previous?.supported !== snapshot.supported;
    if (nextKey !== scopeKey) {
      scopeKey = nextKey; epoch++; cancelList(); closeDetail({ focus: false });
      data = []; skills = []; loaded = false; dirty = true; listError = ''; pageMessage = ''; selectedSource = null; expanded = new Set();
    } else if (previous?.connected && !snapshot.connected || previous?.supported !== false && snapshot.supported === false) {
      epoch++; cancelList(); invalidateDetail(); dirty = true;
    }
    if (entry) {
      entry.disabled = !readable();
      entry.title = snapshot.supported === false ? '当前 Codex 服务不支持技能' : !snapshot.connected ? '连接 Codex 后查看技能' : '查看已安装技能';
    }
    if (!visible) return;
    if (changed) render();
    updateDetail();
    if (dirty && readable()) return load();
  }

  function render() {
    refresh.disabled = loading || !readable(); refresh.textContent = loading ? '刷新中…' : '刷新';
    root.setAttribute('aria-busy', String(loading));
    status.textContent = !snapshot?.connected ? '连接已断开，恢复后自动刷新。' : snapshot?.supported === false ? '当前 Codex 服务不支持技能。' : listError || pageMessage || (loading ? loaded ? '正在刷新技能…' : '正在加载技能…' : '');
    status.hidden = !status.textContent; status.classList.toggle('skills-error', Boolean(listError));
    const errors = data.flatMap(item => (item.errors || []).map(error => ({ ...error, cwd: item.cwd })));
    scanErrors.hidden = errors.length === 0;
    if (errors.length) {
      const summary = node('summary', '', `${errors.length} 项技能未能读取`), list = node('ul');
      for (const error of errors) {
        const item = node('li'); item.append(node('span', 'skills-error-path', error.path || error.cwd), node('span', '', error.message)); list.append(item);
      }
      scanErrors.replaceChildren(summary, list);
    }
    renderSections();
  }

  function icon(skill, large = false) {
    const element = node('span', `skills-icon${large ? ' skills-icon-large' : ''}`);
    const fallback = node('span', 'skills-icon-fallback', Array.from(skillDisplayName(skill))[0] || 'S'); fallback.setAttribute('aria-hidden', 'true'); element.append(fallback);
    const size = large && skill.icons?.includes('large') ? 'large' : skill.icons?.includes('small') ? 'small' : skill.icons?.includes('large') ? 'large' : null;
    if (size) {
      const img = node('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.addEventListener('load', () => { fallback.hidden = true; });
      img.addEventListener('error', () => { img.remove(); fallback.hidden = false; });
      img.src = `/api/skills/icon?${new URLSearchParams({ cwd: skill.cwd, path: skill.path, size })}`;
      element.append(img);
    }
    return element;
  }

  function card(skill) {
    const element = button(`skills-card${skill.enabled ? '' : ' skills-card-disabled'}`, undefined, () => openDetail(skill, element));
    element.dataset.skillName = skill.name; element.dataset.skillPath = skill.path; element.dataset.skillCwd = skill.cwd;
    const text = node('span', 'skills-card-text'), name = node('span', 'skills-card-name', skillDisplayName(skill));
    const description = node('span', 'skills-card-description', skillDescription(skill)); description.title = skillDescription(skill);
    text.append(name, description);
    const state = node('span', skill.enabled ? 'skills-card-installed' : 'skills-disabled-badge', skill.enabled ? '✓' : '已停用'); state.setAttribute('aria-label', skill.enabled ? '已安装' : '已停用');
    element.append(icon(skill), text, state);
    element.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault(); const index = cards.indexOf(element), next = index + (event.key === 'ArrowDown' ? 1 : -1);
      (cards[next] || search).focus();
    });
    cards.push(element); return element;
  }

  function skillSection(label, entries, key, collapsible = true) {
    const section = node('section', 'skills-section'); section.dataset.skillSection = key;
    const heading = node('h2', 'skills-section-title', label); heading.append(node('span', 'skills-count', String(entries.length)));
    const grid = node('div', 'skills-grid');
    const shown = collapsible ? visibleSkills(entries, expanded.has(key)) : entries;
    grid.append(...shown.map(card)); section.append(heading, grid);
    if (collapsible && entries.length >= 9) {
      const remaining = entries.slice(6), preview = remaining.slice(0, 2).map(skillDisplayName).join('、');
      const more = button('skills-show-more', expanded.has(key) ? '收起' : `查看更多：${preview}${remaining.length > 2 ? `，还有 ${remaining.length - 2} 项` : ''}`, () => {
        expanded.has(key) ? expanded.delete(key) : expanded.add(key); renderSections();
      }); more.setAttribute('aria-expanded', String(expanded.has(key))); section.append(more);
    }
    return section;
  }

  function renderSections() {
    cards = []; sections.replaceChildren();
    if (!loaded) {
      if (!loading && !listError && readable()) sections.append(node('p', 'skills-empty', '还没有可用技能。'));
      return;
    }
    const query = searchText.trim().toLowerCase();
    if (query) {
      const matches = skills.filter(skill => [skill.name, skillDisplayName(skill), skillDescription(skill)].some(value => value.toLowerCase().includes(query)));
      if (!matches.length) sections.append(node('p', 'skills-empty', '没有找到匹配的技能，试试其他关键词。'));
      else sections.append(skillSection('搜索结果', matches, 'search', false));
      return;
    }
    if (!skills.length) { sections.append(node('p', 'skills-empty', '还没有已安装的独立技能。')); return; }
    sections.append(skillSection('已安装', skills, 'installed'));
    const groups = groupSkills(skills, snapshot.cwds);
    if (!groups.some(group => group.label === selectedSource)) selectedSource = groups[0].label;
    const catalogs = node('section', 'skills-catalogs'), tabs = node('div', 'skills-sources'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '技能来源');
    groups.forEach((group, index) => {
      const tab = button('skills-source', group.label, () => { selectedSource = group.label; renderSections(); sections.querySelector(`[data-source-index="${index}"]`)?.focus(); });
      tab.dataset.sourceIndex = String(index); tab.dataset.skillSource = group.label; tab.id = `skills-source-${index}`; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-selected', String(group.label === selectedSource)); tab.setAttribute('aria-controls', 'skills-source-panel'); tab.tabIndex = group.label === selectedSource ? 0 : -1;
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? groups.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + groups.length) % groups.length;
        selectedSource = groups[next].label; renderSections(); sections.querySelector(`[data-source-index="${next}"]`)?.focus();
      }); tabs.append(tab);
    });
    const group = groups.find(group => group.label === selectedSource), panel = skillSection(group.label, group.skills, `source:${group.label}`);
    panel.id = 'skills-source-panel'; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', `skills-source-${groups.indexOf(group)}`);
    catalogs.append(tabs, panel); sections.append(catalogs);
  }

  function load() {
    if (!visible || !readable()) return;
    if (listController) return listPromise;
    const version = ++listVersion, requestEpoch = epoch, key = scopeKey, invalidation = listInvalidation;
    const force = forceNextRead; forceNextRead = false;
    const controller = new AbortController(); listController = controller; loading = true; dirty = false; listError = ''; pageMessage = ''; render(); updateDetail();
    const query = new URLSearchParams(); snapshot.cwds.forEach(cwd => query.append('cwd', cwd)); if (force) query.set('forceReload', '1');
    const operation = (async () => {
      try {
        const result = await api(`/api/skills?${query}`, { signal: controller.signal });
        if (listController !== controller || invalidation !== listInvalidation || requestEpoch !== epoch || key !== scopeKey || !visible) return;
        data = result.data || []; skills = standaloneSkills(data); loaded = true;
        for (const [id, state] of writes) {
          const confirmed = skills.find(skill => writeKey(skill) === id);
          if (state.pending || state.reconciled || state.readAfter > version || !confirmed) continue;
          if (state.failed) {
            state.message = state.uncertain ? `状态已刷新，技能当前${confirmed.enabled ? '已启用' : '已停用'}。` : `${state.message} 已刷新状态。`;
            state.uncertain = false; state.reconciled = true;
          } else writes.delete(id);
        }
        if (selected) {
          const replacement = skills.find(skill => skillKey(skill) === skillKey(selected));
          if (replacement) selected = replacement;
          else { closeDetail({ focus: false }); pageMessage = '技能列表已更新，该技能当前不可用。'; }
        }
      } catch (error) {
        if (listController !== controller || invalidation !== listInvalidation || requestEpoch !== epoch || controller.signal.aborted) return;
        listError = `技能加载失败：${error.message}`;
      } finally {
        if (listController === controller && requestEpoch === epoch) {
          loading = false; listController = null; listPromise = null;
          if (dirty && visible && readable()) return load();
          render(); updateDetail();
          if (selected && detailMarkdown === null && !detailController && readable()) readDetail();
        }
      }
    })();
    listPromise = operation;
    return operation;
  }

  function updateDetail() {
    if (!selected) return;
    const state = writes.get(writeKey(selected));
    detailTitle.textContent = skillDisplayName(selected); detailSource.textContent = skillSource(selected, snapshot.cwds); detailDescription.textContent = skillDescription(selected);
    toggle.setAttribute('aria-label', `启用 ${skillDisplayName(selected)}`); toggle.setAttribute('aria-checked', String(selected.enabled));
    toggle.disabled = !readable() || loading || Boolean(state?.pending || state?.uncertain);
    toggle.classList.toggle('skills-toggle-pending', Boolean(state?.pending));
    tryButton.disabled = !selected.enabled || !readable() || snapshot.canTry === false || Boolean(state?.pending || state?.uncertain);
    writeError.replaceChildren();
    if (state?.pending) writeError.append(node('p', '', '正在更新技能状态…'));
    else if (state?.message) {
      writeError.append(node('p', state.reconciled ? '' : 'skills-error', state.message));
      if (!state.reconciled) {
        const reconcile = button('button skills-reconcile', '刷新状态', () => refreshSkills(true)); reconcile.disabled = loading || !readable(); writeError.append(reconcile);
      }
    }
    writeError.hidden = writeError.children.length === 0;
  }

  function openDetail(skill, trigger) {
    if (!visible) return;
    cancelDetail(); selected = skill; detailTrigger = trigger; detailMarkdown = null; copying = false;
    hero.replaceChildren(icon(skill, true), heroText); markdown.replaceChildren(); readStatus.replaceChildren(); copy.disabled = true; copy.textContent = '复制 Markdown';
    updateDetail(); dialog.showModal(); readDetail();
  }

  function closeDetail({ focus = true } = {}) {
    const identity = selected && skillKey(selected);
    cancelDetail(); selected = null; detailMarkdown = null; copying = false;
    if (dialog.open) dialog.close();
    if (focus && visible) {
      const target = detailTrigger?.isConnected ? detailTrigger : cards.find(card => `${card.dataset.skillName}\0${card.dataset.skillPath}` === identity);
      (target || title).focus();
    }
    detailTrigger = null;
  }

  async function readDetail() {
    if (!selected || !readable()) return;
    cancelDetail(); const version = detailVersion, requestEpoch = epoch, skill = selected;
    const controller = new AbortController(); detailController = controller; copy.disabled = true; readStatus.replaceChildren(node('p', '', '正在读取技能说明…'));
    try {
      const result = await api(`/api/skills/detail?${new URLSearchParams({ cwd: skill.cwd, path: skill.path })}`, { signal: controller.signal });
      if (version !== detailVersion || requestEpoch !== epoch || !selected || skillKey(selected) !== skillKey(skill)) return;
      detailMarkdown = result.markdown;
      const preview = skillPreviewMarkdown(detailMarkdown);
      if (preview) { renderMarkdown(markdown, preview); readStatus.replaceChildren(); }
      else { markdown.replaceChildren(); readStatus.replaceChildren(node('p', '', '暂无使用说明。')); }
      copy.disabled = false;
    } catch (error) {
      if (version !== detailVersion || requestEpoch !== epoch || controller.signal.aborted) return;
      const retry = button('button skills-read-retry', '重试读取', () => readDetail());
      readStatus.replaceChildren(node('p', 'skills-error', `技能说明读取失败：${error.message}`), retry);
    } finally { if (version === detailVersion) detailController = null; }
  }

  async function changeEnabled() {
    if (!selected || toggle.disabled) return;
    const skill = selected, id = writeKey(skill), requestEpoch = epoch;
    const state = { pending: true, uncertain: false, message: '', readAfter: Infinity }; writes.set(id, state); updateDetail();
    const selector = skill.name.includes(':') ? { name: skill.name } : { path: skill.path };
    try {
      const result = await api('/api/skills/enabled', { body: { cwd: skill.cwd, ...selector, enabled: !skill.enabled } });
      state.pending = false; state.readAfter = listVersion + 1;
      if (requestEpoch !== epoch) {
        state.uncertain = true; state.message = '连接状态已变化，请刷新确认技能状态。'; dirty = true;
      } else {
        for (const entry of data) for (const item of entry.skills || []) if (writeKey(item) === id) item.enabled = result.effectiveEnabled;
        for (const item of skills) if (writeKey(item) === id) item.enabled = result.effectiveEnabled;
        if (selected && writeKey(selected) === id) selected.enabled = result.effectiveEnabled;
        dirty = true;
      }
      await refreshSkills(true);
    } catch (error) {
      state.pending = false; state.readAfter = listVersion + 1;
      state.failed = true;
      state.uncertain = error.uncertain === true || requestEpoch !== epoch;
      state.message = state.uncertain ? '更新结果尚未确认，请刷新技能状态后继续。' : `技能状态更新失败：${error.message}`;
      if (error.code === 'SKILLS_STALE') { state.uncertain = true; state.message = '技能列表已变化，请刷新状态后继续。'; dirty = true; }
      if (!visible) showNotice?.(state.message);
      await refreshSkills(true);
    } finally { if (visible) { render(); updateDetail(); } }
  }

  async function copyMarkdown() {
    if (detailMarkdown === null || copy.disabled || copying) return;
    const version = detailVersion, raw = detailMarkdown;
    copying = true; copy.disabled = true;
    try {
      await navigator.clipboard.writeText(raw);
      if (version === detailVersion && selected) {
        copy.textContent = '已复制';
        readStatus.replaceChildren(...(skillPreviewMarkdown(raw) ? [] : [node('p', '', '暂无使用说明。')]));
      }
    } catch {
      if (version === detailVersion && selected) readStatus.replaceChildren(node('p', 'skills-error', '复制失败，请检查浏览器的剪贴板权限后重试。'));
    } finally {
      if (version === detailVersion && selected) { copying = false; copy.disabled = detailMarkdown === null; }
    }
  }

  function open() {
    if (visible) { const result = syncContext(); title.focus(); return result; }
    syncContext();
    visible = true; root.hidden = false; root.inert = false; entry?.setAttribute('aria-current', 'page'); onVisibilityChange?.(true);
    title.focus();
    render();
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
    if (message.method !== 'skills/changed' && message.method !== 'workbench/resync') return false;
    if (message.method === 'workbench/resync') { epoch++; cancelList(); dirty = true; invalidateDetail(); syncContext(); }
    else refreshSkills();
    return true;
  }

  search.addEventListener('input', () => { searchText = search.value; renderSections(); });
  search.addEventListener('keydown', event => {
    if (!cards.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter') cards[0].click();
    else cards[event.key === 'ArrowUp' ? cards.length - 1 : 0].focus();
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDetail(); });
  dialog.addEventListener('close', () => { if (selected && !dialog.open) closeDetail({ focus: false }); });
  dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDetail(); } });
  document.addEventListener('keydown', event => {
    if (!visible || dialog.open || event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'f') return;
    if (event.target?.closest('input,textarea,[contenteditable="true"]')) return;
    event.preventDefault(); search.focus(); search.select();
  });
  syncContext();
  return { open, close, isOpen: () => visible, syncContext, handleEvent };
}
