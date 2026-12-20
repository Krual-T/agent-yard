# Agent Yard Data Ownership

Agent Yard separates **engine-owned conversation histories**, **Yard-owned host state**, and **rebuildable runtime caches** so you can back up, inspect, or switch harnesses without ambiguity.

## 1. Engine-Owned Conversation Transcripts (Never Duplicated by Yard)

Yard does not store a second copy of conversation message logs:

- **Codex**: stored in `$CODEX_HOME` (default `~/.codex/state_5.sqlite` and `~/.codex/sessions/`).
- **Antigravity (AGY) / ACP harnesses**: stored by each harness runtime (e.g. `~/.gemini/` for AGY).

## 2. Yard-Owned Authoritative State (`${AGENTS_DATA_DIR}`, default `.local/data/`)

These files are the durable assets owned by Agent Yard:

| Path | Owner & Role |
| --- | --- |
| `yard-projects.json` | **First-class Project registry** for both local and remote SSH projects (names, roots, order, pinned flags, appearance). Seeded once read-only from Codex on first run; all subsequent project CRUD lives solely in Yard. |
| `yard-state.json` | Host UI preferences (`settings`), SSH remote host definitions, port-forwarding rules, per-host model provider choices, and Yard-side thread project assignments. |
| `acp-state.json` | ACP sidebar metadata (titles, pinned/archived flags, `cwd`, `harnessId` ownership) and cached per-harness model/mode/command catalogs. |
| `acp-harnesses.json` *(optional)* | Declarative registry for additional third-party ACP harnesses alongside built-in `antigravity`. |
| `automations.sqlite` | Scheduled prompt definitions, run history, and scheduler ownership lock (`automation-owner.sqlite`). |
| `uploads/` | Files and images uploaded or pasted in the web UI. |

## 3. Rebuildable Caches, Integrations, and Sockets

- **Integration & notification state**: `browser-notifications.json`, `feishu-connection.json`, `codeup-connection.json`, `deepseek-models.json`, `provider-balance.json`, `service-network.json`, `browser/`, `fonts/`, `chrome.env`.
- **Ephemeral Unix domain sockets** (recreated on startup, mode `0600`): `yard-mcp.sock`, `app-tools.sock`, `browser.sock`.
