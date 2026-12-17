import { Gauge, RefreshCw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type {
  UsageContextPoint, UsageDailyRow, UsageGroupRow, UsageQueryResult, UsageReport, UsageSessionDetail,
  UsageSessionSummary, UsageSummary, UsageTable,
} from '@agent-yard/protocol';
import { failureText, fetchHost, PageError, usePageData, type WorkspacePageProps } from '../../app/page-controls.tsx';
import './usage-page.css';

const numberFormat = new Intl.NumberFormat('en-US');
const formatNumber = (value: number | null | undefined) => numberFormat.format(Math.round(value ?? 0));
const formatPercent = (value: number | null | undefined, digits = 1) => `${((value ?? 0) * 100).toFixed(digits)}%`;

const FIELD_LABELS: Record<string, string> = {
  tool: 'Tool', nestedTools: 'Nested tools', primaryCommand: 'Primary command', primarySignature: 'Primary signature',
  workdir: 'Workdir', argsSummary: 'Arguments', date: 'Date', hour: 'Hour', sessionId: 'Session',
  truncated: 'Truncated', tokenSource: 'Token source', command: 'Command', subcommand: 'Subcommand',
  signature: 'Command + flags', flags: 'Flags', commandFlag: 'Command + flag', isPrimary: 'Primary',
  cmd: 'Command text', callId: 'Call ID',
};

const GROUP_OPTIONS: Record<UsageTable, string[]> = {
  calls: ['tool', 'nestedTools', 'primaryCommand', 'primarySignature', 'workdir', 'argsSummary', 'date', 'hour', 'sessionId', 'tokenSource', 'truncated'],
  commands: ['command', 'subcommand', 'signature', 'flags', 'tool', 'workdir', 'date', 'hour', 'sessionId', 'isPrimary'],
  flags: ['commandFlag', 'flag', 'command', 'subcommand', 'workdir', 'date', 'hour', 'sessionId', 'isPrimary'],
};

const SORT_OPTIONS = [
  ['actualTokens', 'Actual tokens'], ['calls', 'Calls'], ['avgTokens', 'Average tokens'], ['p90Tokens', 'P90 tokens'],
  ['maxTokens', 'Max tokens'], ['origTokens', 'Original tokens'], ['savedTokens', 'Saved tokens'], ['truncated', 'Truncated calls'],
] as const;

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function shortTime(value: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 19).replace('T', ' ');
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function displayValue(field: string, value: string | number | undefined): string {
  if (value === '' || value === undefined || value === null) return '—';
  if (field === 'isPrimary' || field === 'truncated') {
    if (value === 'true') return 'Yes';
    if (value === 'false') return 'No';
  }
  return String(value);
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="yard-usage-kpi"><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>;
}

function GroupTable({ rows, groupBy, emptyText = 'No data in this range.' }: {
  rows: UsageGroupRow[]; groupBy: string[]; emptyText?: string;
}) {
  if (!rows.length) return <p className="yard-page-muted">{emptyText}</p>;
  return <div className="yard-usage-table-wrap">
    <table className="yard-usage-table">
      <thead><tr>
        {groupBy.map(field => <th key={field}>{FIELD_LABELS[field] ?? field}</th>)}
        <th className="yard-usage-num">Calls</th>
        <th className="yard-usage-num">Call %</th>
        <th className="yard-usage-num">Actual tokens</th>
        <th className="yard-usage-num">Token %</th>
        <th className="yard-usage-num">Original</th>
        <th className="yard-usage-num">Avg</th>
        <th className="yard-usage-num">P50</th>
        <th className="yard-usage-num">P90</th>
        <th className="yard-usage-num">Max</th>
        <th className="yard-usage-num">Truncated</th>
      </tr></thead>
      <tbody>
        {rows.map((row, index) => <tr key={index}>
          {groupBy.map(field => <td key={field} className={field === 'workdir' || field === 'argsSummary' || field === 'primarySignature' ? 'yard-usage-wrap' : undefined}>
            {displayValue(field, row[field])}
          </td>)}
          <td className="yard-usage-num">{formatNumber(row.calls)}</td>
          <td className="yard-usage-num">{formatPercent(row.callShare)}</td>
          <td className="yard-usage-num">{formatNumber(row.actualTokens)}</td>
          <td className="yard-usage-num">{formatPercent(row.tokenShare)}</td>
          <td className="yard-usage-num">{formatNumber(row.origTokens)}</td>
          <td className="yard-usage-num">{formatNumber(row.avgTokens)}</td>
          <td className="yard-usage-num">{formatNumber(row.p50Tokens)}</td>
          <td className="yard-usage-num">{formatNumber(row.p90Tokens)}</td>
          <td className="yard-usage-num">{formatNumber(row.maxTokens)}</td>
          <td className="yard-usage-num">{formatNumber(row.truncated)}</td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}

function ContextChart({ points, contextWindow }: { points: UsageContextPoint[]; contextWindow: number | null }) {
  if (!points.length) return <p className="yard-page-muted">No token usage records in this session yet.</p>;
  const width = 760, height = 200;
  const padding = { left: 54, right: 16, top: 14, bottom: 26 };
  const peak = Math.max(...points.map(point => point.inputTokens), 1);
  const ceiling = contextWindow && contextWindow > 0 ? contextWindow : peak;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const xAt = (index: number) => padding.left + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yAt = (tokens: number) => padding.top + plotHeight - Math.min(1, tokens / ceiling) * plotHeight;
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)} ${yAt(point.inputTokens).toFixed(1)}`).join(' ');
  const area = `${path} L${xAt(points.length - 1).toFixed(1)} ${(padding.top + plotHeight).toFixed(1)} L${xAt(0).toFixed(1)} ${(padding.top + plotHeight).toFixed(1)} Z`;
  const gridRatios = [0, 0.25, 0.5, 0.75, 1];
  return <div className="yard-usage-chart-wrap">
    <svg className="yard-usage-chart" viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`Context occupancy timeline with ${points.length} token records`}>
      {gridRatios.map(ratio => {
        const y = padding.top + plotHeight - ratio * plotHeight;
        return <g key={ratio}>
          <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="yard-usage-grid" />
          <text x={padding.left - 8} y={y + 4} textAnchor="end" className="yard-usage-axis">
            {contextWindow ? formatNumber(ceiling * ratio) : `${Math.round(ratio * 100)}%`}
          </text>
        </g>;
      })}
      <path d={area} className="yard-usage-area" />
      <path d={path} className="yard-usage-line" />
      {points.map((point, index) => point.compaction && <g key={'c' + index}>
        <line x1={xAt(index)} x2={xAt(index)} y1={padding.top} y2={padding.top + plotHeight} className="yard-usage-compaction" />
        <circle cx={xAt(index)} cy={yAt(point.inputTokens)} r={4} className="yard-usage-compaction-dot" />
      </g>)}
      <text x={padding.left} y={height - 7} className="yard-usage-axis">start</text>
      <text x={width - padding.right} y={height - 7} textAnchor="end" className="yard-usage-axis">latest</text>
    </svg>
    <div className="yard-usage-chart-legend">
      <span><i className="yard-usage-line-swatch" /> Context input tokens</span>
      <span><i className="yard-usage-compaction-swatch" /> Compaction</span>
      {contextWindow && <span>Window: {formatNumber(contextWindow)} tokens</span>}
    </div>
  </div>;
}

const SOURCE_COLORS: Record<string, string> = {
  logged: '#2f6feb', context_delta: '#2f8f6f', estimated: '#c58a1a', image: '#7a5bd6',
};

function TokenSourceComposition({ summary }: { summary: UsageSummary }) {
  const entries = Object.entries(summary.tokenSourceTokens).filter(([, tokens]) => tokens > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, tokens]) => sum + tokens, 0);
  if (!total) return <p className="yard-page-muted">No tokens in this range.</p>;
  return <div className="yard-usage-source-chart">
    <div className="yard-usage-stack" role="img" aria-label="Token source composition">
      {entries.map(([source, tokens]) => <span key={source}
        style={{ width: `${tokens / total * 100}%`, background: SOURCE_COLORS[source] ?? '#888' }}
        title={`${source}: ${formatNumber(tokens)} tokens (${formatPercent(tokens / total)})`} />)}
    </div>
    <div className="yard-usage-source-legend">
      {entries.map(([source, tokens]) => <div key={source} className="yard-usage-source-item">
        <i style={{ background: SOURCE_COLORS[source] ?? '#888' }} />
        <strong>{FIELD_LABELS[source] ?? source}</strong>
        <span>{formatNumber(summary.tokenSources[source])} calls</span>
        <span>{formatNumber(tokens)} tokens · {formatPercent(tokens / total)}</span>
      </div>)}
    </div>
  </div>;
}

function StackedTokenBars({ rows, groupField, limit = 10 }: {
  rows: UsageGroupRow[]; groupField: string; limit?: number;
}) {
  const items = rows.slice(0, limit);
  if (!items.length) return <p className="yard-page-muted">No data in this range.</p>;
  const max = Math.max(...items.map(row => row.origTokens), 1);
  return <div className="yard-usage-bars">
    {items.map((row, index) => {
      const label = displayValue(groupField, row[groupField]);
      const actualPct = (row.actualTokens / max) * 100;
      const savedPct = (row.savedTokens / max) * 100;
      return <div key={index} className="yard-usage-bar-row"
        title={`${label}: actual ${formatNumber(row.actualTokens)}, saved ${formatNumber(row.savedTokens)}, original ${formatNumber(row.origTokens)}, ${formatNumber(row.calls)} calls`}>
        <span className="yard-usage-bar-label">{label}</span>
        <div className="yard-usage-bar-track">
          <span className="yard-usage-bar-actual" style={{ width: `${actualPct}%` }} />
          {row.savedTokens > 0 && <span className="yard-usage-bar-saved" style={{ width: `${savedPct}%` }} />}
        </div>
        <span className="yard-usage-bar-detail">{formatPercent(row.tokenShare)} · {formatNumber(row.actualTokens)} tok{row.savedTokens > 0 ? ` · saved ${formatNumber(row.savedTokens)}` : ''}</span>
      </div>;
    })}
  </div>;
}

function DailyTrendChart({ rows }: { rows: UsageDailyRow[] }) {
  const data = rows.slice(-60);
  if (!data.length) return <p className="yard-page-muted">No daily activity in this range.</p>;
  const width = 760, height = 220;
  const padding = { left: 56, right: 46, top: 16, bottom: 30 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxTokens = Math.max(...data.map(row => row.origTokens), 1);
  const maxCalls = Math.max(...data.map(row => row.calls), 1);
  const band = plotWidth / data.length;
  const barWidth = Math.min(18, band * 0.55);
  const center = (index: number) => padding.left + band * (index + 0.5);
  const yTokens = (value: number) => padding.top + plotHeight - (value / maxTokens) * plotHeight;
  const yCalls = (value: number) => padding.top + plotHeight - (value / maxCalls) * plotHeight;
  const callsPath = data.map((row, index) => `${index === 0 ? 'M' : 'L'}${center(index).toFixed(1)} ${yCalls(row.calls).toFixed(1)}`).join(' ');
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));
  return <div className="yard-usage-chart-wrap">
    <svg className="yard-usage-chart" viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label="Daily token usage and calls trend">
      {[0, 0.5, 1].map(ratio => {
        const y = padding.top + plotHeight - ratio * plotHeight;
        return <g key={ratio}>
          <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="yard-usage-grid" />
          <text x={padding.left - 8} y={y + 4} textAnchor="end" className="yard-usage-axis">{formatNumber(maxTokens * ratio)}</text>
          <text x={width - padding.right + 8} y={y + 4} className="yard-usage-axis">{formatNumber(Math.round(maxCalls * ratio))}</text>
        </g>;
      })}
      {data.map((row, index) => {
        const yActual = yTokens(row.actualTokens);
        const yTotal = yTokens(row.origTokens);
        const baseY = padding.top + plotHeight;
        return <g key={row.date}>
          <rect x={center(index) - barWidth / 2} y={yActual} width={barWidth} height={Math.max(0, baseY - yActual)} className="yard-usage-trend-actual">
            <title>{row.date}: actual {formatNumber(row.actualTokens)} tokens</title>
          </rect>
          {row.savedTokens > 0 && <rect x={center(index) - barWidth / 2} y={yTotal} width={barWidth} height={Math.max(0, yActual - yTotal)} className="yard-usage-trend-saved">
            <title>{row.date}: saved {formatNumber(row.savedTokens)} tokens</title>
          </rect>}
          {index % labelEvery === 0 && <text x={center(index)} y={height - 8} textAnchor="middle" className="yard-usage-axis">{row.date.slice(5)}</text>}
        </g>;
      })}
      <path d={callsPath} className="yard-usage-trend-calls" />
      {data.map((row, index) => <circle key={row.date} cx={center(index)} cy={yCalls(row.calls)} r={2.6} className="yard-usage-trend-dot">
        <title>{row.date}: {formatNumber(row.calls)} calls</title>
      </circle>)}
    </svg>
    <div className="yard-usage-chart-legend">
      <span><i className="yard-usage-actual-swatch" /> Actual tokens (left)</span>
      <span><i className="yard-usage-saved-swatch" /> Saved by truncation (left)</span>
      <span><i className="yard-usage-calls-swatch" /> Calls (right)</span>
    </div>
  </div>;
}

function SessionOccupancyBars({ sessions }: { sessions: UsageSessionSummary[] }) {
  if (!sessions.length) return <p className="yard-page-muted">No sessions matched the current filters.</p>;
  const fallback = Math.max(1, ...sessions.map(session => session.peakInputTokens));
  const ranked = sessions.map(session => {
    const ceiling = session.contextWindow && session.contextWindow > 0 ? session.contextWindow : fallback;
    return { session, ceiling, ratio: ceiling > 0 ? session.peakInputTokens / ceiling : 0 };
  }).sort((a, b) => b.ratio - a.ratio).slice(0, 10);
  return <div className="yard-usage-bars">
    {ranked.map(({ session, ceiling, ratio }) => {
      const tone = ratio >= 0.85 ? 'danger' : ratio >= 0.65 ? 'warn' : 'ok';
      return <div key={session.id} className="yard-usage-bar-row" title={session.cwd || session.id}>
        <span className="yard-usage-bar-label">{session.id.slice(0, 8)} <small>{session.timestamp.slice(0, 10)}</small></span>
        <div className="yard-usage-bar-track"><span className={`yard-usage-bar-fill ${tone}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div>
        <span className="yard-usage-bar-detail">{session.contextWindow
          ? `${formatPercent(ratio)} · ${formatNumber(session.peakInputTokens)} / ${formatNumber(ceiling)}`
          : `${formatNumber(session.peakInputTokens)} tok · no window`}</span>
      </div>;
    })}
  </div>;
}

function SessionList({ sessions, activeId, onSelect }: {
  sessions: UsageSessionSummary[]; activeId: string; onSelect(id: string): void;
}) {
  if (!sessions.length) return <p className="yard-page-muted">No sessions matched the current filters.</p>;
  return <div className="yard-usage-table-wrap">
    <table className="yard-usage-table">
      <thead><tr>
        <th>Date</th><th>Session</th><th>Working directory</th>
        <th className="yard-usage-num">Calls</th><th className="yard-usage-num">Actual tokens</th>
        <th className="yard-usage-num">Original</th><th className="yard-usage-num">Peak context</th>
        <th className="yard-usage-num">Compactions</th><th className="yard-usage-num">Truncated</th>
      </tr></thead>
      <tbody>
        {sessions.map(session => <tr key={session.id} className={session.id === activeId ? 'yard-usage-selected' : undefined}>
          <td>{session.timestamp.slice(0, 10) || '—'}</td>
          <td><button type="button" className="yard-usage-link" onClick={() => onSelect(session.id)}>
            {session.id.slice(0, 8)}{session.archived ? ' · archived' : ''}
          </button></td>
          <td className="yard-usage-wrap">{session.cwd || '—'}</td>
          <td className="yard-usage-num">{formatNumber(session.calls)}</td>
          <td className="yard-usage-num">{formatNumber(session.actualTokens)}</td>
          <td className="yard-usage-num">{formatNumber(session.origTokens)}</td>
          <td className="yard-usage-num">{formatNumber(session.peakInputTokens)}{session.contextWindow ? ` / ${formatNumber(session.contextWindow)}` : ''}</td>
          <td className="yard-usage-num">{formatNumber(session.compactions)}</td>
          <td className="yard-usage-num">{formatNumber(session.truncated)}</td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}

export default function UsagePage(_props: WorkspacePageProps) {
  const [range, setRange] = useState<'7' | '30' | 'all'>('30');
  const [since, setSince] = useState('');
  const [until, setUntil] = useState('');
  const [project, setProject] = useState('');
  const [limit, setLimit] = useState(30);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [tab, setTab] = useState<'overview' | 'commands' | 'sessions' | 'custom'>('overview');
  const [selectedSession, setSelectedSession] = useState('');

  const [table, setTable] = useState<UsageTable>('calls');
  const [groupBy, setGroupBy] = useState('tool');
  const [groupBy2, setGroupBy2] = useState('');
  const [sort, setSort] = useState('actualTokens');
  const [filterDraft, setFilterDraft] = useState('');
  const [filters, setFilters] = useState('');
  const [queryTop, setQueryTop] = useState(25);

  const scopeParams = useMemo(() => ({
    ...(since ? { since } : range === 'all' ? {} : { since: isoDaysAgo(Number(range)) }),
    ...(until ? { until } : {}),
    ...(project.trim() ? { project: project.trim() } : {}),
    includeArchived,
    limit: Math.max(1, Math.min(500, limit || 30)),
  }), [since, until, range, project, includeArchived, limit]);

  const readReport = useCallback(() => fetchHost<UsageReport>('usage-report', { ...scopeParams, top: 15 }), [scopeParams]);
  const reportData = usePageData(readReport);
  const report = reportData.value;

  const activeSessionId = selectedSession || report?.contextSessionId || '';
  const readSession = useCallback(() => tab === 'sessions' && activeSessionId
    ? fetchHost<UsageSessionDetail>('usage-session', { sessionId: activeSessionId, includeArchived })
    : Promise.resolve(null), [tab, activeSessionId, includeArchived]);
  const sessionData = usePageData(readSession);

  const readQuery = useCallback(() => tab === 'custom'
    ? fetchHost<UsageQueryResult>('usage-query', {
      ...scopeParams, table, groupBy: [groupBy, groupBy2].filter(Boolean),
      filter: filters.split('\n').map(line => line.trim()).filter(Boolean),
      sort, top: queryTop || 25,
    })
    : Promise.resolve(null), [tab, scopeParams, table, groupBy, groupBy2, filters, sort, queryTop]);
  const queryData = usePageData(readQuery);

  const refreshAll = () => { reportData.refresh(); sessionData.refresh(); queryData.refresh(); };
  const summary = report?.summary;
  const activeSession = sessionData.value?.session;
  const contextPoints = sessionData.value?.context ?? (tab === 'sessions' ? [] : report?.context ?? []);
  const contextWindow = activeSession?.contextWindow ?? report?.sessions.find(item => item.id === (activeSessionId || report?.contextSessionId))?.contextWindow ?? null;

  function changeTable(next: UsageTable) {
    setTable(next);
    setGroupBy(GROUP_OPTIONS[next][0]);
    setGroupBy2('');
  }

  return <article className="yard-workspace-page yard-usage-page" aria-label="Usage analytics">
    <header>
      <div><h1><Gauge size={23} />Usage</h1>
        <p>Local Codex session tool calls, token consumption, truncation savings, and context-window history.</p></div>
      <button type="button" onClick={refreshAll}><RefreshCw size={15} />Refresh</button>
    </header>
    <PageError error={reportData.error} retry={reportData.refresh} />

    <section className="yard-page-section yard-usage-filters" aria-label="Filters">
      <div className="yard-page-segments" role="group" aria-label="Time range">
        {([['7', 'Last 7 days'], ['30', 'Last 30 days'], ['all', 'All time']] as const).map(([value, label]) =>
          <button type="button" key={value} aria-pressed={range === value} onClick={() => { setRange(value); setSince(''); }}>{label}</button>)}
      </div>
      <label>Since<input type="date" value={since} onChange={event => setSince(event.currentTarget.value)} /></label>
      <label>Until<input type="date" value={until} onChange={event => setUntil(event.currentTarget.value)} /></label>
      <label>Project path<input type="search" placeholder="cwd contains…" value={project} onChange={event => setProject(event.currentTarget.value)} /></label>
      <label>Sessions<input type="number" min={1} max={500} value={limit} onChange={event => setLimit(Number(event.currentTarget.value) || 30)} /></label>
      <label className="yard-usage-check"><input type="checkbox" checked={includeArchived} onChange={event => setIncludeArchived(event.currentTarget.checked)} />Include archived</label>
    </section>

    {!report && !reportData.error && <p role="status" className="yard-page-muted">Loading local Codex sessions…</p>}

    {report && <>
      <section className="yard-page-section" aria-label="Summary">
        <div className="yard-usage-kpis">
          <Kpi label="Sessions" value={formatNumber(summary?.sessions)} hint={includeArchived ? 'including archived' : 'active sessions'} />
          <Kpi label="Tool calls" value={formatNumber(summary?.calls)} hint={`${formatNumber(summary?.truncated)} truncated`} />
          <Kpi label="Actual tokens" value={formatNumber(summary?.actualTokens)} hint="entered context" />
          <Kpi label="Original tokens" value={formatNumber(summary?.origTokens)} hint="before truncation" />
          <Kpi label="Saved by truncation" value={formatNumber(summary?.savedTokens)} hint={formatPercent(summary?.savedRatio)} />
          <Kpi label="Compactions" value={formatNumber(summary?.compactions)} hint="context rewrites" />
        </div>
      </section>

      <nav className="yard-page-segments yard-usage-tabs" role="group" aria-label="Usage views">
        {([['overview', 'Overview'], ['commands', 'Commands'], ['sessions', 'Sessions'], ['custom', 'Custom analysis']] as const).map(([value, label]) =>
          <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}
      </nav>

      {tab === 'overview' && <>
        <section className="yard-page-section">
          <h2>Token source composition</h2>
          <TokenSourceComposition summary={report.summary} />
        </section>
        <section className="yard-page-section">
          <h2>Daily token usage and calls</h2>
          <DailyTrendChart rows={report.daily} />
        </section>
        <section className="yard-page-section">
          <h2>Tool token share and truncation savings</h2>
          <StackedTokenBars rows={report.tools} groupField="tool" />
          <details className="yard-usage-details"><summary>Detailed tool metrics</summary>
            <GroupTable rows={report.tools} groupBy={['tool']} />
          </details>
        </section>
        <section className="yard-page-section">
          <h2>Top calls by actual tokens</h2>
          {report.topCalls.length ? <div className="yard-usage-table-wrap">
            <table className="yard-usage-table">
              <thead><tr>
                <th>Time</th><th>Tool</th><th className="yard-usage-num">Actual</th><th className="yard-usage-num">Original</th>
                <th>Source</th><th>Truncated</th><th>Command / arguments</th>
              </tr></thead>
              <tbody>{report.topCalls.map(call => <tr key={call.sessionId + call.callId}>
                <td>{shortTime(call.timestamp)}</td>
                <td>{call.tool}{call.nestedTools ? <small> ({call.nestedTools})</small> : ''}</td>
                <td className="yard-usage-num">{formatNumber(call.actualTokens)}</td>
                <td className="yard-usage-num">{formatNumber(call.origTokens)}</td>
                <td>{call.tokenSource}</td>
                <td>{call.truncated ? 'Yes' : ''}</td>
                <td className="yard-usage-wrap yard-usage-cmd" title={call.cmd || call.argsSummary}>{call.cmd || call.argsSummary}</td>
              </tr>)}</tbody>
            </table>
          </div> : <p className="yard-page-muted">No calls in this range.</p>}
        </section>
        <section className="yard-page-section">
          <h2>Recent sessions</h2>
          <SessionList sessions={report.sessions.slice(0, 10)} activeId={activeSessionId}
            onSelect={id => { setSelectedSession(id); setTab('sessions'); }} />
        </section>
      </>}

      {tab === 'commands' && <>
        <section className="yard-page-section">
          <h2>Shell command token share and truncation savings</h2>
          <StackedTokenBars rows={report.shellCommands} groupField="command" />
        </section>
        <section className="yard-page-section">
          <h2>Shell commands</h2>
          <p className="yard-page-muted">Pipe and chained command output is attributed to the first substantive command, skipping cd/echo.</p>
          <GroupTable rows={report.shellCommands} groupBy={['command']} />
        </section>
        <section className="yard-page-section">
          <h2>Command + flag combinations</h2>
          <GroupTable rows={report.parameterGroups} groupBy={['signature']} />
        </section>
        <section className="yard-page-section">
          <h2>Flags</h2>
          <GroupTable rows={report.flags} groupBy={['commandFlag']} />
        </section>
        <section className="yard-page-section">
          <h2>Working directories</h2>
          <GroupTable rows={report.workdirs} groupBy={['workdir']} />
        </section>
        <section className="yard-page-section">
          <h2>Non-shell tool arguments</h2>
          <GroupTable rows={report.nonShellGroups} groupBy={['tool', 'argsSummary']} />
        </section>
      </>}

      {tab === 'sessions' && <>
        <section className="yard-page-section">
          <h2>Session context window occupancy</h2>
          <SessionOccupancyBars sessions={report.sessions} />
        </section>
        <section className="yard-page-section">
          <h2>Sessions</h2>
          <SessionList sessions={report.sessions} activeId={activeSessionId} onSelect={setSelectedSession} />
        </section>
        <section className="yard-page-section">
          <h2>Context window history {activeSessionId ? <code>{activeSessionId.slice(0, 8)}</code> : ''}</h2>
          <PageError error={sessionData.error} retry={sessionData.refresh} />
          {!sessionData.value && activeSessionId && <p role="status" className="yard-page-muted">Loading session timeline…</p>}
          {contextPoints.length > 0 && <ContextChart points={contextPoints} contextWindow={contextWindow} />}
          {activeSession && <div className="yard-usage-kpis yard-usage-kpis-compact">
            <Kpi label="Calls" value={formatNumber(activeSession.calls)} />
            <Kpi label="Actual tokens" value={formatNumber(activeSession.actualTokens)} />
            <Kpi label="Peak context" value={formatNumber(activeSession.peakInputTokens)} hint={activeSession.contextWindow ? `of ${formatNumber(activeSession.contextWindow)} · ${formatPercent(activeSession.peakInputTokens / activeSession.contextWindow)}` : undefined} />
            <Kpi label="Compactions" value={formatNumber(activeSession.compactions)} />
            <Kpi label="Truncated" value={formatNumber(activeSession.truncated)} />
          </div>}
        </section>
        {sessionData.value && <section className="yard-page-section">
          <h2>Session calls</h2>
          <div className="yard-usage-table-wrap yard-usage-scroll">
            <table className="yard-usage-table">
              <thead><tr>
                <th>Time</th><th>Tool</th><th className="yard-usage-num">Actual</th><th className="yard-usage-num">Original</th>
                <th>Source</th><th>Truncated</th><th>Command / arguments</th>
              </tr></thead>
              <tbody>{sessionData.value.calls.map(call => <tr key={call.callId}>
                <td>{shortTime(call.timestamp)}</td>
                <td>{call.tool}</td>
                <td className="yard-usage-num">{formatNumber(call.actualTokens)}</td>
                <td className="yard-usage-num">{formatNumber(call.origTokens)}</td>
                <td>{call.tokenSource}</td>
                <td>{call.truncated ? 'Yes' : ''}</td>
                <td className="yard-usage-wrap yard-usage-cmd" title={call.cmd || call.argsSummary}>{call.cmd || call.argsSummary}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>}
      </>}

      {tab === 'custom' && <>
        <section className="yard-page-section">
          <h2>Custom grouping</h2>
          <div className="yard-usage-custom-controls">
            <label>Table<select value={table} onChange={event => changeTable(event.currentTarget.value as UsageTable)}>
              <option value="calls">Calls</option><option value="commands">Commands</option><option value="flags">Flags</option>
            </select></label>
            <label>Group by<select value={groupBy} onChange={event => setGroupBy(event.currentTarget.value)}>
              {GROUP_OPTIONS[table].map(field => <option key={field} value={field}>{FIELD_LABELS[field] ?? field}</option>)}
            </select></label>
            <label>Then by<select value={groupBy2} onChange={event => setGroupBy2(event.currentTarget.value)}>
              <option value="">(none)</option>
              {GROUP_OPTIONS[table].filter(field => field !== groupBy).map(field =>
                <option key={field} value={field}>{FIELD_LABELS[field] ?? field}</option>)}
            </select></label>
            <label>Sort by<select value={sort} onChange={event => setSort(event.currentTarget.value)}>
              {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label>Top<input type="number" min={0} max={1000} value={queryTop} onChange={event => setQueryTop(Number(event.currentTarget.value) || 25)} /></label>
          </div>
          <label className="yard-usage-filter-field">
            <span>Filters (one per line, e.g. <code>tool=exec_command</code>, <code>actualTokens&gt;=2000</code>,
              <code>cmd contains ssh</code>, <code>truncated=true</code>)</span>
            <textarea rows={3} value={filterDraft} onChange={event => setFilterDraft(event.currentTarget.value)}
              placeholder={'tool=exec_command\nactualTokens>=2000'} />
          </label>
          <div className="yard-usage-actions">
            <button type="button" className="yard-page-primary" onClick={() => setFilters(filterDraft)}>Apply filters</button>
            <button type="button" onClick={() => { setFilterDraft(''); setFilters(''); }}>Clear</button>
            {queryData.value && <span className="yard-page-muted">{formatNumber(queryData.value.totalRows)} matching rows</span>}
          </div>
          <PageError error={queryData.error} retry={queryData.refresh} />
          {!queryData.value && !queryData.error && <p role="status" className="yard-page-muted">Running query…</p>}
          {queryData.value && <GroupTable rows={queryData.value.rows} groupBy={queryData.value.groupBy} emptyText="No rows matched this grouping and filter." />}
        </section>
      </>}
    </>}
  </article>;
}
