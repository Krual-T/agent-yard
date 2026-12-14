import type { ThreadItemSummary } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { diffChars } from 'diff';
import { composerReferences, referenceTextElements } from './composer-references.ts';

import { attachmentText, attachedPrompt, type PromptAttachment, type PromptImage } from '@agent-yard/agent-core';
export { attachedPrompt, threadDisplayTitle, pastedTextThreshold, pastedTextRestoreLimit, type PromptAttachment, type PromptImage, type PastedText } from '@agent-yard/agent-core';

export type ComposerSkill = { name: string; path: string };
export function skillMentionMarkup(skill: ComposerSkill) {
  return '[$' + skill.name + '](' + encodeURI(skill.path).replaceAll('(', '%28').replaceAll(')', '%29') + ')';
}
export function skillMentionSegments(text: string): (string | ComposerSkill)[] {
  const segments: (string | ComposerSkill)[] = [];
  let end = 0;
  for (const match of text.matchAll(/\[\$([^\s\[\]]+)\]\(([^\s()]+)\)/g)) {
    try {
      const path = decodeURIComponent(match[2]!);
      if (/^(?:\/|[A-Za-z]:[\\/])/.test(path) && /[\\/]SKILL\.md$/.test(path) && !/[\x00-\x1f]/.test(path)) {
        if (end < match.index) segments.push(text.slice(end, match.index));
        segments.push({ name: match[1]!, path });
        end = match.index + match[0].length;
      }
    } catch { /* Incomplete or invalid references stay ordinary text. */ }
  }
  if (end < text.length) segments.push(text.slice(end));
  return segments;
}
export function composerSkills(text: string): ComposerSkill[] {
  return [...new Map(skillMentionSegments(text).flatMap(segment =>
    typeof segment === 'string' ? [] : [[segment.path, segment] as const])).values()];
}

export function composerInput(text: string, attachments: readonly PromptAttachment[] = []) {
  const prompt = attachmentText(text, attachments);
  return [{ type: 'text', text: prompt, text_elements: referenceTextElements(prompt) },
    ...attachments.filter(attachment => attachment.image).map(attachment => ({ type: 'localImage' as const, path: attachment.path })),
    ...attachments.filter(attachment => attachment.audio && !attachment.image).map(attachment => ({ type: 'localAudio' as const, path: attachment.path })),
    ...composerSkills(text).map(skill => ({ type: 'skill' as const, ...skill })),
    ...composerReferences(text).filter(reference => reference.kind === 'app')
      .map(reference => ({ type: 'mention' as const, name: reference.label, path: reference.path }))] as const;
}

export function promptImages(content: unknown[]): PromptImage[] {
  return content.flatMap((part): PromptImage[] => {
    const item = record(part);
    if (item.type === 'localImage' && typeof item.path === 'string' &&
        item.path.startsWith('/') && !/[\u0000-\u001f]/.test(item.path)) {
      return [{ path: item.path, name: item.path.split('/').at(-1) || 'image' }];
    }
    if (item.type !== 'image' || typeof item.url !== 'string') return [];
    const format = /^data:image\/(png|jpeg|webp|gif|avif|bmp);base64,/i.exec(item.url)?.[1];
    return format ? [{ url: item.url, name: 'image.' + format.toLowerCase() }] : [];
  });
}

// Only remove cards from the presentation. Editing must retain the original envelope.
export function promptPresentation(content: unknown[]) {
  const images = promptImages(content);
  const parts = content.map(record).flatMap(part =>
    part.type === 'text' && typeof part.text === 'string' ? [attachedPrompt(part.text)] : []);
  const key = (path: string) => path.replaceAll('\\', '/').replace(/\/+/g, '/').toLowerCase();
  const covered = new Set(images.flatMap(image => image.path ? [key(image.path)] : []));
  const seen = new Set<string>();
  if (images.length) for (const part of parts) {
    for (const file of part.attachments) if (file.image) covered.add(key(file.path));
  }
  for (const part of parts) part.attachments = part.attachments.filter(file => {
    const id = JSON.stringify([file.name, file.path]);
    if (covered.has(key(file.path)) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return { images, parts };
}

/** UTF-16 positions in the visible request, for the editor's protected atoms. */
export type PromptTextSpan = { from: number; to: number; text: string; placeholder: string | null };
type StoredTextElement = PromptTextSpan & { element: Record<string, unknown>; opaque: boolean };

function onlyKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(value).every(key => keys.includes(key));
}

function storedTextElements(text: string, raw: unknown): StoredTextElement[] | undefined {
  if (raw == null) return [];
  if (!Array.isArray(raw)) return;
  const bytePositions = new Map<number, number>([[0, 0]]);
  let bytes = 0, position = 0;
  for (const character of text) {
    const codepoint = character.codePointAt(0)!;
    bytes += codepoint < 0x80 ? 1 : codepoint < 0x800 ? 2 : codepoint < 0x10000 ? 3 : 4;
    position += character.length;
    bytePositions.set(bytes, position);
  }
  const generated = referenceTextElements(text), elements: StoredTextElement[] = [];
  for (const value of raw) {
    const element = record(value), range = record(element.byteRange);
    if (!Number.isInteger(range.start) || !Number.isInteger(range.end) ||
        typeof range.start !== 'number' || typeof range.end !== 'number' || range.start >= range.end ||
        !(element.placeholder === null || typeof element.placeholder === 'string')) return;
    const from = bytePositions.get(range.start), to = bytePositions.get(range.end);
    if (from === undefined || to === undefined) return;
    const canonical = onlyKeys(element, ['byteRange', 'placeholder']) && onlyKeys(range, ['start', 'end']) &&
      generated.some(candidate => candidate.byteRange.start === range.start && candidate.byteRange.end === range.end &&
        candidate.placeholder === element.placeholder);
    elements.push({ from, to, text: text.slice(from, to), placeholder: element.placeholder, element, opaque: !canonical });
  }
  elements.sort((a, b) => a.from - b.from);
  if (elements.some((element, index) => index > 0 && element.from < elements[index - 1]!.to)) return;
  return elements;
}

function rebaseTextElements(before: string, after: string, elements: readonly StoredTextElement[]) {
  if (!elements.length) return [];
  const changes = diffChars(before, after, { timeout: 100 });
  if (!changes) throw new Error('This edit is too large to preserve the original references.');
  let oldPosition = 0, newPosition = 0;
  const unchanged: { from: number; to: number; next: number }[] = [];
  for (const change of changes) {
    if (!change.added && !change.removed) unchanged.push({ from: oldPosition, to: oldPosition + change.value.length, next: newPosition });
    if (!change.added) oldPosition += change.value.length;
    if (!change.removed) newPosition += change.value.length;
  }
  const encoder = new TextEncoder();
  const rebased = elements.map(({ from, to, text, element }) => {
    const segment = unchanged.find(part => part.from <= from && to <= part.to);
    const occurrence = after.indexOf(text);
    const unique = before.indexOf(text) === from && before.lastIndexOf(text) === from &&
      occurrence >= 0 && after.lastIndexOf(text) === occurrence;
    const nextFrom = segment ? segment.next + from - segment.from : unique ? occurrence : undefined;
    if (nextFrom === undefined) throw new Error('Keep the protected reference intact and edit the text around it.');
    const start = encoder.encode(after.slice(0, nextFrom)).length;
    const end = start + encoder.encode(before.slice(from, to)).length;
    return { ...element, byteRange: { ...record(element.byteRange), start, end } };
  });
  if (rebased.some((element, index) => index > 0 && element.byteRange.start < rebased[index - 1]!.byteRange.end)) {
    throw new Error('Keep protected references in their original order.');
  }
  return rebased;
}

function nativeReferences(text: string) {
  return composerInput(text).slice(1).filter(part => part.type === 'skill' || part.type === 'mention');
}

function requestTextFrom(fullText: string, prompt: { text: string; attachments: readonly PromptAttachment[] }) {
  return prompt.attachments.length ? fullText.length - prompt.text.length - (fullText.endsWith('\n') ? 1 : 0) : 0;
}

function positionedTextElements(fullText: string, request: string, requestFrom: number,
  original: readonly StoredTextElement[], moved: readonly PromptTextSpan[]) {
  if (moved.length !== original.length) throw new Error('Keep every protected reference intact.');
  const encoder = new TextEncoder();
  function boundary(position: number) {
    return Number.isInteger(position) && position >= 0 && position <= request.length &&
      !(position > 0 && position < request.length && /[\uD800-\uDBFF]/.test(request[position - 1]!) && /[\uDC00-\uDFFF]/.test(request[position]!));
  }
  return moved.map((span, index) => {
    const previous = original[index]!;
    if (!boundary(span.from) || !boundary(span.to) || span.to <= span.from ||
        index > 0 && span.from < moved[index - 1]!.to || span.text !== previous.text || span.placeholder !== previous.placeholder ||
        request.slice(span.from, span.to) !== previous.text) {
      throw new Error('Keep protected references intact and in their original order.');
    }
    const start = encoder.encode(fullText.slice(0, requestFrom + span.from)).length;
    const end = start + encoder.encode(previous.text).length;
    return { ...previous.element, byteRange: { ...record(previous.element.byteRange), start, end } };
  });
}

export function editablePrompt(item: ThreadItemSummary) {
  if (!Array.isArray(item.content)) return;
  const content = item.content, parts = content.map(record);
  const texts = parts.filter(part => part.type === 'text');
  if (texts.length !== 1 || typeof texts[0].text !== 'string') return;
  const textPart = texts[0], originalText = texts[0].text;
  const elements = storedTextElements(originalText, textPart.text_elements);
  if (!elements) return;
  const prompt = attachedPrompt(originalText), opaque = elements.filter(element => element.opaque);
  const requestFrom = requestTextFrom(originalText, prompt);
  const requestTo = requestFrom + prompt.text.length;
  if (opaque.some(element => element.from < requestFrom && element.to > requestFrom ||
      element.from < requestTo && element.to > requestTo)) return;
  const visibleOpaque = opaque.filter(element => element.from >= requestFrom && element.to <= requestTo);
  const spans: PromptTextSpan[] = visibleOpaque
    .map(({ from, to, text, placeholder }) => ({ from: from - requestFrom, to: to - requestFrom, text, placeholder }));
  const previous = new Set(nativeReferences(prompt.text).map(part => part.type + '\0' + part.path));
  return { ...prompt, spans, hasFiles: !!prompt.attachments.length || parts.some(part =>
    ['image', 'localImage', 'audio', 'localAudio'].includes(String(part.type))),
  input: (value: string, movedSpans?: readonly PromptTextSpan[]) => {
    const compiled = composerInput(value, prompt.attachments), next = nativeReferences(value);
    let rebased;
    if (movedSpans) {
      const nextPrompt = attachedPrompt(compiled[0].text);
      if (visibleOpaque.length && nextPrompt.text !== value) throw new Error('Keep the protected reference in the request.');
      const positioned = positionedTextElements(compiled[0].text, value, requestTextFrom(compiled[0].text, nextPrompt), visibleOpaque, movedSpans);
      const hidden = rebaseTextElements(originalText, compiled[0].text, opaque.filter(element => !visibleOpaque.includes(element)));
      rebased = [...hidden, ...positioned];
    } else rebased = rebaseTextElements(originalText, compiled[0].text, opaque);
    const regenerated = compiled[0].text_elements.filter(element => !rebased.some(opaqueElement => {
      const range = record(opaqueElement.byteRange);
      return typeof range.start === 'number' && typeof range.end === 'number' &&
        element.byteRange.start < range.end && range.start < element.byteRange.end;
    }));
    const textElements = [...regenerated, ...rebased].sort((a, b) =>
      Number(record(a.byteRange).start) - Number(record(b.byteRange).start));
    const remaining = new Map(next.map(part => [part.type + '\0' + part.path, part]));
    const updated = parts.flatMap((part, index) => {
      if (part === textPart) return [{ ...part, text: compiled[0].text, text_elements: textElements }];
      const key = part.type + '\0' + part.path;
      if ((part.type === 'skill' || part.type === 'mention') && (previous.has(key) || remaining.has(key))) {
        const reference = next.find(candidate => candidate.type + '\0' + candidate.path === key);
        remaining.delete(key);
        return reference ? [{ ...part, ...reference }] : [];
      }
      return [content[index]];
    });
    return [...updated, ...remaining.values()];
  } };
}

/** Queue editing rebuilds the prompt, so allow it only when every part survives. */
export function recoverableQueuedPrompt(input: readonly unknown[]) {
  const parts = input.map(record), texts = parts.filter(part => part.type === 'text' && typeof part.text === 'string');
  const text = texts.map(part => String(part.text)).join('\n'), parsed = attachedPrompt(text);
  const attachments: PromptAttachment[] = [...parsed.attachments];
  let editable = texts.length === 1;
  for (const part of parts) {
    if (part.type !== 'localImage' && part.type !== 'localAudio') continue;
    if (typeof part.path !== 'string' || !/^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(part.path) || /[\x00-\x1f]/.test(part.path)) {
      editable = false; continue;
    }
    const path = part.path, image = part.type === 'localImage';
    if (!attachments.some(file => file.path === path && file.image === image && !!file.audio === !image)) {
      attachments.push({ path, name: path.replaceAll('\\', '/').split('/').at(-1) || path, image, ...(!image ? { audio: true } : {}) });
    }
  }
  const rebuilt = composerInput(parsed.text, attachments);
  const remaining = [...rebuilt.slice(1)];
  for (const part of parts) {
    if (part.type === 'text') {
      const elements = typeof part.text === 'string' && storedTextElements(part.text, part.text_elements);
      if (!elements || elements.some(element => element.opaque) || !onlyKeys(part, ['type', 'text', 'text_elements'])) editable = false;
    } else if (part.type === 'localImage' || part.type === 'localAudio') {
      if (!onlyKeys(part, ['type', 'path'])) editable = false;
    } else if (part.type === 'skill' || part.type === 'mention') {
      if (!onlyKeys(part, ['type', 'name', 'path'])) editable = false;
    } else editable = false;
    if (part.type !== 'text') {
      const match = remaining.findIndex(candidate => candidate.type === part.type && 'path' in candidate && candidate.path === part.path &&
        (!('name' in candidate) || candidate.name === part.name));
      if (match < 0) editable = false;
      else remaining.splice(match, 1);
    }
  }
  return { text: parsed.text, attachments, editable };
}

export type EditablePrompt = NonNullable<ReturnType<typeof editablePrompt>>;
