import { groupThreads, mergeReadStateMetadata } from './state.mjs';
import { createSidebarPinHistory } from './sidebar-pin-history.mjs';
import { isReadState } from './read-state.mjs';
import { createActivitySnapshot, reconcileActivitySnapshot, clearReadActivity, expandActivitySnapshot, selectActivitySections } from './activity-view.mjs';
import { isMobileLayout, usesTouchInput } from './viewport.mjs';

const paths = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  compose: '<path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 3l5 5-10 10-5 1 1-5Z"/>',
  archive: '<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8M9 12h6"/>',
  settings: '<path d="m10 3-1 3-3 1-3-1-1 3 2 3-1 3 2 3 3-1 3 2 3-1 1-3 3-1 1-3-2-3 1-3-3-2-3 1Z"/><circle cx="11" cy="11" r="3"/>',
  folder: '<path d="M3 7V5h6l2 2h10v13H3Z"/>',
  home: '<path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  pin: '<path d="m8 3 8 0-1 6 4 4v2H5v-2l4-4ZM12 15v7"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  rename: '<path d="m15 4 5 5-11 11-6 1 1-6ZM13 6l5 5"/>',
  unread: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
  restore: '<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6M12 7v5l3 2"/>',
  link: '<path d="m9 15 6-6M8 16l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(2 0) scale(.9)"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  clear: '<path d="m4 12 8-8 8 8-8 8H8ZM8 16l8-8M12 20h9"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  skills: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  plugins: '<path d="M14 3h-4v4H7a3 3 0 1 0-4 4v7h7a3 3 0 1 0 4 4h7v-7a3 3 0 1 0-4-4h-3Z"/>',
};

function icon(name) {
  const element = document.createElement('span');
  element.className = 'nav-icon';
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.compose}</svg>`;
  return element;
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function readPreferences() {
  try { return JSON.parse(localStorage.getItem('agents:preferences') || '{}') || {}; } catch { return {}; }
}

export function createNavigation({ $, api, context, selectThread, selectProject, refreshThreads, updateThread, showNotice, reconnect, forkThread, openCommands, actionHistory }) {
  let preferences = readPreferences();
  let pinnedThreads = [];
  let pinnedProjects = [];
  let searchController;
  let searchTimer;
  let searchVersion = 0;
  let searchCursor = null;
  let searchThreads = [];
  let searchBusy = false;
  let searchUpdates = null;
  let sidebarUpdates = null;
  let sidebarVersion = 0;
  let activitySnapshot = null;
  let activityScan = null;
  let activityDayTimer = null;
  let renameTarget;
  let archiveTarget;
  let menuAnchor;
  let renameBusy = false;
  let archiveBusy = false;
  let pinBusy = new Set();
  const projectPinBusy = new Set();
  const pendingRenames = new Map();
  const pinHistory = createSidebarPinHistory({ api, history: () => actionHistory?.(),
    snapshot: () => ({ pinnedThreads, pinnedProjects }), refresh: refreshSidebar,
    available: () => context().status?.sidebarHistorySupported === true,
    updateThread: metadata, showNotice,
    captureNavigation,
  });
  const media = matchMedia('(prefers-color-scheme: dark)');
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
  const sortKey = () => preferences.sort === 'created_at' ? 'created_at' : 'updated_at';
  const followUpQueueMode = () => ['steer', 'interrupt'].includes(preferences.followUpQueueMode) ? 'steer' : 'queue';
  const notificationPreferences = () => ({
    approval: preferences.notifications?.approval !== false,
    question: preferences.notifications?.question !== false,
    completion: ['off', 'always'].includes(preferences.notifications?.completion) ? preferences.notifications.completion : 'unfocused',
  });
  const sorted = entries => [...entries].sort((a, b) => (b[sortKey() === 'created_at' ? 'createdAt' : 'updatedAt'] || 0) - (a[sortKey() === 'created_at' ? 'createdAt' : 'updatedAt'] || 0) || a.id.localeCompare(b.id));

  function savePreferences() {
    try { localStorage.setItem('agents:preferences', JSON.stringify(preferences)); }
    catch { showNotice('浏览器未能保存偏好，刷新后可能恢复默认设置。'); }
  }

  function applyPreferences() {
    if (preferences.followUpQueueMode === 'interrupt') {
      preferences.followUpQueueMode = 'steer'; savePreferences();
    }
    const theme = ['light', 'dark'].includes(preferences.theme) ? preferences.theme : 'system';
    document.documentElement.dataset.theme = theme === 'system' ? media.matches ? 'dark' : 'light' : theme;
    document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#212121' : '#ffffff';
    document.documentElement.style.setProperty('--message-size', `${[14, 15, 17].includes(Number(preferences.fontSize)) ? preferences.fontSize : 15}px`);
    const sidebarWidth = Math.max(240, Math.min(520, Number(preferences.sidebarWidth) || 275));
    document.documentElement.style.setProperty('--sidebar-width', `${sidebarWidth}px`);
    $('sidebar-resize').setAttribute('aria-valuenow', String(sidebarWidth));
    document.body.classList.toggle('sidebar-collapsed', preferences.sidebarCollapsed === true);
    $('theme').value = theme;
    $('conversation-size').value = String([14, 15, 17].includes(Number(preferences.fontSize)) ? preferences.fontSize : 15);
    $('send-shortcut').value = ['mod-enter', 'smart'].includes(preferences.sendShortcut) ? preferences.sendShortcut : 'enter';
    $('thread-sort').value = $('default-sort').value = sortKey();
    $('open-menu').title = `打开侧栏（${mod}+B）`;
    $('toggle-sidebar').title = `收起侧栏（${mod}+B）`;
    for (const button of [$('open-commands'), $('new-thread'), $('open-settings')]) {
      const shortcut = button.querySelector('kbd');
      shortcut.textContent = shortcut.textContent.replace('Ctrl', mod);
    }
    renderNotificationSettings();
    context().notifications?.contextChanged();
  }

  function renderNotificationSettings() {
    const choices = notificationPreferences();
    for (const kind of ['approval', 'question']) $('notify-' + kind).setAttribute('aria-checked', String(choices[kind]));
    const current = context().notifications?.permissionState();
    const permission = current?.permission;
    $('notify-completion').value = choices.completion;
    $('notify-completion').disabled = context().status.completionNotificationsSupported !== true;
    $('notify-completion-description').textContent = current?.available == null ? '正在读取通知状态…'
      : context().status.completionNotificationsSupported !== true ? '当前连接暂不支持回合结束提醒。'
        : context().status.connected === false ? '连接 Codex 后可接收回合结束提醒。' : '设置 Codex 完成后何时提醒你。';
    $('notification-permission').textContent = current?.reason || '正在检查通知状态…';
    $('enable-notifications').hidden = Boolean(current && (!current.supported || ['granted', 'denied'].includes(permission)));
    $('enable-notifications').disabled = !current?.supported || current.available !== true && current.completionAvailable !== true || current.requesting;
  }

  function unread(thread) {
    return Boolean(thread.readState?.firstUnread);
  }

  function choose(thread) {
    closeMenu(); closeActivityOptions();
    $('search-dialog').close();
    $('settings-dialog').close();
    updateThread(thread);
    return selectThread(thread.id);
  }

  function row(thread, { search = false } = {}) {
    const selected = !context().managementOpen && thread.id === context().selectedId;
    const container = node('div', `thread-row${selected ? ' selected' : ''}${unread(thread) ? ' unread' : ''}`);
    const button = node('button', 'thread-entry');
    button.type = 'button';
    button.dataset.threadId = thread.id;
    button.title = `${thread.name || '新对话'}\n${thread.cwd || ''}`;
    if (selected) button.setAttribute('aria-current', 'page');
    const name = node('strong', '', thread.name || '新对话');
    button.append(name);
    if (search) {
      const date = new Date((thread.updatedAt || thread.createdAt || 0) * 1000);
      button.append(node('small', '', `${thread.cwd || ''}${date.getTime() ? ` · ${date.toLocaleDateString('zh-CN')}` : ''}`));
    }
    button.addEventListener('click', async () => {
      if (thread.archived) {
        const version = searchVersion;
        const selection = context().selectionVersion;
        button.disabled = true;
        try {
          const result = await api(`/api/threads/${encodeURIComponent(thread.id)}/archive`, { body: { archived: false } });
          metadata(result.thread);
          if ($('search-dialog').open && version === searchVersion && selection === context().selectionVersion) choose(result.thread);
        }
        catch (error) { showNotice(`恢复对话失败：${error.message}`); }
        finally { button.disabled = false; }
      } else choose(thread);
    });
    const state = node('span', 'thread-status');
    const pending = context().notifications?.pendingFor(thread.id) || [];
    const flags = thread.status?.activeFlags || [];
    const attention = pending.some(request => request.kind === 'question') ? 'question'
      : pending.some(request => request.kind === 'approval') ? 'approval'
        : flags.includes('waitingOnApproval') ? 'approval' : flags.includes('waitingOnUserInput') ? 'question' : null;
    const waiting = Boolean(attention);
    const running = thread.status?.type === 'active' && attention !== 'question';
    state.classList.toggle('active', running);
    state.classList.toggle('has-unread', !waiting && unread(thread));
    state.title = running ? '正在执行' : !waiting && unread(thread) ? '未读' : '';
    state.hidden = waiting && !running;
    if (thread.pinned && !waiting && !running && !unread(thread)) state.append(icon('pin'));
    const more = node('button', 'thread-more', '⋯');
    more.type = 'button';
    more.setAttribute('aria-label', `${thread.name || '新对话'}的操作`);
    more.setAttribute('aria-haspopup', 'menu');
    more.addEventListener('click', event => { event.stopPropagation(); openMenu(thread, more); });
    container.append(button);
    if (attention === 'approval' || attention === 'question' && !selected) {
      const badge = node('span', `thread-attention ${attention}`, attention === 'approval' ? '等待批准' : '需要用户输入');
      badge.title = badge.textContent;
      container.append(badge);
    }
    container.append(state, more);
    if (search && thread.archived) {
      const restore = node('button', 'button restore-thread', '恢复');
      restore.type = 'button';
      restore.addEventListener('click', () => restoreThread(thread, restore));
      container.append(restore);
    }
    return container;
  }

  function activityInput() {
    return { threads: context().threads, pinnedThreads, pendingRequests: context().notifications?.pendingFor() || [],
      showPriority: preferences.activity?.showPriority !== false, showPinned: preferences.activity?.showPinned === true };
  }

  function activityVisible() {
    return !document.hidden && !document.querySelector('dialog[open]')
      && (isMobileLayout() ? document.body.classList.contains('menu-open') : !document.body.classList.contains('sidebar-collapsed'));
  }

  function restartActivityScan() {
    if (!activitySnapshot) return false;
    activityScan = null; renderThreads();
    return true;
  }

  function syncActivityContext() {
    if (!activitySnapshot || !activityVisible()) {
      closeActivityOptions(); closeMenu();
      clearTimeout(activityDayTimer); activityDayTimer = null;
      return;
    }
    const current = context();
    const generation = current.notifications?.generation();
    if (!activityScan || activityScan.generation !== generation) activityScan = { generation, restart: true, running: false, stopped: null };
    if (!activityDayTimer) {
      const next = new Date(); next.setHours(24, 0, 0, 0);
      activityDayTimer = setTimeout(() => { activityDayTimer = null; renderThreads(); }, next.getTime() - Date.now() + 30);
    }
    const scan = activityScan;
    const list = current.threadLists.get('');
    if (!current.status.connected || current.streamConnected === false || scan.running || scan.stopped || list?.loading
      || !scan.restart && list?.loaded && !list.nextCursor) return;
    scan.running = true;
    Promise.resolve().then(() => {
      if (!activitySnapshot || activityScan !== scan || !activityVisible()) return;
      const restart = scan.restart || !context().threadLists.get('')?.loaded;
      return context().loadThreadList('', { more: !restart, restartBoundary: restart });
    }).then(accepted => {
      if (!activitySnapshot || activityScan !== scan || scan.generation !== context().notifications?.generation() || accepted === undefined) return;
      const latest = context().threadLists.get('');
      if (!accepted || latest?.error) scan.stopped = 'error';
      else if (latest?.readStatesAvailable !== true) { scan.stopped = 'unavailable'; scan.restart = true; }
      else scan.restart = false;
    }).catch(() => { if (activityScan === scan) scan.stopped = 'error'; })
      .finally(() => { if (activitySnapshot && activityScan === scan) { scan.running = false; renderThreads(); } });
  }

  function renderActivityHeader(hasReadPriority = false) {
    const active = Boolean(activitySnapshot);
    $('sidebar-list-title').textContent = active ? '活动' : '对话';
    $('thread-list').setAttribute('aria-label', active ? '对话活动' : '项目和会话');
    $('toggle-activity').setAttribute('aria-pressed', String(active));
    $('toggle-activity').title = active ? '关闭活动视图' : '查看活动';
    $('toggle-activity').setAttribute('aria-label', $('toggle-activity').title);
    $('thread-sort').hidden = active;
    $('add-project').hidden = active;
    $('activity-options').hidden = !active;
    $('clear-read-activity').hidden = !active || !hasReadPriority;
  }

  function renderActivity() {
    const input = activityInput();
    activitySnapshot = reconcileActivitySnapshot(activitySnapshot, input);
    const view = selectActivitySections(activitySnapshot, input);
    renderActivityHeader(view.hasReadPriority);
    const fragment = document.createDocumentFragment();
    const current = context(), list = current.threadLists.get('');
    const incomplete = !activityScan || activityScan.restart || !list?.loaded || Boolean(list.nextCursor);
    const unavailable = activityScan?.stopped === 'unavailable' || list?.readStatesAvailable === false;
    if (incomplete || activityScan?.stopped || list?.error || unavailable) {
      const status = node('div', 'activity-discovery');
      status.id = 'activity-discovery';
      const offline = !current.status.connected || current.streamConnected === false;
      const message = offline ? '连接 Codex 后继续检查未读聊天。'
        : unavailable ? '部分未读聊天暂时不可用'
          : activityScan?.stopped === 'error' || list?.error ? '检查未读聊天失败，请重试。'
            : activityVisible() ? '正在检查未读聊天…' : '未读检查已暂停';
      const text = node('p', 'thread-list-state', message); text.setAttribute('role', 'status');
      if (list?.error) text.title = list.error;
      status.append(text);
      if (activityScan?.stopped || list?.error || unavailable || !activityVisible() || offline) {
        const retry = node('button', 'text-button', activityScan?.stopped || list?.error || unavailable ? '重试检查' : '继续检查未读聊天');
        retry.id = 'activity-retry'; retry.type = 'button'; retry.disabled = offline;
        retry.addEventListener('click', () => {
          if (activityScan) { activityScan.stopped = null; if (!context().threadLists.get('')?.nextCursor) activityScan.restart = true; }
          renderThreads();
        });
        status.append(retry);
      }
      fragment.append(status);
    }
    for (const section of view.sections) {
      const group = node('section', 'activity-section');
      group.dataset.activitySection = section.kind;
      if (section.kind === 'recent') group.dataset.dayStart = String(section.dayStart);
      const label = section.kind === 'priority' ? '优先级' : section.kind === 'pinned' ? '已置顶'
        : section.relativeDay === 'today' ? '今天' : section.relativeDay === 'yesterday' ? '昨天'
          : new Date(section.dayStart).toLocaleDateString('zh-CN', { weekday: 'long' });
      group.append(node('h2', 'section-label', label));
      for (const thread of section.items) group.append(row(thread));
      if (!section.items.length && section.kind === 'priority') group.append(node('p', 'activity-empty', '暂无需要关注的内容'));
      fragment.append(group);
    }
    if (!view.totalCount && input.showPriority === false) fragment.append(node('p', 'activity-empty', '暂无近期对话'));
    if (view.hasMoreKnown) {
      const more = node('button', 'text-button activity-more', '显示更多');
      more.id = 'activity-more'; more.type = 'button';
      more.addEventListener('click', () => { activitySnapshot = expandActivitySnapshot(activitySnapshot); renderThreads(); $('activity-more')?.focus(); });
      fragment.append(more);
    }
    const scrollTop = $('thread-list').scrollTop;
    $('thread-list').replaceChildren(fragment);
    $('thread-list').scrollTop = scrollTop;
    $('thread-menu').hidden = !current.selectedId;
    syncActivityContext();
  }

  function toggleActivity() {
    closeMenu(); closeActivityOptions();
    activitySnapshot = activitySnapshot ? null : createActivitySnapshot(activityInput());
    activityScan = null;
    clearTimeout(activityDayTimer); activityDayTimer = null;
    $('thread-list').scrollTop = 0;
    renderThreads();
  }

  function closeActivityOptions(restoreFocus = false) {
    const menu = $('activity-options-menu');
    if (menu.matches(':popover-open')) menu.hidePopover();
    menu.hidden = true;
    $('activity-options').setAttribute('aria-expanded', 'false');
    if (restoreFocus) $('activity-options').focus();
  }

  function openActivityOptions() {
    closeMenu();
    if (!$('activity-options-menu').hidden) { closeActivityOptions(true); return; }
    const menu = $('activity-options-menu');
    ($('activity-options').closest('dialog[open], [role="dialog"][aria-modal="true"]') || document.body).append(menu);
    menu.replaceChildren();
    const input = activityInput();
    for (const [key, label] of [['showPriority', '优先事项部分'], ['showPinned', '已置顶']]) {
      const button = node('button', 'conversation-menu-item');
      button.type = 'button'; button.setAttribute('role', 'menuitemcheckbox'); button.setAttribute('aria-checked', String(input[key]));
      const mark = icon('check'); mark.style.visibility = input[key] ? 'visible' : 'hidden';
      button.append(mark, node('span', '', label));
      button.addEventListener('click', () => {
        preferences.activity = { ...(preferences.activity || {}), [key]: !input[key] };
        savePreferences(); closeActivityOptions(true); renderThreads();
      });
      menu.append(button);
    }
    menu.append(node('hr'));
    const reset = node('button', 'conversation-menu-item', '恢复默认设置'); reset.type = 'button'; reset.setAttribute('role', 'menuitem');
    reset.addEventListener('click', () => { delete preferences.activity; savePreferences(); closeActivityOptions(true); renderThreads(); });
    menu.append(reset);
    menu.hidden = false; menu.showPopover();
    $('activity-options').setAttribute('aria-expanded', 'true');
    const bounds = $('activity-options').getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, bounds.right - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight - menu.offsetHeight - 8, bounds.bottom + 5))}px`;
    menu.querySelector('button')?.focus();
  }

  function renderProjectGroup(group, current) {
    const section = node('section', `project-group${pinnedProjects.includes(group.path) ? ' pinned-project' : ''}`);
    const header = node('div', 'project-header');
    const collapsed = (preferences.collapsedProjects || []).includes(group.path || '');
    const expand = node('button', `project-expand${collapsed ? '' : ' expanded'}`);
    expand.type = 'button';
    expand.setAttribute('aria-label', `${collapsed ? '展开' : '折叠'}${group.name}`);
    expand.setAttribute('aria-expanded', String(!collapsed));
    expand.append(icon('chevron'));
    expand.addEventListener('click', () => {
      const paths = new Set(preferences.collapsedProjects || []);
      paths.has(group.path || '') ? paths.delete(group.path || '') : paths.add(group.path || '');
      preferences.collapsedProjects = [...paths]; savePreferences(); renderThreads();
    });
    header.append(expand);
    if (group.path) {
      const selected = !current.managementOpen && !current.selectedId && current.selectedProject === group.path;
      const button = node('button', `project-entry${selected ? ' selected' : ''}`);
      button.type = 'button'; button.dataset.projectPath = group.path; button.title = group.path;
      button.append(icon('folder'), node('strong', '', group.name));
      if (selected) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => { closeMenu(); selectProject(group.path); });
      const create = node('button', 'icon-button project-new', '+');
      create.type = 'button'; create.title = `在${group.name}中新建对话`; create.setAttribute('aria-label', create.title);
      create.addEventListener('click', () => { closeMenu(); selectProject(group.path); });
      const more = node('button', 'thread-more project-more', '⋯');
      more.type = 'button'; more.title = `${group.name}的项目选项`;
      more.setAttribute('aria-label', more.title); more.setAttribute('aria-haspopup', 'menu');
      more.addEventListener('click', () => openProjectMenu(group, more));
      header.addEventListener('contextmenu', event => { event.preventDefault(); openProjectMenu(group, more); });
      header.append(button, create, more);
    } else header.append(node('span', 'other-heading', '最近对话'));
    section.append(header);
    if (!collapsed) {
      for (const thread of group.threads) section.append(row(thread));
      const list = current.threadLists.get(group.path || '');
      if (list?.loading) section.append(node('p', 'thread-list-state', '正在读取历史…'));
      else if (list?.error) section.append(node('p', 'thread-list-state thread-list-error', `历史暂不可用：${list.error}`));
      else if (!group.threads.length && group.path === current.selectedProject) section.append(node('p', 'project-empty', '还没有对话'));
      if (list?.nextCursor || list?.error) {
        const more = node('button', 'text-button thread-list-more', list.error ? '重试读取历史' : '加载更多');
        more.type = 'button'; more.disabled = list.loading;
        more.addEventListener('click', () => current.loadThreadList(group.path || '', { more: Boolean(list.nextCursor) }));
        section.append(more);
      }
    }
    return section;
  }

  function renderThreads() {
    if (activitySnapshot) { renderActivity(); return; }
    renderActivityHeader();
    const current = context();
    const all = current.threads.filter(thread => !thread.archived);
    const known = new Set(current.threads.map(thread => thread.id));
    for (const request of current.notifications?.pendingFor() || []) {
      if (known.has(request.threadId)) continue;
      known.add(request.threadId);
      all.push({ id: request.threadId, name: '待处理对话', status: { type: 'active' } });
    }
    const pinnedIds = new Set(pinnedThreads.filter(thread => !thread.archived).map(thread => thread.id));
    const groups = groupThreads(sorted(all.filter(thread => !pinnedIds.has(thread.id))), current.projects);
    const pinnedGroups = pinnedProjects.map(path => groups.find(group => group.path === path)).filter(Boolean);
    const global = current.threadLists.get('');
    if (!groups.some(group => !group.path) && (global?.loading || global?.nextCursor || global?.error)) groups.push({ path: null, name: '其他对话', threads: [] });
    const fragment = document.createDocumentFragment();
    if (pinnedIds.size || pinnedGroups.length) {
      const section = node('section', 'pinned-section');
      section.append(node('h2', 'section-label', '置顶'));
      if (pinnedIds.size) {
        const conversations = node('div', 'project-group pinned-group');
        for (const thread of pinnedThreads.filter(thread => !thread.archived)) conversations.append(row({ ...mergeReadStateMetadata(thread, all.find(candidate => candidate.id === thread.id)), pinned: true }));
        section.append(conversations);
      }
      for (const group of pinnedGroups) section.append(renderProjectGroup(group, current));
      fragment.append(section);
    }
    for (const group of groups.filter(group => !pinnedProjects.includes(group.path))) fragment.append(renderProjectGroup(group, current));
    const scrollTop = $('thread-list').scrollTop;
    $('thread-list').replaceChildren(fragment);
    $('thread-list').scrollTop = scrollTop;
    $('thread-menu').hidden = !current.selectedId;
  }

  function closeMenu(restoreFocus = false) {
    const anchor = menuAnchor;
    if ($('conversation-menu').matches(':popover-open')) $('conversation-menu').hidePopover();
    $('conversation-menu').hidden = true;
    if (anchor?.className === 'message-more') anchor.setAttribute('aria-expanded', 'false');
    menuAnchor = null;
    if (restoreFocus && anchor?.isConnected) anchor.focus();
  }

  function openMenu(thread, anchor) {
    closeActivityOptions(); closeMenu(); menuAnchor = anchor;
    const menu = $('conversation-menu');
    (anchor.closest('dialog[open], [role="dialog"][aria-modal="true"]') || document.body).append(menu);
    menu.replaceChildren();
    const add = (label, symbol, action, disabled = false) => {
      const button = node('button', 'conversation-menu-item');
      button.type = 'button'; button.setAttribute('role', 'menuitem'); button.disabled = disabled;
      button.append(icon(symbol), node('span', '', label));
      button.addEventListener('click', () => { closeMenu(); action(); }); menu.append(button);
    };
    if (thread.archived) add('恢复对话', 'restore', () => restoreThread(thread));
    else {
      add('重命名', 'rename', () => openRename(thread), renamePending(thread.id));
      add(thread.pinned || pinnedThreads.some(item => item.id === thread.id) ? '取消置顶' : '置顶', 'pin', () => togglePin(thread), pinBusy.has(thread.id) || pinHistory.pending('thread', thread.id));
      const receipt = thread.readState ? structuredClone(thread.readState) : null;
      const operation = unread(thread) ? 'read' : 'unread';
      const readState = context().readStateController;
      add(operation === 'read' ? '标为已读' : '标为未读', 'unread', () => readState?.mark({ threadId: thread.id, readState: receipt, operation }),
        !context().status.connected || !context().streamConnected || context().status.readStateSupported !== true
        || !isReadState(receipt) || !readState || readState.pending());
      add('复制对话链接', 'link', () => copyLink(thread));
      if (forkThread) add('分叉对话', 'compose', () => forkThread(thread));
      menu.append(node('hr'));
      add('归档对话', 'archive', () => openArchive(thread));
    }
    showMenu(menu, anchor);
  }

  function openProjectMenu(project, anchor) {
    closeActivityOptions(); closeMenu(); menuAnchor = anchor;
    const menu = $('conversation-menu');
    (anchor.closest('dialog[open], [role="dialog"][aria-modal="true"]') || document.body).append(menu);
    const button = node('button', 'conversation-menu-item');
    button.type = 'button'; button.setAttribute('role', 'menuitem');
    button.disabled = projectPinBusy.has(project.path) || pinHistory.pending('project', project.path);
    button.append(icon('pin'), node('span', '', pinnedProjects.includes(project.path) ? '取消置顶项目' : '置顶项目'));
    button.addEventListener('click', () => { closeMenu(); toggleProjectPin(project); });
    menu.replaceChildren(button);
    showMenu(menu, anchor);
  }

  function openTurnMenu(thread, turnId, anchor) {
    if (!thread || !forkThread) return;
    closeActivityOptions(); closeMenu(); menuAnchor = anchor;
    const menu = $('conversation-menu'); document.body.append(menu);
    const button = node('button', 'conversation-menu-item');
    button.type = 'button'; button.setAttribute('role', 'menuitem');
    button.append(icon('compose'), node('span', '', '从这里分叉对话'));
    button.addEventListener('click', () => { closeMenu(); forkThread(thread, turnId); });
    menu.replaceChildren(button); anchor.setAttribute('aria-expanded', 'true');
    showMenu(menu, anchor, true);
  }

  function showMenu(menu, anchor, above = false) {
    menu.hidden = false;
    menu.showPopover();
    const bounds = anchor.getBoundingClientRect();
    const width = menu.offsetWidth, height = menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, bounds.right - width))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight - height - 8, above ? bounds.top - height - 5 : bounds.bottom + 5))}px`;
    menu.querySelector('button')?.focus();
  }

  async function copyLink(thread) {
    const url = new URL(location.href); url.searchParams.set('thread', thread.id);
    try { await navigator.clipboard.writeText(url.href); showNotice('已复制对话链接。'); }
    catch { showNotice('未能访问剪贴板，请允许浏览器访问剪贴板后重试。'); }
  }

  function captureNavigation() {
    const { selectedId, selectedProject, defaultCwd } = context();
    return async () => {
      if (selectedId) {
        if (context().selectedId !== selectedId || context().managementOpen) await selectThread(selectedId);
        return context().selectedId === selectedId;
      }
      const path = selectedProject || defaultCwd;
      if (context().selectedId || context().selectedProject !== path || context().managementOpen) await selectProject(path);
      return !context().selectedId && context().selectedProject === path;
    };
  }

  function openRename(thread) {
    if (renamePending(thread.id)) return;
    renameTarget = thread; $('rename-input').value = thread.name || ''; $('rename-error').hidden = true;
    $('rename-dialog').showModal(); $('rename-input').select();
  }

  function renamePending(id) {
    const operation = pendingRenames.get(id);
    if (!operation) return false;
    if (operation.active || operation.entry.expiresAt > Date.now()) return true;
    pendingRenames.delete(id); return false;
  }

  async function renameWithHistory(target, name) {
    const manager = actionHistory?.(), previous = target.name;
    if (!manager || !previous || previous === name) {
      const result = await api(`/api/threads/${encodeURIComponent(target.id)}/name`, { body: { name } });
      metadata(result.thread); return;
    }
    const available = () => context().status.connected && context().streamConnected !== false;
    let entry, attempted = { side: 'redo', name };
    const confirmed = () => {
      pendingRenames.delete(target.id);
      return { status: attempted.side === 'undo' ? 'restored' : 'applied', expiresAt: Date.now() + 60_000 };
    };
    async function write() {
      pendingRenames.set(target.id, { entry, active: true });
      try {
        const result = await api(`/api/threads/${encodeURIComponent(target.id)}/name`, { body: { name: attempted.name } });
        if (result?.thread?.id !== target.id || result.thread.name !== attempted.name) {
          throw Object.assign(new Error('改名回执不完整，请核对结果。'), { uncertain: true });
        }
        metadata(result.thread); return confirmed();
      } catch (cause) {
        if (cause.uncertain) pendingRenames.set(target.id, { entry, active: false });
        else pendingRenames.delete(target.id);
        throw cause;
      }
    }
    entry = manager.add({
      undoStatus: 'applied', undoLabel: '对话已改名', redoLabel: '已恢复原对话名', unknownLabel: '改名结果待核对',
      available, canCheck: available, navigate: captureNavigation(),
      transition(side) { attempted = { side, name: side === 'undo' ? previous : name }; return write(); },
      async check() {
        pendingRenames.set(target.id, { entry, active: true });
        try {
          const result = await api(`/api/threads/${encodeURIComponent(target.id)}`);
          if (result?.thread?.id !== target.id || result.thread.name !== attempted.name) return { status: 'unknown' };
          metadata(result.thread); return confirmed();
        } finally {
          if (pendingRenames.has(target.id)) pendingRenames.set(target.id, { entry, active: false });
        }
      },
    }, { status: 'pending' });
    try { manager.update(entry, await write()); }
    catch (cause) {
      if (cause.uncertain) manager.update(entry, { status: 'unknown' });
      else { manager.discard(entry); throw cause; }
    }
  }

  async function rename(event) {
    event.preventDefault();
    if (renameBusy || !renameTarget || renamePending(renameTarget.id)) return;
    const name = $('rename-input').value.trim();
    if (!name) return;
    renameBusy = true; $('save-rename').disabled = true;
    const target = renameTarget;
    try {
      await renameWithHistory(target, name); $('rename-dialog').close();
    } catch (error) { $('rename-error').textContent = `保存失败：${error.message}`; $('rename-error').hidden = false; }
    finally { renameBusy = false; $('save-rename').disabled = false; }
  }

  async function togglePin(thread) {
    if (context().status?.sidebarHistorySupported === true && actionHistory?.()) return pinHistory.toggle('thread', thread.id);
    if (pinBusy.has(thread.id)) return;
    pinBusy.add(thread.id);
    const pinned = !pinnedThreads.some(item => item.id === thread.id);
    try {
      const result = await api(`/api/threads/${encodeURIComponent(thread.id)}/pin`, { body: { pinned } });
      metadata(result.thread);
      await refreshSidebar();
    } catch (error) { showNotice(`置顶设置失败：${error.message}`); }
    finally { pinBusy.delete(thread.id); }
  }

  async function toggleProjectPin(project) {
    if (context().status?.sidebarHistorySupported === true && actionHistory?.()) return pinHistory.toggle('project', project.path);
    if (projectPinBusy.has(project.path)) return;
    projectPinBusy.add(project.path);
    const pinned = !pinnedProjects.includes(project.path);
    try {
      await api('/api/projects/pin', { body: { path: project.path, pinned } });
      await refreshSidebar();
    } catch (error) { showNotice(`项目置顶设置失败：${error.message}`); }
    finally { projectPinBusy.delete(project.path); }
  }

  function openArchive(thread) {
    archiveTarget = thread; $('archive-title').textContent = '归档对话';
    $('archive-description').textContent = `归档“${thread.name || '新对话'}”？归档会关闭这段对话及其子任务。历史会保留，你可以在“已归档”中恢复。`;
    $('archive-error').hidden = true; $('confirm-archive').disabled = false;
    $('archive-dialog').showModal();
  }

  async function archive() {
    if (archiveBusy || !archiveTarget) return;
    archiveBusy = true; $('confirm-archive').disabled = true;
    const target = archiveTarget;
    try {
      const result = await api(`/api/threads/${encodeURIComponent(target.id)}/archive`, { body: { archived: true } });
      metadata(result.thread); $('archive-dialog').close();
      showNotice('对话已归档，可从侧栏“已归档”恢复。');
    } catch (error) { $('archive-error').textContent = error.message; $('archive-error').hidden = false; }
    finally { archiveBusy = false; $('confirm-archive').disabled = false; }
  }

  async function restoreThread(thread, button) {
    if (button) button.disabled = true;
    try {
      const result = await api(`/api/threads/${encodeURIComponent(thread.id)}/archive`, { body: { archived: false } });
      metadata(result.thread); showNotice('对话已恢复到原项目。');
    } catch (error) { $('search-error').textContent = `恢复失败：${error.message}`; $('search-error').hidden = false; }
    finally { if (button) button.disabled = false; }
  }

  function metadata(thread) {
    if (!thread?.id) return;
    for (const updates of [searchUpdates, sidebarUpdates]) {
      if (updates) updates.set(thread.id, mergeReadStateMetadata(updates.get(thread.id), thread));
    }
    pinnedThreads = pinnedThreads.map(item => item.id === thread.id ? mergeReadStateMetadata(item, thread) : item).filter(item => !item.archived);
    searchThreads = searchThreads.map(item => item.id === thread.id ? mergeReadStateMetadata(item, thread) : item);
    updateThread(thread);
    if ($('search-dialog').open) renderSearch();
    renderThreads();
  }

  async function refreshSidebar() {
    const generation = context().notifications?.generation();
    const version = ++sidebarVersion;
    const updates = new Map(); sidebarUpdates = updates;
    try {
      const result = await api('/api/sidebar');
      if (generation !== context().notifications?.generation() || version !== sidebarVersion) return;
      pinnedThreads = (result.pinnedThreads || []).map(thread => mergeReadStateMetadata(
        mergeReadStateMetadata(mergeReadStateMetadata(pinnedThreads.find(item => item.id === thread.id),
          context().threads.find(item => item.id === thread.id)), updates.get(thread.id)), thread));
      pinnedProjects = result.pinnedProjects || [];
      renderThreads();
      if (result.error) showNotice(`置顶状态暂未同步：${typeof result.error === 'string' ? result.error : result.error.message}`);
      return { pinnedThreads, pinnedProjects };
    } finally { if (sidebarUpdates === updates) sidebarUpdates = null; }
  }

  function renderSearch() {
    const archive = $('search-archived').checked;
    const list = searchThreads.filter(thread => Boolean(thread.archived) === archive);
    $('search-results').replaceChildren(...list.map(thread => row(thread, { search: true })));
    if (!list.length) $('search-results').append(node('div', 'search-empty', searchBusy ? '正在查找…' : $('thread-search').value.trim() ? '没有找到匹配的对话' : archive ? '还没有已归档的对话' : '还没有对话'));
    $('search-more').hidden = !searchCursor;
    $('search-more').disabled = searchBusy;
    $('search-more').textContent = searchBusy ? '正在加载…' : '加载更多';
    $('search-summary').textContent = searchBusy ? '正在读取…' : `${list.length} 段对话${searchCursor ? '，可继续加载' : ''}`;
  }

  async function search({ more = false } = {}) {
    if (!$('search-dialog').open || more && (searchBusy || !searchCursor)) return;
    clearTimeout(searchTimer); searchController?.abort();
    const controller = new AbortController(); searchController = controller;
    const generation = context().notifications?.generation();
    const version = ++searchVersion;
    const updates = new Map(); searchUpdates = updates;
    const archived = $('search-archived').checked;
    const query = new URLSearchParams({ ...(archived ? { archived: '1' } : {}), sort: sortKey(), ...($('thread-search').value.trim() ? { search: $('thread-search').value.trim() } : {}), ...(more ? { cursor: searchCursor } : {}) });
    searchBusy = true; $('search-error').hidden = true; $('search-retry').hidden = true;
    if (!more) { searchThreads = []; searchCursor = null; }
    renderSearch();
    try {
      const result = await api(`/api/threads?${query}`, { signal: controller.signal });
      if (controller.signal.aborted || version !== searchVersion || !$('search-dialog').open || generation !== context().notifications?.generation()) return;
      const merged = new Map((more ? searchThreads : []).map(thread => [thread.id, thread]));
      for (const thread of result.threads || []) merged.set(thread.id, mergeReadStateMetadata(
        mergeReadStateMetadata(mergeReadStateMetadata(merged.get(thread.id), context().threads.find(item => item.id === thread.id)), updates.get(thread.id)), thread));
      searchThreads = [...merged.values()]; searchCursor = result.nextCursor || null;
      if (result.error) throw new Error(typeof result.error === 'string' ? result.error : result.error.message);
    } catch (error) {
      if (controller.signal.aborted || version !== searchVersion) return;
      $('search-error').textContent = `读取失败：${error.message}`; $('search-error').hidden = false;
      $('search-retry').hidden = false;
    } finally {
      if (searchUpdates === updates) searchUpdates = null;
      if (version === searchVersion && !controller.signal.aborted) { searchBusy = false; renderSearch(); }
    }
  }

  function openSearch(archived = false) {
    closeMenu(); closeActivityOptions(); $('settings-dialog').close();
    $('search-title').textContent = archived ? '已归档的对话' : '搜索对话';
    $('thread-search').value = ''; $('search-archived').checked = archived;
    if (!$('search-dialog').open) $('search-dialog').showModal();
    $('thread-search').focus(); search();
  }

  function settingsTab(tab = 'general') {
    for (const button of document.querySelectorAll('[data-settings-tab]')) {
      if (button.dataset.settingsTab === tab) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    }
    for (const page of document.querySelectorAll('[data-settings-page]')) page.hidden = page.dataset.settingsPage !== tab;
    $('settings-page-title').textContent = ({ general: '通用', appearance: '外观', notifications: '通知', shortcuts: '快捷键', connection: '连接' })[tab];
    if (tab === 'notifications') renderNotificationSettings();
    if (tab === 'connection') {
      const current = context().status;
      const pairs = [['状态', current.connected ? '已连接' : '未连接'], ['默认目录', current.workspace || '—'], ['Codex 版本', current.server?.version || current.server?.userAgent || '—'], ['默认模型', current.defaults?.model || '继承目录配置']];
      $('settings-connection').replaceChildren(...pairs.flatMap(([key, value]) => [node('dt', '', key), node('dd', '', value)]));
    }
  }

  function openSettings(tab = 'general') { closeMenu(); closeActivityOptions(); settingsTab(tab); $('settings-dialog').showModal(); }
  function setSort(value) { preferences.sort = value; savePreferences(); applyPreferences(); refreshThreads(); }
  function collapseSidebar(value) { preferences.sidebarCollapsed = value; savePreferences(); applyPreferences(); }

  for (const element of document.querySelectorAll('[data-icon]')) element.replaceChildren(icon(element.dataset.icon));
  $('toggle-sidebar').replaceChildren(icon('sidebar')); $('open-menu').replaceChildren(icon('sidebar'));
  $('search-threads').addEventListener('click', () => openSearch());
  $('archived-threads').addEventListener('click', () => openSearch(true));
  $('close-search').addEventListener('click', () => $('search-dialog').close());
  $('search-dialog').addEventListener('close', () => { clearTimeout(searchTimer); searchController?.abort(); searchVersion++; searchBusy = false; closeMenu(); });
  $('thread-search').addEventListener('input', () => { searchController?.abort(); searchVersion++; clearTimeout(searchTimer); searchBusy = true; searchThreads = []; searchCursor = null; renderSearch(); searchTimer = setTimeout(() => search(), 180); });
  $('search-archived').addEventListener('change', () => search());
  $('search-more').addEventListener('click', () => search({ more: true }));
  $('search-retry').addEventListener('click', () => search({ more: Boolean(searchCursor) }));
  $('thread-menu').addEventListener('click', () => {
    const current = context(); const thread = current.state?.thread || current.threads.find(thread => thread.id === current.selectedId);
    if (thread) openMenu(thread, $('thread-menu'));
  });
  $('rename-form').addEventListener('submit', rename);
  $('rename-dialog').addEventListener('cancel', event => { if (renameBusy) event.preventDefault(); });
  $('archive-dialog').addEventListener('cancel', event => { if (archiveBusy) event.preventDefault(); });
  for (const id of ['close-rename', 'cancel-rename']) $(id).addEventListener('click', () => { if (!renameBusy) $('rename-dialog').close(); });
  for (const id of ['close-archive', 'cancel-archive']) $(id).addEventListener('click', () => { if (!archiveBusy) $('archive-dialog').close(); });
  $('confirm-archive').addEventListener('click', archive);
  $('open-settings').addEventListener('click', () => openSettings());
  for (const id of ['close-settings', 'settings-back']) $(id).addEventListener('click', () => $('settings-dialog').close());
  for (const button of document.querySelectorAll('[data-settings-tab]')) button.addEventListener('click', () => settingsTab(button.dataset.settingsTab));
  $('manage-archives').addEventListener('click', () => openSearch(true));
  $('theme').addEventListener('change', () => { preferences.theme = $('theme').value; savePreferences(); applyPreferences(); });
  $('conversation-size').addEventListener('change', () => { preferences.fontSize = Number($('conversation-size').value); savePreferences(); applyPreferences(); });
  $('send-shortcut').addEventListener('change', () => { preferences.sendShortcut = $('send-shortcut').value; savePreferences(); applyPreferences(); context().updateControls(); });
  for (const kind of ['approval', 'question']) $('notify-' + kind).addEventListener('click', () => {
    preferences.notifications = { ...notificationPreferences(), [kind]: !notificationPreferences()[kind] };
    savePreferences(); renderNotificationSettings(); context().notifications?.contextChanged();
  });
  $('notify-completion').addEventListener('change', () => {
    preferences.notifications = { ...notificationPreferences(), completion: $('notify-completion').value };
    savePreferences(); renderNotificationSettings(); context().notifications?.contextChanged();
  });
  $('enable-notifications').addEventListener('click', () => context().notifications?.requestPermission());
  $('thread-sort').addEventListener('change', () => setSort($('thread-sort').value));
  $('toggle-activity').append(icon('activity'));
  $('clear-read-activity').append(icon('clear'));
  $('toggle-activity').addEventListener('click', toggleActivity);
  $('clear-read-activity').addEventListener('click', () => { activitySnapshot = clearReadActivity(activitySnapshot, activityInput()); renderThreads(); });
  $('activity-options').addEventListener('click', openActivityOptions);
  $('default-sort').addEventListener('change', () => setSort($('default-sort').value));
  $('settings-reconnect').addEventListener('click', async () => { $('settings-reconnect').disabled = true; try { await reconnect(); settingsTab('connection'); } finally { $('settings-reconnect').disabled = false; } });
  $('toggle-sidebar').addEventListener('click', () => collapseSidebar(true));
  $('sidebar-resize').addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = $('sidebar-resize');
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add('resizing-sidebar');
    const resize = next => {
      preferences.sidebarWidth = Math.max(240, Math.min(520, innerWidth - 320, next.clientX));
      document.documentElement.style.setProperty('--sidebar-width', `${preferences.sidebarWidth}px`);
      handle.setAttribute('aria-valuenow', String(preferences.sidebarWidth));
    };
    const finish = () => {
      document.body.classList.remove('resizing-sidebar');
      handle.removeEventListener('pointermove', resize);
      handle.removeEventListener('pointerup', finish);
      handle.removeEventListener('pointercancel', finish);
      savePreferences();
    };
    handle.addEventListener('pointermove', resize);
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  });
  $('sidebar-resize').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    preferences.sidebarWidth = event.key === 'Home' ? 240 : event.key === 'End' ? 520 : Math.max(240, Math.min(520, (Number(preferences.sidebarWidth) || 275) + (event.key === 'ArrowRight' ? 15 : -15)));
    savePreferences(); applyPreferences();
  });
  media.addEventListener('change', applyPreferences);
  window.addEventListener('storage', event => { if (event.key === 'agents:preferences') { preferences = readPreferences(); applyPreferences(); renderThreads(); context().updateControls(); } });
  document.addEventListener('pointerdown', event => {
    if (!$('conversation-menu').contains(event.target) && event.target !== menuAnchor && !menuAnchor?.contains(event.target)) closeMenu();
    if (!$('activity-options-menu').contains(event.target) && !$('activity-options').contains(event.target)) closeActivityOptions();
  });
  window.addEventListener('resize', () => { closeMenu(); closeActivityOptions(); syncActivityContext(); });
  $('thread-list').addEventListener('scroll', () => { closeMenu(); closeActivityOptions(); }, { passive: true });
  $('activity-options-menu').addEventListener('keydown', event => {
    const buttons = [...$('activity-options-menu').querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
    }
    if (event.key === 'Tab' || event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeActivityOptions(true); }
  });
  $('conversation-menu').addEventListener('keydown', event => {
    const buttons = [...$('conversation-menu').querySelectorAll('button:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus();
    }
    if (event.key === 'Tab' || event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeMenu(true); }
  });
  window.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape' && !$('activity-options-menu').hidden) { event.preventDefault(); event.stopImmediatePropagation(); closeActivityOptions(true); return; }
    if (event.key === 'Escape' && !$('conversation-menu').hidden) { event.preventDefault(); event.stopImmediatePropagation(); closeMenu(true); return; }
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (document.querySelector('dialog[open]')) {
      if ($('command-dialog')?.open && (key === 'k' || key === 'p')) { event.preventDefault(); openCommands?.(key === 'p' && !event.shiftKey ? 'files' : 'root'); return; }
      if (['k', 'p', ',', 'n', 'b'].includes(key) || event.altKey && key === 'r') event.preventDefault();
      return;
    }
    if (key === 'k' || event.shiftKey && key === 'p') { event.preventDefault(); openCommands?.('root'); }
    else if (key === 'p') { event.preventDefault(); openCommands?.('files'); }
    else if (key === ',') { event.preventDefault(); if (!$('settings-dialog').open) openSettings(); }
    else if (key === 'n') { event.preventDefault(); closeActivityOptions(); selectProject(context().selectedProject || context().defaultCwd); }
    else if (key === 'b') { event.preventDefault(); if (!isMobileLayout()) collapseSidebar(!preferences.sidebarCollapsed); else $('open-menu').click(); }
    else if (key === 'r' && event.altKey) { const current = context(); if (current.state?.thread) { event.preventDefault(); openRename(current.state.thread); } }
  });
  const shortcuts = [['命令面板', `${mod} K / ${mod} Shift P`], ['查找文件', `${mod} P`], ['新对话', `${mod} N`], ['显示或隐藏侧栏', `${mod} B`], ['显示或隐藏终端', 'Ctrl `'], ['撤销应用操作（输入框外）', `${mod} Z`], ['重做应用操作（输入框外）', `${mod} Shift Z${mod === 'Ctrl' ? ' / Ctrl Y' : ''}`], ['上一条或下一条用户消息', 'Alt ↑ / Alt ↓'], ['重命名当前对话', `${mod} Alt R`], ['设置', `${mod} ,`], ['输入框换行', 'Shift Enter'], ['关闭弹窗或菜单', 'Esc']];
  $('shortcut-list').replaceChildren(...shortcuts.map(([label, key]) => { const element = node('div', 'shortcut-row'); element.append(node('span', '', label), node('kbd', '', key)); return element; }));
  applyPreferences();

  return {
    renderThreads, refreshSidebar, sortKey, closeMenu, closeActivityOptions, openTurnMenu, openSearch, openSettings, openRename, openArchive, copyLink, togglePin, syncActivityContext, restartActivityScan,
    notificationPreferences, renderNotificationSettings, followUpQueueMode,
    setFollowUpQueueMode(value) { preferences.followUpQueueMode = value === 'steer' ? 'steer' : 'queue'; savePreferences(); },
    resetReadStateCursors() {
      for (const thread of [...pinnedThreads, ...searchThreads, ...(activitySnapshot?.priorityItems.map(item => item.thread) || [])]) delete thread.readStateEventCursor;
      activityScan = null;
    },
    updateReadState(thread) { metadata(thread); },
    chooseThread: choose,
    isPinned: thread => Boolean(thread.pinned || pinnedThreads.some(item => item.id === thread.id)),
    toggleSidebar() { if (!isMobileLayout()) collapseSidebar(!preferences.sidebarCollapsed); else $('open-menu').click(); },
    expandSidebar() { collapseSidebar(false); },
    sendHint() { return usesTouchInput() ? '换行继续输入，点 ↑ 发送' : preferences.sendShortcut === 'mod-enter' || preferences.sendShortcut === 'smart' && $('prompt').value.includes('\n') ? `${mod} + Enter 发送，Enter 换行` : 'Enter 发送，Shift + Enter 换行'; },
    shouldSend(event, text = $('prompt').value) { const modified = usesTouchInput() || preferences.sendShortcut === 'mod-enter' || preferences.sendShortcut === 'smart' && text.includes('\n'); return event.key === 'Enter' && !event.shiftKey && !event.altKey && (event.ctrlKey || event.metaKey || !modified); },
    handleEvent(message) {
      if (message.method === 'workbench/thread-updated') { metadata(message.params?.thread); return true; }
      if (message.method === 'thread/status/changed' && message.params?.threadId) {
        metadata({ id: message.params.threadId, status: message.params.status });
        return false;
      }
      if (message.method === 'workbench/sidebar') {
        sidebarVersion++; sidebarUpdates = null;
        pinnedThreads = (message.params?.pinnedThreads || []).map(thread => mergeReadStateMetadata(pinnedThreads.find(item => item.id === thread.id), thread));
        pinnedProjects = message.params?.pinnedProjects || [];
        renderThreads(); return true;
      }
      return false;
    },
  };
}
