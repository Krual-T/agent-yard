# Repository, Git, Upgrade, and Rollback Workflow

## Identify the real source

Distinguish four states:

- **official/fork worktree:** Git metadata, workspace manifests, source, root scripts, and repository instructions exist;
- **external plugin repository:** a source-controlled package with its own build/release policy;
- **global DSH installation:** published `@deepseek-ai/dsh` under a global `node_modules` tree;
- **profile installation:** package dependencies and composition under a DSH profile.

Never edit the last two. Their manifests are useful evidence about the installed contract, not authoring locations.

## Baseline before editing

Record:

```text
pwd
repository root
branch and HEAD
working tree status
remotes and fetch/push URLs
upstream tracking branch and ahead/behind state
target package version
installed profile version/path
lockfile identity
composition row and overlays
current launch command/process/GUI URL
persistent data/wire format version
```

Read all applicable `AGENTS.md` files. Do not change branches if unrelated dirty work exists. Do not reset, clean, stash, amend, rebase, commit, push, tag, or publish without explicit authorization.

## Branch and upstream discipline

For an official fork:

- distinguish `origin` from the canonical upstream remote;
- fetch only when current remote information is needed and network access is authorized;
- identify the merge base and local-only commits before upgrading;
- make source changes on a dedicated branch when permitted;
- keep fork adaptations narrow and documented so upstream rebases/merges expose conflicts clearly.

For an external plugin:

- pin the DSH compatibility baseline in documentation or tests;
- avoid importing internal paths without an explicit maintenance decision;
- isolate DSH-specific adapters from business logic;
- do not assume a prerelease semver range proves compatibility.

## Commit organization

Even when no commit will be created, structure the diff so it could be reviewed as:

1. source and public contract;
2. tests;
3. generated output produced by named commands;
4. composition/profile wiring;
5. migration and compatibility notes.

Avoid unrelated formatting. Follow the target repository's generated-file and lockfile policy. A successful Git hook is not a substitute for package tests, build, snapshots, docs synchronization, or runtime checks.

Do not assume Changesets. Detect the current release mechanism from repository scripts and workflow files. The official Harness repository has used repository-owned release tooling and family-version/packed-install verification; re-check the target checkout rather than freezing that observation into a command.

## Upgrade workflow

1. Capture current source, installed, composition, runtime, and data baselines.
2. Read target tag/commit instructions, package manifests, format versions, and migration tools.
3. Compare package names, exports, `dsh.client`, Services, Events, Slots, Tools, wire contracts, and persistence formats.
4. Rebuild from `src`; do not carry old `lib` forward as authoritative source.
5. Run focused tests and the repository's relevant generated/purity gates.
6. Install into a test profile or candidate environment when possible.
7. Validate real Loader activation, GUI behavior, disposal, and cold boot.
8. Switch the current runtime only after a rollback target exists.

Pre-release DSH may rename/repackage APIs and may reject unknown or old persistence formats instead of migrating them. Verify actual compatibility; do not promise it from version ranges.

## Rollback layers

A complete rollback may require all of:

- source commit/branch;
- package version or local path;
- lockfile;
- profile dependency and bundle list;
- Cordis composition/overlays;
- generated Host/Client/Web artifacts;
- Host restart and Client refresh;
- settings/config schema;
- persistent data or migration reversal.

Code rollback is unsafe when the newer version has written data the older version cannot read. Before deployment, choose one:

- backward-compatible reader;
- reversible migration with backup;
- forward-only upgrade with an explicit no-downgrade warning.

## Completion evidence

Report exact changed files, generated commands, checks, installation target, runtime actions, unrun checks, and rollback steps. Do not call a plugin fully complete when only source/build checks have passed and cold runtime verification remains pending.
