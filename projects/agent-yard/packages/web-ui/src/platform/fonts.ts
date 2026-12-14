import { useSyncExternalStore } from 'react';

type Face = { id: string; family: string; weight: number; style: string; mono: boolean; builtin: boolean };
const installed = new Map<string, FontFace>();
let faces: Face[] = [];
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useFonts() {
  return useSyncExternalStore(subscribe, () => faces);
}

export async function refreshFonts(change?: File | string) {
  const response = await fetch('/api/fonts' + (typeof change === 'string' ? '/' + change : ''),
    typeof change === 'string' ? { method: 'DELETE' } : change ? { method: 'POST', body: change } : {});
  if (!response.ok) throw Error(await response.text() || 'Font library unavailable');
  const next: Face[] = await response.json();
  for (const [id, face] of installed) {
    if (!next.some(item => item.id === id)) {
      document.fonts.delete(face);
      installed.delete(id);
    }
  }
  for (const item of next) {
    if (installed.has(item.id)) continue;
    const face = new FontFace(item.family, 'url(/api/fonts/' + item.id + ')',
      { weight: String(item.weight), style: item.style, display: 'swap' });
    document.fonts.add(face);
    installed.set(item.id, face);
  }
  faces = next;
  for (const listener of listeners) listener();
}
