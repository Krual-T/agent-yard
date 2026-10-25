import { tags, tagHighlighter, highlightTree } from '@lezer/highlight';
import { StreamLanguage } from '@codemirror/language';

// Same token categories as the Codex chat viewer; CSS selects the current theme.
const style = tagHighlighter([
  { tag: tags.comment, class: 'syntax-comment' },
  { tag: tags.meta, class: 'syntax-name' },
  { tag: [tags.keyword, tags.definitionKeyword, tags.modifier, tags.operator], class: 'syntax-keyword' },
  { tag: [tags.heading, tags.contentSeparator, tags.attributeName], class: 'syntax-attribute' },
  { tag: tags.deleted, class: 'syntax-error' },
  { tag: [tags.bool, tags.null, tags.atom, tags.self, tags.number], class: 'syntax-literal' },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], class: 'syntax-string' },
  { tag: [tags.standard(tags.variableName), tags.standard(tags.propertyName), tags.className], class: 'syntax-literal' },
  { tag: [tags.variableName, tags.special(tags.variableName), tags.typeName, tags.function(tags.variableName), tags.definition(tags.variableName)], class: 'syntax-variable' },
  { tag: [tags.labelName, tags.tagName, tags.definition(tags.tagName), tags.angleBracket], class: 'syntax-name' },
  { tag: [tags.link, tags.url], class: 'syntax-name syntax-underline' },
  { tag: [tags.invalid, tags.escape], class: 'syntax-error syntax-underline' },
]);
const stream = parser => StreamLanguage.define(parser).parser;
const shell = () => import('@codemirror/legacy-modes/mode/shell').then(m => stream(m.shell));
const loaders = {
  bash: shell, zsh: shell,
  swift: () => import('@codemirror/legacy-modes/mode/swift').then(m => stream(m.swift)),
  css: () => import('@codemirror/lang-css').then(m => m.css().language.parser),
  html: () => import('@codemirror/lang-html').then(m => m.html().language.parser),
  javascript: () => import('@codemirror/lang-javascript').then(m => m.javascript({ jsx: true }).language.parser),
  typescript: () => import('@codemirror/lang-javascript').then(m => m.javascript({ jsx: true, typescript: true }).language.parser),
  json: () => import('@codemirror/lang-json').then(m => m.json().language.parser),
  python: () => import('@codemirror/lang-python').then(m => m.python().language.parser),
  sql: () => import('@codemirror/lang-sql').then(m => m.sql().language.parser),
  go: () => import('@codemirror/lang-go').then(m => m.go().language.parser),
  yaml: () => import('@codemirror/lang-yaml').then(m => m.yaml().language.parser),
  java: () => import('@codemirror/lang-java').then(m => m.java().language.parser),
  rust: () => import('@codemirror/lang-rust').then(m => m.rust().language.parser),
  cpp: () => import('@codemirror/lang-cpp').then(m => m.cpp().language.parser),
  php: () => import('@codemirror/lang-php').then(m => m.php().language.parser),
  xml: () => import('@codemirror/lang-xml').then(m => m.xml().language.parser),
  vue: () => import('@codemirror/lang-vue').then(m => m.vue().language.parser),
  ruby: () => import('@codemirror/legacy-modes/mode/ruby').then(m => stream(m.ruby)),
  haskell: () => import('@codemirror/legacy-modes/mode/haskell').then(m => stream(m.haskell)),
  kotlin: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.kotlin)),
  csharp: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.csharp)),
  vb: () => import('@codemirror/legacy-modes/mode/vb').then(m => stream(m.vb)),
  c: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.c)),
  objectivec: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.objectiveC)),
  r: () => import('@codemirror/legacy-modes/mode/r').then(m => stream(m.r)),
  lua: () => import('@codemirror/legacy-modes/mode/lua').then(m => stream(m.lua)),
  dart: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.dart)),
  scala: () => import('@codemirror/legacy-modes/mode/clike').then(m => stream(m.scala)),
  perl: () => import('@codemirror/legacy-modes/mode/perl').then(m => stream(m.perl)),
  commonlisp: () => import('@codemirror/legacy-modes/mode/commonlisp').then(m => stream(m.commonLisp)),
  clojure: () => import('@codemirror/legacy-modes/mode/clojure').then(m => stream(m.clojure)),
  ocaml: () => import('@codemirror/legacy-modes/mode/mllike').then(m => stream(m.oCaml)),
  powershell: () => import('@codemirror/legacy-modes/mode/powershell').then(m => stream(m.powerShell)),
  verilog: () => import('@codemirror/legacy-modes/mode/verilog').then(m => stream(m.verilog)),
  dockerfile: () => import('@codemirror/legacy-modes/mode/dockerfile').then(m => stream(m.dockerFile)),
};
const loaded = new Map();
export function loadCodeLanguage(language) {
  if (!Object.hasOwn(loaders, language)) return Promise.resolve(null);
  if (!loaded.has(language)) {
    const loading = loaders[language]().catch(() => { loaded.delete(language); return null; });
    loaded.set(language, loading);
  }
  return loaded.get(language);
}

export function appendSegment(segments, className, text) {
  if (!text) return;
  const last = segments.at(-1);
  if (last?.className === className) last.text += text;
  else segments.push({ className, text });
}

export function highlightCode(code, parser, from = 0) {
  const segments = [], tree = parser.parse(code);
  let cursor = from;
  highlightTree(tree, style, (start, end, className) => {
    if (segments.length > 10_000) return;
    if (start > cursor) appendSegment(segments, null, code.slice(cursor, start));
    if (end > start) appendSegment(segments, className, code.slice(start, end));
    cursor = end;
  }, from, code.length);
  if (cursor < code.length) appendSegment(segments, null, code.slice(cursor));
  return segments.length > 10_000 ? [{ className: null, text: code.slice(from) }] : segments;
}
