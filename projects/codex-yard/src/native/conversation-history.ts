import type { ObjectValue } from './protocol.ts';

interface HistoryItem { id: string }
interface HistoryTurn { id: string; items: HistoryItem[]; itemsView: string }
interface HistoryPage { data: HistoryTurn[]; nextCursor: string | null }
type Request = (method: string, params: ObjectValue, options?: unknown) => Promise<HistoryPage>;

/** Read the daemon's message summary while retaining the renderer's existing
 * per-turn pagination. A summary is deliberately incomplete: opening its
 * activity loads thread/items/list through the original renderer. */
export async function readConversationSummary(request: Request, threadId: string, options: ObjectValue = {}) {
  const response = await request('thread/turns/list', {
    threadId, cursor: options.cursor ?? null, limit: options.limit ?? 3,
    sortDirection: options.sortDirection ?? 'desc', itemsView: 'summary',
  }, options.requestOptions);
  return { response, itemsPaginationByTurnId: Object.fromEntries(response.data.map(turn => [turn.id, {
    olderCursor: null, isLoadingOlder: false, hasLoadedOldest: turn.itemsView === 'full',
    ...(turn.itemsView === 'full' ? {} : { summaryItemIds: turn.items.map(item => item.id) }),
  }])) };
}

export function installConversationHistory() {
  Object.assign(window, { workbenchReadConversationSummary: async (...args: Parameters<typeof readConversationSummary>) => {
    const page = await readConversationSummary(...args);
    window.dispatchEvent(new Event('yard-conversation-history-ready'));
    return page;
  } });
}
