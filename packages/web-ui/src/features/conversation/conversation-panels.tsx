import type { ResponseQuote } from './response-selection.tsx';
import { AtSign, ChevronDown, Diff, Folders, MessageSquare, MessageSquarePlus } from 'lucide-react';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { lazy, Suspense, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Ref, RefObject } from 'react';
import type { AppServerItem, AppServerThread, AppServerTurn } from '@agent-yard/protocol';
import type { AcpPermissionPolicy, AcpPromptAttachment, AcpQueuedPrompt, AcpSessionInfo, AcpSessionMetaSnapshot, AcpSubagentInfo } from '@agent-yard/agent-core';
import { mergeSidechats } from '../../platform/sidechat-thread-view.ts';
import { hostClient } from '../../platform/host-transport-browser.ts';
import { AcpComposer, AcpConversation, type AcpComposerHandle } from '../acp/acp-conversation.tsx';
import { fetchAcpSidechats, formatAcpHarnessLabel } from '../acp/acp-client.ts';
import {
  createAcpSidechatDraftState,
  submitAcpDraftSidechat,
  transferQueuedAcpToSidechat,
} from '../acp/acp-sidechat-flow.ts';
import { Composer, moveComposerDraft, persistUnknownDelivery, recoverQueuedDraft, type ComposerHandle, type ComposerImageAttachments } from '../composer/composer.tsx';
import { Transcript, useConversation } from './conversation.tsx';
import { AsyncQuestionsProvider } from '../tools/async-questions.tsx';
import type { ConversationView } from './conversation.tsx';
import { deleteQueuedSubmission, forkSidechat, listSidechats, renameThread, resumeThread, sendExistingThread, sidechats, submitTransferredInput,
  WorkspaceRequestError, type QueuedSubmission } from '../../platform/host.ts';
import { browserAtoms, writeAtom } from '../../platform/host.ts';
import { Outputs } from '../outputs/outputs.tsx';
import { attachmentOutput, type OutputFile, type OutputType, type PluginMention } from '../outputs/output-types.ts';
import { SourcesPanel, SourcesSummary } from './conversation-sources.tsx';
import { useConversationAssets, type ConversationAssetsSource } from './use-conversation-assets.ts';
import { composerInput, type PromptAttachment } from '../composer/composer-input.ts';
import { conversationScope, pendingMessages } from '../composer/pending-messages.ts';
import { FileTypeIcon } from '../../ui/file-type-icon.tsx';
import { mergeLiveTurns, TurnStream } from '@agent-yard/agent-core';
import { conversationStream, prepareStream } from '../../platform/host.ts';
import { AgentLink, subagentTitle, type OpenSubagent } from '../tools/turn-agents.tsx';
import { TurnChangesPanel, type OpenTurnChanges } from '../tools/turn-changes-view.tsx';
import { NewTab, newTabMenu } from '../../ui/new-tab-tools.tsx';
import { TerminalPanel, type WorkspaceTerminalSession } from '../terminal/terminal-panel.tsx';
import { WorkspaceFiles } from '../files/workspace-files.tsx';
import { BrowserTab, BrowserTabTitle, newTabAddress, parseBrowserAddress, type WorkspaceBrowserView } from '../browser/browser-tab.tsx';
import { IabBrowserPanel } from '../browser/iab-panel.tsx';
import { requestIabBrowser } from '../../platform/host.ts';
import { WorkspaceSplitter } from '../../app/workspace-splitter.tsx';
import { workspaceChatRoute } from '../../app/routing.ts';
import { McpAppTabContent, type McpAppTab } from '../tools/mcp-app.tsx';
import type { ChromeWindow } from '../browser/browser-bridge.ts';
import { WorkspaceOutputLinks } from '../markdown/message-markdown.tsx';
import type { ActiveChatTarget, ChatSidechatItem, ChatSubagentItem, HarnessCapabilities } from './chat-engine.ts';
import { openClientBrowser } from '../../platform/client-browser.ts';
import '../tabs/tool-tabs.css';
import { ConversationGoalEditor, useConversationGoal } from './conversation-goal.tsx';
import { GoalIcon } from './conversation-goal-icons.tsx';
import { SummarySection } from '../outputs/summary-section.tsx';
import { extractGeneratedImages, type EditableImage } from '../images/image-edit-model.ts';
import { FloatingChat, floatingComposerBottomReserve, readFloatingChat } from './floating-chat.tsx';
import { isBlockingRequest, useTurnRequest } from '../tools/turn-requests.tsx';
import { ScopedComposerContext } from '../composer/composer-context.tsx';
import type { ComposerReference } from '../composer/composer-references.ts';
import {
  markPanelFileTabDirty,
  openFileInPanelTabs,
  orderRestoredTabs,
  pinPanelFileTab,
  restorePanelFileTabs,
  serializePanelFileTab,
  syncPanelFileTabRoots,
  type OpenFileTabOptions,
  type PanelFileTab,
  type PanelTabState,
  type PersistedPanelFileTab,
} from './panel-tabs-model.ts';
import type { SessionLinkTarget } from '../messages/session-links.ts';

const GeneratedImageEditor = lazy(() => import('../images/generated-image-editor.tsx'));
type ImageEditorTarget = { composer(): ComposerHandle | null; stream: TurnStream; turns?: readonly AppServerTurn[];
  readHistory?(): readonly AppServerTurn[] | undefined; title?: string; ownerTabId?: string };
type ImageEditorTool = { kind: 'image-editor'; target: ImageEditorTarget; images: readonly EditableImage[]; selectedId: string };
const emptyImageAttachments: ComposerImageAttachments = { images: [], comments: [] };

function ImageEditorTab({ tool, visible, select, openImage }: {
  tool: ImageEditorTool; visible: boolean; select(id: string): void; openImage(image: EditableImage, hostId: string): void;
}) {
  const { target } = tool;
  const live = useSyncExternalStore(target.stream.subscribe, target.stream.read);
  const history = target.readHistory?.() ?? target.turns;
  const known = useRef(new Map(tool.images.map(image => [image.id, image])));
  const images = useMemo(() => {
    for (const image of tool.images) known.current.set(image.id, image);
    for (const turn of mergeLiveTurns(history, live)) for (const image of extractGeneratedImages(turn.items, turn.id, turn.startedAt ?? undefined)) known.current.set(image.id, image);
    return [...known.current.values()].map((image, index) => ({ ...image, label: 'Generated image ' + (index + 1) }));
  }, [tool.images, history, live]);
  const subscribe = useCallback((listener: () => void) => target.composer()?.subscribeImageAttachments(listener) ?? (() => {}), [target]);
  const snapshot = useCallback(() => target.composer()?.imageAttachments() ?? emptyImageAttachments, [target]);
  const attached = useSyncExternalStore(subscribe, snapshot);
  const loading = useMemo(() => {
    const pending = mergeLiveTurns(history, live).flatMap(turn => turn.items.flatMap(item =>
      item.type === 'imageGeneration' && (item.status === 'inProgress' || item.status === 'in_progress') && !images.some(image => image.id === item.id)
        ? [{ id: item.id, turnId: turn.id, startedAt: turn.startedAt ?? undefined }] : []));
    if (attached.pendingEditId && !pending.length) pending.push({ id: 'optimistic-image-edit:' + attached.pendingEditId,
      turnId: attached.pendingEditId, startedAt: undefined });
    return pending;
  }, [history, live, images, attached.pendingEditId]);
  const seen = useRef(new Set(tool.images.map(image => image.id)));
  useEffect(() => {
    const all = [...images, ...loading], newest = all.filter(image => !seen.current.has(image.id)).at(-1);
    for (const image of all) seen.current.add(image.id);
    if (newest && visible) select(newest.id);
  }, [images, loading, visible, select]);
  return <Suspense fallback={null}><GeneratedImageEditor images={images} selectedId={tool.selectedId} hostId={target.stream.hostId}
    loadingImages={loading}
    visible={visible} onSelectImage={select} attachedImages={attached.images} attachedComments={attached.comments}
    onOpenImage={image => openImage(image, target.stream.hostId)}
    onAction={async action => {
      const composer = target.composer();
      if (!composer) throw new Error('The editor is not ready.');
      await composer.imageEdit(action);
    }} /></Suspense>;
}

const fallbackTitle = (index: number) => index === 1 ? 'Side chat' : 'Side chat ' + index;
type Tool = { kind: 'new'; placeholder?: boolean; working?: boolean; error?: string } | { kind: 'draft-chat' } | { kind: 'chat'; view: ConversationView; error?: string } |
  { kind: 'acp-chat'; sessionId: string; title?: string; hostId?: string; harnessId?: string; cwd?: string; error?: string; initialDraft?: { text: string; attachments?: readonly AcpPromptAttachment[] } } |
  { kind: 'acp-agent'; sessionId: string; title: string; hostId?: string; harnessId?: string; cwd?: string } |
  { kind: 'agent'; view: ConversationView; title: string } |
  PanelFileTab | { kind: 'terminal'; session: WorkspaceTerminalSession; number: number } |
  { kind: 'files'; cwd: string; query?: string } | { kind: 'browser'; view: WorkspaceBrowserView } | { kind: 'iab' } |
  { kind: 'changes'; turnId: string; expanded: boolean } | { kind: 'sources' } | { kind: 'mcp-app'; app: McpAppTab } |
  { kind: 'goal'; threadId: string; hostId: string } | { kind: 'image-preview'; image: EditableImage; hostId: string } | ImageEditorTool;
type ToolTab = { id: string; tool: Tool };

function AcpDraftSidechat({
  parentId,
  harnessId,
  cwd,
  acpSnapshot,
  quote,
  consumed,
  promote,
  onCreated,
}: {
  parentId: string;
  harnessId?: string;
  cwd?: string;
  acpSnapshot?: AcpSessionMetaSnapshot | null;
  quote?: ResponseQuote;
  consumed(): void;
  promote(sessionId: string, title: string): void;
  onCreated?(): void;
}) {
  const composer = useRef<AcpComposerHandle>(null);
  const applied = useRef<ResponseQuote | undefined>(undefined);
  const draftState = useRef(createAcpSidechatDraftState());
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [selectedThoughtLevel, setSelectedThoughtLevel] = useState<string | null>(null);
  const [permissionOverride, setPermissionOverride] = useState<AcpPermissionPolicy>();
  const [planOverride, setPlanOverride] = useState<boolean>();
  const [error, setError] = useState<string>();
  const scope = `acp-sidechat-draft:${parentId}`;
  const harnessLabel = acpSnapshot?.harnessLabel || formatAcpHarnessLabel(acpSnapshot?.harnessId ?? harnessId);
  const permissionPolicy = permissionOverride ?? acpSnapshot?.permissionPolicy ?? 'ask';
  const planMode = planOverride ?? acpSnapshot?.planMode ?? false;

  useEffect(() => {
    draftState.current = createAcpSidechatDraftState();
    setSelectedModel(null);
    setSelectedThoughtLevel(null);
    setPermissionOverride(undefined);
    setPlanOverride(undefined);
    setError(undefined);
  }, [parentId]);

  // AcpComposer mounts its editor in a passive effect. Insert only after it exists.
  useEffect(() => {
    if (quote && quote !== applied.current && composer.current) {
      applied.current = quote;
      composer.current.addQuote(quote);
      consumed();
    }
  }, [quote, consumed]);

  return <>
    <div className="yard-source-sidechat-draft">
      <p>Start a side chat</p>
      {error && <p role="alert">{error}</p>}
    </div>
    <div className="yard-source-composer">
      <AcpComposer
        ref={composer}
        scope={scope}
        cwd={acpSnapshot?.cwd ?? cwd}
        harnessId={acpSnapshot?.harnessId ?? harnessId}
        harnessLabel={harnessLabel}
        placeholder={`Side chat with ${harnessLabel}`}
        configOptions={acpSnapshot?.configOptions ?? []}
        fallbackModels={acpSnapshot?.models ?? []}
        fallbackModelId={acpSnapshot?.currentModelId ?? null}
        selectedModel={selectedModel}
        selectedThoughtLevel={selectedThoughtLevel}
        permissionPolicy={permissionPolicy}
        planMode={planMode}
        commands={acpSnapshot?.commands ?? []}
        onSelectModel={setSelectedModel}
        onSelectThoughtLevel={setSelectedThoughtLevel}
        onSelectPermissionPolicy={setPermissionOverride}
        onTogglePlanMode={setPlanOverride}
        onSend={async (text: string, attachments: AcpPromptAttachment[]) => {
          setError(undefined);
          try {
            const result = await submitAcpDraftSidechat({
              parentId,
              cwd: acpSnapshot?.cwd ?? cwd,
              harnessId: acpSnapshot?.harnessId ?? harnessId,
              projectId: acpSnapshot?.projectId,
              text,
              attachments,
              overrides: {
                modelId: selectedModel,
                thoughtLevel: selectedThoughtLevel,
                ...(permissionOverride !== undefined ? { permissionPolicy: permissionOverride } : {}),
                ...(planOverride !== undefined ? { planMode: planOverride } : {}),
              },
              hasConfigModel: acpSnapshot?.configOptions.some(option => option.id === 'model' || option.category === 'model'),
              state: draftState.current,
              onCreated,
            });
            promote(result.sessionId, result.title);
          } catch (cause) {
            const message = cause instanceof Error ? cause.message : String(cause);
            setError(message);
            throw cause;
          }
        }}
      />
    </div>
  </>;
}

function AcpSidechat({
  sessionId,
  hostId = 'local',
  harnessId,
  cwd,
  openOutput,
  revealOutput,
  openSession,
  openPage,
  openChanges,
  openImagePreview,
  openSubagent,
  onSideQuote,
  openQueuedSidechat,
  transferError,
  initialDraft,
}: {
  sessionId: string;
  hostId?: string;
  harnessId?: string;
  cwd?: string;
  openOutput(file: OutputFile, options?: OpenFileTabOptions): void;
  revealOutput(file: OutputFile): void;
  openSession(target: SessionLinkTarget, options?: { openInSidePanel?: boolean }): void;
  openPage(url: string): void;
  openChanges?: OpenTurnChanges;
  openImagePreview(image: EditableImage, hostId: string): void;
  openSubagent?: OpenSubagent;
  onSideQuote?(quote: ResponseQuote): void;
  openQueuedSidechat?(item: AcpQueuedPrompt): Promise<void>;
  transferError?: string;
  initialDraft?: { text: string; attachments?: readonly AcpPromptAttachment[] };
}) {
  const composer = useRef<AcpComposerHandle>(null);
  const [snapshot, setSnapshot] = useState<AcpSessionMetaSnapshot | null>(null);
  const restoredInitialDraft = useRef<typeof initialDraft>(undefined);
  const effectiveCwd = snapshot?.cwd ?? cwd ?? '';
  useEffect(() => {
    if (!initialDraft || restoredInitialDraft.current === initialDraft) return;
    composer.current?.restoreDraft(initialDraft.text, initialDraft.attachments);
    restoredInitialDraft.current = initialDraft;
  }, [sessionId, initialDraft]);
  return <ScopedComposerContext
    scope={conversationScope(sessionId, hostId)}
    hostId={hostId}
    threadId={sessionId}
    insertReference={reference => composer.current?.appendPrompt(
      reference.kind === 'file' || reference.kind === 'directory'
        ? `@${reference.path}${reference.kind === 'directory' && !reference.path.endsWith('/') ? '/' : ''}`
        : `${reference.label} (${reference.path})`,
    )}
    appendPrompt={text => composer.current?.appendPrompt(text)}
  >
    <WorkspaceOutputLinks value={{
      cwd: effectiveCwd,
      hostId,
      threadId: sessionId,
      engine: 'acp',
      harnessId,
      open: openOutput,
      reveal: revealOutput,
      openSession,
      openPage,
      appendPrompt: text => composer.current?.appendPrompt(text),
      openImages: (images, selectedId) => {
        const selected = images.find(image => image.id === selectedId) ?? images[0];
        if (selected) openImagePreview(selected, hostId);
      },
    }}>
      {transferError && <p className="yard-source-turn-error" role="alert">{transferError}</p>}
      <AcpConversation
        key={sessionId}
        sessionId={sessionId}
        harnessId={harnessId}
        cwd={cwd}
        composerRef={composer}
        onSnapshot={setSnapshot}
        openChanges={openChanges}
        openSubagent={openSubagent}
        onSideQuote={onSideQuote}
        openQueuedSidechat={openQueuedSidechat}
      />
    </WorkspaceOutputLinks>
  </ScopedComposerContext>;
}

function DraftSidechat({ source, promote, quote, consumed }: { quote?: ResponseQuote; consumed(): void; source: TurnStream; promote(view: ConversationView): void }) {
  const composer = useRef<ComposerHandle>(null);
  const applied = useRef<ResponseQuote | undefined>(undefined);
  useLayoutEffect(() => {
    if (quote && quote !== applied.current && composer.current) {
      applied.current = quote;
      composer.current.addQuote(quote);
      consumed();
    }
  }, [quote, consumed]);
  const scope = 'sidechat-draft:' + source.hostId + ':' + source.threadId;
  const child = useRef<ConversationView | undefined>(undefined);
  const sending = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const promoted = (event: Event) => {
      const detail = (event as CustomEvent<{ scope: string; view: ConversationView }>).detail;
      if (detail?.scope === scope) promote(detail.view);
    };
    window.addEventListener('yard-sidechat-draft-promoted', promoted);
    return () => {
      alive.current = false;
      window.removeEventListener('yard-sidechat-draft-promoted', promoted);
      if (child.current && !sending.current) void moveComposerDraft(scope, conversationScope(child.current.stream.threadId, source.hostId)).catch(console.error);
    };
  }, []);
  async function handoff(view: ConversationView) {
    try { await moveComposerDraft(scope, conversationScope(view.stream.threadId, source.hostId)); }
    finally { sending.current = false; }
    // A draft may have been reopened while its original first send was pending.
    // The stable parent scope lets that new surface receive the same child.
    window.dispatchEvent(new CustomEvent('yard-sidechat-draft-promoted', { detail: { scope, view } }));
  }
  return <>
    <div className="yard-source-sidechat-draft"><p>Start a side chat</p></div>
    <div className="yard-source-composer">
      <Composer ref={composer} scope={scope} label="Work with Codex" draftSource={source}
        onSend={async (text, _permission, attachments, clientUserMessageId, options) => {
          sending.current = true;
          try {
            if (!child.current) {
              const thread = await forkSidechat(source.threadId, () => true, source.hostId);
              child.current = { stream: prepareStream(thread.id, source.hostId), seed: { thread, turns: [], nextCursor: null } };
              // A fork can inherit its parent's name. Initialize only on creation,
              // so a failed first send never overwrites a later user/model title.
              const title = text.trim().split('\n')[0]!.slice(0, 240) || attachments[0]?.name;
              if (title) { await renameThread(thread.id, title, source.hostId); thread.name = title; }
            }
            const view = child.current;
            const { turn } = await sendExistingThread(view.stream.threadId, text, () => true, attachments, source.hostId, clientUserMessageId, options);
            view.stream.acknowledge(turn);
            pendingMessages.move(scope, conversationScope(view.stream.threadId, source.hostId), clientUserMessageId, turn.id);
            return () => handoff(view);
          } catch (error) {
            if (error instanceof WorkspaceRequestError && error.uncertain) {
              pendingMessages.markUnknown(scope, clientUserMessageId, child.current ? 'delivery' : 'creation');
              if (child.current) {
                const view = child.current, target = conversationScope(view.stream.threadId, source.hostId);
                pendingMessages.move(scope, target, clientUserMessageId);
                pendingMessages.confirm(target, view.stream.read());
                await persistUnknownDelivery(target);
                return () => handoff(view);
              }
              await persistUnknownDelivery(scope);
            } else if (!alive.current && child.current) {
              await handoff(child.current);
            }
            sending.current = false;
            throw error;
          }
        }} />
    </div>
  </>;
}

function Sidechat({ view, transferError, openOutput, revealOutput, openSession, openSubagent, openPage, openGoal, openImages, tabId }: {
  view: ConversationView; transferError?: string; openOutput(file: OutputFile, options?: OpenFileTabOptions): void; revealOutput(file: OutputFile): void;
  openSession(target: SessionLinkTarget, options?: { openInSidePanel?: boolean }): void; openSubagent: OpenSubagent; openPage(url: string): void;
  openGoal(threadId: string, hostId: string): void;
  tabId: string; openImages(images: readonly EditableImage[], selectedId: string, target: ImageEditorTarget): void;
}) {
  const { page, fault, more } = useConversation(view);
  const imageHistory = useRef(page?.turns);
  imageHistory.current = page?.turns;
  const composer = useRef<ComposerHandle>(null);
  const alive = useRef(false);
  useLayoutEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const { stream } = view;
  return <AsyncQuestionsProvider stream={stream} history={page?.turns}>
    <ScopedComposerContext scope={conversationScope(stream.threadId, stream.hostId)} hostId={stream.hostId} threadId={stream.threadId}
      insertReference={reference => composer.current?.insertReference(reference)} appendPrompt={text => composer.current?.appendPrompt(text)}>
    {(transferError || fault) && <p role="alert">{transferError ?? fault}</p>}
    <WorkspaceOutputLinks value={{ cwd: page?.thread?.cwd ?? '', hostId: stream.hostId, threadId: stream.threadId, engine: 'codex', open: openOutput, reveal: revealOutput, openSession, openPage,
      appendPrompt: text => composer.current?.appendPrompt(text),
      openImages: (images, selectedId) => openImages(images, selectedId, { composer: () => composer.current, stream, turns: page?.turns,
        readHistory: () => imageHistory.current, title: page?.thread?.name ?? undefined, ownerTabId: tabId }) }}>
    <Transcript page={page} stream={stream} more={more} label="Side chat conversation" openSubagent={openSubagent}
      onQuote={quote => composer.current?.addQuote(quote)}
      onFollowup={text => composer.current?.appendPrompt(text, 'followup')}
      stop={turnId => composer.current?.stop(turnId) ?? Promise.resolve()}
      runMessageEdit={run => composer.current?.runMessageEdit(run) ?? Promise.reject(new Error('The editor is not ready.'))} />
    </WorkspaceOutputLinks>
    <div className="yard-source-composer">
      <Composer ref={composer} scope={stream.hostId === 'local' ? stream.threadId : stream.hostId + ':' + stream.threadId}
        label="Work with Codex" stream={stream} historyTurns={page?.turns} openGoal={openGoal}
        onSend={page ? async (text, _permission, attachments, clientUserMessageId, options) => {
          const { turn } = await sendExistingThread(stream.threadId, text, () => alive.current, attachments, stream.hostId, clientUserMessageId, options);
          if (alive.current) stream.acknowledge(turn);
        } : undefined} />
    </div>
    </ScopedComposerContext>
  </AsyncQuestionsProvider>;
}

function GoalTab({ threadId, hostId }: { threadId: string; hostId: string }) {
  const controller = useConversationGoal(threadId, hostId);
  return <ConversationGoalEditor key={`${hostId}:${threadId}:${controller.goal?.objective ?? ''}`} controller={controller} />;
}

export type ConversationPanelsHandle = {
  createSidechat(quote?: ResponseQuote): void;
  openQueuedSidechat(item: QueuedSubmission): Promise<void>;
  openQueuedAcpSidechat(item: AcpQueuedPrompt): Promise<void>;
  openFile(file: OutputFile, options?: OpenFileTabOptions): void;
  openOutput(file: OutputFile, options?: OpenFileTabOptions): void;
  revealOutput(file: OutputFile): void;
  openPage(url: string): void;
  openSession(target: SessionLinkTarget, options?: { openInSidePanel?: boolean }): void;
  openSubagent: OpenSubagent;
  openWorkerThread(target: WorkerThreadTarget): void;
  openChanges: OpenTurnChanges;
  openMcpApp(app: McpAppTab): void;
  closeMcpApp(id: string): void;
  openGoal(threadId: string, hostId: string): void;
  openImages(images: readonly EditableImage[], selectedId: string, target: ImageEditorTarget): void;
  openImagePreview(image: EditableImage, ownerHostId: string): void;
};
export interface WorkerThreadTarget {
  id: string;
  hostId: string;
  engine: 'codex' | 'acp';
  harnessId?: string;
  cwd?: string;
  title: string;
}
export function ConversationPanels({
  ref,
  target,
  capabilities,
  engine = 'codex',
  harnessId,
  acpSnapshot,
  assetsSource,
  loadTurnActivity,
  acpSubagents,
  parentId,
  hostId,
  title,
  workspace,
  createOutput,
  attachSource,
  insertPlugin,
  appendPrompt,
  insertReference,
  cwd,
  turns,
  stream,
  subagents,
  openBottomTerminal,
}: {
  ref?: Ref<ConversationPanelsHandle>;
  target?: ActiveChatTarget;
  capabilities?: HarnessCapabilities;
  engine?: 'codex' | 'acp';
  harnessId?: string;
  acpSnapshot?: AcpSessionMetaSnapshot | null;
  assetsSource?: ConversationAssetsSource;
  loadTurnActivity?(turnId: string): Promise<AppServerItem[]>;
  acpSubagents?: readonly AcpSubagentInfo[];
  parentId: string; hostId: string; workspace: RefObject<HTMLDivElement | null>;
  title?: string;
  createOutput(type: OutputType): void;
  attachSource?(): void;
  insertPlugin?(mention: PluginMention): void;
  appendPrompt(text: string): void;
  insertReference?(reference: ComposerReference): void;
  cwd?: string;
  turns?: AppServerTurn[];
  stream?: TurnStream;
  subagents: ReadonlyMap<string, AppServerThread>;
  openBottomTerminal(): void;
}) {
  const activeEngine = target?.engine ?? engine;
  const isAcp = activeEngine === 'acp';
  const summaryId = useId(), tabId = useId();
  const browserStateKey = 'yard-source-browser-tabs:' + hostId + ':' + parentId;
  const [savedBrowserState] = useState(() => {
    const value = browserAtoms()[browserStateKey] as {
      newTabs?: string[];
      fileTabs?: string[];
      openFileTabs?: PersistedPanelFileTab[];
      tabOrder?: string[];
      main?: boolean;
      tabs?: { id?: unknown; url?: unknown }[];
      selected?: string;
      visible?: boolean;
      expanded?: boolean;
    } | undefined;
    const bridge = (window as ChromeWindow).workbenchChrome;
    const entries = bridge && Array.isArray(value?.tabs) ? value.tabs.filter((row): row is { id: string; url: string } =>
      !!row && typeof row.id === 'string' && typeof row.url === 'string' && !!parseBrowserAddress(row.url)) : [];
    const restored = entries.map(({ id }) => ({ id, tool: { kind: 'browser', view: { bridge: bridge!, target: {
      conversationId: hostId === 'local' ? parentId : hostId + ':' + parentId, browserTabId: id,
    } } } } satisfies ToolTab));
    const openFileTabs: ToolTab[] = restorePanelFileTabs(value?.openFileTabs, hostId, cwd);
    const openFileIds = new Set(openFileTabs.map(tab => tab.id));
    const emptyTabs: ToolTab[] = Array.isArray(value?.newTabs) ? value.newTabs.filter(id => typeof id === 'string' && !openFileIds.has(id))
      .map(id => ({ id, tool: { kind: 'new' } })) : [];
    // Resolve the directory from thread history, never from browser storage.
    const fileIds = Array.isArray(value?.fileTabs) ? value.fileTabs.filter(id => typeof id === 'string' && !openFileIds.has(id)) : [];
    const fileTabs: ToolTab[] = fileIds.map(id => ({ id, tool: { kind: 'new', working: true } }));
    const orderedTabs = orderRestoredTabs([...restored, ...emptyTabs, ...fileTabs, ...openFileTabs], value?.tabOrder);
    return { tabs: orderedTabs, fileIds, main: value?.main === true, entries, selected: value?.selected, visible: value?.visible === true, expanded: value?.expanded === true };
  });
  const [inline, setInline] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [tabs, setTabs] = useState<ToolTab[]>(savedBrowserState.tabs);
  const [selected, setSelected] = useState<string | undefined>(savedBrowserState.selected);
  const [tabVisible, setTabVisible] = useState(savedBrowserState.visible);
  const [toolsExpanded, setToolsExpanded] = useState(savedBrowserState.expanded);
  const [activeSurface, setActiveSurface] = useState<'main' | 'tool'>(savedBrowserState.main ? 'main' : 'tool');
  const applyPanelState = useCallback((next: PanelTabState<ToolTab>) => {
    setTabs(next.tabs as ToolTab[]);
    setSelected(next.selectedId);
    setTabVisible(next.tabVisible);
    setActiveSurface(next.activeSurface);
  }, []);
  const panelState = useCallback((): PanelTabState<ToolTab> => ({
    tabs,
    selectedId: selected,
    activeSurface,
    tabVisible,
  }), [tabs, selected, activeSurface, tabVisible]);
  useEffect(() => {
    if (!cwd) return;
    setTabs(rows => {
      let changed = false;
      const hydrated = rows.map(row => {
        if (savedBrowserState.fileIds.includes(row.id) && row.tool.kind === 'new' && row.tool.working) {
          changed = true;
          return { id: row.id, tool: { kind: 'files' as const, cwd } };
        }
        return row;
      });
      const synced = syncPanelFileTabRoots(hydrated, hostId, cwd);
      return changed || synced !== hydrated ? [...synced] : rows;
    });
  }, [cwd, hostId, savedBrowserState]);
  const [closing, setClosing] = useState<{ tab: ToolTab; expanded: boolean }>();
  const paneRatio = useRef<number>(undefined);
  const alive = useRef(false);
  const opening = useRef(new Map<string, symbol>());
  const fileLeaveGuards = useRef(new Map<string, () => boolean | Promise<boolean>>());
  function registerFileLeave(id: string, guard: () => boolean | Promise<boolean>) {
    fileLeaveGuards.current.set(id, guard);
    return () => { if (fileLeaveGuards.current.get(id) === guard) fileLeaveGuards.current.delete(id); };
  }
  const terminalNumber = useRef(0);
  const summaryTrigger = useRef<HTMLButtonElement>(null);
  const summarySurface = useRef<HTMLElement>(null);
  const rightTrigger = useRef<HTMLButtonElement>(null);
  const rightPane = useRef<HTMLElement>(null);

  useLayoutEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    for (const entry of savedBrowserState.entries) {
      const tool = savedBrowserState.tabs.find(tab => tab.id === entry.id)?.tool;
      if (tool?.kind !== 'browser') continue;
      const view = tool.view;
      view.bridge.enableEmbeddedPages();
      view.bridge.setConversationHost(view.target.conversationId, hostId);
      view.bridge.commandEmbeddedPage(view.target, { type: 'navigate', url: entry.url });
    }
  }, [savedBrowserState, hostId]);
  useEffect(() => {
    const browsers = tabs.flatMap(tab => tab.tool.kind === 'browser' ? [{ id: tab.id, view: tab.tool.view }] : []);
    const persist = () => {
      const entries = browsers.map(({ id, view }) => ({ id, url: view.bridge.embeddedPage(view.target).url }));
      // Persist source URLs; HTTPS forwarding leases are resolved again by the host.
      const openFileTabs = tabs.flatMap(tab => {
        if (tab.tool.kind !== 'file') return [];
        const serialized = serializePanelFileTab(tab.id, tab.tool);
        return serialized ? [serialized] : [];
      });
      const fileTabs = tabs.filter(tab => tab.tool.kind === 'files' || (tab.tool.kind === 'new' && tab.tool.working &&
        savedBrowserState.fileIds.includes(tab.id))).map(tab => tab.id);
      const newTabs = tabs.filter(tab => tab.tool.kind === 'new' && !tab.tool.placeholder && !fileTabs.includes(tab.id)).map(tab => tab.id);
      const persistedIds = new Set([
        ...entries.map(tab => tab.id),
        ...newTabs,
        ...fileTabs,
        ...openFileTabs.map(tab => tab.id),
      ]);
      const tabOrder = tabs.map(tab => tab.id).filter(id => persistedIds.has(id));
      const effectiveSelected = tabs.find(row => row.id === selected)?.id ?? tabs.at(-1)?.id;
      void writeAtom(browserStateKey, {
        tabs: entries,
        newTabs,
        fileTabs,
        openFileTabs,
        tabOrder,
        main: activeSurface === 'main',
        selected: effectiveSelected,
        visible: tabVisible && !!effectiveSelected && persistedIds.has(effectiveSelected),
        expanded: toolsExpanded,
      }).catch(() => {});
    };
    persist();
    const releases = browsers.map(({ view }) => view.bridge.subscribePage(view.target, persist));
    return () => { for (const release of releases) release(); };
  }, [tabs, selected, tabVisible, toolsExpanded, browserStateKey, activeSurface, savedBrowserState]);
  useEffect(() => {
    if (!workspace.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setInline(entry!.contentRect.width >= 1096);
      setNarrow(entry!.contentRect.width < 768);
    });
    observer.observe(workspace.current);
    return () => observer.disconnect();
  }, [workspace]);

  const subscribe = useCallback((listener: () => void) => isAcp ? () => {} : sidechats.subscribe(hostId, parentId, listener), [isAcp, hostId, parentId]);
  const read = useCallback(() => sidechats.snapshot(hostId, parentId), [hostId, parentId]);
  const branch = useSyncExternalStore(subscribe, read);
  const parentStream = useMemo(() => isAcp ? undefined : (stream ?? conversationStream(parentId, hostId)), [isAcp, stream, parentId, hostId]);
  const supported = capabilities?.sidechat ?? (isAcp ? true : sidechats.supportsHost(hostId));
  const hasChangesTarget = Boolean(stream || (turns && turns.length > 0));
  const activeTab = tabs.find(row => row.id === selected) ?? tabs.at(-1);
  const tab = activeTab ?? closing?.tab;
  const expanded = activeTab ? activeTab.tool.kind === 'changes' ? activeTab.tool.expanded : toolsExpanded : closing?.expanded ?? false;
  const rightOpen = !!activeTab && tabVisible;
  const mainSelected = expanded && activeSurface === 'main';
  const mainTabId = tabId + '-main';
  const mainPanelId = tabId + '-main-panel';
  const mainLabel = title?.trim() || 'Main chat';
  const renderTabs = closing && !tabs.some(row => row.id === closing.tab.id) ? [...tabs, closing.tab] : tabs;
  const keepMainComposer = expanded && !mainSelected && !!tab && !['chat', 'draft-chat', 'agent', 'acp-chat', 'acp-agent', 'terminal', 'image-preview', 'image-editor'].includes(tab.tool.kind);
  const preserveMainComposer = keepMainComposer || rightOpen && !mainSelected && tab?.tool.kind === 'image-editor' && !tab.tool.target.ownerTabId;
  const [floatingSurface, setFloatingSurface] = useState<HTMLElement>();
  const floatingScope = hostId + ':' + parentId;
  const [floatingState, setFloatingState] = useState(() => readFloatingChat(floatingScope));
  const floatingRequest = useTurnRequest(isAcp ? undefined : parentId, hostId);
  const forceFloatingExpanded = isAcp
    ? Boolean(acpSnapshot?.pendingPermissions?.length) || Boolean(acpSnapshot?.pendingQuestion)
    : (!!floatingRequest && isBlockingRequest(floatingRequest));
  const floatingMinimized = !forceFloatingExpanded && floatingState.minimized;
  const showFloatingTranscript = rightOpen && keepMainComposer && !floatingMinimized && (forceFloatingExpanded || floatingState.presentation === 'expanded');
  useLayoutEffect(() => {
    const wrapper = workspace.current?.querySelector<HTMLElement>(':scope > .yard-source-main > .yard-source-composer');
    if (!wrapper || !rightOpen || !keepMainComposer) { setFloatingSurface(undefined); return; }
    setFloatingSurface(wrapper.parentElement!);
    const form = wrapper.querySelector<HTMLElement>('[data-codex-composer-root]');
    if (form) form.inert = floatingMinimized;
    return () => { if (form) form.inert = false; };
  }, [workspace, rightOpen, keepMainComposer, floatingMinimized]);
  useEffect(() => {
    if (!closing) return;
    if (rightOpen) { setClosing(undefined); return; }
    const timer = setTimeout(() => setClosing(undefined), 240);
    return () => clearTimeout(timer);
  }, [closing, rightOpen]);
  useLayoutEffect(() => {
    const main = workspace.current?.querySelector<HTMLElement>(':scope > .yard-source-main');
    if (!main) return;
    const hideMain = rightOpen && !mainSelected && (expanded || narrow);
    const children = [...main.children].filter((node): node is HTMLElement => node instanceof HTMLElement);
    const hidden = children.filter(node => hideMain
      && !(preserveMainComposer && node.classList.contains('yard-source-composer'))
      && !(showFloatingTranscript && node.classList.contains('yard-source-transcript'))
      && !node.className.startsWith('yard-floating-chat-'));
    if (hidden.some(node => node.contains(document.activeElement))) {
      document.getElementById(tabId + '-button-' + tab?.id)?.focus({ preventScroll: true });
    }
    for (const node of children) {
      node.inert = hidden.includes(node);
      if (hidden.includes(node)) node.setAttribute('aria-hidden', 'true');
      else node.removeAttribute('aria-hidden');
    }
    if (expanded && rightOpen) {
      main.id = mainPanelId; main.setAttribute('role', 'tabpanel'); main.setAttribute('aria-labelledby', mainTabId);
    }
    return () => {
      for (const node of children) { node.inert = false; node.removeAttribute('aria-hidden'); }
      if (main.id === mainPanelId) { main.removeAttribute('id'); main.removeAttribute('role'); main.removeAttribute('aria-labelledby'); }
    };
  }, [workspace, rightOpen, expanded, narrow, mainSelected, preserveMainComposer, showFloatingTranscript, tab?.id, mainTabId, mainPanelId, tabId]);
  useLayoutEffect(() => {
    const pane = rightPane.current;
    const composer = workspace.current?.querySelector<HTMLElement>(':scope > .yard-source-main > .yard-source-composer');
    if (!pane || !composer || !rightOpen || !keepMainComposer) return;
    const measure = () => {
      const box = pane.getBoundingClientRect(), scale = box.width / pane.offsetWidth || 1;
      const reserve = floatingComposerBottomReserve({
        dock: floatingState.dock,
        viewportWidth: innerWidth,
        minimized: floatingMinimized,
        composerHeight: composer.getBoundingClientRect().height / scale,
      });
      pane.style.setProperty('--right-panel-composer-overlay-reserve', reserve + 'px');
    };
    const observer = new ResizeObserver(measure); observer.observe(composer); observer.observe(pane);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      pane.style.removeProperty('--right-panel-composer-overlay-reserve');
    };
  }, [workspace, rightOpen, keepMainComposer, floatingMinimized, floatingState.dock]);
  const imageTarget = rightOpen && !mainSelected && tab?.tool.kind === 'image-editor' ? tab.tool.target : undefined;
  useLayoutEffect(() => {
    const pane = rightPane.current, editor = imageTarget?.composer();
    if (!pane || !editor) return;
    const origin = editor.element()?.closest<HTMLElement>('.yard-source-main, .yard-source-sidechat');
    if (!origin) return;
    const measure = () => {
      const box = pane.getBoundingClientRect();
      const container = origin.getBoundingClientRect();
      const scale = pane.offsetWidth > 0 ? box.width / pane.offsetWidth : 1;
      const width = Math.min(560, Math.max(0, box.width / scale - 24));
      editor.placeImageEditor({ left: (box.left - container.left + (box.width - width * scale) / 2) / scale,
        bottom: (container.bottom - box.bottom) / scale + 16, width });
      const form = editor.element();
      if (form) pane.style.setProperty('--right-panel-composer-overlay-reserve', Math.max(118, form.getBoundingClientRect().height / scale + 16) + 'px');
    };
    const observer = new ResizeObserver(measure);
    observer.observe(pane);
    observer.observe(origin);
    if (editor.element()) observer.observe(editor.element()!);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect(); window.removeEventListener('resize', measure);
      editor.placeImageEditor();
      pane.style.removeProperty('--right-panel-composer-overlay-reserve');
    };
  }, [imageTarget]);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || !(mac ? event.metaKey : event.ctrlKey) || document.querySelector('dialog:modal')) return;
      const key = event.key.toLowerCase();
      const action = key === 'p' && !event.shiftKey && cwd ? 'open-file' :
        key === '`' && !event.shiftKey && cwd ? 'terminal' : key === 'g' && event.shiftKey && hasChangesTarget ? 'review' : null;
      if (!action) return;
      event.preventDefault();
      openLauncherAction(action);
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [mac, cwd, hasChangesTarget, stream, turns, tabs]);
  useEffect(() => {
    if (!rightOpen) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const release = () => { clearTimeout(timer); timer = undefined; setShowShortcuts(false); };
    const press = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey || !(mac ? event.metaKey : event.ctrlKey)) return;
      if (event.key === (mac ? 'Meta' : 'Control') && !event.repeat && !timer) {
        timer = setTimeout(() => setShowShortcuts(true), 500);
      }
      if (!/^[1-9]$/.test(event.key)) return;
      const index = Number(event.key) - 1;
      const available = [...(expanded ? ['main'] : []), ...tabs.map(row => row.id)];
      const next = document.dir === 'rtl' ? available.at(-1 - index) : available[index];
      if (!next || document.querySelector('dialog:modal')) return;
      event.preventDefault();
      if (next === 'main') setActiveSurface('main');
      else { setSelected(next); setActiveSurface('tool'); }
      document.getElementById(next === 'main' ? mainTabId : tabId + '-button-' + next)?.focus({ preventScroll: true });
    };
    const up = (event: KeyboardEvent) => { if (event.key === (mac ? 'Meta' : 'Control')) release(); };
    window.addEventListener('keydown', press); window.addEventListener('keyup', up); window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', press); window.removeEventListener('keyup', up); window.removeEventListener('blur', release);
    };
  }, [rightOpen, tabs, mac, expanded, mainTabId, tabId]);
  const summaryOpen = !rightOpen && (inline ? pinned : popoverOpen);
  const assetsEnabled = (summaryOpen || rightOpen && tab?.tool.kind === 'sources') && (!isAcp || !!acpSnapshot);
  const assets = useConversationAssets(turns, isAcp ? undefined : stream, {
    hostId,
    threadId: parentId,
    cwd,
    enabled: assetsEnabled,
    source: isAcp ? assetsSource : undefined,
  });
  const sources = { ...assets.sources, history: assets };
  const [acpSidechats, setAcpSidechats] = useState<AcpSessionInfo[]>([]);
  const refreshAcpSidechats = useCallback(() => {
    if (!isAcp) return;
    void fetchAcpSidechats(parentId, harnessId).then(list => {
      if (alive.current) setAcpSidechats(list);
    }).catch(() => {});
  }, [isAcp, parentId, harnessId]);
  useEffect(() => {
    if (!isAcp) return;
    refreshAcpSidechats();
    return hostClient.subscribe(message => {
      if (message?.type === 'yard-acp-sidebar-updated') refreshAcpSidechats();
    });
  }, [isAcp, refreshAcpSidechats]);
  useEffect(() => {
    if (isAcp && summaryOpen) refreshAcpSidechats();
  }, [isAcp, summaryOpen, refreshAcpSidechats]);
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
    if (isAcp || !supported || !summaryOpen || branch.loading || branch.error) return;
    const list = (params: Record<string, unknown>) => listSidechats(params, hostId);
    if (!branch.loaded) void sidechats.load(hostId, parentId, list);
    else if (branch.nextCursor) void sidechats.load(hostId, parentId, list, true);
  }, [isAcp, supported, summaryOpen, hostId, parentId, branch.loaded, branch.loading, branch.error, branch.nextCursor]);

  const rows = isAcp ? [] : mergeSidechats(sidechats, hostId, branch.children, [], branch.loaded, fallbackTitle);
  const summarySubagents: readonly ChatSubagentItem[] = isAcp
    ? (acpSubagents ?? [])
    : [...subagents].map(([id, child]) => ({ id, name: subagentTitle(child), status: child.status.type === 'active' ? 'running' as const : undefined }));
  const summarySidechats: readonly ChatSidechatItem[] = isAcp
    ? acpSidechats.map(row => ({ id: row.sessionId, title: row.title ?? 'Side chat', running: Boolean(row.running || row.externalRunning) }))
    : rows.map(row => ({ id: row.conversationId, title: row.title ?? 'Side chat', running: Boolean(row.isResponseInProgress) }));
  const labels = { new: 'New tab', 'draft-chat': 'Side chat', chat: 'Side chat', 'acp-chat': 'Side chat', agent: 'Subagent', 'acp-agent': 'Subagent', file: 'File preview', terminal: 'Terminal', files: 'Files', browser: 'Browser', iab: 'Agent Browser',
    changes: 'Changes', sources: 'Sources', 'mcp-app': 'Tool app', goal: 'Goal', 'image-editor': 'Image editor', 'image-preview': 'Image preview' };
  const tabButton = (id: string) => tabId + '-button-' + id;
  const tabPanel = (id: string) => tabId + '-panel-' + id;
  function toolTitle(tool: Tool) {
    if (tool.kind === 'chat') return rows.find(row => row.conversationId === tool.view.stream.threadId)?.title ?? 'Side chat';
    if (tool.kind === 'acp-chat') return acpSidechats.find(row => row.sessionId === tool.sessionId)?.title ?? tool.title ?? 'Side chat';
    if (tool.kind === 'agent') return subagents.has(tool.view.stream.threadId) ? subagentTitle(subagents.get(tool.view.stream.threadId)) : tool.title;
    if (tool.kind === 'acp-agent') return acpSubagents?.find(agent => agent.id === tool.sessionId)?.name ?? tool.title;
    if (tool.kind === 'file') return tool.file.name;
    if (tool.kind === 'terminal') return 'Terminal ' + tool.number;
    if (tool.kind === 'mcp-app') return tool.app.name;
    if (tool.kind === 'image-editor') return tool.target.title ?? 'Generated image';
    if (tool.kind === 'image-preview') return tool.image.label;
    return labels[tool.kind];
  }

  function showTab(tool: Tool = { kind: 'new' }, existing?: ToolTab, id = existing?.id ?? crypto.randomUUID()) {
    if (!existing) setTabs(current => [...current, { id, tool }]);
    setSelected(id);
    setActiveSurface('tool');
    setPopoverOpen(false);
    setTabVisible(true);
    return id;
  }

  function replaceTab(id: string, tool: Tool) {
    opening.current.delete(id);
    setTabs(current => current.map(row => row.id === id ? { id, tool } : row));
    setClosing(current => current?.tab.id === id ? { ...current, tab: { id, tool } } : current);
  }

  function openLauncherAction(action: string, replaceId?: string) {
    const id = replaceId ?? showTab();
    if (action === 'terminal' && cwd) replaceTab(id, { kind: 'terminal', number: ++terminalNumber.current,
      session: { sessionId: crypto.randomUUID(), hostId, cwd } });
    else if (action === 'side-chat') openDraftSidechat(id);
    else if (action === 'open-file' && cwd) replaceTab(id, { kind: 'files', cwd });
    else if (action === 'review' && hasChangesTarget) replaceTab(id, { kind: 'changes',
      turnId: stream?.read().at(-1)?.id ?? turns?.at(-1)?.id ?? '', expanded: false });
    else if (action === 'agent-browser') replaceTab(id, { kind: 'iab' });
  }

  function openChild(id: string) {
    if (isAcp) {
      const existing = tabs.find(row => row.tool.kind === 'acp-chat' && row.tool.sessionId === id);
      const title = acpSidechats.find(row => row.sessionId === id)?.title ?? undefined;
      showTab({ kind: 'acp-chat', sessionId: id, title }, existing);
      return;
    }
    const existing = tabs.find(row => row.tool.kind === 'chat' && row.tool.view.stream.threadId === id);
    showTab({ kind: 'chat', view: { stream: conversationStream(id, hostId) } }, existing);
  }

  function openSubagent(id: string, title: string) {
    if (isAcp) {
      const existing = tabs.find(row => row.tool.kind === 'acp-agent' && row.tool.sessionId === id);
      showTab({ kind: 'acp-agent', sessionId: id, title }, existing);
      setToolsExpanded(true);
      return;
    }
    const existing = tabs.find(row => row.tool.kind === 'agent' && row.tool.view.stream.threadId === id);
    showTab({ kind: 'agent', view: { stream: conversationStream(id, hostId) }, title }, existing);
    setToolsExpanded(true);
  }

  function openWorkerThread(target: WorkerThreadTarget) {
    if (target.engine === 'acp') {
      const existing = tabs.find(row => (row.tool.kind === 'acp-agent' || row.tool.kind === 'acp-chat')
        && row.tool.sessionId === target.id
        && (row.tool.hostId ?? 'local') === target.hostId);
      showTab({
        kind: 'acp-agent',
        sessionId: target.id,
        title: target.title,
        hostId: target.hostId,
        harnessId: target.harnessId,
        cwd: target.cwd,
      }, existing);
    } else {
      const existing = tabs.find(row => row.tool.kind === 'agent'
        && row.tool.view.stream.threadId === target.id
        && row.tool.view.stream.hostId === target.hostId);
      showTab({ kind: 'agent', view: { stream: conversationStream(target.id, target.hostId) }, title: target.title }, existing);
    }
    setToolsExpanded(true);
  }

  function openSession(target: SessionLinkTarget, options: { openInSidePanel?: boolean } = {}) {
    const targetHost = target.engine === 'codex' ? (target.hostId ?? hostId) : 'local';
    if (target.engine === 'acp') {
      if (acpSidechats.some(row => row.sessionId === target.id)) {
        openChild(target.id);
        return;
      }
      if (acpSubagents?.some(row => row.id === target.id)) {
        openSubagent(target.id, acpSubagents.find(row => row.id === target.id)?.name ?? 'Subagent');
        return;
      }
    } else {
      if (rows.some(row => row.conversationId === target.id)) {
        openChild(target.id);
        return;
      }
      if (subagents.has(target.id)) {
        openSubagent(target.id, subagentTitle(subagents.get(target.id)));
        return;
      }
    }
    const worker: WorkerThreadTarget = {
      id: target.id,
      hostId: targetHost,
      engine: target.engine,
      ...(target.engine === 'acp' ? { harnessId: target.harnessId } : {}),
      title: target.id,
      cwd,
    };
    if (options.openInSidePanel) {
      openWorkerThread(worker);
      return;
    }
    const route = workspaceChatRoute(targetHost, target.id, target.engine);
    window.history.pushState({}, '', route);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }

  function openGoal(threadId: string, goalHost: string) {
    showTab({ kind: 'goal', threadId, hostId: goalHost },
      tabs.find(row => row.tool.kind === 'goal' && row.tool.threadId === threadId && row.tool.hostId === goalHost));
  }

  function openImages(images: readonly EditableImage[], selectedId: string, target: ImageEditorTarget) {
    const historyImages = target.turns?.flatMap(turn => extractGeneratedImages(turn.items, turn.id, turn.startedAt ?? undefined)) ?? [];
    const available = [...new Map([...historyImages, ...images].map(image => [image.id, image])).values()];
    const existing = tabs.find(row => row.tool.kind === 'image-editor' && row.tool.target.stream === target.stream);
    const next: ImageEditorTool = { kind: 'image-editor', images: available, selectedId, target };
    if (existing) replaceTab(existing.id, next);
    showTab(next, existing);
    setToolsExpanded(true);
  }

  function openImagePreview(image: EditableImage, ownerHostId: string) {
    const existing = tabs.find(row => row.tool.kind === 'image-preview' && row.tool.hostId === ownerHostId && row.tool.image.id === image.id);
    if (existing) replaceTab(existing.id, { kind: 'image-preview', image, hostId: ownerHostId });
    showTab({ kind: 'image-preview', image, hostId: ownerHostId }, existing);
    setToolsExpanded(true);
  }

  async function closeTab(target = tab, restoreFocus = true) {
    if (!target || await fileLeaveGuards.current.get(target.id)?.() === false) return;
    opening.current.delete(target.id);
    const retained = (row: ToolTab) => row.id !== target.id &&
      !(row.tool.kind === 'image-editor' && row.tool.target.ownerTabId === target.id);
    setTabs(current => current.filter(retained));
    if (!tab || retained(tab)) return;
    const index = tabs.indexOf(tab), next = tabs.slice(index + 1).find(retained) ?? tabs.slice(0, index).filter(retained).at(-1);
    setSelected(next?.id);
    if (!next) {
      setClosing({ tab: target, expanded });
      setTabVisible(false);
      setToolsExpanded(false);
      setActiveSurface('tool');
    }
    if (!restoreFocus) return;
    if (next) document.getElementById(tabButton(next.id))?.focus();
    else if (target.tool.kind === 'mcp-app') {
      const { app } = target.tool;
      requestAnimationFrame(() => { if (!app.focusInline()) rightTrigger.current?.focus(); });
    } else rightTrigger.current?.focus();
  }

  async function createChild(id: string, queued?: QueuedSubmission) {
    if (opening.current.has(id)) return;
    const request = Symbol();
    replaceTab(id, { kind: 'new', working: true });
    opening.current.set(id, request);
    const current = () => alive.current && opening.current.get(id) === request;
    let stream: TurnStream | undefined;
    let removed = false;
    try {
      const thread = await forkSidechat(parentId, current, hostId);
      if (!current()) return;
      stream = prepareStream(thread.id, hostId);
      if (queued) {
        const { thread: resumed } = await resumeThread(thread.id, hostId);
        if (resumed.id !== thread.id || !current()) return;
        const { deleted } = await deleteQueuedSubmission(parentId, queued.id, hostId);
        if (!deleted) throw new Error('This message is no longer queued.');
        removed = true;
        if (!current()) { await recoverQueuedDraft(hostId === 'local' ? thread.id : hostId + ':' + thread.id, queued); return; }
        stream.acknowledge((await submitTransferredInput(thread.id, queued, hostId)).turn);
      }
      if (current()) replaceTab(id, { kind: 'chat', view: { stream } });
    } catch (error) {
      let message = error instanceof Error ? error.message : String(error);
      if (stream && queued && removed) {
        const uncertain = error instanceof WorkspaceRequestError && error.uncertain;
        if (uncertain) message = 'Delivery to this side chat is unknown. Check the conversation before trying again.';
        else {
          await recoverQueuedDraft(hostId === 'local' ? stream.threadId : hostId + ':' + stream.threadId, queued);
          message = 'The message is back in the side chat draft. ' + message;
        }
        if (current()) replaceTab(id, { kind: 'chat', view: { stream }, error: message });
      } else if (current()) replaceTab(id, { kind: 'new', error: message });
    }
  }

  async function createAcpQueuedSidechat(
    parentSessionId: string,
    item: AcpQueuedPrompt,
    options: { cwd?: string; harnessId?: string; projectId?: string | null } = {},
  ) {
    const id = showTab({ kind: 'new', working: true });
    const request = Symbol();
    opening.current.set(id, request);
    const current = () => alive.current && opening.current.get(id) === request;
    let created: AcpSessionInfo | undefined;
    try {
      const result = await transferQueuedAcpToSidechat({
        parentId: parentSessionId,
        item,
        cwd: options.cwd,
        harnessId: options.harnessId,
        projectId: options.projectId,
        onCreated: session => {
          created = session;
          refreshAcpSidechats();
        },
      });
      if (!current()) return;
      replaceTab(id, {
        kind: 'acp-chat',
        sessionId: result.sessionId,
        title: result.title,
        hostId: 'local',
        harnessId: options.harnessId,
        cwd: options.cwd,
        ...(result.status === 'recovered'
          ? { error: result.error, initialDraft: result.draft }
          : {}),
      });
    } catch (cause) {
      if (!current()) return;
      const message = cause instanceof Error ? cause.message : String(cause);
      if (created) {
        replaceTab(id, {
          kind: 'acp-chat',
          sessionId: created.sessionId,
          title: created.title ?? undefined,
          hostId: 'local',
          harnessId: options.harnessId,
          cwd: options.cwd,
          error: message,
        });
      } else {
        replaceTab(id, { kind: 'new', error: message });
      }
    }
  }

  function openOutput(file: OutputFile, options: OpenFileTabOptions = {}) {
    const next = openFileInPanelTabs(panelState(), file, {
      ...options,
      hostId: options.hostId ?? hostId,
      cwd: options.cwd ?? cwd,
    });
    applyPanelState(next);
  }
  function revealOutput(file: OutputFile) { openOutput(file, { mode: 'preview', revealTree: true }); }

  function openSourceFile(file: PromptAttachment) { openOutput(attachmentOutput(file)); }

  function openSources() {
    showTab({ kind: 'sources' }, tabs.find(row => row.tool.kind === 'sources'));
    setToolsExpanded(true);
  }

  const [sideQuote, setSideQuote] = useState<ResponseQuote>();
  function openDraftSidechat(replaceId?: string) {
    const existing = tabs.find(row => row.tool.kind === 'draft-chat') ?? (closing?.tab.tool.kind === 'draft-chat' ? closing.tab : undefined);
    if (existing) {
      setTabs(current => {
        const retained = current.filter(row => !replaceId || replaceId === existing.id || row.id !== replaceId);
        return retained.some(row => row.id === existing.id) ? retained : [...retained, existing];
      });
      if (closing?.tab.id === existing.id) setClosing(undefined);
      showTab(existing.tool, existing);
    } else if (replaceId) replaceTab(replaceId, { kind: 'draft-chat' });
    else showTab({ kind: 'draft-chat' });
  }

  function openChangesTab(turnId: string) {
    const existing = tabs.find(row => row.tool.kind === 'changes');
    const tool = { kind: 'changes', turnId, expanded: existing?.tool.kind === 'changes' ? existing.tool.expanded : true } as const;
    if (existing?.tool.kind === 'changes' && existing.tool.turnId !== turnId) replaceTab(existing.id, tool);
    showTab(tool, existing);
  }

  useImperativeHandle(ref, () => ({
    createSidechat(quote) { setSideQuote(quote); openDraftSidechat(); },
    openQueuedSidechat(item) { return createChild(showTab(), item); },
    openQueuedAcpSidechat(item) {
      return createAcpQueuedSidechat(parentId, item, {
        cwd: acpSnapshot?.cwd ?? cwd,
        harnessId: acpSnapshot?.harnessId ?? harnessId,
        projectId: acpSnapshot?.projectId,
      });
    },
    openFile: openOutput,
    openOutput,
    revealOutput,
    openSession,
    openPage,
    openSubagent,
    openWorkerThread,
    openGoal,
    openImages,
    openImagePreview,
    openMcpApp(app) {
      const existing = tabs.find(row => row.id === app.id);
      showTab({ kind: 'mcp-app', app }, existing, app.id);
      setToolsExpanded(true);
      requestAnimationFrame(() => document.getElementById(tabButton(app.id))?.focus({ preventScroll: true }));
    },
    closeMcpApp(id) {
      const existing = tabs.find(row => row.id === id && row.tool.kind === 'mcp-app');
      if (existing) closeTab(existing, false);
    },
    openChanges: openChangesTab,
  }));

  function openPage(url: string) {
    openClientBrowser({ type: 'open-in-browser', url, conversationId: parentId, hostId }, message => {
      if (typeof message.url === 'string') {
        openBrowser(undefined, message.url);
        setToolsExpanded(false);
      }
    });
  }

  function openBrowser(id: string | undefined, value: string, current?: WorkspaceBrowserView) {
    const url = parseBrowserAddress(value);
    const bridge = (window as ChromeWindow).workbenchChrome;
    if (!url || !bridge) return null;
    const target = current?.target ?? { conversationId: hostId === 'local' ? parentId : hostId + ':' + parentId, browserTabId: id ?? crypto.randomUUID() };
    if (!current) bridge.enableEmbeddedPages();
    bridge.setConversationHost(target.conversationId, hostId);
    bridge.commandEmbeddedPage(target, { type: 'navigate', url: url.href });
    if (!current) {
      const tool: Tool = { kind: 'browser', view: { bridge, target } };
      if (id !== undefined) replaceTab(id, tool);
      else showTab(tool, undefined, target.browserTabId);
    }
    return target.browserTabId;
  }
  return <ScopedComposerContext scope={conversationScope(parentId, hostId)} hostId={hostId} threadId={parentId}
    insertReference={insertReference} appendPrompt={appendPrompt}>
  <WorkspaceOutputLinks value={{ cwd: cwd ?? '', hostId, threadId: parentId, engine: activeEngine, harnessId, open: openOutput, reveal: revealOutput, openSession, openPage, appendPrompt }}>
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
          if (!rightOpen && !activeTab) showTab({ kind: 'new', placeholder: true });
          else { setPopoverOpen(false); setTabVisible(!rightOpen); }
        }}><WorkspaceIcon name={rightOpen ? 'sidebar' : 'sidebarClosed'} className="rotate-180" /></button>
    </div>
    {summaryOpen && <aside className="yard-source-summary" id={summaryId} ref={summarySurface}
      aria-label="Conversation summary" data-summary-inline={inline} data-summary-panel-variant="summary" data-summary-panel-density="default">
      <div data-plan-navigation-scope={JSON.stringify([hostId, parentId])} />
      <Outputs create={createOutput} choose={openOutput} reveal={revealOutput} hostId={hostId} assets={assets} />
      {summarySubagents.length > 0 && <SummarySection key={`${hostId}:${parentId}:subagents`} sectionKey="subagents"
        title="Subagents" itemCount={summarySubagents.length} className="yard-source-subagent-list">
        {summarySubagents.map(child => <AgentLink key={child.id} id={child.id} name={child.name}
          status={child.status} open={openSubagent} />)}
      </SummarySection>}
      <SummarySection key={`${hostId}:${parentId}:side-chats`} sectionKey="side-chats"
        title="Side chats" itemCount={summarySidechats.length} className="yard-source-sidechat-list"
        actions={<button type="button" className="yard-source-output-add hover:bg-primary-ghost-hover" aria-label="New side chat"
          title={supported ? 'New side chat' : 'Side chats require Codex CLI 0.169.1 or later'} disabled={!supported}
          onClick={() => openDraftSidechat()}><WorkspaceIcon name="plus" /></button>}>
        {summarySidechats.map(row => <button type="button" key={row.id}
          data-attached-thread-id={row.id} onClick={() => openChild(row.id)}>
          <MessageSquare size={14} aria-hidden="true" /><span dir="auto">{row.title}</span>
          {row.running && <span className="yard-source-sidechat-activity" aria-label="In progress" />}
        </button>)}
      </SummarySection>
      <SourcesSummary key={`${hostId}:${parentId}:sources`} data={sources} openDetails={openSources} openFile={openSourceFile} attach={attachSource} cwd={cwd} insertPlugin={insertPlugin} hostId={hostId} />
      {!isAcp && branch.error && <p role="alert">{branch.error}</p>}
    </aside>}
    <aside ref={rightPane} className="yard-source-sidechat" id={tabId} data-panel-open={rightOpen} data-expanded={expanded}
      data-active-surface={mainSelected ? 'main' : 'tool'} data-main-composer={keepMainComposer}
      data-tool-kind={tab?.tool.kind} inert={!rightOpen} aria-hidden={!rightOpen}
      aria-label={tab ? labels[tab.tool.kind] : 'Right sidebar'}>
      {tab && <>
      {rightOpen && !expanded && <WorkspaceSplitter workspace={workspace} pane={tabId} ratio={paneRatio} />}
      <div className="yard-source-sidechat-tabbar">
        <div className="yard-source-tool-tabs" role="tablist" aria-label="Chat tabs" hidden={!expanded && tab.tool.kind === 'new' && tab.tool.placeholder}
          onKeyDown={event => {
            if ((event.target as HTMLElement).getAttribute('role') !== 'tab') return;
            const available = [...(expanded ? ['main'] : []), ...tabs.map(row => row.id)];
            const index = available.indexOf(mainSelected ? 'main' : tab.id), last = available.length - 1;
            const target = event.key === 'Home' ? 0 : event.key === 'End' ? last :
              event.key === 'ArrowRight' ? (index + 1) % available.length : event.key === 'ArrowLeft' ? (index + last) % available.length : -1;
            const next = available[target];
            if (!next) return;
            event.preventDefault();
            if (next === 'main') setActiveSurface('main');
            else { setSelected(next); setActiveSurface('tool'); }
            document.getElementById(next === 'main' ? mainTabId : tabButton(next))?.focus();
          }}>
          {expanded && <div className="yard-source-labeled-tab yard-source-main-tab" data-active={mainSelected}>
            <button type="button" role="tab" id={mainTabId} aria-selected={mainSelected} tabIndex={mainSelected ? 0 : -1}
              aria-controls={mainPanelId} aria-label={mainLabel} title={mainLabel} onClick={() => setActiveSurface('main')}>
              <WorkspaceIcon name="tabChat" /><span className="yard-source-tool-tab-title">{mainLabel}</span>
              {showShortcuts && <kbd aria-hidden="true">{mac ? '⌘' : 'Ctrl+'}{document.dir === 'rtl' ? tabs.length + 1 : 1}</kbd>}
            </button>
          </div>}
          {renderTabs.map((row, index) => {
            const { id, tool } = row;
            const isActive = id === tab.id && !mainSelected;
            const shortcutIndex = index + (expanded ? 1 : 0);
            const button = <button type="button" role="tab" key={id} id={tabButton(id)} aria-selected={isActive}
            tabIndex={isActive ? 0 : -1} aria-controls={tabPanel(id)} aria-label={toolTitle(tool)}
            title={tool.kind === 'browser' ? undefined : toolTitle(tool)} onClick={() => { setSelected(id); setActiveSurface('tool'); }}
            onAuxClick={event => { if (event.button === 1) { event.preventDefault(); closeTab(row); } }}
            onMouseDown={event => { if (event.button === 1) event.preventDefault(); }}
            onDoubleClick={() => {
              if (tool.kind === 'file') setTabs(current => [...pinPanelFileTab(current, id)]);
            }}
            data-preview={tool.kind === 'file' && tool.isPreview ? 'true' : undefined}>
            {tool.kind === 'agent' || tool.kind === 'acp-agent' ? <WorkspaceIcon name="toolAgent" className="yard-source-subagent-icon" size={14} /> :
              tool.kind === 'terminal' ? <WorkspaceIcon name="tabTerminal" /> : tool.kind === 'browser' || tool.kind === 'iab' || tool.kind === 'new' ? <WorkspaceIcon name="tabBrowser" /> :
              tool.kind === 'chat' || tool.kind === 'draft-chat' || tool.kind === 'acp-chat' ? <WorkspaceIcon name="tabChat" /> : tool.kind === 'file' ? <FileTypeIcon name={tool.file.name} size={14} /> :
              tool.kind === 'files' ? <WorkspaceIcon name="tabFiles" /> :
              tool.kind === 'changes' ? <Diff size={14} aria-hidden="true" /> : tool.kind === 'sources' ? <WorkspaceIcon name="toolMcp" size={13} /> :
              tool.kind === 'mcp-app' ? <AtSign size={14} aria-hidden="true" /> : tool.kind === 'goal' ? <GoalIcon name="goal" size={16} /> :
              tool.kind === 'image-editor' || tool.kind === 'image-preview' ? <WorkspaceIcon name="toolImage" /> : null}
            <span className="yard-source-tool-tab-title">{tool.kind === 'browser' ? <BrowserTabTitle view={tool.view} /> : toolTitle(tool)}</span>
            {showShortcuts && shortcutIndex < 9 && <kbd aria-hidden="true">{mac ? '⌘' : 'Ctrl+'}{document.dir === 'rtl' ? tabs.length - index : shortcutIndex + 1}</kbd>}
            </button>;
            const closeLabel = 'Close ' + toolTitle(tool) + ' tab';
            return <div className="yard-source-labeled-tab" key={id} data-active={isActive}>
              {button}
              <button type="button" title={closeLabel} aria-label={closeLabel} data-app-shell-tab-close-button="" tabIndex={-1}
                onMouseDown={event => event.preventDefault()} onClick={() => closeTab(row)}>
                <WorkspaceIcon name="close" size={14} />
              </button>
            </div>;
          })}
        </div>
        <button type="button" aria-label="New tab" title="New tab" onClick={() => {
          setActiveSurface('tool');
          if (tab.tool.kind === 'new' && tab.tool.placeholder && !tab.tool.working) replaceTab(tab.id, { ...tab.tool, placeholder: false });
          else showTab();
        }}><WorkspaceIcon name="plus" /></button>
        <button type="button" className="yard-source-tool-expand" aria-pressed={expanded} aria-label={expanded ? 'Exit full screen' : 'Enter full screen'}
          title={expanded ? 'Exit full screen' : 'Enter full screen'} onClick={() => {
            setActiveSurface('tool');
            if (tab.tool.kind === 'changes') replaceTab(tab.id, { ...tab.tool, expanded: !expanded });
            else setToolsExpanded(value => !value);
          }}>
          <WorkspaceIcon name={expanded ? 'panelCollapse' : 'panelExpand'} />
          {expanded && <span>Exit full view</span>}
        </button>
      </div>
      {renderTabs.map(({ id, tool }) => {
        const panel = { panelId: tabPanel(id), labelId: tabButton(id) };
        const visible = id === tab.id && !mainSelected;
        const ownsImageComposer = imageTarget?.ownerTabId === id;
        if (tool.kind === 'terminal') return <TerminalPanel key={id} session={tool.session} visible={visible} tab={panel} />;
        const newTools = (tool.kind === 'new' || tool.kind === 'browser') && <NewTab menu={newTabMenu} actions={[
              ...(cwd ? [{ id: 'open-file', title: 'Files', keyboardShortcut: mac ? '⌘P' : 'Ctrl+P', icon: <Folders size={16} aria-hidden="true" /> },
                { id: 'terminal', title: 'Terminal', keyboardShortcut: mac ? '⌘`' : 'Ctrl+`', icon: <WorkspaceIcon name="toolCommand" size={16} /> }] : []),
              ...(hasChangesTarget ? [{ id: 'review', title: 'Changes', keyboardShortcut: mac ? '⌘⇧G' : 'Ctrl+Shift+G', icon: <Diff size={16} aria-hidden="true" /> }] : []),
              ...(supported ? [{ id: 'side-chat', title: 'Side chat', icon: <MessageSquarePlus size={16} aria-hidden="true" /> }] : []),
              ...(hostId === 'local' ? [{ id: 'agent-browser', title: 'Agent Browser', icon: <WorkspaceIcon name="tabBrowser" /> }] : []),
            ]}
            yardResolveUrl={newTabAddress} yardOpenUrl={value => openBrowser(id, value, tool.kind === 'browser' ? tool.view : undefined)}
            onSearchFiles={cwd ? query => replaceTab(id, { kind: 'files', cwd, query }) : undefined}
            onActionSelect={action => openLauncherAction(action.id, id)} onToggleBottomPanel={openBottomTerminal}>
              {tool.kind === 'new' && tool.working && <p role="status">Opening side chat…</p>}
              {tool.kind === 'new' && tool.error && <p role="alert">{tool.error}</p>}
            </NewTab>;
        return <div className="yard-source-tool-panel" key={id} role="tabpanel" id={panel.panelId} aria-labelledby={panel.labelId}
          hidden={!visible && !ownsImageComposer} inert={!visible && !ownsImageComposer} data-image-composer-owner={ownsImageComposer ? '' : undefined}>
          {tool.kind === 'iab' ? visible && <IabBrowserPanel sessionId={parentId} request={requestIabBrowser} /> :
            tool.kind === 'mcp-app' ? <McpAppTabContent app={tool.app} /> :
            tool.kind === 'file' ? <WorkspaceFiles previewOnly root={tool.root}
              file={tool.file} hostId={tool.hostId} locateNonce={tool.locateNonce} showTree={tool.showTree}
              reveal={tool.showTree ? 1 : undefined}
              onSelectFile={file => openOutput(file, { mode: 'preview', hostId: tool.hostId, cwd: tool.root })}
              onTreeVisibility={visible => setTabs(current => current.map(row => row.id === id && row.tool.kind === 'file'
                ? { ...row, tool: { ...row.tool, showTree: visible } } : row))}
              onDirty={() => setTabs(current => [...markPanelFileTabDirty(current, id, true)])}
              registerLeave={guard => registerFileLeave(id, guard)}
              openLinkedFile={openOutput} openPage={openPage} appendPrompt={appendPrompt} /> : tool.kind === 'draft-chat' ? (
              isAcp ? <AcpDraftSidechat
                parentId={parentId}
                harnessId={harnessId}
                cwd={cwd}
                acpSnapshot={acpSnapshot}
                quote={sideQuote}
                consumed={() => setSideQuote(undefined)}
                promote={(sessionId, chatTitle) => {
                  refreshAcpSidechats();
                  replaceTab(id, { kind: 'acp-chat', sessionId, title: chatTitle });
                }}
                onCreated={refreshAcpSidechats}
              /> : <DraftSidechat quote={sideQuote} consumed={() => setSideQuote(undefined)} source={parentStream!} promote={view => replaceTab(id, { kind: 'chat', view })} />
            ) : tool.kind === 'acp-chat' || tool.kind === 'acp-agent' ?
            <AcpSidechat
              sessionId={tool.sessionId}
              hostId={tool.hostId ?? hostId}
              harnessId={tool.harnessId ?? harnessId}
              cwd={tool.cwd ?? cwd}
              openOutput={openOutput}
              revealOutput={revealOutput}
              openSession={openSession}
              openPage={openPage}
              openChanges={openChangesTab}
              openImagePreview={openImagePreview}
              openSubagent={openSubagent}
              onSideQuote={quote => { setSideQuote(quote); openDraftSidechat(); }}
              transferError={tool.kind === 'acp-chat' ? tool.error : undefined}
              initialDraft={tool.kind === 'acp-chat' ? tool.initialDraft : undefined}
              openQueuedSidechat={item => createAcpQueuedSidechat(tool.sessionId, item, {
                cwd: tool.cwd ?? cwd,
                harnessId: tool.harnessId ?? harnessId,
              })}
            /> : tool.kind === 'chat' ?
            <Sidechat view={tool.view} transferError={tool.error} openOutput={openOutput} revealOutput={revealOutput} openSession={openSession} openSubagent={openSubagent} openPage={openPage} openGoal={openGoal}
              openImages={openImages} tabId={id} /> :
            tool.kind === 'agent' ? <Sidechat view={tool.view} openOutput={openOutput} revealOutput={revealOutput} openSession={openSession} openSubagent={openSubagent} openPage={openPage} openGoal={openGoal}
              openImages={openImages} tabId={id} /> :
            tool.kind === 'files' ? <WorkspaceFiles root={tool.cwd} initialQuery={tool.query} hostId={hostId} showTree
              registerLeave={guard => registerFileLeave(id, guard)}
              onSelectFile={file => openOutput(file, { mode: 'preview', replaceTabId: id, hostId, cwd: tool.cwd })} /> : tool.kind === 'browser' ?
            <BrowserTab view={tool.view}>{newTools}</BrowserTab> : tool.kind === 'sources' ?
            <SourcesPanel data={sources} openFile={openSourceFile} openPage={url => openBrowser(undefined, url)} /> : tool.kind === 'changes' && hasChangesTarget ?
            <TurnChangesPanel key={tool.turnId} turnId={tool.turnId} stream={stream} turns={turns} cwd={cwd} loadActivity={loadTurnActivity} /> :
            tool.kind === 'goal' ? <GoalTab threadId={tool.threadId} hostId={tool.hostId} /> :
            tool.kind === 'image-editor' ? <ImageEditorTab tool={tool} visible={visible} select={selectedId => replaceTab(id, { ...tool, selectedId })} openImage={openImagePreview} /> :
            tool.kind === 'image-preview' ? <Suspense fallback={null}><GeneratedImageEditor readOnly images={[tool.image]} selectedId={tool.image.id}
              hostId={tool.hostId} visible={visible} onOpenImage={image => openImagePreview(image, tool.hostId)} /></Suspense> : newTools}
        </div>;
      })}
      </>}
    </aside>
    {floatingSurface && <FloatingChat surface={floatingSurface} scope={floatingScope} title={mainLabel} state={floatingState} change={setFloatingState}
      forceExpanded={forceFloatingExpanded} openMain={() => setActiveSurface('main')} />}
  </WorkspaceOutputLinks>
  </ScopedComposerContext>;
}
