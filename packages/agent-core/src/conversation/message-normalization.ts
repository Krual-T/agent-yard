import type { MessagePhase } from '@agent-yard/protocol';

const externalAgentPrefix = 'external_agent_tool_';
const externalAgentOpen = new RegExp(`^\\[${externalAgentPrefix}(call|result)(?::[^\\]]*)?\\]$`);
const externalAgentClose = new RegExp(`^\\[/${externalAgentPrefix}(?:call|result)\\]$`);
const importedSession = '<EXTERNAL SESSION IMPORTED>';
const proposedPlanOpen = /^<proposed_plan>[ \t]*\r?(?:\n|$)/;
const proposedPlanClose = /(?:^|\r?\n)<\/proposed_plan>\s*$/;
const memoryCitationOpeners = ['<oai-mem-citation>', '[oai-mem-citation]'];
const memoryCitationBlock = /(?:<oai-mem-citation>|\[oai-mem-citation\])(?:(?!(?:<oai-mem-citation>|\[oai-mem-citation\])).)*?<\/oai-mem-citation>/gs;
const skipCompletionMarker = /^::\s*SKIP_COMPLETION\s*::$/;
const browserCompletePrefix = '::browser-complete{';
const heartbeatBlock = /<heartbeat>[\s\S]*?<\/heartbeat>/gi;
const fencedHeartbeatBlock = /```(?:xml)?\s*<heartbeat>[\s\S]*?<\/heartbeat>\s*```/gi;

export interface NormalizedMessage {
  content: string;
  removed: boolean;
  incomplete: boolean;
}

export interface NormalizeMessageTextOptions {
  streaming?: boolean;
  final?: boolean;
  phase?: MessagePhase | null;
  automationKind?: 'cron' | 'heartbeat' | null;
  isHeartbeatAutomationRequest?: boolean;
  hasBrowserActivity?: boolean;
}

export interface NormalizeAssistantMessageOptions {
  phase: MessagePhase | null;
  isStreaming: boolean;
  automationKind?: 'cron' | 'heartbeat' | null;
  isHeartbeatAutomationRequest?: boolean;
  hasBrowserActivity?: boolean;
}

export type HeartbeatDecision = 'NOTIFY' | 'DONT_NOTIFY';

export interface ParsedHeartbeat {
  decision: HeartbeatDecision;
  visibleText: string;
  notificationMessage: string | null;
}

export interface NormalizedAssistantMessage {
  content: string;
  completed: boolean;
  isSkippedCompletion: boolean;
  renderPlaceholderWhileStreaming: boolean;
  structuredOutput?: { type: 'heartbeat'; decision: HeartbeatDecision; notificationMessage: string | null };
  hidden: boolean;
  artifactScanContent: string;
}

export interface AutomationUserMessage {
  automationId: string;
  message: string;
  title: string;
}

function firstMemoryCitation(text: string, from = 0) {
  let index = -1;
  for (const marker of memoryCitationOpeners) {
    const next = text.indexOf(marker, from);
    if (next >= 0 && (index < 0 || next < index)) index = next;
  }
  return index;
}

const fenceLine = /^ {0,3}(`{3,}|~{3,})(.*)\r?$/;

/** jXtE.O: track a CommonMark fenced code block across lines. */
function nextFence(current: string | null, line: string): string | null {
  const match = fenceLine.exec(line);
  if (!match) return current;
  const run = match[1]!, info = match[2]!;
  if (current) return run.startsWith(current) && !info.trim() ? null : current;
  return run[0] === '`' && info.includes('`') ? null : run;
}

function isFenceOpen(line: string) {
  const match = fenceLine.exec(line);
  return !!match && !(match[1]![0] === '`' && match[2]!.includes('`'));
}

/** jXtE.r: blank fenced code lines so block markers inside fences are ignored. */
function blankFencedLines(text: string): string {
  if (!text.includes('```') && !text.includes('~~~')) return text;
  const lines = text.split('\n');
  let fence: string | null = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    if (fence === null) {
      if (!isFenceOpen(line)) continue;
      fence = fenceLine.exec(line)![1]!;
    } else {
      fence = nextFence(fence, line);
    }
    lines[index] = line.replace(/[^\r\n]+/g, '');
  }
  return lines.join('\n');
}

interface ProtectedText {
  markdown: string;
  restore(text: string): string;
}

/** jXtE.m/r: replace fenced code blocks and inline-code `<` with restorable tokens. */
function protectCodeForScrubbing(text: string): ProtectedText {
  const values: string[] = [];
  const hold = (value: string) => `@@CODEX_PROTECTED_${values.push(value) - 1}@@`;
  const lines = text.split('\n');
  const segments: string[] = [];
  let plain: string[] = [];
  let block: string[] | null = null;
  let fence: string | null = null;
  for (const line of lines) {
    if (block !== null) {
      block.push(line);
      if (nextFence(fence, line) === null) {
        segments.push(...plain.splice(0), hold(block.join('\n')));
        block = null; fence = null;
      }
      continue;
    }
    if (isFenceOpen(line)) {
      fence = fenceLine.exec(line)![1]!;
      block = [line];
      continue;
    }
    plain.push(line);
  }
  segments.push(...plain.splice(0));
  if (block !== null) segments.push(hold(block.join('\n')));
  let markdown = segments.join('\n');
  // Mask `<` inside inline code spans, matching the App's Markdown AST pass.
  let output = '', cursor = 0;
  while (cursor < markdown.length) {
    const tick = markdown.indexOf('`', cursor);
    if (tick < 0) break;
    let escaped = 0;
    for (let index = tick - 1; markdown[index] === '\\'; index--) escaped++;
    if (escaped % 2 === 1) { output += markdown.slice(cursor, tick + 1); cursor = tick + 1; continue; }
    let end = tick + 1;
    while (markdown[end] === '`') end++;
    const run = markdown.slice(tick, end);
    let close = markdown.indexOf(run, end);
    while (close >= 0 && (markdown[close - 1] === '`' || markdown[close + run.length] === '`')) close = markdown.indexOf(run, close + run.length);
    if (close < 0) break;
    output += markdown.slice(cursor, end) + markdown.slice(end, close).replaceAll('<', () => hold('<')) + run;
    cursor = close + run.length;
  }
  markdown = output + markdown.slice(cursor);
  return {
    markdown,
    restore: value => value.replace(/@@CODEX_PROTECTED_(\d+)@@/g, (match, index: string) => values[Number(index)] ?? match),
  };
}

/** Find an open memory marker outside backtick code spans, matching the App. */
function openMemoryCitationIndex(text: string) {
  let marker = firstMemoryCitation(text);
  if (marker < 0) return -1;
  let cursor = 0;
  while (cursor < text.length) {
    const tick = text.indexOf('`', cursor);
    if (tick < 0) break;
    let escaped = 0;
    for (let index = tick - 1; text[index] === '`'; index--) escaped++;
    if (escaped % 2 === 1) { cursor = tick + 1; continue; }
    let end = tick + 1;
    while (text[end] === '`') end++;
    const fence = text.slice(tick, end);
    let close = text.indexOf(fence, end);
    while (close >= 0 && (text[close - 1] === '`' || text[close + fence.length] === '`')) close = text.indexOf(fence, close + fence.length);
    if (close < 0) { cursor = end; continue; }
    if (marker >= end && marker < close && memoryCitationOpeners.includes(text.slice(end, close).trim())) marker = firstMemoryCitation(text, marker + 1);
    cursor = close + fence.length;
  }
  return marker;
}

function hideMemoryCitations(text: string, blankLines = false): string {
  if (!text.includes('oai-mem-citation')) return text;
  const replaced = text.replace(memoryCitationBlock, value => blankLines ? value.replace(/[^\n]+/g, '') : '');
  const open = openMemoryCitationIndex(replaced);
  if (open < 0) return replaced;
  const head = replaced.slice(0, open);
  return blankLines ? head + replaced.slice(open).replace(/[^\n]+/g, '') : head;
}

function unwrapPaddedCdata(text: string, final: boolean) {
  const match = /^<!\[CDATA\[ ([\s\S]*) \]\]>$/.exec(text);
  if (match) return match[1] ?? '';
  return final && text.startsWith('<![CDATA[ ') ? text.slice(10) : text;
}

/** Remove paired external-agent tool envelopes, ignoring fenced examples (KCMt.D). */
function removeExternalAgentBlocks(text: string): string {
  if (!text.includes('[external_agent_tool_')) return text;
  const lines = text.split(/\r?\n/);
  const kept: string[] = [];
  let start = 0;
  let fenceMap: string[] | null = null;
  let closing: string | null = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    if (closing !== null) {
      if (line.trim() === closing) { closing = null; start = index + 1; fenceMap = null; }
      continue;
    }
    const open = externalAgentOpen.exec(line.trim());
    if (open) {
      const offset = index - start;
      if (fenceMap === null || offset >= fenceMap.length) {
        fenceMap = blankFencedLines(lines.slice(start, start + 2 * (offset + 1)).join('\n')).split('\n');
      }
      if (fenceMap[offset]) {
        closing = `[/external_agent_tool_${open[1]}]`;
        continue;
      }
    }
    kept.push(line);
  }
  return kept.length === lines.length ? text : kept.join('\n');
}

/** Scrub transport envelopes before Markdown, matching the App's KCMt.D. */
function scrubTransportEnvelopes(source: string, streaming: boolean, hasRemoval?: (removed: boolean) => void): string {
  const withoutExternal = removeExternalAgentBlocks(source);
  const protectedText = !streaming && (withoutExternal !== source || withoutExternal.includes('oai-mem-citation'))
    ? protectCodeForScrubbing(withoutExternal) : null;
  const masked = protectedText?.markdown ?? withoutExternal;
  let d = hideMemoryCitations(masked);
  if (streaming && '<proposed_plan>'.startsWith(d)) {
    hasRemoval?.(d !== source);
    return '';
  }
  const tail = streaming ? d.slice(-'</proposed_plan>'.length) : '';
  const lt = tail.lastIndexOf('<');
  const partial = lt < 0 ? '' : tail.slice(lt);
  const cutoff = d.length - partial.length;
  if (partial && '</proposed_plan>'.startsWith(partial)) d = d.slice(0, cutoff);
  const changed = withoutExternal !== source || d !== masked;
  const hasPlan = proposedPlanOpen.test(d) && (streaming || proposedPlanClose.test(d));
  const trimmedStart = d.trimStart();
  if (hasPlan) {
    if (partial && d[cutoff - 1] === '\n' && '</proposed_plan>'.startsWith(partial)) d = d.slice(0, cutoff) + '</proposed_plan>';
    d = d.replace(proposedPlanOpen, '').replace(proposedPlanClose, '');
  }
  if (trimmedStart.trimEnd() === importedSession || trimmedStart.startsWith('[external tool call:') ||
      trimmedStart.startsWith('[external tool result]') || trimmedStart.startsWith('[external tool result:')) {
    hasRemoval?.(true);
    return '';
  }
  if (changed && !hasPlan) d = d.replace(/\n{3,}/g, '\n\n').trim();
  d = protectedText?.restore(d) ?? d;
  hasRemoval?.(d !== source);
  return d;
}

function parseSkipNotification(text: string, allowWrapped: boolean): { type: 'skip_completion' | 'skip_notification'; reason?: string } | null {
  let n = text.trim();
  if (skipCompletionMarker.test(n)) return { type: 'skip_completion' };
  if (allowWrapped) {
    for (let step = 0; step < 4; step++) {
      const fenced = /^(?<fence>`{3,}|~{3,})[ \t]*(?:json[ \t]*)?\r?\n(?<body>[\s\S]*?)\r?\n[ \t]*\k<fence>$/i.exec(n)?.groups?.body;
      const escaped = /^<escape>([\s\S]*)<\/escape>$/i.exec(n)?.[1];
      const single = /^(`{1,2})([^`](?:[\s\S]*[^`])?)\1$/.exec(n)?.[2];
      const body = fenced ?? escaped ?? single;
      if (body != null) n = body.trim();
      else if (n.startsWith('"')) {
        try {
          const parsed = JSON.parse(n);
          if (typeof parsed !== 'string') return null;
          n = parsed.trim();
        } catch { return null; }
      } else break;
    }
  }
  if (n === 'skip_notification') return { type: 'skip_notification' };
  if (!n.startsWith('{') || !n.endsWith('}')) return null;
  try {
    const parsed = JSON.parse(n) as { type?: unknown; reason?: unknown };
    if (parsed.type !== 'skip_notification') return null;
    if (parsed.reason !== undefined && (typeof parsed.reason !== 'string' || !/\S/.test(parsed.reason))) return null;
    return parsed.reason === undefined ? { type: 'skip_notification' } : { type: 'skip_notification', reason: parsed.reason };
  } catch { return null; }
}

/** Parse `::browser-complete{...}` at offset 0. */
function parseBrowserCompleteDirective(text: string): { endIndex: number; attributes: Record<string, string> } | undefined {
  if (!text.startsWith(browserCompletePrefix)) return;
  let quote: string | undefined;
  let end = -1;
  for (let index = browserCompletePrefix.length; index < text.length; index++) {
    const char = text[index]!;
    if (quote) {
      if (char === quote && text[index - 1] !== '\\') quote = undefined;
      continue;
    }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '}') { end = index; break; }
    if (char === '\n' || char === '\r') return;
  }
  if (end < 0) return;
  const body = text.slice(browserCompletePrefix.length, end);
  const attributes: Record<string, string> = {};
  for (const match of body.matchAll(/([a-zA-Z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g)) {
    attributes[match[1]!] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return { endIndex: end + 1, attributes };
}

/** ttDi._: whether the message is only a `::browser-complete{...}` directive. */
export function isBrowserCompleteOnly(text: string, streaming: boolean): { headline?: string } | undefined {
  if (!text || !(text.startsWith(browserCompletePrefix) || browserCompletePrefix.startsWith(text))) return;
  const parsed = parseBrowserCompleteDirective(text);
  if (!parsed) return streaming && !/[\r\n]/.test(text) ? {} : undefined;
  if (/\S/.test(text.slice(parsed.endIndex))) return;
  if (streaming) return {};
  const title = typeof parsed.attributes.title === 'string' ? parsed.attributes.title.trim() : '';
  return title ? { headline: title } : undefined;
}

/** ttDi.D: strip a leading browser-complete directive followed by body text. */
export function stripBrowserCompleteDirective(text: string): string | undefined {
  if (!text.startsWith(browserCompletePrefix)) return;
  const parsed = parseBrowserCompleteDirective(text);
  if (!parsed || isBrowserCompleteOnly(text.slice(0, parsed.endIndex), false) === undefined) return;
  const rest = text.slice(parsed.endIndex);
  if (/^[ \t]*\r?\n/.test(rest) && /\S/.test(rest)) return rest.replace(/^[ \t]*\r?\n(?:[ \t]*\r?\n)*/, '');
}

function stripHeartbeatBlocks(text: string): string | null {
  const trimmed = text.trim();
  const visible = trimmed.replace(fencedHeartbeatBlock, '').replace(heartbeatBlock, '').trim();
  return visible === trimmed ? null : visible;
}

function lastHeartbeatBlock(text: string): string | null {
  return Array.from(text.trim().matchAll(heartbeatBlock)).at(-1)?.[0] ?? null;
}

function heartbeatMessage(block: string): string {
  const raw = /<message>\s*([\s\S]*?)\s*<\/message>/i.exec(block)?.[1]?.trim() ?? '';
  return /^<!\[CDATA\[([\s\S]*)\]\]>$/.exec(raw)?.[1]?.trim() ?? raw;
}

function parseHeartbeatBlock(text: string): ParsedHeartbeat | null {
  const visibleText = stripHeartbeatBlocks(text);
  const block = lastHeartbeatBlock(text);
  if (visibleText == null || block == null) return null;
  const match = block.match(/<decision>\s*(NOTIFY|DONT_NOTIFY)\s*<\/decision>/i);
  if (!match) return null;
  const message = heartbeatMessage(block);
  return {
    decision: match[1]!.toUpperCase() === 'NOTIFY' ? 'NOTIFY' : 'DONT_NOTIFY',
    visibleText,
    notificationMessage: message.length > 0 ? message : null,
  };
}

/** JxD3.m: parse an automation-turn heartbeat message, including bare DONT_NOTIFY. */
export function parseHeartbeatAutomationTurn(text: string): ParsedHeartbeat | null {
  const unwrapped = /^<!\[CDATA\[ ([\s\S]*) \]\]>$/.exec(text)?.[1] ?? text;
  if (unwrapped.trim() === 'DONT_NOTIFY') return { decision: 'DONT_NOTIFY', visibleText: '', notificationMessage: null };
  return parseHeartbeatBlock(text);
}

function heartbeatDisplay(content: string, options: { isHeartbeatAutomationTurn: boolean; isHeartbeatAutomationRequest: boolean; isStreaming: boolean }) {
  const parsed = options.isHeartbeatAutomationTurn ? parseHeartbeatAutomationTurn(content) : parseHeartbeatBlock(content);
  let displayContent: string;
  if (parsed) displayContent = parsed.visibleText;
  else if (options.isHeartbeatAutomationTurn) {
    const stripped = stripHeartbeatBlocks(content);
    if (stripped !== null && stripped !== '') displayContent = stripped;
    else {
      const block = lastHeartbeatBlock(content);
      displayContent = block == null ? '' : heartbeatMessage(block);
    }
  } else displayContent = content;
  if ((options.isHeartbeatAutomationTurn || options.isHeartbeatAutomationRequest) && options.isStreaming) {
    const lower = displayContent.toLowerCase();
    const start = lower.indexOf('<heartbeat>');
    const lastLt = displayContent.lastIndexOf('<');
    let cut = start;
    if (cut < 0) cut = lastLt >= 0 && '<heartbeat>'.startsWith(lower.slice(lastLt)) ? lastLt : displayContent.length;
    if (cut === displayContent.length) {
      const fence = displayContent.search(/```(?:x(?:m(?:l)?)?)?\s*$/i);
      if (fence >= 0 && (displayContent.slice(0, fence).match(/```/g)?.length ?? 0) % 2 !== 0) displayContent = displayContent;
      else if (fence >= 0) displayContent = displayContent.slice(0, fence).trim();
    } else {
      displayContent = displayContent.slice(0, cut).replace(/```(?:xml)?\s*$/i, '').trim();
    }
  }
  const notificationMessage = parsed?.notificationMessage ?? null;
  const artifactScanContent = notificationMessage == null || displayContent.includes(notificationMessage)
    ? displayContent : [displayContent, notificationMessage].filter(Boolean).join('\n');
  return { displayContent, artifactScanContent, parsedHeartbeat: parsed };
}

/** XeSh.W: normalize an assistant message and derive heartbeat structured output. */
export function normalizeAssistantMessage(rawContent: string, options: NormalizeAssistantMessageOptions): NormalizedAssistantMessage {
  const { phase, isStreaming } = options;
  const isHeartbeatAutomationTurn = options.automationKind === 'heartbeat';
  let content = rawContent;
  if (options.hasBrowserActivity && phase === 'final_answer') {
    if (isBrowserCompleteOnly(content, isStreaming) != null) {
      return {
        content: '', completed: !isStreaming, isSkippedCompletion: false,
        renderPlaceholderWhileStreaming: false, hidden: true, artifactScanContent: '',
      };
    }
    content = stripBrowserCompleteDirective(content) ?? content;
  }
  if (phase === 'commentary' && options.hasBrowserActivity && isBrowserCompleteOnly(content, isStreaming) != null) {
    return {
      content: '', completed: !isStreaming, isSkippedCompletion: false,
      renderPlaceholderWhileStreaming: false, hidden: true, artifactScanContent: '',
    };
  }
  const unwrapped = phase === 'final_answer' ? unwrapPaddedCdata(content, isStreaming) : content;
  const allowWrapped = options.automationKind != null && phase !== 'commentary';
  const skipped = parseSkipNotification(unwrapped, allowWrapped);
  let normalized: string;
  let isSkippedCompletion = false;
  let removed = false;
  if (skipped != null && skipped.reason === undefined) {
    isSkippedCompletion = true;
    normalized = '';
    removed = true;
  } else {
    normalized = scrubTransportEnvelopes(skipped?.reason ?? unwrapped, isStreaming, value => { removed = value; });
  }
  const heartbeat = isHeartbeatAutomationTurn || options.isHeartbeatAutomationRequest === true || /<heartbeat>/i.test(normalized)
    ? heartbeatDisplay(normalized, { isHeartbeatAutomationTurn, isHeartbeatAutomationRequest: options.isHeartbeatAutomationRequest === true, isStreaming })
    : null;
  const display = heartbeat?.displayContent ?? normalized;
  const parsed = heartbeat?.parsedHeartbeat ?? undefined;
  return {
    content: display,
    completed: !isStreaming,
    isSkippedCompletion,
    renderPlaceholderWhileStreaming: isStreaming && !isSkippedCompletion && (display.trimStart().startsWith('{') || heartbeat != null && parsed == null && display.length === 0),
    ...(parsed == null ? {} : { structuredOutput: { type: 'heartbeat' as const, decision: parsed.decision, notificationMessage: parsed.notificationMessage } }),
    hidden: removed && normalized.length === 0 && !isSkippedCompletion,
    artifactScanContent: heartbeat?.artifactScanContent ?? normalized,
  };
}

/** Text used for summaries/navigation/copying, matching XeSh.T. */
export function normalizedAssistantText(message: Pick<NormalizedAssistantMessage, 'content' | 'structuredOutput'>): string {
  if (message.structuredOutput?.type === 'heartbeat') {
    return message.content.trim() || message.structuredOutput.notificationMessage?.trim() || '';
  }
  return message.content;
}

/** Earlier renderer-facing helper. Normalizes one message body before Markdown. */
export function normalizeMessageText(source: string, options: NormalizeMessageTextOptions = {}): NormalizedMessage {
  const streaming = options.streaming === true;
  const final = options.final === true || !streaming;
  const original = source;
  let content = source;
  if (options.hasBrowserActivity && (options.phase === 'commentary' || options.phase === 'final_answer')) {
    if (isBrowserCompleteOnly(content, streaming) != null) return { content: '', removed: true, incomplete: false };
    if (options.phase === 'final_answer') content = stripBrowserCompleteDirective(content) ?? content;
  }
  content = unwrapPaddedCdata(content, final);
  const skipped = parseSkipNotification(content, options.automationKind != null && options.phase !== 'commentary');
  if (skipped != null && skipped.reason === undefined) return { content: '', removed: true, incomplete: false };
  content = skipped?.reason ?? content;
  const openCitation = streaming ? openMemoryCitationIndex(content) : -1;
  let contentChanged = false;
  const scrubbed = scrubTransportEnvelopes(content, streaming, value => { contentChanged = value; });
  if (scrubbed === '' && (contentChanged || content !== original)) {
    return { content: '', removed: true, incomplete: openCitation >= 0 };
  }
  const removed = scrubbed !== original;
  return { content: scrubbed, removed, incomplete: openCitation >= 0 };
}

/** MessageBody guard: user prompts render verbatim; only assistant text is normalized. */
export function messageDisplayText(text: string, options: { user?: boolean; streaming?: boolean } = {}): NormalizedMessage {
  if (options.user) return { content: text, removed: false, incomplete: false };
  return normalizeMessageText(text, { streaming: options.streaming === true, final: options.streaming !== true });
}

/** JWVM.P: parse a scheduled automation user message envelope. */
export function parseAutomationUserMessage(text: string): AutomationUserMessage | null {
  const decode = (value: string) => value.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const match = /^<codex_automation_message>\s*<automation_id>([^<]*)<\/automation_id>\s*(?:<run_id>[^<]*<\/run_id>\s*)?<title>([^<]*)<\/title>\s*<body>([^<]*)<\/body>\s*(?:<hidden_context>[^<]*<\/hidden_context>\s*)?<\/codex_automation_message>$/.exec(text.trim());
  if (!match) return null;
  return { automationId: decode(match[1]!).trim(), message: decode(match[3]!), title: decode(match[2]!) };
}
