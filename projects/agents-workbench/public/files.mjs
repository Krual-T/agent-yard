const PAGE_LINES = 1000;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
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

export function createFileBrowser({ $, api, context, renderMarkdown, showNotice }) {
  let scope = '';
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
  const directoryControllers = new Set();
  const directoryRequests = new WeakMap();

  const currentCwd = () => context().cwd || '';
  const query = path => new URLSearchParams({ cwd: scope, path });
  const open = () => !$('files-pane').hidden;

  function cancel() {
    previewController?.abort(); changesController?.abort();
    for (const controller of directoryControllers) controller.abort();
    directoryControllers.clear(); clearTimeout(refreshTimer);
    scopeVersion++; previewVersion++; changesVersion++;
  }

  function syncContext() {
    const cwd = currentCwd();
    $('toggle-files').disabled = !cwd;
    if (cwd === scope) return;
    cancel(); scope = cwd; active = null; loaded = null;
    if (innerWidth <= 700) showTree(true);
    try { expanded = new Set(JSON.parse(localStorage.getItem(`agents:file-tree:${scope}`) || '[]')); } catch { expanded = new Set(); }
    $('files-root').textContent = scope.split('/').filter(Boolean).at(-1) || scope || '文件';
    $('files-root').title = scope;
    resetPreview();
    $('all-file-tree').replaceChildren(); $('changed-file-list').replaceChildren();
    $('changed-files').hidden = true;
    if (open() && scope) refresh();
  }

  function toggle(value = !open(), { preview = true } = {}) {
    if (!value) {
      cancel(); $('files-pane').hidden = true; $('files-backdrop').hidden = true;
      document.body.classList.remove('files-open'); $('toggle-files').setAttribute('aria-expanded', 'false');
      $('toggle-files').focus(); return;
    }
    const wasOpen = open();
    syncContext(); if (!scope) return;
    $('files-pane').hidden = false; $('files-backdrop').hidden = false;
    document.body.classList.add('files-open'); $('toggle-files').setAttribute('aria-expanded', 'true');
    if (!wasOpen) {
      refresh({ preview });
      if (innerWidth <= 700 && !active) showTree(true);
      $('close-files').focus();
    }
  }

  function showTree(value) {
    $('files-pane').classList.toggle('tree-hidden', !value);
    $('toggle-file-tree').setAttribute('aria-expanded', String(value));
  }

  function resetPreview() {
    $('file-title').textContent = '文件'; $('file-title').title = '';
    $('file-state').textContent = '选择文件查看内容或差异。';
    $('file-content').replaceChildren();
    for (const id of ['file-retry', 'file-truncation', 'file-pages', 'file-markdown', 'file-source', 'file-diff', 'copy-file-path']) $(id).hidden = true;
  }

  function treePreference() {
    try { localStorage.setItem(`agents:file-tree:${scope}`, JSON.stringify([...expanded])); } catch { /* Browsing works without storage. */ }
  }

  function fileButton(entry, mode = 'source') {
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
    return button;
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
        if (entry.type !== 'directory') { container.append(fileButton(entry)); continue; }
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
      $('changed-file-list').replaceChildren(...entries.map(entry => fileButton(entry, 'diff')));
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
    for (const controller of directoryControllers) controller.abort();
    directoryControllers.clear();
    loadDirectory('', $('all-file-tree')); refreshChanges();
    if (preview && active) openFile(active.path, { ...active, keepScroll: true });
  }

  function renderLines() {
    const end = Math.min(lines.length, lineStart + PAGE_LINES);
    const fragment = document.createDocumentFragment();
    for (let index = lineStart; index < end; index++) {
      const text = lines[index];
      const row = node('div', `source-line${loaded?.mode === 'diff' ? text.startsWith('+') && !text.startsWith('+++') ? ' diff-add' : text.startsWith('-') && !text.startsWith('---') ? ' diff-remove' : text.startsWith('@@') ? ' diff-hunk' : '' : ''}`);
      row.dataset.line = String(index + 1);
      row.classList.toggle('highlight-line', loaded?.mode !== 'diff' && active?.line === index + 1);
      const number = node('span', 'source-line-number', String(index + 1)); number.setAttribute('aria-hidden', 'true');
      row.append(number, node('span', 'source-line-text', text || ' ')); fragment.append(row);
    }
    $('file-content').className = 'file-code'; $('file-content').replaceChildren(fragment);
    $('file-pages').hidden = lines.length <= PAGE_LINES;
    $('file-line-range').textContent = `${lineStart + 1}–${end} / ${lines.length} 行`;
    $('file-prev').disabled = lineStart === 0; $('file-next').disabled = end === lines.length;
    if (active?.line) $('file-content').querySelector('.highlight-line')?.scrollIntoView({ block: 'center' });
  }

  function displayFile() {
    if (!loaded) return;
    $('file-state').textContent = '';
    $('file-content').className = '';
    $('file-pages').hidden = true;
    const { result, mode } = loaded;
    const markdown = mode === 'source' && /\.(md|markdown)$/i.test(result.path || active.path) && !active.line;
    $('file-markdown').hidden = !markdown;
    $('file-markdown').textContent = loaded.markdown ? '查看源码' : '预览 Markdown';
    $('file-content').replaceChildren();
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
    } else renderLines();
    $('file-truncation').hidden = !result.truncated;
    $('file-truncation').textContent = '内容较大，预览已截断。完整内容保留在项目文件中。';
    if (mode === 'diff' && !result.text && !result.binary && !result.truncated) $('file-state').textContent = '此文件相对 HEAD 没有变更。';
  }

  async function openFile(path, { mode = 'source', line = null, keepScroll = false } = {}) {
    toggle(true, { preview: false });
    if (!scope) return;
    if (innerWidth <= 700) showTree(false);
    previewController?.abort();
    const controller = new AbortController(); previewController = controller;
    const version = ++previewVersion, rootVersion = scopeVersion;
    const scrollTop = keepScroll ? $('file-scroll').scrollTop : 0;
    active = { path, mode, line };
    resetPreview(); $('file-state').textContent = mode === 'diff' ? '正在读取差异…' : '正在读取文件…';
    $('file-title').textContent = path.split('/').at(-1); $('file-title').title = path;
    for (const id of ['file-source', 'file-diff', 'copy-file-path']) $(id).hidden = false;
    $('file-source').setAttribute('aria-pressed', String(mode === 'source')); $('file-diff').setAttribute('aria-pressed', String(mode === 'diff'));
    try {
      const result = await api(`/api/workspace/${mode === 'diff' ? 'diff' : 'file'}?${query(path)}`, { signal: controller.signal });
      if (controller.signal.aborted || version !== previewVersion || rootVersion !== scopeVersion) return;
      loaded = { result, mode, markdown: !line };
      active.path = result.path || path;
      $('file-title').title = active.path;
      lines = (result.text || '').split('\n');
      lineStart = Math.max(0, Math.floor((Math.min(line || 1, lines.length) - 1) / PAGE_LINES) * PAGE_LINES);
      displayFile();
      if (!line) $('file-scroll').scrollTop = scrollTop;
    } catch (error) {
      if (controller.signal.aborted || version !== previewVersion || rootVersion !== scopeVersion) return;
      loaded = null; $('file-state').textContent = error.message; $('file-retry').hidden = false;
    }
  }

  function decorateMarkdown(fragment, existingElement, fileContext) {
    const cwd = fileContext?.cwd || currentCwd();
    const parent = fileContext?.path?.includes('/') ? fileContext.path.slice(0, fileContext.path.lastIndexOf('/')) : '';
    const qualify = path => parent && !path.startsWith('/') ? `${parent}/${path}` : path;
    const existingImages = [...(existingElement?.querySelectorAll('a[data-file-image]') || [])];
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
        image.addEventListener('error', () => image.replaceWith(node('span', 'image-unavailable', image.alt || '图片暂不可用，点击查看')));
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
  $('file-retry').addEventListener('click', () => active && openFile(active.path, active));
  $('file-source').addEventListener('click', () => active && openFile(active.path, { mode: 'source' }));
  $('file-diff').addEventListener('click', () => active && openFile(active.path, { mode: 'diff' }));
  $('file-markdown').addEventListener('click', () => { if (loaded) { loaded.markdown = !loaded.markdown; displayFile(); } });
  $('file-prev').addEventListener('click', () => { lineStart = Math.max(0, lineStart - PAGE_LINES); renderLines(); $('file-scroll').scrollTop = 0; });
  $('file-next').addEventListener('click', () => { lineStart += PAGE_LINES; renderLines(); $('file-scroll').scrollTop = 0; });
  $('copy-file-path').addEventListener('click', async () => {
    if (!active) return;
    try { await navigator.clipboard.writeText(active.path.startsWith('/') ? active.path : `${scope}/${active.path}`); showNotice('已复制文件路径。'); }
    catch { showNotice('未能访问剪贴板，请允许浏览器访问剪贴板后重试。'); }
  });
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[data-local-file]');
    if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); openFile(anchor.dataset.localFile, { line: Number(anchor.dataset.fileLine) || null });
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open() && !document.querySelector('dialog[open]')) { event.preventDefault(); toggle(false); }
  });

  return {
    syncContext, openFile, decorateMarkdown,
    handleEvent(message) {
      if (!open() || message.params?.threadId !== context().threadId) return;
      if (message.method === 'turn/completed' || message.method === 'item/completed' && message.params?.item?.type === 'fileChange') {
        clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { refreshChanges(); if (active?.mode === 'diff') openFile(active.path, { ...active, keepScroll: true }); }, 200);
      }
    },
  };
}
