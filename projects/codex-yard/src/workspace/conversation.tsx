import { ChevronRight, CircleAlert, Split } from 'lucide-react';
import * as React from 'react';
import type { ThreadItemSummary } from '../../lib/codex-protocol.ts';
import { memo, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createTurnProgressSurface } from '../native/turn-progress.ts';
import { history, interruptTurn, onTurnCompleted, readContinuationTurns } from './host.ts';
import { AttachmentCard } from './composer-attachments.tsx';
import { attachedPrompt } from './composer-input.ts';
import { outputPluginPath, outputPluginSegments } from './output-types.ts';
import { mergeLiveTurns, TurnStream } from './turn-stream.ts';
import { MessageCopy } from './message-copy.tsx';
import { MessageBody } from './message-body.tsx';
import { isActivity, TurnActivity } from './turn-activity.tsx';
import { TurnChangeCard, type OpenTurnChanges } from './turn-changes-view.tsx';
import { isInputRequest, useTurnRequest } from './turn-requests.tsx';
import { WorkspaceIcon } from './workspace-icon.tsx';

let messageDate: Intl.DateTimeFormat | undefined;
let messageTime: Intl.DateTimeFormat | undefined;
const TurnProgress = createTurnProgressSurface(React);

function TurnTime({ seconds }: { seconds: number }) {
  const time = new Date(seconds * 1000);
  if (!Number.isFinite(time.getTime())) return null;
  messageDate ??= new Intl.DateTimeFormat(navigator.language, { year: 'numeric', month: 'long', day: 'numeric' });
  messageTime ??= new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit' });
  return <time className="yard-source-turn-time" dateTime={time.toISOString()}>
    {messageDate.format(time) + ' at ' + messageTime.format(time).replace(/^0(?=\d)/, '')}
  </time>;
}
function MessageMore({ branch, turnId }: { branch(turnId: string): Promise<void>; turnId: string }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded={open}
      className="yard-source-message-icon" popoverTarget={id}
      onClick={event => {
        const surface = menu.current;
        if (!surface) return;
        const rect = event.currentTarget.getBoundingClientRect();
        surface.style.left = Math.max(8, Math.min(innerWidth - 170, Math.round(rect.left) + 1)) + 'px';
        surface.style.top = (rect.top >= 46 ? Math.round(rect.top) - 38 : rect.bottom + 4) + 'px';
      }}><WorkspaceIcon name="more" /></button>
    <div id={id} ref={menu} popover="auto" role="menu" aria-label="More actions"
      className="yard-source-message-menu bg-surface-elevated-secondary/90 backdrop-blur-sm"
      onToggle={event => setOpen(event.newState === 'open')}>
      <button type="button" role="menuitem" aria-label="Fork chat from here" autoFocus onClick={() => {
        menu.current?.hidePopover();
        void branch(turnId);
      }}><Split size={16} className="rotate-90" aria-hidden="true" />Branch in new chat</button>
    </div>
  </>;
}

const AssistantMessage = memo(function AssistantMessage({ text, active, turnId, branch, changes }: {
  text: string; active: boolean; turnId: string; branch?: (turnId: string) => Promise<void>; changes?: ReactNode;
}) {
  const deferred = useDeferredValue(text);
  const content = active ? deferred : text;
  return <article className="yard-source-agent-message">
    <h4 className="sr-only">ChatGPT said:</h4>
    <MessageBody text={content} />
    {changes}
    {!active && <div className="yard-source-message-actions">
      <MessageCopy label="Copy" text={text} />
      {branch && <MessageMore branch={branch} turnId={turnId} />}
    </div>}
  </article>;
});

const PromptMessage = memo(function PromptMessage({ item, hostId }: { item: ThreadItemSummary; hostId: string }) {
  if (!Array.isArray(item.content)) return null;
  return <div className="yard-source-user-turn">
    <h4 className="sr-only">You said:</h4>
    <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
      {item.content.map((part, index) => {
        if (part?.type !== 'text' || typeof part.text !== 'string') return null;
        const prompt = attachedPrompt(part.text);
        return <div key={index}>
          {!!prompt.attachments.length && <div className="yard-source-attachment-row">
            {prompt.attachments.map((attachment, index) => <AttachmentCard key={index} name={attachment.name} file={attachment}
              hostId={hostId} preview={false} />)}
          </div>}
          {prompt.text && <p className="_Paragraph_1fgd0_2" dir="auto">{outputPluginSegments(prompt.text).map((segment, index) => typeof segment === 'string' ? segment :
            <span key={index} className="_Mention_a4hbb_2 yard-source-output-mention" data-appearance="inline-mention"
              data-tone="accent" data-font-weight="medium" data-layout="inline-flow" plugin-mention-path={outputPluginPath(segment)}>
              <span aria-hidden="true" />{segment.label}
            </span>)}</p>}
        </div>;
      })}
    </div>
    <div className="yard-source-message-actions">
      <MessageCopy label="Copy message" text={item.content.flatMap(part =>
        part?.type === 'text' && typeof part.text === 'string' ? [attachedPrompt(part.text).text] : []).join('\n')} />
    </div>
  </div>;
});

type History = Awaited<ReturnType<typeof history>>;
export type ConversationView = { stream: TurnStream; pending?: Promise<History>; seed?: History };

export function useConversation(view?: ConversationView, onPersisted?: (id: string, hostId: string) => void) {
  const [selected, setSelected] = useState<{ view: ConversationView; page: History }>();
  const [failure, setFailure] = useState<{ view: ConversationView; message: string }>();
  const page = selected?.view === view ? selected?.page ?? view?.seed : view?.seed;
  useEffect(() => {
    if (!view) return;
    const { stream } = view, { threadId: id, hostId } = stream;
    stream.connect();
    let current = true;
    let revision = 0;
    const report = (error: unknown) => { if (current) setFailure({ view, message: String(error) }); };
    void (view.pending ?? history(id, null, hostId)).then(page => {
      if (!current || revision) return;
      setSelected({ view, page });
      stream.persisted(page.turns);
    }, error => { if (!revision) report(error); });
    const unsubscribe = onTurnCompleted(id, () => {
      const requested = ++revision;
      void history(id, null, hostId).then(latest => {
        if (!current || requested !== revision) return;
        setSelected(current => {
          if (current?.view !== view) return { view, page: latest };
          const latestIds = new Set(latest.turns.map(turn => turn.id));
          return { view, page: { ...current.page, thread: latest.thread ?? current.page.thread,
            turns: [...current.page.turns.filter(turn => !latestIds.has(turn.id)), ...latest.turns] } };
        });
        stream.persisted(latest.turns);
        onPersisted?.(id, hostId);
      }, error => { if (requested === revision) report(error); });
    }, hostId);
    return () => { current = false; unsubscribe(); stream.disconnect(); };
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

export function Transcript({ page, stream, more, branch, openChanges, stop, label = 'Conversation' }: {
  page?: History; stream: TurnStream; more(): Promise<void>; branch?(turnId: string): Promise<void>; openChanges?: OpenTurnChanges;
  stop?(turnId: string): Promise<void>; label?: string;
}) {
  const request = useTurnRequest(stream.threadId, stream.hostId);
  const live = useSyncExternalStore(stream.subscribe, stream.read);
  const turns = useMemo(() => mergeLiveTurns(page?.turns, live), [page?.turns, live]);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const earlierAnchor = useRef<{ element: HTMLElement; offset: number; cursor: string } | null>(null);
  const requestingEarlier = useRef(false);
  const [earlierLoading, setEarlierLoading] = useState(false);
  function loadEarlier(preservePosition: boolean) {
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
    // Follow streamed and lazily rendered content after layout, before paint.
    const observer = new ResizeObserver(() => {
      if (!follow.current) return;
      const bottom = node.scrollHeight - node.clientHeight;
      if (bottom > 0 && bottom !== node.scrollTop) node.scrollTop = bottom;
    });
    observer.observe(node);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  return <div className="yard-source-transcript" role="region" aria-label={label} ref={scroller}
    onWheel={event => { if (event.deltaY < 0 && event.currentTarget.scrollTop <= 32) loadEarlier(true); }}
    onScroll={event => {
      const node = event.currentTarget;
      const wasNearEnd = follow.current;
      follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 48;
      if (!wasNearEnd && node.scrollTop <= 32) loadEarlier(true);
    }}>
    <div className="yard-source-transcript-content" ref={content}>
    {page?.nextCursor ? <button type="button" disabled={earlierLoading} className="yard-source-earlier-messages"
      onClick={() => loadEarlier(false)}>
      Load earlier messages <ChevronRight size={14} aria-hidden="true" />
    </button> : null}
    {turns.map((turn, index) => {
      const active = turn.status === 'inProgress';
      const waiting = active && request && (request.turnId === turn.id || request.turnId === null) ? request : undefined;
      const awaitingEdit = waiting?.kind === 'file' ? waiting.itemId : undefined;
      const answers = turn.items.filter((item): item is ThreadItemSummary & { text: string } =>
        item.type === 'agentMessage' && typeof item.text === 'string' && !!item.text.trim() && !isActivity(item));
      const changes = !active && openChanges ? <TurnChangeCard turn={turn} open={openChanges} /> : undefined;
      return <div className="yard-source-turn" key={turn.id} data-turn-status={turn.status}
        data-request-open={waiting && waiting.kind !== 'command' || undefined}
        data-source-earlier-turn={index < turns.length - 1 || undefined}>
        {typeof turn.startedAt === 'number' && turn.startedAt > 0 ? <TurnTime seconds={turn.startedAt} /> : null}
        {turn.items.map(item => item.type === 'userMessage' ? <PromptMessage key={item.id} item={item} hostId={stream.hostId} /> : null)}
        {active && index === turns.length - 1 && <TurnProgress threadId={stream.threadId} hostId={stream.hostId} turnId={turn.id}
          working={!!waiting || turn.items.some(item => isActivity(item) && item.status === 'inProgress')}
          interrupt={() => stop ? stop(turn.id) : interruptTurn(stream.threadId, turn.id, stream.hostId)}
          read={() => readContinuationTurns(stream.threadId, stream.hostId)} />}
        {(active || turn.items.length > 0) &&
          <TurnActivity hostId={stream.hostId} threadId={stream.threadId}
            turn={turn} awaitingEdit={awaitingEdit} pendingRequest={!!waiting}
            waitingForInput={!!waiting && (isInputRequest(waiting) || waiting.kind === 'mcp')}
            externalInput={waiting?.kind === 'mcp' ? waiting.elicitation.serverName : undefined} />}
        {answers.map((item, index) => <AssistantMessage key={item.id} text={item.text} active={active} turnId={turn.id}
          branch={turn.status === 'completed' || turn.status === 'interrupted' ? branch : undefined}
          changes={index === answers.length - 1 ? changes : undefined} />)}
        {!answers.length && changes}
        {turn.status === 'failed' && <div className="yard-source-turn-error" role="alert">
          <CircleAlert size={16} aria-hidden="true" /><p dir="auto">{turn.error?.message || 'The response failed.'}</p>
        </div>}
      </div>;
    })}
    </div>
  </div>;
}
