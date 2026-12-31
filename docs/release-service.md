# Yard releases and startup

Run commands from a permanent Yard checkout with Node 24.5+, npm, Git history and local tags. The server uses the checkout's .env and .local/chrome.env. Keep that checkout in place. Use absolute paths in .env for persistent data. Backup the data directory before migration.

## Local release

- Run `npm run check` to validate version history, TypeScript and tests. Use `npm run check:commits -- --message "fix(yard): correct login"` to check a proposed subject. An existing commit-msg hook may invoke `node <yard>/scripts/release.ts --message-file <absolute-message-path>` from the Yard directory. No global hooks are installed.
- `npm run release -- --dry-run` prints the development version and the next local tag. History starts at the commit introducing the release script. The first release uses the package version as its baseline. Only Yard changes count. Use feat for minor, fix/perf/revert for patch, ! or BREAKING CHANGE for major. docs/test/refactor/style/ci/build/chore do not bump alone.
- Run `npm run hooks:install` once per clone. It updates Yard's `commit-msg` and `pre-push` checks and removes only Yard's old automatic `post-commit` and `post-merge` hooks. `--automatic` is accepted for compatibility. Custom hooks are preserved; use your hooks manager if configured. Neither check builds or modifies history.
- `pre-push` checks the actual commit being sent to `main`, not your checkout. It blocks pending releases, not topic branches, deletions or non-bumping changes after a release. For an intentional unreleased backup use `YARD_ALLOW_UNRELEASED_PUSH=1 git push origin main`.
- `npm run release` rejects unfinished Git operations. For a pending release it requires a clean tree and index, runs `npm run check` (one host build), updates package versions and CHANGELOG.md, commits and creates an annotated local tag. Standalone tags use `vX.Y.Z`; nested checkouts keep `agent-yard/vX.Y.Z`. A local transaction error rolls back the files, index, commit and new tag.
- `npm run release -- --push` on `main` sends HEAD and the release tag together using atomic push to `origin` (override with `--remote <name>`). `npm run release -- --dist` packages a tagged HEAD locally via `publish.ts --tagged`. Combine `--dist --push` to package before pushing. Packaging or push errors leave the local release intact; retry without recreating it.
- To recover from an interrupted release, inspect git status, log and tags before retrying. Never retarget a published tag.

## Service

Use Linux with systemd user sessions, loginctl, flock, tar and Codex on PATH. On WSL2 enable systemd and Windows interop first. Check `npm run service -- doctor` for service ownership, data, lingering and Codex. Existing unmanaged services block installation. During a planned idle window stop the old transient unit and verify its fragment is gone before switching.

1. Preview with `npm run service -- install --dry-run`. Install with `npm run service -- install`. First install uses the highest stable local tag reachable from HEAD. Repeated install retains the installed tag. This enables user lingering if needed.
2. On WSL, auto detects common WSL tasks and startup commands. Choose `--wsl-mode external` for existing keepalive or `--wsl-mode managed` for the interactive Windows logon task. The task runs a locked foreground sleep. WSL startup wrappers may not be detectable. Windows desktop control still requires an interactive session.
3. During idle time use `npm run service -- deploy --tag v0.3.0`, `--latest` or explicit clean `--head`. Deployment switches `current`, checks `/api/yard/health` (falling back to `/` for legacy releases), and reloads or restarts Yard. When the systemd unit has not changed and the running instance is managed by `.local/supervisor.mjs`, deployment sends `systemctl --user reload` (`SIGUSR2`) for a zero-downtime blue-green worker switch and verifies `X-Yard-Boot-ID` rotation; otherwise it falls back to `systemctl --user restart`. Use `npm run service -- rollback` (or `yard rollback --version vX.Y.Z`) to restore an earlier release. Data and schema changes are outside rollback.
4. Available commands include status, versions (reachable tags), logs, start, stop, restart and uninstall. Uninstall retains data, releases and user lingering. Changing .env may require restart. Use the native tools registration instructions in native-app-tools.md for existing MCP mounts. Only explicit repair or registration commands write Codex configuration.

`npm run service -- prepare --latest` builds an archive without switching a running instance. `update` is a deploy alias. Set a persistent port with `--port`, or rebuild with `--force`. Successful switches keep three releases including current and previous. Use `prune --dry-run` to inspect cleanup.

The Settings page and GET /api/yard/version show the build version. `doctor --fix` uses the daemon's versioned configuration API and private backup to repair known local Yard adapter paths for the same socket. It leaves custom servers and absent registrations alone. WSL auto reuses an explicit startup task running sleep infinity for the selected distro and prompts for a policy for ambiguous commands.

## Process supervision, blue-green reload and ACP isolation

Release builds bundle `.local/supervisor.mjs`, `.local/host-server.mjs` and `.local/configure-native-tools.mjs` alongside `.local/acp-daemon.mjs`. Managed `agent-yard.service` units run `.local/supervisor.mjs` as the resident `MainPID` with `ExecReload=/bin/kill -USR2 $MAINPID` and `YARD_SUPERVISOR_ROOT`:

- **Zero-downtime blue-green handoff**: The resident supervisor owns the Linux data-directory abstract lock and TCP listener (`pauseOnConnect`). On `SIGUSR2` or an in-app restart request, it runs `node <target>/.local/host-server.mjs --check` (`{"ok":true,"protocol":"yard-graceful-v1","version":"..."}`), warms up the replacement worker in standby, pauses new socket dispatch into a bounded queue while the retiring worker quiesces schedulers/Unix sockets and flushes state, activates the replacement worker to take over queued connections, and drains the retiring worker (sending WebSocket `1012 Service Restart`). If warmup fails, the active worker continues uninterrupted; if activation fails, the supervisor restores `current` and spawns a recovery worker. Rollbacks to legacy pre-supervisor releases degrade cleanly to an unsupervised handoff.
- **Standalone ACP daemon (`agent-yard-acp.service`)**: The ACP daemon intentionally remains a separate systemd unit outside the web supervisor cgroup. Live `agy acp` child processes and approval states cannot be migrated across daemon processes, and isolating its cgroup ensures web reloads or `.env` restarts never terminate active ACP sessions. Deployments compare `.local/acp-daemon.sha256` and skip unchanged daemons, defer when active turns or pending approvals exist, and expose `yard acp-restart` / `npm run service -- acp-restart` for explicit restarts when idle.
- **Running releases inside a live Yard/ACP session**: Automated tests start isolated Yard servers and must not inherit the live session's `AGENTS_ACP_SOCKET`, `AGENTS_DATA_DIR`, `PORT`, or `YARD_COMPUTER_DISPLAY`. When running `npm run release` or `npm run release:auto` from inside a Yard/ACP shell, sanitize the environment first:

```sh
env -i HOME="$HOME" USER="$USER" PATH="$PATH" SHELL=/bin/bash npm run release:auto
```

## Explicit publishing and independent upgrades

Use `npm run release -- --dist` or the explicit `npm run release:auto` command on main to produce a slim Linux archive (`~31 MB`, excluding `node_modules/`, `test/`, `docs/`, `packages/web-ui/` and Windows-only Sky binaries), optional content-addressed WSL Sky runtime archive (`yard-runtime-win32-sky-<sha12>.tar.gz`, cached once under `$XDG_DATA_HOME/agent-yard/shared-runtimes/<sha256>/`), and `latest.json` in the user data home under `agent-yard-dist` (retaining the 5 most recent archives unless `YARD_DIST_KEEP_ALL=1`). Builds run synchronously. Copy the archives first and `latest.json` last to a trusted HTTPS directory to distribute a release. Publishing never invokes service management.

For a new machine use the matching Linux architecture, Node 24.5 or later, tar, flock, systemd user sessions and a signed-in Codex CLI. Obtain the archive and `latest.json` from a trusted source and verify the SHA-256 before extracting it. From the directory containing both files, run the following after extraction.

```sh
YARD_FEED="$PWD" node yard/scripts/yard.ts setup
~/.local/bin/yard install
```

YARD_FEED may instead name an HTTPS directory containing `latest.json`. Setup saves that choice. Keep local feeds available or refresh them with a newer pair of files. Add `~/.local/bin` to PATH. Use `yard check`, `yard status`, `yard update --dry-run`, `yard download`, `yard apply`, `yard apply --local-dir <dir>`, `yard update`, `yard rollback`, `yard rollback --version vX.Y.Z`, `yard acp-status` and `yard acp-restart`. `yard download` streams to disk across all proxy modes (`system`, `direct`, `manual`), verifies SHA-256 via streaming hash, extracts, runs `--check` preflight, and writes staged progress (`checking` → `downloading` → `verifying` → `extracting` → `preflight` → `ready`). `yard apply --local-dir <dir>` activates a verified local directory with zero outbound network requests. The Settings view and sidebar update dialog share one state store, read pure-local `GET /api/yard/health` (`X-Yard-Boot-ID`) to reload immediately after worker rotation, and expose one-click rollback to up to 3 recent older versions (`GET /api/yard/rollback-versions` / `POST /api/yard/rollback`, instant when already present in `releases/` or downloaded on demand). No Git checkout or npm install is required by the consumer. Git-based development deployments remain under `npm run service`.

### WSL startup preflight

Both installers check PID 1 before downloading or changing services. Exit code 2 means setup needs attention. If /etc/wsl.conf already requests systemd, wait until the distribution can safely restart. Otherwise use sudoedit to set systemd=true in its [boot] section. The installer prints distribution-specific PowerShell commands and never terminates WSL itself. Restarting Windows alone does not register Yard. Reopen the distribution as its usual user and rerun the install command with the original options. If systemd is running but the user manager is unreachable, check the user session instead of editing wsl.conf again.

## GitHub Releases

After a stable vX.Y.Z tag is pushed to the standalone GitHub repository, CI checks the matching version and runs the tests before building a Linux x64 archive. The release job uploads the archive and latest.json together. Local commits never upload or install anything. The public download links are at https://github.com/Krual-T/agent-yard/releases/latest.

New clients default to GitHub. Extract the verified distribution and run `node yard/scripts/yard.ts setup`, followed by `yard install`. Do not set YARD_FEED unless using a mirror. A saved feed or YARD_FEED overrides GitHub. Settings → General checks for releases on open and hourly while open. Manual checks bypass the 15-minute cache. `yard check` requests a fresh manifest. The sidebar update button and Settings offer download and restart as separate steps: download writes the verified release into `releases/v<version>-<node>` and shows a progress ring, then restart activates it only when that directory's manifest commit and version match the remote latest release. The same directory is where `npm run service -- prepare --tag vX.Y.Z` (or `--head`, matched by commit) builds locally, so a developer build skips the download step and enables restart directly. A release directory written by either path is recognized after reload. The package URL is pinned to the reported version and the SHA-256 and package identity are checked before activation.

### Update proxy

In Settings → General → Software updates choose System environment (default), No proxy or Manual. For Manual enter an HTTP(S) address including its port without credentials. On WSL choose Windows host to use the Windows loopback proxy through curl.exe. Current system and No proxy use curl. The executables must be available on the server PATH. Test connection reads the release manifest without saving. Save proxy applies to future checks and packages, without a service restart. Local filesystem feeds bypass proxies; the test uses GitHub for a local feed.

The server and CLI share `$XDG_DATA_HOME/agent-yard/update-proxy.json` (default `~/.local/share/agent-yard/update-proxy.json`). Refresh a pre-feature CLI once with `node ~/.local/share/agent-yard/current/scripts/yard.ts setup` after upgrading. No other process environment is changed.
