import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { outputFileUrl, type OutputFile } from './output-types.ts';
import { downloadWorkspaceBytes } from './save-workspace-file.ts';

export interface DocumentPreviewContext {
  file: OutputFile;
  hostId: string;
  bytes: Uint8Array<ArrayBuffer>;
  revision?: string;
}
export type DocumentPreviewExtension = (context: DocumentPreviewContext) => ReactNode;
const extensions = new Map<string, DocumentPreviewExtension>();

export function registerDocumentPreviewExtension(extension: string, render: DocumentPreviewExtension) {
  const key = extension.toLowerCase().replace(/^\./, '');
  extensions.set(key, render);
  return () => extensions.delete(key);
}
function extensionOf(name: string) { return name.toLowerCase().split('.').pop() ?? ''; }

function fallbackPreview({ file, hostId, bytes }: DocumentPreviewContext) {
  const kind = extensionOf(file.name).toUpperCase() || 'DOCUMENT';
  return <section className="yard-source-document-fallback" aria-label={kind + ' document preview'}>
    <h2>{file.name}</h2>
    <p>{kind} preview is available through an optional Yard extension.</p>
    <p>{bytes.byteLength.toLocaleString()} bytes</p>
    <div className="yard-page-inline">
      <button type="button" onClick={() => downloadWorkspaceBytes(bytes, file.name)}>Download file</button>
      <a href={outputFileUrl(file, 'download', hostId)} target="_blank" rel="noreferrer">Open externally</a>
    </div>
  </section>;
}

export default function DocumentPreview({ file, hostId }: { file: OutputFile; hostId: string; appendPrompt?(text: string): void }) {
  const [bytes, setBytes] = useState<Uint8Array<ArrayBuffer>>();
  const [revision, setRevision] = useState<string>();
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useEffect(() => {
    const abort = new AbortController();
    setBytes(undefined); setRevision(undefined); setFailed(false);
    void fetch(outputFileUrl(file, 'content', hostId, 40 * 1024 * 1024), { signal: abort.signal }).then(async response => {
      if (!response.ok) throw new Error('Document read failed');
      const buffer = await response.arrayBuffer();
      if (!abort.signal.aborted) {
        setBytes(new Uint8Array(buffer));
        setRevision(response.headers.get('X-Yard-File-Revision') ?? undefined);
      }
    }).catch(() => { if (!abort.signal.aborted) fail(); });
    return () => abort.abort();
  }, [file.path, hostId, fail]);
  const context = bytes ? { file, hostId, bytes, revision } : undefined;
  const renderer = context ? extensions.get(extensionOf(file.name)) : undefined;
  return <div className="yard-source-document-preview">
    {failed ? <>
      <p className="yard-source-file-status" role="alert">Couldn’t load this preview. You can download the file.</p>
      <a href={outputFileUrl(file, 'download', hostId)} target="_blank" rel="noreferrer">Download {file.name}</a>
    </> : !context ? <p className="yard-source-file-status" role="status">Loading…</p> : renderer ? renderer(context) : fallbackPreview(context)}
  </div>;
}
