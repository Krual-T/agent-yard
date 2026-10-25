import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  entryPoints: { app: 'src/main.tsx' },
  outdir: 'public/assets',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['safari17', 'chrome120'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  external: ['/vendor/*'],
  minify: true,
  legalComments: 'eof',
  logLevel: 'info',
});
