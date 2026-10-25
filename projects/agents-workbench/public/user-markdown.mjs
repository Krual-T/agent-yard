// Ordinary user turns use the composer-link grammar from Codex's rich-text
// renderer. Keep this parser separate so assistant and file Markdown stay intact.
function composerLink(text, from = 0) {
  let cursor = from;
  scan: while (cursor < text.length) {
    const start = text.indexOf('[', cursor);
    if (start === -1) return null;
    let labelEnd = start + 1;
    for (; labelEnd < text.length; labelEnd++) {
      const char = text[labelEnd], next = text[labelEnd + 1];
      if (char === '\n' || char === '\r') { cursor = labelEnd + 1; continue scan; }
      if (char === '\\' && (next === '\\' || next === ']' && text[labelEnd + 2] !== '(')) { labelEnd++; continue; }
      if (char === ']') break;
    }
    if (labelEnd >= text.length) return null;
    if (labelEnd === start + 1 || text[labelEnd + 1] !== '(') { cursor = labelEnd + 1; continue; }
    for (let end = labelEnd + 2; end < text.length; end++) {
      const char = text[end], next = text[end + 1];
      if (char === '\n' || char === '\r') { cursor = end + 1; continue scan; }
      if (char === '\\' && (next === '\n' || next === '\r')) { cursor = end + 2; continue scan; }
      if (char === '\\' && next != null) { end++; continue; }
      if (char === ')') {
        if (end === labelEnd + 2) { cursor = end + 1; continue scan; }
        return { start, end: end + 1, label: text.slice(start + 1, labelEnd), path: text.slice(labelEnd + 2, end) };
      }
    }
    return null;
  }
  return null;
}

function linkLabelTokens(lexer, label) {
  const previous = lexer.state.inLink;
  lexer.state.inLink = true;
  try { return lexer.inlineTokens(label); }
  finally { lexer.state.inLink = previous; }
}

export function userMessageHtml({ text }) {
  // The native renderer treats raw HTML literally, with a single <br> exception.
  return /^<br\s*\/?>$/i.test(text.trim()) ? '<br>'
    : text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function createUserMarkdown(Marked, Tokenizer) {
  return new Marked({ gfm: true, breaks: false, extensions: [
    {
      name: 'userMessageImage', level: 'inline',
      start(text) { return text.indexOf('!['); },
      tokenizer(text) {
        if (!text.startsWith('![')) return;
        const tokenizer = this.lexer.options.tokenizer;
        const image = Tokenizer.prototype.link.call(tokenizer, text)
          ?? Tokenizer.prototype.reflink.call(tokenizer, text, this.lexer.tokens.links);
        if (image?.type !== 'image') return;
        return { type: 'text', raw: image.raw, text: `!${image.text}`, tokens: [
          { type: 'text', raw: '!', text: '!' },
          { type: 'link', raw: image.raw.slice(1), href: image.href, title: image.title, text: image.text,
            tokens: linkLabelTokens(this.lexer, image.text) },
        ] };
      },
    },
    {
      name: 'composerLink', level: 'inline',
      start(text) {
        const start = text.indexOf('[');
        return start === -1 ? undefined : text[start - 1] === ':' || text[start - 1] === '!' ? start - 1 : start;
      },
      tokenizer(text) {
        if (this.lexer.state.inLink) return this.lexer.options.tokenizer.escape(text);
        if (text.startsWith(':[') && composerLink(text, 1)?.start === 1) return { type: 'text', raw: ':', text: ':' };
        if (!text.startsWith('[')) return;
        const link = Tokenizer.prototype.link.call(this.lexer.options.tokenizer, text);
        if (link?.type === 'link' && link.title != null) return link;
        const match = composerLink(text);
        if (match?.start === 0) return { type: 'link', raw: text.slice(0, match.end),
          href: match.path.replace(/\\([!-/:-@[-`{-~])/g, '$1'), title: null,
          text: match.label.replace(/\\([\\[\]()])/g, '$1'), tokens: linkLabelTokens(this.lexer, match.label) };
        const line = text.split('\n', 1)[0];
        if (line.includes('](')) return { type: 'text', raw: line, text: line };
      },
    },
  ] });
}
