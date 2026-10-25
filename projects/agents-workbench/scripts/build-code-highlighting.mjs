import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile, readdir, unlink } from 'node:fs/promises';
const project = fileURLToPath(new URL('../', import.meta.url));
const result = await build({
  absWorkingDir: project,
  entryPoints: { highlight: 'scripts/code-highlighting.mjs' },
  outdir: 'public/vendor/code-highlighting',
  bundle: true, splitting: true, format: 'esm', platform: 'browser', target: ['safari17', 'chrome120'],
  minify: true, legalComments: 'eof', outExtension: { '.js': '.mjs' },
  metafile: true,
});
const outputs = Object.entries(result.metafile.outputs);
const outputDirectory = new URL('../public/vendor/code-highlighting/', import.meta.url);
const currentFiles = new Set(outputs.map(([path]) => path.split('/').at(-1)));
for (const name of await readdir(outputDirectory)) {
  if (name.endsWith('.mjs') && !currentFiles.has(name)) await unlink(new URL(name, outputDirectory));
}
const packages = new Set(Object.keys(result.metafile.inputs).map(path => /^node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(path)?.[1]).filter(Boolean));
const licenses = [];
for (const name of [...packages].sort()) {
  const root = new URL('../node_modules/' + name + '/', import.meta.url);
  const info = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const license = await readFile(new URL('LICENSE', root), 'utf8');
  licenses.push(`${name} ${info.version}\n\n${license.trim()}`);
}
await writeFile(new URL('LICENSES.txt', outputDirectory), licenses.join('\n\n---\n\n') + '\n');
console.log(JSON.stringify({ files: outputs.length, bytes: outputs.reduce((sum, [, file]) => sum + file.bytes, 0) }));
