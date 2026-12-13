# Yard releases and startup

Run commands from a permanent Yard checkout with Node 24.5+, npm, Git history and local tags. The server uses the checkout's .env and .local/chrome.env. Keep that checkout in place. Use absolute paths in .env for persistent data. Backup the data directory before migration.

## Local release

- Run `npm run check` to validate version history, TypeScript and tests. Use `npm run check:commits -- --message "fix(yard): correct login"` to check a proposed subject. An existing commit-msg hook may invoke `node <yard>/scripts/release.ts --message-file <absolute-message-path>` from the Yard directory. No global hooks are installed.
- `npm run release -- --dry-run` prints the development version and the next local tag. History starts at the commit introducing the release script. The first release uses the package version as its baseline. Only Yard changes count. Use feat for minor, fix/perf/revert for patch, ! or BREAKING CHANGE for major. docs/test/refactor/style/ci/build/chore do not bump alone.
- `npm run release` checks a clean Yard tree and empty index, runs tests and build, updates the root package and lock, writes CHANGELOG.md, commits and creates an annotated local tag. Review before pushing. Standalone tags use vX.Y.Z. Nested tags use agent-yard/vX.Y.Z. Keep the commit and tag together. No automatic remote writes.
- To recover from an interrupted release, inspect git status, log and tags before retrying. Never retarget a published tag.

## Service

Use Linux with systemd user sessions, loginctl, flock, tar and Codex on PATH. On WSL2 enable systemd and Windows interop first. Check `npm run service -- doctor` for service ownership, data, lingering and Codex. Existing unmanaged services block installation. During a planned idle window stop the old transient unit and verify its fragment is gone before switching.

1. Preview with `npm run service -- install --dry-run`. Install with `npm run service -- install`. First install uses the highest stable local tag reachable from HEAD. Repeated install retains the installed tag. This enables user lingering if needed.
2. On WSL, auto detects common WSL tasks and startup commands. Choose `--wsl-mode external` for existing keepalive or `--wsl-mode managed` for the interactive Windows logon task. The task runs a locked foreground sleep. WSL startup wrappers may not be detectable. Windows desktop control still requires an interactive session.
3. During idle time use `npm run service -- deploy --tag v0.3.0`, `--latest` or explicit clean `--head`. Deployment can restart Yard. It builds a Git archive in a staging directory under the user data home, switches current and checks the local HTTP server. Use `npm run service -- rollback` to swap current and previous. Data and schema changes are outside rollback.
4. Available commands include status, versions (reachable tags), logs, start, stop, restart and uninstall. Uninstall retains data, releases and user lingering. Changing .env may require restart. Use the native tools registration instructions in native-app-tools.md for existing MCP mounts. No global Codex configuration is written.
