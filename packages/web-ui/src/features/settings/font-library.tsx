import * as React from 'react';
import { fontFamilyValue } from '../../platform/preferences.ts';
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

// Stored preferences only allow family names without embedded commas.
function splitFamilies(value: string) {
  return value.split(',').map(part => part.trim()).filter(Boolean);
}
function familyName(token: string) {
  return token.replace(/^["']|["']$/g, '');
}

export function FontPicker({ code, label, value, save }: {
  code: boolean; label: string; value: string; save: (value: string) => void;
}) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [query, setQuery] = React.useState('');
  const [stack, setStack] = React.useState<string[]>([]);
  const [device, setDevice] = React.useState<string[]>([]);
  const [drag, setDrag] = React.useState<number | null>(null);
  const [error, setError] = React.useState('');
  const faces = useFonts();
  const current = splitFamilies(value).map(familyName);
  const draft = stack.join(', ');
  const search = query.trim();
  const selected = (name: string) => stack.some(token => familyName(token).toLowerCase() === name.toLowerCase());
  const families = [...new Set(faces.map(face => face.family))];
  const local = [...new Set([...current, ...device].filter(name => name && !families.includes(name)))];
  const options = [...families, ...local].filter(name => !selected(name) &&
    name.toLowerCase().includes(search.toLowerCase()));
  const groups = code
    ? [['Monospace', options.filter(name => faces.some(face => face.family === name && face.mono))],
       ['Other fonts', options.filter(name => !faces.some(face => face.family === name && face.mono))]] as const
    : [['Uploaded', options.filter(name => faces.some(face => face.family === name && !face.builtin))],
       ['Built-in', options.filter(name => faces.some(face => face.family === name && face.builtin))],
       ['On this device', options.filter(name => local.includes(name))]] as const;

  function open() {
    setQuery(''); setError(''); setStack(splitFamilies(value)); setDrag(null);
    dialog.current?.showModal();
    const fonts = [['SF Pro Text','SFProText-Regular'], ['PingFang SC','PingFangSC-Regular']];
    void Promise.all(fonts.map(async ([name, source]) => {
      try { await new FontFace('LocalPreview', 'local("' + source + '")').load(); return name; }
      catch { return ''; }
    })).then(setDevice);
  }

  function add(raw: string) {
    const next = [...stack];
    for (const token of splitFamilies(raw)) {
      const name = familyName(token).toLowerCase();
      if (!next.some(part => familyName(part).toLowerCase() === name)) next.push(token);
    }
    if (!fontFamilyValue(next.join(', '))) { setError('Check the font names and the 240-character limit.'); return; }
    setStack(next); setQuery(''); setError('');
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= stack.length) return;
    const next = [...stack];
    next.splice(to, 0, ...next.splice(from, 1));
    setStack(next);
  }

  return <>
    <button type="button" className="yard-font-trigger" aria-label={label} aria-haspopup="dialog"
      title={current.join(' → ')} onClick={open}>
      <span style={{ fontFamily: value || undefined }}>{current.join(' → ') || 'System default'}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg>
    </button>
    <dialog ref={dialog} className="yard-font-dialog" aria-label={'Choose ' + label}>
      <header><strong>{label}</strong><button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>×</button></header>
      <div className="yard-stack-preview" style={{ fontFamily: draft || (code ? 'monospace' : 'var(--font-sans-default)') }}>
        {code ? 'const size = 14;  // 字号' : 'Agent Yard · 你好，世界 123'}
      </div>
      <div className="yard-font-stack">
        {stack.length === 0 && <small>System default</small>}
        {stack.map((token, index) => {
          const name = familyName(token);
          return <div key={index} data-dragging={index === drag}>
            <span aria-hidden="true" className="yard-stack-grip"
              onPointerDown={event => {
                event.currentTarget.setPointerCapture(event.pointerId);
                setDrag(index);
              }}
              onPointerMove={event => {
                if (drag === null || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const rows = event.currentTarget.parentElement!.parentElement!.children;
                const target = Array.from(rows).findIndex(row => {
                  const rect = row.getBoundingClientRect();
                  return rect.top <= event.clientY && rect.bottom > event.clientY;
                });
                if (target >= 0 && target !== drag) { move(drag, target); setDrag(target); }
              }}
              onLostPointerCapture={() => setDrag(null)}>⠿</span>
            <span style={{ fontFamily: token }}>{name}</span>
            <button type="button" disabled={!index} aria-label={'Move up ' + name} onClick={() => move(index,index-1)}>↑</button>
            <button type="button" disabled={index === stack.length-1} aria-label={'Move down ' + name} onClick={() => move(index,index+1)}>↓</button>
            <button type="button" aria-label={'Remove ' + name} onClick={() => {
              setStack(stack.filter((_, i) => i !== index)); setError('');
            }}>×</button>
          </div>;
        })}
      </div>
      <input type="search" placeholder="Search or enter a system font" value={query}
        aria-label="Search fonts" onChange={event => { setQuery(event.target.value); setError(''); }}
        onKeyDown={event => {
          if (event.key === 'Enter' && search && !event.nativeEvent.isComposing) {
            event.preventDefault();
            const match = options.find(name => name.toLowerCase() === search.toLowerCase());
            add(match ? '"' + match + '"' : search);
          }
        }} />
      {error && <small role="alert">{error}</small>}
      <div className="yard-font-options">
        {groups.map(([group, names]) => names.length > 0 && <React.Fragment key={group}>
          <small>{group}</small>
          {names.map(name => <button type="button" key={name} aria-label={name} onClick={() => add('"' + name + '"')}>
            <span style={{ fontFamily: '"' + name + '"' }}>{name}</span>
            <span aria-hidden="true">＋</span>
          </button>)}
        </React.Fragment>)}
        {search && !options.includes(search) && !selected(search) &&
          <button type="button" onClick={() => add(search)}>Add “{search}”</button>}
        {!options.length && !search && <small>Enter a local font name or upload a font.</small>}
      </div>
      <footer><UploadFont done={() => setQuery('')} />
        <button type="button" className="yard-page-primary" onClick={() => {
          dialog.current?.close(); if (draft !== value) save(draft);
        }}>Apply</button>
      </footer>
    </dialog>
  </>;
}
