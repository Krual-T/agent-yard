declare const __yardPdfCmapsUrl: string;
declare const __yardPdfStandardFontsUrl: string;

export function pdfDocumentOptions(assets: { cMapUrl?: string; standardFontDataUrl?: string } = {
  cMapUrl: typeof __yardPdfCmapsUrl === 'string' ? __yardPdfCmapsUrl : undefined,
  standardFontDataUrl: typeof __yardPdfStandardFontsUrl === 'string' ? __yardPdfStandardFontsUrl : undefined,
}) {
  return { ...assets, cMapPacked: true };
}

export class PdfFallbackError extends Error {}

// The first request doubles as the size probe. Small files need no further requests.
const chunkSize = 16 * 1024;

export async function pdfSource(lib: typeof import('pdfjs-dist'), url: string, signal: AbortSignal, fail: () => void) {
  const first = await fetch(url, { signal, headers: { Range: `bytes=0-${chunkSize - 1}` } });
  if (first.status === 501 || first.status === 503) throw new PdfFallbackError();
  if (!first.ok) throw new Error('PDF read failed');
  const data = new Uint8Array(await first.arrayBuffer());
  if (first.status === 200) return { data, ...pdfDocumentOptions() };
  const length = Number(first.headers.get('Content-Range')?.split('/')[1]);
  const version = first.headers.get('X-Yard-PDF-Version');
  if (!version || !Number.isSafeInteger(length) || length < data.length) throw new Error('Invalid PDF size');
  if (length === data.length) return { data, ...pdfDocumentOptions() };

  const range = new lib.PDFDataRangeTransport(length, data);
  // PDF.js may request every top-level page dictionary at once. Keep SSH
  // commands bounded as well as browser requests, and drop queued work on close.
  const queue: Array<[number, number]> = [];
  let active = 0;
  const pump = () => {
    if (signal.aborted || active >= 4 || !queue.length) return;
    const [begin, end] = queue.shift()!;
    active++;
    void fetch(url, { signal, headers: { Range: `bytes=${begin}-${end - 1}`, 'X-Yard-PDF-Version': version } })
      .then(async response => {
        if (response.status !== 206 || response.headers.get('Content-Range') !== `bytes ${begin}-${end - 1}/${length}`)
          throw new Error('PDF changed');
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length !== end - begin) throw new Error('Short PDF read');
        if (!signal.aborted) range.onDataRange(begin, bytes);
      }).catch(() => { if (!signal.aborted) fail(); })
      .finally(() => { active--; pump(); });
  };
  range.requestDataRange = (begin, end) => {
    queue.push([begin, end]);
    pump();
  };
  return { ...pdfDocumentOptions(), range, length, rangeChunkSize: chunkSize, disableStream: true, disableAutoFetch: true };
}
