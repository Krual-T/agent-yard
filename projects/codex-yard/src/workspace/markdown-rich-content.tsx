import { useEffect, useId, useState } from 'react';

declare const __yardMermaidUrl: string;
declare const __yardKatexUrl: string;
declare const __yardKatexCss: string;
type Mermaid = typeof import('mermaid').default;
let mermaid: Promise<Mermaid> | undefined;
function loadMermaid() {
  return mermaid ??= (import(__yardMermaidUrl) as Promise<typeof import('mermaid')>).then(module => module.default);
}

export { VisualizationFrame as HtmlCodePreview } from './visualization-frame.tsx';

/** Mermaid sanitizes SVG in strict mode. Render off-screen so
 * an obsolete async render can never append nodes into the active diagram. */
export function MermaidDiagram({ code }: { code: string }) {
  const id = 'yard-mermaid-' + useId().replace(/[^a-z\d_-]/gi, '');
  const readTheme = (): 'dark' | 'default' => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default';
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
      engine.initialize({
        startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true, theme,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', fontSize: 14,
      });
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

type Katex = typeof import('katex').default;
let katex: Promise<Katex> | undefined;
function loadKatex() {
  if (!document.querySelector('link[data-yard-katex]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet'; style.href = __yardKatexCss; style.dataset.yardKatex = '';
    document.head.append(style);
  }
  return katex ??= (import(__yardKatexUrl) as Promise<typeof import('katex')>).then(module => module.default);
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
