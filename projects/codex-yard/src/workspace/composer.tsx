import { ArrowUp, Check, FolderClosed, ShieldAlert, Square } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { baseKeymap, splitBlock } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Schema } from 'prosemirror-model';
import { EditorState, Plugin } from 'prosemirror-state';
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view';
import type { TurnSummary } from '../../lib/codex-protocol.ts';
import type { StartupProject } from '../native/startup-sidebar.ts';
import { browserAtoms, interruptTurn, WorkspaceRequestError, writeAtom } from './host.ts';
import { mergeLiveTurns, type TurnStream } from './turn-stream.ts';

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

function placeholder(label: string) {
  return new Plugin({
    props: {
      decorations({ doc }) {
        if (doc.childCount !== 1 || doc.firstChild?.content.size) return DecorationSet.empty;
        return DecorationSet.create(doc, [Decoration.node(0, doc.content.size, {
          class: 'placeholder', 'data-empty-paragraph': 'true', 'data-placeholder': label,
        })]);
      },
    },
  });
}

type ProjectPicker = { options: StartupProject[]; selected?: StartupProject; select(id?: string): void };

function ProjectRail({ options, selected, select }: ProjectPicker) {
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const label = selected?.label ?? 'Choose project';
  return <div className="yard-source-project-rail">
    <div data-composer-utility-rail="" className="yard-source-project-rail-surface">
      <button type="button" aria-label={label} className="yard-source-project-trigger hover:bg-primary-ghost-hover"
        popoverTarget={id} data-composer-navigation-target="workspace-project">
        <FolderClosed size={14} aria-hidden="true" /><span>{label}</span>
      </button>
    </div>
    <div id={id} ref={menu} popover="auto" aria-label="Workspace projects" className="yard-source-project-menu">
      <button type="button" onClick={() => { select(); menu.current?.hidePopover(); }}>
        {!selected && <Check size={14} aria-hidden="true" />}<span>No project</span>
      </button>
      {options.map(option => <button type="button" key={option.id}
        onClick={() => { select(option.id); menu.current?.hidePopover(); }}>
        {selected?.id === option.id ? <Check size={14} aria-hidden="true" /> : <FolderClosed size={14} aria-hidden />}
        <span>{option.label}</span>
      </button>)}
    </div>
  </div>;
}

const noStream = () => () => {};

export function Composer({ scope, label, settings, projects, stream, historyTurns, onSend }: {
  scope: string; label: string;
  settings?: { modelLabel: string; effort?: string; fullAccess: boolean };
  projects?: ProjectPicker;
  stream?: TurnStream;
  historyTurns?: TurnSummary[];
  onSend?: (text: string) => Promise<void | (() => void)>;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const busy = useRef(false);
  const stopRequested = useRef<string | undefined>(undefined);
  const [stopping, setStopping] = useState<string>();
  const activeTurn = useSyncExternalStore(stream?.subscribe ?? noStream, () => {
    const latest = stream && mergeLiveTurns(historyTurns, stream.read()).at(-1);
    return latest?.status === 'inProgress' ? latest.id : null;
  });
  const [populated, setPopulated] = useState(() => typeof drafts()[scope] === 'string' && !!String(drafts()[scope]).trim());
  const [status, setStatus] = useState<'idle' | 'sending' | 'uncertain'>('idle');
  const [failure, setFailure] = useState<string>();
  useLayoutEffect(() => {
    const saved = drafts()[scope];
    const editor = new EditorView(mount.current!, {
      state: EditorState.create({ doc: content(typeof saved === 'string' ? saved : ''), schema,
        plugins: [placeholder(label), history(), keymap({
          'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo, 'Shift-Enter': splitBlock,
        }), keymap(baseKeymap)] }),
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
      },
    });
    view.current = editor;
    return () => { view.current = null; editor.destroy(); };
  }, [scope, label]);

  async function submit() {
    const editor = view.current;
    if (!editor || !onSend || busy.current || activeTurn) return;
    const doc = editor.state.doc;
    const text = doc.textBetween(0, doc.content.size, '\n');
    if (!text.trim() || editor.composing) return;
    busy.current = true;
    setStatus('sending'); setFailure(undefined);
    try {
      const accepted = await onSend(text);
      // A later edit or a different workspace must not be cleared by this reply.
      if (view.current === editor && editor.state.doc.eq(doc)) editor.dispatch(editor.state.tr.delete(0, doc.content.size));
      setStatus('idle'); busy.current = false;
      accepted?.();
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

  async function stop() {
    if (!stream || !activeTurn || stopRequested.current === activeTurn) return;
    const turnId = activeTurn;
    stopRequested.current = turnId;
    setStopping(turnId);
    setFailure(undefined);
    try { await interruptTurn(stream.threadId, turnId); }
    catch (error) {
      if (stopRequested.current !== turnId) return;
      stopRequested.current = undefined;
      setStopping(undefined);
      setFailure(error instanceof Error ? error.message : String(error));
    }
  }

  const home = scope === 'new-conversation';
  return <form className="min-w-0 w-full" data-codex-composer-root="" data-composer-placement={home ? 'home' : 'thread'}
    onSubmit={event => { event.preventDefault(); void submit(); }}>
    {failure && <p className="yard-source-composer-error" role="alert">{failure}</p>}
    {projects && <ProjectRail {...projects} />}
    <div className="_ComposerLayoutRoot_5est5_2 gap-2" data-composer-layout="multiline" data-composer-padding-variant="none"
      data-composer-radius-variant="default" data-composer-density="default" data-composer-surface-overflow="visible"
      data-composer-surface-variant="default" data-composer-utility-bar-variant={home ? 'home' : undefined}>
      <div className="_ComposerLayoutBody_5est5_2" data-composer-layout="multiline" data-composer-body="">
        <div className="_ComposerLayoutInput_5est5_2 flex-grow overflow-y-auto" data-composer-layout="multiline" data-composer-spacing="default"
          data-composer-input-variant="default" data-composer-input="">
          <div ref={mount} className="text-size-chat leading-[var(--composer-editor-line-height,1.35)] min-h-[var(--composer-editor-min-height,2.5rem)] _RichTextInput_1ev2o_1 _composer_ilwj8_1"
            data-rich-text-layout="multiline" data-composer-input-layout="multiline" onKeyDownCapture={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey ||
                  event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || view.current?.composing) return;
              event.preventDefault();
              if (!event.repeat) void submit();
            }} />
        </div>
        <div className="yard-source-composer-footer">
          {settings?.fullAccess && <span className="yard-source-permission"><ShieldAlert size={14} aria-hidden="true" />Full access</span>}
          {settings?.modelLabel && <span className="yard-source-model"><span className="truncate">{settings.modelLabel}</span>
            {settings.effort && <span className="text-tertiary">{settings.effort}</span>}
          </span>}
          {activeTurn ? <button type="button" title="Stop generating" aria-label="Stop generating" className="yard-source-send"
            disabled={stopping === activeTurn} onClick={() => void stop()}>
            <Square size={10} fill="currentColor" aria-hidden="true" />
          </button> : <button type="submit" title="Send message" aria-label="Send message" className="yard-source-send"
            disabled={!onSend || !populated || status !== 'idle'} aria-busy={status === 'sending'}>
            <ArrowUp size={16} aria-hidden="true" />
          </button>}
        </div>
      </div>
    </div>
  </form>;
}
