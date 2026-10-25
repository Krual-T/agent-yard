import { codeLanguage } from './code-languages.mjs';
import { reconcileMarkdown } from './markdown-dom.mjs';

const loadEngine = () => import('./vendor/code-highlighting/highlight.mjs');
const plain = code => code ? [{ className: null, text: code }] : [];

export function createCodeHighlight({ load = loadEngine, document: doc = globalThis.document } = {}) {
  let code = '', language, streaming, engine, parser, element, timer = null, request = 0, disposed = false;
  let snapshot = { code: '', segments: [] }, parsedCode = null;
  const cancel = () => { if (timer !== null) clearTimeout(timer); timer = null; };
  const activeParser = () => code.length <= 65_536 ? parser : null;
  function paint(target = element) {
    if (!target || disposed) return;
    const fragment = doc.createDocumentFragment();
    const retained = code.startsWith(snapshot.code);
    if (retained) for (const segment of snapshot.segments) {
      const span = doc.createElement('span');
      if (segment.className) span.className = segment.className;
      span.textContent = segment.text;
      fragment.append(span);
    }
    const tail = retained ? code.slice(snapshot.code.length) : code;
    if (tail) fragment.append(doc.createTextNode(tail));
    reconcileMarkdown(target, fragment);
  }
  function publish(segments) { snapshot = { code, segments }; paint(); }
  function highlightAll() {
    cancel();
    const current = activeParser();
    parsedCode = current ? code : null;
    publish(current ? engine.highlightCode(code, current) : plain(code));
  }
  function flush() {
    timer = null;
    const current = activeParser(), start = snapshot.code.length;
    if (!current || code.length <= start || !parsedCode || !code.startsWith(parsedCode)) { highlightAll(); return; }
    parsedCode = code;
    const segments = snapshot.segments.map(segment => ({ ...segment }));
    for (const segment of engine.highlightCode(code, current, start)) {
      engine.appendSegment(segments, segment.className, segment.text);
      if (segments.length > 10_000) { publish(plain(code)); return; }
    }
    publish(segments);
  }
  return {
    update(next, info, isStreaming) {
      if (disposed) return;
      const nextLanguage = codeLanguage(info).language, changed = language !== nextLanguage;
      const unchanged = code === next && streaming === isStreaming;
      code = next; streaming = isStreaming;
      if (changed) {
        language = nextLanguage; parser = null; parsedCode = null;
        const current = ++request;
        if (language) load().then(async loaded => {
          const result = await loaded.loadCodeLanguage(nextLanguage);
          if (disposed || request !== current) return;
          engine = loaded; parser = result; highlightAll();
        }).catch(() => { if (!disposed && request === current) { parser = null; highlightAll(); } });
        highlightAll();
      } else if (!unchanged) {
        if (!activeParser() || !streaming || !code.startsWith(snapshot.code) || !snapshot.code.length) highlightAll();
        else if (code !== snapshot.code && timer === null) timer = setTimeout(flush, 500);
      }
    },
    paint,
    bind(target) { element = target; paint(); },
    getSnapshot: () => snapshot,
    dispose() { disposed = true; request++; cancel(); element = null; },
  };
}
