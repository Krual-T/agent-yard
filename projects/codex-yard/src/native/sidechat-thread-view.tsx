/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as ReactRuntime from 'react';
import type { ThreadSummary } from '../../lib/codex-protocol.ts';
import type { BrowserSidechatThreads, ListSidechats } from './browser-sidechat-threads.ts';
import type { BrowserThreadReadState } from './browser-thread-read-state.ts';

let React: typeof ReactRuntime;
interface Props {
  hostId: string;
  conversationId: string;
  row: ReactRuntime.ReactNode;
  list: ListSidechats;
  activeThreadKey: string | null;
  renderChild(props: NativeRowProps): ReactRuntime.ReactNode;
  store: BrowserSidechatThreads;
  receipts: BrowserThreadReadState;
}
interface NativeRowProps {
  conversationId: string;
  hostId: string;
  titleOverride: string;
  canPin: boolean;
  isActive: boolean;
  isUnread: boolean | undefined;
  threadSummary: Record<string, unknown>;
  dataAttributes: Record<string, string>;
}
const css = `
.yard-thread-branch { position:relative; min-width:0; }
.yard-thread-parent { display:flex; align-items:center; min-width:0; }
.yard-thread-parent > .yard-thread-native-row { flex:1; min-width:0; }
.yard-thread-disclosure { display:flex; flex:none; align-items:center; justify-content:center; width:22px; height:28px; border-radius:5px; color:var(--color-text-tertiary); cursor:pointer; }
.yard-thread-disclosure:hover { background:var(--alpha-08); color:var(--color-text); }
.yard-thread-disclosure:focus-visible,.yard-thread-more:focus-visible { outline:2px solid var(--color-text); outline-offset:-2px; }
.yard-thread-disclosure svg { width:12px; height:12px; }
.yard-thread-children { margin-inline-start:11px; padding-inline-start:10px; border-inline-start:1px solid var(--color-border); }
.yard-thread-message { margin:3px 6px; font-size:12px; color:var(--color-text-tertiary); }
.yard-thread-more { padding:4px 6px; font-size:12px; color:var(--color-text-secondary); cursor:pointer; }
@media (pointer:coarse) { .yard-thread-disclosure { width:28px; min-height:36px; } }
`;

function SidechatThread({ store, receipts, hostId, conversationId, row, list, renderChild, activeThreadKey }: Props) {
  const subscribe = React.useCallback((listener: () => void) => store.subscribe(hostId, conversationId, listener), [store, hostId, conversationId]);
  const snapshot = React.useCallback(() => store.snapshot(hostId, conversationId), [store, hostId, conversationId]);
  const branch = React.useSyncExternalStore(subscribe, snapshot);
  const supported = store.supportsHost(hostId);
  React.useEffect(() => {
    if (supported && branch.expanded && !branch.loaded && !branch.loading && !branch.error) void store.load(hostId, conversationId, list);
  }, [store, hostId, conversationId, supported, branch.expanded, branch.loaded, branch.loading, branch.error, list]);
  const groupId = React.useId();
  if (!supported) return row;
  return <div className="yard-thread-branch" data-yard-thread-parent={conversationId} data-yard-thread-host={hostId}>
    <div className="yard-thread-parent">
      <button type="button" className="yard-thread-disclosure" aria-label={branch.expanded ? '收起侧边对话' : '展开侧边对话'}
        aria-expanded={branch.expanded} aria-controls={groupId} title="侧边对话" onClick={event => {
          event.stopPropagation(); store.toggle(hostId, conversationId);
        }} onPointerDown={event => event.stopPropagation()}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d={branch.expanded ? 'm4 6 4 4 4-4' : 'm6 4 4 4-4 4'} />
        </svg>
      </button>
      <div className="yard-thread-native-row">{row}</div>
    </div>
    {branch.expanded ? <div id={groupId} className="yard-thread-children" role="group" aria-label="侧边对话">
      {branch.children.map(child => <React.Fragment key={child.id}>{renderChild(nativeRow(child, hostId, activeThreadKey, receipts))}</React.Fragment>)}
      {branch.loading ? <p role="status" className="yard-thread-message">正在加载…</p> : null}
      {branch.error ? <div role="alert" className="yard-thread-message">{branch.error}<button type="button" className="yard-thread-more"
        onClick={() => void store.load(hostId, conversationId, list, branch.loaded)}>重试</button></div> : null}
      {branch.loaded && !branch.children.length ? <p className="yard-thread-message">还没有侧边对话</p> : null}
      {branch.nextCursor ? <button type="button" className="yard-thread-more" disabled={branch.loading}
        onClick={() => void store.load(hostId, conversationId, list, true)}>加载更多侧边对话</button> : null}
    </div> : null}
  </div>;
}

function nativeRow(child: ThreadSummary, hostId: string, activeThreadKey: string | null, receipts: BrowserThreadReadState): NativeRowProps {
  const key = 'local:' + child.id, selected = activeThreadKey === key;
  const title = child.name?.trim() || '侧边对话';
  return { conversationId: child.id, hostId, titleOverride: title, canPin: false, isActive: selected,
    isUnread: receipts.forHost(hostId, () => {}).has(child.id),
    threadSummary: { conversationId: child.id, hostId, cwd: child.cwd, title,
      recencyAt: (child.recencyAt ?? child.updatedAt ?? child.createdAt ?? 0) * 1000,
      threadRuntimeStatus: child.status, workspaceKind: 'project' },
    dataAttributes: { 'data-app-action-sidebar-thread-row': '', 'data-app-action-sidebar-thread-id': key,
      'data-app-action-sidebar-thread-active': String(selected),
      'data-app-action-sidebar-thread-host-id': hostId, 'data-app-action-sidebar-thread-kind': 'local',
      'data-app-action-sidebar-thread-pinned': 'false', 'data-app-action-sidebar-thread-selected': String(selected),
      'data-app-action-sidebar-thread-title': title } };
}

export function installSidechatThreads(react: typeof ReactRuntime) {
  React = react;
  const surface = window as unknown as Window & { workbenchSidechatThreads: BrowserSidechatThreads; workbenchThreadReadState: BrowserThreadReadState;
    workbenchSidechatRow?: (props: Omit<Props, 'store' | 'receipts'>) => ReactRuntime.ReactNode };
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  surface.workbenchSidechatRow = props => <SidechatThread {...props} store={surface.workbenchSidechatThreads} receipts={surface.workbenchThreadReadState} />;
}
