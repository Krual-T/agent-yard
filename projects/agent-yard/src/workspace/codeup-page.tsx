import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, ExternalLink, GitPullRequest, Link, RefreshCw } from 'lucide-react';
import { useCallback, useId, useState } from 'react';
import type { CodeupChange, CodeupChangeDetail, CodeupChangeFiles, CodeupChanges, CodeupStateFilter, CodeupView } from '../../lib/codeup.ts';
import { CodeupRequestError, codeupSettingsRoute, readCodeup, useCodeup } from './codeup-connection.tsx';
import { PageError, usePageData } from './page-controls.tsx';

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const states: ReadonlyMap<string, string> = new Map([
  ['UNDER_DEV', 'Draft'], ['UNDER_REVIEW', 'In review'], ['TO_BE_MERGED', 'Ready to merge'], ['CLOSED', 'Closed'], ['MERGED', 'Merged'],
]);
const conflicts: ReadonlyMap<string, string> = new Map([
  ['CHECKING', 'Checking for conflicts'], ['HAS_CONFLICT', 'Merge conflict'], ['NO_CONFLICT', 'No merge conflicts'], ['FAILED', 'Conflict check failed'],
]);
const opinions = { approved: 'Approved', 'not-approved': 'Not approved', reviewed: 'Reviewed', pending: 'Pending' };
const fileKinds = { added: 'Added', deleted: 'Deleted', renamed: 'Renamed', modified: 'Modified' };

function useChangeData<T>(id: string, path: 'change' | 'change/files') {
  const { reload } = useCodeup();
  const read = useCallback(async () => {
    try { return await readCodeup<T>(path + '?' + new URLSearchParams({ id })); }
    catch (error) {
      if (error instanceof CodeupRequestError && (error.kind === 'reconnect' || error.kind === 'not-connected')) void reload();
      throw error;
    }
  }, [id, path, reload]);
  return usePageData(read);
}

function ChangeFiles({ id }: { id: string }) {
  const { value, error, refresh } = useChangeData<{ comparison: CodeupChangeFiles | null }>(id, 'change/files');
  const comparison = value?.comparison;
  return <>
    <PageError error={error} retry={refresh} />
    {!value ? !error && <p className="yard-page-muted" role="status">Loading changed files...</p>
      : !comparison ? <p className="yard-page-muted">No comparison available for this request.</p>
      : !comparison.files.length ? <p className="yard-page-muted">No file changes to display.</p>
      : <>
        <p className="yard-page-muted">{comparison.total} changed {comparison.total === 1 ? 'file' : 'files'}</p>
        <div className="yard-codeup-line-count">
          {comparison.additions !== undefined && <span aria-label={comparison.additions + ' lines added'}>+{comparison.additions}</span>}
          {comparison.deletions !== undefined && <span aria-label={comparison.deletions + ' lines deleted'}>−{comparison.deletions}</span>}
        </div>
        <ul className="yard-codeup-detail-list" aria-label="Changed files">{comparison.files.map(file =>
          <li key={file.path + '\n' + (file.previousPath ?? '') + '\n' + file.kind}>
            <code>{file.previousPath && <>{file.previousPath} → </>}{file.path}</code>
            <small>{fileKinds[file.kind]}{file.binary ? ' · Binary' : ''}</small>
            {!file.binary && <div className="yard-codeup-line-count">
              {file.additions !== undefined && <span aria-label={file.additions + ' lines added'}>+{file.additions}</span>}
              {file.deletions !== undefined && <span aria-label={file.deletions + ' lines deleted'}>−{file.deletions}</span>}
            </div>}
          </li>)}</ul>
        {comparison.total > comparison.files.length && <p className="yard-page-muted">Showing {comparison.files.length} of {comparison.total} files.</p>}
      </>}
  </>;
}

function ChangeDetail({ id, change }: { id: string; change: CodeupChange }) {
  const { value, error, refresh } = useChangeData<CodeupChangeDetail>(change.id, 'change');
  const [files, setFiles] = useState<'unopened' | 'open' | 'collapsed'>('unopened');
  const filesId = useId();
  const FilesChevron = files === 'open' ? ChevronDown : ChevronRight;
  return <section id={id} className="yard-codeup-detail" aria-label={'Details for ' + change.title}>
    <div className="yard-codeup-detail-section">
      <h3>Overview</h3>
      <PageError error={error} retry={refresh} />
      {!value ? !error && <p className="yard-page-muted" role="status">Loading details...</p> : <>
        <ul className="yard-codeup-detail-meta">
          {[states.get(value.status), conflicts.get(value.conflictStatus), value.requirementsPass === undefined ? undefined
            : value.requirementsPass ? 'Merge requirements passed' : 'Merge requirements not met',
          value.totalComments === undefined ? undefined : value.totalComments + (value.totalComments === 1 ? ' comment' : ' comments'),
          value.unresolvedComments === undefined ? undefined : value.unresolvedComments + ' unresolved'].filter(Boolean).map(label => <li key={label}>{label}</li>)}
        </ul>
        <p className="yard-codeup-description">{value.description || 'No description.'}</p>
        <h3>Reviewers</h3>
        {value.reviewers.length ? <ul className="yard-codeup-detail-list" aria-label="Reviewers">{value.reviewers.map((reviewer, index) =>
          <li key={reviewer.name + ':' + index}><span>{reviewer.name}</span><small>{opinions[reviewer.status]}</small></li>)}</ul>
          : <p className="yard-page-muted">No reviewers assigned.</p>}
      </>}
    </div>
    <div className="yard-codeup-detail-section">
      <h3><button type="button" className="yard-page-text-button" aria-expanded={files === 'open'} aria-controls={filesId}
        onClick={() => setFiles(files === 'open' ? 'collapsed' : 'open')}>
        <FilesChevron size={14} aria-hidden="true" />Changed files
      </button></h3>
      <div id={filesId} hidden={files !== 'open'}>{files !== 'unopened' && <ChangeFiles id={change.id} />}</div>
    </div>
  </section>;
}

function ChangeRow({ change, showState, expanded, toggle }: { change: CodeupChange; showState: boolean; expanded: boolean; toggle(): void }) {
  const updated = Date.parse(change.updatedAt);
  const id = useId();
  const Icon = expanded ? ChevronDown : ChevronRight;
  const state = change.draft ? 'Draft' : showState ? states.get(change.state) : undefined;
  return <li className="yard-codeup-change" data-expanded={expanded || undefined}>
    <div className="yard-codeup-change-details">
      <small>{change.repository}</small>
      <div className="yard-codeup-change-title">
        <button type="button" aria-expanded={expanded} aria-controls={expanded ? id : undefined} onClick={toggle}>
          <Icon size={14} aria-hidden="true" /><span>{change.title}</span>
        </button>
        {state && <span className="yard-codeup-draft">{state}</span>}
      </div>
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
    {expanded && <ChangeDetail id={id} change={change} />}
  </li>;
}

function ChangeRequests() {
  const [view, setView] = useState<CodeupView>('all');
  const [state, setState] = useState<CodeupStateFilter | ''>('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string>();
  const { reload } = useCodeup();
  const read = useCallback(async (fresh: boolean) => {
    const query = new URLSearchParams({ view, page: String(page) });
    if (view === 'all' && state) query.set('state', state);
    if (fresh) query.set('fresh', '1');
    try { return await readCodeup<CodeupChanges>('changes?' + query); }
    catch (error) {
      if (error instanceof CodeupRequestError && (error.kind === 'reconnect' || error.kind === 'not-connected')) void reload();
      throw error;
    }
  }, [view, state, page, reload]);
  const { value, error, refresh } = usePageData(read, { freshOnRefresh: true });
  const select = (next: CodeupView) => { if (view !== next) { setView(next); goto(1); } };
  const goto = (next: number) => { setPage(next); setSelected(undefined); };
  return <div className="yard-integration-content">
    <div className="yard-integration-toolbar">
      <div className="yard-page-segments" role="group" aria-label="Merge request filter">
        <button type="button" aria-pressed={view === 'all'} onClick={() => select('all')}>All</button>
        <button type="button" aria-pressed={view === 'review'} onClick={() => select('review')}>Needs my review</button>
        <button type="button" aria-pressed={view === 'opened'} onClick={() => select('opened')}>Opened by me</button>
      </div>
      {view === 'all' && <select className="yard-codeup-status-filter" aria-label="Merge request status" value={state}
        onChange={event => { setState(event.target.value as CodeupStateFilter | ''); goto(1); }}>
        <option value="">Any status</option>
        <option value="opened">Open</option>
        <option value="merged">Merged</option>
        <option value="closed">Closed</option>
      </select>}
      <button type="button" className="yard-integration-refresh" onClick={() => { setSelected(undefined); refresh(); }}
        aria-label="Refresh merge requests" title="Refresh merge requests">
        <RefreshCw size={15} aria-hidden="true" />
      </button>
    </div>
    <PageError error={error} retry={refresh} />
    {!value ? !error && <p role="status" className="yard-page-muted">Loading merge requests...</p>
      : !value.items.length ? <p>{value.nextPage || page > 1 ? 'No matching merge requests on this page.'
        : view === 'review' ? 'No merge requests need your review.' : view === 'opened'
          ? 'You have no open merge requests.' : 'No merge requests match this filter.'}</p>
      : <ul className="yard-codeup-changes" aria-label="Merge requests">{value.items.map(change =>
        <ChangeRow key={change.id} change={change} showState={view === 'all'} expanded={selected === change.id}
          toggle={() => setSelected(selected === change.id ? undefined : change.id)} />)}</ul>}
    {(page > 1 || value?.nextPage) && <nav className="yard-integration-pagination" aria-label="Merge request pages">
      <button type="button" disabled={page <= 1} onClick={() => goto(page - 1)} aria-label="Previous page" title="Previous page"><ArrowLeft size={15} /></button>
      <span>Page {page}</span>
      <button type="button" disabled={!value?.nextPage} onClick={() => { if (value?.nextPage) goto(value.nextPage); }}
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
