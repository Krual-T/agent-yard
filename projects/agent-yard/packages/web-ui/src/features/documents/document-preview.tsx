import './office-editor.css';
import { useRef, useCallback, useEffect, useState } from 'react';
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

export default function DocumentPreview({ file, hostId }: { file: OutputFile; hostId: string; appendPrompt?(text: string): void }) {
  const [bytes, setBytes] = useState<Uint8Array<ArrayBuffer>>();
  const [revision, setRevision] = useState<string>();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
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
  }, [file.path, hostId, fail]);
  const context = bytes ? { file, hostId, bytes, revision } : undefined;
  const renderer = context ? extensions.get(extensionOf(file.name)) : undefined;
  return <div className="yard-source-document-preview">
    {failed ? <>
      <p className="yard-source-file-status" role="alert">Couldn’t load this preview. You can download the file.</p>
      <a href={outputFileUrl(file, 'download', hostId)} target="_blank" rel="noreferrer">Download {file.name}</a>
    </> : !context ? <p className="yard-source-file-status" role="status">Loading…</p> : renderer ? renderer(context) : <Reader key={file.path} context={context} />}
  </div>;
}

declare const __yardOfficeReader: string;
declare const __yardPdfReader: string;
declare const __yardPdfWorker: string;
function Reader({ context }: { context: DocumentPreviewContext }) {
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const extension = extensionOf(context.file.name);
  const target = context.file.artifact?.target;
  const page = target?.artifactKind === 'presentation' ? target.slideNumber ?? 1 :
    target?.artifactKind === 'document' ? target.pageNumber : 1;
  const sheet = target?.artifactKind === 'workbook' ? target.sheet : undefined;
  useEffect(() => {
    if (!frame.current) return;
    let sent = false;
    const timeout = setTimeout(() => setFailed(true), 15000);
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.origin !== 'null' || event.source !== frame.current.contentWindow) return;
      if (event.data === 'preview-error') setFailed(true);
      if (event.data === 'preview-ready' && !sent) {
        sent = true;
        clearTimeout(timeout);
        frame.current.contentWindow?.postMessage({ bytes: context.bytes, extension, page, sheet }, '*');
      }
    };
    window.addEventListener('message', receive);
    frame.current.src = __yardOfficeReader + '?preview=1';
    return () => { clearTimeout(timeout); window.removeEventListener('message', receive); };
  }, [context.bytes, extension, page, sheet]);
  if (failed) return fallbackPreview(context);
  if (extension === 'pdf') return <Pdf bytes={context.bytes} initial={page} fail={setFailed} />;
  if (!['csv','tsv','xlsx','xlsm','docx','pptx'].includes(extension)) return fallbackPreview(context);
  return <iframe title={extension === 'docx' ? 'Word document' : 'Office document'} sandbox="allow-scripts"
    ref={frame} style={{ width: '100%', height: '100%', border: 0 }} />;
}

function Pdf({ bytes, initial, fail }: { bytes: Uint8Array<ArrayBuffer>; initial: number; fail(value: boolean): void }) {
  const [pdf, setPdf] = useState<import('pdfjs-dist').PDFDocumentProxy>();
  const [page, setPage] = useState(initial);
  const [zoom, setZoom] = useState('fit');
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => setPage(initial), [initial]);
  useEffect(() => {
    let disposed = false, task: import('pdfjs-dist').PDFDocumentLoadingTask | undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(viewport.current!);
    void import(__yardPdfReader).then(async (lib: typeof import('pdfjs-dist')) => {
      if (disposed) return;
      lib.GlobalWorkerOptions.workerSrc = __yardPdfWorker;
      task = lib.getDocument({ data: bytes.slice() });
      const doc = await task.promise;
      if (!disposed) setPdf(doc);
    }).catch(() => { if (!disposed) fail(true); });
    return () => { disposed = true; observer.disconnect(); void task?.destroy(); };
  }, [bytes, fail]);
  useEffect(() => {
    if (!pdf || !width) return;
    let disposed = false, rendering: import('pdfjs-dist').RenderTask | undefined;
    void pdf.getPage(Math.max(1, Math.min(pdf.numPages, page))).then(async source => {
      if (disposed) return;
      // PDF coordinates are points (72/in), CSS uses 96 pixels per inch.
      const naturalScale = 96 / 72;
      const scale = zoom === 'fit'
        ? Math.min(naturalScale, width / source.getViewport({ scale: 1 }).width)
        : naturalScale * Number(zoom);
      const size = source.getViewport({ scale });
      const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(16000000 / (size.width * size.height)));
      const canvas = document.createElement('canvas'), layer = document.createElement('div'), paper = document.createElement('div');
      paper.className = 'yard-source-pdf-page';
      paper.style.width = canvas.style.width = size.width + 'px';
      paper.style.height = canvas.style.height = size.height + 'px';
      canvas.width = Math.ceil(size.width * ratio);
      canvas.height = Math.ceil(size.height * ratio);
      layer.className = 'textLayer';
      layer.style.setProperty('--total-scale-factor', String(scale));
      paper.append(canvas, layer);
      viewport.current!.replaceChildren(paper);
      viewport.current!.scrollTop = 0;
      rendering = source.render({ canvas, viewport: size, transform: [ratio,0,0,ratio,0,0] });
      const lib: typeof import('pdfjs-dist') = await import(__yardPdfReader);
      await Promise.all([rendering.promise, new lib.TextLayer({ container: layer, viewport: size, textContentSource: source.streamTextContent() }).render()]);
    }).catch(() => { if (!disposed) fail(true); });
    return () => { disposed = true; rendering?.cancel(); };
  }, [pdf, width, page, zoom, fail]);
  return <div className="yard-source-pdf">
    <div className="yard-source-office-editor-controls">
      <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
      <span>{page} / {pdf?.numPages ?? '…'}</span>
      <button aria-label="Next page" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage(page + 1)}>›</button>
      <select aria-label="Zoom" value={zoom} onChange={e => setZoom(e.target.value)}>
        <option value="fit">Fit width</option>
        {[0.5,1,1.25,1.5,2].map(value => <option key={value} value={value}>{value * 100}%</option>)}
      </select>
    </div>
    <div ref={viewport} className="yard-source-pdf-viewport" />
  </div>;
}
