---
name: develop-dsh-plugins
description: "Develop, modify, promote, test, install, upgrade, or roll back persistent DSH/Cordis plugin packages. Use when work must survive a DSH restart or changes an external plugin repository, an official DeepSeek Harness source checkout/fork, Host or Client package entries, dsh.client metadata, generated client bundles, profile installation, or persistent composition wiring. Do not use for process-local cordis_define Packages or composition-only edits."
---

# Develop DSH Plugins

Engineer persistent DSH capabilities as source-controlled Cordis packages. Preserve the current runtime until the replacement has passed the narrowest meaningful checks, and treat source, generated artifacts, installation state, and the running process as distinct layers.

## Route the request first

Classify the target before editing anything:

| Target | Meaning | Route |
| --- | --- | --- |
| Dynamic Cordis Plugin | Process-local `pluginId` / immutable `packageId`, defined with Cordis runtime tools and lost on process restart | Use `cordis-plugin-development`; this Skill is not its implementation workflow |
| Persistent external plugin | A standalone package repository installed into a DSH profile through pnpm / `dsh plugin` | Use this Skill; follow the target repository's build and release conventions |
| Official source or fork | A real `deepseek-harness` Git worktree, including a maintained fork | Use this Skill plus the checkout's current `AGENTS.md`, development, testing, package, and release rules |
| Composition-only change | The package already exists and only its Host/preset row, realm, or mount needs adjustment | Use `editing-cordis-compositions` |
| Installed npm artifact | Global `node_modules/@deepseek-ai/dsh` or a profile's `node_modules` | Inspect only; never use it as source of truth or edit it directly |

A dynamic prototype becomes persistent only through an explicit promotion: reimplement it in a real package, add tests and build metadata, wire it into composition, validate restart behavior, then retire the prototype. Do not call this “saving” a dynamic Package.

## Authority and non-negotiable boundaries

- Persistent implementation is allowed when the user explicitly asks to create or modify a persistent plugin. New credentials, scopes, data sources, external integrations, public publication, or broader autonomy still require separate confirmation.
- Never edit an installed npm package or any `node_modules` tree. Locate or create the real source repository, build there, and install/link the resulting package through the supported profile/package workflow.
- Never edit a shipped agent preset. Copy it to a user-owned preset when customization is required.
- Do not start a replacement Web server to validate the existing DSH GUI. Verify the already-running URL and the artifacts it actually consumes.
- When the user asks the agent to implement a plugin change, own the authorized local development loop: edit source, run focused checks and builds, refresh the target profile through its supported installer, verify HMR or restart activation, and report the result. Do not hand routine commands back to the user merely because they can be run in another terminal.
- Do not overwrite unrelated dirty files, discard user changes, change branches, commit, push, tag, publish, or rewrite history unless the user explicitly requests that exact action.
- `src/` is the source of truth. Treat `lib/`, generated declarations, client bundles, source maps, catalogs, and snapshots as generated outputs. Change a generated file only through its generator/build unless the target repository explicitly documents otherwise.

## Workflow

### 1. Establish the repository and runtime baseline

1. Run `pwd`; do not infer the workspace from the installed DSH path.
2. Read the nearest applicable `AGENTS.md` and repository instructions.
3. Inspect `git status --short`, branch, remotes, upstream tracking, and the exact target package paths. Preserve pre-existing dirty files.
4. Classify the target by direct inspection: a path inside `node_modules` is an installed artifact and read-only; a Git worktree with the Harness workspace/docs/client markers is official source or a fork; another Git package worktree is external source; a profile directory is installation/configuration state, not plugin source. The optional `scripts/detect_dsh_target.py <path>` automates this classification when the resource is available.
5. Record separately:
   - source repository and commit;
   - installed DSH version and profile dependency;
   - composition row that loads the package;
   - current Host process / GUI URL;
   - current build artifacts.
6. Apply the repository/Git workflow below. The optional [expanded repository and Git reference](references/repository-and-git.md) provides a checklist when available. For official source/fork changes, also read the checkout's current development, client-module, testing, package-creation, and release documents; upstream pre-release rules may change.

Repository/Git workflow, kept here so the Skill remains self-contained:

- distinguish the authoring worktree from the global DSH installation and profile installation;
- record repository root, branch, HEAD, remotes, upstream tracking/ahead-behind, package/profile version, lockfile, composition, runtime launch command, GUI URL, and data/wire format;
- never change branch or discard/stash/reset unrelated dirty work;
- in a fork, distinguish `origin` from canonical upstream and identify local-only commits before upgrading;
- do not assume Changesets; inspect current release scripts/workflows;
- define rollback across source, dependency/lockfile, composition, generated artifacts, restart/refresh, config, and persistent data;
- never commit, push, tag, publish, or rewrite history unless explicitly requested.

Do not assume that `/.../node_modules/@deepseek-ai/dsh` is a Git checkout merely because its package manifest points to GitHub. A published install may omit source files, workspace manifests, tests, and root scripts.

### 2. Discover contracts before implementing

Use the current runtime Inspect providers to confirm exact Services, Events, Builtins, Slots, Theme tokens, and Tool schemas. Reuse the API and lifecycle rules from `cordis-plugin-development`, but do not use Inspect as runtime business data.

Also inspect adjacent maintained packages in the same repository. They are the authority for current:

- package layout and export conditions;
- TypeScript aggregate membership;
- tsdown / client bundle configuration;
- test helpers and composition fixtures;
- generated artifact policy;
- dependency placement.

If the requested extension point does not exist, separate the required DSH core change from the plugin implementation and state the compatibility impact.

### 3. Choose Host, Client, or dual-face

- **Host-only:** files, commands, networking, processes, persistence, registries, model Tools, shared Services, Host Events, or cross-session state.
- **Client-only:** Slots, browser interaction, page-local state, themes, styles, or projections already available to the page.
- **Dual-face:** Host-owned capability plus Client presentation or interaction. Prefer one package with a Node root entry and a `./client` export unless repository ownership requires separate packages.

Host/Client is the runtime axis. Host composition/agent preset is the ownership axis. Decide them independently, then delegate plane, isolate-realm, and mount validation to `editing-cordis-compositions`.

Apply the package/client rules in Steps 4–5. The optional [expanded package and Client build reference](references/package-and-client-build.md) contains manifest examples and registration checklists when available; it is not required to understand the main workflow.

### 4. Implement lifecycle-safe source

For every Cordis half:

- use `ctx.get()` for optional Services and handle absence;
- declare Plugin `inject` only for true hard dependencies;
- register Events with `ctx.on()` and external subscriptions with `ctx.effect()`;
- retain or return every disposer from Services, Tools, Slots, timers, styles, themes, and handlers;
- keep process/page side effects inside the owning Fiber, never at module scope;
- make repeated mount → dispose → mount safe;
- call and return `next()` for Waterfall Events unless intentionally stopping the chain;
- extract only required scalar leaves from internal live objects; never serialize or persist whole Contexts, Services, Sessions, snapshots, Slot props, or Event payloads;
- version owned persistent data and wire contracts when compatibility matters;
- keep credentials outside source, logs, ordinary config, fixtures, snapshots, and Git.

Client UI must use queried Slots and official theme/style services. Avoid product DOM selectors and global browser mutation. A Client module dependency declared in `package.json#dsh.client.inject` is module-graph metadata; it is not a substitute for Cordis Service `inject`.

For dual-face communication, use the current repository's formal Remote/Service/wire seam. Keep payloads lossless JSON, errors structured, cancellation defined, and late results generation-safe. Dynamic Package-private `host.call` / `harness.handle` is not automatically the persistent package protocol.

### 5. Build from source

Follow the target repository's declared scripts rather than inventing commands.

Typical official-source order is:

```text
Host TypeScript aggregate / Host tsdown
        ↓
Client TypeScript aggregate / clientBundle or tsdown
        ↓
Web shell build when shell artifacts changed
```

Operational rules:

- Host and Client belong to separate TypeScript programs even when they share one npm package.
- Add new packages to the exact Host and/or Client aggregate used by adjacent packages.
- Client bundles normally originate at `src/client/index.ts(x)` and produce `lib/client.js` plus declarations/source maps according to repository convention.
- Prefer the repository's shared `clientBundle(...)` / tsdown configuration over a package-local one-off configuration.
- Cross-plugin Client runtime value imports must pass the repository purity gate; prefer Cordis Services for runtime coupling and type-only imports for erased type relationships.
- Do not hand-edit `lib`. Rebuild it and review the generated diff.
- If package metadata or Loader discovery is cached, rebuild and restart the process that owns the cache. HMR of code does not prove a changed `package.json`, exports map, `dsh.client`, composition, or dependency graph was rediscovered.

### 5A. Own the agent-driven development loop

For an agent-implemented change, prefer a deterministic one-shot build over leaving a development watcher running. `dev:web` is for a human who is repeatedly editing files; the agent should normally edit the requested batch, run the target package's focused checks and build, then activate and verify it itself.

1. Detect the existing Host process, profile, composition row, and exact installed Client bundle before changing runtime state. Do not start a second Web server.
2. Edit only source and tests, then run the narrowest repository-declared typecheck, test, and build that cover the change. Bound test workers and parallel browser sessions so the interactive machine retains CPU and memory headroom; on a resource-constrained host, start with two workers when the repository's test runner supports an explicit worker limit, then increase only when measured pressure remains low. Prefer a narrower supported command over inventing unsupported concurrency flags.
3. Determine whether the active profile consumes the source build directly or an isolated installed copy. If it consumes a tarball, `file:` snapshot, or profile-local package, run the repository's supported profile installer after the build; never copy into `node_modules` by hand.
4. For Client-only code changes, keep the Host running and verify the full HMR chain against the installed artifact: source and installed bytes match, the running graph observes the revision, the current page replaces the Plugin Fiber, and expected Slots/styles/handlers appear without duplicates. A successful watcher or installer command alone is not activation evidence.
5. If accessible runtime or browser diagnostics can complete verification, use them rather than asking the user to refresh or run commands. Ask for visual judgment only when the remaining question is genuinely perceptual.
6. For Host code, package metadata, exports, dependencies, composition discovery, or other restart-owned changes, build and install first, capture rollback and the actual launch command, then restart the existing process and verify cold activation. Do not make the user perform the restart when it is an authorized, necessary part of the requested implementation and the process owner is accessible.
7. Before reporting completion, settle every agent-owned background job and stop every agent-owned watcher, test runner, temporary server, and browser automation process. Verify that no owned descendant, temporary browser profile, or debugging port remains; parent-command completion alone is not cleanup evidence.

Only start a long-running watcher when the user explicitly wants an interactive manual-development environment or when continued agent work will immediately consume it. Track every agent-owned long-running process from launch with its job ID or PID, process group, purpose, temporary profile, port, and cleanup action. Install cleanup before browser or server work begins through a managed-job disposer, `try`/`finally`, or shell `trap`, and run it on success, failure, cancellation, or timeout. Terminate only exact owned jobs or process groups; never use broad name-based kills such as `pkill chrome`, and preserve an ambiguous or shared process until ownership is established from its parent, process group, cgroup, command markers, or user confirmation.

### 6. Wire and install without replacing the live runtime early

For an external plugin:

1. Build and test in its source repository.
2. Install the explicit local path, Git reference, tarball, or version into a staging/test profile when available. Relative paths are resolved from the command invocation directory; record the resolved source. Distinguish an isolated `file:`/tarball install from a direct source `link:`: Node follows source symlinks and may resolve runtime peers from the plugin's development `node_modules`, creating duplicate Cordis/DSH instances. When the source workspace installs Host peers as dev dependencies, prefer an isolated local package snapshot and verify `createRequire(installedEntry).resolve(peer)` points at the running DSH installation.
3. Inspect the composed config before booting.
4. If pnpm blocks a Git dependency's prepare script, add only the exact prompted `allowBuilds` key to the profile workspace configuration; never broadly allow dependency builds.
5. Switch the production/current profile only after the candidate passes applicable checks.

For official source/fork changes:

1. Build in the real worktree.
2. Verify that the existing DSH runtime actually launches from or consumes this checkout; a separate source checkout does not update a globally installed CLI by itself.
3. Keep the current process available until restart is required. Do not stop it merely to test compilation.
4. When restart is necessary, capture the current launch command/config and have a concrete rollback commit/artifact/profile before stopping it.

Use `editing-cordis-compositions` for persistent row placement and mount validation. A parsed YAML file or mounted row is not proof that the intended Service, Tool, Event, or Slot contribution exists. For a dynamic-prototype promotion or restart-sensitive rollout, copy the [promotion and verification record](templates/promotion-and-verification.md) into the owning task/repository and fill it with actual evidence; the template is not itself a completion claim.

### 7. Validate at the right layers

Run the smallest complete applicable set below. The optional [expanded testing, HMR, and runtime reference](references/testing-hmr-and-runtime.md) adds a detailed matrix when available:

1. static manifest and boundary checks;
2. target package typecheck/build;
3. focused unit and lifecycle tests;
4. generated artifact freshness/purity checks;
5. real Loader/composition activation;
6. expected Service/Event/Tool/Slot contribution;
7. dispose and remount without duplicate state;
8. Client load, error settlement, refresh, and dual-face failure paths when applicable;
9. existing GUI verification at its actual URL;
10. cold Host restart and automatic reactivation;
11. upgrade and rollback rehearsal when persistent data or platform versions change.

Check at least: manifest parse/name; root export; for Client packages `exports["./client"]`, `dsh.client.platform: "web"`, valid `dsh.client.inject`, Client source and generated bundle; published `files`; absence of source imports from `node_modules` or generated `lib`; repository-native build/purity freshness. The optional `scripts/verify_dsh_plugin.py <package-dir>` automates the advisory subset when available. Neither manual nor scripted static checks replace repository build, tests, purity gate, Loader test, or runtime verification.

### 8. Handle watcher, HMR, restart, and caches precisely

Do not promise hot updates until all applicable links are verified:

```text
source watcher rebuilds the correct artifact
→ running Host detects its revision
→ HMR transport reaches the current page
→ browser replaces the Plugin Fiber
```

- Client-plugin `pnpm run dev:web` is a rebuild watcher, not a replacement Web server.
- Client Fiber replacement loses plugin-local React state and does not automatically roll back on failure.
- Host HMR may reload a plugin module, but framework dependencies, package metadata, exports, composition, and aggregate membership may require a Host restart.
- apps/web shell and ordinary Web package changes require rebuilding affected shell artifacts and refreshing the existing page; Client-plugin HMR does not cover them by default.
- Metadata and module discovery may be cached at process boot. After changing `package.json`, `exports`, `dsh.client`, profile dependencies, bundle patches, composition rows, TypeScript aggregate membership, generated catalogs, or wire manifests, perform the owning build and a cold restart unless the current version explicitly documents live rediscovery.

### 9. Git, upgrade, and rollback

Before an upgrade, record source commit, upstream branch, package/profile versions, lockfile, composition diff, generated artifacts, data/wire format, and current runtime launch state.

- Work on a dedicated branch when the repository workflow permits; never switch away from unrelated dirty work.
- Keep functional source, generated outputs, tests, composition, and migrations reviewable. Avoid unrelated formatting.
- Do not assume Changesets. Detect the repository's current release mechanism. Official Harness currently uses repository-owned release scripts rather than a mandatory Changesets workflow, but re-check the target checkout.
- A commit is not a deployment, and a deployment is not a data rollback. Define rollback for source, lockfile, profile dependency, composition, generated artifacts, Host restart, Client refresh, and persistent data.
- Pre-release DSH versions may rename packages or reject old persistence formats. Re-read current `AGENTS.md`, package manifests, format versions, and upgrade tooling rather than promising compatibility from semver alone.
- Do not commit unless explicitly requested.

### 10. Report completion

Return:

- target classification and source repository;
- exact files changed;
- generated files and how they were produced;
- commands/checks run with results;
- running-runtime impact, watcher/HMR/restart actions;
- installation/composition state;
- unrun checks and why;
- upgrade/rollback path;
- remaining risks.

A build-only result is incomplete for a persistent plugin. Completion requires the applicable runtime and cold-start checks, or an explicit statement that they remain pending.

Before finishing a change to this Skill itself, run optional `scripts/validate_skill_resources.py SKILL.md` from this Skill directory when the script is available, or manually verify every local `references/`, `scripts/`, and `templates/` path. No dangling path is acceptable.

## Adjacent Skill boundaries

### `cordis-plugin-development`

Owns process-local dynamic Plugin design, Inspect → define → run/update, approval, diagnostics, and dynamic rollback. This Skill may promote a proven behavior but must reimplement it as maintained source; dynamic `pluginId` / `packageId` are not Git or package versions.

### `editing-cordis-compositions`

Owns Host versus agent-preset plane, shipped-preset protection, isolate realms, plugin rows, `standingKeyFor` mount validation, and real-session preset verification. This Skill owns the package implementation and delegates persistent composition topology to it.
