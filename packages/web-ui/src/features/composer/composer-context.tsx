import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type { ResponseQuote } from '../conversation/response-selection.tsx';
import type { ComposerReference } from './composer-references.ts';
import { readComposerWebReferences, subscribeComposerWebReferences } from './composer-context-model.ts';

export { composerReferenceMime, droppedComposerReference, quoteFileSelection, readDroppedComposerReference, registerComposerWebReference } from './composer-context-model.ts';

type ComposerTarget = {
  hostId: string;
  threadId?: string;
  insertReference?(reference: ComposerReference): void;
  appendPrompt?(text: string): void;
};
export type QuoteJump = { quote: ResponseQuote; unavailable(): void };
type QuoteSource = { scope: string; reveal(jump: QuoteJump): void };
const ComposerContext = createContext<ComposerTarget & {
  quoteSource: React.RefObject<QuoteSource | null>;
  jumpToQuote(jump: QuoteJump): void;
} | undefined>(undefined);

/** Keep an open file menu from inserting into a different chat after navigation. */
export function ScopedComposerContext({ scope, hostId, threadId, insertReference, appendPrompt, children }: ComposerTarget & {
  scope: string; children: ReactNode;
}) {
  const parent = useContext(ComposerContext);
  const quoteSource = useRef<QuoteSource | null>(null);
  const handlers = useRef({ insertReference, appendPrompt });
  useLayoutEffect(() => { handlers.current = { insertReference, appendPrompt }; });
  const lifetime = useMemo(() => ({ active: false }), [scope, hostId, threadId]);
  useLayoutEffect(() => { lifetime.active = true; return () => { lifetime.active = false; }; }, [lifetime]);
  const value = useMemo<React.ContextType<typeof ComposerContext>>(() => ({ hostId, threadId, quoteSource,
    // A side question can point back to the parent chat, never to a sibling panel.
    jumpToQuote(jump) {
      if (!lifetime.active) return;
      const source = quoteSource.current;
      if (source && source.scope === jump.quote.sourceScope) source.reveal(jump);
      else if (parent) parent.jumpToQuote(jump);
      else jump.unavailable();
    },
    insertReference: insertReference ? reference => {
      if (lifetime.active) handlers.current.insertReference?.(reference);
    } : undefined,
    appendPrompt: appendPrompt ? text => {
      if (lifetime.active) handlers.current.appendPrompt?.(text);
    } : undefined,
  }), [hostId, threadId, lifetime, parent, !!insertReference, !!appendPrompt]);
  return <ComposerContext value={value}>{children}</ComposerContext>;
}

export function useComposerContext() { return useContext(ComposerContext); }

export function useComposerWebReferences(hostId: string, threadId?: string): readonly ComposerReference[] {
  const subscribe = useCallback((listener: () => void) => subscribeComposerWebReferences(hostId, threadId, listener), [hostId, threadId]);
  const read = useCallback(() => readComposerWebReferences(hostId, threadId), [hostId, threadId]);
  return useSyncExternalStore(subscribe, read);
}
