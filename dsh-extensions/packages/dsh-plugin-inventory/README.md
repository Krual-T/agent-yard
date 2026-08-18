# @lifekernel/dsh-plugin-inventory

External Web Client projection of DSH's official read-only Loader inventory.

- keeps `@deepseek-ai/dsh-host-plugin-inventory` as the sole Host truth;
- groups multiple Loader entry points under their owning npm package;
- presents user, third-party, and official packages as separate Settings tabs;
- classifies `@lifekernel/*` and local paths as user-owned without patching DSH core.

The profile should disable the official catch-all Client inventory row while
leaving the official Host inventory row enabled.

```bash
corepack pnpm --filter @lifekernel/dsh-plugin-inventory typecheck
corepack pnpm --filter @lifekernel/dsh-plugin-inventory test
corepack pnpm --filter @lifekernel/dsh-plugin-inventory build
```
