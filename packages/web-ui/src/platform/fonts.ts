import { useSyncExternalStore } from 'react';
import { resolvedFaceWeights, type FontFaceDescriptor as Face } from '@agent-yard/protocol';

function readBootstrap(): { settings: Record<string, unknown>; fonts: Face[] } | undefined {
  if (typeof document === 'undefined') return;
  const data = document.querySelector?.('script[data-yard-appearance-bootstrap]')?.textContent;
  if (!data) return;
  try {
    const value = JSON.parse(data);
    if (Array.isArray(value?.fonts) && value.settings) return value;
  } catch { /* Fall back to the API for incomplete or stale HTML. */ }
}
export const appearanceBootstrap = readBootstrap();
const installed = new Map<string, FontFace>();
let faces: Face[] = appearanceBootstrap?.fonts ?? [];
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useFonts() {
  return useSyncExternalStore(subscribe, () => faces);
}

export async function refreshFonts(change?: File | string | { family: string }, options?: { batch?: boolean }) {
  const deletion = typeof change === 'string' || (change && 'family' in change);
  const suffix = typeof change === 'string' ? '/' + change : change && 'family' in change ?
    '?family=' + encodeURIComponent(change.family) : options?.batch ? '?batch=1' : '';
  const response = await fetch('/api/fonts' + suffix,
    deletion ? { method: 'DELETE' } : change ? { method: 'POST', body: change } : {});
  if (!response.ok) throw Error(await response.text() || 'Font library unavailable');
  const next: Face[] = await response.json();
  const weights = resolvedFaceWeights(next);
  for (const [id, face] of installed) {
    if (!next.some(item => item.id === id)) {
      document.fonts.delete(face);
      installed.delete(id);
    }
  }
  for (const item of next) {
    const weight = weights.get(item.id) ?? String(item.weight);
    const existing = installed.get(item.id);
    if (existing) {
      if (existing.weight === weight) continue;
      document.fonts.delete(existing);
      installed.delete(item.id);
    }
    const face = new FontFace(item.family, 'url(/api/fonts/' + item.id + ')',
      { weight, style: item.style, display: 'swap' });
    document.fonts.add(face);
    installed.set(item.id, face);
  }
  document.querySelector?.('style[data-yard-appearance-bootstrap]')?.remove();
  faces = next;
  for (const listener of listeners) listener();
}
