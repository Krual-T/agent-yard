# LifeKernel DSH extensions

Git-managed source workspace for persistent user-owned DeepSeek Harness plugins. `src/` is authoritative; every `lib/` directory is generated and ignored.

## Packages

- `@lifekernel/dsh-imagegen`: Host image provider, agent tool entry, Web settings card, and generated-image preview.
- `@lifekernel/dsh-jarvis-ui`: browser JARVIS conversation view, default-view declaration, active-view composer takeover, theme, and General settings row.
- `@lifekernel/dsh-plugin-inventory`: package-level user/third-party/official views over the official read-only Host inventory.
- `@lifekernel/dsh-provider-headers`: independent editor for `llm-pi-ai` provider request headers.

## Setup and checks

Keep the LifeKernel and Harness source checkouts as sibling directories named `LifeKernel` and `deepseek-harness`, then run:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm install
corepack pnpm check
```

Dependencies on DSH packages use portable relative development links to the sibling `deepseek-harness` checkout, so TypeScript and builds validate against the current generic contracts without copying installed runtime packages into Git. Published peer ranges preserve the runtime package boundary.

## Host and Client artifacts

Each package uses tsdown to emit Node ESM loader entries and the DSH browser closure bundle:

```bash
corepack pnpm build
```

ImageGen produces `lib/index.js`, `lib/tool.js`, and `lib/client.js`. JARVIS UI, Plugin Inventory, and Provider Headers each produce a Host discovery entry and `lib/client.js`. Declarations and source maps are generated alongside them.

The browser bundle follows DSH's `window.__ModuleLoader__.load({ id, factory })` protocol. Runtime collaboration remains through Cordis services and slots; the package metadata declares the Client dependency graph.

## Install or refresh the Web profile

Build and install isolated local package snapshots into the current Web profile:

```bash
corepack pnpm check
corepack pnpm install:web-profile:source
```

`install:web-profile:source` is the normal LifeKernel command while `dsh` launches the sibling `deepseek-harness` checkout. Use `install:web-profile` only when intentionally running the clean npm DSH instead.

The installer packs each package into a Git-ignored, content-hashed tarball under `dsh-extensions/.artifacts/`, records portable `file:` dependencies from `$DSH_HOME/profiles/web` to those artifacts, verifies the installed Host and Client bytes, and confirms Host peers resolve from the explicitly selected DSH runtime. The content hash gives every changed build a new pnpm identity even when the package version is unchanged. Existing profiles installed before September 8, 2026 temporarily resolve the old `.lifekernel/dsh-package-artifacts/` path through a compatibility symlink; the next approved reinstall should rewrite those external references.

Do not replace `file:` with a direct `link:` without re-running peer-identity verification. For the npm runtime, Node would follow the source symlink and mix sibling-checkout development modules into npm DSH. The packed installation remains isolated in both modes; only its peer fallback changes between clean npm and the selected source checkout.

As of 2026-08-18 the Web profile dependency layer contains packed snapshots of all four packages. The active composition still mounts only ImageGen and JARVIS UI; Plugin Inventory and Provider Headers are staged but not active until the rc7 composition switch is explicitly applied. Client revisions still require successful HMR or a refresh/restart verification.

## Client development and HMR

For iterative Client work:

```bash
corepack pnpm dev:web
```

This rebuilds source package Client bundles in watch mode. The production Web profile uses isolated, content-hashed `file:` tarballs rather than source symlinks, so a source rebuild alone does not change its installed bytes. After a successful rebuild, refresh the profile snapshot:

```bash
corepack pnpm install:web-profile:source
```

Only then can the running Host observe a new installed Client revision and send it through the existing HMR graph. A watcher or installer log alone does not prove browser activation. Host source, package metadata, exports, dependencies, or composition changes require a rebuild and cold Host restart.

## rc.5 / rc.6 provenance

[`RC5_RC6_AUDIT.md`](RC5_RC6_AUDIT.md) records the three-way comparison among public rc.5 source, original npm rc.6 tarballs, and the formerly patched rc.6 installation. The global npm package was subsequently restored to clean Registry bytes, archived with the historical patches, and removed; `dsh` now runs only the Git-managed source fork.

## Upgrade and rollback

Revalidate against the target DSH checkout and installed npm version before installation: settings exposure, Client module externals, slots, conversation currency, and Host peer identity are versioned contracts. Roll back a broken extension by reinstalling a known-good Git revision through the same isolated installer, or remove the affected profile dependencies and composition rows, then restart the existing Web process. Do not copy generated files into `$DSH_HOME` or an installed npm package by hand. See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete procedure.
