# Verification & Browser Test Suites

Portable unit and integration checks run via:

```bash
npm ci
npm run typecheck
npm test
npm run test:app-tools
```

`npm test` builds host bundles and uses disposable backends without touching personal conversations or external accounts.

Below are the targeted UI and isolated-CLI verification harnesses under `scripts/verify/`. Run heavy browser checks under the shared lock (`flock /tmp/agents-workbench-heavy.lock ...`) when running concurrently. Evidence is written under git-ignored `.local/<suite>/`.

> **Caution**: Live verification scripts in `scripts/verify/verify-*.ts` that target a real configured CLI backend may create real conversations or run commands. Inspect a script's environment variables before pointing it at a personal account.

## Startup, Sidebar & Read State

- **`npm run test:startup:ui`**: Measures three cold/reload pairs against 180 synthetic conversations, 5 projects, and 3 simulated SSH hosts. Add `-- --check-handoff` to verify selection handoff during startup. Env: `AGENTS_STARTUP_SOURCE`, `AGENTS_STARTUP_CONFIGURATION`. Evidence: `.local/sidebar-startup/`.
- **`npm run test:read-state:cli`**: Uses an isolated Codex CLI (`0.164.0`), scripted loopback model provider, and two Chromium contexts to verify unread priority ranking, automatic/manual read marks, synchronization, and legacy marker cleanup. Env: `AGENTS_READ_STATE_EVIDENCE`. Evidence: `.local/thread-read-state/`.
- **`npm run test:host-preferences:ui`**: Checks SSH addition, sidebar pins, archive persistence, and restoration. Uses synthetic backend by default; optional live fixture env: `AGENTS_TEST_CODEX_SOCKET`, `AGENTS_TEST_CODEX_HOME`, `AGENTS_TEST_THREAD_ID`, `AGENTS_LIFECYCLE_ACTIVE=1`, `AGENTS_TEST_CHROMIUM`, `AGENTS_TEST_CONFIGURATION_SNAPSHOT`.
- **`npm run test:new-chat:ui`**: Checks optimistic project/global first-message opening while backend creation is pending. Env: `AGENTS_NEW_CHAT_ENTRY=global`, `AGENTS_NEW_CHAT_KEY=Control+Enter`. Pass `-- --source` to hold creation replies in the React workspace and test draft retention/rejection recovery. Evidence: `.local/new-chat-navigation/`.

## Conversation History, Navigation & Progress

- **`npm run test:history:ui`** / **`npm run test:history:cli`**: Verifies latest-two-turn summary loading, pending model/MCP decoupling, lazy Work expansion, cached toggles, and scrolling up. Pass `-- --baseline` on UI mode to compare against the previous three-full-turn reader. Evidence: `.local/conversation-history/`.
- **`npm run test:message-navigation:ui`** / **`npm run test:message-navigation:cli`**: Verifies the conversation message rail against a 132-turn fixture (hover preview, click/drag, `Alt+Up/Down`, distant window restore). Pass `-- --reference` for pinned viewport checks. Evidence: `.local/message-navigation/`.
- **`npm run test:turn-progress:ui`**: Checks silent waits, retry events, resumed output, continuation drafts, interruption, and phone layout. Evidence: `.local/turn-progress/`.

## Files, Previews, Composer & Mobile

- **`npm run test:previews:ui`**: Starts an isolated real CLI and loopback provider to verify Word (`>10 MiB`), Excel, PowerPoint, PDF, HTML, Markdown, and CSV previews, source switching, and byte-exact downloads. Env: `AGENTS_TEST_CONFIGURATION_SNAPSHOT`, `AGENTS_PREVIEW_DOCX`, `AGENTS_PREVIEW_DOCX_TEXT`. Run `AGENTS_PREVIEW_SSH=1 npm run test:previews:ui -- 说明.md` to verify Markdown image host routing over loopback SSH. Evidence: `.local/file-previews/`.
- **`npm run test:file-paste:ui`**: Uses two isolated real CLI backends, a loopback provider, and a temporary OpenSSH server to verify file paste/drop, exact upload bytes, and 64 MiB local/SSH transfers. Requires OpenSSH client/server tools. Evidence: `.local/file-paste/`.
- **`node scripts/verify/verify-file-appearance.ts`** (after `npm run build:host`): Checks composer shortcuts, attachment titles, text editing/rename, large Markdown reads, and appearance settings. Flags: `--reference` (pinned renderer), `--serve` (opens the synthetic workspace at `http://127.0.0.1:18765` without touching your Codex daemon).
- **`npm run test:mobile-input:ui`**: Checks touch input across 9 viewports (including iPhone 15 and iPhone 17 in both orientations at DPR 3 with synthetic `VisualViewport` events). Physical iOS/Android focus-zoom and keyboard behavior still require device validation.

## Embedded Browser, Port Forwarding, Automations & Notifications

- **`npm run test:embedded-browser:ui`**: Verifies side-panel web rendering, forms, navigation, reload recovery, and frame-refusal handling. Add `AGENTS_EMBEDDED_TAILSCALE=1` to test real temporary Tailscale HTTPS Serve entries (requires connected Tailscale CLI with HTTPS/Serve permissions). Env: `AGENTS_EMBEDDED_TEST_SOCKET`, `AGENTS_EMBEDDED_TEST_CODEX_HOME`, `AGENTS_EMBEDDED_TEST_THREAD`, `AGENTS_EMBEDDED_CREATE_THREAD=1`, `AGENTS_EMBEDDED_EVIDENCE`. Evidence: `.local/embedded-browser/`.
- **`npm run test:port-forwarding:ui`**: Uses a disposable OpenSSH server/keys, isolated CLI, and Chromium to verify SSH port forwarding, conflicts, page-independent tunnels, and rule persistence. Requires `ssh`, `ssh-keygen`, `sshd`, CLI, and Chromium. Env: `AGENTS_TEST_SSHD`, `AGENTS_TEST_BROWSER_WS`. Evidence: `.local/port-forwarding/`.
- **`npm run test:automations:ui`** / **`npm run test:automations:cli`**: Checks Scheduled page UI, headless scheduling with no browser open, restart recovery, and delayed approvals. Env: `AGENTS_TEST_CODEX_BIN`, `AGENTS_TEST_CHROMIUM`. Evidence: `.local/automations-*`.
- **`npm run test:notifications:ui`**: Verifies Notification settings, tablet layout, and Service Worker push delivery via CDP push injection after all Yard pages close. Evidence: `.local/browser-notifications/`.
