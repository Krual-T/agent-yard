import { createElement, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { marked as MarkedParser, Marked, Token, Tokens } from 'marked';
import type { Config } from 'dompurify';
import { createCopyAction } from '../public/message-actions.mjs';
import { createCodeHighlight } from '../public/code-highlighting.mjs';
import { codeLanguage } from '../public/code-languages.mjs';
import { createUserMarkdown, userMessageHtml } from '../public/user-markdown.mjs';
import { localFileReference } from '../public/files.mjs';
import type { createTextFade } from '../public/text-fade.mjs';

type Highlight = ReturnType<typeof createCodeHighlight>;
type Copy = ReturnType<typeof createCopyAction>;
interface CodeAction {
  element: HTMLDivElement;
  store: Copy;
  highlight: Highlight;
  copy: Copy['copy'];
  update: (text: string | null) => void;
  dispose: () => void;
}
interface CodeContext {
  role?: 'user';
  actions: CodeAction[];
  streaming?: boolean;
  animate?: boolean;
  adaptive?: boolean;
  fade?: ReturnType<typeof createTextFade>;
}
interface FileContext { cwd?: string; path?: string }
interface Options {
  marked: typeof MarkedParser;
  Marked: typeof Marked;
  purify: { sanitize: (html: string, options: Config & { RETURN_DOM_FRAGMENT: true }) => DocumentFragment };
  decorate: (fragment: DocumentFragment, element: HTMLElement | undefined, context?: FileContext) => void;
  showNotice: (message: string) => void;
  createHighlight?: () => Highlight;
}

export function codeFenceOpen(raw: string) {
  const opening = /^ {0,3}(`{3,}|~{3,})([^\n]*)(?:\n|$)/.exec(raw);
  if (!opening || opening[1][0] === '`' && opening[2].includes('`')) return false;
  const closing = new RegExp('(?:^|\\n) {0,3}' + opening[1] + '[~`]* *(?=\\n|$)');
  return !closing.test(raw.slice(opening[0].length));
}

// React replaces Text.data when a streaming word grows. Preserve both selection
// endpoints (and direction), including a selection extending outside this view.
export function captureSelection(element: HTMLElement) {
  const selection = element.ownerDocument.getSelection();
  if (!selection?.anchorNode || !selection.focusNode
    || !element.contains(selection.anchorNode) && !element.contains(selection.focusNode)) return () => {};
  const anchor = selection.anchorNode, focus = selection.focusNode;
  const anchorOffset = selection.anchorOffset, focusOffset = selection.focusOffset;
  return () => {
    if (!anchor.isConnected || !focus.isConnected) return;
    const limit = (node: Node, offset: number) => Math.min(offset, node.nodeType === 3 ? node.textContent!.length : node.childNodes.length);
    if (selection.anchorNode !== anchor || selection.anchorOffset !== anchorOffset
      || selection.focusNode !== focus || selection.focusOffset !== focusOffset) {
      selection.setBaseAndExtent(anchor, limit(anchor, anchorOffset), focus, limit(focus, focusOffset));
    }
  };
}

function CodeBlock({ action, text, copyText, language, streaming, codeClass }: {
  action: CodeAction; text: string; copyText: string | null; language?: string; streaming?: boolean; codeClass?: string;
}) {
  const snapshot = useSyncExternalStore(action.store.subscribe, action.store.getSnapshot, action.store.getSnapshot);
  const code = useRef<HTMLElement>(null);
  useLayoutEffect(() => { action.store.update(copyText); }, [action, copyText]);
  useLayoutEffect(() => {
    action.highlight.update(text, language, streaming);
    action.highlight.bind(code.current);
    return () => action.highlight.bind(null);
  }, [action, text, language, streaming]);
  return <div className="message-code">
    <div className="message-code-header">
      <span className="message-code-language">{codeLanguage(language).label}</span>
      <div ref={element => { if (element) action.element = element; }}
        className={`message-actions${snapshot.copied ? ' is-copied' : ''}`} hidden={snapshot.text === null}>
        <button type="button" className="message-copy" hidden={snapshot.text === null} disabled={snapshot.disabled}
          aria-label={snapshot.label} title={snapshot.label} onClick={() => { void action.copy(); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={snapshot.copied ? 1.8 : 1.6} aria-hidden="true">
            {snapshot.copied ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>}
          </svg>
        </button>
        <span className="sr-only" role="status">{snapshot.status}</span>
      </div>
    </div>
    <pre><code ref={code} className={codeClass} /></pre>
  </div>;
}

function MarkdownImage({ attributes }: { attributes: Record<string, unknown> }) {
  const [failed, setFailed] = useState<unknown>();
  return failed === attributes.src && failed !== undefined
    ? <span className="image-unavailable">{String(attributes.alt || '图片暂不可用，点击查看')}</span>
    : createElement('img', { ...attributes, onError: () => setFailed(attributes.src) });
}

const attributeNames: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan',
  datetime: 'dateTime', crossorigin: 'crossOrigin', referrerpolicy: 'referrerPolicy',
  usemap: 'useMap', ismap: 'isMap', contenteditable: 'contentEditable', spellcheck: 'spellCheck',
  cellpadding: 'cellPadding', cellspacing: 'cellSpacing', frameborder: 'frameBorder', maxlength: 'maxLength',
};
const booleans = new Set(['hidden', 'inert', 'open', 'reversed', 'multiple', 'disabled', 'checked', 'selected', 'ismap']);
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const tableContainers = new Set(['TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'COLGROUP']);

export function createMarkdownRenderer(options: Options) {
  const { marked, purify, decorate, showNotice } = options;
  const userMarkdown = createUserMarkdown(options.Marked, marked.Tokenizer);
  const views = new WeakMap<HTMLElement, ReturnType<typeof createRoot>>();

  function actionFor(): CodeAction {
    const action = { element: document.createElement('div') } as CodeAction;
    const store = createCopyAction({ role: 'code', label: undefined, showNotice, isConnected: () => action.element.isConnected });
    Object.assign(action, { store, highlight: (options.createHighlight || createCodeHighlight)(), copy: store.copy,
      update: (text: string | null) => flushSync(() => store.update(text)), dispose: store.dispose });
    return action;
  }

  function Content({ text, fileContext, context }: { text: string; fileContext?: FileContext; context?: CodeContext }) {
    const user = context?.role === 'user', parser = user ? userMarkdown : marked;
    const parseOptions = { ...(user ? userMarkdown.defaults : {}), gfm: true, breaks: false };
    const tokens = parser.lexer(user ? text.replaceAll('](codex-text-link://', '](') : text, parseOptions);
    marked.walkTokens(tokens, (token: Token) => {
      if (token.type !== 'link' && token.type !== 'image') return;
      const reference = localFileReference(token.href);
      if (reference) token.href = reference.path + (reference.line ? `#L${reference.line}` : '');
    });
    const blocks: { token: Tokens.Code; copyable: boolean }[] = [];
    let codeAttribute = 'data-message-code', textAttribute: string | undefined;
    if (context) {
      const source = text.toLowerCase();
      while (source.includes(codeAttribute)) codeAttribute += '-';
      let last: Token | undefined = tokens.at(-1);
      while (last?.type === 'blockquote' || last?.type === 'list') {
        last = last.type === 'blockquote' ? (last as Tokens.Blockquote).tokens.at(-1) : (last as Tokens.List).items.at(-1)?.tokens.at(-1);
      }
      const open = context.streaming && last?.type === 'code' && codeFenceOpen(last.raw) ? last : null;
      const renderer = new marked.Renderer();
      if (user) renderer.html = userMessageHtml;
      const renderCode = renderer.code;
      renderer.code = function(token) {
        const index = blocks.push({ token, copyable: token !== open }) - 1;
        return renderCode.call(this, token).replace('<pre>', `<pre ${codeAttribute}="${index}">`);
      };
      if (context.fade) {
        textAttribute = 'data-message-text';
        while (source.includes(textAttribute)) textAttribute += '-';
        const renderText = renderer.text;
        renderer.text = function(token) {
          const html = renderText.call(this, token);
          return 'tokens' in token && Array.isArray(token.tokens) ? html : `<span ${textAttribute}>${html}</span>`;
        };
      }
      Object.assign(parseOptions, { renderer });
    }
    const fragment = purify.sanitize(parser.parser(tokens, parseOptions), {
      RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true },
      FORBID_TAGS: ['style', 'form', 'input', 'button', 'video', 'audio', 'iframe', 'source'],
      FORBID_ATTR: ['style', 'srcset', 'sizes'],
    });
    if (user) for (const container of [fragment, ...fragment.querySelectorAll('ul, ol, li, blockquote, table, thead, tbody, tr')]) {
      for (const child of [...container.childNodes]) if (child.nodeType === 3 && /^\s*\n\s*$/.test(child.textContent || '')) child.remove();
    }
    for (const link of fragment.querySelectorAll('a')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    decorate(fragment, undefined, fileContext);
    let removed: CodeAction[] = [];
    if (context) {
      for (let index = 0; index < blocks.length; index++) context.actions[index] ||= actionFor();
      removed = context.actions.splice(blocks.length);
      context.fade?.decorate(fragment, textAttribute, { animate: Boolean(context.animate) });
    }
    useLayoutEffect(() => {
      for (const action of removed) { action.dispose(); action.highlight.dispose(); }
      context?.fade?.bind({ animate: Boolean(context.animate), adaptive: Boolean(context.adaptive) });
    });

    const children = (parent: Node): ReactNode[] => [...parent.childNodes].map((node, index) => {
      if (node.nodeType === 3) return tableContainers.has(parent.nodeName) && !node.textContent?.trim() ? null : node.textContent;
      if (node.nodeType !== 1) return null;
      const source = node as HTMLElement, tag = source.localName;
      const key = context?.fade?.keyFor(source) || `${tag}:${index}`;
      if (context && tag === 'pre' && source.hasAttribute(codeAttribute)) {
        const index = Number(source.getAttribute(codeAttribute)), block = blocks[index];
        return <CodeBlock key={key} action={context.actions[index]} text={source.firstElementChild?.textContent || ''}
          copyText={block.copyable ? block.token.text : null}
          language={block.token.lang} streaming={context.streaming} codeClass={source.firstElementChild?.className} />;
      }
      const props: Record<string, unknown> = { key };
      for (const { name, value } of source.attributes) {
        if (/^on/i.test(name) || ['key', 'ref', 'is', 'style', 'children', 'dangerouslysetinnerhtml'].includes(name)) continue;
        props[attributeNames[name] || name] = booleans.has(name) ? true : value;
      }
      const delay = source.style.getPropertyValue('--fade-delay');
      if (delay) props.style = { '--fade-delay': delay };
      if (context?.fade) props.ref = (target: HTMLElement | null) => { if (target) context.fade!.adopt(source, target); };
      if (tag === 'img') { delete props.key; return <MarkdownImage key={key} attributes={props} />; }
      // A raw HTML textarea has text content, not React children.
      if (tag === 'textarea') return createElement(tag, { ...props, defaultValue: source.textContent });
      return voidTags.has(tag) ? createElement(tag, props) : createElement(tag, props, children(source));
    });
    return children(fragment);
  }

  const content = (text: string, fileContext?: FileContext, context?: CodeContext) => <Content text={text} fileContext={fileContext} context={context} />;
  function render(element: HTMLElement, text: string, fileContext?: FileContext, context?: CodeContext) {
    const restoreSelection = captureSelection(element);
    let root = views.get(element);
    if (!root) { root = createRoot(element); views.set(element, root); }
    flushSync(() => root.render(content(text, fileContext, context)));
    restoreSelection();
  }

  function dispose(element: HTMLElement) {
    // Call before an enclosing viewer changes mode or unmounts its content.
    for (const target of [element, ...element.querySelectorAll<HTMLElement>('*')]) {
      const root = views.get(target);
      if (root) { flushSync(() => root.unmount()); views.delete(target); }
    }
  }
  return { render, content, dispose };
}
