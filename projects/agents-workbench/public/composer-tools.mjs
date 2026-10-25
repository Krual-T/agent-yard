/** Compact controls share the existing attachment, mode and follow-up actions. */
export function createComposerTools({ $, context }) {
  const trigger = $('composer-tools-trigger'), menu = $('composer-tools-menu');
  let owner = null;
  const choices = new Map();

  function close({ focus = false } = {}) {
    const wasOpen = owner !== null;
    owner = null;
    menu.hidePopover(); menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (focus && wasOpen && !trigger.disabled) trigger.focus({ preventScroll: true });
  }

  function entries() {
    const result = [];
    for (const [id, label, symbol] of [['attach-images', '添加图片', '+'], ['attach-files', '引用项目文件', '@'], ['goal-mode', null, '◎']]) {
      const source = $(id);
      if (source.hidden) continue;
      const checked = source.getAttribute('aria-pressed');
      result.push({ id, label: label || source.getAttribute('aria-label'), symbol, disabled: source.disabled,
        ...(checked !== null ? { checked: checked === 'true' } : {}), run: () => source.click() });
    }
    for (const [id, label] of [['collaboration-mode', '模式'], ['submission-kind', '发送方式']]) {
      const source = $(id);
      if (source.hidden) continue;
      for (const option of source.options) result.push({ id: `${id}:${option.value}`, label: option.textContent, group: label,
        checked: source.value === option.value, disabled: source.disabled || option.disabled,
        run: () => { source.value = option.value; source.dispatchEvent(new Event('change', { bubbles: true })); } });
    }
    const retry = $('mode-retry');
    if (!retry.hidden) result.push({ id: 'mode-retry', label: '重试对话模式', disabled: retry.disabled, run: () => retry.click() });
    return result;
  }

  function place() {
    const rect = trigger.getBoundingClientRect(), viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
    const bottom = Math.min(rect.top - 8, top + height - 12);
    menu.style.width = `${Math.min(280, width - 24)}px`;
    menu.style.maxHeight = `${Math.max(44, bottom - top - 12)}px`;
    menu.style.left = `${Math.max(left + 12, Math.min(rect.left, left + width - menu.offsetWidth - 12))}px`;
    menu.style.top = `${Math.max(top + 12, bottom - menu.offsetHeight)}px`;
  }

  function render() {
    const items = entries(), ids = items.map(item => item.id);
    if (ids.join('\n') !== [...choices.keys()].join('\n')) {
      const focused = document.activeElement?.dataset.composerTool;
      choices.clear(); menu.replaceChildren();
      let group;
      for (const item of items) {
        if (item.group !== group) {
          const divider = document.createElement('hr'); divider.setAttribute('role', 'separator'); menu.append(divider);
          group = item.group;
        }
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'conversation-menu-item'; button.dataset.composerTool = item.id;
        const symbol = document.createElement('span'); symbol.className = 'composer-tool-symbol'; symbol.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        button.append(symbol, label);
        button.addEventListener('click', event => {
          event.stopPropagation();
          const current = entries().find(entry => entry.id === item.id);
          if (!current || current.disabled || owner !== context().key || !context().enabled) return;
          close({ focus: true }); current.run(); sync();
        });
        choices.set(item.id, { button, symbol, label }); menu.append(button);
      }
      if (focused) choices.get(focused)?.button.focus({ preventScroll: true });
    }
    for (const item of items) {
      const { button, symbol, label } = choices.get(item.id);
      button.disabled = item.disabled; label.textContent = item.label;
      symbol.textContent = item.checked ? '✓' : item.symbol || '';
      button.setAttribute('role', item.checked === undefined ? 'menuitem' : item.group ? 'menuitemradio' : 'menuitemcheckbox');
      if (item.checked !== undefined) button.setAttribute('aria-checked', String(item.checked));
      else button.removeAttribute('aria-checked');
    }
    place();
  }

  function open(last = false) {
    if (!context().enabled) return;
    owner = context().key; menu.hidden = false; menu.showPopover();
    trigger.setAttribute('aria-expanded', 'true'); render();
    const enabled = [...choices.values()].filter(item => !item.button.disabled);
    (last ? enabled.at(-1) : enabled[0])?.button.focus({ preventScroll: true });
  }

  function sync() {
    const current = context(); trigger.disabled = !current.enabled;
    const goal = $('goal-mode'), mode = $('collaboration-mode'), badge = $('composer-active-mode');
    const goalMode = !goal.hidden && goal.getAttribute('aria-pressed') === 'true';
    const planMode = !mode.hidden && mode.value === 'plan';
    badge.hidden = !goalMode && !planMode;
    badge.textContent = goalMode ? '目标 ×' : '计划 ×';
    badge.setAttribute('aria-label', goalMode ? '退出目标模式' : '退出计划模式');
    badge.disabled = !current.enabled || (goalMode ? goal.disabled : mode.disabled);
    if (owner === null) return;
    if (owner !== current.key || !current.enabled) { close(); return; }
    render();
  }

  trigger.addEventListener('click', () => owner === null ? open() : close({ focus: true }));
  $('composer-active-mode').addEventListener('click', () => {
    if (!context().enabled || $('composer-active-mode').disabled) return;
    if ($('goal-mode').getAttribute('aria-pressed') === 'true') $('goal-mode').click();
    else { $('collaboration-mode').value = 'default'; $('collaboration-mode').dispatchEvent(new Event('change', { bubbles: true })); }
    sync();
  });
  trigger.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); open(event.key === 'ArrowUp'); }
  });
  menu.addEventListener('keydown', event => {
    if (event.isComposing || event.keyCode === 229) return;
    const enabled = [...choices.values()].map(item => item.button).filter(button => !button.disabled);
    const index = enabled.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      enabled[event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
        : (index + (event.key === 'ArrowDown' ? 1 : enabled.length - 1)) % enabled.length]?.focus({ preventScroll: true });
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault(); event.stopPropagation(); close({ focus: true });
    }
  });
  menu.addEventListener('toggle', event => { if (event.newState === 'closed' && owner !== null) close(); });
  window.addEventListener('resize', sync);
  for (const event of ['resize', 'scroll']) window.visualViewport?.addEventListener(event, sync);
  return { sync, close };
}
