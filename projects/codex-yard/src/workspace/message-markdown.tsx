import { WrapText } from 'lucide-react';
import type { Token, Tokens } from 'marked';
import { createElement, Fragment, memo, useMemo, useState, type ReactNode } from 'react';
import { MessageCopy } from './message-copy.tsx';

const languages: Record<string, string> = { sh: 'Bash', bash: 'Bash', shell: 'Bash', ts: 'TypeScript', typescript: 'TypeScript',
  js: 'JavaScript', javascript: 'JavaScript', py: 'Python', python: 'Python', json: 'JSON', css: 'CSS', html: 'HTML' };

function CodeBlock({ token }: { token: Tokens.Code }) {
  const [wrap, setWrap] = useState(false);
  const language = token.lang?.trim().split(/\s+/, 1)[0] ?? '';
  const name = (Object.hasOwn(languages, language) ? languages[language] : language) || 'Code';
  return <div className="yard-source-code" data-wrap={wrap}>
    <div className="yard-source-code-header"><span>{name}</span><div>
      <button className="yard-source-message-icon" type="button" title={wrap ? 'Disable word wrap' : 'Enable word wrap'}
        aria-label={wrap ? 'Disable word wrap' : 'Enable word wrap'} aria-pressed={wrap} onClick={() => setWrap(value => !value)}>
        <WrapText size={14} aria-hidden="true" />
      </button>
      <MessageCopy label="Copy code" text={token.text} />
    </div></div>
    <pre><code>{token.text}</code></pre>
  </div>;
}

function externalLink(raw: string) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:' ? url.href : undefined;
  } catch { return undefined; }
}

function markup(tokens: Token[]): ReactNode {
  return tokens.map((token, index) => <Fragment key={index}>{renderToken(token)}</Fragment>);
}

function renderToken(token: Token): ReactNode {
  switch (token.type) {
    case 'space': return null;
    case 'paragraph': return <p className="_Paragraph_1fgd0_2" dir="auto">{markup((token as Tokens.Paragraph).tokens)}</p>;
    case 'heading': {
      const heading = token as Tokens.Heading;
      return createElement('h' + heading.depth, { dir: 'auto' }, markup(heading.tokens));
    }
    case 'text': {
      const text = token as Tokens.Text;
      return text.tokens?.length ? markup(text.tokens) : text.text;
    }
    case 'escape': return (token as Tokens.Escape).text;
    case 'strong': return <strong>{markup((token as Tokens.Strong).tokens)}</strong>;
    case 'em': return <em>{markup((token as Tokens.Em).tokens)}</em>;
    case 'del': return <del>{markup((token as Tokens.Del).tokens)}</del>;
    case 'codespan': return <code>{(token as Tokens.Codespan).text}</code>;
    case 'code': return <CodeBlock token={token as Tokens.Code} />;
    case 'br': return <br />;
    case 'hr': return <hr />;
    case 'blockquote': return <blockquote>{markup((token as Tokens.Blockquote).tokens)}</blockquote>;
    case 'list': {
      const list = token as Tokens.List;
      const children = list.items.map((item, index) => <li key={index} dir="auto">{markup(item.tokens)}</li>);
      return list.ordered ? <ol start={typeof list.start === 'number' ? list.start : undefined}>{children}</ol> : <ul>{children}</ul>;
    }
    case 'checkbox': return <input aria-label="Task" type="checkbox" disabled checked={(token as Tokens.Checkbox).checked} readOnly />;
    case 'link': {
      const link = token as Tokens.Link;
      const href = externalLink(link.href);
      return href ? <a href={href} target="_blank" rel="noopener noreferrer" title={link.title ?? undefined}>{markup(link.tokens)}</a> :
        <span>{markup(link.tokens)}</span>;
    }
    case 'image': return <span>{(token as Tokens.Image).text}</span>;
    case 'table': {
      const table = token as Tokens.Table;
      return <div className="yard-source-table-scroll"><table>
        <thead><tr>{table.header.map((cell, index) => <th key={index} style={{ textAlign: cell.align ?? undefined }}>{markup(cell.tokens)}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, index) => <tr key={index}>{row.map((cell, index) =>
          <td key={index} style={{ textAlign: cell.align ?? undefined }}>{markup(cell.tokens)}</td>)}</tr>)}</tbody>
      </table></div>;
    }
    // React escapes unsupported HTML; model output never becomes live markup.
    default: return token.raw;
  }
}

export const MessageMarkdown = memo(function MessageMarkdown({ text, lex }: { text: string; lex(text: string): Token[] }) {
  const tokens = useMemo(() => lex(text), [lex, text]);
  return markup(tokens);
});
