import { Save } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { previewLimit } from '../native/file-limits.ts';
import { outputFileUrl, outputPreview, type OutputFile } from './output-types.ts';
import { failureText, PageDialog, PageError } from './page-controls.tsx';
import { downloadWorkspaceBytes, saveWorkspaceFile, workspaceBytesBase64 } from './save-workspace-file.ts';

export function canEditWorkspaceFile(file: OutputFile) {
  return !file.url && (file.preview === 'text' || file.preview === 'html' || file.preview === 'notebook'
    || /\.(?:csv|tsv|svg)$/i.test(file.name) || file.preview === null);
}

type FileEditTarget = { file: OutputFile; hostId: string; root: string; close(): void };
type Source = { text: string; revision: string; bom: boolean; newline: string };
export type FileDraftStatus = 'clean' | 'dirty' | 'saving';

export function WorkspaceTextEditor({ file, hostId, root, close, visible, onSave, onStatus }: FileEditTarget & {
  visible: boolean; onSave(): void; onStatus(status: FileDraftStatus): void;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const [source, setSource] = useState<Source>();
  const [dirty, setDirty] = useState(false), [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    const url = new URL(outputFileUrl(file, 'content', hostId), location.origin);
    url.searchParams.set('edit', '1'); url.searchParams.set('workspaceRoot', root);
    void (async () => {
      const response = await fetch(url, { signal: request.signal });
      if (response.status === 413) throw new Error('This file exceeds the 10 MiB editing limit.');
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? 'Could not open file for editing.');
      const revision = response.headers.get('X-Yard-File-Revision');
      if (!revision) throw new Error('The host did not confirm an editable file.');
      const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await response.arrayBuffer());
      const bom = raw.startsWith('\uFEFF'), newline = /\r\n|[\r\n]/.exec(raw)?.[0] ?? '\n';
      if (!request.signal.aborted) setSource({ text: (bom ? raw.slice(1) : raw).replace(/\r\n?/g, '\n'), revision, bom, newline });
    })().catch(error => { if (!request.signal.aborted) setError(failureText(error)); });
    return () => request.abort();
  }, [file.path, file.name, hostId, root, attempt]);
  const hasSource = !!source;
  useLayoutEffect(() => {
    if (visible && hasSource) editor.current?.focus({ preventScroll: true });
  }, [hasSource, visible]);
  useLayoutEffect(() => { onStatus(saving ? 'saving' : dirty ? 'dirty' : 'clean'); }, [dirty, saving, onStatus]);
  useLayoutEffect(() => () => onStatus('clean'), [onStatus]);
  useEffect(() => {
    if (!dirty) return;
    const retain = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', retain);
    return () => window.removeEventListener('beforeunload', retain);
  }, [dirty]);
  function dismiss() {
    if (!saving && (!dirty || window.confirm('Discard unsaved changes?'))) close();
  }
  function encode() {
    const text = editor.current!.value;
    return new TextEncoder().encode((source!.bom ? '\uFEFF' : '') + (source!.newline === '\n' ? text : text.replaceAll('\n', source!.newline)));
  }
  async function save() {
    if (!source || !editor.current || !dirty || saving) return;
    const text = editor.current.value;
    const bytes = encode();
    if (bytes.length > previewLimit) { setError('This file exceeds the 10 MiB editing limit.'); return; }
    setSaving(true); setError('');
    try {
      const { revision } = await saveWorkspaceFile({ hostId, path: file.path, base64: workspaceBytesBase64(bytes), expectedRevision: source.revision });
      setSource({ ...source, text, revision });
      setDirty(false); setSaved(true);
      onSave();
    } catch (error) { setError(failureText(error)); }
    finally { setSaving(false); }
  }
  return <form className="yard-file-editor" aria-label="File source editor" hidden={!visible} inert={!visible}
    onSubmit={event => { event.preventDefault(); void save(); }} onKeyDown={event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void save(); }
    }}>
    {source ? <textarea ref={editor} className="yard-file-edit-source" aria-label="File contents" defaultValue={source.text} readOnly={saving}
      wrap="off" spellCheck={false} onChange={event => {
        setDirty(event.currentTarget.value !== source.text); setSaved(false);
      }} /> : !error && <p className="yard-source-file-status" role="status">Loading…</p>}
    <PageError error={error} retry={error && !source ? () => { setError(''); setAttempt(value => value + 1); } : undefined} />
    <footer>
      <span role="status">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : saved ? 'Saved' : ''}</span>
      {error && dirty && <button type="button" disabled={saving} onClick={() => downloadWorkspaceBytes(encode(), file.name)}>Save draft as…</button>}
      <button type="button" onClick={dismiss} disabled={saving}>{dirty ? 'Discard' : 'Done'}</button>
      <button type="submit" aria-label="Save" title="Save" disabled={!dirty || saving}>
        <Save size={15} aria-hidden="true" />
      </button>
    </footer>
  </form>;
}

export function WorkspaceFileRename({ file, hostId, root, close, onRename }: FileEditTarget & { onRename(value: OutputFile): void }) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(file.name), [saving, setSaving] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    const field = input.current!;
    field.focus({ preventScroll: true });
    const extension = file.name.lastIndexOf('.');
    field.setSelectionRange(0, extension > 0 ? extension : file.name.length);
  }, [file.name]);
  async function rename() {
    if (!name.trim() || name === file.name || saving) return;
    setSaving(true); setError('');
    try {
      const response = await fetch('/api/files/rename', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostId, path: file.path, workspaceRoot: root, name }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not rename this file.');
      if (typeof result.path !== 'string' || result.name !== name) throw new Error('The host did not confirm the new name.');
      onRename({ ...file, name, path: result.path, preview: outputPreview(name) });
    } catch (error) { setError(failureText(error)); }
    finally { setSaving(false); }
  }
  return <PageDialog title="Rename file" className="yard-file-rename-dialog" close={() => { if (!saving) close(); }}>
    <form onSubmit={event => { event.preventDefault(); void rename(); }}>
      <label>File name<input ref={input} value={name} onChange={event => setName(event.currentTarget.value)}
        type="text" required disabled={saving} maxLength={255} autoComplete="off" spellCheck={false} /></label>
      <PageError error={error} />
      <footer>
        <button type="button" onClick={close} disabled={saving}>Cancel</button>
        <button type="submit" className="yard-page-primary" disabled={!name.trim() || name === file.name || saving}>{saving ? 'Renaming…' : 'Rename'}</button>
      </footer>
    </form>
  </PageDialog>;
}
