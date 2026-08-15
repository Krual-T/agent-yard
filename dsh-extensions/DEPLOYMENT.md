# Deployment, development loop, and rollback

Source/build verification and deployment are separate. The Web profile owns isolated local package snapshots; the running Host owns discovered package metadata, Host modules, and the active Client graph.

## Current state

As of 2026-08-15:

- `$DSH_HOME/profiles/web/package.json` records `file:` dependencies on content-hashed package tarballs generated from this workspace;
- pnpm installed independent copies under the profile; while the checkout-owned source launcher is active, their Host peers resolve from the selected sibling `deepseek-harness` checkout;
- installed Host and Client bytes match the latest source build;
- the obsolete `$DSH_HOME/plugins/dsh-imagegen` and `$DSH_HOME/plugins/dsh-jarvis-ui` directories have been deleted;
- `dsh` launches the Git-managed source checkout and port 3080 has cold-started with both extensions after the permanent global npm runtime and `dsh-official` fallback were removed. Their historical state is archived under `$DSH_HOME/backups/dsh-official-before-source-only-20260815T150204+0800/`.

A profile metadata backup captured before the switch is stored under `$DSH_HOME/backups/web-profile-before-lifekernel-source-links-2026-08-15/`. It points to the now-deleted legacy directories and is audit evidence, not a directly bootable rollback.

## Baseline to capture

Before a later deployment, record:

```bash
ps -ef | grep '[d]sh web'
corepack pnpm --dir "$DSH_HOME/profiles/web" list --depth 0
cp "$DSH_HOME/profiles/web/package.json" /tmp/dsh-web-package.before-lifekernel-deploy.json
cp "$DSH_HOME/profiles/web/pnpm-lock.yaml" /tmp/dsh-web-lock.before-lifekernel-deploy.yaml
git -C <workspace>/LifeKernel rev-parse HEAD
```

Also retain the exact known-good LifeKernel commit or packed artifacts. A profile manifest alone cannot restore package bytes.

## Build and install the candidate

Assuming `LifeKernel` and `deepseek-harness` are sibling checkouts:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm install
corepack pnpm check
corepack pnpm install:web-profile:source
```

`check` performs TypeScript validation, package tests, Host/Client builds, module-table checks, deployment helper tests, and built-entry smoke checks. `install:web-profile:source` then:

1. packs each package into `LifeKernel/.lifekernel/dsh-package-artifacts/` with a content hash in the filename;
2. adds those artifacts to the Web profile with portable `file:` specs, giving changed bytes a new pnpm identity even when the package version is unchanged;
3. rejects source symlinks;
4. compares installed Host and Client hashes with the source build;
5. confirms Cordis, Tools, and Settings resolve from the explicitly selected source checkout. The unsuffixed `install:web-profile` command performs the opposite check for an intentional npm runtime.

Generated `lib/` files remain ignored and must be rebuilt before every refresh.

## Why the profile uses `file:` instead of `link:`

A direct pnpm `link:` resolves the package itself from this source workspace. Node then follows that symlink and sees development dependencies linked to the sibling Harness checkout. That is incompatible with the clean npm runtime because it mixes source Cordis/DSH modules into npm rc.6. It happens to target the same tree as the active source launcher, but packed artifacts are retained so installation bytes remain immutable and rollbackable.

A packed `file:` dependency installs an isolated package copy in the profile. Development dependencies are not installed there, so missing peers fall through to DSH's managed `$DSH_HOME/profiles/node_modules` closure. The selected CLI heals that closure to npm or source packages, and the installer verifies the intended identity. A content-hashed tarball path is required because pnpm may reuse a stale snapshot when the same directory or tarball spec and package version are refreshed in place.

## Activate the switch

Package metadata, exports, `dsh.client`, dependency graph, and Host entries are discovered by the Host. The first switch therefore requires restarting the existing `dsh web` process through its real owner. Do not start a second server.

After restart, verify at the existing URL:

1. the same port returns HTTP 200;
2. Loader reports both LifeKernel packages from the profile installation;
3. ImageGen settings, provider, tool, attachment, and preview work;
4. JARVIS view, active-view Composer routing, theme, and settings row work;
5. dispose/remount creates no duplicate Services, slots, styles, or handlers;
6. a second cold start reactivates both packages automatically.

## Client development and HMR

Run the source watcher:

```bash
cd <workspace>/LifeKernel/dsh-extensions
corepack pnpm dev:web
```

The watcher rebuilds source `lib/client.js`; the profile intentionally does not consume that file through a source symlink. After a successful rebuild, refresh the isolated snapshot:

```bash
corepack pnpm install:web-profile:source
```

The expected chain is:

```text
src/client change
→ tsdown rebuilds source lib/client.js
→ install:web-profile:source refreshes the profile copy and verifies source peers
→ Host observes the installed Client revision
→ browser HMR replaces the Client Fiber
```

Verify the browser result. Host code, manifests, exports, dependencies, composition, or framework contracts still require a cold Host restart.

## Roll back

There are two supported rollback levels.

### Disable the user extensions

```bash
cd "$DSH_HOME/profiles/web"
corepack pnpm remove @lifekernel/dsh-imagegen @lifekernel/dsh-jarvis-ui
```

Then restart the same existing `dsh web` process. This keeps the selected source runtime but disables both user packages; it does not restore the deleted legacy copies.

### Reinstall a known-good LifeKernel revision

Restore or check out the known-good `dsh-extensions` source in a clean worktree, run its `check`, and install its freshly packed content-hashed artifacts through an equivalent isolated `file:` operation. Verify hashes and installed peer resolution before restarting. Do not restore only `package.json`/lockfile while package bytes are unavailable.

The source fork is the only normal runtime through `dsh`. If a clean-stock diagnostic is genuinely needed, install the npm package temporarily with a separate prefix and `DSH_HOME`; never point it at the production profile, whose extensions depend on source-fork contracts.
