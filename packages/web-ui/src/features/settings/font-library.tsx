import { ConfirmDialog } from '../../ui/settings-controls.tsx';
import { copy } from './settings-i18n.ts';
import * as React from 'react';
import { fontFamilyValue } from '../../platform/preferences.ts';
import { refreshFonts, useFonts } from '../../platform/fonts.ts';

function UploadFont({ done }: { done?: () => void }) {
  const [error, setError] = React.useState('');
  const [progress, setProgress] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);
  async function update(files: File[]) {
    setError('');
    const errors: string[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(`${copy('Uploading')} ${index + 1}/${files.length}…`);
      try {
        const zip = /\.zip$/i.test(file.name);
        const limit = zip ? 256 : 32;
        if (file.size > limit * 1024 * 1024) throw Error(`Maximum ${zip ? 'archive ' : ''}size is ${limit} MiB.`);
        if (zip || files.length > 1) await refreshFonts(file, { batch: true });
        else {
          const bytes = await file.arrayBuffer();
          if (bytes.byteLength >= 4 && new DataView(bytes).getUint32(0) === 0x74746366) {
            throw Error(copy("Font collections (.ttc/.otc) are not supported; upload a .zip family or .ttf/.otf/.woff/.woff2 files."));
          }
          await new FontFace('YardUpload', bytes).load()
            .catch(() => { throw Error(copy("Choose a valid TTF, OTF, WOFF or WOFF2 font.")); });
          await refreshFonts(file);
        }
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        errors.push(files.length > 1 ? `${file.name}: ${message}` : message);
      }
    }
    setProgress('');
    if (errors.length) setError(errors.join('; '));
    else done?.();
  }
  return <>
      <input ref={input} type="file" hidden multiple aria-label={copy("Font file")} accept=".ttf,.otf,.woff,.woff2,.zip"
        onChange={event => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length) void update(files);
        }} />
      <button type="button" disabled={!!progress} onClick={() => input.current?.click()}>
        <span aria-hidden="true">＋</span>{progress || copy("Upload font")}</button>
    {error && <div role="alert">{error}</div>}
  </>;
}

const weightLabels: Record<string, string> = { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' };
export function FontLibrary() {
  const [deleting, setDeleting] = React.useState<string>();
  const faces = useFonts();
  const families = new Map<string, typeof faces>();
  for (const face of faces) {
    if (!families.has(face.family)) families.set(face.family, []);
    families.get(face.family)!.push(face);
  }
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  async function update(family: string) {
    setBusy(true);
    setError('');
    try { await refreshFonts({ family }); setDeleting(undefined); }
    catch (cause) { setError(String(cause)); }
    finally { setBusy(false); }
  }
  return <section className="yard-font-library">
    <UploadFont />
    {deleting && <ConfirmDialog title={copy('Delete')} close={() => setDeleting(undefined)}>
      <p>{copy('Delete all uploaded styles of')} {deleting}{copy(' from this Yard instance?')}</p>
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" onClick={() => setDeleting(undefined)}>{copy('Cancel')}</button>
        <button type="button" disabled={busy} onClick={() => void update(deleting)}>{copy('Delete')}</button></footer>
    </ConfirmDialog>}
    {error && <div role="alert">{error}</div>}
    <details><summary>{copy("Font library")} <small>{families.size}</small></summary>
      {[...families].map(([family, styles]) => <div key={family}>
        <span style={{ fontFamily: '"' + family + '"' }}>{family}</span>
        <small>{styles.length > 3 ? styles.length + copy(' styles') : styles.map(({ weight, style }) =>
          (copy(weightLabels[weight] ?? '') || String(weight).replace(' ', '–')) + (style === 'italic' ? copy("Italic") : '')).join(', ')}</small>
        {styles.every(face => face.builtin) ? <small>{copy("Built-in")}</small> :
          <button type="button" disabled={busy} aria-label={(copy("Delete") + ' ') + family}
            onClick={() => setDeleting(family)}>{copy("Delete")}</button>}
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
    ? [[copy("Monospace"), options.filter(name => faces.some(face => face.family === name && face.mono))],
       [copy("Other fonts"), options.filter(name => !faces.some(face => face.family === name && face.mono))]] as const
    : [[copy("Uploaded"), options.filter(name => faces.some(face => face.family === name && !face.builtin))],
       [copy("Built-in"), options.filter(name => faces.some(face => face.family === name && face.builtin))],
       [copy("On this device"), options.filter(name => local.includes(name))]] as const;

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
    if (!fontFamilyValue(next.join(', '))) { setError(copy("Check the font names and the 240-character limit.")); return; }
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
      <span style={{ fontFamily: value || undefined }}>{current.join(' → ') || copy("System default")}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg>
    </button>
    <dialog ref={dialog} className="yard-font-dialog" aria-label={(copy("Choose") + ' ') + label}>
      <header><strong>{label}</strong><button type="button" aria-label={copy("Close")} onClick={() => dialog.current?.close()}>×</button></header>
      <div className="yard-stack-preview" style={{ fontFamily: draft || (code ? 'monospace' : 'var(--font-sans-default)') }}>
        {code ? 'const size = 14;  // 字号' : 'Agent Yard · 你好，世界 123'}
      </div>
      <div className="yard-font-stack">
        {stack.length === 0 && <small>{copy("System default")}</small>}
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
            <button type="button" disabled={!index} aria-label={(copy("Move up") + ' ') + name} onClick={() => move(index,index-1)}>↑</button>
            <button type="button" disabled={index === stack.length-1} aria-label={(copy("Move down") + ' ') + name} onClick={() => move(index,index+1)}>↓</button>
            <button type="button" aria-label={(copy("Remove") + ' ') + name} onClick={() => {
              setStack(stack.filter((_, i) => i !== index)); setError('');
            }}>×</button>
          </div>;
        })}
      </div>
      <input type="search" placeholder={copy("Search or enter a system font")} value={query}
        aria-label={copy("Search fonts")} onChange={event => { setQuery(event.target.value); setError(''); }}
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
          <button type="button" onClick={() => add(search)}>{copy("Add “")}{search}{copy("”")}</button>}
        {!options.length && !search && <small>{copy("Enter a local font name or upload a font.")}</small>}
      </div>
      <footer><UploadFont done={() => setQuery('')} />
        <button type="button" className="yard-page-primary" onClick={() => {
          dialog.current?.close(); if (draft !== value) save(draft);
        }}>{copy("Apply")}</button>
      </footer>
    </dialog>
  </>;
}
