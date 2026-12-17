# Development

## Product invariant: independent operation

Yard is an independent Codex client and capability host. The target has three release gates:

1. Build, start, run the default tests and exercise all supported features with the Codex desktop App absent and stopped. Do not access its installation, private sockets or process.
2. Repeat in the same clean checkout without bundled upstream UI resources, prior build artifacts or another copy of the compiled App UI. No original UI JS, CSS, HTML, fonts or assets may be required by the production build or runtime. Remove the legacy renderer fallback. Use Yard's React/TypeScript UI, documented standalone libraries and public Codex CLI/App Server interfaces.
3. Compare shared UI surfaces against the installed Codex App UI with matching data, viewport, zoom, fonts and appearance. Read the reference version from `/usr/lib/chatgpt/resources/linux-package-metadata.json` (currently `26.1212.32238`). Check screenshots and computed styles in equivalent interaction states. List differences; an approximate match does not pass the 1:1 gate. Bundled runtime snapshots (for example `runtimes/app-tools/26.1013.40934/`) keep the version recorded in their own docs.

The original UI can be used in explicit comparison tests, separate from the default build and tests. During migration, keep the existing capabilities working, add no new snapshot dependencies, and list what still needs the snapshot. The Codex CLI, model provider, OS permissions and documented plugin runtimes remain prerequisites.

For each integration, verify the actual user action and capability lifecycle with the App installation unavailable. Closing the Yard page must preserve work owned by the persistent Yard service or Codex backend. Report supported platforms and remaining environment prerequisites precisely. Computer Use setup and service ownership are described in `docs/standalone-plugins.md`.

## Aligning behavior with the Codex App

Reconstruct the data flow before writing code. The App runs App Server raw items through a host adapter (external message conversion, retained MCP items), then a webview role/layout pipeline, then transcript rows and sections, then React rendering. Behavior belongs to the stage that owns it.

Align inputs, outputs and invariants, not minified identifiers. Minified names (`E1qr.O`, `Z8hx.x`) are tracing notes in comments or `docs/transcript-alignment.md`; Yard's public types and functions use plain domain names.

One transcript invariant stays fixed: raw row order never changes. Folding adds a `sectionKey` and hides section body rows; the header is inserted before the first folded row. When a change appears to need moving rows, the decision belongs to another stage.

Keep host conversion and webview presentation separate:

- Host projections replace or append external assistant messages for Orbit, Slackbot/Teamsbot, Aeon, iMessage and async messaging, and decide which raw items stay visible.
- The webview role table classifies items as `bubble`, `commentary`, `final`, `work` or `keep`; layout and fold only add grouping and status.
- Raw tool rows derive their activity label in `activity-status.ts`; React renders the label instead of inferring state from the tool kind.

Verify each behavior with a minimal item fixture (`input -> expected rows/blocks`) in `test/unit/workspace-transcript-alignment.test.ts` or the turn pipeline test that owns it. When comparing against the App, record the reference version, fixture data, viewport and interaction state in `docs/transcript-alignment.md`, together with the differences that remain.

## Development workflow

Run the npm commands below from the repository root. Keep development and validation in a focused topic branch and an isolated worktree, and preserve existing changes. The published repository contains the source, tests and runtime resources needed to build Yard independently.

Read README.md and CONTRIBUTING.md before changing the project. Use a focused topic branch and an isolated worktree for ongoing changes. Preserve existing user changes.

Production modules and new scripts use strict TypeScript. New UI uses React. Prefer the existing Codex transport and host interfaces over a second implementation of the same capability.

Run `npm run typecheck` and `npm test` for code changes. For migrated UI, also exercise the actual feature with the replaced snapshot resources blocked. Use an isolated Codex CLI backend with a loopback model fixture for integration validation. Record the actual CLI/daemon version separately from the App UI reference version.

The separate conversation tool adapter and kernel are under `runtimes/app-tools/`; original Node REPL/Sky resources are under `runtimes/computer-use/`. Preserve upstream notices for retained components and update THIRD_PARTY.md as dependencies change. Never commit `.local/`, `.env`, credentials, user conversations, or private validation artifacts. Do not restart a shared instance or modify the user's Codex/Chrome configuration as part of ordinary testing.

The canonical file/browser/computer plugins under `plugins/` preserve original names and resources. Their upstream notices remain in force; project-authored runtime loaders and lifecycle adapters must stay separate from copied code. The old `yard-*` packages are retained for existing installations and are no longer in the marketplace catalog. Update `docs/standalone-plugins.md` when changing supported platforms or prerequisites.
