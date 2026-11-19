import { CodeXml, LoaderCircle, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { ThreadItemSummary } from '../../lib/codex-protocol.ts';
import { record } from '../native/protocol.ts';
import { MessageCopy } from './message-copy.tsx';

export function McpCallOutput({ item, preferStructured = false }: { item: ThreadItemSummary; preferStructured?: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [rawOpen, setRawOpen] = useState(false);
  const result = record(item.result), error = record(item.error);
  const content = Array.isArray(result.content) ? result.content.map(record) : [];
  const structured = result.structuredContent != null;
  const structuredText = structured ? JSON.stringify(result.structuredContent, null, 2) : '';
  const structuredInline = structured ? JSON.stringify(result.structuredContent) : '';
  const textBlocks = structured && preferStructured ? [] : content.filter(part => part.type === 'text' && typeof part.text === 'string' &&
    (!structured || part.text !== structuredText && part.text !== structuredInline));
  const images = content.filter(part => part.type === 'image' && typeof part.data === 'string' &&
    typeof part.mimeType === 'string' && /^image\/(png|jpeg|gif|webp)$/.test(part.mimeType));
  const running = item.status === 'inProgress';
  const progress = typeof item.activityProgress === 'string' ? item.activityProgress : '';
  const failed = typeof error.message === 'string' ? error.message : item.status === 'failed' ? 'Tool call failed' : '';
  const hasDetails = item.result != null || item.error != null || item.arguments != null || !running;
  const callName = [item.server, item.tool].filter(value => typeof value === 'string' && value).join('.');
  const raw = rawOpen ? JSON.stringify({ callId: item.id, invocation: { server: item.server, tool: item.tool, arguments: item.arguments },
    durationMs: item.durationMs, result: item.result, error: item.error }, null, 2) : '';
  return <div className="yard-source-mcp-output" data-status={item.status}>
    {running && <div className="yard-source-mcp-progress" role="status"><LoaderCircle size={14} aria-hidden="true" />
      <span>{progress || 'Running tool'}</span></div>}
    {failed && <p role="alert">{failed}</p>}
    {structured && <figure className="yard-source-mcp-json"><figcaption><CodeXml size={14} aria-hidden="true" /> json</figcaption>
      <pre><code>{structuredText}</code></pre></figure>}
    {textBlocks.map((part, index) =>
      <figure className="yard-source-mcp-text" key={index}><figcaption>plaintext</figcaption><pre>{String(part.text)}</pre></figure>)}
    {images.map((part, index) => <img key={index} alt="Tool output" src={'data:' + part.mimeType + ';base64,' + part.data} />)}
    {hasDetails && <button className="yard-source-mcp-raw" type="button" title="Show raw tool call output"
      aria-label="Show raw tool call output" aria-haspopup="dialog" onClick={() => { setRawOpen(true); modal.current?.showModal(); }}>
      <CodeXml size={14} aria-hidden="true" /></button>}
    {hasDetails && <dialog className="yard-source-mcp-dialog" ref={modal} aria-labelledby={title} onClose={() => setRawOpen(false)}
      onClick={event => { if (event.target === event.currentTarget) modal.current?.close(); }}>
      <div>
        <header><h3 id={title}>Raw {callName ? callName + ' ' : ''}tool call output</h3>
          <button type="button" aria-label="Close raw output" title="Close" onClick={() => modal.current?.close()}><X size={16} aria-hidden="true" /></button>
        </header>
        {rawOpen && <figure className="yard-source-mcp-json">
          <figcaption><CodeXml size={14} aria-hidden="true" /><span>json</span><MessageCopy label="Copy code" text={raw} /></figcaption>
          <pre><code>{raw}</code></pre>
        </figure>}
      </div>
    </dialog>}
  </div>;
}
