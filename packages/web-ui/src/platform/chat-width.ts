import { CHAT_WIDTH_DEFAULT, CHAT_WIDTH_MIN, CHAT_WIDTH_MAX, CHAT_WIDTH_FULL_SLIDER, normalizeChatWidth, type ChatWidthSetting } from '@agent-yard/protocol';
export { CHAT_WIDTH_MIN, CHAT_WIDTH_MAX, CHAT_WIDTH_STEP, CHAT_WIDTH_DEFAULT, CHAT_WIDTH_FULL_SLIDER, normalizeChatWidth, chatWidthToCss, type ChatWidthSetting } from '@agent-yard/protocol';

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
