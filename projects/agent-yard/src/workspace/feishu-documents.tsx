import { ExternalLink, FileText, Link } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { feishuDocumentUrl, type FeishuDocumentPreview } from '../../lib/feishu.ts';
import { FeishuRequestError, feishuSettingsRoute, readFeishu, useFeishu } from './feishu-connection.tsx';
import { failureText, PageError } from './page-controls.tsx';

function DocumentFrame({ preview, fail }: { preview: FeishuDocumentPreview; fail(error: string): void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const origin = new URL(preview.auth.url).origin;
  useEffect(() => {
    const timer = window.setTimeout(() => fail('Feishu did not finish loading this document.'), 30_000);
    const update = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin || event.data?.type !== 'yard-feishu-document-state') return;
      if (event.data.state !== 'ready' && event.data.state !== 'auth-error' && event.data.state !== 'error') return;
      window.clearTimeout(timer);
      if (event.data.state === 'ready') setReady(true);
      else if (event.data.state === 'auth-error') fail('Feishu could not authorize the preview. Check document access in Settings.');
      else fail('Feishu could not open this document here. Check the link and your document access.');
    };
    window.addEventListener('message', update);
    return () => { window.clearTimeout(timer); window.removeEventListener('message', update); };
  }, [origin, fail]);
  return <>
    {!ready && <p className="yard-page-muted" role="status">Loading Feishu document…</p>}
    <iframe ref={frame} className="yard-feishu-document-frame" data-ready={ready} src={preview.auth.url}
      title="Feishu document preview" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin"
      onLoad={event => event.currentTarget.contentWindow?.postMessage({
        type: 'yard-feishu-document', preview, dark: document.documentElement.dataset.theme === 'dark',
      }, origin)} />
  </>;
}

function DocumentPreview({ src }: { src: string }) {
  const { reload } = useFeishu();
  const [preview, setPreview] = useState<FeishuDocumentPreview>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    void readFeishu<FeishuDocumentPreview>('document-preview', {
      method: 'POST', headers: { 'X-Yard-Feishu-Document': src }, signal: controller.signal,
    }).then(result => {
      if (!controller.signal.aborted) setPreview(result);
    }, cause => {
      if (controller.signal.aborted) return;
      if (cause instanceof FeishuRequestError && (cause.kind === 'not-connected' || cause.kind === 'reconnect')) void reload();
      setError(failureText(cause));
    });
    return () => controller.abort();
  }, [src, reload]);
  return error ? <PageError error={error} />
    : preview ? <DocumentFrame preview={preview} fail={setError} /> : <p className="yard-page-muted" role="status">Opening Feishu document…</p>;
}

export function FeishuDocuments({ enabled, navigate }: { enabled: boolean; navigate(route: string): void }) {
  const [link, setLink] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [request, setRequest] = useState<{ src: string; version: number }>();
  if (!enabled) return <section className="yard-page-section yard-integration-content">
    <p>Document access is not authorized.</p>
    <button type="button" onClick={() => navigate(feishuSettingsRoute)}><Link size={14} aria-hidden="true" />Feishu settings</button>
  </section>;
  return <section className="yard-integration-content">
    <form className="yard-feishu-document-form" onSubmit={event => {
      event.preventDefault();
      const src = feishuDocumentUrl(link.trim());
      setInvalid(!src);
      if (src) setRequest(previous => ({ src, version: (previous?.version ?? 0) + 1 }));
    }}>
      <label htmlFor="yard-feishu-document-link">Document link</label>
      <input id="yard-feishu-document-link" type="text" inputMode="url" required maxLength={2048} autoComplete="off"
        placeholder="https://…feishu.cn/docx/…" value={link} aria-invalid={invalid || undefined}
        onChange={event => { setLink(event.target.value); setInvalid(false); }} />
      <button type="submit" className="yard-page-primary"><FileText size={14} aria-hidden="true" />Preview</button>
    </form>
    <PageError error={invalid ? 'Enter a Feishu document or wiki link.' : undefined} />
    {request && <>
      <a className="yard-feishu-document-link" href={request.src} target="_blank" rel="noreferrer">Open in Feishu <ExternalLink size={13} aria-hidden="true" /></a>
      <DocumentPreview key={request.version} src={request.src} />
    </>}
  </section>;
}
