/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import type * as ReactType from 'react';
let React: typeof ReactType;

function HistoryActivity({ children, load }: { children: ReactType.ReactNode; load: () => Promise<void> }) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  return <>{children}<div className="my-2 text-sm text-token-text-secondary">
    <button type="button" disabled={loading} className="rounded-md px-2 py-1 hover:bg-token-bg-tertiary disabled:opacity-50"
      onClick={async () => {
        setLoading(true); setError(null);
        try { await load(); } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
        finally { setLoading(false); }
      }}>{loading ? '正在加载过程…' : '查看完整过程'}</button>
    {error && <span role="alert">{error}</span>}
  </div></>;
}

export function installHistoryActivity(react: typeof ReactType) {
  React = react;
  Object.assign(window, { workbenchHistoryActivity: (children: ReactType.ReactNode, load: () => Promise<void>) =>
    <HistoryActivity load={load}>{children}</HistoryActivity> });
}
