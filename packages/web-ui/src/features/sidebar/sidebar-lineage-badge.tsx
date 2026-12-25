import type { SidebarLineageStats } from '@agent-yard/agent-core';

export function SidebarLineageBadge({ stats, open, toggle }: {
  stats: SidebarLineageStats;
  open: boolean;
  toggle(): void;
}) {
  if (stats.total <= 0) return null;
  const attention = stats.approval > 0;
  const error = !attention && stats.error > 0;
  const running = !attention && !error && stats.running > 0;
  const label = attention ? `待批 ${stats.approval}` : error ? `异常 ${stats.error}` : running
    ? `${stats.completed}/${stats.total}` : `⑂ ${stats.total}`;
  return <button
    type="button"
    className={`yard-sidebar-lineage-badge${attention ? ' is-attention' : error ? ' is-error' : running ? ' is-running' : ''}`}
    data-open={open || undefined}
    aria-label={label}
    aria-expanded={open}
    title={label}
    onClick={event => { event.stopPropagation(); toggle(); }}>
    {running && <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" className="yard-sidebar-lineage-ring">
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="1.5" />
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={`${Math.max(2, 34 * (stats.completed / Math.max(stats.total, 1)))} 34`} transform="rotate(-90 7 7)" />
    </svg>}
    <span>{label}</span>
  </button>;
}
