import assert from 'node:assert/strict';
import test from 'node:test';
import { isZipBuffer, extractFontArchive } from '../../packages/host-server/src/features/font-archive.ts';
import { renderAppearanceBootstrap } from '../../packages/host-server/src/features/appearance-bootstrap.ts';
import { zip } from './font-zip.ts';

test('ZIP detection requires a complete local or empty-archive signature', () => {
  for (const bytes of [zip({}), zip({ 'a.ttf': Buffer.of(1) })]) {
    assert.equal(isZipBuffer(bytes.subarray(0, 4)), true);
    assert.equal(isZipBuffer(bytes.subarray(0, 3)), false);
  }
  assert.equal(isZipBuffer(Buffer.from('PK\x01\x02')), false);
  assert.equal(isZipBuffer(Buffer.from('wOF2')), false);
  assert.deepEqual(extractFontArchive(zip({})), { entries: [], sawCollection: false });
});

test('stored and deflated nested entries survive; metadata and documents do not count against limits', () => {
  const fonts = { '包/a.ttf': Buffer.alloc(64, 8), '包/sub/b.otf': Buffer.of(2),
    '包/sub/c.woff': Buffer.of(3), 'd.woff2': Buffer.of(4) };
  const junk = Buffer.alloc(200);
  const archive = zip({ '包/': Buffer.alloc(0), '__MACOSX/a.ttf': junk, '包/__macosx/a.ttf': junk,
    '包/._b.otf': junk, '.hidden/c.woff': junk, '.hidden/d.ttc': junk, 'license.txt': junk, 'doc.md': junk,
    ...fonts }, 'family');
  const result = extractFontArchive(archive, { maxEntries: 4, maxEntryBytes: 64, maxTotalBytes: 67 });
  assert.equal(result.sawCollection, false);
  assert.equal(result.entries.length, 4);
  for (const [name, bytes] of Object.entries(fonts)) {
    assert.deepEqual(result.entries.find((entry: { name: string }) => entry.name === name)?.bytes, bytes);
  }
});

test('collections are reported but not inflated', () => {
  for (const name of ['only.ttc', 'sub/only.otc']) {
    assert.deepEqual(extractFontArchive(zip({ [name]: Buffer.from('ttcf') }), { maxEntryBytes: 1 }),
      { entries: [], sawCollection: true });
  }
});

test('ZIP budgets apply to candidate count, total and actual inflated size even with understated headers', () => {
  const pair = zip({ 'a.ttf': Buffer.alloc(32), 'b.woff2': Buffer.alloc(32) });
  assert.throws(() => extractFontArchive(pair, { maxEntries: 1 }), Error);
  assert.throws(() => extractFontArchive(pair, { maxTotalBytes: 63 }), Error);
  const bomb = zip({ 'a.ttf': Buffer.alloc(4096) });
  assert.throws(() => extractFontArchive(bomb, { maxEntryBytes: 128 }), Error);
  bomb.writeUInt32LE(1, 22);
  bomb.writeUInt32LE(1, bomb.readUInt32LE(bomb.length - 6) + 24);
  assert.throws(() => extractFontArchive(bomb, { maxEntryBytes: 128 }), Error);
});

test('truncated, encrypted, unsupported and out-of-bounds ZIP records fail closed', () => {
  const bytes = zip({ 'a.ttf': Buffer.of(1) });
  assert.throws(() => extractFontArchive(bytes.subarray(0, -8)), Error);
  const central = bytes.readUInt32LE(bytes.length - 6);
  for (const [field, value] of [[6, 0x801], [8, 99]]) {
    const copy = Buffer.from(bytes);
    copy.writeUInt16LE(value, field);
    copy.writeUInt16LE(value, central + field + 2);
    assert.throws(() => extractFontArchive(copy), Error);
  }
  bytes.writeUInt32LE(bytes.length + 1, central + 42);
  assert.throws(() => extractFontArchive(bytes), Error);
});

const formats = { woff2: 'woff2', woff: 'woff', otf: 'opentype', ttf: 'truetype' };
const faces = (Object.keys(formats) as (keyof typeof formats)[]).map((format, index) => ({
  id: String(index).repeat(64), family: `Face ${index}`, format, builtin: false, mono: false,
  style: index ? 'normal' as const : 'italic' as const, weight: index ? 500 : '100 900' as const,
}));

function splitHead(html: string) {
  const style = html.match(/<style data-yard-appearance-bootstrap>([\s\S]*?)<\/style>/);
  const script = html.match(/<script type="application\/json" data-yard-appearance-bootstrap>([\s\S]*?)<\/script>/);
  assert.ok(style && script);
  return { css: style[1], data: JSON.parse(script[1]) };
}

for (const theme of ['light', 'dark', 'system']) {
  test(`bootstrap selects ${theme} palette and clamps first-frame sizes`, () => {
    const { htmlThemeAttribute, headHtml } = renderAppearanceBootstrap({ appearanceTheme: theme,
      sansFontSize: 28, codeFontSize: 7, 'yard-theme-light': { uiFontFamily: 'Day' },
      'yard-theme-dark': { uiFontFamily: 'Night' } }, faces);
    assert.equal(htmlThemeAttribute, theme === 'system' ? '' : ` data-theme="${theme}"`);
    const { css, data } = splitHead(headHtml);
    assert.equal(data.settings.appearanceTheme, theme);
    assert.deepEqual(data.fonts, faces);
    assert.match(css, /--font-ui-size:\s*24px/);
    assert.match(css, /--yard-code-size:\s*10px/);
    const [base, dark] = css.split(/@media\s*\(prefers-color-scheme:\s*dark\)/);
    assert.match(base, theme === 'dark' ? /--font-ui-family:\s*Night\b/ : /--font-ui-family:\s*Day\b/);
    if (theme === 'system') assert.match(dark, /--font-ui-family:\s*Night\b/);
  });
}

test('each face binds its own format, URL, style and static or variable weight', () => {
  const { css } = splitHead(renderAppearanceBootstrap({}, faces).headHtml);
  const rules = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(rules.length, faces.length);
  for (const face of faces) {
    const rule = rules.find(text => text.includes(`/api/fonts/${face.id}`));
    assert.ok(rule);
    assert.match(rule, new RegExp(`font-family:\\s*"${face.family}"`));
    assert.match(rule, new RegExp(`format\\(['"]${formats[face.format]}['"]\\)`));
    assert.match(rule, new RegExp(`font-weight:\\s*${face.weight}\\s*[;}]`));
    assert.match(rule, new RegExp(`font-style:\\s*${face.style}\\s*[;}]`));
    assert.match(rule, /font-display:\s*swap/);
  }
});

test('CSS string and JSON survive quote, backslash and closing tags without injecting markup or invalid URLs', () => {
  const family = 'A"B\\C</style></script><script>alert(1)</script>';
  const { headHtml } = renderAppearanceBootstrap({ appearanceTheme: 'light',
    'yard-theme-light': { uiFontFamily: 'Bad;--injected:1' }, privateKey: 'never-serialize' },
    [{ ...faces[0], family }, { ...faces[1], id: 'invalid-id' }]);
  assert.equal(headHtml.match(/<\/style>/gi)?.length, 1);
  assert.equal(headHtml.match(/<\/?script\b/gi)?.length, 2);
  assert.ok(!headHtml.includes('never-serialize'));
  const { css, data } = splitHead(headHtml);
  assert.equal(data.fonts.find((face: { id: string }) => face.id === faces[0].id)?.family, family);
  assert.doesNotMatch(css, /invalid-id|--injected/);
  assert.match(css, /font-family:\s*"A\\(?:"|0*22\s?)B\\(?:\\|0*5c\s?)C/i);
});

test('multi-weight static families declare nearest-neighbor weight ranges so 430 and 550 match OS typography', () => {
  const mk = (idChar: string, family: string, weight: number | `${number} ${number}`, style: 'normal' | 'italic' = 'normal') => ({
    id: idChar.repeat(64), family, format: 'otf' as const, builtin: false, mono: false, style, weight,
  });
  const familyFaces = [
    ...[100, 200, 300, 400, 500, 600].map((w, i) => mk(String(i + 1), 'PingFang SC', w)),
    mk('a', 'Inter', 400), mk('b', 'Inter', 700),
    mk('c', 'Single Only', 400),
    mk('d', 'PingFang SC', 400, 'italic'), mk('e', 'PingFang SC', 600, 'italic'),
    mk('f', 'Var Family', '100 900'),
  ];
  const { css } = splitHead(renderAppearanceBootstrap({}, familyFaces).headHtml);
  const weightOf = (idChar: string) => {
    const id = idChar.repeat(64);
    const rule = (css.match(/@font-face\s*\{[^}]*\}/g) ?? []).find(r => r.includes(`/api/fonts/${id}`));
    assert.ok(rule, `missing rule for ${idChar}`);
    return rule.match(/font-weight:\s*([^;}]+)/)?.[1]?.trim();
  };
  assert.equal(weightOf('1'), '100 150');
  assert.equal(weightOf('2'), '151 250');
  assert.equal(weightOf('3'), '251 350');
  assert.equal(weightOf('4'), '351 450'); // keeps 430 body copy on Regular (400) instead of snapping up to 500
  assert.equal(weightOf('5'), '451 550'); // keeps 500 and 550 sidebar labels on Medium (500) instead of 600
  assert.equal(weightOf('6'), '551 600');
  assert.equal(weightOf('a'), '400 450');
  assert.equal(weightOf('b'), '651 700');
  assert.equal(weightOf('c'), '400');     // single-weight static font stays point weight so synthetic bold still triggers
  assert.equal(weightOf('d'), '400 450'); // italic axis is grouped independently from normal
  assert.equal(weightOf('e'), '551 600');
  assert.equal(weightOf('f'), '100 900');
});
