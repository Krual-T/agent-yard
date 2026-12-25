# Agent Yard Workspace Reference

Detailed behavioral specifications, limits, and operational notes extracted from the main README.

## Versions & Protocol Compatibility

| Component | Version | Role |
| --- | --- | --- |
| Codex CLI | `0.169.1` | Required for persistent side chats and native parent/child thread relationships |
| Codex CLI | `0.164.0` | Verified desktop-free deployment: automatic backend startup, web interface, and real model reply |
| Codex CLI | `0.163.0` | Verified local and SSH conversations, files, terminals, and browser integration |
| Codex App interface | `26.1013.40934` | Fixed UI reference and resource snapshot tracked in Git |
| Node.js | `>=24.5` | Tested with `24.16.0`; server platform currently validated on Linux x64 |

- Project, membership, pin, and section migration is verified with Codex CLI `0.156.0` and `0.164.0`.
- Read receipts require the `0.164.0` protocol. Older SSH backends retain their existing Yard sidebar state and migrate after an upgrade; connecting does not upgrade a remote host's CLI.
- The interface and tool adapter change only when their Git snapshot is updated; local Codex App updates do not replace them.
- The original interface contacts external configuration and event services, and normal Codex requests use your configured model provider. Set standard proxy variables (`HTTPS_PROXY`, `NO_PROXY`) if your network requires them.

## Sidebar Startup, Read State & Subscriptions

- **Initial sidebar paint**: Opens with up to 50 current local conversations read directly from the backend while the full workspace loads. You can select a conversation immediately; the workspace preserves that selection at handoff. SSH lists and the composer come online as the full workspace starts.
- **Unread ranking**: Unread state comes from `app-server` using revision-guarded updates shared across clients. Under chronological sorting, loaded conversations rank unread inactive threads first, active threads second, then other threads (newest first within each group). Pinned and explicit manual orders stay in place. See [state-ownership.md](state-ownership.md).
- **Preview limits**: Each project previews 5 chats and Recents previews 20. Loaded working, unread, waiting-for-input/approval, and currently open chats remain visible beyond that preview. Collapsed projects and groups display activity counts for their loaded chats.
- **Idle subscription cache**: The React workspace keeps up to 10 ordinary idle conversation subscriptions per page and host, releasing them after 3 hours idle. Visible conversations, active tasks, unsent drafts, pending writes, and unanswered requests remain subscribed.
- **SSH profiles**: Discovery reads explicit aliases from the server's `~/.ssh/config` and its `Include` files. Manual profiles live in Yard's `yard-state.json`; chat pins and their order live in the selected host's native Pinned section.
- **Turn history & stall recovery**: Local and SSH chats open at the latest content with two turn summaries; running turns also read recent activity pages so completed commentary appears while Work loads remaining steps lazily. After two minutes without observed progress, Yard lets you stop the task or copy a continuation draft (extracted from up to 5 recent turn summaries, omitting image data) for a new chat on the same host.
- **Hook stats**: View finished Hook invocations in **More actions → Hook stats** after a turn ends (including turns without a final reply). Prompt-blocking reasons and Stop feedback remain visible in the transcript.

## Web Pages in the Side Panel

- Ordinary clicks on web links in conversations open in the right panel; modified clicks (`Ctrl`/`Cmd`) and external-browser actions open in the visiting device's browser. Auth flows and links outside conversations keep opening externally.
- **New tab** offers one central file/URL search box; the address bar and navigation controls appear once a page opens. Reloading Yard restores submitted URLs. Cross-origin navigation inside an embedded site cannot update Yard's address bar or history.
- **Automatic Tailscale previews**: When `AGENTS_PUBLIC_ORIGIN` is the host's Tailscale HTTPS address, loopback development links in local conversations automatically get a temporary HTTPS forwarding entry and open in the right panel. Assets, APIs, SSE streams, and WebSockets pass through. Entries expire after 45 minutes without active traffic, and stopping or crashing Yard cleans up its own entries. Requires a connected Tailscale CLI with HTTPS and Serve permission on Linux/macOS. See [development-previews.md](development-previews.md).
- **Framing & embedding**: External sites must permit framing via `frame-ancestors` / `X-Frame-Options`. Yard itself allows same-origin embedding by default; to embed a directly accessed preview instance inside another Yard deployment, set `AGENTS_EMBEDDING_ORIGINS` **on the preview instance** to space-separated exact trusted parent origins (e.g. `"http://127.0.0.1:8765 https://workbench.example.com:8765"`).

## Pasting & Dropping Files

- Paste copied files or drop them onto the composer to upload bytes (preserving filenames) to local or SSH conversations.
- Limits: ordinary files up to **64 MiB** (staged directly to SSH hosts to avoid large browser WebSocket payloads); clipboard images up to **10 MiB**. Switching conversations mid-upload discards pending uploads.
- **Long text paste**: Pasting `>= 5,000` characters creates a `Pasted text.txt` attachment with an excerpt and character count (up to `25,000` characters can be moved back into the editor). Completed pasted attachments survive draft reloads.

## Composer Commands, Formatting & Appearance

- Type `/` to search commands, enabled skills, and installed plugins (`Model`, `Permissions`, `Plan`, `Chat`, `Compact`, `Status`, `MCP`, `Goal`, `Init`).
- Type `$` for skills or `@` for workspace files/folders, saved chats, Apps, plugins, MCP resources, and open web pages. Selected text in file previews and rows in Yard's file tree can be added or dragged into the composer.
- **+** menu offers files, folder uploads, Goal actions, and installed plugins. Microphone button inserts editable speech dictation using the browser's recognition service. See [composer-input.md](composer-input.md).
- **Live Markdown shortcuts**: Headings, quotes, lists, tasks (`Shift+Enter` continues lists), fences, bold, italic, strikethrough, and inline code format live while typing; plain-text paste stays literal.
- **Appearance & custom fonts**: **Settings → Appearance** configures system/light/dark palettes, accent/surface colors, and UI/code fonts. Built-in Latin fonts include Inter and JetBrains Mono. Place licensed fonts under `public/fonts/` (and restart) or upload TTF/OTF/WOFF/WOFF2 files up to **32 MiB** each into `AGENTS_DATA_DIR/fonts/` (shared across devices on that instance).

## File Previews, Editing & Document Network

- **Split file view**: Resizable file tree on the right and rendered document on the left (narrow viewports `< 768px` switch to full width with a toolbar tree toggle). Context menu provides **Open file**, **Save as**, **Copy path**, **Copy file contents**, and reveal in tree. Large Markdown files stream the first **64 KiB** and parse remaining sections off the main thread; line links open a 1,000-line source window.
- **In-tab text editing**: Choose **Edit file** or click the pencil icon to edit UTF-8 text files up to **10 MiB** on local or SSH hosts. **Save** (`Ctrl/Cmd+S`) checks content version to avoid clobbering concurrent changes. **Rename…** (`F2`) renames within the directory without overwriting existing files.
- **Office, PDF, HTML & Notebooks**:
  - `.docx`, `.xlsx`, `.pptx`, `.csv`, `.tsv`, `.xlsm`, `.pdf`, and saved `.ipynb` notebooks render using checked-in engines. Binary reads use HTTP up to **64 MiB** (Office importer requests up to **40 MiB**). Legacy `.doc`/`.xls`/`.ppt`/ODF files download for local apps.
  - `.xlsx` and `.pptx` up to **10 MiB** support in-tab editing, conflict-checked Save, and PDF export (30-minute session TTL). `.xlsm` stays read-only with explicit `.xlsx` export. Word selections/comments can populate an editable chat draft.
  - Self-contained UTF-8 HTML previews and `http://localhost:<port>/*.html` links render in an isolated sandbox up to **64 MiB** (inline visualizations retain a **5 MiB** limit).
  - Markdown supports tables (streaming without outer pipes), task lists, Mermaid, inline/block math, superscripts (`<sup>2</sup>` / `^2^`), collapsible YAML frontmatter metadata, image zoom, and Yard's interactive HTML embed extension (`![Description](./diagram.html)` up to 5 MB).
- **Document Network (`Files → 文档网络`)**:
  - Obsidian-style interactive canvas graph (wheel zoom, node drag, local neighborhoods, Barnes–Hut force simulation in Web Workers).
  - Tracks Markdown/reference links, `[[wikilinks]]`, aliases, and optional frontmatter sources; distinguishes body citations from directory navigation; flags missing, ambiguous, outside-scope, unscanned, and unreadable targets.
  - **文档洞察** summarizes folder/tag distribution, most-cited entry pages, links to review, and recent modifications.
  - Caches up to 3 snapshots in browser-session memory, skips hidden/symlink/dependency folders, caps files at 256 KiB, and reports incomplete scans at 2,000 docs / 500 dirs / 8M source characters.

## Port Forwarding

Open the top-left **Agent Yard menu → 端口转发管理** and associate the browser with its receiving device once (devices reuse **Settings → Connections**, plus the Yard host itself).

- Yard relays TCP services (HTTP, databases, SSH) through SSH with a reverse listener on the receiver's `127.0.0.1:<local port>` while private keys stay on Yard.
- Closing browser tabs keeps tunnels active; restarting Yard or changing an SSH profile stops active tunnels while preserving saved rules.
- Receiver requires an SSH server authorizing Yard with TCP forwarding enabled (e.g., OpenSSH `sshd` or Termux `sshd`); Yard requires an OpenSSH client with `ControlMaster` support.

## Standalone Plugins, Scheduled Tasks & Browser Notifications

- **Plugins**: Cloud plugin access is **off by default** so opening chats never blocks on cloud directories. Enable under **Settings → Plugins → Cloud plugin access** (supports optional HTTP proxy URL or local port such as `7897`). Local conversations receive directory-scoped session overrides without mutating shared `config.toml`. Full platform and runtime prerequisites: [standalone-plugins.md](standalone-plugins.md).
- **Scheduled tasks**: Stored in Yard's own data directory (independent of Codex App). After downtime, overdue tasks run once and advance to the next future slot; unfinished runs block overlapping runs, and uncertain writes require manual recovery rather than blind retries. See [scheduled-tasks.md](scheduled-tasks.md).
- **Browser notifications**: Enable per browser under **Settings → General → Notifications** (`开启本设备通知` + `测试通知`). Uses Web Push + Service Worker with private VAPID keys in Yard's data directory. See [browser-notifications.md](browser-notifications.md).
