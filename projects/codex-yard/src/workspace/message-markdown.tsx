import { CodeXml, File, WrapText } from 'lucide-react';
import type { Token, Tokens } from 'marked';
import { createContext, createElement, Fragment, memo, useContext, useMemo, useState, type ReactNode } from 'react';
import { MessageCopy } from './message-copy.tsx';
import { workspaceOutputFromLink, type OutputFile } from './output-types.ts';

export const WorkspaceOutputLinks = createContext<{ cwd: string; open(file: OutputFile): void } | null>(null);

const languages: Record<string, string> = { sh: 'Bash', bash: 'Bash', shell: 'Bash', ts: 'TypeScript', typescript: 'TypeScript',
  js: 'JavaScript', javascript: 'JavaScript', py: 'Python', python: 'Python', json: 'JSON', css: 'CSS', html: 'HTML' };

function CodeBlock({ token }: { token: Tokens.Code }) {
  const [wrap, setWrap] = useState(false);
  const language = token.lang?.trim().split(/\s+/, 1)[0] ?? '';
  const name = (Object.hasOwn(languages, language) ? languages[language] : language) || 'Code';
  return <div className="yard-source-code _Root_fab4p_2 _CodeSurface_fab4p_2 _Surface_fab4p_2 _CodeBlock_1fgd0_2 relative w-full min-w-0 contain-inline-size overflow-clip rounded-(--radius-3xl-base) border border-subtle text-default"
    data-code-block="true" data-wrap={wrap}>
    <div className="flex items-center font-sans text-sm select-none _ActionBar_fab4p_2 min-h-12 gap-2 py-1.5 ps-4 pe-1.5 font-medium text-default md:ps-5">
      <CodeXml size={20} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <div className="flex items-center gap-px">
        <button className="yard-source-message-icon" type="button" title={wrap ? 'Disable word wrap' : 'Enable word wrap'}
          aria-label={wrap ? 'Disable word wrap' : 'Enable word wrap'} aria-pressed={wrap} onClick={() => setWrap(value => !value)}>
          <WrapText size={16} aria-hidden="true" />
        </button>
        <MessageCopy label="Copy code" text={token.text} />
      </div>
    </div>
    <div className="text-size-chat overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset _Source_fab4p_2 px-4 pt-0 pb-3 md:px-5"
      dir="ltr" data-code-block-source="true">
      <code className="block text-size-code _CodeContent_113q4_1">{token.text}</code>
    </div>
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

function MessageLink({ token }: { token: Tokens.Link }) {
  const workspace = useContext(WorkspaceOutputLinks);
  const href = externalLink(token.href);
  const file = !href && workspace && workspaceOutputFromLink(token.href, workspace.cwd);
  const text = markup(token.tokens);
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" title={token.title ?? undefined}>{text}</a>;
  if (file && workspace) return <button type="button" className="yard-source-message-file-link" title={file.name}
    onClick={() => workspace.open(file)}><File size={14} aria-hidden="true" />{text}</button>;
  return <span>{text}</span>;
}

function renderToken(token: Token): ReactNode {
  switch (token.type) {
    case 'space': return null;
    case 'paragraph': return <p className="_Paragraph_1fgd0_2" dir="auto">{markup((token as Tokens.Paragraph).tokens)}</p>;
    case 'heading': {
      const heading = token as Tokens.Heading;
      return createElement('h' + heading.depth, { dir: 'auto', className: '_Heading_1fgd0_2' }, markup(heading.tokens));
    }
    case 'text': {
      const text = token as Tokens.Text;
      return text.tokens?.length ? markup(text.tokens) : text.text;
    }
    case 'escape': return (token as Tokens.Escape).text;
    case 'strong': return <strong className="font-semibold">{markup((token as Tokens.Strong).tokens)}</strong>;
    case 'em': return <em>{markup((token as Tokens.Em).tokens)}</em>;
    case 'del': return <del>{markup((token as Tokens.Del).tokens)}</del>;
    case 'codespan': return <code>{(token as Tokens.Codespan).text}</code>;
    case 'code': return <CodeBlock token={token as Tokens.Code} />;
    case 'br': return <br />;
    case 'hr': return <hr />;
    case 'blockquote': return <blockquote className="_Blockquote_1fgd0_2">{markup((token as Tokens.Blockquote).tokens)}</blockquote>;
    case 'list': {
      const list = token as Tokens.List;
      const children = list.items.map((item, index) => <li key={index} className="_ListItem_1fgd0_2">{markup(item.tokens)}</li>);
      return list.ordered ?
        <ol className="_List_1fgd0_2 _OrderedList_1fgd0_2" dir="auto" start={typeof list.start === 'number' ? list.start : undefined}>{children}</ol> :
        <ul className="_List_1fgd0_2 _UnorderedList_1fgd0_2" dir="auto">{children}</ul>;
    }
    case 'checkbox': return <input aria-label="Task" type="checkbox" disabled checked={(token as Tokens.Checkbox).checked} readOnly />;
    case 'link': return <MessageLink token={token as Tokens.Link} />;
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
