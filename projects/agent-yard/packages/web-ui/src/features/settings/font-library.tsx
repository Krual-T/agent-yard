import * as React from 'react';
import { refreshFonts, useFonts } from '../../platform/fonts.ts';

export function FontLibrary() {
  const faces = useFonts();
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  async function update(change: File | string) {
    setBusy(true);
    setError('');
    try {
      if (typeof change !== 'string') {
        if (change.size > 32 * 1024 * 1024) throw Error('Maximum size is 32 MiB.');
        await new FontFace('YardUpload', await change.arrayBuffer()).load()
          .catch(() => { throw Error('Choose a valid TTF, OTF, WOFF or WOFF2 font.'); });
      }
      await refreshFonts(change);
    } catch (cause) { setError(String(cause)); }
    finally { setBusy(false); }
  }
  return <section className="yard-font-library">
    <header><strong>Font library</strong>
      <input ref={input} type="file" hidden aria-label="Font file" accept=".ttf,.otf,.woff,.woff2"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void update(file);
        }} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()}>Upload font</button>
    </header>
    <small>TTF, OTF, WOFF or WOFF2 · Up to 32 MiB · Shared across this Yard instance</small>
    {error && <div role="alert">{error}</div>}
    <details><summary>Preview and manage fonts ({faces.length})</summary>
      {faces.map(face => <div key={face.id}>
        <span style={{ fontFamily: '"' + face.family + '"', fontWeight: face.weight, fontStyle: face.style }}>
          {face.family} · Aa 文字 0123</span>
        <small>{face.weight} {face.style} {face.mono && '· Mono'}</small>
        {face.builtin ? <small>Built-in</small> :
          <button type="button" disabled={busy} aria-label={'Delete ' + face.family + ' ' + face.weight + ' ' + face.style}
            onClick={() => {
              if (confirm('Delete ' + face.family + ' ' + face.weight + ' ' + face.style + ' from this Yard instance?')) void update(face.id);
            }}>Delete</button>}
      </div>)}
    </details>
  </section>;
}

export function FontPicker({ code, label, value, save }: {
  code: boolean; label: string; value: string; save: (value: string) => void;
}) {
  const faces = useFonts().filter(face => !code || face.mono);
  const families = [...new Set(faces.map(face => face.family))];
  const [editing, setEditing] = React.useState(false);
  const custom = editing || !!value && !families.some(name => value === '"' + name + '"');
  return <span className="yard-font-picker">
    <select aria-label={label} value={custom ? 'custom' : value} onChange={event => {
      const next = event.target.value;
      setEditing(next === 'custom');
      if (next !== 'custom') save(next);
    }}>
      <option value="">System default</option>
      {[true, false].map(builtin => {
        const options = families.filter(name => faces.find(face => face.family === name)?.builtin === builtin);
        return options.length ? <optgroup key={String(builtin)} label={builtin ? 'Built-in' : 'Uploaded'}>
          {options.map(name => <option key={name} value={'"' + name + '"'}>{name}</option>)}
        </optgroup> : null;
      })}
      <option value="custom">Custom…</option>
    </select>
    {custom && <input key={value} aria-label={label + ' custom family'} type="text" maxLength={240}
      defaultValue={value} placeholder="Font family" onBlur={event => save(event.target.value.trim())}
      onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur(); }} />}
  </span>;
}
