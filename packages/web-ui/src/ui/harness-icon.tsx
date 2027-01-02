import { getAcpDialect, type AcpDialectIcon } from '@agent-yard/agent-core';
import { Bot } from 'lucide-react';
import { memo } from 'react';

const CODEX_CLOUD_OUTLINE_PATH =
  'M8.495 1.663a5.467 5.467 0 0 1 2.728 -0.372c1.194 0.137 2.258 0.645 3.192 1.522a0.105 0.105 0 0 0 0.096 0.026' +
  'c1.261 -0.310 2.473 -0.201 3.637 0.328l0.056 0.027l0.138 0.068c1.215 0.630 2.087 1.585 2.613 2.864' +
  'c0.249 0.608 0.374 1.243 0.377 1.904a5.064 5.064 0 0 1 -0.161 1.461a0.150 0.150 0 0 0 0.036 0.139' +
  'a5.357 5.357 0 0 1 1.413 2.589c0.345 1.702 -0.009 3.237 -1.059 4.603l-0.163 0.197a5.430 5.430 0 0 1 -2.627 1.658' +
  'a0.145 0.145 0 0 0 -0.097 0.091c-0.228 0.659 -0.458 1.221 -0.884 1.784c-1.074 1.417 -2.653 2.205 -4.431 2.195' +
  'c-1.418 -0.007 -2.674 -0.526 -3.770 -1.555a0.130 0.130 0 0 0 -0.125 -0.029c-0.464 0.150 -0.931 0.171 -1.436 0.166' +
  'a5.305 5.305 0 0 1 -2.324 -0.557a5.425 5.425 0 0 1 -1.922 -1.595c-0.182 -0.241 -0.362 -0.467 -0.493 -0.735' +
  'a6.931 6.931 0 0 1 -0.443 -1.149a5.472 5.472 0 0 1 -0.015 -2.744a0.149 0.149 0 0 0 0.007 -0.066' +
  'a0.103 0.103 0 0 0 -0.033 -0.057a5.336 5.336 0 0 1 -1.236 -1.972a4.653 4.653 0 0 1 -0.298 -1.423' +
  'a6.193 6.193 0 0 1 0.168 -1.909c0.403 -1.329 1.172 -2.371 2.308 -3.128c0.253 -0.168 0.493 -0.299 0.718 -0.392' +
  'c0.256 -0.107 0.513 -0.197 0.771 -0.272a0.116 0.116 0 0 0 0.078 -0.078A5.387 5.387 0 0 1 6.300 3.322' +
  'C6.909 2.565 7.641 2.011 8.495 1.663Z';

const CODEX_PROMPT_CHEVRON_PATH = 'M7.209 9.179l1.701 2.910-1.701 2.866';
const CODEX_PROMPT_UNDERSCORE_PATH = 'M12.537 14.955h4.299';

const CODEX_GLYPH: AcpDialectIcon = {
  id: 'codex',
  viewBox: '0 0 24 24',
  paths: [
    CODEX_CLOUD_OUTLINE_PATH,
    CODEX_PROMPT_CHEVRON_PATH,
    CODEX_PROMPT_UNDERSCORE_PATH,
  ],
};

export function resolveHarnessGlyph(harnessId?: string | null): AcpDialectIcon | null {
  const normalized = harnessId?.trim().toLowerCase() ?? '';
  if (!normalized) return null;
  if (normalized === 'codex') return CODEX_GLYPH;
  return getAcpDialect(normalized).icon ?? null;
}

export const HarnessIcon = memo(function HarnessIcon({
  harnessId,
  size = 15,
  className,
}: {
  harnessId?: string | null;
  size?: number;
  className?: string;
}) {
  const glyph = resolveHarnessGlyph(harnessId);
  if (glyph) {
    return (
      <svg
        data-harness-icon={glyph.id}
        width={size}
        height={size}
        viewBox={glyph.viewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
        focusable="false"
      >
        {glyph.paths.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </svg>
    );
  }
  return (
    <Bot
      data-harness-icon="generic"
      size={size}
      strokeWidth={1.75}
      className={className}
      aria-hidden="true"
      focusable="false"
    />
  );
});
