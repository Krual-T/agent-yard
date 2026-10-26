import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Compile the actual TSX sources in memory. React stays external so the tests
// and rendered components share one runtime, including its development checks.
export async function loadReactModule(url) {
  const require = createRequire(import.meta.url);
  const result = await build({
    entryPoints: [fileURLToPath(url)], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', external: ['/vendor/*'],
    plugins: [{ name: 'react-runtime', setup(builder) {
      builder.onResolve({ filter: /^react(?:-dom)?(?:\/|$)/ }, args => ({ path: pathToFileURL(require.resolve(args.path)).href, external: true }));
    } }],
  });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
}
