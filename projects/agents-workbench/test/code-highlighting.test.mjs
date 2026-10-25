import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { codeLanguage } from '../public/code-languages.mjs';
import { createCodeHighlight } from '../public/code-highlighting.mjs';
import * as engine from '../public/vendor/code-highlighting/highlight.mjs';

test('chat fence aliases select the native parser and human-readable language label', () => {
  for (const [info, language, label] of [
    ['JS extra', 'javascript', 'JavaScript'], ['  TsX  ', 'typescript', 'TypeScript'], ['py', 'python', 'Python'],
    ['sh', 'bash', 'Bash'], ['shell', 'bash', 'Shell'], ['yml', 'yaml', 'YAML'], ['rs', 'rust', 'Rust'],
    ['c#', 'csharp', 'C#'], ['postgres', 'sql', 'PostgreSQL'], ['svg', 'xml', 'XML'], ['text', null, 'Plain text'],
    ['diff', null, 'Diff'], ['markdown', null, 'Markdown'], ['', null, '代码'], ['unknown', null, 'unknown'],
  ]) assert.deepEqual(codeLanguage(info), { language, label }, info);
});

test('every native chat parser loads from the generated browser resources and preserves the full code', async () => {
  for (const language of ['bash', 'zsh', 'swift', 'css', 'html', 'javascript', 'typescript', 'json', 'python', 'sql', 'go',
    'yaml', 'java', 'rust', 'cpp', 'php', 'xml', 'vue', 'ruby', 'haskell', 'kotlin', 'csharp', 'vb', 'c', 'objectivec',
    'r', 'lua', 'dart', 'scala', 'perl', 'commonlisp', 'clojure', 'ocaml', 'powershell', 'verilog', 'dockerfile']) {
    const parser = await engine.loadCodeLanguage(language);
    assert.equal(typeof parser?.parse, 'function', language);
    const code = 'const text = "中文 👋 <script> &";\n\t// intact\n';
    assert.equal(engine.highlightCode(code, parser).map(segment => segment.text).join(''), code, language);
  }
  assert.equal(await engine.loadCodeLanguage('unknown'), null);
});

test('actual language grammars apply the Codex token categories without changing source text', async () => {
  for (const [language, code, tokens] of [
    ['javascript', 'const value = "你好"; // remark\n', { 'syntax-keyword': 'const', 'syntax-variable': 'value', 'syntax-string': '"你好"', 'syntax-comment': '// remark' }],
    ['python', 'def greet(name):\n    return "你好"\n', { 'syntax-keyword': 'def', 'syntax-variable': 'greet', 'syntax-string': '"你好"' }],
    ['json', '{"ready": true, "count": 42}', { 'syntax-literal': 'true' }],
    ['html', '<div title="hello">正文</div>', { 'syntax-name': '<', 'syntax-attribute': 'title', 'syntax-string': '"hello"' }],
  ]) {
    const segments = engine.highlightCode(code, await engine.loadCodeLanguage(language));
    assert.equal(segments.map(segment => segment.text).join(''), code);
    for (const [category, text] of Object.entries(tokens)) assert.ok(segments.some(segment => segment.className === category && segment.text.includes(text)), `${language}: ${category}`);
  }
});

test('streaming code appears immediately and highlights on the native 500ms cadence', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const view = createCodeHighlight({ load: async () => engine }); t.after(view.dispose);
  view.update('const n = 1;', 'js', true); await settle();
  const first = view.getSnapshot();
  assert.equal(first.code, 'const n = 1;');
  assert.ok(first.segments.some(segment => segment.className === 'syntax-keyword'));
  view.update('const n = 1;\nconsole.log(n);', 'js', true);
  assert.equal(view.getSnapshot(), first);
  t.mock.timers.tick(499); assert.equal(view.getSnapshot(), first);
  t.mock.timers.tick(1); assert.equal(view.getSnapshot().code, 'const n = 1;\nconsole.log(n);');
  assert.equal(view.getSnapshot().segments.map(segment => segment.text).join(''), view.getSnapshot().code);
});

test('turn completion, stopping and non-prefix rewrites flush the current code without waiting', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const view = createCodeHighlight({ load: async () => engine }); t.after(view.dispose);
  view.update('const value = "open', 'js', true); await settle();
  view.update('const value = "opened";', 'js', true);
  assert.equal(view.getSnapshot().code, 'const value = "open');
  view.update('const value = "opened";', 'js', false);
  assert.equal(view.getSnapshot().code, 'const value = "opened";');
  view.update('return 42;', 'js', true);
  assert.equal(view.getSnapshot().code, 'return 42;');
  const latest = view.getSnapshot(); t.mock.timers.tick(1000); assert.equal(view.getSnapshot(), latest);
});

test('language changes and disposal prevent old asynchronous results from painting the new view', async t => {
  const pending = new Map();
  const fake = { ...engine, loadCodeLanguage: name => new Promise(resolve => pending.set(name, resolve)) };
  const view = createCodeHighlight({ load: async () => fake }); t.after(view.dispose);
  view.update('const value = 1;', 'js', true); await settle();
  view.update('return "python"', 'py', true); await settle();
  pending.get('javascript')(await engine.loadCodeLanguage('javascript')); await settle();
  assert.deepEqual(view.getSnapshot().segments, [{ className: null, text: 'return "python"' }]);
  pending.get('python')(await engine.loadCodeLanguage('python')); await settle();
  assert.ok(view.getSnapshot().segments.some(segment => segment.className === 'syntax-keyword'));
  view.update('let stopped = true;', 'ts', true); await settle();
  const stopped = view.getSnapshot(); view.dispose();
  pending.get('typescript')(await engine.loadCodeLanguage('typescript')); await settle();
  assert.equal(view.getSnapshot(), stopped);
});

test('unavailable grammars preserve readable source, and the native large-code limit releases token spans', async t => {
  let imports = 0;
  const view = createCodeHighlight({ load: async () => { imports++; throw Error('offline'); } }); t.after(view.dispose);
  view.update('<script>literal code</script>', 'text', false);
  assert.equal(imports, 0); assert.equal(view.getSnapshot().segments[0].text, '<script>literal code</script>');
  view.update('const n = 1;', 'js', false); await settle();
  assert.deepEqual(view.getSnapshot().segments, [{ className: null, text: 'const n = 1;' }]);
  const large = createCodeHighlight({ load: async () => engine }); t.after(large.dispose);
  large.update('x'.repeat(65_536), 'js', false); await settle();
  assert.ok(large.getSnapshot().segments.some(segment => segment.className));
  large.update('x'.repeat(65_537), 'js', true);
  assert.deepEqual(large.getSnapshot().segments, [{ className: null, text: 'x'.repeat(65_537) }]);
});

test('token limits retain all source text in both full parses and streamed suffix updates', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const code = 'x;'.repeat(6000), parser = await engine.loadCodeLanguage('javascript');
  assert.deepEqual(engine.highlightCode(code, parser), [{ className: null, text: code }]);
  const view = createCodeHighlight({ load: async () => engine }); t.after(view.dispose);
  view.update('x;'.repeat(4000), 'js', true); await settle();
  view.update(code, 'js', true); t.mock.timers.tick(500);
  assert.deepEqual(view.getSnapshot().segments, [{ className: null, text: code }]);
});
