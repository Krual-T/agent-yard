import { useWorkspaceLocale, getWorkspaceLocale } from '../../platform/i18n.ts';
import { Clock } from 'lucide-react';
import { lazy, Suspense, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { AppServerItem, AppServerThread } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';
import { readTurnActivity } from '../../platform/host.ts';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import { MessageActions } from '../messages/message-actions.tsx';
import { McpCallOutput } from './mcp-call-output.tsx';
import { McpAppCard } from './mcp-app.tsx';
import { mcpAppUri } from './mcp-app-model.ts';
import { WorkspaceOutputLinks } from '../markdown/message-markdown.tsx';
import { citationFile } from '../messages/message-directives.ts';
import { useFileContextMenu } from '../files/file-context-menu.tsx';
import { AgentLink, collectTurnAgents, emptySubagents, receivers, subagentTitle, type OpenSubagent } from './turn-agents.tsx';
import type { Elicitation } from './turn-elicitation.tsx';
import { activityIconsForItem, activityIconsForToolIcons, displayItemEntries, extractAcpSubagentFromItem, formatCommandSemantics, hasDisplayContent, insertRequestActivity, isActiveScheduledSleep, isActivity, isDisplayBubble, isDisplayReadableReply, isHiddenDynamicTool, isPendingActivity, isRequestActivity, keepsMcpItem, parseCommandSemantics, readRequestActivity, semanticActionCategory, sshCommandDetails, subscribeRequestActivity, transcriptActivityLabel, unwrapCommandWrapper } from '@agent-yard/agent-core';
import type { DisplayItemEntry, TurnStream, WorkspaceTurn } from '@agent-yard/agent-core';
import { ActivityShimmer } from '../../ui/activity-shimmer.tsx';
import { ActivityGlyph } from '../../ui/activity-glyph.tsx';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { FileTypeIcon } from '../../ui/file-type-icon.tsx';
import { loadMessageReader } from '../conversation/load-message-reader.ts';
import { ConversationImages } from '../conversation/conversation-images.tsx';
import { activityRange } from '@agent-yard/agent-core';
import { ApprovalReviewActivity } from './turn-state-notices.tsx';
import { fileFromLink } from '../outputs/output-types.ts';
import {
  activityGroupOpenBucket, activityLabel, formatActivityDuration, formatStepDuration, groupImageViews, imageViewCount, imageViewPaths,
  isFailedToolItem, isImageView, isPythonExecution, isRunningToolItem, isStandaloneSummaryTool, itemElapsedMs, pythonExecutionLabel,
  pythonExecutionOutput, resolveActivityGroupOpen, shouldExpandToolContentOnly, userInputQuestions, workingActivityLabel, workingElapsedMs,
  type ActivityGroupOpenOverride, type ActivityGroupPhase,
} from './turn-activity-model.ts';

function WorkingLabel({ turn }: { turn: WorkspaceTurn }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number | undefined;
    const update = () => setNow(Date.now());
    const syncVisibility = () => {
      window.clearInterval(timer);
      if (document.hidden) return;
      update();
      timer = window.setInterval(update, 1_000);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);
  return <>{workingActivityLabel(workingElapsedMs(turn, now))}</>;
}

type ActivityHeading = { title: ReactNode; openTitle?: string; icon?: ReactNode; status?: unknown; description?: ReactNode; headerAction?: ReactNode };
function ActivityDetails({ title, openTitle, icon, status, description, headerAction, grouped, open: controlledOpen, onToggle, onOpen, children }: ActivityHeading & {
  grouped?: boolean; open?: boolean; onToggle?(next: boolean): void; onOpen?(): void; children(): ReactNode;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  const detailId = useId();
  const running = status === 'inProgress' || status === 'running' || status === 'in_progress';
  const dataStatus = running ? 'running' : status === 'failed' ? 'failed' : undefined;
  return <div className="yard-source-activity-item">
    <button type="button" className="yard-source-activity-summary" data-activity-status={dataStatus}
      data-grouped={grouped ? '' : undefined}
      title={typeof title === 'string' ? title : undefined}
      data-source-inspect aria-expanded={open} aria-controls={open ? detailId : undefined} onClick={() => {
        const next = !open;
        if (next) onOpen?.();
        if (onToggle) onToggle(next);
        else setLocalOpen(next);
      }}>
      {icon}<span>{open && openTitle ? openTitle : running && typeof title === 'string'
        ? <ActivityShimmer text={title} /> : title}</span>{description}{headerAction}<WorkspaceIcon name="toolChevron" className="yard-source-activity-caret" size={14} />
    </button>
    {open && <div id={detailId} className="yard-source-activity-detail">{children()}</div>}
  </div>;
}

function displayedCommand(command: string) {
  const unwrapped = unwrapCommandWrapper(command);
  const wrapped = unwrapped.trim().match(/^(?:(?:\/[^/\s]+)*\/)?(?:bash|zsh|sh|dash|ash)\s+-[a-zA-Z]*c\s+([\s\S]+)$/);
  if (!wrapped) return unwrapped;
  const argument = wrapped[1]!;
  if (argument.startsWith("'") && argument.endsWith("'")) return argument.slice(1, -1).replace(/'"'"'/g, "'");
  if (argument.startsWith('"') && argument.endsWith('"')) return argument.slice(1, -1).replace(/\\"/g, '"');
  return argument;
}

function ShellOutput({ item, command }: { item: AppServerItem; command: string }) {
  const [commandExpanded, setCommandExpanded] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const ssh = sshCommandDetails(command);
  const visibleCommand = ssh?.innerCommand && !showRaw ? ssh.innerCommand : command;
  const output = typeof item.aggregatedOutput === 'string' ? item.aggregatedOutput : '';
  const hasOutput = /\S/.test(output);
  const running = item.status === 'inProgress';
  const stopped = item.status === 'interrupted' || item.status === 'declined';
  const success = item.status === 'completed' && item.exitCode === 0;
  return <section className="yard-source-shell-log bg-secondary-soft-alpha" aria-label={ssh ? 'SSH' : 'Shell'}>
    {ssh ? <header className="yard-source-shell-header">
      <div className="yard-source-shell-header-main">
        <span>SSH · {ssh.host}</span>
        {ssh.cwd && <code className="yard-source-shell-cwd" title={ssh.cwd}>{ssh.cwd}</code>}
      </div>
      {ssh.innerCommand && <button type="button" className="yard-source-shell-raw-toggle" aria-pressed={showRaw}
        onClick={() => setShowRaw(value => !value)}>{showRaw ? 'Unwrapped' : 'Raw'}</button>}
    </header> : <header>Shell</header>}
    <div className="yard-source-activity-command">
      <button type="button" className="yard-source-shell-command-line" aria-expanded={commandExpanded}
        aria-label={'$ ' + visibleCommand} onClick={() => setCommandExpanded(value => !value)}>
        <span aria-hidden="true">$</span><code>{visibleCommand}</code>
      </button>
      <MessageCopy label="Copy command" text={visibleCommand} />
    </div>
    <div className="yard-source-shell-output">
      <div className="yard-source-shell-output-scroll" role="region" aria-label="Command output" tabIndex={0}>
        <pre><code>{hasOutput ? output : running ? '' : 'No output'}</code></pre>
      </div>
      {hasOutput && <MessageCopy label="Copy output" text={output} />}
    </div>
    <footer>{!running && (success ? <><WorkspaceIcon name="toolSuccess" size={12} />Success</> :
      stopped ? item.status === 'declined' ? 'Declined' : 'Stopped' :
      'Exit code ' + (typeof item.exitCode === 'number' ? item.exitCode : 'unknown'))}</footer>
  </section>;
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

function humanize(value: unknown) {
  return typeof value === 'string' ? value.replace(/[_-]+/g, ' ').trim() : '';
}

function sentence(text: string) { return text.charAt(0).toUpperCase() + text.slice(1); }

function ToolResult({ item }: { item: AppServerItem }) {
  const result = record(item.result), error = record(item.error);
  const content = item.contentItems;
  return <>
      {typeof item.activityProgress === 'string' && item.status === 'inProgress' && <p role="status">{item.activityProgress}</p>}
      {item.arguments != null && <OutputText label="Arguments" text={JSON.stringify(item.arguments, null, 2)} />}
      {Array.isArray(content) && content.map((value, index) => {
        const part = record(value);
        return (part.type === 'text' || part.type === 'inputText') && typeof part.text === 'string'
          ? <OutputText key={index} label="Tool output" text={part.text} /> : null;
      })}
      {result.structuredContent != null && <OutputText label="Structured result" text={JSON.stringify(result.structuredContent, null, 2)} />}
      {typeof error.message === 'string' && <p role="alert">{error.message}</p>}
  </>;
}

function commandAction(item: AppServerItem) {
  return Array.isArray(item.commandActions) && item.commandActions.length === 1 ? record(item.commandActions[0]) : {};
}

function canParseCommandSemantics(item: AppServerItem) {
  return !Array.isArray(item.commandActions) || item.commandActions.length === 0 ||
    item.commandActions.every(action => record(action).type === 'unknown');
}

function isExplorationCommand(item: AppServerItem) {
  if (item.type !== 'commandExecution' && item.type !== 'exec') return false;
  if (Array.isArray(item.commandActions) && item.commandActions.some(action =>
    ['read', 'listFiles', 'search'].includes(String(record(action).type)))) return true;
  if (typeof item.command !== 'string') return false;
  const category = semanticActionCategory(parseCommandSemantics(item.command));
  return category === 'read' || category === 'search' || category === 'listFiles' || category === 'explore';
}

function toolIcon(item: AppServerItem, active = item.status === 'inProgress'): ReactNode {
  const icons = activityIconsForItem(item);
  if (!icons) return item.type === 'mcpToolCall' ? <WorkspaceIcon name="toolMcp" /> : undefined;
  return <ActivityGlyph key={item.id} icons={icons} active={active} />;
}

function toolHeading(item: AppServerItem, status = item.status): ActivityHeading {
  if ((item.type === 'commandExecution' || item.type === 'exec') && typeof item.command === 'string') {
    const locale = getWorkspaceLocale(), zh = locale === 'zh-CN';
    const verb = status === 'inProgress' ? (zh ? '正在运行 ' : 'Running ') : status === 'declined' ? (zh ? '已拒绝 ' : 'Declined ') :
      status === 'interrupted' ? (zh ? '已停止 ' : 'Stopped ') : (zh ? '已运行 ' : 'Ran ');
    const openTitle = verb + (zh ? '命令' : 'command');
    const action = commandAction(item), live = status === 'inProgress';
    const summary = typeof item.commandSummary === 'string' && item.commandSummary.trim()
      ? item.commandSummary.trim()
      : undefined;
    if (summary) {
      const ssh = sshCommandDetails(item.command);
      const description = ssh && !summary.toLowerCase().includes(ssh.host.toLowerCase())
        ? <span className="yard-source-activity-host">· {ssh.host}</span>
        : undefined;
      return { title: summary, openTitle, icon: toolIcon(item, status === 'inProgress'), status, ...(description ? { description } : {}) };
    }
    if (live || status === 'completed') {
      if (action.type === 'read' && typeof action.name === 'string') return {
        title: (zh ? (live ? '正在读取 ' : '已读取 ') : live ? 'Reading ' : 'Read ') + action.name, icon: toolIcon(item, status === 'inProgress'), status };
      if (action.type === 'listFiles') return {
        title: (zh ? (live ? '正在列出文件' : '已列出文件') : live ? 'Listing files' : 'Listed files') + (typeof action.path === 'string' && action.path ? (zh ? ' · ' : ' in ') + action.path : ''),
        icon: toolIcon(item, status === 'inProgress'), status };
      if (action.type === 'search') return {
        title: (zh ? (live ? '正在搜索 ' : '已搜索 ') : live ? 'Searching for ' : 'Searched for ') + (typeof action.query === 'string' && action.query || (zh ? '文件' : 'files')) +
          (typeof action.path === 'string' && action.path ? (zh ? ' · ' : ' in ') + action.path : ''),
        icon: toolIcon(item, status === 'inProgress'), status };
    }
    if (canParseCommandSemantics(item)) {
      const parsed = parseCommandSemantics(item.command);
      if (parsed) {
        return { title: formatCommandSemantics(parsed, { status: typeof status === 'string' ? status : undefined, locale }), openTitle,
          icon: toolIcon(item, status === 'inProgress'), status };
      }
    }
    return { title: verb + item.command, openTitle, icon: toolIcon(item, status === 'inProgress'), status };
  }
  if (item.type === 'fileChange') {
    const changes = Array.isArray(item.changes) ? item.changes : [];
    const rejected = changes.map(record).filter(change => typeof change.path === 'string');
    const file = rejected.length === 1 ? fileChangeSummary(String(rejected[0]!.path), rejected[0]!.diff) : undefined;
    const title = item.status === 'declined' ? (file ? <>Rejected <span className="yard-source-edit-name">{file.name}</span> +{file.added} -{file.removed}</> :
      'Rejected file changes') : item.status === 'inProgress' ? 'Editing files' : item.status === 'failed' ? 'File changes failed' : 'Changed files';
    return { title, icon: toolIcon(item, status === 'inProgress'), status };
  }
  if (item.type === 'webSearch') {
    const action = record(item.action), running = status === 'inProgress';
    const query = typeof item.query === 'string' && item.query || typeof action.query === 'string' && action.query || '';
    const title = action.type === 'openPage' ? (running ? 'Opening page' : 'Opened page') :
      action.type === 'findInPage' ? (running ? 'Finding in page' : 'Searched within page') :
        (running ? 'Searching the web' : 'Searched the web') + (query ? ' for ' + query : '');
    return { title, icon: toolIcon(item, status === 'inProgress'), status };
  }
  if (item.type === 'mcpToolCall' && typeof item.activityLabel === 'string' && item.activityLabel.trim()) {
    const label = item.activityLabel.trim();
    const prefix = status === 'failed' && !/^failed\b/i.test(label)
      ? 'Failed: '
      : status === 'interrupted' && !/^stopped\b/i.test(label)
        ? 'Stopped: '
        : '';
    return { title: prefix + label, icon: toolIcon(item, status === 'inProgress'), status };
  }
  return { title: sentence(humanize(item.tool)), icon: item.type === 'mcpToolCall' ? toolIcon(item, status === 'inProgress') : undefined, status };
}

function ToolContent({ item }: { item: AppServerItem }) {
  const workspace = useContext(WorkspaceOutputLinks);
  if (item.type === 'commandExecution' && typeof item.command === 'string') {
    return <ShellOutput item={item} command={displayedCommand(item.command)} />;
  }
  if (item.type === 'fileChange') {
    const changes = Array.isArray(item.changes) ? item.changes : [];
    const artifact = record(item.artifact);
    const artifactPath = typeof artifact.path === 'string' ? artifact.path : undefined;
    const artifactFile = workspace && artifact.userFacing === true && artifactPath
      ? fileFromLink(artifactPath, workspace.cwd)
      : undefined;
    const artifactName = typeof artifact.name === 'string' ? artifact.name : undefined;
    const artifactSummary = typeof artifact.summary === 'string' ? artifact.summary : undefined;
    return <>
        {artifactFile && workspace && <button type="button" className="yard-source-activity-file-link yard-source-artifact-card"
          onClick={() => workspace.open(artifactFile)} title={artifactSummary || artifactFile.path}>
          <FileTypeIcon name={artifactFile.name} size={16} />
          <span><strong>{artifactName || artifactFile.name}</strong>{artifactSummary && <small>{artifactSummary}</small>}
            {artifact.requestFeedback === true && <small>Review requested</small>}</span>
        </button>}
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
      </>;
  }
  return item.type === 'mcpToolCall' ? <McpCallOutput item={item} /> : <ToolResult item={item} />;
}

function SleepActivityItem({ item, live, nowMs }: { item: AppServerItem; live: boolean; nowMs?: number }) {
  const running = live && (item.status === 'inProgress' || item.status === 'in_progress' || item.status === 'running');
  const isScheduled = item.mode === 'scheduled';
  const scheduleState = typeof item.scheduleState === 'string' ? item.scheduleState : undefined;
  const fireAtMs = typeof item.fireAtMs === 'number' && Number.isFinite(item.fireAtMs) ? item.fireAtMs : undefined;
  const [clock, setNow] = useState(Date.now);
  const now = Math.max(clock, nowMs ?? Date.now());
  const scheduledActive = isActiveScheduledSleep(item, now);
  const scheduledCancelled = isScheduled && (scheduleState === 'cancelled' || item.status === 'failed' || item.status === 'error');
  const rawCron = typeof item.cronExpression === 'string' && item.cronExpression.trim() ? item.cronExpression.trim() : undefined;
  const hasScheduledCountdown = scheduledActive && fireAtMs != null && !rawCron;
  const ticking = isScheduled ? (hasScheduledCountdown && now < fireAtMs!) : running;
  useEffect(() => {
    if (!ticking) return;
    let timer: number | undefined;
    const update = () => setNow(Date.now());
    const syncVisibility = () => {
      window.clearInterval(timer);
      if (document.hidden) return;
      update();
      timer = window.setInterval(update, 1_000);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [ticking]);

  const durationMs = typeof item.durationMs === 'number' && Number.isFinite(item.durationMs) && item.durationMs > 0
    ? item.durationMs
    : 0;
  const startedAtMs = typeof item.startedAtMs === 'number' && Number.isFinite(item.startedAtMs)
    ? item.startedAtMs
    : undefined;
  const prompt = typeof item.prompt === 'string' && item.prompt.trim() ? item.prompt.trim() : undefined;
  const cron = typeof item.cronExpression === 'string' && item.cronExpression.trim() ? item.cronExpression.trim() : undefined;
  const condition = typeof item.timerCondition === 'string' && item.timerCondition.trim() ? item.timerCondition.trim() : undefined;
  const output = typeof item.output === 'string' && item.output.trim() ? item.output.trim() : undefined;
  const interrupted = item.status === 'failed' || item.status === 'interrupted';

  const durationLabel = durationMs > 0 ? formatActivityDuration(durationMs) : undefined;
  const elapsedMs = running && startedAtMs != null ? Math.max(0, now - startedAtMs) : undefined;
  const remainingMs = running && durationMs > 0 && elapsedMs != null ? Math.max(0, durationMs - elapsedMs) : undefined;
  const progressPct = running && durationMs > 0 && elapsedMs != null
    ? Math.max(2, Math.min(100, Math.round((elapsedMs / durationMs) * 100)))
    : undefined;

  const scheduledCountdownActive = hasScheduledCountdown && now < fireAtMs!;
  const scheduledCronActive = scheduledActive && !!cron;
  const scheduledBaseTitle = durationLabel ? `Scheduled ${durationLabel} timer` : 'Scheduled timer';
  const scheduledProgressPct = scheduledCountdownActive && durationMs > 0
    ? Math.max(2, Math.min(100, Math.round(((durationMs - Math.max(0, fireAtMs! - now)) / durationMs) * 100)))
    : undefined;

  const title = isScheduled
    ? (scheduledCancelled
        ? (durationLabel ? `Schedule cancelled (${durationLabel})` : 'Schedule cancelled')
        : scheduledCronActive
          ? `Scheduled cron ${cron}`
          : scheduledCountdownActive
            ? `${scheduledBaseTitle} · ${formatActivityDuration(Math.max(0, fireAtMs! - now))} left`
            : scheduledBaseTitle)
    : cron
      ? (running ? `Scheduling cron ${cron}` : `Scheduled cron ${cron}`)
      : running
        ? (remainingMs != null && durationLabel
            ? (remainingMs >= 1_000 ? `Waiting ${durationLabel} · ${formatActivityDuration(remainingMs)} left` : `Waiting ${durationLabel} · waking up`)
            : elapsedMs != null && elapsedMs >= 1_000
              ? `Waiting · ${formatActivityDuration(elapsedMs)}`
              : durationLabel ? `Waiting ${durationLabel}` : 'Waiting')
        : interrupted
          ? (durationLabel ? `Wait interrupted (${durationLabel})` : 'Wait interrupted')
          : (durationLabel ? `Waited ${durationLabel}` : 'Waited');

  if (isScheduled) {
    if (scheduledCronActive || scheduledCountdownActive) {
      return (
        <div className="yard-sleep-live-card" role="status" data-sleep-status="scheduled">
          <div className="yard-sleep-live-head">
            <Clock size={14} className="yard-sleep-icon-live" aria-hidden="true" />
            <ActivityShimmer text={title} active={scheduledCountdownActive} />
            {condition && condition !== 'never' && (
              <span className="yard-sleep-badge">until {condition}</span>
            )}
          </div>
          {scheduledProgressPct !== undefined && (
            <div className="yard-sleep-progress-track" aria-hidden="true">
              <span className="yard-sleep-progress-fill" style={{ width: `${scheduledProgressPct}%` }} />
            </div>
          )}
          {prompt && <p className="yard-sleep-live-prompt" dir="auto">{prompt}</p>}
        </div>
      );
    }
    const scheduledStatus = scheduledCancelled ? 'cancelled' : 'completed';
    const hasScheduledDetail = !!(prompt || cron || condition || output);
    if (!hasScheduledDetail) {
      return (
        <p className="yard-source-waiting-activity" data-sleep-status={scheduledStatus}>
          <Clock size={14} className="yard-sleep-icon" aria-hidden="true" />
          {title}
        </p>
      );
    }
    return (
      <ActivityDetails
        icon={<Clock size={14} className="yard-sleep-icon" aria-hidden="true" />}
        title={title}
        description={prompt ? <span className="yard-sleep-summary-prompt" title={prompt}>{prompt}</span> : undefined}
      >
        {() => (
          <div className="yard-sleep-detail" data-sleep-status={scheduledStatus}>
            <div className="yard-sleep-detail-meta">
              {durationLabel && <span className="yard-sleep-badge">Timer · {durationLabel}</span>}
              {cron && <span className="yard-sleep-badge">Cron · {cron}</span>}
              {condition && condition !== 'never' && <span className="yard-sleep-badge">Cancel on · {condition}</span>}
            </div>
            {prompt && <p className="yard-sleep-detail-prompt" dir="auto">{prompt}</p>}
            {output && <OutputText label="Wait output" text={output} />}
          </div>
        )}
      </ActivityDetails>
    );
  }

  if (running) {
    return (
      <div className="yard-sleep-live-card" role="status" data-sleep-status="running">
        <div className="yard-sleep-live-head">
          <Clock size={14} className="yard-sleep-icon-live" aria-hidden="true" />
          <ActivityShimmer text={title} />
          {condition && condition !== 'never' && (
            <span className="yard-sleep-badge">until {condition}</span>
          )}
        </div>
        {progressPct !== undefined && (
          <div className="yard-sleep-progress-track" aria-hidden="true">
            <span className="yard-sleep-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        )}
        {prompt && <p className="yard-sleep-live-prompt" dir="auto">{prompt}</p>}
      </div>
    );
  }

  const hasDetail = !!(prompt || cron || condition || output);
  if (!hasDetail) {
    return (
      <p className="yard-source-waiting-activity" data-sleep-status="completed">
        <Clock size={14} className="yard-sleep-icon" aria-hidden="true" />
        {title}
      </p>
    );
  }

  return (
    <ActivityDetails
      icon={<Clock size={14} className="yard-sleep-icon" aria-hidden="true" />}
      title={title}
      description={prompt ? <span className="yard-sleep-summary-prompt" title={prompt}>{prompt}</span> : undefined}
    >
      {() => (
        <div className="yard-sleep-detail" data-sleep-status={interrupted ? 'interrupted' : 'completed'}>
          <div className="yard-sleep-detail-meta">
            {durationLabel && <span className="yard-sleep-badge">Timer · {durationLabel}</span>}
            {cron && <span className="yard-sleep-badge">Cron · {cron}</span>}
            {condition && condition !== 'never' && <span className="yard-sleep-badge">Cancel on · {condition}</span>}
          </div>
          {prompt && <p className="yard-sleep-detail-prompt" dir="auto">{prompt}</p>}
          {output && <OutputText label="Wait output" text={output} />}
        </div>
      )}
    </ActivityDetails>
  );
}

function ActivityItem({ item, live, threadId, hostId, subagents, openSubagent, displayText, nowMs }: {
  item: AppServerItem; live: boolean; threadId: string; hostId: string;
  subagents: ReadonlyMap<string, AppServerThread>; openSubagent?: OpenSubagent; displayText?: string; nowMs?: number;
}) {
  if (isImageView(item)) {
    const paths = imageViewPaths(item);
    const count = imageViewCount(item);
    return <ActivityDetails icon={<WorkspaceIcon name="toolImage" />}
      title={count === 1 ? 'Viewed an image' : 'Viewed ' + count + ' images'}>
      {() => <ConversationImages images={paths.map(path => ({ path, name: path.split(/[\\/]/).at(-1) || 'image.png' }))}
        hostId={hostId} label="Inspected image" className="yard-source-inspected-images" />}
    </ActivityDetails>;
  }
  if (item.type === 'userInputResponse' || item.type === 'user-input-response') {
    const completed = item.completed !== false;
    const questions = userInputQuestions(item);
    const noun = questions.length === 1 ? 'question' : 'questions';
    if (!completed) return <p className="yard-source-waiting-activity">Asking {noun}</p>;
    if (questions.length === 0) return <p className="yard-source-waiting-activity">
      <WorkspaceIcon name="toolQuestion" size={14} />Asked 0 questions
    </p>;
    return <ActivityDetails title={<>Asked <span className="yard-source-request-count">{questions.length} {noun}</span></>}
      icon={<WorkspaceIcon name="toolQuestion" />}>
      {() => <div className="yard-source-request-detail yard-source-question-detail">
        {questions.map(({ id, question, answers }) => <div className="yard-source-question-answer" key={id}>
          <p dir="auto">{question}</p>
          <p dir="auto" className="yard-source-request-result">{answers.length ? answers.join(', ') : 'No answer provided'}</p>
        </div>)}
      </div>}
    </ActivityDetails>;
  }
  if (isPythonExecution(item)) {
    const running = item.status === 'running' || item.status === 'inProgress' || item.status === 'in_progress';
    const label = pythonExecutionLabel(item, running);
    const code = typeof item.code === 'string' ? item.code : '';
    const output = pythonExecutionOutput(item);
    if (!code && !output) return <p className="yard-source-waiting-activity" role="status">{label}</p>;
    return <ActivityDetails title={label} status={running ? 'inProgress' : undefined}>
      {() => <>
        {code && <OutputText label="Python" text={code} />}
        {output && <OutputText label="Output" text={output} />}
      </>}
    </ActivityDetails>;
  }
  if (isRequestActivity(item) && item.type === 'yardInputRequest') {
    const noun = item.questions.length === 1 ? 'question' : 'questions';
    const answers = item.answers;
    if (!answers) return <p className="yard-source-waiting-activity">Asking {noun}</p>;
    return <ActivityDetails title={<>Asked <span className="yard-source-request-count">{item.questions.length} {noun}</span></>}
      icon={<WorkspaceIcon name="toolQuestion" />}>
      {() => <div className="yard-source-request-detail yard-source-question-detail">
        {item.questions.map(({ id, question }, index) => <div className="yard-source-question-answer" key={id}>
          <p dir="auto">{question}</p>
          <p dir="auto" className="yard-source-request-result">{answers[index] ?? 'No answer provided'}</p>
        </div>)}
      </div>}
    </ActivityDetails>;
  }
  if (isRequestActivity(item) && item.type === 'yardMcpRequest') {
    if (!item.outcome) return <p className="yard-source-waiting-activity" dir="auto">{item.serverName} requests information</p>;
    const action = item.outcome === 'accept' ? 'Accepted' : item.outcome === 'decline' ? 'Declined' :
      item.outcome === 'cancel' ? 'Cancelled' : 'Completed';
    return <ActivityDetails title={item.serverName + ' requested information'} icon={<WorkspaceIcon name="toolHand" />}>
      {() => <div className="yard-source-request-detail">
        {typeof item.message === 'string' && item.message && <p dir="auto">{item.message}</p>}
        <p className="yard-source-request-result">{action}</p>
      </div>}
    </ActivityDetails>;
  }
  if (item.type === 'agentMessage' && (displayText !== undefined || typeof item.text === 'string')) return <article>
    <h4 className="sr-only">ChatGPT said:</h4><MessageBody text={displayText ?? String(item.text ?? '')} normalized={displayText !== undefined} streaming={live} />
  </article>;
  if (item.type === 'contextCompaction' || item.type === 'context-compaction') {
    const complete = item.completed !== false;
    const title = complete ? item.source === 'manual' ? 'Context compacted' : 'Context automatically compacted'
      : live ? 'Compacting context' : 'Context compaction interrupted';
    return <p className="yard-source-waiting-activity" role="status" data-source-context-compaction="">
      <WorkspaceIcon name="contextCompaction" size={14} />{title}
    </p>;
  }
  if (item.type === 'sleep') {
    return <SleepActivityItem item={item} live={live} nowMs={nowMs} />;
  }
  if (item.type === 'automaticApprovalReview' || item.type === 'automatic-approval-review') return <ApprovalReviewActivity item={item} active={live} />;
  if (item.type === 'collabAgentToolCall' || item.type === 'multi-agent-action') {
    const ids = receivers(item, threadId);
    const action = item.tool;
    const status = item.status;
    const title = action === 'spawnAgent' ? status === 'inProgress' ? 'Creating an agent' : status === 'failed' ? 'Could not create agent' :
      ids.length > 1 ? 'Created ' + ids.length + ' agents' : 'Created an agent'
      : action === 'resumeAgent' ? 'Resumed an agent' : action === 'closeAgent' ? 'Closed an agent' :
        action === 'interruptAgent' ? 'Interrupted an agent' : 'Sent a message to an agent';
    return <ActivityDetails icon={<WorkspaceIcon name="toolAgent" />} title={title} status={status}>
      {() => <div className="yard-source-agent-task">
        {typeof item.prompt === 'string' && item.prompt && <MessageBody text={item.prompt} />}
        {ids.map(id => <AgentLink key={id} id={id} name={subagentTitle(subagents.get(id))} open={openSubagent} />)}
      </div>}
    </ActivityDetails>;
  }
  if (item.type === 'subAgentActivity' || item.type === 'subagent-activity') {
    const id = typeof item.agentThreadId === 'string' ? item.agentThreadId : undefined;
    const path = typeof item.agentPath === 'string' ? item.agentPath : undefined;
    const kind = typeof item.kind === 'string' ? item.kind : '';
    const status = kind === 'started' ? 'running' : kind === 'completed' ? 'completed' :
      kind === 'interrupted' ? 'interrupted' : undefined;
    const title = kind === 'started' ? 'Started an agent' : kind === 'completed' ? 'Agent completed' :
      kind === 'interrupted' ? 'Agent interrupted' : 'Agent activity';
    return <ActivityDetails icon={<WorkspaceIcon name="toolAgent" />} title={title} status={status}>
      {() => <div className="yard-source-agent-task">
        {id && <AgentLink id={id} name={subagentTitle(subagents.get(id))} status={status} open={openSubagent} />}
        {path && <code>{path}</code>}
      </div>}
    </ActivityDetails>;
  }
  return null;
}

const groupedTools = new Set([
  'commandExecution', 'exec', 'fileChange', 'patch', 'mcpToolCall', 'mcp-tool-call',
  'dynamicToolCall', 'dynamic-tool-call', 'webSearch', 'web-search',
]);
type ActivityBlock = { key: string; item: AppServerItem; appUri?: string } | { key: string; tools: AppServerItem[] };

function activityBlocks(items: readonly AppServerItem[], live: boolean) {
  const blocks: ActivityBlock[] = [];
  for (const item of items) {
    const tail = blocks.at(-1);
    const appUri = (live || item.status !== 'inProgress') ? mcpAppUri(item) : undefined;
    if (appUri) blocks.push({ key: item.id, item, appUri });
    else if (!groupedTools.has(item.type)) blocks.push({ key: item.id, item });
    else if (tail && 'tools' in tail) tail.tools.push(item);
    else blocks.push({ key: item.id, tools: [item] });
  }
  return blocks;
}

const SummaryHeading = lazy(async () => {
  try {
    const { latestReasoningHeading } = await loadMessageReader();
    return { default: ({ summary }: { summary: string }) =>
      <ActivityShimmer text={latestReasoningHeading(summary) ?? 'Thinking'} /> };
  } catch { return { default: () => <ActivityShimmer text="Thinking" /> }; }
});

function SummaryCaption({ item }: { item: AppServerItem }) {
  const summary = Array.isArray(item.summary)
    ? item.summary.filter((line): line is string => typeof line === 'string').join('\n\n').trim() : '';
  return <Suspense fallback={<ActivityShimmer text="Thinking" />}><SummaryHeading summary={summary} /></Suspense>;
}

/** Official reasoning rows take their leading glyphs from `metadata.tool_icons`
 * (for example `book-open` or the personal-context icon activates `memory`).
 * Only the first pair with a loop animates, matching the webview. */
function ReasoningToolIcons({ item, active }: { item: AppServerItem; active: boolean }) {
  const icons = activityIconsForToolIcons(record(item.metadata).tool_icons);
  if (!icons.length) return undefined;
  let animated = false;
  return <span className="yard-activity-tool-icons">{icons.map((pair, index) => {
    const animate = active && !animated && pair.alternate != null;
    if (animate) animated = true;
    return <ActivityGlyph key={index} icons={pair} active={animate} />;
  })}</span>;
}

function ReadFileRow({ path, name, cwd }: { path: string; name: string; cwd?: string }) {
  const workspace = useContext(WorkspaceOutputLinks);
  const menu = useFileContextMenu();
  const file = workspace && citationFile({ path }, cwd || workspace.cwd);
  const actions = file && workspace ? { file, hostId: workspace.hostId ?? 'local', open: () => workspace.open(file),
    reveal: workspace.reveal ? () => workspace.reveal!(file) : undefined } : undefined;
  return <div className="yard-source-activity-search">
    <WorkspaceIcon name="toolRead" /><span>Read {actions ? <button type="button" data-message-hint={actions.file.path}
      className="yard-source-activity-file-link" aria-description={actions.file.path} aria-haspopup="menu" onClick={actions.open}
      onContextMenu={event => menu(event, actions)} onKeyDown={event => menu(event, actions)}>{name}</button> : name}</span>
  </div>;
}

function ToolDetailsBody({ item, openSubagent }: { item: AppServerItem; openSubagent?: OpenSubagent }) {
  const subagent = item.type === 'mcpToolCall' && item.server === 'subagent'
    ? extractAcpSubagentFromItem(item) : null;
  return <>
    <ToolContent item={item} />
    {subagent && <div className="yard-source-agent-task">
      <AgentLink id={subagent.id} name={subagent.name} status={subagent.status} open={openSubagent} />
    </div>}
  </>;
}

function StepDuration({ item }: { item: AppServerItem }) {
  const running = isRunningToolItem(item);
  const hasStart = typeof item.startedAtMs === 'number' && Number.isFinite(item.startedAtMs);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running || !hasStart) return;
    let timer: number | undefined;
    const update = () => setNow(Date.now());
    const syncVisibility = () => {
      window.clearInterval(timer);
      if (document.hidden) return;
      update();
      timer = window.setInterval(update, 1_000);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [running, hasStart]);
  const label = formatStepDuration(itemElapsedMs(item, now));
  return label ? <span className="yard-source-activity-duration">{label}</span> : null;
}

function ActivityTool({ item, onInspect, openSubagent }: { item: AppServerItem; onInspect(): void; openSubagent?: OpenSubagent }) {
  const heading = toolHeading(item);
  const action = item.type === 'commandExecution' ? commandAction(item) : undefined;
  if (item.status === 'completed' && !isFailedToolItem(item) && action?.type === 'read' && typeof action.name === 'string' && typeof action.path === 'string') {
    return <ReadFileRow name={action.name} path={action.path} cwd={typeof item.cwd === 'string' ? item.cwd : undefined} />;
  }
  if (item.type === 'webSearch' || item.type === 'web-search') return <div className="yard-source-activity-search">{heading.icon}<span>{heading.title}</span></div>;
  const inspectable = item.type === 'commandExecution' || item.type === 'exec' || item.type === 'mcpToolCall' || item.type === 'mcp-tool-call';
  const status = isFailedToolItem(item) ? 'failed' : heading.status;
  const description = <>{heading.description}<StepDuration item={item} /></>;
  return <ActivityDetails {...heading} status={status} description={description} onOpen={inspectable ? onInspect : undefined}>
    {() => <ToolDetailsBody item={item} openSubagent={openSubagent} />}
  </ActivityDetails>;
}

function repeatableMcpKey(item: AppServerItem) {
  if (item.type !== 'mcpToolCall' || item.status !== 'completed' || item.error != null ||
    typeof item.server !== 'string' || !item.server || item.server === 'computer-use' ||
    typeof item.tool !== 'string' || !item.tool) return;
  const result = record(item.result), app = record(item.appContext), meta = record(result._meta);
  if (!Array.isArray(result.content) || result.isError === true ||
    (item.server === 'codex_apps' && record(result.structuredContent).isError === true) ||
    item.mcpAppUi != null || item.mcpAppResourceUri != null || app.resourceUri != null ||
    meta['codex/toolSurface'] != null ||
    (Array.isArray(item.automaticApprovalReviews) && item.automaticApprovalReviews.some(value => record(value).status !== 'approved'))) return;
  return JSON.stringify([item.server, item.tool, item.pluginId, app.connectorId, app.linkId, app.actionName]);
}

function ActivityToolRows({ items, onInspect, openSubagent }: { items: AppServerItem[]; onInspect(): void; openSubagent?: OpenSubagent }) {
  const runs: AppServerItem[][] = [];
  let previous: string | undefined;
  for (const item of items) {
    const key = repeatableMcpKey(item);
    if (key !== undefined && key === previous) runs.at(-1)!.push(item);
    else runs.push([item]);
    previous = key;
  }
  return runs.map(run => {
    const first = run[0]!;
    if (run.length === 1) return <ActivityTool key={first.id} item={first} onInspect={onInspect} openSubagent={openSubagent} />;
    const { icon, title } = toolHeading(first);
    return <ActivityDetails key={first.id} icon={icon}
      title={<span className="yard-source-repeat-tool"><span>{title}</span>{' '}<span>· {run.length} calls</span></span>}>
      {() => <div className="yard-source-repeat-tool-rows">
        {run.map(item => <ActivityTool key={item.id} item={item} onInspect={onInspect} openSubagent={openSubagent} />)}
      </div>}
    </ActivityDetails>;
  });
}

function useStickToBottom(active: boolean, trigger: string) {
  const ref = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const previousActive = useRef(false);
  const onScroll = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    stuck.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
  }, []);
  useLayoutEffect(() => {
    if (active && !previousActive.current) stuck.current = true;
    previousActive.current = active;
    if (!active || !stuck.current) return;
    const element = ref.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [active, trigger]);
  return { ref, onScroll };
}

function ActivityGroup({ items, phase, thinkingCaption, onInspect, openSubagent }: {
  items: AppServerItem[]; phase: ActivityGroupPhase; thinkingCaption?: AppServerItem; onInspect(): void; openSubagent?: OpenSubagent;
}) {
  const first = items[0]!;
  let running: AppServerItem | undefined;
  if (phase !== 'summary') for (let index = items.length - 1; index >= 0; index--) {
    if (items[index]!.status === 'inProgress') { running = items[index]; break; }
  }
  const [lastRunningId, setLastRunningId] = useState<string>();
  if (running && running.id !== lastRunningId) setLastRunningId(running.id);
  const [override, setOverride] = useState<ActivityGroupOpenOverride>();
  const [childInspected, setChildInspected] = useState(false);
  const contentOnly = shouldExpandToolContentOnly(items, phase);
  const open = resolveActivityGroupOpen({ items, phase, override, childInspected });
  const bucket = activityGroupOpenBucket(phase);
  const liveGroupOpen = phase !== 'summary' && items.length > 1 && !contentOnly && open;
  const last = items.at(-1);
  const tailKey = `${items.length}:${last?.id ?? ''}:${String(last?.status ?? '')}:${thinkingCaption?.id ?? ''}:${phase}`;
  const scroll = useStickToBottom(liveGroupOpen, tailKey);
  // Keep the last shell caption while its result settles. The expanded tool
  // still shows the actual outcome, even while the group is waiting for text.
  const settled = phase === 'active' && !running && last?.id === lastRunningId &&
    last?.type === 'commandExecution' && last.status === 'completed' ? last : undefined;
  // Pinned Xe/Ze keeps the final read/search/list caption while exploration
  // continues. Other live groups use the public thinking caption or Thinking.
  const exploration = phase === 'active' && last?.type === 'commandExecution' && last.status === 'completed' &&
    isExplorationCommand(last) ? last : undefined;
  const baseHeading: ActivityHeading = liveGroupOpen ? groupHeading(items)
    : running ? toolHeading(running)
    : exploration ? toolHeading(exploration, 'inProgress')
    : phase === 'active' && thinkingCaption ? {
        title: <SummaryCaption item={thinkingCaption} />,
        icon: <ReasoningToolIcons item={thinkingCaption} active />,
      }
    : phase === 'thinking' ? { title: <ActivityShimmer text="Thinking" /> }
    : settled ? toolHeading(settled, 'inProgress')
    : phase === 'active' ? { title: <ActivityShimmer text="Thinking" /> }
    : items.length === 1 ? toolHeading(first) : groupHeading(items);
  const stepBadge = items.length > 1
    ? <span className="yard-source-activity-count">· {items.length} steps</span>
    : undefined;
  const heading: ActivityHeading = stepBadge
    ? { ...baseHeading, description: <>{baseHeading.description}{stepBadge}</> }
    : baseHeading;
  if (isStandaloneSummaryTool(items, phase)) {
    return <ActivityTool item={first} onInspect={onInspect} openSubagent={openSubagent} />;
  }
  const inspectableSingle = contentOnly && (
    first.type === 'commandExecution' || first.type === 'exec' || first.type === 'mcpToolCall' || first.type === 'mcp-tool-call'
  );
  const handleChildInspect = () => {
    setChildInspected(true);
    onInspect();
  };
  return <ActivityDetails {...heading} openTitle={undefined} grouped={items.length > 1 && phase === 'summary'}
    open={open} onToggle={next => setOverride({ bucket, open: next })}
    onOpen={inspectableSingle ? onInspect : undefined}>
    {() => contentOnly
      ? <ToolDetailsBody item={first} openSubagent={openSubagent} />
      : <MessageActions containerRef={scroll.ref} onScroll={scroll.onScroll} liveGroup={liveGroupOpen}
          className="yard-source-live-activity vertical-scroll-fade-mask" tooltipClassName="yard-source-path-tooltip">
          <ActivityToolRows items={items} onInspect={handleChildInspect} openSubagent={openSubagent} />
          {liveGroupOpen && !running && (
            <div className="yard-source-live-activity-tail" role="status">
              {thinkingCaption
                ? <><ReasoningToolIcons item={thinkingCaption} active /><SummaryCaption item={thinkingCaption} /></>
                : <ActivityShimmer text="Thinking" />}
            </div>
          )}
        </MessageActions>}
  </ActivityDetails>;
}

function explorationGroupIcon(explorationItems: readonly AppServerItem[]): ReactNode {
  const iconKeys = explorationItems
    .map(item => activityIconsForItem(item)?.original)
    .filter((key): key is NonNullable<typeof key> => key != null);
  if (iconKeys.length > 0 && iconKeys.every(key => key === 'searchFiles')) {
    return <ActivityGlyph icons={{ original: 'searchFiles', alternate: 'search' }} active={false} />;
  }
  if (iconKeys.length > 0 && iconKeys.every(key => key === 'listFiles')) {
    return <ActivityGlyph icons={{ original: 'listFiles', alternate: 'code-searching' }} active={false} />;
  }
  const first = explorationItems[0];
  return first ? toolIcon(first, false) : <WorkspaceIcon name="toolRead" />;
}

function groupHeading(items: AppServerItem[]): ActivityHeading {
  const filePaths = new Set(items.flatMap(item => item.type === 'fileChange' && Array.isArray(item.changes) ?
    item.changes.flatMap(change => typeof record(change).path === 'string' ? [record(change).path] : []) : []));
  const edited = items.some(item => item.type === 'fileChange');
  const commandItems = items.filter(item => item.type === 'commandExecution' || item.type === 'exec');
  const explorationItems = commandItems.filter(isExplorationCommand);
  const read = explorationItems.length > 0;
  const ran = commandItems.filter(item => !isExplorationCommand(item)).length;
  const searched = items.some(item => item.type === 'webSearch');
  const providers = new Set(items.filter(item => item.type === 'mcpToolCall').map(item => sentence(humanize(item.server))).filter(Boolean));
  const dynamic = new Set(items.filter(item => item.type === 'dynamicToolCall').map(item => humanize(item.tool)).filter(Boolean));
  const sshHosts = commandItems.map(item => typeof item.command === 'string' ? sshCommandDetails(item.command)?.host : undefined);
  const sharedSshHost = commandItems.length > 0 && sshHosts.every(Boolean) && new Set(sshHosts).size === 1 ? sshHosts[0] : undefined;
  const labels = [...[...providers].map(provider => 'used ' + provider + ' integration'),
    edited && (filePaths.size === 1 ? 'edited a file' : 'edited files'),
    read && 'read files', ran > 0 && (ran === 1 ? 'ran a command' : 'ran commands'),
    searched && 'searched the web', ...dynamic].filter((value): value is string => !!value);
  const iconItem = providers.size ? items.find(item => item.type === 'mcpToolCall')
    : edited ? items.find(item => item.type === 'fileChange')
    : read ? explorationItems[0]
    : ran ? commandItems[0]
    : searched ? items.find(item => item.type === 'webSearch') : undefined;
  const title = sentence(labels.join(', ') || 'used tools') + (sharedSshHost ? ` on ${sharedSshHost}` : '');
  const icon = read && !edited && !providers.size
    ? explorationGroupIcon(explorationItems)
    : iconItem && toolHeading(iconItem).icon;
  return { title, icon };
}

// Keep the live subtree mounted during exit. A second click cancels the exit
// before it can unmount the reopened tools. Never hide persistent app frames.
function useWorkTransition(open: boolean, manual: boolean, persistent: boolean) {
  const body = useRef<HTMLDivElement>(null);
  const previous = useRef(open);
  const [closing, setClosing] = useState(false);
  useLayoutEffect(() => {
    const changed = previous.current !== open;
    previous.current = open;
    const element = body.current;
    if (!changed || !element || persistent || (open && !manual)) {
      setClosing(false);
      return;
    }
    const preference = document.documentElement.dataset.reducedMotion;
    const reduced = preference == null ? matchMedia('(prefers-reduced-motion: reduce)').matches : preference === 'true';
    const hidden = reduced ? { opacity: 0 } : { opacity: 0, height: '0px', transform: 'translateY(-8px)' };
    const visible = reduced ? { opacity: 1 } : { opacity: 1, height: element.scrollHeight + 'px', transform: 'translateY(0)' };
    const animation = element.animate(open ? [hidden, visible] : [visible, hidden], {
      duration: open && !reduced ? 300 : 150,
      easing: open ? 'cubic-bezier(.19,1,.22,1)' : 'cubic-bezier(.23,1,.32,1)',
    });
    if (!reduced) element.style.overflow = 'hidden';
    animation.onfinish = () => {
      element.style.overflow = '';
      setClosing(false);
    };
    if (open) setClosing(false);
    return () => {
      animation.onfinish = null;
      animation.cancel();
      element.style.overflow = '';
    };
  }, [open, manual, persistent]);
  return { body, visible: open || (!persistent && closing), beginClose: () => setClosing(true) };
}

function recapNode(value: unknown): ReactNode {
  if (value == null || typeof value === 'boolean') return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (Array.isArray(value)) return value.map((entry, index) => <span key={index}>{recapNode(entry)}</span>);
  return null;
}

function activityStatusLabel(status: unknown) {
  return transcriptActivityLabel(status);
}

export function TurnActivity({ stream, turn, range, restorePrompts, loadActivity = readTurnActivity, disclosure, showHeader = true, toolInspected, awaitingEdit, pendingRequest, waitingForInput, externalInput,
  displayProjection, nowMs, renderedAnswerIds, headerOnly = false, headerKind, recapLabel, recapDescription, recapHeaderAction, responseStatus, subagents = emptySubagents, openSubagent }: {
  stream: TurnStream; turn: WorkspaceTurn; toolInspected: boolean; awaitingEdit?: string; pendingRequest?: boolean;
  displayProjection?: readonly DisplayItemEntry[];
  nowMs?: number;
  renderedAnswerIds?: ReadonlySet<string>;
  headerOnly?: boolean;
  headerKind?: 'disclosure' | 'inline-recap';
  recapLabel?: string;
  recapDescription?: string;
  recapHeaderAction?: unknown;
  responseStatus?: unknown;
  restorePrompts?(items: AppServerItem[]): void;
  loadActivity?: (threadId: string, turnId: string, hostId: string) => Promise<AppServerItem[]>;
  range?: { key?: string; after?: string; before?: string; itemIds?: string[]; sectionKey?: string; sectionHeader?: boolean; headerOnly?: boolean };
  disclosure?: { expanded?: boolean; change(expanded: boolean): void }; showHeader?: boolean;
  waitingForInput?: boolean; externalInput?: Elicitation; subagents?: ReadonlyMap<string, AppServerThread>; openSubagent?: OpenSubagent;
}) {
  useWorkspaceLocale();
  const { threadId } = stream;
  const bodyId = useId();
  const [localExpanded, setExpanded] = useState<boolean>();
  const expanded = disclosure?.expanded ?? localExpanded;
  const [snapshot, setSnapshot] = useState<AppServerItem[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const loading = useRef(false);
  const ongoing = turn.status === 'inProgress';
  const live = ongoing && range?.before === undefined, full = turn.itemsView === 'full';
  // Keep blocks use the retained item's own key. Work groups use `work:...`
  // and may still need a full read when opened.
  const standaloneSchedule = !headerOnly && !range?.sectionKey && range?.itemIds?.length === 1
    && range.key === range.itemIds[0]
    && turn.items.some(item => item.id === range.itemIds![0] && item.type === 'sleep' && item.mode === 'scheduled');
  useEffect(() => { if (live) void loadMessageReader().catch(() => {}); }, [live]);
  const receipts = useSyncExternalStore(subscribeRequestActivity, () => readRequestActivity({ hostId: stream.hostId, threadId, turnId: turn.id }));
  const knownSources = useSyncExternalStore(stream.subscribe, () => stream.readSources().get(turn.id));
  let turnItems = snapshot ?? turn.items;
  if (!snapshot && !full && !live && knownSources) {
    // A summary omits the saved tool items. Keep already rendered app views
    // connected until a full history read can replace their source items.
    const saved = new Set(turnItems.map(item => item.id));
    const appItems = knownSources.filter(item => !saved.has(item.id) && item.status === 'completed' && mcpAppUri(item));
    if (appItems.length) turnItems = [...turnItems, ...appItems];
  }
  const ordered = insertRequestActivity(turnItems, receipts);
  const ranged = range ? headerOnly ? []
    : range.itemIds && (full || snapshot || standaloneSchedule)
      ? (() => {
          const ids = new Set(range.itemIds);
          return ordered.filter((item, index) => ids.has(item.id) ||
            (!standaloneSchedule && isRequestActivity(item) && (ids.has(String(item.afterItemId ?? '')) || (index > 0 && ids.has(ordered[index - 1]!.id)))));
        })()
      : activityRange(ordered, range.after, range.before) : ordered;
  const sourceItems = groupImageViews(ranged);
  const agents = collectTurnAgents(sourceItems, threadId);
  // Reuse the transcript projection for the turn; only a full Work read that
  // differs from turn.items needs its own projection.
  const baseEntries = displayProjection ?? displayItemEntries(turn.items, { streaming: ongoing, turnStatus: turn.status, nowMs });
  const displayEntries = turnItems === turn.items
    ? new Map(baseEntries.map(entry => [entry.item.id, entry]))
    : new Map(displayItemEntries(turnItems, { streaming: ongoing, turnStatus: turn.status, nowMs }).map(entry => [entry.item.id, entry]));
  // The transcript renders from turn.items (a summary until restored), so a
  // full Work read can surface earlier answers that the summary omitted.
  const displayedMessages = renderedAnswerIds ?? new Set(baseEntries
    .filter(entry => isDisplayReadableReply(entry)).map(entry => entry.item.id));
  const items = sourceItems.filter(item => {
    if (item.id === awaitingEdit) return false;
    // Full Work reads include earlier final answers omitted by the summary.
    // Keep those messages here without duplicating replies already in the transcript.
    if (item.type === 'agentMessage') {
      const entry = displayEntries.get(item.id);
      if (entry?.hidden) return false;
      if (displayedMessages.has(item.id)) return false;
      return entry ? entry.displayText.trim().length > 0 : hasDisplayContent(item);
    }
    if (item.type === 'contextCompaction' || item.type === 'context-compaction') return true;
    if (item.type === 'sleep') return true;
    if (item.type === 'automaticApprovalReview' || item.type === 'automatic-approval-review') return item.status !== 'approved';
    if (item.type === 'reasoning') return Array.isArray(item.summary) && item.summary.some(Boolean);
    if (isImageView(item)) return imageViewCount(item) > 0;
    if (item.type === 'userInputResponse' || item.type === 'user-input-response') return true;
    if (isPythonExecution(item)) return true;
    if (isRequestActivity(item)) return true;
    if (item.type === 'collabAgentToolCall' || item.type === 'multi-agent-action') return item.senderThreadId === threadId &&
      ['spawnAgent', 'resumeAgent', 'closeAgent', 'interruptAgent', 'sendInput', 'sendMessage', 'followupTask'].includes(String(item.tool));
    if (item.type === 'subAgentActivity' || item.type === 'subagent-activity') return true;
    if (item.type === 'dynamicToolCall' || item.type === 'dynamic-tool-call') return !isHiddenDynamicTool(item);
    if (item.type === 'mcpToolCall' || item.type === 'mcp-tool-call') return keepsMcpItem(item) || isActivity(item);
    if (!isActivity(item)) return false;
    return groupedTools.has(item.type);
  });
  const hasAnswer = sourceItems.some(item => (item.type === 'agentMessage' || item.type === 'assistant-message') && displayedMessages.has(item.id));
  const trackThought = live && !hasAnswer;
  const latestThought = trackThought ? items.filter(item => item.type === 'reasoning').at(-1) : undefined;
  // The pinned default transcript uses reasoning only for its live fallback
  // caption. It does not insert summary disclosures into saved Work activity.
  const blocks = activityBlocks(items.filter(item => item.type !== 'reasoning'), live);
  const tail = blocks.at(-1);
  const toolThought = latestThought && tail && 'tools' in tail &&
    items.indexOf(latestThought) > items.indexOf(tail.tools.at(-1)!) ? latestThought : undefined;
  const hasApp = blocks.some(block => 'appUri' in block && !!block.appUri);
  const showThought = latestThought && (!tail || 'item' in tail) && !items.some(item => item.status === 'inProgress' && groupedTools.has(item.type)) &&
    !pendingRequest && !waitingForInput && !turn.retryMessage;
  let lastToolIndex = blocks.length - 1;
  while (lastToolIndex >= 0) {
    const block = blocks[lastToolIndex]!;
    if ('tools' in block) break;
    if (block.item.type !== 'agentMessage') {
      lastToolIndex = -1;
      break;
    }
    lastToolIndex--;
  }
  const lastToolBlock = blocks[lastToolIndex], beforeTools = blocks[lastToolIndex - 1];
  // Progress after a shell-only group can keep that group's live heading.
  // Mixed operations and an inline request receipt keep a completed summary.
  const toolFollowup = live && !hasAnswer && !showThought && !pendingRequest && !waitingForInput && !turn.retryMessage &&
    lastToolIndex < blocks.length - 1 && lastToolBlock && 'tools' in lastToolBlock &&
    lastToolBlock.tools.every(item => item.type === 'commandExecution' &&
      (!Array.isArray(item.commandActions) || item.commandActions.every(action => record(action).type === 'unknown'))) &&
    !(beforeTools && 'item' in beforeTools && isRequestActivity(beforeTools.item));
  const failed = turn.status === 'failed', stopped = turn.status === 'interrupted';
  const hasActivity = items.some(item => !isRequestActivity(item) || !isPendingActivity(item)) || agents.size > 0 ||
    live && sourceItems.some(item => item.type === 'imageGeneration' && (item.status === 'inProgress' || item.status === 'in_progress'));
  const hasPrompt = turn.items.some(isDisplayBubble);
  const pendingActivity = sourceItems.filter(isRequestActivity).filter(isPendingActivity);
  const hasPendingInput = pendingActivity.some(item => item.type === 'yardInputRequest')
    || sourceItems.some(item => (item.type === 'userInputResponse' || item.type === 'user-input-response') && item.completed === false);
  const hasPendingMcp = pendingActivity.some(item => item.type === 'yardMcpRequest' && item.serverName === externalInput?.serverName);
  const explicitOpen = disclosure?.expanded;
  const open = headerOnly
    ? explicitOpen === true
    : explicitOpen !== undefined
      ? explicitOpen
      : failed || (ongoing ? !!waitingForInput || hasActivity || !!turn.retryMessage
          : toolInspected || stopped && hasActivity);
  const persistent = !headerOnly && (hasApp || pendingActivity.length > 0 || !!waitingForInput);
  const recapAction = recapNode(recapHeaderAction);
  const transition = useWorkTransition(open, expanded !== undefined, persistent);
  const toggle = () => {
    if (open && !persistent) transition.beginClose();
    if (disclosure) disclosure.change(!open);
    else setExpanded(!open);
  };
  const inspectTool = () => stream.inspectTool(turn.id);
  // Match the native client: an in-progress flag alone is not enough to show
  // Thinking. The turn must have an admitted user prompt and no visible
  // activity yet.
  const thinking = live && hasPrompt && !hasActivity && !pendingRequest;
  const load = useCallback(async () => {
    if (standaloneSchedule || loading.current || snapshot || full || ongoing) return;
    if (headerOnly && !restorePrompts) return;
    loading.current = true;
    setPending(true); setError(undefined);
    try {
      const saved = await stream.readActivity(turn.id, loadActivity);
      // A paginated summary can omit steers and tools. Restore the full turn
      // so the transcript re-projects every row at its original position.
      if (restorePrompts) restorePrompts(saved);
      else setSnapshot(saved);
    }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { loading.current = false; setPending(false); }
  }, [standaloneSchedule, headerOnly, snapshot, full, ongoing, stream, turn.id, turn.items, restorePrompts, loadActivity]);
  useEffect(() => {
    if (!standaloneSchedule && open && !error && (!headerOnly || restorePrompts)) void load();
  }, [standaloneSchedule, open, error, headerOnly, restorePrompts, load]);
  const retry = range?.before === undefined && turn.retryMessage && <p className="yard-source-waiting-activity" dir="auto">
    <WorkspaceIcon name="toolRetry" />{turn.retryMessage}
  </p>;
  const body = headerOnly ? null : <>
    {open && pending && !hasActivity && <p role="status">Loading activity…</p>}
    {open && error && <p role="alert">{error} <button type="button" className="underline" onClick={() => void load()}>Retry</button></p>}
    {open && retry}
    {blocks.map((block, index) => {
      if ('appUri' in block && block.appUri) {
        return <McpAppCard key={block.key + ':' + block.appUri} uri={block.appUri} item={block.item} threadId={threadId} hostId={stream.hostId} />;
      }
      // Native Work keeps earlier final answers visible after its full read,
      // including when commentary and tool details are folded again.
      if (!transition.visible && !('item' in block && isRequestActivity(block.item) && isPendingActivity(block.item))) return null;
      return 'tools' in block ?
        <ActivityGroup key={block.key} items={block.tools} thinkingCaption={index === blocks.length - 1 ? toolThought : undefined}
          onInspect={inspectTool} openSubagent={openSubagent} phase={toolFollowup && index === lastToolIndex ? 'thinking' :
          live && !hasAnswer && index === blocks.length - 1 ? 'active' : 'summary'} /> :
        <ActivityItem key={block.key} item={block.item} live={live} threadId={threadId} hostId={stream.hostId}
          subagents={subagents} openSubagent={openSubagent} displayText={displayEntries.get(block.item.id)?.displayText} nowMs={nowMs} />;
    })}
    {open && agents.size > 0 && <div className="yard-source-agent-task">
      {[...agents].map(([id, status]) => <AgentLink key={id} id={id} name={subagentTitle(subagents.get(id))}
        status={status} open={openSubagent} />)}
    </div>}
    {open && showThought && <div className="yard-source-reasoning-title" dir="auto"><SummaryCaption key={latestThought.id} item={latestThought} /></div>}
    {open && live && !thinking && !showThought && !pendingRequest && !turn.retryMessage && tail &&
      'item' in tail && !tail.appUri && !hasAnswer && !toolFollowup &&
      tail.item.type !== 'reasoning' &&
      !(tail.item.type === 'sleep' && (tail.item.status === 'inProgress' || tail.item.status === 'in_progress')) &&
      <p className="yard-source-thinking" role="status"><ActivityShimmer text="Thinking" /></p>}
  </>;
  if (headerOnly && headerKind === 'inline-recap') {
    return <div className="yard-source-turn-activity" data-turn-recap-inline="">
      {recapDescription && <div className="yard-source-turn-activity-header"><span>{recapDescription}</span>{recapAction}</div>}
      {recapAction && !recapDescription && <div className="yard-source-turn-activity-header">{recapAction}</div>}
    </div>;
  }
  if (failed) return hasActivity || turn.retryMessage || pending || error ?
    <div className="yard-source-turn-activity-body yard-source-terminal-activity" aria-busy={pending}>{body}</div> : null;
  // A reasoning-only work group has no renderable body rows; render nothing
  // instead of an empty activity box that adds an extra turn gap.
  if (!headerOnly && !showHeader && !live && blocks.length === 0 && agents.size === 0 && !showThought && !waitingForInput &&
      !(open && (pending || !!error || !!turn.retryMessage))) return null;
  const defaultLabel = ongoing ? <WorkingLabel turn={turn} /> : activityLabel(turn);
  const statusLabel = activityStatusLabel(responseStatus);
  const label = statusLabel ?? recapLabel ?? defaultLabel;
  const labelNode = <span className="yard-source-turn-activity-label">{label}</span>;
  const header = !showHeader ? null
    : headerOnly ? <button type="button" data-source-inspect aria-controls={open ? bodyId : undefined} aria-expanded={open}
        className="yard-source-turn-activity-toggle" aria-busy={pending || undefined} onClick={toggle}>
        {labelNode}{recapDescription && <span className="yard-source-turn-activity-description">{recapDescription}</span>}{recapAction}
        <WorkspaceIcon name="toolChevron" size={14} />
      </button>
    : thinking && !turn.retryMessage ? null
    : failed || stopped && !hasActivity && !turn.retryMessage && full ? <p className="yard-source-turn-activity-toggle">{labelNode}</p>
    : live && !hasActivity && (!waitingForInput || externalInput !== undefined) ?
      turn.retryMessage ? null : <span className="yard-source-turn-activity-toggle">{labelNode}</span>
    : <button type="button" data-source-inspect aria-controls={open ? bodyId : undefined} aria-expanded={open}
        className="yard-source-turn-activity-toggle" onClick={toggle}>
        {labelNode} <WorkspaceIcon name="toolChevron" size={14} />
      </button>;
  return <div className="yard-source-turn-activity">
    {header && <div className="yard-source-turn-activity-header">{header}</div>}
    {headerOnly && error && <p role="alert">{error} <button type="button" className="underline" onClick={() => void load()}>Retry</button></p>}
    {!headerOnly && thinking && !turn.retryMessage && <p className="yard-source-thinking" role="status"><ActivityShimmer text="Thinking" /></p>}
    {!headerOnly && (transition.visible || persistent) && <div ref={transition.body} id={bodyId} className="yard-source-turn-activity-body"
      inert={!open && !persistent} aria-busy={pending}>
      {body}
      {open && thinking && turn.retryMessage && <p className="yard-source-thinking" role="status"><ActivityShimmer text="Thinking" /></p>}
      {waitingForInput && <>
        {externalInput === undefined
          ? !hasPendingInput && <p className="yard-source-waiting-activity">Asking questions</p>
          : !hasPendingMcp && <p className="yard-source-waiting-activity" dir="auto">{externalInput.mode === 'unsupportedForm'
            ? 'Awaiting approval' : externalInput.serverName + ' requests information'}</p>}
        <p className="yard-source-waiting-activity" role="status"><WorkspaceIcon name="toolWaiting" />Waiting for your answer</p>
      </>}
    </div>}
  </div>;
}
