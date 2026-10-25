// Fence names and aliases follow Codex App's chat code viewer.
const groups = [
  ['cpp', 'Arduino', 'arduino ino'], ['bash', 'Bash', 'bash sh'], ['zsh', 'Zsh', 'zsh'],
  ['c', 'C', 'c h'], ['cpp', 'C++', 'cpp c++ cc cxx h++ hh hpp hxx'], ['csharp', 'C#', 'csharp c# cs'],
  ['css', 'CSS', 'css'], [null, 'Diff', 'diff patch'], ['go', 'Go', 'go golang'],
  [null, 'GraphQL', 'graphql gql'], [null, 'INI', 'ini'], [null, 'TOML', 'toml'],
  ['java', 'Java', 'java'], ['html', 'JSP', 'jsp'], ['javascript', 'JavaScript', 'javascript js jsx mjs cjs'],
  ['json', 'JSON', 'json jsonc'], ['kotlin', 'Kotlin', 'kotlin kt kts'],
  [null, 'LaTeX', 'latex'], [null, 'TeX', 'tex'], ['css', 'Less', 'less'], ['lua', 'Lua', 'lua pluto'],
  [null, 'Makefile', 'makefile mak make mk'], [null, 'Markdown', 'markdown md mkd mkdown'],
  [null, 'Mathematica', 'mathematica mma'], [null, 'Wolfram Language', 'wl wolfram'], [null, 'MATLAB', 'matlab'],
  [null, 'Mermaid', 'mermaid'], [null, 'Nginx', 'nginx nginxconf'],
  ['objectivec', 'Objective-C', 'objectivec mm obj-c objc'], ['objectivec', 'Objective-C++', 'obj-c++ objective-c++'],
  ['perl', 'Perl', 'perl pl pm'], ['sql', 'PostgreSQL', 'pgsql postgres postgresql'], ['php', 'PHP', 'php php-template'],
  [null, 'Plain text', 'plaintext text txt'], ['powershell', 'PowerShell', 'powershell ps ps1 pwsh'],
  ['python', 'Python', 'python py ipython gyp'], ['typescript', 'Recharts', 'recharts'],
  ['python', 'Python REPL', 'python-repl pycon'], ['r', 'R', 'r'], ['ruby', 'Ruby', 'ruby rb irb gemspec podspec thor'],
  ['rust', 'Rust', 'rust rs'], ['css', 'SCSS', 'scss'], ['bash', 'Shell', 'shell console shellsession'],
  ['sql', 'SQL', 'sql'], ['swift', 'Swift', 'swift'], ['javascript', 'Three.js', 'threejs'],
  ['typescript', 'TypeScript', 'typescript ts tsx cts mts'], [null, 'Vega', 'vega'], [null, 'Vega-Lite', 'vega-lite vegalite'],
  ['vb', 'VB.NET', 'vbnet'], ['vb', 'VB', 'vb'], [null, 'WebAssembly', 'wasm'],
  ['xml', 'XML', 'xml atom rss svg plist wsf xjb xsd xsl'], ['html', 'HTML', 'html'], ['html', 'XHTML', 'xhtml'],
  ['yaml', 'YAML', 'yaml yml'],
];
const aliases = new Map(groups.flatMap(([language, label, names]) => names.split(' ').map(name => [name, { language, label }])));
const extraLanguages = new Set(['vue', 'haskell', 'dart', 'scala', 'commonlisp', 'clojure', 'ocaml', 'verilog', 'dockerfile']);

export function codeLanguage(info = '') {
  const name = info.trim().split(/\s+/)[0].toLowerCase();
  return aliases.get(name) || { language: extraLanguages.has(name) ? name : null, label: name || '代码' };
}
