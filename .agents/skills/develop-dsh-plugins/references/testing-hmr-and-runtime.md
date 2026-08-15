# Testing, HMR, and Runtime Validation

Select the smallest complete set for the change. Record omitted checks and why they are not applicable.

## Static and package checks

- manifest parses and names the intended package;
- every public export resolves to a generated artifact;
- Client packages expose `./client` and valid `dsh.client` metadata;
- `files` includes the runtime artifacts and declarations required by repository policy;
- Host-only imports do not enter the Client program;
- generated files are fresh and not hand-edited;
- profile/composition resolves the intended source or version rather than a stale install.

Run `scripts/verify_dsh_plugin.py` as an advisory first pass, then run repository-native typecheck, build, generated-file, and Client purity checks.

## Focused tests

At minimum, test applicable behaviors:

- configuration defaults, validation, and normalization;
- Service/Event/Tool/Slot registration;
- optional dependency absence and hard dependency waiting;
- success, structured failure, cancellation, and late settlement;
- mount → dispose → mount with no duplicate listeners, services, tools, styles, or seats;
- registry contribution removal during disposal/HMR;
- persistent data format and migration boundaries;
- dual-face JSON wire compatibility and generation ownership.

In the official Harness repository, follow its current testing guide. The current upstream pattern includes unit tests, per-file coverage requirements, keyed E2E, keyless snapshots, browser snapshots, real Loader composition tests for product-visible plugins, and GUI replay checks. Do not impose those exact commands on an external repository that does not use the same harness.

## HMR chain

Client plugin hot replacement requires every link:

```text
watcher rebuilds lib/client.js
→ Host observes a new bundle revision
→ HMR event reaches the current page
→ browser invalidates/prefetches and replaces the Cordis Fiber
```

Verify rather than assume:

1. the running composition contains the HMR capability required by this DSH version;
2. the watcher runs in the exact source checkout whose artifacts the current Host serves, or an explicit refresh step copies the rebuilt bundle into an isolated profile installation;
3. direct source links do not make runtime peers resolve from the source workspace's development `node_modules`; verify peer identity from the installed entry;
4. the served bundle timestamp/hash changes after source edits and any required profile refresh;
5. the current page receives and loads the new revision;
6. the old Fiber's Slots, styles, subscriptions, and services disappear;
7. dependent Fibers reactivate correctly.

Known boundaries:

- `pnpm run dev:web` is a rebuild watcher, not a standalone DSH Web server;
- Client Fiber replacement loses plugin-local React state;
- a failed replacement need not restore the previous bundle;
- package metadata, exports, dependency graph, composition, and aggregate changes usually require a cold restart;
- apps/web shell changes are outside ordinary Client-plugin HMR and require the affected Web build plus refresh of the existing GUI.

Host HMR may reload Loader-managed modules, but framework-level dependencies may restart the Host. Even successful HMR does not prove a cold boot.

## Runtime-preserving rollout

Before touching the live process:

- capture the current launch command, profile, config overlays, package versions, and GUI URL;
- keep the current Host running while static checks, unit tests, and candidate builds execute elsewhere;
- prefer a test profile or separate install target for the candidate;
- know the exact prior dependency/commit/composition/artifact to restore;
- do not start a lookalike server and present it as validation of the current GUI.

When a restart becomes necessary:

1. finish build and preflight checks first;
2. save the rollback command and previous version facts;
3. restart the existing service/process through its real owner;
4. verify startup logs and Loader activation;
5. refresh the existing GUI if needed;
6. verify the actual Service/Event/Tool/Slot behavior;
7. test disposal or disablement;
8. cold restart once more when persistence or startup ordering is material.

## Minimum validation matrix

| Check | Host | Client | Dual-face |
| --- | ---: | ---: | ---: |
| Manifest/exports | required | required | required |
| Focused typecheck/build | required | required | required |
| Unit/lifecycle tests | required | required | required |
| Generated artifact/purity check | as applicable | required | required |
| Real Loader/composition activation | required | required | required |
| Intended contribution visible | required | required | required |
| Dispose/remount clean | required | required | required |
| Existing GUI validation | when exposed | required | required |
| Success/failure/cancellation wire paths | — | — | required |
| Cold restart/autoload | required | required | required |
| Upgrade/rollback rehearsal | when compatibility changes | when compatibility changes | when compatibility changes |

If runtime or cold-start checks cannot run, report the implementation as built but not fully deployed/verified.
