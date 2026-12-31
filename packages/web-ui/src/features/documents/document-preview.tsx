import './office-editor.css';
import { DocumentLoading } from './document-loading.tsx';
import { documentCommentPrompt } from '../conversation/document-comment.ts';
import { extractSelectionDraft, findPdfMatches, nextMatchIndex, normalizeRotation, pdfOutputScale,
  type PdfPageText, type PdfRotation, type PdfSearchMatch, type SelectionCommentDraft } from './pdf-interactions.ts';
import { PdfFallbackError, pdfSource } from './pdf-range.ts';
import { useMemo, useLayoutEffect, useRef, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { outputFileUrl, type OutputFile } from '../outputs/output-types.ts';
import { downloadWorkspaceBytes } from './save-workspace-file.ts';

export interface DocumentPreviewContext {
  file: OutputFile;
  hostId: string;
  bytes: Uint8Array<ArrayBuffer>;
  revision?: string;
}
export type DocumentPreviewExtension = (context: DocumentPreviewContext) => ReactNode;
const extensions = new Map<string, DocumentPreviewExtension>();

export function registerDocumentPreviewExtension(extension: string, render: DocumentPreviewExtension) {
  const key = extension.toLowerCase().replace(/^\./, '');
  extensions.set(key, render);
  return () => extensions.delete(key);
}
function extensionOf(name: string) { return name.toLowerCase().split('.').pop() ?? ''; }

function fallbackPreview({ file, hostId, bytes }: DocumentPreviewContext) {
  const kind = extensionOf(file.name).toUpperCase() || 'DOCUMENT';
  return <section className="yard-source-document-fallback" aria-label={kind + ' document preview'}>
    <h2>{file.name}</h2>
    <p>{kind} preview is available through an optional Yard extension.</p>
    <p>{bytes.byteLength.toLocaleString()} bytes</p>
    <div className="yard-page-inline">
      <button type="button" onClick={() => downloadWorkspaceBytes(bytes, file.name)}>Download file</button>
      <a href={outputFileUrl(file, 'download', hostId)} target="_blank" rel="noreferrer">Open externally</a>
    </div>
  </section>;
}

type CommentProps = { appendPrompt?(text: string): void };
function CommentPanel({ path, draft, close, appendPrompt }: CommentProps & {
  path: string; draft: SelectionCommentDraft; close(): void;
}) {
  const [comment, setComment] = useState('');
  if (!appendPrompt) return null;
  return <aside className="yard-source-word-comments yard-selection-comment">
    <div>Page {draft.page}<button aria-label="Close comment" onClick={close}>×</button></div>
    <form onSubmit={event => {
      event.preventDefault();
      if (!comment.trim()) return;
      appendPrompt(documentCommentPrompt({ path, page: draft.page, quote: draft.quote, comment }));
      close();
    }}>
      <blockquote>{draft.quote}</blockquote>
      <textarea aria-label="Document comment" value={comment} onChange={event => setComment(event.target.value)} />
      <button disabled={!comment.trim()}>Send to chat</button>
    </form>
  </aside>;
}

export default function DocumentPreview({ file, hostId, appendPrompt }: CommentProps & { file: OutputFile; hostId: string }) {
  const [bytes, setBytes] = useState<Uint8Array<ArrayBuffer>>();
  const [revision, setRevision] = useState<string>();
  const [failed, setFailed] = useState(false);
  const extension = extensionOf(file.name);
  const [wordPdfMode, setWordPdfMode] = useState<'pdf' | 'fallback-docx'>('pdf');
  const fallback = useCallback(() => setWordPdfMode('fallback-docx'), []);
  const word = extension === 'docx' || extension === 'doc';
  const streamPdf = !extensions.has(extension) && (extension === 'pdf' || word && wordPdfMode === 'pdf');
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    if (streamPdf) return;
    const abort = new AbortController();
    setBytes(undefined); setRevision(undefined); setFailed(false);
    void fetch(outputFileUrl(file, 'content', hostId, 40 * 1024 * 1024), { signal: abort.signal }).then(async response => {
      if (!response.ok) throw new Error('Document read failed');
      const buffer = await response.arrayBuffer();
      if (!abort.signal.aborted) {
        setBytes(new Uint8Array(buffer));
        setRevision(response.headers.get('X-Yard-File-Revision') ?? undefined);
      }
    }).catch(() => { if (!abort.signal.aborted) fail(); });
    return () => abort.abort();
  }, [file.path, hostId, fail, streamPdf]);
  const context = bytes ? { file, hostId, bytes, revision } : undefined;
  const renderer = context ? extensions.get(extensionOf(file.name)) : undefined;
  return <div className="yard-source-document-preview">
    {failed ? <>
      <p className="yard-source-file-status" role="alert">Couldn’t load this preview. You can download the file.</p>
      <a href={outputFileUrl(file, 'download', hostId)} target="_blank" rel="noreferrer">Download {file.name}</a>
    </> : streamPdf ? <Pdf file={file} appendPrompt={appendPrompt} fallback={word ? fallback : undefined}
      url={outputFileUrl(file, word ? 'word-pdf' : 'content', hostId, word ? undefined : 40 * 1024 * 1024)}
      initial={file.artifact?.target?.artifactKind === 'document' ? file.artifact.target.pageNumber : 1} fail={fail} />
      : !context ? <DocumentLoading name={file.name} /> : renderer ? renderer(context) : <Reader appendPrompt={appendPrompt} key={file.path} context={context} />}
  </div>;
}

declare const __yardOfficeReader: string;
declare const __yardPdfReader: string;
declare const __yardPdfWorker: string;
function Reader({ context, appendPrompt }: CommentProps & { context: DocumentPreviewContext }) {
  const [draft, setDraft] = useState<SelectionCommentDraft | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [wordZoom, setWordZoom] = useState('fit');
  const frame = useRef<HTMLIFrameElement>(null);
  const extension = extensionOf(context.file.name);
  const target = context.file.artifact?.target;
  const page = target?.artifactKind === 'presentation' ? target.slideNumber ?? 1 :
    target?.artifactKind === 'document' ? target.pageNumber : 1;
  const sheet = target?.artifactKind === 'workbook' ? target.sheet : undefined;
  useEffect(() => {
    if (!frame.current) return;
    setReady(false);
    setWordZoom('fit');
    let sent = false;
    const timeout = setTimeout(() => setFailed(true), 15000);
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.origin !== 'null' || event.source !== frame.current.contentWindow) return;
      if (extension === 'docx' && event.data?.type === 'word-selection' && typeof event.data.quote === 'string')
        setDraft(extractSelectionDraft(event.data.quote, event.data.page));
      if (event.data === 'preview-painted') setReady(true);
      if (event.data === 'preview-error') setFailed(true);
      if (event.data === 'preview-ready' && !sent) {
        sent = true;
        clearTimeout(timeout);
        frame.current.contentWindow?.postMessage({ bytes: context.bytes, extension, page, sheet, language: document.documentElement.lang }, '*');
      }
    };
    window.addEventListener('message', receive);
    frame.current.src = __yardOfficeReader + '?preview=1';
    return () => { clearTimeout(timeout); window.removeEventListener('message', receive); };
  }, [context.bytes, extension, page, sheet]);
  if (failed) return fallbackPreview(context);
  if (!['csv','tsv','xlsx','xlsm','docx','pptx'].includes(extension)) return fallbackPreview(context);
  return <>
    {!ready && <DocumentLoading name={context.file.name} />}
    {ready && extension === 'docx' && <div className="yard-document-tools">
      <Zoom value={wordZoom} change={zoom => {
        setWordZoom(zoom);
        frame.current?.contentWindow?.postMessage({ zoom }, '*');
      }} />
    </div>}
    {draft && <CommentPanel path={context.file.path} draft={draft} close={() => setDraft(null)} appendPrompt={appendPrompt} />}
    <iframe title={extension === 'docx' ? 'Word document' : 'Office document'} sandbox="allow-scripts"
      ref={frame} style={{ width: '100%', height: '100%', border: 0 }} />
  </>;
}

function Pdf({ file, url, initial, fail, fallback, appendPrompt }: CommentProps & {
  file: OutputFile; url: string; initial: number; fail(): void; fallback?(): void;
}) {
  const [draft, setDraft] = useState<SelectionCommentDraft | null>(null);
  const [rotation, setRotation] = useState<PdfRotation>(0);
  const [password, setPassword] = useState<{ update(value: string): void; incorrect: boolean }>();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<PdfPageText[]>([]);
  const [current, setCurrent] = useState(0);
  const matches = useMemo(() => findPdfMatches(pages, query), [pages, query]);
  const selected = matches[current];
  const searching = !!query.trim();
  const [painted, setPainted] = useState(false);
  const onPaint = useCallback(() => setPainted(true), []);
  const [pdf, setPdf] = useState<import('pdfjs-dist').PDFDocumentProxy>();
  const [page, setPage] = useState(initial);
  const [zoom, setZoom] = useState('fit');
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    let disposed = false, task: import('pdfjs-dist').PDFDocumentLoadingTask | undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(viewport.current!);
    void import(__yardPdfReader).then(async (lib: typeof import('pdfjs-dist')) => {
      if (disposed) return;
      lib.GlobalWorkerOptions.workerSrc = __yardPdfWorker;
      const source = await pdfSource(lib, url, abort.signal, fail);
      if (disposed) return;
      task = lib.getDocument(source);
      task.onPassword = (updatePassword: (value: string) => void, reason: number) => {
        if (!disposed) setPassword({ update: updatePassword, incorrect: reason === lib.PasswordResponses.INCORRECT_PASSWORD });
      };
      const doc = await task.promise;
      if (!disposed) setPdf(doc);
    }).catch(error => {
      if (disposed) return;
      if (fallback && error instanceof PdfFallbackError) fallback(); else fail();
    });
    return () => { disposed = true; abort.abort(); observer.disconnect(); void task?.destroy(); };
  }, [url, fail, fallback]);

  // Do not trigger full-document range reads until the first search.
  useEffect(() => {
    if (!pdf || !searching || pages.length === pdf.numPages) return;
    let stopped = false;
    void (async () => {
      const index: PdfPageText[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const source = await pdf.getPage(pageNumber);
        if (stopped) return;
        const content = await source.getTextContent();
        if (stopped) return;
        index.push({ pageNumber, text: content.items.map(item => 'str' in item ? item.str : '').join('') });
        if (!viewport.current?.children[pageNumber - 1]?.childElementCount) source.cleanup();
      }
      setPages(index);
    })().catch(() => { if (!stopped) fail(); });
    return () => { stopped = true; };
  }, [pdf, searching, pages.length, fail]);
  const [near, setNear] = useState<Set<number>>(new Set());
  useEffect(() => {
    const root = viewport.current!;
    if (!pdf) return;
    const observer = new IntersectionObserver(entries => {
      setNear(previous => {
        const next = new Set(previous);
        for (const entry of entries) {
          const index = Number(entry.target.getAttribute('data-page'));
          if (entry.isIntersecting) next.add(index);
          else next.delete(index);
        }
        return next;
      });
    }, { root, rootMargin: '100% 0px' });
    for (const child of root.children) observer.observe(child);
    return () => observer.disconnect();
  }, [pdf]);

  const jump = useCallback((number: number) => {
    const root = viewport.current!;
    const index = Math.max(1, Math.min(number, root.children.length));
    const target = root.children[index - 1] as HTMLElement | undefined;
    if (!target) return;
    root.scrollTop = target.offsetTop - (root.firstElementChild as HTMLElement).offsetTop;
    setPage(index);
  }, []);
  useLayoutEffect(() => { if (selected) jump(selected.pageNumber); }, [selected, jump]);
  useLayoutEffect(() => { if (searchOpen) searchInput.current?.focus(); }, [searchOpen]);
  const ready = width > 0;
  useLayoutEffect(() => { if (pdf && ready) jump(initial); }, [initial, pdf, ready, jump]);
  const anchor = useRef<{ index: number; fraction: number } | undefined>(undefined);
  const changeZoom = (value: string) => {
    const root = viewport.current!;
    const sheet = root.children[page - 1] as HTMLElement | undefined;
    if (sheet?.offsetHeight) anchor.current = { index: page - 1,
      fraction: (root.scrollTop + root.clientHeight / 2 - sheet.offsetTop) / sheet.offsetHeight };
    setZoom(value);
  };
  useLayoutEffect(() => {
    const saved = anchor.current;
    if (!saved) return;
    anchor.current = undefined;
    const root = viewport.current!;
    const sheet = root.children[saved.index] as HTMLElement | undefined;
    if (sheet) root.scrollTop = sheet.offsetTop + saved.fraction * sheet.offsetHeight - root.clientHeight / 2;
  }, [zoom]);
  const trackPage = () => {
    const root = viewport.current!;
    const center = root.scrollTop === 0 ? 0 : root.scrollTop + root.clientHeight / 2;
    let lo = 0, hi = root.children.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if ((root.children[mid] as HTMLElement).offsetTop <= center) lo = mid + 1;
      else hi = mid;
    }
    setPage(Math.max(1, lo));
  };
  const readSelection = () => {
    const selection = window.getSelection();
    if (!appendPrompt || !selection?.rangeCount || selection.isCollapsed) return;
    const node = selection.getRangeAt(0).commonAncestorContainer;
    const layer = (node instanceof Element ? node : node.parentElement)?.closest('.textLayer');
    if (!layer || !viewport.current?.contains(layer)) return;
    setDraft(extractSelectionDraft(selection.toString(), Number(layer.closest<HTMLElement>('[data-page]')?.dataset.page)));
  };
  const step = (delta: 1 | -1) => setCurrent(value => nextMatchIndex(matches.length, value, delta));
  const closeSearch = () => { setSearchOpen(false); setQuery(''); setCurrent(0); };
  return <div className="yard-source-pdf" tabIndex={0} onKeyDown={event => {
    if (painted && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
      event.preventDefault(); setSearchOpen(true); searchInput.current?.select();
    }
  }}>
    {!painted && !password && <DocumentLoading name={file.name} />}
    {password && <form className="yard-pdf-password" onSubmit={event => {
      event.preventDefault();
      const pwd = String(new FormData(event.currentTarget).get('password'));
      setPassword(undefined); password.update(pwd);
    }}>
      {password.incorrect && <p role="alert">Incorrect password</p>}
      <input autoFocus type="password" name="password" aria-label="PDF password" required />
      <button>Unlock</button>
    </form>}
    {draft && <CommentPanel path={file.path} draft={draft} close={() => setDraft(null)} appendPrompt={appendPrompt} />}
    <div className="yard-document-tools" hidden={!painted}>
      <button aria-label="Previous page" disabled={page <= 1} onClick={() => jump(page - 1)}>‹</button>
      <span>{page} / {pdf?.numPages ?? '…'}</span>
      <button aria-label="Next page" disabled={!pdf || page >= pdf.numPages} onClick={() => jump(page + 1)}>›</button>
      <button aria-label="Search document" onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}>⌕</button>
      <button aria-label="Rotate clockwise" onClick={() => setRotation(value => normalizeRotation(value + 90))}>↻</button>
      <Zoom value={zoom} change={changeZoom} />
    </div>
    {searchOpen && <div className="yard-document-tools yard-pdf-search">
      <input ref={searchInput} type="search" aria-label="Find in document" value={query}
        onChange={event => { setQuery(event.target.value); setCurrent(0); }}
        onKeyDown={event => {
          if (event.key === 'Escape') closeSearch();
          if (event.key === 'Enter' && matches.length) step(event.shiftKey ? -1 : 1);
        }} />
      <span>{selected ? current + 1 : 0} / {matches.length}</span>
      <button aria-label="Previous match" disabled={!matches.length} onClick={() => step(-1)}>↑</button>
      <button aria-label="Next match" disabled={!matches.length} onClick={() => step(1)}>↓</button>
      <button aria-label="Close search" onClick={closeSearch}>×</button>
    </div>}
    <div ref={viewport} className="yard-source-pdf-viewport" onScroll={trackPage} onMouseUp={readSelection} onKeyUp={readSelection}>
      {pdf && Array.from({ length: pdf.numPages }, (_, index) =>
        <PdfSheet key={index} pdf={pdf} number={index + 1} active={near.has(index + 1)}
          rotation={rotation} matches={matches} selected={selected} width={width} zoom={zoom} fail={fail} onPaint={onPaint} />)}
    </div>
  </div>;
}

function Zoom({ value, change }: { value: string; change(value: string): void }) {
  return <select aria-label="Zoom" value={value} onChange={event => change(event.target.value)}>
    <option value="fit">Fit width</option>
    {[30,40,50,67,75,90,100,110,125,150,175,200,250,300,400,500,600,700,800].map(percent =>
      <option key={percent} value={percent / 100}>{percent}%</option>)}
  </select>;
}

// PDF.js places and scales the outer spans. Split only their text, never the spans.
function highlight(layer: HTMLElement, number: number, matches: PdfSearchMatch[], selected?: PdfSearchMatch) {
  for (const mark of layer.querySelectorAll('mark')) mark.replaceWith(...mark.childNodes);
  layer.normalize();
  const hits = matches.filter(match => match.pageNumber === number);
  if (!hits.length) return;
  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let offset = 0, cursor = 0;
  for (const node of nodes) {
    const end = offset + node.length;
    let tail = node;
    while (cursor < hits.length && hits[cursor]!.index < end) {
      const hit = hits[cursor]!, start = Math.max(offset, hit.index), finish = Math.min(end, hit.index + hit.length);
      const part = tail.splitText(start - offset);
      tail = part.splitText(finish - start);
      const mark = document.createElement('mark');
      mark.className = 'yard-pdf-search-hit' + (hit === selected ? ' yard-pdf-search-hit-active' : '');
      part.replaceWith(mark); mark.append(part);
      offset = finish;
      if (finish === hit.index + hit.length) cursor++; else break;
    }
    offset = end;
  }
  const active = layer.querySelector('.yard-pdf-search-hit-active');
  if (active) {
    const frame = requestAnimationFrame(() => active.scrollIntoView({ block: 'center', inline: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }
}

function PdfSheet({ pdf, number, active, width, zoom, fail, onPaint, rotation, matches, selected }: {
  rotation: PdfRotation; matches: PdfSearchMatch[]; selected?: PdfSearchMatch;
  pdf: import('pdfjs-dist').PDFDocumentProxy; number: number; active: boolean;
  width: number; zoom: string; fail(): void; onPaint(): void;
}) {
  const paper = useRef<HTMLDivElement>(null);
  const [layerReady, setLayerReady] = useState<HTMLElement>();
  useLayoutEffect(() => {
    if (layerReady?.isConnected) return highlight(layerReady, number, matches, selected);
  }, [layerReady, number, matches, selected]);
  const [base, setPoints] = useState({ width: 612, height: 792 });
  const points = rotation % 180 ? { width: base.height, height: base.width } : base;
  // PDF points use 72 units per inch, CSS uses 96.
  const scale = zoom === 'fit' ? Math.min(96 / 72, width / points.width) : Number(zoom) * 96 / 72;
  const w = Math.round(points.width * scale), h = Math.round(points.height * scale);
  useEffect(() => {
    if (!active || w <= 2 || h <= 2) return;
    const sheet = paper.current!;
    let disposed = false, rendering: import('pdfjs-dist').RenderTask | undefined;
    let pageRef: import('pdfjs-dist').PDFPageProxy | undefined;
    let text: import('pdfjs-dist').TextLayer | undefined;
    void Promise.all([pdf.getPage(number), import(__yardPdfReader)]).then(async ([source, lib]) => {
      if (disposed) return;
      pageRef = source;
      const angle = (source.rotate + rotation) % 360;
      const natural = source.getViewport({ scale: 1, rotation: angle });
      if (natural.width !== points.width || natural.height !== points.height) {
        setPoints(rotation % 180 ? { width: natural.height, height: natural.width } : { width: natural.width, height: natural.height });
        return;
      }
      const size = source.getViewport({ scale: w / natural.width, rotation: angle });
      const ratio = pdfOutputScale(w, h, window.devicePixelRatio);
      const canvas = document.createElement('canvas'), layer = document.createElement('div');
      canvas.width = Math.ceil(w * ratio);
      canvas.height = Math.ceil(h * ratio);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      // Create a display canvas before PDF.js requests a read-optimized context.
      canvas.getContext('2d');
      layer.className = 'textLayer';
      layer.style.setProperty('--total-scale-factor', String(size.scale * source.userUnit));
      sheet.replaceChildren(canvas, layer);
      rendering = source.render({ canvas, viewport: size, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined });
      text = new lib.TextLayer({ container: layer, viewport: size, textContentSource: source.streamTextContent() });
      await Promise.all([rendering.promise, text!.render()]);
      if (!disposed) {
        setLayerReady(layer);
        const bounds = sheet.getBoundingClientRect(), viewport = sheet.parentElement!.getBoundingClientRect();
        if (bounds.bottom > viewport.top && bounds.top < viewport.bottom) onPaint();
      }
    }).catch(() => { if (!disposed) fail(); });
    return () => { disposed = true; rendering?.cancel(); text?.cancel(); pageRef?.cleanup(); sheet.replaceChildren(); setLayerReady(undefined); };
  }, [active, pdf, number, base, rotation, w, h, fail, onPaint]);
  return <div className="yard-source-pdf-page" data-page={number} role="group" aria-label={'PDF page ' + number}
    ref={paper} style={{ width: w, height: h }} />;
}
