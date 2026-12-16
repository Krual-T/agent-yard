import { projectColors, type ProjectColor } from '@agent-yard/agent-core';
import { useId, useLayoutEffect, useRef, useState } from 'react';

const colorNames: Record<ProjectColor, string> = {
  black: 'Default', red: 'Red', orange: 'Orange', yellow: 'Yellow',
  green: 'Green', blue: 'Blue', purple: 'Purple', pink: 'Pink',
};

export function ConnectionColorSwatches({ value, change, disabled }: {
  value?: ProjectColor; change(color: ProjectColor): void; disabled?: boolean;
}) {
  return <div className="yard-connection-colors" role="group" aria-label="Connection colors">
    {projectColors.map(color => <button type="button" key={color} title={'Use ' + colorNames[color]}
      aria-label={'Use ' + colorNames[color]} aria-pressed={value === color} disabled={disabled} onClick={() => change(color)}>
      <span data-connection-color={color} aria-hidden="true" />
    </button>)}
  </div>;
}

export function ConnectionColorDialog({ hostLabel, value, close, save }: {
  hostLabel: string; value?: ProjectColor; close(): void; save(color: ProjectColor): Promise<void>;
}) {
  const [color, setColor] = useState<ProjectColor>(value ?? 'black');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useLayoutEffect(() => { const element = dialog.current!; element.showModal(); return () => element.close(); }, []);
  async function submit() {
    if (busy) return;
    setBusy(true); setError(undefined);
    try { await save(color); }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="yard-source-archive-dialog bg-surface-elevated-secondary text-default"
    aria-labelledby={heading} onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <form onSubmit={event => { event.preventDefault(); void submit(); }}>
      <h2 id={heading}>Edit connection</h2>
      <p>Color changes for {hostLabel} everywhere it appears</p>
      <ConnectionColorSwatches value={color} change={setColor} disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" disabled={busy} onClick={close}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></footer>
    </form>
  </dialog>;
}
