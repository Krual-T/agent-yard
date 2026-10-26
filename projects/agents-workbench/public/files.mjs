import { parseDiff, splitDiffRows } from './diff.mjs';
import { isMobileLayout } from './viewport.mjs';

const PAGE_LINES = 1000;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function normalizeFilePath(path, cwd = '') {
  const absolute = path.startsWith('/');
  const parts = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..' && parts.length && parts.at(-1) !== '..') parts.pop();
    else if (part !== '..' || !absolute) parts.push(part);
  }
  const normalized = `${absolute ? '/' : ''}${parts.join('/')}`;
  const root = cwd ? normalizeFilePath(cwd).replace(/\/+$/, '') : null;
  return absolute && root !== null && normalized.startsWith(`${root}/`) ? normalized.slice(root.length + 1) : normalized || '.';
}

export function localFileReference(href) {
  if (!href || href.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|codex:|app:|javascript:)/i.test(href)) return null;
  let path = href;
  if (/^file:/i.test(path)) {
    try { const url = new URL(path); if (url.hostname && url.hostname !== 'localhost') return null; path = url.pathname + url.hash; }
    catch { return null; }
  }
  if (path.startsWith('//')) return null;
  const hash = path.indexOf('#');
  let line = hash >= 0 ? Number(path.slice(hash + 1).match(/^L?(\d+)(?:C\d+)?$/)?.[1]) || null : null;
  if (hash >= 0) path = path.slice(0, hash);
  path = path.split('?')[0];
  const suffix = path.match(/:(\d+)(?::\d+)?$/);
  if (suffix) { line ||= Number(suffix[1]); path = path.slice(0, suffix.index); }
  if (/^[a-z][a-z\d+.-]*:/i.test(path)) return null;
  try { path = decodeURIComponent(path); } catch { return null; }
  return path && !path.includes('\0') ? { path, line } : null;
}

export function createFileBrowser({ $, api, context, renderMarkdown, disposeMarkdown = () => {}, showNotice, onAddToChat, onAddSelectedText, onOpen = () => {}, onPlanChange = () => {}, onAgentChange = () => {}, onAgentClose = () => {} }) {
  function replaceFileContent(...nodes) {
    disposeMarkdown($('file-content'));
    $('file-content').replaceChildren(...nodes);
  }
  let scope = '';
  let scopeKey = '';
  let session;
  let nextTabId = 0;
  let scopeVersion = 0;
  let previewVersion = 0;
  let previewController;
  let changesController;
  let changesVersion = 0;
  let active;
  let loaded;
  let lines = [];
  let lineStart = 0;
  let expanded = new Set();
  let refreshTimer;
  let menuOpen = false;
  let menuOrigin;
  let positionMenu;
  let selectedSource;
  let selectingSource = false;
  let optionsOpen = false;
  let visiblePlanKey = null;
  let ignoreWhitespace = false;
  let treeWidth = 250;
  let treeDrag;
  try { const stored = Number(localStorage.getItem('agents:file-tree-width')); if (Number.isFinite(stored) && stored > 0) treeWidth = stored; } catch { /* Width remains adjustable without storage. */ }
  try { ignoreWhitespace = localStorage.getItem('agents:hide-diff-whitespace') === 'true'; } catch { /* Use the default without storage. */ }
  const sessions = new Map();
  const tabElements = new Map();
  const directoryControllers = new Set();
  const directoryRequests = new WeakMap();

  const currentCwd = () => context().cwd || '';
  const keyFor = (threadId, cwd) => `${threadId || ''}\0${cwd}`;
  const currentKey = () => keyFor(context().threadId, currentCwd());
  const storageKey = key => `agents:file-tabs:${encodeURIComponent(key)}`;
  const query = path => new URLSearchParams({ cwd: scope, path });
  const open = () => !$('files-pane').hidden;
  const validAgentId = id => typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[\x00-\x20\x7f]/.test(id);
  const isPlanOpen = key => scopeKey === currentKey() && open() && active?.kind === 'plan' && active.planKey === key;
  const view = (tab = active, mode = tab?.mode) => tab && (tab.views[mode] ||= { line: null, lineStart: 0, scrollTop: 0, scrollLeft: 0, markdown: true, layout: 'auto', wrap: false });

  function getSession(key, cwd) {
    if (sessions.has(key)) return sessions.get(key);
    const result = { tabs: [], activeId: null, closed: [], recent: [] };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(key)) || 'null');
      if (saved?.version === 1 && Array.isArray(saved.tabs) && typeof saved.paneOpen === 'boolean') {
        const paths = new Set(), agents = new Set();
        for (const entry of saved.tabs) {
          if (entry?.kind === 'agent') {
            if (!key.split('\0')[0] || !validAgentId(entry.agentId) || agents.has(entry.agentId)
              || entry.sourceTurnId != null && !validAgentId(entry.sourceTurnId)) continue;
            result.tabs.push({ id: `file-tab-${++nextTabId}`, kind: 'agent', agentId: entry.agentId,
              name: typeof entry.name === 'string' ? entry.name : 'Agent', sourceTurnId: entry.sourceTurnId,
              restored: true, mode: 'agent', preview: false, views: {} });
            agents.add(entry.agentId); continue;
          }
          if (typeof entry?.path !== 'string' || !entry.path || entry.path.includes('\0')) continue;
          const path = normalizeFilePath(entry.path, cwd);
          if (paths.has(path)) continue;
          const tab = { id: `file-tab-${++nextTabId}`, path, mode: 'source', preview: false, views: {} };
          if (Number.isSafeInteger(entry.line) && entry.line > 0) Object.assign(view(tab), {
            line: entry.line, lineStart: Math.floor((entry.line - 1) / PAGE_LINES) * PAGE_LINES, markdown: false, revealLine: true,
          });
          result.tabs.push(tab); paths.add(path);
        }
        const activePath = typeof saved.activePath === 'string' ? normalizeFilePath(saved.activePath, cwd) : null;
        result.activeId = (result.tabs.find(tab => tab.kind === 'agent' ? tab.agentId === saved.activeAgentId : tab.path === activePath) || result.tabs[0])?.id || null;
        result.paneOpen = saved.paneOpen;
      }
    } catch { /* File tabs remain available in memory when storage cannot be read. */ }
    sessions.set(key, result);
    return result;
  }

  function persistSession(target = session, key = scopeKey) {
    if (!target || !key) return;
    const fixed = target.tabs.filter(tab => !tab.preview && (!tab.kind || tab.kind === 'agent'));
    const selected = fixed.find(tab => tab.id === target.activeId) || fixed[0];
    const tabs = fixed.map(tab => {
      if (tab.kind === 'agent') return { kind: 'agent', agentId: tab.agentId, name: tab.name,
        ...(tab.sourceTurnId ? { sourceTurnId: tab.sourceTurnId } : {}) };
      const line = tab.views.source?.line;
      return { path: tab.path, ...(Number.isSafeInteger(line) && line > 0 ? { line } : {}) };
    });
    try {
      localStorage.setItem(storageKey(key), JSON.stringify({ version: 1, tabs, activePath: selected?.path || null,
        ...(selected?.kind === 'agent' ? { activeAgentId: selected.agentId } : {}),
        paneOpen: target.paneOpen ?? (target === session && open()) }));
    } catch { /* Keep the current tabs when storage is disabled or full. */ }
  }

  function setPaneOpen(value) {
    $('files-pane').hidden = !value; $('files-backdrop').hidden = !value;
    document.body.classList.toggle('files-open', value); $('toggle-files').setAttribute('aria-expanded', String(value));
    if (!value) onAgentChange(null);
    notifyPlanChange();
  }

  function notifyPlanChange() {
    const key = active?.kind === 'plan' && isPlanOpen(active.planKey) ? active.planKey : null;
    if (key === visiblePlanKey) return;
    const previous = visiblePlanKey; visiblePlanKey = key; onPlanChange(key, previous);
  }

  function saveActiveView() {
    if (active?.kind === 'agent') return;
    if (!active || loaded?.tab !== active || loaded.mode !== active.mode) return;
    Object.assign(view(), { lineStart, scrollTop: $('file-scroll').scrollTop, scrollLeft: $('file-scroll').scrollLeft, markdown: loaded.markdown });
    if (loaded.mode === 'diff') {
      view().diffPosition = captureDiffPosition();
      saveSplitScroll();
    }
  }

  function rememberFile(path) {
    if (!path) return;
    session.recent = [path, ...session.recent.filter(item => item !== path)].slice(0, 10);
  }

  function renderTabs() {
    const tabs = session?.tabs || [];
    const elements = tabs.map(tab => {
      let element = tabElements.get(tab.id);
      if (!element) {
        element = node('div', 'file-tab');
        const icon = node('span', 'agent-activity-icon'); icon.setAttribute('aria-hidden', 'true');
        const name = node('span', 'file-tab-name');
        const close = node('button', 'file-tab-close', '×'); close.type = 'button'; close.title = '关闭标签'; close.tabIndex = -1;
        close.addEventListener('click', event => { event.stopPropagation(); closeTabs([tab]); });
        element.append(icon, name, close);
        element.addEventListener('click', () => activateTab(tab));
        element.addEventListener('dblclick', () => { tab.preview = false; renderTabs(); persistSession(); });
        element.addEventListener('contextmenu', event => { event.preventDefault(); activateTab(tab); showTabMenu(event.clientX, event.clientY); });
        tabElements.set(tab.id, element);
      }
      element.className = `file-tab${tab.preview ? ' file-tab-preview' : ''}${tab === active ? ' active' : ''}`;
      const label = tab.kind === 'goal' ? '目标' : tab.kind === 'plan' ? '计划' : tab.kind === 'agent' ? tab.name : tab.path;
      element.id = tab.id; element.title = label; element.dataset.tabId = tab.id;
      element.setAttribute('role', 'tab'); element.setAttribute('aria-selected', String(tab === active));
      element.setAttribute('aria-controls', tab.kind === 'goal' ? 'goal-editor' : tab.kind === 'agent' ? 'agent-preview' : 'file-scroll'); element.tabIndex = tab === active ? 0 : -1;
      element.querySelector('.file-tab-name').textContent = tab.kind === 'goal' ? '◎ 目标' : tab.kind === 'plan' ? '计划' : tab.kind === 'agent' ? tab.name : tab.path.split('/').at(-1);
      element.classList.toggle('file-tab-agent', tab.kind === 'agent');
      element.querySelector('.agent-activity-icon').hidden = tab.kind !== 'agent';
      element.querySelector('.file-tab-close').setAttribute('aria-label', `关闭 ${label}`);
      return element;
    });
    const current = [...$('file-tabs').children];
    if (current.length !== elements.length || current.some((element, index) => element !== elements[index])) $('file-tabs').replaceChildren(...elements);
    for (const id of tabElements.keys()) if (!tabs.some(tab => tab.id === id)) tabElements.delete(id);
    $('file-scroll').setAttribute('role', 'tabpanel');
    $('goal-editor')?.setAttribute('role', 'tabpanel');
    if (active?.kind === 'goal') $('goal-editor')?.setAttribute('aria-labelledby', active.id);
    if (active?.kind === 'agent') $('agent-preview')?.setAttribute('aria-labelledby', active.id);
    if (active) $('file-scroll').setAttribute('aria-labelledby', active.id);
    else $('file-scroll').removeAttribute('aria-labelledby');
    notifyPlanChange();
  }

  function closeTabMenu() {
    closeOptionsMenu();
    if (!menuOpen) return;
    menuOpen = false;
    menuOrigin?.setAttribute('aria-expanded', 'false'); menuOrigin = null; positionMenu = null;
    try { $('file-tab-actions').hidePopover?.(); } catch { /* The menu can already be closed. */ }
    $('file-tab-actions').hidden = true;
  }

  function closeOptionsMenu() {
    if (!optionsOpen) return;
    optionsOpen = false;
    try { $('file-options-menu').hidePopover?.(); } catch { /* The menu can already be closed. */ }
    $('file-options-menu').hidden = true; $('file-options').setAttribute('aria-expanded', 'false');
  }

  function closeSelection() {
    selectedSource = null;
    const toolbar = $('file-selection-toolbar'); toolbar.hidden = true;
    try { toolbar.hidePopover?.(); } catch { /* Already closed. */ }
  }

  function selectionPoint(container, offset) {
    const content = $('file-content');
    if (container === content) {
      const row = content.children[offset] || content.children[content.children.length - 1];
      if (!row?.dataset.line) return null;
      const line = Number(row.dataset.line) - 1;
      return { line, character: content.children[offset] ? 0 : lines[line].length };
    }
    const element = container.nodeType === 1 ? container : container.parentElement;
    const row = element?.closest('.source-line');
    if (!row || row.parentElement !== content) return null;
    const line = Number(row.dataset.line) - 1, span = row.querySelector('.source-line-text');
    let character = 0;
    if (span.contains(container)) {
      const prefix = document.createRange(); prefix.selectNodeContents(span); prefix.setEnd(container, offset);
      character = Math.min(lines[line].length, prefix.toString().length);
    } else if (container === row && offset >= 2) character = lines[line].length;
    return { line, character };
  }

  function positionSelection() {
    if (!selectedSource) return;
    const toolbar = $('file-selection-toolbar'), rect = selectedSource.range.getBoundingClientRect();
    const viewport = window.visualViewport, pane = $('file-scroll').getBoundingClientRect();
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
    toolbar.hidden = rect.bottom < Math.max(top, pane.top) || rect.top > Math.min(top + height, pane.bottom);
    if (toolbar.hidden) { try { toolbar.hidePopover?.(); } catch {} return; }
    try { toolbar.showPopover?.(); } catch { /* A positioned fallback supports older browsers. */ }
    const bounds = toolbar.getBoundingClientRect();
    toolbar.style.left = `${Math.max(left + 8, Math.min(rect.left, left + width - bounds.width - 8))}px`;
    toolbar.style.top = `${Math.max(top + 8, Math.min(rect.top - bounds.height - 6 < Math.max(top, pane.top)
      ? rect.bottom + 6 : rect.top - bounds.height - 6, top + height - bounds.height - 8))}px`;
  }

  function captureSelection() {
    if (selectingSource) return;
    if (!open() || context().active === false || !context().canAddSelectedText || loaded?.mode !== 'source'
      || !$('file-content').classList.contains('file-code') || document.querySelector('dialog[open]')) { closeSelection(); return; }
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount !== 1) {
      if (document.activeElement !== $('file-add-selection')) closeSelection();
      return;
    }
    const range = selection.getRangeAt(0), start = selectionPoint(range.startContainer, range.startOffset), end = selectionPoint(range.endContainer, range.endOffset);
    if (!start || !end) { closeSelection(); return; }
    const text = start.line === end.line ? lines[start.line].slice(start.character, end.character)
      : [lines[start.line].slice(start.character), ...lines.slice(start.line + 1, end.line), lines[end.line].slice(0, end.character)].join('\n');
    if (!text.trim() || text.length > 64000) { closeSelection(); return; }
    const path = active.path.startsWith('/') ? active.path : `${(loaded.result.cwd || scope).replace(/\/+$/, '')}/${active.path}`;
    selectedSource = { key: currentKey(), loaded, range: range.cloneRange(), value: { text, source: { kind: 'file', path, range: { start, end } } } };
    positionSelection();
  }

  function showOptionsMenu() {
    closeTabMenu();
    const menu = $('file-options-menu'), rect = $('file-options').getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(rect.right - 208, innerWidth - 216))}px`;
    menu.style.top = `${Math.max(8, Math.min(rect.bottom + 4, innerHeight - 70))}px`;
    menu.hidden = false; optionsOpen = true; $('file-options').setAttribute('aria-expanded', 'true');
    try { menu.showPopover?.(); } catch { /* Older browsers use the positioned menu. */ }
    (menu.querySelector('button:not(:disabled)') || menu).focus();
  }

  function showActions(actions, { x, y, anchor = $('file-tab-menu'), label = '页签操作' } = {}) {
    closeTabMenu();
    const menu = $('file-tab-actions');
    menu.setAttribute('aria-label', label);
    menu.replaceChildren(...actions.map(([label, action, disabled]) => {
      const button = node('button', '', label); button.type = 'button'; button.disabled = disabled;
      button.setAttribute('role', 'menuitem');
      button.addEventListener('click', () => { const origin = menuOrigin; closeTabMenu(); origin?.focus({ preventScroll: true }); action(); });
      return button;
    }));
    menu.hidden = false; menuOpen = true;
    menuOrigin = anchor; anchor.setAttribute('aria-expanded', 'true');
    try { menu.showPopover?.(); } catch { /* Older browsers use the positioned menu. */ }
    positionMenu = () => {
      const rect = anchor.getBoundingClientRect(), viewport = window.visualViewport;
      const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
      menu.style.maxHeight = `${Math.max(44, height - 16)}px`;
      menu.style.maxWidth = `${Math.max(44, width - 16)}px`;
      const bounds = menu.getBoundingClientRect();
      menu.style.left = `${Math.max(left + 8, Math.min(x ?? rect.right - bounds.width, left + width - bounds.width - 8))}px`;
      menu.style.top = `${Math.max(top + 8, Math.min(y ?? rect.bottom + 4, top + height - bounds.height - 8))}px`;
    };
    positionMenu(); menu.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }

  function addToChat(path, key) {
    if (key === currentKey() && context().active !== false) onAddToChat?.(path);
  }

  function showTabMenu(x, y) {
    const key = currentKey(), path = active?.path;
    const reference = path?.startsWith('/') ? path : `${(loaded?.result?.cwd || scope).replace(/\/+$/, '')}/${path}`;
    const actions = [
      ...(active && !active.kind ? [['加入对话', () => addToChat(reference, key), !context().canAddToChat || !loaded || loaded.mode === 'diff' && loaded.result.sourceAvailable !== true]] : []),
      ['保留文件', pinActive, !active?.preview],
      ['关闭当前标签', closeActive, !active],
      ['关闭其他标签', closeOthers, !active || session.tabs.length < 2],
      ['关闭右侧标签', closeRight, !active || session.tabs.at(-1) === active],
      ['重新打开关闭的文件', reopenClosed, !session?.closed.length],
    ];
    showActions(actions, { x, y });
  }

  async function copyPath(path) {
    try { await navigator.clipboard.writeText(path.startsWith('/') ? path : `${scope.replace(/\/+$/, '')}/${path}`); showNotice('已复制文件路径。'); }
    catch { showNotice('未能访问剪贴板，请允许浏览器访问剪贴板后重试。'); }
  }

  function showFileMenu(entry, mode, anchor, position = {}) {
    const key = currentKey(), path = entry.path;
    showActions([
      ['打开文件', () => { if (key === currentKey()) openFile(path, { mode }); }, false],
      ['加入对话', () => addToChat(entry.referencePath, key), !context().canAddToChat],
      ['复制路径', () => { if (key === currentKey()) copyPath(entry.referencePath); }, false],
    ], { ...position, anchor, label: `${path} 的文件操作` });
  }

  function cancel() {
    finishTreeResize(true);
    previewController?.abort(); changesController?.abort();
    for (const controller of directoryControllers) controller.abort();
    directoryControllers.clear(); clearTimeout(refreshTimer);
    scopeVersion++; previewVersion++; changesVersion++;
  }

  function syncContext({ refresh: shouldRefresh = true } = {}) {
    const cwd = currentCwd();
    $('toggle-files').disabled = !cwd;
    const key = currentKey();
    if (key === scopeKey) return;
    saveActiveView(); closeTabMenu(); cancel(); scope = cwd; scopeKey = key; loaded = null; lines = [];
    session = getSession(key, cwd); active = session.tabs.find(tab => tab.id === session.activeId) || null;
    if (typeof session.paneOpen === 'boolean') setPaneOpen(Boolean(scope) && session.paneOpen);
    if (isMobileLayout()) showTree(!active);
    try { expanded = new Set(JSON.parse(localStorage.getItem(`agents:file-tree:${scope}`) || '[]')); } catch { expanded = new Set(); }
    $('files-root').textContent = scope.split('/').filter(Boolean).at(-1) || scope || '文件';
    $('files-root').title = scope;
    resetPreview(); renderTabs();
    $('all-file-tree').replaceChildren(); $('changed-file-list').replaceChildren();
    $('changed-files').hidden = true;
    applyTreeWidth();
    if (shouldRefresh && open() && scope) refresh();
  }

  function toggle(value = !open(), { preview = true } = {}) {
    if (!value) {
      saveActiveView(); closeTabMenu(); closeSelection(); cancel(); loaded = null; lines = [];
      replaceFileContent(); setPaneOpen(false);
      if (session) { session.paneOpen = false; persistSession(); }
      $('toggle-files').focus(); return;
    }
    const wasOpen = open();
    const previousKey = scopeKey;
    syncContext({ refresh: false }); if (!scope) return;
    onOpen();
    setPaneOpen(true); session.paneOpen = true; persistSession();
    if (!wasOpen || previousKey !== scopeKey) {
      refresh({ preview });
      if (isMobileLayout() && !active) showTree(true);
      $('close-files').focus();
    }
    applyTreeWidth();
  }

  function showTree(value) {
    if (!value) finishTreeResize(true);
    $('files-pane').classList.toggle('tree-hidden', !value);
    $('toggle-file-tree').setAttribute('aria-expanded', String(value));
    applyTreeWidth();
  }

  function treeLimits() {
    return { min: 200, max: Math.max(200, Math.floor($('files-body').clientWidth * .6)) };
  }

  function applyTreeWidth() {
    const { min, max } = treeLimits(), width = Math.max(min, Math.min(max, treeWidth));
    $('files-pane').style.setProperty('--file-tree-width', `${width}px`);
    const handle = $('file-tree-resize');
    handle.hidden = isMobileLayout() || $('files-pane').classList.contains('tree-hidden');
    handle.setAttribute('aria-valuemin', String(min)); handle.setAttribute('aria-valuemax', String(max));
    handle.setAttribute('aria-valuenow', String(width));
    return width;
  }

  function persistTreeWidth() {
    try { localStorage.setItem('agents:file-tree-width', String(treeWidth)); } catch { /* The current layout still works. */ }
  }

  function finishTreeResize(save) {
    if (!treeDrag) return;
    const drag = treeDrag; treeDrag = null;
    if (save) persistTreeWidth(); else treeWidth = drag.preference;
    document.body.classList.remove('resizing-files');
    try { $('file-tree-resize').releasePointerCapture(drag.pointerId); } catch { /* Capture may already have ended. */ }
    applyTreeWidth();
  }

  function resetPreview() {
    onAgentChange(null);
    $('files-pane').classList.remove('agent-tab');
    if ($('agent-preview')) $('agent-preview').hidden = true;
    closeSelection();
    if ($('goal-editor')) $('goal-editor').hidden = true;
    if ($('file-viewer-header')) $('file-viewer-header').hidden = false;
    $('file-scroll').hidden = false;
    $('file-title').textContent = '文件'; $('file-title').title = '';
    $('file-diff-options').hidden = true; $('file-wrap').hidden = true;
    $('file-options').hidden = true; closeOptionsMenu();
    $('file-state').textContent = '选择文件查看内容或差异。';
    replaceFileContent();
    for (const id of ['file-retry', 'file-truncation', 'file-pages', 'file-markdown', 'file-source', 'file-diff', 'copy-file-path']) $(id).hidden = true;
  }

  function treePreference() {
    try { localStorage.setItem(`agents:file-tree:${scope}`, JSON.stringify([...expanded])); } catch { /* Browsing works without storage. */ }
  }

  function fileButton(entry, mode = 'source', cwd = scope) {
    const key = currentKey();
    const target = { ...entry, referencePath: entry.path.startsWith('/') ? entry.path : `${cwd.replace(/\/+$/, '')}/${entry.path}` };
    const row = node('div', 'file-entry-row');
    const button = node('button', `file-entry${mode === 'diff' ? ' changed-file-entry' : ''}`);
    button.type = 'button'; button.title = entry.path; button.dataset.filePath = entry.path;
    const name = entry.path.split('/').at(-1) || entry.name;
    button.append(node('span', 'file-symbol', mode === 'diff' ? entry.status?.trim() || 'M' : '◇'), node('span', 'file-entry-name', name));
    if (mode === 'diff') {
      const parent = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : '';
      button.append(node('small', 'file-entry-parent', parent));
      if (entry.staged) button.title += ' · 含已暂存变更';
    }
    button.addEventListener('click', () => openFile(entry.path, { mode }));
    button.addEventListener('dblclick', () => openFile(entry.path, { mode, preview: false }));
    const more = node('button', 'file-entry-menu', '⋯'); more.type = 'button'; more.title = `${name} 的文件操作`;
    more.setAttribute('aria-label', more.title); more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
    more.setAttribute('aria-controls', 'file-tab-actions');
    more.addEventListener('click', event => {
      event.stopPropagation();
      if (menuOpen && menuOrigin === more) { closeTabMenu(); return; }
      if (key === currentKey()) showFileMenu(target, mode, more);
    });
    row.addEventListener('contextmenu', event => {
      if (key !== currentKey()) return;
      event.preventDefault(); showFileMenu(target, mode, more, { x: event.clientX, y: event.clientY });
    });
    button.addEventListener('keydown', event => {
      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
      event.preventDefault(); if (key === currentKey()) showFileMenu(target, mode, more);
    });
    row.append(button, more); return row;
  }

  async function loadDirectory(path, container) {
    if (directoryRequests.has(container) && !directoryRequests.get(container).signal.aborted) return;
    const controller = new AbortController(); directoryControllers.add(controller);
    directoryRequests.set(container, controller);
    const version = scopeVersion;
    container.replaceChildren(node('p', 'file-tree-state', '正在读取…'));
    try {
      const result = await api(`/api/workspace/tree?${query(path)}`, { signal: controller.signal });
      if (controller.signal.aborted || version !== scopeVersion) return;
      container.replaceChildren();
      for (const entry of result.entries || []) {
        if (entry.type !== 'directory') { container.append(fileButton(entry, 'source', result.cwd || scope)); continue; }
        const branch = node('details', 'file-directory');
        const summary = node('summary', '', entry.name); summary.title = entry.path;
        const children = node('div', 'file-directory-children');
        branch.append(summary, children); branch.open = expanded.has(entry.path);
        branch.addEventListener('toggle', () => {
          if (branch.open) { expanded.add(entry.path); if (!children.children.length) loadDirectory(entry.path, children); }
          else expanded.delete(entry.path);
          treePreference();
        });
        container.append(branch);
      }
      if (!result.entries?.length) container.append(node('p', 'file-tree-state', '空文件夹'));
      if (result.truncated) container.append(node('p', 'file-tree-state', '此目录项目较多，仅显示前 2,000 项。'));
    } catch (error) {
      if (controller.signal.aborted || version !== scopeVersion) return;
      const retry = node('button', 'text-button', '重试'); retry.type = 'button';
      retry.addEventListener('click', () => loadDirectory(path, container));
      container.replaceChildren(node('p', 'inline-error', error.message), retry);
    } finally {
      if (directoryRequests.get(container) === controller) directoryRequests.delete(container);
      directoryControllers.delete(controller);
    }
  }

  async function refreshChanges() {
    changesController?.abort();
    const controller = new AbortController(); changesController = controller;
    const version = ++changesVersion, rootVersion = scopeVersion;
    $('changes-state').textContent = '正在读取变更…'; $('changes-retry').hidden = true;
    try {
      const result = await api(`/api/workspace/changes?${new URLSearchParams({ cwd: scope })}`, { signal: controller.signal });
      if (controller.signal.aborted || version !== changesVersion || rootVersion !== scopeVersion) return;
      const entries = [...new Map((result.entries || []).map(entry => [entry.path, entry])).values()];
      $('changed-file-list').replaceChildren(...entries.map(entry => fileButton(entry, 'diff', result.cwd || scope)));
      $('changed-files').hidden = !entries.length;
      $('changed-count').textContent = String(entries.length);
      $('changes-state').textContent = result.git ? entries.length ? '工作区变更 · 相对 HEAD，含已暂存' : '工作区没有变更' : '此目录未使用 Git';
      if (result.truncated) $('changes-state').textContent += ' · 结果已截断';
    } catch (error) {
      if (controller.signal.aborted || version !== changesVersion || rootVersion !== scopeVersion) return;
      $('changes-state').textContent = `变更暂不可用：${error.message}`; $('changes-retry').hidden = false;
    }
  }

  function refresh({ preview = true } = {}) {
    if (!scope || !open()) return;
    closeTabMenu();
    for (const controller of directoryControllers) controller.abort();
    directoryControllers.clear();
    loadDirectory('', $('all-file-tree')); refreshChanges();
    if (preview && active) loadActive();
  }

  function renderLines({ focusLine = false, diffPosition } = {}) {
    closeSelection();
    if (loaded?.mode === 'diff') { renderDiff({ position: diffPosition }); return; }
    const end = Math.min(lines.length, lineStart + PAGE_LINES);
    const fragment = document.createDocumentFragment();
    for (let index = lineStart; index < end; index++) {
      const text = lines[index];
      const row = node('div', 'source-line');
      row.dataset.line = String(index + 1);
      row.classList.toggle('highlight-line', loaded?.mode !== 'diff' && view()?.line === index + 1);
      const number = node('span', 'source-line-number', String(index + 1)); number.setAttribute('aria-hidden', 'true');
      row.append(number, node('span', 'source-line-text', text || ' ')); fragment.append(row);
    }
    $('file-content').className = `file-code${view()?.wrap ? ' file-wrap' : ''}`; replaceFileContent(fragment);
    $('file-pages').hidden = lines.length <= PAGE_LINES;
    $('file-line-range').textContent = `${lineStart + 1}–${end} / ${lines.length} 行`;
    $('file-prev').disabled = lineStart === 0; $('file-next').disabled = end === lines.length;
    if (focusLine && view()?.line) $('file-content').querySelector('.highlight-line')?.scrollIntoView({ block: 'center' });
  }

  function effectiveDiffLayout() {
    const preference = view()?.layout || 'auto';
    return preference === 'auto' ? $('file-scroll').clientWidth >= 800 && loaded?.diff?.additions > 0 && loaded?.diff?.deletions > 0 ? 'split' : 'unified' : preference;
  }

  function diffNumber(line, current) {
    const linked = current && line && loaded?.result.sourceAvailable === true;
    const element = node(linked ? 'button' : 'span', `diff-line-number${current ? ' diff-new-number' : ''}`, line ? String(line) : '');
    if (linked) {
      element.type = 'button'; element.title = `打开当前文件第 ${line} 行`;
      element.setAttribute('aria-label', element.title);
      const path = active.path;
      element.addEventListener('click', () => openFile(path, { line, preview: false }));
    } else element.setAttribute('aria-hidden', 'true');
    return element;
  }

  function diffCell(row, side) {
    const element = node('div', `diff-cell${row ? row.type === 'add' ? ' diff-add' : row.type === 'delete' ? ' diff-remove' : '' : ' diff-empty'}`);
    const number = row?.[side === 'old' ? 'oldLine' : 'newLine'];
    if (number) element.dataset[side === 'old' ? 'oldLine' : 'newLine'] = String(number);
    element.append(diffNumber(number, side === 'new'), node('span', 'diff-line-text', row?.text || ' '));
    return element;
  }

  function saveSplitScroll() {
    const columns = [...$('file-content').querySelectorAll('.diff-column')];
    if (loaded?.diffLayout === 'split' && columns.length) view().columnScroll = columns.map(column => column.scrollLeft);
  }

  function diffCoordinates(row) {
    return { oldLine: row.oldLine ?? row.left?.oldLine, newLine: row.newLine ?? row.right?.newLine };
  }

  function captureDiffPosition() {
    if (!loaded?.displayRows) return null;
    const top = $('file-scroll').getBoundingClientRect().top;
    const element = [...$('file-content').querySelectorAll('[data-diff-index]')].find(row => row.getBoundingClientRect().bottom > top);
    if (!element) return null;
    const index = Number(element.dataset.diffIndex), row = loaded.displayRows[index];
    return { ...diffCoordinates(row), type: row.type, text: row.text,
      occurrence: loaded.displayRows.slice(0, index).filter(item => item.type === row.type && item.text === row.text).length,
      offset: element.getBoundingClientRect().top - top };
  }

  function renderDiff({ position } = {}) {
    saveSplitScroll();
    const layout = effectiveDiffLayout(); loaded.diffLayout = layout;
    const rows = layout === 'split' ? splitDiffRows(loaded.diff.rows) : loaded.diff.rows;
    let targetIndex = -1, occurrence = 0;
    if (position) targetIndex = rows.findIndex(row => {
      const coordinates = diffCoordinates(row);
      if (position.newLine) return coordinates.newLine === position.newLine;
      if (position.oldLine) return coordinates.oldLine === position.oldLine;
      return row.type === position.type && row.text === position.text && occurrence++ === position.occurrence;
    });
    if (targetIndex >= 0) lineStart = Math.floor(targetIndex / PAGE_LINES) * PAGE_LINES;
    lineStart = Math.min(Math.max(0, lineStart), Math.max(0, Math.floor((rows.length - 1) / PAGE_LINES) * PAGE_LINES));
    const end = Math.min(rows.length, lineStart + PAGE_LINES), fragment = document.createDocumentFragment();
    const columns = layout === 'split' ? ['旧版本', '当前版本'].map((label, index) => {
      const column = node('div', 'diff-column'); column.tabIndex = 0;
      column.setAttribute('aria-label', label); column.style.gridRow = `1 / span ${Math.max(1, end - lineStart)}`;
      if (index === 0) column.classList.add('diff-column-old');
      fragment.append(column); return column;
    }) : null;
    for (let index = lineStart; index < end; index++) {
      const row = rows[index];
      if (['meta', 'hunk', 'note'].includes(row.type)) {
        const section = node('div', `diff-section diff-${row.type}`, row.text || ' '); section.dataset.diffIndex = String(index);
        if (columns) {
          columns[0].append(section);
          const continuation = node('div', `diff-section diff-${row.type}`, ' '); continuation.setAttribute('aria-hidden', 'true'); columns[1].append(continuation);
        } else fragment.append(section);
      } else if (layout === 'split') {
        const left = diffCell(row.left, 'old'); left.dataset.diffIndex = String(index);
        columns[0].append(left); columns[1].append(diffCell(row.right, 'new'));
      } else {
        const element = node('div', `diff-line${row.type === 'add' ? ' diff-add' : row.type === 'delete' ? ' diff-remove' : ''}`);
        element.dataset.diffIndex = String(index);
        if (row.oldLine) element.dataset.oldLine = String(row.oldLine);
        if (row.newLine) element.dataset.newLine = String(row.newLine);
        element.append(diffNumber(row.oldLine, false), diffNumber(row.newLine, true), node('span', 'diff-line-text', row.text || ' '));
        fragment.append(element);
      }
    }
    $('file-content').className = `file-diff file-diff-${layout}${view()?.wrap ? ' file-wrap' : ''}`;
    replaceFileContent(fragment);
    loaded.displayRows = rows;
    columns?.forEach((column, index) => { column.scrollLeft = view().columnScroll?.[index] || 0; });
    $('file-pages').hidden = rows.length <= PAGE_LINES;
    $('file-line-range').textContent = rows.length ? `${lineStart + 1}–${end} / ${rows.length} 行` : '';
    $('file-prev').disabled = lineStart === 0; $('file-next').disabled = end === rows.length;
    if (targetIndex >= 0) {
      const target = $('file-content').querySelector(`[data-diff-index="${targetIndex}"]`);
      if (target) $('file-scroll').scrollTop += target.getBoundingClientRect().top - $('file-scroll').getBoundingClientRect().top - position.offset;
    }
  }

  function displayFile({ focusLine = false, diffPosition } = {}) {
    if (!loaded) return;
    if (loaded.mode === 'diff') saveSplitScroll();
    $('file-state').textContent = '';
    $('file-content').className = '';
    $('file-pages').hidden = true;
    const { result, mode } = loaded;
    const markdown = mode === 'source' && /\.(md|markdown)$/i.test(result.path || active.path);
    const text = !result.binary && (!result.kind || result.kind === 'text');
    $('file-diff-options').hidden = mode !== 'diff' || !text;
    $('file-options').hidden = mode !== 'diff' || !text;
    $('file-ignore-whitespace').disabled = typeof result.ignoreWhitespace !== 'boolean';
    $('file-ignore-whitespace').setAttribute('aria-checked', String(result.ignoreWhitespace === true));
    $('file-ignore-whitespace').title = typeof result.ignoreWhitespace === 'boolean' ? '' : '更新工作台服务后可隐藏空白变化';
    $('file-diff-layout').value = view().layout || 'auto';
    $('file-diff-counts').textContent = !result.truncated && Number.isInteger(result.additions) && Number.isInteger(result.deletions) ? `+${result.additions} −${result.deletions}` : '';
    $('file-wrap').hidden = !text || markdown && loaded.markdown;
    $('file-wrap').setAttribute('aria-pressed', String(Boolean(view().wrap)));
    $('file-markdown').hidden = !markdown;
    $('file-markdown').textContent = loaded.markdown ? '查看源码' : '预览 Markdown';
    replaceFileContent();
    if (result.kind === 'image') {
      const image = node('img', 'file-image'); image.src = result.dataUrl; image.alt = result.path;
      image.addEventListener('error', () => {
        if (loaded?.result !== result || !image.isConnected) return;
        image.remove(); $('file-state').textContent = '图片无法显示，请确认文件完整后重试。'; $('file-retry').hidden = false;
      }, { once: true });
      $('file-content').append(image);
    } else if (result.kind === 'binary' || result.binary) $('file-state').textContent = '此文件包含二进制内容，暂不提供文本预览。';
    else if (markdown && loaded.markdown) {
      $('file-content').className = 'message-content file-markdown-preview'; renderMarkdown($('file-content'), result.text || '', { cwd: scope, path: active.path });
    } else renderLines({ focusLine, diffPosition });
    $('file-truncation').hidden = !result.truncated;
    $('file-truncation').textContent = mode === 'source' && result.truncated && view()?.line > lines.length
      ? `请求的第 ${view().line} 行超出当前预览，内容仅加载到第 ${lines.length} 行。完整内容保留在项目文件中。`
      : '内容较大，预览已截断。完整内容保留在项目文件中。';
    if (mode === 'diff' && !result.text && !result.binary && !result.truncated) $('file-state').textContent = result.ignoreWhitespace
      ? '隐藏空白变化后没有可显示的变更。' : '此文件相对 HEAD 没有变更。';
  }

  async function loadActive({ focusLine = false, save = true } = {}) {
    if (!active || !open()) return;
    if (save) saveActiveView();
    if (active.kind === 'agent') {
      previewController?.abort(); previewVersion++; resetPreview();
      showTree(false);
      $('files-pane').classList.add('agent-tab');
      loaded = { mode: 'agent', tab: active }; lines = [];
      $('file-viewer-header').hidden = true; $('file-scroll').hidden = true;
      if ($('agent-preview')) $('agent-preview').hidden = false;
      onAgentChange({ ...active, parentId: context().threadId });
      return;
    }
    if (active.kind === 'goal') {
      previewController?.abort(); previewVersion++; loaded = null; lines = [];
      resetPreview();
      $('file-viewer-header').hidden = true; $('file-scroll').hidden = true; $('goal-editor').hidden = false;
      return;
    }
    if (active.kind === 'plan') {
      previewController?.abort(); previewVersion++; resetPreview();
      loaded = { mode: 'plan', markdown: true, tab: active }; lines = [];
      $('file-title').textContent = '计划'; $('file-state').textContent = '';
      $('file-content').className = 'message-content file-markdown-preview';
      renderMarkdown($('file-content'), active.text, { cwd: active.cwd || scope }, { actions: active.codeActions });
      $('file-scroll').scrollTop = view().scrollTop; $('file-scroll').scrollLeft = view().scrollLeft;
      return;
    }
    const tab = active, mode = tab.mode, tabView = view();
    focusLine ||= mode === 'source' && Boolean(tabView.revealLine);
    const path = tab.path, key = scopeKey;
    previewController?.abort();
    const controller = new AbortController(); previewController = controller;
    const version = ++previewVersion, rootVersion = scopeVersion;
    const isCurrent = () => !controller.signal.aborted && version === previewVersion && rootVersion === scopeVersion
      && key === currentKey() && active === tab && tab.mode === mode && session.tabs.includes(tab) && open();
    loaded = null; lines = [];
    resetPreview(); $('file-state').textContent = mode === 'diff' ? '正在读取差异…' : '正在读取文件…';
    $('file-title').textContent = path.split('/').at(-1); $('file-title').title = path;
    for (const id of ['file-source', 'file-diff', 'copy-file-path']) $(id).hidden = false;
    $('file-source').setAttribute('aria-pressed', String(mode === 'source')); $('file-diff').setAttribute('aria-pressed', String(mode === 'diff'));
    try {
      const parameters = query(path);
      if (mode === 'diff' && ignoreWhitespace) parameters.set('ignoreWhitespace', '1');
      const result = await api(`/api/workspace/${mode === 'diff' ? 'diff' : 'file'}?${parameters}`, { signal: controller.signal });
      if (!isCurrent()) return;
      const resolvedPath = normalizeFilePath(result.path || path, scope);
      const existing = session.tabs.find(item => item !== tab && item.path === resolvedPath);
      if (existing) {
        existing.mode = mode; existing.views[mode] = tabView; existing.preview &&= tab.preview;
        session.tabs.splice(session.tabs.indexOf(tab), 1); active = existing; session.activeId = existing.id;
      } else tab.path = resolvedPath;
      if (resolvedPath !== path) session.recent = session.recent.filter(item => item !== path);
      rememberFile(resolvedPath); renderTabs();
      if (existing || resolvedPath !== path) persistSession();
      loaded = { result, mode, markdown: tabView.markdown && !tabView.line, tab: active,
        ...(mode === 'diff' ? { diff: parseDiff(result.text || '') } : {}) };
      $('file-title').textContent = resolvedPath.split('/').at(-1); $('file-title').title = resolvedPath;
      lines = (result.text || '').split('\n');
      lineStart = Math.min(Math.max(0, tabView.lineStart), Math.floor((lines.length - 1) / PAGE_LINES) * PAGE_LINES);
      displayFile({ focusLine, diffPosition: mode === 'diff' ? tabView.diffPosition : undefined });
      delete tabView.revealLine;
      if (!focusLine && !(mode === 'diff' && tabView.diffPosition)) {
        $('file-scroll').scrollTop = tabView.scrollTop;
        $('file-scroll').scrollLeft = tabView.scrollLeft;
      }
    } catch (error) {
      if (!isCurrent()) return;
      loaded = null; $('file-state').textContent = error.message; $('file-retry').hidden = false;
    } finally {
      if (previewController === controller) previewController = null;
    }
  }

  async function activateTab(tab) {
    if (!session?.tabs.includes(tab)) return;
    closeTabMenu();
    if (active === tab && (loaded?.tab === tab || previewController && !previewController.signal.aborted)) return;
    saveActiveView(); active = tab; session.activeId = tab.id;
    rememberFile(tab.path); renderTabs(); persistSession();
    if (isMobileLayout()) showTree(false);
    return loadActive();
  }

  async function openFile(path, { mode = 'source', line, keepScroll = false, preview = true } = {}) {
    if (typeof path !== 'string' || !path) return;
    toggle(true, { preview: false });
    if (!scope) return;
    if (isMobileLayout()) showTree(false);
    path = normalizeFilePath(path, scope);
    mode = mode === 'diff' ? 'diff' : 'source';
    saveActiveView();
    let tab = session.tabs.find(item => item.path === path);
    if (!tab) {
      tab = { id: `file-tab-${++nextTabId}`, path, mode, preview, views: {} };
      const temporary = preview ? session.tabs.findIndex(item => item.preview) : -1;
      if (temporary >= 0) session.tabs.splice(temporary, 1, tab);
      else session.tabs.push(tab);
    }
    if (!preview) tab.preview = false;
    const sameView = active === tab && tab.mode === mode && (loaded?.tab === tab || previewController && !previewController.signal.aborted);
    active = tab; tab.mode = mode; session.activeId = tab.id;
    const tabView = view();
    if (line !== undefined) {
      tabView.line = Number.isInteger(line) && line > 0 ? line : null;
      tabView.lineStart = tabView.line ? Math.floor((tabView.line - 1) / PAGE_LINES) * PAGE_LINES : 0;
      tabView.scrollTop = 0; tabView.scrollLeft = 0;
      if (tabView.line) tabView.markdown = false;
    }
    rememberFile(path); renderTabs(); persistSession();
    if (sameView && line === undefined && !keepScroll) return;
    return loadActive({ focusLine: Boolean(tabView.line && line !== undefined), save: false });
  }

  function openGoal() {
    toggle(true, { preview: false });
    if (!session || !scope) return;
    let tab = session.tabs.find(item => item.kind === 'goal');
    if (!tab) { tab = { id: `file-tab-${++nextTabId}`, kind: 'goal', mode: 'goal', preview: false, views: {} }; session.tabs.push(tab); }
    showTree(false); activateTab(tab);
    $('goal-editor-text').focus({ preventScroll: true });
  }

  function openPlan(key, text, { cwd } = {}) {
    if (isPlanOpen(key)) {
      closeTabs([active], { remember: false });
      if (!session.tabs.length) toggle(false);
      return;
    }
    toggle(true, { preview: false });
    if (!session || !scope) return;
    let tab = session.tabs.find(item => item.kind === 'plan' && item.planKey === key);
    if (!tab) {
      tab = { id: `file-tab-${++nextTabId}`, kind: 'plan', planKey: key, text, cwd, mode: 'plan', preview: false, views: {}, codeActions: [] };
      session.tabs.push(tab);
    } else updatePlan(key, text);
    showTree(false); activateTab(tab);
  }

  function updatePlan(key, text) {
    const tab = session?.tabs.find(item => item.kind === 'plan' && item.planKey === key);
    if (!tab || tab.text === text) return;
    tab.text = text;
    if (loaded?.tab === tab && open()) renderMarkdown($('file-content'), text, { cwd: tab.cwd || scope }, { actions: tab.codeActions });
  }

  function openAgent({ id, name = 'Agent', sourceTurnId }) {
    if (!context().threadId || !validAgentId(id)) return;
    toggle(true, { preview: false });
    if (!session || !scope) return;
    let tab = session.tabs.find(item => item.kind === 'agent' && item.agentId === id);
    if (!tab) {
      tab = { id: `file-tab-${++nextTabId}`, kind: 'agent', agentId: id, name, sourceTurnId,
        mode: 'agent', preview: false, views: {} };
      session.tabs.push(tab);
    }
    showTree(false); return activateTab(tab);
  }

  function updateAgent(id, name) {
    const tab = session?.tabs.find(tab => tab.kind === 'agent' && tab.agentId === id);
    if (!tab || !name || tab.name === name) return;
    tab.name = name; renderTabs(); persistSession();
  }

  function closeAgent(id) {
    const tab = session?.tabs.find(tab => tab.kind === 'agent' && tab.agentId === id);
    if (tab) { closeTabs([tab], { remember: false }); if (!session.tabs.length) toggle(false); }
  }

  function closeGoal() {
    const tab = session?.tabs.find(item => item.kind === 'goal');
    if (tab) { closeTabs([tab], { remember: false }); if (!session.tabs.length) toggle(false); }
  }

  function closeTabs(tabs, { remember = true } = {}) {
    if (!session || !tabs.length) return;
    closeTabMenu(); saveActiveView();
    const index = session.tabs.indexOf(active), closingActive = tabs.includes(active);
    for (const tab of tabs) {
      if (!session.tabs.includes(tab)) continue;
      if (tab.kind === 'agent') onAgentClose({ parentId: scopeKey.split('\0')[0], id: tab.agentId });
      if (remember && !tab.kind) session.closed.push({ ...tab, views: Object.fromEntries(Object.entries(tab.views).map(([mode, state]) => [mode, { ...state }])) });
      for (const actions of tab.codeActions || []) { actions.update(null); actions.highlight?.dispose(); }
    }
    session.closed = session.closed.slice(-20);
    session.tabs = session.tabs.filter(tab => !tabs.includes(tab));
    if (closingActive) {
      previewController?.abort(); previewVersion++; loaded = null; lines = [];
      active = session.tabs[Math.min(index, session.tabs.length - 1)] || null;
      session.activeId = active?.id || null;
      if (active) { rememberFile(active.path); loadActive(); }
      else resetPreview();
    }
    renderTabs(); persistSession();
    if (!session.tabs.length && tabs.some(tab => tab.kind === 'agent')) toggle(false);
  }

  function closeActive() { if (active) closeTabs([active]); }
  function closeOthers() { if (active) closeTabs(session.tabs.filter(tab => tab !== active)); }
  function closeRight() { if (active) closeTabs(session.tabs.slice(session.tabs.indexOf(active) + 1)); }
  function pinActive() { if (active) { active.preview = false; renderTabs(); persistSession(); } }

  async function reopenClosed() {
    toggle(true, { preview: false });
    const closed = session?.closed.pop();
    if (!closed) return;
    let tab = session.tabs.find(item => item.path === closed.path);
    if (!tab) { tab = { ...closed, id: `file-tab-${++nextTabId}`, preview: false }; session.tabs.push(tab); }
    tab.preview = false; persistSession();
    return activateTab(tab);
  }

  function carry(sourceKey, threadId, { move = false, cwd } = {}) {
    if (!sourceKey?.startsWith('project:') || !threadId) return;
    const sourceCwd = sourceKey.slice('project:'.length), targetCwd = cwd || sourceCwd;
    if (!sourceCwd || !targetCwd) return;
    const sourceScope = keyFor(null, sourceCwd), targetScope = keyFor(threadId, targetCwd);
    const source = getSession(sourceScope, sourceCwd), target = getSession(targetScope, targetCwd);
    if (source === target || !source.tabs.length) return;
    if (source === session) saveActiveView();
    const carried = new Map();
    let hasPreview = target.tabs.some(tab => tab.preview);
    for (const tab of source.tabs) {
      if (tab.kind) continue;
      const path = normalizeFilePath(tab.path, targetCwd);
      const existing = target.tabs.find(item => item.path === path);
      if (existing) { carried.set(tab.id, existing); continue; }
      if (tab.preview && hasPreview) continue;
      const copy = { ...tab, id: `file-tab-${++nextTabId}`, path, views: structuredClone(tab.views) };
      target.tabs.push(copy); carried.set(tab.id, copy); hasPreview ||= copy.preview;
    }
    target.activeId ||= carried.get(source.activeId)?.id || target.tabs[0]?.id || null;
    target.paneOpen ??= source.paneOpen ?? (source === session && open());
    target.recent = [...new Set([...target.recent, ...source.recent.map(path => normalizeFilePath(path, targetCwd))])].slice(0, 10);
    persistSession(target, targetScope);
    if (move) {
      source.tabs = []; source.activeId = null; source.closed = []; source.recent = []; source.paneOpen = false;
      persistSession(source, sourceScope);
      if (source === session) {
        cancel(); active = null; loaded = null; lines = []; resetPreview(); renderTabs(); setPaneOpen(false);
      }
    }
    if (target === session) {
      active = target.tabs.find(tab => tab.id === target.activeId) || null;
      if (isMobileLayout()) showTree(!active);
      renderTabs();
      if (open() && active && loaded?.tab !== active) loadActive();
    }
  }

  function recentFiles() {
    syncContext();
    return (session?.recent || []).map(path => ({ path, name: path.split('/').at(-1) }));
  }

  function decorateMarkdown(fragment, existingElement, fileContext, { managed = false } = {}) {
    const cwd = fileContext?.cwd || currentCwd();
    const parent = fileContext?.path?.includes('/') ? fileContext.path.slice(0, fileContext.path.lastIndexOf('/')) : '';
    const qualify = path => {
      const qualified = parent && !path.startsWith('/') ? `${parent}/${path}` : path;
      return cwd && cwd !== currentCwd() && !qualified.startsWith('/') ? `${cwd}/${qualified}` : qualified;
    };
    const existingImages = managed ? [] : [...(existingElement?.querySelectorAll('a[data-file-image]') || [])];
    for (const image of fragment.querySelectorAll('img')) {
      image.removeAttribute('srcset'); image.removeAttribute('sizes');
      const source = image.getAttribute('src') || '';
      const reference = localFileReference(source);
      if (reference && cwd) {
        reference.path = qualify(reference.path);
        const imageUrl = `/api/workspace/file?${new URLSearchParams({ cwd, path: reference.path, raw: '1' })}`;
        const reused = existingImages.find(anchor => anchor.dataset.fileImage === imageUrl && anchor.dataset.imageAlt === image.alt);
        if (reused) { existingImages.splice(existingImages.indexOf(reused), 1); image.replaceWith(reused); continue; }
        image.src = imageUrl;
        image.loading = 'lazy'; image.className = 'message-local-image';
        const anchor = node('a'); anchor.setAttribute('href', reference.path); anchor.title = '查看图片';
        anchor.dataset.fileImage = imageUrl; anchor.dataset.imageAlt = image.alt;
        anchor.dataset.qualifiedFile = 'true';
        image.replaceWith(anchor); anchor.append(image);
        if (!managed) image.addEventListener('error', () => image.replaceWith(node('span', 'image-unavailable', image.alt || '图片暂不可用，点击查看')));
      } else if (!/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(source)) {
        const anchor = node('a', 'image-link', image.alt || '查看图片');
        if (/^https?:\/\//i.test(source)) anchor.href = source;
        image.replaceWith(anchor);
      }
    }
    for (const anchor of fragment.querySelectorAll('a')) {
      const reference = localFileReference(anchor.getAttribute('href'));
      if (reference) {
        anchor.dataset.localFile = anchor.dataset.qualifiedFile ? reference.path : qualify(reference.path);
        if (reference.line) anchor.dataset.fileLine = String(reference.line);
        anchor.removeAttribute('target');
      } else { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; }
    }
  }

  $('toggle-files').addEventListener('click', () => toggle());
  $('close-files').addEventListener('click', () => toggle(false));
  $('files-backdrop').addEventListener('click', () => toggle(false));
  $('toggle-file-tree').addEventListener('click', () => showTree($('files-pane').classList.contains('tree-hidden')));
  $('refresh-files').addEventListener('click', refresh);
  $('changes-retry').addEventListener('click', refreshChanges);
  $('file-retry').addEventListener('click', () => loadActive());
  $('file-source').addEventListener('click', () => active && openFile(active.path, { mode: 'source' }));
  $('file-diff').addEventListener('click', () => active && openFile(active.path, { mode: 'diff' }));
  $('file-markdown').addEventListener('click', () => {
    if (!loaded) return;
    loaded.markdown = !loaded.markdown; view().markdown = loaded.markdown;
    if (loaded.markdown) view().line = null;
    displayFile(); $('file-scroll').scrollTop = 0;
  });
  $('file-diff-layout').addEventListener('change', () => {
    if (loaded?.mode !== 'diff') return;
    const position = captureDiffPosition();
    const layout = $('file-diff-layout').value;
    view().layout = ['unified', 'split'].includes(layout) ? layout : 'auto';
    renderDiff({ position });
  });
  $('file-wrap').addEventListener('click', () => {
    if (!loaded) return;
    const position = loaded.mode === 'diff' ? captureDiffPosition() : null;
    view().wrap = !view().wrap; displayFile({ diffPosition: position });
  });
  $('file-options').addEventListener('click', () => optionsOpen ? closeOptionsMenu() : showOptionsMenu());
  $('file-options-menu').addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Tab') { closeOptionsMenu(); return; }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault(); $('file-options-menu').querySelector('button:not(:disabled)')?.focus();
    }
  });
  $('file-ignore-whitespace').addEventListener('click', () => {
    if ($('file-ignore-whitespace').disabled) return;
    ignoreWhitespace = !ignoreWhitespace;
    try { localStorage.setItem('agents:hide-diff-whitespace', String(ignoreWhitespace)); } catch { /* Keep the current preference in memory. */ }
    closeOptionsMenu(); loadActive();
  });
  function resizeTreeFromPointer(event) {
    if (!treeDrag || event.pointerId !== treeDrag.pointerId) return;
    const requested = treeDrag.width + treeDrag.x - event.clientX;
    if (requested < 100) { finishTreeResize(true); showTree(false); return; }
    const { min, max } = treeLimits();
    treeWidth = Math.max(min, Math.min(max, requested)); applyTreeWidth();
  }
  $('file-tree-resize').addEventListener('pointerdown', event => {
    if (event.button !== 0 || isMobileLayout() || $('files-pane').classList.contains('tree-hidden')) return;
    event.preventDefault(); finishTreeResize(false);
    treeDrag = { pointerId: event.pointerId, x: event.clientX, width: applyTreeWidth(), preference: treeWidth };
    $('file-tree-resize').setPointerCapture(event.pointerId); $('file-tree-resize').focus();
    document.body.classList.add('resizing-files');
  });
  $('file-tree-resize').addEventListener('pointermove', resizeTreeFromPointer);
  $('file-tree-resize').addEventListener('pointerup', event => { if (event.pointerId === treeDrag?.pointerId) { resizeTreeFromPointer(event); finishTreeResize(true); } });
  $('file-tree-resize').addEventListener('pointercancel', event => { if (event.pointerId === treeDrag?.pointerId) finishTreeResize(true); });
  $('file-tree-resize').addEventListener('lostpointercapture', event => { if (event.pointerId === treeDrag?.pointerId) finishTreeResize(true); });
  $('file-tree-resize').addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape' && treeDrag) { event.preventDefault(); finishTreeResize(false); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || isMobileLayout()) return;
    event.preventDefault(); finishTreeResize(false);
    const { min, max } = treeLimits();
    treeWidth = event.key === 'Home' ? min : event.key === 'End' ? max : Math.max(min, Math.min(max, applyTreeWidth() + (event.key === 'ArrowLeft' ? 15 : -15)));
    applyTreeWidth(); persistTreeWidth();
  });
  const resizeObserver = new ResizeObserver(() => {
    if (isMobileLayout()) finishTreeResize(true);
    applyTreeWidth();
    if ($('file-scroll').clientWidth > 0 && loaded?.mode === 'diff' && view()?.layout === 'auto' && loaded.diffLayout !== effectiveDiffLayout()) renderDiff({ position: captureDiffPosition() });
  });
  resizeObserver.observe($('file-scroll'));
  resizeObserver.observe($('files-body'));
  window.addEventListener('resize', () => { positionMenu?.(); positionSelection(); });
  for (const event of ['resize', 'scroll']) window.visualViewport?.addEventListener(event, () => { positionMenu?.(); positionSelection(); });
  document.addEventListener('selectionchange', captureSelection);
  $('file-content').addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('.source-line')) return;
    selectingSource = true; closeSelection();
  });
  document.addEventListener('pointerup', () => {
    if (!selectingSource) return;
    selectingSource = false; captureSelection();
  });
  document.addEventListener('pointercancel', () => {
    if (selectingSource) { selectingSource = false; closeSelection(); }
  });
  $('file-scroll').addEventListener('scroll', positionSelection);
  $('file-add-selection').addEventListener('pointerdown', event => event.preventDefault());
  $('file-add-selection').addEventListener('click', () => {
    const captured = selectedSource;
    closeSelection();
    if (captured && captured.key === currentKey() && captured.loaded === loaded && context().active !== false && context().canAddSelectedText) onAddSelectedText?.(captured.value);
  });
  $('file-prev').addEventListener('click', () => { view().line = null; lineStart = Math.max(0, lineStart - PAGE_LINES); renderLines(); $('file-scroll').scrollTop = 0; });
  $('file-next').addEventListener('click', () => { view().line = null; lineStart += PAGE_LINES; renderLines(); $('file-scroll').scrollTop = 0; });
  $('file-tab-menu').addEventListener('click', () => { if (menuOpen && menuOrigin === $('file-tab-menu')) closeTabMenu(); else showTabMenu(); });
  $('file-tabs').addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || !event.target.closest('[role="tab"]')) return;
    const index = session.tabs.findIndex(tab => tab.id === event.target.closest('[role="tab"]').dataset.tabId);
    let tab;
    if (event.key === 'Enter' || event.key === ' ') tab = session.tabs[index];
    else if (event.key === 'ArrowLeft') tab = session.tabs[(index + session.tabs.length - 1) % session.tabs.length];
    else if (event.key === 'ArrowRight') tab = session.tabs[(index + 1) % session.tabs.length];
    else if (event.key === 'Home') tab = session.tabs[0];
    else if (event.key === 'End') tab = session.tabs.at(-1);
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault(); closeTabs([session.tabs[index]]); $(active?.id)?.focus(); return;
    }
    if (tab) { event.preventDefault(); activateTab(tab); $(tab.id)?.focus(); }
  });
  $('file-tab-actions').addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Tab') { const origin = menuOrigin; closeTabMenu(); origin?.focus(); return; }
    const buttons = [...$('file-tab-actions').querySelectorAll('button:not(:disabled)')];
    const index = buttons.indexOf(event.target);
    let button;
    if (event.key === 'ArrowDown') button = buttons[(index + 1) % buttons.length];
    else if (event.key === 'ArrowUp') button = buttons[(index + buttons.length - 1) % buttons.length];
    else if (event.key === 'Home') button = buttons[0];
    else if (event.key === 'End') button = buttons.at(-1);
    if (button) { event.preventDefault(); button.focus(); }
  });
  $('copy-file-path').addEventListener('click', async () => {
    if (!active || active.kind) return;
    await copyPath(active.path);
  });
  document.addEventListener('click', event => {
    if (optionsOpen && !$('file-options-menu').contains(event.target) && !$('file-options').contains(event.target)) closeOptionsMenu();
    if (menuOpen && !$('file-tab-actions').contains(event.target) && !menuOrigin?.contains(event.target)) closeTabMenu();
    const anchor = event.target.closest('a[data-local-file]');
    if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); openFile(anchor.dataset.localFile, { line: Number(anchor.dataset.fileLine) || null });
  });
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || context().active === false || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape' && selectedSource) { event.preventDefault(); closeSelection(); $('file-scroll').focus(); return; }
    if (event.key === 'Escape' && menuOpen) { event.preventDefault(); const origin = menuOrigin; closeTabMenu(); (origin?.isConnected ? origin : $('file-tab-menu')).focus(); return; }
    if (event.key === 'Escape' && optionsOpen) { event.preventDefault(); closeOptionsMenu(); $('file-options').focus(); return; }
    if (event.key === 'Escape' && open()) { event.preventDefault(); toggle(false); return; }
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'agents:hide-diff-whitespace' && event.key !== null) return;
    const next = event.key === null ? false : event.newValue === 'true';
    if (next === ignoreWhitespace) return;
    ignoreWhitespace = next; closeOptionsMenu();
    if (open() && active?.mode === 'diff') loadActive();
  });

  return {
    syncContext, openFile, openGoal, closeGoal, openPlan, updatePlan, isPlanOpen, openAgent, closeAgent, updateAgent, decorateMarkdown, toggle, recentFiles, reopenClosed, carry,
    closeMenus() { closeTabMenu(); closeOptionsMenu(); closeSelection(); },
    closeActive, closeOthers, closeRight, pinActive,
    toggleTree() { const wasOpen = open(); toggle(true, { preview: false }); showTree(!wasOpen || $('files-pane').classList.contains('tree-hidden')); },
    hasActiveTab: () => Boolean(active), canReopen: () => Boolean(session?.closed.length),
    handleEvent(message) {
      if (!open() || message.params?.threadId !== context().threadId) return;
      if (message.method === 'turn/completed' || message.method === 'item/completed' && message.params?.item?.type === 'fileChange') {
        clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { refreshChanges(); if (active?.mode === 'diff') loadActive(); }, 200);
      }
    },
  };
}
