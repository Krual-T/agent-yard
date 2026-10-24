import { parseFileReferenceMessage } from './file-references.mjs';

// Codex edits the first text input and preserves the remaining native context.
export function messageEditInput(input) {
  if (!Array.isArray(input)) return null;
  const index = input.findIndex(part => part?.type === 'text');
  if (index < 0 || typeof input[index].text !== 'string') return null;
  const source = input[index].text;
  // Rich text and comment annotations need the native editor.
  if (input[index].text_elements?.length || source.startsWith('<page-comment-context>\n')
    || /^Yes, implement (?:this|the) plan\.?$/i.test(source.trim()) || source.startsWith('PLEASE IMPLEMENT THIS PLAN:\n')) return null;
  const references = parseFileReferenceMessage(source);
  if (!references && /## My request(?: for Codex)?:/.test(source)) return null;
  return { index, text: references?.text ?? source,
    allowEmpty: input.some(part => part.type !== 'text') || Boolean(references?.files.length || references?.pastedTexts?.length || references?.selectedTexts?.length),
    replace(text) {
      const prefixLength = references ? source.length - references.text.length - 1 : 0;
      return input.map((part, i) => i === index ? { ...part,
        text: references ? `${source.slice(0, prefixLength)}${text}\n` : text, text_elements: [] } : part);
    } };
}

export function latestEditableMessage(state) {
  if (!state || state.thread?.archived || state.thread?.status?.type === 'active') return null;
  for (const id of [...state.order].reverse()) {
    const turn = state.turns.get(id);
    if (!turn || !['completed', 'interrupted', 'failed'].includes(turn.status)) return null;
    const users = turn.order.map(id => turn.items.get(id)).filter(item => item?.type === 'userMessage');
    if (users.length) {
      // A partial opening or multiple native inputs cannot be reconstructed as
      // one original turn without dropping steering messages.
      if (users.length !== 1 || turn.itemNextCursor || turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded) return null;
      return messageEditInput(users[0].content) ? { turnId: id, itemId: users[0].id } : null;
    }
    if (turn.itemNextCursor || turn.itemsView && turn.itemsView !== 'full' && !turn.itemPagesLoaded) return null;
  }
  return null;
}
