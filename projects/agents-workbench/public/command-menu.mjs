function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function match(query, value) {
  const text = String(value || '').normalize('NFKC').toLowerCase();
  const exact = text.indexOf(query);
  if (exact >= 0) return 1000 - exact - text.length / 100;
  let position = -1, gaps = 0;
  for (const letter of query) {
    const next = text.indexOf(letter, position + 1);
    if (next < 0) return -1;
    gaps += next - position - 1; position = next;
  }
  return 100 - gaps - text.length / 100;
}

export function matchingCommands(commands, value) {
  const query = value.normalize('NFKC').trim().toLowerCase();
  if (!query) return commands;
  return commands.map((command, index) => ({ command, index,
    score: Math.max(...[command.title, command.description, ...(command.keywords || [])].map(text => match(query, text))) }))
    .filter(entry => entry.score >= 0).sort((a, b) => b.score - a.score || a.index - b.index).map(entry => entry.command);
}

export function createCommandMenu({ $, api, context, commands, recentFiles, openThread, openFile, showNotice }) {
  let mode = 'root', rows = [], selected = -1, selectedKey, query = '';
  let controller, timer, version = 0, composing = false, scope = '';
  let remoteThreads = [], files = [], loading = false, error = '';
  const keyFor = () => `${context().threadId || ''}\0${context().cwd || ''}`;
  const isOpen = () => $('command-dialog').open;
  const currentCommands = () => matchingCommands(commands(), query);

  function cancel() { clearTimeout(timer); controller?.abort(); controller = null; version++; }

  function recentThreads() {
    return [...context().threads].filter(thread => !thread.archived)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 7);
  }

  function choose(index, { scroll = true } = {}) {
    if (index < 0 || index >= rows.length || rows[index].disabled) return;
    selected = index; selectedKey = rows[index].key;
    for (const [position, row] of rows.entries()) row.element.setAttribute('aria-selected', String(position === index));
    $('command-query').setAttribute('aria-activedescendant', rows[index].element.id);
    if (scroll) rows[index].element.scrollIntoView({ block: 'nearest' });
  }

  async function execute(row) {
    if (!row || row.disabled) return;
    if (row.kind === 'file' && scope !== keyFor()) { syncContext(); return; }
    const command = row.kind === 'command' ? commands().find(command => command.id === row.value.id) : null;
    if (command && command.enabled === false) { render(); return; }
    $('command-dialog').close();
    try {
      if (row.kind === 'thread') await openThread(row.value);
      else if (row.kind === 'file') await openFile(row.value.path);
      else await command?.run();
    } catch (cause) { showNotice(`${row.title}失败：${cause.message}`); }
  }

  function render() {
    if (!isOpen()) return;
    const groups = [];
    if (mode === 'root') {
      const matched = currentCommands();
      for (const group of [...new Set(matched.map(command => command.group || '操作'))]) {
        groups.push({ title: group, rows: matched.filter(command => (command.group || '操作') === group).map(command => ({
          kind: 'command', key: `command:${command.id}`, title: command.title, description: command.description,
          shortcut: command.shortcut, disabled: command.enabled === false, value: command,
        })) });
      }
    }
    if (mode !== 'files') {
      const threads = query ? remoteThreads : recentThreads();
      if (threads.length) groups.unshift({ title: query ? '对话' : '最近对话', rows: threads.map(thread => ({
        kind: 'thread', key: `thread:${thread.id}`, title: thread.name || thread.preview || '新对话', description: thread.cwd, value: thread,
      })) });
    } else {
      const candidates = query ? files : (recentFiles?.() || []).slice(0, 10);
      if (candidates.length) groups.push({ title: query ? '文件' : '最近文件', rows: candidates.map(file => ({
        kind: 'file', key: `file:${file.path}`, title: file.name || file.path.split('/').at(-1), description: file.path, value: file,
      })) });
    }
    rows = [];
    const fragment = document.createDocumentFragment();
    for (const group of groups) {
      const container = node('div', 'command-group'); container.setAttribute('role', 'group'); container.setAttribute('aria-label', group.title);
      container.append(node('div', 'command-group-label', group.title));
      for (const row of group.rows) {
        const index = rows.length;
        const button = node('button', 'command-result'); button.type = 'button'; button.tabIndex = -1;
        button.id = `command-result-${index}`; button.dataset.commandKey = row.key;
        button.setAttribute('role', 'option'); button.setAttribute('aria-selected', 'false');
        button.disabled = Boolean(row.disabled); button.setAttribute('aria-disabled', String(Boolean(row.disabled)));
        const symbol = node('span', `command-result-icon ${row.kind}`, row.kind === 'thread' ? '◌' : row.kind === 'file' ? '▤' : '›'); symbol.setAttribute('aria-hidden', 'true');
        const content = node('span', 'command-result-copy'); content.append(node('span', 'command-result-title', row.title));
        if (row.description) { const detail = node('span', 'command-result-detail', row.description); detail.title = row.description; content.append(detail); }
        button.append(symbol, content); if (row.shortcut) button.append(node('kbd', '', row.shortcut));
        row.element = button; row.group = group.title; rows.push(row);
        button.addEventListener('pointermove', () => choose(index, { scroll: false }));
        button.addEventListener('mousedown', event => event.preventDefault());
        button.addEventListener('click', () => execute(row)); container.append(button);
      }
      fragment.append(container);
    }
    if (!rows.length) fragment.append(node('div', 'command-empty', loading ? '正在查找…' : error ? '读取失败，请重试' : mode === 'files' && !query ? '输入文件名，查找当前项目中的文件' : query ? '没有找到匹配项' : '还没有对话'));
    $('command-results').replaceChildren(fragment);
    $('command-error').hidden = !error; $('command-error').textContent = error;
    $('command-retry').hidden = !error; $('command-state').textContent = loading ? '正在查找…' : mode === 'files' ? context().cwd || '请先选择项目' : '';
    $('command-query').setAttribute('aria-expanded', 'true'); $('command-query').removeAttribute('aria-activedescendant');
    selected = -1;
    const preserved = rows.findIndex(row => row.key === selectedKey && !row.disabled);
    choose(preserved >= 0 ? preserved : rows.findIndex(row => !row.disabled), { scroll: false });
  }

  async function search() {
    clearTimeout(timer);
    if (!isOpen() || !query || mode === 'root' && [...query].length < 2) { loading = false; render(); return; }
    controller?.abort(); const request = new AbortController(); controller = request;
    const generation = ++version, currentScope = keyFor(), currentMode = mode, text = query;
    const current = () => !request.signal.aborted && generation === version && isOpen() && currentScope === keyFor() && currentMode === mode && text === query;
    loading = true; error = ''; render();
    try {
      if (mode === 'files' && !context().cwd) throw new Error('请先选择项目。');
      const path = mode === 'files' ? `/api/workspace/search?${new URLSearchParams({ cwd: context().cwd, query: text })}`
        : `/api/threads?${new URLSearchParams({ search: text, limit: '9', sort: 'updated_at' })}`;
      const result = await api(path, { signal: request.signal });
      if (!current()) return;
      if (result.error) throw new Error(typeof result.error === 'string' ? result.error : result.error.message);
      if (mode === 'files') files = result.files || [];
      else remoteThreads = (result.threads || []).filter(thread => !thread.archived).slice(0, 9);
    } catch (cause) {
      if (!current()) return;
      error = cause.message;
    } finally { if (current()) { loading = false; render(); } }
  }

  function setMode(next, { reset = false } = {}) {
    cancel(); mode = ['chats', 'files'].includes(next) ? next : 'root'; scope = keyFor();
    if (reset) $('command-query').value = '';
    query = $('command-query').value.trim(); remoteThreads = []; files = []; error = ''; selectedKey = null;
    loading = Boolean(query && (mode !== 'root' || [...query].length >= 2));
    for (const button of $('command-modes').querySelectorAll('[data-command-mode]')) button.setAttribute('aria-selected', String(button.dataset.commandMode === mode));
    $('command-query').placeholder = mode === 'files' ? '按文件名查找…' : mode === 'chats' ? '搜索对话…' : '搜索操作或对话…';
    render(); $('command-query').focus(); if (loading) search();
  }

  function open(next = 'root') {
    if (!isOpen() && document.querySelector('dialog[open]')) return;
    if (!isOpen()) $('command-dialog').showModal();
    setMode(next, { reset: true });
  }

  function syncContext() {
    if (!isOpen()) return;
    if (scope !== keyFor()) setMode(mode);
    else render();
  }

  $('open-commands').addEventListener('click', () => open());
  $('close-commands').addEventListener('click', () => $('command-dialog').close());
  $('command-dialog').addEventListener('close', () => { if (isOpen()) return; cancel(); loading = false; rows = []; $('command-query').setAttribute('aria-expanded', 'false'); });
  $('command-dialog').addEventListener('cancel', event => { if (composing) event.preventDefault(); });
  for (const button of $('command-modes').querySelectorAll('[data-command-mode]')) button.addEventListener('click', () => setMode(button.dataset.commandMode));
  $('command-query').addEventListener('compositionstart', () => { composing = true; cancel(); });
  $('command-query').addEventListener('compositionend', () => { composing = false; input(); });
  function input() {
    cancel(); query = $('command-query').value.trim(); selectedKey = null; remoteThreads = []; files = []; error = '';
    loading = Boolean(query && (mode !== 'root' || [...query].length >= 2)); render();
    if (loading && !composing) timer = setTimeout(search, 150);
  }
  $('command-query').addEventListener('input', input);
  $('command-retry').addEventListener('click', search);
  $('command-query').addEventListener('keydown', event => {
    if (composing || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); $('command-dialog').close(); return; }
    const available = rows.map((row, index) => !row.disabled ? index : -1).filter(index => index >= 0);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault(); event.stopPropagation();
      if (!available.length) return;
      const position = available.indexOf(selected);
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1
        : (position + (event.key === 'ArrowUp' ? -1 : 1) + available.length) % available.length;
      choose(available[index]);
    } else if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); execute(rows[selected]); }
    else if (event.key === 'Tab' && mode === 'root' && available.length) {
      event.preventDefault(); event.stopPropagation();
      const groups = [...new Set(available.map(index => rows[index].group))];
      const current = groups.indexOf(rows[selected]?.group);
      const group = groups[(current + (event.shiftKey ? -1 : 1) + groups.length) % groups.length];
      choose(available.find(index => rows[index].group === group));
    }
  });
  return { open, syncContext };
}
