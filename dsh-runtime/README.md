# LifeKernel DSH runtime launcher

This directory keeps the runtime boundary explicit:

- `dsh` launches the Git-managed source checkout at the sibling project `deepseek-harness`;
- `dsh-official` launches the untouched global npm installation;
- neither command edits files under `node_modules`.

Reset the official package to clean Registry bytes first, then install the wrappers:

```bash
npm uninstall --global @deepseek-ai/dsh
npm install --global @deepseek-ai/dsh@0.1.0-rc.6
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

The `:source` verifier requires Cordis and DSH peers to resolve from the same sibling checkout used by the wrapper. The unsuffixed installer is reserved for an intentional npm runtime.

Explicit stock comparison or emergency fallback:

```bash
dsh-official --version
DSH_HOME="$HOME/.dsh-official" dsh-official web --port 3081
```

The separate `DSH_HOME` in the fallback example prevents the clean npm runtime from mutating or consuming the source runtime's production profile. Running `dsh-official` against the normal `~/.dsh` is possible, but LifeKernel plugins may require contracts that stock rc.6 does not provide.

`DSH_SOURCE_CHECKOUT` can override the default sibling checkout. The source wrapper prepends its own private `pnpm` shim so `dsh plugin` remains functional without installing a second global pnpm command.

The source checkout currently identifies itself as rc.5 plus the `lifekernel/dsh-normalization` commits. The rc.5/rc.6 audit found no stock semantic/API difference in the covered runtime artifacts, but the wrapper does not relabel it as official rc.6.

After an npm upgrade, rerun `./dsh-runtime/install-wrapper.sh`, because npm owns the global `dsh` symlink and may replace it.
