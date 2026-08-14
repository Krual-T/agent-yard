# LifeKernel DSH extensions

Git-managed source workspace for persistent user-owned DeepSeek Harness plugins. `src/` is authoritative; every `lib/` directory is generated and ignored.

## Packages

- `@lifekernel/dsh-imagegen`: Host image provider, agent tool entry, Web settings card, and generated-image preview.
- `@lifekernel/dsh-jarvis-ui`: browser JARVIS conversation view, default-view declaration, active-view composer takeover, theme, and General settings row.

The workspace intentionally does not install or relink either package into `$DSH_HOME`. Building here cannot change the existing Web process at `http://127.0.0.1:3080`; deployment remains a separate, explicit operation documented in [DEPLOYMENT.md](DEPLOYMENT.md).

## Setup and checks

Keep the LifeKernel and Harness source checkouts as sibling directories named `LifeKernel` and `deepseek-harness`, then run:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm install
corepack pnpm check
```

Dependencies on DSH packages use portable relative links to the sibling `deepseek-harness` checkout, so TypeScript and builds validate against the current generic contracts without copying installed runtime packages into Git. Published peer ranges preserve the runtime package boundary.

## Host and Client artifacts

Each package uses tsdown to emit Node ESM loader entries and the DSH browser closure bundle:

```bash
corepack pnpm build
```

ImageGen produces `lib/index.js`, `lib/tool.js`, and `lib/client.js`. JARVIS UI produces its inert `lib/index.js` Host loader and `lib/client.js`. Declarations and source maps are generated alongside them.

The browser bundle follows DSH's `window.__ModuleLoader__.load({ id, factory })` protocol. Runtime collaboration remains through Cordis services and slots; the package metadata declares the Client dependency graph.

## Client watcher and HMR

For iterative Client work:

```bash
corepack pnpm dev:web
```

This rebuilds package Client bundles in watch mode. HMR reaches an existing DSH Web page only when that running profile resolves these source-built package directories and its `dsh-client-hmr` row is active. The current `$DSH_HOME` packages are intentionally untouched by this workspace, so running the watcher alone does not alter port 3080. After an explicit future relink, keep the existing DSH Web process and refresh only when the HMR client cannot apply a rebuild.

## Upgrade and rollback

Revalidate against the target DSH checkout before installation: settings exposure, Client module externals, slots, and conversation currency are versioned contracts. Rollback is an installation/composition operation: point the profile dependency back to the previous package source or artifact and restart the existing Web process. Do not copy generated files into the currently installed `$DSH_HOME` package by hand.
