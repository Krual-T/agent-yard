export type WorkspaceLocale = 'zh-CN' | 'en-US';
export type LocaleOverride = '' | 'zh-CN' | 'en-US';

export interface ResolveWorkspaceLocaleInput {
  override?: unknown;
  browserLocale?: unknown;
  acceptLanguage?: string | readonly string[] | undefined;
  htmlLang?: unknown;
  fallback?: WorkspaceLocale;
}

function canonical(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return;
  try { return Intl.getCanonicalLocales(value.trim().replaceAll('_', '-'))[0]; }
  catch { return undefined; }
}

export function matchSupportedLocale(value: unknown): WorkspaceLocale | undefined {
  const language = canonical(value)?.split('-')[0];
  return language === 'zh' ? 'zh-CN' : language === 'en' ? 'en-US' : undefined;
}

type Header = ResolveWorkspaceLocaleInput['acceptLanguage'];
function languages(header: Header) {
  return (typeof header === 'string' ? header : header?.join(',') ?? '').split(',').flatMap(entry => {
    const [tag, ...params] = entry.split(';');
    const locale = canonical(tag);
    const weight = params.find(part => /^\s*q\s*=/i.test(part));
    const q = weight ? Number(weight.split('=')[1]) : 1;
    return locale && q > 0 && q <= 1 ? [{ locale, q }] : [];
  }).sort((a, b) => b.q - a.q);
}

export function parseAcceptLanguageLocale(header: Header): WorkspaceLocale | undefined {
  for (const { locale } of languages(header)) {
    const supported = matchSupportedLocale(locale);
    if (supported) return supported;
  }
}

export function resolveWorkspaceLocale(input: ResolveWorkspaceLocaleInput = {}): WorkspaceLocale {
  for (const tag of [input.override, input.browserLocale]) {
    if (canonical(tag)) return matchSupportedLocale(tag) ?? 'en-US';
  }
  return parseAcceptLanguageLocale(input.acceptLanguage) ?? (languages(input.acceptLanguage).length ? 'en-US' :
    matchSupportedLocale(input.htmlLang) ?? input.fallback ?? 'zh-CN');
}

const dates = new Map<WorkspaceLocale, Intl.DateTimeFormat>();
export function formatLocalizedTurnDateTime(seconds: number, locale: WorkspaceLocale): string {
  if (!Number.isFinite(seconds) || Math.abs(seconds) > 8.64e12) return '';
  let date = dates.get(locale);
  if (!date) {
    date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' });
    dates.set(locale, date);
  }
  return date.format(seconds * 1000);
}
