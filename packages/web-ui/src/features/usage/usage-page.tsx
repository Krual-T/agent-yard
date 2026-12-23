import { Gauge, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  UsageCallRow, UsageContextPoint, UsageDailyRow, UsageGroupRow, UsageQueryResult, UsageReport, UsageSessionDetail,
  UsageSessionSummary, UsageTable,
} from '@agent-yard/protocol';
import { fetchHost, PageError, usePageData, type WorkspacePageProps } from '../../app/page-controls.tsx';
import { useUsageI18n, type UsageDictionary } from './usage-i18n.ts';
import './usage-page.css';

type Tab = 'overview' | 'diagnostics' | 'harness';
type Trend = 'tokens' | 'activity';
type ConsumerMode = 'tool' | 'command' | 'call';

const GROUP_OPTIONS: Record<UsageTable, string[]> = {
  calls: ['tool', 'nestedTools', 'primaryCommand', 'primarySignature', 'workdir', 'argsSummary', 'date', 'hour', 'sessionId', 'tokenSource', 'truncated'],
  commands: ['command', 'subcommand', 'signature', 'flags', 'tool', 'workdir', 'date', 'hour', 'sessionId', 'isPrimary'],
  flags: ['commandFlag', 'flag', 'command', 'subcommand', 'workdir', 'date', 'hour', 'sessionId', 'isPrimary'],
};

function fieldLabel(field: string, d: UsageDictionary): string {
  const labels: Record<string, string> = {
    tool: d.tool, nestedTools: d.byTool, primaryCommand: d.command, primarySignature: d.commandFlags, workdir: d.workdirs, argsSummary: d.nonShellArgs,
    date: d.date, hour: d.date, sessionId: d.sessions, truncated: d.truncated, tokenSource: d.source, command: d.command, subcommand: d.command,
    signature: d.commandFlags, flags: d.commandFlags, commandFlag: d.commandFlags, isPrimary: d.tool,
  };
  return labels[field] ?? field;
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function ratio(value: number | null | undefined): number {
  return Math.max(0, Math.min(1, value ?? 0));
}

function shortText(value: string, limit = 80): string {
  const flat = value.replace(/\s+/g, ' ').trim();
  return flat.length <= limit ? flat : flat.slice(0, limit - 1) + '…';
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <div className="yard-usage-kpi"><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>;
}

function Empty({ children }: { children: string }) {
  return <p className="yard-page-muted">{children}</p>;
}

function StackedBar({ actual, saved = 0, max, label }: { actual: number; saved?: number; max: number; label?: string }) {
  const ceiling = Math.max(1, max, actual + saved);
  return <div className="yard-usage-stack" aria-label={label} title={label}>
    <span className="yard-usage-bar-actual" style={{ width: `${actual / ceiling * 100}%` }} />
    {saved > 0 && <span className="yard-usage-bar-saved" style={{ width: `${saved / ceiling * 100}%` }} />}
  </div>;
}

function DailyTrend({ rows, mode, onMode, number, d }: { rows: UsageDailyRow[]; mode: Trend; onMode(mode: Trend): void; number(value: number): string; d: UsageDictionary }) {
  const visible = rows.slice(-60);
  const max = Math.max(1, ...visible.map(row => mode === 'tokens' ? row.inputTokens + row.outputTokens : row.calls));
  if (!visible.length) return <Empty>{d.noData}</Empty>;
  const labelEvery = Math.max(1, Math.ceil(visible.length / 12));
  const totalSessions = visible.reduce((sum, row) => sum + row.sessions, 0);
  const totalCalls = visible.reduce((sum, row) => sum + row.calls, 0);
  return <div className="yard-usage-chart-wrap">
    <div className="yard-usage-switch" role="group" aria-label={d.dailyTrend}>
      <button type="button" aria-pressed={mode === 'tokens'} onClick={() => onMode('tokens')}>{d.tokens}</button>
      <button type="button" aria-pressed={mode === 'activity'} onClick={() => onMode('activity')}>{d.activity}</button>
    </div>
    <div className="yard-usage-daily-bars">
      {visible.map((row, index) => {
        const uncached = Math.max(0, row.inputTokens - row.cachedInputTokens);
        const cached = row.cachedInputTokens;
        const output = row.outputTokens;
        const value = mode === 'tokens' ? uncached + cached + output : row.calls;
        const tooltip = mode === 'tokens'
          ? `${row.date} · ${number(uncached)} ${d.uncachedInput} · ${number(cached)} ${d.cachedTokens} · ${number(output)} ${d.output}`
          : `${row.date} · ${number(row.calls)} ${d.calls} · ${number(row.sessions)} ${d.sessions}`;
        return <div className="yard-usage-daily-column" key={row.date} title={tooltip}>
          <div className="yard-usage-daily-bar" style={{ height: `${value > 0 ? Math.max(3, value / max * 100) : 0}%` }}>
            {mode === 'tokens'
              ? <>{output > 0 && <span className="yard-usage-daily-output" style={{ height: `${output / Math.max(1, value) * 100}%` }} />}{cached > 0 && <span className="yard-usage-daily-cached" style={{ height: `${cached / Math.max(1, value) * 100}%` }} />}{uncached > 0 && <span className="yard-usage-daily-uncached" style={{ height: `${uncached / Math.max(1, value) * 100}%` }} />}</>
              : value > 0 && <span className="yard-usage-daily-calls" style={{ height: '100%' }} />}
          </div>
          <small>{index % labelEvery === 0 || index === visible.length - 1 ? row.date.slice(5) : '\u00a0'}</small>
        </div>;
      })}
    </div>
    <div className="yard-usage-chart-legend">
      {mode === 'tokens'
        ? <><span><i className="yard-usage-swatch yard-usage-swatch-uncached" />{d.uncachedInput}</span><span><i className="yard-usage-swatch yard-usage-swatch-cached" />{d.cachedTokens}</span><span><i className="yard-usage-swatch yard-usage-swatch-output" />{d.output}</span></>
        : <><span><i className="yard-usage-swatch yard-usage-swatch-calls" />{number(totalCalls)} {d.calls}</span><span>{number(totalSessions)} {d.sessions}</span></>}
    </div>
  </div>;
}

function ProjectBreakdown({ report, number, percent, onProject, d }: { report: UsageReport; number(value: number): string; percent(value: number): string; onProject(path: string): void; d: UsageDictionary }) {
  const max = Math.max(1, ...report.projects.map(project => project.inputTokens + project.outputTokens));
  if (!report.projects.length) return <Empty>{d.noData}</Empty>;
  return <><div className="yard-usage-breakdown-list">{report.projects.slice(0, 10).map(project => <button type="button" className="yard-usage-breakdown-row" key={project.path} onClick={() => onProject(project.path)}>
    <span className="yard-usage-breakdown-name"><strong>{project.label}</strong><small>{project.path}</small></span>
    <span className="yard-usage-breakdown-bar"><span style={{ width: `${(project.inputTokens + project.outputTokens) / max * 100}%` }} /></span>
    <span className="yard-usage-breakdown-value">{number(project.sessions)} · {number(project.inputTokens)} / {number(project.outputTokens)} · {percent(project.cacheHitRatio)}</span>
  </button>)}</div><div className="yard-usage-table-wrap"><table className="yard-usage-table"><thead><tr><th>{d.projectName}</th><th className="yard-usage-num">{d.sessions}</th><th className="yard-usage-num">{d.input} / {d.output}</th><th className="yard-usage-num">{d.cacheRate}</th><th className="yard-usage-num">{d.actualTokens}</th><th className="yard-usage-num">{d.compactions}</th></tr></thead><tbody>{report.projects.slice(0, 10).map(project => <tr key={project.path}><td>{project.label}</td><td className="yard-usage-num">{number(project.sessions)}</td><td className="yard-usage-num">{number(project.inputTokens)} / {number(project.outputTokens)}</td><td className="yard-usage-num">{percent(project.cacheHitRatio)}</td><td className="yard-usage-num">{number(project.actualTokens)}</td><td className="yard-usage-num">{number(project.compactions)}</td></tr>)}</tbody></table></div></>;
}

function ModelBreakdown({ report, number, percent, d }: { report: UsageReport; number(value: number): string; percent(value: number): string; d: UsageDictionary }) {
  if (!report.models.length) return <Empty>{d.noData}</Empty>;
  return <div className="yard-usage-table-wrap"><table className="yard-usage-table"><thead><tr><th>{d.model}</th><th className="yard-usage-num">{d.requests}</th><th className="yard-usage-num">{d.sessions}</th><th className="yard-usage-num">{d.input}</th><th className="yard-usage-num">{d.cacheRate}</th><th className="yard-usage-num">{d.output} / {d.reasoning}</th><th className="yard-usage-num">{d.share}</th></tr></thead><tbody>{report.models.map(row => <tr key={row.model}><td>{row.model}</td><td className="yard-usage-num">{number(row.requests)}</td><td className="yard-usage-num">{number(row.sessions)}</td><td className="yard-usage-num">{number(row.inputTokens)}</td><td className="yard-usage-num">{percent(row.cacheHitRatio)}</td><td className="yard-usage-num">{number(row.outputTokens)} / {number(row.reasoningTokens)}</td><td className="yard-usage-num">{percent(row.tokenShare)}</td></tr>)}</tbody></table></div>;
}

function ContextPressure({ sessions, number, percent, selected, onSelect, d }: { sessions: UsageSessionSummary[]; number(value: number): string; percent(value: number): string; selected: string; onSelect(id: string): void; d: UsageDictionary }) {
  const ranked = sessions.filter(item => item.contextWindow && item.peakInputTokens > 0).sort((a, b) => (b.peakInputTokens / (b.contextWindow ?? 1)) - (a.peakInputTokens / (a.contextWindow ?? 1))).slice(0, 10);
  if (!ranked.length) return <Empty>{d.noContext}</Empty>;
  return <div className="yard-usage-pressure-list">{ranked.map(session => {
    const pressure = session.peakInputTokens / (session.contextWindow ?? 1);
    return <button type="button" className={selected === session.id ? 'yard-usage-pressure-row yard-usage-selected' : 'yard-usage-pressure-row'} key={session.id} onClick={() => onSelect(session.id)}>
      <span className="yard-usage-breakdown-name"><strong>{session.title}</strong><small>{session.timestamp.slice(0, 10)} · {session.projectLabel}</small></span>
      <span className="yard-usage-pressure-bar"><span className={pressure >= .85 ? 'danger' : pressure >= .65 ? 'warn' : ''} style={{ width: `${Math.min(100, pressure * 100)}%` }} /></span>
      <span className="yard-usage-breakdown-value">{percent(pressure)} · {number(session.compactions)}</span>
    </button>;
  })}</div>;
}

function ContextChart({ points, calls = [], contextWindow, number, dateTime, d }: { points: UsageContextPoint[]; calls?: UsageCallRow[]; contextWindow: number | null; number(value: number): string; dateTime(value: string): string; d: UsageDictionary }) {
  if (!points.length) return <Empty>{d.noContext}</Empty>;
  const width = 760, height = 230, pad = { left: 56, right: 14, top: 16, bottom: 30 };
  const peak = Math.max(1, ...points.map(point => Math.max(point.inputTokens, point.cachedInputTokens)));
  const max = contextWindow && contextWindow > peak ? contextWindow : peak;
  const plotWidth = width - pad.left - pad.right;
  const x = (index: number) => points.length === 1 ? pad.left + plotWidth / 2 : pad.left + index / (points.length - 1) * plotWidth;
  const y = (value: number) => height - pad.bottom - Math.min(1, value / max) * (height - pad.top - pad.bottom);
  const line = points.map((point, index) => `${x(index).toFixed(1)},${y(point.inputTokens).toFixed(1)}`).join(' ');
  const cachedPolygon = `${points.map((point, index) => `${x(index).toFixed(1)},${y(point.cachedInputTokens).toFixed(1)}`).join(' ')} ${x(points.length - 1).toFixed(1)},${y(0).toFixed(1)} ${x(0).toFixed(1)},${y(0).toFixed(1)}`;
  return <div className="yard-usage-chart-wrap"><svg className="yard-usage-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={d.sessionContextInspector}>
    <line className="yard-usage-grid" x1={pad.left} x2={width - pad.right} y1={y(max)} y2={y(max)} /><line className="yard-usage-grid" x1={pad.left} x2={width - pad.right} y1={y(max / 2)} y2={y(max / 2)} /><line className="yard-usage-grid" x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} /><line className="yard-usage-warning" x1={pad.left} x2={width - pad.right} y1={y(120000)} y2={y(120000)} /><text className="yard-usage-axis" x={width - pad.right} y={y(120000) - 4} textAnchor="end">120k</text>
    {points.length > 1 && <polygon className="yard-usage-area" points={cachedPolygon} />}
    {points.map((point, index) => point.compaction && <line key={`compaction-${index}`} className="yard-usage-compaction" x1={x(index)} x2={x(index)} y1={pad.top} y2={height - pad.bottom} />)}
    {calls.filter(call => call.idlePoll).map(call => { const index = Math.max(0, points.findIndex(point => point.timestamp >= call.timestamp)); return <circle key={`idle-${call.callId}`} className="yard-usage-idle-mark" cx={x(index)} cy={y(points[index]?.inputTokens ?? 0)} r="5"><title>{d.idlePoll}</title></circle>; })}
    {points.length > 1 && <polyline className="yard-usage-line" points={line} />}
    {points.map((point, index) => <circle key={`${point.timestamp}-${index}`} className="yard-usage-chart-point" cx={x(index)} cy={y(point.inputTokens)} r="3"><title>{`${dateTime(point.timestamp)} · ${number(point.inputTokens)} ${d.input} · ${number(point.cachedInputTokens)} ${d.cachedTokens} · ${number(point.outputTokens)} ${d.output}${point.reasoningOutputTokens ? ` (${number(point.reasoningOutputTokens)} ${d.reasoning})` : ''}${point.compaction ? ` · ${d.compaction}` : ''}`}</title></circle>)}
    <text className="yard-usage-axis" x={pad.left - 8} y={y(max) + 4} textAnchor="end">{number(max)}</text><text className="yard-usage-axis" x={pad.left - 8} y={y(max / 2) + 4} textAnchor="end">{number(max / 2)}</text><text className="yard-usage-axis" x={pad.left - 8} y={y(0) + 4} textAnchor="end">0</text>
  </svg><div className="yard-usage-chart-legend"><span><i className="yard-usage-line-swatch" />{d.input}</span><span><i className="yard-usage-area-swatch" />{d.cachedTokens}</span><span><i className="yard-usage-compaction-swatch" />{d.compaction}</span></div></div>;
}

function HarnessLine({ values, labels, max, color = 'var(--app-color-text-accent)', number }: { values: number[]; labels: string[]; max?: number; color?: string; number: (value: number) => string }) {
  const width = 760, height = 230, pad = { left: 48, right: 16, top: 18, bottom: 30 };
  const ceiling = Math.max(1, max ?? 0, ...values);
  const x = (index: number) => pad.left + (values.length <= 1 ? .5 : index / (values.length - 1)) * (width - pad.left - pad.right);
  const y = (value: number) => height - pad.bottom - value / ceiling * (height - pad.top - pad.bottom);
  return <svg className="yard-usage-chart" viewBox={`0 0 ${width} ${height}`} role="img"><line className="yard-usage-grid" x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} /><polyline fill="none" stroke={color} strokeWidth="3" points={values.map((value, index) => `${x(index)},${y(value)}`).join(' ')} />{values.map((value, index) => <g key={labels[index]}><circle fill={color} cx={x(index)} cy={y(value)} r="4"><title>{`${labels[index]} · ${number(value)}`}</title></circle><text className="yard-usage-axis" x={x(index)} y={height - 8} textAnchor="middle">{labels[index]}</text></g>)}<text className="yard-usage-axis" x={pad.left - 6} y={y(ceiling) + 4} textAnchor="end">{number(ceiling)}</text></svg>;
}

function HarnessEval({ report, number, percent, d }: { report: UsageReport; number: (value: number) => string; percent: (value: number) => string; d: UsageDictionary }) {
  const [stageMetric, setStageMetric] = useState<'reread' | 'delta' | 'idle'>('reread');
  const metrics = report.harness;
  const stageLabels = metrics.stages.map(item => item.stage);
  const bestStage = metrics.stages.reduce((best, item) => item.unmodifiedRereadRatio < best.unmodifiedRereadRatio ? item : best, metrics.stages[0]);
  const maxReasoning = Math.max(1, ...metrics.reasoningInflation.map(item => item.reasoningTokensMedian));
  return <div className="yard-usage-harness-grid">
    <section className="yard-page-section yard-usage-eval-card"><h2>{d.compressionStages}<span className="yard-usage-badge">{bestStage?.stage ?? '—'}</span></h2><div className="yard-usage-switch"><button type="button" aria-pressed={stageMetric === 'reread'} onClick={() => setStageMetric('reread')}>{d.rereadRate}</button><button type="button" aria-pressed={stageMetric === 'delta'} onClick={() => setStageMetric('delta')}>{d.deltaInput}</button><button type="button" aria-pressed={stageMetric === 'idle'} onClick={() => setStageMetric('idle')}>{d.idlePoll}</button></div><HarnessLine values={metrics.stages.map(item => stageMetric === 'reread' ? item.unmodifiedRereadRatio : stageMetric === 'delta' ? item.avgDeltaInputPerStep : item.idlePollRatio)} labels={stageLabels} max={stageMetric === 'reread' || stageMetric === 'idle' ? 1 : undefined} number={stageMetric === 'reread' || stageMetric === 'idle' ? percent : number} /><div className="yard-usage-chart-legend"><span>{d.rereadRate} {percent(metrics.unmodifiedRereadRatio)}</span><span>{d.deltaInput} {number(metrics.avgDeltaInputPerStep)}</span><span>{d.idlePoll} {percent(metrics.idlePollRatio)}</span></div></section>
    <section className="yard-page-section yard-usage-eval-card"><h2>{d.reasoningInflation}</h2><HarnessLine values={metrics.reasoningInflation.map(item => item.reasoningTokensMedian)} labels={metrics.reasoningInflation.map(item => item.bucket)} max={maxReasoning} number={number} /></section>
    <section className="yard-page-section yard-usage-eval-card"><h2>{d.driftByDepth}</h2><HarnessLine values={metrics.depthDrift.map(item => item.absWorkdirRatio)} labels={metrics.depthDrift.map(item => item.bucket)} max={1} number={percent} /><div className="yard-usage-chart-legend"><span>cwd {percent(metrics.absWorkdirRatio)}</span><span>cd {percent(metrics.hasCdRatio)}</span><span>rg {percent(metrics.rgShare)}</span></div></section>
    <section className="yard-page-section yard-usage-eval-card"><h2>{d.costSegments}</h2><div className="yard-usage-cost-stack" title={`${d.harnessCost} ${metrics.cost.estimatedCostUsd === null ? 'unpriced' : metrics.cost.estimatedCostUsd.toFixed(4)}`}><span className="fresh" style={{ width: `${metrics.cost.freshShare * 100}%` }} /><span className="cached" style={{ width: `${metrics.cost.cachedShare * 100}%` }} /><span className="output" style={{ width: `${metrics.cost.outputShare * 100}%` }} /></div><div className="yard-usage-chart-legend"><span>{d.harnessCost}: {metrics.cost.estimatedCostUsd === null ? 'unpriced' : `$${metrics.cost.estimatedCostUsd.toFixed(4)}`}</span><span>{d.idlePoll}: {percent(metrics.idlePollCostShare)}</span><span>{d.effectiveActionCost}: {metrics.costPerActionUsd === null ? 'unpriced' : `$${metrics.costPerActionUsd.toFixed(4)}`}</span></div></section>
    <section className="yard-page-section yard-usage-eval-card yard-usage-scorecard"><h2>{d.modelScorecard}</h2>{report.models.map(model => <div className="yard-usage-score-row" key={model.model}><strong>{model.model}</strong><span>{model.estimatedCostUsd === null ? 'unpriced' : `$${model.estimatedCostUsd.toFixed(3)}`}</span><span>{number(model.reasoningTokens)} {d.reasoning}</span><i style={{ width: `${Math.min(100, model.tokenShare * 100)}%` }} /></div>)}{!report.models.length && <Empty>{d.noHarnessData}</Empty>}</section>
    <section className="yard-page-section yard-usage-eval-card"><h2>{d.compressionStages} / {d.modelScorecard}</h2>{report.comparisons.length ? report.comparisons.map(segment => <div className="yard-usage-segment-row" key={segment.label}><strong>{segment.label}</strong><span>{percent(segment.summary.unmodifiedRereadRatio)}</span><span>{number(segment.summary.avgDeltaInputPerStep)}</span><span>{percent(segment.summary.idlePollRatio)}</span></div>) : <Empty>{d.noHarnessData}</Empty>}</section>
  </div>;
}

function SessionTable({ sessions, number, percent, onSelect, d }: { sessions: UsageSessionSummary[]; number(value: number): string; percent(value: number): string; onSelect(id: string): void; d: UsageDictionary }) {
  const recent = [...sessions].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 10);
  if (!recent.length) return <Empty>{d.noSessions}</Empty>;
  return <div className="yard-usage-table-wrap"><table className="yard-usage-table"><thead><tr><th>{d.date}</th><th>{d.title}</th><th>{d.projectName}</th><th>{d.peakContext}</th><th className="yard-usage-num">{d.input} / {d.output}</th><th className="yard-usage-num">{d.cacheRate}</th><th className="yard-usage-num">{d.compactions}</th></tr></thead><tbody>{recent.map(session => {
    const pressure = session.contextWindow ? session.peakInputTokens / session.contextWindow : 0;
    return <tr key={session.id}><td>{session.timestamp.slice(0, 10)}</td><td><button type="button" className="yard-usage-link" onClick={() => onSelect(session.id)}>{shortText(session.title)}{session.archived ? ` · ${d.archived}` : ''}</button></td><td title={session.cwd}>{session.projectLabel}</td><td><div className="yard-usage-inline-pressure"><span className={pressure >= .85 ? 'danger' : pressure >= .65 ? 'warn' : ''} style={{ width: `${Math.min(100, pressure * 100)}%` }} /></div>{session.contextWindow ? percent(pressure) : '—'}</td><td className="yard-usage-num">{number(session.inputTokens)} / {number(session.outputTokens)}</td><td className="yard-usage-num">{percent(session.cacheHitRatio)}</td><td className="yard-usage-num">{number(session.compactions)}</td></tr>;
  })}</tbody></table></div>;
}

function CallsTable({ calls, number, onSort, d }: { calls: UsageCallRow[]; number(value: number): string; onSort: 'time' | 'actual'; d: UsageDictionary }) {
  const rows = [...calls].sort((a, b) => onSort === 'actual' ? b.actualTokens - a.actualTokens : b.timestamp.localeCompare(a.timestamp));
  if (!rows.length) return <Empty>{d.noCalls}</Empty>;
  return <div className="yard-usage-table-wrap yard-usage-scroll"><table className="yard-usage-table"><thead><tr><th>{d.date}</th><th>{d.tool}</th><th className="yard-usage-num">{d.actualTokens}</th><th className="yard-usage-num">{d.original}</th><th>{d.truncated}</th><th>{d.command}</th></tr></thead><tbody>{rows.map(call => <tr key={call.sessionId + call.callId}><td>{call.timestamp.slice(0, 16).replace('T', ' ')}</td><td>{call.tool}</td><td className="yard-usage-num" title={`${d.source}: ${call.tokenSource}`}>{number(call.actualTokens)}</td><td className="yard-usage-num">{number(call.origTokens)}</td><td>{call.truncated ? d.yes : '—'}</td><td className="yard-usage-wrap yard-usage-cmd" title={call.cmd || call.argsSummary}>{call.cmd || call.argsSummary}</td></tr>)}</tbody></table></div>;
}

function GroupTable({ rows, groupBy, number, percent, d }: { rows: UsageGroupRow[]; groupBy: string[]; number(value: number): string; percent(value: number): string; d: UsageDictionary }) {
  if (!rows.length) return <Empty>{d.noData}</Empty>;
  return <div className="yard-usage-table-wrap"><table className="yard-usage-table"><thead><tr>{groupBy.map(field => <th key={field}>{fieldLabel(field, d)}</th>)}<th className="yard-usage-num">{d.calls}</th><th className="yard-usage-num">{d.actualTokens}</th><th className="yard-usage-num">{d.share}</th><th className="yard-usage-num">{d.average}</th><th className="yard-usage-num">{d.p90Max}</th><th className="yard-usage-num">{d.truncated}</th></tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{groupBy.map(field => <td key={field} className="yard-usage-wrap">{String(row[field] ?? '—')}</td>)}<td className="yard-usage-num">{number(row.calls)}</td><td className="yard-usage-num">{number(row.actualTokens)}</td><td className="yard-usage-num">{percent(row.tokenShare)}</td><td className="yard-usage-num">{number(row.avgTokens)}</td><td className="yard-usage-num">{number(row.p90Tokens)} / {number(row.maxTokens)}</td><td className="yard-usage-num">{number(row.truncated)}</td></tr>)}</tbody></table></div>;
}

function TopCalls({ calls, number, d }: { calls: UsageCallRow[]; number(value: number): string; d: UsageDictionary }) {
  if (!calls.length) return <Empty>{d.noData}</Empty>;
  return <div className="yard-usage-table-wrap"><table className="yard-usage-table"><thead><tr><th>{d.date}</th><th>{d.tool}</th><th className="yard-usage-num">{d.actualTokens}</th><th className="yard-usage-num">{d.savedTokens}</th><th>{d.command}</th><th>{d.truncated}</th></tr></thead><tbody>{calls.slice(0, 10).map(call => <tr key={call.sessionId + call.callId}><td>{call.timestamp.slice(0, 16).replace('T', ' ')}</td><td>{call.tool}</td><td className="yard-usage-num" title={call.tokenSource}>{number(call.actualTokens)}</td><td className="yard-usage-num">{number(call.savedTokens)}</td><td className="yard-usage-wrap yard-usage-cmd">{call.cmd || call.argsSummary}</td><td>{call.truncated ? d.yes : '—'}</td></tr>)}</tbody></table></div>;
}

function AdvancedExplorer({ report, scopeParams, number, percent, d }: { report: UsageReport; scopeParams: Record<string, unknown>; number(value: number): string; percent(value: number): string; d: UsageDictionary }) {
  const [table, setTable] = useState<UsageTable>('calls');
  const [groupBy, setGroupBy] = useState('tool');
  const [groupBy2, setGroupBy2] = useState('');
  const [sort, setSort] = useState('actualTokens');
  const [top, setTop] = useState(25);
  const [filter, setFilter] = useState('');
  const [result, setResult] = useState<UsageQueryResult>();
  const [error, setError] = useState('');
  const run = async () => {
    setError('');
    try {
      setResult(await fetchHost<UsageQueryResult>('usage-query', { ...scopeParams, table, groupBy: [groupBy, groupBy2].filter(Boolean), sort, top, filter: filter.split('\n').map(line => line.trim()).filter(Boolean) }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  return <details className="yard-usage-details"><summary>{d.advanced} / {d.rawExplorer}</summary>
    <section className="yard-page-section"><h3>{d.commandFlags}</h3><GroupTable rows={report.parameterGroups} groupBy={['signature']} number={number} percent={percent} d={d} /></section>
    <section className="yard-page-section"><h3>{d.workdirs}</h3><GroupTable rows={report.workdirs} groupBy={['workdir']} number={number} percent={percent} d={d} /></section>
    <section className="yard-page-section"><h3>{d.nonShellArgs}</h3><GroupTable rows={report.nonShellGroups} groupBy={['tool', 'argsSummary']} number={number} percent={percent} d={d} /></section>
    <section className="yard-page-section"><h3>{d.tokenSources}</h3><div className="yard-usage-source-list">{Object.entries(report.summary.tokenSourceTokens).map(([source, value]) => <div key={source}><span>{source}</span><strong>{number(value)}</strong><small>{percent(report.summary.actualTokens ? value / report.summary.actualTokens : 0)}</small></div>)}</div></section>
    <section className="yard-page-section"><h3>{d.customQuery}</h3><div className="yard-usage-custom-controls"><label>{d.table}<select value={table} onChange={event => { const next = event.currentTarget.value as UsageTable; setTable(next); setGroupBy(GROUP_OPTIONS[next][0]); setGroupBy2(''); }}><option value="calls">calls</option><option value="commands">commands</option><option value="flags">flags</option></select></label><label>{d.groupBy}<select value={groupBy} onChange={event => setGroupBy(event.currentTarget.value)}>{GROUP_OPTIONS[table].map(field => <option key={field}>{field}</option>)}</select></label><label>{d.secondGroup}<select value={groupBy2} onChange={event => setGroupBy2(event.currentTarget.value)}><option value="">{d.all}</option>{GROUP_OPTIONS[table].map(field => <option key={field}>{field}</option>)}</select></label><label>{d.sortBy}<select value={sort} onChange={event => setSort(event.currentTarget.value)}><option value="actualTokens">actualTokens</option><option value="calls">calls</option><option value="avgTokens">avgTokens</option><option value="p90Tokens">p90Tokens</option><option value="maxTokens">maxTokens</option></select></label><label>{d.topRows}<input type="number" min="1" max="1000" value={top} onChange={event => setTop(Number(event.currentTarget.value) || 25)} /></label></div><textarea value={filter} onChange={event => setFilter(event.currentTarget.value)} placeholder="tool=exec_command\nactualTokens>=100" aria-label={d.customQuery} /><button type="button" onClick={() => void run()}>{d.apply}</button><PageError error={error} />{result && <GroupTable rows={result.rows} groupBy={result.groupBy} number={number} percent={percent} d={d} />}</section>
  </details>;
}

export default function UsagePage({ route, navigate }: WorkspacePageProps) {
  const { locale, dictionary: d } = useUsageI18n();
  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const percentFormatter = useMemo(() => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }), [locale]);
  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale]);
  const number = useCallback((value: number | null | undefined) => numberFormatter.format(Math.round(value ?? 0)), [numberFormatter]);
  const percent = useCallback((value: number | null | undefined) => percentFormatter.format(ratio(value)), [percentFormatter]);
  const routeParams = useMemo(() => new URLSearchParams(route.includes('?') ? route.slice(route.indexOf('?') + 1) : ''), [route]);
  const [range, setRange] = useState<'7' | '30' | 'all'>('30');
  const [since, setSince] = useState('');
  const [until, setUntil] = useState('');
  const [project, setProject] = useState('');
  const [model, setModel] = useState('');
  const [excludeOutliers, setExcludeOutliers] = useState(false);
  const [splitPoint1, setSplitPoint1] = useState('');
  const [splitPoint2, setSplitPoint2] = useState('');
  const [limit, setLimit] = useState(200);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [tab, setTab] = useState<Tab>(routeParams.get('tab') === 'diagnostics' ? 'diagnostics' : routeParams.get('tab') === 'harness' ? 'harness' : 'overview');
  const [selectedSession, setSelectedSession] = useState(routeParams.get('session') ?? '');
  const [trend, setTrend] = useState<Trend>('tokens');
  const [consumerMode, setConsumerMode] = useState<ConsumerMode>('tool');
  const [callSort, setCallSort] = useState<'time' | 'actual'>('actual');

  const [knownProjects, setKnownProjects] = useState<Array<{ path: string; label: string }>>([]);

  useEffect(() => {
    const nextTab = routeParams.get('tab');
    const nextSession = routeParams.get('session');
    if (nextTab === 'diagnostics' || nextTab === 'harness') setTab(nextTab);
    if (nextSession) setSelectedSession(nextSession);
  }, [routeParams]);

  const scopeParams = useMemo(() => ({
    ...(since ? { since } : range === 'all' ? {} : { since: isoDaysAgo(Number(range)) }),
    ...(until ? { until } : {}), ...(project ? { project } : {}), ...(model ? { model } : {}), ...(splitPoint1 || splitPoint2 ? { splitPoints: [splitPoint1, splitPoint2].filter(Boolean) } : {}), includeArchived, limit, excludeOutliers,
  }), [since, until, range, project, model, splitPoint1, splitPoint2, includeArchived, limit, excludeOutliers]);
  const readReport = useCallback(() => fetchHost<UsageReport>('usage-report', { ...scopeParams, top: 20 }), [scopeParams]);
  const reportData = usePageData(readReport);
  const report = reportData.value;
  useEffect(() => {
    if (!report) return;
    const next = report.projects.map(item => ({ path: item.path, label: item.label }));
    if (!project) {
      setKnownProjects(next);
    } else if (next.length) {
      setKnownProjects(current => {
        const seen = new Map(current.map(item => [item.path, item]));
        for (const item of next) seen.set(item.path, item);
        return [...seen.values()];
      });
    }
  }, [report, project]);
  const projectOptions = useMemo(() => {
    const items = new Map(knownProjects.map(item => [item.path, item]));
    for (const item of report?.projects ?? []) items.set(item.path, { path: item.path, label: item.label });
    if (project && !items.has(project)) items.set(project, { path: project, label: project });
    return [...items.values()];
  }, [knownProjects, report, project]);
  const activeSessionId = selectedSession || report?.contextSessionId || '';
  const readSession = useCallback(() => tab === 'diagnostics' && activeSessionId ? fetchHost<UsageSessionDetail>('usage-session', { sessionId: activeSessionId, includeArchived }) : Promise.resolve(null), [tab, activeSessionId, includeArchived]);
  const sessionData = usePageData(readSession);
  const detail = sessionData.value;
  const refresh = () => { reportData.refresh(); sessionData.refresh(); };
  const selectSession = (id: string) => { setSelectedSession(id); setTab('diagnostics'); navigate(`/usage?tab=diagnostics&session=${encodeURIComponent(id)}`); };
  const formatDateTime = useCallback((value: string) => {
    if (!value) return '—';
    const dt = new Date(value);
    return Number.isNaN(dt.getTime()) ? value : dateFormatter.format(dt);
  }, [dateFormatter]);
  const summary = report?.summary;
  const uncachedInput = Math.max(0, (summary?.totalInputTokens ?? 0) - (summary?.totalCachedInputTokens ?? 0));
  const reasoningShare = (summary?.totalOutputTokens ?? 0) > 0 ? Math.min(1, (summary?.totalReasoningTokens ?? 0) / (summary?.totalOutputTokens ?? 1)) : 0;
  const consumerRows = consumerMode === 'tool' ? report?.tools ?? [] : consumerMode === 'command' ? report?.shellCommands ?? [] : [];
  const consumerMax = Math.max(1, ...consumerRows.slice(0, 8).map(row => row.origTokens || (row.actualTokens + row.savedTokens)));

  return <article className="yard-workspace-page yard-usage-page" aria-label={d.usage}>
    <header><div><h1><Gauge size={23} />{d.usage}</h1><p>{d.usageDescription}</p></div><button type="button" onClick={refresh} aria-label={d.refresh}><RefreshCw size={15} />{d.refresh}</button></header>
    <section className="yard-page-section yard-usage-filters" aria-label={d.filters}><div className="yard-page-segments" role="group" aria-label={d.filters}>{([['7', d.last7Days], ['30', d.last30Days], ['all', d.allTime]] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={range === value} onClick={() => { setRange(value); setSince(''); }}>{label}</button>)}</div><label>{d.since}<input type="date" value={since} onChange={event => setSince(event.currentTarget.value)} /></label><label>{d.until}<input type="date" value={until} onChange={event => setUntil(event.currentTarget.value)} /></label><label>{d.project}<select value={project} onChange={event => setProject(event.currentTarget.value)}><option value="">{d.allProjects}</option>{projectOptions.map(item => <option value={item.path} key={item.path}>{item.label} · {item.path}</option>)}</select></label><label>{d.modelFilter}<select value={model} onChange={event => setModel(event.currentTarget.value)}><option value="">{d.allModels}</option>{(report?.models ?? []).map(item => <option value={item.model} key={item.model}>{item.model}</option>)}</select></label><label>{d.splitPoints}<input type="text" placeholder="2026-12-23T10:00:00Z" value={splitPoint1} onChange={event => setSplitPoint1(event.currentTarget.value)} /><input type="text" placeholder="2026-12-24T10:00:00Z" value={splitPoint2} onChange={event => setSplitPoint2(event.currentTarget.value)} /></label><label className="yard-usage-check"><input type="checkbox" checked={includeArchived} onChange={event => setIncludeArchived(event.currentTarget.checked)} />{d.includeArchived}</label><label className="yard-usage-check"><input type="checkbox" checked={excludeOutliers} onChange={event => setExcludeOutliers(event.currentTarget.checked)} />{d.excludeOutliers}</label></section>
    {!report && !reportData.error && <p role="status" className="yard-page-muted">{d.loading}</p>}
    <PageError error={reportData.error} retry={reportData.refresh} />
    {report && <>
      {summary && summary.matchedSessions > summary.sessions && <div className="yard-usage-session-notice" role="status"><span>{d.sessionsExpanded} ({number(summary.sessions)} / {number(summary.matchedSessions)})</span><button type="button" onClick={() => setLimit(500)}>{d.expandSessions}</button></div>}
      <section className="yard-page-section"><div className="yard-usage-kpis"><Kpi label={d.sessions} value={number(summary?.sessions)} hint={`${number(summary?.calls)} ${d.toolCalls.toLowerCase()}`} /><Kpi label={d.modelInputTokens} value={number(summary?.totalInputTokens)} hint={`${number(uncachedInput)} ${d.uncachedInput}`} /><Kpi label={d.cacheHitRate} value={percent(summary?.cacheHitRatio)} hint={`${number(summary?.totalCachedInputTokens)} ${d.cachedTokens}`} /><Kpi label={d.outputReasoning} value={number(summary?.totalOutputTokens)} hint={`${number(summary?.totalReasoningTokens)} ${d.reasoningShare} · ${percent(reasoningShare)}`} /><Kpi label={d.compactions} value={number(summary?.compactions)} hint={`${number(summary?.savedTokens)} ${d.tokensSaved}`} /></div></section>
      <nav className="yard-page-segments yard-usage-tabs" role="tablist" aria-label={d.usage}><button type="button" role="tab" aria-selected={tab === 'overview'} onClick={() => setTab('overview')}>{d.overview}</button><button type="button" role="tab" aria-selected={tab === 'diagnostics'} onClick={() => setTab('diagnostics')}>{d.diagnostics}</button><button type="button" role="tab" aria-selected={tab === 'harness'} onClick={() => setTab('harness')}>{d.harnessEval}</button></nav>
      {tab === 'overview' ? <>
        <section className="yard-page-section"><h2>{d.dailyTrend}</h2><DailyTrend rows={report.daily} mode={trend} onMode={setTrend} number={number} d={d} /></section>
        <section className="yard-page-section"><h2>{d.projectBreakdown}</h2><ProjectBreakdown report={report} number={number} percent={percent} onProject={setProject} d={d} /></section>
        <section className="yard-page-section"><h2>{d.modelBreakdown}</h2><ModelBreakdown report={report} number={number} percent={percent} d={d} /></section>
        <section className="yard-page-section"><h2>{d.recentSessions}</h2><SessionTable sessions={report.sessions} number={number} percent={percent} onSelect={selectSession} d={d} /></section>
      </> : tab === 'harness' ? <HarnessEval report={report} number={number} percent={percent} d={d} /> : <>
        <section className="yard-page-section"><h2>{d.contextPressureRanking}</h2><ContextPressure sessions={report.sessions} number={number} percent={percent} selected={activeSessionId} onSelect={selectSession} d={d} /></section>
        <section className="yard-page-section"><h2>{d.sessionContextInspector}</h2>{detail?.session ? <><div className="yard-usage-session-heading"><div><h3>{detail.session.title}</h3><p>{detail.session.projectLabel} · {detail.session.cwd}</p></div><span>{detail.session.models.join(', ') || d.modelUnknown}</span></div><div className="yard-usage-kpis yard-usage-kpis-compact"><Kpi label={d.peakContext} value={detail.session.contextWindow ? `${number(detail.session.peakInputTokens)} / ${number(detail.session.contextWindow)}` : number(detail.session.peakInputTokens)} hint={detail.session.contextWindow ? percent(detail.session.peakInputTokens / detail.session.contextWindow) : '—'} /><Kpi label={d.cacheHitRate} value={percent(detail.session.cacheHitRatio)} hint={number(detail.session.cachedInputTokens)} /><Kpi label={d.compactions} value={number(detail.session.compactions)} hint={number(detail.session.calls) + ' ' + d.toolCalls.toLowerCase()} /><Kpi label={d.toolCalls} value={number(detail.session.calls)} hint={`${number(detail.session.actualTokens)} ${d.toolOutputActual} · ${number(detail.session.savedTokens)} ${d.toolOutputSaved}`} /></div><ContextChart points={detail.context} calls={detail.calls} contextWindow={detail.session.contextWindow} number={number} dateTime={formatDateTime} d={d} /><div className="yard-usage-call-controls"><button type="button" aria-pressed={callSort === 'time'} onClick={() => setCallSort('time')}>{d.date}</button><button type="button" aria-pressed={callSort === 'actual'} onClick={() => setCallSort('actual')}>{d.actualTokens}</button></div><CallsTable calls={detail.calls} number={number} onSort={callSort} d={d} /></> : <Empty>{d.noSessions}</Empty>}</section>
        <section className="yard-page-section"><h2>{d.topContextConsumers}</h2><div className="yard-page-segments" role="group" aria-label={d.topContextConsumers}><button type="button" aria-pressed={consumerMode === 'tool'} onClick={() => setConsumerMode('tool')}>{d.byTool}</button><button type="button" aria-pressed={consumerMode === 'command'} onClick={() => setConsumerMode('command')}>{d.byShellCommand}</button><button type="button" aria-pressed={consumerMode === 'call'} onClick={() => setConsumerMode('call')}>{d.topSingleCalls}</button></div>{consumerMode === 'call' ? <TopCalls calls={report.topCalls} number={number} d={d} /> : <><div className="yard-usage-consumer-bars">{consumerRows.slice(0, 8).map(row => <div key={String(row.tool ?? row.command)}><span>{String(row.tool ?? row.command)}</span><StackedBar actual={row.actualTokens} saved={row.savedTokens} max={consumerMax} label={`${String(row.tool ?? row.command)}: ${number(row.actualTokens)} (${percent(row.tokenShare)})`} /><small>{percent(row.tokenShare)} · {number(row.actualTokens)}</small></div>)}</div><GroupTable rows={consumerRows} groupBy={[consumerMode === 'tool' ? 'tool' : 'command']} number={number} percent={percent} d={d} /></>}</section>
      </>}
      <AdvancedExplorer report={report} scopeParams={scopeParams} number={number} percent={percent} d={d} />
    </>}
  </article>;
}
