import type { AppServerTurn } from '@agent-yard/protocol';
import { acpEventsToTurns, displayItemEntries, isDisplayReadableReply, plainResponseQuoteText } from '@agent-yard/agent-core';
import { writeClipboardText } from '../../platform/browser-clipboard.ts';
import { workspaceAcpRoute, workspaceThreadRoute } from '../../platform/history-startup.ts';
import { readTranscriptTurns } from '../../platform/host.ts';
import { loadAcpSession } from '../acp/acp-client.ts';

export type ChatCopy = 'link' | 'markdown' | 'directory';

export function formatThreadMarkdown(title: string, turns: AppServerTurn[]) {
  const sections = ['# ' + title.replace(/\s*[\r\n]+\s*/g, ' ')];
  for (const turn of turns) for (const entry of displayItemEntries(turn.items, { turnStatus: turn.status })) {
    const item = entry.item;
    if (item.type === 'userMessage' && Array.isArray(item.content)) {
      const text = item.content.flatMap(part => part?.type === 'text' && typeof part.text === 'string' ? [part.text] : []).join('\n');
      if (text) sections.push(plainResponseQuoteText(text).split(/\r?\n/).map(line => '> ' + line).join('\n'));
    } else if (isDisplayReadableReply(entry) && entry.displayText) {
      sections.push(entry.displayText);
    }
  }
  return sections.join('\n\n') + '\n';
}

export async function copyChat(action: ChatCopy, id: string, hostId: string, title: string, cwd?: string, engine?: 'codex' | 'acp') {
  if (action === 'link') {
    if (engine === 'acp') {
      return writeClipboardText(new URL(workspaceAcpRoute(id), location.origin).href);
    }
    return writeClipboardText(hostId === 'local' ? 'codex://threads/' + encodeURIComponent(id)
      : new URL(workspaceThreadRoute(hostId, id), location.origin).href);
  }
  if (action === 'directory') {
    if (!cwd) throw new Error('The working directory is unavailable.');
    return writeClipboardText(cwd);
  }
  const markdown = engine === 'acp'
    ? loadAcpSession(id, cwd, undefined, { refresh: true }).then(session =>
      formatThreadMarkdown(
        title || session.title,
        acpEventsToTurns(session.events, { cwd: session.cwd }).map(adapted => adapted.turn as unknown as AppServerTurn),
      ))
    : readTranscriptTurns(id, hostId).then(turns => formatThreadMarkdown(title, turns));
  // Some browsers require the write itself to start in the original click.
  if (navigator.clipboard?.write && typeof ClipboardItem === 'function') {
    const payload = markdown.then(text => new Blob([text], { type: 'text/plain' }));
    void payload.catch(() => {});
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': payload })]);
      return;
    } catch { /* Use the ordinary text clipboard fallback. */ }
  }
  return writeClipboardText(await markdown);
}
