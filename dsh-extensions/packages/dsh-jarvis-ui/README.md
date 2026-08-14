# @lifekernel/dsh-jarvis-ui

Persistent browser extension for the LifeKernel JARVIS conversation experience. It contributes the `jarvis` conversation view, declares that view as the default for sessions without a persisted choice through `ctx.conversation.registerDefaultView('jarvis', { priority: 100 })`, routes its no-composer cockpit through the standard `activeView` composer currency, and owns its theme and General settings row.

The package is browser-only in behavior. `src/index.ts` is an inert Host loader entry required by DSH package loading; `src/client/index.tsx` owns the reversible browser effects. The implementation depends only on the generic conversation service and slot contracts. It does not require core hardcoding or a package-name-specific active-view patch. A user's persisted conversation-view selection still wins over the default declaration.

## Development

From the workspace root:

```bash
corepack pnpm --filter @lifekernel/dsh-jarvis-ui typecheck
corepack pnpm --filter @lifekernel/dsh-jarvis-ui test
corepack pnpm --filter @lifekernel/dsh-jarvis-ui build
corepack pnpm --filter @lifekernel/dsh-jarvis-ui dev:web
```

`src/` is authoritative and `lib/` is generated. The watcher only reaches DSH Client HMR after a Web profile explicitly resolves this source package; this repository does not relink or restart the current port-3080 runtime.
