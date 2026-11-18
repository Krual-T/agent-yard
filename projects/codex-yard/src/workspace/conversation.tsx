import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { history, onTurnCompleted } from './host.ts';
import { AttachmentCard } from './composer-attachments.tsx';
import { attachedPrompt } from './composer-input.ts';
import { outputPluginPath, outputPluginSegments } from './output-types.ts';
import { mergeLiveTurns, TurnStream } from './turn-stream.ts';

type History = Awaited<ReturnType<typeof history>>;
export type ConversationView = { stream: TurnStream; pending?: Promise<History>; seed?: History };

export function useConversation(view?: ConversationView, onPersisted?: (id: string) => void) {
  const [selected, setSelected] = useState<{ view: ConversationView; page: History }>();
  const [failure, setFailure] = useState<{ view: ConversationView; message: string }>();
  const page = selected?.view === view ? selected?.page ?? view?.seed : view?.seed;
  useEffect(() => {
    if (!view) return;
    const { stream } = view, id = stream.threadId;
    stream.connect();
    let current = true;
    let revision = 0;
    const report = (error: unknown) => { if (current) setFailure({ view, message: String(error) }); };
    void (view.pending ?? history(id)).then(page => {
      if (!current || revision) return;
      setSelected({ view, page });
      stream.persisted(page.turns);
    }, error => { if (!revision) report(error); });
    const unsubscribe = onTurnCompleted(id, () => {
      const requested = ++revision;
      void history(id).then(latest => {
        if (!current || requested !== revision) return;
        setSelected(current => {
          if (current?.view !== view) return { view, page: latest };
          const latestIds = new Set(latest.turns.map(turn => turn.id));
          return { view, page: { ...current.page, thread: latest.thread ?? current.page.thread,
            turns: [...current.page.turns.filter(turn => !latestIds.has(turn.id)), ...latest.turns] } };
        });
        stream.persisted(latest.turns);
        onPersisted?.(id);
      }, error => { if (requested === revision) report(error); });
    });
    return () => { current = false; unsubscribe(); stream.disconnect(); };
  }, [view, onPersisted]);

  function more() {
    if (!view || !page?.nextCursor) return;
    void history(view.stream.threadId, page.nextCursor).then(older => {
      setSelected(current => current?.view === view && current.page === page
        ? { view, page: { ...page, turns: [...older.turns, ...page.turns], nextCursor: older.nextCursor } } : current);
    }, error => setFailure({ view, message: String(error) }));
  }
  return { page, more, fault: failure?.view === view ? failure?.message : undefined };
}

export function Transcript({ page, stream, more, label = 'Conversation' }: {
  page?: History; stream: TurnStream; more(): void; label?: string;
}) {
  const live = useSyncExternalStore(stream.subscribe, stream.read);
  const turns = mergeLiveTurns(page?.turns, live);
  const scroller = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useLayoutEffect(() => {
    if (follow.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [turns]);
  return <div className="yard-source-transcript" role="region" aria-label={label} ref={scroller}
    onScroll={event => { const node = event.currentTarget; follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 48; }}>
    {page?.nextCursor ? <button type="button" onClick={more}>Load earlier messages</button> : null}
    {turns.map(turn => <div className="yard-source-turn" key={turn.id} data-turn-status={turn.status}>
      {turn.items.map(item => {
        const key = turn.id + ':' + item.id;
        if (item.type === 'agentMessage' && typeof item.text === 'string') return <article key={key}><p>{item.text}</p></article>;
        if (item.type !== 'userMessage' || !Array.isArray(item.content)) return null;
        return <div key={key} className="yard-source-user-message bg-user-message">
          {item.content.map((part, index) => {
            if (part?.type !== 'text' || typeof part.text !== 'string') return null;
            const prompt = attachedPrompt(part.text);
            return <div key={index}>
              {!!prompt.attachments.length && <div className="yard-source-attachment-row">
                {prompt.attachments.map((attachment, index) => <AttachmentCard key={index} name={attachment.name} file={attachment} preview={false} />)}
              </div>}
              {prompt.text && <p>{outputPluginSegments(prompt.text).map((segment, index) => typeof segment === 'string' ? segment :
                <span key={index} className="_Mention_a4hbb_2 yard-source-output-mention" data-appearance="inline-mention"
                  data-tone="accent" data-font-weight="medium" data-layout="inline-flow" plugin-mention-path={outputPluginPath(segment)}>
                  <span aria-hidden="true" />{segment.label}
                </span>)}</p>}
            </div>;
          })}
        </div>;
      })}
      {turn.status === 'failed' && <p role="alert">{turn.error?.message ?? 'The response failed.'}</p>}
      {turn.status === 'interrupted' && <p className="text-tertiary">Interrupted</p>}
    </div>)}
  </div>;
}
