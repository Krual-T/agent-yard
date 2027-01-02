import { getWorkspaceLocale, usePreference } from './preferences.ts';
export { getWorkspaceLocale };
export { formatLocalizedTurnDateTime } from '@agent-yard/protocol';

export function useWorkspaceLocale() {
  return getWorkspaceLocale(usePreference('localeOverride', ''));
}
export function formatSystemLanguageOptionLabel() {
  const zh = getWorkspaceLocale('') === 'zh-CN';
  return getWorkspaceLocale() === 'zh-CN' ? `跟随系统（${zh ? '简体中文' : '英语'}）` : `System (${zh ? 'Simplified Chinese' : 'English'})`;
}
