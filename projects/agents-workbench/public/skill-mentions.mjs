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

export function createSkillMentions({ $, api, context, onOpen, onChange }) {
  const prompt = $('prompt'), picker = $('skill-mention-picker'), results = $('skill-mention-results');
  const cache = new Map();
  let active, dismissed, request, placeFrame, version = 0, composing = false, data = [], rows = [], selected = -1, loading = false, error = '';
  const scope = () => JSON.stringify([context().key, context().cwd, context().generation]);
  const cacheKey = () => JSON.stringify([context().cwd, context().generation]);
  const available = () => { const value = context(); return value.supported && value.connected && !value.loading && value.cwd && !prompt.disabled && !prompt.readOnly; };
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
    request?.abort(); request = null; version++; active = null; rows = []; data = []; selected = -1; loading = false; error = '';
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
    if (!current() || loading || !rows.includes(row)) return;
    const target = active.range, text = skillReference(row.skill) + ' ';
    const before = new InputEvent('beforeinput', { inputType: 'insertReplacementText', data: text, bubbles: true, cancelable: true });
    if (!prompt.dispatchEvent(before)) return;
    close(); prompt.setRangeText(text, target.start, target.end, 'end');
    prompt.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText', data: text, bubbles: true }));
    onChange?.(); prompt.focus();
  }
  function render() {
    if (!active) return;
    const previous = rows[selected]?.skill.path;
    rows = mentionSkills(data, active.range.query).map((skill, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.tabIndex = -1;
      button.className = 'file-reference-result skill-mention-result'; button.id = `skill-mention-result-${index}`;
      button.setAttribute('role', 'option'); button.setAttribute('aria-selected', 'false'); button.title = skill.path;
      const label = document.createElement('span'); label.className = 'skill-mention-label';
      const title = document.createElement('strong'); title.textContent = skillDisplayName(skill);
      const description = document.createElement('span'); description.textContent = skillDescription(skill); label.append(title, description);
      const source = document.createElement('span'); source.className = 'file-reference-path';
      source.textContent = skill.pluginId ? `插件 · ${skill.pluginId}` : skillSource(skill, [context().cwd]);
      button.append(createSkillIcon(skill), label, source);
      const row = { skill, button };
      button.addEventListener('pointermove', () => choose(index, false));
      button.addEventListener('mousedown', event => event.preventDefault());
      button.addEventListener('click', event => { if (!event.isComposing) select(row); });
      return row;
    });
    selected = -1; results.replaceChildren(...rows.map(row => row.button));
    prompt.setAttribute('aria-controls', results.id); prompt.setAttribute('aria-expanded', 'true'); prompt.removeAttribute('aria-activedescendant');
    if (rows.length) choose(Math.max(0, rows.findIndex(row => row.skill.path === previous)), false);
    $('skill-mention-state').textContent = loading ? '正在读取技能…' : rows.length ? '↑↓ 选择 · Enter 或 Tab 添加' : error ? '' : '没有找到可用技能';
    $('skill-mention-error').textContent = error; $('skill-mention-error').hidden = !error;
    $('skill-mention-retry').hidden = !error;
    place();
  }
  async function load({ forceReload = false } = {}) {
    if (!current()) return;
    request?.abort(); const controller = new AbortController(), token = ++version, owner = active.scope, cwd = context().cwd, key = cacheKey();
    request = controller; loading = true; data = []; error = ''; render();
    // Discovery belongs to the directory, independent of the current token.
    const valid = () => request === controller && token === version && !controller.signal.aborted
      && active?.scope === owner && owner === scope() && available() && !composing;
    try {
      const result = await api(`/api/skills?${new URLSearchParams({ cwd, ...(forceReload ? { forceReload: '1' } : {}) })}`, { signal: controller.signal });
      if (!valid()) return;
      if (!Array.isArray(result?.data)) throw new Error('技能列表返回格式无效');
      data = result.data;
      const failures = data.flatMap(entry => entry.errors || []);
      error = failures.length ? `部分技能未能读取：${failures.map(item => item.message).join('；')}` : '';
      if (!failures.length) cache.set(key, { data, expiresAt: Date.now() + 5 * 60_000 });
    } catch (cause) { if (valid()) error = `技能读取失败：${cause.message}`; }
    finally { if (valid()) { loading = false; request = null; render(); } }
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
    const saved = cache.get(cacheKey());
    if (saved?.expiresAt > Date.now()) { data = saved.data; render(); }
    else load();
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
      if (!loading && rows[selected]) { select(rows[selected]); return consume(); }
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
    invalidate() {
      cache.clear();
      if (active) {
        active.range = range();
        if (!active.range || active.scope !== scope() || !available()) close(); else load();
      }
    },
  };
}
