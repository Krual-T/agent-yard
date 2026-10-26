import type { ObjectValue } from './protocol.ts';

// Codex 26.1013.40934's local side-chat creator sends this exact fork
// contract. Keep the inherited context and its boundary, but save the thread
// so a browser refresh or closing its tab can resume it.
export function sideChatForkParams(params: ObjectValue): ObjectValue {
  if (params.ephemeral !== true || params.excludeTurns !== true ||
      typeof params.developerInstructions !== 'string' ||
      !params.developerInstructions.includes('You are in a side conversation, not the main thread.')) return params;
  return { ...params, ephemeral: false };
}
