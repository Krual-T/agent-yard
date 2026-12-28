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

export function chatWidthToSlider(value: ChatWidthSetting): number {
  return value === 'full' ? CHAT_WIDTH_FULL_SLIDER : normalizeChatWidth(value) as number;
}

export function sliderToChatWidth(sliderValue: number): ChatWidthSetting {
  if (!Number.isFinite(sliderValue)) return CHAT_WIDTH_DEFAULT;
  if (sliderValue >= CHAT_WIDTH_FULL_SLIDER) return 'full';
  return normalizeChatWidth(sliderValue);
}

export function chatWidthPreviewRatio(value: ChatWidthSetting): number {
  if (value === 'full') return 1;
  const clamped = normalizeChatWidth(value);
  if (clamped === 'full') return 1;
  const progress = (clamped - CHAT_WIDTH_MIN) / (CHAT_WIDTH_MAX - CHAT_WIDTH_MIN);
  return 0.46 + progress * 0.44;
}

export function formatChatWidthLabel(value: ChatWidthSetting): string {
  return value === 'full' ? 'Full width' : `${normalizeChatWidth(value)} px`;
}
