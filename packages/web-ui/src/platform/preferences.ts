import { resolveWorkspaceLocale } from '@agent-yard/protocol';
import { CHAT_WIDTH_DEFAULT, chatWidthToCss, normalizeChatWidth, type ChatWidthSetting } from './chat-width.ts';
import { appearanceVariables, fontFamilyValue as parseFontFamily } from '@agent-yard/protocol';
export { defaultTheme, themeSetting, themePalette, type ThemeVariant, type ThemePalette } from '@agent-yard/protocol';
import { appearanceBootstrap, refreshFonts } from './fonts.ts';
import { hostClient as events } from './host-transport-browser.ts';
import { useSyncExternalStore } from 'react';
import { requestHostFetch } from './host-transport-browser.ts';
import { sendHostMessage } from './host.ts';

// Retain the browser's native validation when editing a family list.
export function fontFamilyValue(value: unknown) {
  const font = parseFontFamily(value);
  return font && CSS.supports('font-family', font) ? font : '';
}

let values: Record<string, unknown> = { ...appearanceBootstrap?.settings };
let chatWidthPreview: ChatWidthSetting | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function preference<T>(key: string, fallback: T): T { return values[key] == null ? fallback : values[key] as T; }
export function usePreference<T>(key: string, fallback: T): T {
  const snapshot = () => preference(key, fallback);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
function changed(next: Record<string, unknown>) {
  values = next;
  applyAppearance();
  for (const listener of listeners) listener();
}
export async function writePreference(key: string, value: unknown) {
  await requestHostFetch('set-setting', { key, value });
  if (key === 'chatWidth') chatWidthPreview = null;
  changed({ ...values, [key]: value });
}
export function previewChatWidth(value: ChatWidthSetting | null) {
  chatWidthPreview = value;
  const effective = value ?? normalizeChatWidth(preference<unknown>('chatWidth', CHAT_WIDTH_DEFAULT));
  document.documentElement.style.setProperty('--yard-chat-width', chatWidthToCss(effective));
}
const mediaQuery = (query: string) => typeof matchMedia === 'function'
  ? matchMedia(query)
  : { matches: false, addEventListener() {} };
const systemTheme = mediaQuery('(prefers-color-scheme: dark)');
const systemMotion = mediaQuery('(prefers-reduced-motion: reduce)');
export function getWorkspaceLocale(override: unknown = preference('localeOverride', '')) {
  return resolveWorkspaceLocale({ override, browserLocale: typeof navigator !== 'undefined' && navigator.language,
    htmlLang: typeof document !== 'undefined' && document.documentElement.lang });
}
function applyAppearance() {
  const theme = preference<string>('appearanceTheme', 'system');
  const dark = theme === 'dark' || theme !== 'light' && systemTheme.matches;
  const html = document.documentElement;
  const variant = dark ? 'dark' : 'light';
  html.lang = getWorkspaceLocale();
  html.dataset.theme = variant;
  const variables = appearanceVariables(variant, values);
  html.toggleAttribute('data-custom-theme-colors', Boolean(variables['--yard-custom-background'] || variables['--yard-custom-foreground']));
  const motion = preference<string>('reduced-motion-preference', 'system');
  html.dataset.reducedMotion = String(motion === 'on' || motion === 'system' && systemMotion.matches);
  if (chatWidthPreview !== null) variables['--yard-chat-width'] = chatWidthToCss(chatWidthPreview);
  for (const [key, value] of Object.entries(variables)) html.style.setProperty(key, value);
}
export function startWorkspacePreferences() {
  if (!appearanceBootstrap) void refreshFonts().catch(console.error);
  applyAppearance();
  systemTheme.addEventListener('change', applyAppearance);
  systemMotion.addEventListener('change', applyAppearance);
  const load = () => { void requestHostFetch<{ values: Record<string, unknown> }>('get-settings', {})
    .then(result => changed(result.values)).catch(console.error); };
  events.subscribe(hostEvent => {
    if (hostEvent?.type === 'settings-updated') load();
  });
  load();
}
