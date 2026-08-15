# LifeKernel DSH source runtime launcher

This directory keeps the runtime boundary explicit:

- `dsh` launches the Git-managed source checkout at the sibling project `deepseek-harness`;
- no global npm DSH installation is required or used;
- the launcher never edits files under `node_modules`.

Install or refresh the source launcher:

```bash
./dsh-runtime/install-wrapper.sh
```

Uninstall-before-install is intentional: reinstalling the same npm version may preserve locally modified files.

Normal use:

```bash
dsh web
```

Refresh LifeKernel extensions for this source runtime with:

```bash
cd ../LifeKernel/dsh-extensions
corepack pnpm check
corepack pnpm install:web-profile:source
```

The `:source` verifier requires Cordis and DSH peers to resolve from the same sibling checkout used by the wrapper. A stock npm comparison, when genuinely needed, should be installed temporarily with its own prefix and isolated `DSH_HOME`; it is not a permanent command or fallback in the normal runtime.

`DSH_SOURCE_CHECKOUT` can override the default sibling checkout. The source wrapper prepends its own private `pnpm` shim so `dsh plugin` remains functional without installing a second global pnpm command.

The source checkout currently identifies itself as rc.5 plus the `lifekernel/dsh-normalization` commits. The rc.5/rc.6 audit found no stock semantic/API difference in the covered runtime artifacts, but the wrapper does not relabel it as official rc.6. The removed npm installation and the earlier direct runtime patches are preserved under `$DSH_HOME/backups/dsh-official-before-source-only-20260815T150204+0800/`.

If another installer replaces or removes `~/.local/bin/dsh`, rerun `./dsh-runtime/install-wrapper.sh`.
