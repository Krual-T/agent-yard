import { useEffect, useId, useRef, useState } from 'react';
import { rendererAssets } from '../native/renderer-assets.ts';

interface Mermaid {
  initialize(options: Record<string, unknown>): void;
  render(id: string, text: string, container?: Element): Promise<{ svg: string }>;
}
let mermaid: Promise<Mermaid> | undefined;
function loadMermaid() {
  return mermaid ??= import(rendererAssets.mermaid).then(module => module.default as Mermaid);
}

/** Use the existing opaque-origin document and its HTTP CSP. srcDoc inherits
 * the workspace CSP, which deliberately disallows authored scripts. */
export function HtmlCodePreview({ html }: { html: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const id = useId();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    let api: Record<string, MessagePort> | undefined;
    const replies = new Set<MessagePort>();
    const call = (method: string, value: unknown) => {
      const target = api?.[method];
      if (!target) return;
      const { port1, port2 } = new MessageChannel();
      replies.add(port1);
      port1.onmessage = event => {
        if (event.data?.[0] === 'REJECT') setFailed(html);
        port1.close(); replies.delete(port1);
      };
      target.postMessage(['CALL', value], [port2]);
    };
    const theme = () => ({ theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light' });
    const initialize = (event: MessageEvent) => {
      if (event.source !== element.contentWindow || event.origin !== 'null' || event.data?.type !== 'init' || api) return;
      api = event.data.ports as Record<string, MessagePort>;
      event.data.replyPort.postMessage({});
      event.data.replyPort.close();
      call('renderHtml', { html, widgetId: id, ...theme() });
    };
    window.addEventListener('message', initialize);
    const observer = new MutationObserver(() => call('setTheme', theme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    element.src = '/?app=skybridge';
    return () => {
      window.removeEventListener('message', initialize); observer.disconnect();
      for (const port of Object.values(api ?? {})) port.close();
      for (const port of replies) port.close();
    };
  }, [html, id]);
  return <>
    {failed === html && <p role="status">Unable to render this preview. View its source to check the HTML.</p>}
    <iframe ref={frame} className="yard-source-code-preview" title="Code preview" sandbox="allow-scripts" referrerPolicy="no-referrer" />
  </>;
}

/** The pinned Mermaid engine sanitizes SVG in strict mode. Render off-screen so
 * an obsolete async render can never append nodes into the active diagram. */
export function MermaidDiagram({ code }: { code: string }) {
  const id = 'yard-mermaid-' + useId().replace(/[^a-z\d_-]/gi, '');
  const readTheme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default';
  const [theme, setTheme] = useState(readTheme);
  const [result, setResult] = useState<{ code: string; theme: string; svg?: string; error?: string }>();
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let current = true;
    const staging = document.createElement('div');
    staging.style.cssText = 'position:fixed;left:-100000px;top:0;visibility:hidden';
    document.body.append(staging);
    void loadMermaid().then(async engine => {
      engine.initialize({ startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true,
        theme });
      return engine.render(id, code, staging);
    }).then(({ svg }) => { if (current) setResult({ code, theme, svg }); }, () => {
      if (current) setResult({ code, theme, error: 'Unable to render this diagram. View its source to check the Mermaid syntax.' });
    }).finally(() => staging.remove());
    return () => { current = false; };
  }, [code, id, theme]);
  const latest = result?.code === code && result.theme === theme ? result : undefined;
  return latest?.svg
    ? <div className="yard-source-mermaid" role="img" aria-label="Mermaid diagram" dangerouslySetInnerHTML={{ __html: latest.svg }} />
    : <p role="status">{latest?.error ?? 'Rendering diagram…'}</p>;
}

interface Katex { renderToString(text: string, options: Record<string, unknown>): string }
let katex: Promise<Katex> | undefined;
function loadKatex() {
  if (!document.querySelector('link[data-yard-katex]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet'; style.href = rendererAssets.katexStyle; style.dataset.yardKatex = '';
    document.head.append(style);
  }
  return katex ??= import(rendererAssets.katex).then(module => { module.c(); return module.l as Katex; });
}

export function MathFormula({ text, display }: { text: string; display: boolean }) {
  const [engine, setEngine] = useState<Katex>();
  useEffect(() => {
    let current = true;
    void loadKatex().then(value => { if (current) setEngine(value); }).catch(() => {});
    return () => { current = false; };
  }, []);
  let html: string | undefined;
  try { html = engine?.renderToString(text, { displayMode: display, throwOnError: false, trust: false, strict: 'ignore' }); }
  catch { /* Invalid input stays readable as source. */ }
  const props = { 'data-math-source': text, 'data-math-display': String(display),
    ...(html ? { dangerouslySetInnerHTML: { __html: html } } : { children: text }) };
  return display ? <div className="yard-source-math" {...props} /> : <span {...props} />;
}
