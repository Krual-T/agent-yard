export function modelEffort(model, effort) {
  return model.supportedReasoningEfforts?.some(entry => entry.reasoningEffort === effort)
    ? effort : model.defaultReasoningEffort ?? model.supportedReasoningEfforts?.[0]?.reasoningEffort ?? null;
}

export function effortLabel(effort) {
  return ({ none: '无推理', minimal: '最低', low: '低', medium: '中', high: '高', xhigh: '超高', max: 'Max', ultra: 'Ultra' })[effort] || effort || '模型默认';
}

export function requiresUltraConfirmation(settings, currentEffort, effort) {
  return effort === 'ultra' && currentEffort !== 'ultra' && settings?.sandboxMode === 'danger-full-access'
    && (!settings.permissionProfileId || settings.permissionProfileId.startsWith(':'));
}

export function createModelPicker({ $, context, save, reload, onChange, onOpen, onError, onExpandedChange }) {
  const picker = $('model-picker'), trigger = $('model-trigger'), slider = $('model-effort');
  const setExpanded = expanded => onExpandedChange ? onExpandedChange(expanded) : trigger.setAttribute('aria-expanded', String(expanded));
  const pending = new Map();
  let owner = null, view = 'simple', confirmation = null, error = '', listState = null;
  const current = () => owner !== null && owner === context().key;
  const element = (tag, className, text) => {
    const result = document.createElement(tag); result.className = className; result.textContent = text; return result;
  };

  function place() {
    if (!current()) return;
    const rect = trigger.getBoundingClientRect(), viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
    const panelWidth = Math.min(320, width - 24);
    picker.style.width = `${panelWidth}px`;
    picker.style.left = `${Math.max(left + 12, Math.min(rect.left, left + width - panelWidth - 12))}px`;
    const bottom = Math.min(rect.top - 8, top + height - 12);
    picker.style.top = `${Math.max(top + 12, bottom - picker.offsetHeight)}px`;
    picker.style.maxHeight = `${Math.max(0, bottom - top - 12)}px`;
  }

  function close({ focus = false } = {}) {
    const wasCurrent = current();
    owner = null; error = '';
    if (confirmation) { confirmation.resolve(null); confirmation = null; $('model-ultra-dialog').close(); }
    picker.hidePopover?.(); picker.hidden = true; setExpanded(false);
    if (focus && wasCurrent && !trigger.disabled) trigger.focus({ preventScroll: true });
  }

  function render() {
    if (!current()) return;
    const value = context(), operation = pending.get(owner), busy = Boolean(operation && operation.phase !== 'unknown');
    const model = value.models.find(model => model.id === value.model);
    const efforts = model?.supportedReasoningEfforts || [];
    $('model-picker-title').textContent = view === 'models' ? '选择模型' : '模型与思考力度';
    $('model-picker-back').hidden = view !== 'models';
    $('model-simple').hidden = view !== 'simple'; $('model-list').hidden = view !== 'models';
    $('model-choice-name').textContent = model?.displayName || value.model || '选择模型';
    $('model-choice').disabled = !value.enabled || busy || operation?.phase === 'unknown';
    $('model-effort-section').hidden = !efforts.length;
    const effort = value.effort ?? model?.defaultReasoningEffort;
    const index = efforts.findIndex(entry => entry.reasoningEffort === effort);
    slider.min = '0'; slider.max = String(Math.max(0, efforts.length - 1)); slider.step = '1';
    slider.value = String(Math.max(0, index)); slider.disabled = busy || operation?.phase === 'unknown' || !value.enabled || index < 0 || efforts.length < 2;
    slider.setAttribute('aria-valuetext', effortLabel(effort));
    $('model-effort-value').textContent = effortLabel(effort);
    $('model-effort-first').textContent = effortLabel(efforts[0]?.reasoningEffort);
    $('model-effort-last').textContent = efforts.length > 1 ? effortLabel(efforts.at(-1)?.reasoningEffort) : '';
    $('model-picker-status').textContent = operation?.phase === 'confirming' ? '等待确认…' : busy ? '正在保存…' : value.threadId ? '用于后续回合' : '用于这段新对话';
    $('model-picker-error').textContent = error || operation?.error || '';
    $('model-picker-error').hidden = !$('model-picker-error').textContent;
    $('model-picker-reload').hidden = operation?.phase !== 'unknown';
    $('model-picker-reload').disabled = Boolean(operation?.checking) || !value.connected;
    const disabled = !value.enabled || Boolean(operation);
    if (view === 'models' && (listState?.models !== value.models || listState?.model !== value.model || listState?.disabled !== disabled)) {
      listState = { models: value.models, model: value.model, disabled };
      const focusModel = document.activeElement?.closest('#model-list') ? document.activeElement.dataset.model : null;
      const buttons = value.models.map(candidate => {
        const button = element('button', 'model-option', ''); button.type = 'button';
        button.dataset.model = candidate.id;
        button.setAttribute('role', 'menuitemradio'); button.setAttribute('aria-checked', String(candidate.id === value.model));
        button.tabIndex = candidate.id === value.model ? 0 : -1; button.disabled = disabled;
        const check = element('span', 'model-option-check', candidate.id === value.model ? '✓' : ''); check.setAttribute('aria-hidden', 'true');
        button.append(element('span', '', candidate.displayName || candidate.id), check);
        button.addEventListener('click', () => change(candidate.id, modelEffort(candidate, context().effort)));
        return button;
      });
      if (!buttons.some(button => button.tabIndex === 0) && buttons[0]) buttons[0].tabIndex = 0;
      $('model-list').replaceChildren(...buttons);
      if (focusModel) (buttons.find(button => button.dataset.model === focusModel) || buttons.find(button => button.tabIndex === 0))?.focus({ preventScroll: true });
    }
    place();
  }

  function confirmUltra(restrictedChoice) {
    $('model-ultra-restricted').disabled = !restrictedChoice;
    $('model-ultra-description').textContent = restrictedChoice
      ? `Codex 会使用更长时间思考，并可直接运行命令、访问网络和修改电脑上的文件。你可以切换为“${restrictedChoice.label}”后继续，或保留完全访问。`
      : 'Codex 会使用更长时间思考，并可直接运行命令、访问网络和修改电脑上的文件。当前没有可用的受限权限模式。';
    return new Promise(resolve => {
      confirmation = { resolve, key: owner, restrictedChoice };
      $('model-picker-close').focus({ preventScroll: true }); $('model-ultra-dialog').showModal();
      (restrictedChoice ? $('model-ultra-restricted') : $('model-ultra-cancel')).focus({ preventScroll: true });
    });
  }

  async function change(model, effort) {
    const value = context(), key = owner;
    if (!current() || !value.enabled || pending.has(key) || model === value.model && effort === value.effort) return;
    const fromList = view === 'models';
    const operation = { phase: 'sending' }; pending.set(key, operation); error = ''; view = 'simple';
    render(); picker.scrollTop = 0; onChange();
    if (fromList) $('model-picker-close').focus({ preventScroll: true });
    try {
      const result = await save({ ...value, model, effort });
      if (result?.requiresConfirmation === 'ultraFullAccess' && current() && owner === key) {
        operation.phase = 'confirming'; render();
        const selection = await confirmUltra(result.restrictedChoice);
        if (selection && current() && owner === key && context().enabled) {
          operation.phase = 'sending'; render();
          const confirmed = await save({ ...context(), model, effort, ...selection });
          if (confirmed?.requiresConfirmation) throw new Error('权限已变化，请重新选择模型或思考力度。');
        }
      }
      pending.delete(key);
    }
    catch (cause) {
      if (cause.uncertain) { operation.phase = 'unknown'; operation.error = '设置结果待确认，请重新读取后继续。'; }
      else pending.delete(key);
      if (current() && owner === key) error = cause.message;
      else onError?.(cause.message);
    } finally {
      onChange(); render();
      if (current() && owner === key && fromList) $('model-choice').focus({ preventScroll: true });
    }
  }

  async function check() {
    if (!current()) return;
    const key = owner, operation = pending.get(key);
    if (operation?.phase !== 'unknown' || operation.checking || !context().connected) return;
    operation.checking = true; error = ''; render();
    try { await reload(context()); pending.delete(key); }
    catch (cause) { if (current() && owner === key) error = cause.message; }
    finally { operation.checking = false; onChange(); render(); }
  }

  function open() {
    const value = context();
    if (!value.enabled && !pending.has(value.key)) return;
    owner = value.key; view = 'simple'; error = ''; onOpen?.();
    picker.hidden = false; picker.showPopover?.(); setExpanded(true); render(); picker.scrollTop = 0;
    $('model-choice').focus({ preventScroll: true });
  }
  trigger.addEventListener('click', () => owner === null ? open() : close({ focus: true }));
  $('model-picker-close').addEventListener('click', () => close({ focus: true }));
  $('model-picker-back').addEventListener('click', () => { view = 'simple'; render(); picker.scrollTop = 0; $('model-choice').focus({ preventScroll: true }); });
  $('model-choice').addEventListener('click', () => {
    view = 'models'; render(); picker.scrollTop = 0;
    ($('model-list').querySelector('[aria-checked="true"]') || $('model-list').querySelector('button'))?.focus({ preventScroll: true });
  });
  slider.addEventListener('input', () => {
    const effort = context().models.find(model => model.id === context().model)?.supportedReasoningEfforts?.[Number(slider.value)]?.reasoningEffort;
    $('model-effort-value').textContent = effortLabel(effort); slider.setAttribute('aria-valuetext', effortLabel(effort));
  });
  slider.addEventListener('change', () => {
    const value = context(), effort = value.models.find(model => model.id === value.model)?.supportedReasoningEfforts?.[Number(slider.value)]?.reasoningEffort;
    if (effort) void change(value.model, effort).finally(render);
  });
  $('model-picker-reload').addEventListener('click', check);
  picker.addEventListener('toggle', event => { if (event.newState === 'closed' && owner !== null) close(); });
  document.addEventListener('pointerdown', event => { if (owner !== null && !picker.contains(event.target) && !trigger.contains(event.target) && !confirmation) close(); });
  document.addEventListener('focusin', event => { if (owner !== null && !picker.contains(event.target) && !trigger.contains(event.target) && !confirmation) close(); });
  document.addEventListener('keydown', event => {
    if (owner !== null && !confirmation && event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault(); event.stopPropagation(); close({ focus: true });
    }
  });
  picker.addEventListener('keydown', event => {
    if (confirmation || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close({ focus: true }); }
    else if (event.key === 'Tab') close({ focus: true });
    else if (view === 'models' && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const buttons = [...$('model-list').querySelectorAll('button:not(:disabled)')], index = buttons.indexOf(document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      event.preventDefault(); buttons.forEach((button, i) => { button.tabIndex = i === next ? 0 : -1; }); buttons[next]?.focus();
    }
  });
  $('model-ultra-cancel').addEventListener('click', () => $('model-ultra-dialog').close());
  $('model-ultra-confirm').addEventListener('click', () => {
    const target = confirmation; confirmation = null; $('model-ultra-dialog').close();
    target?.resolve(target.key === context().key && current() ? { confirmFullAccess: true } : null);
  });
  $('model-ultra-restricted').addEventListener('click', () => {
    const target = confirmation;
    if (!target?.restrictedChoice) return;
    confirmation = null; $('model-ultra-dialog').close();
    target.resolve(target.key === context().key && current() ? { permissionSelection: target.restrictedChoice.id } : null);
  });
  $('model-ultra-dialog').addEventListener('close', () => { if (confirmation) { confirmation.resolve(null); confirmation = null; } });
  window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
  window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place);
  return { close, pending: key => pending.has(key), refresh() { if (owner !== null && (!current() || !context().connected)) close(); else render(); } };
}
