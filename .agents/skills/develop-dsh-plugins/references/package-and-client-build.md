# Package and Client Build Contracts

Use this reference after classifying the target repository. Inspect adjacent packages and current repository instructions before copying any shape below.

## Source and generated outputs

`src/` is authoritative. Common generated outputs include:

- `lib/index.js` and Host declarations;
- `lib/client.js`, its source map, and Client declarations;
- generated catalogs, wire manifests, locale bundles, and snapshots.

Do not patch generated outputs to avoid fixing source or build configuration. If the repository commits generated outputs, rebuild them and review the diff; if it ignores them, verify freshness without adding them.

## Host-only package

A maintained Host package normally has:

```text
package/
├── src/index.ts
├── package.json
├── tsconfig.json or aggregate membership
└── tests beside source or in repository-standard test roots
```

The package root exports a Cordis Plugin and, when public, its Config and narrow contract types. Keep implementation-only helpers private. Classify dependencies according to runtime ownership rather than copying an adjacent manifest blindly.

Host lifecycle requirements:

- optional capabilities use `ctx.get()`;
- hard dependencies use Plugin `inject`;
- registrations and subscriptions belong to the Fiber;
- disposal and remount are deterministic;
- persistent data and public/wire contracts have explicit compatibility ownership.

## Client and dual-face package

Host and Client are separate TypeScript programs but can be one npm package:

```text
package/
├── src/index.ts              # Node Loader half; may be intentionally empty
├── src/client/index.tsx      # Browser Cordis Plugin
├── src/wire.ts               # optional platform-neutral JSON contract
├── package.json
├── tsconfig.json
└── tsconfig.client.json or repository aggregate membership
```

A representative manifest shape is:

```json
{
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/types/index.d.ts",
      "default": "./lib/index.js"
    },
    "./client": {
      "types": "./lib/types/client/index.d.ts",
      "default": "./lib/client.js"
    },
    "./package.json": "./package.json"
  },
  "dsh": {
    "client": {
      "platform": "web",
      "inject": []
    }
  },
  "files": [
    "lib/index.js",
    "lib/client.js",
    "lib/types/**/*.d.ts"
  ]
}
```

This is a contract illustration, not a copy-paste manifest. Preserve the target repository's export conditions, invariant entry, source-map policy, dependency versions, and packaging convention.

## Client discovery and registration surfaces

The Host Client-module loader scans enabled Loader entries, reads their installed `package.json`, selects Web `dsh.client` entries, resolves `exports["./client"]`, and puts the built bundle into the boot graph. Source-mode Host imports do not eliminate the need for a built Client export.

For an official Harness source change, check all current registration surfaces:

1. package skeleton and manifest;
2. Host and Client TypeScript aggregate membership;
3. Web composition Loader row;
4. Web bundle package dependency.

For an external package, check instead:

1. built package manifest and artifacts;
2. explicit profile dependency or bundle installation;
3. bundle patch/composed Loader row;
4. the resolved installed version/path.

`dsh.client.inject` declares Client package/module graph metadata. Cordis Plugin `inject` declares Service activation dependencies. They are not interchangeable.

## tsconfig, tsdown, and clientBundle

Follow the checkout's current aggregate and shared build helpers:

- include Host source in the Host aggregate only;
- include `src/client/**` in the Client aggregate only;
- keep shared wire/types leaves free of Host `Context` augmentation and Node-only imports;
- prefer the repository's shared `clientBundle(...)` or standard tsdown config;
- build Host output before Client output when the root build defines that dependency;
- build the Web shell only when its consumed artifacts or shell source changed.

Do not introduce a one-off bundler configuration without evidence that the shared one cannot express the package.

## Client bundle purity

The browser module table materializes lazy CJS factories. Protect this boundary:

- avoid runtime value imports across Client plugin packages unless the official purity rules allow them;
- express runtime collaboration through Cordis Services;
- use `import type` for erased relationships;
- avoid Client require cycles;
- avoid module-scope DOM, style, listener, timer, or singleton side effects;
- ensure styles and Slot entries are owned by the Client Fiber.

The repository's real Client build/purity gate is authoritative; a local static checker is advisory.

## Metadata-cache boundary

Code HMR does not imply metadata rediscovery. Treat these as restart-sensitive unless the current version explicitly proves otherwise:

- `package.json` and exports;
- `dsh.client` and dependency graph;
- profile package dependency or bundle list;
- Cordis composition rows;
- TypeScript aggregate membership;
- generated catalogs/manifests;
- package names and paths.

Rebuild the owning artifact, restart the owner of the cache, and refresh the existing page where applicable.
