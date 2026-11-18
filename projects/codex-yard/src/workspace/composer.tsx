import { ArrowUp } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { baseKeymap } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Schema } from 'prosemirror-model';
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { browserAtoms, WorkspaceRequestError, writeAtom } from './host.ts';

const draftKey = 'composer-prompt-drafts-v1';
const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'text*', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
    text: {},
  },
});

function drafts() {
  const value = browserAtoms()[draftKey];
  return (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
}

function content(text: string) {
  return schema.node('doc', null, text.split('\n').map(line => schema.node('paragraph', null, line ? schema.text(line) : undefined)));
}

export function Composer({ scope, label, model, onSend }: {
  scope: string; label: string; model?: string; onSend?: (text: string) => Promise<void>;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const busy = useRef(false);
  const [populated, setPopulated] = useState(() => typeof drafts()[scope] === 'string' && !!String(drafts()[scope]).trim());
  const [status, setStatus] = useState<'idle' | 'sending' | 'uncertain'>('idle');
  const [failure, setFailure] = useState<string>();
  useLayoutEffect(() => {
    const saved = drafts()[scope];
    const editor = new EditorView(mount.current!, {
      state: EditorState.create({ doc: content(typeof saved === 'string' ? saved : ''), schema,
        plugins: [history(), keymap({ 'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo }), keymap(baseKeymap)] }),
      attributes: { 'data-codex-composer': 'true', 'data-composer-markdown': '', 'aria-label': label,
        'aria-multiline': 'true', 'aria-placeholder': label, role: 'textbox', tabindex: '0', dir: 'auto' },
      dispatchTransaction(transaction) {
        const next = editor.state.apply(transaction);
        editor.updateState(next);
        if (transaction.docChanged) {
          const current = drafts();
          const text = next.doc.textBetween(0, next.doc.content.size, '\n');
          setPopulated(!!text.trim());
          if (text) current[scope] = text;
          else delete current[scope];
          void writeAtom(draftKey, current).catch(console.error);
        }
        updatePlaceholder();
      },
    });
    view.current = editor;
    function updatePlaceholder() {
      const paragraph = editor.dom.firstElementChild;
      if (!paragraph) return;
      const empty = editor.state.doc.childCount === 1 && !editor.state.doc.textContent;
      paragraph.classList.toggle('placeholder', empty);
      if (empty) {
        paragraph.setAttribute('data-empty-paragraph', 'true');
        paragraph.setAttribute('data-placeholder', label);
      } else {
        paragraph.removeAttribute('data-empty-paragraph');
        paragraph.removeAttribute('data-placeholder');
      }
    }
    updatePlaceholder();
    return () => { view.current = null; editor.destroy(); };
  }, [scope, label]);

  async function submit() {
    const editor = view.current;
    if (!editor || !onSend || busy.current) return;
    const doc = editor.state.doc;
    const text = doc.textBetween(0, doc.content.size, '\n');
    if (!text.trim() || editor.composing) return;
    busy.current = true;
    setStatus('sending'); setFailure(undefined);
    try {
      await onSend(text);
      // A later edit or a different workspace must not be cleared by this reply.
      if (view.current === editor && editor.state.doc.eq(doc)) editor.dispatch(editor.state.tr.delete(0, doc.content.size));
      setStatus('idle'); busy.current = false;
    } catch (error) {
      if (error instanceof WorkspaceRequestError && error.uncertain) {
        setStatus('uncertain');
        setFailure('Delivery is unknown. Check the conversation before trying again.');
      } else {
        setFailure(error instanceof Error ? error.message : String(error));
        setStatus('idle'); busy.current = false;
      }
    }
  }

  return <form className="min-w-0 w-full" data-codex-composer-root="" data-composer-placement={scope === 'new-conversation' ? 'home' : 'thread'}
    onSubmit={event => { event.preventDefault(); void submit(); }}>
    {failure && <p className="yard-source-composer-error" role="alert">{failure}</p>}
    <div className="_ComposerLayoutRoot_5est5_2 gap-2" data-composer-layout="multiline" data-composer-padding-variant="none"
      data-composer-radius-variant="default" data-composer-density="default" data-composer-surface-overflow="visible" data-composer-surface-variant="default">
      <div className="_ComposerLayoutBody_5est5_2" data-composer-layout="multiline" data-composer-body="">
        <div className="_ComposerLayoutInput_5est5_2 flex-grow overflow-y-auto" data-composer-layout="multiline" data-composer-spacing="default"
          data-composer-input-variant="default" data-composer-input="">
          <div ref={mount} className="text-size-chat leading-[var(--composer-editor-line-height,1.35)] min-h-[var(--composer-editor-min-height,2.5rem)] _RichTextInput_1ev2o_1 _composer_ilwj8_1"
            data-rich-text-layout="multiline" data-composer-input-layout="multiline" />
        </div>
        <div className="yard-source-composer-footer">
          {model && <span className="yard-source-model">{model}</span>}
          <button type="submit" title="Send message" aria-label="Send message" className="yard-source-send"
            disabled={!onSend || !populated || status !== 'idle'} aria-busy={status === 'sending'}>
            <ArrowUp size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  </form>;
}
