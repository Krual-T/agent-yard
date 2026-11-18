import { Lexer, walkTokens } from 'marked';
import type { TurnSummary } from '../../lib/codex-protocol.ts';
import type { OutputFile } from './output-types.ts';

export function lexMessage(text: string) {
  return Lexer.lex(text);
}

const patterns = {
  html: /\.html?$/i,
  text: /\.(md|txt|csv)$/i,
  image: /\.(png|jpe?g|webp|gif|avif)$/i,
  download: /\.(pdf|docx|pptx|xlsx)$/i,
};

function fileFromLink(href: string, base: URL, directory: string): OutputFile | undefined {
  try {
    if (href.startsWith('sandbox:/')) href = href.slice('sandbox:'.length);
    const url = new URL(href, base);
    if (url.protocol !== 'file:' || url.host || /%2f|%5c/i.test(url.pathname)) return;
    const path = decodeURIComponent(url.pathname);
    if (!path.startsWith(directory) || /[\x00-\x1f\\]/.test(path)) return;
    const name = path.slice(path.lastIndexOf('/') + 1);
    const preview = patterns.html.test(name) ? 'html' : patterns.text.test(name) ? 'text' : patterns.image.test(name) ? 'image' : null;
    if (!preview && !patterns.download.test(name)) return;
    return { path, name, preview };
  } catch {
    // A malformed Markdown destination is not a workspace file.
  }
}

export function linkedWorkspaceOutputs(turns: TurnSummary[], cwd: string) {
  if (!cwd.startsWith('/') || cwd === '/') return [];
  const base = new URL('file://' + cwd.replace(/\/+$/, '').split('/').map(encodeURIComponent).join('/') + '/');
  const directory = decodeURIComponent(base.pathname);
  if (directory === '/') return [];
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
        const file = fileFromLink(token.href, base, directory);
        if (file && !found.has(file.path)) found.set(file.path, file);
      });
    }
  }
  return [...found.values()];
}
