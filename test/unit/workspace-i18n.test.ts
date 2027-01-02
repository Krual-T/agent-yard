import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatLocalizedTurnDateTime, matchSupportedLocale, parseAcceptLanguageLocale, resolveWorkspaceLocale,
} from '@agent-yard/protocol';

test('locale matching only recognizes supported language families', () => {
  for (const tag of ['zh', 'zh-CN', 'zh-HK', 'zh-TW']) assert.equal(matchSupportedLocale(tag), 'zh-CN', tag);
  for (const tag of ['en', 'en-US', 'en-GB']) assert.equal(matchSupportedLocale(tag), 'en-US', tag);
  for (const value of [undefined, null, 42, '', '   ', '???', 'zh-?', 'en--US', 'fr-FR']) {
    assert.equal(matchSupportedLocale(value), undefined, String(value));
  }
});

test('Accept-Language ranks supported tags across header lines and preserves ties', () => {
  for (const header of [undefined, '', '  ', '???', 'ja,fr;q=0.8', []]) {
    assert.equal(parseAcceptLanguageLocale(header), undefined, String(header));
  }
  assert.equal(parseAcceptLanguageLocale('en;q=0.2, zh-TW;q=0.9, en-GB;q=0.6'), 'zh-CN');
  assert.equal(parseAcceptLanguageLocale(['zh-HK;q=0.3', 'fr, en-GB;q=0.8']), 'en-US');
  assert.equal(parseAcceptLanguageLocale('fr, zh;q=0.5'), 'zh-CN');
  assert.equal(parseAcceptLanguageLocale('zh;q=0.9, en-US'), 'en-US');
  assert.equal(parseAcceptLanguageLocale('zh;q=0.7,en;q=0.7'), 'zh-CN');
  assert.equal(parseAcceptLanguageLocale('en;q=0.7,zh;q=0.7'), 'en-US');
});

test('workspace locale resolves override, browser, HTTP, HTML and fallback in order', () => {
  assert.equal(resolveWorkspaceLocale(), 'zh-CN');
  const cases: [NonNullable<Parameters<typeof resolveWorkspaceLocale>[0]>, string][] = [
    [{}, 'zh-CN'],
    [{ override: '???' }, 'zh-CN'],
    [{ acceptLanguage: '???' }, 'zh-CN'],
    [{ browserLocale: '???', htmlLang: 'zh-CN', fallback: 'en-US' }, 'zh-CN'],
    [{ override: 'en-US', browserLocale: 'zh-CN' }, 'en-US'],
    [{ override: 'zh-CN', browserLocale: 'en-US' }, 'zh-CN'],
    [{ override: 'fr-FR', browserLocale: 'zh-CN' }, 'en-US'],
    [{ override: '', browserLocale: 'en-US', htmlLang: 'zh-CN' }, 'en-US'],
    [{ override: '', browserLocale: 'zh-HK' }, 'zh-CN'],
    [{ override: '???', browserLocale: 'zh-TW', acceptLanguage: 'en' }, 'zh-CN'],
    [{ override: '   ', browserLocale: 'ja-JP', acceptLanguage: 'zh' }, 'en-US'],
    [{ override: '', acceptLanguage: 'en-US,en;q=0.9,zh-CN;q=0.8' }, 'en-US'],
    [{ override: '', acceptLanguage: 'fr;q=0.7, zh-TW;q=0.9' }, 'zh-CN'],
    [{ browserLocale: '???', acceptLanguage: 'zh-HK', htmlLang: 'en-US' }, 'zh-CN'],
    [{ browserLocale: '   ', acceptLanguage: 'ja,fr;q=0.8', htmlLang: 'zh' }, 'en-US'],
    [{ override: '   ', acceptLanguage: '' }, 'zh-CN'],
    [{ override: '???', acceptLanguage: '???', htmlLang: 'en-GB' }, 'en-US'],
    [{ acceptLanguage: '  ', htmlLang: 'zh-TW', fallback: 'en-US' }, 'zh-CN'],
    [{ htmlLang: 'fr-FR' }, 'zh-CN'],
    [{ htmlLang: '???', fallback: 'en-US' }, 'en-US'],
  ];
  for (const [input, expected] of cases) assert.equal(resolveWorkspaceLocale(input), expected, JSON.stringify(input));
});

test('turn timestamps switch locale on every call without caching the first language', () => {
  const seconds = new Date(2026, 6, 15, 14, 37).getTime() / 1000;
  const zh = formatLocalizedTurnDateTime(seconds, 'zh-CN');
  const en = formatLocalizedTurnDateTime(seconds, 'en-US');
  assert.match(zh, /2026年\s*0?7月\s*15日.*\d{1,2}:37/);
  assert.doesNotMatch(zh, / at /);
  assert.match(en, /Jul(?:y)?\s+15.*2026.*\d{1,2}:37/);
  assert.equal(formatLocalizedTurnDateTime(seconds, 'zh-CN'), zh);
  assert.equal(formatLocalizedTurnDateTime(seconds, 'en-US'), en);
  for (const locale of ['zh-CN', 'en-US'] as const) {
    for (const invalid of [NaN, Infinity, -Infinity]) assert.equal(formatLocalizedTurnDateTime(invalid, locale), '');
  }
});
