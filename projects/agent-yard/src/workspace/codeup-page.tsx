import { ArrowLeft, ArrowRight, ExternalLink, GitPullRequest, Link, RefreshCw } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { CodeupChange, CodeupChanges, CodeupView } from '../../lib/codeup.ts';
import { CodeupRequestError, codeupSettingsRoute, readCodeup, useCodeup } from './codeup-connection.tsx';
import { PageError, usePageData } from './page-controls.tsx';

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function ChangeRow({ change }: { change: CodeupChange }) {
  const updated = Date.parse(change.updatedAt);
  return <li className="yard-codeup-change">
    <div className="yard-codeup-change-details">
      <small>{change.repository}</small>
      <strong>{change.title}{change.draft && <span className="yard-codeup-draft">Draft</span>}</strong>
      {(change.source || change.target) && <div className="yard-codeup-branches">
        <code>{change.source}</code>{change.source && change.target && <ArrowRight size={12} aria-label="into" />}
        <code>{change.target}</code>
      </div>}
    </div>
    <div className="yard-codeup-change-meta">{change.author && <span>{change.author}</span>}
      {Number.isFinite(updated) && <time dateTime={change.updatedAt}>{dateFormat.format(updated)}</time>}</div>
    {change.url && <a href={change.url} target="_blank" rel="noreferrer" aria-label={'Open in Codeup: ' + change.title} title="Open in Codeup">
      <ExternalLink size={15} aria-hidden="true" />
    </a>}
  </li>;
}

function ChangeRequests() {
  const [view, setView] = useState<CodeupView>('review');
  const [page, setPage] = useState(1);
  const { reload } = useCodeup();
  const read = useCallback(async () => {
    const query = new URLSearchParams({ view, page: String(page) });
    try { return await readCodeup<CodeupChanges>('changes?' + query); }
    catch (error) {
      if (error instanceof CodeupRequestError && (error.kind === 'reconnect' || error.kind === 'not-connected')) void reload();
      throw error;
    }
  }, [view, page, reload]);
  const { value, error, refresh } = usePageData(read);
  const select = (next: CodeupView) => { if (view !== next) { setView(next); setPage(1); } };
  return <div className="yard-integration-content">
    <div className="yard-codeup-toolbar">
      <div className="yard-page-segments" role="group" aria-label="Merge request filter">
        <button type="button" aria-pressed={view === 'review'} onClick={() => select('review')}>Needs my review</button>
        <button type="button" aria-pressed={view === 'opened'} onClick={() => select('opened')}>Opened by me</button>
      </div>
      <button type="button" className="yard-codeup-refresh" onClick={refresh} aria-label="Refresh merge requests" title="Refresh merge requests">
        <RefreshCw size={15} aria-hidden="true" />
      </button>
    </div>
    <PageError error={error} retry={refresh} />
    {!value ? !error && <p role="status" className="yard-page-muted">Loading merge requests...</p>
      : !value.items.length ? <p>{value.nextPage || page > 1 ? 'No matching merge requests on this page.'
        : view === 'review' ? 'No merge requests need your review.' : 'You have no open merge requests.'}</p>
      : <ul className="yard-codeup-changes" aria-label="Merge requests">{value.items.map(change => <ChangeRow key={change.id} change={change} />)}</ul>}
    {(page > 1 || value?.nextPage) && <nav className="yard-codeup-pagination" aria-label="Merge request pages">
      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page" title="Previous page"><ArrowLeft size={15} /></button>
      <span>Page {page}</span>
      <button type="button" disabled={!value?.nextPage} onClick={() => { if (value?.nextPage) setPage(value.nextPage); }}
        aria-label="Next page" title="Next page"><ArrowRight size={15} /></button>
    </nav>}
  </div>;
}

export default function CodeupPage({ navigate }: { navigate(route: string): void }) {
  const { status, error, reload } = useCodeup();
  return <article className="yard-workspace-page yard-integration-page" aria-label="Codeup merge requests">
    <header><h1><GitPullRequest size={21} aria-hidden="true" />Codeup merge requests</h1>
      {status && 'account' in status && <span className="yard-integration-context">{status.account.name}</span>}
    </header>
    {!status ? error ? <PageError error={error} retry={() => { void reload(); }} /> : <p role="status">Checking connection...</p>
      : status.state === 'connected' ? <ChangeRequests key={status.account.organizationId + ':' + status.account.name} />
      : <section className="yard-page-section yard-integration-content">
        <p>{status.state === 'reconnect' ? 'Codeup access was denied.' : 'No Codeup account is connected.'}</p>
        <button type="button" onClick={() => navigate(codeupSettingsRoute)}><Link size={14} />
          {status.state === 'reconnect' ? 'Reconnect Codeup' : 'Codeup settings'}</button>
      </section>}
  </article>;
}
