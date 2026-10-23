function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

const scopeKey = (threadId, cwd) => JSON.stringify([threadId || null, cwd || '']);
const endpoint = id => `/api/terminals/${encodeURIComponent(id)}`;
const basename = path => String(path || '').split('/').at(-1) || '终端';
const statusLabel = terminal => ({ exited: `已退出${terminal.exitCode == null ? '' : ` (${terminal.exitCode})`}`, disconnected: '已断开', failed: '启动失败', uncertain: '状态待确认', closing: '正在关闭', closed: '已关闭' })[terminal.status] || '';

export function createTerminalPanel({ $, api, context, showNotice }) {
  const panel = $('terminal-panel'), toggleButton = $('toggle-terminal');
  panel.classList.add('terminal-panel');
  panel.setAttribute('aria-label', '终端');
  const separator = node('div', 'terminal-resize');
  separator.tabIndex = 0;
  separator.setAttribute('role', 'separator');
  separator.setAttribute('aria-label', '调整终端高度');
  separator.setAttribute('aria-orientation', 'horizontal');
  const header = node('header', 'terminal-header');
  const tabs = node('div', 'terminal-tabs');
  tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '打开的终端');
  const add = node('button', 'terminal-new', '+');
  add.type = 'button'; add.title = '新建终端'; add.setAttribute('aria-label', '新建终端');
  const hide = node('button', 'terminal-hide', '⌄');
  hide.type = 'button'; hide.title = '隐藏终端（Ctrl+`）'; hide.setAttribute('aria-label', '隐藏终端');
  header.append(node('strong', 'terminal-heading', '终端'), tabs, add, hide);
  const message = node('div', 'terminal-state');
  message.setAttribute('role', 'status');
  const messageText = node('span');
  const retry = node('button', 'terminal-retry', '重试'); retry.type = 'button';
  message.append(messageText, retry);
  const body = node('div', 'terminal-body');
  panel.replaceChildren(separator, header, message, body);

  const sessions = new Map(), records = new Map();
  let session, connected = false, supported = false, visible = false, height = 250;
  let runtimePromise, fitFrame, drag;
  try { visible = localStorage.getItem('agents:terminal-open') === 'true'; height = Number(localStorage.getItem('agents:terminal-height')) || height; } catch {}
  const available = () => { const current = context(); return current.connected && current.supported && !current.loading && Boolean(current.cwd); };
  const processWritable = record => context().connected && context().supported && record.meta.status === 'running' && !record.missing && !record.closing && !record.disposed;
  const writable = record => available() && visible && record.session === session && record.id === session?.activeId && processWritable(record);
  const active = () => session?.tabs.find(record => record.id === session.activeId);

  function getSession(threadId, cwd) {
    const key = scopeKey(threadId, cwd);
    if (!sessions.has(key)) {
      let activeId;
      try { activeId = sessionStorage.getItem(`agents:terminal-active:${key}`); } catch {}
      sessions.set(key, { key, threadId: threadId || null, cwd, tabs: [], activeId, loaded: false, loading: false, creating: false, version: 0, error: '' });
    }
    return sessions.get(key);
  }

  function remember(target) {
    try { if (target.activeId) sessionStorage.setItem(`agents:terminal-active:${target.key}`, target.activeId); else sessionStorage.removeItem(`agents:terminal-active:${target.key}`); } catch {}
  }

  function canonicalSession(target, scope) {
    if (!scope || typeof scope.cwd !== 'string' || !scope.cwd || (scope.threadId || null) !== target.threadId) throw new Error('终端目录未确认');
    const key = scopeKey(scope.threadId, scope.cwd);
    const owner = sessions.get(key) || target;
    if (owner.key !== key && !owner.activeId) {
      try { owner.activeId = sessionStorage.getItem(`agents:terminal-active:${key}`); } catch {}
    }
    sessions.set(target.key, owner);
    sessions.set(key, owner);
    owner.key = key; owner.cwd = scope.cwd; owner.canonical = true;
    if (session === target) session = owner;
    return owner;
  }

  function bounds() {
    const main = panel.parentElement;
    const mainHeight = main?.getBoundingClientRect().height || window.innerHeight;
    const composerHeight = main?.querySelector('.composer-area')?.getBoundingClientRect().height || 160;
    const topHeight = main?.querySelector('.topbar')?.getBoundingClientRect().height || 60;
    const maximum = Math.max(0, Math.floor(Math.min(mainHeight * .55, mainHeight - composerHeight - topHeight - 24)));
    return { minimum: Math.min(130, maximum), maximum };
  }

  function applyHeight() {
    const { minimum, maximum } = bounds();
    const value = Math.round(Math.max(minimum, Math.min(maximum, height)));
    panel.style.setProperty('--terminal-height', `${value}px`);
    separator.setAttribute('aria-valuemin', String(minimum)); separator.setAttribute('aria-valuemax', String(maximum)); separator.setAttribute('aria-valuenow', String(value));
  }

  function setHeight(value, persist = false) {
    const { minimum, maximum } = bounds();
    height = Math.max(minimum, Math.min(maximum, value)); applyHeight(); scheduleFit();
    if (persist) try { localStorage.setItem('agents:terminal-height', String(height)); } catch {}
  }

  function theme() {
    const style = getComputedStyle(panel);
    return { background: style.getPropertyValue('--surface').trim() || '#fff', foreground: style.getPropertyValue('--text').trim() || '#252525', cursor: style.getPropertyValue('--text').trim() || '#252525', selectionBackground: style.getPropertyValue('--selected').trim() || '#e7e7e7' };
  }

  async function runtime() {
    if (!runtimePromise) {
      if (!document.getElementById('terminal-runtime-style')) {
        const link = node('link'); link.id = 'terminal-runtime-style'; link.rel = 'stylesheet'; link.href = '/vendor/xterm.css'; document.head.append(link);
      }
      runtimePromise = Promise.all([import('/vendor/xterm.mjs'), import('/vendor/addon-fit.mjs')]).catch(error => { runtimePromise = null; throw error; });
    }
    return runtimePromise;
  }

  function scheduleFit() {
    if (fitFrame !== undefined) return;
    fitFrame = requestAnimationFrame(() => {
      fitFrame = undefined;
      const record = active();
      if (!visible || !record?.term || record.mount.hidden || record.mount.clientWidth < 1 || record.mount.clientHeight < 1) return;
      record.fit.fit();
    });
  }

  function render() {
    panel.hidden = !visible;
    document.body.classList.toggle('terminal-open', visible);
    toggleButton.disabled = !context().supported || !context().cwd || context().loading;
    toggleButton.title = !context().supported ? '当前服务不支持终端' : !context().cwd ? '请先选择项目或对话' : context().loading ? '正在加载对话' : '终端（Ctrl+`）';
    toggleButton.setAttribute('aria-expanded', String(visible));
    add.disabled = !available() || Boolean(session?.creating);
    const selected = active();
    const tabNodes = (session?.tabs || []).map((record, index) => {
      const label = `${basename(record.meta.shell)} ${index + 1}`;
      record.label.textContent = label;
      record.badge.textContent = statusLabel(record.meta);
      record.tab.classList.toggle('active', record === selected);
      record.tab.setAttribute('aria-selected', String(record === selected));
      record.tab.tabIndex = record === selected ? 0 : -1;
      record.tab.title = `${record.meta.cwd}${record.meta.error ? `\n${record.meta.error}` : ''}`;
      record.close.disabled = record.closing;
      record.close.setAttribute('aria-label', `关闭终端 ${label}`);
      return record.tab;
    });
    if (tabs.children.length !== tabNodes.length || tabNodes.some((tab, index) => tabs.children[index] !== tab)) tabs.replaceChildren(...tabNodes);
    for (const record of records.values()) {
      record.mount.hidden = record !== selected;
      if (record.term) record.term.options.disableStdin = !writable(record);
    }
    const error = session?.error || selected?.inputError || selected?.error || '';
    const stateText = !context().supported ? '当前服务不支持终端。' : !context().connected ? '连接已断开，终端输出仍可查看。' : error || (selected ? selected.meta.error || statusLabel(selected.meta) || (selected.truncated ? '较早的输出已截断，当前显示保留的最近输出。' : '') : session?.loading ? '正在恢复终端…' : '新建终端以运行命令。');
    messageText.textContent = stateText;
    message.hidden = !stateText;
    retry.hidden = !error || !available();
    retry.disabled = Boolean(session?.loading);
    applyHeight(); scheduleFit();
  }

  function invalidateList(target) {
    target.version++; target.controller?.abort(); target.loading = false;
  }

  function keyboard(event) {
    if (!event.ctrlKey && !event.metaKey) return true;
    const key = event.key.toLowerCase();
    if (!event.altKey && (event.code === 'Backquote' || key === 'k' || event.shiftKey && key === 'p' || key === 'w' || key === 't')) return false;
    event.stopPropagation();
    return true;
  }

  async function ensureView(record) {
    if (record.term || record.initializing || record.disposed) return;
    record.initializing = true;
    try {
      const [{ Terminal }, { FitAddon }] = await runtime();
      if (record.disposed) return;
      record.term = new Terminal({ cols: record.meta.cols || 80, rows: record.meta.rows || 20, cursorBlink: true, scrollback: 5000, fontSize: 12, lineHeight: 1.25, fontFamily: '"SFMono-Regular",Consolas,"Liberation Mono",monospace', theme: theme(), disableStdin: !writable(record) });
      record.fit = new FitAddon(); record.term.loadAddon(record.fit); record.term.open(record.mount);
      record.term.attachCustomKeyEventHandler(keyboard);
      record.term.onData(data => sendInput(record, data));
      record.term.onResize(size => resize(record, size));
      record.error = ''; record.dirty = true;
      scheduleFit(); drain(record);
    } catch (error) { record.error = `终端显示失败：${error.message}`; }
    finally { record.initializing = false; render(); }
  }

  function activate(record, focus = false) {
    const target = record.session;
    target.activeId = record.id; remember(target); render();
    ensureView(record).then(() => { if (focus && visible && active() === record) record.term?.focus(); });
    if (record.term) { record.dirty = true; drain(record); }
  }

  function addRecord(target, meta) {
    let record = records.get(meta.id);
    if (record) { if (record.session === target) { record.meta = meta; if (record.missing) record.error = ''; record.missing = false; } return record; }
    const mount = node('div', 'terminal-view'); mount.id = `terminal-view-${meta.id}`; mount.dataset.terminalId = meta.id; mount.hidden = true; mount.setAttribute('role', 'tabpanel');
    const tab = node('div', 'terminal-tab'); tab.id = `terminal-tab-${meta.id}`; tab.dataset.terminalId = meta.id; tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', mount.id); mount.setAttribute('aria-labelledby', tab.id);
    const label = node('span', 'terminal-tab-label'), badge = node('small', 'terminal-tab-status');
    const close = node('button', 'terminal-tab-close', '×'); close.type = 'button'; close.tabIndex = -1; close.title = '关闭终端';
    record = { id: meta.id, session: target, meta, mount, tab, label, badge, close, after: 0, dirty: true, inputs: [], inputVersion: 0, metaVersion: 0, error: '' };
    tab.append(label, badge, close);
    tab.addEventListener('click', () => activate(record, true));
    close.addEventListener('click', event => { event.stopPropagation(); closeTerminal(record); });
    tab.addEventListener('keydown', event => {
      const list = record.session.tabs, index = list.indexOf(record);
      let next;
      if (event.key === 'ArrowRight') next = list[(index + 1) % list.length];
      else if (event.key === 'ArrowLeft') next = list[(index + list.length - 1) % list.length];
      else if (event.key === 'Home') next = list[0]; else if (event.key === 'End') next = list.at(-1);
      else if (event.key === 'Delete') { event.preventDefault(); closeTerminal(record); return; }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(record, true); return; }
      if (next) { event.preventDefault(); activate(next); next.tab.focus(); }
    });
    target.tabs.push(record); records.set(record.id, record); body.append(mount);
    return record;
  }

  async function loadList(target) {
    if (!available() || !target.cwd) return;
    if (target.loading) { target.listDirty = true; return target.pending; }
    const version = ++target.version, controller = new AbortController();
    target.controller = controller; target.loading = true; target.loaded = true; target.error = ''; render();
    const query = new URLSearchParams({ cwd: target.cwd }); if (target.threadId) query.set('threadId', target.threadId);
    target.pending = (async () => {
      try {
        const result = await api(`/api/terminals?${query}`, { signal: controller.signal });
        if (controller.signal.aborted || target.version !== version) return;
        const owner = canonicalSession(target, result.scope);
        if (owner !== target) return await loadList(owner);
        const found = new Set();
        for (const meta of result.terminals || []) {
          if (scopeKey(meta.threadId, meta.cwd) !== target.key) continue;
          found.add(meta.id); const record = addRecord(target, meta); record.dirty = true;
        }
        for (const record of target.tabs) if (!found.has(record.id)) {
          record.missing = true; record.meta = { ...record.meta, status: 'disconnected' }; record.inputs = [];
          record.error = '终端已断开，可以新建终端。';
        }
        if (!target.tabs.some(record => record.id === target.activeId)) target.activeId = target.tabs[0]?.id;
        remember(target);
        if (target === session && visible && active()) activate(active());
        return target;
      } catch (error) { if (!controller.signal.aborted && target.version === version) target.error = `终端列表读取失败：${error.message}`; }
      finally {
        if (target.version === version) {
          target.loading = false; render();
          if (target.listDirty) { target.listDirty = false; loadList(target); }
        }
      }
    })();
    return target.pending;
  }

  function drain(record) {
    if (!record.term || record.disposed || record.missing || !available()) return;
    if (record.draining) return record.draining;
    record.draining = (async () => {
      while (record.dirty && available() && !record.disposed && !record.missing) {
        record.dirty = false;
        const metaVersion = record.metaVersion;
        try {
          const result = await api(`${endpoint(record.id)}?after=${record.after}`);
          if (record.disposed) return;
          if (result.terminal?.id !== record.id) throw new Error('终端记录不匹配');
          if (metaVersion === record.metaVersion) record.meta = result.terminal;
          if (result.truncated) { record.term.reset(); record.truncated = true; record.after = Math.max(0, (result.oldestSeq || 1) - 1); }
          for (const chunk of result.chunks || []) {
            if (chunk.seq <= record.after || record.disposed) continue;
            const bytes = Uint8Array.from(atob(chunk.dataBase64), character => character.charCodeAt(0));
            await new Promise(resolve => record.term.write(bytes, resolve));
            record.after = chunk.seq;
          }
          record.error = '';
        } catch (error) {
          if (record.disposed) return;
          if (error.status === 404 || error.code === 'TERMINAL_NOT_FOUND') { record.missing = true; record.meta = { ...record.meta, status: 'disconnected' }; record.error = '终端已断开，可以新建终端。'; }
          else record.error = `终端输出读取失败：${error.message}`;
          record.dirty = false;
        }
      }
    })().finally(() => { record.draining = null; render(); });
    return record.draining;
  }

  function sendInput(record, data) {
    if (!writable(record) || !data) return;
    record.inputError = '';
    record.inputs.push(data);
    writeInputs(record);
  }

  function writeInputs(record) {
    if (record.writing || !processWritable(record)) return;
    record.writing = true;
    const version = record.inputVersion;
    (async () => {
      try {
        while (record.inputs.length && processWritable(record) && version === record.inputVersion) {
          const input = record.inputs.shift();
          await api(`${endpoint(record.id)}/write`, { body: { data: input } });
        }
      } catch (error) {
        if (version === record.inputVersion) { record.inputs = []; record.inputError = `终端输入未发送：${error.message}。请重新输入。`; render(); }
      } finally {
        record.writing = false;
        if (!processWritable(record)) record.inputs = [];
        else if (version !== record.inputVersion && record.inputs.length) writeInputs(record);
      }
    })();
  }

  function resize(record, size) {
    if (!writable(record) || size.cols < 2 || size.rows < 1 || size.cols === record.meta.cols && size.rows === record.meta.rows) return;
    record.pendingSize = { cols: size.cols, rows: size.rows };
    if (record.resizing) return;
    record.resizing = true;
    (async () => {
      try {
        while (record.pendingSize && writable(record)) {
          const next = record.pendingSize; record.pendingSize = null;
          await api(`${endpoint(record.id)}/resize`, { body: next });
          Object.assign(record.meta, next);
        }
      } catch (error) { record.pendingSize = null; record.error = `终端尺寸更新失败：${error.message}`; render(); }
      finally { record.resizing = false; }
    })();
  }

  async function closeTerminal(record) {
    if (record.closing) return;
    record.closing = true; record.inputs = []; record.inputVersion++; render();
    const target = record.session;
    invalidateList(target);
    try {
      if (!record.missing) {
        try { await api(endpoint(record.id), { method: 'DELETE' }); }
        catch (error) { if (error.status !== 404 && error.code !== 'TERMINAL_NOT_FOUND') throw error; }
      }
      const index = target.tabs.indexOf(record);
      target.tabs.splice(index, 1); records.delete(record.id); record.disposed = true; record.term?.dispose(); record.mount.remove();
      if (target.activeId === record.id) target.activeId = target.tabs[Math.min(index, target.tabs.length - 1)]?.id;
      remember(target);
      if (target === session && active()) activate(active());
    } catch (error) {
      if (error.uncertain) record.meta = { ...record.meta, status: 'closing' };
      record.error = `终端关闭未确认：${error.message}。可以重试关闭。`;
    } finally { record.closing = false; render(); }
  }

  function setVisible(value) {
    visible = value;
    if (!value) endDrag(true);
    try { localStorage.setItem('agents:terminal-open', String(value)); } catch {}
    render();
  }

  async function newTerminal() {
    syncContext();
    let target = session;
    if (!available() || !target || target.creating) return false;
    setVisible(true);
    if (!target.canonical) target = await loadList(target);
    if (!target?.canonical || target.error || !available() || target.creating) return false;
    target.creating = true; invalidateList(target); render();
    try {
      await runtime();
      const result = await api('/api/terminals', { body: { ...(target.threadId ? { threadId: target.threadId } : {}), cwd: target.cwd, cols: 80, rows: 20 } });
      if (!result.terminal || scopeKey(result.terminal.threadId, result.terminal.cwd) !== target.key) throw new Error('终端目录不匹配');
      invalidateList(target);
      const record = addRecord(target, result.terminal); target.activeId = record.id; target.loaded = true; target.error = ''; remember(target);
      if (target === session && visible) activate(record, true);
      return true;
    } catch (error) {
      target.error = error.uncertain ? '终端创建结果待确认，请刷新终端列表。' : `终端创建失败：${error.message}`;
      if (target !== session) showNotice(target.error);
      return false;
    } finally { target.creating = false; render(); }
  }

  async function open() {
    syncContext();
    if (!context().supported || !context().cwd || context().loading) return false;
    setVisible(true);
    const target = await loadList(session);
    if (!target || session !== target || !visible || !available() || target.error) return false;
    if (!target.tabs.length) return newTerminal();
    activate(active() || target.tabs[0], true);
    return true;
  }

  async function resync() {
    if (!session) return;
    const target = await loadList(session);
    if (!target) return;
    const record = target === session && visible ? active() : null;
    if (record) {
      await ensureView(record);
      if (target !== session || active() !== record) return;
      record.dirty = true; await drain(record);
    }
  }

  function syncContext() {
    const current = context(), next = getSession(current.threadId, current.cwd || '');
    const changed = session !== next, reconnected = current.connected && !connected, capabilityChanged = current.supported && !supported;
    connected = Boolean(current.connected); supported = Boolean(current.supported); session = next;
    if (!connected || !supported) for (const record of records.values()) { record.inputs = []; record.inputVersion++; }
    render();
    if (available() && !next.creating && (visible || next.loaded) && (changed || reconnected || capabilityChanged || !next.loaded)) resync();
  }

  function handleEvent(event) {
    if (event.method !== 'workbench/terminal-updated') return false;
    const update = event.params || {}, record = records.get(update.id);
    if (record) {
      if (scopeKey(update.threadId, update.cwd) !== record.session.key) return true;
      record.meta = { ...record.meta, ...update }; record.metaVersion++; record.dirty = true;
      if (update.status !== 'running') { record.inputs = []; record.inputVersion++; }
      if (record.term) drain(record);
      render();
    } else if (session && scopeKey(update.threadId, update.cwd) === session.key && (visible || session.loaded)) loadList(session);
    return true;
  }

  async function carry(sourceKey, threadId) {
    if (!sourceKey?.startsWith('project:') || !threadId) return;
    const source = sessions.get(scopeKey(null, sourceKey.slice('project:'.length)));
    if (!source) return;
    const cwd = source.cwd, target = getSession(threadId, cwd), snapshot = [...source.tabs];
    let failed = false;
    invalidateList(source); invalidateList(target);
    for (const record of snapshot) {
      if (record.missing || record.disposed || record.closing) continue;
      try {
        const result = await api(endpoint(record.id), { method: 'PATCH', body: { threadId } });
        if (result.terminal?.threadId !== threadId || result.terminal.cwd !== cwd) throw new Error('终端绑定未确认');
        target.canonical = true;
        invalidateList(source); invalidateList(target);
        source.tabs = source.tabs.filter(item => item !== record); target.tabs.push(record); record.session = target; record.meta = result.terminal; record.metaVersion++;
        record.missing = false; record.error = ''; record.dirty = true;
        target.activeId ||= record.id;
        if (source.activeId === record.id) { target.activeId = record.id; source.activeId = source.tabs[0]?.id; }
      } catch { failed = true; }
    }
    remember(source); remember(target); render();
    if (visible && session === target && active()) activate(active());
    if (failed) showNotice('部分终端仍保留在项目草稿中，可回到项目继续使用。');
  }

  function endDrag(cancel = false) {
    if (!drag) return;
    const previous = drag; drag = null;
    if (cancel) setHeight(previous.height); else setHeight(height, true);
    if (separator.hasPointerCapture?.(previous.id)) separator.releasePointerCapture(previous.id);
    document.body.classList.remove('resizing-terminal');
  }
  separator.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault(); drag = { id: event.pointerId, y: event.clientY, height: panel.getBoundingClientRect().height }; height = drag.height;
    separator.setPointerCapture(event.pointerId); document.body.classList.add('resizing-terminal');
  });
  separator.addEventListener('pointermove', event => { if (drag?.id === event.pointerId) { event.preventDefault(); setHeight(drag.height + drag.y - event.clientY); } });
  separator.addEventListener('pointerup', event => { if (drag?.id === event.pointerId) endDrag(); });
  separator.addEventListener('pointercancel', () => endDrag(true));
  separator.addEventListener('lostpointercapture', () => endDrag(true));
  separator.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drag) { event.preventDefault(); endDrag(true); return; }
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); const { minimum, maximum } = bounds();
    setHeight(event.key === 'Home' ? minimum : event.key === 'End' ? maximum : height + (event.key === 'ArrowUp' ? 20 : -20), true);
  });
  window.addEventListener('resize', () => { endDrag(true); applyHeight(); scheduleFit(); });
  window.visualViewport?.addEventListener('resize', () => { endDrag(true); applyHeight(); scheduleFit(); });
  window.addEventListener('keydown', event => { if (event.key === 'Escape' && drag) { event.preventDefault(); endDrag(true); } });
  const observer = new ResizeObserver(() => { if (visible) { applyHeight(); scheduleFit(); } });
  observer.observe(panel); if (panel.parentElement?.querySelector('.composer-area')) observer.observe(panel.parentElement.querySelector('.composer-area'));
  new MutationObserver(() => { for (const record of records.values()) if (record.term) record.term.options.theme = theme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const toggle = () => visible ? setVisible(false) : open();
  toggleButton.addEventListener('click', toggle);
  add.addEventListener('click', newTerminal); hide.addEventListener('click', () => { setVisible(false); toggleButton.focus(); }); retry.addEventListener('click', resync);
  render();
  return { syncContext, handleEvent, toggle, open, newTerminal, resync, carry };
}
