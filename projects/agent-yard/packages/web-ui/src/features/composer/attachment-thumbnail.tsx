import { useEffect, useState } from 'react';
import type { PromptAttachment } from './composer-input.ts';
import { outputFileUrl } from '../outputs/output-types.ts';
import { FileTypeIcon } from '../../ui/file-type-icon.tsx';

declare const __yardPdfReader: string;
declare const __yardPdfWorker: string;

async function pdfCover(bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal) {
  const lib: typeof import('pdfjs-dist') = await import(__yardPdfReader);
  signal.throwIfAborted();
  lib.GlobalWorkerOptions.workerSrc = __yardPdfWorker;
  const task = lib.getDocument({ data: bytes });
  const cancel = () => { void task.destroy(); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const page = await (await task.promise).getPage(1);
    const { width, height } = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 160 / Math.max(width, height) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return canvas.toDataURL();
  } finally {
    signal.removeEventListener('abort', cancel);
    if (!signal.aborted) await task.destroy();
  }
}
const ready = new Map<string, string>();
export function AttachmentThumbnail({ file, hostId }: { file: PromptAttachment; hostId: string }) {
  const key = hostId + '\0' + file.path;
  const kind = /\.pdf$/i.test(file.name);
  const [result, setResult] = useState<{ key: string; url?: string; fallback?: boolean }>(() => ({ key, url: ready.get(key) }));
  const state = result.key === key ? result : { key, url: ready.get(key) };
  useEffect(() => {
    if (!kind || ready.has(key)) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
    void fetch(outputFileUrl({ ...file, preview: 'office' }, 'content', hostId, 40 * 1024 * 1024), { signal })
      .then(async response => {
        if (!response.ok) throw new Error('Thumbnail unavailable');
        return pdfCover(new Uint8Array(await response.arrayBuffer()), signal);
      })
      .then(url => {
        if (controller.signal.aborted) return;
        if (ready.size >= 64) ready.delete(ready.keys().next().value!);
        ready.set(key, url);
        setResult({ key, url });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, fallback: true }); });
    return () => controller.abort();
  }, [key, kind, file.path, file.name, hostId]);
  if (state.url) return <img className="yard-source-attachment-thumbnail" src={state.url} alt="" data-thumbnail-state="ready" />;
  return <span className="yard-source-attachment-thumbnail-fallback" data-thumbnail-state={kind && !state.fallback ? 'loading' : 'fallback'}
    aria-busy={kind && !state.fallback || undefined}><FileTypeIcon name={file.name} size={28} /></span>;
}
