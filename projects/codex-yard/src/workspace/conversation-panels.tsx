import { Download, Folder, MessageSquare, Plus, SquareTerminal, X } from 'lucide-react';
import { WorkspaceIcon } from './workspace-icon.tsx';
import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Ref, RefObject } from 'react';
import type { TurnSummary } from '../../lib/codex-protocol.ts';
import { mergeSidechats } from '../native/sidechat-thread-view.ts';
import { Composer } from './composer.tsx';
import { Transcript, useConversation } from './conversation.tsx';
import type { ConversationView } from './conversation.tsx';
import { forkSidechat, listSidechats, sendExistingThread, sidechats } from './host.ts';
import { Outputs } from './outputs.tsx';
import { OutputPreview } from './output-preview.tsx';
import { outputFileUrl, type OutputFile, type OutputType } from './output-types.ts';
import { TurnStream } from './turn-stream.ts';
import { NewTab, newTabMenu } from './new-tab-tools.tsx';
import { TerminalPanel, type WorkspaceTerminalSession } from './terminal-panel.tsx';
import { WorkspaceFiles } from './workspace-files.tsx';

const host = 'local';
const fallbackTitle = (index: number) => index === 1 ? 'Side chat' : 'Side chat ' + index;

function Sidechat({ view }: { view: ConversationView }) {
  const { page, fault, more } = useConversation(view);
  const alive = useRef(false);
  useLayoutEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const { stream } = view;
  return <>
    {fault && <p role="alert">{fault}</p>}
    <Transcript page={page} stream={stream} more={more} label="Side chat conversation" />
    <div className="yard-source-composer">
      <Composer scope={stream.threadId} label="Work with Codex" stream={stream} historyTurns={page?.turns}
        onSend={page ? async (text, _permission, attachments) => {
          const { turn } = await sendExistingThread(stream.threadId, text, () => alive.current, attachments);
          if (alive.current) stream.acknowledge(turn);
        } : undefined} />
    </div>
  </>;
}

export function ConversationPanels({ ref, parentId, workspace, createOutput, cwd, turns, openBottomTerminal }: {
  ref?: Ref<{ createSidechat(): void }>;
  parentId: string; workspace: RefObject<HTMLDivElement | null>;
  createOutput(type: OutputType): void;
  cwd?: string;
  turns?: TurnSummary[];
  openBottomTerminal(): void;
}) {
  const summaryId = useId(), tabId = useId();
  const [inline, setInline] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [tab, setTab] = useState<'new' | ConversationView | { file: OutputFile } |
    { terminal: WorkspaceTerminalSession } | { files: { cwd: string; query?: string } }>();
  const [tabVisible, setTabVisible] = useState(false);
  const [creating, setCreating] = useState(false);
  const [failure, setFailure] = useState<string>();
  const alive = useRef(false);
  const opening = useRef(0);
  const summaryTrigger = useRef<HTMLButtonElement>(null);
  const summarySurface = useRef<HTMLElement>(null);
  const rightTrigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!workspace.current) return;
    const observer = new ResizeObserver(([entry]) => setInline(entry!.contentRect.width >= 1096));
    observer.observe(workspace.current);
    return () => observer.disconnect();
  }, [workspace]);

  const subscribe = useCallback((listener: () => void) => sidechats.subscribe(host, parentId, listener), [parentId]);
  const read = useCallback(() => sidechats.snapshot(host, parentId), [parentId]);
  const branch = useSyncExternalStore(subscribe, read);
  const supported = sidechats.supportsHost(host);
  const rightOpen = !!tab && tabVisible;
  const summaryOpen = !rightOpen && (inline ? pinned : popoverOpen);
  useEffect(() => {
    if (!summaryOpen || inline) return;
    const outside = (event: PointerEvent) => {
      const path = event.composedPath();
      if (!path.includes(summarySurface.current!) && !path.includes(summaryTrigger.current!)) setPopoverOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || summarySurface.current?.querySelector('[popover]:popover-open')) return;
      setPopoverOpen(false);
      summaryTrigger.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [inline, summaryOpen]);
  useEffect(() => {
    if (!supported || !summaryOpen || branch.loading || branch.error) return;
    if (!branch.loaded) void sidechats.load(host, parentId, listSidechats);
    else if (branch.nextCursor) void sidechats.load(host, parentId, listSidechats, true);
  }, [supported, summaryOpen, parentId, branch.loaded, branch.loading, branch.error, branch.nextCursor]);

  const rows = mergeSidechats(sidechats, host, branch.children, [], branch.loaded, fallbackTitle);
  const active = tab && tab !== 'new' && 'stream' in tab ? tab : undefined;
  const output = tab && tab !== 'new' && 'file' in tab ? tab.file : undefined;
  const terminal = tab && tab !== 'new' && 'terminal' in tab ? tab.terminal : undefined;
  const files = tab && tab !== 'new' && 'files' in tab ? tab.files : undefined;
  const title = rows.find(row => row.conversationId === active?.stream.threadId)?.title ?? 'Side chat';

  function openChild(id: string) {
    setPopoverOpen(false);
    setTab({ stream: new TurnStream(id) });
    setTabVisible(true);
  }

  function closeTab() {
    opening.current++;
    setTab(undefined);
    setTabVisible(false);
    setFailure(undefined);
    rightTrigger.current?.focus();
  }

  async function createChild() {
    if (creating) return;
    const request = ++opening.current;
    const current = () => alive.current && opening.current === request;
    setCreating(true); setFailure(undefined);
    try {
      const thread = await forkSidechat(parentId, current);
      if (current()) setTab({ stream: new TurnStream(thread.id) });
    } catch (error) {
      if (current()) setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      if (alive.current) setCreating(false);
    }
  }

  useImperativeHandle(ref, () => ({ createSidechat() {
    setPopoverOpen(false);
    setTab('new');
    setTabVisible(true);
    void createChild();
  } }));

  const hasRows = rows.length > 0;
  function openFiles(query?: string) {
    if (!cwd) return;
    opening.current++;
    setTab({ files: { cwd, query } });
  }
  return <>
    <div className="yard-source-right-controls">
      <button type="button" title="Summary" aria-label="Summary" ref={summaryTrigger} aria-controls={summaryId} aria-expanded={summaryOpen}
        onClick={() => {
          if (rightOpen) {
            setTabVisible(false);
            if (inline) setPinned(true); else setPopoverOpen(true);
          } else if (inline) setPinned(value => !value);
          else setPopoverOpen(value => !value);
        }}><WorkspaceIcon name="summary" /></button>
      <button type="button" ref={rightTrigger} title={rightOpen ? 'Close right sidebar' : 'Open right sidebar'}
        aria-label={rightOpen ? 'Close right sidebar' : 'Open right sidebar'} aria-controls={tabId} aria-expanded={rightOpen}
        onClick={() => {
          if (!rightOpen) { setPopoverOpen(false); if (!tab) setTab('new'); }
          setTabVisible(!rightOpen);
        }}><WorkspaceIcon name={rightOpen ? 'sidebar' : 'sidebarClosed'} className="rotate-180" /></button>
    </div>
    {summaryOpen && <aside className="yard-source-summary rounded-2xl bg-surface-elevated-secondary electron:elevation-prominent" id={summaryId} ref={summarySurface}
      aria-label="Conversation summary" data-summary-inline={inline} data-summary-panel-variant="summary" data-summary-panel-density="default">
      <Outputs create={createOutput} cwd={cwd} turns={turns} choose={file => {
        setPopoverOpen(false);
        setTab({ file });
        setTabVisible(true);
      }} />
      {hasRows && <section className="yard-source-sidechat-list">
        <h2>Side chats</h2>
        {rows.map(row => <button type="button" key={row.conversationId}
          data-attached-thread-id={row.conversationId} onClick={() => openChild(row.conversationId)}>
          <MessageSquare size={14} aria-hidden="true" /><span dir="auto">{row.title}</span>
          {row.isResponseInProgress && <span className="yard-source-sidechat-activity" aria-label="In progress" />}
        </button>)}
      </section>}
      {branch.error && <p role="alert">{branch.error}</p>}
    </aside>}
    {tab && <aside className="yard-source-sidechat" id={tabId} hidden={!rightOpen}
      aria-label={output ? 'Output preview' : active ? 'Side chat' : terminal ? 'Terminal' : files ? 'Files' : 'New tab'}>
      <div className="yard-source-sidechat-tabbar">
        {terminal ? <div className="yard-source-right-terminal-label" role="tablist" aria-label="Chat tabs">
          <button type="button" role="tab" aria-selected="true" aria-controls={tabId + '-terminal'} id={tabId + '-terminal-tab'}>
            <SquareTerminal size={14} aria-hidden="true" /><span>Terminal 1</span>
          </button>
        </div> : <span>{output?.name ?? (active ? title : files ? 'Files' : 'New tab')}</span>}
        {output && <a aria-label="Download output" title="Download output" href={outputFileUrl(output, 'download')}>
          <Download size={14} aria-hidden="true" />
        </a>}
        {active && <button type="button" aria-label="New tab" title="New tab" onClick={() => setTab('new')}><Plus size={14} /></button>}
        <button type="button" aria-label="Close tab" title="Close tab" onClick={closeTab}><X size={14} /></button>
      </div>
      {output ? <OutputPreview file={output} /> : active ? <Sidechat key={active.stream.threadId} view={active} /> : terminal ?
        <TerminalPanel session={terminal} visible={rightOpen} tab={{ panelId: tabId + '-terminal', labelId: tabId + '-terminal-tab' }} /> :
        files ? <WorkspaceFiles key={files.cwd} root={files.cwd} initialQuery={files.query} /> :
        <NewTab menu={newTabMenu} actions={[
          ...(cwd ? [{ id: 'terminal', title: 'Terminal', icon: <SquareTerminal size={16} aria-hidden="true" /> }] : []),
          ...(supported ? [{ id: 'side-chat', title: 'Side chat', icon: <MessageSquare size={16} aria-hidden="true" /> }] : []),
          ...(cwd ? [{ id: 'open-file', title: 'Files', icon: <Folder size={16} aria-hidden="true" /> }] : []),
        ]}
        onSearchFiles={cwd ? openFiles : undefined}
        onActionSelect={action => {
          if (action.id === 'terminal' && cwd) {
            opening.current++;
            setTab({ terminal: { sessionId: crypto.randomUUID(), hostId: host, cwd } });
          } else if (action.id === 'side-chat') void createChild();
          else if (action.id === 'open-file') openFiles();
        }}
        onToggleBottomPanel={openBottomTerminal}>
          {creating && <p role="status">Opening side chat…</p>}
          {failure && <p role="alert">{failure}</p>}
        </NewTab>}
    </aside>}
  </>;
}
