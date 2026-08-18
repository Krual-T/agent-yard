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

## Resource-bounded validation subprocesses

Development verification must leave the user's interactive machine usable and must not outlive its owning task.

Before launching a watcher, test runner, temporary server, or browser automation process, record:

- the exact command and purpose;
- its managed job ID or root PID and process group;
- any temporary browser profile, debugging port, socket, or output path;
- the normal shutdown path and the exact fallback termination target.

Apply these rules:

1. Run the narrowest repository-supported test scope first. Limit worker and parallel-browser concurrency according to current CPU and memory headroom; on a resource-constrained interactive host, start with two workers when the runner exposes a supported limit. Do not invent flags or silently replace the repository's test semantics.
2. Prefer foreground one-shot checks. Use a managed background job only when work must continue concurrently, retain its job ID, collect its result, and stop it when it no longer matters.
3. Give every automated browser run a unique temporary profile and non-conflicting debugging port. Start it in an owned process group when the launcher permits, and install cleanup before navigation or assertions begin through a disposer, `try`/`finally`, or shell `trap`.
4. On success, failure, cancellation, or timeout, request normal shutdown first, then terminate the exact owned job or process group if descendants remain. Escalate only against verified owned descendants.
5. Verify cleanup from ownership markers: managed-job state, PID/process group, command line, temporary profile, port or socket, and child processes. A completed parent command or closed browser connection does not prove that renderers, GPU processes, workers, or crash handlers exited.
6. Never use broad process-name cleanup such as `pkill chrome`, `killall node`, or filters that can match the user's browser, the current DSH Host, or another session's work. If ownership is ambiguous, inspect the parent chain, process group, cgroup, start time, and unique arguments; preserve the process until ownership is established or the user confirms termination.
7. After a resource-heavy run, check current load, available memory, swap activity, and the top live consumers when practical. Persistently occupied swap alone is not evidence of active thrashing, and forcing `swapoff` on a memory-constrained machine is not a cleanup step.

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
