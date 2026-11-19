import { BookOpen, ChevronRight, CircleHelp, FilePenLine, Globe, ListChecks, Plug, SquareTerminal, Wifi } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { ThreadItemSummary, TurnSummary } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';
import { readTurnActivity } from './host.ts';
import { MessageBody } from './message-body.tsx';
import { MessageCopy } from './message-copy.tsx';
import type { WorkspaceTurn } from './turn-stream.ts';

export function isActivity(item: ThreadItemSummary) {
  return item.type !== 'userMessage' && (item.type !== 'agentMessage' || item.phase === 'commentary');
}

function activityLabel(turn: TurnSummary) {
  if (turn.status === 'inProgress') return 'Working';
  const stopped = turn.status === 'interrupted';
  if (typeof turn.durationMs === 'number' && Number.isFinite(turn.durationMs) && (turn.durationMs > 0 || stopped)) {
    const seconds = Math.max(stopped ? 0 : 1, Math.round(turn.durationMs / 1000));
    const minutes = Math.floor(seconds / 60);
    return (stopped ? 'You stopped after ' : 'Worked for ') +
      (minutes ? minutes + 'm' + (seconds % 60 ? ' ' + seconds % 60 + 's' : '') : seconds + 's');
  }
  if (stopped) return 'You stopped';
  const messages = turn.items.filter(isActivity).filter(item => item.type === 'agentMessage').length;
  return messages + (messages === 1 ? ' previous message' : ' previous messages');
}

function ActivityDetails({ title, openTitle, icon, children }: { title: ReactNode; openTitle?: string; icon: ReactNode; children(): ReactNode }) {
  const [open, setOpen] = useState(false);
  const detailId = useId();
  return <div className="yard-source-activity-item">
    <button type="button" className="yard-source-activity-summary" title={typeof title === 'string' ? title : undefined}
      aria-expanded={open} aria-controls={detailId} onClick={() => setOpen(value => !value)}>
      {icon}<span>{open && openTitle ? openTitle : title}</span><ChevronRight className="yard-source-activity-caret" size={12} aria-hidden="true" />
    </button>
    {open && <div id={detailId} className="yard-source-activity-detail">{children()}</div>}
  </div>;
}

function OutputText({ label, text }: { label: string; text: string }) {
  return <div className="yard-source-activity-output">
    <pre aria-label={label} tabIndex={0}>{text}</pre>
    <MessageCopy label={'Copy ' + label.toLowerCase()} text={text} />
  </div>;
}

export function fileChangeSummary(path: string, diff: unknown) {
  const end = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1;
  const directory = path.slice(0, end), name = path.slice(end);
  let added = 0, removed = 0;
  if (typeof diff === 'string') for (const line of diff.split('\n')) {
    if (/^\+(?!\+\+ )/.test(line)) added++;
    else if (/^-(?!-- )/.test(line)) removed++;
  }
  return { directory, name, added, removed };
}

function toolLabel(item: ThreadItemSummary) {
  const tool = typeof item.tool === 'string' ? item.tool : '';
  const provider = item.type === 'mcpToolCall' ? item.server : item.namespace;
  return typeof provider === 'string' && provider ? provider + ' · ' + tool : tool;
}

function ToolDetails({ item }: { item: ThreadItemSummary }) {
  const tool = toolLabel(item);
  if (!tool) return null;
  const result = record(item.result), error = record(item.error);
  const content = item.type === 'mcpToolCall' ? result.content : item.contentItems;
  const label = item.status === 'failed' ? 'Failed ' : item.status === 'inProgress' ? 'Calling ' : 'Called ';
  return <ActivityDetails icon={<Plug size={14} aria-hidden="true" />} title={label + tool}>
    {() => <>
      {typeof item.activityProgress === 'string' && item.status === 'inProgress' && <p role="status">{item.activityProgress}</p>}
      {item.arguments != null && <OutputText label="Arguments" text={JSON.stringify(item.arguments, null, 2)} />}
      {Array.isArray(content) && content.map((value, index) => {
        const part = record(value);
        return (part.type === 'text' || part.type === 'inputText') && typeof part.text === 'string'
          ? <OutputText key={index} label="Tool output" text={part.text} /> : null;
      })}
      {result.structuredContent != null && <OutputText label="Structured result" text={JSON.stringify(result.structuredContent, null, 2)} />}
      {typeof error.message === 'string' && <p role="alert">{error.message}</p>}
    </>}
  </ActivityDetails>;
}

function ActivityItem({ item }: { item: ThreadItemSummary }) {
  if (item.type === 'agentMessage' && typeof item.text === 'string') return <MessageBody text={item.text} />;
  if (item.type === 'commandExecution' && typeof item.command === 'string') {
    const output = typeof item.aggregatedOutput === 'string' ? item.aggregatedOutput : '';
    const command = item.command;
    const verb = item.status === 'inProgress' ? 'Running ' : item.status === 'failed' ? 'Failed ' : item.status === 'declined' ? 'Declined ' : 'Ran ';
    const action = Array.isArray(item.commandActions) && item.commandActions.length === 1 ? record(item.commandActions[0]) : undefined;
    const subject = action?.type === 'read' && typeof action.name === 'string' ? action.name : undefined;
    const reading = subject && (item.status === 'inProgress' ? 'Reading ' + subject : item.status === 'completed' ? 'Read ' + subject : undefined);
    return <ActivityDetails icon={reading ? <BookOpen size={14} aria-hidden="true" /> : <SquareTerminal size={14} aria-hidden="true" />}
      title={reading || verb + command} openTitle={reading || verb + 'command'}>
      {() => <section className="yard-source-shell-log" aria-label="Shell">
        <header>Shell</header>
        <div className="yard-source-activity-command"><code><span aria-hidden="true">$ </span>{command}</code><MessageCopy label="Copy command" text={command} /></div>
        {output && <pre aria-label="Command output" tabIndex={0}>{output}</pre>}
        {typeof item.exitCode === 'number' && item.exitCode !== 0 && <p role="status">Exit code {item.exitCode}</p>}
      </section>}
    </ActivityDetails>;
  }
  if (item.type === 'fileChange') {
    const changes = Array.isArray(item.changes) ? item.changes : [];
    const rejected = changes.map(record).filter(change => typeof change.path === 'string');
    const file = rejected.length === 1 ? fileChangeSummary(String(rejected[0]!.path), rejected[0]!.diff) : undefined;
    const title = item.status === 'declined' ? (file ? <>Rejected <span className="yard-source-edit-name">{file.name}</span> +{file.added} -{file.removed}</> :
      'Rejected file changes') : item.status === 'inProgress' ? 'Editing files' : item.status === 'failed' ? 'File changes failed' : 'Changed files';
    return <ActivityDetails icon={<FilePenLine size={14} aria-hidden="true" />} title={title}>
      {() => <>
        <ul>{changes.map((value, index) => {
          const change = record(value), kind = record(change.kind);
          if (typeof change.path !== 'string') return null;
          return <li key={change.path + ':' + index}>
            <div className="yard-source-activity-file"><code>{change.path}</code>
              {typeof kind.move_path === 'string' && <code>{kind.move_path}</code>}
              <span className="text-tertiary">{kind.type === 'add' ? 'Added' : kind.type === 'delete' ? 'Deleted' : 'Modified'}</span>
            </div>
            {typeof change.diff === 'string' && change.diff && <OutputText label="Diff" text={change.diff} />}
          </li>;
        })}</ul>
        {typeof item.activityOutput === 'string' && <OutputText label="Patch output" text={item.activityOutput} />}
      </>}
    </ActivityDetails>;
  }
  if (item.type === 'reasoning' && Array.isArray(item.summary)) return <>
    {item.summary.map((line, index) => typeof line === 'string' && line ? <p key={index} dir="auto">{line}</p> : null)}
  </>;
  if (item.type === 'mcpToolCall' || item.type === 'dynamicToolCall') return <ToolDetails item={item} />;
  if (item.type === 'webSearch' && typeof item.query === 'string') return <div className="yard-source-activity-search">
    <Globe size={14} aria-hidden="true" /><span>{item.query}</span>
  </div>;
  if (item.type === 'plan' && typeof item.text === 'string') return <MessageBody text={item.text} />;
  return null;
}

type ActivityBlock = { key: string; item: ThreadItemSummary } | { key: string; tools: ThreadItemSummary[] };
function activityBlocks(items: readonly ThreadItemSummary[]) {
  const blocks: ActivityBlock[] = [];
  for (const item of items) {
    const tail = blocks.at(-1);
    if (item.type === 'agentMessage' || item.type === 'plan') blocks.push({ key: item.id, item });
    else if (tail && 'tools' in tail) tail.tools.push(item);
    else blocks.push({ key: item.id, tools: [item] });
  }
  return blocks;
}

function ActivityGroup({ items }: { items: ThreadItemSummary[] }) {
  if (items.length === 1) return <ActivityItem item={items[0]!} />;
  const filePaths = new Set(items.flatMap(item => item.type === 'fileChange' && Array.isArray(item.changes) ?
    item.changes.flatMap(change => typeof record(change).path === 'string' ? [record(change).path] : []) : []));
  const edited = items.some(item => item.type === 'fileChange');
  const read = items.some(item => item.type === 'commandExecution' && Array.isArray(item.commandActions) &&
    item.commandActions.some(action => ['read', 'listFiles', 'search'].includes(String(record(action).type))));
  const ran = items.filter(item => item.type === 'commandExecution' && (!Array.isArray(item.commandActions) ||
    !item.commandActions.length || item.commandActions.some(action => record(action).type === 'unknown'))).length;
  const searched = items.some(item => item.type === 'webSearch');
  const called = items.some(item => ['mcpToolCall', 'dynamicToolCall', 'collabAgentToolCall'].includes(item.type));
  const labels = [edited && (filePaths.size === 1 ? 'edited a file' : 'edited files'),
    read && 'read files', ran > 0 && (ran === 1 ? 'ran a command' : 'ran commands'),
    searched && 'searched the web', called && 'used tools'].filter((value): value is string => !!value);
  const reasoning = items.some(item => item.type === 'reasoning' && Array.isArray(item.summary) && item.summary.some(Boolean));
  if (!labels.length && !reasoning) return null;
  const sentence = labels.join(', ') || 'thinking';
  const Icon = edited ? FilePenLine : searched && !read && !ran ? Globe : called && !ran ? Plug : read && !ran ? BookOpen : SquareTerminal;
  return <ActivityDetails title={sentence[0]!.toUpperCase() + sentence.slice(1)} icon={<Icon size={14} aria-hidden="true" />}>
    {() => <div className="yard-source-live-activity">
      {items.map(item => <ActivityItem key={item.id} item={item} />)}
    </div>}
  </ActivityDetails>;
}

export function TurnActivity({ threadId, hostId, turn, awaitingEdit, pendingRequest, waitingForInput, externalInput }: {
  threadId: string; hostId: string; turn: WorkspaceTurn; awaitingEdit?: string; pendingRequest?: boolean;
  waitingForInput?: boolean; externalInput?: string;
}) {
  const bodyId = useId();
  const [expanded, setExpanded] = useState<boolean>();
  const [snapshot, setSnapshot] = useState<ThreadItemSummary[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const loading = useRef(false);
  const live = turn.status === 'inProgress', full = turn.itemsView === 'full';
  const items = (snapshot ?? turn.items).filter(item => {
    if (!isActivity(item) || item.id === awaitingEdit) return false;
    if (item.type === 'agentMessage' || item.type === 'plan') return typeof item.text === 'string' && !!item.text.trim();
    if (item.type === 'reasoning') return Array.isArray(item.summary) && item.summary.some(Boolean);
    return true;
  });
  const failed = turn.status === 'failed', stopped = turn.status === 'interrupted';
  const open = failed || (expanded ?? (live && (!!waitingForInput || items.length > 0 || !!turn.retryMessage)));
  const thinking = live && !items.length && !pendingRequest;
  const load = useCallback(async () => {
    if (loading.current || snapshot || full || live) return;
    loading.current = true;
    setPending(true); setError(undefined);
    try { setSnapshot(await readTurnActivity(threadId, turn.id, hostId)); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { loading.current = false; setPending(false); }
  }, [snapshot, full, live, hostId, threadId, turn.id]);
  useEffect(() => { if (open && !error) void load(); }, [open, error, load]);
  const retry = turn.retryMessage && <p className="yard-source-waiting-activity" dir="auto">
    <Wifi size={14} aria-hidden="true" />{turn.retryMessage}
  </p>;
  const body = <>
    {pending && <p role="status">Loading activity…</p>}
    {error && <p role="alert">{error} <button type="button" className="underline" onClick={() => void load()}>Retry</button></p>}
    {retry}
    {activityBlocks(items).map(block => 'tools' in block ?
      <ActivityGroup key={block.key} items={block.tools} /> : <ActivityItem key={block.key} item={block.item} />)}
  </>;
  if (failed) return items.length || turn.retryMessage || pending || error ?
    <div className="yard-source-turn-activity-body yard-source-terminal-activity" aria-busy={pending}>{body}</div> : null;
  return <div className="yard-source-turn-activity">
    {thinking && !turn.retryMessage ? <p className="yard-source-thinking" role="status">Thinking</p> :
      stopped && !items.length && !turn.retryMessage && full ?
      <p className="yard-source-turn-activity-toggle">{activityLabel(turn)}</p> :
      live && !items.length && (!waitingForInput || externalInput !== undefined) ?
      turn.retryMessage ? null : <span className="yard-source-turn-activity-toggle">{activityLabel(turn)}</span> :
      <button type="button" aria-controls={bodyId} aria-expanded={open} className="yard-source-turn-activity-toggle"
        onClick={() => setExpanded(!open)}>{activityLabel(turn)} <ChevronRight size={14} aria-hidden="true" /></button>}
    {open && <div id={bodyId} className="yard-source-turn-activity-body" aria-busy={pending}>
      {body}
      {thinking && turn.retryMessage && <p className="yard-source-thinking" role="status">Thinking</p>}
      {waitingForInput && <>
        {externalInput === undefined
          ? <p className="yard-source-waiting-activity"><CircleHelp size={14} aria-hidden="true" />Asking questions</p>
          : <p className="yard-source-waiting-activity" dir="auto">{externalInput} requests information</p>}
        <p className="yard-source-waiting-activity" role="status"><ListChecks size={14} aria-hidden="true" />Waiting for your answer</p>
      </>}
    </div>}
  </div>;
}
