# Deployment, development loop, and rollback

Source/build verification and deployment are deliberately separate. The current Web profile continues to resolve the legacy copies under `$DSH_HOME/plugins` until the dependency links below are changed and the existing Host is restarted.

## Baseline to capture

Before switching a profile, record:

```bash
ps -ef | grep '[d]sh web'
corepack pnpm --dir "$DSH_HOME/profiles/web" list --depth 0
cp "$DSH_HOME/profiles/web/package.json" /tmp/dsh-web-package.before-lifekernel-source.json
cp "$DSH_HOME/profiles/web/pnpm-lock.yaml" /tmp/dsh-web-lock.before-lifekernel-source.yaml
```

The current rollback package directories are `$DSH_HOME/plugins/dsh-imagegen` and `$DSH_HOME/plugins/dsh-jarvis-ui`. Do not delete or edit them during the first source-linked rollout.

## Build candidate

Assuming `LifeKernel` and `deepseek-harness` are sibling checkouts:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm install
corepack pnpm check
```

`check` performs TypeScript validation, package tests, Host/Client builds, and built-entry smoke checks. Generated `lib/` files remain ignored; they must be rebuilt after a clean checkout and before every profile switch.

## Switch the Web profile

This is a restart-sensitive deployment operation. Run it only after explicitly deciding to replace the currently served package source:

```bash
cd "$DSH_HOME/profiles/web"
corepack pnpm add \
  '@lifekernel/dsh-imagegen@link:../../../Projects/LifeKernel/dsh-extensions/packages/dsh-imagegen' \
  '@lifekernel/dsh-jarvis-ui@link:../../../Projects/LifeKernel/dsh-extensions/packages/dsh-jarvis-ui'
```

The relative paths above assume the default `$HOME/.dsh/profiles/web` profile and `$HOME/Projects/LifeKernel` checkout. If either root differs, compute links from the profile directory and inspect the resulting `package.json`, lockfile, and `node_modules/.package-map.json` before restart.

Package metadata, exports, `dsh.client`, dependency graph, and Host entries are discovered by the Host, so this first switch requires restarting the existing `dsh web` process through its real owner. Do not start a second server. After restart, verify the existing GUI URL, Loader entries for both packages, ImageGen settings/tool behavior, the JARVIS view/default selection, and dispose/remount behavior.

## Client development and HMR

Once the running profile resolves these source package directories, keep the source bundle watcher running:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm dev:web
```

Then the normal chain is `src/client` change → tsdown rebuilds the linked `lib/client.js` → the existing Host emits a new Client revision → the current page replaces the Client fiber. A watcher log alone does not prove the page activated it. Host source, manifest, exports, dependency, or composition changes still require a rebuild and Host restart.

## Roll back

From the Web profile directory, restore the legacy package links through pnpm:

```bash
cd "$DSH_HOME/profiles/web"
corepack pnpm add \
  '@lifekernel/dsh-imagegen@link:../../plugins/dsh-imagegen' \
  '@lifekernel/dsh-jarvis-ui@link:../../plugins/dsh-jarvis-ui'
```

Inspect the profile diff, stop the source watcher if it is running, and restart the same existing `dsh web` service/process. Refresh the existing GUI and verify both legacy packages activate. If profile metadata is damaged rather than merely switched, restore the captured `package.json` and lockfile, run `corepack pnpm install` in the profile, and restart. This rollback covers the user packages only; official Harness source commits are not consumed by the global rc.6 runtime until a separate verified source/fork deployment is chosen.
