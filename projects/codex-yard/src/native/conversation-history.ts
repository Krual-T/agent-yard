import type { ObjectValue } from './protocol.ts';

interface HistoryItem { id: string }
interface HistoryTurn { id: string; items: HistoryItem[]; itemsView: string }
interface HistoryPage { data: HistoryTurn[]; nextCursor: string | null }
type Request = (method: string, params: ObjectValue, options?: unknown) => Promise<HistoryPage>;

/** Bound the initial number of turns while retaining each turn's complete
 * native projection, including the original activity controls. */
export async function readConversationPage(request: Request, threadId: string, options: ObjectValue = {}) {
  const response = await request('thread/turns/list', {
    threadId, cursor: options.cursor ?? null, limit: options.limit ?? 3,
    sortDirection: options.sortDirection ?? 'desc', itemsView: 'full',
  }, options.requestOptions);
  return { response };
}

export function installConversationHistory() {
  Object.assign(window, { workbenchReadConversationPage: async (...args: Parameters<typeof readConversationPage>) => {
    const page = await readConversationPage(...args);
    window.dispatchEvent(new Event('yard-conversation-history-ready'));
    return page;
  } });
}
