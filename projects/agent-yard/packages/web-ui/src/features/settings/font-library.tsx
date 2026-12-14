import * as React from 'react';
import { refreshFonts, useFonts } from '../../platform/fonts.ts';

function UploadFont({ done }: { done?: () => void }) {
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  async function update(change: File) {
    setBusy(true);
    setError('');
    try {
      {
        if (change.size > 32 * 1024 * 1024) throw Error('Maximum size is 32 MiB.');
        await new FontFace('YardUpload', await change.arrayBuffer()).load()
          .catch(() => { throw Error('Choose a valid TTF, OTF, WOFF or WOFF2 font.'); });
      }
      await refreshFonts(change); done?.();
    } catch (cause) { setError(String(cause)); }
    finally { setBusy(false); }
  }
  return <>
      <input ref={input} type="file" hidden aria-label="Font file" accept=".ttf,.otf,.woff,.woff2"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void update(file);
        }} />
      <button type="button" className="yard-page-primary" disabled={busy} onClick={() => input.current?.click()}><span aria-hidden="true">＋</span>Upload font</button>
    {error && <div role="alert">{error}</div>}
  </>;
}

export function FontLibrary() {
  const faces = useFonts();
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  async function update(id: string) {
    setBusy(true);
    setError('');
    try { await refreshFonts(id); }
    catch (cause) { setError(String(cause)); }
    finally { setBusy(false); }
  }
  return <section className="yard-font-library">
    <UploadFont />
    {error && <div role="alert">{error}</div>}
    <details><summary>Font library <small>{new Set(faces.map(face => face.family)).size}</small></summary>
      {faces.map(face => <div key={face.id}>
        <span style={{ fontFamily: '"' + face.family + '"', fontWeight: face.weight, fontStyle: face.style }}>
          {face.family}</span>
        <small>{face.weight === 400 ? 'Regular' : face.weight === 700 ? 'Bold' : face.weight} {face.style === 'italic' && 'Italic'}</small>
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
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [query, setQuery] = React.useState('');
  const search = query.trim();
  const current = value.replace(/^"([^"]+)"$/, '$1');
  const faces = useFonts().filter(face => !code || face.mono);
  const families = [...new Set(faces.map(face => face.family))];
  const [device, setDevice] = React.useState<string[]>([]);
  const local = [...new Set([current, ...device].filter(name => name && !families.includes(name)))];
  function choose(next: string) {
    dialog.current?.close();
    save(next);
  }
  return <>
    <button type="button" className="yard-font-trigger" aria-label={label} aria-haspopup="dialog"
      onClick={() => { setQuery(''); dialog.current?.showModal();
        if (!code) {
          const fonts = [['SF Pro Text','SFProText-Regular'], ['PingFang SC','PingFangSC-Regular']];
          void Promise.all(fonts.map(async ([name, source]) => {
            try { await new FontFace('LocalPreview', 'local("' + source + '")').load(); return name; }
            catch { return ''; }
          })).then(setDevice);
        } }}>
      <span style={{ fontFamily: value || undefined }}>{current || 'System default'}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg>
    </button>
    <dialog ref={dialog} className="yard-font-dialog" aria-label={'Choose ' + label}>
      <header><strong>{label}</strong><button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>×</button></header>
      <input type="search" autoFocus placeholder="Search or enter a system font" value={query}
        aria-label="Search fonts" onChange={event => setQuery(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && search && !event.nativeEvent.isComposing) {
            event.preventDefault();
            const match = families.find(name => name.toLowerCase() === search.toLowerCase());
            choose(match ? '"' + match + '"' : search);
          }
        }} />
      <div className="yard-font-options">
        {!search && <button type="button" aria-pressed={!value} onClick={() => choose('')}>System default</button>}
        {['Uploaded', 'Built-in', 'On this device'].map(group => {
          const options = (group === 'On this device' ? local : families.filter(name =>
            faces.find(face => face.family === name)?.builtin === (group === 'Built-in')))
            .filter(name => name.toLowerCase().includes(search.toLowerCase()));
          return options.length > 0 && <React.Fragment key={group}>
            <small>{group}</small>
            {options.map(name => <button type="button" key={name} aria-label={name} aria-pressed={current === name}
              onClick={() => choose(name === current ? value : '"' + name + '"')}>
              <span style={{ fontFamily: name === current ? value : '"' + name + '"' }}>{name}</span>
              <span aria-hidden="true" style={{ fontFamily: '"' + name + '"' }}>Aa 0123</span>
            </button>)}
          </React.Fragment>;
        })}
        {search && !families.includes(search) && <button type="button" onClick={() => choose(search)}>Use “{search}” on this device</button>}
      </div>
      <footer><UploadFont done={() => setQuery('')} />
        <small>{code ? 'Only monospaced fonts appear here.' : 'TTF, OTF, WOFF, WOFF2 · 32 MiB max'}</small>
      </footer>
    </dialog>
  </>;
}
