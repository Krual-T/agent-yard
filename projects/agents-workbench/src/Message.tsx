import { createRef, useLayoutEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createCopyAction } from '../public/message-actions.mjs';

type MessageType = 'userMessage' | 'agentMessage' | 'plan';
interface PlanContent { planKey: string; planText: string; planCwd?: string }
interface PlanView { title: string; ready: boolean; opened: boolean; implement: boolean }
interface EditorView { visible: boolean; editing: boolean; onEdit: () => void; form: HTMLElement | null }
interface MessageState { showMore: boolean; plan: PlanView; editor: EditorView }
interface MessageOptions {
  id: string;
  type: MessageType;
  readOnly: boolean;
  showNotice: (message: string) => void;
  openMenu: (button: HTMLButtonElement) => void;
  openPlan: (plan: PlanContent) => void;
  downloadPlan: (text: string) => void;
  implementPlan: (text: string) => void;
}

function messageRefs() {
  return {
    content: createRef<HTMLDivElement>(), actions: createRef<HTMLDivElement>(), more: createRef<HTMLButtonElement>(),
    edit: createRef<HTMLButtonElement>(), editor: createRef<HTMLDivElement>(),
    planTitle: createRef<HTMLSpanElement>(), planOpen: createRef<HTMLButtonElement>(),
    planDownload: createRef<HTMLButtonElement>(), planPreviewOpen: createRef<HTMLButtonElement>(), planFooter: createRef<HTMLDivElement>(),
  };
}

function MessageContent({ options, state, refs, copy, plan }: {
  options: MessageOptions; state: MessageState; refs: ReturnType<typeof messageRefs>;
  copy: ReturnType<typeof createCopyAction>; plan: PlanContent;
}) {
  const snapshot = useSyncExternalStore(copy.subscribe, copy.getSnapshot, copy.getSnapshot);
  const user = options.type === 'userMessage', isPlan = options.type === 'plan';
  const editing = user && state.editor.editing;
  useLayoutEffect(() => {
    if (state.editor.form && refs.editor.current && state.editor.form.parentElement !== refs.editor.current) {
      refs.editor.current.replaceChildren(state.editor.form);
    } else if (!state.editor.form) refs.editor.current?.replaceChildren();
  }, [state.editor.form, refs]);
  const actions = <div ref={refs.actions} className={`message-actions${snapshot.copied ? ' is-copied' : ''}`}
    hidden={editing || snapshot.text === null && !state.showMore && !state.editor.visible}>
    <button type="button" className="message-copy" hidden={snapshot.text === null} disabled={snapshot.disabled}
      aria-label={snapshot.label} title={snapshot.label} onClick={() => { void copy.copy(); }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={snapshot.copied ? 1.8 : 1.6} aria-hidden="true">
        {snapshot.copied ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>}
      </svg>
    </button>
    <span className="sr-only" role="status">{snapshot.status}</span>
    {options.type === 'agentMessage' && !options.readOnly ? <button ref={refs.more} type="button" className="message-more"
      hidden={!state.showMore} aria-label="更多回答操作" aria-haspopup="menu" aria-expanded="false" title="更多操作"
      onClick={event => options.openMenu(event.currentTarget)}>⋯</button> : null}
    {user && !options.readOnly ? <button ref={refs.edit} type="button" className="message-copy message-edit" hidden={!state.editor.visible}
      aria-label="编辑消息" title="编辑消息" onClick={state.editor.onEdit}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" /></svg>
    </button> : null}
  </div>;
  if (isPlan) {
    const label = state.plan.opened ? '关闭计划侧栏' : '在侧栏打开计划';
    return <>
      <div className="message-plan-card">
        <div className="message-plan-header">
          <span ref={refs.planTitle} className="message-plan-title">{state.plan.title}</span>
          <div className="message-plan-controls">
            <button ref={refs.planDownload} type="button" className="message-plan-download" hidden={!state.plan.ready}
              aria-label="下载计划" title="下载计划" onClick={() => options.downloadPlan(plan.planText)}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M10 3v9m-3-3 3 3 3-3M4 13v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" /></svg>
            </button>
            {actions}
            <button ref={refs.planOpen} type="button" className="message-plan-open" hidden={!state.plan.ready}
              aria-label={label} title={label} aria-expanded={state.plan.opened} onClick={() => options.openPlan(plan)}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2" /><path d="M12 3v14" /></svg>
            </button>
          </div>
        </div>
        <div className="message-plan-preview">
          <div ref={refs.content} className="message-content" inert aria-hidden="true" />
          <button ref={refs.planPreviewOpen} type="button" className="message-plan-preview-open" hidden={!state.plan.ready}
            aria-label="查看完整计划" onClick={() => options.openPlan(plan)} />
        </div>
      </div>
      <div ref={refs.planFooter} className="message-plan-footer" hidden={!state.plan.implement}>
        {state.plan.implement ? <button type="button" className="implement-plan" onClick={() => options.implementPlan(plan.planText)}>实现此计划</button> : null}
      </div>
    </>;
  }
  return <>
    <div ref={refs.content} className={user ? 'message-user-content' : 'message-content'} />
    {actions}
    {user ? <div ref={refs.editor} className="message-editor-slot" hidden={!editing} /> : null}
  </>;
}

export function createMessageView(options: MessageOptions) {
  // The turn renderer places this stable host; React owns its message children.
  // Markdown and attachments only write into the empty content ref above.
  const element = document.createElement('article');
  element.className = `message ${options.type === 'userMessage' ? 'user' : 'agent'}${options.type === 'plan' ? ' message-plan' : ''}`;
  element.dataset.itemId = options.id;
  if (options.type === 'userMessage') element.setAttribute('aria-label', '你的消息');
  const refs = messageRefs(), root = createRoot(element);
  const plan: PlanContent = { planKey: '', planText: '' };
  const copy = createCopyAction({ role: options.type === 'userMessage' ? 'user' : options.type === 'plan' ? 'plan' : 'assistant',
    label: undefined, showNotice: options.showNotice, isConnected: () => element.isConnected });
  let state: MessageState = { showMore: false, plan: { title: '计划', ready: false, opened: false, implement: false },
    editor: { visible: false, editing: false, form: null, onEdit: () => {} } };
  const render = () => flushSync(() => root.render(<MessageContent options={options} state={state} refs={refs} copy={copy} plan={plan} />));
  render();
  return {
    element, content: refs.content.current!,
    actions: {
      element: refs.actions.current!, copy: copy.copy,
      get hasText() { return copy.getSnapshot().text !== null; },
      update(value: string | null) { flushSync(() => copy.update(value)); },
    },
    more: refs.more.current ?? undefined,
    plan: options.type === 'plan' ? plan : undefined,
    planTitle: refs.planTitle.current, planOpen: refs.planOpen.current, planDownload: refs.planDownload.current,
    planPreviewOpen: refs.planPreviewOpen.current, planFooter: refs.planFooter.current,
    renderMessage(next: { copyText: string | null; showMore: boolean; plan?: PlanView }) {
      state = { ...state, showMore: next.showMore, plan: next.plan ?? state.plan };
      flushSync(() => { copy.update(next.copyText); root.render(<MessageContent options={options} state={state} refs={refs} copy={copy} plan={plan} />); });
    },
    renderEditor(next: EditorView) { state = { ...state, editor: next }; render(); },
    disposeMessage() { copy.dispose(); flushSync(() => root.unmount()); },
  };
}
