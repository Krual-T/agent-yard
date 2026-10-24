import { matchingCommands } from './command-menu.mjs';
import { createSkillIcon, skillDescription, skillDisplayName, skillReference, skillSource } from './skills.mjs';

export function skillMentionAt(text, start, end = start) {
  if (!Number.isInteger(start) || start !== end) return null;
  const match = /(?:^|\s)\$([^\s$\[\](){}<>`"]*)$/u.exec(text.slice(0, start));
  return match ? { start: start - match[1].length - 1, end: start, query: match[1] } : null;
}

export function mentionSkills(data, query = '') {
  // The native composer deduplicates paths and includes enabled plugin skills.
  const paths = new Map();
  for (const entry of data || []) for (const skill of entry.skills || []) {
    if (!paths.has(skill.path)) paths.set(skill.path, { ...skill, cwd: entry.cwd });
  }
  const skills = [...paths.values()].filter(skill => skill.enabled)
    .sort((a, b) => skillDisplayName(a).localeCompare(skillDisplayName(b)) || a.path.localeCompare(b.path));
  const pathQuery = /[/\\]/.test(query);
  return matchingCommands(skills.map(skill => {
    const path = skill.path.replaceAll('\\', '/'), offset = path.lastIndexOf('/skills/');
    const searchablePath = pathQuery ? skill.path : offset < 0 ? '' : path.slice(offset + 8).replace(/\/SKILL\.md$/i, '');
    return { title: skillDisplayName(skill), description: skill.name, keywords: [searchablePath], skill };
  }), query)
    .map(item => item.skill);
}

export function mentionItems(data, apps, query = '') {
  const items = mentionSkills(data).map(skill => ({ ...skill, kind: 'skill', displayName: skillDisplayName(skill),
    description: skillDescription(skill), sourceLabel: skill.pluginId ? `插件 · ${skill.pluginId}` : null }));
  const ids = new Set();
  for (const app of apps || []) {
    if (!app.isAccessible || !app.isEnabled || ids.has(app.id)) continue;
    ids.add(app.id);
    // Native hdn/Yen use an ASCII slug for the label and the exact connector ID.
    const name = app.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '') || 'app';
    items.push({ kind: 'app', name, path: `app://${app.id}`, displayName: app.name,
      description: app.description || '', sourceLabel: app.developer || app.pluginDisplayNames?.join(', ') || '应用' });
  }
  return matchingCommands(items.map(item => {
    const path = item.path.replaceAll('\\', '/'), offset = path.lastIndexOf('/skills/');
    const searchablePath = /[/\\]/.test(query) ? item.path : offset < 0 ? '' : path.slice(offset + 8).replace(/\/SKILL\.md$/i, '');
    return { title: item.displayName, description: item.name, keywords: item.kind === 'skill' ? [searchablePath] : [], item };
  }), query).map(row => row.item);
}

export function createSkillMentions({ $, api, context, onOpen, onChange }) {
  const prompt = $('prompt'), picker = $('skill-mention-picker'), results = $('skill-mention-results');
  const cache = new Map(), appCache = new Map();
  let active, dismissed, request, placeFrame, version = 0, composing = false, data = [], apps = [], rows = [], selected = -1;
  const pending = new Set(), errors = new Map();
  const scope = () => JSON.stringify([context().key, context().cwd, context().generation]);
  const cacheKey = () => JSON.stringify([context().cwd, context().generation]);
  const available = () => { const value = context(); return (value.supported || value.appsSupported) && value.connected && !value.loading && value.cwd && !prompt.disabled && !prompt.readOnly; };
  const range = () => skillMentionAt(prompt.value, prompt.selectionStart, prompt.selectionEnd);
  const rangeKey = value => value && JSON.stringify([scope(), value.start, value.end, value.query]);
  const current = () => active && active.scope === scope() && available() && !composing && rangeKey(active.range) === rangeKey(range());

  function place() {
    if (!active) return;
    const anchor = picker.parentElement.getBoundingClientRect(), top = window.visualViewport?.offsetTop || 0;
    picker.style.setProperty('--skill-picker-bottom', `${window.innerHeight - anchor.top + 8}px`);
    picker.style.setProperty('--skill-picker-height', `${Math.max(0, anchor.top - top - 20)}px`);
  }
  function schedulePlace() {
    if (!active) return;
    if (placeFrame != null) cancelAnimationFrame(placeFrame);
    // followVisualViewport commits the shell geometry in its own animation frame.
    placeFrame = requestAnimationFrame(() => {
      placeFrame = requestAnimationFrame(() => { placeFrame = null; place(); });
    });
  }

  function close({ suppress = false } = {}) {
    if (suppress) dismissed = rangeKey(active?.range);
    request?.abort(); request = null; version++; active = null; rows = []; data = []; apps = []; selected = -1; pending.clear(); errors.clear();
    if (placeFrame != null) cancelAnimationFrame(placeFrame); placeFrame = null;
    picker.hidden = true;
    if (prompt.getAttribute('aria-controls') === results.id) {
      prompt.setAttribute('aria-expanded', 'false'); prompt.removeAttribute('aria-activedescendant');
    }
  }
  function choose(index, scroll = true) {
    if (!rows[index]) return;
    selected = index;
    for (const [position, row] of rows.entries()) row.button.setAttribute('aria-selected', String(position === index));
    prompt.setAttribute('aria-activedescendant', rows[index].button.id);
    if (scroll) rows[index].button.scrollIntoView({ block: 'nearest' });
  }
  function select(row) {
    if (!current() || !rows.includes(row)) return;
    const target = active.range, text = skillReference(row.item) + ' ';
    const before = new InputEvent('beforeinput', { inputType: 'insertReplacementText', data: text, bubbles: true, cancelable: true });
    if (!prompt.dispatchEvent(before)) return;
    close(); prompt.setRangeText(text, target.start, target.end, 'end');
    prompt.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText', data: text, bubbles: true }));
    onChange?.(); prompt.focus();
  }
  function render() {
    if (!active) return;
    const previous = rows[selected]?.item.path;
    const previousRows = new Map(rows.map(row => [row.item.path, row]));
    rows = mentionItems(data, apps, active.range.query).map((item, index) => {
      const row = previousRows.get(item.path) || { button: document.createElement('button') };
      const button = row.button; row.item = item; button.type = 'button'; button.tabIndex = -1;
      button.className = 'file-reference-result skill-mention-result'; button.id = `skill-mention-result-${index}`;
      button.setAttribute('role', 'option'); button.setAttribute('aria-selected', 'false'); button.title = item.path;
      button.setAttribute('data-mention-kind', item.kind);
      const label = document.createElement('span'); label.className = 'skill-mention-label';
      const title = document.createElement('strong'); title.textContent = item.displayName;
      const description = document.createElement('span'); description.textContent = item.description; label.append(title, description);
      const source = document.createElement('span'); source.className = 'file-reference-path';
      source.textContent = item.sourceLabel || skillSource(item, [context().cwd]);
      button.replaceChildren(createSkillIcon(item.kind === 'skill' ? item : { name: item.name, interface: { displayName: item.displayName } }), label, source);
      if (!row.bound) {
        row.bound = true;
        button.addEventListener('pointermove', () => choose(rows.indexOf(row), false));
        button.addEventListener('mousedown', event => event.preventDefault());
        button.addEventListener('click', event => { if (!event.isComposing) select(row); });
      }
      return row;
    });
    selected = -1; results.replaceChildren(...rows.map(row => row.button));
    prompt.setAttribute('aria-controls', results.id); prompt.setAttribute('aria-expanded', 'true'); prompt.removeAttribute('aria-activedescendant');
    if (rows.length) choose(Math.max(0, rows.findIndex(row => row.item.path === previous)), false);
    const error = [...errors.values()].join('；');
    $('skill-mention-state').textContent = rows.length ? '↑↓ 选择 · Enter 或 Tab 添加' : pending.size ? '正在读取技能和应用…' : error ? '' : '没有找到可用技能或应用';
    $('skill-mention-error').textContent = error; $('skill-mention-error').hidden = !error;
    $('skill-mention-retry').hidden = !error;
    place();
  }
  async function load({ forceReload = false } = {}) {
    if (!current()) return;
    request?.abort(); const controller = new AbortController(), token = ++version, owner = active.scope, cwd = context().cwd, key = cacheKey();
    request = controller; data = []; apps = []; pending.clear(); errors.clear();
    // Discovery belongs to the directory, independent of the current token.
    const valid = () => request === controller && token === version && !controller.signal.aborted
      && active?.scope === owner && owner === scope() && available() && !composing;
    const sources = [
      { kind: 'skills', supported: context().supported, cache, key, label: '技能',
        path: `/api/skills?${new URLSearchParams({ cwd, ...(forceReload ? { forceReload: '1' } : {}) })}` },
      { kind: 'apps', supported: context().appsSupported, cache: appCache, key: context().generation, label: '应用',
        path: `/api/apps${forceReload ? '?forceRefetch=1' : ''}` },
    ].filter(source => source.supported);
    for (const source of sources) pending.add(source.kind);
    render();
    await Promise.all(sources.map(async source => {
      const saved = !forceReload && source.cache.get(source.key);
      try {
        const result = saved?.expiresAt > Date.now() ? saved : await api(source.path, { signal: controller.signal });
        if (!valid()) return;
        if (!Array.isArray(result?.data)) throw new Error(`${source.label}列表返回格式无效`);
        if (source.kind === 'skills') data = result.data; else apps = result.data;
        const failures = source.kind === 'skills' ? data.flatMap(entry => entry.errors || []) : [];
        if (failures.length) errors.set(source.kind, `部分技能未能读取：${failures.map(item => item.message).join('；')}`);
        else if (result !== saved) source.cache.set(source.key, { data: result.data, expiresAt: Date.now() + 5 * 60_000 });
      } catch (cause) { if (valid()) errors.set(source.kind, `${source.label}读取失败：${cause.message}`); }
      finally { if (valid()) { pending.delete(source.kind); render(); } }
    }));
    if (valid()) request = null;
  }
  function update(event) {
    if (composing || event?.isComposing || !available()) { if (active) close(); return; }
    const next = range();
    if (!next) { dismissed = null; if (active) close(); return; }
    if (rangeKey(next) === dismissed) return;
    if (active?.scope === scope()) {
      const changed = active.range.query !== next.query;
      active.range = next;
      if (changed) render();
      return;
    }
    close(); onOpen?.(); active = { scope: scope(), range: next }; picker.hidden = false;
    load();
  }
  function handleKeydown(event) {
    if (event.defaultPrevented || composing || event.isComposing || event.keyCode === 229) return false;
    if (active) update();
    if (!current()) return false;
    const consume = () => { event.preventDefault(); event.stopPropagation(); return true; };
    if (event.key === 'Escape') { close({ suppress: true }); return consume(); }
    if (event.ctrlKey || event.metaKey || event.altKey) return event.key === 'Enter' ? consume() : false;
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      if (rows.length) choose((selected + (event.key === 'ArrowUp' ? -1 : 1) + rows.length) % rows.length);
      return consume();
    }
    if (event.key === 'Enter' || event.key === 'Tab' && !event.shiftKey) {
      if (rows[selected]) { select(rows[selected]); return consume(); }
      if (event.key === 'Enter') return consume();
      close({ suppress: true });
    }
    return false;
  }
  for (const name of ['input', 'click', 'keyup', 'select']) prompt.addEventListener(name, update);
  prompt.addEventListener('compositionstart', () => { composing = true; close(); });
  prompt.addEventListener('compositionend', () => { composing = false; update(); });
  document.addEventListener('selectionchange', () => { if (document.activeElement === prompt) update(); });
  document.addEventListener('scroll', schedulePlace, true);
  window.addEventListener('resize', schedulePlace);
  window.visualViewport?.addEventListener('resize', schedulePlace);
  window.visualViewport?.addEventListener('scroll', schedulePlace);
  document.addEventListener('click', event => { if (active && event.target !== prompt && !picker.contains(event.target)) close({ suppress: true }); });
  $('skill-mention-close').addEventListener('click', () => { close({ suppress: true }); prompt.focus(); });
  $('skill-mention-retry').addEventListener('click', () => load({ forceReload: true }));
  return { handleKeydown, close,
    // Other input listeners refresh controls before our input listener runs.
    // Only context changes close the picker here; update() owns caret/query edits.
    syncContext() { if (active && (active.scope !== scope() || !available())) close(); else place(); },
    invalidate(source = 'skills') {
      if (source === 'skills') cache.clear(); else appCache.clear();
      if (active) {
        active.range = range();
        if (!active.range || active.scope !== scope() || !available()) close(); else load();
      }
    },
  };
}
