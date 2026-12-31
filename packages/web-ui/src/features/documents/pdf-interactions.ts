export type PdfRotation = 0 | 90 | 180 | 270;
export interface PdfPageText { pageNumber: number; text: string }
export interface PdfSearchMatch { pageNumber: number; index: number; length: number }
export interface SelectionCommentDraft { page: number; quote: string }

export function pdfOutputScale(cssWidth: number, cssHeight: number, dpr: number): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const areaCap = Math.sqrt(16_000_000 / Math.max(1, cssWidth * cssHeight));
  return Math.min(safeDpr, 4, areaCap);
}

export function normalizeRotation(degrees: number): PdfRotation {
  return Number.isFinite(degrees) ? ((Math.round(degrees / 90) % 4 + 4) % 4 * 90) as PdfRotation : 0;
}

export function findPdfMatches(pages: readonly PdfPageText[], query: string): PdfSearchMatch[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const matches: PdfSearchMatch[] = [];
  for (const page of pages) {
    const text = page.text.toLowerCase();
    for (let index = text.indexOf(needle); index !== -1; index = text.indexOf(needle, index + needle.length)) {
      matches.push({ pageNumber: page.pageNumber, index, length: needle.length });
    }
  }
  return matches.sort((a, b) => a.pageNumber - b.pageNumber || a.index - b.index);
}

export function nextMatchIndex(total: number, current: number, delta: 1 | -1): number {
  if (total <= 0) return -1;
  if (current < 0) return delta === 1 ? 0 : total - 1;
  return (current + delta + total) % total;
}

export function extractSelectionDraft(text: string, pageNumber: number, maxLength = 2000): SelectionCommentDraft | null {
  const quote = text.replace(/\r\n?/g, '\n').trim().slice(0, Math.max(0, maxLength));
  return quote && Number.isInteger(pageNumber) && pageNumber >= 1 ? { page: pageNumber, quote } : null;
}
