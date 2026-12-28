import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHAT_WIDTH_DEFAULT,
  CHAT_WIDTH_FULL_SLIDER,
  CHAT_WIDTH_MAX,
  CHAT_WIDTH_MIN,
  CHAT_WIDTH_STEP,
  chatWidthPreviewRatio,
  chatWidthToCss,
  chatWidthToSlider,
  formatChatWidthLabel,
  normalizeChatWidth,
  sliderToChatWidth,
} from '../../packages/web-ui/src/platform/chat-width.ts';

test('normalizeChatWidth handles defaults, clamping, full mode, and invalid values', () => {
  assert.equal(normalizeChatWidth(undefined), CHAT_WIDTH_DEFAULT);
  assert.equal(normalizeChatWidth(null), CHAT_WIDTH_DEFAULT);
  assert.equal(normalizeChatWidth(''), CHAT_WIDTH_DEFAULT);
  assert.equal(normalizeChatWidth('not-a-number'), CHAT_WIDTH_DEFAULT);
  assert.equal(normalizeChatWidth(Number.NaN), CHAT_WIDTH_DEFAULT);
  assert.equal(normalizeChatWidth('full'), 'full');
  assert.equal(normalizeChatWidth(300), CHAT_WIDTH_MIN);
  assert.equal(normalizeChatWidth(2400), CHAT_WIDTH_MAX);
  assert.equal(normalizeChatWidth(960.4), 960);
  assert.equal(normalizeChatWidth('1024'), 1024);
});

test('chatWidthToCss maps numeric widths to px and full mode to 100%', () => {
  assert.equal(chatWidthToCss(undefined), '736px');
  assert.equal(chatWidthToCss(960), '960px');
  assert.equal(chatWidthToCss('full'), '100%');
});

test('slider conversion round-trips numeric steps and full-width sentinel', () => {
  assert.equal((CHAT_WIDTH_DEFAULT - CHAT_WIDTH_MIN) % CHAT_WIDTH_STEP, 0);
  assert.equal(chatWidthToSlider(CHAT_WIDTH_DEFAULT), CHAT_WIDTH_DEFAULT);
  assert.equal(chatWidthToSlider('full'), CHAT_WIDTH_FULL_SLIDER);
  assert.equal(sliderToChatWidth(CHAT_WIDTH_MIN), CHAT_WIDTH_MIN);
  assert.equal(sliderToChatWidth(1040), 1040);
  assert.equal(sliderToChatWidth(CHAT_WIDTH_FULL_SLIDER), 'full');
  assert.equal(sliderToChatWidth(CHAT_WIDTH_FULL_SLIDER + 100), 'full');
});

test('chatWidthPreviewRatio increases monotonically and reaches 1 at full width', () => {
  const minRatio = chatWidthPreviewRatio(CHAT_WIDTH_MIN);
  const defaultRatio = chatWidthPreviewRatio(CHAT_WIDTH_DEFAULT);
  const maxRatio = chatWidthPreviewRatio(CHAT_WIDTH_MAX);
  const fullRatio = chatWidthPreviewRatio('full');
  assert.ok(minRatio > 0.4 && minRatio < defaultRatio);
  assert.ok(defaultRatio < maxRatio && maxRatio < fullRatio);
  assert.equal(fullRatio, 1);
});

test('formatChatWidthLabel produces readable labels', () => {
  assert.equal(formatChatWidthLabel(736), '736 px');
  assert.equal(formatChatWidthLabel('full'), 'Full width');
});
