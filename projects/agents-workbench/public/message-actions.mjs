import { parseFileReferenceMessage } from './file-references.mjs';
import { itemText } from './state.mjs';

export function messageCopyText(item, turnStatus) {
  if (item.type === 'userMessage') {
    const original = (item.content || []).filter(part => part.type === 'text').map(part => part.text).join('\n');
    const text = parseFileReferenceMessage(original)?.text ?? original;
    return text.trim() ? text : null;
  }
  if (item.type === 'plan') {
    const text = itemText(item);
    return (item._complete || ['completed', 'interrupted', 'failed'].includes(turnStatus)) && text.trim() ? text : null;
  }
  const independent = item.delivery === 'async' || item.requestUserInputAsync != null;
  if (item.type !== 'agentMessage' || !['completed', 'interrupted', 'failed'].includes(turnStatus) && !(independent && item._complete)) return null;
  const text = itemText(item).trim();
  return text || null;
}

const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>';
const COPIED_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';

// Both the React message view and the specialized DOM viewers use this state.
export function createCopyAction({ role, label, showNotice, isConnected }) {
  let timer, revision = 0, disposed = false;
  const listeners = new Set();
  const copyLabel = label || ({ user: '复制消息', assistant: '复制回答', code: '复制代码', plan: '复制计划' })[role];
  const blockRepeatedCopy = role === 'code' || role === 'plan';
  const copiedStatus = role === 'code' ? '代码已复制' : role === 'plan' ? '计划已复制' : '消息已复制';
  /** @type {{ text: string | null, copied: boolean, disabled: boolean, label: string, status: string }} */
  let snapshot = { text: null, copied: false, disabled: false, label: copyLabel, status: '' };

  function publish(copied, disabled) {
    snapshot = { ...snapshot, copied, disabled, label: copied ? '已复制' : copyLabel, status: copied ? copiedStatus : '' };
    for (const notify of listeners) notify();
  }

  async function copy() {
    if (disposed || snapshot.text === null || snapshot.disabled) return;
    const copiedText = snapshot.text;
    const copiedRevision = revision;
    clearTimeout(timer);
    publish(false, true);
    try {
      await navigator.clipboard.writeText(copiedText);
      if (disposed || revision !== copiedRevision || isConnected() === false) return;
      clearTimeout(timer);
      publish(true, blockRepeatedCopy);
      timer = setTimeout(() => {
        if (!disposed && revision === copiedRevision) publish(false, false);
      }, role === 'user' ? 1500 : 2000);
    } catch {
      if (!disposed && revision === copiedRevision && isConnected() !== false) showNotice('未能访问剪贴板，请允许浏览器访问剪贴板后重试。');
    } finally {
      if (!disposed && revision === copiedRevision) publish(snapshot.copied, blockRepeatedCopy && snapshot.copied);
    }
  }

  return {
    copy,
    getSnapshot: () => snapshot,
    subscribe(notify) { listeners.add(notify); return () => { listeners.delete(notify); }; },
    update(value) {
      if (disposed || snapshot.text === value) return;
      snapshot = { ...snapshot, text: value };
      revision++;
      clearTimeout(timer);
      publish(false, false);
    },
    dispose() { disposed = true; revision++; clearTimeout(timer); listeners.clear(); },
  };
}

export function createMessageActions({ role, label, showNotice }) {
  const element = document.createElement('div');
  element.className = 'message-actions';
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'message-copy';
  const status = document.createElement('span');
  status.className = 'sr-only'; status.setAttribute('role', 'status');
  element.append(button, status);
  const action = createCopyAction({ role, label, showNotice, isConnected: () => element.isConnected });
  function paint() {
    const snapshot = action.getSnapshot();
    button.innerHTML = snapshot.copied ? COPIED_ICON : COPY_ICON;
    button.setAttribute('aria-label', snapshot.label); button.title = snapshot.label;
    button.disabled = snapshot.disabled;
    element.classList.toggle('is-copied', snapshot.copied);
    status.textContent = snapshot.status;
    element.hidden = button.hidden = snapshot.text === null;
  }
  action.subscribe(paint); paint();
  button.addEventListener('click', action.copy);
  return {
    element, copy: action.copy, update: action.update, dispose: action.dispose,
    get hasText() { return action.getSnapshot().text !== null; },
  };
}
