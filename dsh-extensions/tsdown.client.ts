import type { UserConfig } from 'tsdown'

/** Source export paths rewritten to their browser module-table package ids. */
const CLIENT_MODULE_IDS: Readonly<Record<string, string>> = {
  '@deepseek-ai/dsh-client-ui-settings-plugins/client': '@deepseek-ai/dsh-client-ui-settings-plugins',
}

/** Browser module-table entries shared by DSH Client plugins. */
const CLIENT_EXTERNALS = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  '@deepseek-ai/dsh-client-runtime/client',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-attachment',
  '@deepseek-ai/dsh-client-ui-settings-plugins',
  ...Object.keys(CLIENT_MODULE_IDS),
]

/**
 * Build one external DSH Client package as Node ESM entries plus a browser factory bundle.
 * This mirrors the public artifact contract of the official packages/client/tsdown.client.ts
 * without importing monorepo-private build helpers.
 */
export function clientBundle(id: string, nodeEntries: Record<string, string>): UserConfig[] {
  return [{
    name: id,
    entry: nodeEntries,
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'es2024',
    dts: true,
    clean: true,
    sourcemap: true,
  }, {
    name: `${id}/client`,
    entry: { client: 'src/client/index.tsx' },
    outDir: 'lib',
    format: 'cjs',
    platform: 'browser',
    target: 'es2024',
    dts: true,
    clean: false,
    sourcemap: true,
    external: CLIENT_EXTERNALS,
    noExternal: id => CLIENT_EXTERNALS.includes(id) ? undefined : true,
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
      'import.meta.env.MODE': JSON.stringify(process.env.NODE_ENV ?? 'production'),
      'import.meta.env': JSON.stringify({ MODE: process.env.NODE_ENV ?? 'production' }),
    },
    outputOptions: {
      entryFileNames: 'client.js',
      paths: id => CLIENT_MODULE_IDS[id] ?? id,
      banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(id)}, factory: (require) => {`,
      footer: 'return module.exports; } });',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
    },
  }]
}
