import type * as React from 'react';
import { preserveReadingPosition } from './side-chat-reading.ts';

// The following exports belong to the pinned 26.1013.40934 renderer. Reuse its
// route scope, tab controller, conversation manager, and React dispatcher.
interface Scope {
  value: { conversationId: string; pathname: string; search?: string };
  get<T>(atom: unknown, key?: string): T;
  watch(callback: (reader: { get<T>(atom: unknown, key?: string): T }) => void): () => void;
}
interface SideChatProps {
  SideChatTab: React.ComponentType;
  conversationId: string | null;
  clientThreadId?: string;
  durable?: unknown;
  lockedCollaborationMode?: unknown;
  target: string;
  isVisible?: boolean;
  renderSlots(slots: { headerRows: React.ReactNode[]; content: React.ReactNode }): React.ReactNode;
}
interface Descriptor {
  kind: string;
  params: unknown;
  payloadVersion: number;
  tabId?: string;
}
interface RestoreContext {
  scope: Scope;
  descriptor: Descriptor;
  target: string;
  revealAndFocus?: boolean;
  insertPosition?: unknown;
}
interface DurableRoute {
  version: number;
  serialize(scope: Scope, props: SideChatProps, descriptor: Descriptor | undefined): Descriptor | undefined;
  restore(context: RestoreContext): Promise<boolean>;
}
interface Tab {
  tabId: string;
  title: string;
  props: SideChatProps;
}
interface TabType {
  kind: string;
  Component: React.ComponentType<SideChatProps>;
  durableRoute: DurableRoute;
  open(scope: Scope, component: React.ComponentType, options: Record<string, unknown>): Promise<string | null>;
}
interface TabController {
  tabs$: unknown;
  tabById$: unknown;
  activateTab(scope: Scope, id: string): void;
  updateTab(scope: Scope, id: string, options: Record<string, unknown>): void;
  openTab(scope: Scope, type: TabType, options: Record<string, unknown>): Promise<unknown>;
}
interface ThreadSummary { id: string; name?: string | null; preview: string; cwd: string; ephemeral?: boolean }
interface Manager {
  resumeConversation(params: Record<string, unknown>, options: Record<string, unknown>): Promise<{ status: string }>;
  sendRequest(method: string, params: Record<string, unknown>): Promise<{ data: ThreadSummary[]; nextCursor: string | null }>;
}
export interface SideChatRenderer {
  dL(): void; // Initializes the native side-chat registration.
  lL(): void; // Initializes its lazy conversation component.
  mL: TabType;
  cL: React.ComponentType;
  dwr: unknown;
  J8n: unknown;
  O8n: unknown; // Native conversation collaboration mode.
  t8n: unknown; // Native conversation cwd.
  uwn: TabController;
  rwn: TabController;
  WPr(scope: Scope, host: string): Manager;
  Ngr(scope: Scope, host: string): unknown;
  Mwr(scope: Scope, binding: { clientThreadId: string; conversationId: string; hostId: string }): void;
}
export interface SideChatRuntime {
  gzt(): typeof React;
  Nxt(scope: unknown): Scope;
  RDt(): { locale: string; messages: Record<string, unknown> }; // Native useIntl.
  jDt: React.ComponentType<Record<string, unknown>>; // Native IntlProvider.
}
interface SavedChat {
  workbenchSideChat: true;
  hostId: string;
  conversationId: string;
  clientThreadId: string;
  title?: string;
}
const storageKey = 'workbench-side-chat-bindings-v1';
function isSavedChat(value: unknown): value is SavedChat {
  const chat = value as Partial<SavedChat> | null;
  return chat?.workbenchSideChat === true && typeof chat.hostId === 'string' &&
    typeof chat.conversationId === 'string' && typeof chat.clientThreadId === 'string';
}
function bindingKey(scope: Scope, hostId: string, conversationId: string) {
  return JSON.stringify([scope.value.conversationId, hostId, conversationId]);
}
function savedBindings(): Record<string, SavedChat> {
  return JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, SavedChat>;
}
function remember(scope: Scope, chat: SavedChat) {
  const bindings = savedBindings();
  const key = bindingKey(scope, chat.hostId, chat.conversationId);
  bindings[key] = { ...bindings[key], ...chat };
  localStorage.setItem(storageKey, JSON.stringify(bindings));
}

export function installSideChat(runtime: SideChatRuntime, app: SideChatRenderer) {
  app.dL();
  app.lL();
  const R = runtime.gzt();
  const nativeType = app.mL;
  const Original = nativeType.Component;
  const originalRoute = nativeType.durableRoute;
  const controllerFor = (target: string) => target === 'bottom' ? app.rwn : app.uwn;
  const descriptor = (chat: SavedChat): Descriptor => ({ kind: nativeType.kind, params: chat, payloadVersion: 1 });

  async function openHistory(scope: Scope, chat: SavedChat, title: string, options: Partial<RestoreContext> = {}) {
    // The main conversation must retain its own composer, URL and run owner.
    if (chat.conversationId === scope.value.conversationId) throw new Error('请选择另一段对话');
    const controller = controllerFor(options.target ?? 'right');
    const id = `sidechat:${chat.conversationId}`;
    if (scope.get<Tab | undefined>(controller.tabById$, id)) {
      controller.activateTab(scope, id);
      return true;
    }
    const manager = app.WPr(scope, chat.hostId);
    const result = await manager.resumeConversation({
      conversationId: chat.conversationId, model: null, serviceTier: null, reasoningEffort: null,
      workspaceRoots: [], collaborationMode: null, useAppServerPermissionDefault: false,
      preserveServerConfiguration: true, showThreadGoalResumeConfirmation: false,
      sideConversation: { parentNavigationPath: `${scope.value.pathname}${scope.value.search ?? ''}` },
    }, { readResumeInputs: app.Ngr(scope, chat.hostId) });
    if (result.status !== 'ready') throw new Error('这段对话暂时无法恢复');
    app.Mwr(scope, chat);
    remember(scope, chat);
    return await controller.openTab(scope, nativeType, {
      id, title, target: options.target ?? 'right',
      revealAndFocus: options.revealAndFocus ?? true, insertPosition: options.insertPosition,
      durableRoute: descriptor(chat),
      props: { SideChatTab: app.cL, ...chat, target: options.target ?? 'right' },
    }) != null;
  }

  nativeType.durableRoute = {
    version: originalRoute.version,
    serialize: (scope, props, saved) => isSavedChat(saved?.params) ? saved : originalRoute.serialize(scope, props, saved),
    restore: context => {
      const chat = context.descriptor.params;
      if (!isSavedChat(chat)) return originalRoute.restore(context);
      if (context.descriptor.payloadVersion !== 1 || context.descriptor.tabId !== `sidechat:${chat.conversationId}`) return Promise.resolve(false);
      return openHistory(context.scope, chat, chat.title || '侧边聊天', context);
    },
  };

  function Toolbar({ scope, hostId, currentId }: { scope: Scope; hostId: string; currentId: string }) {
    const [threads, setThreads] = R.useState<ThreadSummary[]>([]);
    const [cursor, setCursor] = R.useState<string | null>(null);
    const [query, setQuery] = R.useState('');
    const [expanded, setExpanded] = R.useState(false);
    const [busy, setBusy] = R.useState(false);
    const [error, setError] = R.useState('');
    const manager = app.WPr(scope, hostId);
    async function run(action: () => Promise<unknown>) {
      if (busy) return;
      setBusy(true); setError('');
      try { await action(); } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
      finally { setBusy(false); }
    }
    async function list(next: string | null = null) {
      const result = await manager.sendRequest('thread/list', {
        limit: 50, cursor: next, sortKey: 'updated_at', archived: false, sourceKinds: [],
        ...(query.trim() ? { searchTerm: query.trim() } : {}),
      });
      setThreads(previous => Array.from(new Map([...(next ? previous : []), ...result.data].map(thread => [thread.id, thread])).values()));
      setCursor(result.nextCursor);
      setExpanded(true);
    }
    const button = (label: string, onClick: () => void) => R.createElement('button', {
      type: 'button', disabled: busy, onClick, className: 'rounded-md px-2 py-1 hover:bg-token-bg-hover disabled:opacity-50',
    }, label);
    return R.createElement('div', { className: 'shrink-0 border-b border-token-border-light p-2 text-sm', 'data-workbench-side-chat-toolbar': true },
      R.createElement('div', { className: 'flex flex-wrap items-center gap-2' },
        button('新建侧边聊天', () => void run(async () => {
          const parentId = scope.value.conversationId;
          // Match the shipped side-chat creator's atom reads. The manager RPC
          // returns a promise, while these atoms expose the loaded configuration.
          const mode = scope.get<{ mode?: string; settings: unknown } | null>(app.O8n, parentId);
          await nativeType.open(scope, app.cL, {
            sourceConversationId: parentId, hostId, cwd: scope.get(app.t8n, parentId),
            collaborationMode: mode && { ...mode, mode: mode.mode ?? 'default' }, displayTitle: '侧边聊天',
            intl: { formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage },
          });
        })),
        button(expanded ? '收起历史' : '打开历史对话', () => expanded ? setExpanded(false) : void run(() => list())),
        R.createElement('span', { className: 'text-xs text-token-text-tertiary' }, '自动保存，主聊天保持在原位')),
      expanded ? R.createElement('div', { className: 'mt-2 flex flex-col gap-2' },
        R.createElement('form', { className: 'flex gap-2', onSubmit: (event: React.FormEvent) => { event.preventDefault(); void run(() => list()); } },
          R.createElement('input', { value: query, onChange: (event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
            'aria-label': '搜索历史对话', placeholder: '搜索历史对话', className: 'min-w-0 flex-1 rounded-md border border-token-border-light bg-transparent px-2 py-1' }),
          R.createElement('button', { type: 'submit', disabled: busy }, '搜索')),
        R.createElement('select', { 'aria-label': '选择侧边聊天历史', value: '', disabled: busy,
          className: 'w-full rounded-md border border-token-border-light bg-token-main-surface-primary p-1',
          onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
            const thread = threads.find(thread => thread.id === event.target.value);
            if (!thread) return;
            void run(async () => {
              const key = bindingKey(scope, hostId, thread.id);
              const chat = savedBindings()[key] ?? { workbenchSideChat: true, hostId, conversationId: thread.id, clientThreadId: `client-new-thread:${crypto.randomUUID()}` };
              await openHistory(scope, chat, chat.title || thread.name || thread.preview || '侧边聊天');
              setExpanded(false);
            });
          },
        }, R.createElement('option', { value: '' }, '选择一段对话在右侧打开'),
        ...threads.filter(thread => thread.id !== scope.value.conversationId && thread.id !== currentId && !thread.ephemeral)
          .map(thread => R.createElement('option', { key: thread.id, value: thread.id },
            savedBindings()[bindingKey(scope, hostId, thread.id)]?.title || thread.name || thread.preview || thread.id))),
        cursor ? button('加载更多', () => void run(() => list(cursor))) : null) : null,
      error ? R.createElement('p', { role: 'alert', className: 'mt-2 text-token-text-error' }, error) : null);
  }

  function SideChat(props: SideChatProps) {
    const scope = runtime.Nxt(app.dwr);
    const intl = runtime.RDt();
    const messages = R.useMemo(() => ({ ...intl.messages,
      'localConversation.sideChat.empty.description': intl.locale.startsWith('zh')
        ? '侧边聊天会自动保存，可在历史对话中重新打开。'
        : 'Side chats are saved automatically and can be reopened from history.',
    }), [intl.messages, intl.locale]);
    const id = props.conversationId;
    const content = R.useRef<HTMLDivElement>(null);
    const hostId = scope.get<string>(app.J8n, id ?? scope.value.conversationId);
    R.useLayoutEffect(() => {
      if (!id || props.durable != null || hostId === 'durable') return;
      const chat: SavedChat = { workbenchSideChat: true, hostId, conversationId: id,
        clientThreadId: props.clientThreadId ?? `client-new-thread:${crypto.randomUUID()}` };
      remember(scope, chat);
      const controller = controllerFor(props.target);
      controller.updateTab(scope, `sidechat:${id}`, {
        durableRoute: descriptor(chat), onBeforeClose: undefined, onClose: undefined,
      });
      let lastTitle: string | undefined;
      return scope.watch(({ get }) => {
        const title = get<Tab | undefined>(controller.tabById$, `sidechat:${id}`)?.title;
        if (!title || title === lastTitle) return;
        lastTitle = title;
        remember(scope, { ...chat, title });
        controller.updateTab(scope, `sidechat:${id}`, { durableRoute: descriptor({ ...chat, title }) });
      });
    }, [scope, id, hostId, props.clientThreadId, props.durable, props.target]);
    R.useLayoutEffect(() => {
      if (!id || !content.current || props.isVisible === false) return;
      const side = preserveReadingPosition(content.current, bindingKey(scope, hostId, id));
      const main = preserveReadingPosition(document, JSON.stringify([scope.value.conversationId, 'main']),
        element => !element.closest('[data-workbench-side-chat]'));
      return () => { side(); main(); };
    }, [scope, id, hostId, props.isVisible]);
    if (!id || props.durable != null || hostId === 'durable') return R.createElement(Original, props);
    return R.createElement(runtime.jDt, { ...intl, messages }, R.createElement(Original, { ...props, renderSlots: slots => props.renderSlots({ ...slots,
      content: R.createElement(R.Activity, { mode: props.isVisible === false ? 'hidden' : 'visible',
        children: R.createElement('div', { ref: content, 'data-workbench-side-chat': id, className: 'flex h-full min-h-0 flex-col' },
          R.createElement(Toolbar, { scope, hostId, currentId: id }),
          R.createElement('div', { className: 'relative min-h-0 flex-1' }, slots.content)),
      }),
    }) }));
  }
  nativeType.Component = SideChat;
}
