import { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { parseFileReferenceMessage } from '../public/file-references.mjs';

interface QueuedSubmission {
  id: string;
  text?: string;
  input?: { type: string; text?: string; [key: string]: unknown }[];
  editable?: boolean;
}
interface QueueSnapshot {
  scope: string;
  items: QueuedSubmission[];
  uncertain: Set<string>;
  available: boolean;
  submissionPending: boolean;
  canEdit: boolean;
  canReorder: boolean;
  active: boolean;
}
interface QueueActions {
  bind: (row: HTMLLIElement, handle: HTMLButtonElement) => (() => void) | void;
  edit: (item: QueuedSubmission) => void;
  remove: (item: QueuedSubmission) => void;
  start: (item: QueuedSubmission) => void;
  reorder: (index: number, offset: number) => void;
}
function QueueRow({ item, index, state, actions }: { item: QueuedSubmission; index: number; state: QueueSnapshot; actions: QueueActions }) {
  const row = useRef<HTMLLIElement>(null), handle = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => actions.bind(row.current!, handle.current!), [actions]);
  const original = item.text || (item.input || []).filter(input => input.type === 'text').map(input => input.text).join('\n');
  const context = parseFileReferenceMessage(original);
  const text = (context?.text ?? original) || context?.files.map(file => file.name).join('、')
    || context?.pastedTexts?.map(file => file.preview || '粘贴文本').join('、') || (context?.selectedTexts?.length ? '选中文字' : '附件消息');
  const attachments = (item.input || []).filter(input => input.type !== 'text').length + (context?.files.length || 0)
    + (context?.pastedTexts?.length || 0) + (context?.selectedTexts?.length || 0);
  const uncertain = state.uncertain.has(item.id), disabled = !state.available || uncertain;
  const title = (uncertain ? '操作结果待核对\n' : '') + (context?.text ?? original)
    + (context ? `\n${[...context.files, ...(context.pastedTexts || [])].map(file => file.path).join('\n')}` : '')
    + (attachments ? `\n附带 ${attachments} 项上下文` : '');
  const sendLabel = state.active ? '立即补充这条消息' : '立即发送这条消息';
  return <li ref={row} className={`queued-message${uncertain ? ' queue-uncertain' : ''}`} data-queue-id={item.id}>
    <button ref={handle} type="button" className="queue-action queue-drag-handle" data-reorder="true"
      title="拖动排序；方向键上下移动" aria-label={`调整第 ${index + 1} 条待发送消息的顺序`} disabled={!state.canReorder}>⠿</button>
    {uncertain ? <small className="queue-attachments">待核对</small> : null}
    <span className="queued-message-text" title={title}>{text}</span>
    {attachments ? <small className="queue-attachments">+{attachments}</small> : null}
    <span className="queue-actions">
      <button type="button" className="queue-action" title="编辑待发送消息" aria-label="编辑待发送消息" data-edit="true"
        disabled={disabled || item.editable === false || !state.canEdit || state.submissionPending} onClick={() => actions.edit(item)}>✎</button>
      <button type="button" className="queue-action" title="上移待发送消息" aria-label="上移待发送消息" data-reorder="true"
        disabled={!state.canReorder || index === 0} onClick={() => actions.reorder(index, -1)}>↑</button>
      <button type="button" className="queue-action" title="下移待发送消息" aria-label="下移待发送消息" data-reorder="true"
        disabled={!state.canReorder || index === state.items.length - 1} onClick={() => actions.reorder(index, 1)}>↓</button>
      <button type="button" className="queue-action" title={sendLabel} aria-label={sendLabel} data-submission="true"
        disabled={disabled || state.submissionPending} onClick={() => actions.start(item)}>{state.active ? '↳' : '▶'}</button>
      <button type="button" className="queue-action" title="删除待发送消息" aria-label="删除待发送消息"
        disabled={disabled} onClick={() => actions.remove(item)}>×</button>
    </span>
  </li>;
}

export function createQueueList(element: HTMLOListElement, actions: QueueActions) {
  const root = createRoot(element);
  let disposed = false, scope = '', pendingFocus: HTMLButtonElement | null = null;
  const cancelFocus = (event: Event) => {
    if (event.type === 'pointerdown' || event.target !== document.body && event.target !== pendingFocus) pendingFocus = null;
  };
  document.addEventListener('pointerdown', cancelFocus, true);
  document.addEventListener('focusin', cancelFocus);
  return {
    update(state: QueueSnapshot) {
      if (disposed) return;
      if (scope !== state.scope) { scope = state.scope; pendingFocus = null; }
      const focused = document.activeElement;
      if (focused && element.contains(focused) && focused.matches('button.queue-drag-handle')) pendingFocus = focused as HTMLButtonElement;
      flushSync(() => root.render(state.items.map((item, index) =>
        <QueueRow key={`${state.scope}:${item.id}`} item={item} index={index} state={state} actions={actions} />)));
      // Native disabled buttons lose focus while the controller reads back a
      // move. Wait for that same handle to become available again.
      if (pendingFocus && !pendingFocus.isConnected) pendingFocus = null;
      if (pendingFocus && !pendingFocus.disabled && document.activeElement === document.body) {
        pendingFocus.focus({ preventScroll: true }); pendingFocus = null;
      }
    },
    dispose() { if (!disposed) {
      disposed = true; pendingFocus = null;
      document.removeEventListener('pointerdown', cancelFocus, true); document.removeEventListener('focusin', cancelFocus);
      flushSync(() => root.unmount());
    } },
  };
}
