import { createRef, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

interface EditorState {
  text: string;
  phase: 'editing' | 'sending' | 'unknown' | 'retryable';
  checking: boolean;
  canSend: boolean;
  available: boolean;
  status: string;
}
interface EditorActions {
  onText: (text: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>, text: string) => void;
  onCancel: () => void;
  onCheck: () => void;
  onSubmit: () => void;
}
function editorRefs() {
  return { form: createRef<HTMLFormElement>(), textarea: createRef<HTMLTextAreaElement>(), actions: createRef<HTMLDivElement>() };
}
function MessageEditorForm({ state, actions, refs }: { state: EditorState; actions: EditorActions; refs: ReturnType<typeof editorRefs> }) {
  const composing = useRef(false), editing = state.phase === 'editing', retryable = state.phase === 'retryable';
  return <form ref={refs.form} className="message-edit-form" aria-busy={state.phase === 'sending' || state.checking}
    onSubmit={event => { event.preventDefault(); actions.onSubmit(); }}>
    <textarea ref={refs.textarea} className="message-edit-input" aria-label="编辑消息" placeholder="编辑消息" maxLength={64000} rows={3}
      value={state.text} readOnly={!editing} onChange={event => actions.onText(event.currentTarget.value)}
      onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
      onKeyDown={event => {
        if (event.defaultPrevented || composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
        actions.onKeyDown(event, event.currentTarget.value);
      }} />
    <p className="message-edit-status" role="status" hidden={!state.status}>{state.status}</p>
    <div ref={refs.actions} className="message-edit-actions">
      <button type="button" className="button" hidden={!editing && !retryable} disabled={state.checking} onClick={actions.onCancel}>
        {retryable ? '保留回退并结束编辑' : '取消'}
      </button>
      <button type="button" className="button" hidden={state.phase !== 'unknown'} disabled={state.checking || !state.available} onClick={actions.onCheck}>核对结果</button>
      <button type="submit" className="button dark" hidden={state.phase === 'unknown'} disabled={state.checking || !state.canSend}>
        {state.phase === 'sending' ? '正在发送…' : retryable ? '重试发送' : '发送'}
      </button>
    </div>
  </form>;
}

export function createMessageEditorForm(text: string, actions: EditorActions) {
  // This stable mount can move between the inline message and recovery area.
  const element = document.createElement('div'); element.className = 'message-edit-mount';
  const root = createRoot(element), refs = editorRefs();
  const render = (state: EditorState) => flushSync(() => root.render(<MessageEditorForm state={state} actions={actions} refs={refs} />));
  render({ text, phase: 'editing', checking: false, canSend: false, available: false, status: '' });
  let disposed = false;
  return {
    element, form: refs.form.current!, textarea: refs.textarea.current!, actions: refs.actions.current!,
    update(state: EditorState) { if (!disposed) render(state); },
    dispose() { if (!disposed) { disposed = true; flushSync(() => root.unmount()); element.remove(); } },
  };
}
