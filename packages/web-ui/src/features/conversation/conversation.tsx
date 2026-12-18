import { ResponseSelection, type ResponseQuote } from './response-selection.tsx';
import { hostClient } from '../../platform/host-transport-browser.ts';
import { resumeDelay } from './thread-subscriptions.ts';
import { ChevronRight, CircleAlert, Pencil, Split, Terminal } from 'lucide-react';
import * as React from 'react';
import { record } from '@agent-yard/protocol';
import type { AppServerItem, AppServerThread } from '@agent-yard/protocol';
import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { createTurnProgressSurface } from '../../platform/turn-progress.ts';
import { history, interruptTurn, markThreadRead, MessageEditStopped, onConversationHistoryChanged, readContinuationTurns, readTurnActivity, recoverConversation, replaceLatestMessage, retainThreadSubscription, resumeThread } from '../../platform/host.ts';
import type { RunMessageEdit } from '../composer/composer.tsx';
import { AttachmentCard } from '../composer/composer-attachments.tsx';
import { editablePrompt, promptPresentation, type EditablePrompt, type PromptTextSpan } from '../composer/composer-input.ts';
import { ConversationImages } from './conversation-images.tsx';
import { displayItemEntries, HostTimeoutError, isDisplayBubble, mergeLiveTurns, TurnStream } from '@agent-yard/agent-core';
import { prepareStream } from '../../platform/host.ts';
import { AsyncQuestionMessage, AsyncQuestionReplyMessage } from '../tools/async-questions.tsx';
import { questionReplies } from '@agent-yard/agent-core';
import { MessageCopy } from '../messages/message-copy.tsx';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageActions } from '../messages/message-actions.tsx';
import { ToolMenu, ToolMenuItem } from '../../ui/new-tab-tools.tsx';
import { ExternalDeliveryStatus } from '../messages/external-delivery-status.tsx';
import { PromptEdit } from '../composer/prompt-edit.tsx';
import { TurnActivity } from '../tools/turn-activity.tsx';
import { isActivity } from '@agent-yard/agent-core';
import type { OpenSubagent } from '../tools/turn-agents.tsx';
import { TurnChangeCard, type OpenTurnChanges } from '../tools/turn-changes-view.tsx';
import { isInputRequest, useTurnRequest } from '../tools/turn-requests.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { ActivityShimmer } from '../../ui/activity-shimmer.tsx';
import { sectionCollapsed, turnTranscriptBlocks } from '@agent-yard/agent-core';
import { conversationScope, pendingMessages, usePendingMessages, withPendingMessages } from '../composer/pending-messages.ts';
import { useMessageNavigation } from '../messages/message-navigation.tsx';
import { messageNavigationId } from '../messages/message-navigation-history.ts';
import { PlanCard, TodoListCard } from '../tools/turn-plan.tsx';
import { HookStatsDialog, TurnStateNotices } from '../tools/turn-state-notices.tsx';
import { finishedHookRuns, transcriptActivityLabel } from '@agent-yard/agent-core';
import type { ObservedHookRun } from '@agent-yard/agent-core';

let messageDate: Intl.DateTimeFormat | undefined;
let messageTime: Intl.DateTimeFormat | undefined;
let replyTime: Intl.DateTimeFormat | undefined;
const TurnProgress = createTurnProgressSurface(React);
function turnStatusLabel(status: unknown) {
  return transcriptActivityLabel(status) ?? 'Working';
}
const GeneratedImages = React.lazy(() => import('../images/generated-images.tsx'));
const promptSeparatorGap = 3600; // seconds

function timeOfDay(time: Date) {
  messageTime ??= new Intl.DateTimeFormat(document.documentElement.lang, { hour: 'numeric', minute: '2-digit' });
  return messageTime.format(time).replace(/^0(?=\d)/, '');
}

function TurnTime({ seconds }: { seconds: number }) {
  const time = new Date(seconds * 1000);
  if (!Number.isFinite(time.getTime())) return null;
  messageDate ??= new Intl.DateTimeFormat(document.documentElement.lang, { year: 'numeric', month: 'long', day: 'numeric' });
  return <time className="yard-source-turn-time" dateTime={time.toISOString()}>
    {messageDate.format(time) + ' at ' + timeOfDay(time)}
  </time>;
}
function MessageMore({ branch, turnId, hookRuns }: {
  branch?: (turnId: string) => Promise<void>; turnId: string; hookRuns?: readonly ObservedHookRun[];
}) {
  const [showHookStats, setShowHookStats] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return <><ToolMenu label="More actions" align="start" side="top" className="yard-source-response-menu" deferContent
    triggerButton={<button type="button" aria-label="More actions" data-message-hint="More actions"
      className="yard-source-message-icon" onClick={event => { trigger.current = event.currentTarget; }} onKeyDown={event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        if (event.currentTarget.getAttribute('aria-expanded') === 'true') return;
        event.preventDefault();
        event.currentTarget.click();
      }}><WorkspaceIcon name="more" /></button>}>
    {branch && <ToolMenuItem aria-label="Fork chat from here" onSelect={() => void branch(turnId)}>
      <Split size={16} className="rotate-90" aria-hidden="true" />Branch in new chat
    </ToolMenuItem>}
    {!!hookRuns?.length && <ToolMenuItem onSelect={() => setShowHookStats(true)}>
      <Terminal size={16} aria-hidden="true" />Hook stats
    </ToolMenuItem>}
  </ToolMenu>
    {showHookStats && hookRuns && <HookStatsDialog runs={hookRuns} close={() => {
      setShowHookStats(false);
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
    }} />}
  </>;
}

function ReplyTime({ seconds }: { seconds: number }) {
  const time = new Date(seconds * 1000);
  if (!Number.isFinite(time.getTime())) return null;
  replyTime ??= new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  return <time className="yard-source-reply-time" dateTime={time.toISOString()}>{replyTime.format(time)}</time>;
}

const AssistantMessage = memo(function AssistantMessage({ messageId, text, active, turnId, branch, changes, completedAt, hookRuns, externalDelivery, onFollowup, showActions = true }: {
  messageId: string; text: string; active: boolean; turnId: string; branch?: (turnId: string) => Promise<void>; changes?: ReactNode; completedAt?: number | null;
  hookRuns?: readonly ObservedHookRun[]; externalDelivery?: unknown; onFollowup?(text: string): void; showActions?: boolean;
}) {
  const deferred = useDeferredValue(text);
  const content = active ? deferred : text;
  return <article className="yard-source-agent-message" data-response-id={messageId}>
    <h4 className="sr-only">ChatGPT said:</h4>
    <ExternalDeliveryStatus delivery={externalDelivery} />
    <MessageBody text={content} normalized streaming={active} onFollowup={onFollowup} />
    {changes}
    {!active && showActions && <MessageActions>
      <MessageCopy label="Copy" text={text} messageAction />
      {(branch || !!hookRuns?.length) && <MessageMore branch={branch} turnId={turnId} hookRuns={hookRuns} />}
      {typeof completedAt === 'number' && completedAt > 0 && <ReplyTime seconds={completedAt} />}
    </MessageActions>}
  </article>;
});

const PromptMessage = memo(function PromptMessage({ item, hostId, startedAt, edit, editButton, navigationId }: {
  item: AppServerItem; hostId: string; startedAt?: number | null; edit?: () => void; editButton?: Ref<HTMLButtonElement>; navigationId?: string;
}) {
  if (!Array.isArray(item.content)) return null;
  const sent = startedAt && startedAt > 0 ? new Date(startedAt * 1000) : undefined;
  const { images, parts } = promptPresentation(item.content);
  const replies = questionReplies(item);
  if (replies.length) return <div data-message-navigation-id={navigationId}><AsyncQuestionReplyMessage item={item} /></div>;
  const copyText = parts.map(part => part.text).join('\n');
  return <div className="yard-source-user-turn" data-message-navigation-id={navigationId} data-preparing-message={item.preparing ? String(item.clientId) : undefined}>
    <h4 className="sr-only">You said:</h4>
    {images.length > 0 && <ConversationImages images={images} hostId={hostId} />}
    {parts.some(part => part.text || part.attachments.length) &&
      <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
        {parts.map((prompt, index) => <div key={index}>
          {!!prompt.attachments.length && <div className="yard-source-attachment-row">
            {prompt.attachments.map((attachment, index) => <AttachmentCard key={index} name={attachment.name} file={attachment}
              hostId={hostId} preview={false} />)}
          </div>}
          {prompt.text && <MessageBody text={prompt.text} user />}
        </div>)}
      </div>}
    <MessageActions>
      {sent && Number.isFinite(sent.getTime()) && <time className="yard-source-user-message-time" dateTime={sent.toISOString()}>{timeOfDay(sent)}</time>}
      {copyText && <MessageCopy label="Copy message" text={copyText} messageAction />}
      {edit && <button ref={editButton} type="button" className="yard-source-message-icon" aria-label="Edit message"
        data-message-hint="Edit message" onClick={edit}><Pencil size={14} aria-hidden="true" /></button>}
    </MessageActions>
  </div>;
});

type History = Awaited<ReturnType<typeof history>>;
export type ConversationView = { stream: TurnStream; pending?: Promise<History>; seed?: History };

export function HomePendingMessages({ children, scope, hostId }: { children: ReactNode; scope: string; hostId: string }) {
  const pending = usePendingMessages(scope);
  if (!pending.length) return children;
  return <div className="yard-source-transcript overflow-y-auto" role="region" aria-label="Conversation">
    <div className="yard-source-transcript-content">
      {withPendingMessages([], pending).flatMap(turn => turn.items.map(item =>
        <PromptMessage key={item.id} item={item} hostId={hostId} />))}
    </div>
  </div>;
}

export function useConversation(view?: ConversationView, onPersisted?: (id: string, hostId: string) => void) {
  const [selected, setSelected] = useState<{ view: ConversationView; page: History }>();
  const [failure, setFailure] = useState<{ view: ConversationView; message: string }>();
  const page = selected?.view === view ? selected?.page ?? view?.seed : view?.seed;
  useEffect(() => {
    if (!view) return;
    const { stream } = view, { threadId: id, hostId } = stream;
    const owner = {};
    const releaseSubscription = retainThreadSubscription(id, hostId);
    stream.beginRecovery(owner);
    prepareStream(id, hostId);
    let current = true;
    let revision = 0;
    let replace = false;
    let reading = false;
    let dirty = false;
    let anchor = view.seed?.turns.at(-1)?.id;
    let first: Promise<History> | undefined = view.pending ?? (view.seed ? Promise.resolve(view.seed) : history(id, null, hostId));
    let latestPage: History | undefined;
    let attachedThread: AppServerThread | undefined;
    let attachmentChecked = false;
    const restored = new Set<string>();
    const report = (error: unknown) => { if (current) setFailure({ view, message: String(error) }); };
    let attachment = stream.resume(resumeThread);
    const reconcileAttachment = () => {
      const before = latestPage?.thread, thread = attachedThread;
      if (!current || attachmentChecked || !before || !thread) return;
      attachmentChecked = true;
      if (typeof thread.updatedAt === 'number' && typeof before.updatedAt === 'number' && thread.updatedAt > before.updatedAt ||
          before.status.type !== 'notLoaded' && thread.status.type !== before.status.type) void refresh();
    };
    let retry: number | undefined;
    let delay = 0;
    let epoch = 0;
    let disconnected = false;
    let pageLost = false;
    let foregroundDeadline = false;
    const offConnection = hostClient.subscribe(message => {
      if (message.type !== 'codex-app-server-connection-changed') return;
      if (message.state === 'disconnected' && (!message.hostId || message.hostId === hostId)) {
        epoch++;
        revision++;
        disconnected = true;
        pageLost ||= !message.hostId;
        window.clearTimeout(retry);
        delay = 0;
        dirty = false;
        first = undefined;
        attachedThread = undefined;
        latestPage = undefined;
        attachmentChecked = false;
        restored.clear();
        // Keep rendered history and drafts, but never reuse a daemon cursor.
        setSelected(previous => previous?.view === view
          ? { view, page: { ...previous.page, nextCursor: null } } : previous);
      }
      if (!disconnected || message.state !== 'connected') return;
      if (message.hostId !== hostId && !(pageLost && message.hostId === 'local')) return;
      disconnected = pageLost = false;
      foregroundDeadline = true;
      // A new page socket initializes local first. Resuming opens the SSH host.
      if (message.hostId !== hostId) void refresh(false, true);
    });
    const observeAttachment = (watchdog = false) => {
      const generation = epoch;
      window.clearTimeout(retry);
      const observed = attachment;
      void observed.then(({ thread }) => {
        if (!current || generation !== epoch || observed !== attachment) return;
        window.clearTimeout(retry);
        delay = 0;
        // A peer may finish or start another turn between the snapshot and
        // subscription. Re-read only when the resume actually observes a gap.
        attachedThread = thread;
        reconcileAttachment();
      }, error => {
        if (!current || generation !== epoch || observed !== attachment) return;
        window.clearTimeout(retry);
        if (watchdog && error instanceof HostTimeoutError) {
          void refresh(false, true);
          return;
        }
        delay = resumeDelay(error, delay);
        if (!delay) { report(error); return; }
        setFailure({ view, message: '正在恢复对话，任务可能仍在运行。' });
        retry = window.setTimeout(() => void refresh(false, true), delay);
      });
    };
    const hydrate = (turns: History['turns'], requested: number) => {
      // Keep the summary visible while loading Work. Only the latest read
      // owns the buffer; a superseded read must not drain a newer attachment.
      void attachment.catch(() => {}).then(async () => {
        if (!current || requested !== revision) return;
        const active = turns.filter(turn => turn.status === 'inProgress' && turn.itemsView !== 'full' && !restored.has(turn.id));
        const recovered = await Promise.all(active.map(async turn => ({ ...turn,
          items: await stream.readActivity(turn.id, readTurnActivity), itemsView: 'full' })));
        if (!current || requested !== revision) return;
        if (recovered.length) stream.recover(recovered);
        for (const turn of recovered) restored.add(turn.id);
        stream.finishRecovery([...turns, ...recovered], owner);
      }).catch(error => {
        if (current && requested === revision) {
          stream.finishRecovery(turns, owner);
          report(error);
        }
      });
    };
    const refresh = async (reverted = false, attach = false) => {
      const removed = reverted && stream.editingTurnId;
      if (removed) {
        setSelected(current => current?.view !== view ? current : { view, page: { ...current.page,
          turns: current.page.turns.filter(turn => turn.id !== removed) } });
        anchor = undefined;
      }
      replace ||= reverted && !removed;
      if (reverted) restored.clear();
      if (attach) {
        // Expire the lost RPC before retrying. A late response cannot
        // complete the next attachment or update its subscription cache.
        const watchdog = foregroundDeadline;
        foregroundDeadline = false;
        const next = stream.resume(watchdog ? (id, host) => resumeThread(id, host, 10_000) : resumeThread, true);
        if (next === attachment && !reverted) return;
        stream.beginRecovery(owner);
        attachment = next;
        attachedThread = undefined;
        attachmentChecked = false;
        restored.clear();
        observeAttachment(watchdog);
      }
      revision++;
      dirty = true;
      if (reading) return;
      reading = true;
      try { while (current && dirty) {
        dirty = false;
        const requested = revision;
        const generation = epoch;
        const pending = first;
        first = undefined;
        const latest = await (pending && !replace ? pending : recoverConversation(id, hostId, replace ? undefined : anchor));
        if (!current) return;
        if (generation !== epoch) continue;
        if (requested !== revision) {
          dirty = true;
          if (replace) continue;
        }
        const replaceHistory = replace;
        replace = false;
        latestPage = latest;
        anchor = latest.turns.at(-1)?.id;
        stream.recover(latest.turns);
        const active = new Set(latest.turns.filter(turn => turn.status === 'inProgress').map(turn => turn.id));
        for (const id of restored) if (!active.has(id)) restored.delete(id);
        setSelected(current => {
          if (replaceHistory || current?.view !== view) return { view, page: latest };
          const latestIds = new Set(latest.turns.map(turn => turn.id));
          return { view, page: { ...current.page, thread: latest.thread ?? current.page.thread, readState: latest.readState,
            turns: [...current.page.turns.filter(turn => !latestIds.has(turn.id)), ...latest.turns] } };
        });
        hydrate(latest.turns, requested);
        setFailure(undefined);
        onPersisted?.(id, hostId);
        reconcileAttachment();
      } } catch (error) { if (current && !dirty && !disconnected) { stream.releaseRecovery(owner); report(error); } }
      finally {
        reading = false;
        if (current && dirty) void refresh();
      }
    };
    const unsubscribe = onConversationHistoryChanged(id, (reverted, attach) => { void refresh(reverted, attach); }, hostId);
    const foreground = () => { if (!document.hidden) void refresh(false, true); };
    window.addEventListener('focus', foreground);
    window.addEventListener('pageshow', foreground);
    window.addEventListener('online', foreground);
    document.addEventListener('visibilitychange', foreground);
    // Foreground reconciliation also catches a missed peer event while the
    // transport stayed open. Writes are never replayed by this recovery path.
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15_000);
    observeAttachment();
    void refresh();
    return () => {
      current = false; window.clearTimeout(retry); offConnection(); unsubscribe(); stream.releaseRecovery(owner); releaseSubscription(); window.clearInterval(timer);
      window.removeEventListener('focus', foreground);
      window.removeEventListener('pageshow', foreground);
      window.removeEventListener('online', foreground);
      document.removeEventListener('visibilitychange', foreground);
    };
  }, [view, onPersisted]);

  async function more() {
    if (!view || !page?.nextCursor) return;
    try {
      const older = await history(view.stream.threadId, page.nextCursor, view.stream.hostId);
      setSelected(current => current?.view === view && current.page === page
        ? { view, page: { ...page, turns: [...older.turns, ...page.turns], nextCursor: older.nextCursor } } : current);
    } catch (error) { setFailure({ view, message: String(error) }); }
  }
  return { page, more, fault: failure?.view === view ? failure?.message : undefined };
}

export function Transcript({ positions, page, stream, more, branch, openChanges, stop, runMessageEdit, subagents, openSubagent, onFollowup, onQuote, onSideQuote, label = 'Conversation' }: {
  positions?: Map<string, number>;
  page?: History; stream: TurnStream; more(): Promise<void>; branch?(turnId: string): Promise<void>; openChanges?: OpenTurnChanges;
  stop?(turnId: string): Promise<void>; runMessageEdit?: RunMessageEdit; subagents?: ReadonlyMap<string, AppServerThread>;
  onQuote?(quote: ResponseQuote): void; onSideQuote?(quote: ResponseQuote): void;
  openSubagent?: OpenSubagent; label?: string; onFollowup?(text: string): void;
}) {
  const request = useTurnRequest(stream.threadId, stream.hostId);
  const live = useSyncExternalStore(stream.subscribe, stream.read);
  const inspectedTurnId = useSyncExternalStore(stream.subscribe, stream.readInspectedTurn);
  const pending = usePendingMessages(conversationScope(stream.threadId, stream.hostId));
  useEffect(() => {
    pendingMessages.confirm(conversationScope(stream.threadId, stream.hostId), [...page?.turns ?? [], ...live]);
  }, [stream, page?.turns, live]);
  const recent = useMemo(() => withPendingMessages(mergeLiveTurns(page?.turns, live, inspectedTurnId), pending), [page?.turns, live, inspectedTurnId, pending]);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const positionKey = conversationScope(stream.threadId, stream.hostId);
  const resume = useRef(positions?.get(positionKey));
  const follow = useRef(resume.current === undefined);
  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node || !page || resume.current === undefined) return;
    node.scrollTop = resume.current;
    resume.current = undefined;
  }, [page]);
  useLayoutEffect(() => {
    const node = scroller.current;
    return () => {
      if (!node || !positions || resume.current !== undefined) return;
      if (follow.current) positions.delete(positionKey);
      else positions.set(positionKey, node.scrollTop);
    };
  }, [positions, positionKey]);
  const navigation = useMessageNavigation({ threadId: stream.threadId, hostId: stream.hostId, recent, scroller, content, follow });
  const turns = navigation.turns;
  const navigationTarget = (() => {
    if (!navigation.target) return undefined;
    try {
      const [turnId, itemId] = JSON.parse(navigation.target.id) as [string, string | null];
      return itemId ? { turnId, itemId } : undefined;
    } catch { return undefined; }
  })();
  const [openedAt] = useState(() => Date.now() / 1000);
  const [restoredTurns, setRestoredTurns] = useState(new Map<string, AppServerItem[]>());
  const [workOpen, setWorkOpen] = useState(new Map<string, boolean>());
  const last = recent.at(-1);
  const latestMessages = last?.items.filter(isDisplayBubble);
  const editItem = page && !page.thread?.ephemeral && last?.status !== 'inProgress' && latestMessages?.length === 1
    ? latestMessages[0] : undefined;
  const latestPrompt = runMessageEdit && editItem ? editablePrompt(editItem) : undefined;
  const [edit, setEdit] = useState<{ turnId: string; itemId: string; prompt: EditablePrompt }>();
  const [editText, setEditText] = useState('');
  const [editError, setEditError] = useState<string>();
  const [editStatus, setEditStatus] = useState<'idle' | 'pending' | 'locked'>('idle');
  const editSubmitting = useRef(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const restoreEditFocus = useRef(false);
  useLayoutEffect(() => {
    if (!edit && restoreEditFocus.current) { restoreEditFocus.current = false; editButton.current?.focus(); }
  }, [edit]);
  function closeEdit() {
    if (editSubmitting.current) return;
    restoreEditFocus.current = true;
    setEdit(undefined);
  }
  async function sendEdit(spans?: readonly PromptTextSpan[]) {
    if (!edit || !runMessageEdit || editStatus !== 'idle' || editSubmitting.current) return;
    if (last?.id !== edit.turnId || editItem?.id !== edit.itemId) {
      setEditError('The latest message changed. Review the conversation before editing.');
      setEditStatus('locked');
      return;
    }
    const id = crypto.randomUUID();
    const input = edit.prompt.input(editText, spans);
    editSubmitting.current = true;
    setEditError(undefined);
    setEditStatus('pending');
    try {
      await runMessageEdit(async current => {
        try {
          const { turn } = await replaceLatestMessage(stream.threadId, edit.turnId, input, stream.hostId, current, id,
            () => { stream.editingTurnId = edit.turnId; },
            () => {
              stream.editingTurnId = undefined;
              setEdit(undefined);
              pendingMessages.add(positionKey, { id, input, startedAt: Date.now() / 1000,
                afterTurnId: recent.at(-2)?.id });
            });
          pendingMessages.accept(positionKey, id, turn.id);
          if (current()) stream.acknowledge(turn);
        } finally { stream.editingTurnId = undefined; }
      });
      setEditStatus('idle');
      setEdit(undefined);
    } catch (error) {
      pendingMessages.remove(positionKey, id);
      setEdit(edit);
      setEditError(error instanceof Error ? error.message : String(error));
      setEditStatus(error instanceof MessageEditStopped ? 'locked' : 'idle');
    } finally { editSubmitting.current = false; }
  }
  const editInPlace = edit && turns.some(turn => turn.id === edit.turnId && turn.items.some(item => item.id === edit.itemId));
  const inlineEdit = edit ? <PromptEdit prompt={edit.prompt} text={editText} change={setEditText}
    cancel={closeEdit} send={spans => void sendEdit(spans)} pending={editStatus === 'pending'} locked={editStatus === 'locked'}
    error={editError} hostId={stream.hostId} /> : undefined;
  const lastPreparation = pending.at(-1)?.id;
  useLayoutEffect(() => {
    if (lastPreparation && scroller.current) {
      navigation.latest();
      follow.current = true;
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, [lastPreparation]);
  const [canScrollToEnd, setCanScrollToEnd] = useState(false);
  const acknowledged = useRef<string | undefined>(undefined);
  useEffect(() => {
    const state = page?.readState;
    if (!state?.firstUnread || canScrollToEnd || navigation.past) return;
    const key = stream.hostId + ':' + stream.threadId + ':' + state.revision;
    if (acknowledged.current === key) return;
    const acknowledge = () => {
      const node = scroller.current;
      if (document.hidden || !document.hasFocus() || !node?.getClientRects().length || node.closest('[data-document="true"]') ||
          node.scrollHeight - node.scrollTop - node.clientHeight > 12 || acknowledged.current === key) return;
      acknowledged.current = key;
      // Reaching the latest page also reads earlier unread turns outside it.
      // expectedRevision preserves new activity arriving after this history read.
      void markThreadRead(stream.threadId, state.revision, stream.hostId).catch(error => {
        if (acknowledged.current === key) acknowledged.current = undefined;
        console.error(error);
      });
    };
    acknowledge();
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) acknowledge();
    });
    if (scroller.current) observer.observe(scroller.current);
    window.addEventListener('focus', acknowledge);
    document.addEventListener('visibilitychange', acknowledge);
    return () => {
      observer.disconnect();
      window.removeEventListener('focus', acknowledge);
      document.removeEventListener('visibilitychange', acknowledge);
    };
  }, [stream, page?.readState, turns, canScrollToEnd, navigation.past]);
  const earlierAnchor = useRef<{ element: HTMLElement; offset: number; cursor: string } | null>(null);
  const requestingEarlier = useRef(false);
  const [earlierLoading, setEarlierLoading] = useState(false);
  function loadEarlier(preservePosition: boolean) {
    if (navigation.past) { void navigation.extend('before'); return; }
    if (!page?.nextCursor || requestingEarlier.current) return;
    const first = preservePosition ? content.current?.querySelector<HTMLElement>('[data-turn-status]') : null;
    earlierAnchor.current = first ? { element: first, offset: first.offsetTop, cursor: page.nextCursor } : null;
    requestingEarlier.current = true;
    follow.current = false;
    setEarlierLoading(true);
    void more().finally(() => { requestingEarlier.current = false; setEarlierLoading(false); });
  }
  useLayoutEffect(() => {
    const node = scroller.current, anchor = earlierAnchor.current;
    if (!node || !anchor) return;
    if (page?.nextCursor === anchor.cursor) {
      if (!earlierLoading) earlierAnchor.current = null;
      return;
    }
    earlierAnchor.current = null;
    // Prepending history must preserve the visible turns, even at scrollTop 0.
    if (anchor.element.isConnected) node.scrollTop += anchor.element.offsetTop - anchor.offset;
  }, [earlierLoading, page?.nextCursor]);
  useLayoutEffect(() => {
    const node = scroller.current, body = content.current;
    if (!node || !body) return;
    const observer = new ResizeObserver(() => {
      const bottom = node.scrollHeight - node.clientHeight;
      if (follow.current && bottom > 0 && bottom !== node.scrollTop) node.scrollTop = bottom;
      setCanScrollToEnd(bottom - node.scrollTop > 12);
    });
    observer.observe(node);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  return <div className="yard-source-transcript overflow-y-auto" role="region" aria-label={label} ref={scroller}
    onClickCapture={event => {
      if (event.target instanceof Element && event.target.closest('[data-source-inspect]')) follow.current = false;
    }}
    onWheel={event => { if (event.deltaY < 0 && event.currentTarget.scrollTop <= 32) loadEarlier(true); }}
    onScroll={event => {
      const node = event.currentTarget;
      const wasNearEnd = follow.current;
      const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
      follow.current = !navigation.past && distance <= 12;
      setCanScrollToEnd(!follow.current);
      if (!wasNearEnd && node.scrollTop <= 32) loadEarlier(true);
    }}>
    {onQuote && <ResponseSelection key={stream.threadId} root={scroller} add={onQuote} side={onSideQuote} />}
    {navigation.rail}
    <div className="yard-source-transcript-content" ref={content} data-thread-user-message-navigation-content="true">
    {(navigation.past ? navigation.past.before : page?.nextCursor) ? <button type="button" disabled={earlierLoading || navigation.busy} className="yard-source-earlier-messages"
      onClick={() => loadEarlier(false)}>
      Load earlier messages <ChevronRight size={14} aria-hidden="true" />
    </button> : null}
    {turns.map((summary, index) => {
      const restored = summary.itemsView !== 'full' && summary.status !== 'inProgress' && restoredTurns.get(summary.id);
      const turn = restored ? { ...summary, itemsView: 'full' as const, items: restored } : summary;
      const active = turn.status === 'inProgress' && !turn.id.startsWith('preparing:');
      // Match the pinned turn: publish stats only after the turn ends and
      // exclude unfinished invocations, including hooks still cleaning up.
      const hookRuns = finishedHookRuns(turn);
      const waiting = active && request && (request.turnId === turn.id || request.turnId === null) ? request : undefined;
      const awaitingEdit = waiting?.kind === 'file' ? waiting.itemId : undefined;
      const displayEntries = displayItemEntries(turn.items, { streaming: active, turnStatus: turn.status });
      const projection = turnTranscriptBlocks(turn.items, active, turn.itemsView !== 'full', {
        streaming: active, turnStatus: turn.status,
      });
      const transcript = projection.transcript;
      const changes = !active && openChanges ? <TurnChangeCard turn={turn} open={openChanges} /> : undefined;
      const firstPrompt = turn.items.find(isDisplayBubble);
      // A summary's Work header restores the full turn, where folded rows can
      // move to a different section key (for example `recap:initial`). Keep a
      // turn-level override so the section the user just opened stays open
      // across that restore.
      const expandedFor = (sectionKey: string | undefined) =>
        workOpen.get(turn.id + ':' + (sectionKey ?? 'inline')) ?? workOpen.get(turn.id);
      const targetEntry = navigationTarget && navigationTarget.turnId === turn.id
        ? transcript.entries.find(entry => entry.kind === 'row' && entry.itemKey === navigationTarget.itemId) ??
          (transcript.tail?.itemKey === navigationTarget.itemId ? transcript.tail : undefined)
        : undefined;
      const targetSection = targetEntry?.kind === 'row' ? targetEntry.sectionKey : undefined;
      // Navigating to a message inside a collapsed section reveals that section in place.
      const targetHidden = targetSection != null && sectionCollapsed(transcript.sections, targetSection);
      const sectionExpanded = (sectionKey: string | undefined) => {
        const section = sectionKey ? transcript.sections.get(sectionKey) : undefined;
        if (!section || section.kind !== 'disclosure') return true;
        const override = expandedFor(sectionKey);
        if (override !== undefined) return override;
        if (targetHidden && sectionKey === targetSection) return true;
        if (inspectedTurnId === turn.id) return true;
        return section.state === 'expanded';
      };
      const blocks = projection.blocks.filter(block => {
        if (!block.sectionKey) return true;
        const section = transcript.sections.get(block.sectionKey);
        if (!section || section.kind !== 'disclosure') return true;
        return sectionExpanded(block.sectionKey) || (block.kind === 'activity' && block.headerOnly === true);
      });
      const renderedAnswerIds = new Set(blocks.filter(block => block.kind === 'answer').map(block => block.item.id));
      const answers = blocks.filter(block => block.kind === 'answer');
      const lastAnswer = answers.at(-1);
      const lastActivity = blocks.filter(block => block.kind === 'activity' && block.headerOnly !== true).at(-1);
      const restoreFull = turn.itemsView !== 'full' && !active
        ? (items: AppServerItem[]) => setRestoredTurns(previous => new Map(previous).set(turn.id, items))
        : undefined;
      const previous = turns[index - 1];
      const startedAt = turn.startedAt ?? 0;
      const showTime = firstPrompt && startedAt > 0 && (previous ?
        typeof previous.completedAt === 'number' && startedAt - previous.completedAt > promptSeparatorGap :
        !page?.nextCursor && openedAt - startedAt > promptSeparatorGap);
      return <div className="yard-source-turn" key={turn.id} data-turn-status={turn.status} data-message-navigation-turn={turn.id}
        data-request-open={waiting && waiting.kind !== 'command' || undefined}
        data-source-earlier-turn={index < turns.length - 1 || undefined}>
        {showTime && <TurnTime seconds={startedAt} />}
        {blocks.map(block => {
          if (block.kind === 'status') {
            const value = record(block.status);
            const text = turnStatusLabel(block.status);
            return <p key={block.key} className="yard-source-thinking" role="status">
              {value.kind === 'thinking' || value.kind === 'starting' || value.kind === 'wait'
                ? <ActivityShimmer text={text} /> : text}
            </p>;
          }
          if (block.kind === 'activity') {
            const section = block.sectionKey ? transcript.sections.get(block.sectionKey) : undefined;
            const sectionDisclosure = section?.kind === 'disclosure';
            const sectionOpen = sectionDisclosure ? sectionExpanded(block.sectionKey) : true;
            const liveHeader = block.live === true;
            const showHeader = liveHeader || (sectionDisclosure
              ? block.sectionHeader === true
              : block.headerKind === 'inline-recap' || block.ownsWorkHeader === true);
            const stateKey = sectionDisclosure ? block.sectionKey! : 'inline';
            return <React.Fragment key={block.key}>
              <TurnActivity stream={stream} turn={turn} range={block} displayProjection={displayEntries}
                headerOnly={block.headerOnly === true} headerKind={block.headerKind}
                recapLabel={block.recapLabel} recapDescription={block.recapDescription}
                recapHeaderAction={block.recapHeaderAction} responseStatus={block.responseStatus}
                renderedAnswerIds={renderedAnswerIds} restorePrompts={restoreFull}
                showHeader={showHeader}
                disclosure={{ expanded: sectionDisclosure ? sectionOpen : expandedFor(undefined) ?? true,
                  change: next => setWorkOpen(previous => {
                    const updated = new Map(previous).set(turn.id + ':' + stateKey, next);
                    if (restoreFull && sectionDisclosure) updated.set(turn.id, next);
                    return updated;
                  }) }}
                toolInspected={inspectedTurnId === turn.id} awaitingEdit={awaitingEdit}
                pendingRequest={block === lastActivity && !!waiting} subagents={subagents} openSubagent={openSubagent}
                waitingForInput={block === lastActivity && !!waiting && (isInputRequest(waiting) || waiting.kind === 'mcp')}
                externalInput={block === lastActivity && waiting?.kind === 'mcp' ? waiting.elicitation : undefined} />
            </React.Fragment>;
          }
          if (block.kind === 'images') return <React.Suspense key={block.key} fallback={null}>
            <GeneratedImages items={block.items} active={active} hostId={stream.hostId} turnId={turn.id} startedAt={turn.startedAt} />
          </React.Suspense>;
          const { item } = block;
          if (block.kind === 'plan') return <PlanCard key={block.key} item={item} active={active} navigationId={messageNavigationId(turn.id, item.id)} />;
          if (block.kind === 'todo-list') return <TodoListCard key={block.key} item={item} />;
          if (block.kind === 'question') return <AsyncQuestionMessage key={block.key} item={item} active={active} />;
          if (block.kind === 'answer') {
            // The App renders the turn action row once after the last answer.
            // Commentary rows folded into Work keep their body only.
            const finalAnswer = item === lastAnswer?.item;
            return <AssistantMessage messageId={item.id} key={block.key} text={block.displayText} active={active} turnId={turn.id}
              externalDelivery={item.externalDelivery}
              onFollowup={active ? undefined : onFollowup}
              completedAt={finalAnswer ? turn.completedAt : undefined}
              hookRuns={finalAnswer ? hookRuns : undefined}
              branch={finalAnswer && (turn.status === 'completed' || turn.status === 'interrupted') ? branch : undefined}
              changes={finalAnswer ? changes : undefined}
              showActions={finalAnswer} />;
          }
          const navigationId = messageNavigationId(turn.id, item === firstPrompt ? undefined : item.id);
          if (edit?.turnId === turn.id && edit.itemId === item.id) return <div key={item.id} data-message-navigation-id={navigationId}>{inlineEdit}</div>;
          const canEdit = !edit && item === editItem && !!latestPrompt;
          return <PromptMessage key={typeof item.clientId === 'string' ? item.clientId : item.id} item={item} hostId={stream.hostId}
            navigationId={navigationId}
            startedAt={item === firstPrompt ? turn.startedAt : undefined} editButton={canEdit ? editButton : undefined}
            edit={canEdit ? () => {
              setEdit({ turnId: turn.id, itemId: item.id, prompt: latestPrompt });
              setEditText(latestPrompt.text);
              setEditStatus('idle');
              setEditError(undefined);
            } : undefined} />;
        })}
        {active && index === turns.length - 1 && <TurnProgress threadId={stream.threadId} hostId={stream.hostId} turnId={turn.id}
          working={!!waiting || turn.items.some(item => isActivity(item) && item.status === 'inProgress')}
          interrupt={() => {
            stream.markInterrupted(turn.id);
            return stop ? stop(turn.id) : interruptTurn(stream.threadId, turn.id, stream.hostId);
          }}
          read={() => readContinuationTurns(stream.threadId, stream.hostId)} />}
        <TurnStateNotices turn={turn} />
        {!answers.length && !!hookRuns?.length && <MessageActions><MessageMore turnId={turn.id} hookRuns={hookRuns} /></MessageActions>}
        {!answers.length && changes}
        {turn.status === 'failed' && <div className="yard-source-turn-error" role="alert">
          <CircleAlert size={16} aria-hidden="true" /><p dir="auto">{turn.error?.message || 'The response failed.'}</p>
        </div>}
      </div>;
    })}
    {navigation.past?.after && <button type="button" className="yard-source-earlier-messages" disabled={navigation.busy}
      onClick={() => void navigation.extend('after')}>Load later messages <ChevronRight size={14} aria-hidden="true" /></button>}
    {!editInPlace && inlineEdit}
    </div>
    {navigation.status}
    <div className="yard-source-scroll-end" data-visible={canScrollToEnd || !!navigation.past}
      aria-hidden={!canScrollToEnd && !navigation.past} inert={!canScrollToEnd && !navigation.past}>
      <button type="button" aria-label={navigation.past ? 'Back to latest messages' : 'Scroll to bottom'} title={navigation.past ? 'Back to latest messages' : 'Scroll to bottom'} onClick={() => {
        navigation.latest();
        const node = scroller.current;
        if (!node) return;
        follow.current = true;
        node.scrollTop = node.scrollHeight - node.clientHeight;
        setCanScrollToEnd(false);
      }}>
        {last?.status === 'inProgress' && canScrollToEnd && !navigation.past &&
          <span aria-hidden="true" className="yard-scroll-wave"><i /><i /><i /></span>}
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 3.32v13.19M4.15 10.8 10 16.51l5.85-5.71" />
        </svg>
      </button>
    </div>
  </div>;
}
