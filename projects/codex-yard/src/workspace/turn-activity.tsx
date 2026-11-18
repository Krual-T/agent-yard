import { ChevronRight, FilePenLine, SquareTerminal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ThreadItemSummary, TurnSummary } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';
import { readTurnActivity } from './host.ts';
import { MessageCopy } from './message-copy.tsx';

export function isActivity(item: ThreadItemSummary) {
  return item.type !== 'userMessage' && (item.type !== 'agentMessage' || item.phase === 'commentary');
}

function activityLabel(turn: TurnSummary) {
  if (turn.status === 'inProgress') return 'Working';
  if (typeof turn.durationMs === 'number' && turn.durationMs > 0) {
    const seconds = Math.max(1, Math.round(turn.durationMs / 1000));
    const minutes = Math.floor(seconds / 60);
    return 'Worked for ' + (minutes ? minutes + 'm' + (seconds % 60 ? ' ' + seconds % 60 + 's' : '') : seconds + 's');
  }
  const messages = turn.items.filter(isActivity).filter(item => item.type === 'agentMessage').length;
  return messages + (messages === 1 ? ' previous message' : ' previous messages');
}

function ActivityItem({ item }: { item: ThreadItemSummary }) {
  if (item.type === 'agentMessage' && typeof item.text === 'string') return <p dir="auto">{item.text}</p>;
  if (item.type === 'commandExecution' && typeof item.command === 'string') {
    const output = typeof item.aggregatedOutput === 'string' ? item.aggregatedOutput : '';
    const command = item.command;
    return <details className="yard-source-activity-item">
      <summary title={command}><SquareTerminal size={14} aria-hidden="true" /><span>{item.status === 'inProgress' ? 'Running ' : 'Ran '}{command}</span></summary>
      <div className="yard-source-activity-command"><code>{command}</code><MessageCopy label="Copy command" text={command} /></div>
      {output && <pre>{output}</pre>}
      {typeof item.exitCode === 'number' && <span>Exit code {item.exitCode}</span>}
    </details>;
  }
  if (item.type === 'fileChange' && Array.isArray(item.changes)) return <details className="yard-source-activity-item">
    <summary><FilePenLine size={14} aria-hidden="true" />Changed files</summary>
    <ul>{item.changes.map((change, index) => {
      const path = record(change).path;
      return typeof path === 'string' ? <li key={index}>{path}</li> : null;
    })}</ul>
  </details>;
  if (item.type === 'reasoning' && Array.isArray(item.summary)) return <>
    {item.summary.map((line, index) => typeof line === 'string' ? <p key={index} dir="auto">{line}</p> : null)}
  </>;
  if ((item.type === 'mcpToolCall' || item.type === 'dynamicToolCall') && typeof item.tool === 'string') return <p>{item.tool}</p>;
  if (item.type === 'webSearch' && typeof item.query === 'string') return <p>{item.query}</p>;
  return null;
}

export function TurnActivity({ threadId, hostId, turn }: { threadId: string; hostId: string; turn: TurnSummary }) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<ThreadItemSummary[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const loading = useRef(false);
  const live = turn.status === 'inProgress', full = turn.itemsView === 'full';
  const items = (snapshot ?? turn.items).filter(isActivity);
  const load = useCallback(async () => {
    if (loading.current || snapshot || full || live) return;
    loading.current = true;
    setPending(true); setError(undefined);
    try { setSnapshot(await readTurnActivity(threadId, turn.id, hostId)); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { loading.current = false; setPending(false); }
  }, [snapshot, full, live, hostId, threadId, turn.id]);
  useEffect(() => { if (open && !error) void load(); }, [open, error, load]);
  return <div className="yard-source-turn-activity">
    <button type="button" aria-expanded={open} className="yard-source-turn-activity-toggle"
      onClick={() => setOpen(value => !value)}>{activityLabel(turn)} <ChevronRight size={14} aria-hidden="true" /></button>
    {open && <div className="yard-source-turn-activity-body" aria-busy={pending}>
      {pending && <p role="status">Loading activity…</p>}
      {error && <p role="alert">{error} <button type="button" className="underline" onClick={() => void load()}>Retry</button></p>}
      {items.map(item => <ActivityItem key={item.id} item={item} />)}
    </div>}
  </div>;
}
