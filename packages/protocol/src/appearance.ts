export type FontWeightValue = number | `${number} ${number}`;
export type FontFormat = 'woff2' | 'woff' | 'otf' | 'ttf';
export interface FontFaceDescriptor {
  id: string;
  family: string;
  weight: FontWeightValue;
  style: 'normal' | 'italic';
  mono: boolean;
  format: FontFormat;
  builtin: boolean;
}

// Map multi-weight static families to nearest-neighbor CSS weight ranges (bounded to ±50)
// so fractional UI weights like 430 and 550 match OS font selection instead of CSS upward snapping.
export function resolvedFaceWeights(faces: readonly FontFaceDescriptor[]): Map<string, string> {
  const groups = new Map<string, FontFaceDescriptor[]>();
  for (const face of faces) {
    const key = `${face.family}\0${face.style}`;
    let list = groups.get(key);
    if (!list) { list = []; groups.set(key, list); }
    list.push(face);
  }
  const resolved = new Map<string, string>();
  for (const group of groups.values()) {
    if (group.some(face => typeof face.weight !== 'number')) {
      for (const face of group) resolved.set(face.id, String(face.weight));
      continue;
    }
    const weights = [...new Set(group.map(face => face.weight as number))].sort((a, b) => a - b);
    if (weights.length < 2) {
      for (const face of group) resolved.set(face.id, String(face.weight));
      continue;
    }
    const ranges = new Map<number, string>();
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      const low = i === 0 ? w : Math.max(Math.floor((weights[i - 1] + w) / 2) + 1, w - 49);
      const high = i === weights.length - 1 ? w : Math.min(Math.floor((w + weights[i + 1]) / 2), w + 50);
      ranges.set(w, low < high ? `${low} ${high}` : String(w));
    }
    for (const face of group) resolved.set(face.id, ranges.get(face.weight as number) ?? String(face.weight));
  }
  return resolved;
}

export const CHAT_WIDTH_MIN = 560;
export const CHAT_WIDTH_MAX = 1440;
export const CHAT_WIDTH_STEP = 16;
export const CHAT_WIDTH_DEFAULT = 736;
export const CHAT_WIDTH_FULL_SLIDER = CHAT_WIDTH_MAX + CHAT_WIDTH_STEP;

export type ChatWidthSetting = number | 'full';

export function normalizeChatWidth(value: unknown): ChatWidthSetting {
  if (value === 'full') return 'full';
  const numeric = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(numeric)) return CHAT_WIDTH_DEFAULT;
  return Math.min(CHAT_WIDTH_MAX, Math.max(CHAT_WIDTH_MIN, Math.round(numeric)));
}

export function chatWidthToCss(value: unknown): string {
  const normalized = normalizeChatWidth(value);
  return normalized === 'full' ? '100%' : `${normalized}px`;
}

export type ThemeVariant = 'light' | 'dark';
export type ThemePalette = { accent: string; background: string; foreground: string; uiFontFamily: string; codeFontFamily: string };
export const defaultTheme: Record<ThemeVariant, ThemePalette> = {
  light: { accent: '#339cff', background: '#ffffff', foreground: '#1a1c1f', uiFontFamily: '', codeFontFamily: '' },
  dark: { accent: '#339cff', background: '#181818', foreground: '#ffffff', uiFontFamily: '', codeFontFamily: '' },
};
export const themeSetting = (theme: ThemeVariant) => 'yard-theme-' + theme;
export function fontFamilyValue(value: unknown) {
  if (typeof value !== 'string') return '';
  const font = value.trim();
  if (!font || font.length > 240) return '';
  const valid = font.split(',').every(token => {
    const name = token.trim();
    if (/^(?:"[\p{L}\p{M}\p{N} ._+-]+"|'[\p{L}\p{M}\p{N} ._+-]+')$/u.test(name)) return true;
    return name.split(/ +/).every(word => /^(?:-?[_\p{L}]|--)[\p{L}\p{M}\p{N}_-]*$/u.test(word)
      && !/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(word));
  });
  return valid ? font : '';
}
export function themePalette(theme: ThemeVariant, value: Partial<ThemePalette> | null | undefined): ThemePalette {
  const base = defaultTheme[theme];
  const color = (name: 'accent' | 'background' | 'foreground') => {
    const hex = value?.[name];
    return typeof hex === 'string' && /^#[\da-f]{6}$/i.test(hex) ? hex.toLowerCase() : base[name];
  };
  return { accent: color('accent'), background: color('background'), foreground: color('foreground'),
    uiFontFamily: fontFamilyValue(value?.uiFontFamily), codeFontFamily: fontFamilyValue(value?.codeFontFamily) };
}

// The first HTML paint and subsequent preference updates must use the same defaults.
export function appearanceVariables(variant: ThemeVariant, settings: Record<string, unknown>) {
  const palette = themePalette(variant, settings[themeSetting(variant)] as Partial<ThemePalette>);
  const base = defaultTheme[variant];
  const size = Math.min(24, Math.max(11, Number(settings.sansFontSize) || 14));
  const codeSize = Math.min(24, Math.max(10, Number(settings.codeFontSize) || 12));
  return {
    '--app-color-text-accent': palette.accent,
    '--yard-custom-background': palette.background !== base.background ? palette.background : '',
    '--yard-custom-foreground': palette.foreground !== base.foreground ? palette.foreground : '',
    '--yard-custom-accent': palette.accent !== base.accent ? palette.accent : '',
    '--font-ui-family': palette.uiFontFamily && palette.uiFontFamily + ', var(--font-sans-default)',
    '--font-code-family': palette.codeFontFamily && palette.codeFontFamily + ', var(--font-mono-default)',
    '--font-mono-family': palette.codeFontFamily && 'var(--font-code-family)',
    '--font-ui-size': size + 'px', '--text-base': size + 'px', '--text-sm': size - 1 + 'px',
    '--yard-code-size': codeSize + 'px', '--yard-chat-width': chatWidthToCss(settings.chatWidth),
  };
}
