import { useCallback, useSyncExternalStore } from 'react';
import { pendingMessages, conversationScope, withPendingMessages, PendingMessagesStore } from '@agent-yard/agent-core';
export { conversationScope, pendingMessages, withPendingMessages, PendingMessagesStore };
export const PendingMessages = PendingMessagesStore;
export type { PendingMessage } from '@agent-yard/agent-core';

export function usePendingMessages(scope: string) {
  const subscribe = useCallback((listener: () => void) => pendingMessages.subscribe(scope, listener), [scope]);
  const read = useCallback(() => pendingMessages.getSnapshot(scope), [scope]);
  return useSyncExternalStore(subscribe, read);
}
