import { FolderClosed } from 'lucide-react';
import { useRef, useState } from 'react';

export function ThreadTitle({ name, project, rename }: { name: string; project?: string; rename(name: string): Promise<void> }) {
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState<string>();
  const saving = useRef(false);
  const cancelled = useRef(false);
  const [pending, setPending] = useState(false);
  async function save(value: string) {
    if (saving.current || cancelled.current) return;
    const next = value.trim();
    if (!next || next === name) { setDraft(undefined); return; }
    saving.current = true;
    setPending(true);
    setError(undefined);
    try {
      await rename(next);
      setDraft(undefined);
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  return <div className="yard-source-tab" data-source-thread-title="">
    {project && <span className="yard-source-tab-project" role="img" aria-label={'Project: ' + project} title={project}>
      <FolderClosed size={16} aria-hidden="true" />
    </span>}
    {draft === undefined ?
      <button type="button" className="yard-source-chat-title" title={name} onClick={() => {
        cancelled.current = false; setError(undefined); setDraft(name);
      }}>{name}</button> :
      <input className="yard-source-chat-title" aria-label="Chat title" autoFocus size={Math.max(2, draft.length + 1)}
        value={draft} readOnly={pending} aria-busy={pending} onFocus={event => event.currentTarget.select()}
        onChange={event => setDraft(event.currentTarget.value)} onBlur={event => { if (!error) void save(event.currentTarget.value); }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || pending) return;
          if (event.key === 'Escape') {
            event.preventDefault(); cancelled.current = true; setError(undefined); setDraft(undefined);
          } else if (event.key === 'Enter') {
            event.preventDefault(); void save(event.currentTarget.value);
          }
        }} />}
    {error && <span className="yard-source-title-error" role="alert">{error}</span>}
  </div>;
}
