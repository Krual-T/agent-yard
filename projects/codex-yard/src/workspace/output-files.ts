import { Lexer, walkTokens } from 'marked';
import type { TurnSummary } from '../../lib/codex-protocol.ts';
import { workspaceOutputFromLink, type OutputFile } from './output-types.ts';

export function lexMessage(text: string) {
  return Lexer.lex(text);
}

export function linkedWorkspaceOutputs(turns: TurnSummary[], cwd: string) {
  if (!cwd.startsWith('/') || cwd === '/') return [];
  const found = new Map<string, OutputFile>();
  let remaining = 256 * 1024;
  for (let i = turns.length - 1; i >= 0 && remaining > 0 && found.size < 16; i--) {
    const turn = turns[i]!;
    if (turn.status !== 'completed') continue;
    for (let j = turn.items.length - 1; j >= 0 && remaining > 0 && found.size < 16; j--) {
      const item = turn.items[j]!;
      if (item.type !== 'agentMessage' || typeof item.text !== 'string') continue;
      const text = item.text.slice(0, remaining);
      remaining -= text.length;
      if (!text.includes('[')) continue;
      walkTokens(Lexer.lex(text), token => {
        if (found.size >= 16 || (token.type !== 'link' && token.type !== 'image')) return;
        const file = workspaceOutputFromLink(token.href, cwd);
        if (file && !found.has(file.path)) found.set(file.path, file);
      });
    }
  }
  return [...found.values()];
}
