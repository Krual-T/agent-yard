<div align="center">

<img src="public/brand/icon.svg" alt="Agent Yard" width="68" height="68" />

# Agent Yard

**A self-hosted browser workspace and multi-agent control plane for Codex & Antigravity (ACP) — local & SSH daemons, cross-harness thread lineage, in-tab file editing, and background automations.**

[English](README.md) · [简体中文](README.zh-CN.md) · [Workspace Reference](docs/workspace-reference.md) · [Security](SECURITY.md)

<p>
  <img alt="Node.js >=24.5" src="https://img.shields.io/badge/Node.js-%3E%3D24.5-111827?style=flat-square&logo=nodedotjs&logoColor=85B5FF">
  <img alt="Harnesses" src="https://img.shields.io/badge/Harnesses-Codex%20%2B%20ACP%20(Antigravity)-193B65?style=flat-square">
  <img alt="MCP" src="https://img.shields.io/badge/Control%20Plane-yard--mcp%20%2B%20OAuth%20HTTP-111827?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-111827?style=flat-square"></a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png" />
  <img src="docs/assets/hero-light.png" alt="Agent Yard browser workspace showing SSH hosts, multi-turn thread, outputs, and side chats" width="100%" />
</picture>

</div>

---

## Why Agent Yard?

Most browser UIs for coding agents are thin web wrappers that die when you close the tab and lock you into a single backend. **Agent Yard is a persistent client and capability host**: close every browser page — or run without the desktop Codex App installed at all — and your shared daemon, SSH sessions, scheduled runs, and MCP orchestration stay alive.

### What Sets It Apart

- **Unified Multi-Harness Workspace (Codex + ACP / Antigravity)**: Drive local and SSH **Codex** sessions alongside **Antigravity (ACP)** and additional ACP harnesses from one React interface — sharing the same right-side workspace panels, diffs, persistent side chats, steer/queue controls, and idle session eviction.
- **Cross-Harness Thread Lineage & `yard-mcp` Control Plane**: Let one agent spawn, monitor, read, and message worker threads on another harness (for example, an Antigravity coordinator delegating to Codex workers) with parent → child lineage pills grouped in the sidebar. Exposes both local stdio/HTTP (`npm run yard-mcp:config`) and **`yard-mcp-http`** — an OAuth 2.0 Streamable HTTP gateway that can mount and merge extra stdio MCP servers into one unified endpoint.
- **One Persistent Daemon Across Every Client**: Share a single `CODEX_HOME` daemon across Yard, CLI, and desktop/WSL clients ([docs/shared-backend.md](docs/shared-backend.md)). Auto-discover SSH hosts from `~/.ssh/config`, sync unread state and pins across clients ([docs/state-ownership.md](docs/state-ownership.md)), and configure multiple model providers (such as DeepSeek Flash / V4 Pro) side by side ([docs/model-providers.md](docs/model-providers.md)).
- **Built-In Document Editing, Knowledge Graph & Live Dev Previews**:
  - Preview `.docx`, `.xlsx`, `.pptx`, PDF, Markdown, Jupyter notebooks, and sandboxed HTML; edit UTF-8 text, `.xlsx`, and `.pptx` directly in-tab on local or SSH hosts with conflict protection and PDF export.
  - Explore any folder as an Obsidian-style force-directed **Document Network** (`Files → 文档网络`), or embed interactive HTML diagrams right inside Markdown.
  - Open web pages in the side panel; with Tailscale Serve on Linux/macOS, `localhost:<port>` dev links automatically receive temporary HTTPS previews ([docs/development-previews.md](docs/development-previews.md)). Explicit device-to-device SSH **Port forwarding** is also built in.
- **Feishu Calendar Triggers, Web Push & Usage Diagnostics**:
  - Run recurring prompts on cron schedules **or Feishu calendar events** (including holiday and series rules) for both Codex and ACP ([docs/scheduled-tasks.md](docs/scheduled-tasks.md)), with browser **Web Push** alerts while tabs are closed ([docs/browser-notifications.md](docs/browser-notifications.md)).
  - Inspect token usage, model metrics, and harness health in the bilingual **Usage & Diagnostics** dashboard, manage Hook Trust reviews, run standalone plugins & Computer Use ([docs/standalone-plugins.md](docs/standalone-plugins.md)), and integrate **Feishu** ([docs/feishu.md](docs/feishu.md)) and **Codeup** ([docs/codeup.md](docs/codeup.md)).

---

## Quick Start

Requires **Node.js `>=24.5`** (validated on Linux x64) and **Codex CLI `0.169.1+`** (or an ACP harness).

```bash
# 1. Install & sign in to Codex CLI (if using Codex)
npm install -g @openai/codex@0.169.1
codex login

# 2. Clone, install dependencies, and start Yard
git clone https://github.com/Krual-T/agent-yard.git
cd agent-yard
npm ci
npm start
```

Open **[http://127.0.0.1:8765](http://127.0.0.1:8765)**. Stopping the Yard web server keeps the shared Codex daemon running.

### Common Setup Paths

Copy `.env.example` to `.env` to customize ports, data directories, or remote origins:

| Goal | Command / Guide |
| --- | --- |
| Wire `yard-mcp` into Antigravity or Codex | Run `npm run yard-mcp:config` to print ready-to-paste JSON / TOML |
| Share one daemon across Yard, CLI & Windows/WSL App | Set one `CODEX_HOME` — see [docs/shared-backend.md](docs/shared-backend.md) |
| Remote access from laptop, tablet, or phone | Set `AGENTS_PUBLIC_ORIGIN` behind Tailscale or an authenticated HTTPS proxy — see [SECURITY.md](SECURITY.md) |
| Share the 12 native conversation tools with desktop clients | Preview `npm run tools:configure`, apply with `-- --apply` — see [docs/native-app-tools.md](docs/native-app-tools.md) |
| Custom CLI path, socket, or short data dir | `AGENTS_CODEX_BIN`, `AGENTS_CODEX_SOCKET`, `AGENTS_DATA_DIR` (Unix socket paths ≤ 107 bytes) |

> **Security boundary**: Yard listens on loopback by default and exposes file/command access with the connected account's permissions. It does not include multi-user login; always put remote access behind a private tunnel or authenticated HTTPS reverse proxy.

---

## Documentation Map

| Area | Docs |
| --- | --- |
| Workspace & UI limits | [Workspace Reference](docs/workspace-reference.md) (composer `/`/`$`/`@`, file paste, Office/PDF/Graph specs, port forwarding, custom fonts) |
| Multi-client & Tools | [Shared Backend](docs/shared-backend.md) · [State Ownership](docs/state-ownership.md) · [Native App Tools](docs/native-app-tools.md) · [Side Chats](docs/sidechat-threads.md) |
| Plugins & Providers | [Standalone Plugins](docs/standalone-plugins.md) · [Model Providers](docs/model-providers.md) |
| Automations & Previews | [Scheduled Tasks](docs/scheduled-tasks.md) · [Browser Notifications](docs/browser-notifications.md) · [Development Previews](docs/development-previews.md) |
| Workplace Integrations | [Feishu](docs/feishu.md) · [Codeup](docs/codeup.md) |
| Testing & Coverage | [Verification Suites](docs/verification-suites.md) · [Host Interface Coverage](docs/host-interface-coverage.md) · [CONTRIBUTING.md](CONTRIBUTING.md) |

---

## Architecture & Development

| Directory | Purpose |
| --- | --- |
| `packages/protocol/` | Cross-runtime protocol & usage contracts |
| `packages/agent-core/` | Unified Codex + ACP turn pipeline, sidebar lineage, and delivery logic |
| `packages/web-ui/` | React workspace, document viewers, Web Workers, and diagnostics UI |
| `packages/host-server/` | Node host, HTTP/WebSocket RPC, `yard-mcp` / `yard-mcp-http`, and schedulers |
| `scripts/` & `test/` | Build, release, and isolated unit/Playwright/CLI verification suites |

```bash
npm ci
npm run typecheck
npm test
```

Portable tests use disposable backends and never touch personal conversations. See [docs/verification-suites.md](docs/verification-suites.md) for targeted UI and CLI verification commands.

---

## Footprint, Boundaries & License

- **Checkout footprint**: A normal `git clone` includes ~531 MiB of pinned UI/runtime assets (ordinary Git files, no Git LFS required) based on Codex App `26.1013.40934`, so Yard runs offline from desktop App updates — see [THIRD_PARTY.md](THIRD_PARTY.md).
- **Boundaries**: Full desktop parity (including Git/worktree UI) and native mobile Safari/iOS validation remain in progress; see [docs/host-interface-coverage.md](docs/host-interface-coverage.md).
- **License**: Project-authored source is licensed under the [MIT License](LICENSE). Third-party runtime resources under `runtimes/app-tools/` retain their original notices and terms. Not affiliated with or endorsed by OpenAI.

---

*Part of **Krual Agent Stack**: **Agent Yard** · [Mneme](https://github.com/Krual-T/mneme) · [agent-rspill](https://github.com/Krual-T/agent-rspill) · [Krual-Skills](https://github.com/Krual-T/Krual-Skills)*
