import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { closeHistory } from 'prosemirror-history';
import type { EditorView, NodeViewConstructor } from 'prosemirror-view';
import { usePreference } from '../../platform/preferences.ts';
import { responseQuotePreviewText, type ResponseQuoteData } from '@agent-yard/agent-core';
import { useComposerContext } from './composer-context.tsx';

const english = { quote: 'Quote', side: 'Side Question', jump: 'Jump to source: ', remove: 'Remove quote', opening: 'Finding original passage…',
  missing: 'The original passage is unavailable. Your quote is still intact.' };
const chinese = { quote: '引用', side: '侧边提问', jump: '跳转到原文：', remove: '移除引用', opening: '正在定位原文…',
  missing: '暂时找不到对应原文，已保留引用。' };

export function useQuoteLabels() {
  const locale = usePreference<string>('localeOverride', '');
  return typeof locale === 'string' && /^zh/i.test(locale.trim()) ? chinese : english;
}

function previewLimit(width: number) { return width < 420 ? 12 : 24; }

function useQuoteJump() {
  const context = useComposerContext();
  return useCallback((quote: ResponseQuoteData, unavailable: () => void) => {
    const { sourceScope, turnId } = quote;
    if (context && sourceScope && turnId) context.jumpToQuote({ quote: { ...quote, sourceScope, turnId }, unavailable });
    else unavailable();
  }, [context]);
}

export function InlineQuoteChip({ quote }: { quote: ResponseQuoteData }): ReactNode {
  const labels = useQuoteLabels(), jumpToQuote = useQuoteJump();
  const chip = useRef<HTMLSpanElement>(null);
  const [limit, setLimit] = useState(24);
  const [missing, setMissing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const container = chip.current?.closest('.yard-source-user-turn, .yard-source-transcript, .yard-source-message-markdown');
    if (!container) return;
    const paint = () => setLimit(previewLimit(container.clientWidth));
    paint();
    const resize = new ResizeObserver(paint);
    resize.observe(container);
    return () => resize.disconnect();
  }, []);
  useLayoutEffect(() => {
    setMissing(false);
    return () => clearTimeout(timer.current);
  }, [quote]);
  function jump(event: React.SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    setMissing(false);
    const element = chip.current;
    jumpToQuote(quote, () => {
      if (!element?.isConnected || element !== chip.current) return;
      setMissing(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMissing(false), 3200);
    });
  }
  const preview = responseQuotePreviewText(quote.text, limit);
  return <span ref={chip} data-response-quote={quote.messageId} data-quote-missing={missing || undefined}
    title={missing ? labels.missing : undefined}>
    <span role="link" tabIndex={0} aria-label={missing ? labels.missing : labels.jump + preview} onClick={jump}
      onKeyDown={event => {
        if (!event.nativeEvent.isComposing && (event.key === 'Enter' || event.key === ' ')) jump(event);
      }}><span data-quote-preview="">{preview}</span></span>
    {missing && <span className="sr-only" role="status">{labels.missing}</span>}
  </span>;
}

/** Keep display-only truncation, focus and navigation out of the saved document. */
export function useQuoteViews(editor: RefObject<EditorView | null>) {
  const labels = useQuoteLabels(), jumpToQuote = useQuoteJump();
  const [missing, setMissing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const nodeViews = useMemo<Record<string, NodeViewConstructor>>(() => ({
    inlineResponseQuote(node, view, getPos) {
      const quote = node.attrs as ResponseQuoteData;
      const dom = document.createElement('span');
      dom.contentEditable = 'false';
      dom.dataset.responseQuote = quote.messageId;
      const link = document.createElement('span');
      link.setAttribute('role', 'link');
      link.tabIndex = 0;
      const preview = document.createElement('span');
      preview.dataset.quotePreview = '';
      link.append(preview);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.removeQuote = '';
      remove.setAttribute('aria-label', labels.remove);
      dom.append(link, remove);
      let limit = 0;
      function paint() {
        const next = previewLimit(view.dom.clientWidth);
        if (next === limit) return;
        limit = next;
        preview.textContent = responseQuotePreviewText(quote.text, limit);
        link.setAttribute('aria-label', labels.jump + preview.textContent);
      }
      paint();
      const resize = new ResizeObserver(paint);
      resize.observe(view.dom);
      function unavailable() {
        if (!dom.isConnected) return;
        setMissing(true);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setMissing(false), 3200);
      }
      function jump(event: Event) {
        event.preventDefault();
        event.stopPropagation();
        setMissing(false);
        jumpToQuote(quote, unavailable);
      }
      function erase(event: Event) {
        event.preventDefault();
        event.stopPropagation();
        if (view.isDestroyed || !view.editable || view.composing) return;
        const pos = getPos();
        if (pos == null) return;
        view.dispatch(closeHistory(view.state.tr).delete(pos, pos + node.nodeSize));
        view.focus();
      }
      dom.onmousedown = event => { if (event.button === 0) event.preventDefault(); };
      link.onclick = jump;
      link.onkeydown = event => {
        if (event.isComposing) return;
        if (event.key === 'Enter' || event.key === ' ') jump(event);
        else if (event.key === 'Backspace' || event.key === 'Delete') erase(event);
      };
      remove.onclick = erase;
      return { dom, stopEvent: event => /^(mouse|pointer|touch|click|key)/.test(event.type),
        destroy() { resize.disconnect(); } };
    },
  }), [jumpToQuote, labels]);
  useLayoutEffect(() => {
    const view = editor.current;
    if (view && view.props.nodeViews !== nodeViews) view.setProps({ nodeViews });
  }, [editor, nodeViews]);
  useLayoutEffect(() => {
    setMissing(false);
    return () => clearTimeout(timer.current);
  }, [jumpToQuote]);
  return { nodeViews, quoteStatus: missing && <p className="text-xs text-token-text-secondary" role="status">{labels.missing}</p> };
}
