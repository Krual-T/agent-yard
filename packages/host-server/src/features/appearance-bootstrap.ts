import { appearanceVariables, resolvedFaceWeights, type ThemeVariant } from '@agent-yard/protocol';
import type { FontFaceDescriptor } from './fonts.ts';

const formats = { woff2: 'woff2', woff: 'woff', otf: 'opentype', ttf: 'truetype' };
function faceRule(face: FontFaceDescriptor, weight: string) {
  if (!/^[a-f0-9]{64}$/.test(face.id) || !Object.hasOwn(formats, face.format) ||
      !/^\d{1,4}( \d{1,4})?$/.test(weight) || !['normal', 'italic'].includes(face.style)) return '';
  const family = face.family.replace(/["\\<>\x00-\x1f]/g, char => '\\' + char.charCodeAt(0).toString(16) + ' ');
  return `@font-face { font-family: "${family}"; src: url('/api/fonts/${face.id}') format('${formats[face.format]}'); ` +
    `font-style: ${face.style}; font-weight: ${weight}; font-display: swap; }`;
}

function rootRule(variant: ThemeVariant, settings: Record<string, unknown>) {
  const variables = appearanceVariables(variant, settings);
  const declarations = Object.entries(variables).filter(([, value]) => value).map(([key, value]) => `${key}: ${value};`);
  if (variables['--yard-custom-background']) declarations.push('background: var(--yard-custom-background);');
  if (variables['--yard-custom-foreground']) declarations.push('color: var(--yard-custom-foreground);');
  // applyAppearance sets data-reduced-motion synchronously. Leave only the font faces active after takeover.
  return `:root:not([data-reduced-motion]) { color-scheme: ${variant}; ${declarations.join(' ')} }`;
}

export function renderAppearanceBootstrap(settings: Record<string, unknown>, faces: readonly FontFaceDescriptor[]) {
  const theme = settings.appearanceTheme;
  const explicit = theme === 'light' || theme === 'dark';
  const rules = explicit ? rootRule(theme, settings) :
    `@media not all and (prefers-color-scheme: dark) { ${rootRule('light', settings)} }` +
    `@media (prefers-color-scheme: dark) { ${rootRule('dark', settings)} }`;
  const weights = resolvedFaceWeights(faces);
  const keys = ['appearanceTheme', 'yard-theme-light', 'yard-theme-dark', 'sansFontSize', 'codeFontSize', 'chatWidth', 'reduced-motion-preference'];
  const payload = JSON.stringify({ settings: Object.fromEntries(keys.map(key => [key, settings[key]])), fonts: faces })
    .replaceAll('<', '\\u003c');
  return {
    htmlThemeAttribute: explicit ? ` data-theme="${theme}"` : '',
    headHtml: `<style data-yard-appearance-bootstrap>${faces.map(face => faceRule(face, weights.get(face.id) ?? String(face.weight))).join('')}${rules}</style>` +
      `<script type="application/json" data-yard-appearance-bootstrap>${payload}</script>`,
  };
}
