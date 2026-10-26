import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  entryPoints: ['src/native/browser-host.ts'], outfile: '.local/native-host.js',
  bundle: true, format: 'iife', target: ['safari17', 'chrome120'], sourcemap: true,
  logLevel: 'info',
});
