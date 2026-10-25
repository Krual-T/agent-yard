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

export function createMessageActions({ role, label, showNotice }) {
  const element = document.createElement('div');
  element.className = 'message-actions';
  element.hidden = true;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'message-copy';
  button.hidden = true;
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  element.append(button, status);
  let text = null, timer, revision = 0;
  const copyLabel = label || ({ user: '复制消息', assistant: '复制回答', code: '复制代码', plan: '复制计划' })[role];
  const blockRepeatedCopy = role === 'code' || role === 'plan';
  const copiedStatus = role === 'code' ? '代码已复制' : role === 'plan' ? '计划已复制' : '消息已复制';

  function feedback(copied) {
    button.innerHTML = copied ? COPIED_ICON : COPY_ICON;
    button.setAttribute('aria-label', copied ? '已复制' : copyLabel);
    button.title = copied ? '已复制' : copyLabel;
    element.classList.toggle('is-copied', copied);
    status.textContent = copied ? copiedStatus : '';
  }
  feedback(false);

  button.addEventListener('click', async () => {
    if (text === null || button.disabled) return;
    const copiedText = text;
    const copiedRevision = revision;
    clearTimeout(timer);
    feedback(false);
    button.disabled = true;
    try {
      await navigator.clipboard.writeText(copiedText);
      if (revision !== copiedRevision || element.isConnected === false) return;
      clearTimeout(timer);
      feedback(true);
      timer = setTimeout(() => {
        if (revision !== copiedRevision) return;
        feedback(false);
        button.disabled = false;
      }, role === 'user' ? 1500 : 2000);
    } catch {
      if (revision === copiedRevision && element.isConnected !== false) showNotice('未能访问剪贴板，请允许浏览器访问剪贴板后重试。');
    } finally {
      if (revision === copiedRevision) button.disabled = blockRepeatedCopy && element.classList.contains('is-copied');
    }
  });

  return {
    element,
    get hasText() { return text !== null; },
    update(value) {
      if (text === value) return;
      text = value;
      revision++;
      clearTimeout(timer);
      feedback(false);
      button.disabled = false;
      element.hidden = text === null;
      button.hidden = text === null;
    },
  };
}
