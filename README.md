<div align="center">

<img src="public/brand/icon.svg" alt="Agent Yard" width="68" height="68" />

# Agent Yard

**A self-hosted browser workspace for Codex — local & SSH sessions, file previews, terminals, side web panel, and scheduled runs in one interface.**

[English](README.md) · [简体中文](README.zh-CN.md) · [Workspace Reference](docs/workspace-reference.md) · [Security](SECURITY.md)

<p>
  <img alt="Node.js >=24.5" src="https://img.shields.io/badge/Node.js-%3E%3D24.5-111827?style=flat-square&logo=nodedotjs&logoColor=85B5FF">
  <img alt="Codex CLI 0.169+" src="https://img.shields.io/badge/Codex%20CLI-0.169%2B-111827?style=flat-square">
  <img alt="React + TypeScript" src="https://img.shields.io/badge/Stack-TypeScript%20%2B%20React-193B65?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-111827?style=flat-square"></a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png" />
  <img src="docs/assets/hero-light.png" alt="Agent Yard browser workspace showing SSH hosts, multi-turn Codex thread, outputs, and side chats" width="100%" />
</picture>

</div>

---

## Independent Codex Client & Capability Host

**Agent Yard runs independently of the desktop Codex App.** Building, starting, chatting across local and SSH hosts, previewing files, managing plugins, running scheduled tasks, and using supported Computer Use workflows work with Codex App closed or uninstalled.

Only **Node.js (`>=24.5`)**, **Codex CLI**, and your configured model provider are required. A standard `git clone` contains all source code and checked-in assets needed to build and start Yard (no Git LFS required; checkout includes ~531 MiB of pinned UI/runtime assets based on Codex App `26.1013.40934` — see [THIRD_PARTY.md](THIRD_PARTY.md)).

---

## Quick Start

### 1. Prerequisites

- **Node.js `>=24.5`** (validated on Linux x64 with `24.16.0`)
- **Codex CLI `0.169.1+`** (recommended for persistent side chats and native parent/child thread lineage; core local/SSH workflows also verified on `0.163.0`–`0.164.0`)

```bash
npm install -g @openai/codex@0.169.1
codex login
```

### 2. Clone and start Yard

```bash
git clone https://github.com/Krual-T/agent-yard.git
cd agent-yard
npm ci
npm start
```

**Expected result**: `npm start` builds the host, starts or reuses the shared Codex CLI daemon, and serves the workspace at **[http://127.0.0.1:8765](http://127.0.0.1:8765)**. Stopping the Yard web server keeps the shared Codex daemon running.

### 3. Common Deployment Options

Copy `.env.example` to `.env` to customize ports, data directories, or CLI paths:

| Scenario | Configuration / Guide |
| --- | --- |
| Share one daemon across Yard, CLI & Desktop App (incl. Windows/WSL) | Set a shared `CODEX_HOME` — see [docs/shared-backend.md](docs/shared-backend.md) |
| Remote access from laptop / tablet / phone | Set `AGENTS_PUBLIC_ORIGIN` to the exact HTTPS origin behind a private tunnel or authenticated reverse proxy — see [SECURITY.md](SECURITY.md) |
| Share the 12 native conversation tools with desktop clients | Preview `npm run tools:configure`, then apply with `-- --apply` — see [docs/native-app-tools.md](docs/native-app-tools.md) |
| Custom model providers (e.g. DeepSeek Flash / V4 Pro) | Configure in **Settings → General → 模型供应商** — see [docs/model-providers.md](docs/model-providers.md) |
| Override CLI binary, socket, or short data dir | `AGENTS_CODEX_BIN`, `AGENTS_CODEX_SOCKET`, `AGENTS_DATA_DIR` (Unix socket paths must stay within 107 bytes) |

> **Security boundary**: Yard listens on loopback by default and exposes file/command access with the connected account's permissions. It does not provide multi-user authentication; always place remote access behind Tailscale or an authenticated HTTPS proxy.

---

## Core Capabilities

- **Local & SSH Multi-Host Workspace**: Auto-discover SSH profiles from `~/.ssh/config`, pin chats, switch workspaces/tabs, inspect Hook execution stats, and branch persistent **side chats** saved directly in the parent conversation's Summary ([docs/sidechat-threads.md](docs/sidechat-threads.md)).
- **Fast History & Shared Read State**: Instant startup painting of up to 50 recent local conversations, lazy turn-summary loading with in-place Work expansion, stall detection with continuation drafts, and backend-synced unread counts shared across clients ([docs/state-ownership.md](docs/state-ownership.md)).
- **In-Tab Document Previews, Editing & Knowledge Graph**: Render `.docx`, `.xlsx`, `.pptx`, PDF, Markdown, interactive HTML visualizations, and source code directly inside Yard; edit UTF-8 text, `.xlsx`, and `.pptx` on local or SSH hosts with conflict checks; explore any project folder with an Obsidian-style force-directed **Document Network** (`Files → 文档网络`).
- **Side-Panel Web Browser & Zero-Config Tailscale Previews**: Open conversation links beside the chat in the visiting device's browser. With Tailscale Serve configured on Linux/macOS, `localhost:<port>` dev links automatically receive temporary HTTPS forwarding entries ([docs/development-previews.md](docs/development-previews.md)). Explicit device-to-device SSH **Port forwarding** is also built in.
- **Autonomous Scheduled Tasks & Web Push**: Run recurring prompts in the persistent Yard service even while browsers and Codex App are closed ([docs/scheduled-tasks.md](docs/scheduled-tasks.md)), and receive completion, failure, or approval alerts via browser Web Push ([docs/browser-notifications.md](docs/browser-notifications.md)).
- **Standalone Plugins & Integrations**: Manage native Codex plugins and MCP servers with cloud directory access off by default, run standalone `node_repl`, file/browser plugins, and Linux/WSL Computer Use ([docs/standalone-plugins.md](docs/standalone-plugins.md)), plus built-in **Feishu** calendar/tasks/docs ([docs/feishu.md](docs/feishu.md)) and **Codeup** merge request review ([docs/codeup.md](docs/codeup.md)).

> **Next direction**: A multi-agent task dashboard to clarify work, track active workers, and dispatch queued tasks (planned).

---

## Documentation Map

| Guide | Covers |
| --- | --- |
| [Workspace Reference](docs/workspace-reference.md) | Full specifications for composer shortcuts (`/`, `$`, `@`), file paste/drop, Office/PDF/Markdown/HTML preview limits, Document Network graph, port forwarding, and appearance/fonts |
| [Shared Backend Setup](docs/shared-backend.md) | Sharing one persistent `CODEX_HOME` daemon across Yard, CLI, and Windows/WSL desktop App |
| [State Ownership & Migration](docs/state-ownership.md) | Unread ranking, sidebar previews, pins, sections, and legacy state migration |
| [Standalone Plugins](docs/standalone-plugins.md) | Installing `node_repl`, file/browser plugins, and Linux/WSL Computer Use without Codex App |
| [Native Conversation Tools](docs/native-app-tools.md) | Permanent host for the 12 native conversation tools and registration |
| [Development Previews](docs/development-previews.md) | Automatic Tailscale HTTPS dev-server previews & `AGENTS_EMBEDDING_ORIGINS` |
| [Scheduled Tasks](docs/scheduled-tasks.md) & [Notifications](docs/browser-notifications.md) | Background recurring prompts, failure recovery, and Web Push setup |
| [Model Providers](docs/model-providers.md), [Feishu](docs/feishu.md), [Codeup](docs/codeup.md) | Custom provider catalogs and workplace integrations |
| [Verification Suites](docs/verification-suites.md) | All isolated UI & CLI Playwright verification harnesses (`npm run test:*`) |

---

## Architecture & Development

| Directory | Purpose |
| --- | --- |
| `packages/protocol/` | Cross-runtime protocol contracts |
| `packages/agent-core/` | Turn pipeline, sidebar state, and delivery logic |
| `packages/web-ui/` | React workspace, browser APIs, and Web Workers |
| `packages/host-server/` | Node host, HTTP/WebSocket transport, RPC, and tool runtime |
| `scripts/` | Build, release, and browser/CLI verification scripts |
| `test/` | Unit and integration tests, fixtures, and helpers |

Run portable checks locally (uses disposable backends; never touches personal conversations):

```bash
npm ci
npm run typecheck
npm test
```

See [docs/verification-suites.md](docs/verification-suites.md) for targeted browser and isolated-CLI test commands, and [CONTRIBUTING.md](CONTRIBUTING.md) for workflow conventions.

---

## Known Limits & License

- See [docs/host-interface-coverage.md](docs/host-interface-coverage.md) for connected controls and remaining native host gaps.
- Compatibility tracks private desktop interfaces and the pinned renderer version; full desktop parity, Git/worktree UI, and general automation remain incomplete.
- Physical iPhone browser behavior and Windows Chrome pairing still require dedicated device validation; the sub-two-second startup target has not been reached.
- Project-authored source is licensed under the [MIT License](LICENSE). Third-party runtime resources under `runtimes/app-tools/` retain their original notices and terms — see [THIRD_PARTY.md](THIRD_PARTY.md). Not affiliated with or endorsed by OpenAI.

---

## Part of the Krual Agent Stack

| Project | Role |
| --- | --- |
| **Agent Yard** *(this repo)* | Self-hosted browser workspace for local & SSH Codex sessions |
| [**OpenRelay**](https://github.com/Krual-T/OpenRelay) | Remote coding-agent control surface over Feishu threads |
| [**Mneme**](https://github.com/Krual-T/mneme) | Local-first Markdown + Git long-term memory via MCP |
| [**agent-rspill**](https://github.com/Krual-T/agent-rspill) | Rust output refinery & disk spiller that saves 70%+ agent context |
| [**Krual-Skills**](https://github.com/Krual-T/Krual-Skills) | 15 composable `SKILL.md` workflows for Antigravity & Codex |
