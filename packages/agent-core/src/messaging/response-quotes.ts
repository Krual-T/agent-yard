export type ResponseQuoteData = {
  text: string; messageId: string; start: number; end: number;
  turnId?: string | null; sourceScope?: string | null;
};
export type ResponseQuoteSegment = string | { raw: string; quote: ResponseQuoteData };

function validId(value: unknown) {
  return typeof value === 'string' && !/[\x00-\x1f\x7f]/.test(value);
}
function valid({ text, messageId, start, end, turnId, sourceScope }: ResponseQuoteData) {
  return !!messageId && validId(messageId) && (turnId == null || validId(turnId)) &&
    (sourceScope == null || validId(sourceScope)) && Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
    start >= 0 && end > start && !!text.trim();
}
function attribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
export function formatResponseQuoteMarkup(quote: ResponseQuoteData): string {
  const { text, messageId, start, end, turnId, sourceScope } = quote;
  if (!valid(quote)) return `“${text}”`;
  const turn = turnId ? ` turn="${attribute(turnId)}"` : '';
  const scope = sourceScope ? ` scope="${attribute(sourceScope)}"` : '';
  const body = text.replace(/&((?:amp;)*lt;\/?quote(?=[\s>]))/gi, '&amp;$1').replace(/<(\/?quote(?=[\s>]))/gi, '&lt;$1');
  return `<quote msg="${attribute(messageId)}" range="${start}-${end}"${turn}${scope}>${body}</quote>`;
}

function readQuote(text: string, from: number) {
  const fields = new Map<string, string>();
  const field = /\s+(msg|range|turn|scope)\s*=\s*"([^"<>]*)"/y;
  let offset = from + '<quote'.length;
  for (;;) {
    field.lastIndex = offset;
    const match = field.exec(text);
    if (!match) break;
    const key = match[1]!;
    if (fields.has(key)) return;
    fields.set(key, match[2]!.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'));
    offset = field.lastIndex;
  }
  const range = /^(\d+)-(\d+)$/.exec(fields.get('range') ?? '');
  if (!range || !fields.has('msg')) return;
  const close = /\s*>/y;
  close.lastIndex = offset;
  if (!close.test(text)) return;
  // Encoded bodies never contain a literal nested opening or closing marker.
  const marker = /<\/?quote(?=[\s>])/ig;
  marker.lastIndex = close.lastIndex;
  const next = marker.exec(text);
  if (!next || !text.startsWith('</quote>', next.index)) return;
  const body = text.slice(close.lastIndex, next.index);
  const quote = {
    text: body.replace(/&lt;(\/?quote(?=[\s>]))/gi, '<$1').replace(/&amp;((?:amp;)*lt;\/?quote(?=[\s>]))/gi, '&$1'),
    messageId: fields.get('msg')!, start: Number(range[1]), end: Number(range[2]),
    turnId: fields.get('turn') ?? null, sourceScope: fields.get('scope') ?? null,
  };
  if (valid(quote)) return { raw: text.slice(from, next.index + '</quote>'.length), quote };
}

export function parseResponseQuoteSegments(text: string): ResponseQuoteSegment[] {
  if (!text.includes('<quote')) return [text];
  const segments: ResponseQuoteSegment[] = [];
  const markers = /^(?: {0,3}>[ \t]?)* {0,3}(`{3,}(?!`)[^`\r\n]*$|~{3,}[^\r\n]*$)|`+|<quote(?=\s)/gm;
  let offset = 0;
  for (let match; (match = markers.exec(text));) {
    if (match[1]) {
      const fence = /^[`]+|^~+/.exec(match[1])![0];
      const end = new RegExp(`^(?: {0,3}>[ \\t]?)* {0,3}${fence[0]}{${fence.length},}[ \\t]*$`, 'gm');
      end.lastIndex = markers.lastIndex;
      if (!end.test(text)) break;
      markers.lastIndex = end.lastIndex;
    } else if (match[0].startsWith('`')) {
      const runs = /`+|\r?\n[ \t]*\r?\n/g;
      runs.lastIndex = markers.lastIndex;
      for (let run; (run = runs.exec(text)) && run[0].startsWith('`');) {
        if (run[0] === match[0]) { markers.lastIndex = runs.lastIndex; break; }
      }
    } else {
      const segment = readQuote(text, match.index);
      if (!segment) continue;
      if (offset < match.index) segments.push(text.slice(offset, match.index));
      segments.push(segment);
      offset = markers.lastIndex = match.index + segment.raw.length;
    }
  }
  if (offset < text.length) segments.push(text.slice(offset));
  return segments;
}

export function plainResponseQuoteText(text: string): string {
  return parseResponseQuoteSegments(text).map(part => typeof part === 'string' ? part : `“${part.quote.text}”`).join('');
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export function responseQuotePreviewText(text: string, limit: number): string {
  let result = '', length = 0;
  for (const { segment } of graphemes.segment(text.trim().replace(/\s+/gu, ' '))) {
    if (length++ >= limit) return result + '…';
    result += segment;
  }
  return result;
}
