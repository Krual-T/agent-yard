import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Token } from 'marked';
import { stringify } from 'yaml';
import { MessageBody } from '../messages/message-body.tsx';
import { MarkdownFileBlocks } from './message-markdown.tsx';
import { splitMarkdownFrontmatter } from './markdown-frontmatter.ts';
import type { MarkdownFileRequest, MarkdownFileResponse } from './markdown-file-worker.ts';

declare const __yardMarkdownFileWorkerUrl: string;

function MetadataValue({ value, field, depth = 0 }: { value: unknown; field: string; depth?: number }) {
  if (depth > 8) return <pre>{stringify(value, { lineWidth: 0 })}</pre>;
  if (Array.isArray(value)) return value.length ? <ul>{value.map((item, index) =>
    <li key={index}><MetadataValue value={item} field={field} depth={depth + 1} /></li>)}</ul> : <span>[]</span>;
  if (value instanceof Map) return <dl>{[...value].map(([key, item], index) => <div key={index}>
    <dt>{String(key)}</dt><dd><MetadataValue value={item} field={String(key)} depth={depth + 1} /></dd>
  </div>)}</dl>;
  if (typeof value === 'boolean') return <input type="checkbox" checked={value} disabled aria-label={field} />;
  if (typeof value !== 'string') return <span>{value === null ? 'null' : String(value)}</span>;
  // Explicit property destinations share the document's host and link handling.
  const link = /^(?:resource|path|url|link)$/i.test(field) && /^(?:https?:\/\/|file:\/\/|\.?\.?\/|[^\s]+\.m(?:d|arkdown)(?:#.*)?$)/i.test(value)
    && !/[\n<>]/.test(value);
  return <MessageBody text={link ? `[${value.replace(/[\\[\]]/g, '\\$&')}](<${value}>)` : value} />;
}

export function MarkdownMetadata({ text }: { text: string }) {
  const metadata = splitMarkdownFrontmatter(text).metadata;
  if (!metadata || !metadata.invalid && !metadata.fields.length) return null;
  return <details className="yard-source-file-metadata">
    <summary><ChevronDown size={14} aria-hidden="true" />元数据 <span>{metadata.invalid ? '格式待修正' : metadata.fields.length + ' 项'}</span></summary>
    <section aria-label="Metadata">
      {metadata.invalid ? <><p role="status">无法解析元数据，已保留原文。</p><pre>{metadata.raw}</pre></> :
        <dl>{metadata.fields.map(({ key, value }, index) => <div key={index}><dt>{key}</dt><dd><MetadataValue value={value} field={key} /></dd></div>)}</dl>}
    </section>
  </details>;
}

export default function MarkdownDocument({ url }: { url: string }) {
  const worker = useRef<Worker>(null);
  const busy = useRef(true);
  const [loading, setLoading] = useState(true);
  const [pages, setPages] = useState<Token[][]>([]);
  const root = useRef<HTMLDivElement>(null);
  const heights = useRef(new Map<number, number>());
  const [visiblePages, setVisiblePages] = useState(new Set([0]));
  useEffect(() => {
    if (!pages.length) return;
    const observer = new IntersectionObserver(entries => {
      const changes = entries.map(entry => {
        const element = entry.target as HTMLElement, index = Number(element.dataset.index);
        if (!entry.isIntersecting && element.dataset.mounted === 'true') heights.current.set(index, element.offsetHeight);
        return { index, visible: entry.isIntersecting };
      });
      setVisiblePages(previous => {
        const next = new Set(previous);
        for (const { index, visible } of changes) if (visible) next.add(index); else next.delete(index);
        return next;
      });
    }, { root: root.current, rootMargin: '100% 0px' });
    root.current!.querySelectorAll('.yard-source-markdown-page').forEach(page => observer.observe(page));
    return () => observer.disconnect();
  }, [pages]);
  const [result, setResult] = useState<MarkdownFileResponse>();
  useEffect(() => {
    const instance = new Worker(__yardMarkdownFileWorkerUrl, { type: 'module' });
    worker.current = instance;
    instance.onmessage = ({ data }: MessageEvent<MarkdownFileResponse>) => {
      if (!data.error) setPages(previous => data.replace ? data.pages : [...previous, ...data.pages]);
      setResult(previous => data.replace ? data : { ...data, metadata: previous?.metadata });
      busy.current = false; setLoading(false);
    };
    instance.onerror = () => {
      setResult({ pages: [], more: false, partial: false, error: 'Preview unavailable.' });
      busy.current = false; setLoading(false);
    };
    instance.postMessage({ url, prefix: true } satisfies MarkdownFileRequest);
    return () => { worker.current = null; instance.terminate(); };
  }, [url]);
  const loadMore = () => {
    if (!result?.more || busy.current) return;
    busy.current = true; setLoading(true);
    worker.current?.postMessage((result.partial ? { url, prefix: false } : { page: pages.length }) satisfies MarkdownFileRequest);
  };
  const metadata = result?.metadata;
  return <div ref={root} className="yard-source-file-markdown" onScroll={event => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollTop > 0 && scrollHeight - scrollTop - clientHeight < 240) loadMore();
  }}>
    {metadata && (metadata.invalid || metadata.fields.length > 0) && <details className="yard-source-file-metadata">
      <summary><ChevronDown size={14} aria-hidden="true" />元数据 <span>{metadata.invalid ? '格式待修正' : metadata.fields.length + ' 项'}</span></summary>
      <section aria-label="Metadata">
        {metadata.invalid ? <><p role="status">无法解析元数据，已保留原文。</p><pre>{metadata.raw}</pre></> :
          <dl>{metadata.fields.map(({ key, value }, index) => <div key={index}><dt>{key}</dt><dd><MetadataValue value={value} field={key} /></dd></div>)}</dl>}
      </section>
    </details>}
    {pages.map((tokens, index) => <div className="yard-source-markdown-page" key={index} data-index={index}
      data-mounted={visiblePages.has(index)} style={{ minHeight: visiblePages.has(index) ? undefined : heights.current.get(index) ?? 1600 }}>
      {visiblePages.has(index) && <MarkdownFileBlocks tokens={tokens} partial={!!result?.partial} />}
    </div>)}
    {loading && <p className="yard-source-file-status" role="status">Loading…</p>}
    {result?.error && <p className="yard-source-file-status" role="alert">{result.error}</p>}
    {result?.more && !loading && <button type="button" className="yard-source-text-more" onClick={loadMore}>Load more</button>}
  </div>;
}
