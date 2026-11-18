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
  isVisible: boolean;
  components: { Section: ReactRuntime.ElementType; SectionCount: ReactRuntime.ElementType; List: ReactRuntime.ElementType };
  list: ListSidechats;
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

function SidechatSummary({ store, receipts, hostId, conversationId, isVisible, components, list, renderChild }: Props) {
  const subscribe = React.useCallback((listener: () => void) => store.subscribe(hostId, conversationId, listener), [store, hostId, conversationId]);
  const snapshot = React.useCallback(() => store.snapshot(hostId, conversationId), [store, hostId, conversationId]);
  const branch = React.useSyncExternalStore(subscribe, snapshot);
  const supported = store.supportsHost(hostId);
  React.useEffect(() => {
    if (supported && isVisible && !branch.loaded && !branch.loading && !branch.error) void store.load(hostId, conversationId, list);
  }, [store, hostId, conversationId, supported, isVisible, branch.loaded, branch.loading, branch.error, list]);
  if (!supported || !isVisible) return null;
  const { Section, SectionCount, List } = components;
  return <div data-yard-sidechat-summary={conversationId} data-yard-thread-host={hostId}>
    {branch.parentId ? <Section sectionKey="yard-sidechat-parent" title="父对话" mode="heading">
      <div aria-label="父对话">{renderChild(nativeRow({ id: branch.parentId }, hostId, receipts))}</div>
    </Section> : null}
    <Section sectionKey="yard-sidechats" title="侧边对话" mode="heading"
      titleSuffix={<SectionCount count={branch.children.length} />}>
      <List items={branch.children} getKey={(child: ThreadSummary) => child.id}>
        {(child: ThreadSummary) => renderChild(nativeRow(child, hostId, receipts))}
      </List>
      {branch.loading ? <p role="status" className="py-1 text-sm text-tertiary">正在加载…</p> : null}
      {branch.error ? <div role="alert" className="py-1 text-sm text-tertiary">{branch.error}<button type="button"
        className="px-2 text-secondary hover:text-default" onClick={() => void store.load(hostId, conversationId, list, branch.loaded)}>重试</button></div> : null}
      {branch.loaded && !branch.children.length ? <p className="py-1 text-sm text-tertiary">还没有侧边对话</p> : null}
      {branch.nextCursor ? <button type="button" className="py-1 text-sm text-secondary hover:text-default" disabled={branch.loading}
        onClick={() => void store.load(hostId, conversationId, list, true)}>加载更多侧边对话</button> : null}
    </Section>
  </div>;
}

function nativeRow(child: Pick<ThreadSummary, 'id'> & Partial<ThreadSummary>, hostId: string, receipts: BrowserThreadReadState): NativeRowProps {
  const key = 'local:' + child.id;
  const title = child.name?.trim() || '侧边对话';
  return { conversationId: child.id, hostId, titleOverride: title, canPin: false, isActive: false,
    isUnread: receipts.forHost(hostId, () => {}).has(child.id),
    threadSummary: { conversationId: child.id, hostId, cwd: child.cwd, title,
      recencyAt: (child.recencyAt ?? child.updatedAt ?? child.createdAt ?? 0) * 1000,
      threadRuntimeStatus: child.status, workspaceKind: 'project' },
    dataAttributes: { 'data-yard-sidechat-id': child.id,
      'data-app-action-sidebar-thread-row': '', 'data-app-action-sidebar-thread-id': key,
      'data-app-action-sidebar-thread-active': 'false',
      'data-app-action-sidebar-thread-host-id': hostId, 'data-app-action-sidebar-thread-kind': 'local',
      'data-app-action-sidebar-thread-pinned': 'false', 'data-app-action-sidebar-thread-selected': 'false',
      'data-app-action-sidebar-thread-title': title } };
}

export function installSidechatThreads(react: typeof ReactRuntime) {
  React = react;
  const surface = window as unknown as Window & { workbenchSidechatThreads: BrowserSidechatThreads; workbenchThreadReadState: BrowserThreadReadState;
    workbenchSidechatSummary?: (props: Omit<Props, 'store' | 'receipts'>) => ReactRuntime.ReactNode };
  surface.workbenchSidechatSummary = props => <SidechatSummary {...props} store={surface.workbenchSidechatThreads} receipts={surface.workbenchThreadReadState} />;
}
