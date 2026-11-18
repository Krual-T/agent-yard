import { ArrowUp, Check, FolderClosed, Mic, Square, X } from 'lucide-react';
import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore, type Ref } from 'react';
import { baseKeymap, splitBlock } from 'prosemirror-commands';
import { closeHistory, history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Fragment, Schema, type Node } from 'prosemirror-model';
import { EditorState, Plugin, Selection } from 'prosemirror-state';
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view';
import type { TurnSummary } from '../../lib/codex-protocol.ts';
import type { StartupProject } from '../native/startup-sidebar.ts';
import { browserAtoms, interruptTurn, WorkspaceRequestError, writeAtom } from './host.ts';
import { ComposerToolbar, FullAccessNotice, useComposerOptions } from './composer-options.tsx';
import { AttachmentCard, AttachmentPicker, useComposerAttachments } from './composer-attachments.tsx';
import type { PromptAttachment } from './composer-input.ts';
import { outputPluginMarkup, outputPluginPath, outputPluginSegments, outputTypes, type OutputType } from './output-types.ts';
import { mergeLiveTurns, type TurnStream } from './turn-stream.ts';
import { CommandApprovalCard, useCommandApproval } from './command-approvals.tsx';

const draftKey = 'composer-prompt-drafts-v1';
const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'inline*', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
    text: { group: 'inline' },
    outputPlugin: {
      inline: true, group: 'inline', atom: true, attrs: { kind: {} },
      leafText: node => outputPluginMarkup(outputType(node)),
      toDOM: node => {
        const type = outputType(node);
        return ['span', { class: '_Mention_a4hbb_2 yard-source-output-mention', 'plugin-mention-path': outputPluginPath(type),
          'plugin-mention-name': type.label, 'data-appearance': 'inline-mention', 'data-layout': 'inline-flow',
          'data-font-weight': 'medium', 'data-tone': 'accent', contenteditable: 'false' },
        ['span', { 'aria-hidden': 'true' }], type.label];
      },
      parseDOM: [{ tag: 'span[plugin-mention-path]', getAttrs: (element: HTMLElement) => {
        const output = outputTypes.find(type => outputPluginPath(type) === element.getAttribute('plugin-mention-path'));
        return output ? { kind: output.kind } : false;
      } }],
    },
  },
});

function drafts() {
  const value = browserAtoms()[draftKey];
  return (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
}

function outputType(node: Node) {
  return outputTypes.find(type => type.kind === node.attrs.kind)!;
}

function outputPlugin(type: OutputType) {
  return schema.node('outputPlugin', { kind: type.kind });
}

function content(text: string) {
  return schema.node('doc', null, text.split('\n').map(line => schema.node('paragraph', null,
    line ? outputPluginSegments(line).map(segment => typeof segment === 'string' ? schema.text(segment) : outputPlugin(segment)) : undefined)));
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

type ProjectPicker = { menuId: string; options: StartupProject[]; selected?: StartupProject; select(id?: string): void };

function ProjectRail({ menuId, options, selected, select }: ProjectPicker) {
  const menu = useRef<HTMLDivElement>(null);
  const label = selected?.label ?? 'Choose project';
  return <div className="yard-source-project-rail">
    <div data-composer-utility-rail="" className="yard-source-project-rail-surface">
      <button type="button" aria-label={selected ? 'Change project: ' + label : label} className="yard-source-project-trigger hover:bg-primary-ghost-hover"
        popoverTarget={menuId} data-composer-navigation-target="workspace-project" data-selected={selected ? '' : undefined}>
        <FolderClosed size={16} aria-hidden="true" /><span>{label}</span>
      </button>
      {selected && <button type="button" className="yard-source-project-clear"
        onClick={() => select()} title="Don't work in a project" aria-label="Don't work in a project">
        <X size={12} aria-hidden="true" />
      </button>}
    </div>
    <div id={menuId} ref={menu} popover="auto" aria-label="Workspace projects" className="yard-source-project-menu">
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

export type ComposerHandle = { appendOutput(type: OutputType): void; focus(): void };

export function Composer({ ref, scope, label, projectId, projects, stream, historyTurns, onSend, destinationKnown = true }: {
  ref?: Ref<ComposerHandle>;
  scope: string; label: string;
  projectId?: string;
  destinationKnown?: boolean;
  projects?: ProjectPicker;
  stream?: TurnStream;
  historyTurns?: TurnSummary[];
  onSend?: (text: string, permissionChoice: string | undefined, attachments: readonly PromptAttachment[]) => Promise<void | (() => void)>;
}) {
  const hostId = stream?.hostId ?? 'local';
  const options = useComposerOptions(stream?.threadId, projectId, hostId, destinationKnown);
  const attachments = useComposerAttachments(JSON.stringify([scope, projectId]), hostId);
  const mount = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const busy = useRef(false);
  const stopRequested = useRef<string | undefined>(undefined);
  const [stopping, setStopping] = useState<string>();
  const approval = useCommandApproval(stream?.threadId, hostId);
  const activeTurn = useSyncExternalStore(stream?.subscribe ?? noStream, () => {
    const latest = stream && mergeLiveTurns(historyTurns, stream.read()).at(-1);
    return latest?.status === 'inProgress' ? latest.id : null;
  });
  const [populated, setPopulated] = useState(() => typeof drafts()[scope] === 'string' && !!String(drafts()[scope]).trim());
  const [status, setStatus] = useState<'idle' | 'sending' | 'uncertain'>('idle');
  const [failure, setFailure] = useState<string>();
  useImperativeHandle(ref, () => ({
    focus() { view.current?.focus(); },
    appendOutput(type) {
      const editor = view.current;
      if (!editor || editor.composing) return;
      const { state } = editor;
      const transaction = closeHistory(state.tr).setSelection(Selection.atEnd(state.doc));
      const prefix = state.doc.lastChild?.content.size && !/\s$/.test(state.doc.lastChild.textContent) ? ' ' : '';
      const prompt = Fragment.fromArray([schema.text(prefix + 'Create a new ' + type.kind + ' with '), outputPlugin(type),
        schema.text('. Start by asking me what it should be about.')]);
      editor.dispatch(transaction.replaceWith(transaction.selection.from, transaction.selection.to, prompt));
      editor.dispatch(closeHistory(editor.state.tr));
    },
  }), []);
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
    if (!editor || !onSend || busy.current || activeTurn || approval || options.pending || attachments.pending) return;
    const doc = editor.state.doc;
    const text = doc.textBetween(0, doc.content.size, '\n');
    if ((!text.trim() && !attachments.items.length) || editor.composing) return;
    busy.current = true;
    setStatus('sending'); setFailure(undefined);
    try {
      const sent = attachments.items;
      const accepted = await onSend(text, options.draftPermission?.id, sent.flatMap(row => row.file ? [row.file] : []));
      // A later edit or a different workspace must not be cleared by this reply.
      if (view.current === editor && editor.state.doc.eq(doc)) editor.dispatch(editor.state.tr.delete(0, doc.content.size));
      attachments.remove(sent.map(row => row.id));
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
    try { await interruptTurn(stream.threadId, turnId, stream.hostId); }
    catch (error) {
      if (stopRequested.current !== turnId) return;
      stopRequested.current = undefined;
      setStopping(undefined);
      setFailure(error instanceof Error ? error.message : String(error));
    }
  }

  const home = scope === 'new-conversation';
  return <form className="min-w-0 w-full" data-codex-composer-root="" data-composer-placement={home ? 'home' : 'thread'}
    onSubmit={event => { event.preventDefault(); void submit(); }}
    onPasteCapture={event => {
      const files = Array.from(event.clipboardData.files);
      if (!files.length || event.clipboardData.getData('text/plain').trim()) return;
      event.preventDefault();
      attachments.add(files);
    }}
    onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
    onDropCapture={event => {
      const files = Array.from(event.dataTransfer.files);
      if (!files.length) return;
      event.preventDefault();
      attachments.add(files);
    }}>
    {(failure || options.failure || attachments.error) && <p className="yard-source-composer-error" role="alert">{failure ?? options.failure ?? attachments.error}</p>}
    {!home && <FullAccessNotice options={options} />}
    {projects && <ProjectRail {...projects} />}
    {approval && <CommandApprovalCard approval={approval} />}
    <div hidden={!!approval} className="_ComposerLayoutRoot_5est5_2 gap-2" data-composer-layout="multiline" data-composer-padding-variant="none"
      data-composer-radius-variant="default" data-composer-density="default" data-composer-surface-overflow="visible"
      data-composer-surface-variant="default" data-composer-utility-bar-variant={home ? 'home' : undefined}>
      <div className="_ComposerLayoutBody_5est5_2" data-composer-layout="multiline" data-composer-body="">
        {!!attachments.items.length && <div className="yard-source-attachment-row" data-composer-attachments="" data-visible-attachments="">
          {attachments.items.map(row => <AttachmentCard key={row.id} name={row.name} file={row.file} hostId={hostId}
            remove={() => attachments.remove([row.id])} />)}
        </div>}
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
          <AttachmentPicker key={projectId ?? scope} add={attachments.add} disabled={status !== 'idle'} />
          <ComposerToolbar key={stream?.threadId ?? projectId ?? 'new'} options={options} disabled={status !== 'idle'} />
          <button type="button" aria-label="Dictate" className="yard-source-dictate" disabled>
            <Mic size={16} aria-hidden="true" />
          </button>
          {activeTurn ? <button type="button" title="Stop generating" aria-label="Stop generating" className="yard-source-send"
            disabled={stopping === activeTurn} onClick={() => void stop()}>
            <Square size={10} fill="currentColor" aria-hidden="true" />
          </button> : <button type="submit" title="Send message" aria-label="Send message" className="yard-source-send"
            disabled={!onSend || (!populated && !attachments.items.length) || status !== 'idle' || options.pending || attachments.pending}
            aria-busy={status === 'sending'}>
            <ArrowUp size={16} aria-hidden="true" />
          </button>}
        </div>
      </div>
    </div>
  </form>;
}
