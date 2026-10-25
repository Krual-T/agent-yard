export function permissionSelection(settings, choices = []) {
  if (!settings) return null;
  const profile = settings.permissionProfileId;
  if (profile && !profile.startsWith(':')) return 'profile:' + profile;
  if (settings.sandboxMode === 'danger-full-access' && settings.approvalPolicy === 'never') return 'full-access';
  if (['auto_review', 'guardian_subagent'].includes(settings.approvalsReviewer)) return 'guardian';
  if (['read-only', 'workspace-write'].includes(settings.sandboxMode)
    && (settings.approvalPolicy === 'on-request' || typeof settings.approvalPolicy === 'object' && settings.approvalPolicy?.granular)) {
    return profile == null && choices.some(choice => choice.id === 'config') ? 'config' : 'ask';
  }
  return settings.sandboxMode || settings.approvalPolicy ? 'config' : null;
}

export function permissionLabel(settings, choices) {
  const selected = permissionSelection(settings, choices);
  return selected?.startsWith('profile:') ? selected.slice(8) : ({ ask: settings?.sandboxMode === 'read-only' ? '请求审批 · 只读' : '请求审批',
    guardian: '自动审查', 'full-access': '完全访问', config: '自定义权限' })[selected] || '权限';
}

export function createPermissionPicker({ $, context, load, save, onChange, onOpen, onError, renderTrigger }) {
  const picker = $('permission-picker'), trigger = $('session-permissions'), list = $('permission-list');
  function updateTrigger(value) {
    if (renderTrigger) { renderTrigger(value); return; }
    if (value.expanded !== undefined) trigger.setAttribute('aria-expanded', String(value.expanded));
    if (value.label !== undefined) {
      $('permission-label').textContent = value.label;
      trigger.setAttribute('aria-label', `选择权限：${value.label}`);
      trigger.classList.toggle('permission-danger', value.danger);
      trigger.disabled = value.disabled;
    }
  }
  const pending = new Map(), catalogs = new Map();
  let owner = null, ownerModel = null, loading = false, error = '', confirmation = null, rendered = null;
  const current = () => owner !== null && context().key === owner && context().model === ownerModel;
  const node = (tag, className, text) => {
    const element = document.createElement(tag); element.className = className; element.textContent = text; return element;
  };
  function place() {
    if (!current()) return;
    const rect = trigger.getBoundingClientRect(), viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
    picker.style.width = `${Math.min(340, width - 24)}px`;
    picker.style.left = `${Math.max(left + 12, Math.min(rect.left, left + width - picker.offsetWidth - 12))}px`;
    const bottom = Math.min(rect.top - 8, top + height - 12);
    picker.style.maxHeight = `${Math.max(0, bottom - top - 12)}px`;
    picker.style.top = `${Math.max(top + 12, bottom - picker.offsetHeight)}px`;
  }
  function close({ focus = false } = {}) {
    const wasCurrent = current(); owner = null; rendered = null; error = ''; loading = false;
    if (confirmation) { confirmation.resolve(false); confirmation = null; $('permission-full-dialog').close(); }
    picker.hidePopover?.(); picker.hidden = true; updateTrigger({ expanded: false });
    if (focus && wasCurrent && !trigger.disabled) trigger.focus({ preventScroll: true });
  }
  function render() {
    if (!current()) return;
    const value = context(), operation = pending.get(owner), choices = catalogs.get(owner) || [];
    const selected = value.selection || permissionSelection(value.settings, choices);
    const disabled = loading || !value.enabled || Boolean(operation);
    const view = JSON.stringify([choices, selected, disabled]);
    if (rendered !== view) {
      const focused = list.contains(document.activeElement) ? document.activeElement.dataset.selection : null;
      rendered = view;
      const buttons = choices.map(choice => {
        const button = node('button', 'permission-option', ''); button.type = 'button'; button.dataset.selection = choice.id;
        button.setAttribute('role', 'menuitemradio'); button.setAttribute('aria-checked', String(selected === choice.id));
        button.disabled = disabled || !choice.allowed; button.tabIndex = selected === choice.id ? 0 : -1;
        button.classList.toggle('permission-danger', choice.fullAccess); button.title = choice.disabledReason;
        const copy = node('span', 'permission-option-copy', '');
        copy.append(node('span', 'permission-option-title', choice.label), node('span', 'permission-option-description', choice.disabledReason || choice.description));
        const check = node('span', 'permission-option-check', selected === choice.id ? '✓' : ''); check.setAttribute('aria-hidden', 'true');
        button.append(copy, check); button.addEventListener('click', () => void change(choice)); return button;
      });
      if (!buttons.some(button => button.tabIndex === 0 && !button.disabled)) {
        const first = buttons.find(button => !button.disabled); if (first) first.tabIndex = 0;
      }
      list.replaceChildren(...buttons);
      if (focused) (buttons.find(button => button.dataset.selection === focused && !button.disabled) || buttons.find(button => button.tabIndex === 0))?.focus({ preventScroll: true });
    }
    $('permission-picker-status').textContent = loading ? '正在读取权限…' : operation?.checking ? '正在核对当前权限…'
      : operation?.phase === 'sending' ? '正在保存…' : value.threadId ? '用于后续回合' : '用于这段新对话';
    $('permission-picker-error').textContent = error || operation?.error || '';
    $('permission-picker-error').hidden = !$('permission-picker-error').textContent;
    $('permission-picker-reload').hidden = !error && operation?.phase !== 'unknown';
    $('permission-picker-reload').disabled = loading || Boolean(operation?.checking) || !value.connected;
    place();
  }
  function confirmFull() {
    return new Promise(resolve => {
      confirmation = { resolve, key: owner }; $('permission-picker-close').focus({ preventScroll: true }); $('permission-full-dialog').showModal();
    });
  }
  async function change(choice) {
    const value = context(), key = owner;
    if (!current() || loading || !value.enabled || !choice.allowed || pending.has(key)) return;
    if ((value.selection || permissionSelection(value.settings, catalogs.get(key))) === choice.id) { close({ focus: true }); return; }
    if (choice.fullAccess && !await confirmFull()) return;
    if (!current() || owner !== key || !context().enabled || pending.has(key)) return;
    const operation = { phase: 'sending' }; pending.set(key, operation); error = ''; onChange(); render();
    try {
      const result = await save({ ...value, choice, confirmFullAccess: choice.fullAccess });
      if (result?.choices) catalogs.set(key, result.choices);
      pending.delete(key);
      if (current() && owner === key) close({ focus: true });
    } catch (cause) {
      if (cause.uncertain) { operation.phase = 'unknown'; operation.error = '权限设置结果待确认，请重新读取后继续。'; }
      else pending.delete(key);
      if (current() && owner === key) error = cause.message; else onError?.(cause.message);
    } finally { onChange(); render(); }
  }
  async function read(refresh = false) {
    if (!current()) return;
    const key = owner, value = context(), operation = pending.get(key);
    if (loading || operation && operation.phase !== 'unknown') return;
    loading = true; error = ''; if (operation) operation.checking = true; render();
    try {
      const result = await load(value, { refresh: refresh || operation?.phase === 'unknown' });
      if (current() && owner === key) catalogs.set(key, result.choices);
      if (operation) pending.delete(key);
    } catch (cause) { if (current() && owner === key) error = cause.message; }
    finally {
      if (operation) operation.checking = false;
      if (current() && owner === key) { loading = false; onChange(); render(); }
    }
  }
  async function open() {
    const value = context(); if (!value.enabled && !pending.has(value.key)) return;
    onOpen?.(); owner = value.key; ownerModel = value.model; rendered = null; error = '';
    picker.hidden = false; picker.showPopover?.(); updateTrigger({ expanded: true }); render(); picker.scrollTop = 0;
    $('permission-picker-close').focus({ preventScroll: true }); await read();
    if (current()) (list.querySelector('button[aria-checked="true"]:not(:disabled)') || list.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
  }
  trigger.addEventListener('click', () => owner === null ? void open() : close({ focus: true }));
  $('permission-picker-close').addEventListener('click', () => close({ focus: true }));
  $('permission-picker-reload').addEventListener('click', () => void read(true));
  $('permission-full-cancel').addEventListener('click', () => $('permission-full-dialog').close());
  $('permission-full-confirm').addEventListener('click', () => {
    const target = confirmation; confirmation = null; $('permission-full-dialog').close(); target?.resolve(target.key === context().key && current());
  });
  $('permission-full-dialog').addEventListener('close', () => { if (confirmation) { confirmation.resolve(false); confirmation = null; } });
  picker.addEventListener('toggle', event => { if (event.newState === 'closed' && owner !== null) close(); });
  document.addEventListener('pointerdown', event => { if (owner !== null && !confirmation && !picker.contains(event.target) && !trigger.contains(event.target)) close(); });
  document.addEventListener('focusin', event => { if (owner !== null && !confirmation && !picker.contains(event.target) && !trigger.contains(event.target)) close(); });
  document.addEventListener('keydown', event => {
    if (owner !== null && !confirmation && event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault(); event.stopPropagation(); close({ focus: true });
    }
  });
  picker.addEventListener('keydown', event => {
    if (confirmation || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close({ focus: true }); }
    else if (event.key === 'Tab') close({ focus: true });
    else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const buttons = [...list.querySelectorAll('button:not(:disabled)')], index = buttons.indexOf(document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      event.preventDefault(); buttons.forEach((button, i) => { button.tabIndex = i === next ? 0 : -1; }); buttons[next]?.focus();
    }
  });
  window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
  window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place);
  return { close, pending: key => pending.has(key), refresh() {
    const value = context(), label = permissionLabel(value.settings, catalogs.get(value.key));
    updateTrigger({ label, danger: value.settings?.sandboxMode === 'danger-full-access', disabled: !value.enabled && !pending.has(value.key) });
    if (owner !== null && (!current() || !value.connected)) close(); else render();
  } };
}
