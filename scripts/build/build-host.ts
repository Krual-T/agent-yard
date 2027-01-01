import {createHash} from 'node:crypto';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chmod, copyFile, readdir, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const project = fileURLToPath(new URL('../..', import.meta.url));
const workspaceNodeModules = join(project, 'node_modules');
for (const folder of ['cmaps', 'standard_fonts']) {
  const source = join(workspaceNodeModules, 'pdfjs-dist', folder);
  const destination = join(project, '.local/source-pdf', folder);
  await mkdir(destination, { recursive: true });
  for (const name of await readdir(source)) {
    if (/\.(?:bcmap|pfb|ttf|otf)$/i.test(name)) await copyFile(join(source, name), join(destination, name));
  }
}
const nodeBundle = {
  bundle: true,
  platform: 'node' as const,
  format: 'esm' as const,
  target: 'node24' as const,
  external: ['bufferutil', 'utf-8-validate'],
  banner: {
    js: '#!/usr/bin/env node\nimport { createRequire as __yardCreateRequire } from "node:module"; const require = __yardCreateRequire(import.meta.url);',
  },
  logLevel: 'info' as const,
};
for (const [entry, outfile] of [
  ['packages/host-server/src/server.ts', '.local/host-server.mjs'],
  ['packages/host-server/src/features/automations/automation-recurrence-worker.ts', '.local/automation-recurrence-worker.mjs'],
  ['packages/host-server/src/infrastructure/supervisor.ts', '.local/supervisor.mjs'],
  ['scripts/dev/configure-native-tools.ts', '.local/configure-native-tools.mjs'],
] as const) {
  await build({ absWorkingDir: project, entryPoints: [entry], outfile, ...nodeBundle });
  await chmod(join(project, outfile), 0o755);
}
await build({
  absWorkingDir: project,
  entryPoints: ['packages/host-server/src/features/acp/acp-daemon.ts'],
  outfile: '.local/acp-daemon.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: { js: '#!/usr/bin/env node' },
  logLevel: 'info',
});
const daemon = join(project, '.local/acp-daemon.mjs');
await chmod(daemon, 0o755);
await writeFile(
  join(project, '.local/acp-daemon.sha256'),
  createHash('sha256')
    .update(await readFile(daemon))
    .digest('hex') + '\n',
);

await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules],
  entryPoints: ['packages/web-ui/src/workers/visualization-sandbox.ts'], outfile: '.local/visualization-sandbox.js',
  bundle: true, format: 'iife', target: ['safari17', 'chrome120'], logLevel: 'info',
});
await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules],
  entryPoints: ['packages/web-ui/src/workers/notification-worker.ts'], outfile: '.local/notification-worker.js',
  bundle: true, format: 'iife', target: ['safari17', 'chrome120'], logLevel: 'info',
});
await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules],
  entryPoints: ['packages/host-server/src/tools/yard-mcp-stdio.ts'], outfile: '.local/yard-mcp.mjs',
  bundle: true, platform: 'node', format: 'esm', target: 'node22',
  banner: { js: '#!/usr/bin/env node' }, logLevel: 'info',
});
await chmod(join(project, '.local/yard-mcp.mjs'), 0o755);
await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules],
  entryPoints: ['packages/host-server/src/tools/yard-mcp-http.ts'], outfile: '.local/yard-mcp-http.mjs',
  bundle: true, platform: 'node', format: 'esm', target: 'node22',
  banner: { js: '#!/usr/bin/env node' }, logLevel: 'info',
});
await chmod(join(project, '.local/yard-mcp-http.mjs'), 0o755);
// A downloadable Node companion, containing our compiled TypeScript transport.
// npm installs the same pinned official MCP on the access computer; no Chrome
// executable, custom CDP client, or browser profile is included.
const clientDir = fileURLToPath(new URL('../../.local/chrome-client/', import.meta.url));
await mkdir(clientDir, { recursive: true });
await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules], entryPoints: ['packages/host-server/src/tools/browser/client.ts'], outfile: '.local/chrome-client/client.mjs',
  bundle: true, packages: 'external', platform: 'node', format: 'esm', target: 'node22', logLevel: 'info',
});
const dependencies = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
await writeFile(join(clientDir, 'package.json'), JSON.stringify({
  name: 'agent-yard-chrome-client', version: '0.4.0', private: true, type: 'module',
  description: 'Connect this computer’s existing Chrome to Agent Yard using official Chrome DevTools MCP',
  bin: { 'agent-yard-chrome': './client.mjs' }, engines: { node: '>=22.12' }, files: ['client.mjs'],
  dependencies: { 'chrome-devtools-mcp': dependencies.devDependencies['chrome-devtools-mcp'], ws: dependencies.dependencies.ws },
}, null, 2) + '\n');
const packed = JSON.parse(execFileSync('npm', ['pack', './.local/chrome-client', '--pack-destination', '.local', '--ignore-scripts', '--json'], { cwd: project, encoding: 'utf8' }));
await rename(new URL('../../.local/' + packed[0].filename, import.meta.url), new URL('../../.local/chrome-client.tgz', import.meta.url));
const office = await build({
  entryPoints: { 'office-reader': 'packages/web-ui/src/features/documents/office-reader.ts' },
  outdir: '.local/source-chunks', entryNames: '[name]-[hash]', bundle: true, minify: true,
  format: 'iife', metafile: true, target: ['safari17', 'chrome120'],
});
const workspaceChunks = await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules], entryPoints: {
    'pdf-reader': 'pdfjs-dist/build/pdf.mjs',
    'pdf-worker': 'pdfjs-dist/build/pdf.worker.mjs',
    'output-files': 'packages/web-ui/src/features/outputs/output-files.ts',
    'terminal-runtime': 'packages/web-ui/src/features/terminal/terminal-runtime.ts',
    'document-network-worker': 'packages/web-ui/src/features/document-network/document-network-worker.ts',
    'markdown-file-worker': 'packages/web-ui/src/features/markdown/markdown-file-worker.ts',
    'file-tree': 'packages/web-ui/src/features/files/file-tree-runtime.ts',
    'feishu-week': 'packages/web-ui/src/features/integrations/feishu/feishu-week-runtime.ts',
  }, outdir: '.local/source-chunks',
  entryNames: '[name]-[hash]', metafile: true, bundle: true, format: 'esm', target: ['safari17', 'chrome120'],
  minify: true, logLevel: 'info',
});
// Keep the standalone Markdown engines off the workspace entry. Mermaid can
// then fetch just the renderer for the diagram type it was asked to draw.
const markdownChunks = await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules], entryPoints: {
    'code-highlight': 'packages/web-ui/src/features/markdown/code-highlighter.ts',
    'mermaid': 'packages/web-ui/src/features/markdown/mermaid-renderer.ts',
    'katex': 'katex',
    'katex-style': 'katex/dist/katex.min.css',
  }, outdir: '.local/source-markdown',
  entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', assetNames: 'fonts/[name]-[hash]',
  loader: { '.woff2': 'file', '.woff': 'file', '.ttf': 'file' },
  metafile: true, bundle: true, splitting: true, format: 'esm', target: ['safari17', 'chrome120'],
  minify: true, logLevel: 'info',
  plugins: [{ name: 'yard-math-font-names', setup(build) {
    // The transitional App styles also declare KaTeX faces. A separate
    // family keeps math in the React workspace on the package's own fonts.
    build.onLoad({ filter: /[\\/]katex[\\/]dist[\\/]katex\.min\.css$/ }, async args => ({
      contents: (await readFile(args.path, 'utf8')).replace(
        /\bfont(?:-family)?:[^;{}]+/g, declaration => declaration.replace(/\bKaTeX_/g, 'YardKaTeX_')),
      loader: 'css', resolveDir: dirname(args.path),
    }));
  } }],
});
function workspaceEntry(filename: string) {
  const [path, info] = Object.entries(workspaceChunks.metafile.outputs)
    .find(([, info]) => info.entryPoint === filename)!;
  return { js: path.slice('.local'.length), css: info.cssBundle?.slice('.local'.length) };
}
function markdownEntry(name: string) {
  const prefix = '.local/source-markdown/' + name + '-';
  const path = Object.keys(markdownChunks.metafile.outputs).find(path =>
    path.startsWith(prefix) && /^[A-Z0-9]+\.(?:js|css)$/.test(path.slice(prefix.length)));
  if (!path) throw new Error('Missing Markdown build entry: ' + name);
  return path.slice('.local'.length);
}
const terminalEntry = workspaceEntry('packages/web-ui/src/features/terminal/terminal-runtime.ts');
await build({
  absWorkingDir: project, nodePaths: [workspaceNodeModules], entryPoints: ['packages/web-ui/src/app/entry.tsx'], outfile: '.local/source-workspace.js',
  bundle: true, format: 'esm', target: ['safari17', 'chrome120'], minify: true, logLevel: 'info',
  external: ['/source-chunks/*', '/source-markdown/*'],
  define: { 'process.env.NODE_ENV': '"production"', __yardOutputParserUrl: JSON.stringify(workspaceEntry('packages/web-ui/src/features/outputs/output-files.ts').js),
    __yardOfficeReader: JSON.stringify(Object.keys(office.metafile.outputs)[0]!.slice('.local'.length)),
    __yardPdfCmapsUrl: '"/source-pdf/cmaps/"',
    __yardPdfStandardFontsUrl: '"/source-pdf/standard_fonts/"',
    __yardPdfReader: JSON.stringify(workspaceEntry('node_modules/pdfjs-dist/build/pdf.mjs').js),
    __yardPdfWorker: JSON.stringify(workspaceEntry('node_modules/pdfjs-dist/build/pdf.worker.mjs').js),
    __yardTerminalUrl: JSON.stringify(terminalEntry.js), __yardTerminalCss: JSON.stringify(terminalEntry.css),
    __yardDocumentNetworkWorkerUrl: JSON.stringify(workspaceEntry('packages/web-ui/src/features/document-network/document-network-worker.ts').js),
    __yardMarkdownFileWorkerUrl: JSON.stringify(workspaceEntry('packages/web-ui/src/features/markdown/markdown-file-worker.ts').js),
    __yardFileTreeUrl: JSON.stringify(workspaceEntry('packages/web-ui/src/features/files/file-tree-runtime.ts').js),
    __yardFeishuWeekUrl: JSON.stringify(workspaceEntry('packages/web-ui/src/features/integrations/feishu/feishu-week-runtime.ts').js),
    __yardCodeHighlighterUrl: JSON.stringify(markdownEntry('code-highlight')),
    __yardMermaidUrl: JSON.stringify(markdownEntry('mermaid')),
    __yardKatexUrl: JSON.stringify(markdownEntry('katex')),
    __yardKatexCss: JSON.stringify(markdownEntry('katex-style')),
    },
});

// A deployed archive has no .git directory. Preserve its package version.
const pkg = JSON.parse(await readFile(join(project, 'package.json'), 'utf8'));
let display = pkg.version;
if (!process.env.YARD_RELEASE_BUILD) {
  try {
    const { plan } = await import('../release.ts');
    display = plan().display;
  } catch { /* A source archive can still build without Git metadata. */ }
}
await writeFile(join(project, '.local/version.json'), JSON.stringify({version:display}));
